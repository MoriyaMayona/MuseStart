from pathlib import Path
R=Path(__file__).parent
p=R/'js/project-studio.js';s=p.read_text(encoding='utf-8');s=s.replace('let recordingBpm=90,','let lessonTakes=[];let recordingBpm=90,',1)
s=s.replace('setLessonMelody(events){recorded=', 'setLessonMelody(events,raw=[]){lessonTakes=structuredClone(raw);recorded=')
s=s.replace('recordingBpm,useTake,confirmedTarget}', 'recordingBpm,useTake,confirmedTarget,lessonTakes}')
s=s.replace('recorded=p.recorded||[];', 'recorded=p.recorded||[];lessonTakes=p.lessonTakes||[];')
s=s.replace('settings:selected(),recorded}', 'settings:selected(),recorded,recordingBpm,useTake,confirmedTarget,lessonTakes}')
s=s.replace("if(/^开始曲目教学$/.test(s))", "if(/^(开始教学|开始曲目教学)$/.test(s))")
p.write_text(s,encoding='utf-8')
p=R/'js/song-lesson.js';s=p.read_text(encoding='utf-8');s=s.replace('ProjectStudio.setLessonMelody(completed)', 'ProjectStudio.setLessonMelody(completed,rawTakes)');p.write_text(s,encoding='utf-8')
p=R/'static/workstation-assistant.mjs';s=p.read_text(encoding='utf-8');s=s.replace("$(id).onclick=async()=>{const result=", "$(id).onclick=async()=>{if(id==='lesson'&&window.SongLesson){await ProjectStudio.action('course');return}const result=");p.write_text(s,encoding='utf-8')
p=R/'index.html';s=p.read_text(encoding='utf-8');s=s.replace('id="lesson">基础操作教学','id="lesson">开始曲目教学');p.write_text(s,encoding='utf-8')
