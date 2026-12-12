from pathlib import Path
R=Path(__file__).parent
p=R/'js/app.js';s=p.read_text(encoding='utf-8');s=s.replace('for(const v of drumOnly?drumVoices:chordVoices)', "for(const v of action==='style'?[...drumVoices,...chordVoices]:drumOnly?drumVoices:chordVoices)")
s=s.replace("run.pending=false;run.awaiting=false;liveEpoch++", "run.pending=Object.keys(S).some(k=>!['volume','metroVolume','demoMelody','demoChords'].includes(k)&&run.actual[k]!==S[k]);run.awaiting=false;liveEpoch++")
s=s.replace("run.cycle=cycle(S,'ensemble')}liveChange(action);return true", "run.cycle=cycle(S,'ensemble')}return true")
s=s.replace("const token=generation,snapshot={...r.actual}", "const token=generation,epoch=liveEpoch,snapshot={...r.actual}")
s=s.replace("if(token!==generation||!run)return;r.audible=", "if(token!==generation||epoch!==liveEpoch||!run)return;r.audible=")
s=s.replace("window.Workstation={async playPhrase", """window.Workstation={async playChordExample(bars=2){stop('replaced');const token=generation;await audio();if(token!==generation)return false;freshBus();ChordRules.reset();const start=ctx.currentTime+.04,n=pulses(S.meter);for(let bar=0;bar<bars;bar++)for(let half=0;half<n*2;half++){const c=ProjectStudio.harmony(S,bar,half/2);LegacyPatterns.emit(S,c,half,start+(bar*n+half/2)*60/S.bpm,(...args)=>chordSound(S,...args))}later(start+bars*n*60/S.bpm,()=>{silence();notify('phrase-complete')});notify('chord-example');return true},async playPhrase""")
p.write_text(s,encoding='utf-8')
p=R/'js/project-studio.js';s=p.read_text(encoding='utf-8');s=s.replace("if(window.SongLesson&&(a==='course'||SongLesson.active()&&['check','next'].includes(a)))", "if(window.SongLesson&&(a==='course'||SongLesson.active()&&(['check','next'].includes(a)||a==='record'&&['toggle','stop'].includes(v))))")
s=s.replace("if(a==='play_song'){await W.operate('matrixEnabled',true);", "if(a==='play_song'){")
p.write_text(s,encoding='utf-8')
p=R/'index.html';s=p.read_text(encoding='utf-8');s=s.replace('<script src="js/project-serial.js">','<script src="js/song-lesson.js"></script><script src="js/project-serial.js">');s=s.replace('循环中在下一小节切换。','播放中立即切换。');p.write_text(s,encoding='utf-8')
