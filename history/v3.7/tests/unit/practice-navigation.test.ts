import {test} from 'node:test';import assert from 'node:assert/strict';import {practiceNavigation as nav} from '../../src/practice-navigation.ts';
test('previous group stays in P14; partial phrases use current context',()=>{assert.equal(nav('返回上一组练习‘','P14',5)?.index,4);assert.equal(nav('返回上一组练习','P14',5)?.chapter,'P14');assert.equal(nav('第六组练习','P14',2)?.index,5);assert.equal(nav('不要返回上一组','P14',5),null);});
test('parts use local group numbers and respect boundaries',()=>{assert.equal(nav('第四课第二部分第三组','P12',0)?.index,5);assert.equal(nav('第二部分第二组','P14',0)?.index,4);assert.ok(nav('上一组','P14',0)?.error);assert.ok(nav('第二部分第十组','P14',0)?.error);});

test('content requests and drum chapter end resolve without restarting',()=>{assert.equal(nav('回到教学欢乐颂中段的章节','P15',7)?.chapter,'P13');assert.equal(nav('下一组练习','P15',17)?.chapter,'P16');});

test('Mary content routes to three-note lesson',()=>assert.equal(nav('回到玛丽有只小羔羊的章节','P16',0)?.chapter,'P12'));
