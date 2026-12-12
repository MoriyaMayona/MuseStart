import {test} from 'node:test';import assert from 'node:assert/strict';import {keyboardMapping,pianoCodes,chordCodes} from '../../src/keyboard.ts';
test('fourteen piano keys map from Tab through backslash without A',()=>{
 assert.equal(pianoCodes.length,14);assert.equal(new Set(pianoCodes).size,14);
 assert.deepEqual(keyboardMapping('Tab'),{kind:'piano',index:0});assert.deepEqual(keyboardMapping('Backslash'),{kind:'piano',index:13});assert.equal(keyboardMapping('KeyA'),null);
 for(let i=0;i<14;i++)assert.deepEqual(keyboardMapping(pianoCodes[i]),{kind:'piano',index:i});
});
test('eight chords map Z through comma',()=>{for(let i=0;i<8;i++)assert.deepEqual(keyboardMapping(chordCodes[i]),{kind:'chord',index:i});assert.equal(keyboardMapping('Period'),null);});
