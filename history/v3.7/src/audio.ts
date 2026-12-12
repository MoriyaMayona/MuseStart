import {matrixColumns,matrixStep} from './matrix-grid.ts';
import {StableEngine} from './stable-engine.ts';
import type { AssetRef,MusicEvent,Settings,Track } from './generated/domain';
import {beatsPerBar,uid} from './model.ts';
import {sourceGroove,overview} from './groove.ts';
import {metronomeGrid} from './recording-flow.ts';
export const scaleNames:Record<string,string>={major:'大调',minor:'自然小调',harmonicMinor:'和声小调',dorian:'多利亚',mixolydian:'混合利底亚',lydian:'利底亚',phrygian:'弗里几亚',locrian:'洛克里亚'};
export const slots=['hihat_open','hihat_closed','clap','kick'];
export interface Sound {track:Track;beat:number;duration:number;midi:number;velocity:number;instrument:AssetRef;slot?:string;gain?:number;presetId?:string;settings?:Settings;}
export function legacy(s:Settings){return {bpm:s.bpm,meter:s.meter,tonic:s.tonic,scale:scaleNames[s.scaleId],style:s.styleId,chordPattern:Number(s.chordPatternId)==99?-1:Number(s.chordPatternId),extension:3,customRoot:7,customType:'属七和弦',customBass:'auto',customInversion:0};}
export function midiFor(s:Settings,index:number):number{return window.ChordRules.pianoMidi(legacy(s),index);}
export function presetBits(style:string,index:number,meter='4/4'):string{
 const [n,d]=meter.split('/').map(Number);return overview(sourceGroove(style,index,meter),slots,Math.min(8,d===8?n:n*2));
}
export function chordHarmony(settings:Settings,slot:number,patternId?:string){const c=window.ChordRules.harmony(legacy(settings),slot);return patternId==='p16-approved-ode-chords'&&slot===1?{...c,root:2,intervals:[0,4,7],bass:2,name:'D'}:c;}
export function compile(events:MusicEvent[],settings:Settings,length:number,track:Track):Sound[]{
 const out:Sound[]=[],sorted=[...events].sort((a,b)=>a.position-b.position||a.sequence-b.sequence);
 for(let i=0;i<sorted.length;i++){
  const e=sorted[i],v=e.value;
  if(v.kind==='note')out.push({track,beat:e.position,duration:v.duration,midi:v.midi,velocity:v.velocity,instrument:v.instrument});
  if(v.kind==='chord'){
   const end=sorted.slice(i+1).find(n=>n.value.kind==='chord'||n.value.kind==='chordStop')?.position??length;
   const c=chordHarmony(settings,v.slot,v.pattern.id);
   for(let half=0;e.position+half/2<end;half++)window.LegacyPatterns.emit(legacy(settings),c,half,0,(midi:number,seconds:number,duration:number,velocity:number)=>{
    const beat=e.position+half/2+seconds*settings.bpm/60;
    if(beat<end)out.push({track,beat,duration:Math.min(duration*settings.bpm/60,end-beat),midi,velocity,instrument:v.instrument});
   });
  }
  if(v.kind==='drumConfig'&&v.enabled){
   const end=sorted.slice(i+1).find(n=>n.value.kind==='drumConfig'||n.value.kind==='drumsStop')?.position??length;
   const original=(v as any).sourceGroove;
   if(original){const span=original.barTicks*original.bars/96;for(let base=e.position;base<end;base+=span)for(const hit of original.events){const at=base+hit.tick/96;if(at<end)out.push({track,beat:at,duration:.1,midi:36,velocity:hit.velocity/127,instrument:v.kit,slot:hit.slot,presetId:original.id});}continue;}
   const bar=beatsPerBar(settings.meter),step=matrixStep(settings.meter);
   for(let b=e.position;b<end;b+=bar)for(let row=0;row<4;row++)for(let col=0;col<matrixColumns(settings.meter);col++){
    const at=b+col*step;if(v.bits[row*8+col]==='1'&&at<end)out.push({track,beat:at,duration:.1,midi:36+row,velocity:100/127,instrument:v.kit,slot:slots[row]});
   }
  }
 }
 return out.sort((a,b)=>a.beat-b.beat);
}
export class AudioEngine{
 outputBoost=2;boost:GainNode|null=null;outputLimiter:DynamicsCompressorNode|null=null;recordGate:GainNode|null=null;deadlineSignal:ConstantSourceNode|null=null;
 context:AudioContext|null=null;master:GainNode|null=null;analyser:AnalyserNode|null=null;
 voices=new Set<{stop:(at:number)=>void}>();held=new Map<number,{stop:(at:number)=>void}>();
 queue:Sound[]=[];playStart=0;timer:ReturnType<typeof setInterval>|null=null;next=0;volume=.8;log:Sound[]=[];
 liveGeneration=0;liveTimer:ReturnType<typeof setInterval>|null=null;liveChord:number|null=null;liveDrums=true;
 metroTimer:ReturnType<typeof setInterval>|null=null;metronomeLog:{at:number;strong:boolean}[]=[];
 chordMonitorTimer:ReturnType<typeof setInterval>|null=null;chordMonitorVoices=new Set<{stop:(at:number)=>void}>();
 chokes=new WeakMap<BaseAudioContext,Map<string,{stop:(at:number)=>void}>>();
 stable=new StableEngine();currentSettings:Settings|null=null;lastChordRevision=0;chordRevision=0;
 async triggerChord(index:number,get:()=>{settings:Settings;bits:string;manual:boolean;preset:number}){this.liveChord=index;this.chordRevision++;await this.live(get);}
 async live(get:()=>{settings:Settings;bits:string;manual:boolean;preset:number}){
  const generation=this.liveGeneration;await this.ready(get().settings);if(generation!==this.liveGeneration)return;
  const update=async()=>{
   if(generation!==this.liveGeneration)return;const {settings:s,bits,manual,preset}=get(),W=this.stable.workstation;
   const desired={...legacy(s),tone:s.melodyInstrument.id,kit:s.drumKit.id,drum:preset,matrixEnabled:manual,matrixBits:bits,mode:this.liveDrums?(this.liveChord===null?'drums':'ensemble'):'chords'};
   await W.transaction(async()=>{for(const [key,value]of Object.entries(desired))if(W.getState().selected[key]!==value)await W.operate(key,value);
    if(this.liveChord!==null&&(W.getState().selected.chord!==this.liveChord||this.lastChordRevision!==this.chordRevision)){await W.operate('chord',this.liveChord);this.lastChordRevision=this.chordRevision;}});
   if(generation===this.liveGeneration)await W.operate('loop');
  };
  await update();if(generation!==this.liveGeneration||this.liveTimer)return;
  let updating=false;this.liveTimer=setInterval(()=>{if(updating)return;updating=true;void update().catch(console.error).finally(()=>updating=false);},30);
 }
 liveEmit(e:Sound,at:number,sec:number){if(!this.context||!this.master)return;this.voices.add(this.sound(this.context,this.master,e,Math.max(this.clock(),at),sec));this.log.push(e);if(this.log.length>10000)this.log.splice(0,1000);for(const v of this.voices)if((v as any).endTime<this.clock())this.voices.delete(v);}
 stopLive(){this.liveGeneration++;if(this.liveTimer)clearInterval(this.liveTimer);this.liveTimer=null;this.liveChord=null;if(this.stable.workstation)void this.stable.workstation.operate('stop');}
 async ready(settings:Settings){
  await this.stable.load();const W=this.stable.workstation;await W.hardware.prepareAudio();this.currentSettings=settings;
  this.context=W.debug.context;this.master=W.debug.master;this.analyser=W.debug.analyser;
  if(!this.boost){this.boost=this.context!.createGain();this.boost.gain.value=this.outputBoost;this.master!.disconnect(W.debug.compressor);this.master!.connect(this.boost);this.boost.connect(W.debug.compressor);
   this.outputLimiter=this.context!.createDynamicsCompressor();this.outputLimiter.threshold.value=-2;this.outputLimiter.knee.value=0;this.outputLimiter.ratio.value=20;this.outputLimiter.attack.value=0;this.outputLimiter.release.value=.12;this.recordGate=this.context!.createGain();W.debug.duck.disconnect(this.analyser);W.debug.duck.connect(this.recordGate);this.recordGate.connect(this.outputLimiter);this.outputLimiter.connect(this.analyser!);
  }
  await this.stable.window.SampleBank.prepare(this.context,settings.melodyInstrument.id);await this.stable.window.SampleBank.prepare(this.context,settings.chordInstrument.id);
  await W.operate('volume',this.volume*100);
  if(!(this as any).stableEventsBound){(this as any).stableEventsBound=true;this.stable.window.addEventListener('workstation',(event:any)=>{const e=event.detail;if(e.type==='drum-scheduled')this.log.push({track:'drums',beat:e.tick/96,duration:.1,midi:36,velocity:1,instrument:settings.drumKit,slot:e.slot});if(this.log.length>10000)this.log.splice(0,1000);});}
 }
 setVolume(value:number){this.volume=Math.max(0,Math.min(1,value));if(this.stable.workstation)void this.stable.workstation.operate('volume',this.volume*100);}
 clock(){return this.context?.currentTime??0;}
 sound(context:BaseAudioContext,out:AudioNode,event:Sound,at:number,secondsPerBeat:number){
  const original=this.stable.window;
  if(event.slot){const kit=original.DM.kits.get(event.instrument.id),definition=kit?.instruments[event.slot];if(!definition)throw Error('鼓组音源缺失');let groups=this.chokes.get(context);if(!groups){groups=new Map();this.chokes.set(context,groups);}if(definition.choke){try{groups.get(definition.choke)?.stop(at);}catch{}}const gain=context.createGain();gain.gain.value=(original.MusicBalance.drums[(event.presetId||'matrix')+'/'+event.instrument.id]||.3)*(event.gain??1);gain.connect(out);const voice=original.DM.synth.synths[definition.synth](context,gain,at,event.velocity,definition.params);if(definition.choke)groups.set(definition.choke,voice);return voice;}
  const sourceSettings=event.settings??this.currentSettings;
  const gain=context.createGain();gain.gain.value=event.track==='melody'?2.5:(original.MusicBalance.chords[(sourceSettings?.styleId||'pop')+'/'+(sourceSettings?.meter||'4/4')]||.72);gain.gain.value*=event.gain??1;gain.connect(out);
  return this.stable.workstation.debug.synthChord(context,gain,{tone:event.instrument.id},event.midi,at,event.duration*secondsPerBeat,event.velocity);
 }
 async noteOn(index:number,settings:Settings){await this.ready(settings);this.noteOff(index);const W=this.stable.workstation;for(const key of ['tonic','scale','tone']){const value=key==='tone'?settings.melodyInstrument.id:(legacy(settings) as any)[key];if(W.getState().selected[key]!==value)await W.operate(key,value);}await W.hold(index,'melostart-'+index);this.held.set(index,{stop:()=>W.release(index,'melostart-'+index)});}
 noteOff(index:number){const v=this.held.get(index);if(v){v.stop(this.clock());this.held.delete(index);}}
 stopChordMonitor(){if(this.chordMonitorTimer)clearInterval(this.chordMonitorTimer);this.chordMonitorTimer=null;for(const voice of this.chordMonitorVoices){try{voice.stop(this.clock());}catch{}}this.chordMonitorVoices.clear();}
 monitorChord(event:MusicEvent,settings:Settings,start:number,end:number){
  this.stopChordMonitor();const seconds=60/settings.bpm,sounds=compile([{...event,position:0}],settings,Math.max(0,(end-start)/seconds),'chords');let index=0;
  const tick=()=>{while(index<sounds.length&&start+sounds[index].beat*seconds<this.clock()+.12){const sound=sounds[index++],at=start+sound.beat*seconds;if(at>=this.clock()-.03&&at<end&&this.context&&this.master){const voice=this.sound(this.context,this.master,sound,Math.max(at,this.clock()),seconds);this.chordMonitorVoices.add(voice);this.log.push(sound);}}if(this.clock()>=end)this.stopChordMonitor();};this.chordMonitorTimer=setInterval(tick,25);tick();
 }
 async audition(row:number,s:Settings,manualBits?:string){await this.ready(s);if(manualBits!==undefined){const [n,d]=s.meter.split('/').map(Number),count=Math.min(8,d===8?n:n*2),bar=d===8?n/3:n;for(let col=0;col<count;col++)if(manualBits[row*8+col]==='1')this.liveEmit({track:'drums',beat:col*bar/count,duration:.1,midi:36+row,velocity:100/127,instrument:s.drumKit,slot:slots[row]},this.clock()+col*bar/count*60/s.bpm,60/s.bpm);return;}this.sound(this.context!,this.master!,{track:'drums',beat:0,duration:.1,midi:36+row,velocity:100/127,instrument:s.drumKit,slot:slots[row]},this.clock(),60/s.bpm);}
 async prepareSounds(sounds:Sound[]){for(const id of new Set(sounds.filter(sound=>!sound.slot).map(sound=>sound.instrument.id)))await this.stable.window.SampleBank.prepare(this.context,id);}
 start(sounds:Sound[],bpm:number,start:number,onEnd?:()=>void,durationBeats?:number,onProgress?:(seconds:number)=>void){
  this.stop();this.queue=[...sounds].sort((a,b)=>a.beat-b.beat);this.playStart=start;this.next=0;const sec=60/bpm;
  const duration=durationBeats??Math.max(0,...sounds.map(e=>e.beat+e.duration));
  const tick=()=>{if(!this.context||!this.master)return;while(this.next<this.queue.length&&start+this.queue[this.next].beat*sec<this.clock()+.12){const e=this.queue[this.next++];const at=start+e.beat*sec;if(at>=this.clock()-.03){this.voices.add(this.sound(this.context,this.master,e,Math.max(at,this.clock()),sec));this.log.push(e);}}
   onProgress?.(Math.max(0,this.clock()-start));if(this.clock()>=start+duration*sec){if(this.timer)clearInterval(this.timer);this.timer=null;onEnd?.();}};
  this.timer=setInterval(tick,20);tick();
 }
 click(at:number,strong:boolean){if(!this.context||!this.master)return;const o=this.context.createOscillator(),g=this.context.createGain();o.frequency.value=strong?1400:900;g.gain.setValueAtTime(strong?.12:.06,at);g.gain.exponentialRampToValueAtTime(.00001,at+.06);o.connect(g);g.connect(this.master);o.start(at);o.stop(at+.07);for(const v of this.voices)if((v as any).endTime<this.clock())this.voices.delete(v);const voice={stop:(time:number)=>o.stop(time),endTime:at+.07};this.voices.add(voice);o.onended=()=>{this.voices.delete(voice);o.disconnect();g.disconnect();};}
 startMetronome(settings:Settings,start:number,end:number){
  if(this.metroTimer)clearInterval(this.metroTimer);const {bar,pulse}=metronomeGrid(settings.meter),seconds=60/settings.bpm;let beat=0;
  const tick=()=>{while(start+beat*seconds<Math.min(end,this.clock()+.12)){const at=start+beat*seconds;if(at>=this.clock()-.03){const strong=Math.abs(beat/bar-Math.round(beat/bar))<1e-7;this.click(Math.max(at,this.clock()),strong);this.metronomeLog.push({at,strong});if(this.metronomeLog.length>500)this.metronomeLog.shift();}beat+=pulse;}if(this.clock()>=end&&this.metroTimer){clearInterval(this.metroTimer);this.metroTimer=null;}};
  this.metroTimer=setInterval(tick,25);tick();
 }
 armRecordingEnd(at:number,onEnd:()=>void){this.clearRecordingEnd();if(!this.context||!this.recordGate)return;this.recordGate.gain.setValueAtTime(0,at);const signal=this.deadlineSignal=this.context.createConstantSource();signal.offset.value=0;signal.connect(this.context.destination);signal.onended=()=>{signal.disconnect();if(this.deadlineSignal===signal){this.deadlineSignal=null;onEnd();}};signal.start();signal.stop(at);}
 clearRecordingEnd(){if(this.deadlineSignal){this.deadlineSignal.onended=null;try{this.deadlineSignal.stop();}catch{}this.deadlineSignal.disconnect();this.deadlineSignal=null;}if(this.recordGate&&this.context){this.recordGate.gain.cancelScheduledValues(this.clock());this.recordGate.gain.setValueAtTime(1,this.clock());}}
 stop(){this.stopChordMonitor();if(this.metroTimer)clearInterval(this.metroTimer);this.metroTimer=null;this.stopLive();if(this.timer)clearInterval(this.timer);this.timer=null;this.queue=[];for(const v of this.voices){try{v.stop(this.clock());}catch{}}this.voices.clear();for(const key of [...this.held.keys()])this.noteOff(key);this.clearRecordingEnd();}
 async wav(sounds:Sound[],s:Settings,length:number):Promise<Blob>{
  await this.ready(s);await this.prepareSounds(sounds);const rate=48000,context=new OfflineAudioContext(2,Math.ceil((length*60/s.bpm+2)*rate),rate);
  const out=context.createGain();out.gain.value=this.outputBoost;out.connect(context.destination);for(const e of sounds)this.sound(context,out,e,e.beat*60/s.bpm,60/s.bpm);
  const buffer=await context.startRendering(),bytes=new ArrayBuffer(44+buffer.length*4),v=new DataView(bytes);const str=(at:number,t:string)=>[...t].forEach((c,i)=>v.setUint8(at+i,c.charCodeAt(0)));
  str(0,'RIFF');v.setUint32(4,36+buffer.length*4,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,rate,true);v.setUint32(28,rate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,buffer.length*4,true);
  for(let i=0;i<buffer.length;i++)for(let c=0;c<2;c++)v.setInt16(44+i*4+c*2,Math.max(-1,Math.min(1,buffer.getChannelData(c)[i]))*32767,true);
  return new Blob([bytes],{type:'audio/wav'});
 }
}
