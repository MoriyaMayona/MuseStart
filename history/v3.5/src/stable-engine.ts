/** Same-origin audio sandbox keeps the original music core isolated from new product state. */
export class StableEngine {
 frame:HTMLIFrameElement|null=null;workstation:any=null;window:any=null;loading:Promise<void>|null=null;
 load():Promise<void>{
  if(this.workstation)return Promise.resolve();if(this.loading)return this.loading;
  this.loading=new Promise((resolve,reject)=>{
   const frame=document.createElement('iframe');frame.hidden=true;frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');frame.allow='autoplay';frame.title='原版音乐核心';frame.src='/stable-engine/index.html';this.frame=frame;
   const timer=setTimeout(()=>reject(Error('稳定音乐核心加载超时，请刷新。')),15000);
   frame.onload=()=>{const win=frame.contentWindow as any;if(!win?.Workstation){clearTimeout(timer);reject(Error('稳定音乐核心启动失败'));return;}this.window=win;this.workstation=win.Workstation;clearTimeout(timer);resolve();};frame.onerror=()=>{clearTimeout(timer);reject(Error('稳定音乐资源无法加载'));};document.body.append(frame);
  });return this.loading;
 }
}
