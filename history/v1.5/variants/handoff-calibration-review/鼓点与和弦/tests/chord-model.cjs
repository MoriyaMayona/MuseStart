const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),source='D:/学习资料/大二上/交互设计/和弦工作台_交接包_2026-11-23/网页/index.html';
const html=fs.readFileSync(source,'utf8'),js=html.match(/<script>([\s\S]*?)<\/script>/)[1],els={};
function el(id){return els[id]??={value:({mode:'大调',extension:'3',tonic:'0',customRoot:'0',customType:'大三和弦',customBass:'auto',bpm:'90',meter:'4/4'})[id]??'',add(){},append(){},setAttribute(){},classList:{toggle(){},remove(){},add(){}}}}
const original={document:{getElementById:el,createElement:()=>el('x'+Math.random()),querySelector:el,querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},Option:function(){},setTimeout(){},console};vm.createContext(original);vm.runInContext(js,original);
const current={window:{},DM:{grooves:{STYLES:['pop','rock','blues','rnb','reggae','hiphop','classical','funk','jazz','bossa'].map(id=>({id}))}}};vm.createContext(current);vm.runInContext(fs.readFileSync(path.join(root,'js/chord-rules.js'),'utf8'),current);vm.runInContext(fs.readFileSync(path.join(root,'js/chord-data.js'),'utf8'),current);const R=current.window.ChordRules;
const norm=o=>JSON.parse(JSON.stringify(o));let combinations=0,harmonies=0,keys=0;
for(let tonic=0;tonic<12;tonic++)for(const scale of Object.keys(R.modes))for(const extension of [3,4]){
 const s={tonic,scale,extension,style:'pop',customRoot:0,customType:'大三和弦',customBass:'auto'};original.document.getElementById('tonic').value=String(tonic);el('mode').value=scale;el('extension').value=String(extension);vm.runInContext('style=0;render()',original);
 assert.equal(R.signature(s).split(' ｜ ')[1],el('keySignature').textContent.split(' ｜ ')[1]);const expected=vm.runInContext('chords',original);for(let i=0;i<7;i++){const a=norm(R.harmony(s,i)),b=norm(expected[i]);for(const k of ['root','intervals','bass','name'])assert.deepEqual(a[k],b[k],`${scale} ${tonic} ${extension} degree${i} ${k}`);harmonies++}
 for(let i=0;i<14;i++){assert.equal(R.pianoMidi(s,i),vm.runInContext(`pianoMidi(${i})`,original));keys++}
}
// Independent original rhythm emitter: compare every note, timestamp, duration and velocity.
el('tonic').value='0';el('mode').value='大调';el('extension').value='3';vm.runInContext('style=0;render();active=0;ctx={currentTime:0};let captured=[];sound=(...args)=>captured.push(args)',original);
for(const [styleIndex,style] of current.DM.grooves.STYLES.entries())for(const meter of ['2/4','3/4','4/4','5/4','6/4','6/8','9/8','12/8']){
 el('meter').value=meter;el('bpm').value='90';const [n,d]=meter.split('/').map(Number),pulses=d===8?n/3:n,s={tonic:0,scale:'大调',extension:3,style:style.id,meter,bpm:90,customRoot:0,customType:'大三和弦',customBass:'auto'};
 vm.runInContext(`style=${styleIndex};active=-1;render();active=0;hipCarry=false;captured=[];for(let q=0;q<${pulses*2};q++)tick(q,q/3)`,original);let ev=[];R.reset();for(let q=0;q<pulses*2;q++)R.emit(s,R.harmony(s,0),q,q/3,(...args)=>ev.push(args));assert.deepEqual(norm(ev),norm(vm.runInContext('captured',original)),style.id+'/'+meter);assert.ok(ev.length);for(const e of ev){assert.ok(Number.isFinite(e[0])&&e[2]>0);if(meter!=='4/4')assert.ok(e[1]+e[2]<=pulses*2/3+1e-8)}combinations++;
}
for(const [customType,intervals]of Object.entries(R.qualities))for(let customRoot=0;customRoot<12;customRoot++)for(let inversion=0;inversion<intervals.length;inversion++){
 const s={style:'pop',tonic:0,scale:'大调',extension:3,customType,customRoot,customBass:'auto',customInversion:inversion};const c=R.harmony(s,7);assert.equal(c.bass,(customRoot+intervals[inversion])%12);assert.deepEqual(norm(c.intervals),norm(intervals));for(let bass=0;bass<12;bass++)assert.equal(R.harmony({...s,customBass:bass},7).bass,bass)
}
assert.deepEqual(norm(current.window.ChordData.lessons),norm(vm.runInContext('lessons',original)));
const report={passed:true,harmonies,scaleKeys:keys,styleMeterCombinations:combinations,midiExactSourceMatch:true,level:'代码与音符事件对照；未涉及扬声器听感'};fs.writeFileSync(path.join(root,'verification/chord-model-results.json'),JSON.stringify(report,null,2));console.log(report);



