import Ajv from 'ajv';
import tools from '../contracts/assistant-tools.json';
const ajv=new Ajv({strict:false});const validators=new Map(tools.map(t=>[t.name,ajv.compile(t.parameters)]));
type Hooks={claimSpeech?:()=>((discard?:boolean)=>void);request?:(text:string)=>void;answer?:(text:string)=>void;context:()=>unknown;execute:(name:string,args:any,active:()=>boolean)=>Promise<unknown>;report:(s:string)=>void;before:()=>Promise<void>;token:()=>string};
export class Assistant {
 speechRelease:((discard?:boolean)=>void)|null=null;
 releaseSpeech(discard=false){const release=this.speechRelease;this.speechRelease=null;release?.(discard);}
 epoch=0;abort:AbortController|null=null;turnId='';history:{role:string;content:string}[]=[];
 constructor(public hooks:Hooks){}
 cancel(){this.epoch++;this.releaseSpeech(true);this.abort?.abort();this.abort=null;if(this.turnId){void fetch('/api/chat/cancel',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':this.hooks.token()},body:JSON.stringify({turnId:this.turnId})}).catch(()=>{});this.turnId='';}}
 async execute(name:string,args:any,active:()=>boolean){if(!active())return {ok:false,error:'旧请求已取消'};if(!validators.get(name)?.(args))return {ok:false,error:'工具参数无效，未执行'};try{return {ok:true,data:await this.hooks.execute(name,args,active)};}catch(e){return {ok:false,error:(e as Error).message};}}
 async text(message:string){message=message.trim();if(!message)return;this.cancel();this.speechRelease=this.hooks.claimSpeech?.()??null;const epoch=this.epoch,active=()=>epoch===this.epoch;this.abort=new AbortController();const signal=this.abort.signal;
  try{this.hooks.request?.(message);await this.hooks.before();if(!active())return;this.hooks.report('正在询问助手…');
   const post=async(path:string,body:unknown)=>{const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':this.hooks.token()},body:JSON.stringify(body),signal});const data=await response.json();if(!response.ok)throw Error(data.error?.message||'AI请求失败');return data;};
   let reply=await post('/api/chat',{message,context:this.hooks.context(),history:this.history});const seen=new Set<string>();
   for(let round=0;active()&&reply.kind==='tools'&&round<6;round++){
    this.turnId=reply.turnId;const items=[];for(const call of reply.items){if(!active())return;const result=seen.has(call.call_id)?{ok:false,error:'重复调用未执行'}:await this.execute(call.name,call.arguments,active);seen.add(call.call_id);items.push({call_id:call.call_id,result});}
    if(!active())return;reply=await post('/api/chat/continue',{turnId:reply.turnId,items,context:this.hooks.context()});
   }
   if(!active())return;if(reply.kind!=='answer')throw Error('工具轮次过多，已停止');this.turnId='';this.history.push({role:'user',content:message},{role:'assistant',content:reply.text});this.history=this.history.slice(-12);this.hooks.report(reply.text);this.hooks.answer?.(reply.text);
  }catch(e){if(active()&&(e as Error).name!=='AbortError')this.hooks.report((e as Error).message);if(active())this.releaseSpeech(true);}
  finally{if(active())this.releaseSpeech();}
 }
}
