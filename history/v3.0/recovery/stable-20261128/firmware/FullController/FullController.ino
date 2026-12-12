#include <Arduino.h>
#include <string.h>
#include "Controls.h"
#include "PotValue.h"
#include "FullMcp.h"
FullMcp mcp;
PotValue tonicPot(0, sizeof(FullPins::TONICS) / sizeof(FullPins::TONICS[0]) - 1);
PotValue meterPot(0, sizeof(FullPins::METERS) / sizeof(FullPins::METERS[0]) - 1);
PotValue scalePot(0,100);
uint8_t scaleIndex=0;
uint32_t lastHarmonySample=0;
bool tonicDirty=false,meterDirty=false,modeDirty=false;
// ESP32-S3; internal pull-ups; all switch commons connect to ESP GND.
constexpr int TEMPO_RAW_MIN=0, TEMPO_RAW_MAX=4095, VOLUME_RAW_MIN=0, VOLUME_RAW_MAX=4095;
constexpr bool TEMPO_REVERSED=false, VOLUME_REVERSED=false;
PotValue tempoPot(40,180,TEMPO_RAW_MIN,TEMPO_RAW_MAX,TEMPO_REVERSED);
PotValue volumePot(0,100,VOLUME_RAW_MIN,VOLUME_RAW_MAX,VOLUME_REVERSED);
uint32_t lastPotSample=0,lastPotSend=0;
bool tempoDirty=false,volumeDirty=false;
uint32_t lastInputs=0,timbrePressCount=0,styleSteps=0;
int tempoRaw=0,volumeRaw=0,tempoSentRaw=-1,volumeSentRaw=-1;
using FullPins::TIMBRE_A;
using FullPins::TIMBRE_B;
using FullPins::TIMBRE_SW;
using FullPins::STYLE_A;
using FullPins::STYLE_B;
constexpr int TIMBRE_DIRECTION=1;
constexpr int TIMBRE_TRANSITIONS_PER_DETENT=4;
EncoderSteps* timbreEncoder;
EncoderSteps* styleEncoder;
PressEdge* timbreSwitch;
uint32_t lastReady=0;
char command[32]; uint8_t commandLength=0; bool overflow=false;
uint8_t timbreState(){return (digitalRead(TIMBRE_A)<<1)|digitalRead(TIMBRE_B);}
uint8_t styleState(){return (digitalRead(STYLE_A)<<1)|digitalRead(STYLE_B);}
void ready(){if(Serial)Serial.println("{\"device\":\"drum-controller\",\"version\":1,\"type\":\"ready\",\"profile\":\"peripherals-20261128\",\"features\":[\"timbre\",\"transport\",\"pots\",\"inputs\",\"settings\",\"chords\",\"record\",\"mcp-buttons\",\"knobs-15-18-8\",\"style-42-41\"]}");}
void sendTempo(){if(Serial){Serial.printf("{\"type\":\"tempo\",\"bpm\":%d,\"raw\":%d}\n",tempoPot.value(),tempoPot.raw());tempoSentRaw=tempoPot.raw();tempoDirty=false;}}
void sendVolume(){if(Serial){Serial.printf("{\"type\":\"volume\",\"percent\":%d,\"raw\":%d}\n",volumePot.value(),volumePot.raw());volumeSentRaw=volumePot.raw();volumeDirty=false;}}
void samplePots(uint32_t now){
  if(uint32_t(now-lastPotSample)>=5){
    lastPotSample=now;
    tempoRaw=analogRead(FullPins::TEMPO);volumeRaw=analogRead(FullPins::VOLUME);
    if(tempoPot.update(tempoRaw))tempoDirty=true;
    if(abs(tempoPot.raw()-tempoSentRaw)>=8)tempoDirty=true;
    if(volumePot.update(volumeRaw))volumeDirty=true;
    if(abs(volumePot.raw()-volumeSentRaw)>=8)volumeDirty=true;
  }
  if(uint32_t(now-lastPotSend)>=80 && Serial){
    lastPotSend=now;if(tempoDirty)sendTempo();if(volumeDirty)sendVolume();
  }
}

