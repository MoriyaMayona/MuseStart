import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import vm from 'node:vm';
import {sourceGroove} from '../../src/groove.ts';import {compile} from '../../src/audio.ts';
const root=new URL('../../',import.meta.url),old=new URL('tests/fixtures/legacy-baseline/',root);
const context:any={console};context.window=context;vm.createContext(context);
for(const f of ['utils','synth-engine','kits','demo-loops','chord-rules','legacy-patterns','meter-groove'])vm.runInContext(readFileSync(new URL('public/legacy/'+f+'.js',root),'utf8'),context);
(globalThis as any).window=context;
const stableSource=readFileSync(new URL('public/stable-engine/js/app.js',root),'utf8');
vm.runInContext('const S={};'+stableSource.slice(stableSource.indexOf('function grooves('),stableSource.indexOf('function meter('))+"\nfunction pulses(m){const [n,d]=m.split('/').map(Number);return d===8?n/3:n;}this.referenceGroove=groove;",context);
test('migrated preset, kit, synthesis, chord-pattern and meter files are byte-identical to source',()=>{
 for(const name of ['demo-loops','kits','synth-engine','legacy-patterns','meter-groove'])assert.equal(readFileSync(new URL('public/legacy/'+name+'.js',root),'utf8'),readFileSync(new URL('js/'+name+'.js',old),'utf8'),name);
});
test('every preset in eight meters preserves all source event times, slots and velocities',()=>{
 let count=0;for(const style of context.DM.grooves.STYLES)for(let index=0;index<3;index++)for(const meter of ['2/4','3/4','4/4','5/4','6/4','6/8','9/8','12/8']){
  const source=context.DM.grooves.PATTERNS.filter((g:any)=>g.styleId===style.id)[index];
  const expected=context.referenceGroove({style:style.id,drum:index,meter,matrixEnabled:false}),actual=sourceGroove(style.id,index,meter);
  assert.equal(JSON.stringify(actual),JSON.stringify(expected),`${style.id}/${index}/${meter}`);count++;
 }assert.equal(count,240);
});
test('recorded preset playback uses complete multi-bar events, not overview bits',()=>{
 const source=sourceGroove('jazz',0,'4/4'),asset={id:'acoustic',version:'1',sha256:'0'.repeat(64)};
 const event:any={id:'config',position:0,sequence:0,value:{kind:'drumConfig',bits:'0'.repeat(32),enabled:true,kit:asset,preset:asset,sourceGroove:source}};
 const length=source.barTicks*source.bars/96,settings:any={bpm:90,meter:'4/4'};
 const rendered=compile([event],settings,length,'drums');assert.equal(rendered.length,source.events.length);
 assert.equal(JSON.stringify(rendered.map(e=>[e.beat,e.slot,e.velocity])),JSON.stringify(source.events.map(e=>[e.tick/96,e.slot,e.velocity/127])));
});

test('7/8 and 11/8 fill every style and three presets with bounded events',()=>{for(const style of context.DM.grooves.STYLES)for(let i=0;i<3;i++)for(const meter of ['7/8','11/8']){const g=sourceGroove(style.id,i,meter);assert.equal(g.barTicks,Number(meter.split('/')[0])*48);assert.ok(g.events.length);assert.ok(g.events.every(e=>e.tick>=0&&e.tick<g.barTicks*g.bars));}});
test('existing chord styles retain old-meter event output after odd-meter extension',()=>{const original:any={console,DM:{}};original.window=original;vm.createContext(original);vm.runInContext(readFileSync(new URL('public/legacy/demo-loops.js',root),'utf8'),original);vm.runInContext(readFileSync(new URL('tests/fixtures/legacy-baseline/v3.3/chord-rules.js',root),'utf8'),original);for(const meter of ['2/4','3/4','4/4','5/4','6/4','6/8','9/8','12/8'])for(const style of context.DM.grooves.STYLES){const s={bpm:90,meter,style:style.id},c={root:0,bass:0,intervals:[0,4,7]};const a:any[]=[],b:any[]=[];for(let half=0;half<24;half++){context.ChordRules.emit(s,c,half,0,(...x:any[])=>a.push(x));original.ChordRules.emit(s,c,half,0,(...x:any[])=>b.push(x));}assert.deepEqual(a,b);}});
