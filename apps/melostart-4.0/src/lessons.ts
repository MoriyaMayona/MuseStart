import {theoryUnits} from './course-outline.ts';
import {performanceCourses} from './performance-lesson.ts';
import type {LessonSession,Mode} from './generated/domain';
import {guideNext} from './onboarding.ts';
import {uid,nowISO} from './model.ts';
export interface Chapter {id:string;mode:'onboarding'|'performanceLesson'|'theoryLesson';title:string;lines:string[];task:string;}
export const chapters:Chapter[]=[
 ['G01','onboarding','前面板：整机方向与助手',['欢迎来到设备探索。先不用按键。我们先认识三个操作面：正对您身体的前面板、朝上的顶面、以及您左手边的左侧面。所有左右都以您面向设备时为准。','先把手放到朝向身体的竖直面，这就是前面板。这里共有三个旋钮和三个按键，一共六个控件。','从您的左手向右，三个旋钮依次调整拍号、音乐音量和速度。接着是三个按键，依次为助手、录制、播放暂停。现在只认识位置，不会要求您立即录音。','上方的顶面，靠近身体是一排十四枚长琴键，负责演奏旋律；远离身体是四排八列、共三十二枚鼓点矩阵键。顶面还有两个风格音色旋钮、四枚鼓声试听键，以及手动和三个预设键。我们稍后分区域探索，不用现在记住。','机身左侧面共有八枚和弦键和两个旋钮。和弦键从近到远编号一到八，最靠近身体是一号，最远是八号，两个旋钮用于主音和调式。稍后会专门带您找到它们。','现在回到刚才朝向身体的前面板。先沿左端数过三个圆旋钮，再向右找到第一枚按键，这才是助手键。后续教学和演奏需要帮助时，长按它说话，说完松开。当前引导可以直接说话。请问我一个问题，听完回答后，我们继续探索前面板旋钮。'],'认识三个面，再试用助手。'],
 ['G02','onboarding','顶面：十四枚琴键',['顶面靠近身体有一排十四枚长琴键，从左到右分为两个七音组；鼓点矩阵在这排琴键远离身体的一侧。','按住发声，松开结束。先试左侧七音组的一枚，再试右侧七音组的一枚。'],'弹一枚琴键并松开。'],
 ['G03','onboarding','前面板：录制与播放',['本章用C大调、四四拍，每分钟90拍，四小节。录制键开始和结束录制，播放键控制音乐。','录制结束保存原始版和校正版。想听原样，可以输入听原始版。'],'录一个短句，再播放回听。'],
 ['G04','onboarding','前面板：拍号、音量与速度',['这一章沿前面板探索旋钮，先不要一次转动多个。','从左到右依次是拍号、音量、速度，速度右边紧接助手键。先从调节音乐音量开始。'],'依次试音量、速度和拍号旋钮。'],
 ['G05','onboarding','左侧面：八枚和弦键与调性',['把手移到机身左侧。这里有一列八个和弦键，从靠近身体到远离身体依次是一到八。','同在左侧的两个旋钮，从远到近为主音、调式。先按一枚和弦键，再逐个试旋钮。'],'试一枚和弦键，再调整主音和调式。'],
 ['G06','onboarding','顶面：风格音色与鼓声',['回到顶面，在琴键远离身体的一侧找到鼓点矩阵。矩阵左侧有两个旋钮，从远到近为风格、音色。','旋钮与矩阵之间是一列四个鼓声试听键，从远到近为开镲、闭镲、拍手、底鼓。先试风格旋钮。'],'依次试风格、音色和鼓声试听。'],
 ['G07','onboarding','顶面：预设与手动矩阵',['鼓点矩阵右侧有一列四键，最远离身体的是手动编辑键，朝身体方向依次是预设一、二、三。','矩阵四排从远到近为开镲、闭镲、拍手、底鼓，每排从左到右是八个时间位置。先听预设，再切手动，最后改一个位置。'],'选择预设、进入手动，再改变矩阵一格。'],
 ['P01','performanceLesson','跟拍与长短音',['欢迎来到跟拍与长短音练习。本课从四四拍开始，每分钟七十二拍，每组四小节；后面还会练三拍、六拍、八拍分组和附点。先用顶面从左数第八枚琴键，练习同一个音。','按播放键听示范：每组都有不同节奏，本课共十九组，从每拍一个音逐步练到持续音、细分、不同拍号和附点。可以反复听示范或自由试弹。','准备好按录制键，听完四下预备拍再弹。四小节结束自动保存；按播放键回听。需要重听示范、听原始版或帮助，请按住助手说话，松开提交。'],'跟拍演奏，再比较原始版和校正版。'],
 ['P00','performanceLesson','三音旋律与玛丽小羔羊',['这一课从同音转向音高变化，只用顶面右组的哆、来、咪，也就是从左数第八、第九、第十键。','先听一次短句，再找到相邻琴键模仿，不用一直循环。示范结束会说明每个音持续几拍。','您可以随时按住助手提问、跳组、换课或退出。准备好按录制键，短句结束自动保存。'],'先听短句，再用三个相邻键模仿。'],
 ['P02','performanceLesson','短旋律跟弹',['本课用欢乐颂前四小节练习，共八组。先练咪咪发嗦，再逐渐连接后面的乐句。每组按乐句实际长度安排，每分钟七十二拍，不循环凑时长。','按播放键先听示范。可以先试奏，准备好按录制键，听预备拍后演奏。原始演奏用于反馈，校正版按示范纠正匹配错音，不自动补漏音。','录完按播放键回听。需要下一组、再练一次或重听示范，请按住助手说话，松开提交。'],'试听示范，然后按录制键跟弹。'],
 ['P03','performanceLesson','鼓点操作',['顶面矩阵的四排，从远离身体到靠近身体依次是开镲、闭镲、拍手和底鼓。矩阵左边对应四个鼓声试听键，先分别试听。','比较预设，再切回手动。手动图案独立保留，不用概览改写原预设。'],'比较两个预设，再手动改变一个格子。'],
 ['P04','performanceLesson','和弦换键',['八个和弦键在机身左侧，从靠近身体到远离身体编号一到八。按下后持续伴奏，再按同键重新触发。','先找目标键，再跟着参照在需要的时刻换键。'],'选择一个和弦，接着换到另一个。'],
 ['P05','performanceLesson','合奏配合',['先听参照，再加入自己的声部。每次只练一个进入时机。','可以选择只听旋律、两轨合奏，或三个声部一起听。'],'跟随参照演奏，再分声部回听。'],
 ['T01','theoryLesson','拍号与细分',['拍号帮助我们听懂声音怎样分组。二拍、三拍和四拍的重音组织不同。','复合拍每个大拍分成三份。听例子时先找大拍，再听细分。'],'比较分组听感，告诉助手哪里还不清楚。'],
 ['T02','theoryLesson','主音与调式',['主音是音乐的音高中心。整段移高或移低，不等于改变调式。','调式改变一组音之间的关系。比较时一次只改一个条件。'],'比较移调与调式变化，描述差别。'],
 ['T03','theoryLesson','和弦构成',['三和弦可以先分开听根音、三音和五音，再听一起响。','加上七音会改变色彩。和弦不只有一种配法。'],'听分解与同时发声，反馈理解程度。'],
 ['T04','theoryLesson','和弦转位',['和弦中的音可以相同，最低的音却不同，这就是转位的关键。','转位可以让相邻和弦连接得更平稳。无需先通过演奏课。'],'比较根位和转位，关注最低的音。'],
 ['T05','theoryLesson','和弦功能',['有的和弦像站稳了，有的像还想继续。这可以帮助听懂和弦功能。','主、属、下属的作用需要放在具体调性和曲例中理解。'],'比较继续感和结束感。'],
 ['T06','theoryLesson','乐句与回应',['音乐会分成一句一句。重复、停顿和收束都能提示边界。','听一个乐句，再听另一个如何回应，不必先录成整首作品。'],'指出听到的乐句边界。'],
 ['T07','theoryLesson','曲式与段落',['相同段落的回归和不同段落的对比，可以帮助我们理解曲式。','先辨认A和B，再听它们怎样排列，不用死记一串名称。'],'比较重复、对比和再现。'],
 ['T08','theoryLesson','织体与编配',['声部数量、音区和伴奏方式都会影响听感。','比较时保留旋律，只改变一个条件，听它怎样衬托旋律。'],'描述密集与稀疏、独奏与合奏的差别。']
].map(([id,mode,title,lines,task])=>({id,mode,title,lines,task})) as Chapter[];

