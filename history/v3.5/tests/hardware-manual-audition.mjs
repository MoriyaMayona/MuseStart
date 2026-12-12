import {startTestApp} from './app-harness.mjs';
import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const app=await startTestApp(),browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(app.url);await page.waitForFunction(()=>window.MeloStart);await page.locator('#openingDebug').getByRole('button',{name:'自由演奏',exact:true}).click();
const result=await page.evaluate(async()=>{const m=MeloStart,d=m.hardware.decoder;const matrix=bits=>d.receive(JSON.stringify({type:'matrix',bits}));const button=c=>{d.receive(JSON.stringify({type:'button',control:c,pressed:true}));d.receive(JSON.stringify({type:'button',control:c,pressed:false}));};
const zero='0'.repeat(32),one='1'+zero.slice(1),two='01'+zero.slice(2);matrix(zero);button('manual');await new Promise(r=>setTimeout(r,150));
const heard=[];m.audio.audition=async(...args)=>heard.push(args.length+':'+args[0]);for(const c of ['audition-open-hat','audition-closed-hat','audition-clap','audition-kick'])button(c);await new Promise(r=>setTimeout(r,30));
matrix(one);const first=m.inspect().drumSetup.bits;matrix(two);const second=m.inspect().drumSetup.bits;button('preset2');await new Promise(r=>setTimeout(r,150));const preset=m.inspect().drumSetup.manual;matrix(one);const protectedPreset=!m.inspect().drumSetup.manual;button('manual');await new Promise(r=>setTimeout(r,150));return {heard,first,second,preset,protectedPreset,adopted:m.inspect().drumSetup.bits};});
assert.deepEqual(result.heard,['2:0','2:1','2:2','2:3']);assert.equal(result.first,'1'+'0'.repeat(31));assert.equal(result.second,'01'+'0'.repeat(30));assert.equal(result.preset,false);assert.ok(result.protectedPreset);assert.equal(result.adopted,result.first);assert.deepEqual(errors,[]);console.log('Empty manual matrix: all four auditions dispatch single sounds; physical edits sync; preset protected; manual re-adopts physical state');
}finally{await browser.close();app.close();}

