import {isNextChapterRequest} from './lesson-navigation.ts';
export const pulseLesson={bpm:72,meter:'4/4',bars:4,beats:16,notes:[{beat:0,duration:.65},{beat:1,duration:.65},{beat:2,duration:.65},{beat:3,duration:.65},{beat:4,duration:1.65},{beat:6,duration:1.65},{beat:8,duration:3.65},{beat:12,duration:3.65}]};
export function pulseFeedback(notes:{beat:number;duration:number}[]){const expected=pulseLesson.notes,remaining=new Set(expected.map((_,i)=>i));let matched=0,timing=0,length=0;for(const note of [...notes].sort((a,b)=>a.beat-b.beat)){const candidates=[...remaining].sort((a,b)=>Math.abs(expected[a].beat-note.beat)-Math.abs(expected[b].beat-note.beat));const index=candidates[0];if(index===undefined||Math.abs(expected[index].beat-note.beat)>.5)continue;remaining.delete(index);matched++;if(Math.abs(expected[index].beat-note.beat)<=.3)timing++;if(Math.abs(expected[index].duration-note.duration)<=.5)length++;}
return '本次保存了'+notes.length+'个音。与八个示范音比较，匹配到'+matched+'个，其中'+timing+'个起音接近示范，'+length+'个按住时长接近示范。'+(matched<8?'还有'+(8-matched)+'个示范位置没有匹配到。':'')+'这是基于原始演奏的练习提示，不代表技能评级。按播放键回听校正版；按住助手说听原始版、重听示范或再练一次。';}

export type ExerciseNote={beat:number;duration:number;key:number;beats?:number};
export interface Exercise {title:string;notes:ExerciseNote[];bits?:string;chords?:{beat:number;slot:number}[];reference?:boolean;meter?:string;totalBeats?:number;track?:'melody'|'drums'|'chords';review?:boolean;lessonOnly?:boolean;teaching?:string;phase?:string;optional?:boolean;}
export const rhythmExercises:Exercise[]=[];
function rhythmPhrase(title:string,meter:'4/4'|'3/4',bars:number[][],phase:string,teaching=''):Exercise{
 const barLength=meter==='4/4'?4:3;const notes:ExerciseNote[]=[];
 bars.forEach((bar,index)=>{if(Math.abs(bar.reduce((a,b)=>a+b,0)-barLength)>.000001)throw Error('节奏小节长度错误：'+title);let beat=index*barLength;for(const beats of bar){notes.push({beat,beats,duration:Math.max(.1,beats-.12),key:7});beat+=beats;}});
 return {title,meter,totalBeats:barLength*bars.length,notes,phase,teaching};
}
const addRhythms=(meter:'4/4'|'3/4',phase:string,patterns:{name:string;bars:number[][]}[])=>patterns.forEach(p=>rhythmExercises.push(rhythmPhrase(p.name,meter,p.bars,phase)));
addRhythms('4/4','四四拍基础',[
 {name:'四个一拍音',bars:[[1,1,1,1]]},{name:'两个两拍音',bars:[[2,2]]},{name:'三拍接一拍',bars:[[3,1]]},{name:'一拍接三拍',bars:[[1,3]]},
 {name:'一拍、两拍、一拍',bars:[[1,2,1]]},{name:'两拍、一拍、一拍',bars:[[2,1,1]]},{name:'一拍、一拍、两拍',bars:[[1,1,2]]},{name:'保持四拍',bars:[[4]]},
 {name:'两小节不同组合',bars:[[1,1,1,1],[2,2]]},{name:'句子连接与时长变化',bars:[[3,1],[1,2,1]]},
 {name:'先认识半拍',bars:[[.5,.5,1,2]]},{name:'半拍与整拍连接',bars:[[1,.5,.5,2],[2,.5,.5,1]]}
]);
addRhythms('3/4','三四拍基础',[
 {name:'三个一拍音',bars:[[1,1,1]]},{name:'两拍接一拍',bars:[[2,1]]},{name:'一拍接两拍',bars:[[1,2]]},{name:'保持三拍',bars:[[3]]},
 {name:'三拍句子连接',bars:[[1,1,1],[2,1]]},{name:'长短换位置',bars:[[1,2],[2,1]]},
 {name:'三拍中的半拍',bars:[[.5,.5,1,1]]},{name:'三拍中的细分连接',bars:[[1,.5,.5,1],[2,.5,.5]]}
]);
const dottedIntro=rhythmPhrase('停下来认识附点：一拍变一拍半','4/4',[[1,1,2],[1.5,.5,2]],'附点独立讲解',
 '先不用录制。附点加在音符后面，让它增加自己原时值的一半，不是固定增加一拍。四分音符原来一拍，加半拍后变一点五拍，也叫一拍半。后面若接半拍音，两个音仍合计两拍。按播放键听两小节对比：先是一拍、一拍、两拍；再是一拍半、半拍、两拍。注意第二个音晚半拍才开始，但每小节总共仍是四拍。听懂后说下一组，不必现在录制。');
