import {startTestApp} from './app-harness.mjs';
import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const app=await startTestApp(),browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(app.url);await page.waitForFunction(()=>window.MeloStart);await page.locator('#openingDebug').getByRole('button',{name:'自由演奏',exact:true}).click();
const result=await page.evaluate(async()=>{const m=MeloStart;const heard=[];let finish;const g=m.guide;g.cloud={enabled:()=>true,cancel:()=>{},say:(text,done)=>{heard.push(text);finish=done;}};g.say('第一句。第二句。第三句。');finish();await m.piano(0,true);await m.piano(0,false);finish();const resumed=heard.at(-1);finish();finish();g.cancel();await m.audio.ready(m.settings);const W=m.audio.stable.workstation;for(const meter of ['7/8','11/8'])for(const style of window.DM.grooves.STYLES){await W.operate('meter',meter);await W.operate('style',style.id);for(let i=0;i<3;i++)await W.operate('drum',i);}return {resumed,last:W.getState().selected.meter,heard};});assert.equal(result.resumed,'第二句。');assert.equal(result.last,'11/8');assert.deepEqual(errors,[]);console.log(result);
}finally{await browser.close();app.close();}

