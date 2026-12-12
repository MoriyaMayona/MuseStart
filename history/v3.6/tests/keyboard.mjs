import {startTestApp} from './app-harness.mjs';
const testApp=await startTestApp();
import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage();await page.goto(testApp.url);await page.waitForFunction(()=>window.MeloStart);
 await page.evaluate(async()=>{MeloStart.opening.close();document.getElementById('voiceOpening')?.remove();await MeloStart.audio.ready(MeloStart.settings);document.activeElement?.blur();});
 const keys=['Tab','q','w','e','r','t','y','u','i','o','p','[',']','\\'];
 for(let i=0;i<keys.length;i++){await page.keyboard.down(keys[i]);await page.waitForTimeout(35);assert.ok((await page.evaluate(()=>[...MeloStart.audio.held.keys()])).includes(i),keys[i]);await page.keyboard.up(keys[i]);await page.waitForTimeout(10);assert.equal(await page.evaluate(()=>MeloStart.audio.held.size),0);}
 for(const [i,key]of ['z','x','c','v','b','n','m',','].entries()){await page.keyboard.press(key);await page.waitForTimeout(25);assert.equal(await page.evaluate(()=>MeloStart.audio.liveChord),i);}
 await page.evaluate(()=>MeloStart.command('/stop'));await page.locator('#openDetails').click();await page.locator('#message').fill('qw[]zxc,');assert.equal(await page.evaluate(()=>MeloStart.audio.held.size),0);assert.equal(await page.evaluate(()=>MeloStart.audio.liveChord),null);
 const result={pianoKeys:keys,chordKeys:['z','x','c','v','b','n','m',','],allPianoPressReleasePassed:true,allChordTriggersPassed:true,textInputDoesNotPlay:true,realHardware:'not used'};
 await writeFile('tests/evidence/browser/keyboard.json',JSON.stringify(result,null,2));console.log(result);
}finally{await browser.close();testApp.close();}
