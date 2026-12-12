import assert from 'node:assert/strict';
import {DialogueMemory} from './static/dialogue-memory.mjs';
const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
const m=new DialogueMemory(storage);m.add('user','我想让每个琴键播报唱名');
for(let i=0;i<60;i++){m.add('user','第'+i+'次练习和弦');m.add('assistant','请尝试另一个和弦'+i)}
const snapshot=m.snapshot('唱名');assert.equal(snapshot.recent.length,6);assert(snapshot.related.some(x=>x.text.includes('播报唱名')));assert(JSON.stringify(snapshot).length<5000);
assert.equal(new DialogueMemory(storage).turns.length,121);
for(let i=0;i<300;i++)m.add('user','第'+i+'条');assert.equal(m.turns.length,160);
console.log('PASS bounded memory, old-topic retrieval, persisted excerpts');
