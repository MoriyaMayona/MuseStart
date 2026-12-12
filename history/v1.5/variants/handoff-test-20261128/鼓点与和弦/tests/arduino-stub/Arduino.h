#pragma once
#include <stdint.h>
#include <string>
#include <vector>
#include <cstdarg>
#include <cstdio>
constexpr int INPUT_PULLUP=2, INPUT=1, ADC_11db=11;
extern int testAdc[50],testAttenuation[50],testAdcBits;
inline int analogRead(int pin){return testAdc[pin];}
inline void analogReadResolution(int bits){testAdcBits=bits;}
inline void analogSetPinAttenuation(int pin,int attenuation){testAttenuation[pin]=attenuation;}
extern uint32_t testNow;
extern int testPins[50];
extern int testModes[50];
inline int digitalRead(int pin){return testPins[pin];}
inline void pinMode(int pin,int mode){testModes[pin]=mode;}
inline uint32_t millis(){return testNow;}
inline void delayMicroseconds(int){}
struct MockSerial {
  std::vector<std::string> lines;std::string rx;int baud=0;
  void begin(int rate){baud=rate;}
  explicit operator bool() const{return true;}
  int available(){return int(rx.size());}
  char read(){char c=rx[0];rx.erase(0,1);return c;}
  void println(const char* s){lines.emplace_back(s);}
  void printf(const char* fmt,...){char out[256];va_list args;va_start(args,fmt);vsnprintf(out,sizeof(out),fmt,args);va_end(args);lines.emplace_back(out);}
};
extern MockSerial Serial;
