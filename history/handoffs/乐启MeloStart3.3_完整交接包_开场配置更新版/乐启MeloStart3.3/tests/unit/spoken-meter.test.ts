import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spokenMeter} from '../../public/static/speech-text.mjs';
test('meters read numerator then denominator in Chinese without duplicated beat',()=>{assert.equal(spokenMeter('6/4，4/4拍，6/8，12/8'),'六四拍，四四拍，六八拍，十二八拍');assert.equal(spokenMeter('速度147'),'速度147');});
