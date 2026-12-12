import type {Project,RawCapture} from './model';
import {uid} from './model';
export class StorageClient{
 token='';owner=sessionStorage.getItem('melostart-owner')||uid();leaseId='';status:any=null;readOnly=false;
 constructor(){sessionStorage.setItem('melostart-owner',this.owner);}
 async init(){this.status=await this.request('/api/status');this.token=this.status.token;return this.status;}
 async request(path:string,body?:unknown){const response=await fetch(path,body===undefined?undefined:{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':this.token},body:JSON.stringify(body)});const result=await response.json();if(!response.ok)throw Error(result.error?.message||'本地服务错误');return result;}
 async open(p:Project){try{const lease=await this.request('/api/v3/projects/'+p.id+'/lease',{projectId:p.id,owner:this.owner});this.leaseId=lease.leaseId;this.readOnly=false;}catch(error){if(!(error instanceof Error)||!error.message.includes('其他页面'))throw error;this.leaseId='';this.readOnly=true;}return p;}
 async list():Promise<{id:string;title:string;revision:number;lessonSource?:{mode:string;chapterId:string;courseVersion:string;taskId:string}|null}[]>{return this.request('/api/v3/projects');}
 async load(id:string):Promise<Project>{return this.open(await this.request('/api/v3/projects/'+id));}
 async create(p:Project):Promise<Project>{const result=await this.request('/api/v3/projects',{project:p,owner:this.owner,commandId:uid()});return this.open(result);}
 async importProject(archive:unknown):Promise<Project>{return this.open(await this.request('/api/v3/projects/import',{archive,owner:this.owner,commandId:uid()}));}
 async save(p:Project):Promise<Project>{
  if(this.readOnly)throw Error('作品在其他页面编辑，当前只读；关闭另一页面后重新打开。');
  const commandId=uid(),body={project:p,owner:this.owner,leaseId:this.leaseId,expectedRevision:p.revision,commandId};localStorage.setItem('melostart-pending',JSON.stringify(body));
  const result=await this.request('/api/v3/projects/'+p.id+'/commit',body);localStorage.removeItem('melostart-pending');return result;
 }
 async undo(p:Project):Promise<Project>{return this.request('/api/v3/projects/'+p.id+'/undo',{projectId:p.id,owner:this.owner,leaseId:this.leaseId,expectedRevision:p.revision,commandId:uid()});}
 async renew(p:Project){if(!this.readOnly)await this.open(p);}
 async checkpoint(capture:RawCapture,batch:number){return this.request('/api/v3/checkpoints',{capture,owner:this.owner,batch});}
}
