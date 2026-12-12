import {startTestApp} from './app-harness.mjs';
const testApp=await startTestApp();
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(testApp.url);await page.waitForFunction(()=>window.MeloStart);
 assert.equal(await page.locator('#piano button').count(),14);assert.equal(await page.locator('#matrixGrid button').count(),32);
 await page.locator('#key-7').dispatchEvent('pointerdown',{pointerId:1});await page.waitForTimeout(160);await page.locator('#key-7').dispatchEvent('pointerup',{pointerId:1});
 await page.evaluate(()=>MeloStart.command('/mode multitrack'));
 await page.locator('#recordToggle').click();await page.waitForFunction(()=>MeloStart.inspect().recordingPrepared);await page.locator('#recordToggle').click();await page.waitForFunction(()=>MeloStart.capture);
 // The note starts 60ms before the count-in boundary and releases after it.
 await page.waitForFunction(()=>MeloStart.capture.base-MeloStart.audio.clock()<.06);
 await page.evaluate(()=>MeloStart.piano(7,true));await page.waitForTimeout(220);await page.evaluate(()=>MeloStart.piano(7,false));
 await page.waitForFunction(()=>MeloStart.state.transport==='recording');await page.locator('#recordToggle').click();
 await page.waitForFunction(()=>MeloStart.state.transport==='stopped'&&!MeloStart.inspect().saving);
 const saved=await page.evaluate(()=>MeloStart.inspect());
 const takes=Object.values(saved.project.takes);assert.ok(takes.length>=2);assert.ok(takes.some(t=>t.timing==='quantized'&&t.events.some(e=>e.value.kind==='note'&&e.position===0)));
 const id=saved.project.id,revision=saved.project.revision;
 await page.locator('#consolePlay').click();await page.waitForTimeout(300);
 const peak=await page.evaluate(()=>{const a=MeloStart.audio.analyser,b=new Float32Array(a.fftSize);a.getFloatTimeDomainData(b);return Math.max(...b.map(Math.abs));});assert.ok(peak>.000001,'playback must produce actual samples');
 await page.evaluate(()=>MeloStart.command('/stop'));
 await page.reload();await page.waitForFunction(()=>window.MeloStart);
 assert.equal(await page.evaluate(()=>MeloStart.project.id),id);assert.equal(await page.evaluate(()=>MeloStart.project.revision),revision);
 await mkdir('tests/evidence/browser',{recursive:true});await page.screenshot({path:'tests/evidence/browser/workstation.png',fullPage:true});
 assert.deepEqual(errors,[]);
 const report={checks:['unchanged control counts','actual page record button','early first note retained','raw and corrected saved','actual non-silent playback','reload restores committed revision'],peak,errors,manualListening:'not performed',hardware:'not connected'};
 await writeFile('tests/evidence/browser/smoke.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser.close();testApp.close();}
