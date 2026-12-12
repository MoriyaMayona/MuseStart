import assert from 'node:assert/strict';
import {test} from 'node:test';
import {PCMFramer, pcmBase64, decodePCM, eventText} from '../static/voice-codec.mjs';
import {DoubaoVoice} from '../static/doubao.mjs';
test('20ms framing preserves one second at common browser rates across render blocks', () => {
  for (const rate of [16000, 44100, 48000]) {
    const framer = new PCMFramer(rate), frames = [], samples = new Float32Array(rate).fill(.5);
    for (let at = 0; at < samples.length; at += 128) framer.push(samples.subarray(at, at+128), x => frames.push(x));
    assert.equal(frames.length, 50);
    for (const f of frames) {
      assert.equal(f.byteLength, 640);
      const output = decodePCM(pcmBase64(f));
      assert.equal(output.length, 320);
      assert.ok(output.every(x => Math.abs(x-.5) < .0001));
    }
  }
});
test('PCM clipping and signed little-endian decoding do not distort polarity', () => {
  const frames = [], framer = new PCMFramer(16000);
  framer.push(Float32Array.from({length:320}, (_,i) => i%2 ? 2 : -2), x => frames.push(x));
  const out = decodePCM(pcmBase64(frames[0]));
  assert.equal(out[0], -1); assert.ok(out[1] > .999);
  assert.throws(()=>decodePCM(btoa('x')));
});
test('speech onset stops queued audio; cancelled audio cannot return after a manual interrupt', () => {
  globalThis.document = {getElementById:()=>({textContent:''})};
  const v = new DoubaoVoice({onSpeech:()=>{},context:()=>({})});
  let stops=0; v.nodes.add({stop:()=>stops++});
  v.handle({type:'conversation.item.input_audio_transcription.started'});
  assert.equal(stops,1); assert.equal(v.nodes.size,0);
  v.interrupt(); let played=0; v.playPCM=()=>played++;
  v.handle({type:'response.output_audio.delta',delta:'old'});
  assert.equal(played,0);
  v.handle({type:'conversation.item.input_audio_transcription.started'});
  v.handle({type:'response.output_audio.delta',delta:'new'});
  assert.equal(played,1);
});
test('music mute cannot be released while the user has manually muted', () => {
  globalThis.document = {getElementById:()=>({textContent:''})};
  const v=new DoubaoVoice({}); v.active=true; const events=[];
  v.send=e=>events.push(e); const track={enabled:true}; v.stream={getAudioTracks:()=>[track]};
  v.holdForMusic(true); assert.equal(track.enabled,false);
  v.manualMuted=true; v.holdForMusic(false); assert.equal(track.enabled,false);
  v.toggleMute(); assert.equal(track.enabled,true);
  assert.deepEqual(events,[{type:'mute',value:true},{type:'mute',value:false}]);
});
test('provider textual variants remain usable for captions',()=>{
  assert.equal(eventText({content:'你好'}),'你好');
  assert.equal(eventText({results:[{text:'下一步'}]}),'下一步');
});

test('validated spatial tool arguments reach the local engine and return the actual calculated result',async()=>{
  const calls=[],sent=[];const v=new DoubaoVoice({tool:async(name,args)=>{calls.push({name,args});return {ok:true,text:'同一排向左移动7个键'};},context:()=>({hardware:{lastPress:{key:1,note:'C3'}}})});
  v.active=true;v.send=e=>sent.push(e);
  await v.runTools({batch_id:'spatial',items:[{call_id:'a',name:'locate_key',arguments:{note:'C4'}}]});
  assert.deepEqual(calls,[{name:'locate_key',args:{note:'C4'}}]);
  assert.equal(sent.find(e=>e.type==='tool_results').items[0].result.text,'同一排向左移动7个键');
});

test('recognized spoken commands change actual mode before the assistant context is updated',()=>{
 globalThis.document={getElementById:()=>({textContent:'',disabled:false})};
 let enabled=false;const sent=[];
 const v=new DoubaoVoice({chat:()=>({textContent:''}),onSpeech(){},onUtterance:text=>{if(text==='开启教学模式')enabled=true;},context:()=>({teachingMode:enabled})});
 v.active=true;v.send=event=>sent.push(event);
 v.handle({type:'conversation.item.input_audio_transcription.started'});
 v.handle({type:'conversation.item.input_audio_transcription.delta',text:'开启教学模式'});
 v.handle({type:'conversation.item.input_audio_transcription.completed',text:'开启教学模式'});
 assert.equal(enabled,true);assert.equal(sent.filter(e=>e.type==='context').at(-1).context.teachingMode,true);
});
