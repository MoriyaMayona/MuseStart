/* Measured endpoint calibration and an opt-in input monitor. No automatic learning. */
(()=>{'use strict';
const $=id=>document.getElementById(id),key='drum-controller-pot-calibration-v1';
let history=[],latest=null,profile=null,targetEvents=0,pinProfile=null;
const calibrationKey=()=>pinProfile==='legacy'?key:key+'-gpio15-16';
function valid(p){return p&&['tempo','volume'].every(k=>Array.isArray(p[k])&&p[k].length===2&&p[k].every(v=>Number.isInteger(v)&&v>=0&&v<=4095)&&Math.abs(p[k][1]-p[k][0])>=800)}
function loadCalibration(){profile=null;try{const p=JSON.parse(localStorage.getItem(calibrationKey()));if(valid(p))profile=p}catch{}}
const notice=t=>{$('calibrationStatus').textContent=t};
function mapValue(type,raw,fallback){
 if(!Number.isInteger(raw)||raw<0||raw>4095||!profile)return fallback;
 const lo=type==='tempo'?40:0,hi=type==='tempo'?180:100,[a,b]=profile[type];
 // Map measured physical min/max positions, including reversed wiring.
 let x=Math.max(0,Math.min(1,(raw-a)/(b-a)));
 if(x<.015)x=0;if(x>.985)x=1;
 return Math.round(lo+x*(hi-lo));
}
function render(){
 if(latest){const x=latest,isNew=pinProfile==='new';
   const harmony=isNew&&[x.tonic,x.scale,x.meter].every(Number.isInteger)?`主音 GPIO17：${x.tonic}，调式 GPIO18：${x.scale}，拍号 GPIO8：${x.meter}。 `:'';
   const style=[x.styleA,x.styleB].every(value=>[0,1].includes(value))&&Number.isInteger(x.styleSteps)
     ? ` 风格 A (GPIO42)：${x.styleA}，B (GPIO41)：${x.styleB}，有效步数：${x.styleSteps}。` : '';
   $('inputReadings').textContent=`速度 GPIO${isNew?16:1}：${x.tempo}，音量 GPIO${isNew?15:2}：${x.volume}。 ${harmony}音色 SW GPIO14：${x.sw===0?'低（按下）':'高（松开）'}；A：${x.a}，B：${x.b}；ESP有效按压：${x.presses}次；网页收到切换消息：${targetEvents}次。${style}`;}
 $('calibrationProfile').textContent=profile?`已校准：速度 ${profile.tempo[0]}→${profile.tempo[1]}；音量 ${profile.volume[0]}→${profile.volume[1]}`:'尚未校准，使用默认范围。';
}
function feed(msg){
 if(!msg||msg.type!=='inputs'||!['tempo','volume','ft','fv'].every(k=>Number.isInteger(msg[k])&&msg[k]>=0&&msg[k]<=4095)||!['sw','a','b'].every(k=>[0,1].includes(msg[k]))||!Number.isInteger(msg.presses)||msg.presses<0)return;
 latest={...msg,time:Date.now()};history.push(latest);history=history.filter(x=>latest.time-x.time<=800);render();
}
function capture(which){
 const now=Date.now(),samples=history.filter(x=>now-x.time<=600);
 if(samples.length<4||!latest||now-latest.time>300){notice('尚无连续的新读数，请连接新版ESP程序并等待约1秒。');return;}
 for(const k of ['tempo','volume'])if(Math.max(...samples.map(x=>x[k]))-Math.min(...samples.map(x=>x[k]))>100){notice('读数不稳定，请松手等待；若仍不稳，先检查3V3、GND及输出线，暂不保存校准。');return;}
 const median=k=>{const v=samples.map(x=>x[k]).sort((a,b)=>a-b);return v[Math.floor(v.length/2)]};
 const values={tempo:median('ft'),volume:median('fv')};const suffix=which==='start'?'MinRaw':'MaxRaw';$('tempo'+suffix).value=String(values.tempo);$('volume'+suffix).value=String(values.volume);
 notice((which==='start'?'最低':'最高')+'位置已记录：速度'+values.tempo+'，音量'+values.volume+'。');
}
function fill(p){$('tempoMinRaw').value=String(p.tempo[0]);$('tempoMaxRaw').value=String(p.tempo[1]);$('volumeMinRaw').value=String(p.volume[0]);$('volumeMaxRaw').value=String(p.volume[1]);}
function apply(){
 const read=id=>{const text=String($(id).value??'').trim();if(!/^\d{1,4}$/.test(text)||Number(text)>4095)throw Error('请填写四个0～4095的整数端点，或点击“使用实测端点并应用”。');return Number(text)};
 const p={tempo:[read('tempoMinRaw'),read('tempoMaxRaw')],volume:[read('volumeMinRaw'),read('volumeMaxRaw')]};
 if(!valid(p))throw Error('有效行程太小（每路至少800个ADC数值），请检查界面上的四个端点。');
 profile=p;let saved=true;try{localStorage.setItem(calibrationKey(),JSON.stringify(p))}catch{saved=false}
 window.dispatchEvent(new CustomEvent('hardware-pot-lock'));
 render();notice((saved?'校准已应用并保存。':'校准已在本页应用；浏览器无法保存。')+'下次稳定转动已启用的实体旋钮时生效。');
}
function safely(action){return ()=>{try{action()}catch(e){notice('校准未应用：'+e.message)}}}
$('capturePotMin').onclick=safely(()=>capture('start'));$('capturePotMax').onclick=safely(()=>capture('end'));$('applyPotCalibration').onclick=safely(apply);
$('useMeasuredEndpoints').onclick=safely(()=>{fill({tempo:[0,1545],volume:[0,1546]});apply()});
$('resetPotCalibration').onclick=safely(()=>{profile=null;clearEndpoints();try{localStorage.removeItem(calibrationKey())}catch{}window.dispatchEvent(new CustomEvent('hardware-pot-lock'));render();notice('已清除校准；可重新记录旋钮端点。')});
$('freezePots').checked=false;
$('enableVolumePot').checked=false;
for(const [id,enabled,disabled] of [
 ['freezePots','已锁定实体速度旋钮。','稳定转动实体速度旋钮后生效。'],
 ['enableVolumePot','已启用实体音量旋钮，稳定转动后生效。','已隔离实体音量旋钮，可继续在网页调总音量。'],
]){
 $(id).onchange=()=>{window.dispatchEvent(new CustomEvent('hardware-pot-lock'));notice($(id).checked?enabled:disabled)};
}
function clearEndpoints(){for(const id of ['tempoMinRaw','tempoMaxRaw','volumeMinRaw','volumeMaxRaw'])$(id).value='';}
function setPinProfile(next){
 if(pinProfile===next)return;
 pinProfile=next;
 const isNew=next==='new';
 $('tempoPort').textContent=isNew?'GPIO16':'GPIO1';
 $('volumePort').textContent=isNew?'GPIO15':'GPIO2';
 $('enableVolumePot').checked=isNew;
 $('useMeasuredEndpoints').hidden=isNew;
 $('potLockHint').textContent=isNew?'实体速度和总音量旋钮默认启用，稳定转动后生效。':'旧版控件 ESP32 使用 GPIO1 调速度、GPIO2 调总音量。可在本页启用实体音量旋钮。';
 $('calibrationStatus').textContent='';
 loadCalibration();
 if(profile)fill(profile);else clearEndpoints();
 render();
}
window.HardwareDiagnostics={feed,mapValue,setPinProfile,event(msg){if(msg.type==='timbre-target'){targetEvents++;render()}},reset(){history=[];latest=null;targetEvents=0;$('inputReadings').textContent='等待新版ESP的输入读数…';render()}};
loadCalibration();
if(profile)fill(profile);
render();
})();
