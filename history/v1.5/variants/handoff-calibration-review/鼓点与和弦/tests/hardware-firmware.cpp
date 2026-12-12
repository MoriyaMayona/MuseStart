// Host simulation of the complete sketch, not an ESP32 board/toolchain build.
#include <cassert>
#include <iostream>
#include <algorithm>
#include "arduino-stub/Arduino.h"
uint32_t testNow=0;int testPins[50],testModes[50];MockSerial Serial;int testAdc[50],testAttenuation[50],testAdcBits=0;
#include "../firmware/DrumController/DrumController.ino"
int count(const std::string& s){int n=0;for(const auto& l:Serial.lines)if(l.find(s)!=std::string::npos)n++;return n;}
int main(){
 std::fill(testPins,testPins+50,1);std::fill(testAdc,testAdc+50,2048);setup();
 assert(Serial.baud==115200);assert(TIMBRE_A==12&&TIMBRE_B==13&&TIMBRE_SW==14);
 for(int p:{4,5,6,7,10,11,12,13,14})assert(testModes[p]==INPUT_PULLUP);
 Serial.rx="HELLO\n";loop();assert(count("\"features\":[\"timbre\",\"transport\",\"pots\",\"inputs\"]")==1);
 testPins[14]=0;testNow=1;loop();testNow=10;loop();assert(count("timbre-target")==0);
 testNow=26;loop();assert(count("timbre-target")==1);
 testNow=500;loop();assert(count("timbre-target")==1);
 // Simultaneous rotations remain independent, even while the press is held.
 for(int state:{2,0,1,3}){testPins[10]=testPins[12]=(state>>1)&1;testPins[11]=testPins[13]=state&1;testNow++;loop();}
 assert(count("\"type\":\"style\"")==1);assert(count("\"type\":\"timbre\"")==1);assert(count("timbre-target")==1);
 for(int state:{1,0,2,3}){testPins[12]=(state>>1)&1;testPins[13]=state&1;testNow++;loop();}
 assert(count("\"type\":\"timbre\"")==2);assert(count("\"delta\":-1")==1);
 testPins[14]=1;testNow=600;loop();testNow=625;loop();testPins[14]=0;testNow=630;loop();testNow=655;loop();assert(count("timbre-target")==2);
 for(int p:{4,5,6})testPins[p]=0;testNow=700;loop();testNow=725;loop();
 for(int n=1;n<=3;n++)assert(count("\"number\":"+std::to_string(n))==1);
 testNow=900;loop();assert(count("\"type\":\"drum\"")==3);
 assert(TRANSPORT_PIN==7);
 testPins[7]=0;testNow=1000;loop();testPins[7]=1;testNow=1005;loop();testPins[7]=0;testNow=1010;loop();testNow=1034;loop();assert(count("transport-toggle")==0);
 testNow=1035;loop();assert(count("transport-toggle")==1);
 testNow=3500;loop();assert(count("transport-toggle")==1);
 testPins[7]=1;testNow=3510;loop();testNow=3535;loop();testPins[7]=0;testNow=3540;loop();testNow=3565;loop();assert(count("transport-toggle")==2);
 assert(TEMPO_PIN==1&&VOLUME_PIN==2);assert(testModes[1]==INPUT&&testModes[2]==INPUT);assert(testAdcBits==12);assert(testAttenuation[1]==ADC_11db&&testAttenuation[2]==ADC_11db);
 testAdc[1]=4095;testAdc[2]=0;
 for(testNow=3600;testNow<=3900;testNow+=5)loop();
 assert(tempoPot.value()==180&&volumePot.value()==0);assert(count("\"bpm\":180")>0&&count("\"percent\":0")>0);
 const int tempoMessages=count("\"type\":\"tempo\""),volumeMessages=count("\"type\":\"volume\"");
 for(int i=0;i<1000;i++){testNow+=5;loop();}assert(count("\"type\":\"tempo\"")==tempoMessages&&count("\"type\":\"volume\"")==volumeMessages);
 Serial.rx="HELLO\n";loop();assert(count("\"type\":\"tempo\"")==tempoMessages+1&&count("\"type\":\"volume\"")==volumeMessages+1);
 assert(timbrePressCount==2);assert(count("\"type\":\"inputs\"")>0);for(const auto& line:Serial.lines)assert(line.size()<256);
 std::cout<<"PASS full sketch host simulation: pin assignment, pull-ups, handshake, SW debounce/hold/repress, two encoders, three drum buttons, IO7 transport debounce/hold/repress\n";
}
