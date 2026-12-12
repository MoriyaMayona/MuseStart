from pathlib import Path
p=Path(__file__).parent
f=p/'js/hardware.js'
s=f.read_text(encoding='utf-8-sig')
s=s.replace('function receive(line,token){', '''let matrixFrames=0,lastDiagnostic='';
function receive(line,token){
 if(token!==session)return;
 if(/^MCP[12] SDA=/.test(line)||/^ERROR MCP[12]/.test(line)){
   lastDiagnostic=line;
   if(line.includes('ERROR'))status('矩阵硬件故障：'+line+'；检查对应MCP供电、共地及SDA/SCL。两块未就绪时固件不会发送D32。');
   else if(!ready)status('串口已收到诊断：'+line+'；等待32键D32数据');
   return;
 }
''')
s=s.replace("status('已连接32键矩阵 · GPIO8/9、10/11 · D32协议');", "matrixFrames++;status('已收到矩阵数据 '+matrixFrames+' 帧 · 按下 '+[...legacy.bits].filter(x=>x==='1').length+' 键 · GPIO8/9、10/11');")
s=s.replace('port=selected;ready=false;', "port=selected;ready=false;matrixFrames=0;lastDiagnostic='';")
s=s.replace("status('未识别到控制器程序，请断开后检查烧录、USB接口及串口选择')", "status(lastDiagnostic?'未收到32键数据；最近诊断：'+lastDiagnostic+'。请确认两块MCP均READY。':'串口已打开但未收到D32或MCP诊断；请检查固件、115200波特率与串口选择')")
s=s.replace("status('已断开实体控制器');", "window.ProjectStudio?.disconnect();status('已断开实体控制器');")
f.write_text(s,encoding='utf-8')
f=p/'js/project-studio.js'
s=f.read_text(encoding='utf-8-sig')
s=s.replace('<p id="matrixState" role="status"></p>', '<p id="matrixState" role="status"></p><button id="matrixAdopt" disabled>将实体矩阵载入作品</button>')
s=s.replace("'实体与作品已对齐，可以编辑。'", "'实体与作品已对齐，可以编辑；播放后可听到鼓点。'")
s=s.replace("'实体与作品不同：仅对齐高亮位置，未全部对齐前不写入作品。'", "'实体与作品不同：请对齐高亮位置，或点击“将实体矩阵载入作品”使用当前按键状态。'")
s=s.replace("for(let i=0;i<32;i++){const b=$('matrixGrid').children[i];", "$('matrixAdopt').disabled=physical===null;for(let i=0;i<32;i++){const b=$('matrixGrid').children[i];b.dataset.physical=physical===null?'unknown':physical[i];b.title=physical===null?'未收到实体数据':'实体：'+(physical[i]==='1'?'按下':'弹起');")
s=s.replace("if(prior){await bits(physical);evidence.add('matrix')}", "if(prior){await bits(physical);await W.operate('matrixEnabled',true);evidence.add('matrix')}")
s=s.replace("$('matrixUse').onchange=", "$('matrixAdopt').onclick=()=>{if(physical===null)return;saveUndo();bits(physical).then(()=>W.operate('matrixEnabled',true)).then(render).catch(e=>msg(e.message))};\n$('matrixUse').onchange=")
f.write_text(s,encoding='utf-8')
f=p/'index.html'
s=f.read_text(encoding='utf-8-sig').replace('js/hardware.js"','js/hardware.js?v=matrix-feedback-1"').replace('js/project-studio.js"','js/project-studio.js?v=matrix-feedback-1"')
f.write_text(s,encoding='utf-8')
