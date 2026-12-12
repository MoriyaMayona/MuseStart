from pathlib import Path
R=Path(__file__).parent
p=R/'js/project-studio.js';s=p.read_text(encoding='utf-8')
s=s.replace("const s=selected();$('knobTarget')", "const s=selected();$('knobTarget')")
s=s.replace("b.dataset.align=String(!physical||physical[i]===s.matrixBits[i]);", "b.dataset.align=String(!physical||physical[i]===s.matrixBits[i]);b.dataset.unused=String(i%8>=cells(s));b.setAttribute('aria-label',rows[i>>3]+'第'+(i%8+1)+'格'+(i%8>=cells(s)?'，当前拍号未使用':''));")
start=s.index("const [n,d]=s.meter.split('/').map(Number);$('gridTime').textContent=");end=s.index(';',start)
s=s[:start]+"const count=cells(s);$('gridTime').textContent=`${s.meter}：当前使用每行前${count}格。4/4每格八分音符；3/4与6/8使用6格、每格八分音符，后两格不发声。9/8与12/8每格一个附点大拍。5/4与6/4每格四分音符。未用格的实体状态保留，不删除。`"+s[end:]
s=s.replace("function groove(s){", "function cells(s){const [n,d]=s.meter.split('/').map(Number);return d===4?(n<=4?n*2:n):(n<=8?n:n/3)}\nfunction groove(s){")
s=s.replace("v==='1'?[{tick:(i%8)*barTicks/8", "v==='1'&&i%8<cells(s)?[{tick:(i%8)*barTicks/cells(s)")
p.write_text(s,encoding='utf-8')
p=R/'css/app.css';p.write_text(p.read_text(encoding='utf-8')+'\n#matrixGrid button[data-unused="true"]{opacity:.45}\n',encoding='utf-8')
p=R/'新版教学与使用说明.md';s=p.read_text(encoding='utf-8');a=s.index('现版矩阵8格均分');b=s.index('\n\n',a);s=s[:a]+'现版矩阵最多8格：4/4用8格八分音符，3/4和6/8用前6格八分音符。5/4、6/4每格四分音符；9/8、12/8每格一个附点大拍。未用格灰显、不发声，但实体状态与作品位保留。3/4按三拍分组，6/8按两个附点大拍，不能因同样六格就讲成相同拍感。'+s[b:];p.write_text(s,encoding='utf-8')
p=R/'docs/豆包产品知识.md';s=p.read_text(encoding='utf-8');s+='\n最终矩阵时值规则覆盖上文8格均分描述：4/4八格八分音符；3/4和6/8前六格八分音符、后两格不用；5/4和6/4每格四分音符；9/8和12/8每格一个附点大拍。未用格不发声但不删除状态。\n';p.write_text(s,encoding='utf-8')
