import {startTestApp} from './app-harness.mjs';
import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const app=await startTestApp(),browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(app.url);await page.waitForFunction(()=>window.MeloStart);await page.locator('#openingDebug').getByRole('button',{name:'自由演奏',exact:true}).click();
for(const target of ['multitrack','performanceLesson','theoryLesson','onboarding']){
 await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());return MeloStart.command('/mode free',false);});await page.waitForTimeout(100);await page.locator('#startLearning').click();await page.locator('[data-mode-entry="'+target+'"]').click();
 await page.evaluate(async()=>{document.getElementById('volume').dispatchEvent(new Event('input',{bubbles:true}));await MeloStart.piano(0,true);await MeloStart.piano(0,false);});
 assert.ok(await page.evaluate(()=>MeloStart.assistant.hooks.context().confirmation.dialog));
 await page.evaluate(async()=>{const d=MeloStart.hardware.decoder;const edge=p=>d.receive(JSON.stringify({type:'button',control:'play',pressed:p}));edge(true);edge(false);await new Promise(r=>setTimeout(r,550));edge(true);edge(false);});await page.waitForTimeout(800);
 if(target!=='performanceLesson'&&target!=='theoryLesson')assert.equal(await page.locator('#lessonEntryPanel').isVisible(),false,target);
 const outcome=await page.evaluate(()=>({mode:MeloStart.state.mode,pending:MeloStart.state.pending}));
 assert.ok(outcome.mode===target||outcome.pending?.chapter,target+JSON.stringify(outcome));console.log(target,'confirmed',outcome);
}assert.deepEqual(errors,[]);
}finally{await browser.close();app.close();}

