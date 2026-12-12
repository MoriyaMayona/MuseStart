const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../js/hardware-diagnostics.js'),'utf8');
function setup(code=source,store=new Map(),failSave=false){
 let clock=1000;const elements=new Map(),calls=[];
 const el=id=>{if(!elements.has(id))elements.set(id,{value:'',checked:false,textContent:''});return elements.get(id)};
 const c={Date:{now:()=>clock},document:{getElementById:el},localStorage:{getItem:k=>store.get(k)||null,setItem(k,v){if(failSave)throw Error('storage blocked');store.set(k,v)},removeItem:k=>store.delete(k)},CustomEvent:class{},dispatchEvent(){},Workstation:{hardware:{setTempo(v){calls.push(['tempo',v]);return Promise.resolve()},setVolume(v){calls.push(['volume',v]);return Promise.resolve()}}}};
 c.window=c;vm.createContext(c);vm.runInContext(code,c);
 const feed=(t,v)=>{for(let i=0;i<6;i++){clock+=110;c.HardwareDiagnostics.feed({type:'inputs',tempo:t,volume:v,ft:t,fv:v,sw:1,a:1,b:1,presses:0})}};
 const click=id=>el(id).onclick();
 return {c,el,feed,click,calls,store};
}
const checks=[],pass=s=>{checks.push(s);console.log('PASS',s)};
// Reproduce a confirmed old-code failure path without claiming it caused the user's session.
if(fs.existsSync('/tmp/old-hardware-diagnostics.js')){
 const x=setup(fs.readFileSync('/tmp/old-hardware-diagnostics.js','utf8'));x.feed(0,0);x.click('capturePotMin');x.feed(1545,1546);x.click('capturePotMax');x.c.HardwareDiagnostics.reset();x.click('applyPotCalibration');assert.match(x.el('calibrationStatus').textContent,/先分别记录/);pass('复现旧版：已记录两端后重连会丢失临时端点，应用失败');
}
{
 const x=setup();x.feed(0,0);x.click('capturePotMin');x.feed(1545,1546);x.click('capturePotMax');x.c.HardwareDiagnostics.reset();x.click('applyPotCalibration');assert.match(x.el('calibrationProfile').textContent,/速度 0→1545；音量 0→1546/);assert.match(x.el('calibrationStatus').textContent,/校准已应用/);pass('新版重新连接后保留界面四个端点，仍可成功应用');
}
{
 const x=setup();x.feed(1545,1546);x.click('capturePotMax');x.feed(0,0);x.click('capturePotMin');x.click('applyPotCalibration');assert.match(x.el('calibrationProfile').textContent,/0→1545/);pass('先记最高或先记最低都可应用，不互相清空');
}
{
 const x=setup();x.feed(1544,1548);x.click('useMeasuredEndpoints');assert.match(x.el('calibrationStatus').textContent,/已应用/);assert.deepEqual(x.calls,[['tempo',180],['volume',100]]);assert.equal(x.c.HardwareDiagnostics.mapValue('tempo',0,99),40);assert.equal(x.c.HardwareDiagnostics.mapValue('tempo',1545,93),180);assert.equal(x.c.HardwareDiagnostics.mapValue('volume',1546,38),100);assert.equal(x.c.HardwareDiagnostics.mapValue('volume',0,38),0);pass('一键实测端点0/1545、0/1546立即映射完整速度和音量范围');
 const y=setup(source,x.store);assert.equal(y.el('tempoMaxRaw').value,'1545');assert.equal(y.el('volumeMaxRaw').value,'1546');assert.match(y.el('calibrationProfile').textContent,/已校准/);pass('保存后刷新恢复四个端点和生效状态');
}
{
 const x=setup();x.el('freezePots').checked=true;x.feed(1545,1546);x.click('useMeasuredEndpoints');assert.deepEqual(x.calls,[]);assert.match(x.el('calibrationStatus').textContent,/仍锁定/);assert.equal(x.c.HardwareDiagnostics.mapValue('tempo',1545,93),180);pass('锁定时仍应用校准，明确提示解锁，且不偷偷调音乐参数');
}
{
 const x=setup(source,new Map(),true);x.click('useMeasuredEndpoints');assert.match(x.el('calibrationStatus').textContent,/本页应用.*无法保存/);assert.match(x.el('calibrationProfile').textContent,/已校准/);assert.equal(x.c.HardwareDiagnostics.mapValue('tempo',1545,93),180);pass('存储不可用时仍在本页生效并显示原因');
}
{
 const x=setup();x.click('applyPotCalibration');assert.match(x.el('calibrationStatus').textContent,/校准未应用/);x.el('tempoMinRaw').value='0';x.el('tempoMaxRaw').value='1545.5';x.el('volumeMinRaw').value='0';x.el('volumeMaxRaw').value='1546';x.click('applyPotCalibration');assert.match(x.el('calibrationStatus').textContent,/整数/);assert.deepEqual(x.calls,[]);pass('空值和无效输入直接显示失败原因，不静默失败');
}
fs.writeFileSync(path.join(__dirname,'../verification/calibration-apply-results.json'),JSON.stringify({passed:true,level:'Node模拟DOM和存储，未实板或浏览器验证',checks},null,2));
