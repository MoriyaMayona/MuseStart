const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..');
(async()=>{
 const server=spawn('python',['-B','tests/chord_start.py'],{cwd:root});let browser;
 const results=[];const pass=s=>{results.push(s);console.log('PASS',s)};
 try{
 const url=await new Promise((resolve,reject)=>{let s='';server.stdout.on('data',v=>{s+=v;const m=s.match(/http:\/\/127\.0\.0\.1:\d+/);if(m)resolve(m[0])});server.on('exit',c=>reject(Error('server exit '+c)));server.stderr.on('data',v=>process.stderr.write(v));setTimeout(()=>reject(Error('startup timeout')),15000).unref()});
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const p=await browser.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  window.mockSerial={requestCount:0,opens:0,closes:0,autoReady:true};
  Object.defineProperty(navigator,'serial',{value:{requestPort:async()=>{
   mockSerial.requestCount++;let controller;
   const port={readable:null,writable:null,
    async open(opts){if(opts.baudRate!==115200)throw Error('baud');mockSerial.opens++;
     this.readable=new ReadableStream({start(c){controller=c;mockSerial.send=text=>c.enqueue(new TextEncoder().encode(text))}});
     this.writable=new WritableStream({write(bytes){if(new TextDecoder().decode(bytes)==='HELLO\n'&&mockSerial.autoReady)mockSerial.send('{"device":"drum-controller","version":1,"type":"ready"}\n')}});
    },async setSignals(signals){if(!signals.dataTerminalReady)throw Error("DTR required")},async close(){mockSerial.closes++},};return port;
  }}});
 });
 await p.goto(url);await p.waitForFunction(()=>window.Workstation?.hardware);
 await p.locator('#speak').uncheck();await p.locator('#connectHardware').click();await p.waitForFunction(()=>document.getElementById('hardwareStatus').textContent.startsWith('已连接'));
 assert.equal(await p.evaluate(()=>Workstation.getState().audio),'running');pass('连接按钮打开115200串口，身份握手成功，初始化真实WebAudio');
 const send=msg=>p.evaluate(msg=>mockSerial.send(JSON.stringify(msg)+'\n'),msg);
 const state=()=>p.evaluate(()=>Workstation.getState());
 const settle=async(style,drum)=>p.waitForFunction(([s,d])=>Workstation.getState().selected.style===s&&Workstation.getState().selected.drum===d,[style,drum]);
 await p.evaluate(()=>mockSerial.send('boot noise\n{"type":"style",'));await p.evaluate(()=>mockSerial.send('"delta":1}\n'));await settle('rock',0);
 await p.waitForFunction(()=>Workstation.getState().playback?.part==='drums');assert.equal((await state()).playback.loop,false);pass('分包旋钮消息切到摇滚，选中鼓点1，单独试听鼓轨');
 await send({type:'drum',number:3});await settle('rock',2);await p.waitForFunction(()=>Workstation.getState().playback?.actual.drum===2);pass('鼓点3直连事件播放当前风格的第三片段');
 const styles=await p.evaluate(()=>Workstation.catalog().styles);
 for(let i=0;i<styles.length;i++){
  await send({type:'style',delta:1});const next=styles[(i+2)%styles.length].id;await settle(next,0);
  for(let n=1;n<=3;n++){await send({type:'drum',number:n});await settle(next,n-1);await p.waitForFunction(n=>Workstation.getState().playback?.actual.drum===n-1,n);const x=await p.evaluate(()=>({g:Workstation.catalog().grooves[Workstation.getState().selected.drum],events:Workstation.debug.events.filter(e=>e.type==='drum-scheduled').length}));assert.equal(x.g.styleId,next);assert.ok(x.events>0);}
 }
 pass('十种风格×三个实体鼓点键均正确映射，并产生真实鼓轨调度');
 await send({type:'style',delta:-1});await settle('pop',0);pass('逆转方向及末尾/开头循环切换');
 await p.evaluate(()=>{mockSerial.send('x'.repeat(600)+'\nnull\n{"type":"drum","number":9}\n{"type":"style","delta":50}\n')});await p.waitForTimeout(100);assert.equal((await state()).selected.style,'pop');pass('噪声、超长行、无效编号和旋转量不改变音乐');
 await p.evaluate(async()=>{await Workstation.operate('mode','drums');await Workstation.operate('bpm',180);await Workstation.operate('loop')});
 await send({type:'drum',number:2});await settle('pop',1);await p.waitForFunction(()=>Workstation.getState().playback?.actual.drum===1);assert.equal((await state()).playback.loop,true);
 await send({type:'style',delta:1});await settle('rock',0);await p.waitForFunction(()=>Workstation.getState().playback?.actual.style==='rock');assert.equal((await state()).playback.loop,true);pass('循环中切鼓点及切风格，在小节边界应用且继续循环');
 await p.evaluate(()=>Workstation.operate('stop'));
 await p.locator('#disconnectHardware').click();await p.waitForFunction(()=>!document.getElementById('connectHardware').disabled);
 await p.locator('#connectHardware').click();await p.waitForFunction(()=>document.getElementById('hardwareStatus').textContent.startsWith('已连接'));
 await send({type:'drum',number:1});await settle('rock',0);await p.waitForFunction(()=>Workstation.getState().playback?.part==='drums');pass('主动断开、重连和重复选择同一鼓点可重新试听');
 await p.locator('#disconnectHardware').click();await p.evaluate(()=>{mockSerial.autoReady=false});await p.locator('#connectHardware').click();await send({type:'style',delta:1});await p.waitForTimeout(100);assert.equal((await state()).selected.style,'rock');pass('未通过设备身份握手的串口输入不会控制音乐');
 await p.locator('#disconnectHardware').click();await p.evaluate(()=>Workstation.operate('stop'));
 await p.setViewportSize({width:390,height:844});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);pass('390px页面无横向溢出');
 assert.deepEqual(errors,[]);pass('浏览器无未捕获脚本错误');
 fs.writeFileSync(path.join(root,'verification/hardware-results.json'),JSON.stringify({passed:true,level:'模拟USB串口+真实浏览器WebAudio；无实板烧录或人工听音',results},null,2));
 }finally{if(browser)await browser.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
