from pathlib import Path
p=Path(__file__).parent
f=p/'static/workstation-assistant.mjs';s=f.read_text(encoding='utf-8')
s=s.replace("voice.stopFence();notice(guideReply);return}","voice.stopFence();notice(guideReply);return true}")
s=s.replace("controller.batch(local).then(results=>showResults(results));return}","controller.batch(local).then(results=>showResults(results));return true}")
s=s.replace("或助手声音小一点。');return}","或助手声音小一点。');return true}")
s=s.replace("voice.speak('已停止所有音乐。')}})}},", "voice.speak('已停止所有音乐。')}});return true}},")
s=s.replace("new KeyGuide({voice,state:", "new KeyGuide({voice,onExit:()=>{if(window.SongLesson?.active())void SongLesson.action('exit','silent');if(controller.tutorial())void controller.apply('exit_tutorial',{})},state:")
s=s.replace('./key-guide.mjs?v=repeat-fix-3','./key-guide.mjs?v=free-play-4').replace('./doubao.mjs?v=mic-recovery-1','./doubao.mjs?v=free-play-4')
f.write_text(s,encoding='utf-8')
f=p/'js/doubao-bootstrap.js';s=f.read_text(encoding='utf-8').replace('workstation-assistant.mjs?v=repeat-fix-3','workstation-assistant.mjs?v=free-play-4');f.write_text(s,encoding='utf-8')
f=p/'index.html';s=f.read_text(encoding='utf-8').replace('doubao-bootstrap.js?v=repeat-fix-3','doubao-bootstrap.js?v=free-play-4').replace('song-lesson.js?v=key-guide-2','song-lesson.js?v=free-play-4');f.write_text(s,encoding='utf-8')
