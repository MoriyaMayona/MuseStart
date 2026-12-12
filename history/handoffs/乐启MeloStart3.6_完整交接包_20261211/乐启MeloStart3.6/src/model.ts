import type { Project, Section, Track, Settings, MusicEvent, Take, LayerVersions, Snapshot, RawCapture } from './generated/domain';
export type { Project, Section, Track, Settings, MusicEvent, Take, Snapshot, RawCapture };
export const tracks: Track[] = ['melody','drums','chords'];
export const labels: Record<Track,string> = {melody:'旋律',drums:'鼓点',chords:'和弦'};
export const uid = () => crypto.randomUUID();
export const nowISO = () => new Date().toISOString();
export function beatsPerBar(meter: string): number {const [n,d]=meter.split('/').map(Number); return n*4/d;}
export function makeLayer(name='基础层'): LayerVersions {return {id:uid(),name,muted:false,gain:1,activeTakeId:null,takeIds:[]};}
export function makeSection(settings: Settings,bars=4,name='A'): Section {
  const makeVersions=():Section['tracks']['melody']=>{const l=makeLayer();return {baseLayerId:l.id,selectedLayerId:l.id,layers:[l]};};
  const versions:Section['tracks']={melody:makeVersions(),drums:makeVersions(),chords:makeVersions()};
  return {id:uid(),name,settings:structuredClone(settings),plannedBars:bars,lengthBeats:bars*beatsPerBar(settings.meter),tracks:versions};
}
export function makeProject(settings: Settings,title='我的音乐作品'): Project {
  const s=makeSection(settings);
  return {id:uid(),schemaVersion:1,revision:0,title,createdAt:nowISO(),updatedAt:nowISO(),sections:{[s.id]:s},takes:{},captures:{},
    arrangement:[{instanceId:uid(),sectionId:s.id,repeatCount:1,pinnedTakes:{melody:[],drums:[],chords:[]}}],
    assets:[settings.melodyInstrument,settings.chordInstrument,settings.drumKit,settings.preset],lessonSource:null};
}
export function currentLayer(s:Section,t:Track):LayerVersions {const v=s.tracks[t];const l=v.layers.find(l=>l.id===v.selectedLayerId);if(!l)throw Error('所选录制层不存在');return l;}
export function selectedTake(p:Project,s:Section,t:Track):Take|null {const id=currentLayer(s,t).activeTakeId;return id?p.takes[id]??null:null;}

/** Non-destructive range replacement, with split notes and restoration of controls. */
export function spliceEvents(old:MusicEvent[],fresh:MusicEvent[],start:number,end:number):MusicEvent[]{
  if(!(start>=0&&end>start))throw Error('替换范围无效');
  const result:MusicEvent[]=[];
  for(const e of old){
    const v=e.value;
    if(v.kind==='note'){
      const finish=e.position+v.duration;
      if(e.position<start){result.push({...structuredClone(e),value:{...v,duration:Math.min(finish,start)-e.position}});}
      if(e.position>=end)result.push(structuredClone(e));
      else if(finish>end)result.push({...structuredClone(e),id:uid(),position:end,value:{...v,noteId:uid(),duration:finish-end}});
    }else if(e.position<start||e.position>=end)result.push(structuredClone(e));
  }
  // Restore the state which originally applied at the range end, not the new take's final settings.
  const stateKinds=['drumConfig','instrument','trackGain','chord','chordStop','drumsStop'];
  for(const kind of stateKinds){
    const previous=old.filter(e=>e.value.kind===kind&&e.position<end).at(-1);
    if(previous&&!old.some(e=>e.value.kind===kind&&Math.abs(e.position-end)<1e-7))
      result.push({...structuredClone(previous),id:uid(),position:end,sequence:0});
  }
  return [...result,...structuredClone(fresh).filter(e=>e.position>=start&&e.position<end)]
    .filter(e=>e.value.kind!=='note'||e.value.duration>0).sort((a,b)=>a.position-b.position||a.sequence-b.sequence);
}

