const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const context={window:{}};vm.createContext(context);vm.runInContext(fs.readFileSync(__dirname+'/js/chord-data.js','utf8'),context);
const source=context.window.ChordData;
const chords=[{slot:1,name:'C',pcs:[0,4,7]},{slot:2,name:'Dm',pcs:[2,5,9]},{slot:3,name:'Em',pcs:[4,7,11]},{slot:4,name:'F',pcs:[5,9,0]},{slot:5,name:'G',pcs:[7,11,2]},{slot:6,name:'Am',pcs:[9,0,4]},{slot:7,name:'Bdim',pcs:[11,2,5]},{slot:8,name:'G7',pcs:[7,11,2,5]}];
const songs=source.lessons.map((song,id)=>{
 const bars=Array.from({length:song.bars},(_,bar)=>{
  const start=bar*4,end=start+4,notes=song.melody.filter(n=>n[0]<end&&n[0]+n[1]>start);
  const reference=song.chords.filter(c=>c.start<end&&c.start>=start).map(c=>({beat:c.start-start+1,name:c.name}));
  if(!reference.length){const c=[...song.chords].reverse().find(c=>c.start<=start);if(c)reference.push({beat:1,name:c.name})}
  const ranked=chords.map(c=>({...c,score:notes.reduce((v,[t,d,m])=>v+(c.pcs.includes(m%12)?Math.max(0,Math.min(end,t+d)-Math.max(start,t)):0),0)})).sort((a,b)=>b.score-a.score);
  const alternatives=ranked.filter(c=>!reference.some(r=>r.name===c.name)).slice(0,2).map(c=>({slot:c.slot,name:c.name,reason:'包含本小节部分旋律音，适合作为对比候选；并非唯一答案'}));
  assert(notes.length>0);return {number:bar+1,notes:notes.map(([at,duration,midi])=>({at:at-start,duration,midi})),reference,alternatives,invitation:'也可以尝试其余和弦键，比较稳定或紧张的感觉，再决定保留哪一个。'};
 });
 return {id,title:song.name||song.title||['小星星','欢乐颂'][id],bpm:song.bpm,meter:'4/4',status:'源MIDI已核对；候选为规则生成草案，待整曲试听审阅',bars};
});
const data={version:1,source:'当前项目chord-data.js原MIDI数据',note:'保留原参考和弦；备选仅按旋律共同音加权，不等于已审定编配',songs};
fs.writeFileSync(__dirname+'/static/lesson-content.json',JSON.stringify(data,null,2));
const lines=['# 两首曲目逐小节内容草案','', '原参考和弦取自当前项目MIDI。备选由旋律音持续时间加权产生，仅供试听对比，不是唯一答案；尚未完成音乐审阅。',''];
for(const s of songs){lines.push('## '+s.title,'',`${s.bars.length}小节，4/4，原速度${s.bpm} BPM。`,'','| 小节 | 原参考和弦（拍位） | 对比候选 |','|---|---|---|');for(const b of s.bars)lines.push(`| ${b.number} | ${b.reference.map(c=>c.beat+'拍 '+c.name).join(' → ')} | ${b.alternatives.map(c=>c.slot+'键 '+c.name).join(' / ')} |`);lines.push('')}
fs.writeFileSync(__dirname+'/docs/两曲逐小节教学内容草案.md',lines.join('\n'));
assert.equal(songs.length,2);console.log('PASS: 两首源MIDI逐小节内容生成，'+songs.map(s=>s.title+' '+s.bars.length+'小节').join('；'));
