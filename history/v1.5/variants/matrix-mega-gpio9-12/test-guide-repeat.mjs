import assert from 'node:assert/strict';
import {KeyGuide} from './static/key-guide.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function fixture(){const spoken=[],log=[],voice={active:true,cueText:'正在讲解',nodes:new Set(),phase:'speaking',speak(text){spoken.push(text);this.cueText=text;this.phase='speaking'}};const guide=new KeyGuide({voice,enabled:()=>true,report:text=>log.push(text),nativeSpeak:async text=>spoken.push(text),state:()=>({}),pitch:(_,i)=>48+[0,2,4,5,7,9,11][i%7]+12*Math.floor(i/7)});function finished(){voice.cueText=null;voice.phase='listening'}return {guide,voice,spoken,log,finished};}
{
 const f=fixture();f.guide.press(4,55);f.guide.command('C4在哪里');
 for(let i=0;i<3;i++)f.guide.press(4,55);
 assert.equal(f.guide.queue.length,1);assert.equal(f.spoken.length,0);assert.equal(f.log.length,0);
 f.finished();await sleep(90);assert.equal(f.spoken.length,1);assert.match(f.spoken[0],/目标是第8键/);
 f.guide.press(4,55);f.guide.press(4,55);assert.equal(f.spoken.length,1);assert.equal(f.guide.queue.length,0);assert.equal(f.log.length,1);
 console.log('PASS 讲解中连续三次按同一错误键仅一次反馈，不重启当前语音、不重复文字');
}
{
 const f=fixture();f.guide.command('C4在哪里');f.guide.press(4,55);f.guide.press(5,57);f.guide.press(7,60);
 assert.equal(f.guide.queue.length,1);f.finished();await sleep(90);assert.equal(f.spoken.length,1);assert.match(f.spoken[0],/找对了/);assert.deepEqual(f.log,f.spoken);assert.equal(f.guide.target,null);
 console.log('PASS 快速寻键只播最新结果，找到后不再播过时纠错');
}
{
 const f=fixture();f.finished();f.guide.command('C4在哪里');f.guide.press(4,55);assert.equal(f.spoken.length,1);f.guide.press(5,57);f.guide.press(7,60);assert.equal(f.spoken.length,1);f.finished();await sleep(90);assert.equal(f.spoken.length,2);assert.match(f.spoken[1],/找对了/);
 console.log('PASS 已开始的提示不被按键截断，后续只接到达确认');
}
{
 const f=fixture();f.guide.setTeaching(true);f.guide.press(0,48);f.guide.press(1,50);f.guide.press(2,52);f.guide.clear();f.finished();await sleep(90);assert.equal(f.spoken.length,0);
 console.log('PASS 打断会取消旧队列，旧任务不会再次启动');
}
