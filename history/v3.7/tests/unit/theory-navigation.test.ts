import {test} from 'node:test';
import assert from 'node:assert/strict';
import {theoryNavigation} from '../../src/theory-navigation.ts';
import {LessonEngine} from '../../src/lessons.ts';
test('theory restart scope, all chapters and boundaries',()=>{
 assert.deepEqual(theoryNavigation('从头开始这一模块','T08',3),{chapter:'T01',index:0,fresh:true});
 assert.deepEqual(theoryNavigation('从头开始这一章','T08',3),{chapter:'T08',index:0,fresh:true});
 assert.deepEqual(theoryNavigation('从头开始这一小节','T08',3),{chapter:'T08',index:3,fresh:true});
 assert.deepEqual(theoryNavigation('从头开始这一模块'),{chapter:'T01',index:0,fresh:true});
 assert.deepEqual(theoryNavigation('进入第八章第四小节'),{chapter:'T08',index:3});
 assert.deepEqual(theoryNavigation('返回上一小节','T04',2),{chapter:'T04',index:1});
 assert.ok(theoryNavigation('上一章','T01',0)?.error);
 assert.ok(theoryNavigation('第五小节','T01',0)?.error);
 assert.equal(theoryNavigation('听乙'),undefined);assert.equal(theoryNavigation('不要重新开始'),undefined);assert.equal(theoryNavigation('重新开始会怎么样'),undefined);assert.deepEqual(theoryNavigation('再练一次','T03',2),{chapter:'T03',index:2,fresh:true});assert.deepEqual(theoryNavigation('下一组','T03',2),{chapter:'T03',index:3});
});
test('explicit restart creates fresh attempt and retains historical evidence',async()=>{
 const engine=new LessonEngine({load:async()=>[],save:async s=>({...s,revision:s.revision+1}),report:()=>{},say:()=>{}});
 const first=engine.selectTheoryUnit('T01',0);await engine.enter('T01',first.selection,first.chapter);
 engine.current!.observations.push({metric:'inputPosition',status:'observed',value:1,unit:'count',evidenceIds:[],message:'theory-round:1'});await engine.persist();
 const old=engine.current!.id;
 assert.equal(engine.selectTheoryUnit('T01',0).selection.session.id,old);
 const fresh=engine.selectTheoryUnit('T01',0,true);assert.notEqual(fresh.selection.session.id,old);assert.equal(fresh.selection.session.observations.length,0);
 await engine.enter('T01',fresh.selection,fresh.chapter);assert.equal(engine.sessions.length,2);assert.notEqual(fresh.selection.session.source.taskId,first.selection.session.source.taskId);assert.equal(engine.selectTheoryUnit('T01',0).selection.session.id,fresh.selection.session.id);assert.ok(engine.sessions.find(s=>s.id===old)!.observations.length);
});

test('voice group and unit terminology locate the same theory target',()=>{assert.deepEqual(theoryNavigation('第二章第三组','T01',0),{chapter:'T02',index:2});assert.deepEqual(theoryNavigation('第四组','T08',0),{chapter:'T08',index:3});});

test('all theory chapter introductions announce the actual chapter and real practical flow',()=>{const engine=new LessonEngine({load:async()=>[],save:async s=>s,report:()=>{}});for(let n=1;n<=8;n++){const {chapter}=engine.selectTheoryUnit('T'+String(n).padStart(2,'0'),2);assert.match(chapter.lines[0],new RegExp('第'+n+'章第3组'));assert.doesNotMatch(chapter.task,/甲乙|草图|采用/);}});
