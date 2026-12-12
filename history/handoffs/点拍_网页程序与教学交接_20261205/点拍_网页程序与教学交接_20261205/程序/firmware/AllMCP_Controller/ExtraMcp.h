#pragma once
#include <Arduino.h>
#include <Wire.h>
#include "BranchI2C.h"
// I2C0 shares isolated branches; always restore encoder MCP SDA40/SCL41.
class ExtraMcp {
 BranchI2C io;
 const int sda[3]={8,10,15},scl[3]={9,11,16};
 uint8_t addr[3]={};bool ok[3]={};uint16_t raw[3]={},stable[3]={},baseline=65535;uint32_t changed[3][16]={},last=0;
 void select(int b){io.end();io.begin(sda[b],scl[b],100000);}
 void restore(){io.end();}
 bool wr(int b,uint8_t r,uint8_t v){io.beginTransmission(addr[b]);io.write(r);io.write(v);return io.endTransmission()==0;}
 bool rd(int b,uint16_t& v){io.beginTransmission(addr[b]);io.write(0x12);if(io.endTransmission(false))return false;if(io.requestFrom(addr[b],uint8_t(2))!=2)return false;v=io.read();v|=uint16_t(io.read())<<8;return true;}
 void snapshot(){if(ok[0]&&ok[1]){Serial.print("{\"type\":\"matrix\",\"bits\":\"");for(int r=0;r<4;r++)for(int c=0;c<8;c++)Serial.print(stable[r/2]&(1U<<((r%2)*8+7-c))?'0':'1');Serial.println("\"}");}if(ok[2]){Serial.print("{\"type\":\"melody-state\",\"bits\":\"");for(int i=0;i<14;i++){int pin=i<7?i+1:i+2;Serial.print(((stable[2]^baseline)&(1U<<pin))?'1':'0');}Serial.println("\"}");}}
public:
 void begin(){for(int b=0;b<3;b++){select(b);int count=0;for(int a=0x20;a<=0x27;a++){io.beginTransmission(a);if(!io.endTransmission()){addr[b]=a;count++;}}ok[b]=count==1&&wr(b,0x0a,0)&&wr(b,0,255)&&wr(b,1,255)&&wr(b,0x0c,255)&&wr(b,0x0d,255)&&rd(b,raw[b]);if(ok[b])stable[b]=raw[b];Serial.printf("EXTRA%d SDA%d SCL%d ready=%d\n",b,sda[b],scl[b],ok[b]);}baseline=stable[2];restore();snapshot();}
 void update(){bool dirty=false;for(int b=0;b<3;b++){if(!ok[b])continue;select(b);uint16_t value;if(!rd(b,value)){ok[b]=false;Serial.printf("{\"type\":\"extra-fault\",\"board\":%d}\n",b);continue;}uint32_t now=millis();for(int pin=0;pin<16;pin++){uint16_t mask=1U<<pin;if((value&mask)!=(raw[b]&mask)){raw[b]^=mask;changed[b][pin]=now;}if((raw[b]&mask)!=(stable[b]&mask)&&uint32_t(now-changed[b][pin])>=25){stable[b]^=mask;dirty=true;}}}restore();if(dirty||millis()-last>=1000){last=millis();snapshot();}}
};
