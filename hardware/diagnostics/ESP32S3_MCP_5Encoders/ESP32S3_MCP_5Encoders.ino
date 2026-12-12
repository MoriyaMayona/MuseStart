#include <Arduino.h>
#include <Wire.h>
// MCP23017, power-cycle before running. SDA=40, SCL=41.
// Original wiring: encoder 1 SW=PA7; encoder 5 DT=PB7.
// All module power pins connect in parallel to 3V3/GND.

const uint8_t swPins[5] = {7, 4, 8, 11, 14};
const uint8_t dtPins[5] = {6, 3, 9, 12, 15};
const uint8_t clkPins[5] = {5, 2, 10, 13, 1};
const int8_t lut[16] = {0,-1,1,0, 1,0,0,-1, -1,0,0,1, 0,1,-1,0};
uint8_t address = 0;
uint8_t prevAB[5];
int movement[5] = {};
long counts[5] = {};
bool rawButton[5], stableButton[5];
uint32_t changedAt[5] = {};
bool ready = false;

bool writeReg(uint8_t reg, uint8_t value) {
  Wire.beginTransmission(address);
  Wire.write(reg); Wire.write(value);
  return Wire.endTransmission() == 0;
}
bool readPorts(uint16_t &value) {
  Wire.beginTransmission(address); Wire.write(0x12);
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom(address, (uint8_t)2) != 2) return false;
  uint8_t a = Wire.read(), b = Wire.read();
  value = a | (uint16_t(b) << 8);
  return true;
}
bool level(uint16_t ports, uint8_t pin) {
  return (ports >> pin) & 1;
}
uint8_t ab(uint16_t ports, int i) {
  return (level(ports, clkPins[i]) << 1) | level(ports, dtPins[i]);
}
void setup() {
  Serial.begin(115200); delay(1500);
  Serial.println("[1] FIVE_ENCODERS_DIAG_V2 started"); Serial.flush();

  Serial.println("[2] Starting I2C: SDA40 SCL41"); Serial.flush();
  Wire.setTimeOut(50);
  if (!Wire.begin(40, 41, 100000)) {
    Serial.println("ERROR: Wire.begin failed"); return;
  }
  Serial.println("[3] I2C initialized"); Serial.flush();
  int found = 0;
  Serial.println("Scanning I2C: SDA=GPIO40 SCL=GPIO41, 100kHz...");
  for (uint8_t a = 1; a < 127; ++a) {
    Wire.beginTransmission(a);
    if (Wire.endTransmission() == 0) {
      if (a >= 0x20 && a <= 0x27) { address = a; ++found; }
      Serial.printf("I2C device: 0x%02X\n", a);
    }
  }
  if (found != 1) {
    Serial.printf("MCP-range devices found: %d (expected 1).\n", found);
    Serial.println("Check 3V3/GND, SDA40/SCL41, RESET high, address pins and I2C pull-ups. Reset board to rescan.");
    return;
  }
  // BANK=0, sequential addressing. All pins are inputs for this wiring test.
  bool ok = writeReg(0x0A, 0x00);
  ok &= writeReg(0x14, 0); ok &= writeReg(0x15, 0);
  ok &= writeReg(0x00, 0xFF); ok &= writeReg(0x01, 0xFF);
  ok &= writeReg(0x02, 0); ok &= writeReg(0x03, 0);
  ok &= writeReg(0x04, 0); ok &= writeReg(0x05, 0);
  ok &= writeReg(0x0C, 0xFF); ok &= writeReg(0x0D, 0xFF);
  uint16_t ports;
  if (!ok || !readPorts(ports)) {
    Serial.println("ERROR: MCP initialization failed."); return;
  }
  for (int i=0; i<5; ++i) {
    prevAB[i] = ab(ports, i);
    rawButton[i] = stableButton[i] = level(ports, swPins[i]);
  }
  ready = true;
  Serial.println("Ready. Rotate E1..E5; press to reset its count. Serial: 115200.");
}
void loop() {
  static uint32_t heartbeatAt = 0;
  if (millis() - heartbeatAt >= 2000) {
    heartbeatAt = millis();
    Serial.printf("[alive] MCP ready=%d\n", ready);
  }
  if (!ready) { delay(10); return; }
  uint16_t ports;
  if (!readPorts(ports)) {
    Serial.println("ERROR: I2C read failed. Check wires, then reset board.");
    ready = false; return;
  }
  bool report = false;
  uint32_t now = millis();
  for (int i=0; i<5; ++i) {
    uint8_t current = ab(ports, i);
    if (current != prevAB[i]) {
      if ((current ^ prevAB[i]) == 3) movement[i] = 0;
      else movement[i] += lut[(prevAB[i] << 2) | current];
      prevAB[i] = current;
      // One count per full quadrature cycle; some knobs have two detents per cycle.
      if (movement[i] >= 4 || movement[i] <= -4) {
        counts[i] += movement[i] > 0 ? 1 : -1;
        movement[i] = 0; report = true;
      }
    }
    bool button = level(ports, swPins[i]);
    if (button != rawButton[i]) { rawButton[i]=button; changedAt[i]=now; }
    if (now-changedAt[i]>=30 && button!=stableButton[i]) {
      stableButton[i]=button;
      Serial.printf("E%d %s\n", i+1, button ? "RELEASE" : "PRESS (reset)");
      if (!button) { counts[i]=0; movement[i]=0; report=true; }
    }
  }
  // Bound serial traffic so printing does not dominate input polling.
  static uint32_t lastPrint=0;
  static bool pending=false;
  pending |= report;
  if (pending && now-lastPrint>=50) {
    Serial.printf("E1=%ld E2=%ld E3=%ld E4=%ld E5=%ld\n", counts[0],counts[1],counts[2],counts[3],counts[4]);
    pending=false; lastPrint=now;
  }
}





