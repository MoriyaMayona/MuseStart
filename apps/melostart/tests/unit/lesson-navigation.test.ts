import {test} from 'node:test';import assert from 'node:assert/strict';import {isNextChapterRequest} from '../../src/lesson-navigation.ts';
test('common chapter requests and completed-course requests are local, with questions excluded',()=>{for(const text of ['下一章','下一个章节','进入下一章节','请带我进入下一章','我学完这课了，进入下一课','这课学完了，进入下一课','下一阶段','换到下一课吧','下节课','这一课结束了，进入下一章','可以进入下一章吗']){assert.equal(isNextChapterRequest(text),true,text);}for(const text of ['下一组','不要进入下一章','下一章讲什么','下一章怎么练','进入引导第二章'])assert.equal(isNextChapterRequest(text),false,text);});

import {isSkipChapterRequest,nextGuideChapter} from '../../src/lesson-navigation.ts';
test('skip requests use pending guide chapter and actual panel order',()=>{assert.ok(isSkipChapterRequest('跳过这一步'));assert.ok(isSkipChapterRequest('请跳过这一章'));assert.equal(isSkipChapterRequest('不要跳过这一步'),false);assert.equal(nextGuideChapter('G04'),'G03');assert.equal(nextGuideChapter('G05'),undefined);});