void sendHarmony(bool all){
 if(all||tonicDirty){Serial.printf("{\"type\":\"setting\",\"key\":\"tonic\",\"value\":%d,\"raw\":%d}\n",FullPins::TONICS[tonicPot.value()],tonicPot.raw());tonicDirty=false;}
 if(all||meterDirty){Serial.printf("{\"type\":\"setting\",\"key\":\"meter\",\"value\":\"%s\",\"raw\":%d}\n",FullPins::METERS[meterPot.value()],meterPot.raw());meterDirty=false;}
 if(all||modeDirty){Serial.printf("{\"type\":\"setting\",\"key\":\"scale\",\"value\":\"%s\",\"raw\":%d}\n",FullPins::MODES[scaleIndex],scalePot.raw());modeDirty=false;}
}
void harmonyPots(uint32_t now){if(uint32_t(now-lastHarmonySample)<20)return;lastHarmonySample=now;
 if(tonicPot.update(analogRead(FullPins::TONIC)))tonicDirty=true;
 if(meterPot.update(analogRead(FullPins::METER)))meterDirty=true;
 scalePot.update(analogRead(FullPins::SCALE));
 const uint8_t nextScale=scaleIndex ? scalePot.value()>=48 : scalePot.value()>52;
 if(nextScale!=scaleIndex){scaleIndex=nextScale;modeDirty=true;}
 sendHarmony(false);
}

void setup(){
  pinMode(TIMBRE_A,INPUT_PULLUP);pinMode(TIMBRE_B,INPUT_PULLUP);pinMode(TIMBRE_SW,INPUT_PULLUP);
  timbreEncoder=new EncoderSteps(timbreState(),TIMBRE_TRANSITIONS_PER_DETENT);
  timbreSwitch=new PressEdge(digitalRead(TIMBRE_SW));
  pinMode(STYLE_A,INPUT_PULLUP);pinMode(STYLE_B,INPUT_PULLUP);
  styleEncoder=new EncoderSteps(styleState());
  analogReadResolution(12);
  for(int pin : {FullPins::TEMPO,FullPins::VOLUME,FullPins::TONIC,FullPins::METER,FullPins::SCALE}){
    pinMode(pin,INPUT);
    analogSetPinAttenuation(pin,ADC_11db);
  }
  tempoRaw=analogRead(FullPins::TEMPO);volumeRaw=analogRead(FullPins::VOLUME);
  tempoPot.update(tempoRaw);volumePot.update(volumeRaw);
  tonicPot.update(analogRead(FullPins::TONIC));meterPot.update(analogRead(FullPins::METER));
  scalePot.update(analogRead(FullPins::SCALE));scaleIndex=scalePot.value()>=50;
  Serial.begin(115200); // Never wait for a PC; scanning starts immediately.
  ready();mcp.begin();
}
void loop(){
  const uint32_t now=millis();
  if(uint32_t(now-lastReady)>=2000){ready();lastReady=now;}
  while(Serial.available()){
    char c=Serial.read();
    if(c=='\n'){
      command[commandLength]='\0';if(!overflow && strcmp(command,"HELLO")==0){ready();sendTempo();sendVolume();sendHarmony(true);mcp.diagnostics();mcp.snapshot();}
      if(!overflow && (strcmp(command,"MCP")==0||strcmp(command,"s")==0)){ready();mcp.diagnostics();mcp.snapshot();}
      commandLength=0;overflow=false;
    }else if(c!='\r'){
      if(commandLength<sizeof(command)-1)command[commandLength++]=c;else overflow=true;
    }
  }
  // Send a stable press before rotation in the same scan: the page owns the target.
  if(timbreSwitch->update(digitalRead(TIMBRE_SW),now)){
    timbrePressCount++;if(Serial)Serial.println("{\"type\":\"timbre-target\"}");
  }
  const int timbreStep=timbreEncoder->update(timbreState())*TIMBRE_DIRECTION;
  if(timbreStep && Serial)Serial.printf("{\"type\":\"timbre\",\"delta\":%d}\n",timbreStep);
  const int styleStep=styleEncoder->update(styleState());
  if(styleStep){
    styleSteps++;
    if(Serial)Serial.printf("{\"type\":\"style\",\"delta\":%d}\n",styleStep);
  }
  samplePots(now);harmonyPots(now);mcp.update(now);
  if(uint32_t(now-lastInputs)>=100 && Serial){
    lastInputs=now;
    Serial.printf("{\"type\":\"inputs\",\"tempo\":%d,\"volume\":%d,\"ft\":%d,\"fv\":%d,\"sw\":%d,\"a\":%d,\"b\":%d,\"presses\":%lu,\"tonic\":%d,\"scale\":%d,\"meter\":%d,\"styleA\":%d,\"styleB\":%d,\"styleSteps\":%lu}\n",tempoRaw,volumeRaw,tempoPot.raw(),volumePot.raw(),digitalRead(TIMBRE_SW),digitalRead(TIMBRE_A),digitalRead(TIMBRE_B),(unsigned long)timbrePressCount,tonicPot.raw(),scalePot.raw(),meterPot.raw(),digitalRead(STYLE_A),digitalRead(STYLE_B),(unsigned long)styleSteps);
  }
  delayMicroseconds(100);
}
