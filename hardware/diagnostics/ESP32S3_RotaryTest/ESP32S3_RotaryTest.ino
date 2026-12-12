#include <Arduino.h>

// ESP32-S3: CLK -> GPIO4, DT -> GPIO5, SW -> GPIO6
// Module + -> 3V3, GND -> GND. Do not power the module from 5V.
// Serial Monitor: 115200 baud. Enable USB CDC On Boot for native USB.
const uint8_t CLK = 4;
const uint8_t DT = 5;
const uint8_t SW = 6;

long count = 0;
uint8_t previousAB;
int movement = 0;
const int8_t transition[16] = {
  0, -1, 1, 0,
  1, 0, 0, -1,
  -1, 0, 0, 1,
  0, 1, -1, 0
};
bool lastButton = HIGH;
bool stableButton = HIGH;
unsigned long buttonChangedAt = 0;

void setup() {
  pinMode(CLK, INPUT_PULLUP);
  pinMode(DT, INPUT_PULLUP);
  pinMode(SW, INPUT_PULLUP);
  previousAB = (digitalRead(CLK) << 1) | digitalRead(DT);
  Serial.begin(115200);
  delay(1000);
  Serial.println("Ready: rotate to count; press to reset.");
}

void loop() {
  uint8_t currentAB = (digitalRead(CLK) << 1) | digitalRead(DT);
  if (currentAB != previousAB) {
    // Discard invalid two-bit transitions after a missed sample.
    if ((currentAB ^ previousAB) == 3) {
      movement = 0;
    } else {
      movement += transition[(previousAB << 2) | currentAB];
    }
    previousAB = currentAB;
    // Some encoders need two detents for one full signal cycle.
    if (movement >= 4 || movement <= -4) {
      count += (movement > 0) ? 1 : -1;
      movement = 0;
      Serial.print("Count: ");
      Serial.println(count);
    }
  }

  bool button = digitalRead(SW);
  if (button != lastButton) {
    buttonChangedAt = millis();
    lastButton = button;
  }
  if (millis() - buttonChangedAt >= 30 && button != stableButton) {
    stableButton = button;
    if (stableButton == LOW) {
      count = 0;
      movement = 0;
      Serial.println("Pressed: count reset to 0");
    }
  }
}
