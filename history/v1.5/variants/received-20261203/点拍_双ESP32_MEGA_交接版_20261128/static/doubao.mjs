// Migrated from reference/dianpai/static/doubao.mjs. No key/serial/music-mute hooks.
import {pcmBase64,decodePCM,eventText} from './voice-codec.mjs';
export class DoubaoVoice {
 constructor(hooks){this.hooks=hooks;this.phase='idle';this.active=false;this.generation=0;this.nodes=new Set();this.nextAt=0;this.manualMuted=false;this.toolQueue=Promise.resolve();this.seenCalls=new Map();this.outputVolume=.8;this.outputEnabled=true;this.suppress=false;this.acceptAudio=false;this.ignored=new Set()}
 status(text){const track=this.stream?.getAudioTracks()[0];if(this.active&&!this.manualMuted&&track?.muted)text='豆包已连接，但麦克风没有提供音频：'+track.label+'。请检查电脑/耳机的麦克风静音键，或点击重试连接。';else if(this.active&&!this.manualMuted&&this.audio?.state==='suspended')text='豆包已连接，但浏览器音频已暂停，请点击重试连接恢复收音。';this.hooks.status?.(text,{active:this.active,phase:this.phase,muted:this.manualMuted})}
 send(event){if(this.ws?.readyState===WebSocket.OPEN)this.ws.send(JSON.stringify(event))}
 waitForResponse(){clearTimeout(this.responseTimer);this.responseTimer=setTimeout(()=>{if(!this.active)return;this.interrupt();this.status('本次请求等待回应超时，麦克风仍开启；可以重新说，或点击重试连接。')},20000)}
 async start(){
  if(this.active)return true;if(this.phase==='connecting')return this.connected;this.phase='connecting';const gen=++this.generation;this.status('正在检查豆包实时语音配置…');
  try{
   const c=await this.hooks.settings();if(gen!==this.generation)return false;if(!c.configured)throw Object.assign(Error('豆包实时语音配置缺失：DOUBAO_API_KEY 或项目 .local/doubao.json。'),{code:'CONFIG_MISSING'});
   let context;try{context=this.hooks.context();JSON.stringify(context)}catch{throw Object.assign(Error('产品状态无法序列化，尚未打开麦克风。'),{code:'STATE_FORMAT'})}
   if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(Error('浏览器无法使用麦克风，请通过本机HTTP页面访问。'),{code:'MIC_UNSUPPORTED'});
   this.audio=new AudioContext();this.outputGain=this.audio.createGain();this.outputGain.gain.value=this.outputEnabled?this.outputVolume:0;this.outputGain.connect(this.audio.destination);await this.audio.resume();
   this.status('等待麦克风权限…');const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
   if(gen!==this.generation){stream.getTracks().forEach(t=>t.stop());return false}this.stream=stream;this.audioFrames=0;for(const track of stream.getAudioTracks()){track.onended=()=>{if(gen===this.generation)this.fail('麦克风已断开。','MIC_DISCONNECTED')};track.onmute=()=>{if(gen!==this.generation)return;this.send({type:'mute',value:true});this.status('麦克风音源暂不可用')};track.onunmute=()=>{if(gen!==this.generation)return;this.send({type:'mute',value:this.manualMuted});this.status(this.manualMuted?'麦克风已暂停':'麦克风音源已恢复，可以说话了')};}
   await this.audio.audioWorklet.addModule(new URL('./voice-worklet.mjs',import.meta.url));if(gen!==this.generation)return false;
   this.source=this.audio.createMediaStreamSource(stream);this.mic=new AudioWorkletNode(this.audio,'dianpai-mic');this.source.connect(this.mic);this.mic.connect(this.audio.destination);
   this.manualMuted=false;this.suppress=false;this.acceptAudio=false;this.seenCalls.clear();this.ignored.clear();this.question=null;this.cueText=null;this.toolQueue=Promise.resolve();
   const ws=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.hostname}:${c.wsPort}/voice?token=${encodeURIComponent(c.token)}`);this.ws=ws;
   this.mic.port.onmessage=e=>{if(gen!==this.generation||!this.active||this.manualMuted||this.stream?.getAudioTracks()[0]?.muted||ws.readyState!==WebSocket.OPEN)return;if(ws.bufferedAmount>64000){this.fail('上行音频积压，已释放麦克风，请重连。','WS_BACKPRESSURE');return}this.audioFrames++;this.send({type:'audio',audio:pcmBase64(new Int16Array(e.data))})};
   this.connected=new Promise((resolve,reject)=>{this.startResolve=resolve;this.startReject=reject});this.connectTimeout=setTimeout(()=>this.fail('豆包会话连接超时。','WS_TIMEOUT'),18000);
   ws.onopen=()=>{if(gen===this.generation)this.send({type:'start',context})};ws.onmessage=e=>{if(gen!==this.generation)return;try{this.handle(JSON.parse(e.data))}catch(err){this.fail(err.message,'WS_PROTOCOL')}};
   ws.onerror=()=>{if(gen===this.generation)this.fail('本地语音WebSocket连接失败，尚未连接到豆包。','WS_LOCAL')};ws.onclose=()=>{if(gen===this.generation&&this.phase!=='idle')this.fail('实时语音会话已断开，可重新连接。','WS_CLOSED')};
   this.status('正在连接豆包全双工会话…');await this.connected;return true;
  }catch(e){if(gen!==this.generation)return false;const code=e.name==='NotAllowedError'?'MIC_DENIED':e.name==='NotFoundError'?'MIC_MISSING':e.name==='NotReadableError'?'MIC_BUSY':e.code||'VOICE_START';const message=code==='MIC_DENIED'?'麦克风权限被拒绝。':code==='MIC_MISSING'?'没有找到麦克风。':code==='MIC_BUSY'?'麦克风无法读取或被占用。':e.message;this.fail(message,code);return false}
 }
 handle(e){const type=e.type;
  if(['response.output_audio.started','response.output_text.delta','response.output_text.done','response.done','response.canceled','bridge.tools','conversation.item.input_audio_transcription.started'].includes(type))clearTimeout(this.responseTimer);
  if(type==='session.created'){clearTimeout(this.connectTimeout);this.active=true;this.phase='listening';if(this.stream?.getAudioTracks()[0]?.muted)this.send({type:'mute',value:true});this.status('豆包已连接 · 正在听（音乐播放时仍收音）');this.startResolve?.(true);this.startResolve=null;this.startReject=null;this.timer=setInterval(()=>this.syncContext(),600);this.syncContext(true);return}
  if(type==='bridge.error'){this.fail(e.message,e.code||'UPSTREAM');return}
  if(type==='session.closed'){this.stop();return}
  if(type==='bridge.tools'){const gen=this.generation;this.toolQueue=this.toolQueue.then(()=>{if(gen===this.generation)return this.runTools(e,gen)}).catch(err=>this.fail(err.message,'TOOL_EXECUTION'));return}
  if(type==='conversation.item.input_audio_transcription.started'){this.cueText=null;this.clearAudio();this.suppress=false;this.acceptAudio=false;this.userText='';this.userNode=null;this.answerNode=null;this.phase=this.manualMuted?'paused':'listening';this.status(this.manualMuted?'麦克风已暂停 · 仅处理先前输入':'正在听 · 可在循环中控制音乐');this.syncContext(true);return}
  if(type==='conversation.item.input_audio_transcription.delta'||type==='conversation.item.input_audio_transcription.completed'){
   const text=eventText(e);if(text){this.userText=text;this.userNode ||= this.hooks.chat('',true);this.userNode.textContent=text}
   if(type.endsWith('completed')){this.answerNode=null;const handled=this.hooks.utterance?.(this.userText||'');if(handled!==true){this.status(this.manualMuted?'麦克风已暂停 · 正在处理先前请求':'正在处理你的请求 · 麦克风保持收音');this.waitForResponse()}else clearTimeout(this.responseTimer);this.syncContext(true)}return;
  }
  if(type==='response.output_audio.started'){if(this.suppress||e.question_id&&this.ignored.has(e.question_id))return;this.question=e.question_id;this.acceptAudio=true;this.phase=this.manualMuted?'paused':'speaking';return}
  if(type==='response.output_text.delta'||type==='response.output_text.done'){if(this.cueText)return;if(this.suppress||e.question_id&&this.ignored.has(e.question_id))return;this.answerNode ||= this.hooks.chat('',false);const text=eventText(e);if(type.endsWith('done')){if(text)this.answerNode.textContent=text}else this.answerNode.textContent+=text;return}
  if(type==='response.output_audio.delta'){if(this.acceptAudio&&!this.suppress&&this.outputEnabled&&(!e.question_id||!this.ignored.has(e.question_id)))this.playPCM(e.audio||e.delta);return}
  if(type==='response.canceled'){this.clearAudio();this.acceptAudio=false;return}
  if(type==='response.done'||type==='response.output_audio.done'){if(!this.nodes.size)this.releaseDucking();if(type==='response.done'){this.cueText=null;this.answerNode=null;this.status(this.manualMuted?'麦克风已暂停':'豆包已连接 · 正在听（音乐中可说停止）')}return}
  if(type==='conversation.item.input_audio_transcription.failed')this.status(this.manualMuted?'没有识别到清晰话语，麦克风仍已暂停':'没有识别到清晰话语，仍在收音，可重说或输入文字');
 }
 async runTools(event,gen=this.generation){if(!this.active||!Array.isArray(event.items))return;const fresh=event.items.filter(i=>!this.seenCalls.has(i.call_id));let executed=[];if(fresh.length){this.currentBatch=event.batch_id;try{executed=await this.hooks.tools(fresh)}finally{this.currentBatch=null}}if(gen!==this.generation||!this.active)return;for(const item of executed)this.seenCalls.set(item.call_id,item.result);const items=event.items.map(i=>({call_id:i.call_id,result:this.seenCalls.get(i.call_id)||{ok:false,error:'本地工具未返回结果。'}}));this.syncContext(true);this.send({type:'tool_results',batch_id:event.batch_id,items})}
 setOutputVolume(value){if(!Number.isFinite(value)||value<0||value>1)throw Error('助手音量必须为0至100%');this.outputVolume=value;if(this.outputGain)this.outputGain.gain.setTargetAtTime(this.outputEnabled?value:0,this.audio.currentTime,.02)}
 setOutputEnabled(value){this.outputEnabled=!!value;if(!value)this.clearAudio();if(this.outputGain)this.outputGain.gain.setTargetAtTime(value?this.outputVolume:0,this.audio.currentTime,.02)}
 playPCM(encoded){if(!encoded||!this.audio||this.audio.state==='closed')return;if(encoded.length>2000000){this.interrupt();return}const samples=decodePCM(encoded),now=this.audio.currentTime;if(this.audio.state==='suspended')void this.audio.resume();if(this.nextAt-now>120){this.interrupt();this.status('讲解过长，已打断；请分步提问，语音连接保持。');return;}const buffer=this.audio.createBuffer(1,samples.length,24000);buffer.copyToChannel(samples,0);const node=this.audio.createBufferSource();node.buffer=buffer;node.connect(this.outputGain);this.nodes.add(node);node.onended=()=>{this.nodes.delete(node);if(!this.nodes.size)this.releaseDucking()};const at=Math.max(now+.025,this.nextAt);node.start(at);this.nextAt=at+buffer.duration;if(this.outputVolume>0)this.hooks.duck?.(.28);this.status(this.manualMuted?'助手正在讲话 · 麦克风已暂停，不在收音':'助手正在讲话 · 可以直接插话，音乐中仍收音')}
 releaseDucking(){this.hooks.duck?.(1);if(this.active)this.phase=this.manualMuted?'paused':'listening'}
 clearAudio(){for(const n of this.nodes){n.onended=null;try{n.stop()}catch{}}this.nodes.clear();this.nextAt=0;this.releaseDucking()}
 interrupt(){clearTimeout(this.responseTimer);if(this.question)this.ignored.add(this.question);this.clearAudio();this.suppress=true;this.acceptAudio=false;this.answerNode=null;this.send({type:'interrupt'});if(this.active)this.status(this.manualMuted?'麦克风已暂停':'已打断旧讲解 · 正在听')}
 stopFence(){this.interrupt();this.send({type:'stop_fence',keep_batch:this.currentBatch})}
 speak(text){if(!this.active||!this.outputEnabled)return;if(text.length>950)text=text.slice(0,950)+'……后续内容见文字记录。';this.interrupt();this.suppress=false;this.acceptAudio=false;this.cueText=text;this.send({type:'speak',text})}
 toggleMute(){if(!this.active)return;this.manualMuted=!this.manualMuted;for(const t of this.stream?.getAudioTracks()||[])t.enabled=!this.manualMuted;this.send({type:'mute',value:this.manualMuted||!!this.stream?.getAudioTracks()[0]?.muted});this.phase=this.manualMuted?'paused':'listening';this.status(this.manualMuted?'麦克风已暂停 · 不在收音':'麦克风已恢复 · 正在听（音乐中可控制）')}
 syncContext(force=false){if(!this.active)return;try{const context=this.hooks.context(),raw=JSON.stringify(context),elapsed=Date.now()-(this.contextAt||0);if(force||raw!==this.lastContext){if(force||elapsed>=350){clearTimeout(this.contextTimer);this.send({type:'context',context});this.lastContext=raw;this.contextAt=Date.now()}else{clearTimeout(this.contextTimer);this.contextTimer=setTimeout(()=>this.syncContext(true),350-elapsed)}}}catch{this.fail('产品状态同步失败。','STATE_FORMAT')}}
 fail(message,code='VOICE'){this.stop(message);this.hooks.error?.({code,message})}
 stop(message='对话已结束 · 麦克风已释放，音乐保持原状态'){
  clearTimeout(this.responseTimer);
  const ws=this.ws;this.ws=null;this.active=false;this.phase='idle';this.generation++;clearTimeout(this.connectTimeout);clearInterval(this.timer);clearTimeout(this.contextTimer);this.startReject?.(Error(message));this.startReject=null;this.startResolve=null;this.clearAudio();for(const t of this.stream?.getTracks()||[]){t.onended=t.onmute=t.onunmute=null;t.stop()}this.stream=null;this.mic?.disconnect();this.source?.disconnect();this.mic=this.source=null;this.audio?.close().catch(()=>{});this.audio=null;this.outputGain=null;
  if(ws){ws.onmessage=ws.onerror=ws.onclose=ws.onopen=null;if(ws.readyState===WebSocket.OPEN){ws.send(JSON.stringify({type:'end'}));setTimeout(()=>ws.close(),1200)}else ws.close()}this.status(message);
 }
}
