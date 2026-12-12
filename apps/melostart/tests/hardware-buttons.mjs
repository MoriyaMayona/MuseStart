import {startTestApp} from './app-harness.mjs';
import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const app=await startTestApp(),browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(app.url);await page.waitForFunction(()=>window.MeloStart);await page.locator('#openingDebug').getByRole('button',{name:'自由演奏',exact:true}).click();
const result=await page.evaluate(async()=>{const m=MeloStart,d=m.hardware.decoder,send=(control,pressed)=>d.receive(JSON.stringify({type:'button',control,pressed}));const hits=[];
for(const id of ['recordToggle','consolePlay','manualMode'])document.getElementById(id).onclick=()=>hits.push(id);
document.querySelectorAll('[data-preset]').forEach((b,i)=>b.onclick=()=>hits.push('preset'+i));document.querySelectorAll('#drumAuditions button').forEach((b,i)=>b.onclick=()=>hits.push('audition'+i));
let down=0,up=0;m.voice.down=()=>{down++;};m.voice.up=()=>{up++;};
for(const c of ['record','play','manual','preset1','preset2','preset3','audition-open-hat','audition-closed-hat','audition-clap','audition-kick']){send(c,true);send(c,true);send(c,false);}
send('assistant',true);send('assistant',true);const holding=m.state.holding;send('assistant',false);await new Promise(r=>setTimeout(r,20));return {hits,down,up,holding,released:!m.state.holding};});
assert.deepEqual(result.hits,['recordToggle','consolePlay','manualMode','preset0','preset1','preset2','audition0','audition1','audition2','audition3']);assert.equal(result.down,1);assert.equal(result.up,1);assert.ok(result.holding&&result.released);assert.deepEqual(errors,[]);console.log('11 hardware buttons route correctly; assistant dual edges and deduplication passed');
}finally{await browser.close();app.close();}

