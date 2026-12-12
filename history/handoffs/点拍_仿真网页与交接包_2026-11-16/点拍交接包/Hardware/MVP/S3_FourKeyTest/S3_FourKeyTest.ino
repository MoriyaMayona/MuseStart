#include <Arduino.h>
// COM -> GPIO4/5/6/7 respectively; NO -> GND; NC unconnected.
// Adjust GPIO numbers below to match actual wiring.
constexpr uint8_t PINS[4] = {4,5,6,7};
bool raw[4], stable[4];
uint32_t changed[4], heartbeat = 0;
void show(uint8_t i) {
  Serial.print("KEY"); Serial.print(i+1);
  Serial.print(" GPIO"); Serial.print(PINS[i]);
  Serial.print(" = ");
  Serial.println(stable[i] == LOW ? "CLOSED (0)" : "OPEN (1)");
}
void showAll() { for (uint8_t i=0;i<4;i++) show(i); }
void setup() {
  Serial.begin(115200);
  delay(1500);
  for(uint8_t i=0;i<4;i++) {
    pinMode(PINS[i],INPUT_PULLUP);
    raw[i]=stable[i]=digitalRead(PINS[i]);
    changed[i]=millis();
  }
  Serial.println("DianPai S3 four-key test. Send s for all states.");
  showAll();
}
void loop() {
  uint32_t now=millis();
  for(uint8_t i=0;i<4;i++) {
    bool reading=digitalRead(PINS[i]);
    if(reading!=raw[i]) {raw[i]=reading;changed[i]=now;}
    if(uint32_t(now-changed[i])>=25 && stable[i]!=raw[i]) {
      stable[i]=raw[i];show(i);
    }
  }
  while(Serial.available()>0) {
    char c=Serial.read();if(c=='s'||c=='S') showAll();
  }
  if(uint32_t(now-heartbeat)>=5000) {
    heartbeat=now;Serial.println("[ALIVE] Send s for states.");
  }
  delay(1);
}
