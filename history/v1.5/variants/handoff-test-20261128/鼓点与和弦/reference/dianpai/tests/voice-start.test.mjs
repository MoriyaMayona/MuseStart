import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DoubaoVoice} from '../static/doubao.mjs';
import {voiceStateSnapshot} from '../static/voice-state.mjs';
import {lessons} from '../static/lessons.mjs';
import {Engine} from '../static/core.mjs';

function environment() {
  const elements=new Map(), sent=[];
  let stopped=0, acquired=0, sockets=0;
  globalThis.document={getElementById(id){if(!elements.has(id))elements.set(id,{textContent:'',value:'',disabled:false});return elements.get(id);}};
  globalThis.fetch=async()=>({ok:true,json:async()=>({configured:true,voice:'test',speed:-10,token:'local-test',wsPort:1})});
  globalThis.location={hostname:'127.0.0.1'};
  globalThis.window={speechSynthesis:{cancel(){}}};
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:async()=>{
    acquired++;const track={stop(){stopped++;}};return {getTracks:()=>[track],getAudioTracks:()=>[track]};
  }}}});
  globalThis.AudioContext=class {
    audioWorklet={addModule:async()=>{}};destination={};
    createGain(){return {gain:{value:1,setTargetAtTime(){}},connect(){}};}
    async resume(){} async close(){} createMediaStreamSource(){return {connect(){},disconnect(){}};}
  };
  globalThis.AudioWorkletNode=class {port={};connect(){}disconnect(){}};
  globalThis.WebSocket=class {
    static OPEN=1;readyState=1;bufferedAmount=0;
    constructor(){sockets++;queueMicrotask(()=>this.onopen?.());}
    send(raw){const ev=JSON.parse(raw);sent.push(ev);
      if(ev.type==='start')queueMicrotask(()=>this.onmessage?.({data:JSON.stringify({type:'session.created'})}));
    }
    close(){this.readyState=3;}
  };
  return {sent,elements,metrics:()=>({stopped,acquired,sockets})};
}

test('real lesson objects start a session after removing executable checks from the wire state',async()=>{
  const env=environment(), engine=new Engine();
  const raw={project:engine.p,lesson:lessons[0],physical:engine.physical};
  assert.throws(()=>structuredClone(raw),{name:'DataCloneError'});
  const voice=new DoubaoVoice({prepare(){},context:()=>voiceStateSnapshot(raw)});
  await voice.start();
  assert.equal(voice.active,true);
  const start=env.sent.find(e=>e.type==='start');
  assert.equal(start.context.lesson.title,lessons[0].title);
  assert.equal(start.context.lesson.check,undefined);
  assert.equal(typeof lessons[0].check,'function');
  assert.equal(start.context.project.bars.length,6);
  voice.syncContext(true);
  assert.ok(env.sent.some(e=>e.type==='context'));
  voice.stop();
  assert.equal(env.metrics().stopped,1);
  assert.ok(env.sent.some(e=>e.type==='end'));
});

test('a broken context fails before microphone capture instead of waiting for a network timeout',async()=>{
  const env=environment();
  const voice=new DoubaoVoice({prepare(){},context(){throw new DOMException('function cannot be cloned','DataCloneError');}});
  await assert.rejects(()=>voice.start(),/点拍状态准备失败/);
  assert.deepEqual(env.metrics(),{stopped:0,acquired:0,sockets:0});
  assert.equal(voice.phase,'idle');
  assert.equal(env.elements.get('voice-start').disabled,false);
});
