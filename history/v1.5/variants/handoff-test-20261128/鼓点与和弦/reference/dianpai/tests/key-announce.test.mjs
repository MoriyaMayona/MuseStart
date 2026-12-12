import {test} from 'node:test';
import assert from 'node:assert/strict';
import {KeyAnnouncer} from '../static/key-announce.mjs';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
test('each physical press is voiced before its exact pitch and queued presses retain order',async()=>{
 const events=[];const a=new KeyAnnouncer({begin:x=>events.push('voice:'+x.key),audioDelay:()=>0,echo:async midi=>{events.push('pitch:'+midi);return ()=>{};}});
 a.enqueue({key:8,revision:1});a.enqueue({key:9,revision:2});assert.deepEqual(events,['voice:9']);
 a.started({id:'1',midi:62,note:'D4'});a.done({id:'1'});await wait(30);
 assert.deepEqual(events,['voice:9','pitch:62']);await wait(700);
 assert.deepEqual(events,['voice:9','pitch:62','voice:10']);a.cancel();
});
test('speech interruption cancels pending pitch and never plays a stale note',async()=>{
 let played=0;const a=new KeyAnnouncer({begin(){},audioDelay:()=>20,echo:async()=>{played++;},echoEnd(){}});
 a.enqueue({key:0,revision:7});a.started({id:'7',midi:48});a.done({id:'7'});a.cancel();await wait(40);
 assert.equal(played,0);assert.equal(a.current,null);assert.equal(a.queue.length,0);
});
test('duplicate and malformed events cannot replay a voice announcement',()=>{
 let count=0;const a=new KeyAnnouncer({begin(){count++;},echoEnd(){}});
 assert.equal(a.enqueue({key:7,revision:22}),true);assert.equal(a.enqueue({key:7,revision:22}),false);
 assert.equal(a.enqueue({key:'7',revision:23}),false);assert.equal(count,1);a.cancel();
});
