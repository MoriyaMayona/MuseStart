/* Same-origin service transport. No credentials, model selection or fallback provider here. */
window.StudioService=(()=>{
 class Fault extends Error{constructor(code,message,{status=0,channel='local',openUrl=null}={}){super(message);this.name='ServiceFault';Object.assign(this,{code,status,channel,openUrl})}}
 const identity=data=>data?.service==='accompaniment-studio'&&typeof data.dialogueReady==='boolean'&&typeof data.sttReady==='boolean';
 async function read(url,options={},channel='local'){
  let response;
  try{response=await fetch(url,{cache:'no-store',...options,signal:AbortSignal.any([...(options.signal?[options.signal]:[]),AbortSignal.timeout(channel==='local'?4000:65000)])})}
  catch(e){if(options.signal?.aborted)throw e;if(e.name==='TimeoutError')throw new Fault(channel==='local'?'LOCAL_TIMEOUT':'REQUEST_TIMEOUT',channel==='local'?'本地服务检测超时（4秒），尚不能确认配置是否存在。':'请求超时，尚未收到服务返回。',{channel});throw new Fault(channel==='local'?'LOCAL_NETWORK':'LOCAL_DISCONNECTED',`无法连接当前本地地址 ${location.origin}；连接失败或被浏览器阻止，尚未检查到配置。`,{channel:'local'})}
  let data;try{data=await response.json()}catch{throw new Fault('LOCAL_FORMAT',`接口返回的内容不是有效JSON（HTTP ${response.status}）；可能连接到了静态页面服务或错误端口。`,{status:response.status,channel:'local'})}
  if(!response.ok){const error=data?.error;if(error?.code&&typeof error.message==='string')throw new Fault(error.code,error.message,{status:response.status,channel:error.channel||channel});throw new Fault('LOCAL_HTTP',`当前本地服务的接口返回 HTTP ${response.status}，未取得有效服务状态。`,{status:response.status,channel:'local'})}
  return data;
 }
 let checking;
 async function inspect(){
  if(location.protocol==='file:'){
   let openUrl=null;try{const data=await read('http://127.0.0.1:8765/api/connection');if(identity(data))openUrl='http://127.0.0.1:8765/'}catch{}
   throw new Fault('FILE_MODE',openUrl?'当前是文件页面；已检测到运行中的HTTP工作台，可点击“打开HTTP工作台”继续。':'当前是文件页面，无法调用同源对话接口；未在默认端口检测到可访问的工作台。',{openUrl});
  }
  if(!['http:','https:'].includes(location.protocol))throw new Fault('PAGE_PROTOCOL','当前页面协议不支持本地对话接口。');
  const data=await read('/api/config');if(!identity(data))throw new Fault('WRONG_SERVICE','当前端口返回的不是鼓点与和弦工作台服务；未使用该服务的配置。');return data;
 }
 function check(){if(!checking)checking=inspect().finally(()=>{checking=null});return checking}
 function missing(channel){return new Fault(channel==='stt'?'STT_NOT_CONFIGURED':'CHAT_NOT_CONFIGURED',channel==='stt'?'本地服务已连接，但缺少语音识别配置：STT_API_KEY 或 OPENAI_API_KEY，位置为项目目录 .env 或服务进程环境变量。':'本地服务已连接，但缺少文字对话配置：DIALOGUE_API_KEY 或 OPENAI_API_KEY，位置为项目目录 .env 或服务进程环境变量。',{channel})}
 async function send(route,body,mime='application/json',signal){
  const channel=route==='transcribe'?'stt':'chat';const data=await read('/api/'+route,{method:'POST',headers:{'Content-Type':mime,'X-Player-Request':'studio-v1'},body:mime==='application/json'?JSON.stringify(body):body,signal},channel);
  if(route==='transcribe'&&(typeof data.text!=='string'||!data.text.trim()))throw new Fault('FORMAT','语音识别接口没有返回有效文字。',{channel});
  if(route==='dialogue'&&(typeof data.text!=='string'||!Array.isArray(data.actions)||data.actions.some(a=>typeof a.action!=='string'||typeof a.value!=='string')))throw new Fault('FORMAT','文字对话接口返回格式不正确，未执行任何操作。',{channel});return data;
 }
 return {Fault,check,send,missing};
})();
