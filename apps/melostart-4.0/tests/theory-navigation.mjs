import {startTestApp} from './app-harness.mjs';import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {writeFile} from 'node:fs/promises';
const app=await startTestApp(),require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core'),browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try{const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{window.openingSpeech=[];window.WebSocket=class{readyState=1;constructor(){setTimeout(()=>this.onopen?.(),10);}send(raw){const e=JSON.parse(raw);if(e.type==='start')setTimeout(()=>this.onmessage?.({data:JSON.stringify({type:'session.created'})}),10);if(e.type==='speak'){window.openingSpeech.push(e.text);setTimeout(()=>{this.onmessage?.({data:JSON.stringify({type:'response.output_text.done',text:e.text})});this.onmessage?.({data:JSON.stringify({type:'response.done'})});},20);}if(e.type==='mute'&&e.value)setTimeout(()=>this.onmessage?.({data:JSON.stringify({type:'conversation.item.input_audio_transcription.completed',text:'第一次使用'})}),10);}close(){this.readyState=3;this.onclose?.();}};});await page.route('**/api/status',async r=>{const res=await r.fetch();await r.fulfill({json:{...await res.json(),configured:true,wsPort:9999}});});await page.goto(app.url);await page.waitForFunction(()=>window.MeloStart);await page.evaluate(()=>{MeloStart.opening.close();document.getElementById('voiceOpening')?.remove();});



await page.evaluate(()=>MeloStart.command('/mode theoryLesson'));
await page.evaluate(()=>MeloStart.voice.h.transcript('从头开始这一模块'));
await page.waitForFunction(()=>document.querySelector('#taskHint').textContent.includes('第一轮重新学习'));
assert.equal(await page.evaluate(()=>MeloStart.lessons.chapter?.id),undefined);
await page.waitForTimeout(700);await page.locator('#consolePlay').dblclick({delay:60});
await page.waitForFunction(()=>MeloStart.lessons.current?.source.taskId==='T01.unit.1');
await page.evaluate(()=>MeloStart.command('跳过'));
assert.equal(await page.evaluate(()=>MeloStart.assistant.hooks.context().theoryUnit.round),2);
await page.evaluate(()=>MeloStart.command('从头开始这一小节'));
await page.waitForTimeout(700);await page.locator('#consolePlay').dblclick({delay:60});
await page.waitForFunction(()=>MeloStart.assistant.hooks.context().theoryUnit.round===1);
assert.equal(await page.evaluate(()=>MeloStart.lessons.current.observations.some(o=>o.message.startsWith('theory-heard:'))),false);
await page.evaluate(()=>MeloStart.command('进入第八章第四小节'));
await page.waitForTimeout(700);await page.locator('#consolePlay').dblclick({delay:60});
await page.waitForFunction(()=>MeloStart.lessons.current.source.taskId==='T08.unit.4');
await page.evaluate(()=>MeloStart.command('上一小节'));
await page.waitForTimeout(700);await page.locator('#consolePlay').dblclick({delay:60});
await page.waitForFunction(()=>MeloStart.lessons.current.source.taskId==='T08.unit.3');
await page.evaluate(()=>MeloStart.command('从头开始这一模块'));
await page.evaluate(()=>MeloStart.command('取消'));
assert.equal(await page.evaluate(()=>MeloStart.lessons.current.source.taskId),'T08.unit.3');
await page.evaluate(()=>MeloStart.command('从头开始这一章'));
await page.waitForTimeout(700);await page.locator('#consolePlay').dblclick({delay:60});
await page.waitForFunction(()=>MeloStart.lessons.current.source.taskId==='T08.unit.1');
assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:true,cases:['lobby voice restart','double confirmation','fresh round without stale heard','chapter8 unit4','previous unit','cancel','restart current chapter'],isolatedRuntime:true,voice:'mock transport; real microphone pending'}));
}finally{await browser.close();app.close();}