export interface ReferenceNote {start:number; duration:number; midi:number;}
export function alignNotes(events:MusicEvent[],reference:ReferenceNote[]):Map<string,ReferenceNote>{
  const notes=events.filter(e=>e.value.kind==='note'), n=notes.length,m=reference.length;
  if(n*m>1_000_000)throw Error('练习音符过多，请缩短范围');
  const dp=Array.from({length:n+1},()=>new Float64Array(m+1));
  const step=Array.from({length:n+1},()=>new Uint8Array(m+1));
  for(let i=1;i<=n;i++){dp[i][0]=i;step[i][0]=1;}for(let j=1;j<=m;j++){dp[0][j]=j;step[0][j]=2;}
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){
    const e=notes[i-1],r=reference[j-1],d=Math.abs(e.position-r.start);
    const pitch=e.value.kind==='note'?e.value.midi:0;
    const match=d<=.5?dp[i-1][j-1]+.75*d/.5+.25*Math.min(Math.abs(pitch-r.midi)/12,1):Infinity;
    const skipSource=dp[i-1][j]+1,skipRef=dp[i][j-1]+1;
    dp[i][j]=Math.min(match,skipSource,skipRef);step[i][j]=match<=skipSource&&match<=skipRef?0:skipSource<=skipRef?1:2;
  }
  const out=new Map<string,ReferenceNote>();let i=n,j=m;
  while(i>0||j>0){const s=step[i][j];if(s===0&&i&&j){out.set(notes[i-1].id,reference[j-1]);i--;j--;}else if(s===1&&i)i--;else j--;}
  return out;
}
export function correctEvents(events:MusicEvent[],grid:number,start:number,end:number,reference:ReferenceNote[]=[],strength=1):{events:MusicEvent[];changes:Take['corrections']} {
  if(!(grid>0&&end>start))throw Error('校正参数无效');
  const alignment=alignNotes(events,reference),changes:Take['corrections']=[],out:MusicEvent[]=[];
  // Correct small timing errors; do not drag expressive/off-grid notes across a subdivision.
  const snap=(x:number)=>{const nearest=start+Math.floor((x-start)/grid+.5)*grid;return Math.abs(nearest-x)<=grid*.3+1e-9?nearest:x;};
  for(const original of events){
    const e=structuredClone(original);e.id=uid();
    const r=alignment.get(original.id);e.position=Math.max(start,Math.min(end-1e-6,r?.start??(original.position+(snap(original.position)-original.position)*strength)));
    if(e.value.kind==='note'&&original.value.kind==='note'){
      const finish=Math.min(end,r?r.start+r.duration:(strength<1?e.position+original.value.duration:snap(original.position+original.value.duration)));
      e.value.duration=Math.max(1e-6,Math.min(end-e.position,finish>e.position?finish-e.position:grid));
      if(r)e.value.midi=r.midi;
      for(const field of ['duration','midi'] as const)if(original.value[field]!==e.value[field])changes.push({sourceEventId:original.id,targetEventId:e.id,field,before:original.value[field],after:e.value[field]});
    }
    if(e.position!==original.position)changes.push({sourceEventId:original.id,targetEventId:e.id,field:'position',before:original.position,after:e.position});
    out.push(e);
  }
  return {events:out.sort((a,b)=>a.position-b.position||a.sequence-b.sequence),changes};
}

export interface CapturedNote {id:string; midi:number; start:number; end:number; sequence:number;}
export function onsetGraceMs(bpm:number):number{return Math.floor(Math.min(120,15000/bpm));}
/** The buffer exists BEFORE count-in ends. Slight early onset is not filtered out. */
export function normalizeNotes(notes:CapturedNote[],rangeStart:number,stopSeconds:number,bpm:number,graceMs:number,instrument:Settings['melodyInstrument']):MusicEvent[]{
  return notes.filter(n=>n.start>=-graceMs/1000&&n.start<stopSeconds).map(n=>{
    const at=rangeStart+Math.max(0,n.start)*bpm/60,end=rangeStart+Math.max(0,Math.min(n.end,stopSeconds))*bpm/60;
    return {id:n.id,position:at,sequence:n.sequence,value:{kind:'note' as const,noteId:n.id,midi:n.midi,duration:Math.max(1e-6,end-at),velocity:.65,instrument}};
  });
}

export function applyTakes(p:Project,sectionId:string,track:Track,raw:Take,corrected:Take,capture:RawCapture,adopt:boolean,overdub=false):Project{
  const next=structuredClone(p),s=next.sections[sectionId];if(!s)throw Error('段落不存在');
  let l=currentLayer(s,track);
  if(overdub){if(s.tracks[track].layers.length>=32)throw Error('录制层已达上限');l={...makeLayer('叠加 '+s.tracks[track].layers.length),id:raw.layerId};s.tracks[track].layers.push(l);s.tracks[track].selectedLayerId=l.id;}
  next.takes[raw.id]=structuredClone(raw);next.takes[corrected.id]=structuredClone(corrected);next.captures[capture.id]=structuredClone(capture);
  l.takeIds.push(raw.id,corrected.id);if(adopt)l.activeTakeId=corrected.id;
  next.updatedAt=nowISO();return next;
}
