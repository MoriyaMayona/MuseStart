import {startTestApp} from './app-harness.mjs';import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {writeFile} from 'node:fs/promises';
const app=await startTestApp(),require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core'),browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try{const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{window.openingSpeech=[];window.WebSocket=class{readyState=1;constructor(){setTimeout(()=>this.onopen?.(),10);}send(raw){const e=JSON.parse(raw);if(e.type==='start')setTimeout(()=>this.onmessage?.({data:JSON.stringify({type:'session.created'})}),10);if(e.type==='speak'){window.openingSpeech.push(e.text);setTimeout(()=>{this.onmessage?.({data:JSON.stringify({type:'response.output_text.done',text:e.text})});this.onmessage?.({data:JSON.stringify({type:'response.done'})});},20);}if(e.type==='mute'&&e.value)setTimeout(()=>this.onmessage?.({data:JSON.stringify({type:'conversation.item.input_audio_transcription.completed',text:'第一次使用'})}),10);}close(){this.readyState=3;this.onclose?.();}};});await page.route('**/api/status',async r=>{const res=await r.fetch();await r.fulfill({json:{...await res.json(),configured:true,wsPort:9999}});});await page.goto(app.url);await page.waitForFunction(()=>window.MeloStart);await page.evaluate(()=>{MeloStart.opening.close();document.getElementById('voiceOpening')?.remove();});




