/* Pitch order is checked; this is guidance, not a performance examination. */
(()=>{'use strict';
const syllables=['哆','来','咪','发','嗦','拉','西'];
function key(index,midi){return window.KeyGuide?.describe(index,midi)||{number:index+1,syllable:syllables[index%7]}}
function guide(notes){return notes.map(n=>{const k=key(n[3],n[2]);return '第'+k.number+'键，'+k.syllable+(n[1]>=1.8&&n[1]<=2.1?'，二分音符，按住持续两拍，第二拍结束时松开':n[1]>=.9&&n[1]<=1.1?'，四分音符，持续一拍':'')}).join('；')+'。'}
function assess(events,expected){const actual=events.filter(n=>n.midi!==undefined),first=actual.findIndex((n,i)=>!expected[i]||n.midi!==expected[i][2]);let at=first;if(at<0&&actual.length!==expected.length)at=Math.min(actual.length,expected.length);const correct=at<0;
 const rhythm=correct&&actual.every((n,i)=>Math.abs(n.start-expected[i][0])<=.65);
 let text;if(correct)text='音高顺序弹对了，很好！'+(rhythm?'':'接下来可以继续跟节拍器练习节奏。');else if(at>=actual.length){text='前'+at+'个音的顺序一致，还有音没有录全，可以再试一次。'}else if(!expected[at])text='这次多录了音，可以再试一次。';else{const k=key(expected[at][3],expected[at][2]);text='第'+(at+1)+'个音与示范不同，应是第'+k.number+'键，'+k.syllable+'。可以再试一次。'}
 return {correct,rhythm,expectedCount:expected.length,actualCount:actual.length,firstDifference:correct?null:at+1,text};}
window.CourseTutor={guide,assess,key};
})();
