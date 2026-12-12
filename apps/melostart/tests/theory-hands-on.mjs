import {theoryPractice} from '../src/theory-practice.ts';
import {startTestApp} from './app-harness.mjs';import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {writeFile} from 'node:fs/promises';
const app=await startTestApp(),require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core'),browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try{const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{window.openingSpeech=[];window.WebSocket=class{readyState=1;constructor(){setTimeout(()=>this.onopen?.(),10);}send(raw){const e=JSON.parse(raw);if(e.type==='start')setTimeout(()=>this.onmessage?.({data:JSON.stringify({type:'session.created'})}),10);if(e.type==='speak'){window.openingSpeech.push(e.text);setTimeout(()=>{this.onmessage?.({data:JSON.stringify({type:'response.output_text.done',text:e.text})});this.onmessage?.({data:JSON.stringify({type:'response.done'})});},20);}if(e.type==='mute'&&e.value)setTimeout(()=>this.onmessage?.({data:JSON.stringify({type:'conversation.item.input_audio_transcription.completed',text:'第一次使用'})}),10);}close(){this.readyState=3;this.onclose?.();}};});await page.route('**/api/status',async r=>{const res=await r.fetch();await r.fulfill({json:{...await res.json(),configured:true,wsPort:9999}});});await page.goto(app.url);await page.waitForFunction(()=>window.MeloStart);await page.evaluate(()=>{MeloStart.opening.close();document.getElementById('voiceOpening')?.remove();});





