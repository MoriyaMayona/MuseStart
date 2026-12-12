import {startTestApp} from './app-harness.mjs';
const testApp=await startTestApp();
import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {writeFile,readFile} from 'node:fs/promises';
const require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(testApp.url);await page.waitForFunction(()=>window.MeloStart);assert.equal(page.url(),testApp.url);assert.equal(await page.locator('#console #piano button').count(),14);
 const results=await page.evaluate(async()=>{
  const audio=MeloStart.audio,s=MeloStart.settings,refs=await(await fetch('/resources.json')).json();await audio.ready(s);
  const pause=ms=>new Promise(r=>setTimeout(r,ms)),get=(preset=0)=>()=>({settings:s,bits:'0'.repeat(32),manual:false,preset});
  const measure=async()=>{let peak=0;for(let i=0;i<8;i++){await pause(60);const a=audio.analyser,b=new Float32Array(a.fftSize);a.getFloatTimeDomainData(b);peak=Math.max(peak,...b.map(Math.abs));}return peak;};
  const result={presets:[],chords:[],tones:[]};
  for(const style of DM.grooves.STYLES){s.styleId=style.id;
   for(let i=0;i<3;i++){audio.stop();await audio.live(get(i));result.presets.push({style:style.id,preset:i,peak:await measure()});}
   for(let i=0;i<8;i++){audio.stop();audio.liveDrums=false;await audio.triggerChord(i,get());result.chords.push({style:style.id,chord:i,peak:await measure()});}audio.liveDrums=true;
  }
  audio.stop();for(const tone of SampleBank.instruments){s.melodyInstrument=refs[tone.id];s.chordInstrument=refs[tone.id];await audio.noteOn(7,s);const peak=await measure();audio.noteOff(7);result.tones.push({id:tone.id,peak});}audio.stop();return result;
 });
 assert.ok(results.presets.every(r=>r.peak>1e-6),'all preset audio');assert.ok(results.chords.every(r=>r.peak>1e-6),'all chord audio');assert.ok(results.tones.every(r=>r.peak>1e-6),'all sample audio');assert.deepEqual(errors,[]);
 for(const name of ['app','synth-engine','kits','demo-loops','chord-rules','legacy-patterns','balance','sample-bank'])assert.deepEqual(await readFile('public/stable-engine/js/'+name+'.js'),await readFile('recovery/stable-20261128/js/'+name+'.js'));
 await page.screenshot({path:'tests/evidence/browser/migrated-workstation.png',fullPage:true});await writeFile('tests/evidence/browser/migrated-audio.json',JSON.stringify({...results,errors,newLayout:true,stableSourceUnchanged:true,manualListening:'pending',hardware:'not used'},null,2));console.log({newLayout:true,presets:results.presets.length,chords:results.chords.length,tones:results.tones.length,errors});
}finally{await browser.close();testApp.close();}
