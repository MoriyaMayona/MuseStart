const {createApp}=require('./app.cjs');const {spawn}=require('node:child_process');
function openBrowser(url){const child=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,stdio:'ignore'});child.on('error',()=>console.log('系统未能自动打开浏览器，HTTP服务仍可访问。'));child.unref()}
async function launch({env=process.env,open=false,opener=openBrowser}={}){
 const {server,config}=createApp({env});let port=config.port;
 for(let attempt=0;attempt<10;attempt++){
  try{await new Promise((resolve,reject)=>{const failed=e=>{server.off('listening',ready);reject(e)},ready=()=>{server.off('error',failed);resolve()};server.once('error',failed);server.once('listening',ready);server.listen(port,'127.0.0.1')});
   const url='http://127.0.0.1:'+server.address().port+'/';console.log('鼓点与和弦伴奏工作台：'+url);console.log('配置来源：项目目录 .env（'+(config.configuration.exists?'存在':'不存在')+'）及服务进程环境变量。');console.log('文字对话配置：'+(config.chat.key?'已加载，待实际请求验证':'缺少 DIALOGUE_API_KEY / OPENAI_API_KEY')+'；语音识别配置：'+(config.stt.key?'已加载，待实际请求验证':'缺少 STT_API_KEY / OPENAI_API_KEY'));if(open)opener(url);return {server,url,reused:false};
  }catch(e){if(e.code!=='EADDRINUSE')throw Error('本地HTTP服务无法监听（'+(e.code||'UNKNOWN')+'）。');
   try{const r=await fetch('http://127.0.0.1:'+port+'/api/config',{signal:AbortSignal.timeout(1500)}),info=await r.json();if(r.ok&&info.service==='accompaniment-studio'&&info.apiRevision==='voice-fix-2026-11-27'){const url='http://127.0.0.1:'+port+'/';console.log('复用已运行的鼓点与和弦工作台：'+url);if(open)opener(url);return {server:null,url,reused:true}}}catch{}
   console.log('端口 '+port+' 被其他或旧版服务占用，保留该进程并尝试下一端口。');port++;
  }
 }
 throw Error('连续十个端口均不可用，请检查 PORT 配置。');
}
if(require.main===module)launch({open:process.argv.includes('--open')}).catch(e=>{console.error('启动失败：'+e.message);process.exitCode=1});
module.exports={launch};
