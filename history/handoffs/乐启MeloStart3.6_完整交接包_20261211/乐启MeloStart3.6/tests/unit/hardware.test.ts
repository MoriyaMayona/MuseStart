import {test} from 'node:test';import assert from 'node:assert/strict';
import {HardwareDecoder} from '../../src/hardware.ts';
test('all fourteen physical keys preserve order and release without heartbeat repeats',()=>{
 const events:any[]=[];const d=new HardwareDecoder({piano:(i,p)=>events.push([i,p]),matrix:()=>{},chord:()=>{},status:()=>{},fault:()=>{}});
 d.receive(JSON.stringify({type:'melody-state',bits:'0'.repeat(14)}));
 for(let i=0;i<14;i++){const bits='0'.repeat(i)+'1'+'0'.repeat(13-i);d.receive(JSON.stringify({type:'melody-state',bits}));d.receive(JSON.stringify({type:'melody-state',bits}));d.receive(JSON.stringify({type:'melody-state',bits:'0'.repeat(14)}));}
 assert.deepEqual(events,Array.from({length:14},(_,i)=>[[i,true],[i,false]]).flat());
});
test('modern matrix is not reversed; legacy D32 is reversed exactly once',()=>{
 const events:string[]=[];const d=new HardwareDecoder({piano:()=>{},matrix:b=>events.push(b),chord:()=>{},status:()=>{},fault:()=>{}});
 const b='10000000'+'0'.repeat(24);d.receive(JSON.stringify({type:'matrix',bits:b}));d.receive('D32,'+b);
 assert.equal(events[0],b);assert.equal(events[1],'00000001'+'0'.repeat(24));
});

test('function buttons validate and deduplicate both edges, reset permits reconnect',()=>{
 const events:any[]=[];const d=new HardwareDecoder({piano:()=>{},matrix:()=>{},chord:()=>{},status:()=>{},fault:()=>{},button:(c,p)=>events.push([c,p])});
 const send=(control:string,pressed:any)=>d.receive(JSON.stringify({type:'button',control,pressed}));
 send('assistant',true);send('assistant',true);send('assistant',false);send('assistant',false);
 send('unknown',true);send('play',1);send('play',true);send('play',false);send('play',true);send('play',false);
 assert.deepEqual(events,[['assistant',true],['assistant',false],['play',true],['play',false],['play',true],['play',false]]);
 send('assistant',true);d.reset();send('assistant',true);assert.equal(events.length,8);
});
