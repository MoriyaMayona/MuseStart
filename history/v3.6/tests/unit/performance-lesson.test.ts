import {test} from 'node:test';import assert from 'node:assert/strict';import {pulseLesson,pulseFeedback,rhythmExercises,melodyExercises,exerciseFeedback,exerciseBank,exerciseInstruction,chordFeedback,durationSpeech,threeNoteExercises,performanceCourses,performanceIds,connectionExercises,fullMelodyExercises,capstoneExercises,odeComplete,solfegeMelodySpeech,performanceNavigation,playingKeys,afterDemonstration,encourage,rhythmSections} from '../../src/performance-lesson.ts';
test('four bar same note lesson preserves real long durations',()=>{assert.equal(pulseLesson.beats,16);assert.equal(pulseLesson.notes.length,8);assert.equal(pulseLesson.notes.at(-1)!.beat,12);assert.match(pulseFeedback(pulseLesson.notes),/8个起音接近示范，8个按住时长接近示范/);});
test('missing and extra notes never count one reference twice',()=>{assert.match(pulseFeedback([]),/还有8个示范位置/);assert.match(pulseFeedback([{beat:0,duration:.65},{beat:.01,duration:.65}]),/匹配到1个/);assert.match(pulseFeedback([{beat:100,duration:1}]),/匹配到0个/);});

test('two courses contain eight real exercises and Ode starts E E F G',()=>{assert.equal(rhythmExercises.length,41);assert.equal(melodyExercises.length,8);assert.deepEqual(melodyExercises[0].notes.slice(0,4).map(n=>n.key),[9,9,10,11]);for(const e of [...rhythmExercises,...melodyExercises])assert.ok(e.notes.every(n=>n.beat>=0&&n.beat+n.duration<=(e.totalBeats??16)));});
test('strong encouragement only follows complete original match',()=>{const target=[{beat:0,duration:.7,midi:64}];assert.equal(exerciseFeedback(target,target).correct,true);assert.ok(exerciseFeedback(target,target).text.length>0);assert.equal(exerciseFeedback([{...target[0],midi:65}],target).correct,false);assert.equal(exerciseFeedback(target,target,false).correct,false);});

test('legacy course aliases expose current actionable exercise groups',()=>{for(const id of ['P01','P02','P03','P04','P05']){assert.equal(exerciseBank(id).length,id==='P01'?41:id==='P03'?18:id==='P05'?4:8);for(const group of exerciseBank(id))assert.ok(exerciseInstruction(group).includes(group.lessonOnly?'播放键':'录制键'));}assert.ok(exerciseBank('P03').every(e=>e.creative||e.bits?.length===32&&e.bits.includes('1')));assert.ok(exerciseBank('P04').every(e=>e.chords&&e.chords.length>=1));assert.ok(exerciseBank('P05').every(e=>e.reference||e.backingNotes?.length||e.backingChords?.length));});
test('chord praise requires actual matching slot and timing without duplicates',()=>{const target=[{beat:0,slot:0},{beat:4,slot:5}];assert.match(chordFeedback(target,target,true),/和弦|换/);assert.doesNotMatch(chordFeedback([target[0],target[0]],target,true),/太棒了/);assert.doesNotMatch(chordFeedback(target,target,false),/太棒了/);});

test('rhythm is four then three then independent dotted lessons then varied combinations',()=>{assert.equal(rhythmExercises.length,41);assert.ok(rhythmExercises.every(e=>['4/4','3/4'].includes(e.meter!)));assert.ok(rhythmExercises.slice(0,12).every(e=>e.meter==='4/4'&&!e.phase?.includes('附点')));assert.ok(rhythmExercises.slice(12,20).every(e=>e.meter==='3/4'&&!e.phase?.includes('附点')));assert.ok(rhythmExercises.slice(20,22).every(e=>e.lessonOnly));assert.match(rhythmExercises[20].teaching!,/不是固定增加一拍/);assert.match(rhythmExercises[21].teaching!,/听感相同/);assert.ok(rhythmExercises.every(e=>Math.abs(e.notes.reduce((sum,n)=>sum+(n.beats??0),0)-e.totalBeats!)<1e-6));});

