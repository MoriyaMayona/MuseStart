import assert from 'node:assert/strict';
import {KeyGuide} from './static/key-guide.mjs';
let blocked=false,now=1000,exits=0;const spoken=[],messages=[];
const guide=new KeyGuide({voice:{active:false},enabled:()=>true,report:x=>messages.push(x),nativeSpeak:async x=>spoken.push(x),state:()=>({tonic:0,scale:'大调'}),pitch:(_,i)=>48+[0,2,4,5,7,9,11][i%7]+(i>=7?12:0),blocked:()=>blocked,clock:()=>now,onExit:()=>exits++});
assert.match(guide.command('请播报我按下琴键的唱名'),/已开启逐键唱名/);assert.equal(guide.on,true);guide.press(0,48);await Promise.resolve();assert.equal(spoken.at(-1),'哆。');now+=300;guide.press(0,48);await Promise.resolve();assert.equal(spoken.length,2);guide.setLessonDefault(false);assert.equal(guide.on,true);
blocked=true;guide.press(1,50);await Promise.resolve();assert.equal(spoken.length,2);assert.match(guide.command('每按一个键告诉我唱名'),/结束后自动恢复/);blocked=false;guide.press(2,51);await Promise.resolve();assert.equal(spoken.at(-1),'降咪。');
assert.match(guide.command('刚才那个琴键的唱名是什么'),/降咪/);guide.command('关闭唱名播报');assert.equal(guide.on,false);assert.equal(exits,0);guide.command('开启按键播报');guide.press(7,60);await Promise.resolve();assert.match(spoken.at(-1),/第8键.*C4.*哆/);guide.command('让我自己弹');assert.equal(exits,1);assert.equal(guide.on,false);
console.log('PASS 唱名自然表达、再次按同键、显式偏好跨步骤、示范/录制暂缓恢复、变化音、单次询问、关闭不退课、自由演奏退出。');
