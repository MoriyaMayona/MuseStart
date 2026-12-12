/* USB serial adapter. Device sends relative input; the page owns music state. */
(()=>{'use strict';
const W=window.Workstation,$=id=>document.getElementById(id);
const potLocked=type=>type==='tempo'?$('freezePots').checked:!$('enableVolumePot').checked;
let deviceProfile='unknown',deviceFeatures=[];
let port=null,reader=null,reading=null,session=0,ready=false,timer=null,queue=Promise.resolve(),pending=0,connecting=false,timbreSupported=false,transportSupported=false,potsSupported=false,controlsEpoch=0,potSpeechTimer=null,potSpeechChanges=new Map();
const potInputs={tempo:{key:'bpm',minimum:40,maximum:180},volume:{key:'volume',minimum:0,maximum:100}};
const POT_DEADBAND=3,POT_SETTLE_MS=200,POT_JUMP_FRACTION=.45,POT_RECOVER_MS=400;
const harmonyPotInputs=new Map(),harmonyTimers=new Map();
let liveHarmonyReadings=null;
const tonicNames=['C','升C','D','升D','E','F','升F','G','升G','A','升A','B'];
let streamedPots=false,harmonyPotsSupported=false,controllerMatrix=false;
let styleInputEpoch=0,newKnobPins=false,styleOnNewPins=false,styleChoiceMade=false;
const status=text=>{$('hardwareStatus').textContent=text};
function buttons(){
 $('connectHardware').disabled=!!port||connecting;
 $('disconnectHardware').disabled=!port;
 const style=$('enableStyleEncoder'),feedback=$('styleEncoderStatus');
 const active=!!port&&ready;
 const conflict=active&&mcpButtons&&!styleOnNewPins;
 if(style.disabled!==conflict){
   style.disabled=conflict;
   if(conflict){style.checked=false;styleInputEpoch++;}
 }
 feedback.textContent=conflict?'此版控件固件未启用实体风格旋钮。':active&&styleOnNewPins?'风格旋钮信号 A→GPIO42，B→GPIO41。':'';
}
function describeTimbre(){const s=W.getState(),t=W.hardware.timbreTarget(),c=W.catalog().timbres,key=t==='drums'?'kit':'tone';const name=c[t].find(x=>x.id===s.selected[key])?.name;return `${t==='drums'?'鼓点':'和弦'}音色：${name}`;}
function clearPotSpeech(){clearTimeout(potSpeechTimer);potSpeechTimer=null;potSpeechChanges.clear();}
function resetPotInputs(){
 clearPotSpeech();
 for(const input of Object.values(potInputs)){
   clearTimeout(input.timer);input.anchor=null;input.candidate=null;input.movedAt=-Infinity;
   input.lastReading=null;input.quietUntil=0;
 }
}
function describe(){const s=W.getState(),name=W.catalog().styles.find(x=>x.id===s.selected.style)?.name; $('hardwareSelection').textContent=`${name} · 鼓点${s.selected.drum+1}${s.playback?.pending?' · 等待下一小节':''}`; $('toggleTimbreTarget').textContent='音色旋钮正在调整：'+describeTimbre();const c=W.catalog().timbres;$('hardwareTimbres').textContent='鼓点：'+c.drums.find(x=>x.id===s.selected.kit)?.name+' · 和弦：'+c.chords.find(x=>x.id===s.selected.tone)?.name;const waiting=s.playback?.pending&&s.playback.actual.bpm!==s.selected.bpm;$('hardwareAnalog').textContent=`速度：${s.selected.bpm} BPM${waiting?'（下一小节生效）':''} · 总音量：${s.selected.volume}% · 实体旋钮${potLocked('tempo')?'速度已锁定':'速度可调'}、${potLocked('volume')?'音量已隔离':'音量可调'}`;}
function describeHarmonyPots(){
 const s=W.getState();
 const pins=newKnobPins?{tonic:17,meter:8,scale:18}:{tonic:15,meter:16,scale:17};
 for(const [key,name,id] of [['tonic','主音','hardwareTonic'],['meter','拍号','hardwareMeter'],['scale','调式','hardwareScale']]){
   const input=harmonyPotInputs.get(key),element=$(id);
   const format=value=>key==='tonic'?tonicNames[value]:value;
   const actual=s.playback?.actual[key]??s.selected[key];
   const state=actual!==s.selected[key]?'生效 '+format(actual)+'，下一小节切换到 '+format(s.selected[key]):'生效 '+format(actual);
   const raw=liveHarmonyReadings?.[key];
   const hasLiveReading=Number.isInteger(raw)&&raw>=0&&raw<=4095;
   const reading=hasLiveReading?' · 实时 '+Math.round(raw/4095*100)+'%':input?.percent==null?'':' · 读数 '+input.percent+'%';
   const choice=input?' · 旋钮档位 '+format(input.value):'';
   const label=input||hasLiveReading?name+'旋钮（GPIO'+pins[key]+'）'+reading+choice+' · '+state:'';
   if(element.textContent!==label)element.textContent=label;
 }
}
function resetHarmonyPots(){
 for(const timer of harmonyTimers.values())clearTimeout(timer);
 harmonyTimers.clear();harmonyPotInputs.clear();liveHarmonyReadings=null;describeHarmonyPots();
}
function applyHarmonyPot({key,value},token,epoch){
 if(pending>=64){status('旋钮操作过快，请稍后再试');return;}
 pending++;
 queue=queue.then(async()=>{
   if(token!==session||epoch!==controlsEpoch||!ready||W.getState().selected[key]===value)return;
   await W.operate(key,value);
   clearTimeout(settingTimer);
   settingTimer=setTimeout(()=>{
     if(token!==session||epoch!==controlsEpoch)return;
     const s=W.getState().selected;
     announce('共同主音'+tonicNames[s.tonic]+'，'+s.scale+'，'+s.meter+'拍');
   },600);
 }).catch(e=>status('公共音乐设置失败：'+e.message)).finally(()=>pending--);
}
function receiveHarmonyPot(input,token){
 const old=harmonyPotInputs.get(input.key);
 harmonyPotInputs.set(input.key,input);
 describeHarmonyPots();
 const epoch=controlsEpoch;
 if(!input.positional&&!newKnobPins){applyHarmonyPot(input,token,epoch);return;}
 if(!old||(input.positional?old.percent===input.percent:old.value===input.value))return;
 clearTimeout(harmonyTimers.get(input.key));
 harmonyTimers.set(input.key,setTimeout(()=>{
   harmonyTimers.delete(input.key);
   if(token===session&&epoch===controlsEpoch&&ready)applyHarmonyPot(input,token,epoch);
 },POT_SETTLE_MS));
}
function announce(text){window.dispatchEvent(new CustomEvent('hardware-notice',{detail:{text}}));}
function clearControllerMatrix(){
 if(controllerMatrix)window.ProjectStudio?.disconnect();
 controllerMatrix=false;
}
// Transport commands bypass the selection queue. A stop invalidates older queued inputs.
async function toggleTransport(token){
 if(window.SongLesson?.active()||window.SongLesson?.hasPending()){await SongLesson.primaryPlay();return}
 clearPotSpeech();
 const epoch=++controlsEpoch;
 try{
   const ok=await W.hardware.togglePlayback();
   if(token!==session||epoch!==controlsEpoch)return;
   describe();
   if(ok===false){status('播放未能启动，请检查页面提示或点击网页播放后重试');return;}
   const state=W.getState(),playing=!!state.playback;
   status('已连接 · 最近操作：'+(playing?'开始循环播放':'停止音乐'));
   announce(playing?'已开始循环播放'+(state.selected.volume===0?'，总音量为零，当前静音':''):'已停止音乐');
 }catch(e){if(token===session&&epoch===controlsEpoch)status('播放控制失败：'+e.message)}
}
function applyPot(key,value,token){
 if(W.getState().selected[key]===value)return;
 try{
   const result=key==='bpm'?W.hardware.setTempo(value):W.hardware.setVolume(value);
   Promise.resolve(result).catch(e=>{if(token===session)status('旋钮调整失败：'+e.message)});
   describe();potSpeechChanges.set(key,value);clearTimeout(potSpeechTimer);
   potSpeechTimer=setTimeout(()=>{
     if(token!==session||!ready){clearPotSpeech();return;}
     const s=W.getState(),parts=[];
     if(potSpeechChanges.get('bpm')===s.selected.bpm)parts.push('当前速度每分钟'+s.selected.bpm+'拍'+(s.playback?.pending&&s.playback.actual.bpm!==s.selected.bpm?'，下一小节生效':''));
     if(potSpeechChanges.get('volume')===s.selected.volume)parts.push('当前音乐总音量为百分之'+s.selected.volume);
     clearPotSpeech();if(parts.length)announce(parts.join('，'));
   },600);
 }catch(e){if(token===session)status('旋钮调整失败：'+e.message)}
}
function observePot(type,raw,fallback,token,continuous,adc=raw){
 if(potLocked(type))return;
 const input=potInputs[type];
 const value=window.HardwareDiagnostics?.mapValue(type,raw,fallback)??fallback;
 const now=performance.now();
 const {minimum,maximum}=input;
 const adcValue=Number.isInteger(adc)&&adc>=0&&adc<=4095
   ? window.HardwareDiagnostics?.mapValue(type,adc,minimum+adc/4095*(maximum-minimum))??value
   : value;
 if(!newKnobPins&&input.lastReading!=null&&Math.abs(adcValue-input.lastReading)>=(maximum-minimum)*POT_JUMP_FRACTION){
   clearTimeout(input.timer);input.anchor=null;input.candidate=null;input.movedAt=-Infinity;
   input.quietUntil=now+POT_RECOVER_MS;
 }
 input.lastReading=adcValue;
 if(now<input.quietUntil)return;
 if(input.anchor==null){input.anchor=value;return;}
 const delta=value-input.anchor;
 const atEnd=value===input.minimum||value===input.maximum;
 if(!delta||(Math.abs(delta)<POT_DEADBAND&&!(atEnd&&now-input.movedAt<900))){
   clearTimeout(input.timer);input.candidate=null;return;
 }
 const commit=()=>{
   if(token!==session||!ready||potLocked(type)||!input.candidate)return;
   input.anchor=input.candidate.value;input.candidate=null;input.movedAt=performance.now();
   applyPot(input.key,input.anchor,token);
 };
 if(!continuous){
   // Legacy firmware only sends change events, so settle the last announced value.
   if(input.candidate?.value===value)return;
   clearTimeout(input.timer);input.candidate={value};input.timer=setTimeout(commit,POT_SETTLE_MS);return;
 }
 if(!input.candidate||Math.abs(value-input.candidate.start)>=POT_DEADBAND||Math.sign(delta)!==input.candidate.direction){
   input.candidate={start:value,value,direction:Math.sign(delta),since:now};return;
 }
 input.candidate.value=value;
 if(now-input.candidate.since>=POT_SETTLE_MS)commit();
}
function observePotReadings(msg,token){
 for(const [type,raw] of [['tempo',msg.ft],['volume',msg.fv]]){
   if(!Number.isInteger(raw)||raw<0||raw>4095)continue;
   const {minimum,maximum}=potInputs[type];
   observePot(type,raw,Math.round(minimum+raw/4095*(maximum-minimum)),token,true,msg[type]);
 }
}
let matrixFrames=0,lastDiagnostic='',receivedSerialData=false,fullProfile=false,mcpButtons=false,settingTimer=null;const faults=new Map(),mcpHealth=new Map();
window.HardwareSerialLog=[];
function receive(line,token){
 window.HardwareSerialLog.push(new Date().toLocaleTimeString()+' '+line);if(window.HardwareSerialLog.length>200)window.HardwareSerialLog.shift();window.dispatchEvent(new Event('serial-debug'));

 if(token!==session)return;
 if(!ready&&/^(P14|K14),[01]{14}$/.test(line)){
   clearTimeout(timer);
   status('当前串口是 MEGA 琴键。请先断开控制器，再用「连接 MEGA 琴键」连接。');
   return;
 }
 if(/^MCP[12] SDA=/.test(line)||/^ERROR MCP[12]/.test(line)){
   lastDiagnostic=line;
   if(line.includes('ERROR'))status('矩阵硬件故障：'+line+'；检查对应MCP供电、共地及SDA/SCL。两块未就绪时固件不会发送D32。');
   else if(!ready)status('串口已收到诊断：'+line+'；等待32键D32数据');
   return;
 }

 const legacy=window.MatrixTestInput.parse(line);if(legacy){if(window.AppInputMode?.value()==='screen')return;ready=true;controllerMatrix=true;clearTimeout(timer);matrixFrames++;status('已收到矩阵数据 '+matrixFrames+' 帧 · 按下 '+[...legacy.bits].filter(x=>x==='1').length+' 键 · GPIO8/9、10/11');void window.ProjectStudio.hardware(legacy).catch(e=>status(e.message));return;}let msg;try{msg=JSON.parse(line)}catch{return}
 if(!msg||typeof msg!=='object')return;
 if(window.AppInputMode?.value()==='screen'&&['melody-state','encoder','encoder-switch','matrix','chord','panel','record-toggle','style','drum','timbre','transport','tempo','volume'].includes(msg.type))return;
 if(ready&&msg.type==='melody-state'&&typeof msg.bits==='string'&&/^[01]{14}$/.test(msg.bits)){for(let i=0;i<14;i++)msg.bits[i]==='1'?void W.hold(i,'mcp14'):W.release(i,'mcp14');return;}
 if(msg.type==='extra-fault'){for(let i=0;i<14;i++)W.release(i,'mcp14');status('MCP分支读取失败：'+msg.board+'，请检查接线后复位');return;}
 if(ready&&window.DualMcpControls?.receive(msg))return;
 if(ready&&fullProfile&&msg.type==='mcp-status'&&Number.isInteger(msg.board)&&msg.board>=0&&msg.board<=2&&typeof msg.healthy==='boolean'){
   const label=msg.board===2?(mcpButtons?'按键MCP':'和弦MCP'):'矩阵MCP'+(msg.board+1);
   const health=JSON.stringify([msg.healthy,msg.detected,msg.address]);
   if(mcpHealth.get(msg.board)===health)return;
   mcpHealth.set(msg.board,health);
   if(msg.healthy)faults.delete(msg.board);else faults.set(msg.board,label+'未就绪：SDA'+msg.sda+'/SCL'+msg.scl+'，检测'+msg.detected+'个地址');
   status(faults.size?[...faults.values()].join('；'):mcpButtons?'按键MCP已就绪 · 8个和弦键、3个鼓点预设键、播放／暂停键':'控件ESP32已就绪 · 和弦MCP8/9');return;
 }
 if(ready&&(fullProfile||harmonyPotsSupported)){
   const input=window.FullHardwareInput?.decode(msg);
   if(input){receiveHarmonyPot(input,token);return;}
 }

 if(msg.type==='ready'&&msg.device==='drum-controller'&&msg.version===1){const first=!ready;ready=true;deviceProfile=typeof msg.profile==='string'?msg.profile.slice(0,80):'unknown';deviceFeatures=Array.isArray(msg.features)?msg.features.filter(x=>typeof x==='string').slice(0,32):[];if(msg.profile==='all-mcp-20261203')controllerMatrix=true;const features=Array.isArray(msg.features)?msg.features:[];fullProfile=features.includes('settings');mcpButtons=features.includes('mcp-buttons');newKnobPins=features.includes('knobs-15-18-8');styleOnNewPins=features.includes('style-42-41');if(first&&styleOnNewPins&&!styleChoiceMade)$('enableStyleEncoder').checked=true;if(first)window.HardwareDiagnostics?.setPinProfile(newKnobPins?'new':'legacy');harmonyPotsSupported=features.includes('harmony-pots');timbreSupported=features.includes('timbre');transportSupported=features.includes('transport');potsSupported=features.includes('pots');streamedPots=streamedPots||features.includes('inputs');clearTimeout(timer);if(first)buttons();if(first&&msg.profile==='all-mcp-20261203'){status('整机ESP32-S3已连接 · 鼓点矩阵、14琴键、8和弦键与七旋钮；分支健康状态见诊断');return;}if(first&&msg.profile==='dual-mcp-7enc-20261203'){status('双MCP控件已连接 · E1音量 E2速度 E3主音 E4调式 E5拍号 E6风格 E7音色 · K1—8和弦');return;}if(first)status(mcpButtons?'已连接新版控件ESP32 · 正在确认按键MCP':potsSupported?'已连接 · 风格、音色、速度、音量与按键可用':transportSupported?'已连接 · 原有控件可用；速度音量需要上传新版ESP程序':timbreSupported?'已连接 · 风格、鼓点与音色可用；播放停止键需要上传新版ESP程序':'已连接 · 风格与鼓点可用；音色旋钮需要上传新版ESP程序');return;}
 if(!ready||token!==session)return;
 if(['matrix','chord','record-toggle','panel'].includes(msg.type)){
   if(msg.type==='matrix'&&/^[01]{32}$/.test(msg.bits)){const old=window.ProjectStudio?.snapshot().physical;if(old){const changed=[...msg.bits].flatMap((v,i)=>v!==old[i]?[['开镲','闭镲','拍手','底鼓'][Math.floor(i/8)]+'第'+(i%8+1)+'步'+(v==='1'?'开启':'关闭')]:[]);if(changed.length)announce(changed.join('，'));}}
   if(msg.type==='matrix')controllerMatrix=true;
   void window.ProjectStudio?.hardware(msg).then(ok=>{
     if(token!==session||msg.type!=='chord')return;
     if(!ok){status('和弦键未能执行，请检查按键编号和播放状态。');return;}
     const s=W.getState();
     if(s.selected.chord!==msg.number-1)return;
     const suffix=s.playback?.part==='drums'?'，当前仅播放鼓点':s.selected.volume===0?'，当前总音量为零':'';
     const label='和弦键'+msg.number+'，'+ChordRules.harmony(s.selected,s.selected.chord).name+suffix;
     status(label);announce(label);
   }).catch(e=>status(e.message));
   return;
 }if(msg.type==='mcp-fault'){mcpHealth.delete(msg.board);status('MCP读取异常，请检查接线；作品状态保留');return;}
 if(msg.type==='inputs'){
   window.HardwareDiagnostics?.feed(msg);
   if(newKnobPins){
     liveHarmonyReadings={tonic:msg.tonic,meter:msg.meter,scale:msg.scale};
     describeHarmonyPots();
   }
   if(potsSupported&&[msg.ft,msg.fv].every(v=>Number.isInteger(v)&&v>=0&&v<=4095)){
     if(!streamedPots){streamedPots=true;resetPotInputs();}
     observePotReadings(msg,token);
   }
   return;
 }
 if(potsSupported&&!streamedPots&&(msg.type==='tempo'&&Number.isInteger(msg.bpm)&&msg.bpm>=40&&msg.bpm<=180||msg.type==='volume'&&Number.isInteger(msg.percent)&&msg.percent>=0&&msg.percent<=100)){
   observePot(msg.type,msg.raw,msg.type==='tempo'?msg.bpm:msg.percent,token,false);return;
 }
 if(!(msg.type==='style'&&[1,-1].includes(msg.delta)||msg.type==='drum'&&[1,2,3].includes(msg.number)||timbreSupported&&(msg.type==='timbre'&&[1,-1].includes(msg.delta)||msg.type==='timbre-target')||transportSupported&&msg.type==='transport-toggle'))return;
 if(msg.type==='style'&&!$('enableStyleEncoder').checked){
   const feedback=$('styleEncoderStatus');
   if(!feedback.textContent)feedback.textContent='已忽略实体风格旋钮发来的切换信号。';
   return;
 }
 window.HardwareDiagnostics?.event(msg);
 clearPotSpeech();
 if(msg.type==='transport-toggle'){void toggleTransport(token);return;}
 const epoch=controlsEpoch;
 const styleEpoch=styleInputEpoch;
 if(pending>=64){status('操作过快，请稍后再试');return;}
 pending++;
 queue=queue.then(async()=>{
   if(token!==session||!ready||epoch!==controlsEpoch)return;
   if(msg.type==='style'&&(styleEpoch!==styleInputEpoch||!$('enableStyleEncoder').checked))return;
   let ok;
   if(msg.type==='style')ok=fullProfile||harmonyPotsSupported?await W.hardware.stepStyle(msg.delta):await window.ProjectStudio?.hardware(msg)||await W.hardware.stepStyle(msg.delta);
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
   else if(msg.type==='drum')announce(`已选${name}鼓点${s.selected.drum+1}${s.playback?.part==='chords'?'，当前仅播放和弦':''}`);
   else announce(`${name}，鼓点${s.selected.drum+1}`);
 }).catch(e=>{if(token===session)status('操作失败：'+e.message)}).finally(()=>{pending--});
}
async function readLoop(selected,token){
 const decoder=new TextDecoder();let buffer='',dropping=false,localReader;
 try{
   localReader=selected.readable.getReader();reader=localReader;
   while(token===session){
     const {value,done}=await localReader.read();
     if(done||token!==session)break;
     if(value.length)receivedSerialData=true;
     for(const char of decoder.decode(value,{stream:true})){
       if(char==='\n'){if(!dropping)receive(buffer.trim(),token);buffer='';dropping=false;}
       else if(!dropping){buffer+=char;if(buffer.length>256){buffer='';dropping=true;}}
     }
   }
 }catch(e){if(token===session)status('连接中断：'+e.message)}
 finally{
   localReader?.releaseLock();if(reader===localReader)reader=null;
   if(token===session){for(let i=0;i<14;i++)W.release(i,'mcp14');session++;resetPotInputs();ready=false;resetHarmonyPots();clearTimeout(timer);clearTimeout(settingTimer);port=null;buttons();clearControllerMatrix();status('控制器已断开，请重新连接');}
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
   await selected.open({baudRate:115200});port=selected;ready=false;matrixFrames=0;lastDiagnostic='';receivedSerialData=false;fullProfile=false;mcpButtons=false;newKnobPins=false;styleOnNewPins=false;harmonyPotsSupported=false;streamedPots=false;resetHarmonyPots();faults.clear();mcpHealth.clear();resetPotInputs();
   await selected.setSignals({dataTerminalReady:true,requestToSend:false});
   const token=++session;window.HardwareDiagnostics?.reset();status('串口已打开，正在识别控件 ESP32…');buttons();
   timer=setTimeout(()=>{
     if(token!==session||ready)return;
     if(lastDiagnostic)status('该串口返回的是矩阵诊断。请使用「连接矩阵 ESP32」。最近诊断：'+lastDiagnostic);
     else if(receivedSerialData)status('串口有数据，但未识别到控件 ESP32。使用右下原生 USB 口时，请选对应的「USB 串行设备」，并确认板子已正常启动。');
     else status('串口已打开，但未收到控件板的数据。确认串口属于这块 ESP32。若刚用 BOOT 和 RST 进入下载模式，请松开 BOOT 后单独按一下 RST，再连接。');
   },7000);
   reading=readLoop(selected,token);
   const writer=selected.writable.getWriter();try{await writer.write(new TextEncoder().encode('HELLO\n'))}finally{writer.releaseLock()}
 }catch(e){
   if(port===selected&&port)await disconnect();
   else if(selected){try{await selected.close()}catch{}}
   status(e.name==='NotFoundError'?'已取消串口选择':'串口未能打开：'+e.message+'。请确认选中控件 ESP32 对应的 USB 串口，并断开占用该串口的其他页面或串口监视器。端口号以设备管理器为准。');
 }finally{connecting=false;buttons()}
}
async function disconnect(){for(let i=0;i<14;i++)W.release(i,'mcp14');
 if(!port)return;connecting=true;session++;controlsEpoch++;resetPotInputs();ready=false;resetHarmonyPots();clearTimeout(timer);clearTimeout(settingTimer);
 const selected=port;port=null;buttons();
 try{await reader?.cancel();await reading}catch{}
 try{await selected.close()}catch{}
 connecting=false;buttons();clearControllerMatrix();status('已断开实体控制器');
}
$('toggleTimbreTarget').onclick=()=>{clearPotSpeech();W.hardware.toggleTimbreTarget();describe();announce('正在调整'+describeTimbre())};
$('connectHardware').onclick=connect;$('disconnectHardware').onclick=disconnect;
$('enableStyleEncoder').checked=false;
$('enableStyleEncoder').onchange=()=>{styleChoiceMade=true;styleInputEpoch++;};
window.ControllerConnection={snapshot:()=>({connected:!!port,ready,profile:port&&ready?deviceProfile:'unknown',features:port&&ready?[...deviceFeatures]:[],faults:[...faults.values()]})};
window.addEventListener('hardware-pot-lock',()=>{resetPotInputs();describe()});
window.addEventListener('workstation',describe);
window.addEventListener('workstation',describeHarmonyPots);
window.addEventListener('pagehide',()=>{session++;resetPotInputs();resetHarmonyPots();ready=false;reader?.cancel().catch(()=>{})});
if(!window.isSecureContext||!navigator.serial){$('connectHardware').disabled=true;status('请用电脑 Chrome / Edge 打开本机 HTTP 工作台，以连接 USB 控制器');}
else buttons();
describe();
})();


