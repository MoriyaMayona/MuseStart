import {startTestApp} from './app-harness.mjs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const app=await startTestApp(),require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try {
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const wav=Buffer.alloc(3244);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(3200,40);
 await page.route('**/api/guide/speech',r=>r.fulfill({contentType:'audio/wav',body:wav}));
 await page.route('**/api/chat',r=>r.fulfill({json:{kind:'answer',text:'你现在在设备前面，助手键在速度旋钮右边。'}}));
 await page.goto(app.url);await page.waitForFunction(()=>window.MeloStart);
 await page.evaluate(()=>MeloStart.command('/lesson G01'));await page.locator('#consolePlay').click();await page.waitForFunction(()=>MeloStart.lessons.current?.heard);
 await page.locator('#recordToggle').click();assert.equal(await page.evaluate(()=>MeloStart.capture),null);assert.ok(await page.evaluate(()=>MeloStart.guide.lastText.includes('当前没有开始录制')));
 await page.evaluate(()=>MeloStart.assistant.text('我现在在哪里？'));await page.waitForFunction(()=>MeloStart.state.pending?.chapter==='G02');assert.ok(await page.evaluate(()=>MeloStart.guide.lastText.includes('按播放键进入')));assert.equal(await page.evaluate(()=>MeloStart.lessons.chapter.id),'G01');
 await page.locator('#recordToggle').click();assert.equal(await page.evaluate(()=>MeloStart.capture),null);assert.equal(await page.evaluate(()=>MeloStart.state.pending?.chapter),'G02');
 await page.locator('#consolePlay').click();await page.waitForFunction(()=>MeloStart.lessons.chapter?.id==='G02'&&MeloStart.lessons.current.heard);
 await page.evaluate(()=>MeloStart.assistant.text('我现在在哪里'));await page.waitForFunction(()=>MeloStart.guide.lastText.includes('第1至7枚'));assert.equal(await page.evaluate(()=>MeloStart.state.pending),null);
 await page.locator('#recordToggle').click();assert.equal(await page.evaluate(()=>MeloStart.capture),null);assert.ok(await page.evaluate(()=>MeloStart.guide.lastText.includes('第1至7枚')));
 for(const index of [0,8]){await page.evaluate(i=>MeloStart.piano(i,true),index);await page.evaluate(i=>MeloStart.piano(i,false),index);}
 await page.waitForFunction(()=>MeloStart.assistant.hooks.context().onboarding.next===null);
 await page.locator('#recordToggle').click();assert.equal(await page.evaluate(()=>MeloStart.capture),null);assert.equal(await page.evaluate(()=>MeloStart.state.pending?.chapter),'G03');
 await page.locator('#consolePlay').click();await page.waitForFunction(()=>MeloStart.lessons.chapter?.id==='G03'&&MeloStart.lessons.current.heard);assert.equal(await page.evaluate(()=>MeloStart.capture),null);
 await page.locator('#recordToggle').click();await page.waitForFunction(()=>MeloStart.state.transport==='countIn');await page.locator('#recordToggle').click();assert.equal(await page.evaluate(()=>MeloStart.capture),null);assert.deepEqual(errors,[]);
 const result={locationAnswerOffersG02WithPhysicalConfirmation:true,earlyRecordDoesNotCapture:true,locationDuringG02GivesCurrentAction:true,G02CompletionCanRecommendG03:true,chapterEntryDoesNotAutoRecord:true,G03RecordWorksAndCountInCanCancel:true,errors,voice:'AI answer and short WAV mocked; real browser and music engine; human listening pending'};
 await writeFile('tests/evidence/browser/onboarding-location.json',JSON.stringify(result,null,2));console.log(result);
}finally{await browser.close();app.close();}
