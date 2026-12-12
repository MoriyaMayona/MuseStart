const labels=['C3','D3','E3','F3','G3','A3','B3','C4','D4','E4','F4','G4','A4','B4'];
const solfege=['哆','来','咪','发','嗦','拉','西'];
const names=['C','升C','D','升D','E','F','升F','G','升G','A','升A','B'];
export function keyDescription(index,midi){
 if(!Number.isInteger(index)||index<0||index>13||!Number.isInteger(midi))throw Error('琴键无效');
 const note=names[(midi%12+12)%12]+(Math.floor(midi/12)-1);
 return {number:index+1,position:index<7?'左侧七键组第'+(index+1)+'键':'右侧七键组第'+(index-6)+'键',baseNote:labels[index],midi,note,syllable:solfege[index%7],text:'第'+(index+1)+'键，'+note+'，'+solfege[index%7]+'。'};
}
export function keyboardLayout(){return {perspective:'用户身体位于照片下方；左右均为用户自身左右',order:'从左到右1至14，分左右两组各7键',base:'C大调且主音C时',keys:labels.map((note,i)=>({number:i+1,note,group:i<7?'左组':'右组',inGroup:i%7+1})),transposition:'键位编号固定；实际音高随公共主音和调式变化，以piano-on.midi为准'};}
// Spoken solfege is a name cue, not a pitch-accurate sung reference.
export class KeyGuide {
 constructor({voice,enabled,report,nativeSpeak,state,pitch,onExit,blocked=()=>false,clock=()=>Date.now()}){Object.assign(this,{voice,enabled,report,nativeSpeak,state,pitch,onExit,blocked,clock});this.on=false;this.explicit=false;this.requested=null;this.format="full";this.queue=[];this.epoch=0;this.last=null;this.target=null;}
 snapshot(){return {enabled:this.on,mode:this.on?(this.blocked()?(globalThis.SongLesson?.state()?.recording==='melody'&&globalThis.SongLesson?.state()?.recordKeyAnnouncements?'录制中简短播报键号与唱名':'示范期间暂缓；录制报键按课程偏好执行'):this.format==='solfege'?'逐键唱名播报':'逐键音名及唱名播报'):'普通演奏',format:this.format,explicit:this.explicit,lastKey:this.last,searchTarget:this.target,queued:this.queue.length,layout:keyboardLayout(),singing:'当前为豆包音名及唱名播报；未实现音高校准的人声演唱'};}
 setTeaching(value,{explicit=false,format}={}){this.on=!!value;if(explicit){this.explicit=true;this.requested=!!value;}if(format)this.format=format;this.target=null;this.clear();globalThis.dispatchEvent?.(new CustomEvent('key-guide-state',{detail:this.snapshot()}));}
 setLessonDefault(value){this.setTeaching(this.explicit?this.requested:value)}
 describe(index,midi){const item=keyDescription(index,midi),s=this.state?.();if(s&&Number.isInteger(s.tonic)){const degree=[0,2,4,5,7,9,11][index%7],pc=(midi%12-s.tonic+12)%12,d=pc-degree;item.syllable=(d===-1?'降':d===1?'升':'')+solfege[index%7];item.text='第'+item.number+'键，'+item.note+'，'+item.syllable+'。'}return item;}
 command(text){
  text=text.trim().replace(/\s/g,'');
  const target=/唱名|音名|按键播报|琴键播报|报音|播报.*琴键|琴键.*播报/.test(text);
  const negative=/(关闭|停止|暂停|取消|不要|不用|别).{0,12}(播报|唱名|音名|报音)/.test(text);
  if(target&&negative){this.setTeaching(false,{explicit:true});return '已关闭逐键播报，课程保持。需要时可以说开启唱名播报。'}
  if(!/不要(?:退出|结束|停止|关闭)教学/.test(text)&&(/(?:别|不要|不用).{0,5}教我|(?:退出|结束|停止|关闭)教学|(?:让|想|要)我?自己弹|让我自己练|自由演奏/.test(text))){this.setTeaching(false);this.onExit?.();return '已退出教学和按键播报，你可以自己弹，需要帮助时再叫我。'}
  if(target&&/刚才|刚刚|上一个|这个音/.test(text)&&!/每次|每当|以后|自动/.test(text)){if(!this.last)return '我还没有收到琴键按下事件。请按一个琴键，我再告诉你唱名。';return '刚才第'+this.last.number+'键，音名'+this.last.note+'，首调唱名'+this.last.syllable+'。';}
  if(target&&/开启|打开|恢复|开始|播报|报出|读出|念出|告诉我|说出|每次|每当|自动/.test(text)||/^(请)?(进入|开启|开始|打开)教学模式[。！!]*$/.test(text)||/^(我想|我要|我需要|需要|请)?(教学|学琴|学习琴键|认识琴键|教我认键|教我认识琴键)[。！!]*$/.test(text)){
   const format=/唱名/.test(text)&&!/音名/.test(text)?'solfege':'full';this.setTeaching(true,{explicit:true,format});
   return (format==='solfege'?'已开启逐键唱名播报，使用首调唱名：主音唱哆。':'已开启逐键播报，会念键号、实际音名和首调唱名。')+(this.blocked()?'现在正在示范或录制，结束后自动恢复。':'按一个琴键就会播报。')+(this.last?'刚才第'+this.last.number+'键是'+this.last.syllable+'。':'');
  }
  if(/在哪|哪里|怎么找|哪个键|位置|带我找|找一下|寻找/.test(text))return this.locate(text);
  return null;
 }
 locate(text){
  if(!this.state||!this.pitch)return null;
  text=text.replace(/([A-Ga-g][#♯b♭]?)([零一二三四五六七八])/g,(_,note,n)=>note+'零一二三四五六七八'.indexOf(n));const s=this.state(),keys=Array.from({length:14},(_,i)=>keyDescription(i,this.pitch(s,i)));
  let targets=null;
  if(/中央\s*C/i.test(text))targets=keys.filter(k=>k.midi===60);
  else {const m=text.match(/(?<![A-Za-z])(?:([升降])\s*)?([A-Ga-g])\s*([#♯b♭]?)\s*([0-8])?(?![A-Za-z])/);if(m){let pc={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[2].toUpperCase()]+(m[1]==='升'||/[#♯]/.test(m[3])?1:m[1]==='降'||/[b♭]/.test(m[3])?-1:0);targets=keys.filter(k=>m[4]!==undefined?k.midi===(+m[4]+1)*12+pc:(k.midi%12+12)%12===(pc+12)%12);}
   else {const syllables=[/(?:哆|多|do)/i,/(?:来|瑞|re)/i,/(?:咪|mi)/i,/(?:发|fa)/i,/(?:嗦|索|sol)/i,/(?:拉|la)/i,/(?:西|si|ti)/i],degree=syllables.findIndex(r=>r.test(text));if(degree>=0){targets=keys.filter((k,i)=>i%7===degree);if(/高音|高八度|右组/.test(text))targets=targets.slice(1);else if(/低音|低八度|左组/.test(text))targets=targets.slice(0,1);}}
  }
  if(targets===null){if(/刚才|这个音|当前/.test(text)&&this.last)return '你最近按下的是第'+this.last.number+'键，'+keys[this.last.number-1].position+'，当前音名'+keys[this.last.number-1].note+'。';return null;}
  if(!targets.length){this.target=null;return '当前主音和调式下，这14键没有你指定的音。请确认音名、八度，或询问转调；我不会自动改变调号。';}
  if(targets.length>1){this.target=null;return '有'+targets.length+'个位置：'+targets.map(k=>k.note+'在'+k.position+'，总第'+k.number+'键').join('；')+'。你想找哪一个八度？';}
  const target=targets[0];this.target={number:target.number,midi:target.midi};
  let route='从最左端第1键起，向右移动'+(target.number-1)+'个键';
  if(this.last){const d=target.number-this.last.number;route=d===0?'就是你刚才按下的那一键':'以你刚才按下的第'+this.last.number+'键为参照，向'+(d>0?'右':'左')+'移动'+Math.abs(d)+'个键'+((this.last.number<=7)!==(target.number<=7)?'，跨过左右两组的分界':'');}
  else if(target.number===1)route='找到最左端第1键';
  return target.note+'在'+target.position+'，总第'+target.number+'键。'+route+'。左右以你自己为准，按下后我会确认。';
 }
 clear(){this.epoch++;this.queue=[];this.running=false;this.lastFeedback=null;this.lastFeedbackAt=0;}
 press(index,midi){this.last=this.describe(index,midi);if(this.blocked())return;let confirmation='';if(this.target&&this.state&&this.pitch&&this.pitch(this.state(),this.target.number-1)!==this.target.midi){this.target=null;confirmation='调号或调式已改变，请重新询问目标音的位置。'}if(this.target){confirmation=this.target.number===index+1&&this.target.midi===midi?'找对了，'+this.last.text:'你按下的是'+this.last.text+'目标是第'+this.target.number+'键，从这键向'+(this.target.number>index+1?'右':'左')+'移动'+Math.abs(this.target.number-index-1)+'个键。';if(this.target.number===index+1&&this.target.midi===midi)this.target=null;}if((!this.on&&!confirmation)||!this.enabled())return;const text=confirmation||(this.format==='solfege'?this.last.syllable+'。':this.last.text);
 // Repeated attempts at the same key must not restart or enqueue the same cue.
 const now=this.clock();if(text===this.lastFeedback&&now-(this.lastFeedbackAt||0)<120)return;this.lastFeedback=text;this.lastFeedbackAt=now;
 // A search is live guidance: replace stale, unspoken corrections with the latest result.
 if(confirmation)this.queue=[];
 if(this.queue.length>=4)this.queue.shift();this.queue.push(text);void this.drain();}
 async drain(){if(this.running)return;this.running=true;const epoch=this.epoch;
 try{while(this.queue.length&&epoch===this.epoch){if(this.blocked()){this.queue=[];return}if(this.voice.active){const start=Date.now();while((this.voice.cueText||this.voice.nodes.size||this.voice.phase==='speaking')&&epoch===this.epoch&&this.voice.active){if(Date.now()-start>30000)throw Error('按键语音等待超时，请打断后重新开始');await new Promise(r=>setTimeout(r,60))}if(epoch!==this.epoch)return;if(this.blocked()){this.queue=[];return}if(!this.voice.active){this.clear();return}const text=this.queue.shift();if(!text)continue;this.report(text);this.voice.speak(text);}
 else {const text=this.queue.shift();this.report(text);await this.nativeSpeak(text);}}}
 catch(e){this.clear();this.report(e.message);}finally{if(epoch===this.epoch)this.running=false;}}
}
