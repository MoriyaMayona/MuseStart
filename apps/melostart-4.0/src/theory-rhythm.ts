export interface RhythmTarget {beat:number;duration?:number;key?:number;kind?:'note'|'chord'}
export interface RhythmTask {title:string;bpm:number;meter:'3/4'|'4/4';beats:number;targets:RhythmTarget[];instruction:string;halfClicks?:boolean;requires?:{tonic?:number;scaleId?:string};matrix?:string;backing?:{key:number;beat:number;duration:number;kind?:'note'|'chord';midi?:number}[]}
export interface RhythmInput {key:number;beat:number;duration:number;kind?:'note'|'chord';midi?:number}
const one=(beats:number)=>Array.from({length:beats},(_,beat)=>({beat}));
export const rhythmTasks:RhythmTask[][]=[
 [{title:'慢速跟拍',bpm:80,meter:'4/4',beats:4,targets:one(4),instruction:'先听四下预备拍，不按键。接下来的四下节拍器，每响一下就按一下8号琴键，马上松开，共按四次。'},
  {title:'快速跟拍',bpm:120,meter:'4/4',beats:4,targets:one(4),instruction:'这次节拍器更快。先听四下预备拍，再跟着接下来的四下声音各按一次8号琴键，马上松开。'}],
 [{title:'三拍一组',bpm:90,meter:'3/4',beats:6,targets:[{beat:0},{beat:3}],instruction:'先听三下预备拍。接着，每听到一声较重的节拍器就按一下8号琴键；两声较轻的不按。做两组，共按两次。'},
  {title:'四拍一组',bpm:90,meter:'4/4',beats:8,targets:[{beat:0},{beat:4}],instruction:'先听四下预备拍。接着，较重的一声按一下8号琴键，后面三声较轻的不按。做两组，共按两次。'}],
 [{title:'第二拍休止',bpm:80,meter:'4/4',beats:8,targets:[0,2,3,4,6,7].map(beat=>({beat})),instruction:'先听四下预备拍。接着，每小节第一声按、第二声不按、第三声按、第四声按。都用8号琴键，按后马上松开，连续做两小节。第二拍不弹琴，节拍器仍会响。'}],
 [{title:'一拍半、半拍、两拍',bpm:80,meter:'4/4',beats:4,targets:[{beat:0,duration:1.5},{beat:1.5,duration:.5},{beat:2,duration:2}],halfClicks:true,instruction:'先单击播放键听示范。练习时先听四下预备拍。接着每拍会响两声。第一声按住8号琴键，到第四声松开并立刻再按；第五声再松开并立刻按住，保持到结束。这就是一拍半、半拍、两拍。'}]
];
export function practicePitch(key:number,requires?:{tonic?:number;scaleId?:string}){const scale=requires?.scaleId==='minor'?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];return 48+(requires?.tonic??0)+Math.floor(key/7)*12+scale[key%7];}
export function rhythmFeedback(task:RhythmTask,inputs:RhythmInput[]){
 const unused=new Set(inputs.map((_,i)=>i));let matched=0,timed=0,held=0;const errors:string[]=[];
 for(const target of task.targets){const kind=target.kind??'note',key=target.key??7;const same=(n:RhythmInput)=>(n.kind??'note')===kind&&n.key===key;
  const candidates=[...unused].filter(i=>Math.abs(inputs[i].beat-target.beat)<=.6).sort((a,b)=>Number(same(inputs[b]))-Number(same(inputs[a]))||Math.abs(inputs[a].beat-target.beat)-Math.abs(inputs[b].beat-target.beat));const best=candidates[0];
  const position='第'+(Math.floor(target.beat/(task.meter==='3/4'?3:4))+1)+'小节第'+(Math.floor(target.beat%(task.meter==='3/4'?3:4))+1)+(target.beat%1===.5?'拍后半拍':'拍');const name=(key+1)+'号'+(kind==='chord'?'和弦键':'琴键');
  if(best===undefined){errors.push(position+'漏按'+name+'。');continue;}unused.delete(best);matched++;const n=inputs[best],distance=Math.abs(n.beat-target.beat),pitchOK=kind==='chord'||!task.requires||n.midi===undefined||n.midi===practicePitch(key,task.requires);
  if(!same(n))errors.push(position+'应按'+name+'，这次按了'+(n.key+1)+'号'+((n.kind??'note')==='chord'?'和弦键。':'琴键。'));
  else if(!pitchOK)errors.push(position+'音高不对，请检查主音和调式。');
  else if(distance>.25)errors.push(position+(n.beat<target.beat?'按早了。':'按晚了。'));else timed++;
  if(target.duration!==undefined){if(!same(n)||!pitchOK||Math.abs(n.duration-target.duration)>.35){if(same(n)&&pitchOK)errors.push(position+(n.duration<target.duration?'松得太早。':'保持太久。'));}else held++;}
 }
 if(unused.size)errors.push('多按了'+unused.size+'次；请只按提示的键和拍位。');
 const total=task.targets.length,holdTotal=task.targets.filter(t=>t.duration!==undefined).length,correct=timed===total&&unused.size===0&&held===holdTotal,score=total?Math.round(100*(timed+held)/(total+holdTotal+unused.size)):0;
 return {score,correct,matched,total,extra:unused.size,errors,message:inputs.length===0?'没有收到按键输入。这次不计完成。按录制键重试，听完预备拍再弹提示的键。':correct?'这次'+total+'个按键的音高和时机'+(holdTotal?'、保持时长':'')+'符合要求。':'这次需要按'+total+'次，收到'+inputs.length+'次。'+errors.slice(0,3).join('')};
}
