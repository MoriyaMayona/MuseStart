// Node simulation: real project state/scheduler and adapter; mocked DOM, serial and audio nodes.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),nodes=new Map(),listeners=new Map();
const el=id=>{if(!nodes.has(id))nodes.set(id,{value:0,checked:false,textContent:'',disabled:false,add(){},append(){},replaceChildren(){},setAttribute(){},classList:{add(){},remove(){}}});return nodes.get(id)};
class Param{constructor(){this.value=0}setValueAtTime(v){this.value=v}setTargetAtTime(v){this.value=v}cancelScheduledValues(){}cancelAndHoldAtTime(){}linearRampToValueAtTime(){}exponentialRampToValueAtTime(){}}
function node(){return {gain:new Param(),frequency:new Param(),connect(){},disconnect(){},start(){},stop(){}}}
class Audio{constructor(){this.state='running';this.start=Date.now()}get currentTime(){return (Date.now()-this.start)/1000}async resume(){}createGain(){return node()}createAnalyser(){return node()}createOscillator(){return node()}}
let send,serialController,opens=0,closes=0,autoReady=true;
const serial={requestPort:async()=>({async open(){opens++;this.readable=new ReadableStream({start(c){serialController=c;send=text=>c.enqueue(new TextEncoder().encode(text))}});this.writable=new WritableStream({write(){if(autoReady)send('{"device":"drum-controller","version":1,"type":"ready","features":["timbre","transport","pots"]}\n')}})},async setSignals(signals){if(!signals.dataTerminalReady)throw Error("DTR required")},async close(){closes++}})};
const c={console,Date,Map,Set,Math,Array,Object,Number,JSON,Promise,Error,TextDecoder,TextEncoder,ReadableStream,WritableStream,setTimeout,clearTimeout,setInterval,clearInterval,AudioContext:Audio,localStorage:{getItem(){return null},setItem(){},removeItem(){}},Option:function(){},CustomEvent:class{constructor(type,opts){this.type=type;Object.assign(this,opts)}},navigator:{serial},isSecureContext:true,document:{hidden:false,getElementById:el,createElement:()=>el(Symbol()),addEventListener(){}},addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(fn)},dispatchEvent(e){for(const fn of listeners.get(e.type)||[])fn(e)}};
c.window=c;vm.createContext(c);
for(const f of ['utils.js','kits.js','demo-loops.js','chord-data.js','chord-rules.js','balance.js'])vm.runInContext(fs.readFileSync(path.join(root,'js',f),'utf8'),c);
c.DM.synth={synths:new Proxy({},{get:()=>()=>({stop(){},endTime:100})})};
for(const f of ['app.js','hardware-diagnostics.js','hardware.js'])vm.runInContext(fs.readFileSync(path.join(root,'js',f),'utf8'),c);
const notices=[];c.addEventListener('hardware-notice',e=>notices.push(e.detail.text));
const W=c.Workstation,checks=[];const pass=x=>{checks.push(x);console.log('PASS',x)};
const until=async fn=>{const start=Date.now();while(!fn()){if(Date.now()-start>6000)throw Error('wait timed out');await new Promise(r=>setTimeout(r,5))}};
const msg=x=>send(JSON.stringify(x)+'\n');
(async()=>{try{
 await el('connectHardware').onclick();await until(()=>el('hardwareStatus').textContent.startsWith('已连接'));assert.equal(W.getState().audio,'running');pass('115200串口连接、固件身份握手、音频初始化流程');
 msg({type:'tempo',bpm:40});msg({type:'volume',percent:0});await until(()=>W.getState().selected.bpm===40&&W.getState().selected.volume===0);assert.equal(W.getState().playback,null);assert.equal(W.debug.master.gain.value,0);
 msg({type:'tempo',bpm:180});msg({type:'volume',percent:100});await until(()=>W.getState().selected.bpm===180&&W.getState().selected.volume===100);assert.equal(W.debug.master.gain.value,1);assert.equal(W.getState().playback,null);
 const noteCount=notices.length;for(let n=1;n<=30;n++)msg({type:'volume',percent:n});await until(()=>W.getState().selected.volume===30);await new Promise(r=>setTimeout(r,650));assert.equal(notices.length,noteCount+1);assert.match(notices.at(-1),/速度180 BPM.*音乐音量百分之30/);pass('两电位器端点40/180 BPM及0/100%映射；不自动播放，密集调整仅在停下后合并播报');
 const beforeInvalid=JSON.stringify(W.getState().selected);
 for(const m of [{type:'tempo',bpm:39},{type:'tempo',bpm:181},{type:'tempo',bpm:'120'},{type:'tempo',bpm:120.5},{type:'volume',percent:-1},{type:'volume',percent:101},{type:'volume',percent:true},{type:'volume',percent:20.5}])msg(m);
 await new Promise(r=>setTimeout(r,50));assert.equal(JSON.stringify(W.getState().selected),beforeInvalid);pass('越界、字符串、布尔及小数模拟消息不改变设置');
 await W.operate('volume',77);await new Promise(r=>setTimeout(r,80));assert.equal(W.getState().selected.volume,77);msg({type:'volume',percent:45});await until(()=>W.getState().selected.volume===45);pass('网页设置可保留，实体旋钮移动后按新绝对值接管');
 const sample=async(t,v,sw=1,presses=0)=>{for(let i=0;i<6;i++){msg({type:'inputs',tempo:t,volume:v,ft:t,fv:v,sw,a:1,b:1,presses});await new Promise(r=>setTimeout(r,110));}};
 await sample(900,1000);el('capturePotMin').onclick();await sample(3300,3100);el('capturePotMax').onclick();el('applyPotCalibration').onclick();assert.match(el('calibrationStatus').textContent,/已应用/);assert.equal(W.getState().selected.bpm,180);assert.equal(W.getState().selected.volume,100);assert.equal(c.HardwareDiagnostics.mapValue('tempo',3280,0),180);
 msg({type:'tempo',bpm:71,raw:900});msg({type:'volume',percent:24,raw:1000});await until(()=>W.getState().selected.bpm===40&&W.getState().selected.volume===0);pass('实测有限ADC行程校准后可覆盖40～180 BPM和0～100%，不会要求电位器无限旋转');
 el('resetPotCalibration').onclick();await sample(3500,3600);el('capturePotMin').onclick();await sample(600,500);el('capturePotMax').onclick();el('applyPotCalibration').onclick();assert.equal(W.getState().selected.bpm,180);assert.equal(W.getState().selected.volume,100);pass('反向接线的电位器可按实际最低/最高位置校准');
 el('resetPotCalibration').onclick();await sample(1800,1900);el('capturePotMin').onclick();await sample(1900,2000);el('capturePotMax').onclick();el('applyPotCalibration').onclick();assert.match(el('calibrationStatus').textContent,/行程太小/);assert.match(el('calibrationProfile').textContent,/尚未校准/);pass('校准拒绝过小行程，避免将浮动或错误信号放大成完整调节范围');

 el('resetPotCalibration').onclick();el('freezePots').checked=true;el('freezePots').onchange();const lockedBpm=W.getState().selected.bpm,lockedVolume=W.getState().selected.volume;msg({type:'tempo',bpm:40,raw:0});msg({type:'volume',percent:0,raw:0});await new Promise(r=>setTimeout(r,80));assert.equal(W.getState().selected.bpm,lockedBpm);assert.equal(W.getState().selected.volume,lockedVolume);
 await sample(2000,2100,0,1);msg({type:'timbre-target'});await until(()=>W.hardware.timbreTarget()==='chords');assert.match(el('inputReadings').textContent,/低（按下）.*ESP有效按压：1次.*网页收到切换消息：1次/);msg({type:'timbre',delta:1});await until(()=>W.getState().selected.tone==='soft');assert.equal(W.getState().selected.bpm,lockedBpm);assert.equal(W.getState().selected.volume,lockedVolume);msg({type:'timbre-target'});await until(()=>W.hardware.timbreTarget()==='drums');await W.operate('tone','original');pass('锁定模拟输入后仍可切换和弦音色；诊断显示SW低电平、ESP按压次数和网页事件次数');
 el('freezePots').checked=false;el('freezePots').onchange();await W.operate('bpm',180);await W.operate('volume',45);

 // Keep timing brisk during the existing cross-style regression tests.
 await W.operate('bpm',180);

 send('boot\n{"type":"sty');send('le","delta":1}\n');await until(()=>W.getState().selected.style==='rock'&&W.getState().playback?.actual.style==='rock');assert.equal(W.getState().playback.part,'drums');pass('串口分包重组，旋转后选鼓点1并试听鼓轨');
 const styles=W.catalog().styles;
 for(let i=0;i<10;i++){
  const style=styles[(i+2)%10].id;msg({type:'style',delta:1});await until(()=>W.getState().selected.style===style&&W.getState().playback?.actual.style===style);
  assert.equal(W.getState().selected.drum,0);
  for(let n=1;n<=3;n++){msg({type:'drum',number:n});await until(()=>W.getState().selected.drum===n-1&&W.getState().playback?.actual.drum===n-1);assert.equal(W.catalog().grooves[n-1].styleId,style);assert.ok(W.debug.events.some(e=>e.type==='drum-scheduled'));}
 }
 pass('十风格×三个按键映射与播放器鼓轨事件调度');
 msg({type:'style',delta:-1});await until(()=>W.getState().selected.style==='pop');pass('顺逆旋转和首尾循环');
 send('x'.repeat(600)+'\nnull\n{"type":"drum","number":9}\n{"type":"style","delta":4}\n');await new Promise(r=>setTimeout(r,100));assert.equal(W.getState().selected.style,'pop');assert.equal(W.getState().selected.drum,0);pass('无效消息、启动日志、超长消息被忽略');
 await W.operate('stop');
 const unchanged=()=>{const s=W.getState().selected;return JSON.stringify(Object.fromEntries(Object.entries(s).filter(([k])=>!['kit','tone'].includes(k))))};
 const baseline=unchanged(),combinations=new Set();
 const turnTimbre=async delta=>{const key=W.hardware.timbreTarget()==='drums'?'kit':'tone',before=W.getState().selected[key];msg({type:'timbre',delta});await until(()=>W.getState().selected[key]!==before)};
 const toggleTarget=async()=>{const before=W.hardware.timbreTarget();msg({type:'timbre-target'});await until(()=>W.hardware.timbreTarget()!==before)};
 assert.equal(W.hardware.timbreTarget(),'drums');
 for(let d=0;d<6;d++){
   const kit=W.getState().selected.kit;
   await toggleTarget();assert.equal(W.hardware.timbreTarget(),'chords');
   for(let t=0;t<3;t++){
     combinations.add(W.getState().selected.kit+'/'+W.getState().selected.tone);
     await turnTimbre(1);assert.equal(W.getState().selected.kit,kit);
   }
   await toggleTarget();const tone=W.getState().selected.tone;await turnTimbre(1);assert.equal(W.getState().selected.tone,tone);
 }
 assert.equal(combinations.size,18);assert.equal(W.getState().selected.kit,'acoustic');assert.equal(W.getState().selected.tone,'original');assert.equal(unchanged(),baseline);assert.equal(W.getState().playback,null);
 assert.match(el('toggleTimbreTarget').textContent,/鼓点音色/);assert.match(el('hardwareTimbres').textContent,/原声鼓组.*原合成琴音/);
 pass('按压切换对象、6×3全组合、各自保留选择；停止时调整不启动播放，风格/片段/和弦/速度等不变');
 await turnTimbre(-1);assert.equal(W.getState().selected.kit,'jazz_brush');await turnTimbre(1);assert.equal(W.getState().selected.kit,'acoustic');
 await toggleTarget();await turnTimbre(-1);assert.equal(W.getState().selected.tone,'strings');await turnTimbre(1);assert.equal(W.getState().selected.tone,'original');await toggleTarget();pass('六种鼓组和三种和弦音色分别首尾循环，支持反转');
 await W.operate('kit','electronic_808');await turnTimbre(1);assert.equal(W.getState().selected.kit,'vintage_linn');await toggleTarget();await W.operate('tone','soft');await turnTimbre(1);assert.equal(W.getState().selected.tone,'strings');await toggleTarget();pass('网页或语音更改音色后，旋钮从最新状态继续调整');
 msg({type:'timbre',delta:0});msg({type:'timbre',delta:100});msg({type:'timbre',delta:'1'});await new Promise(r=>setTimeout(r,100));assert.equal(W.getState().selected.kit,'vintage_linn');pass('无效音色旋转消息不改变选择');
 await W.hardware.selectDrum(2);const previewDrum=W.getState().selected.drum;
 await turnTimbre(1);await until(()=>W.getState().playback?.actual.kit==='jazz_brush');assert.equal(W.getState().playback.part,'drums');assert.equal(W.getState().selected.drum,previewDrum);pass('鼓点试听中切鼓组音色，保留片段并重播一次');
 await toggleTarget();await W.operate('chord',2);await turnTimbre(1);await until(()=>W.getState().playback?.actual.tone==='original');assert.equal(W.getState().playback.part,'chords');assert.equal(W.getState().selected.chord,2);await toggleTarget();pass('和弦试听中切音色，保留所选和弦');
 await W.operate('stop');

 await W.operate('mode','drums');await W.operate('bpm',180);await W.operate('loop');msg({type:'drum',number:2});await until(()=>W.getState().playback?.actual.drum===1);assert.ok(W.getState().playback.loop);
 msg({type:'style',delta:1});await until(()=>W.getState().playback?.actual.style==='rock');assert.ok(W.getState().playback.loop);pass('鼓轨循环中在小节边界切换鼓点和风格');
 const runBefore=W.debug.run,startBefore=runBefore.next;
 await turnTimbre(1);assert.equal(W.debug.run,runBefore);await until(()=>W.getState().playback?.actual.kit===W.getState().selected.kit);assert.ok(W.getState().playback.loop);assert.equal(W.debug.run,runBefore);pass('循环中切鼓组音色在小节边界应用，保留同一播放时钟');

 await W.operate('stop');await W.operate('mode','ensemble');await W.operate('loop');msg({type:'style',delta:1});await until(()=>W.getState().playback?.actual.style==='blues');assert.equal(W.getState().playback.part,'ensemble');assert.ok(W.getState().playback.loop);pass('合奏循环保留模式并同步切风格');
 await toggleTarget();const ensembleBefore=W.debug.run;await turnTimbre(1);await until(()=>W.getState().playback?.actual.tone===W.getState().selected.tone);assert.equal(W.debug.run,ensembleBefore);assert.equal(W.getState().playback.part,'ensemble');pass('合奏中切和弦音色，保留鼓组、模式及连续播放时钟');
 await toggleTarget();

 await W.operate('stop');msg({type:'drum',number:1});await until(()=>W.getState().playback?.part==='drums');await until(()=>el('hardwareStatus').textContent.includes('最近操作'));const before=W.debug.events.filter(e=>e.type==='started').length;
 msg({type:'drum',number:1});await until(()=>W.debug.events.filter(e=>e.type==='started').length>before);pass('重复按同一鼓点可重新试听');
 msg({type:'transport-toggle'});await until(()=>!W.getState().playback&&!W.getState().starting);pass('播放停止键在试听中停止全部音乐');
 const selectionBefore=JSON.stringify(W.getState().selected);
 for(const mode of ['drums','chords','ensemble']){
   await W.operate('mode',mode);const selected=JSON.stringify(W.getState().selected);
   msg({type:'transport-toggle'});await until(()=>W.getState().playback?.loop);assert.equal(W.getState().playback.part,mode);await until(()=>el('hardwareStatus').textContent.includes('开始循环'));
   msg({type:'transport-toggle'});await until(()=>!W.getState().playback&&!W.getState().starting);assert.equal(JSON.stringify(W.getState().selected),selected);
 }
 pass('三种播放模式下停止→循环→停止，保留风格/鼓点/和弦/音色等选择');
 await W.operate('loop');
 const beforeQueue=JSON.stringify(W.getState().selected);
 send([{type:'drum',number:3},{type:'style',delta:1},{type:'style',delta:1},{type:'transport-toggle'}].map(x=>JSON.stringify(x)).join('\n')+'\n');
 await until(()=>!W.getState().playback);await new Promise(r=>setTimeout(r,150));assert.equal(W.getState().playback,null);assert.equal(JSON.stringify(W.getState().selected),beforeQueue);pass('停止优先处理并取消旧排队操作，避免停止后又被旧鼓点或旋钮操作启动');
 for(const mode of ['drums','chords','ensemble']){
   await W.operate('mode',mode);await W.operate('bpm',180);await W.operate('loop');
   const sameRun=W.debug.run,barBefore=sameRun.bar;msg({type:'tempo',bpm:150});await until(()=>W.getState().selected.bpm===150);assert.equal(W.debug.run,sameRun);assert.equal(W.getState().playback.actual.bpm,180);assert.equal(W.getState().playback.pending,true);
   await until(()=>W.getState().playback?.actual.bpm===150);assert.equal(W.debug.run,sameRun);assert.equal(W.getState().playback.part,mode);assert.ok(W.getState().playback.loop);
   const volumeRun=W.debug.run;msg({type:'volume',percent:0});await until(()=>W.getState().selected.volume===0);assert.equal(W.debug.master.gain.value,0);assert.equal(W.debug.run,volumeRun);assert.equal(W.getState().playback.pending,false);
   msg({type:'volume',percent:65});await until(()=>W.getState().selected.volume===65);assert.equal(W.debug.master.gain.value,.65);msg({type:'transport-toggle'});await until(()=>!W.getState().playback);
 }
 pass('鼓点/和弦/合奏循环速度在下一小节改变；音量即时更新且不换时钟、不重启音乐');
 await W.operate('bpm',180);await W.operate('drum',0);const previewRun=W.debug.run;msg({type:'tempo',bpm:160});await until(()=>W.getState().selected.bpm===160);await until(()=>W.getState().playback?.actual.bpm===160);assert.equal(W.debug.run,previewRun);assert.equal(W.getState().playback.loop,false);msg({type:'transport-toggle'});await until(()=>!W.getState().playback);pass('单次鼓点试听同样在小节边界应用速度，不重新开始片段');
 const noticeBeforeStop=notices.length;msg({type:'volume',percent:32});await until(()=>W.getState().selected.volume===32);msg({type:'transport-toggle'});await until(()=>W.getState().playback?.loop);msg({type:'transport-toggle'});await until(()=>!W.getState().playback);const noticeAfterStop=notices.length;await new Promise(r=>setTimeout(r,650));assert.equal(notices.length,noticeAfterStop);pass('播放停止操作取消旧旋钮播报，音乐音量调节不修改助手音量');

 send('{"type":"transport-toggle"}\n{"type":"transport-toggle"}\n');await new Promise(r=>setTimeout(r,150));assert.equal(W.getState().playback,null);assert.equal(W.getState().starting,false);pass('快速双按从停止状态启动再停止，不残留播放任务');
 const context=W.debug.context,normalResume=context.resume;let releaseResume;
 context.state='suspended';context.resume=()=>new Promise(resolve=>{releaseResume=()=>{context.state='running';resolve()}});
 const delayedStart=W.hardware.togglePlayback();assert.equal(W.getState().starting,true);await W.hardware.togglePlayback();releaseResume();await delayedStart;context.resume=normalResume;
 assert.equal(W.getState().playback,null);assert.equal(W.getState().starting,false);pass('音频尚在唤醒时第二次按下仍能取消启动');
 await W.operate('metro',true);msg({type:'transport-toggle'});await until(()=>!W.getState().playback);assert.equal(W.getState().selected.metro,false);pass('独立节拍器也能用圆形键停止');
 await W.operate('lessonDemo');msg({type:'transport-toggle'});await until(()=>!W.getState().playback);pass('MIDI示范也能用圆形键停止');

 await el('disconnectHardware').onclick();assert.equal(el('connectHardware').disabled,false);await el('connectHardware').onclick();await until(()=>el('hardwareStatus').textContent.startsWith('已连接'));assert.equal(opens,2);assert.ok(closes>=1);pass('主动断开、释放读取锁、重新连接');
 await el('disconnectHardware').onclick();autoReady=false;await el('connectHardware').onclick();msg({type:'style',delta:1});await new Promise(r=>setTimeout(r,100));assert.equal(W.getState().selected.style,'blues');pass('身份握手完成前忽略控制消息');
 await el('disconnectHardware').onclick();autoReady=true;await el('connectHardware').onclick();await until(()=>el('hardwareStatus').textContent.startsWith('已连接'));serialController.error(Error('USB unplug'));await until(()=>!el('connectHardware').disabled);pass('拔线读取异常释放资源并允许重连');
 await el('connectHardware').onclick();await until(()=>el('hardwareStatus').textContent.startsWith('已连接'));msg({device:'drum-controller',version:1,type:'ready'});const oldKit=W.getState().selected.kit;msg({type:'timbre',delta:1});await new Promise(r=>setTimeout(r,100));assert.equal(W.getState().selected.kit,oldKit);pass('旧固件保留风格与三按键；未声明音色功能时忽略音色消息');
 msg({type:'transport-toggle'});await new Promise(r=>setTimeout(r,80));assert.equal(W.getState().playback,null);pass('未声明transport能力的旧固件消息不会控制播放');
 const oldTempo=W.getState().selected.bpm,oldVolume=W.getState().selected.volume;msg({type:'tempo',bpm:40});msg({type:'volume',percent:0});await new Promise(r=>setTimeout(r,50));assert.equal(W.getState().selected.bpm,oldTempo);assert.equal(W.getState().selected.volume,oldVolume);pass('旧固件未声明pots时忽略模拟旋钮输入');



 fs.writeFileSync(path.join(root,'verification/hardware-results.json'),JSON.stringify({passed:true,level:'Node模拟DOM/串口/音频节点；使用真实项目播放器状态、调度器与串口适配代码；非浏览器实测、非实板',checks},null,2));
 }finally{await el('disconnectHardware').onclick();await W.operate('stop')}})().catch(e=>{console.error(e);process.exitCode=1});
