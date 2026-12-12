/* Drums are named, not assigned solfege; chord feedback describes the actual voicing. */
(()=>{
const W=Workstation,drums=[['开镲','声音较长、较亮，可在节奏中形成强调。'],['闭镲','声音短促，常帮助听清细分位置。'],['拍手','清楚的拍击声，可强调节奏位置。'],['底鼓','低频击打声，可帮助建立节拍支撑。']];
const syllables=['哆','升哆','来','降咪','咪','发','升发','嗦','降拉','拉','降西','西'];
const qualities={'0,4,7':'大三和弦','0,3,7':'小三和弦','0,3,6':'减三和弦','0,4,7,10':'属七和弦','0,4,7,11':'大七和弦','0,3,7,10':'小七和弦'};
let context='',timer,sequence=0;const introduced=new Set();
function clear(){clearTimeout(timer);sequence++}
function say(text){const token=++sequence;clearTimeout(timer);timer=setTimeout(()=>{if(token!==sequence||!SongLesson.active()||SongLesson.recording())return;window.dispatchEvent(new CustomEvent('hardware-notice',{detail:{text,lesson:true,feedback:true}}))},220)}
function explain(key){const full=SongLesson.preference()!=='explore'&&!introduced.has(key);introduced.add(key);return full}
window.addEventListener('lesson-state',e=>{const s=e.detail.state,next=s?s.song+':'+s.stageId:'';if(next!==context){context=next;introduced.clear();clear()}if(!s||s.recording)clear()});
window.addEventListener('workstation',e=>{if(!window.SongLesson?.active()||SongLesson.recording())return;const x=e.detail,s=W.getState().selected;
 if(x.type==='change'&&['bpm','tonic','scale','meter','tone','kit','volume','style'].includes(x.action)){
 const labels={bpm:'速度',tonic:'主音',scale:'调式',meter:'拍号',tone:'乐器音色',kit:'鼓组音色',volume:'总音量',style:'风格'},catalog=W.catalog();let value=s[x.action];
 if(x.action==='tonic')value=['C','升C','D','降E','E','F','升F','G','降A','A','降B','B'][value];
 if(x.action==='style')value=catalog.styles.find(v=>v.id===value)?.name||value;
 if(x.action==='bpm')value+='拍每分钟';if(x.action==='volume')value='百分之'+value;if(x.action==='tone')value=SampleBank.instruments.find(v=>v.id===value)?.name||value;if(x.action==='kit')value=catalog.kits.find(v=>v.id===value)?.name||value;
 say(labels[x.action]+'已设为'+value+'。'+(SongLesson.preference()==='explore'?'':'可以说播放示范听变化，再试另一种设置。'));
 }
 if(x.type==='piano-on'&&SongLesson.state()?.stageId==='explore'&&x.index===7&&explain('found-tonic'))say('找到了，右组第一键，主音哆。可以再试旁边的键；准备好按继续，从旋律开始学习。');
 if(x.type==='change'&&x.action==='matrixBits'&&SongLesson.state()?.stageId==='edit')say('鼓点图案已更新。说播放示范听变化，也可以继续编辑其他位置。');
 if(x.type==='drum-audition'){const [name,description]=drums[x.row];say(name+'。'+(explain('drum'+x.row)?description+'鼓声没有固定唱名，我们用名称辨认。':''));}
 if(x.type==='change'&&x.action==='drum'){const style=W.catalog().styles.find(v=>v.id===s.style)?.name||'';say(style+'，鼓点预设'+(s.drum+1)+'。'+(explain('preset'+s.drum)?'可以换另一个预设比较，说一起播放，听它与个人旋律的整首合奏。':''));}
 if(x.type==='change'&&x.action==='chord'){const chord=ChordRules.harmony(s,s.chord),tones=chord.intervals.map(n=>syllables[((chord.root+n-s.tonic)%12+12)%12]).join('、');say(chord.name+'，'+(qualities[chord.intervals.join(',')]||'和弦')+'，组成音唱名：'+tones+'。'+(explain('chord-introduction')?'可以试其他和弦，比较稳定和紧张；准备好按录制，留下自己的选择。':''));}
 });
window.addEventListener('teaching-playback',e=>{if(SongLesson.active())say(e.detail.paused?'音乐已暂停。再按播放键继续，也可以先提问。':'音乐已继续播放。可以跟着演奏，或按播放键暂停。')});
window.LessonFeedback={clear};
})();
