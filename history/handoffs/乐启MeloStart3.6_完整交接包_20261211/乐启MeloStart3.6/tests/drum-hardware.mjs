import {startTestApp} from './app-harness.mjs';
const testApp=await startTestApp();
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage();await page.goto(testApp.url);await page.waitForFunction(()=>window.MeloStart);
 await page.locator('[data-preset="0"]').click();await page.waitForTimeout(800);
 const drum=await page.evaluate(()=>({events:MeloStart.audio.log.filter(e=>e.slot).length,live:!!MeloStart.audio.liveTimer}));
 assert.ok(drum.live&&drum.events>=2);
 await page.evaluate(async()=>{await MeloStart.command('/stop');const d=MeloStart.hardware.decoder;
  d.receive(JSON.stringify({type:'melody-state',bits:'0'.repeat(14)}));
  d.receive(JSON.stringify({type:'melody-state',bits:'00000001000000'}));});
 await page.waitForTimeout(150);
 assert.ok((await page.evaluate(()=>[...MeloStart.audio.held.keys()])).includes(7));
 await page.evaluate(()=>MeloStart.hardware.decoder.receive(JSON.stringify({type:'melody-state',bits:'0'.repeat(14)})));
 await page.waitForTimeout(40);assert.equal(await page.evaluate(()=>MeloStart.audio.held.size),0);
 const result={drum,simulatedPhysicalKey:8,pressedAndReleased:true,actualSerialHardware:'not connected',manualListening:'not performed'};
 await writeFile('tests/evidence/browser/drum-hardware.json',JSON.stringify(result,null,2));console.log(result);
}finally{await browser.close();testApp.close();}
