#pragma once
#include <stdint.h>
// Median-of-five, 1/4 EMA and 0.75-unit hysteresis. update() reports meaningful mapped changes.
class PotValue {
  const int minimum,maximum,rawMin,rawMax;const bool reverse;
  bool initialized=false;int32_t filtered=0;int current=0;
  int samples[5]={0,0,0,0,0};uint8_t cursor=0;
public:
  PotValue(int lo,int hi,int adcLo=0,int adcHi=4095,bool invert=false):minimum(lo),maximum(hi),rawMin(adcLo),rawMax(adcHi),reverse(invert){}
  bool update(int raw){
    if(raw<0)raw=0;if(raw>4095)raw=4095;
    if(!initialized)for(int i=0;i<5;i++)samples[i]=raw;
    samples[cursor]=raw;cursor=(cursor+1)%5;
    int sorted[5];for(int i=0;i<5;i++)sorted[i]=samples[i];
    for(int i=1;i<5;i++){int v=sorted[i],j=i-1;while(j>=0&&sorted[j]>v){sorted[j+1]=sorted[j];j--;}sorted[j+1]=v;}
    const int clean=sorted[2];
    if(!initialized)filtered=clean*256;else filtered=(3*filtered+clean*256+2)/4;
    int32_t v=filtered/256;
    if(v<=rawMin+16)v=rawMin;if(v>=rawMax-16)v=rawMax;
    if(v<rawMin)v=rawMin;if(v>rawMax)v=rawMax;
    int32_t scaled=(v-rawMin)*(maximum-minimum)*256/(rawMax-rawMin);
    if(reverse)scaled=(maximum-minimum)*256-scaled;
    scaled+=minimum*256;
    const int candidate=(scaled+128)/256;
    if(initialized && (candidate==current || (scaled>current*256-192 && scaled<current*256+192)))return false;
    initialized=true;current=candidate;return true;
  }
  int value()const{return current;}
  int raw()const{return filtered/256;}
};
