import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNotes, correctEvents, spliceEvents, alignNotes, onsetGraceMs } from '../../src/model.ts';
const instrument={id:'piano',version:'1',sha256:'0'.repeat(64)};
const note=(id:string,position:number,duration:number,midi=60,sequence=1)=>({id,position,sequence,value:{kind:'note' as const,noteId:id,midi,duration,velocity:.65,instrument}});

test('slightly early first note is retained and its held duration closes after zero',()=>{
  const events=normalizeNotes([{id:'first',midi:60,start:-.08,end:.5,sequence:1}],0,2,120,120,instrument);
  assert.equal(events.length,1);assert.equal(events[0].position,0);
  assert.equal(events[0].value.duration,1);
});
test('notes before the grace window do not leak into the recording',()=>{
  assert.equal(normalizeNotes([{id:'practice',midi:60,start:-.2,end:.4,sequence:1}],0,2,120,120,instrument).length,0);
});
test('short first note released before zero still exists',()=>{
  const e=normalizeNotes([{id:'short',midi:60,start:-.04,end:-.01,sequence:1}],0,2,120,120,instrument);
  assert.equal(e.length,1);assert.ok(e[0].value.duration>0);
});
test('quantization preserves source and repeated same-grid notes',()=>{
  const source=[note('one',.03,.17,61,1),note('two',.04,.18,62,2)];
  const before=structuredClone(source);const result=correctEvents(source,.25,0,4);
  assert.deepEqual(source,before);assert.equal(result.events.length,2);
  assert.equal(result.events[0].position,0);assert.equal(result.events[1].position,0);
  assert.deepEqual(result.events.map(e=>e.value.kind==='note'?e.value.midi:0),[61,62]);
});
test('teaching correction changes matched wrong pitch without filling missing notes',()=>{
  const source=[note('one',.03,.7,61),note('three',2.04,.7,66)];
  const reference=[{start:0,duration:1,midi:60},{start:1,duration:1,midi:62},{start:2,duration:1,midi:67}];
  const result=correctEvents(source,.25,0,4,reference);
  assert.equal(result.events.length,2);assert.equal(result.changes.filter(e=>e.field==='midi').length,2);
  assert.equal(alignNotes(source,reference).size,2);
});
test('partial replacement splits crossing note and preserves outside notes',()=>{
  const result=spliceEvents([note('long',0,6),note('outside',7,1)], [note('new',2,.5)],2,4);
  const notes=result.filter(e=>e.value.kind==='note');
  assert.ok(notes.some(e=>e.position===0&&e.value.kind==='note'&&e.value.duration===2));
  assert.ok(notes.some(e=>e.position===4&&e.value.kind==='note'&&e.value.duration===2));
  assert.ok(notes.some(e=>e.id==='outside'&&e.position===7));
  assert.ok(!notes.some(e=>e.position===3));
});
test('early stop correction cannot extend audio beyond captured end',()=>{
  const result=correctEvents([note('last',1.1,.8)],.25,0,1.2);
  for(const e of result.events)if(e.value.kind==='note')assert.ok(e.position+e.value.duration<=1.2+1e-7);
});

test("onset tolerance remains valid integer milliseconds at every tempo",()=>{for(let bpm=40;bpm<=180;bpm++){const grace=onsetGraceMs(bpm);assert.ok(Number.isInteger(grace));assert.ok(grace<=120&&grace<=15000/bpm);}assert.equal(onsetGraceMs(180),83);});


test('eighth-note offbeats stay on their subdivision and large deviations are not forced early',()=>{
 const positions=[.43,.49,.5,.54,1.44,1.5,1.55,2.49,3.5];
 const source=positions.map((p,i)=>note('off'+i,p,.2,60+i,i));
 const result=correctEvents(source,.25,0,4);
 assert.deepEqual(result.events.map(e=>e.position),[.5,.5,.5,.5,1.5,1.5,1.5,2.5,3.5]);
 assert.equal(correctEvents([note('expressive',.36,.2)],.25,0,4).events[0].position,.36);
 assert.equal(correctEvents([note('late',.64,.2)],.25,0,4).events[0].position,.64);
 assert.deepEqual(source.map(e=>e.position),positions);
});
