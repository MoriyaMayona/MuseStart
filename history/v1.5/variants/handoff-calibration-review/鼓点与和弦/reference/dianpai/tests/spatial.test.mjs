import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HardwareTutor,PHYSICAL_KEYS,physicalKey,resolveNote,routeBetween} from '../static/spatial.mjs';
const stamp=Date.now();
const down=(key,extra={})=>({type:'note.on',key:key-1,source:'COM8',device:'COM8',received:stamp/1000,...extra});
const up=key=>({...down(key),type:'note.off'});
test('physical keys match the owner confirmed layout, fixed pitches and final pin mapping',()=>{
 assert.equal(physicalKey(1).note,'C3');assert.equal(physicalKey(8).note,'C4');assert.equal(physicalKey(14).note,'B4');
 assert.deepEqual(PHYSICAL_KEYS.map(k=>k.gpio),[3,22,23,24,25,26,27,28,29,30,31,32,33,34]);
 assert.equal(physicalKey(11).row,1);assert.equal(physicalKey(12).row,2);assert.equal(physicalKey(12).fromRight,1);
 assert.ok(Math.abs(physicalKey(8).frequency-261.6256)<.001);
 assert.throws(()=>physicalKey(0));assert.throws(()=>physicalKey('8'));
});
test('all same row paths have the correct direction and count, including C3 to C4',()=>{
 for(const a of PHYSICAL_KEYS)for(const b of PHYSICAL_KEYS){const r=routeBetween(a.key,b.key);
  if(a.row===b.row){assert.equal(r.steps,Math.abs(a.fromRight-b.fromRight));assert.equal(r.direction,a.key===b.key?'stay':b.fromRight>a.fromRight?'left':'right');}
  else{assert.equal(r.steps,null);assert.match(r.text,/换排/);assert.match(r.text,/横向对齐距离尚未测量/);}
 }
 assert.equal(routeBetween(1,8).steps,7);assert.equal(routeBetween(8,1).direction,'right');
 assert.equal(routeBetween(11,12).direction,'toward_body');assert.equal(routeBetween(12,11).direction,'away_from_body');
});
test('ambiguous or absent notes never silently become a different pitch',()=>{
 assert.equal(resolveNote('C4').key,8);assert.equal(resolveNote('中央C').key,8);assert.equal(resolveNote('C三').key,1);
 assert.equal(resolveNote('B#3').key,8);assert.equal(resolveNote('E#3').key,4);
 for(const s of ['do','C','C#4','C5','','<script>','CC4'])assert.equal(resolveNote(s),null);
});
test('only real recent serial presses become anchors; release does not imply a hand remains there',()=>{
 const t=new HardwareTutor();t.status({COM8:{connected:true}});
 t.event(down(1,{source:'test'}),stamp);assert.equal(t.lastPress,null);
 t.event(down(1),stamp);assert.equal(t.locate('C4',false,stamp).route.steps,7);
 t.event(up(1),stamp);assert.match(t.locate('C4',false,stamp).text,/刚才按过/);assert.match(t.locate('C4',false,stamp).text,/如果手已经离开/);
 assert.equal(t.locate('C4',false,stamp+120001).anchor,null);
 t.event(down(2,{received:0}),stamp);assert.equal(t.lastPress.key,1);
 t.event({type:'hello',source:'COM8',device:'COM8',disconnected:true},stamp);
 assert.equal(t.lastPress,null);assert.equal(t.pressed.size,0);assert.equal(t.locate('C4',true,stamp).ok,false);
});
test('guided practice checks actual hardware, corrects a wrong press and confirms only the target',()=>{
 const t=new HardwareTutor();t.status({COM8:{connected:true}});t.event(down(1),stamp);t.event(up(1),stamp);
 assert.equal(t.locate('C4',true,stamp).ok,true);assert.equal(t.target.complete,false);
 const wrong=t.event(down(7),stamp);assert.match(wrong.text,/向左移动1个键/);assert.equal(t.target.complete,false);
 t.event(up(7),stamp);const correct=t.event(down(8),stamp);assert.match(correct.text,/找到了/);assert.equal(t.target.complete,true);
 assert.equal(t.event(down(8),stamp),null);t.event(down(9),stamp);assert.match(t.feedback,/同时按了多个/);
 t.stop();assert.equal(t.target,null);
});
test('sequential wiring verification requires all fourteen real keys and their releases',()=>{
 const t=new HardwareTutor();t.status({COM8:{connected:true}});assert.equal(t.startVerification().ok,true);
 for(let key=1;key<=14;key++){t.event(down(key),stamp);t.event(up(key),stamp);}
 assert.equal(t.verification.complete,true);assert.equal(t.verification.checked.length,14);
 assert.doesNotThrow(()=>t.event(down(1),stamp));
});
