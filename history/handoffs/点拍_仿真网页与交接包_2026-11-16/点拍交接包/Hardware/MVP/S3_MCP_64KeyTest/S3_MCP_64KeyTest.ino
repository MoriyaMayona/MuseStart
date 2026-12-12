#include <Arduino.h>
#include <Wire.h>
// Four physically isolated I2C branches, one MCP23017 per branch.
// One hardware controller is rebound sequentially; never instantiate Wire(2/3).
const int SDA_PINS[4]={8,10,12,14}, SCL_PINS[4]={9,11,13,15};
const char* TRACKS[4]={"OPEN_HAT","CLOSED_HAT","CLAP","KICK"};
int active=-1;
bool busReady=false, enabled[4]={}, healthy[4]={};
uint8_t addr[4]={};
uint16_t raw[4]={}, stable[4]={};
uint32_t changed[4][16]={}, lastScan=0, heartbeat=0;

bool selectGroup(int g) {
  if(active==g) return busReady;
  if(active>=0) {
    Wire.end();
    pinMode(SDA_PINS[active],INPUT); pinMode(SCL_PINS[active],INPUT);
  }
  active=g;
  busReady=Wire.begin(SDA_PINS[g],SCL_PINS[g],100000);
  Wire.setTimeOut(30);
  return busReady;
}
bool wr(uint8_t a,uint8_t r,uint8_t v) {
  Wire.beginTransmission(a);Wire.write(r);Wire.write(v);
  return Wire.endTransmission()==0;
}
bool readInputs(int g,uint16_t &bits) {
  if(!selectGroup(g)) return false;
  Wire.beginTransmission(addr[g]);Wire.write(uint8_t(0x12));
  if(Wire.endTransmission(false)!=0) return false;
  if(Wire.requestFrom(addr[g],uint8_t(2))!=2) {
    while(Wire.available()) Wire.read();return false;
  }
  uint8_t a=Wire.read(),b=Wire.read();bits=uint16_t(a)|(uint16_t(b)<<8);return true;
}
void show(int g,int p) {
  bool down=(stable[g]&(uint16_t(1)<<p))==0;
  Serial.printf("G%d ADDR=0x%02X %s P%c%d STEP=%02d KEY=%02d %s\n",
    g+1,addr[g],TRACKS[g],p<8?'A':'B',p%8,p+1,g*16+p+1,
    down?"CLOSED (0) DOWN=1":"OPEN (1) DOWN=0");
}
void snapshot() {
  Serial.println("--- 64 KEY SNAPSHOT (debounced states) ---");
  for(int g=0;g<4;g++) {
    if(!enabled[g]||!healthy[g]) {Serial.printf("G%d UNAVAILABLE; restart after fixing wiring\n",g+1);continue;}
    for(int p=0;p<16;p++) show(g,p);
  }
}
void setup() {
  Serial.begin(115200);delay(1500);
  Serial.println("DianPai 64-key / FOUR isolated branches / 115200 baud");
  Serial.println("Power-cycle MCPs before test. s=all states. No Unity connection.");
  int total=0;
  for(int g=0;g<4;g++) {
    Serial.printf("G%d SDA=%d SCL=%d\n",g+1,SDA_PINS[g],SCL_PINS[g]);
    if(!selectGroup(g)) {Serial.println("BUS INIT ERROR");continue;}
    int found=0;
    for(uint8_t a=0x20;a<=0x27;a++) {
      Wire.beginTransmission(a);
      if(Wire.endTransmission()==0) {Serial.printf("G%d FOUND 0x%02X\n",g+1,a);addr[g]=a;found++;}
    }
    if(found!=1) {Serial.println("ERROR: expected exactly ONE MCP address on this branch; branch disabled");continue;}
    // MCP23017 reset defaults: BANK=0. All 16 pins input with pull-ups.
    uint8_t regs[]={0x0A,0x00,0x01,0x02,0x03,0x0C,0x0D};
    uint8_t vals[]={0x00,0xFF,0xFF,0x00,0x00,0xFF,0xFF};
    bool ok=true;
    for(int j=0;j<7;j++) if(!wr(addr[g],regs[j],vals[j])) ok=false;
    uint16_t bits;
    if(!ok||!readInputs(g,bits)) {Serial.println("MCP INIT ERROR");continue;}
    enabled[g]=healthy[g]=true;raw[g]=stable[g]=bits;total++;
  }
  Serial.printf("READY GROUPS=%d/4; one physical module per branch required\n",total);
  snapshot();
}
void loop() {
  if(uint32_t(millis()-lastScan)>=5) {
    lastScan=millis();
    for(int g=0;g<4;g++) if(enabled[g]) {
      uint16_t bits;
      if(!readInputs(g,bits)) {
        if(healthy[g]) Serial.printf("G%d READ ERROR; no false key releases emitted\n",g+1);
        healthy[g]=false;continue;
      }
      uint32_t now=millis();
      if(!healthy[g]) {
        Serial.printf("G%d RECOVERED; resampling\n",g+1);raw[g]=bits;
        for(int p=0;p<16;p++) changed[g][p]=now;
        healthy[g]=true;
      }
      for(int p=0;p<16;p++) {
        uint16_t mask=uint16_t(1)<<p;
        if((raw[g]&mask)!=(bits&mask)) {raw[g]=(raw[g]&~mask)|(bits&mask);changed[g][p]=now;}
        if(uint32_t(now-changed[g][p])>=25 && (raw[g]&mask)!=(stable[g]&mask)) {
          stable[g]=(stable[g]&~mask)|(raw[g]&mask);show(g,p);
        }
      }
    }
  }
  while(Serial.available()) {char c=Serial.read();if(c=='s'||c=='S') snapshot();}
  if(uint32_t(millis()-heartbeat)>=5000) {heartbeat=millis();Serial.println("[ALIVE] Operate keys, or send s.");}
  delay(1);
}
