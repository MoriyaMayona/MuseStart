from pathlib import Path
R=Path(__file__).parent
p=R/'js/project-studio.js';s=p.read_text(encoding='utf-8');start=s.index("const style=document.createElement('style');");end=s.index('\n',start);line=s[start:end];css=line.split("style.textContent='",1)[1].split("';document.head",1)[0];p_css=R/'css/app.css';p_css.write_text(p_css.read_text(encoding='utf-8')+'\n'+css+'\n',encoding='utf-8');s=s[:start]+s[end:]
s=s.replace("if(/^(开始曲目教学|教我小星星|教我欢乐颂)$/.test(s))return call('course');", "if(/^教我(小星星|欢乐颂)$/.test(s))return [...call('song',s),...call('course')];if(/^开始曲目教学$/.test(s))return call('course');")
s=s.replace("if(a==='course'){course=", "if(a==='course'){lastPlayed=[];course=")
p.write_text(s,encoding='utf-8')
p=R/'js/app.js';s=p.read_text(encoding='utf-8');s=s.replace("S[action]=+value;if(action==='drum'", "S[action]=+value;if(action==='drum')S.matrixEnabled=false;if(action==='drum'");p.write_text(s,encoding='utf-8')
# Clearly distinguish the existing general course from the new song-specific course.
p=R/'index.html';s=p.read_text(encoding='utf-8');s=s.replace('id="lesson">开始教学','id="lesson">基础操作教学');p.write_text(s,encoding='utf-8')
