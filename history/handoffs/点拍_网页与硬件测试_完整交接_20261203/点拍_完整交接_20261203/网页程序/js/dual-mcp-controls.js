(()=>{
let q=Promise.resolve(),pending=0,speechTimer;
function say(text){window.dispatchEvent(new CustomEvent("hardware-notice",{detail:{text}}))}
function feedback(i){clearTimeout(speechTimer);speechTimer=setTimeout(()=>{const W=Workstation,s=W.getState().selected;const text=["音乐音量"+s.volume+"%","速度"+s.bpm+"拍每分钟","主音"+["C","升C","D","升D","E","F","升F","G","升G","A","升A","B"][s.tonic],"调式"+s.scale,"拍号"+s.meter,"风格"+W.catalog().styles.find(x=>x.id===s.style)?.name,(W.hardware.timbreTarget()==="drums"?"鼓点音色":"和弦与旋律音色")+W.catalog().timbres[W.hardware.timbreTarget()].find(x=>x.id===(W.hardware.timbreTarget()==="drums"?s.kit:s.tone))?.name];say(text[i])},550)}
const rows=Array.from({length:7},()=>({received:0,simulated:0,presses:0,delta:0,status:'尚无旋转事件',reverse:false}));
const choices={3:['tonic',Array.from({length:12},(_,i)=>i)],4:['scale',Object.keys(ChordRules.modes)],5:['meter',['2/4','3/4','4/4','5/4','6/4','6/8','9/8','12/8']]};
function notify(){window.dispatchEvent(new Event('encoder-debug'))}
window.DualMcpControls={rows,receive(msg,simulated=false){
 if(msg.type==='encoder-switch'){if(Number.isInteger(msg.number)&&msg.number>=1&&msg.number<=7&&typeof msg.pressed==='boolean'){const r=rows[msg.number-1];if(msg.pressed){r.presses++;if(msg.number===7){q=q.then(()=>{Workstation.hardware.toggleTimbreTarget();say(Workstation.hardware.timbreTarget()==='drums'?'音色旋钮现在调节鼓点':'音色旋钮现在调节和弦与旋律')});}else say(['音量','速度','主音','调式','拍号','风格'][msg.number-1]+'旋钮按下，暂未分配按压操作');}r.status=msg.pressed?'按压：仅记录，无参数动作':'按压已释放';notify()}return true}
 if(msg.type!=='encoder')return false;
 if(!Number.isInteger(msg.number)||msg.number<1||msg.number>7||![1,-1].includes(msg.delta))return true;
 const r=rows[msg.number-1];r[simulated?'simulated':'received']++;r.delta=msg.delta;if(pending>=128){r.status='输入积压，已拒绝此事件';notify();return true}pending++;r.status='等待执行';notify();
 q=q.then(async()=>{const W=Workstation,s=W.getState().selected,d=msg.delta*(r.reverse?-1:1);let ok;
 if(msg.number===1)ok=await W.operate('volume',s.volume+d*5);
 else if(msg.number===2)ok=await W.operate('bpm',s.bpm+d);
 else if(msg.number===6)ok=await W.hardware.stepStyle(d);
 else if(msg.number===7)ok=await W.hardware.stepTimbre(d);
 else{const [key,list]=choices[msg.number];ok=await W.operate(key,list[(list.indexOf(s[key])+d+list.length)%list.length])}
 if(ok===false)throw Error('操作未能完成');r.status='已执行（含边界钳位）';feedback(msg.number-1);
 }).catch(e=>{r.status='失败：'+e.message}).finally(()=>{pending--;notify()});return true},idle:()=>q,pending:()=>pending};
})();
