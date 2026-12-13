import {allModesIntroduction} from './mode-introductions.ts';
export class VoiceOpening {
 phase:'experience'|'mode'|'closed'='experience';
 timer:ReturnType<typeof setTimeout>|undefined;epoch=0;listening=false;lastPrompt='';pendingMode:string|undefined;
 voice:any;report:(text:string)=>void;route:(mode:string)=>Promise<void>;
 constructor(voice:any,report:(text:string)=>void,route:(mode:string)=>Promise<void>){this.voice=voice;this.report=report;this.route=route;}
 get active(){return this.phase!=='closed';}
 async start(){await this.ask('欢迎使用乐启音乐入门辅助产品。第一次使用建议先进入引导，再学基础演奏；熟悉后可尝试分轨录制、自由演奏和进阶乐理。请问您是第一次使用，还是已经有使用经历？请直接回答，说完我会继续。');}
 async ask(text:string){if(!this.active)return;clearTimeout(this.timer);this.listening=false;this.lastPrompt=text;this.report(text);await this.voice.speak(text);}
 async finished(){if(this.pendingMode){const mode=this.pendingMode;this.pendingMode=undefined;this.phase='closed';await this.route(mode);return;}if(!this.active||this.listening)return;this.listening=true;const epoch=++this.epoch;this.voice.autoEnd=true;await this.voice.down();if(epoch!==this.epoch||!this.active)return;if(!this.voice.stream){this.listening=false;this.report('自动收听未开启。请在浏览器允许麦克风后刷新；开场不会改用其他声音。');return;}this.timer=setTimeout(()=>{if(epoch===this.epoch&&this.active)void this.voice.up();},10000);}
 answer(text:string){
  if(!this.active)return false;clearTimeout(this.timer);this.epoch++;this.listening=false;this.voice.cancel();
  const first=/第一次|首次|新手|没用过|没有.*经验/.test(text),experienced=/有经验|用过|使用过|已有|不是第一次|已经/.test(text);
  let mode:string|undefined=/个人学习|我的学习|学习助手|今天学什么/.test(text)?'personalCoach':undefined;
  if(mode){}else if(this.phase==='experience'){if(experienced&&!/没用过|没有.*经验/.test(text))this.phase='mode';else if(first)mode='onboarding';}
  else {const choices=[['演奏教学', 'performanceLesson'],['乐理','theoryLesson'],['自由','free'],['分轨','multitrack'],['引导','onboarding'],['个人学习','personalCoach'],['我的学习','personalCoach']].filter(([word])=>text.includes(word));if(choices.length===1)mode=choices[0][1];}
  // Let the previous bridge release its session lock before the next spoken turn.
  setTimeout(()=>{if(!this.active)return;if(mode){this.pendingMode=mode;const names:Record<string,string>={onboarding:'引导章节',performanceLesson:'演奏教学模式',theoryLesson:'乐理教学模式',free:'自由演奏模式',multitrack:'分轨录制模式',personalCoach:'个人学习助手'};void this.ask('好的，接下来会带您进入'+names[mode]+'。');}else void this.ask(this.phase==='mode'?'好的，先介绍几种学习和创作方式。'+allModesIntroduction+'您希望进入哪一种？请直接说演奏教学、乐理教学、分轨录制、自由演奏或个人学习助手。':'没有听清使用经历。请说第一次使用，或者已经使用过。');},500);return true;
 }
 close(){this.phase='closed';this.epoch++;clearTimeout(this.timer);this.voice.cancel();}
}
