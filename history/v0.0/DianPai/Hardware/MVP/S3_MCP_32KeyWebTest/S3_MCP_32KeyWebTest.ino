#include <Arduino.h>
#include <Wire.h>

// Match the actual ESP32 GPIO wiring (not header position numbers).
TwoWire secondBus(1);
TwoWire* activeBus = &Wire;
int activeGroup = 1;
void selectBus(int index) { activeGroup=index/8+1; activeBus=(index<8)?&Wire:&secondBus; }
constexpr int SDA_PIN = 35;
constexpr int SCL_PIN = 36;
constexpr uint32_t DEBOUNCE_MS = 25;
bool present[16] = {}, healthy[16] = {};
uint16_t rawBits[16], stableBits[16];
uint32_t changedAt[16][16] = {};
uint32_t lastPoll = 0, lastHeartbeat = 0;

bool writeReg(uint8_t address, uint8_t reg, uint8_t value) {
  activeBus->beginTransmission(address); activeBus->write(reg); activeBus->write(value);
  return activeBus->endTransmission() == 0;
}
bool readPins(uint8_t address, uint16_t &bits) {
  activeBus->beginTransmission(address); activeBus->write(uint8_t(0x12)); // GPIOA, BANK=0
  if (activeBus->endTransmission(false) != 0) return false;
  if (activeBus->requestFrom(address, uint8_t(2)) != 2) {
    while (activeBus->available()) activeBus->read();
    return false;
  }
  uint8_t a = activeBus->read(), b = activeBus->read();
  bits = uint16_t(a) | (uint16_t(b) << 8);
  return true;
}
void showPin(uint8_t address, uint8_t pin, bool high) {
  Serial.printf("GROUP%d MCP 0x%02X P%c%u = %s\n", activeGroup, address,
    pin < 8 ? 'A' : 'B', pin % 8, high ? "OPEN (1)" : "CLOSED (0)");
}
void snapshot() {
  Serial.println("--- All input states ---");
  for (int i=0; i<16; ++i) if (present[i]) {
    selectBus(i);
    if (!healthy[i]) { Serial.printf("MCP 0x%02X OFFLINE\n", 0x20+(i%8)); continue; }
    for (int p=0; p<16; ++p) showPin(0x20+(i%8), p, (stableBits[i] >> p) & 1);
  }
}
void setup() {
  Serial.begin(115200); delay(1500);
  Wire.begin(SDA_PIN, SCL_PIN); Wire.setClock(100000); Wire.setTimeOut(50);
  secondBus.begin(37,38); secondBus.setClock(100000); secondBus.setTimeOut(50);
  Serial.println("GROUP1 SDA=35 SCL=36; GROUP2 SDA=37 SCL=38");
  Serial.printf("MCP input test: SDA=GPIO%d SCL=GPIO%d, 115200 baud\n", SDA_PIN, SCL_PIN);
  Serial.println("Use 3.3V supply. Press s for all states. Power-cycle MCPs before this test.");
  int count=0;
  for (int i=0; i<16; ++i) {
    selectBus(i);
    uint8_t address=0x20+(i%8);
    activeBus->beginTransmission(address);
    if (activeBus->endTransmission() != 0) continue;
    Serial.printf("GROUP%d FOUND 0x%02X\n", activeGroup, address);
    // Dedicated MCP23017 test only. Reset/power-cycle chips first for BANK=0.
    bool ok=writeReg(address,0x0A,0x00); // sequential register access
    ok=writeReg(address,0x00,0xFF) && ok; // IODIRA: all inputs
    ok=writeReg(address,0x01,0xFF) && ok;
    ok=writeReg(address,0x02,0x00) && ok; // no polarity inversion
    ok=writeReg(address,0x03,0x00) && ok;
    ok=writeReg(address,0x0C,0xFF) && ok; // pull-ups A/B
    ok=writeReg(address,0x0D,0xFF) && ok;
    uint16_t bits;
    if (!ok || !readPins(address,bits)) {Serial.println("INIT ERROR"); continue;}
    present[i]=healthy[i]=true; rawBits[i]=stableBits[i]=bits; count++;
  }
  Serial.printf("Detected address count: %d (expected 2 bus/address pairs; 1 per group).\n",count);
  Serial.println("Duplicate addresses cannot be detected reliably; scan each module alone if count is wrong.");
  snapshot();
}
void loop() {
  uint32_t now=millis();
  if (uint32_t(now-lastPoll)>=5) {
    lastPoll=now;
    for (int i=0;i<16;++i) if(present[i]) {
      selectBus(i);
      uint16_t bits;
      if(!readPins(0x20+(i%8),bits)) {
        if(healthy[i]) Serial.printf("ERROR MCP 0x%02X read failed; no key changes emitted\n",0x20+(i%8));
        healthy[i]=false; continue;
      }
      if(!healthy[i]) {
        Serial.printf("MCP 0x%02X recovered; resampling inputs\n",0x20+(i%8));
        rawBits[i]=bits;
        for(int p=0;p<16;++p) changedAt[i][p]=now;
        healthy[i]=true;
      }
      for(int p=0;p<16;++p) {
        uint16_t mask=uint16_t(1)<<p;
        if((bits & mask)!=(rawBits[i] & mask)) {
          rawBits[i]=(rawBits[i] & ~mask)|(bits & mask); changedAt[i][p]=now;
        }
        if(uint32_t(now-changedAt[i][p])>=DEBOUNCE_MS && (stableBits[i]&mask)!=(rawBits[i]&mask)) {
          stableBits[i]=(stableBits[i]&~mask)|(rawBits[i]&mask);
          showPin(0x20+(i%8),p,(stableBits[i]&mask)!=0);
        }
      }
    }
  }
  while(Serial.available()) {char c=Serial.read();if(c=='s'||c=='S') snapshot();}
  if(uint32_t(now-lastHeartbeat)>=5000) {lastHeartbeat=now;Serial.println("[ALIVE] Operate keys, or send s.");}
  delay(1);
}