test('three note course only uses do re mi; phrase demos do not repeat to fill four bars',()=>{assert.equal(threeNoteExercises.length,8);assert.ok(threeNoteExercises.every(e=>e.notes.every(n=>[7,8,9].includes(n.key))));assert.equal(melodyExercises[0].notes.length,4);assert.equal(melodyExercises[0].totalBeats,4);assert.equal(melodyExercises[4].notes.length,8);});

test('nine active stages retire the duplicate chapter and retain historical assets',()=>{assert.equal(performanceCourses.length,9);assert.deepEqual(performanceIds,['P11','P12','P13','P14','P15','P16','P17','P19','P20']);assert.equal(performanceIds.reduce((n,id)=>n+exerciseBank(id).length,0),112);assert.ok(connectionExercises.some(e=>e.totalBeats!>16));assert.ok(fullMelodyExercises.some(e=>e.totalBeats===32));assert.deepEqual(capstoneExercises.slice(0,3).map(e=>e.track),['melody','drums','chords']);assert.ok(capstoneExercises.slice(3).every(e=>e.review));});

test('simple rhythm uses compact timing and names actual key without premature dotted concept',()=>{const text=afterDemonstration(rhythmExercises[0]);assert.match(text,/第8键哆/);assert.match(text,/每个音1拍，共4个音/);assert.doesNotMatch(text,/附点|第16个|按播放键/);assert.ok(text.length<90);assert.match(afterDemonstration(rhythmExercises[22]),/附点/);});
test('rhythm uses non-repeated neighboring bars and requested dotted targets',()=>{assert.deepEqual(rhythmExercises[9].notes.map(n=>n.beats),[3,1,1,2,1]);assert.deepEqual(rhythmExercises[22].notes.map(n=>n.beats),[1.5,.5,2]);assert.deepEqual(rhythmExercises[23].notes.map(n=>n.beats),[1.5,.5,1.5,.5]);});


test('three-note speech uses solfege then C major physical keys then exploratory and R cue',()=>{const speech=solfegeMelodySpeech(threeNoteExercises[3]);assert.match(speech,/咪、来、哆、来、咪、咪、咪，保持2拍/);assert.match(speech,/哆是顶面从左数第8键/);assert.match(speech,/听按键播报确认位置/);assert.match(speech,/准备好按录制键/);assert.doesNotMatch(speech,/数字音高|三、二、一/);});
test('chapter navigation is local to performance and explicit onboarding is not hijacked',()=>{assert.equal(performanceNavigation('进入第二章','P12'),'P12');assert.equal(performanceNavigation('下一章','P12'),'P13');assert.equal(performanceNavigation('进入引导第二章','P12'),undefined);});
test('incorrect original pitch gets ordinal target and key feedback',()=>{const result=exerciseFeedback([{beat:0,duration:.7,midi:62}],[{beat:0,duration:.7,midi:64,key:9}]);assert.match(result.text,/第1个音，应该是咪，第10键/);assert.equal(result.correct,false);});

test('six rhythm section entries cover every group once',()=>{const sections=rhythmSections();assert.equal(sections.length,6);assert.deepEqual(sections.flatMap(s=>Array.from({length:s.end-s.start+1},(_,i)=>s.start+i)),Array.from({length:41},(_,i)=>i));});
test('encouragement rotates without consecutive repetition',()=>{const lines=Array.from({length:6},()=>encourage('melody'));assert.equal(new Set(lines).size,6);for(let i=1;i<lines.length;i++)assert.notEqual(lines[i],lines[i-1]);});

 test('Ode solfege preserves dotted and half beat lengths and rest before exploratory cue',()=>{
 const text=solfegeMelodySpeech(fullMelodyExercises[6]);assert.match(text,/咪、咪、发、嗦/);assert.match(text,/保持一拍半/);assert.match(text,/保持半拍/);assert.match(text,/发是顶面从左数第11键/);assert.doesNotMatch(text,/换课请告诉助手/);
 assert.doesNotMatch(solfegeMelodySpeech(connectionExercises[2]),/休息4拍/);
 });
 test('polite and explicit performance chapter requests stay in performance',()=>{for(const text of ['请带我进入第二章','我想进入第二章','进入演奏教学第二章','帮我跳到第二课吧'])assert.equal(performanceNavigation(text,'P14'),'P12');assert.equal(performanceNavigation('请带我进入下一章','P12'),'P13');});

