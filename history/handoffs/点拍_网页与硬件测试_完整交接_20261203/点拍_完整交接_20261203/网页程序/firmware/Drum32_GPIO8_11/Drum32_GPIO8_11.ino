#include <Arduino.h>
#include <Wire.h>

void setup();

void loop();

const int SDA_P[2]={
8,10}
,SCL_P[2]={
9,11}
;

unsigned long last=0, lastDiagnostic=0;

int active=-1;
bool busReady=false, healthy[2]={};
int addresses[2]={};
bool ok[2]={
}
;
uint8_t addr[2];
uint16_t raw[2],stable[2];
unsigned long changed[2][16]={
}
;

bool selectBus(int g) {
  if (active == g) return busReady;
  if (active >= 0) {
    Wire.end();
    pinMode(SDA_P[active], INPUT);
    pinMode(SCL_P[active], INPUT);
  }
  active = g;
  busReady = Wire.begin(SDA_P[g], SCL_P[g], 100000);
  Wire.setTimeOut(30);
  return busReady;
}

bool wr(int g,uint8_t reg,uint8_t v){
Wire.beginTransmission(addr[g]);
Wire.write(reg);
Wire.write(v);
return Wire.endTransmission()==0;
}

bool readPins(int g,uint16_t &v){
if (!selectBus(g)) return false;
Wire.beginTransmission(addr[g]);
Wire.write(0x12);
if(Wire.endTransmission(false))return false;
if(Wire.requestFrom(addr[g],uint8_t(2))!=2)return false;
v=Wire.read();
v|=uint16_t(Wire.read())<<8;
return true;
}

void diagnostics() {
  for (int g = 0; g < 2; g++) {
    Serial.printf("MCP%d SDA=%d SCL=%d detected=%d ", g+1, SDA_P[g], SCL_P[g], addresses[g]);
    if (healthy[g]) {
      Serial.printf("READY addr=0x%02X GPIOA=0x%02X GPIOB=0x%02X\n",
                    addr[g], unsigned(raw[g] & 255), unsigned(raw[g] >> 8));
    } else {
      Serial.printf("ERROR %s\n", ok[g] ? "read failed" :
                    addresses[g] == 1 ? "init failed" : "expected one MCP23017");
    }
  }
}

void report(){
if (!healthy[0] || !healthy[1]) return;
Serial.print("D32,");
for(int g=0;
g<2;
g++)for(int p=0;
p<16;
p++)Serial.print(ok[g]&&!(stable[g]&(1U<<p))?'1':'0');
Serial.println();
}

void setup(){
Serial.begin(115200);
delay(1000);
for(int g=0;
g<2;
g++){
if (!selectBus(g)) continue;
int n=0;
for(int a=0x20;
a<=0x27;
a++){
Wire.beginTransmission(a);
if(!Wire.endTransmission()){
addr[g]=a;
n++;
}
}
addresses[g]=n;
if(n!=1){
Serial.printf("ERROR MCP%d addresses=%d\n",g+1,n);
continue;
}
bool init=wr(g,0x0A,0)&&wr(g,0,255)&&wr(g,1,255)&&wr(g,0x0C,255)&&wr(g,0x0D,255);
ok[g]=init&&readPins(g,raw[g]);
healthy[g]=ok[g];
stable[g]=raw[g];
Serial.printf("MCP%d %s address=0x%02X\n",g+1,ok[g]?"READY":"ERROR",addr[g]);
}
diagnostics();
report();
}

void loop() {
bool dirty=false;
for(int g=0;
g<2;
g++){
if(!ok[g])continue;
uint16_t v;
if(!readPins(g,v)){
healthy[g]=false;
continue;
}
healthy[g]=true;
unsigned long now=millis();
for(int p=0;
p<16;
p++){
uint16_t m=1U<<p;
if((v&m)!=(raw[g]&m)){
raw[g]=(raw[g]&~m)|(v&m);
changed[g][p]=now;
}
if(now-changed[g][p]>=25&&(raw[g]&m)!=(stable[g]&m)){
stable[g]=(stable[g]&~m)|(raw[g]&m);
dirty=true;
Serial.printf("MCP%d %c%d %s\n", g+1, p<8 ? 'A' : 'B', p%8,
              stable[g]&m ? "OPEN DOWN=0" : "CLOSED DOWN=1");
}
}
}
if(dirty||millis()-last>1000){
report();
last=millis();
}
while (Serial.available()) {
  if (Serial.read() == 's') {
    diagnostics();
    report();
  }
}
if (millis() - lastDiagnostic >= 3000) {
  diagnostics();
  lastDiagnostic = millis();
}
delay(3);
}


