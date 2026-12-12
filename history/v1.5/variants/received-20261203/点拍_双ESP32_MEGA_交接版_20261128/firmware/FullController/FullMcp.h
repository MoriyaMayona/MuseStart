#pragma once
#include <Arduino.h>
#include <Wire.h>
#include "Pinout.h"
// The controls MCP uses persistent I2C1. The drum matrix runs on a separate ESP32.
class FullMcp {
  TwoWire chordBus{1};
  struct Board {uint8_t address=0,count=0;bool healthy=false;uint16_t raw=65535,stable=65535;uint32_t changed[16]={};} boards[3];
  uint32_t lastScan=0,lastStatus=0;
  bool write(int b,uint8_t reg,uint8_t value){auto& w=chordBus;w.beginTransmission(boards[b].address);w.write(reg);w.write(value);return w.endTransmission()==0;}
  bool read(int b,uint16_t& value){auto& w=chordBus;w.beginTransmission(boards[b].address);w.write(0x12);if(w.endTransmission(false))return false;if(w.requestFrom(boards[b].address,uint8_t(2))!=2)return false;value=w.read();value|=uint16_t(w.read())<<8;return true;}
  void init(int b){auto& board=boards[b];board.healthy=false;board.count=0;auto& w=chordBus;for(int address=0x20;address<=0x27;address++){w.beginTransmission(address);if(w.endTransmission()==0){board.address=address;board.count++;}}if(board.count!=1)return;
    if(!(write(b,0x0a,0)&&write(b,0x00,255)&&write(b,0x01,255)&&write(b,0x0c,255)&&write(b,0x0d,255)))return;
    board.healthy=read(b,board.raw);if(board.healthy){board.stable=board.raw;for(auto& t:board.changed)t=millis();}}
  void pressed(int b, int pin) {
    if (b != 2 || !Serial) return;
    // GPIOA supplies bits 0–7 and GPIOB supplies bits 8–15.
    if (pin < 8) {
      Serial.printf("{\"type\":\"chord\",\"number\":%d}\n", pin + 1);
    } else if (pin < 11) {
      Serial.printf("{\"type\":\"drum\",\"number\":%d}\n", pin - 7);
    } else if (pin == 11) {
      Serial.println("{\"type\":\"transport-toggle\"}");
    } else if (pin == 15) {
      Serial.println("{\"type\":\"record-toggle\"}");
    }
  }
public:
  void begin(){chordBus.begin(FullPins::CHORD_SDA,FullPins::CHORD_SCL,100000);chordBus.setTimeOut(10);for(int b=2;b<3;b++)init(b);diagnostics();snapshot();}
  void diagnostics(){for(int b=2;b<3;b++){const auto& x=boards[b];Serial.printf("{\"type\":\"mcp-status\",\"board\":%d,\"healthy\":%s,\"detected\":%d,\"address\":%d,\"sda\":%d,\"scl\":%d,\"gpioB\":%d}\n",b,x.healthy?"true":"false",x.count,x.address,FullPins::CHORD_SDA,FullPins::CHORD_SCL,x.healthy?int(x.raw>>8):-1);}}
  void snapshot(){}

  void update(uint32_t now){if(uint32_t(now-lastScan)>=4){lastScan=now;bool dirty=false;for(int b=2;b<3;b++){auto& x=boards[b];if(!x.healthy)continue;uint16_t value;if(!read(b,value)){x.healthy=false;Serial.printf("{\"type\":\"mcp-fault\",\"board\":%d}\n",b);continue;}for(int p=0;p<16;p++){const uint16_t bit=1U<<p;if((x.raw&bit)!=(value&bit)){x.raw^=bit;x.changed[p]=now;}if((x.raw&bit)!=(x.stable&bit)&&uint32_t(now-x.changed[p])>=25){x.stable^=bit;if(b<2)dirty=true;else if(!(x.stable&bit))pressed(b,p);}}}if(dirty)snapshot();}
    if(uint32_t(now-lastStatus)>=2000){lastStatus=now;for(int b=2;b<3;b++)if(!boards[b].healthy)init(b);diagnostics();snapshot();}}
};