test('Ode progresses in score order without inserted rest and concludes with complete 16 bars',()=>{
 assert.deepEqual(connectionExercises.map(e=>e.totalBeats),[8,8,16,8,8,16,32,32]);
 assert.equal(odeComplete.totalBeats,64);assert.deepEqual(odeComplete.notes.filter(n=>n.beat>=28&&n.beat<32).map(n=>n.key),[8,7,7]);assert.deepEqual(odeComplete.notes.filter(n=>n.beat>=60).map(n=>n.key),[8,7,7]);assert.equal(fullMelodyExercises[5],odeComplete);
 assert.deepEqual(odeComplete.notes.filter(n=>n.beat>=32&&n.beat<36).map(n=>n.key),[8,8,9,7]);
 assert.deepEqual(odeComplete.notes.filter(n=>n.beat>=36&&n.beat<40).map(n=>n.beats),[1,.5,.5,1,1]);
 assert.equal(odeComplete.notes.find(n=>n.beat===46)?.key,4);
 for(const e of [...connectionExercises,...fullMelodyExercises]){assert.equal(e.notes.reduce((sum,n)=>sum+n.beats!,0),e.totalBeats);for(let i=1;i<e.notes.length;i++)assert.equal(e.notes[i].beat,e.notes[i-1].beat+e.notes[i-1].beats!);}
 assert.equal(capstoneExercises[0].totalBeats,64);assert.match(fullMelodyExercises[0].title,/9至10/);assert.ok(fullMelodyExercises.slice(6).every(e=>e.optional));assert.ok(fullMelodyExercises.slice(0,6).every(e=>!e.optional));
});

test('recording tutorials contain practical recording and review with explicit continuation',()=>{for(const id of ['P19','P20']){assert.ok(exerciseBank(id).some(e=>e.workshop&&!e.review));assert.ok(exerciseBank(id).some(e=>e.workshop&&e.review));assert.ok(exerciseBank(id).filter(e=>e.lessonOnly).every(e=>e.teaching?.includes('双击播放键')));assert.match(exerciseBank(id).at(-1)!.teaching!,/双击播放键/);}assert.equal(performanceNavigation('进入第八课','P17'),'P19');assert.equal(performanceNavigation('进入第九课','P19'),'P20');});

test('hands-on course names are distinct from formal recording mode requests',()=>{assert.equal(performanceNavigation('进入分轨录制入门'),'P19');assert.equal(performanceNavigation('进入自由演奏教学'),'P20');assert.equal(performanceNavigation('进入自由演奏模式'),undefined);assert.equal(performanceNavigation('进入分轨录制模式'),undefined);assert.equal(performanceNavigation('下一章','P17'),'P19');assert.ok(!performanceIds.includes('P18'));});

test('both workshops conclude with actionable new-section practice before the exit group',()=>{for(const id of ['P19','P20']){const e=exerciseBank(id).at(-2)!;assert.ok(e.workshop&&!e.lessonOnly);assert.match(e.teaching!,/新增下一段/);assert.match(e.teaching!,/确认.*不开录/);assert.match(e.teaching!,/回听全曲/);assert.match(e.teaching!,/录制键/);assert.match(exerciseBank(id).at(-1)!.title,/完成/);}assert.match(exerciseBank('P19').at(-2)!.teaching!,/可以与上一段不同/);assert.match(exerciseBank('P20').at(-2)!.teaching!,/不再询问参数/);});
