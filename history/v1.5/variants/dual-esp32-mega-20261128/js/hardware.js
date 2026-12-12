/* USB serial adapter. Device sends relative input; the page owns music state. */
(()=>{'use strict';
const W=window.Workstation,$=id=>document.getElementById(id);
let port=null,reader=null,reading=null,session=0,ready=false,timer=null,queue=Promise.resolve(),pending=0,connecting=false,timbreSupported=false,transportSupported=false,potsSupported=false,controlsEpoch=0,potSpeechTimer=null,potSpeechChanges=new Set();
const status=text=>{$('hardwareStatus').textContent=text};
function buttons(){ $('connectHardware').disabled=!!port||connecting;$('disconnectHardware').disabled=!port; }
function describeTimbre(){const s=W.getState(),t=W.hardware.timbreTarget(),c=W.catalog().timbres,key=t==='drums'?'kit':'tone';const name=c[t].find(x=>x.id===s.selected[key])?.name;return `${t==='drums'?'鼓点':'和弦'}音色：${name}`;}
function clearPotSpeech(){clearTimeout(potSpeechTimer);potSpeechTimer=null;potSpeechChanges.clear();}
function describe(){const s=W.getState(),name=W.catalog().styles.find(x=>x.id===s.selected.style)?.name; $('hardwareSelection').textContent=`${name} · 鼓点${s.selected.drum+1}${s.playback?.pending?' · 等待下一小节':''}`; $('toggleTimbreTarget').textContent='音色旋钮正在调整：'+describeTimbre();const c=W.catalog().timbres;$('hardwareTimbres').textContent='鼓点：'+c.drums.find(x=>x.id===s.selected.kit)?.name+' · 和弦：'+c.chords.find(x=>x.id===s.selected.tone)?.name;const waiting=s.playback?.pending&&s.playback.actual.bpm!==s.selected.bpm;$('hardwareAnalog').textContent=`速度：${s.selected.bpm} BPM${waiting?'（下一小节生效）':''} · 音乐音量：${s.selected.volume}%`;}
function announce(text){window.dispatchEvent(new CustomEvent('hardware-notice',{detail:{text}}));}
// Transport commands bypass the selection queue. A stop invalidates older queued inputs.
async function toggleTransport(token){
 clearPotSpeech();
 const epoch=++controlsEpoch;
 try{
   const ok=await W.hardware.togglePlayback();
   if(token!==session||epoch!==controlsEpoch)return;
   describe();
   if(ok===false){status('播放未能启动，请检查页面提示或点击网页播放后重试');return;}
   const playing=!!W.getState().playback;
   status('已连接 · 最近操作：'+(playing?'开始循环播放':'停止音乐'));
   announce(playing?'已开始循环播放':'已停止音乐');
 }catch(e){if(token===session&&epoch===controlsEpoch)status('播放控制失败：'+e.message)}
}
function applyPot(msg,token){
 if(window.HardwareDiagnostics?.locked())return;
 const tempo=msg.type==='tempo',fallback=tempo?msg.bpm:msg.percent,value=window.HardwareDiagnostics?.mapValue(msg.type,msg.raw,fallback)??fallback,key=tempo?'bpm':'volume';
 if(W.getState().selected[key]===value)return;
 try{
   const result=tempo?W.hardware.setTempo(value):W.hardware.setVolume(value);
   Promise.resolve(result).catch(e=>{if(token===session)status('旋钮调整失败：'+e.message)});
   describe();potSpeechChanges.add(key);clearTimeout(potSpeechTimer);
   potSpeechTimer=setTimeout(()=>{
     if(token!==session||!ready){clearPotSpeech();return;}
     const s=W.getState(),parts=[];
     if(potSpeechChanges.has('bpm'))parts.push('速度'+s.selected.bpm+' BPM'+(s.playback?.pending&&s.playback.actual.bpm!==s.selected.bpm?'，下一小节生效':''));
     if(potSpeechChanges.has('volume'))parts.push('音乐音量百分之'+s.selected.volume);
     clearPotSpeech();if(parts.length)announce(parts.join('，'));
   },600);
 }catch(e){if(token===session)status('旋钮调整失败：'+e.message)}
}
let matrixFrames=0,lastDiagnostic='',fullProfile=false,settingTimer=null;const faults=new Map();
function receive(line,token){
 if(token!==session)return;
 if(/^MCP[12] SDA=/.test(line)||/^ERROR MCP[12]/.test(line)){
   lastDiagnostic=line;
   if(line.includes('ERROR'))status('矩阵硬件故障：'+line+'；检查对应MCP供电、共地及SDA/SCL。两块未就绪时固件不会发送D32。');
   else if(!ready)status('串口已收到诊断：'+line+'；等待32键D32数据');
   return;
 }

 const legacy=window.MatrixTestInput.parse(line);if(legacy){ready=true;clearTimeout(timer);matrixFrames++;status('已收到矩阵数据 '+matrixFrames+' 帧 · 按下 '+[...legacy.bits].filter(x=>x==='1').length+' 键 · GPIO8/9、10/11');void window.ProjectStudio.hardware(legacy).catch(e=>status(e.message));return;}let msg;try{msg=JSON.parse(line)}catch{return}
 if(!msg||typeof msg!=='object')return;
 if(ready&&fullProfile&&msg.type==='mcp-status'&&Number.isInteger(msg.board)&&msg.board>=0&&msg.board<=2&&typeof msg.healthy==='boolean'){
   if(msg.healthy)faults.delete(msg.board);else faults.set(msg.board,(msg.board===2?'和弦MCP':'矩阵MCP'+(msg.board+1))+'未就绪：SDA'+msg.sda+'/SCL'+msg.scl+'，检测'+msg.detected+'个地址');
   status(faults.size?[...faults.values()].join('；'):'控件ESP32已就绪 · 和弦MCP8/9');return;
 }
 if(ready&&fullProfile&&window.FullHardwareInput?.valid(msg)){
   if(W.getState().selected[msg.key]===msg.value)return;if(pending>=64){status('旋钮操作过快，请稍后再试');return;}pending++;const epoch=controlsEpoch;
   queue=queue.then(async()=>{if(token!==session||epoch!==controlsEpoch)return;await W.operate(msg.key,msg.value);clearTimeout(settingTimer);settingTimer=setTimeout(()=>{if(token!==session)return;const s=W.getState().selected;announce('共同主音'+['C','升C','D','升D','E','F','升F','G','升G','A','升A','B'][s.tonic]+'，'+s.scale+'，'+s.meter+'拍')},600)}).catch(e=>status('公共音乐设置失败：'+e.message)).finally(()=>pending--);return;
 }

 if(msg.type==='ready'&&msg.device==='drum-controller'&&msg.version===1){const first=!ready;ready=true;fullProfile=['full-20261128','peripherals-20261128'].includes(msg.profile)&&msg.features?.includes('settings');timbreSupported=Array.isArray(msg.features)&&msg.features.includes('timbre');transportSupported=Array.isArray(msg.features)&&msg.features.includes('transport');potsSupported=Array.isArray(msg.features)&&msg.features.includes('pots');clearTimeout(timer);if(first)status(potsSupported?'已连接 · 风格、音色、速度、音量与按键可用':transportSupported?'已连接 · 原有控件可用；速度音量需要上传新版ESP程序':timbreSupported?'已连接 · 风格、鼓点与音色可用；播放停止键需要上传新版ESP程序':'已连接 · 风格与鼓点可用；音色旋钮需要上传新版ESP程序');return;}
 if(!ready||token!==session)return;
 if(['matrix','chord','record-toggle','panel'].includes(msg.type)){void window.ProjectStudio?.hardware(msg).catch(e=>status(e.message));return;}if(msg.type==='mcp-fault'){status('MCP读取异常，请检查接线；作品状态保留');return;}if(msg.type==='inputs'){window.HardwareDiagnostics?.feed(msg);return;}
 if(potsSupported&&(msg.type==='tempo'&&Number.isInteger(msg.bpm)&&msg.bpm>=40&&msg.bpm<=180||msg.type==='volume'&&Number.isInteger(msg.percent)&&msg.percent>=0&&msg.percent<=100)){applyPot(msg,token);return;}
 if(!(msg.type==='style'&&[1,-1].includes(msg.delta)||msg.type==='drum'&&[1,2,3].includes(msg.number)||timbreSupported&&(msg.type==='timbre'&&[1,-1].includes(msg.delta)||msg.type==='timbre-target')||transportSupported&&msg.type==='transport-toggle'))return;
 window.HardwareDiagnostics?.event(msg);
 clearPotSpeech();
 if(msg.type==='transport-toggle'){void toggleTransport(token);return;}
 const epoch=controlsEpoch;
 if(pending>=64){status('操作过快，请稍后再试');return;}
 pending++;
 queue=queue.then(async()=>{
   if(token!==session||!ready||epoch!==controlsEpoch)return;
   let ok;
   if(msg.type==='style')ok=fullProfile?await W.hardware.stepStyle(msg.delta):await window.ProjectStudio?.hardware(msg)||await W.hardware.stepStyle(msg.delta);
   else if(msg.type==='drum')ok=await W.hardware.selectDrum(msg.number);
   else if(msg.type==='timbre')ok=await W.hardware.stepTimbre(msg.delta);
   else ok=W.hardware.toggleTimbreTarget();
   if(token!==session||epoch!==controlsEpoch)return;
   describe();
   if(ok===false){status('收到操作，但音频未启动；请点击网页播放后重试');return;}
   status('已连接 · 最近操作：'+(msg.type==='style'?'切换风格':msg.type==='drum'?'鼓点'+msg.number:msg.type==='timbre'?'调整音色':'切换音色控制对象'));
   const s=W.getState(),name=W.catalog().styles.find(x=>x.id===s.selected.style)?.name;
   if(msg.type==='timbre-target')announce('正在调整'+describeTimbre());
   else if(msg.type==='timbre'){const key=W.hardware.timbreTarget()==='drums'?'kit':'tone';const p=s.playback;announce(describeTimbre()+(p?.loop&&p.actual[key]!==s.selected[key]?'，下一小节切换':''));}
   else announce(`${name}，鼓点${s.selected.drum+1}${s.playback?.pending?'，下一小节切换':''}`);
 }).catch(e=>{if(token===session)status('操作失败：'+e.message)}).finally(()=>{pending--});
}
async function readLoop(selected,token){
 const decoder=new TextDecoder();let buffer='',dropping=false,localReader;
 try{
   localReader=selected.readable.getReader();reader=localReader;
   while(token===session){
     const {value,done}=await localReader.read();if(done)break;
     for(const char of decoder.decode(value,{stream:true})){
       if(char==='\n'){if(!dropping)receive(buffer.trim(),token);buffer='';dropping=false;}
       else if(!dropping){buffer+=char;if(buffer.length>256){buffer='';dropping=true;}}
     }
   }
 }catch(e){if(token===session)status('连接中断：'+e.message)}
 finally{
   localReader?.releaseLock();if(reader===localReader)reader=null;
   if(token===session){session++;clearPotSpeech();ready=false;clearTimeout(timer);clearTimeout(settingTimer);port=null;buttons();window.ProjectStudio?.disconnect();status('控制器已断开，请重新连接');}
   try{await selected.close()}catch{}
 }
}
async function connect(){
 if(port||connecting)return;connecting=true;buttons();status('请选择 ESP32-S3 的串口');
 let selected;
 try{
   // requestPort must run directly inside the button's user gesture.
   selected=await navigator.serial.requestPort();
   await W.hardware.prepareAudio();
   await selected.open({baudRate:115200});port=selected;ready=false;matrixFrames=0;lastDiagnostic='';fullProfile=false;faults.clear();
   await selected.setSignals({dataTerminalReady:true,requestToSend:false});
   const token=++session;window.HardwareDiagnostics?.reset();status('串口已打开，正在识别鼓点控制器…');buttons();
   reading=readLoop(selected,token);
   const writer=selected.writable.getWriter();try{await writer.write(new TextEncoder().encode('HELLO\n'))}finally{writer.releaseLock()}
   if(token!==session)return;
   timer=setTimeout(()=>{if(token===session&&!ready)status(lastDiagnostic?'未收到32键数据；最近诊断：'+lastDiagnostic+'。请确认两块MCP均READY。':'串口已打开但未收到D32或MCP诊断；请检查固件、115200波特率与串口选择');},7000);
 }catch(e){
   if(port===selected&&port)await disconnect();
   else if(selected){try{await selected.close()}catch{}}
   status(e.name==='NotFoundError'?'已取消串口选择':'串口未能打开：'+e.message+'。可能是后台桥接占用、选错设备或USB驱动残留，并不一定是Arduino。ESP32选CH343（当前COM6），MEGA选CH340（当前COM5）；重新插拔后端口号可能变化。');
 }finally{connecting=false;buttons()}
}
async function disconnect(){
 if(!port)return;connecting=true;session++;controlsEpoch++;clearPotSpeech();ready=false;clearTimeout(timer);clearTimeout(settingTimer);
 const selected=port;port=null;buttons();
 try{await reader?.cancel();await reading}catch{}
 try{await selected.close()}catch{}
 connecting=false;buttons();window.ProjectStudio?.disconnect();status('已断开实体控制器');
}
$('toggleTimbreTarget').onclick=()=>{clearPotSpeech();W.hardware.toggleTimbreTarget();describe();announce('正在调整'+describeTimbre())};
$('connectHardware').onclick=connect;$('disconnectHardware').onclick=disconnect;
window.ControllerConnection={snapshot:()=>({connected:!!port,ready,profile:fullProfile?'full-20261128':ready?'legacy':'unknown',faults:[...faults.values()]})};
window.addEventListener('hardware-pot-lock',clearPotSpeech);
window.addEventListener('workstation',describe);
window.addEventListener('pagehide',()=>{session++;clearPotSpeech();ready=false;reader?.cancel().catch(()=>{})});
if(!window.isSecureContext||!navigator.serial){$('connectHardware').disabled=true;status('请用电脑 Chrome / Edge 打开本机 HTTP 工作台，以连接 USB 控制器');}
else buttons();
describe();
})();