dottedIntro.lessonOnly=true;rhythmExercises.push(dottedIntro);
const dottedHalf=rhythmPhrase('附点二分音符：两拍变三拍','3/4',[[2,1],[3]],'附点独立讲解',
 '再听另一种附点。二分音符原来两拍，附点增加它的一半，也就是一拍，所以变三拍。先听两拍加一拍两个声音，再听持续三拍的一个声音。持续三拍与之前保持三拍的听感相同；附点解释这个三拍时值怎样由两拍音符增加一半得到，不是一种新的拍号。请按播放键听，听懂后说下一组。');
dottedHalf.lessonOnly=true;rhythmExercises.push(dottedHalf);
addRhythms('4/4','附点简单模仿',[
 {name:'一拍半、半拍、两拍',bars:[[1.5,.5,2]]},
 {name:'两组长短：一拍半接半拍',bars:[[1.5,.5,1.5,.5]]},
 {name:'先两拍，再一拍半和半拍',bars:[[2,1.5,.5]]}
]);
addRhythms('3/4','附点简单模仿',[
 {name:'一拍半、半拍、一拍',bars:[[1.5,.5,1]]},
 {name:'一拍、一拍半、半拍',bars:[[1,1.5,.5]]},
 {name:'一个附点二分音符',bars:[[3]]}
]);
addRhythms('4/4','四四拍附点变化',[
 {name:'附点放在句头',bars:[[1.5,.5,1,1]]},{name:'附点放在句中',bars:[[1,1.5,.5,1]]},{name:'附点放在句尾',bars:[[1,1,1.5,.5]]},
 {name:'长短和等长对照',bars:[[1.5,.5,2],[1,1,2]]},{name:'附点与两拍音换位',bars:[[2,1.5,.5],[1.5,.5,2]]},
 {name:'附点二分加一拍与两拍加两拍',bars:[[3,1],[2,2]]},
 {name:'四小节组合句',bars:[[1,1,1,1],[1.5,.5,2],[2,1.5,.5],[3,1]]}
]);
addRhythms('3/4','三四拍附点变化',[
 {name:'句头的附点组合',bars:[[1.5,.5,1]]},{name:'句尾的附点组合',bars:[[1,1.5,.5]]},
 {name:'两个一拍半音',bars:[[1.5,1.5]]},{name:'附点与普通时值交替',bars:[[1.5,.5,1],[2,1]]},
 {name:'持续三拍后改变起音位置',bars:[[3],[1,1.5,.5]]},
 {name:'四小节三拍组合句',bars:[[1,1,1],[1.5,.5,1],[1,1.5,.5],[3]]}
]);

