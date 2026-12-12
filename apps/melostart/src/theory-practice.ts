import type {TheoryClip,TheoryNote} from './theory-curriculum.ts';
import {rhythmTasks,rhythmFeedback,practicePitch,type RhythmTask,type RhythmInput,type RhythmTarget} from './theory-rhythm.ts';
export {practicePitch};
const keys=(seq:number[],gap=1):RhythmTarget[]=>seq.map((key,i)=>({key:key-1,beat:i*gap}));
const chord=(seq:number[],gap=2):RhythmTarget[]=>seq.map((key,i)=>({kind:'chord',key:key-1,beat:i*gap}));
const held=(seq:number[],beat=0,duration=2):RhythmTarget[]=>seq.map(key=>({key:key-1,beat,duration}));
const notes=(title:string,targets:RhythmTarget[],instruction:string,extra:Partial<RhythmTask>={}):RhythmTask=>({title,bpm:90,meter:'4/4',beats:4,targets,instruction,requires:{tonic:0,scaleId:'major'},...extra});
const progress=(title:string,seq:number[],instruction:string):RhythmTask=>notes(title,chord(seq),instruction,{beats:Math.ceil(seq.length*2/4)*4});
const bits=(cells:number[])=>Array.from({length:32},(_,i)=>cells.includes(i)?'1':'0').join('');
const tune=[8,9,10,8,8,9,10,8].map((key,beat)=>({key:key-1,beat,duration:.8}));
export const theoryPractice:Record<string,RhythmTask[][]>={T01:rhythmTasks,
 T02:[
 [notes('回到主音',keys([10,9,8,8]),'先听四下预备拍。用右组琴键，依次按10、9、8、8号，每拍一次。最后回到哆。')],
 [notes('相邻走',keys([8,9,10,11]),'先听四下预备拍。每拍按一个键，依次8、9、10、11号。'),notes('跳过中间音',keys([8,10,12,10]),'先听四下预备拍。每拍依次按8、10、12、10号，听比相邻键更大的音高变化。')],
 [notes('大调里的咪',keys([10,9,8,9]),'用左侧调式旋钮选大调。听四下预备拍后，每拍依次按10、9、8、9号。',{requires:{tonic:0,scaleId:'major'}}),notes('同主音小调',keys([10,9,8,9]),'只用左侧调式旋钮改成自然小调，主音仍是C。预备拍后按同样的10、9、8、9号键，听咪变低。',{requires:{tonic:0,scaleId:'minor'}})],
 [notes('C调短句',keys([8,9,10,8]),'用主音旋钮选C，调式旋钮选大调。预备拍后，每拍按8、9、10、8号。',{requires:{tonic:0,scaleId:'major'}}),notes('同一句移到D调',keys([8,9,10,8]),'只把左侧主音旋钮从C改成D，仍是大调。预备拍后按相同的8、9、10、8号键，听整句一起变高。',{requires:{tonic:2,scaleId:'major'}})]
 ],
 T03:[
 [notes('分开弹和弦构成音',keys([8,10,12]),'听四下预备拍。依次按8、10、12号琴键，每拍一个；第四拍不弹。'),notes('三个音一起弹',held([8,10,12]),'听四下预备拍。第一拍同时按住8、10、12号琴键，保持两拍再松开。')],
 [notes('听大三和弦',chord([1]),'主音选C、调式选大调。预备拍后第一拍按一次左侧最近的1号和弦键。',{requires:{tonic:0,scaleId:'major'}}),notes('听同根音小三和弦',chord([1]),'主音仍选C，只把调式旋钮改为自然小调。预备拍后第一拍按同一枚1号和弦键。',{requires:{tonic:0,scaleId:'minor'}})],
 [progress('三和弦与属七', [5,8],'主音C、大调。预备拍后第一拍按5号和弦键，第三拍换8号；比较多出的一个音。')],
 [progress('构成音变了才换和弦',[1,4,5],'预备拍后第一拍按1号和弦键，第三拍换4号，下一小节第一拍换5号。')]
 ],
 T04:[
 [notes('根位到第一转位',[...held([1,3,5],0,1.5),...held([3,5,8],2,1.5)],'预备拍后，第一拍同时按1、3、5号琴键，保持一拍半后松开；第三拍同时按3、5、8号，保持一拍半。注意最低音从哆变成咪。')],
 [notes('第一转位到第二转位',[...held([3,5,8],0,1.5),...held([5,8,10],2,1.5)],'预备拍后，第一拍同时按3、5、8号，第三拍同时按5、8、10号；每组保持一拍半。听最低音从咪变成嗦。')],
 [notes('相近音区连接',[...held([1,3,5],0,1.5),...held([1,4,6],2,1.5)],'预备拍后，第一拍同时按1、3、5号，第三拍同时按1、4、6号，各保持一拍半。两组都有1号键，其他手指只移到相邻键。')],
 [notes('转位后回到根位',[...held([3,5,8],0,1.5),...held([1,3,5],2,1.5)],'预备拍后，第一拍同时按3、5、8号，第三拍同时按1、3、5号，各保持一拍半。这次让最低音从咪回到哆。')]
 ],
 T05:[
 [notes('主和弦与主音',[{kind:'chord',key:0,beat:0},{key:7,beat:2}], '预备拍后第一拍按1号和弦键，第三拍按右组8号琴键哆。听主和弦与主音的稳定关系。')],
 [progress('属和弦解决到主和弦',[5,1],'预备拍后第一拍按5号和弦键，第三拍换1号；听回到主和弦的结束感。')],
 [progress('经过下属回到主和弦',[4,5,1],'预备拍后每两拍按4、5、1号和弦键；先展开，再经过属和弦回到主和弦。')],
 [progress('开放结尾与收束结尾',[1,5,5,1],'预备拍后，每两拍按1、5、5、1号；中间停留在5号，最后用1号收束。')]
 ],
 T06:[
 [notes('动机重复',keys([8,9,10,8,8,9,10,8]),'预备拍后，每拍按8、9、10、8号，再原样按一次8、9、10、8号。',{beats:8})],
 [notes('句尾保持',[{key:7,beat:0},{key:8,beat:1},{key:9,beat:2,duration:2}], '预备拍后，第一拍按8号、第二拍按9号，第三拍按住10号两拍，到结束才松开。')],
 [notes('问句与回答',keys([10,9,9,8]),'预备拍后，每拍按10、9、9、8号。前两个音停在来，后两个音回到哆。')],
 [notes('同一动机改变节奏',[{key:7,beat:0,duration:1.5},{key:8,beat:1.5,duration:.5},{key:9,beat:2},{key:7,beat:3}], '这次按8、9、10、8号，节奏改成长、短、一拍、一拍。单击听示范；录制时先听四下预备拍，再跟半拍提示声弹。',{halfClicks:true})]
 ],
 T07:[
 [notes('相同乐句重复',keys([8,9,8,9]),'第一句用8、9号，第二句仍用8、9号。预备拍后每拍按一个键，共四次。')],
 [notes('两句形成对比',keys([8,9,12,10]),'第一句用8、9号，第二句改用12、10号。预备拍后每拍一次。')],
 [notes('对比后回到开头',keys([8,9,12,10,8,9]),'预备拍后，每拍按8、9，再12、10，最后回到8、9号。第七、八拍不弹。',{beats:8})],
 [notes('把重复放在前面',keys([8,9,8,9,12,10]),'预备拍后，每拍按8、9，再8、9，最后12、10号。第七、八拍不弹；比较结尾是否还回到开头。',{beats:8})]
 ],
 T08:[
 [notes('给旋律加入和弦',chord([1,1],4),'先听四下预备拍。系统播放旋律，你只在第一小节第一拍、第二小节第一拍各按一次1号和弦键。',{beats:8,backing:tune})],
 [notes('给旋律留出鼓点空隙',[],'按顶面手动键。只打开底鼓第1、5格、拍手第3、7格，其余格子关闭。按录制键听与旋律的配合，系统检查实体矩阵。',{beats:8,matrix:bits([24,28,18,22]),backing:tune})],
 [notes('听旋律弹分解伴奏',[{key:0,beat:0},{key:2,beat:.5},{key:4,beat:1},{key:0,beat:2},{key:2,beat:2.5},{key:4,beat:3}], '系统播放右侧音区的旋律。你只用左组琴键，按1、3、5号，再按1、3、5号；每组三个音依次在第一拍、半拍后、第二拍进入。先单击听示范。',{backing:tune.slice(0,4),halfClicks:true})],
 [notes('旋律鼓点与和弦分工',chord([1,5],4),'先按手动键，只打开底鼓第1、5格，拍手第3、7格、闭镲第1、3、5、7格。预备拍后听系统旋律，在第一小节第一拍按1号和弦键，第二小节第一拍换5号。',{beats:8,matrix:bits([24,28,18,22,8,10,12,14]),backing:tune})]
 ]};
