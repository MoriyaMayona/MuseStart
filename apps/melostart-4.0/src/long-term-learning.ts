import {routeDefinition,stageNamesFor,longTermRoutes,type LongTermTarget} from './long-term-routes.ts';
import {theoryPractice} from './theory-practice.ts';
export {routeDefinition,stageNamesFor,longTermRoutes};
export type {LongTermTarget};
import type {LearningEvidence,LearningProfile,LongTermGoal,PracticeDiagnosis,LearningError,StudyAdaptation,StudyItem} from './generated/domain';
export type {LongTermGoal,PracticeDiagnosis};
export const stageNames=['熟悉和弦操作','学会和弦连接','应用到歌曲','巩固与迁移'];
export const errorNames:Record<LearningError,string>={wrongChord:'按错和弦键',early:'进入偏早',late:'进入偏晚',missed:'漏掉目标',extra:'重复多按',wrongNote:'按错音',shortHold:'保持偏短',longHold:'保持偏长',missingCell:'矩阵漏开',extraCell:'矩阵多开',emptyRecording:'空录',missingReview:'尚未回听',missingSection:'尚未在新段录制',unsaved:'尚未保存'};
const DAY=86400000;
type Input={beat:number;key:number;duration?:number;kind?:'note'|'chord'};
/** Describes raw input against the actual task; corrected audio is never assessed. */
export function diagnoseRaw(actual:Input[],target:Input[],end:number,total:number,bpm:number,support:'standard'|'reduced'='standard',demoHeard=false):PracticeDiagnosis{
 const complete=end>=total-.25,covered=target.filter(t=>complete||t.beat+.5<=end),used=new Set<number>(),counts=new Map<LearningError,number>();let matched=0;
 const add=(kind:LearningError)=>counts.set(kind,(counts.get(kind)??0)+1);
 for(const t of covered){let found=-1,distance=Infinity;for(const [i,n]of actual.entries()){const gap=Math.abs(n.beat-t.beat);if(!used.has(i)&&n.key===t.key&&(n.kind??'note')===(t.kind??'note')&&gap<=1.5&&gap<distance){found=i;distance=gap;}}
 if(found>=0){used.add(found);matched++;const n=actual[found],offset=n.beat-t.beat;if(offset<-.3)add('early');if(offset>.3)add('late');if(t.duration!==undefined&&t.duration>=.5&&n.duration!==undefined){if(n.duration<t.duration*.65)add('shortHold');else if(n.duration>t.duration*1.5)add('longHold');}}
 else{const wrong=actual.findIndex((n,i)=>!used.has(i)&&Math.abs(n.beat-t.beat)<=.5&&(n.kind??'note')===(t.kind??'note'));if(wrong>=0){used.add(wrong);add(t.kind==='chord'?'wrongChord':'wrongNote');}else add('missed');}}
 for(const [i,n]of actual.entries())if(!used.has(i)&&n.beat>=0&&n.beat<=end)add('extra');
 const penalty=(counts.get('early')??0)+(counts.get('late')??0)+(counts.get('shortHold')??0)+(counts.get('longHold')??0);
 return {version:1,assessed:covered.length>0,expected:target.length,matched,coverage:target.length?covered.length/target.length:0,accuracy:covered.length?Math.max(0,Math.round((matched-.5*penalty)/covered.length*100)):null,errors:[...counts].map(([kind,count])=>({kind,count})) as PracticeDiagnosis['errors'],bpm:Math.max(40,Math.min(180,Math.round(bpm))),support,demoHeard,completedRange:complete};
}
export function diagnoseMatrix(actual:string|undefined,target:string,columns:number,bpm:number,complete=true):PracticeDiagnosis{
 const indices=Array.from({length:32},(_,i)=>i).filter(i=>i%8<columns),valid=!!actual&&/^[01]{32}$/.test(actual);let expected=0,pressed=0,matched=0;for(const i of indices){if(target[i]==='1')expected++;if(actual?.[i]==='1')pressed++;if(actual?.[i]==='1'&&target[i]==='1')matched++;}
 const errors:{kind:LearningError;count:number}[]=[];if(expected>matched)errors.push({kind:'missingCell',count:expected-matched});if(pressed>matched)errors.push({kind:'extraCell',count:pressed-matched});return {version:1,assessed:valid,expected,matched,coverage:valid?1:0,accuracy:valid?(expected+pressed?Math.round(200*matched/(expected+pressed)):100):null,errors:errors as PracticeDiagnosis['errors'],bpm,support:'standard',demoHeard:false,completedRange:complete&&valid};
}
export function combineDiagnosis(a:PracticeDiagnosis,b:PracticeDiagnosis):PracticeDiagnosis{return {...a,assessed:a.assessed&&b.assessed,expected:a.expected+b.expected,matched:a.matched+b.matched,coverage:Math.min(a.coverage,b.coverage),accuracy:a.accuracy===null||b.accuracy===null?null:Math.min(a.accuracy,b.accuracy),errors:[...a.errors,...b.errors].slice(0,20) as PracticeDiagnosis['errors'],completedRange:a.completedRange&&b.completedRange};}
function genuine(e:LearningEvidence){return e.quality==='measured'&&e.completed&&e.inputCount>0&&e.source!=='listening';}
function good(e:LearningEvidence){const d=e.diagnosis;return genuine(e)&&!!d?.assessed&&d.completedRange&&d.coverage>=.95&&(d.accuracy??0)>=80;}
const day=(at:string)=>{const d=new Date(at);return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;};
export function recurringErrors(evidence:LearningEvidence[],now=new Date(),target:LongTermGoal['target']='chordAccompaniment'){
 const route=routeDefinition(target),ids=new Set(route?[...route.recipes.flat(),...Object.values(route.corrections)]:[]);
 const recent=[...new Map(evidence.map(e=>[e.id,e])).values()].filter(e=>(genuine(e)&&e.diagnosis?.assessed||e.source==='recordingAction'&&e.operation?.outcome==='failed')&&ids.has(e.chapter+':'+e.unit)&&Date.parse(e.at)<=now.getTime()&&now.getTime()-Date.parse(e.at)<=14*DAY).sort((a,b)=>a.at.localeCompare(b.at)).slice(-6);
 let lastClean=-1;recent.forEach((e,i)=>{if(good(e)&&!e.diagnosis!.errors.length)lastClean=i;});const tail=recent.slice(lastClean+1),kinds=new Map<LearningError,string[]>();
 for(const e of tail)for(const kind of new Set(e.diagnosis?.errors.map(x=>x.kind)??(e.operation?.outcome==='failed'?[e.operation.action as LearningError]:[])))kinds.set(kind,[...(kinds.get(kind)??[]),e.id]);
 return [...kinds].filter(([,ids])=>ids.length>=2).map(([kind,ids])=>({kind,ids}));
}
export function assessStage(goal:LongTermGoal,evidence:LearningEvidence[],now=new Date()){
 const route=routeDefinition(goal.target);if(!route)return {state:'insufficient' as const,summary:'请先选择长期学习方向。',evidenceIds:[] as string[],errors:[] as ReturnType<typeof recurringErrors>,fingerprint:'no-target'};
 const ids=new Set(route.recipes[goal.stage]),attempts=evidence.filter(e=>genuine(e)&&!goal.stageBaselineIds.includes(e.id)&&Date.parse(e.at)>=Date.parse(goal.stageStartedAt)&&Date.parse(e.at)<=now.getTime()),relevant=attempts.filter(e=>ids.has(e.chapter+':'+e.unit));
 const recording=goal.target==='segmentedRecording',successful=relevant.filter(e=>recording?e.operation?.outcome==='success':good(e)&&(!e.chapter.startsWith('T')||e.trial===(theoryPractice[e.chapter]?.[e.unit]?.length??1)-1));
 const days=new Set(successful.map(e=>day(e.at))).size,tasks=new Set(successful.map(e=>e.chapter+':'+e.unit)).size;let ready=successful.length>=2&&days>=2&&tasks>=2;
 if(goal.target==='chordAccompaniment'&&goal.stage===0)ready=ready&&[0,1].every(unit=>successful.some(e=>e.chapter==='P16'&&e.unit===unit));
 if(goal.target==='chordAccompaniment'&&goal.stage===1)ready=ready&&successful.some(e=>e.chapter==='P16')&&successful.some(e=>e.chapter==='T03'&&(e.unit!==0||e.trial===1));
 if(goal.target==='theory'&&goal.stage<3)ready=ready&&new Set(successful.map(e=>e.chapter)).size>=2;if(goal.target==='theory'&&goal.stage===2)ready=ready&&['T04','T05','T06','T07'].every(ch=>successful.some(e=>e.chapter===ch));if(goal.target==='rhythm'&&goal.stage===2)ready=ready&&[8,11,12,16].every(unit=>successful.some(e=>e.chapter==='P15'&&e.unit===unit));
 if(recording){const has=(action:string,predicate:(e:LearningEvidence)=>boolean=()=>true)=>successful.some(e=>e.operation?.action===action&&predicate(e));
  if(goal.stage===0)ready=ready&&has('record')&&has('review');
  if(goal.stage===1)ready=ready&&has('record',e=>e.operation!.tracks.some(t=>t==='drums'))&&has('record',e=>e.operation!.tracks.some(t=>t==='chords'))&&has('review',e=>e.operation!.tracks.some(t=>t==='drums')&&e.operation!.tracks.some(t=>t==='chords'));
  if(goal.stage===2)ready=ready&&has('addSection')&&has('record',e=>e.operation!.sectionCount>=2)&&has('save',e=>e.operation!.sectionCount>=2);
  if(goal.stage===3)ready=ready&&has('save',e=>e.operation!.sectionCount>=2)&&has('review',e=>e.operation!.scope==='song'&&e.operation!.sectionCount>=2&&Date.parse(e.at)-Date.parse(goal.stageStartedAt)>=3*DAY);
 }else if(goal.stage===3){const delayedId=route.recipes[3].at(-1)!;ready=ready&&successful.some(e=>e.chapter+':'+e.unit===delayedId&&e.diagnosis?.support==='reduced'&&!e.diagnosis.demoHeard&&Date.parse(e.at)-Math.max(Date.parse(goal.stageStartedAt),...evidence.filter(p=>p.id!==e.id&&p.chapter===e.chapter&&p.unit===e.unit&&(genuine(p)||p.reason==='demonstration-played')&&Date.parse(p.at)<Date.parse(e.at)).map(p=>Date.parse(p.at)))>=3*DAY&&!evidence.some(d=>d.source==='listening'&&d.reason==='demonstration-played'&&d.chapter===e.chapter&&d.unit===e.unit&&Date.parse(e.at)>=Date.parse(d.at)&&Date.parse(e.at)-Date.parse(d.at)<DAY));}
 if(goal.target==='theory')ready=ready&&successful.every(e=>evidence.some(a=>a.source==='listening'&&a.correct===true&&a.chapter===e.chapter&&a.unit===e.unit&&!goal.stageBaselineIds.includes(a.id)&&Date.parse(a.at)>=Date.parse(goal.stageStartedAt)));
 const errors=recurringErrors(evidence,now,goal.target),state=ready?'ready':relevant.length?'practice':'insufficient',name=stageNamesFor(goal.target)[goal.stage];
 const summary=(ready?name+'已有跨日期、不同任务的'+(recording?'实际操作':'良好实操')+'证据，可进入下一阶段或继续巩固。':name+'还需'+(relevant.length?'继续练习和换例确认。':'一项短实操确认。')+'需要不同日期、不同任务的结果，听过或跳过不算通过。')+(errors.length?'最近多次出现'+errors.map(e=>errorNames[e.kind]).join('、')+'，先针对练习。':'')+(goal.stage===3&&!ready?'本阶段还需要至少三天后的'+(recording?'分段全曲回听和保存。':'减少提示、未先听示范的迁移复测。'):'')+(goal.target==='theory'&&!ready?'乐理需同时有听辨正确和对应实操结果。':'');
 return {state:state as 'ready'|'practice'|'insufficient',summary,evidenceIds:relevant.slice(-100).map(e=>e.id),errors,fingerprint:goal.target+':'+goal.stage+':'+relevant.map(e=>e.id).join('|').slice(-160)};
}
export function weeklyProgress(profile:LearningProfile,evidence:LearningEvidence[],now=new Date()){
 const start=new Date(now);start.setHours(0,0,0,0);start.setDate(start.getDate()-((start.getDay()+6)%7));const end=start.getTime()+7*DAY;
 const ids=new Set<string>();for(const p of [...profile.pastPlans,...profile.plan?[profile.plan]:[]]){if(p.status!=='completed'||p.goal!==routeDefinition(profile.longTerm?.target??null)?.goal)continue;const outcome=new Set(p.items.filter(i=>i.status==='completed').flatMap(i=>i.outcomeIds)),events=evidence.filter(e=>outcome.has(e.id)&&genuine(e));if(!events.length)continue;const last=Math.max(...events.map(e=>Date.parse(e.at)));if(last>=start.getTime()&&last<end&&last>=Date.parse(profile.longTerm?.createdAt??'9999-01-01'))ids.add(p.id);}return ids.size;
}
export function longTermSummary(profile:LearningProfile,evidence:LearningEvidence[],now=new Date()){
 const g=profile.longTerm;if(!g)return '尚未建立长期目标。可以说建立长期和弦目标，每周三次，每次二十分钟。';
 return g.title+'。'+(g.status==='proposed'?'待确认。':g.status==='paused'?'长期目标已暂停。':g.status==='completed'?'四个阶段已完成，可继续复习或建立新目标。':'当前阶段：'+stageNamesFor(g.target)[g.stage]+'。')+'每周'+(g.sessionsPerWeek??'待说明')+'次，每次'+(g.sessionMinutes??'待说明')+'分钟。'+(g.weeks?'希望约'+g.weeks+'周完成，按实际进度调整。':'不限定完成期限。')+'本周完成'+weeklyProgress(profile,evidence,now)+'次计划，漏练不会累计欠课。';
}
export function longTermCandidates(goal:LongTermGoal,evidence:LearningEvidence[],now=new Date()){
 const route=routeDefinition(goal.target);if(!route)return [];const errors=recurringErrors(evidence,now,goal.target),kinds=errors.map(e=>e.kind),correction=kinds.map(k=>route.corrections[k]).find(Boolean)??null;
 const ids=[...new Set([...correction?[correction]:[],...route.recipes[goal.stage]])];
 return ids.map((id,i)=>{const [chapter,n]=id.split(':'),unit=Number(n),corrective=i===0&&!!correction,check=goal.stage===3&&!corrective;
 const adaptation:StudyAdaptation={bpm:corrective&&kinds.some(k=>['early','late','missed'].includes(k))&&goal.target!=='segmentedRecording'?60:null,support:check?'reduced':'standard',purpose:check?'delayedReview':corrective?'practice':'check',errors:(corrective?kinds:[]) as StudyAdaptation['errors'],basedOnIds:corrective?errors.flatMap(e=>e.ids).slice(-50):[]};
 return {chapter,unit,adaptation,reason:corrective?'最近多次出现'+kinds.map(k=>errorNames[k]).join('、')+'，先针对练习。':check?'减少提示做换例或隔日复测，需要时仍可听示范。':route.name+'长期目标第'+(goal.stage+1)+'阶段：'+route.stages[goal.stage]+'。'};});
}
export interface LongTermIntent{action:'setup'|'status'|'diagnose'|'pause'|'resume'|'cancel'|'advance'|'skipStage';sessions?:number;minutes?:number;weeks?:number|null;restart?:boolean;unsupported?:boolean;target?:LongTermTarget;}
function number(t:string){if(/^\d+$/.test(t))return Number(t);if(t==='两')return 2;const d='零一二三四五六七八九';if(t.includes('十'))return (t.split('十')[0]?d.indexOf(t.split('十')[0]):1)*10+(t.split('十')[1]?d.indexOf(t.split('十')[1]):0);return d.indexOf(t);}
export function longTermRequest(text:string):LongTermIntent|undefined{
 if(/^(?:请)?(?:命名|取名|保存|另存)/.test(text.trim()))return;const t=text.replace(/和旋|合弦/g,'和弦').replace(/阅历|乐里|月里/g,'乐理').replace(/[，,。！？!?\s]/g,'');if(/不要|不想/.test(t))return;if(/为什么|怎么理解|是什么意思/.test(t)&&/长期|阶段/.test(t))return {action:'status'};if(/长期.*(?:目标|学习|练习|训练|计划|路线)|跨周.*目标|阶段诊断|阶段回顾|下一阶段|跳过阶段|每周.*次|一周.*次/.test(t)){
 if(/暂停.*长期|暂停.*跨周/.test(t))return {action:'pause'};if(/恢复.*长期|继续.*长期/.test(t))return {action:'resume'};if(/取消.*长期|取消.*目标/.test(t))return {action:'cancel'};if(/跳过阶段/.test(t))return {action:'skipStage'};if(/下一阶段/.test(t))return {action:'advance'};if(/阶段诊断|阶段回顾/.test(t))return {action:'diagnose'};if(/查看|查询|进度|我的长期目标|长期目标是什么/.test(t)&&!/建立|设置|改为|修改/.test(t))return {action:'status'};
 const f=t.match(/(?:每周|一周)(?:练习|学习|学|练|安排)?([0-9一二两三四五六七八九十]+)次/),m=t.match(/每次(?:练习|练)?([0-9一二两三四五六七八九十]+)分钟/),w=t.match(/([0-9一二两三四五六七八九十]+)周(?:内|完成|学会|左右)?/);
 const target:LongTermTarget|undefined=/分段|分轨|录制|录音/.test(t)?'segmentedRecording':/乐理|理论/.test(t)?'theory':/和弦|和声|伴奏/.test(t)?'chordAccompaniment':/节奏|节拍|鼓点/.test(t)?'rhythm':/旋律|弹琴/.test(t)?'melody':undefined;return {action:'setup',...target?{target}:{},...f?{sessions:number(f[1])}:{},...m?{minutes:number(m[1])}:{},.../不[限定设].*期限|不着急|不限期/.test(t)?{weeks:null}:w?{weeks:number(w[1])}:{},restart:/重新建立|新建.*长期/.test(t),unsupported:/长笛|吉他|小提琴|二胡/.test(t)&&!target};}
 if(/^每次[0-9一二两三四五六七八九十]+分钟$/.test(t))return {action:'setup',minutes:number(t.slice(2,-2))};return;
}

