import {test} from 'node:test';
import assert from 'node:assert/strict';
import {VoiceControls,spokenTeachingMode} from '../static/voice-controls.mjs';
import {DoubaoVoice} from '../static/doubao.mjs';
function setup(){const levels={voice:45,piano:85},modes=[],writes=[];const c=new VoiceControls({getLevels:()=>({...levels}),setLevel:(target,value)=>{writes.push({target,value});levels[target]=value;},modeChanged:mode=>modes.push(mode)});return {c,levels,modes,writes};}
test('ordinary playing is the default and teaching can be toggled without ending conversation',()=>{
 const {c,modes}=setup();const press={event:{type:'note.on',source:'COM8'},active:true};
 assert.equal(c.shouldAnnounce(press),false);assert.equal(c.snapshot().teachingMode,false);
 assert.equal(c.setTeachingMode({enabled:true}).teachingMode,true);assert.equal(c.shouldAnnounce(press),true);
 for(const change of [{active:false},{manualMuted:true},{musicMuted:true},{recording:true},{playing:true},{event:{type:'note.on',source:'test'}}])assert.equal(c.shouldAnnounce({...press,...change}),false);
 assert.equal(c.setTeachingMode({enabled:false}).teachingMode,false);assert.equal(c.shouldAnnounce(press),false);assert.deepEqual(modes,[true,false]);
});
test('ambiguous volume never changes either channel, and clarification retains operation and value',()=>{
 const {c,levels,writes}=setup();let result=c.adjustVolume({target:'unspecified',operation:'decrease'},100);
 assert.equal(result.needsClarification,true);assert.equal(result.changed,false);assert.deepEqual(levels,{voice:45,piano:85});assert.equal(writes.length,0);
 result=c.resolveVolumeTarget({target:'voice'},200);assert.equal(result.level,35);assert.deepEqual(levels,{voice:35,piano:85});assert.equal(c.snapshot().pendingVolume,null);
 c.adjustVolume({target:'unspecified',operation:'set',level:60},300);result=c.resolveVolumeTarget({target:'piano'},400);
 assert.equal(result.level,60);assert.deepEqual(levels,{voice:35,piano:60});
});
test('explicit volume changes affect only the named output and clamp incremental changes',()=>{
 const {c,levels}=setup();assert.equal(c.adjustVolume({target:'piano',operation:'increase'}).level,95);
 assert.equal(c.adjustVolume({target:'piano',operation:'increase'}).level,100);
 assert.equal(c.adjustVolume({target:'voice',operation:'set',level:0}).level,0);
 assert.equal(c.adjustVolume({target:'voice',operation:'decrease'}).level,0);assert.equal(levels.piano,100);
 assert.throws(()=>c.adjustVolume({target:'voice',operation:'set',level:101}));
 assert.throws(()=>c.adjustVolume({target:'voice',operation:'increase',amount:true}));
 assert.throws(()=>c.setTeachingMode({enabled:'false'}));
});
test('expired or missing clarification cannot apply an obsolete volume request',()=>{
 const {c,levels}=setup();assert.equal(c.resolveVolumeTarget({target:'voice'},0).ok,false);
 c.adjustVolume({target:'unspecified',operation:'increase'},1);
 assert.equal(c.resolveVolumeTarget({target:'piano'},120002).ok,false);assert.deepEqual(levels,{voice:45,piano:85});
});
test('turning teaching off drops queued key audio while allowing the AI spoken confirmation',()=>{
 globalThis.document={getElementById:()=>({textContent:'',disabled:false})};
 const transcript={textContent:''},sent=[];let played=0;
 const v=new DoubaoVoice({chat:()=>transcript,context:()=>({})});v.active=true;v.send=e=>sent.push(e);v.playPCM=()=>played++;
 v.announceKey({key:7,revision:42});v.keys.started({id:'42',note:'C4',midi:60});v.cancelKeyAnnouncements();
 assert.equal(v.keys.current,null);assert.equal(v.suppress,false);assert.ok(sent.some(e=>e.type==='interrupt'));
 v.handle({type:'response.output_audio.delta',bridge_key_id:'42',delta:'stale'});assert.equal(played,0);
 v.handle({type:'response.output_text.delta',text:'教学模式已关闭。'});assert.equal(transcript.textContent,'教学模式已关闭。');
});

test('a model guessed target cannot bypass the spoken volume clarification',()=>{
 let speech='豆包，帮我把音量调大一点';const levels={voice:45,piano:85};
 const c=new VoiceControls({getUtterance:()=>speech,getLevels:()=>({...levels}),setLevel:(target,value)=>levels[target]=value,modeChanged(){}});
 assert.equal(c.adjustVolume({target:'voice',operation:'increase'}).needsClarification,true);assert.deepEqual(levels,{voice:45,piano:85});
 assert.equal(c.resolveVolumeTarget({target:'voice'}).needsClarification,true);
 speech='琴键的';assert.equal(c.resolveVolumeTarget({target:'piano'}).level,95);assert.equal(levels.voice,45);
 speech='你小声一点';assert.equal(c.adjustVolume({target:'voice',operation:'decrease'}).level,35);
});

test('direct spoken mode commands are reliable without confusing explanations or negation',()=>{
 for(const text of ['开启教学模式。','豆包，请帮我打开教学模式吧。','进入教学模式','请关闭一下教学模式','退出教学模式'])assert.equal(spokenTeachingMode(text),!/关闭|退出/.test(text));
 for(const text of ['什么是教学模式','不要开启教学模式','不进入教学模式会怎样','别关闭教学模式','如果开启教学模式呢','他说开启教学模式'])assert.equal(spokenTeachingMode(text),null);
});

test('natural requests for the next pressed note also enter teaching, and stopping narration exits',()=>{
 for(const text of ['我待会按一个键，你告诉我这是什么音。','我按一个键，你告诉我我按的是啥。','我先点击一个键，你来告诉我它发的是什么音好吗'])assert.equal(spokenTeachingMode(text),true,text);
 for(const text of ['不要报音名了','不用告诉我按的是什么了','我要自己弹琴'])assert.equal(spokenTeachingMode(text),false,text);
 assert.equal(spokenTeachingMode('如果我按一个键，你告诉我这是什么音，会怎么样'),null);
});
