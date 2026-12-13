import {spokenMusic,splitSpeech} from './speech-text.mjs';
import {pcmBase64,decodePCM,eventText} from './voice-codec.mjs';
// Each turn owns its microphone and socket. Only the held interval is captured.
export class PushToTalk {
 constructor(hooks){this.h=hooks;this.epoch=0;this.sources=new Set();}
 releaseSpeech(discard=false){const release=this.speechRelease;this.speechRelease=null;release?.(discard);}
 cancel(){this.speechQueue=[];this.epoch++;this.held=false;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.node?.disconnect();this.input?.disconnect();this.node=null;this.input=null;this.context?.close().catch(()=>{});this.context=null;this.socket?.close();this.socket=null;clearTimeout(this.limit);clearTimeout(this.timeout);for(const s of this.sources){try{s.stop();}catch{}}this.sources.clear();this.output?.close().catch(()=>{});this.output=null;this.frames=[];this.releaseSpeech(true);}
 async down(){this.autoCapture=!!this.autoEnd;this.cancel();this.speechRelease=this.h.claimSpeech?.();const epoch=this.epoch;this.held=true;this.frames=[];this.spoke=false;this.lastSound=0;this.h.status('正在申请麦克风 · 松开取消');
  try{const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false});
   if(epoch!==this.epoch||!this.held){stream.getTracks().forEach(t=>t.stop());return;}
   this.stream=stream;const context=this.context=new AudioContext();await context.audioWorklet.addModule('/static/ptt-worklet.mjs');
   if(epoch!==this.epoch||!this.held){stream.getTracks().forEach(t=>t.stop());await context.close().catch(()=>{});return;}
   const node=this.node=new AudioWorkletNode(context,'melostart-ptt');this.input=context.createMediaStreamSource(stream);node.port.onmessage=e=>{if(epoch!==this.epoch)return;if(e.data==='closed'){this.flush?.();return;}this.frames.push(e.data);if(this.autoEnd){let power=0;for(const v of e.data)power+=v*v;const now=performance.now();if(Math.sqrt(power/e.data.length)>650){this.spoke=true;this.lastSound=now;}if(this.spoke&&now-this.lastSound>900){this.autoEnd=false;void this.up();}}};
   this.input.connect(node);node.connect(context.destination);await context.resume();this.listenStartedAt=performance.now();this.h.status(this.autoCapture?'自动收听中 · 说完后自动提交':'正在收音 · 松开提交');this.limit=setTimeout(()=>{if(epoch===this.epoch){this.h.report('单次语音最长60秒，已停止收音。');this.up();}},60000);
  }catch(e){if(epoch===this.epoch){this.cancel();this.h.status('未收音');this.h.report('麦克风未开启：'+(e.name==='NotAllowedError'?'请允许本网页使用麦克风，再按住助手键。':e.message));}}
 }
 async up(){if(!this.held)return;if(this.autoCapture&&!this.spoke){this.autoCapture=false;this.cancel();this.h.status('没有检测到说话 · 继续探索按键');this.h.finished?.();return;}this.autoCapture=false;this.held=false;clearTimeout(this.limit);const epoch=this.epoch;
  // Stop the physical tracks synchronously, before any network or persistence await.
  this.stream?.getTracks().forEach(t=>{t.enabled=false;t.stop();});this.stream=null;
  if(!this.node){this.cancel();this.h.status('未收音 · 按住助手键说话');return;}
  const node=this.node,context=this.context;
  await new Promise(resolve=>{let done=false;this.flush=()=>{if(!done){done=true;resolve();}};node.port.postMessage('stop');setTimeout(this.flush,200);});
  node.disconnect();if(epoch!==this.epoch)return;this.input?.disconnect();await context.close().catch(()=>{});if(epoch!==this.epoch)return;this.node=null;this.context=null;
  const frames=this.frames;this.frames=[];if(frames.length<3){this.releaseSpeech(true);this.h.status('未收音');this.h.report('按住时间太短，请按住助手键说完再松开。');return;}
  this.h.status('已停止收音 · 正在请求助手');await this.submit(frames,epoch);
 }
 async recover(frames,epoch,reason,code){
  if(epoch!==this.epoch||this.recovering===epoch)return;this.recovering=epoch;clearTimeout(this.timeout);
  if(this.socket){this.socket.onopen=null;this.socket.onclose=null;this.socket.onerror=null;this.socket.onmessage=null;this.socket.close();this.socket=null;}
  for(const source of this.sources){try{source.stop();}catch{}}this.sources.clear();this.output?.close().catch(()=>{});this.output=null;this.releaseSpeech(true);
  if(!frames.length){this.speechQueue=[];this.h.status('播报未完成 · 当前进度保留');this.h.report(reason);this.h.failed?.({reason,code});return;}this.h.status('已停止收音 · 正在尝试本地指令');
  try{if(this.h.localCommand&&await this.h.localCommand(frames,()=>epoch===this.epoch,{reason,code,online:navigator.onLine!==false})){if(epoch===this.epoch)this.h.status(navigator.onLine===false?'未收音 · 离线基本指令处理完成':'未收音 · 云端未完成，已使用本地基本指令');return;}}catch{}
  if(epoch===this.epoch){this.h.status('未收音');this.h.report(reason+'；当前进度已保留。');}
 }
 prepareOutput(){if(!this.output||this.output.state==='closed'){this.output=new AudioContext();this.outputGain=this.output.createGain();this.outputGain.gain.value=2;this.outputGain.connect(this.output.destination);}return this.output;}
 resumeOutput(){const output=this.prepareOutput();return output.resume();}
 async speak(text){text=spokenMusic(text);this.cancel();this.speechQueue=splitSpeech(text);const epoch=this.epoch;try{await this.resumeOutput();if(epoch!==this.epoch)return;await this.submit([],epoch,this.speechQueue.shift());}catch(e){if(epoch===this.epoch)await this.recover([],epoch,e.message,e.code);}}
 async submit(frames,epoch,speechText=null){
  if(!this.speechRelease)this.speechRelease=this.h.claimSpeech?.();
  try{await this.h.beforeSubmit();if(epoch!==this.epoch)return;const status=await this.h.connection();if(epoch!==this.epoch)return;if(navigator.onLine===false){await this.recover(frames,epoch,'网络不可用');return;}if(!status.configured||!status.wsPort)throw Error('语音服务未配置，请打开作品与设置中的AI设置。');
   await this.resumeOutput();if(epoch!==this.epoch)return;
   const ws=this.socket=new WebSocket(`ws://127.0.0.1:${status.wsPort}/voice?token=${encodeURIComponent(status.token)}`);let submitted=false,text='',pendingTools=0,completed=false;const seen=new Set();let at=0,toolsStarted=false,recognizedInput='';
   const finishReply=()=>{if(epoch!==this.epoch||!completed||pendingTools||this.sources.size)return;ws.close();if(this.socket===ws)this.socket=null;this.output?.close().catch(()=>{});this.output=null;this.releaseSpeech();this.h.status('未收音 · 按住助手键继续');if(this.speechQueue?.length){const next=this.speechQueue.shift();setTimeout(()=>{if(epoch===this.epoch)void this.submit([],epoch,next);},500);}else this.h.finished?.();};
   this.timeout=setTimeout(()=>{if(epoch===this.epoch){if(!toolsStarted)void this.recover(frames,epoch,'语音请求超时');else{this.cancel();this.h.status('未收音');this.h.report('语音响应中断，请先确认当前状态再重试。');}}},90000);
   ws.onopen=()=>{if(epoch===this.epoch)ws.send(JSON.stringify({type:'start',context:this.h.context()}));};
   ws.onmessage=async event=>{if(epoch!==this.epoch)return;try{const ev=JSON.parse(event.data),type=ev.type;
    if(type==='bridge.error'){const fault=Error(ev.message);fault.code=ev.code;throw fault;}
    if(type==='session.created'&&!submitted){submitted=true;if(speechText){ws.send(JSON.stringify({type:'speak',text:speechText}));return;}ws.send(JSON.stringify({type:'mute',value:false}));const start=performance.now();for(let i=0;i<frames.length;i++){if(epoch!==this.epoch||ws.readyState!==1)return;ws.send(JSON.stringify({type:'audio',audio:pcmBase64(frames[i])}));const delay=start+(i+1)*20-performance.now();if(delay>0)await new Promise(resolve=>setTimeout(resolve,delay));}if(epoch!==this.epoch||ws.readyState!==1)return;ws.send(JSON.stringify({type:'mute',value:true}));}
    if(!submitted)return;
    if(type==='conversation.item.input_audio_transcription.completed'){const utterance=eventText(ev);if(utterance){recognizedInput=utterance;this.h.transcript(utterance);}}
    if(type==='conversation.item.input_audio_transcription.failed')throw Error('没有识别到清晰话语，请按住助手键重说，或使用文字输入。');
    if(type==='bridge.tools'){toolsStarted=true;pendingTools++;const items=[];for(const call of ev.items){if(epoch!==this.epoch)return;const result=!recognizedInput&&!speechText&&!['get_status','locate_control'].includes(call.name)?{ok:false,error:'本轮语音尚未完成转写，未执行编辑操作。不能声称新建或录制已完成。'}:seen.has(call.call_id)?{ok:false,error:'重复调用未执行'}:await this.h.execute(call.name,call.arguments,()=>epoch===this.epoch);seen.add(call.call_id);items.push({call_id:call.call_id,result});}if(epoch===this.epoch&&ws.readyState===1){ws.send(JSON.stringify({type:'tool_results',batch_id:ev.batch_id,items}));ws.send(JSON.stringify({type:'context',context:this.h.context()}));}pendingTools--;}
    if(type==='response.output_text.delta'){text+=eventText(ev);this.h.report(text);}
    if(type==='response.output_text.done'){const full=eventText(ev);if(full){text=full;this.h.report(text);this.h.answer?.(text);}}
    if(type==='response.output_audio.delta'){const pcm=decodePCM(ev.delta||ev.audio||'');if(!pcm.length)return;const context=this.output;if(!context||epoch!==this.epoch)return;const buffer=context.createBuffer(1,pcm.length,24000);buffer.copyToChannel(pcm,0);const source=context.createBufferSource();source.buffer=buffer;source.connect(this.outputGain);at=Math.max(context.currentTime+.02,at);source.start(at);at+=buffer.duration;this.sources.add(source);source.onended=()=>{this.sources.delete(source);finishReply();};}
    if(type==='response.done'&&!pendingTools&&(text||at)){completed=true;clearTimeout(this.timeout);this.h.status('助手正在回答 · 按住助手键可打断');finishReply();}
   }catch(e){if(epoch===this.epoch){if(!toolsStarted)await this.recover(frames,epoch,e.message,e.code);else{this.cancel();this.h.status('未收音');this.h.report(e.message);}}}};
   ws.onerror=()=>{if(epoch===this.epoch){if(!toolsStarted)void this.recover(frames,epoch,'语音连接失败');else{this.cancel();this.h.status('未收音');this.h.report('语音连接中断，请先确认当前状态。');}}};
   ws.onclose=()=>{if(epoch===this.epoch){clearTimeout(this.timeout);this.h.status('未收音 · 按住助手键说话');if(!completed){if(!toolsStarted)void this.recover(frames,epoch,'语音连接已结束');else{this.cancel();this.h.report('语音响应中断，请先确认当前状态再重试。');}}}};
  }catch(e){if(epoch===this.epoch)await this.recover(frames,epoch,e.message,e.code);}
 }
}
