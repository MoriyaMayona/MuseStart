from pathlib import Path
R=Path(__file__).parent
p=R/'js/app.js';s=p.read_text(encoding='utf-8');s=s.replace('const S={chordPattern:', 'const S={songReference:false,chordPattern:',1);s=s.replace('const valid={chordPattern:', 'const valid={songReference:[true,false],chordPattern:',1);p.write_text(s,encoding='utf-8')
p=R/'js/project-studio.js';s=p.read_text(encoding='utf-8');s=s.replace("if(useTake&&confirmedTarget==='melody'", "if(useTake&&!s.songReference&&confirmedTarget==='melody'");p.write_text(s,encoding='utf-8')
p=R/'js/song-lesson.js';s=p.read_text(encoding='utf-8');s=s.replace("'本轮完成'];", "'本轮完成','先听改编整曲目标'];")
s=s.replace('songDrums:true,songMelody:true', 'songReference:false,songDrums:true,songMelody:true')
needle="if(stage===7)return begin(round?0:1);"
s=s.replace(needle,"if(stage===7){if(round)return begin(0);busy=true;try{await W.operate('stop');for(const [k,v]of Object.entries({style:'jazz',meter:'3/4',tonic:2,songReference:true}))await W.operate(k,v);await W.operate('stop');stage=8;await W.operate('songPlay');return tell('先听D大调3/4旧爵士风格的改编整曲。听完后再从旋律分句录制开始学习这一版。')}finally{busy=false}}")
s=s.replace("if(x.type==='complete'&&stage===2)", "if(x.type==='complete'&&stage===8){void begin(1);return}if(x.type==='complete'&&stage===2)")
p.write_text(s,encoding='utf-8')
p=R/'tests/live-chords-lesson.cjs';s=p.read_text(encoding='utf-8');s=s.replace("await p.evaluate(()=>SongLesson.action('next'));assert.equal(await p.evaluate(()=>SongLesson.state().round),2)","await p.evaluate(()=>SongLesson.action('next'));await p.waitForFunction(()=>SongLesson.state()?.round===2&&SongLesson.state()?.stage===1,null,{timeout:18000});assert.equal(await p.evaluate(()=>SongLesson.state().round),2)");p.write_text(s,encoding='utf-8')
