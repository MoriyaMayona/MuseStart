import {theoryPractice,practiceClip} from './theory-practice.ts';
import {makeProject,currentLayer,tracks,uid,nowISO,beatsPerBar,type Project,type Settings,type MusicEvent,type Take} from './model.ts';
import type {AssetRef,LessonSession} from './generated/domain';
export type Side='a'|'b';
export interface TheoryNote{beat:number;duration:number;midi:number;velocity:number;track:'melody'|'chords';}
export interface TheoryClip{title:string;notes:TheoryNote[];beats:number;bpm:number;meter:'4/4'|'3/4';drums?:string;}
export interface TheoryLesson{title:string;goal:string;lines:string[];focus:string;question:string;answer:Side;why:string;handsOn:string;apply:string;a:TheoryClip;b:TheoryClip;}
const names=['哆','来','咪','发','嗦','拉','西'];
const tune=(title:string,pitches:number[],lengths=pitches.map(()=>1),meter:'4/4'|'3/4'='4/4',bpm=90):TheoryClip=>{let beat=0;const notes=pitches.map((midi,i)=>{const beats=lengths[i];const n:TheoryNote={beat,duration:Math.max(.1,beats-.12),midi,velocity:.65,track:'melody'};beat+=beats;return n;});return {title,notes,beats:Math.ceil(beat/(meter==='3/4'?3:4))*(meter==='3/4'?3:4),meter,bpm};};
const chordClip=(title:string,voicings:number[][],arpeggio=false):TheoryClip=>({title,beats:voicings.length*4,bpm:90,meter:'4/4',notes:voicings.flatMap((chord,i)=>chord.map((midi,j)=>({beat:i*4+(arpeggio?j*.5:0),duration:arpeggio?.8:3.6,midi,velocity:.45,track:'chords' as const})))});
const C=[48,52,55],F=[48,53,57],G=[47,50,55];
const ode=tune('欢乐颂开头',[64,64,65,67,67,65,64,62]);
const mary=tune('玛丽三音短句',[64,62,60,62,64,64,64],[1,1,1,1,1,1,2]);
const twinkle=tune('小星星开头',[60,60,67,67,69,69,67],[1,1,1,1,1,1,2]);
const brother=tune('两只老虎开头',[60,62,64,60,60,62,64,60]);
const shift=(c:TheoryClip,semitones:number,title:string):TheoryClip=>({...c,title,notes:c.notes.map(n=>({...n,midi:n.midi+semitones}))});
const join=(title:string,...clips:TheoryClip[]):TheoryClip=>{let at=0;const notes:TheoryNote[]=[];for(const c of clips){notes.push(...c.notes.map(n=>({...n,beat:n.beat+at})));at+=c.beats;}return {...clips[0],title,notes,beats:at};};
const harmony=(title:string,c:TheoryClip,voicings:number[][],arpeggio=false):TheoryClip=>({...c,title,notes:[...c.notes,...chordClip(title,voicings,arpeggio).notes.filter(n=>n.beat<c.beats)]});
const rhythm=(title:string,lengths:number[],meter:'4/4'|'3/4'='4/4')=>tune(title,lengths.map(()=>60),lengths,meter);
const accents=(title:string,size:3|4):TheoryClip=>{const c=tune(title,Array(12).fill(60),Array(12).fill(1),size===3?'3/4':'4/4');c.notes=c.notes.map((n,i)=>({...n,velocity:i%size===0?.8:.35}));return c;};
const sparse='00000000000000000010001010001000',dense='00000000111111110010001010101010';
const entry=(title:string,goal:string,explanation:string,focus:string,question:string,answer:Side,why:string,handsOn:string,apply:string,a:TheoryClip,b:TheoryClip):TheoryLesson=>({title,goal,lines:[explanation],focus,question,answer,why,handsOn,apply,a,b});
const example=(chapter:string,unit:number,trial=0)=>practiceClip(theoryPractice[chapter][unit][trial]);
const withNotes=(clip:TheoryClip,pitches:number[])=>({...clip,notes:clip.notes.map((n,i)=>({...n,midi:pitches[i]??n.midi}))});
export const theoryCurriculum:Record<string,TheoryLesson[]>={
 T01:[
 entry('速度：跟上快慢','跟着不同速度的节拍器按键','节拍器每响一下是一拍。声音间隔长，速度慢；间隔短，速度快。先听两段相同的琴声，比较快慢。','只比较声音的快慢。','哪一段更快？','b','第二段每两声之间的间隔更短，所以速度更快。','跟节拍器按8号琴键。','',{...rhythm('慢速四拍',[1,1,1,1]),bpm:80},{...rhythm('快速四拍',[1,1,1,1]),bpm:120}),
 entry('三拍和四拍：找到重拍','在三拍和四拍中找到每小节第一拍','三拍一组是强、弱、弱；四拍一组是强、弱、弱、弱。每组较重的第一声叫重拍。','听两次较重的声音之间隔着几声。','哪一段是三拍一组？','a','第一段是强、弱、弱，三拍一组。第二段是强、弱、弱、弱，四拍一组。','只在较重的节拍器声上按8号琴键。','',accents('三拍重音',3),accents('四拍重音',4)),
 entry('休止：第二拍不弹','第二拍休止时仍保持后面的节奏','休止就是这时不弹琴。下面两段都长四拍，其中一段第二拍没有琴声，第三拍仍按原来的时间发声。','听哪一段第二拍没有琴声。','哪一段第二拍没有琴声？','b','第二段在第二拍不弹，第三、四拍照常弹。休止不会把后面的音提前。','跟节拍器，在每小节第一、三、四拍按键。','',rhythm('连续四拍',[1,1,1,1]),{...rhythm('第二拍不弹',[1,1,1]),beats:4,notes:[{beat:0,duration:.8,midi:60,velocity:.65,track:'melody'},{beat:2,duration:.8,midi:60,velocity:.65,track:'melody'},{beat:3,duration:.8,midi:60,velocity:.65,track:'melody'}]}),
 entry('附点：一拍半接半拍','按出一拍半、半拍和两拍','一拍延长一半，就是一拍半；这叫附点。听两种节奏：第一种是一拍、一拍、两拍；第二种是一拍半、半拍、两拍。两种总共都是四拍。','比较第二个音什么时候开始。','哪一段的第一个音保持得更久？','b','第二段第一个音保持一拍半，第二个音只有半拍。','用8号琴键按住一拍半、半拍、两拍。','',rhythm('一拍一拍两拍',[1,1,2]),rhythm('一拍半半拍两拍',[1.5,.5,2]))
 ],
 T02:[
 entry('主音：句尾回到哆','听出并弹出主音落点','主音是这一调的中心。先听相同的句头：一个结尾回到哆，另一个停在来。','注意最后的音。','哪一段回到哆？','a','第一段最后是哆；第二段停在来。','按10、9、8、8号。','',example('T02',0),withNotes(example('T02',0),[64,62,62,62])),
 entry('相邻走与跳进','用相邻键和间隔键区分音程','相邻的音叫级进；跳过中间的音叫跳进。先听小步走和较大的跳动。','比较相邻两音的距离。','哪一段跳过了中间的音？','b','第二段跳过中间的音；第一段按相邻的音上行。','分别弹相邻和跳进音型。','',example('T02',1,0),example('T02',1,1)),
 entry('大调和自然小调','保持主音不变听调式改变','主音都选C。大调的咪，在自然小调中降低半音。旋钮改变调式后，相同琴键也会发出不同音高。','注意咪的变化。','哪一段把咪降低了？','b','第二段是自然小调，咪比第一段低半音。','用调式旋钮切换，再弹同一组键。','',example('T02',2,0),example('T02',2,1)),
 entry('移调：整句一起移动','实际切换主音并保持音程关系','移调是把整句一起提高或降低，音与音之间的关系不变。先听C大调，再听D大调。','听整句是否一起变高。','哪一段整体更高？','b','第二段所有音都提高两个半音，琴键顺序没有变。','只改主音旋钮，重复同一句。','',example('T02',3,0),example('T02',3,1))
 ],
 T03:[
 entry('三和弦：三个构成音','分别弹构成音，再一起弹','哆、咪、嗦可以组成C大三和弦。它们可以依次进入，也可以同时发声。','听三个音是否一起进入。','哪一段三个音同时开始？','b','第二段的哆、咪、嗦同时发声。','分开弹与同时按三个琴键。','',example('T03',0,0),example('T03',0,1)),
 entry('大三和弦与小三和弦','用调式改变同根音和弦','主音保持C。大调的1号和弦是哆、咪、嗦；自然小调把其中的咪降低半音。','注意和弦中间那个音。','哪一段的咪降低了？','b','第二段是C小三和弦，中间的音比第一段低半音。','切换调式后按同一和弦键。','',example('T03',1,0),example('T03',1,1)),
 entry('属七和弦：多出一个音','实际比较5号与8号和弦','在C大调，5号是嗦、西、来，8号再加一个发，成为属七和弦。','注意后一个和弦是否增加了音。','哪一段后面多出了发？','b','第二段后面的8号和弦比5号多出发。','按5号，再换8号。','',{...example('T03',2),notes:example('T03',2).notes.filter(n=>n.midi!==65)},example('T03',2)),
 entry('换和弦：构成音改变','按指定次序切换不同和弦','C、F、G三个和弦的构成音不同。换和弦时，听到的是一组音换成另一组音。','注意每次换键后的声音。','哪一段换成了不同和弦？','b','第二段依次换了C、F、G，第一段一直是C。','依次换1、4、5号。','',withNotes(example('T03',3),[48,52,55,48,52,55,48,52,55]),example('T03',3))
 ],
 T04:[
 entry('根位与第一转位','改变最低音而保留构成音','C和弦由哆、咪、嗦组成。把咪放在最低处，仍是C和弦，叫第一转位。','注意后一个和弦的最低音。','哪一段后面以咪作最低音？','b','第二段后一个和弦最低是咪，构成音仍是哆、咪、嗦。','用琴键实际排列最低音。','',withNotes(example('T04',0),[48,52,55,48,52,55]),example('T04',0)),
 entry('第二转位：嗦在最低','按出以五音作最低音的和弦','把嗦放在C和弦的最低处，叫第二转位。先听咪在最低，再听嗦在最低。','听最低的音由咪变到嗦。','哪一段后面以嗦作最低音？','b','第二段后一个和弦的最低音是嗦。','从第一转位换到第二转位。','',withNotes(example('T04',1),[52,55,60,52,55,60]),example('T04',1)),
 entry('共同音与连接','保留共同音并小幅移动其他音','相邻和弦可能有共同音。把共同音保留在同一个位置，其他音只移动一点，连接会更平稳。','比较换和弦时上方音的跳动。','哪一段音区移动较小？','b','第二段保留哆，另外两个音只向相邻音移动。','保留1号键，移动另外两个手指。','',withNotes(example('T04',2),[48,52,55,65,69,72]),example('T04',2)),
 entry('转位后回到根位','听出并按出低音回归','同一个C和弦可以换排列，也可以回到原来的排列。最低音从咪回到哆，构成音没有换成另一个和弦。','注意最后的最低音。','哪一段最后回到低音哆？','b','第二段最后以哆作最低音，回到根位。','从第一转位回到根位。','',withNotes(example('T04',3),[52,55,60,52,55,60]),example('T04',3))
 ],
 T05:[
 entry('主功能：调性的中心','用主和弦衬托主音','在C大调中，C和弦是主和弦。它与主音哆组合，能帮助句子停稳。','听背景和弦与最后的哆。','哪一段用C和弦衬托哆？','b','第二段用C和弦衬托哆。','先按1号和弦，再按8号琴键。','',withNotes(example('T05',0),[55,59,62,60]),example('T05',0)),
 entry('属到主：期待与解决','用属和弦回到主和弦','在C大调，G是属和弦，C是主和弦。听停在G，以及从G回到C的差别。','比较最后是否回到中心。','哪一段最后回到主和弦？','b','第二段从5号G回到1号C。','先按5号，再换1号。','',withNotes(example('T05',1),[55,59,62,55,59,62]),example('T05',1)),
 entry('下属、属、主的连接','按出展开再收束的进行','在C大调，F常用于展开，G带出回归的期待，C让句子收束。','留意中间与最后的和弦。','哪一段最后回到C？','b','第二段是F、G、C，最后回到主和弦。','依次按4、5、1号。','',withNotes(example('T05',2),[53,57,60,55,59,62,55,59,62]),example('T05',2)),
 entry('开放与收束结尾','先停留再解决','句子可以暂时停在属和弦，也可以继续回到主和弦。这里先停留在G，再用C结束。','听最后一个和弦。','哪一段最后得到收束？','b','第二段最后换回C，第一段仍停在G。','按1、5、5、1号，听最后的回归。','',withNotes(example('T05',3),[48,52,55,55,59,62,55,59,62,55,59,62]),example('T05',3))
 ],
 T06:[
 entry('动机：短音型重复','弹出能认出来的短音型','一小段容易辨认的音型叫动机。原样重复，能让人再次认出它。','比较后半句是否与前半句相同。','哪一段后半句原样重复？','a','第一段两次都是哆、来、咪、哆。','原样重复8、9、10、8号。','',example('T06',0),withNotes(example('T06',0),[60,62,64,60,64,65,67,64])),
 entry('句尾：保持一个音','用长音形成句尾','句尾可以把一个音保持久一些，让人听出一句到这里结束。','听最后一个音的长度。','哪一段最后一个音保持两拍？','b','第二段最后的咪保持两拍。','最后按住10号键到结束。','',{...example('T06',1),notes:example('T06',1).notes.map((n,i)=>i===2?{...n,duration:.75}:n)},example('T06',1)),
 entry('问句与回答','用结尾音区分未完与结束','相同材料可以有不同结尾。先停在来，再回到哆，会形成继续与回答的关系。','注意最后回到哪个音。','哪一段最后回到哆？','b','第二段最后是哆，第一段最后是来。','按10、9、9、8号。','',withNotes(example('T06',2),[64,62,62,62]),example('T06',2)),
 entry('变奏：保留音序改变节奏','同样音序改成长短节奏','音高次序不变，只改变长短，也能形成变奏。先听均匀的四个音，再听开头长短相接。','听开头两个音的长短。','哪一段开头是长音接短音？','b','第二段开头是一拍半、半拍，音序没有变。','按相同四个键，改变长短。','',tune('均匀',[60,62,64,60]),example('T06',3))
 ],
 T07:[
 entry('重复：同一句再来一次','弹出重复关系','两句材料一样，就是重复。先听后半句是否还和开头一样。','记住开头两个音。','哪一段后半句原样重复？','a','第一段两次都是哆、来。','按8、9，再8、9号。','',example('T07',0),example('T07',1)),
 entry('对比：第二句换材料','弹出不同材料的连接','第二句换成不同的音型，就形成对比。这里第一句是哆、来，第二句是嗦、咪。','听第二句有没有换材料。','哪一段第二句换成嗦、咪？','b','第二段从哆、来换成嗦、咪。','按8、9，再12、10号。','',example('T07',0),example('T07',1)),
 entry('回归：对比后回到开头','弹出原句返回的结构','先说一句，再换一句，最后让开头回来，就是带回归的三段组织。','听结尾是否回到开头。','哪一段结尾回到哆、来？','a','第一段在对比之后回到哆、来。','按8、9；12、10；8、9号。','',example('T07',2),example('T07',3)),
 entry('次序：重复放在前面','改变材料排列并听出结果','同样两种材料，排列不同，整体就不同。现在把相同两句放在前面，最后才换材料。','听最后用的是哪一句。','哪一段最后是嗦、咪？','b','第二段先重复哆、来，最后是嗦、咪。','按8、9；8、9；12、10号。','',example('T07',2),example('T07',3))
 ],
 T08:[
 entry('声部：旋律与和声','听旋律并加入和弦','旋律是可以跟唱的音序，和弦是衬托它的一组音。这里保留同一句旋律，比较有无和弦。','听旋律后面有没有和弦。','哪一段加了和弦？','b','第二段保留旋律，并加了和弦声部。','听系统旋律，在小节开始按和弦。','',{...example('T08',0),notes:example('T08',0).notes.filter(n=>n.track==='melody')},example('T08',0)),
 entry('密度：鼓点留白','用实体矩阵安排稀疏鼓点','鼓点不是越多越好。先听同一句旋律配稀疏和密集的鼓点，再用矩阵留出空隙。','听鼓声出现的次数。','哪一段鼓点较少？','a','第一段鼓点较少，给旋律留下了更多空隙。','检查实体矩阵四个指定位置。','',example('T08',1),{...example('T08',1),drums:dense}),
 entry('伴奏型：让和弦依次进入','听旋律弹分解伴奏','同一个和弦，三个音可以同时奏，也可以依次奏。旋律保持不变，比较背景怎样进入。','只听背景三个低音。','哪一段背景音依次进入？','b','第二段低音依次进入，构成音仍相同。','听旋律，用左组琴键弹分解伴奏。','',{...example('T08',2),notes:example('T08',2).notes.map(n=>n.track==='melody'&&n.midi<60?{...n,beat:n.beat<2?0:2}:n)},example('T08',2)),
 entry('三声部：各做什么','组合旋律、鼓点和和弦','旋律唱主要音序，鼓点给节奏，和弦提供和声。现在听三者怎样配合，再由你设置鼓点并加入和弦。','听背景有几个声部。','哪一段同时有旋律、鼓点和和弦？','b','第二段有旋律、鼓点与和弦；第一段没有鼓点。','设置矩阵，再听旋律换和弦。','',{...example('T08',3),drums:undefined},example('T08',3))
 ]
};
export function theoryLesson(id:string,index:number){return theoryCurriculum[id]?.[index];}
export function theoryRound(session:LessonSession|null){return Math.max(0,Math.min(2,Number(session?.observations.filter(o=>o.message.startsWith('theory-round:')).at(-1)?.message.split(':')[1]??0)));}
export function theoryPair(id:string,index:number,_round=0){const lesson=theoryLesson(id,index);if(!lesson)throw Error('乐理小节不存在');return {a:lesson.a,b:lesson.b,answer:lesson.answer};}
export function theoryWhy(id:string,index:number,_round=0){return theoryLesson(id,index)?.why??'';}
export function theoryIndex(taskId:string){return Math.max(0,Number(taskId.match(/\.unit\.(\d+)(?:\.attempt\.[\w-]+)?$/)?.[1]??1)-1);}
export function theoryAnswerSide(text:string):Side|undefined{const t=text.replace(/[，,。！？!?\s]/g,'').toLowerCase();if(/^(?:我选|我觉得是|我觉得|应该是|是|答案是|选择|选)?(?:a|甲|第一种|第一版|第一个|第一段)$/.test(t))return 'a';if(/^(?:我选|我觉得是|我觉得|应该是|是|答案是|选择|选)?(?:b|乙|第二种|第二版|第二个|第二段)$/.test(t))return 'b';}
export function theoryProject(clip:TheoryClip,settings:Settings,assets:Record<string,AssetRef>,title:string):Project{
 const s={...structuredClone(settings),bpm:clip.bpm,meter:clip.meter,tonic:0,scaleId:'major',melodyInstrument:assets.acoustic_grand_piano,chordInstrument:assets.acoustic_grand_piano};const p=makeProject(s,title),section=p.sections[p.arrangement[0].sectionId];section.lengthBeats=clip.beats;section.plannedBars=clip.beats/beatsPerBar(clip.meter);
 const captureId=uid();p.captures[captureId]={id:captureId,audioStartMonotonicMs:0,onsetGraceMs:0,stopSeconds:clip.beats*60/clip.bpm,lastCheckpointSeconds:0,events:[]};
 for(const track of tracks){const events:MusicEvent[]=clip.notes.filter(n=>n.track===track).map((n,i)=>({id:uid(),position:n.beat,sequence:i,value:{kind:'note' as const,noteId:uid(),midi:n.midi,duration:n.duration,velocity:n.velocity,instrument:track==='chords'?s.chordInstrument:s.melodyInstrument}}));if(track==='drums'&&clip.drums)events.push({id:uid(),position:0,sequence:0,value:{kind:'drumConfig',enabled:true,bits:clip.drums,kit:s.drumKit,preset:s.preset}});if(!events.length)continue;const layer=currentLayer(section,track),take:Take={id:uid(),sectionId:section.id,track,layerId:layer.id,parentTakeId:null,operationId:uid(),createdAt:nowISO(),status:'complete',stopReason:'natural',range:{start:0,end:clip.beats},initialSnapshot:{settings:s,drumBits:clip.drums??'0'.repeat(32),drumsEnabled:!!clip.drums,activeChord:null,heldNotes:[],trackGains:{melody:1,drums:1,chords:1}},events,renderEvents:[],renderer:{id:'theory-generated-example',version:'1',sampleRate:48000},captureId,derivedFromTakeId:null,timing:'raw',quantization:{enabled:false,gridBeats:.25,strength:1,pitchCorrection:false,algorithmVersion:'none'},corrections:[]};p.takes[take.id]=take;layer.takeIds.push(take.id);layer.activeTakeId=take.id;}
 return p;
}
export const theoryOverview='欢迎进入乐理教学。我们从听声音开始，不需要先认识乐谱。每组先听两段声音、回答问题，再用琴键、和弦键、旋钮或鼓点矩阵实际练习。系统按真实操作反馈。单击播放键听声音，双击继续当前步骤，按住助手随时提问。听不清可以重听，不会也能跳过，不要求答对才能继续。已准备第一章第一组，认识速度。请直接双击实体播放键开始。也可按住助手说开始学习，或说想学的章节。';
