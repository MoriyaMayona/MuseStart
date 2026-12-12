#pragma once
#include <Arduino.h>
#include "BranchI2C.h"
// Hardware Wire buses stay on 40/41 and 36/37. Isolated software branches below.
class ExtraMcp {
 BranchI2C io;
 const int sda[4]={8,10,15,6}, scl[4]={9,11,16,7};
 uint8_t addr[4]={}; bool ok[4]={};
 uint16_t raw[4]={},stable[4]={},baseline=65535;
 uint32_t changed[4][16]={},retry[4]={},last=0;
 const char* buttonName(int pin){
  static const char* names[11]={"audition-open-hat","audition-closed-hat","audition-clap","audition-kick","manual","preset1","preset2","preset3","assistant","record","play"};
  return names[pin];
 }
 void button(int pin,bool pressed){Serial.printf("{\"type\":\"button\",\"control\":\"%s\",\"pressed\":%s}\n",buttonName(pin),pressed?"true":"false");}
 void select(int b){io.end();io.begin(sda[b],scl[b],100000);}
 bool wr(int b,uint8_t r,uint8_t v){io.beginTransmission(addr[b]);io.write(r);io.write(v);return io.endTransmission()==0;}
 bool rd(int b,uint16_t& v){io.beginTransmission(addr[b]);io.write(0x12);if(io.endTransmission(false))return false;if(io.requestFrom(addr[b],uint8_t(2))!=2)return false;v=io.read();v|=uint16_t(io.read())<<8;return true;}
 void start(int b){
  select(b);int count=0;
  for(int a=0x20;a<=0x27;a++){io.beginTransmission(a);if(!io.endTransmission()){addr[b]=a;count++;}}
  ok[b]=count==1&&wr(b,0x0a,0)&&wr(b,0,255)&&wr(b,1,255)&&wr(b,2,0)&&wr(b,3,0)&&wr(b,4,0)&&wr(b,5,0)&&wr(b,0x0c,255)&&wr(b,0x0d,255)&&rd(b,raw[b]);
  if(ok[b]){stable[b]=raw[b];for(int p=0;p<16;p++)changed[b][p]=millis();if(b==2)baseline=stable[b];}
  Serial.printf("EXTRA%d SDA%d SCL%d ready=%d address=0x%02X\n",b,sda[b],scl[b],ok[b],addr[b]);
  retry[b]=millis();
 }
 void snapshot(){
  if(ok[0]&&ok[1]){Serial.print("{\"type\":\"matrix\",\"bits\":\"");for(int r=0;r<4;r++)for(int c=0;c<8;c++){int physicalRow=3-r;Serial.print(stable[physicalRow/2]&(1U<<((physicalRow%2)*8+7-c))?'0':'1');}Serial.println("\"}");}
  if(ok[2]){Serial.print("{\"type\":\"melody-state\",\"bits\":\"");for(int i=0;i<14;i++){int physical=13-i;int pin=physical<7?physical+1:physical+2;// Logical key 9 (PA6): fixed active-high polarity per physical test.
 bool pressed=i==8 ? bool(stable[2]&(1U<<pin)) : bool((stable[2]^baseline)&(1U<<pin));Serial.print(pressed?'1':'0');}Serial.println("\"}");}
 }
public:
 void begin(){for(int b=0;b<4;b++)start(b);io.end();snapshot();}
 void update(){
  bool dirty=false;
  for(int b=0;b<4;b++){
   if(!ok[b]){if(uint32_t(millis()-retry[b])>=2000){start(b);dirty=true;}continue;}
   select(b);uint16_t value;
   if(!rd(b,value)){
    if(b==3)for(int p=0;p<11;p++)if(!(stable[b]&(1U<<p)))button(p,false);
    ok[b]=false;retry[b]=millis();Serial.printf("{\"type\":\"extra-fault\",\"board\":%d}\n",b);continue;
   }
   uint32_t now=millis();
   for(int pin=0;pin<16;pin++){
    uint16_t mask=1U<<pin;
    if((value&mask)!=(raw[b]&mask)){raw[b]^=mask;changed[b][pin]=now;}
    if((raw[b]&mask)!=(stable[b]&mask)&&uint32_t(now-changed[b][pin])>=25){
     stable[b]^=mask;if(b==3){if(pin<11)button(pin,!(stable[b]&mask));}else dirty=true;
    }
   }
  }
  io.end();if(dirty||millis()-last>=1000){last=millis();snapshot();}
 }
};
