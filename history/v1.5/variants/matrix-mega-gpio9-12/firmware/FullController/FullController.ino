#include <Arduino.h>
#include <string.h>
#include "Controls.h"
#include "PotValue.h"
#include "FullMcp.h"
FullMcp mcp;
PotValue tonicPot(0,11),meterPot(0,7),modePot(0,7);
uint32_t lastHarmonySample=0;
bool tonicDirty=false,meterDirty=false,modeDirty=false;
// ESP32-S3; internal pull-ups; all switch commons connect to ESP GND.
constexpr uint8_t ENCODER_A=10, ENCODER_B=11;
constexpr uint8_t DRUM_PINS[3]={4,5,6};
constexpr uint8_t TRANSPORT_PIN=7;
constexpr uint8_t TEMPO_PIN=1, VOLUME_PIN=2;
constexpr int TEMPO_RAW_MIN=0, TEMPO_RAW_MAX=4095, VOLUME_RAW_MIN=0, VOLUME_RAW_MAX=4095;
constexpr bool TEMPO_REVERSED=false, VOLUME_REVERSED=false;
PotValue tempoPot(40,180,TEMPO_RAW_MIN,TEMPO_RAW_MAX,TEMPO_REVERSED);
PotValue volumePot(0,100,VOLUME_RAW_MIN,VOLUME_RAW_MAX,VOLUME_REVERSED);
uint32_t lastPotSample=0,lastPotSend=0;
bool tempoDirty=false,volumeDirty=false;
uint32_t lastInputs=0,timbrePressCount=0;
int tempoRaw=0,volumeRaw=0,tempoSentRaw=-1,volumeSentRaw=-1;
constexpr uint8_t TIMBRE_A=12, TIMBRE_B=13, TIMBRE_SW=14;
constexpr int TIMBRE_DIRECTION=1;
constexpr int TIMBRE_TRANSITIONS_PER_DETENT=4;
constexpr int ENCODER_DIRECTION=1; // If clockwise goes backward, change to -1.
constexpr int TRANSITIONS_PER_DETENT=4; // If two detents produce one step, use 2.
EncoderSteps* encoder;
EncoderSteps* timbreEncoder;
PressEdge* timbreSwitch;
PressEdge* transportSwitch;
PressEdge* buttons[3];
uint32_t lastReady=0;
char command[32]; uint8_t commandLength=0; bool overflow=false;
uint8_t encoderState(){return (digitalRead(ENCODER_A)<<1)|digitalRead(ENCODER_B);}
uint8_t timbreState(){return (digitalRead(TIMBRE_A)<<1)|digitalRead(TIMBRE_B);}
void ready(){if(Serial)Serial.println("{\"device\":\"drum-controller\",\"version\":1,\"type\":\"ready\",\"profile\":\"full-20261128\",\"features\":[\"timbre\",\"transport\",\"pots\",\"inputs\",\"settings\",\"matrix\",\"chords\",\"record\"]}");}
void sendTempo(){if(Serial){Serial.printf("{\"type\":\"tempo\",\"bpm\":%d,\"raw\":%d}\n",tempoPot.value(),tempoPot.raw());tempoSentRaw=tempoPot.raw();tempoDirty=false;}}
void sendVolume(){if(Serial){Serial.printf("{\"type\":\"volume\",\"percent\":%d,\"raw\":%d}\n",volumePot.value(),volumePot.raw());volumeSentRaw=volumePot.raw();volumeDirty=false;}}
void samplePots(uint32_t now){
  if(uint32_t(now-lastPotSample)>=5){
    lastPotSample=now;
    tempoRaw=analogRead(TEMPO_PIN);volumeRaw=analogRead(VOLUME_PIN);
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
 if(all||tonicDirty){Serial.printf("{\"type\":\"setting\",\"key\":\"tonic\",\"value\":%d,\"raw\":%d}\n",tonicPot.value(),tonicPot.raw());tonicDirty=false;}
 if(all||meterDirty){Serial.printf("{\"type\":\"setting\",\"key\":\"meter\",\"value\":\"%s\",\"raw\":%d}\n",FullPins::METERS[meterPot.value()],meterPot.raw());meterDirty=false;}
 if(all||modeDirty){Serial.printf("{\"type\":\"setting\",\"key\":\"scale\",\"value\":\"%s\",\"raw\":%d}\n",FullPins::MODES[modePot.value()],modePot.raw());modeDirty=false;}
}
void harmonyPots(uint32_t now){if(uint32_t(now-lastHarmonySample)<20)return;lastHarmonySample=now;
 if(tonicPot.update(analogRead(15)))tonicDirty=true;
 if(meterPot.update(analogRead(16)))meterDirty=true;
 if(modePot.update(analogRead(17)))modeDirty=true;
 sendHarmony(false);
}

void setup(){
  pinMode(ENCODER_A,INPUT_PULLUP);pinMode(ENCODER_B,INPUT_PULLUP);
  encoder=new EncoderSteps(encoderState(),TRANSITIONS_PER_DETENT);
  for(int i=0;i<3;i++){pinMode(DRUM_PINS[i],INPUT_PULLUP);buttons[i]=new PressEdge(digitalRead(DRUM_PINS[i]));}
  pinMode(TIMBRE_A,INPUT_PULLUP);pinMode(TIMBRE_B,INPUT_PULLUP);pinMode(TIMBRE_SW,INPUT_PULLUP);
  timbreEncoder=new EncoderSteps(timbreState(),TIMBRE_TRANSITIONS_PER_DETENT);
  timbreSwitch=new PressEdge(digitalRead(TIMBRE_SW));
  pinMode(TRANSPORT_PIN,INPUT_PULLUP);
  transportSwitch=new PressEdge(digitalRead(TRANSPORT_PIN));
  pinMode(TEMPO_PIN,INPUT);pinMode(VOLUME_PIN,INPUT);
  analogReadResolution(12);
  analogSetPinAttenuation(TEMPO_PIN,ADC_11db);analogSetPinAttenuation(VOLUME_PIN,ADC_11db);
  tempoPot.update(analogRead(TEMPO_PIN));volumePot.update(analogRead(VOLUME_PIN));
  Serial.begin(115200); // Never wait for a PC; scanning starts immediately.
  for(int pin : {15,16,17}){pinMode(pin,INPUT);analogSetPinAttenuation(pin,ADC_11db);}
  tonicPot.update(analogRead(15));meterPot.update(analogRead(16));modePot.update(analogRead(17));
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
  const int step=encoder->update(encoderState())*ENCODER_DIRECTION;
  if(step && Serial)Serial.printf("{\"type\":\"style\",\"delta\":%d}\n",step);
  for(int i=0;i<3;i++)if(buttons[i]->update(digitalRead(DRUM_PINS[i]),now) && Serial)
    Serial.printf("{\"type\":\"drum\",\"number\":%d}\n",i+1);
  if(transportSwitch->update(digitalRead(TRANSPORT_PIN),now) && Serial)
    Serial.println("{\"type\":\"transport-toggle\"}");
  samplePots(now);harmonyPots(now);mcp.update(now);
  if(uint32_t(now-lastInputs)>=100 && Serial){
    lastInputs=now;
    Serial.printf("{\"type\":\"inputs\",\"tempo\":%d,\"volume\":%d,\"ft\":%d,\"fv\":%d,\"sw\":%d,\"a\":%d,\"b\":%d,\"presses\":%lu}\n",tempoRaw,volumeRaw,tempoPot.raw(),volumePot.raw(),digitalRead(TIMBRE_SW),digitalRead(TIMBRE_A),digitalRead(TIMBRE_B),(unsigned long)timbrePressCount);
  }
  delayMicroseconds(100);
}
