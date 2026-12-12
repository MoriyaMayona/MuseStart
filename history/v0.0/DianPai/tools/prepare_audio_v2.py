from pathlib import Path
import wave,array,math,json,hashlib
root=Path(__file__).resolve().parents[1];raw=root/'audio-originals';out=root/'DianPaiUnity/Assets/DianPai/Audio'
def read(p):
 with wave.open(str(p),'rb') as w:
  rate=w.getframerate();channels=w.getnchannels();a=array.array('h',w.readframes(w.getnframes()))
 return [sum(a[i:i+channels])/channels/32768 for i in range(0,len(a),channels)],rate
def process(source,name,peak,duration=None,bright=False,kick=False):
 a,rate=read(raw/source);maximum=max(abs(x) for x in a)
 active=[i for i,v in enumerate(a) if abs(v)>maximum*.001]
 a=a[max(0,active[0]-int(.001*rate)):min(len(a),active[-1]+int(.025*rate))]
 if duration:a=a[:int(duration*rate)]
 if bright:
  low=0.;z=[];alpha=math.exp(-2*math.pi*2600/rate)
  for i,v in enumerate(a):low=(1-alpha)*v+alpha*low;z.append((v-low)*math.exp(-i/rate/0.065))
  a=z
 if kick:
  a=[v*math.exp(-i/rate/0.4)+.12*math.sin(2*math.pi*1700*i/rate)*math.exp(-i/rate/.005) for i,v in enumerate(a)]
 maximum=max(abs(x) for x in a) or 1
 a=[v/maximum*peak*min(1,i/(rate*.0006), (len(a)-1-i)/(rate*.012)) for i,v in enumerate(a)]
 pcm=array.array('h',(round(max(-1,min(1,v))*32767) for v in a))
 with wave.open(str(out/(name+'.wav')),'wb') as w:w.setparams((1,2,rate,0,'NONE','not compressed'));w.writeframes(pcm.tobytes())
 return dict(file=name+'.wav',source_file=source,seconds=len(a)/rate,peak=max(abs(v) for v in a),sha256=hashlib.sha256((out/(name+'.wav')).read_bytes()).hexdigest().upper(),source_sha256=hashlib.sha256((raw/source).read_bytes()).hexdigest().upper())
records=[process('open_hat_long.wav','open_hat',.55,1.1),process('closed_hat.wav','closed_hat',.42,.095,bright=True),process('clap.wav','clap',.48,.4),process('kick_variant.wav','kick',.86,.45,kick=True)]
originals={'open_hat.wav':'oh8/OH75.WAV','closed_hat.wav':'ch8/CH.WAV','clap.wav':'cp8/CP.WAV','kick.wav':'bd8/BD7510.WAV'}
for r in records:r.update(original=originals[r['file']],commit='85fbecf1bec32553395625ea659e2a56dfd7c0e1',license='CC0-1.0',author='Michael Fischer / Technopolis; tidalcycles/sounds-tr808-fischer',processing='Trim, fade and level calibration; closed hat high-pass/short decay; kick short transient enhancement. Script: tools/prepare_audio_v2.py')
(out/'provenance.json').write_text(json.dumps(records,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(records,ensure_ascii=False,indent=2))
