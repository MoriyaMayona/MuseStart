import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState,transition} from '../../src/state.ts';
test('P cannot save or navigate while recording',()=>{
  const s={...initialState(),transport:'recording' as const};
  assert.equal(transition(s,{type:'P'}).state.transport,'recording');
  assert.equal(transition(s,{type:'R'}).effect,'sealAndAdopt');
});
test('assistant interrupts recording as draft before capture',()=>{
  const r=transition({...initialState(),transport:'recording'},{type:'assistantDown'});
  assert.equal(r.effect,'sealDraftThenCapture');assert.equal(r.state.transport,'finalizing');assert.ok(r.state.holding);
  assert.equal(transition(r.state,{type:'R'},true).effect,'releaseAssistantFirst');
});
test('navigation requires P and is invalidated by performance',()=>{
  const r=transition(initialState(),{type:'propose',mode:'theoryLesson',chapter:'T04'});
  assert.equal(r.state.mode,'free');assert.equal(transition(r.state,{type:'P'}).state.mode,'theoryLesson');
  assert.equal(transition(r.state,{type:'performed'}).state.pending,null);
});
test('repeated release does not submit twice',()=>{
  const held=transition(initialState(),{type:'assistantDown'}).state;
  const released=transition(held,{type:'assistantUp'});
  assert.equal(released.effect,'closeCaptureThenSubmit');assert.equal(transition(released.state,{type:'assistantUp'}).effect,'none');
});
