from pathlib import Path
import re
R=Path(__file__).parent
p=R/'js/app.js';s=p.read_text(encoding='utf-8')
s=s.replace("function groove(s=S){return s.matrixEnabled&&window.ProjectStudio?ProjectStudio.groove(s):grooves(s)[s.drum]}","""function groove(s=S){if(s.matrixEnabled&&window.ProjectStudio)return ProjectStudio.groove(s);const g=grooves(s)[s.drum],target=pulses(s.meter)*96;if(g.meter.join('/')===s.meter)return g;return {...g,meter:s.meter.split('/').map(Number),beatTicks:96,barTicks:target,events:g.events.map(e=>({...e,tick:Math.floor(e.tick/g.barTicks)*target+Math.round((e.tick%g.barTicks)/g.barTicks*target)}))};}""")
s=s.replace("function meter(s,part){return ['chords','metronome','midi','song'].includes(part)?s.meter:groove(s).meter.join('/')}","function meter(s,part){return s.meter}")
s=re.sub(r"if\(part==='ensemble'&&S\.meter!==groove\(\)\.meter\.join\('/'\)\)\{notify\('error',\{message:.*?return false\}","",s)
s=s.replace("if(S.mode==='ensemble')S.meter=groove().meter.join('/')", "")
s=s.replace("if(action==='drum'&&S.mode==='ensemble')S.meter=groove().meter.join('/')", "")
s=s.replace("if(run?.part==='ensemble'&&S.meter!==groove().meter.join('/'))stop('incompatible');", "")
s=s.replace("(S.mode==='chords'?S.meter:groove().meter.join('/'))+' · '+(S.mode==='chords'?'和弦拍号':'拍号随鼓点匹配')", "S.meter+' · 全部声部共用拍号、速度与时间轴'")
s=s.replace("g.description+' · '+g.meter.join('/')+' · '+g.bars+'小节'", "g.description+' · 当前共用 '+S.meter+'（素材原拍号 '+g.meter.join('/')+'） · '+g.bars+'小节'")
s=s.replace("JSON.stringify([S.style,S.drum,pending('drum')])", "JSON.stringify([S.style,S.drum,S.meter,pending('drum')])")
s=s.replace("compatibility:()=>S.meter===groove().meter.join('/')", "compatibility:()=>true")
p.write_text(s,encoding='utf-8')
p=R/'index.html';s=p.read_text(encoding='utf-8');tonic='<label>主音<select id="tonic"></select></label>';scale='<label>调式<select id="scale"></select></label>';meter=re.search(r'<label>拍号<select id="meter">.*?</select></label>',s).group();s=s.replace(tonic,'').replace(scale,'').replace(meter,'');s=s.replace('<label>播放模式<select id="mode">',tonic.replace('主音','共同主音')+scale.replace('调式','共同调式')+meter.replace('拍号','共同拍号')+'<label>播放模式<select id="mode">');s=s.replace('<div id="styles" class="styles"></div>','<div id="styles" class="styles"></div><p class="hint">鼓点、和弦、14键旋律与曲目共用拍号、主音和调式。选择风格或鼓点不会另改公共拍号。</p>');p.write_text(s,encoding='utf-8')
p=R/'js/chord-ui.js';s=p.read_text(encoding='utf-8');s=re.sub(r"\$\('compatibility'\)\.textContent=.*?;", "$('compatibility').textContent='';",s);p.write_text(s,encoding='utf-8')
