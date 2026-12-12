from pathlib import Path
p=Path(__file__).parent
source=p.parent/'交接包测试_20261128/鼓点与和弦/firmware/DrumController/DrumController.ino'
s=source.read_text(encoding='utf-8-sig')
s=s.replace('#include "PotValue.h"','#include "PotValue.h"\n#include "FullMcp.h"\nFullMcp mcp;\nPotValue tonicPot(0,11),meterPot(0,7),modePot(0,7);\nuint32_t lastHarmonySample=0;\nbool tonicDirty=false,meterDirty=false,modeDirty=false;')
old='void ready(){if(Serial)Serial.println('
start=s.index(old);end=s.index('\n',start)
s=s[:start]+'''void ready(){if(Serial)Serial.println("{\\"device\\":\\"drum-controller\\",\\"version\\":1,\\"type\\":\\"ready\\",\\"profile\\":\\"full-20261128\\",\\"features\\":[\\"timbre\\",\\"transport\\",\\"pots\\",\\"inputs\\",\\"settings\\",\\"matrix\\",\\"chords\\",\\"record\\"]}");}'''+s[end:]
extra='''
void sendHarmony(bool all=false){
 if(all||tonicDirty){Serial.printf("{\\"type\\":\\"setting\\",\\"key\\":\\"tonic\\",\\"value\\":%d,\\"raw\\":%d}\\n",tonicPot.value(),tonicPot.raw());tonicDirty=false;}
 if(all||meterDirty){Serial.printf("{\\"type\\":\\"setting\\",\\"key\\":\\"meter\\",\\"value\\":\\"%s\\",\\"raw\\":%d}\\n",FullPins::METERS[meterPot.value()],meterPot.raw());meterDirty=false;}
 if(all||modeDirty){Serial.printf("{\\"type\\":\\"setting\\",\\"key\\":\\"scale\\",\\"value\\":\\"%s\\",\\"raw\\":%d}\\n",FullPins::MODES[modePot.value()],modePot.raw());modeDirty=false;}
}
void harmonyPots(uint32_t now){if(uint32_t(now-lastHarmonySample)<20)return;lastHarmonySample=now;
 if(tonicPot.update(analogRead(15)))tonicDirty=true;
 if(meterPot.update(analogRead(16)))meterDirty=true;
 if(modePot.update(analogRead(17)))modeDirty=true;
 sendHarmony();
}
'''
s=s.replace('void setup(){',extra+'\nvoid setup(){')
s=s.replace('Serial.begin(115200); // Never wait for a PC; scanning starts immediately.', '''Serial.begin(115200); // Never wait for a PC; scanning starts immediately.
  for(int pin : {15,16,17}){pinMode(pin,INPUT);analogSetPinAttenuation(pin,ADC_11db);}
  tonicPot.update(analogRead(15));meterPot.update(analogRead(16));modePot.update(analogRead(17));
  ready();mcp.begin();''')
s=s.replace('ready();sendTempo();sendVolume();','ready();sendTempo();sendVolume();sendHarmony(true);mcp.diagnostics();mcp.snapshot();')
s=s.replace('commandLength=0;overflow=false;\n    }else', '''if(!overflow && (strcmp(command,"MCP")==0||strcmp(command,"s")==0)){ready();mcp.diagnostics();mcp.snapshot();}
      commandLength=0;overflow=false;
    }else''')
s=s.replace('samplePots(now);','samplePots(now);harmonyPots(now);mcp.update(now);')
(p/'firmware/FullController/FullController.ino').write_text(s,encoding='utf-8')
