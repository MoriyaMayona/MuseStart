#include <Arduino.h>
#include <Wire.h>
#include "ExtraMcp.h"
ExtraMcp extra;
// MCP1 SDA40/SCL41: original five encoders.
// MCP2 SDA36/SCL37: E6 SW/B0 A/B1 B/B2; E7 SW/B3 A/B4 B/B5.
// MCP2 PA0..PA7: buttons K1..K8 to GND. All power = 3V3.
// UART connector: USB CDC On Boot Disabled, Serial Monitor 115200.
TwoWire secondBus(1);
TwoWire* buses[2] = {&Wire, &secondBus};
uint8_t addresses[2];
bool ready[2] = {};
uint8_t consecutiveErrors[2]={};
uint32_t readErrors[2]={},lastRecover[2]={};
// Physical encoder slots -> unchanged web logical numbers.
const uint8_t logicalEncoder[7] = {2,1,3,4,5,7,6};
const uint8_t busIndex[7] = {0,0,0,0,0,1,1};
const uint8_t swPin[7] = {7,4,8,11,14,8,11};
const uint8_t aPin[7] = {5,2,10,13,1,9,12};
const uint8_t bPin[7] = {6,3,9,12,15,10,13};
const int8_t lut[16] = {0,-1,1,0,1,0,0,-1,-1,0,0,1,0,1,-1,0};
uint8_t previous[7];
int movement[7] = {};
int pendingDelta[7] = {};
uint32_t lastEncoderSend=0,lastExtraPoll=0;
long count[7] = {};
bool pending = false;
struct Button { bool raw; bool stable; uint32_t changed; };
Button switches[7], keys[8];
bool level(uint16_t ports, uint8_t pin) { return (ports >> pin) & 1; }
uint8_t ab(uint16_t ports, int i) {
  return (level(ports,aPin[i]) << 1) | level(ports,bPin[i]);
}
bool writeReg(int n, uint8_t reg, uint8_t value) {
  TwoWire &bus = *buses[n];
  bus.beginTransmission(addresses[n]); bus.write(reg); bus.write(value);
  return bus.endTransmission() == 0;
}
bool readPorts(int n, uint16_t &ports) {
  TwoWire &bus = *buses[n];
  bus.beginTransmission(addresses[n]); bus.write(0x12);
  if (bus.endTransmission(false) != 0) return false;
  if (bus.requestFrom(addresses[n], (uint8_t)2) != 2) return false;
  uint8_t a=bus.read(), b=bus.read();
  ports = a | (uint16_t(b)<<8); return true;
}
bool updateButton(Button &button, bool value, uint32_t now) {
  if (value != button.raw) { button.raw=value; button.changed=now; }
  if (now-button.changed >= 30 && value != button.stable) {
    button.stable=value; return true;
  }
  return false;
}
void startMCP(int n, int sda, int scl) {
  TwoWire &bus = *buses[n];
  Serial.printf("MCP%d starting: SDA%d SCL%d\n",n+1,sda,scl); Serial.flush();
  bus.setTimeOut(30);
  bool began=bus.begin(sda,scl,100000);Serial.printf("MCP%d bus.begin=%d SDA-level=%d SCL-level=%d\n",n+1,began,digitalRead(sda),digitalRead(scl));if(!began){Serial.println("I2C begin failed");return;}
  int found=0;
  for (uint8_t address=0x20; address<=0x27; ++address) {
    bus.beginTransmission(address);
    int scanCode=bus.endTransmission();Serial.printf("MCP%d SCAN addr=0x%02X result=%d\n",n+1,address,scanCode);
    if (scanCode==0) {
      Serial.printf("MCP%d found 0x%02X\n", n+1,address);
      addresses[n]=address; ++found;
    }
  }
  if (found!=1) { Serial.printf("MCP%d: expected 1 device, found %d\n",n+1,found); return; }
  // Power-cycle MCPs before test; use reset-default BANK=0.
  bool ok=writeReg(n,0x0A,0);
  ok &= writeReg(n,0x00,0xFF); ok &= writeReg(n,0x01,0xFF);
  ok &= writeReg(n,0x02,0); ok &= writeReg(n,0x03,0);
  ok &= writeReg(n,0x04,0); ok &= writeReg(n,0x05,0);
  ok &= writeReg(n,0x0C,0xFF); ok &= writeReg(n,0x0D,0xFF);
  uint16_t ports;
  if (!ok || !readPorts(n,ports)) { Serial.println("MCP initialization failed"); return; }
  for (int i=0;i<7;++i) if (busIndex[i]==n) {
    previous[i]=ab(ports,i); movement[i]=0;
    bool value=level(ports,swPin[i]);
    switches[i]={value,value,millis()};
  }
  if (n==1) for (int i=0;i<8;++i) {
    bool value=level(ports,i); keys[i]={value,value,millis()};
  }
  consecutiveErrors[n]=0;ready[n]=true;
  Serial.printf("MCP%d READY\n",n+1);
}
void identity(){Serial.println("{\"type\":\"ready\",\"device\":\"drum-controller\",\"version\":1,\"profile\":\"six-mcp-20261210-r5\",\"features\":[\"encoders7\"]}");}
void traceMCP1(const char* stage){Serial.printf("STAGE %s SDA40=%d SCL41=%d\n",stage,digitalRead(40),digitalRead(41));for(int a=0x20;a<=0x27;a++){Wire.beginTransmission(a);int code=Wire.endTransmission();Serial.printf("TRACE MCP1 0x%02X result=%d\n",a,code);}}
void setup() {
  Serial.begin(115200); delay(1500);
  Serial.println("SIX_MCP_20261210_R5 / UART CDC_DISABLED / fixed hardware buses");
  startMCP(0,40,41);traceMCP1("A-only-MCP1");startMCP(1,36,37);traceMCP1("B-after-MCP2");extra.begin();traceMCP1("C-after-extra-branches");identity();
}
void loop() {
 while(Serial.available())if(Serial.read()=='\n')identity();
  for (int n=0;n<2;++n) {
    if (!ready[n]) {
      if(uint32_t(millis()-lastRecover[n])>=2000){lastRecover[n]=millis();Serial.printf("MCP%d recovery scan\n",n+1);buses[n]->end();startMCP(n,n==0?40:36,n==0?41:37);}
      if(!ready[n])continue;
    }
    uint16_t ports;
    if (!readPorts(n,ports)) {
      readErrors[n]++;consecutiveErrors[n]++;
      Serial.printf("MCP%d read error total=%lu consecutive=%u\n",n+1,(unsigned long)readErrors[n],consecutiveErrors[n]);
      if(consecutiveErrors[n]>=3){ready[n]=false;lastRecover[n]=millis();Serial.printf("MCP%d paused; automatic rescan in 2s\n",n+1);}
      continue;
    }
    consecutiveErrors[n]=0;
    uint32_t now=millis();
    for (int i=0;i<7;++i) if (busIndex[i]==n) {
      uint8_t current=ab(ports,i);
      if (current!=previous[i]) {
        if ((current^previous[i])==3) movement[i]=0;
        else movement[i]+=lut[(previous[i]<<2)|current];
        previous[i]=current;
        // Two valid quadrature edges per distance unit; retain remaining movement.
        if (movement[i]>=2 || movement[i]<=-2) {
          int delta=movement[i]>0 ? 1 : -1;count[i]+=delta; movement[i]-=delta*2; pendingDelta[i]+=delta; pending=true;
        }
      }
      if (updateButton(switches[i],level(ports,swPin[i]),now)) {
        Serial.printf("{\"type\":\"encoder-switch\",\"number\":%d,\"pressed\":%s}\n",logicalEncoder[i],switches[i].stable?"false":"true");
        // Pressing changes only the logical target; never resets rotation.
      }
    }
    if (n==1) for (int i=0;i<8;++i) {
      if (updateButton(keys[i],level(ports,i),now) && !keys[i].stable)
        Serial.printf("{\"type\":\"chord\",\"number\":%d}\n",8-i);
    }
  }
  uint32_t now=millis();
  static uint32_t lastPrint=0, heartbeat=0;
  if (pending && now-lastPrint>=50) {
    for (int i=0;i<7;++i) Serial.printf("E%d=%ld ",i+1,count[i]);
    Serial.println(); pending=false; lastPrint=now;
  }
  if (now-heartbeat>=2000) {
    identity();heartbeat=now; Serial.printf("[alive] MCP1=%d MCP2=%d\n",ready[0],ready[1]);
  }
  if(now-lastEncoderSend>=20){
    lastEncoderSend=now;
    for(int i=0;i<7;i++)if(pendingDelta[i]){int delta=constrain(pendingDelta[i],-64,64);pendingDelta[i]-=delta;Serial.printf("{\"type\":\"encoder\",\"number\":%d,\"delta\":%d}\n",logicalEncoder[i],delta);}
  }
  // Extra software buses are slower; sample them at 100Hz, not every encoder poll.
  if(now-lastExtraPoll>=10){lastExtraPoll=now;extra.update();}
  if (!ready[0] && !ready[1]) delay(10);
}