const ode=[9,9,10,11,11,10,9,8,7,7,8,9,9,8,8];
const phrase=(title:string,keys:number[]):Exercise=>({title,totalBeats:Math.ceil(keys.length/4)*4,notes:keys.map((key,i)=>({beat:i,duration:.7,beats:1,key}))});
const odeFull:Exercise={title:'欢乐颂前四小节',notes:ode.map((key,i)=>({beat:i===13?13.5:i,duration:i===12?1.2:i===13?.3:i===14?1.7:.7,beats:i===12?1.5:i===13?.5:i===14?2:1,key}))};
export const melodyExercises:Exercise[]=[phrase('欢乐颂第一小节：咪咪发嗦',[9,9,10,11]),phrase('第二小节：嗦发咪来',[11,10,9,8]),phrase('第三小节：哆哆来咪',[7,7,8,9]),phrase('收尾音型：咪来来',[9,8,8,8]),phrase('前两小节连起来',[9,9,10,11,11,10,9,8]),phrase('后两小节过渡',[7,7,8,9,9,8,8,8]),odeFull,{...odeFull,title:'欢乐颂前四小节复习'}];
export function exerciseAt(chapter:string,index:number){const bank=exerciseBank(chapter);return bank[Math.min(bank.length-1,Math.max(0,index))];}
export function exerciseFeedback(actual:{beat:number;duration:number;midi:number}[],expected:{beat:number;duration:number;midi:number;key?:number}[],complete=true){
 const used=new Set<number>();let timing=0,length=0,pitch=0,matched=0;let firstPitchCorrection='',firstTimingCorrection='',firstLengthCorrection='';
 for(const note of actual){const options=expected.map((n,i)=>({n,i})).filter(o=>!used.has(o.i)&&Math.abs(o.n.beat-note.beat)<=.5).sort((a,b)=>Math.abs(a.n.beat-note.beat)-Math.abs(b.n.beat-note.beat));if(!options.length)continue;const {n,i}=options[0];used.add(i);matched++;if(Math.abs(n.beat-note.beat)<=.3)timing++;else if(!firstTimingCorrection)firstTimingCorrection='先练第'+(i+1)+'个音，起音有些'+(note.beat<n.beat?'提前':'偏晚')+'。';if(Math.abs(n.duration-note.duration)<=.5)length++;else if(!firstLengthCorrection)firstLengthCorrection='先练第'+(i+1)+'个音，保持时间有些'+(note.duration<n.duration?'短':'长')+'。';if(n.midi===note.midi)pitch++;else if(!firstPitchCorrection){const names=['哆','来','咪','发','嗦','拉','西'];firstPitchCorrection='先改第'+(i+1)+'个音，应该是'+(n.key===undefined?'示范音高':names[n.key%7]+'，第'+(n.key+1)+'键')+'。';}}
 const correct=complete&&actual.length===expected.length&&matched===expected.length&&timing===matched&&length===matched&&pitch===matched;
 const missing=expected.findIndex((_,i)=>!used.has(i));const detail=firstPitchCorrection||(complete&&missing>=0?'第'+(missing+1)+'个示范音还没有匹配到，可先重听这一句。':'')||firstTimingCorrection||firstLengthCorrection||(!complete?'这次提前结束了，可以从句头再试。':actual.length>expected.length?'这次多记录了一些音，可以先慢一点再试。':'可以先听原始录音，再练一次。');return {correct,detail,text:(correct?encourage('melody'):pitch===matched&&matched>0?encourage('pitch'):'这次练习已经保留，我们一次改善一个地方。')+'原始演奏在'+expected.length+'个目标中匹配'+matched+'个音，音高正确'+pitch+'个，起音接近'+timing+'个，持续时间接近'+length+'个。'+firstPitchCorrection+(!complete?'本次提前结束，不判整组完成。':'')+'按播放键回听，体验后说下一组，或说再练一次、重听示范。'};
}

