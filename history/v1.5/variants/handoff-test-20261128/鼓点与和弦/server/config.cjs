const fs=require('node:fs'),path=require('node:path');
const allowed=['OPENAI_API_KEY','DIALOGUE_PROVIDER','DIALOGUE_API_BASE','DIALOGUE_MODEL','DIALOGUE_API_KEY','STT_PROVIDER','STT_API_BASE','STT_MODEL','STT_API_KEY','PORT','API_TIMEOUT_MS'];
function config(root,provided=process.env){
 const env={...provided},file=path.join(root,'.env');
 if(fs.existsSync(file))for(const line of fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').split(/\r?\n/)){const m=line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);if(m&&allowed.includes(m[1])&&!env[m[1]])env[m[1]]=m[2].replace(/^(['"])(.*?)\1\s*(?:#.*)?$/,'$2').replace(/\s+#.*$/,'').trim();}
 function base(value){let u;try{u=new URL(value||'https://api.openai.com/v1')}catch{throw Error('DIALOGUE_API_BASE / STT_API_BASE 格式无效，请检查项目目录 .env 或服务进程环境变量。')};if(u.username||u.password||u.search||u.hash||!['https:','http:'].includes(u.protocol)||(u.protocol==='http:'&&!['127.0.0.1','localhost','[::1]'].includes(u.hostname)))throw Error('API地址必须是HTTPS（本机测试地址除外），不能包含凭据或查询参数。');return u.href.replace(/\/+$/,'');}
 const cfg={configuration:{file:'.env',exists:fs.existsSync(file)},port:Number(env.PORT||8765),timeout:Math.max(5000,Math.min(60000,Number(env.API_TIMEOUT_MS)||30000)),chat:{provider:env.DIALOGUE_PROVIDER||'openai',base:base(env.DIALOGUE_API_BASE),model:env.DIALOGUE_MODEL||'gpt-5.4-mini',key:env.DIALOGUE_API_KEY||env.OPENAI_API_KEY||''},stt:{provider:env.STT_PROVIDER||'openai',base:base(env.STT_API_BASE),model:env.STT_MODEL||'gpt-transcribe',key:env.STT_API_KEY||env.OPENAI_API_KEY||''}};
 if(!Number.isInteger(cfg.port)||cfg.port<0||cfg.port>65535)throw Error('PORT必须为有效端口。');
 if(cfg.chat.provider!=='openai'||cfg.stt.provider!=='openai')throw Error('当前只实现OpenAI官方协议适配层，请勿猜测其他供应商接口。');
 return cfg;
}
function publicConfig(c,testMode=false){return {service:'accompaniment-studio',apiRevision:'voice-fix-2026-11-27',configuration:c.configuration,mode:testMode?'development-test':'real',provider:'OpenAI',dialogueReady:!!c.chat.key,sttReady:!!c.stt.key,dialogueModel:c.chat.model,sttModel:c.stt.model,dialogueService:new URL(c.chat.base).host,sttService:new URL(c.stt.base).host,maxRecordingSeconds:40,maxAudioBytes:8*1024*1024};}
module.exports={config,publicConfig};
