import {createRequire} from 'node:module';import {spawn} from 'node:child_process';import {mkdtemp,mkdir,writeFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
await mkdir('tests/tmp',{recursive:true});const runtime=await mkdtemp('tests/tmp/drums-');
const server=spawn('python',['launch.py','--port','8794','--runtime',runtime],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch('http://127.0.0.1:8794/api/status')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8794/');await page.waitForFunction(()=>window.MeloStart);await page.evaluate(()=>{MeloStart.opening.close();document.getElementById('voiceOpening')?.remove();});
 await page.locator('#manualMode').click();await page.locator('#matrix-24').click();
 await page.locator('[data-preset="1"]').click();await page.locator('#manualMode').click();
 assert.equal(await page.locator('#matrix-24').getAttribute('aria-pressed'),'true','manual bits survive preset selection');
 await page.locator('[data-preset="1"]').click();await page.evaluate(()=>MeloStart.command('/stop'));
 await page.evaluate(async()=>{await MeloStart.command('/mode multitrack');});
 await page.locator('#openDetails').click();await page.locator('#openWorkChoice').click();await page.locator('#manualCurrentWork').click();await page.locator('#consolePlay').dblclick({delay:60});await page.waitForFunction(()=>!MeloStart.assistant.hooks.context().workspacePending);await page.evaluate(()=>MeloStart.command('录制鼓点'));await page.locator('#recordToggle').click();await page.waitForFunction(()=>MeloStart.inspect().recordingPrepared);await page.locator('#recordToggle').click();await page.waitForFunction(()=>MeloStart.state.transport==='recording');await page.waitForTimeout(650);await page.locator('#recordToggle').click();
 await page.waitForFunction(()=>MeloStart.state.transport==='stopped'&&!MeloStart.inspect().saving);
 const data=await page.evaluate(()=>Object.values(MeloStart.project.takes));
 const corrected=data.find(t=>t.track==='drums'&&t.timing==='quantized');assert.ok(corrected,'drum take actually persisted');
 const original=corrected.events.find(e=>e.value.kind==='drumConfig').value.sourceGroove;
 assert.ok(original.events.length>0);assert.ok(new Set(original.events.map(e=>e.velocity)).size>1,'original dynamics retained');
 await page.locator('#consolePlay').click();await page.waitForTimeout(650);
 const log=await page.evaluate(()=>MeloStart.audio.log.filter(e=>e.slot));assert.ok(log.length>0);assert.deepEqual(errors,[]);
 await mkdir('tests/evidence/browser',{recursive:true});const report={isolatedRuntime:true,manualPatternRestored:true,completePresetPersisted:true,presetEvents:original.events.length,dynamicsPreserved:true,playbackDrumEvents:log.length,errors,manualListening:'pending',realHardware:'pending'};
 await writeFile('tests/evidence/browser/preset-regression.json',JSON.stringify(report,null,2));console.log(report);
}finally{await browser?.close();server.kill();}
