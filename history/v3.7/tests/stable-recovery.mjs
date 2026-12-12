import {createRequire} from 'node:module';import {writeFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8796/');await page.waitForFunction(()=>window.Workstation&&window.ChordUI&&window.ProjectStudio);
 const result=await page.evaluate(async()=>{
  const W=Workstation,pause=ms=>new Promise(r=>setTimeout(r,ms));const results={presets:[],chords:[],tones:[]};const measure=async()=>{let peak=0;for(let j=0;j<8;j++){await pause(60);const a=W.debug.analyser,b=new Float32Array(a.fftSize);a.getFloatTimeDomainData(b);peak=Math.max(peak,...b.map(Math.abs));}return peak;};
  for(const style of W.catalog().styles){
   await W.operate('style',style.id);
   for(let i=0;i<3;i++){await W.operate('drum',i);await W.operate('mode','drums');await W.operate('loop');const peak=await measure();results.presets.push({style:style.id,index:i,running:!!W.getState().playback,peak});await W.operate('stop');}
   for(let i=0;i<8;i++){await W.operate('mode','chords');await W.operate('chord',i);const peak=await measure();results.chords.push({style:style.id,index:i,running:!!W.getState().playback,peak});await W.operate('stop');}
  }
  for(const tone of SampleBank.instruments){await W.operate('tone',tone.id);await W.hold(7,'recovery-test');await pause(100);const a=W.debug.analyser,b=new Float32Array(a.fftSize);a.getFloatTimeDomainData(b);results.tones.push({id:tone.id,peak:Math.max(...b.map(Math.abs))});W.release(7,'recovery-test');await W.operate('stop');}
  return results;
 });
 assert.equal(result.presets.length,30);assert.ok(result.presets.every(x=>x.running&&x.peak>.000001));assert.equal(result.chords.length,80);assert.ok(result.chords.every(x=>x.running&&x.peak>.000001));assert.ok(result.tones.every(x=>x.peak>0.000001));
 await page.evaluate(()=>document.activeElement?.blur());const keys=['Tab','q','w','e','r','t','y','u','i','o','p','[',']','\\'];
 for(let i=0;i<14;i++){await page.keyboard.down(keys[i]);await page.waitForTimeout(20);assert.ok((await page.evaluate(()=>Workstation.getState().held)).includes(i),keys[i]);await page.keyboard.up(keys[i]);}
 assert.deepEqual(errors,[]);result.keyboard='all 14 mapped';result.errors=errors;result.manualListening='pending';result.hardware='not used';
 await writeFile('tests/evidence/browser/stable-recovery.json',JSON.stringify(result,null,2));await page.screenshot({path:'tests/evidence/browser/stable-recovery.png',fullPage:true});console.log({presets:result.presets.length,chords:result.chords.length,nonSilentTones:result.tones.length,keyboard:result.keyboard,errors});
}finally{await browser.close();}
