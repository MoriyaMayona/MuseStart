/* Measured endpoint calibration and an opt-in input monitor. No automatic learning. */
(()=>{'use strict';
const $=id=>document.getElementById(id),W=window.Workstation,key='drum-controller-pot-calibration-v1';
let history=[],latest=null,profile=null,targetEvents=0;
function valid(p){return p&&['tempo','volume'].every(k=>Array.isArray(p[k])&&p[k].length===2&&p[k].every(v=>Number.isInteger(v)&&v>=0&&v<=4095)&&Math.abs(p[k][1]-p[k][0])>=800)}
try{const p=JSON.parse(localStorage.getItem(key));if(valid(p))profile=p}catch{}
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
 if(latest){const x=latest;$('inputReadings').textContent=`速度 IO1：${x.tempo}，音量 IO2：${x.volume}；音色 SW IO14：${x.sw===0?'低（按下）':'高（松开）'}；A：${x.a}，B：${x.b}；ESP有效按压：${x.presses}次；网页收到切换消息：${targetEvents}次。`;}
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
 profile=p;let saved=true;try{localStorage.setItem(key,JSON.stringify(p))}catch{saved=false}
 render();notice((saved?'校准已应用并保存。':'校准已在本页应用；浏览器无法保存。')+($('freezePots').checked?'当前仍锁定速度与音量，请取消锁定后轻转旋钮。':''));
 if(latest&&Date.now()-latest.time<1000&&!$('freezePots').checked){
   Promise.resolve(W.hardware.setTempo(mapValue('tempo',latest.ft,40))).catch(e=>notice('校准已应用，但同步速度失败：'+e.message));
   Promise.resolve(W.hardware.setVolume(mapValue('volume',latest.fv,0))).catch(e=>notice('校准已应用，但同步音量失败：'+e.message));
 }
}
function safely(action){return ()=>{try{action()}catch(e){notice('校准未应用：'+e.message)}}}
$('capturePotMin').onclick=safely(()=>capture('start'));$('capturePotMax').onclick=safely(()=>capture('end'));$('applyPotCalibration').onclick=safely(apply);
$('useMeasuredEndpoints').onclick=safely(()=>{fill({tempo:[0,1545],volume:[0,1546]});apply()});
$('resetPotCalibration').onclick=safely(()=>{profile=null;for(const id of ['tempoMinRaw','tempoMaxRaw','volumeMinRaw','volumeMaxRaw'])$(id).value='';try{localStorage.removeItem(key)}catch{}render();notice('已清除校准；可重新记录端点，或直接使用实测端点。')});
$('freezePots').onchange=()=>{window.dispatchEvent(new CustomEvent('hardware-pot-lock'));notice($('freezePots').checked?'已锁定速度与音量，仍显示原始读数，可单独排查音色旋钮。':'已解除锁定；下次移动速度／音量旋钮时生效。')};
window.HardwareDiagnostics={feed,mapValue,locked:()=>$('freezePots').checked,event(msg){if(msg.type==='timbre-target'){targetEvents++;render()}},reset(){history=[];latest=null;targetEvents=0;$('inputReadings').textContent='等待新版ESP的输入读数…';render()}};
if(profile)fill(profile);
render();
})();
