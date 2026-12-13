import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextPanelChapter,wrongGuideAction,panelOrder,GuideReminder,chordSpeech} from '../../src/onboarding.ts';
test('panel exploration visits front then top then left exactly once',()=>{assert.deepEqual(panelOrder,['G01','G04','G03','G02','G06','G07','G05']);for(let i=0;i<panelOrder.length;i++)assert.equal(nextPanelChapter(panelOrder[i]),panelOrder[i+1]);assert.equal(nextPanelChapter('unknown'),undefined);});
test('wrong control reports actual location and target without fabricated distance',()=>{const text=wrongGuideAction('chordKey','volumeKnob');assert.match(text,/机身左侧面/);assert.match(text,/前面板从左数第二/);assert.doesNotMatch(text,/厘米|掌握/);});

test('silence reminder is once per real unfinished target and never claims mastery',()=>{
 const reminder=new GuideReminder(),session:any={id:'attempt',source:{chapterId:'G02'},heard:true,observations:[]};const first=reminder.offer(session);assert.match(first!,/左侧七音组/);assert.equal(reminder.offer(session),null);session.observations.push({status:'observed',message:'guide-action:leftKey'});const next=reminder.offer(session);assert.match(next!,/已经体验了左侧七音组/);assert.match(next!,/右侧七音组/);assert.doesNotMatch(next!,/掌握/);session.observations.push({status:'observed',message:'guide-action:rightKey'});assert.equal(reminder.offer(session),null);
});
test('spoken chord uses actual root and intervals with Chinese fixed pitch names',()=>{assert.match(chordSpeech(0,0,[0,4,7]),/哆、咪、嗦/);assert.match(chordSpeech(1,2,[0,3,7]),/来、发、拉/);});