const chapters=(process.argv[2]??'2,3,4,5,6,7,8').split(',').map(Number),grades=[];
const cmd=t=>page.evaluate(t=>MeloStart.command(t),t);
const idle=()=>page.waitForFunction(()=>!MeloStart.inspect().chapterBusy&&!MeloStart.inspect().theoryBusy&&!MeloStart.inspect().playActionBusy);
const button=control=>page.evaluate(control=>{for(const pressed of [true,false])MeloStart.hardware.decoder.receive(JSON.stringify({type:'button',control,pressed}));},control);
const double=async()=>{await idle();await page.waitForTimeout(720);await button('play');await page.waitForTimeout(80);await button('play');await page.waitForTimeout(200);await idle();};
const attempt=()=>page.evaluate(()=>MeloStart.assistant.hooks.context().theoryUnit.rhythmPractice.lastAttempt);
const original=await page.evaluate(()=>structuredClone(MeloStart.project));
await page.evaluate(()=>MeloStart.hardware.decoder.receive(JSON.stringify({type:'melody-state',bits:'0'.repeat(14)})));
for(const number of chapters){const chapter='T'+String(number).padStart(2,'0');await cmd('/lesson '+chapter);await double();
 for(let unit=0;unit<4;unit++){
  assert.equal(await page.evaluate(()=>MeloStart.lessons.current.source.taskId),chapter+'.unit.'+(unit+1));
  if(unit===0){await cmd('重听示范');await page.waitForFunction(()=>MeloStart.lessons.current.observations.some(o=>o.message==='theory-heard:0:b')&&MeloStart.state.transport==='stopped',null,{timeout:25000});}
  await cmd('跳过');await idle();
  const tasks=theoryPractice[chapter][unit];
  for(let trial=0;trial<tasks.length;trial++){
   const task=tasks[trial];
   await page.evaluate(task=>{for(const [id,number,value] of [['tonic',3,String(task.requires?.tonic??0)],['scale',4,task.requires?.scaleId??'major']]){const el=document.getElementById(id),target=[...el.options].findIndex(o=>o.value===value),delta=target-el.selectedIndex;if(delta)MeloStart.hardware.decoder.receive(JSON.stringify({type:'encoder',number,delta}));}if(task.matrix)MeloStart.hardware.decoder.receive(JSON.stringify({type:'matrix',bits:task.matrix}));},task);await idle();await page.waitForTimeout(550);
   if(task.matrix){await button('manual');await idle();}
   await button('record');
   try{await page.waitForFunction(()=>!!MeloStart.inspect().rhythmPractice,null,{timeout:8000});}catch(e){console.log('START DEBUG',chapter,unit,trial,await page.evaluate(()=>({hint:document.querySelector('#taskHint').textContent,ctx:MeloStart.assistant.hooks.context().theoryUnit,settings:MeloStart.settings})));throw e;}
   const receipt=await page.evaluate(async()=>{const m=MeloStart,run=m.inspect().rhythmPractice,seconds=60/run.task.bpm,held=new Set(),metroStart=m.audio.metronomeLog.length;
    const analyser=m.audio.context.createAnalyser();m.audio.master.connect(analyser);const wave=new Float32Array(analyser.fftSize);let peak=0;const sampling=setInterval(()=>{analyser.getFloatTimeDomainData(wave);for(const v of wave)peak=Math.max(peak,Math.abs(v));},20);
    const send=(n,pressed)=>{if(n.kind==='chord'){if(pressed)m.hardware.decoder.receive(JSON.stringify({type:'chord',number:n.key+1,pressed:true}));return;}if(pressed)held.add(n.key);else held.delete(n.key);m.hardware.decoder.receive(JSON.stringify({type:'melody-state',bits:Array.from({length:14},(_,i)=>held.has(i)?'1':'0').join('')}));};
    const delay=(when,fn)=>new Promise(resolve=>setTimeout(()=>{fn();resolve();},Math.max(0,(when-m.audio.clock())*1000)));
    await Promise.all(run.task.targets.flatMap(n=>[delay(run.base+n.beat*seconds,()=>send(n,true)),delay(Math.min(run.end-.01,run.base+(n.beat+(n.duration??.15))*seconds),()=>send(n,false))]));
    await new Promise(resolve=>setTimeout(resolve,Math.max(0,(run.end-m.audio.clock())*1000)+150));clearInterval(sampling);m.audio.master.disconnect(analyser);return {peak,ticks:m.audio.metronomeLog.length-metroStart,inputs:run.inputs.length};
   });
   await page.waitForFunction(()=>!MeloStart.inspect().rhythmPractice&&!MeloStart.inspect().theoryBusy,null,{timeout:15000});await idle();const result=await attempt();assert.equal(result?.state,'completed',JSON.stringify(result));assert.equal(result.correct,true,JSON.stringify(result));assert.ok(result.score>=95,JSON.stringify(result));assert.equal(result.inputs.length,task.targets.length);assert.ok(receipt.peak>0);assert.ok(receipt.ticks>0);if(task.matrix)assert.equal(result.matrix,task.matrix);grades.push({chapter,unit:unit+1,trial:trial+1,score:result.score,...receipt});console.log('PASS',chapter,unit+1,trial+1,result.score);
   if(trial+1<tasks.length)await double();
  }
  assert.equal(await page.evaluate(()=>MeloStart.assistant.hooks.context().theoryUnit.round),3);
  await page.waitForTimeout(720);await button('play');await page.waitForFunction(()=>MeloStart.state.transport==='playing');await page.waitForFunction(()=>MeloStart.state.transport==='stopped',null,{timeout:15000});
  await double();if(number<8||unit<3)await page.waitForFunction(({chapter,unit})=>MeloStart.lessons.current?.source.taskId!==chapter+'.unit.'+(unit+1),{chapter,unit});
 }
}
assert.deepEqual(await page.evaluate(id=>MeloStart.storage.request('/api/v3/projects/'+id),original.id),original);assert.deepEqual(errors,[]);
await writeFile('tests/evidence/version-3.8/theory-hands-on-'+chapters.join('-')+'.json',JSON.stringify({passed:true,grades,cases:['AB once per chapter','every practical trial','hardware piano chord encoder matrix protocol','real count-in and metronome','real audio amplitude','specific graded inputs','own replay each unit','physical double next unit and chapter','original project untouched'],hardware:'protocol simulation; physical board pending',voice:'mock speech transport; actual ASR and human listening pending'},null,2));
}finally{await browser.close();app.close();}
