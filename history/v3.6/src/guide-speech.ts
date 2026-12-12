import {spokenMeter,spokenMusic} from '../public/static/speech-text.mjs';
/** Fixed product prompts, independent of AI and never opening a microphone. */
export class GuideSpeech {
 remaining='';completion:(()=>void)|undefined;resumePrompt:{text:string;done?:()=>void}|null=null;
 lastText='';error='';history:string[]=[];epoch=0;phase='idle';audio:HTMLAudioElement|null=null;url='';abort:AbortController|null=null;source='';fallbackEpoch=-1;
 cloud: {enabled:()=>boolean;say:(text:string,done:()=>void)=>void;cancel:()=>void}|undefined;
 onIdle:()=>void=()=>{};
 private flushing=false;
 private feedback=new Map<string,()=>void>();
 afterSpeech(key:string,run:()=>void){if(this.phase==='idle'&&!this.assistantBusy){run();return;}this.feedback.set(key,run);}
 flushFeedback(){this.flushing=true;try{while(this.phase==='idle'&&this.feedback.size){const next=this.feedback.entries().next().value!;this.feedback.delete(next[0]);next[1]();}}finally{this.flushing=false;}return this.phase!=='idle';}

 private owners=new Set<symbol>();private pending:{text:string;spoken:boolean;done?:()=>void}|null=null;
 get assistantBusy(){return this.owners.size>0;}
 hold(){const owner=Symbol();this.cancel();this.owners.add(owner);return (discard=false)=>{if(!this.owners.delete(owner))return;if(discard)this.pending=null;if(!this.owners.size&&!this.pending&&this.phase==='waiting')this.phase='idle';if(!this.owners.size&&this.pending){const next=this.pending;this.pending=null;this.say(next.text,next.spoken,next.done);}else if(!this.owners.size&&this.phase==='idle')this.onIdle();};}
 report:(text:string)=>void;token:()=>string;
 constructor(report:(text:string)=>void,token:()=>string){this.report=report;this.token=token;}
 cancel(){this.resumePrompt=null;this.remaining='';this.completion=undefined;this.cloud?.cancel();this.pending=null;if(!this.flushing)this.feedback.clear();this.epoch++;this.abort?.abort();this.abort=null;this.audio?.pause();this.audio=null;if(this.url)URL.revokeObjectURL(this.url);this.url='';this.phase='idle';if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel();}
 say(text:string,spoken=true,done?:()=>void){const chunks=text.match(/[^。！？!?；;]+[。！？!?；;]?/g)??[text];const all=chunks.join('');const next=()=>{const current=chunks.shift();if(current===undefined){done?.();return;}this.speakChunk(current,spoken,()=>{if(chunks.length)next();else done?.();});this.remaining=current+chunks.join('');this.completion=done;};next();this.lastText=spokenMeter(all);}
 interrupt(text:string,spokenOrDone:boolean|(()=>void)=true,callback?:()=>void){const done=typeof spokenOrDone==='function'?spokenOrDone:callback;const resume=this.resumePrompt??(this.remaining&&this.phase!=='idle'?{text:this.remaining,done:this.completion}:null);this.cancel();this.resumePrompt=resume;this.say(text,true,()=>{const pending=this.resumePrompt;this.resumePrompt=null;if(pending)this.say(pending.text,true,()=>{pending.done?.();done?.();});else done?.();});this.resumePrompt=resume;}
 private speakChunk(text:string,spoken=true,done?:()=>void){text=spokenMeter(text);this.cancel();this.lastText=text;this.error='';this.history.push(text);this.history=this.history.slice(-20);this.report(text);if(!spoken)return;if(this.assistantBusy){this.pending={text,spoken,done};this.phase='waiting';return;}
  const epoch=this.epoch;if(this.cloud?.enabled()){this.phase='speaking';this.cloud.say(spokenMusic(text),()=>{if(epoch!==this.epoch)return;this.phase='idle';done?.();if(epoch===this.epoch&&!this.flushFeedback())this.onIdle();});return;}this.phase='loading';this.abort=new AbortController();
  void fetch('/api/guide/speech',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':this.token()},body:JSON.stringify({text:spokenMusic(text)}),signal:this.abort.signal}).then(async response=>{
   if(!response.ok)throw Error('本机语音不可用');const blob=await response.blob();if(epoch!==this.epoch)return;this.url=URL.createObjectURL(blob);const audio=this.audio=new Audio(this.url);audio.onended=()=>{if(epoch===this.epoch){this.phase='idle';done?.();if(epoch===this.epoch&&!this.assistantBusy&&!this.flushFeedback())this.onIdle();}};audio.onerror=()=>{if(epoch===this.epoch)this.browserFallback(text,epoch,done);};await audio.play();if(epoch===this.epoch){this.source='local-wave';this.phase='speaking';}
  }).catch(error=>{if(epoch===this.epoch&&error.name!=='AbortError')this.browserFallback(text,epoch,done);});
 }
 browserFallback(text:string,epoch:number,done?:()=>void){
  if(epoch!==this.epoch||this.fallbackEpoch===epoch)return;this.fallbackEpoch=epoch;
  if(typeof speechSynthesis==='undefined'){this.error='当前浏览器没有系统语音';this.phase='error';return;}
  const utterance=new SpeechSynthesisUtterance(spokenMusic(text));utterance.lang='zh-CN';utterance.rate=1.05;utterance.volume=1;
  const voice=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('zh'));if(voice)utterance.voice=voice;
  utterance.onstart=()=>{if(epoch===this.epoch){this.source='browser';this.phase='speaking';}};utterance.onend=()=>{if(epoch===this.epoch){this.phase='idle';done?.();if(epoch===this.epoch&&!this.assistantBusy&&!this.flushFeedback())this.onIdle();}};
  utterance.onerror=event=>{if(epoch===this.epoch&&!['canceled','interrupted'].includes(event.error)){this.error=event.error;this.phase='error';this.report('本次系统播报未成功，请阅读提示：'+text);}};
  speechSynthesis.speak(utterance);
 }
}
