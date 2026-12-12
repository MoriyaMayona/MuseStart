from pathlib import Path
import json
R=Path(__file__).parent
p=R/'js/project-studio.js';s=p.read_text(encoding='utf-8');s=s.replace("['check','next'].includes(a)","['check','next','repeat'].includes(a)");s=s.replace("if(/^下一步$/.test(s)&&course!==null)","if(/^下一步$/.test(s)&&(course!==null||window.SongLesson?.active()))")
s=s.replace("let m;const instrument=", "let m;if(window.SongLesson?.active()&&/^(重听|再听一次|重复本句)$/.test(s))return call('repeat');const pattern=window.LegacyPatterns?.names.indexOf(s.replace(/^演奏方式/,''));if(s.startsWith('演奏方式')&&pattern>=0)return call('setting','chordPattern='+(pattern-1));const instrument=")
s=s.replace("'extension','lesson'].includes(key)", "'extension','lesson','chordPattern'].includes(key)")
s=s.replace("const choices={meter:","const choices={chordPattern:[-1,0,1,2,3,4,5,6,7],meter:")
s=s.replace('<option value="lesson">曲目</option>', '<option value="lesson">曲目</option><option value="chordPattern">和弦演奏方式</option>')
p.write_text(s,encoding='utf-8')
p=R/'js/app.js';s=p.read_text(encoding='utf-8');s=s.replace("const c=part==='song'?ProjectStudio.harmony", "const c=part==='song'&&!r.manualChordOverride?ProjectStudio.harmony")
s=s.replace("if(action==='chord'||action==='chordPattern'){", "if(action==='chord'||action==='chordPattern'){if(run.part==='song'&&action==='chord')run.manualChordOverride=true;")
p.write_text(s,encoding='utf-8')
p=R/'static/tools.json';a=json.loads(p.read_text(encoding='utf-8'))
for t in a:
 if t['name']=='studio_action' and 'repeat' not in t['parameters']['properties']['action']['enum']:t['parameters']['properties']['action']['enum'].append('repeat')
p.write_text(json.dumps(a,ensure_ascii=False,indent=2),encoding='utf-8')
p=R/'docs/豆包产品知识.md';s=p.read_text(encoding='utf-8');s+='''

## 当前即时演奏与曲目课更新（优先规则）
和弦风格直接使用原版tick/adaptedTick十风格；演奏方式chordPattern=-1跟随原版风格，0同时弹、1上行、2下行、3往返、4为1535、5为1353、6为13(35)(35)、7低音与上方音组交替。八种方式直接取自旧版core.mjs/audio.mjs，不是临时新编。用studio_action setting value="chordPattern=4"等选择。knobTarget=chordPattern可以让现有MCP参数旋钮选择方式。
和弦键可随时触发并持续演奏，小节内按键立即换和弦；不再等待下一小节。鼓点预设、矩阵和风格输入立即更新。不要再说等待小节边界。
小星星／欢乐颂曲目教学顺序现改为：两小节旋律分句试听→播报数字→用户按录制键弹本句→检查音序→重复到整段录入→听鼓点示例及讲解→按预设键选经典鼓点→听旧版和弦风格示例及讲解→按经典和弦键→播放整曲→在改编版重复上述流程。基础版C大调4/4流行，改编版D大调3/4旧爵士规则。
studio_action course开始此课，repeat重听当前分句，record toggle录制/检查本句，check/next依真实进度推进。读取project.course中的round/stage/phrase等字段，不能只按旧七步或旧六步课程介绍。只有音序检查通过才写入；教学把录制音高按示范时值整理，原始演奏记录另保留，必须如实告诉用户这有教学量化，而非声称完整实时节奏已合格。
''';p.write_text(s,encoding='utf-8')
