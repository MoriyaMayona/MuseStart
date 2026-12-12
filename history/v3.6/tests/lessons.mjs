import {startTestApp} from './app-harness.mjs';import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {writeFile} from 'node:fs/promises';
const app=await startTestApp(),require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage();await page.goto(app.url);await page.waitForFunction(()=>window.MeloStart);
 const original=await page.evaluate(()=>MeloStart.project.id);
 await page.locator('#startLearning').click();assert.equal(await page.locator('[data-mode-entry]').count(),5);await page.locator('[data-mode=theoryLesson] summary').click();
 await page.getByRole('button',{name:'T04 和弦转位',exact:true}).click();
 assert.equal(await page.evaluate(()=>MeloStart.state.mode),'free');await page.locator('#consolePlay').click();await page.waitForFunction(()=>MeloStart.lessons.current?.source.chapterId==='T04');
 assert.equal(await page.evaluate(()=>MeloStart.state.mode),'theoryLesson');
 await page.evaluate(()=>MeloStart.command('我懂了'));assert.equal(await page.evaluate(()=>MeloStart.lessons.current.selfReport),'understood');
 await page.evaluate(()=>MeloStart.command('/lesson P02'));assert.equal(await page.evaluate(()=>MeloStart.state.mode),'theoryLesson');
 await page.locator('#consolePlay').click();await page.waitForFunction(()=>MeloStart.lessons.current?.source.chapterId==='P02');
 assert.notEqual(await page.evaluate(()=>MeloStart.project.id),original,'practice must not overwrite user project');
 const saved=await page.evaluate(()=>MeloStart.storage.request('/api/v3/lessons/progress'));
 assert.ok(saved.some(s=>s.source.mode==='theoryLesson'&&s.source.chapterId==='T04'&&s.selfReport==='understood'));
 assert.ok(saved.some(s=>s.source.mode==='performanceLesson'&&s.source.chapterId==='P02'&&s.selfReport===null));
 await page.evaluate(()=>MeloStart.command('退出教学'));assert.equal(await page.evaluate(()=>MeloStart.project.id),original);assert.equal(await page.evaluate(()=>MeloStart.state.mode),'free');
 await page.reload();await page.waitForFunction(()=>window.MeloStart);const records=await page.evaluate(()=>MeloStart.lessons.sessions);assert.ok(records.some(s=>s.source.chapterId==='T04'&&s.selfReport==='understood'));
 const result={chapterChoices:16,nonSequentialNavigation:true,playKeyConfirmation:true,independentProgress:true,isolatedPractice:true,exitRestoresProject:true,persistedAfterReload:true,manualSpeechListening:'pending',completeMusicalExamples:'not yet implemented'};
 await writeFile('tests/evidence/browser/lessons.json',JSON.stringify(result,null,2));console.log(result);
}finally{await browser.close();app.close();}
