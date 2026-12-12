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
export function afterTrackCommit(project:Project,sectionId:string,track:Track,reason:'natural'|'partial'|'draft',takeId?:string):Project{
 const task=project.compositionTask;if(!task||task.sectionId!==sectionId||task.phase==='paused')return project;
 if(reason==='draft'){task.waiting='draft';task.pendingTrack=track;task.phase='active';return project;}
 const recorded=takeId??project.sections[sectionId].tracks[track].layers.find(l=>l.id===project.sections[sectionId].tracks[track].selectedLayerId)?.activeTakeId;
 if(!recorded)throw Error('没有找到本轨正式录音，不能进入试听确认');
 const queue=[...(task.reviewQueue??[]).filter(item=>item.track!==track),{track,takeId:recorded}];if(queue.length>3)throw Error('待确认声部数量无效');task.reviewQueue=queue as NonNullable<typeof task.reviewQueue>;task.waiting='review';task.pendingTrack=track;task.phase='active';return project;
}

export function pendingTrackReview(project:Project){const task=project.compositionTask;if(!task||task.waiting!=='review'||!task.pendingTrack)return null;const item=task.reviewQueue?.find(item=>item.track===task.pendingTrack);if(!item||!project.sections[task.sectionId]?.tracks[item.track].layers.some(layer=>layer.activeTakeId===item.takeId&&!layer.muted&&layer.gain>0))return null;return item;}
export function confirmTrackReview(project:Project,sectionId:string,heardTakeId:string|null):Project{const review=pendingTrackReview(project);if(!review||project.compositionTask?.sectionId!==sectionId)throw Error('当前没有等待确认的录音');if(heardTakeId!==null&&review.takeId!==heardTakeId)throw Error('试听版本已变化，请确认当前录音。');const next=structuredClone(project),task=next.compositionTask!;const queue=(task.reviewQueue??[]).filter(item=>item.takeId!==review.takeId);task.reviewQueue=queue as NonNullable<typeof task.reviewQueue>;if(queue.length){task.pendingTrack=queue[0].track;task.waiting='review';task.phase='active';}else{const missing=tracks.filter(track=>!trackHasMaterial(next,sectionId,track));task.pendingTrack=missing[0]??null;task.waiting='none';task.phase=missing.length?'active':'ready';}return next;}
