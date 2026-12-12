// MEGA2560 three-wire switch modules: S -> listed input, + -> supply, - -> GND.
// Release ALL keys during startup calibration. Inputs are never driven.
#include <Arduino.h>
const uint8_t PINS[14]={22,23,24,25,26,27,28,29,30,31,32,33,34,3};
// Three-wire modules: high-impedance input, release baseline captured at boot.
bool baseline[14];
bool pressed(uint8_t pin){
 for(uint8_t i=0;i<14;i++)if(PINS[i]==pin)return digitalRead(pin)!=baseline[i];
 return false;
}
bool raw[14],stable[14];
uint32_t changed[14],lastSnapshot=0;
void snapshot(){
 Serial.print("P14,");
 for(uint8_t i=0;i<14;i++)Serial.print(stable[i]?'1':'0');
 Serial.println();
}
void setup(){
 Serial.begin(115200);
 for(uint8_t i=0;i<14;i++)pinMode(PINS[i],INPUT);
 delay(600); // Allow module outputs to settle after board reset.
 uint8_t highs[14]={};
 for(uint8_t sample=0;sample<50;sample++){
  for(uint8_t i=0;i<14;i++)if(digitalRead(PINS[i])==HIGH)highs[i]++;
  delay(4);
 }
 for(uint8_t i=0;i<14;i++){
  baseline[i]=highs[i]>=25;
  raw[i]=stable[i]=false;changed[i]=millis();
 }
 Serial.print("K14,BASE,");
 for(uint8_t i=0;i<14;i++)Serial.print(baseline[i]?'1':'0');
 Serial.println();
 Serial.println("K14,READY");snapshot();
}
void loop(){
 uint32_t now=millis();bool dirty=false;
 for(uint8_t i=0;i<14;i++){
  bool down=pressed(PINS[i]);
  if(down!=raw[i]){raw[i]=down;changed[i]=now;}
  if(uint32_t(now-changed[i])>=20 && stable[i]!=raw[i]){
   stable[i]=raw[i];dirty=true;
  }
 }
 if(dirty||uint32_t(now-lastSnapshot)>=1000){snapshot();lastSnapshot=now;}
 while(Serial.available()){
  char c=Serial.read();if(c=='s'||c=='S')snapshot();
 }
}