// Retire legacy lesson definitions, preserve their stored sessions and projects.
for(let i=chapters.length-1;i>=0;i--)if(chapters[i].mode==='performanceLesson')chapters.splice(i,1);
chapters.push(...performanceCourses.map(c=>({id:c.id,mode:'performanceLesson' as const,title:c.title,lines:[c.id==='P11'?'欢迎来到节拍与时值。练习按住松开、半拍连奏，以及连续录制和回听。需要时可按住助手换组、换课或退出。':'欢迎来到'+c.title+'。本课目标是'+c.goal+'。可以随时按住助手提问、换课或退出。'],task:c.goal})));
const explorationOrder=['G01','G04','G03','G02','G06','G07','G05'];
chapters.sort((a,b)=>a.mode==='onboarding'&&b.mode==='onboarding'?explorationOrder.indexOf(a.id)-explorationOrder.indexOf(b.id):0);

export interface LessonSelection {session:LessonSession;kind:'first'|'resume'|'completed'|'review';}
interface Hooks {completedVisit?:()=>void;practice?:()=>void;say?:(text:string,done:()=>void)=>void;cancel?:()=>void;load:()=>Promise<LessonSession[]>;save:(session:LessonSession)=>Promise<LessonSession>;report:(text:string)=>void;}
export class LessonEngine{
 visit:LessonSelection['kind']='first';hooks:Hooks;sessions:LessonSession[]=[];current:LessonSession|null=null;chapter:Chapter|null=null;epoch=0;queue:Promise<unknown>=Promise.resolve();
 constructor(hooks:Hooks){this.hooks=hooks;}
 async init(){this.sessions=await this.hooks.load();}
 version(id:string){const chapter=chapters.find(c=>c.id===id);if(!chapter)throw Error('章节不存在');return ['P19','P20'].includes(id)?'hands-on-workshop-20261213':id==='P15'?'drum-meters-eighth-20261212':id==='P16'?'chords-user-approved-20261213':id==='P17'?'ensemble-four-groups-20261213':id==='P18'?'capstone-classic-harmony-20261213':chapter.id==='P11'?'performance-keys-four-20261213':id==='P14'?'ode-middle-first-2':id==='P13'?'ode-complete-16-v1':chapter.mode==='performanceLesson'?'performance-eight-1':chapter.mode==='onboarding'?(id==='G01'?'onboarding-spatial-1':id==='G03'?'onboarding-4':'onboarding-3'):'1';}
 latest(id:string){const version=this.version(id);return this.sessions.filter(s=>s.source.chapterId===id&&s.source.courseVersion===version).sort((a,b)=>a.updatedAt.localeCompare(b.updatedAt)).at(-1);}
 select(id:string,review=false):LessonSelection{
  const chapter=chapters.find(c=>c.id===id);if(!chapter)throw Error('章节不存在');const existing=this.latest(id);
  if(existing&&!review)return {session:structuredClone(existing),kind:chapter.mode==='onboarding'&&guideNext(existing)===null?'completed':'resume'};
  const attempt=uid(),stamp=new Date(Math.max(Date.now(),existing?Date.parse(existing.updatedAt)+1:0)).toISOString();
  return {kind:review?'review':'first',session:{id:attempt,source:{mode:chapter.mode,courseId:chapter.mode,chapterId:id,taskId:review?id+'.review.'+attempt:id+'.1',courseVersion:this.version(id)},revision:0,phase:'instruction',sentenceIndex:0,takeIds:[],heard:false,selfReport:null,observations:[],updatedAt:stamp}};
 }
 selectTheoryUnit(id:string,index:number,fresh=false){const base=chapters.find(c=>c.id===id),unit=theoryUnits[id]?.[index];if(!base||base.mode!=='theoryLesson'||!unit)throw Error('没有这个乐理小节');const taskId=id+'.unit.'+(index+1),version=id==='T01'?'theory-rhythm-1':'theory-hands-on-20261213';const existing=this.sessions.filter(s=>s.source.chapterId===id&&(s.source.taskId===taskId||s.source.taskId.startsWith(taskId+'.attempt.'))&&s.source.courseVersion===version).sort((a,b)=>a.updatedAt.localeCompare(b.updatedAt)).at(-1);const selection=this.select(id,true);selection.kind=existing&&!fresh?'resume':'first';if(existing&&!fresh)selection.session=structuredClone(existing);selection.session.source.taskId=existing&&!fresh?existing.source.taskId:fresh&&existing?taskId+'.attempt.'+selection.session.id:taskId;selection.session.source.courseVersion=version;selection.session.sentenceIndex=0;selection.session.heard=false;selection.session.phase='instruction';const chapter:Chapter={...base,title:base.title+' · '+unit.title,lines:['第'+Number(id.slice(1))+'章第'+(index+1)+'组，'+unit.title+'。',...unit.lines],task:'听两段声音并回答，再用实体按键练习、评分与回听。'};return {chapter,selection};}
 async enter(id:string,selection=this.select(id),content?:Chapter){
  const chapter=content??chapters.find(c=>c.id===id);if(!chapter)throw Error('章节不存在');this.cancelSpeech();this.chapter=chapter;this.current=selection.session;this.visit=selection.kind;
  if(selection.kind==='completed'){this.hooks.completedVisit?.();return;}
  await this.persist();this.hooks.report(`${chapter.mode==='theoryLesson'?'乐理教学':chapter.mode==='performanceLesson'?'演奏教学':'引导'}：${chapter.title}。${chapter.task}`);
  if(chapter.mode!=='theoryLesson'&&this.current.heard)this.hooks.practice?.();else this.speak();
 }
 async persist(){if(!this.current)return;this.current.updatedAt=new Date(Math.max(Date.now(),Date.parse(this.current.updatedAt))).toISOString();const captured=structuredClone(this.current);const task=this.queue.then(async()=>{captured.revision=this.sessions.find(s=>s.id===captured.id)?.revision??0;const saved=await this.hooks.save(captured);this.sessions=this.sessions.filter(s=>s.id!==saved.id);this.sessions.push(saved);if(this.current?.id===saved.id)this.current={...this.current,revision:saved.revision};return saved;});this.queue=task.catch(()=>{});await task;}
 cancelSpeech(){this.epoch++;this.hooks.cancel?.();if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel();}
 speak(){
  if(!this.chapter||!this.current)return;this.cancelSpeech();const token=this.epoch;
  const advance=()=>{if(token!==this.epoch||!this.current||!this.chapter)return;
   const text=this.chapter.lines[this.current.sentenceIndex];if(!text){this.current.heard=true;if(this.current.phase==='instruction')this.current.phase='practice';void this.persist().catch(e=>this.hooks.report(e.message));this.hooks.practice?.();return;}
   if(this.hooks.say){this.hooks.say(text,()=>{if(token!==this.epoch||!this.current)return;this.current.sentenceIndex++;void this.persist().catch(e=>this.hooks.report(e.message));advance();});return;}
   this.hooks.report(text);if(typeof speechSynthesis==='undefined'){this.hooks.report(text+'（当前浏览器没有本地语音，可阅读固定文本）');return;}
   const u=new SpeechSynthesisUtterance(text);u.lang='zh-CN';u.rate=1.1;u.onend=()=>{if(token!==this.epoch||!this.current)return;this.current.sentenceIndex++;void this.persist().catch(e=>this.hooks.report(e.message));advance();};speechSynthesis.speak(u);
  };advance();
 }
 async reportUnderstanding(report:LessonSession['selfReport']){if(!this.current)throw Error('尚未进入课程');this.current.selfReport=report;this.current.updatedAt=nowISO();await this.persist();}
 async repeat(){if(!this.current)return;this.current.sentenceIndex=0;await this.persist();this.speak();}
 leave(){this.cancelSpeech();this.current=null;this.chapter=null;}
}
