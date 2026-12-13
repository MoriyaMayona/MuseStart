import {compile,type Sound} from './audio.ts';
import type {Project,Settings,Track} from './model.ts';
export type ReviewScope='section'|'bars'|'song';
export interface PlaybackSpan {instanceId:string;sectionId:string;name:string;repeat:number;start:number;end:number;bpm:number;meter:string;}
export interface PlaybackPlan {sounds:Sound[];duration:number;spans:PlaybackSpan[];}
/** Compile each section in its own tempo, then schedule the whole review in seconds. */
export function buildPlaybackPlan(project:Project,sectionId:string,scope:ReviewScope,selection:Track[],raw=false,from=0,to?:number):PlaybackPlan{
 const sounds:Sound[]=[],spans:PlaybackSpan[]=[];let offset=0;
 const items=scope==='song'?project.arrangement:[{instanceId:'current',sectionId,repeatCount:1,pinnedTakes:{melody:[],drums:[],chords:[]}}];
 for(const item of items){
  const section=project.sections[item.sectionId];if(!section)throw Error('编排引用的段落不存在');
  if(!Number.isInteger(item.repeatCount)||item.repeatCount<1||item.repeatCount>1024)throw Error('段落重复次数无效');
  const start=scope==='bars'?from:0,end=scope==='bars'?(to??section.lengthBeats):section.lengthBeats;
  if(start<0||end<=start||end>section.lengthBeats)throw Error('回听范围超出段落');
  const seconds=60/section.settings.bpm,duration=(end-start)*seconds;
  for(let repeat=0;repeat<item.repeatCount;repeat++){
   spans.push({instanceId:item.instanceId,sectionId:section.id,name:section.name,repeat:repeat+1,start:offset,end:offset+duration,bpm:section.settings.bpm,meter:section.settings.meter});
   for(const track of selection)for(const layer of section.tracks[track].layers){
    if(layer.muted)continue;const pinned=item.pinnedTakes[track].find(binding=>binding.layerId===layer.id);
    const takeId=pinned?.takeId??layer.activeTakeId;if(!takeId)continue;
    let take=project.takes[takeId];if(!take||take.sectionId!==section.id||take.track!==track||take.layerId!==layer.id)throw Error('回听版本引用无效');
    if(raw&&take.derivedFromTakeId){take=project.takes[take.derivedFromTakeId];if(!take)throw Error('原始演奏版本缺失');}
    for(const sound of compile(take.events,take.initialSnapshot.settings,section.lengthBeats,track)){
     const left=Math.max(start,sound.beat),right=Math.min(end,sound.beat+sound.duration);if(right<=left)continue;
     sounds.push({...sound,beat:offset+(left-start)*seconds,duration:(right-left)*seconds,velocity:sound.velocity*layer.gain,settings:take.initialSnapshot.settings});
    }
   }
   offset+=duration;
  }
 }
 return {sounds:sounds.sort((a,b)=>a.beat-b.beat),duration:offset,spans};
}
export function resumeSounds(plan:PlaybackPlan,seconds:number):Sound[]{
 return plan.sounds.filter(sound=>sound.beat+sound.duration>seconds).map(sound=>{const left=Math.max(seconds,sound.beat);return {...sound,beat:left-seconds,duration:sound.beat+sound.duration-left};});
}
