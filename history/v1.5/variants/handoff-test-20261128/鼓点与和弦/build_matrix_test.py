from pathlib import Path
import shutil
R=Path(__file__).parent;dest=R.parents[1]/'点拍_矩阵MEGA测试版_GPIO9-12'
dest.mkdir(exist_ok=True)
for name in ['js','css','static','vendor','docs']:
 shutil.copytree(R/name,dest/name,dirs_exist_ok=True)
for name in ['server.py','launch.py','doubao.py','ark_chat.py','studio_tools.py','studio_config.py','requirements.txt','启动工作台.bat','index.html']:
 shutil.copy2(R/name,dest/name)
# Local-only test uses the existing private configuration; never include it in a shared ZIP.
if (R/'.local/doubao.json').exists():
 (dest/'.local').mkdir(exist_ok=True);shutil.copy2(R/'.local/doubao.json',dest/'.local/doubao.json')
(dest/'.env').write_text('PORT=8788\n',encoding='utf-8')
(dest/'.gitignore').write_text('.local/\n__pycache__/\n*.log\n',encoding='utf-8')
p=dest/'js/hardware.js';s=p.read_text(encoding='utf-8-sig')
s=s.replace("let msg;try{msg=JSON.parse(line)}catch{return}","""const legacy=window.MatrixTestInput.parse(line);if(legacy){ready=true;clearTimeout(timer);status('已连接32键矩阵 · GPIO9/10、11/12 · D32协议');void window.ProjectStudio.hardware(legacy).catch(e=>status(e.message));return;}let msg;try{msg=JSON.parse(line)}catch{return}""")
p.write_text(s,encoding='utf-8')
(dest/'js/matrix-test-input.js').write_text("""// Existing D32 firmware order: reverse each group of eight once, in the page.
(()=>{function parse(line){const m=line.trim().match(/^D32,([01]{32})$/);if(!m)return null;return {type:'matrix',bits:Array.from({length:4},(_,r)=>m[1].slice(r*8,r*8+8).split('').reverse().join('')).join('')}}window.MatrixTestInput={parse};if(typeof module!=='undefined')module.exports={parse}})();
""",encoding='utf-8')
p=dest/'index.html';s=p.read_text(encoding='utf-8');s=s.replace('<script src="js/hardware.js">','<script src="js/matrix-test-input.js"></script><script src="js/hardware.js">');s=s.replace('鼓点与和弦 伴奏工作台','点拍 · 矩阵与MEGA测试版');s=s.replace('连接实体控制器','连接ESP32鼓点矩阵');s=s.replace('实体控制器 · 风格、鼓点与音色','测试硬件 · 32键矩阵＋MEGA14键');s=s.replace('未连接 · 请先烧录 ESP 程序，再连接 USB 数据线。','未连接 · ESP32：MCP1 SDA9/SCL10，MCP2 SDA11/SCL12。');s=s.replace('<span id="meterNote">','<p>独立测试版：ESP32只接32键矩阵，14琴键接MEGA。其他硬件暂未接入，仍可用屏幕和语音操作。</p><span id="meterNote">');p.write_text(s,encoding='utf-8')
# Firmware is the known legacy D32 scanner with only the four GPIO constants changed.
old=R.parents[1]/'DianPai/Drum32Test/Drum32Test/Drum32Test.ino';s=old.read_text(encoding='utf-8-sig');s=s.replace('8,10}', '9,11}').replace('9,11}', '10,12}',1) if False else s.replace('8,10}', '9,11}').replace('SCL_P[2]={\n9,11}', 'SCL_P[2]={\n10,12}')
fw=dest/'firmware/Drum32_GPIO9_12';fw.mkdir(parents=True,exist_ok=True);(fw/'Drum32_GPIO9_12.ino').write_text(s,encoding='utf-8')
mega=dest/'firmware/MEGA14';mega.mkdir(exist_ok=True);shutil.copy2(R.parents[1]/'DianPai/Hardware/MEGA14/MEGA14.ino',mega/'MEGA14.ino')
print(dest)
