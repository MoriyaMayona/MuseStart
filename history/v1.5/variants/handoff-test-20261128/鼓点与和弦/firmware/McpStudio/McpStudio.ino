#include <Arduino.h>
#include <Wire.h>
#include "Controls.h"
// NEW wiring revision. Four distinct addresses on ONE bus. Do not use old same-address branches.
const uint8_t ADDR[4]={0x20,0x21,0x22,0x23};
uint16_t stable[4]={65535,65535,65535,65535},raw[4]={65535,65535,65535,65535};
uint32_t changed[4][16]={},last=0,lastReady=0,lastAdc=0;bool readyBoard[4]={};
EncoderSteps styleEncoder(3),timbreEncoder(3);int tempo=-1,volume=-1;
void wr(uint8_t a,uint8_t r,uint8_t v){Wire.beginTransmission(a);Wire.write(r);Wire.write(v);Wire.endTransmission();}
bool rd(int b,uint16_t &v){Wire.beginTransmission(ADDR[b]);Wire.write(0x12);if(Wire.endTransmission(false))return false;if(Wire.requestFrom(ADDR[b],uint8_t(2))!=2)return false;v=Wire.read();v|=uint16_t(Wire.read())<<8;return true;}
void identity(){Serial.println("{\"device\":\"drum-controller\",\"version\":1,\"type\":\"ready\",\"features\":[\"timbre\",\"transport\",\"pots\",\"matrix\",\"chords\"]}");}
void matrix(){if(!readyBoard[0]||!readyBoard[1])return;Serial.print("{\"type\":\"matrix\",\"bits\":\"");for(int row=0;row<4;row++)for(int step=0;step<8;step++){int b=row/2,p=(row%2)*8+7-step;Serial.print((stable[b]&(1<<p))?'0':'1');}Serial.println("\"}");}
void setup(){Serial.begin(115200);Wire.begin(8,9,100000);Wire.setTimeOut(10);for(int b=0;b<4;b++){Wire.beginTransmission(ADDR[b]);if(Wire.endTransmission()==0){wr(ADDR[b],0x00,255);wr(ADDR[b],0x01,255);wr(ADDR[b],0x0c,255);wr(ADDR[b],0x0d,255);readyBoard[b]=rd(b,stable[b]);raw[b]=stable[b];}}analogReadResolution(12);identity();matrix();}
void press(int b,int p){if(b==2&&p<8)Serial.printf("{\"type\":\"chord\",\"number\":%d}\n",p+1);if(b==2&&p==13)Serial.println("{\"type\":\"timbre-target\"}");if(b==2&&p==14)Serial.println("{\"type\":\"transport-toggle\"}");if(b==2&&p==15)Serial.println("{\"type\":\"record-toggle\"}");if(b==3&&p>=3)Serial.printf("{\"type\":\"panel\",\"number\":%d}\n",p);if(b==3&&p<3)Serial.printf("{\"type\":\"drum\",\"number\":%d}\n",p+1);}
void loop(){uint32_t now=millis();if(now-last>=3){last=now;for(int b=0;b<4;b++)if(readyBoard[b]){uint16_t v;if(!rd(b,v)){Serial.printf("{\"type\":\"mcp-fault\",\"board\":%d}\n",b);continue;}bool matrixDirty=false;for(int p=0;p<16;p++){uint16_t mask=1<<p;if((raw[b]&mask)!=(v&mask)){raw[b]^=mask;changed[b][p]=now;}if(now-changed[b][p]>=25&&(stable[b]&mask)!=(v&mask)){stable[b]^=mask;if(b<2)matrixDirty=true;if(!(stable[b]&mask))press(b,p);}}if(matrixDirty)matrix();}
 int x=styleEncoder.update((uint8_t(raw[2]>>8)&1)*2+(uint8_t(raw[2]>>9)&1));if(x)Serial.printf("{\"type\":\"style\",\"delta\":%d}\n",x);
 int y=timbreEncoder.update((uint8_t(raw[2]>>11)&1)*2+(uint8_t(raw[2]>>12)&1));if(y)Serial.printf("{\"type\":\"timbre\",\"delta\":%d}\n",y);}
 // Analog pots cannot be read by MCP23017; keep ADC1/2 until an external ADC is added.
 if(now-lastAdc>=100){lastAdc=now;int t=analogRead(1),v=analogRead(2);int bpm=map(t,0,4095,40,180),pct=map(v,0,4095,0,100);if(abs(bpm-tempo)>=2){tempo=bpm;Serial.printf("{\"type\":\"tempo\",\"bpm\":%d,\"raw\":%d}\n",bpm,t);}if(abs(pct-volume)>=2){volume=pct;Serial.printf("{\"type\":\"volume\",\"percent\":%d,\"raw\":%d}\n",pct,v);}}
 if(now-lastReady>=2000){lastReady=now;identity();matrix();}while(Serial.available())Serial.read();delay(1);}