export function practiceFeedback(task:RhythmTask,inputs:RhythmInput[],matrix?:string){const note=rhythmFeedback(task,inputs);if(!task.matrix)return note;const names=['开镲','闭镲','拍手','底鼓'],errors:string[]=[];let hit=0,union=0;for(let i=0;i<32;i++){const expected=task.matrix[i]==='1',actual=matrix?.[i]==='1';if(expected||actual)union++;if(expected&&actual)hit++;if(expected!==actual)errors.push(names[Math.floor(i/8)]+'第'+(i%8+1)+'格应'+(expected?'开启':'关闭')+'。');}const matrixScore=matrix===undefined?0:Math.round(100*hit/Math.max(1,union)),score=task.targets.length?Math.round((note.score+matrixScore)/2):matrixScore,correct=matrixScore===100&&(!task.targets.length||note.correct);return {...note,score,correct,errors:[...errors,...(task.targets.length?note.errors:[])],message:(matrix===undefined?'没有收到实体矩阵状态，请连接硬件并按手动键。':errors.length?'矩阵有'+errors.length+'处需要调整。'+errors.slice(0,3).join(''):'矩阵位置正确。')+(task.targets.length?note.message:'')};}

export function practiceVoicing(slot:number,requires?:{tonic?:number;scaleId?:string}){if(slot===7)return [55,59,62,65].map(n=>n+(requires?.tonic??0));return [slot,slot+2,slot+4].map(degree=>practicePitch(degree,requires));}
export function practiceClip(task:RhythmTask,title=task.title):TheoryClip {const notes:TheoryNote[]=task.targets.flatMap<TheoryNote>((n,i)=>n.kind==='chord'?practiceVoicing(n.key!,task.requires).map(midi=>({beat:n.beat,duration:Math.max(.2,(task.targets.filter(t=>t.kind==='chord'&&t.beat>n.beat).sort((a,b)=>a.beat-b.beat)[0]?.beat??task.beats)-n.beat-.1),midi,velocity:.5,track:'chords' as const})):[{beat:n.beat,duration:n.duration??.75,midi:practicePitch(n.key??7,task.requires),velocity:.65,track:'melody' as const}]);if(task.backing)notes.push(...task.backing.map(n=>({beat:n.beat,duration:n.duration,midi:practicePitch(n.key),velocity:.35,track:'melody' as const})));return {title,notes,beats:task.beats,bpm:task.bpm,meter:task.meter,drums:task.matrix};}
