import {test} from 'node:test';
import assert from 'node:assert/strict';
import {VoiceOpening} from '../../src/voice-opening.ts';
test('opening welcomes through voice, listens only after completion and closes microphone',async()=>{
 const spoken:string[]=[];let down=0,cancel=0;
 const voice={stream:null as unknown,speak:async(t:string)=>{spoken.push(t);},down:async()=>{down++;voice.stream={active:true};},cancel:()=>{cancel++;voice.stream=null;}};
 const opening=new VoiceOpening(voice,()=>{},async()=>{});await opening.start();assert.equal(down,0);assert.match(spoken[0],/乐启/);await opening.finished();assert.equal(down,1);assert.equal(opening.listening,true);opening.close();assert.equal(voice.stream,null);assert.ok(cancel>0);
});
test('experienced answer asks mode, ambiguous selection does not route, first use routes directly',async()=>{
 const spoken:string[]=[],routes:string[]=[];const voice={speak:async(t:string)=>spoken.push(t),cancel:()=>{}};
 const opening=new VoiceOpening(voice,()=>{},async(mode)=>{routes.push(mode);});opening.answer('不是第一次，已经用过');await new Promise(r=>setTimeout(r,550));assert.equal(opening.phase,'mode');assert.match(spoken.at(-1)!,/演奏教学/);opening.answer('乐理还是自由演奏');await new Promise(r=>setTimeout(r,550));assert.deepEqual(routes,[]);opening.answer('乐理教学');await new Promise(r=>setTimeout(r,550));assert.deepEqual(routes,[]);assert.match(spoken.at(-1)!,/好的.*乐理教学/);await opening.finished();assert.deepEqual(routes,['theoryLesson']);
 const first=new VoiceOpening(voice,()=>{},async(mode)=>{routes.push(mode);});first.answer('第一次使用');await new Promise(r=>setTimeout(r,550));await first.finished();assert.equal(routes.at(-1),'onboarding');assert.equal(first.active,false);
});