const drumPattern=(cells:number[])=>Array.from({length:32},(_,i)=>cells.includes(i)?'1':'0').join('');
export const drumExercises:Exercise[]=[
 ['底鼓正拍',[24,26,28,30]],['拍手反拍',[18,22]],['闭镲均匀八分',[8,9,10,11,12,13,14,15]],['底鼓与拍手',[24,28,18,22]],['底鼓与闭镲',[24,28,8,10,12,14]],['三排组合',[24,28,18,22,8,10,12,14]],['加入开镲',[24,28,18,22,8,10,12,6]],['完整节奏复习',[24,28,18,22,8,9,10,11,12,13,14,15]]
].map(([title,cells])=>({title:title as string,notes:[],bits:drumPattern(cells as number[])}));
export const chordExercises:Exercise[]=[[0,0,0,0],[5,5,5,5],[3,3,3,3],[4,4,4,4],[0,5,0,5],[3,4,3,4],[0,5,3,4],[0,3,4,0]].map((slots,i)=>({title:['主和弦定点','六级和弦定点','四级和弦定点','五级和弦定点','一六连接','四五连接','一六四五连接','一句结束的和弦复习'][i],notes:[],chords:slots.map((slot,j)=>({beat:j*4,slot}))}));
export const ensembleExercises:Exercise[]=melodyExercises.map((e,i)=>({...e,title:'合奏'+(i+1)+'：'+e.title,reference:true,bits:drumExercises[i].bits}));
export function exerciseBank(chapter:string){if(chapter==='P11')return rhythmExercises;if(chapter==='P12')return threeNoteExercises;if(chapter==='P13')return connectionExercises;if(chapter==='P14')return fullMelodyExercises;if(chapter==='P15')return drumExercises;if(chapter==='P16')return chordExercises;if(chapter==='P17')return ensembleExercises;if(chapter==='P18')return capstoneExercises;if(chapter==='P19')return multitrackTutorial;if(chapter==='P20')return freeTutorial;return chapter==='P00'?threeNoteExercises:chapter==='P02'?melodyExercises:chapter==='P03'?drumExercises:chapter==='P04'?chordExercises:chapter==='P05'?ensembleExercises:rhythmExercises;}
export function exerciseInstruction(e:Exercise){if(e.lessonOnly)return e.teaching??'';if(e.phase)return playingKeys(e)+(e.teaching??'')+'每小节'+(e.meter==='3/4'?'三':'四')+'拍。先按播放键听一次，可以反复试弹；准备好按录制键。';if(e.review)return '本组不需要新录。按播放键听自己的三轨作品，确认各声部；可以重录任意轨，也可以让助手命名另存工程和WAV。';if(e.bits){const cells=[...e.bits].flatMap((bit,i)=>bit==='1'?[( ['开镲','闭镲','拍手','底鼓'][Math.floor(i/8)])+'第'+(i%8+1)+'格']:[]);if(!e.notes.length)return '请切到手动矩阵，保留这些位置开启，其余关闭：'+cells.join('、')+'。可以反复编辑，按播放键听示范；准备后按录制键记录四小节。';}if(e.chords)return '每小节开始按一次和弦键，各小节依次为'+e.chords.map(n=>(n.slot+1)+'号').join('、')+'。先听示范，也可以自由试奏；准备后按录制键。';return playingKeys(e)+(e.reference?'听着鼓点参照演奏欢乐颂短句。先听示范，准备后按录制键。':'先按播放键听示范，可以自由试奏，准备后按录制键。');}
export function chordFeedback(actual:{beat:number;slot:number}[],target:{beat:number;slot:number}[],complete:boolean){const used=new Set<number>();let right=0;for(const n of actual){const i=target.findIndex((t,i)=>!used.has(i)&&t.slot===n.slot&&Math.abs(t.beat-n.beat)<=.5);if(i>=0){used.add(i);right++;}}return (complete&&right===target.length&&actual.length===target.length?encourage('chord'):'这次换键已经记录，我们再对照示范。')+'共'+target.length+'个目标中匹配'+right+'个。按播放键回听，或说再练一次、下一组。';}

