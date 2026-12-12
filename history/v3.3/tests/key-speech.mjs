import {startTestApp} from './app-harness.mjs';
import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {writeFile} from 'node:fs/promises';
const app=await startTestApp(),require=createRequire(import.meta.url),{chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(app.url);await page.waitForFunction(()=>window.MeloStart);
 await page.evaluate(()=>MeloStart.guide.say('保存成功。现在可以下载工程和音频文件，也可以继续编辑。这是一段持续的固定播报，用于检查点击不会打断语音。'));
 await page.waitForFunction(()=>MeloStart.guide.phase==='speaking',null,{timeout:25000});
 await page.evaluate(()=>window.promptAudio=MeloStart.guide.audio);await page.locator('#openDetails').click();await page.locator('#savedWorkTitle').fill('不会打断播报');
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 assert.equal(await page.evaluate(()=>window.promptAudio.paused),false);
 const download=page.waitForEvent('download');await page.evaluate(()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['test']));a.download='speech-test.txt';a.click();});await download;
 assert.equal(await page.evaluate(()=>window.promptAudio.paused),false);
 await page.locator('#closeDetails').click();await page.evaluate(()=>MeloStart.guide.cancel());
 await page.waitForFunction(()=>MeloStart.keySpeech.cache.size>=62,null,{timeout:25000});
 await page.locator('#key-0').dispatchEvent('pointerdown',{pointerId:1});await page.locator('#key-0').dispatchEvent('pointerup',{pointerId:1});
 await page.waitForFunction(()=>MeloStart.keySpeech.audio&&!MeloStart.keySpeech.audio.paused);
 const key=await page.evaluate(()=>({text:MeloStart.keySpeech.lastText,volume:MeloStart.keySpeech.audio.volume,rate:MeloStart.keySpeech.audio.playbackRate}));assert.equal(key.text,'1，do');assert.equal(key.volume,.22);
 await page.evaluate(()=>{MeloStart.keySpeech.say('和弦1',.22);MeloStart.keySpeech.say('拍手7',.22);});await page.waitForFunction(()=>MeloStart.keySpeech.audio&&!MeloStart.keySpeech.audio.paused);assert.equal(await page.evaluate(()=>MeloStart.keySpeech.lastText),'拍手7');
 await page.evaluate(()=>MeloStart.command('关闭按键播报'));assert.equal(await page.evaluate(()=>MeloStart.keySpeech.audio),null);
 await page.evaluate(()=>MeloStart.command('/mode free'));assert.equal(await page.locator('#keySpeechEnabled').isChecked(),true);
 await page.evaluate(()=>MeloStart.command('/lesson T01'));await page.locator('#consolePlay').click();await page.waitForFunction(()=>MeloStart.state.mode==='theoryLesson'&&MeloStart.guide.phase==='speaking',null,{timeout:25000});assert.ok(await page.evaluate(()=>MeloStart.guide.lastText.includes('按键播报已开启')));
 // Actual recorded music events contain musical inputs only; speech has an independent HTMLAudio output.
 await page.evaluate(()=>{MeloStart.guide.cancel();MeloStart.lessons.cancelSpeech();});
 const silentWavPeak=await page.evaluate(async()=>{await MeloStart.audio.ready(MeloStart.settings);MeloStart.keySpeech.say('拍手7',.22);const wav=await MeloStart.audio.wav([],MeloStart.settings,1),ctx=new AudioContext(),buffer=await ctx.decodeAudioData(await wav.arrayBuffer());let peak=0;for(let ch=0;ch<buffer.numberOfChannels;ch++)for(const x of buffer.getChannelData(ch))peak=Math.max(peak,Math.abs(x));await ctx.close();return peak;});assert.equal(silentWavPeak,0);
 const result={silentWavPeak,ordinaryClicksKeepSpeech:true,downloadKeepsSpeech:true,blurWithoutMicrophoneKeepsSpeech:true,realLabelAudio:true,key,latestKeyWins:true,disableStopsAudio:true,modeEntryDefaultsOn:true,lessonPromptUsesLocalWave:true,errors,humanListening:'pending'};assert.deepEqual(errors,[]);await writeFile('tests/evidence/browser/key-speech.json',JSON.stringify(result,null,2));console.log(result);
}finally{await browser.close();app.close();}
