// Official Chat Completions and file transcription protocols; no SDK/runtime deps.
class ServiceError extends Error{constructor(code,message,status=502,channel){super(message);Object.assign(this,{code,message,status,channel});}}
async function request(url,options,signal,timeout,channel){
 let response;const timeoutSignal=AbortSignal.timeout(timeout);
 try{response=await fetch(url,{...options,signal:AbortSignal.any([signal,timeoutSignal])});}
 catch(e){if(signal.aborted)throw new ServiceError('CANCELLED','请求已取消。',499,channel);if(timeoutSignal.aborted)throw new ServiceError('UPSTREAM_TIMEOUT','本地服务已连接，但云端请求超时。',504,channel);const reason=e.cause?.code;throw new ServiceError('UPSTREAM_NETWORK',reason==='ENOTFOUND'||reason==='EAI_AGAIN'?'本地服务已连接，但无法解析上游服务域名。':reason==='ECONNREFUSED'?'本地服务已连接，但上游地址拒绝连接。':'本地服务已连接，但无法连接上游服务（网络、代理或TLS连接失败）。',502,channel);}
 if(!response.ok){let body;try{body=await response.json()}catch{}const kind=body?.error?.code,status=response.status;let code='UPSTREAM',message='上游服务返回 HTTP '+status+'。';
  if(status===401){code='AUTH';message='上游认证失败（HTTP 401）。请检查 '+(channel==='stt'?'STT_API_KEY':'DIALOGUE_API_KEY')+' 或 OPENAI_API_KEY 的现有配置。';}
  else if(status===403){code='FORBIDDEN';message='上游拒绝访问（HTTP 403），当前配置没有请求权限。';}
  else if(status===404){code='UPSTREAM_NOT_FOUND';message=kind==='model_not_found'?'上游报告模型不存在或无访问权限（HTTP 404），请检查 '+(channel==='stt'?'STT_MODEL':'DIALOGUE_MODEL')+'。':'上游接口不存在（HTTP 404），请检查 '+(channel==='stt'?'STT_API_BASE / STT_MODEL':'DIALOGUE_API_BASE / DIALOGUE_MODEL')+'。';}
  else if(status===429){code=kind==='insufficient_quota'?'QUOTA':'RATE_LIMIT';message=kind==='insufficient_quota'?'上游报告账号额度不足（HTTP 429）。':'上游请求被限流（HTTP 429），请稍后重试。';}
  else if(status===400||status===422){code='UPSTREAM_REQUEST';message='上游不接受请求参数（HTTP '+status+'），请检查现有接口协议、模型和录音格式。';}
  else if(status>=500){code='UPSTREAM_UNAVAILABLE';message='上游服务暂时异常（HTTP '+status+'）。';}
  throw new ServiceError(code,message,status===429?429:502,channel);}
 let result;try{result=await response.json();}catch(_){throw new ServiceError('FORMAT','上游接口未返回有效JSON。',502,channel);}return result;
}
function createProvider(c){return {
 async chat(messages,tools,responseFormat,signal){
  if(!c.chat.key)throw new ServiceError('CHAT_NOT_CONFIGURED','本地服务已连接，但缺少文字对话配置：DIALOGUE_API_KEY 或 OPENAI_API_KEY，位置为项目目录 .env 或服务进程环境变量。',503,'chat');
  const data=await request(c.chat.base+'/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+c.chat.key,'Content-Type':'application/json'},body:JSON.stringify({model:c.chat.model,messages,...(tools.length?{tools,tool_choice:'auto',parallel_tool_calls:false}:{}),response_format:responseFormat,max_completion_tokens:1600})},signal,c.timeout,'chat');
  const m=data.choices?.[0]?.message;if(!m||typeof m.content!=='string')throw new ServiceError('FORMAT','文字对话模型没有返回有效回复。',502,'chat');return m;
 },
 async transcribe(bytes,mime,signal){
  if(!c.stt.key)throw new ServiceError('STT_NOT_CONFIGURED','本地服务已连接，但缺少语音识别配置：STT_API_KEY 或 OPENAI_API_KEY，位置为项目目录 .env 或服务进程环境变量。',503,'stt');
  const ext={'audio/webm':'webm','audio/mp4':'mp4','audio/ogg':'ogg','audio/wav':'wav','audio/mpeg':'mp3'}[mime];if(!ext)throw new ServiceError('AUDIO_TYPE','录音格式不支持，请改用Chrome或文字输入。',400);
  const form=new FormData();form.append('file',new Blob([bytes],{type:mime}),'question.'+ext);form.append('model',c.stt.model);
  const data=await request(c.stt.base+'/audio/transcriptions',{method:'POST',headers:{Authorization:'Bearer '+c.stt.key},body:form},signal,c.timeout,'stt');
  if(typeof data.text!=='string'||!data.text.trim())throw new ServiceError('NO_SPEECH','没有识别到清晰语音。可重新录音或输入文字。',422);
  return data.text.trim().slice(0,2000);
 }
};}
module.exports={createProvider,ServiceError};
