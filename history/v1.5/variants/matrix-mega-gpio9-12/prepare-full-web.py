from pathlib import Path
p=Path(__file__).parent
f=p/'js/hardware.js';s=f.read_text(encoding='utf-8')
s=s.replace("let matrixFrames=0,lastDiagnostic='';", "let matrixFrames=0,lastDiagnostic='',fullProfile=false,settingTimer=null;const faults=new Map();")
s=s.replace("if(!msg||typeof msg!=='object')return;", """if(!msg||typeof msg!=='object')return;
 if(ready&&fullProfile&&msg.type==='mcp-status'&&Number.isInteger(msg.board)&&msg.board>=0&&msg.board<=2&&typeof msg.healthy==='boolean'){
   if(msg.healthy)faults.delete(msg.board);else faults.set(msg.board,(msg.board===2?'和弦MCP':'矩阵MCP'+(msg.board+1))+'未就绪：SDA'+msg.sda+'/SCL'+msg.scl+'，检测'+msg.detected+'个地址');
   status(faults.size?[...faults.values()].join('；'):'完整控制器已就绪 · 矩阵18/21、40/41 · 和弦8/9');return;
 }
 if(ready&&fullProfile&&window.FullHardwareInput?.valid(msg)){
   if(W.getState().selected[msg.key]===msg.value)return;if(pending>=64){status('旋钮操作过快，请稍后再试');return;}pending++;const epoch=controlsEpoch;
   queue=queue.then(async()=>{if(token!==session||epoch!==controlsEpoch)return;await W.operate(msg.key,msg.value);clearTimeout(settingTimer);settingTimer=setTimeout(()=>{if(token!==session)return;const s=W.getState().selected;announce('共同主音'+['C','升C','D','升D','E','F','升F','G','升G','A','升A','B'][s.tonic]+'，'+s.scale+'，'+s.meter+'拍')},600)}).catch(e=>status('公共音乐设置失败：'+e.message)).finally(()=>pending--);return;
 }
""")
s=s.replace("const first=!ready;ready=true;timbreSupported=", "const first=!ready;ready=true;fullProfile=msg.profile==='full-20261128'&&msg.features?.includes('settings');timbreSupported=")
s=s.replace("port=selected;ready=false;matrixFrames=0;lastDiagnostic='';", "port=selected;ready=false;matrixFrames=0;lastDiagnostic='';fullProfile=false;faults.clear();")
s=s.replace("clearTimeout(timer);port=null;", "clearTimeout(timer);clearTimeout(settingTimer);port=null;")
s=s.replace("ready=false;clearTimeout(timer);\n const selected", "ready=false;clearTimeout(timer);clearTimeout(settingTimer);\n const selected")
f.write_text(s,encoding='utf-8')
f=p/'index.html';s=f.read_text(encoding='utf-8').replace('<script src="js/hardware.js?v=matrix-feedback-1">','<script src="js/full-hardware-input.js"></script><script src="js/hardware.js?v=full-prep-1">')
s=s.replace('未连接 · ESP32：MCP1 SDA9/SCL10，MCP2 SDA11/SCL12。','未连接 · 当前矩阵测试接线8/9、10/11；完整接入准备方案为18/21、40/41，需配套固件。')
f.write_text(s,encoding='utf-8')
