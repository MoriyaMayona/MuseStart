(()=>{'use strict';
const $=id=>document.getElementById(id),W=Workstation,service=StudioService;
let config=null,history=[],session=0,listening=false,starting=false,stream,recorder,chunks=[],recording=false,recordLimit,processing=false,speechToken=0,requestToken=0,requestController,captureController,localFault=null,executing=0;
const faults=new Set();
function recovered(channel){for(const key of faults)if(key.startsWith(channel+':'))faults.delete(key)}
function reportFault(e,speak=false){const key=[e.channel||'local',e.code||'UNKNOWN',e.message].join(':');const local=e.channel==='local'||!e.channel;$('connection').textContent=(e.code?.endsWith('_NOT_CONFIGURED')?'配置缺失':e.code==='AUTH'?'认证失败':local?'本地连接失败':e.channel==='speech'?'播报异常':e.channel==='microphone'?'麦克风异常':'服务请求失败')+' · '+e.message;if(!faults.has(key)){faults.add(key);say(e.message,speak)}}
let lesson=-1,adjusted=new Set(),baseline=null,feedbackTimer;
const steps=['请选择一种音乐风格。再次选择当前风格也可以。','请选择一个鼓点，听它完整播放一次。','请选择一个和弦方案，听完整个进行。','选择合奏模式，再点击循环播放。也可以说“一起播放”。','请调整共同速度与总音量，两项都调过后继续。','请点击停止，结束这次伴奏。'];
function line(role,text){const p=document.createElement('p');p.textContent=(role==='user'?'你：':'助手：')+text;$('log').append(p);while($('log').children.length>60)$('log').firstChild.remove();$('log').scrollTop=$('log').scrollHeight;history.push({role,content:text});history=history.slice(-12)}
function hush(){speechToken++;window.speechSynthesis?.cancel();W.duck(1);$('ttsState').textContent='语音播报：已停止'}
function say(text,speak=true){$('log').setAttribute('aria-live',speak&&$('speak').checked&&'speechSynthesis'in window?'off':'polite');line('assistant',text);if(!speak||!$('speak').checked)return;if(!('speechSynthesis'in window)){$('ttsState').textContent='语音播报：浏览器不支持，已保留文字';return}hush();const token=speechToken,u=new SpeechSynthesisUtterance(text);u.lang='zh-CN';u.volume=+$('speechVolume').value/100;$('ttsState').textContent='语音播报：等待开始';u.onstart=()=>{if(token===speechToken){W.duck(.28);$('ttsState').textContent='语音播报：正在讲话'}};u.onend=()=>{if(token===speechToken){W.duck(1);recovered('speech');$('ttsState').textContent='语音播报：已结束'}};u.onerror=e=>{if(token!==speechToken)return;W.duck(1);if(['canceled','interrupted'].includes(e.error))return;$('ttsState').textContent='语音播报：未能完成（'+e.error+'），文字仍可使用';reportFault(new service.Fault('TTS_FAILED','浏览器语音播报失败（'+e.error+'），文字对话和音乐仍可使用。',{channel:'speech'}))};speechSynthesis.speak(u)}
function lessonRender(speak=true){$('lessonActions').hidden=lesson<0;$('lessonText').textContent=lesson<0?'可以直接操作，也可以让我一步步带你开始。':'第 '+(lesson+1)+' / '+steps.length+' 步 · '+steps[lesson];if(lesson>=0&&speak)say(steps[lesson])}
function advance(){lesson++;baseline=null;if(lesson>=steps.length){lesson=-1;say('练习完成。你已经会选择鼓点和和弦、合奏、调整速度音量并停止。');lessonRender(false)}else{if(lesson===4)adjusted.clear();lessonRender()}}
function lessonAction(action){clearTimeout(feedbackTimer);if(action==='lesson'){lesson=0;W.operate('stop');baseline=null;adjusted.clear();lessonRender()}if(action==='repeat')lesson>=0?say(steps[lesson]):say('当前没有进行中的教学，点击开始教学即可。');if(action==='skip'&&lesson>=0)advance();if(action==='exitLesson'){lesson=-1;baseline=null;lessonRender(false);hush();say('已退出教学。当前音乐保持原来的播放状态。')}}
function stateText(){const s=W.getState(),v=s.selected,style=W.catalog().styles.find(x=>x.id===v.style).name;return style+'，鼓点'+(v.drum+1)+'，和弦方案'+(v.chord+1)+'，'+v.bpm+' BPM，总音量'+v.volume+'%，'+({drums:'仅鼓点',chords:'仅和弦',ensemble:'合奏'})[v.mode]+'；'+(s.playback?(s.playback.loop?'正在循环':'正在试听')+(s.playback.pending?'，新设置等待下一小节生效':''):'未播放')+'。'}
async function execute(action,value){if(['lesson','repeat','skip','exitLesson'].includes(action)){lessonAction(action);return true}if(['bpm','volume','tonic','drum','chord','extension'].includes(action))value=Number(value);return W.operate(action,value)}
function chineseNumber(text){return text.replace(/[零〇一二两三四五六七八九十百]+/g,word=>{const n={零:0,〇:0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};let total=0,current=0;for(const c of word){if(c==='百'){total+=(current||1)*100;current=0}else if(c==='十'){total+=(current||1)*10;current=0}else current=n[c]}return String(total+current)})}
function local(text){const t=chineseNumber(text.replace(/[，。！？、\s]/g,''));let a=[];const push=(action,value='')=>a.push({action,value});
 if(/^(请|帮我)?(停止|停止音乐|停止播放|停下|停|别放了)(吧)?$/.test(t))return [{action:'stop',value:''}];
 if(/结束对话/.test(t))return 'endConversation';
 if(/教我怎么用|开始教学/.test(t))return [{action:'lesson',value:''}];
 if(/退出教学|结束教学/.test(t))return [{action:'exitLesson',value:''}];if(/跳过/.test(t))return [{action:'skip',value:''}];if(/重复/.test(t))return [{action:'repeat',value:''}];
 // Questions must not become selections merely because they contain a style or preset name.
 if(/现在选|当前|现在.*什么/.test(t))return stateText();
 if(/接下来|下(?:1|一)步/.test(t))return lesson>=0?steps[lesson]:'选择风格，再分别点击鼓点和和弦试听，最后点击循环播放。'+stateText();
 if(/区别/.test(t))return '鼓点提供节奏与重音，和弦提供音高组合和进行。合奏时两者共用速度、拍号和起点。';
 if(/没.*声音|没有声音/.test(t)){const s=W.getState();return '当前可检测到：'+stateText()+'浏览器音频：'+({running:'已启用',suspended:'已暂停',closed:'已关闭','not-initialized':'尚未启用'})[s.audio]+'。'+(s.selected.volume===0?'音乐总音量为零，请调大。':!s.playback?'当前未播放，请点击播放。':s.audio!=='running'?'请点击播放以启用浏览器音频。':'网页已启动音频；无法检测系统音量、扬声器连接或标签页是否静音，请检查这些项目。')}
 if(/怎么用|如何用/.test(t))return '点击开始教学，按提示选择风格、鼓点与和弦，再合奏循环。方案点击即试听，停止按钮立即停止所有音乐。';
 if(/是什么|为什么|特点|解释/.test(t)&&!/切换|选择|播放|调到|设为/.test(t))return null;
 for(const s of W.catalog().styles)if(t.includes(s.name)||s.id==='rnb'&&/r&b/i.test(t)||s.id==='hiphop'&&/hip.?hop/i.test(t))push('style',s.id);
 const num=x=>({'一':1,'二':2,'两':2,'三':3}[x]||Number(x));let m=t.match(/鼓点([123一二三])/);if(m)push('drum',num(m[1])-1);m=t.match(/和弦(?:方案)?([123一二三])/);if(m)push('chord',num(m[1])-1);
 if(/换.*鼓组|换.*鼓.*音色/.test(t)){const kits=W.catalog().kits;push('kit',kits[(kits.findIndex(k=>k.id===W.getState().selected.kit)+1)%kits.length].id)}
 m=t.match(/速度(?:调到|调整到|设为|到|为)?(\d+)/);if(m)push('bpm',m[1]);m=t.match(/音量(?:调到|调整到|设为|到|为)?(\d+)/);if(m&&!/半/.test(t))push('volume',m[1]);if(/音量.*半/.test(t))push('volume',50);
 if(/只播[放奏]*鼓点|仅鼓点/.test(t)){push('mode','drums');push('playOnce')}else if(/只播[放奏]*和弦|仅和弦/.test(t)){push('mode','chords');push('playOnce')}else if(/(?:1起|一起)播[放奏]|合奏/.test(t)){push('mode','ensemble');push('loop')}
 if(/循环播放/.test(t)&&!a.some(x=>x.action==='loop'))push('loop');else if(/播放(?:1|一)次/.test(t))push('playOnce');
 if(a.length)return a;
 return null;
}
const api=(...args)=>service.send(...args);
async function message(text){text=text.trim();if(!text)return;line('user',text);requestToken++;requestController?.abort();const token=requestToken;hush();try{const result=local(text);if(result==='endConversation'){endConversation();say('语音对话已结束，音乐保持原来的播放状态。',false);return}let answer=result;
 if(answer===null){if(!config&&!(await connection()))throw localFault;if(!config.dialogueReady)throw service.missing('chat');requestController=new AbortController();$('connection').textContent='连接中 · 正在请求对话服务';const response=await api('dialogue',{message:text,history:history.slice(0,-1),snapshot:{...W.getState(),lesson:lesson>=0?{step:lesson+1,instruction:steps[lesson]}:null,catalog:W.catalog()}},undefined,requestController.signal);if(token!==requestToken)return;recovered('chat');$('connection').textContent='已连接 · 对话服务响应正常';answer=response.actions.length?response.actions:response.text}
 if(typeof answer==='string'){say(answer);return}executing++;try{for(const item of answer){if(token!==requestToken)return;const ok=await execute(item.action,item.value);if(!ok){say('音乐尚未开始，请点击播放重试。');return}}
 }finally{executing--}if(token!==requestToken)return;if(answer.some(x=>x.action==='stop'))say('已停止所有音乐。');else if(!answer.every(x=>['lesson','repeat','skip','exitLesson'].includes(x.action)))say('操作已执行。'+stateText());
 }catch(e){if(token!==requestToken||e.name==='AbortError')return;reportFault(e instanceof service.Fault?e:new service.Fault('CONTROL',e.message,{channel:'control'}))}}
async function connection({announce=false}={}){
 $('connection').textContent='连接中 · 检查当前本地服务';
 try{config=await service.check();localFault=null;for(const key of faults)if(key.startsWith('local:')||config.sttReady&&key.startsWith('stt:STT_NOT_CONFIGURED:')||config.dialogueReady&&key.startsWith('chat:CHAT_NOT_CONFIGURED:'))faults.delete(key);$('openHttp').hidden=true;$('connection').textContent='本地服务已连接 · '+(config.dialogueReady?'对话配置已加载':'对话配置缺失')+' · '+(config.sttReady?'识别配置已加载':'识别配置缺失');return true}
 catch(e){config=null;localFault=e;const link=$('openHttp');link.hidden=!e.openUrl;if(e.openUrl)link.href=e.openUrl;$('connection').textContent='本地连接失败 · '+e.message;if(announce)reportFault(e);return false}
}
async function beginConversation(){
 if(listening){endConversation();return}if(starting)return;starting=true;const id=++session;$('conversation').disabled=true;
 try{if(!(await connection()))throw localFault;if(id!==session)return;if(!config.sttReady)throw service.missing('stt');
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw new service.Fault('MIC_UNSUPPORTED','此浏览器不支持网页录音。',{channel:'microphone'});
  $('microphone').textContent='麦克风：正在申请权限';
  const media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  if(id!==session){media.getTracks().forEach(t=>t.stop());return}stream=media;recovered('microphone');listening=true;$('conversation').textContent='结束对话';$('record').hidden=false;$('microphone').textContent='麦克风：已就绪 · 按住说话，松开发送';say('对话已开始。按住说话按钮，松开后我会识别并执行。');
 }catch(e){if(id!==session)return;
  const reasons={NotAllowedError:['MIC_DENIED','麦克风权限被拒绝；可在浏览器网站权限中允许后重试。'],NotFoundError:['MIC_MISSING','没有找到可用麦克风。'],NotReadableError:['MIC_BUSY','麦克风无法读取或被其他程序占用。'],SecurityError:['MIC_SECURITY','浏览器安全策略禁止访问麦克风。']};
  const reason=reasons[e.name];if(reason)e=new service.Fault(reason[0],reason[1],{channel:'microphone'});
  if(!(e instanceof service.Fault))e=new service.Fault('MIC_FAILED','麦克风启动失败。',{channel:'microphone'});
  $('microphone').textContent=e.channel==='microphone'?'麦克风：'+e.message:'麦克风：尚未申请（'+(e.channel==='local'?'本地服务检测未通过':'识别配置缺失')+'）';reportFault(e);
 }finally{if(id===session){starting=false;$('conversation').disabled=false}}
}
function endConversation(){session++;listening=false;starting=false;$('conversation').disabled=false;captureController?.abort();clearTimeout(recordLimit);clearTimeout(feedbackTimer);if(recorder?.state==='recording')recorder.stop();stream?.getTracks().forEach(t=>t.stop());stream=null;recording=false;processing=false;W.recordMute(false);requestToken++;requestController?.abort();hush();$('record').hidden=true;$('conversation').textContent='开始语音对话';$('microphone').textContent='麦克风：已结束';}
function beginRecord(){if(!listening||recording||processing||!stream)return;hush();W.recordMute(true);const id=session,captureRequestToken=requestToken;const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(x=>MediaRecorder.isTypeSupported(x));try{recorder=new MediaRecorder(stream,mime?{mimeType:mime}:{});chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onerror=()=>{if(id!==session)return;endConversation();reportFault(new service.Fault('MIC_RECORDING','浏览器录音失败，麦克风已释放。',{channel:'microphone'}))};recorder.onstop=async()=>{clearTimeout(recordLimit);recording=false;if(id!==session){W.recordMute(false);return}processing=true;$('microphone').textContent='麦克风：已录音 · 正在识别';try{const blob=new Blob(chunks,{type:recorder.mimeType});captureController=new AbortController();const data=await api('transcribe',blob,blob.type,captureController.signal);if(id!==session||captureRequestToken!==requestToken)return;recovered('stt');$('connection').textContent='已连接 · 语音识别服务响应正常';W.recordMute(false);await message(data.text)}catch(e){if(id===session&&captureRequestToken===requestToken&&e.name!=='AbortError')reportFault(e)}finally{if(id===session){processing=false;W.recordMute(false);$('microphone').textContent='麦克风：已就绪 · 按住说话，松开发送'}}};recorder.start();recording=true;$('microphone').textContent='麦克风：正在录音 · 松开发送';recordLimit=setTimeout(finishRecord,40000)}catch(e){W.recordMute(false);recording=false;$('microphone').textContent='麦克风：录音未能启动';reportFault(new service.Fault('MIC_RECORDING','浏览器录音未能启动。',{channel:'microphone'}))}}
function finishRecord(){if(recording&&recorder?.state==='recording')recorder.stop()}
window.addEventListener('workstation',({detail:e})=>{if(e.type==='error'){say(e.message);return}
 if(e.type==='stop'){clearTimeout(feedbackTimer);captureController?.abort();if(!executing){requestToken++;requestController?.abort()}hush();if(lesson<0&&!executing)say('已停止所有音乐。')}
 if(lesson<0){if(executing)return;if(e.type==='started')say((e.loop?'正在循环':'正在试听')+' · '+({drums:'鼓点',chords:'和弦',ensemble:'合奏'})[e.part]+'。');if(e.type==='change'&&!['style','drum','chord'].includes(e.action)){clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>say(stateText()),450)}return;}
 if(e.type==='change'){if(lesson===0&&e.action==='style'){advance();return}if(lesson===1&&e.action==='drum')baseline='drums';if(lesson===2&&e.action==='chord')baseline='chords';if(lesson===4&&['bpm','volume'].includes(e.action)&&e.previous!==e.value){adjusted.add(e.action);if(adjusted.size===2)advance()}}
 if(e.type==='started'){if(lesson===1&&baseline==='drums'&&e.part==='drums'&&!e.loop)baseline='drums-started';if(lesson===2&&baseline==='chords'&&e.part==='chords'&&!e.loop)baseline='chords-started';if(lesson===3&&e.part==='ensemble'&&e.loop)advance()}
 if(e.type==='complete'&&((lesson===1&&baseline==='drums-started')||(lesson===2&&baseline==='chords-started')))advance();
 if(e.type==='stop'){baseline=null;if(lesson===5)advance()}
});
$('chat').onsubmit=e=>{e.preventDefault();const text=$('message').value;$('message').value='';message(text)};$('lesson').onclick=()=>lessonAction('lesson');$('repeat').onclick=()=>lessonAction('repeat');$('skip').onclick=()=>lessonAction('skip');$('exitLesson').onclick=()=>lessonAction('exitLesson');$('speak').onchange=()=>{if(!$('speak').checked)hush()};$('retry').onclick=()=>{faults.clear();connection({announce:true})};$('conversation').onclick=beginConversation;
$('record').onpointerdown=e=>{e.preventDefault();$('record').setPointerCapture(e.pointerId);beginRecord()};$('record').onpointerup=finishRecord;$('record').onpointercancel=finishRecord;$('record').onkeydown=e=>{if(['Space','Enter'].includes(e.code)&&!e.repeat){e.preventDefault();beginRecord()}};$('record').onkeyup=e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();finishRecord()}};window.addEventListener('blur',finishRecord);window.addEventListener('pagehide',endConversation);
window.Assistant={message,connection,getState:()=>({lesson:lesson<0?null:{step:lesson+1,text:steps[lesson]},listening,starting,recording,processing,localError:localFault?.code||null,config:config?{dialogueReady:config.dialogueReady,sttReady:config.sttReady}:null}),endConversation};connection();
})();