export function recordingTaskRequirement(item:Pick<StudyItem,'chapter'|'unit'|'workflowBaseline'>,events:LearningEvidence[]){
 if(item.chapter!=='P19'&&item.chapter!=='P20')return '';
 const ops=events.filter(e=>e.operation?.outcome==='success'),has=(action:string,predicate:(e:LearningEvidence)=>boolean=()=>true)=>ops.some(e=>e.operation!.action===action&&predicate(e));
 if(item.chapter==='P19'){
  if([2,4,6].includes(item.unit)&&!has('review'))return '请先单击播放键回听自己的录音，再双击继续；不必强制听完。';
  if(item.unit===7&&!has('save'))return '请按住助手命名并保存这首作品，成功后再继续。';
  if(item.unit===8&&!has('record',e=>e.operation!.sectionCount>=2&&!!item.workflowBaseline&&e.operation!.projectId===item.workflowBaseline.projectId&&!item.workflowBaseline.sectionIds.includes(e.operation!.sectionId)))return '请先新增段落，再在这个新段实际录制。原段录音保留。';
  if([1,3,5].includes(item.unit)&&!has('record',e=>e.operation!.tracks.some(t=>t===({1:'melody',3:'drums',5:'chords'} as const)[item.unit as 1|3|5])))return '请在本项要求的声部实际录制，录音保存后再继续。';
 }
 return '';
}