export function playingKeys(e:Exercise){if(!e.notes.length)return '';const keys=[...new Set(e.notes.map(n=>n.key))].sort((a,b)=>a-b);const names=['哆','来','咪','发','嗦','拉','西'];return keys.length===1?'用顶面从左数第'+(keys[0]+1)+'键'+names[keys[0]%7]+'。':'本组用'+keys.map(k=>'第'+(k+1)+'键'+names[k%7]).join('、')+'。';}
export function durationSpeech(e:Exercise){if(e.lessonOnly)return e.title.includes('一拍变')?'刚才普通小节第二个音在第二拍开始；附点小节第二个音延后半拍。总长仍是四拍。附点把一拍增加半拍，变一点五拍。':'两拍音加附点变三拍；它听起来就是持续三拍，不是改变拍号。';if(!e.notes.length)return e.chords?'每个和弦持续四拍，在小节第一拍换键。':'按给定格位演奏鼓点。';const values=e.notes.map(n=>n.beats??(Math.abs(n.duration-1.2)<.01?1.5:Math.abs(n.duration-.3)<.01?.5:Math.round(n.duration+.3)));
 const parts:string[]=[];let start=0;
 while(start<e.notes.length){let end=start+1;while(end<e.notes.length&&values[end]===values[start]&&Math.abs(e.notes[end].beat-e.notes[end-1].beat-values[end-1])<.01)end++;
 const count=end-start;parts.push(count===e.notes.length?'每个音'+values[start]+'拍，共'+count+'个音':(start===0?'先':'再')+count+'个音，每个'+values[start]+'拍');
 if(end<e.notes.length){const rest=e.notes[end].beat-e.notes[end-1].beat-values[end-1];if(rest>.01)parts.push('休息'+Number(rest.toFixed(2))+'拍');}start=end;}
 const tail=(e.totalBeats??16)-(e.notes.at(-1)!.beat+values.at(-1)!);if(tail>.01)parts.push('最后休息'+Number(tail.toFixed(2))+'拍');
 return playingKeys(e)+parts.join('，')+'。'+(e.meter==='6/8'?'六八拍每小节两个大拍；这里时值按四分音符单位说明。':'')+(e.phase?.includes('附点')&&!e.lessonOnly?'附点音要保持到半拍位置，再接下一个音。':'');
}
export function afterDemonstration(e:Exercise){return durationSpeech(e)+(e.lessonOnly?'可以再听，或说下一组开始模仿。':e.review?'':e.notes.length?'可以先试弹。准备好按录制键，听完预备拍再开始。':'可以继续尝试，准备好按录制键。');}

export const performanceCourses=[
 {id:'P11',title:'节拍与时值',goal:'认识拍、休止、细分、附点，稳定开始和结束声音'},
 {id:'P12',title:'三音旋律',goal:'用玛丽三音简化版练相邻音高与回到起点'},
 {id:'P13',title:'乐句与连接',goal:'练习句尾、停顿、两句连接和四句连续演奏'},
 {id:'P14',title:'完整旋律',goal:'从第九小节新材料出发，连接回归句并连续演奏欢乐颂十六小节主题'},
 {id:'P15',title:'预设鼓点',goal:'按给定格位复现伴奏，不要求自行设计编曲'},
 {id:'P16',title:'预设和弦',goal:'按给定键号和小节线换和弦，不考和声选择'},
 {id:'P17',title:'声部配合',goal:'听预设鼓点参照加入旋律，控制进入和结束'},
 {id:'P18',title:'完整作品',goal:'同一工程录旋律、鼓点和和弦，回听并命名保存'},
 {id:'P19',title:'分轨录制入门',goal:'了解逐段录制、重录、合奏与保存，准备进入分轨模式'},
 {id:'P20',title:'自由演奏与录制入门',goal:'了解三部分同时操作的录制、结束、回听与保存'}
];
export const performanceIds=performanceCourses.map(c=>c.id);
export const performanceOverview='欢迎进入演奏教学，一共十门课。'+performanceCourses.map((c,i)=>'第'+(i+1)+'课，'+c.title+'，'+c.goal+'。').join('')+'完整旋律课会连续演奏欢乐颂十六小节主题；作品制作课沿用八小节伴奏练习，按给定方案配鼓点和和弦；为什么这样选择以及如何改编，放在乐理教学。您可随时按住助手提问、跳组、换课或退出，无需顺序通关。请说第一课至第十课或课程名称。';


