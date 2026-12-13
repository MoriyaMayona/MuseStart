export function spokenKey(text:string){const notes:Record<string,string>={do:'哆',re:'来',mi:'咪',fa:'发',sol:'嗦',la:'拉',si:'西'};return text.replace(/^(\d+)，(do|re|mi|fa|sol|la|si)$/,(_,key,note)=>'第'+key+'键，'+notes[note]);}
/** Monitor-only speech: never connected to the musical renderer/export graph. */
export class KeySpeech {
 loading=false;cache=new Map<string,Promise<string>>();audio:HTMLAudioElement|null=null;epoch=0;lastText='';
 constructor(public token:()=>string,public allowed:()=>boolean){}
 cancel(){this.loading=false;this.epoch++;this.audio?.pause();this.audio=null;}
 clip(text:string){text=spokenKey(text);let clip=this.cache.get(text);if(!clip){clip=fetch('/key-speech/'+encodeURIComponent(text)+'.wav').then(r=>r.ok?r:fetch('/api/guide/speech',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':this.token()},body:JSON.stringify({text})})).then(async r=>{if(!r.ok)throw Error('按键播报不可用');return URL.createObjectURL(await r.blob());}).catch(e=>{this.cache.delete(text);throw e;});this.cache.set(text,clip);}return clip;}
 warm(){const names=['do','re','mi','fa','sol','la','si'];const texts=[...Array.from({length:14},(_,i)=>`${i+1}，${names[i%7]}`),...Array.from({length:8},(_,i)=>'和弦'+(i+1)),...Array.from({length:3},(_,i)=>'预设鼓组'+(i+1)),'手动矩阵',...['开镲','闭镲','拍手','底鼓'].flatMap(n=>[n,...Array.from({length:8},(_,i)=>n+(i+1))])];void (async()=>{for(const text of texts){try{await this.clip(text);}catch{}}})();}
 say(text:string,volume:number){this.cancel();this.lastText=text;if(!this.allowed())return;this.loading=true;const epoch=this.epoch,requested=performance.now();void this.clip(text).then(async url=>{if(epoch!==this.epoch||!this.allowed()||performance.now()-requested>4000)return;this.loading=false;const a=this.audio=new Audio(url);a.volume=volume;a.playbackRate=1;await a.play();}).finally(()=>{if(epoch===this.epoch)this.loading=false;}).catch(()=>{});}
}
