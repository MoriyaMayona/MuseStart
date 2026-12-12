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
export const theoryCurriculum:Record<string,TheoryLesson[]>={
 T01:[
 entry('拍与速度：时间的脚步','分清音符个数和拍的速度','拍是稳定的时间参照；速度说明一分钟有多少拍。一个拍中可以有一个或多个音，音变多不一定更快。','先用手轻点稳定脚步，再听音符。','哪一种的拍走得更快？','b','乙只提高了每分钟拍数；音高和音序没有变。','可试前面板速度旋钮，停下后听最终数值；不要求按固定节拍敲键。','给玛丽选择舒缓或较快的速度。',{...mary,title:'玛丽，90拍每分钟'},{...mary,title:'玛丽，120拍每分钟',bpm:120}),
 entry('三四拍与四四拍：重音的分组','听出三拍与四拍一组','三四拍每小节三拍，四四拍每小节四拍。本例用同样12个音、同样速度，只改变重音分组。不要只靠片段总时长猜答案。','注意较响的音隔几拍回来。','哪一种是三拍一组？','a','甲每三个拍出现一次较强音，乙每四拍出现一次。','试前面板拍号旋钮选三四或四四，再听助手报值。','选择三拍分组或四拍分组作为本次节奏草图。',accents('每三拍一个重音',3),accents('每四拍一个重音',4)),
 entry('细分与休止：拍还在走','区分半拍细分与不发声','两个半拍合成一拍；休止时拍仍向前走。比较只听同一个哆，乙在第二拍不发声。','在静音处继续轻点拍。','哪一种第二拍留空？','b','乙在第一拍后空出一拍，再从第三拍发声；没有把后面的音提前。','用第8键哆试一拍、停一拍、再两拍；R不负责本节听辨。','选择连续音或留出呼吸的版本。',rhythm('连续四拍',[1,1,1,1]),{...rhythm('第二拍休止',[1,1,1]),beats:4,notes:[{beat:0,duration:.88,midi:60,velocity:.65,track:'melody'},{beat:2,duration:.88,midi:60,velocity:.65,track:'melody'},{beat:3,duration:.88,midi:60,velocity:.65,track:'melody'}]}),
 entry('附点：增加原时值的一半','用附点改变音的起点，保持小节总拍数','一拍音加附点是一拍半，后接半拍仍合计两拍。两拍音加附点是三拍；三拍的听感不等于能仅凭声音识别谱面有没有附点。','两版都四拍，只比较第二个音何时进入。','哪一种第二个音晚半拍进入？','b','甲是一拍、一拍、两拍；乙是一拍半、半拍、两拍，总共都四拍。','用第8键试一拍半、半拍、两拍。先听清长短，不必同时说话。','选择均匀或附点节奏草图。',rhythm('一、一、二',[1,1,2]),rhythm('一拍半、半拍、二',[1.5,.5,2]))
 ],
 T02:[
 entry('主音：音乐的落点','在短句中听到继续与回家','主音是调性的中心，C大调的主音是哆。落点需要上下文，不是任何低音或长音都是主音。','比较相同句头、不同句尾。','哪一种最后落在哆？','a','甲的句尾回到哆，乙停在来；这里只比较这两个明确写好的结束音。','先按第8键哆，再按第9键来，听两者在句尾的不同感觉。','为原创问答句选结束音。',tune('回到哆',[60,64,67,62,60],[1,1,1,1,4]),tune('停在来',[60,64,67,62,62],[1,1,1,1,4])),
 entry('音阶与音程：相邻和跳进','听出级进与跳进','音阶按一定音程排列。C大调中咪到发、西到高哆是半音，其他相邻音是全音。十四键按当前调式排列，不是每个相邻键都隔同样半音数。','听音高是否一步一步，还是跳过中间音。','哪一种是哆、咪、嗦的跳进？','b','甲哆来咪发是相邻级进，乙跳过来和发。','顶面右组第8、9、10、11键试级进；第8、10、12键试跳进。','选较平稳或跳跃的原创动机。',tune('级进',[60,62,64,65],[1,1,1,1]),tune('跳进',[60,64,67,64],[1,1,1,1])),
 entry('同主音大调与自然小调','听到音程变化而非只用情绪标签','同主音比较保持哆不变，把大调的咪拉西降低半音得到自然小调。本例只是同一旋律的调式练习变体，不宣称原曲本来如此。','速度、音色不变，听玛丽的第三个音级如何变化。','哪一种使用自然小调的降咪？','b','乙把大调咪降半音，主音仍是哆。不能把大调等同快乐、小调等同悲伤。','左侧调式旋钮可选大调或自然小调；同一个第10键会随调式改变音高。','选择玛丽大调或小调练习变体。',mary,{...mary,title:'玛丽同主音小调变体',notes:mary.notes.map(n=>({...n,midi:n.midi===64?63:n.midi}))}),
 entry('移调：关系保持，整体移动','分清移调与换调式','移调把每个音整体移动相同距离，音与音的关系保留。把C大调提高两个半音到D大调，不能只改一个音。','听整个短句是否整体变高。','哪一种整体提高一个全音？','b','乙所有音都提高两个半音，仍保持相同音程与节奏。','试左侧主音旋钮，从C到D；保持调式不变。','为小星星选较低或较高的音区。',twinkle,shift(twinkle,2,'小星星整体提高全音'))
 ],
 T03:[
 entry('三和弦：根音、三音、五音','分别听构成音，再听合奏','以C大三和弦为例，根音哆、三音咪、五音嗦。名称是构成关系；根音不一定等于转位时的最低音。','注意声音是依次进入还是一起发声。','哪一种三个构成音同时发声？','b','甲依次弹哆咪嗦，乙同时奏三个音，构成音相同。','左侧和弦1可听哆咪嗦，顶面第8、10、12键可分别试听。','选分解或同时奏的三和弦。',chordClip('依次听构成音',[C],true),chordClip('三个构成音同时奏',[C])),
 entry('大三与小三：只改变三音','听出同根音的大三与小三和弦','保持根音哆和五音嗦不变，咪降半音就从C大三和弦变成C小三和弦。只比较一个变化。','听中间的音。','哪一种三音降低半音？','b','乙为哆、降咪、嗦；甲为哆、咪、嗦。','C大调的和弦2是来发拉，不是C小三；同根音小三请用本课甲乙试听。','选择大三或小三和弦草图。',chordClip('C大三和弦',[C]),chordClip('C小三和弦',[[48,51,55]])),
 entry('七和弦：多出的第七音','听出三和弦与属七和弦的区别','在嗦西来三和弦上加发形成G属七。不是所有四音和弦都叫属七，名称需要具体音程。','两版根音相同，听是否增加一个音。','哪一种加入了发？','b','乙是嗦西来发；甲只有嗦西来。','左侧和弦5听G，和弦8听G7；两次分开按，听声音叠合。','选择G或G7的结束前和弦。',chordClip('G三和弦',[[43,47,50]]),chordClip('G属七',[[43,47,50,53]])),
 entry('和弦与音色：关系和质感','区分换构成音与换演奏方式','本节先固定乐器音色，只比较同时奏和分解奏，构成音始终相同。之后可转音色旋钮：换音色不等于换和弦名称。','听三个音的进入顺序。','哪一种把同一和弦分解演奏？','a','甲各音先后进入，乙一起进入；都由相同的哆咪嗦构成。','试顶面音色旋钮，再按和弦1；和弦仍由当前调性决定。','保留构成音，选分解或柱式伴奏。',chordClip('分解C',[C],true),chordClip('柱式C',[C]))
 ],
 T04:[
 entry('根位与第一转位','听最低音从根音变成三音','哆咪嗦与咪嗦哆属于同一个C大三和弦。最低音为根音叫根位，最低音为三音叫第一转位。','先注意最低的音。','哪一种以咪作最低音？','b','乙最低音咪，构成音的类别仍为哆咪嗦。','先用左组第1键哆、第3键咪听低音。八枚和弦键不新增转位按键，由助手选择本课版本。','选择根位或第一转位。',chordClip('根位',[[48,52,55]]),chordClip('第一转位',[[52,55,60]])),
 entry('第二转位与最低音','分清第一转位与第二转位','最低音为五音嗦时是第二转位。这里保持最高音哆相同，帮助您不要只凭最高音判断。','两版最高音一样，比较最低音。','哪一种以嗦作最低音？','b','甲最低音咪，乙最低音嗦；不能只听最高的哆。','左组第3键咪与第5键嗦可先分开听。','选择第一或第二转位。',chordClip('咪在最低',[[52,55,60]]),chordClip('嗦在最低',[[43,52,60]])),
 entry('共同音与平稳连接','保持和弦功能，减少声部大跳','同样的C、F、G、C进行，可以让构成音保留共同音、其余小幅移动。转位不保证任何情境都更好，只是一种连接工具。','听上方声部是否突然跃高。','哪一种连接的音区跳动较小？','b','乙让相邻和弦留在接近音区；甲刻意在八度间跳动。','先分开按和弦1、4、5、1；本课由甲乙控制具体配音。','选择较跳跃或较平稳的配音。',chordClip('大幅音区跳动',[[48,52,55],[65,69,72],[43,47,50],[60,64,67]]),chordClip('平稳配音',[C,F,G,C])),
 entry('转位应用：同旋律换低音','听配音怎样影响伴奏','两版旋律、速度相同，只改变伴奏的最低音与排列。听者偏好没有唯一答案；先能听出变了什么，再说明自己的选择。','只关注低音线。','哪一种第一和弦以咪作低音？','b','乙第一和弦用了第一转位；旋律没有移调。','试按左组第1和第3键对照低音；不要同时覆盖个人作品。','为欢乐颂选根位或转位伴奏。',harmony('根位伴奏',ode,[C,G]),harmony('第一转位起步',ode,[[40,48,55],[43,50,59]]))
 ],
 T05:[
 entry('主功能：稳定的中心','听出调性中回归主和弦的结束','在本课C大调背景中，C和弦承担主功能。单独一个和弦的音色不能证明功能，要听前后关系。','听结束是不是回到中心。','哪一种最后回到C主和弦？','a','甲最后为C，乙停在G；两版前面相同。','按和弦1、4、5、1，与1、4、5、5分开比较。','为原创进行选稳定或开放结尾。',chordClip('C F G C',[C,F,G,C]),chordClip('C F G G',[C,F,G,G])),
 entry('属功能：期待与解决','比较停在属和弦和回到主和弦','属功能常建立回归主功能的期待。这里先明确C调，再对照停在G或回C的结尾，不把紧张简单当成音量大。','两版前六拍相同，听最后两拍。','哪一种最后回到主和弦？','b','乙从G走到C；甲停在G，没有同样的回归。','和弦5后按和弦1，听回归；本课试听不要求同步精确操作。','选择开放或解决的结尾。',chordClip('停在G',[C,G]),{...chordClip('从G回C',[C,G]),notes:[...chordClip('开头C',[C]).notes,...chordClip('G',[G]).notes.map(n=>({...n,beat:n.beat+4,duration:1.8})),...chordClip('C',[C]).notes.map(n=>({...n,beat:n.beat+6,duration:1.8}))]}),
 entry('下属功能与展开','认识主、下属、属的基本关系','C调中F和弦常用于展开、过渡。本例对照C到G，以及C经F再到G；不把这条进行当成所有歌曲的唯一配法。','听中间是否出现F和弦。','哪一种经过下属和弦F？','b','乙第二个和弦为F，之后再走G；甲在相同位置仍为C。','依次按和弦1、4、5，记住这是一种具体例子。','为小星星选直接或经过F的伴奏。',chordClip('C C G C',[C,C,G,C]),chordClip('C F G C',[C,F,G,C])),
 entry('终止：开放与收束','将和弦功能用于短句结尾','旋律与和声共同影响句尾。两版旋律保持不变，只让最后伴奏停属或回主。这里不要求记住全部终止名称。','听最后和弦，不只听旋律。','哪一种伴奏最后落在主和弦？','b','乙以C结束，甲以G结束；这只是同一句的两种入门配法。','可用和弦5、1试听，不必新增按键或自动改变原作。','为玛丽短句选择结尾和声。',harmony('属和弦结尾',mary,[C,G]),harmony('主和弦结尾',mary,[C,C]))
 ],
 T06:[
 entry('动机：可辨认的小材料','辨认重复与变化','动机是一小段可辨认的音型或节奏，不必等于完整乐句。这里比较同一动机重复与第二次改变音高走向。','注意第二次句头是否相同。','哪一种第二次完全重复？','a','甲两次都是哆来咪哆，乙第二次改为咪发嗦咪。','顶面第8、9、10、8键试两只老虎的一个动机。','选择原样重复或变化重复。',brother,join('动机发生变化',tune('前',[60,62,64,60]),tune('后',[64,65,67,64]))),
 entry('乐句：保持与呼吸','听句尾如何形成边界','乐句边界可以来自持续音、和声收束或休止，不必人为插入整小节空白。这里比较同样八拍中句尾的保持时间。','听前四拍的第四个音是否延长。','哪一种在句尾保持两拍？','b','乙第四个音保持两拍；总时长相同，前面的音变短为半拍。','用第8键试一拍与两拍，保持时不要松开。','为原创短句选均匀或带句尾保持。',rhythm('均匀短句',[1,1,1,1,1,1,1,1]),rhythm('句尾保持',[.5,.5,1,2,.5,.5,1,2])),
 entry('问句与回应：结尾关系','听相同句头的开放或收束','问答感来自多种因素。本例固定句头，只比较来结尾与哆结尾，不规定问句一定上行、答句一定下行。','听最后一个音。','哪一种回答回到哆？','b','乙最后回哆，甲停来；这是教学用短句。','第8、9、10键先试咪来哆与咪来来。','给原创问句写一个选择后的回答。',tune('开放句',[60,62,64,62],[1,1,1,1]),tune('收束句',[60,62,64,60],[1,1,1,1])),
 entry('变奏：保留身份再改变','只改变节奏，听旋律是否仍可辨认','改编先明确保留什么。这里音高顺序不变，只把相邻两个一拍音变为一拍半、半拍，玛丽仍能被辨认。','辨别节奏而非音高。','哪一种出现长短附点？','b','乙开头是一拍半、半拍；其余音序仍为咪来哆来咪咪咪。','第10与第9键慢试长短组合，再完整听甲乙。','保留玛丽音序，选择均匀或附点变体。',mary,tune('玛丽节奏变体',[64,62,60,62,64,64,64],[1.5,.5,1,1,1,1,2]))
 ],
 T07:[
 entry('重复与对比：A和B','区分相同材料与不同材料','A、B是帮助描述材料关系的标签，不代表某种情绪或音色。本课用两只老虎与小星星开头作为清楚的对比。','听后半段有没有换旋律。','哪一种后半段换成不同材料？','b','甲是两次相同A，乙从A换成B。','先试两首句头：第8、9、10、8键与第8、8、12、12键。','选择AA或AB两段组织。',join('AA重复',brother,brother),join('AB对比',brother,twinkle)),
 entry('二段与三段：AB和ABA','听出原材料的回归','AB先陈述再对比；ABA在对比后让原材料回来。本例每个段落都八拍，整体时长不同，这是结构本身的差别。','记住开头，在最后辨认它是否回来。','哪一种结尾回到开头材料？','b','乙为A B A；甲只有A B。段落不是只靠音色或文件标题判断。','用手指轻点记A、B、A，或口头描述顺序；不要求看字母。','选择二段或带回归的三段草图。',join('AB',brother,twinkle),join('ABA',brother,twinkle,brother)),
 entry('再现与变化重复','分清原样回来与变化回来','再现可以原样，也可以有变化。两版都回到A，只把乙最后A的音区整体提高八度。','比较最后A与最初A的音区。','哪一种回归时升高八度？','b','乙最后A升高八度，节奏和音程关系保留。','左右两个七音组可以比较相隔八度的同名音。','选择原样或高八度再现。',join('原样回归',brother,twinkle,brother),join('变化回归',brother,twinkle,shift(brother,12,'高八度A'))),
 entry('曲式与工程：音乐不是文件名','比较段落次序对整体的影响','录制段落是编辑单位，曲式是材料关系。把相同A、B、A重新排列为A、A、B，内容都在但结构改变。','听最后一段是A还是B。','哪一种结尾为B？','b','甲A B A，乙A A B；软件里的段名可以任意命名，不能代替听觉判断。','用助手选择方案即可生成完整排列后的独立草图。','选择ABA或AAB的旋律草图。',join('ABA',brother,twinkle,brother),join('AAB',brother,brother,twinkle))
 ],
 T08:[
 entry('声部职责：谁唱旋律','区分单旋律与旋律加和声','旋律承担可跟唱的音序；和弦提供和声背景，鼓点提供节奏参照。声部多不必然更好，先听旋律是否清晰。','辨认背景是否多了一层持续和弦。','哪一种加入和弦声部？','b','乙保留同一旋律，加入较低的和弦，甲只有单旋律。','可先弹欢乐颂第10、10、11、12键，再分开听和弦1。','选择独奏或加和弦的欢乐颂。',ode,harmony('欢乐颂加和弦',ode,[C,G])),
 entry('密度：鼓点留白','在保持旋律的同时改变节奏密度','密度是单位时间内声音事件的多少。本例固定旋律和速度，只比较稀疏与较密的手动鼓点教学图案，不改已有预设编曲。','听闭镲和底鼓出现的次数。','哪一种鼓点更密？','b','乙增加闭镲与底鼓位置，旋律和速度保持不变。更密不等于更好。','顶面手动矩阵可尝试闭镲一排开少量或更多格；先听格位播报。','为欢乐颂选择稀疏或密集节奏。',{...ode,title:'稀疏鼓点',drums:sparse},{...ode,title:'较密鼓点',drums:dense}),
 entry('伴奏型：同时奏与分解','听同样和弦的进入方式','柱式和弦同时奏，分解和弦依次奏。保持旋律、和弦顺序、速度不变，比较伴奏怎样衬托旋律。','注意每个和弦起点是否同时出现三个音。','哪一种是分解伴奏？','b','乙依次发出构成音；甲同时发声。两者的和弦构成关系相同。','和弦键沿用原功能，具体伴奏对比由本课曲例实现。','为欢乐颂选择柱式或分解伴奏。',harmony('柱式伴奏',ode,[C,G]),harmony('分解伴奏',ode,[C,G],true)),
 entry('改编交付：听选择的结果','带着理由保存独立改编草图','最后比较同一旋律的两种编配：甲较疏，乙较密。选喜欢的版本没有标准答案，但要说明自己保留和改变了什么。选择后双击播放键生成独立工程，原作品保留。','听旋律、和弦、鼓点三者的层次。','先做听辨：哪一种鼓点更密？','b','乙鼓点较密；之后选择甲或乙是审美决定，不判优劣。','可试听各键，但不要为了结束本课而随意录制。','选择最终草图，生成后可继续分轨编辑并导出工程和WAV。',{...harmony('稀疏合奏',ode,[C,G]),drums:sparse},{...harmony('密集合奏',ode,[C,G],true),drums:dense})
 ]
};
export function theoryLesson(id:string,index:number){return theoryCurriculum[id]?.[index];}
export function theoryRound(session:LessonSession|null){return Math.max(0,Math.min(2,Number(session?.observations.filter(o=>o.message.startsWith('theory-round:')).at(-1)?.message.split(':')[1]??0)));}
export function theoryPair(id:string,index:number,round=0){const lesson=theoryLesson(id,index);if(!lesson)throw Error('乐理小节不存在');if(round!==1)return {a:lesson.a,b:lesson.b,answer:lesson.answer};return {a:shift(lesson.b,12,lesson.b.title+'，高八度'),b:shift(lesson.a,12,lesson.a.title+'，高八度'),answer:(lesson.answer==='a'?'b':'a') as Side};}
export function theoryWhy(id:string,index:number,round=0){const why=theoryLesson(id,index)?.why??'';return round===1?why.replace(/[甲乙]/g,label=>label==='甲'?'乙':'甲'):why;}
export function theoryIndex(taskId:string){return Math.max(0,Number(taskId.match(/\.unit\.(\d+)$/)?.[1]??1)-1);}
export function theoryAnswerSide(text:string):Side|undefined{const t=text.replace(/[，,。！？!?\s]/g,'').toLowerCase();if(/^(?:我选|我觉得是|答案是|选择|选)?(?:a|甲|第一种|第一版|第一个)$/.test(t))return 'a';if(/^(?:我选|我觉得是|答案是|选择|选)?(?:b|乙|第二种|第二版|第二个)$/.test(t))return 'b';}
export function theoryProject(clip:TheoryClip,settings:Settings,assets:Record<string,AssetRef>,title:string):Project{
 const s={...structuredClone(settings),bpm:clip.bpm,meter:clip.meter,tonic:0,scaleId:'major',melodyInstrument:assets.acoustic_grand_piano,chordInstrument:assets.acoustic_grand_piano};const p=makeProject(s,title),section=p.sections[p.arrangement[0].sectionId];section.lengthBeats=clip.beats;section.plannedBars=clip.beats/beatsPerBar(clip.meter);
 const captureId=uid();p.captures[captureId]={id:captureId,audioStartMonotonicMs:0,onsetGraceMs:0,stopSeconds:clip.beats*60/clip.bpm,lastCheckpointSeconds:0,events:[]};
 for(const track of tracks){const events:MusicEvent[]=clip.notes.filter(n=>n.track===track).map((n,i)=>({id:uid(),position:n.beat,sequence:i,value:{kind:'note' as const,noteId:uid(),midi:n.midi,duration:n.duration,velocity:n.velocity,instrument:track==='chords'?s.chordInstrument:s.melodyInstrument}}));if(track==='drums'&&clip.drums)events.push({id:uid(),position:0,sequence:0,value:{kind:'drumConfig',enabled:true,bits:clip.drums,kit:s.drumKit,preset:s.preset}});if(!events.length)continue;const layer=currentLayer(section,track),take:Take={id:uid(),sectionId:section.id,track,layerId:layer.id,parentTakeId:null,operationId:uid(),createdAt:nowISO(),status:'complete',stopReason:'natural',range:{start:0,end:clip.beats},initialSnapshot:{settings:s,drumBits:clip.drums??'0'.repeat(32),drumsEnabled:!!clip.drums,activeChord:null,heldNotes:[],trackGains:{melody:1,drums:1,chords:1}},events,renderEvents:[],renderer:{id:'theory-generated-example',version:'1',sampleRate:48000},captureId,derivedFromTakeId:null,timing:'raw',quantization:{enabled:false,gridBeats:.25,strength:1,pitchCorrection:false,algorithmVersion:'none'},corrections:[]};p.takes[take.id]=take;layer.takeIds.push(take.id);layer.activeTakeId=take.id;}
 return p;
}
export const theoryOverview='欢迎进入乐理教学。共八章：节拍与节奏、主音音阶与调式、和弦构成、转位与连接、和弦功能、动机与乐句、曲式、织体与改编。每章四小节，每小节先听甲乙曲例，再做两轮听辨，最后选择自己的改编草图。可以先试听、摸键体验，随时按住助手提问、换小节或退出，不需要按顺序通关。选择方案后双击播放键生成独立工程，不覆盖原作品。';