const three=(title:string,notes:[number,number][]):Exercise=>{let beat=0;const result:ExerciseNote[]=notes.map(([key,beats])=>{const note={key,beat,duration:Math.max(.1,beats-.15),beats};beat+=beats;return note;});return {title,totalBeats:Math.ceil(beat/4)*4,notes:result};};
export const threeNoteExercises:Exercise[]=[
 three('同音定位',[ [9,1],[9,1],[9,2] ]),
 three('向下走：咪来哆',[[9,1],[8,1],[7,2]]),
 three('向上走：哆来咪',[[7,1],[8,1],[9,2]]),
 three('玛丽第一句',[[9,1],[8,1],[7,1],[8,1],[9,1],[9,1],[9,2]]),
 three('玛丽第二句',[[8,1],[8,1],[8,2],[9,1],[9,1],[9,2]]),
 three('玛丽第三句',[[9,1],[8,1],[7,1],[8,1],[9,1],[9,1],[9,1],[9,1]]),
 three('玛丽结束句',[[8,1],[8,1],[9,1],[8,1],[7,4]]),
 three('玛丽四句连接',[[9,1],[8,1],[7,1],[8,1],[9,1],[9,1],[9,2],[8,1],[8,1],[8,2],[9,1],[9,1],[9,2],[9,1],[8,1],[7,1],[8,1],[9,1],[9,1],[9,1],[9,1],[8,1],[8,1],[9,1],[8,1],[7,4]])
];

