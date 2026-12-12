const {chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});try{
const p=await browser.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.addInitScript(()=>{let controller;const port={readable:new ReadableStream({start(c){controller=c}}),writable:new WritableStream({write(){}}),async open(){},async setSignals(){},async close(){}};Object.defineProperty(navigator,'serial',{value:{async requestPort(){return port}}});window.sendSerial=line=>controller.enqueue(new TextEncoder().encode(line+'\n'))});
await p.goto('http://127.0.0.1:8788/');await p.waitForFunction(()=>window.ProjectStudio);await p.locator('#connectHardware').click();
await p.evaluate(()=>sendSerial('MCP1 SDA=8 SCL=9 detected=0 ERROR expected one MCP23017'));await p.waitForFunction(()=>document.getElementById('hardwareStatus').textContent.includes('矩阵硬件故障'));console.log('PASS MCP硬件故障在页面显示');
await p.evaluate(()=>sendSerial('D32,'+'0'.repeat(32)));await p.waitForFunction(()=>ProjectStudio.snapshot().physical!==null);
await p.evaluate(()=>sendSerial('D32,10000000'+'0'.repeat(24)));await p.waitForFunction(()=>ProjectStudio.snapshot().matrix[7]==='1');assert.equal(await p.evaluate(()=>Workstation.getState().selected.matrixEnabled),true);assert.equal(await p.locator('#matrixGrid button').nth(7).getAttribute('aria-pressed'),'true');console.log('PASS 串口数据→反向映射一次→格子更新且启用自定义鼓点');
await p.locator('#disconnectHardware').click();assert.equal(await p.evaluate(()=>ProjectStudio.snapshot().physical),null);
// Reconnect with a different physical snapshot: preserve the work until explicit adoption.
await p.evaluate(async()=>ProjectStudio.hardware({type:'matrix',bits:'1'+'0'.repeat(31)}));assert.equal(await p.evaluate(()=>ProjectStudio.snapshot().matrix[7]),'1');assert.equal(await p.evaluate(()=>ProjectStudio.snapshot().aligned),false);await p.locator('#matrixAdopt').click();await p.waitForFunction(()=>ProjectStudio.snapshot().aligned);assert.equal(await p.evaluate(()=>ProjectStudio.snapshot().matrix),'1'+'0'.repeat(31));console.log('PASS 首帧保留作品，显式载入实体可解除对齐等待；断开重置');assert.deepEqual(errors,[]);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
