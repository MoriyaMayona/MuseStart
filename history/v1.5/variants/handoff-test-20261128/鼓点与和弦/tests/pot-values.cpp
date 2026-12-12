#include <cassert>
#include <iostream>
#include <set>
#include "../firmware/DrumController/PotValue.h"
int main(){
 PotValue tempo(40,180),volume(0,100),reverse(40,180,0,4095,true),calibrated(0,100,100,3900);
 assert(tempo.update(0)&&tempo.value()==40);assert(volume.update(0)&&volume.value()==0);
 assert(reverse.update(0)&&reverse.value()==180);assert(calibrated.update(0)&&calibrated.value()==0);
 std::set<int> tempos,volumes;tempos.insert(40);volumes.insert(0);int lastT=40,lastV=0;
 for(int raw=0;raw<=4095;raw++){
  tempo.update(raw);volume.update(raw);
  assert(tempo.value()>=lastT&&volume.value()>=lastV);lastT=tempo.value();lastV=volume.value();
  assert(lastT>=40&&lastT<=180&&lastV>=0&&lastV<=100);tempos.insert(lastT);volumes.insert(lastV);
 }
 for(int i=0;i<100;i++){tempo.update(4095);volume.update(4095);reverse.update(4095);calibrated.update(4095);}
 tempos.insert(tempo.value());volumes.insert(volume.value());assert(tempo.value()==180&&volume.value()==100);assert(reverse.value()==40&&calibrated.value()==100);
 assert(tempos.size()==141&&volumes.size()==101);
 PotValue quiet(40,180);quiet.update(2048);const int center=quiet.value();
 for(int i=0;i<10000;i++){assert(!quiet.update(2048+(i%2?12:-12)));assert(quiet.value()==center);}
 PotValue smooth(0,100);smooth.update(0);for(int i=0;i<3;i++)smooth.update(4095);assert(smooth.value()>0&&smooth.value()<100);
 for(int i=0;i<100;i++)smooth.update(4095);assert(smooth.value()==100);
 for(int i=0;i<100;i++)smooth.update(-500);assert(smooth.value()==0);
 for(int i=0;i<100;i++)smooth.update(9000);assert(smooth.value()==100);
 PotValue spikes(40,180);spikes.update(2048);
 for(int i=0;i<100;i++){assert(!spikes.update(0));assert(!spikes.update(4095));for(int j=0;j<5;j++)assert(!spikes.update(2048));}
 std::cout<<"PASS pots: all 141 BPM and 101 percent values reachable, monotonic, bounded, endpoint snap, calibrated/reverse, 10000 jitter samples and smoothing\n";
}