const segment=(title:string,base:Exercise,from:number,to:number):Exercise=>({title,totalBeats:to-from,notes:base.notes.filter(n=>n.beat>=from&&n.beat<to).map(n=>({...n,beat:n.beat-from}))});
const phraseA:Exercise={...odeFull,totalBeats:16};
const phraseB:Exercise={title:'欢乐颂回应句',totalBeats:16,notes:phraseA.notes.map((n,i)=>({...n,key:i===12?8:i>=13?7:n.key}))};
const join=(title:string,a:Exercise,b:Exercise,gap=0):Exercise=>({title,totalBeats:(a.totalBeats??16)+(b.totalBeats??16)+gap,notes:[...a.notes,...b.notes.map(n=>({...n,beat:n.beat+(a.totalBeats??16)+gap}))]});
export const odeTheme=join('欢乐颂八小节主题教学版',phraseA,phraseB);
// C-major sixteen-bar hymn melody; original eight-bar capstone assets remain unchanged.
const odeResponse:Exercise={...phraseB,title:'欢乐颂第5至8小节'};
const bridgeBars:[number,number][][]=[
 [[8,1],[8,1],[9,1],[7,1]],
 [[8,1],[9,.5],[10,.5],[9,1],[7,1]],
 [[8,1],[9,.5],[10,.5],[9,1],[8,1]],
 [[7,1],[8,1],[4,2]]
];
const odeBridge:Exercise={title:'欢乐颂第9至12小节',totalBeats:16,notes:bridgeBars.flatMap((bar,b)=>{let beat=b*4;return bar.map(([key,beats])=>{const note={key,beats,beat,duration:Math.max(.1,beats-.15)};beat+=beats;return note;});})};
export const odeComplete=join('欢乐颂完整十六小节主题',join('第1至8小节',phraseA,odeResponse),join('第9至16小节',odeBridge,odeResponse));
export const connectionExercises:Exercise[]=[
 segment('欢乐颂第1至2小节',phraseA,0,8),segment('欢乐颂第3至4小节',phraseA,8,16),
 {...phraseA,title:'连接第1至4小节，不额外停顿'},
 segment('欢乐颂第5至6小节',odeResponse,0,8),segment('欢乐颂第7至8小节',odeResponse,8,16),
 {...odeResponse,title:'连接第5至8小节，不额外停顿'},
 segment('连接第1至8小节',odeComplete,0,32),segment('前八小节连续复现',odeComplete,0,32)
];
export const fullMelodyExercises:Exercise[]=[
 segment('欢乐颂中段第9至10小节',odeBridge,0,8),segment('欢乐颂中段第11至12小节',odeBridge,8,16),odeBridge,
 {...odeResponse,title:'欢乐颂回归第13至16小节'},
 segment('连接中段与回归，第9至16小节',odeComplete,32,64),odeComplete,
 {...phraseA,title:'可选复习：第1至4小节',optional:true},
 {...odeResponse,title:'可选复习：第5至8小节',optional:true}
];
export function lastRequiredExercise(id:string,index:number){const bank=exerciseBank(id);return !bank.slice(index+1).some(e=>!e.optional);}
const tutorial=(title:string,teaching:string):Exercise=>({title,notes:[],lessonOnly:true,teaching});
export const multitrackTutorial:Exercise[]=[
 tutorial('分轨与段落是什么','一首作品可以由多个段落组成。每段分旋律、鼓点、和弦三轨；先录一轨，再听着已有声部加入下一轨。本课先讲操作，不会直接录制或改动作品。单击播放键重听，双击进入下一组。'),
 tutorial('进入与确认曲子设置','进入分轨模式后，助手逐步询问新建还是继续作品、名称、拍号、速度和每段小节数。可以按住助手修改参数。录制键先读回准备摘要，再次按录制键开始；听完一小节预备拍再演奏。'),
 tutorial('依次录三轨','先录旋律，到设定小节数自动结束。也能按录制键提前结束，已录部分采用，剩余留空。确认继续后，听着旋律录鼓点，再听两轨录和弦。节拍器和语音提示不进入作品。'),
 tutorial('重录与中断补救','想换一轨，按住助手说重录旋律、鼓点或和弦，并说明段落与范围。默认替换，可撤销；明确说叠加才新增一层。按助手键会先结束本次录制并保留草稿，再收音；草稿不会直接覆盖正式版。续写是您接着演奏，先向助手说明新段落和要录的声部。'),
 tutorial('合奏回听与交付','录完可请助手只播放指定声部、当前小段或全曲，单击播放键回听。工程自动保存，命名后可再次调用、播放和编辑；需要时另行导出工程文件或WAV。导出失败仍保留工程。'),
 tutorial('选择下一步','分轨录制操作介绍结束。可以按住助手说进入分轨录制，听完提示双击播放键进入；也可以说下一章，继续了解自由演奏与录制。当前不会自动开启录音。')
];
export const freeTutorial:Exercise[]=[
 tutorial('自由演奏的三个区域','自由模式没有规定音符和固定结束时长。顶面的十四琴键演奏旋律，左侧八个和弦键选择和弦，顶面矩阵和预设键控制鼓点。可以自由组合，按住助手随时问当前状态。'),
 tutorial('录下三部分操作','按录制键，听完一小节预备拍后开始。一次录制同时记录琴键、和弦选择，以及预设鼓组和手动矩阵的改变；不需要切轨。演奏音高保留，只校正节奏。声音采用原有音源和鼓组编曲。'),
 tutorial('结束与回听','自由录制不会到固定小节自动结束；按录制键结束并保存。按助手键则先结束并保存草稿，再收音。想听刚录内容，请告诉助手回听当前段或全曲，再单击播放键；直接演奏与作品回听是不同的播放范围。'),
 tutorial('保留与继续编辑','工程可以命名保存，之后继续调用，也能导出可编辑工程与WAV。下一次默认替换当前范围，旧版可撤销；想保留并新增一层要明确说叠加。要逐轨精修或接录新段落，可请助手进入分轨录制。'),
 tutorial('选择模式或继续乐理','自由演奏操作介绍结束。按住助手说进入自由演奏，听完提示双击播放键进入；也可以说继续学习乐理，进入下一学习阶段。不会因课程结束自动开录或切换模式。')
];
const accompaniment=drumExercises[5].bits!;
const fullChords=Array.from({length:8},(_,i)=>({beat:i*4,slot:[0,4,0,4,0,4,4,0][i]}));
export const capstoneExercises:Exercise[]=[
 {...odeTheme,title:'第一步：录完整旋律',track:'melody',bits:accompaniment},
 {title:'第二步：听旋律录给定鼓点',notes:[],bits:accompaniment,totalBeats:32,track:'drums'},
 {title:'第三步：听双轨录给定和弦',notes:[],chords:fullChords,totalBeats:32,track:'chords'},
 {title:'第四步：三轨合奏检查与重录',notes:[],totalBeats:32,review:true},
 {title:'第五步：命名保存与作品交接',notes:[],totalBeats:32,review:true}
];

