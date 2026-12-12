#pragma once
#include <stdint.h>
// A full quadrature cycle is four valid transitions. Reversing cancels bounce.
class EncoderSteps {
  uint8_t previous; int accumulator=0; const int threshold;
public:
  EncoderSteps(uint8_t initial, int transitions=4):previous(initial),threshold(transitions){}
  int update(uint8_t current) {
    static const int8_t table[16]={0,1,-1,0,-1,0,0,1,1,0,0,-1,0,-1,1,0};
    uint8_t changed=previous^current;
    if(changed==3) accumulator=0; // Missed/invalid pair: never invent a turn.
    else accumulator+=table[(previous<<2)|current];
    previous=current;
    if(accumulator>=threshold){accumulator=0;return 1;}
    if(accumulator<=-threshold){accumulator=0;return -1;}
    return 0;
  }
};
class PressEdge {
  bool stable,raw; uint32_t changedAt=0;
public:
  explicit PressEdge(bool initial):stable(initial),raw(initial){}
  bool update(bool high,uint32_t now){
    if(high!=raw){raw=high;changedAt=now;}
    if(raw!=stable && uint32_t(now-changedAt)>=25){stable=raw;return !stable;}
    return false;
  }
};