const cmd=t=>page.evaluate(t=>MeloStart.command(t),t);
const idle=()=>page.waitForFunction(()=>!MeloStart.inspect().chapterBusy&&!MeloStart.inspect().theoryBusy&&!MeloStart.inspect().playActionBusy);
const double=async()=>{await idle();await page.waitForTimeout(700);await page.locator('#consolePlay').dblclick({delay:60});await idle();};
const button=async control=>{await page.evaluate(control=>{for(const pressed of [true,false])MeloStart.hardware.decoder.receive(JSON.stringify({type:'button',control,pressed}));},control);};
const attempt=()=>page.evaluate(()=>MeloStart.assistant.hooks.context().theoryUnit.rhythmPractice.lastAttempt);
const original=await page.evaluate(()=>structuredClone(MeloStart.project));await cmd('/lesson T01');await double();await page.waitForFunction(()=>MeloStart.lessons.current?.source.taskId==='T01.unit.1');
await page.evaluate(()=>MeloStart.hardware.decoder.receive(JSON.stringify({type:'melody-state',bits:'0'.repeat(14)})));
await cmd('重听示范');await page.waitForFunction(()=>MeloStart.lessons.current.observations.some(o=>o.message==='theory-heard:0:b')&&MeloStart.state.transport==='stopped',null,{timeout:20000});await cmd('第二段');await double();assert.equal(await page.evaluate(()=>MeloStart.assistant.hooks.context().theoryUnit.round),2);
assert.equal(await page.evaluate(()=>MeloStart.assistant.hooks.context().theoryUnit.pendingSelection),null);await cmd('保留第一段');assert.equal(await page.evaluate(()=>MeloStart.project.id),original.id);await page.waitForTimeout(700);
// A silent attempt must not unlock the next practical trial.
await button('record');await page.waitForFunction(()=>!!MeloStart.inspect().rhythmPractice);await page.waitForFunction(()=>!MeloStart.inspect().rhythmPractice&&!MeloStart.inspect().theoryBusy,null,{timeout:18000});assert.equal((await attempt()).inputs.length,0);await double();assert.equal(await page.evaluate(()=>MeloStart.inspect().rhythmPractice),null);assert.equal(await page.evaluate(()=>MeloStart.assistant.hooks.context().theoryUnit.rhythmPractice.trial),0);
// Cancel during announcement: no delayed count-in is allowed.
await button('record');await page.waitForFunction(()=>MeloStart.inspect().rhythmPending);await button('record');await page.waitForTimeout(1500);assert.equal(await page.evaluate(()=>MeloStart.inspect().rhythmPractice),null);assert.equal(await page.evaluate(()=>MeloStart.inspect().rhythmPending),false);
const grades=[];
for(let unit=0;unit<4;unit++){
 if(unit>0){assert.equal(await page.evaluate(()=>MeloStart.lessons.current.source.taskId),'T01.unit.'+(unit+1));await cmd('跳过');}
 const count=unit<2?2:1;
 for(let trial=0;trial<count;trial++){
  await button('record');await page.waitForFunction(()=>!!MeloStart.inspect().rhythmPractice);
  const receipt=await page.evaluate(async()=>{const m=MeloStart,run=m.inspect().rhythmPractice,seconds=60/run.task.bpm,metroStart=m.audio.metronomeLog.length;
   const analyser=m.audio.context.createAnalyser();m.audio.master.connect(analyser);const wave=new Float32Array(analyser.fftSize);let peak=0;const sampling=setInterval(()=>{analyser.getFloatTimeDomainData(wave);for(const v of wave)peak=Math.max(peak,Math.abs(v));},20);
   const send=(key,pressed)=>{let bits='0'.repeat(14);if(pressed)bits=bits.slice(0,key)+'1'+bits.slice(key+1);m.hardware.decoder.receive(JSON.stringify({type:'melody-state',bits}));};
   await Promise.all(run.task.targets.flatMap(n=>{const start=run.base+n.beat*seconds,stop=Math.min(run.end-.01,start+(n.duration??.15)*seconds);return [new Promise(resolve=>setTimeout(()=>{send(7,true);resolve();},Math.max(0,(start-m.audio.clock())*1000))),new Promise(resolve=>setTimeout(()=>{send(7,false);resolve();},Math.max(0,(stop-m.audio.clock())*1000)))];}));
   await new Promise(resolve=>setTimeout(resolve,Math.max(0,(run.end-m.audio.clock())*1000)+120));clearInterval(sampling);m.audio.master.disconnect(analyser);return {peak,metronomeTicks:m.audio.metronomeLog.length-metroStart};
  });
  await page.waitForFunction(()=>!MeloStart.inspect().rhythmPractice&&!MeloStart.inspect().theoryBusy,null,{timeout:15000});await idle();const result=await attempt();if(result?.state!=='completed')console.log('GRADE DEBUG',unit,trial,result,await page.evaluate(()=>({inspect:MeloStart.inspect(),lesson:MeloStart.lessons.current,history:MeloStart.guide.history,hint:document.querySelector('#taskHint').textContent,observations:MeloStart.lessons.current.observations})));assert.equal(result.state,'completed');assert.equal(result.correct,true,JSON.stringify(result));assert.ok(result.score>=95);assert.ok(receipt.peak>0);assert.ok(receipt.metronomeTicks>0);console.log('PASS scored trial',unit+1,trial+1,result.score);grades.push({unit:unit+1,trial:trial+1,score:result.score,peak:receipt.peak,ticks:receipt.metronomeTicks});
  if(trial+1<count){await double();assert.equal(await page.evaluate(()=>MeloStart.assistant.hooks.context().theoryUnit.rhythmPractice.trial),trial+1);}
 }
 assert.equal(await page.evaluate(()=>MeloStart.assistant.hooks.context().theoryUnit.round),3);await double();
}
await page.waitForFunction(()=>MeloStart.lessons.chapter.id==='T02');assert.equal(grades.length,6);
await page.reload();await page.waitForFunction(()=>window.MeloStart?.opening);await page.evaluate(()=>{MeloStart.opening.close();document.getElementById('voiceOpening')?.remove();});await cmd('/lesson T01');await double();await cmd('第四小节');await double();const reloaded=await attempt();assert.equal(reloaded.inputs.length,3);assert.equal(reloaded.correct,true);await page.waitForTimeout(700);await page.locator('#consolePlay').click();await page.waitForFunction(()=>MeloStart.audio.queue.length===3&&MeloStart.state.transport==='playing');await cmd('/stop');

const speech=await page.evaluate(()=>window.openingSpeech.join(''));assert.doesNotMatch(speech,/轻点|脚步|第一段也叫|第二段也叫|整体变高|提高八度|将采用|生成独立教学改编草图/);
assert.deepEqual(await page.evaluate(id=>MeloStart.storage.request('/api/v3/projects/'+id),original.id),original);assert.deepEqual(errors,[]);
await writeFile('tests/evidence/version-4.0/theory-rhythm-journey.json',JSON.stringify({passed:true,grades,cases:['first chapter AB once','no saved clips','silent attempt not completed','R cancels announcement without delayed start','six metronome tasks through hardware decoder','onset and release timing','nonzero audio','next trials and chapter transition','original project untouched','no opaque prompt wording'],hardware:'protocol simulation, actual board pending',voice:'mock speech transport, human listening pending'},null,2));console.log('PASS first theory chapter: six scored physical-input protocol tasks, metronome audio, no-input guard and cancellation');
}finally{await browser.close();app.close();}