export function performanceNavigation(text:string,currentId?:string):string|undefined{
 const t=text.trim().replace(/[，,。！？!?\s]/g,'').replace(/^(?:好的|好|那么|那)/,'').replace(/(?:吧|好吗|可以吗|谢谢)$/,'');if(/引导|乐理|自由演奏|分轨/.test(t))return undefined;
 if(isNextChapterRequest(text)){const index=performanceIds.indexOf(currentId??'');return performanceIds[index+1];}
 const match=t.match(/^(?:请|帮我|请帮我|带我|请带我|我想|我要)?(?:进入|去|打开|切换到|跳到|到)?(?:演奏教学)?第([一二三四五六七八九十0-9]+)(?:章|课|节)$/);if(!match)return undefined;
 const i='一二三四五六七八九十'.indexOf(match[1]);return performanceIds[i>=0?i:Number(match[1])-1];
}
export function isMelodyPractice(chapter:string,e:Exercise){return ['P12','P13','P14','P17','P18'].includes(chapter)&&e.notes.length>0&&!e.review;}
export function solfegeMelodySpeech(e:Exercise){
 const names=['哆','来','咪','发','嗦','拉','西'];const beatName=(n:number)=>n===.5?'半拍':n===1.5?'一拍半':n+'拍';let result='跟着念：';
 for(let i=0;i<e.notes.length;i++){
  const n=e.notes[i],next=e.notes[i+1],beats=n.beats??Math.round(n.duration+.15);
  result+=names[n.key%7];if(beats!==1)result+='，保持'+beatName(beats);
  const gap=next?next.beat-n.beat-beats:0;if(gap>.01)result+='，休息'+beatName(gap);
  if(next)result+=next.beat%8===0?'。接着：':'、';
 }
 const keys=[...new Set(e.notes.map(n=>n.key))].sort((a,b)=>a-b);
 return result+'。C大调里，'+keys.map(k=>names[k%7]+'是顶面从左数第'+(k+1)+'键').join('，')+'。先在琴键上试一试，听按键播报确认位置。试弹不会生成录音；准备好按录制键，听完预备拍后演奏。单击播放键听示范或回听。';
}

const encouragements:Record<string,string[]>={
 melody:['太棒了！这一句音高、起音和持续时间都对上了！','演奏得很稳，这一句的音和节奏都与示范吻合！','做得漂亮！这次完整跟上了示范。','很好，这一句的节奏和音序都弹准了！','这次完成得很扎实，起音和保持时间都对了！','太好了，这一组从头到尾都对上了！'],
 pitch:['匹配到的音高都对了，这一点做得很好。接下来留意节奏。','找音已经很准确了！再调整一下起音和保持时间。','这些匹配到的音都弹对了，下一次重点照顾时值。'],
 chord:['太棒了！和弦顺序与换键时机都对上了！','换得很稳！这次和弦位置和时机都正确。','做得漂亮，整段和弦连接与目标一致！'],
 drums:['太棒了！整段手动鼓点与目标一致！','节奏图案复现得很好，各个目标位置都对了！','做得很扎实，这段鼓点与指定方案吻合！']
};
const encouragementIndex:Record<string,number>={};
export function encourage(kind:'melody'|'pitch'|'chord'|'drums'){const list=encouragements[kind];const index=encouragementIndex[kind]??0;encouragementIndex[kind]=(index+1)%list.length;return list[index];}
export function rhythmSections(){const groups:{title:string;start:number;end:number}[]=[];for(let i=0;i<rhythmExercises.length;i++){const title=rhythmExercises[i].phase!;const last=groups.at(-1);if(last?.title===title)last.end=i;else groups.push({title,start:i,end:i});}return groups;}
