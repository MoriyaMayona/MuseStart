import {tracks,uid,type Project,type Track} from './model.ts';
export function trackHasMaterial(project:Project,sectionId:string,track:Track,audible=false):boolean{
 const section=project.sections[sectionId];if(!section)return false;
 return section.tracks[track].layers.some(layer=>{
  if(audible&&(layer.muted||layer.gain<=0))return false;
  const take=layer.activeTakeId?project.takes[layer.activeTakeId]:null;
  if(!take||take.sectionId!==sectionId||take.track!==track||take.layerId!==layer.id)return false;
  return take.events.some(event=>{const value=event.value;return value.kind==='note'&&value.duration>0&&value.velocity>0||value.kind==='chord'||value.kind==='drumConfig'&&value.enabled&&((value.sourceGroove?.events.length??0)>0||value.bits.includes('1'));});
 });
}
export function compositionProgress(project:Project){
 const task=project.compositionTask;if(!task)return null;
 const completed=tracks.filter(track=>trackHasMaterial(project,task.sectionId,track));
 const missing=tracks.filter(track=>!completed.includes(track));
 return {task,completed,missing,audible:tracks.every(track=>trackHasMaterial(project,task.sectionId,track,true))};
}
export function startComposition(project:Project,sectionId:string,drumSetup={preset:0,manual:false,bits:'0'.repeat(32)}):Project{
 if(!project.sections[sectionId])throw Error('三轨任务的段落不存在');
 const next=structuredClone(project),missing=tracks.filter(track=>!trackHasMaterial(next,sectionId,track));
 next.compositionTask={id:uid(),sectionId,phase:missing.length?'active':'ready',pendingTrack:missing[0]??null,waiting:'none',drumSetup:structuredClone(drumSetup)};return next;
}
/** Update task only together with the corresponding take commit. */
export function afterTrackCommit(project:Project,sectionId:string,track:Track,reason:'natural'|'partial'|'draft'):Project{
 const task=project.compositionTask;if(!task||task.sectionId!==sectionId||task.phase==='paused')return project;
 task.waiting=reason==='natural'?'none':reason;const missing=tracks.filter(track=>!trackHasMaterial(project,sectionId,track));
 task.pendingTrack=reason==='natural'?missing[0]??null:track;task.phase=missing.length||reason!=='natural'?'active':'ready';return project;
}
