import {startTestApp} from './app-harness.mjs';
import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const app=await startTestApp(),browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(app.url);await page.waitForFunction(()=>window.MeloStart);await page.locator('#openingDebug').getByRole('button',{name:'自由演奏',exact:true}).click();
const result=await page.evaluate(async()=>{const {PushToTalk}=await import('/static/ptt.mjs');const requests=[];PushToTalk.prototype.speak=async function(text){requests.push(text);setTimeout(()=>this.h.finished?.(),0);};for(const mode of ['free','multitrack']){await MeloStart.command('/mode '+mode);if(!MeloStart.guide.cloud.enabled())throw Error('Cloud not selected '+mode);await new Promise(r=>setTimeout(r,1800));}return requests;});assert.ok(result.some(t=>t.includes('自由演奏')));assert.ok(result.some(t=>t.includes('分轨录制')));assert.deepEqual(errors,[]);console.log('PASS free and multitrack entry use cloud speech adapter');
}finally{await browser.close();app.close();}

