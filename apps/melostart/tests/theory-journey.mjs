import {startTestApp} from './app-harness.mjs';import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {writeFile} from 'node:fs/promises';
const app=await startTestApp(),require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core'),browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try{const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{window.openingSpeech=[];window.WebSocket=class{readyState=1;constructor(){setTimeout(()=>this.onopen?.(),10);}send(raw){const e=JSON.parse(raw);if(e.type==='start')setTimeout(()=>this.onmessage?.({data:JSON.stringify({type:'session.created'})}),10);if(e.type==='speak'){window.openingSpeech.push(e.text);setTimeout(()=>{this.onmessage?.({data:JSON.stringify({type:'response.output_text.done',text:e.text})});this.onmessage?.({data:JSON.stringify({type:'response.done'})});},20);}if(e.type==='mute'&&e.value)setTimeout(()=>this.onmessage?.({data:JSON.stringify({type:'conversation.item.input_audio_transcription.completed',text:'第一次使用'})}),10);}close(){this.readyState=3;this.onclose?.();}};});await page.route('**/api/status',async r=>{const res=await r.fetch();await r.fulfill({json:{...await res.json(),configured:true,wsPort:9999}});});await page.goto(app.url);await page.waitForFunction(()=>window.MeloStart);await page.evaluate(()=>{MeloStart.opening.close();document.getElementById('voiceOpening')?.remove();});




const say=async text=>{await page.evaluate(t=>MeloStart.voice.h.transcript(t),text);await page.waitForFunction(()=>!MeloStart.inspect().theoryBusy);};
const cmd=text=>page.evaluate(t=>MeloStart.command(t),text);
const double=async()=>{await page.waitForFunction(()=>!MeloStart.inspect().chapterBusy&&!MeloStart.inspect().theoryBusy&&!MeloStart.inspect().playActionBusy);await page.waitForTimeout(700);await page.locator('#consolePlay').dblclick({delay:60});await page.waitForFunction(()=>!MeloStart.inspect().chapterBusy&&!MeloStart.inspect().theoryBusy&&!MeloStart.inspect().playActionBusy);};
const snapshot=()=>page.evaluate(()=>({task:MeloStart.lessons.current?.source.taskId.split('.attempt.')[0],round:MeloStart.assistant.hooks.context().theoryUnit?.round,session:MeloStart.lessons.current?.id,observations:MeloStart.lessons.current?.observations,pending:MeloStart.assistant.hooks.context().theoryUnit?.pendingSelection}));
const original=await page.evaluate(()=>structuredClone(MeloStart.project));
await cmd('/mode theoryLesson');await say('进入第二章第四小节');await double();await page.waitForFunction(()=>MeloStart.lessons.current?.source.taskId==='T02.unit.4');
await double();assert.equal((await snapshot()).round,1); // no accidental skip before listening
await say('听第一段');await page.waitForFunction(()=>MeloStart.lessons.current.observations.some(o=>o.message==='theory-heard:0:a'),null,{timeout:18000});
await say('第二段');await page.waitForFunction(()=>MeloStart.guide.history.some(t=>t.includes('第一段已听完')));assert.equal((await snapshot()).observations.some(o=>o.message.startsWith('theory-answer:')),false);
await page.locator('#consolePlay').click();await page.waitForFunction(()=>MeloStart.audio.queue.length>0);await page.locator('#consolePlay').click();await page.waitForFunction(()=>MeloStart.guide.history.some(t=>t.includes('第二段还没完整听完')));
await page.locator('#consolePlay').click();await page.waitForFunction(()=>MeloStart.lessons.current.observations.some(o=>o.message==='theory-heard:0:b'),null,{timeout:18000});
assert.equal(await page.evaluate(()=>window.openingSpeech.filter(t=>t==='第一段。').length),1); // P only resumes missing B
await say('我选第二段');await page.waitForFunction(()=>MeloStart.lessons.current.observations.some(o=>o.message==='theory-answer:0:correct'));
await double();assert.equal((await snapshot()).round,2);assert.equal((await snapshot()).task,'T02.unit.4');
await say('跳过');assert.equal((await snapshot()).round,3);
await double();await page.waitForFunction(()=>MeloStart.lessons.current.source.taskId==='T03.unit.1');
await page.waitForFunction(()=>MeloStart.guide.history.some(t=>t.includes('本组结束')));
assert.equal(await page.evaluate(()=>MeloStart.project.id),original.id); // optional save not required
const old=(await snapshot()).session;await say('再练一次');await double();await page.waitForFunction(id=>MeloStart.lessons.current.id!==id,old).catch(async e=>{console.log('RESTART DEBUG',await snapshot(),await page.locator('#taskHint').innerText(),await page.evaluate(()=>MeloStart.assistant.hooks.context().confirmation));throw e;});assert.equal((await snapshot()).observations.some(o=>o.message.startsWith('theory-heard:')),false);
await say('采用第一段');assert.equal((await snapshot()).pending,null);assert.equal(await page.evaluate(()=>MeloStart.project.id),original.id);
await say('从头开始这一模块');await double();await page.waitForFunction(()=>MeloStart.lessons.current.source.taskId.split('.attempt.')[0]==='T01.unit.1');
let visited=[];for(let chapter=1;chapter<=8;chapter++)for(let unit=1;unit<=4;unit++){
 const task='T'+String(chapter).padStart(2,'0')+'.unit.'+unit;assert.equal((await snapshot()).task,task);visited.push(task);
 await say('跳过');await say('跳过');if((await snapshot()).round!==3)console.log('ROUND DEBUG',task,await snapshot(),await page.locator('#taskHint').innerText());assert.equal((await snapshot()).round,3);await double();await page.waitForFunction(()=>!MeloStart.inspect().theoryBusy);await page.waitForFunction(()=>!MeloStart.inspect().chapterBusy);
 if(chapter===8&&unit===4){await page.waitForTimeout(1800);assert.match(await page.locator('#taskHint').innerText(),/最后一组|重听|学习记录|跳过/);}
}
assert.equal(visited.length,32);assert.equal((await snapshot()).task,'T08.unit.4');
const preserved=await page.evaluate(id=>MeloStart.storage.request('/api/v3/projects/'+id),original.id);assert.deepEqual(preserved,original);assert.deepEqual(errors,[]);
await writeFile('tests/evidence/version-3.8/theory-journey.json',JSON.stringify({passed:true,visited,cases:['lobby start','no accidental double skip','partial listening and resume missing B','answer guard','natural answer','double advances round','no optional sketch','fresh restart','all 32 units and 7 chapter boundaries','final exit prompt','original project untouched'],audio:'real WebAudio scheduler',voice:'mock cloud; assistant microphone stubbed only for down/up preservation check',realASR:'pending',hardware:'pending'},null,2));console.log('PASS accessible theory journey and all 32 unit transitions');
}finally{await browser.close();app.close();}
