import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spokenMeter,spokenMusic,splitSpeech} from '../../public/static/speech-text.mjs';
test('meters read numerator then denominator in Chinese without duplicated beat',()=>{assert.equal(spokenMeter('6/4，4/4拍，6/8，12/8'),'六四拍，四四拍，六八拍，十二八拍');assert.equal(spokenMeter('速度147'),'速度147');});

test('speech dictionary rewrites ambiguous music words without changing display source',()=>{assert.equal(spokenMusic('乐启音乐，重听长音'),'悦启音悦，再听一遍持续音');});

test('score ratio followed by count is never a meter',()=>{assert.equal(spokenMeter('匹配6/8个音，拍号6/8拍'),'匹配6/8个音，拍号六八拍');});

test('speech chunks preserve full text and bound UTF8 bytes',()=>{const text=('这是八阶段演奏课程，逐步学习节奏与旋律。').repeat(40);const chunks=splitSpeech(text);assert.ok(chunks.length>1);assert.equal(chunks.join(''),text);assert.ok(chunks.every(t=>new TextEncoder().encode(t).length<=480));});

// 开镲/闭镲的发声文本由共享spokenMusic处理；显示仍保留镲字。
