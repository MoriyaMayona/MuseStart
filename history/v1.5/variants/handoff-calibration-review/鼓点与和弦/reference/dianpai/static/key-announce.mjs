// One actual hardware press -> provider voice -> accurate local pitch.
export class KeyAnnouncer {
  constructor(hooks){this.hooks=hooks;this.queue=[];this.current=null;this.seen=new Set();this.generation=0;this.timer=null;this.stopEcho=null;}
  enqueue(event){
    if(!Number.isInteger(event.key)||!Number.isSafeInteger(event.revision))return false;
    const id=String(event.revision);if(this.seen.has(id))return false;
    this.seen.add(id);if(this.seen.size>1024)this.seen.delete(this.seen.values().next().value);
    if(this.queue.length>=16){this.queue.pop();this.hooks.warning?.('按键太快，语音播报跟不上。请等琴音结束再按下一个键。');}
    this.queue.push({id,key:event.key+1,revision:event.revision});this.pump();return true;
  }
  pump(){
    if(this.current||!this.queue.length)return;
    this.current=this.queue.shift();const id=this.current.id;
    this.hooks.begin(this.current);
    this.timer=setTimeout(()=>this.failed({id,message:'这次按键报音超时，请再按一次。'}),12000);
  }
  started(event){if(this.current?.id!==event.id)return;this.current={...this.current,...event,started:true};this.hooks.started?.(event);}
  done(event){
    if(this.current?.id!==event.id)return;
    clearTimeout(this.timer);const generation=this.generation,current=this.current;
    this.timer=setTimeout(async()=>{
      if(generation!==this.generation||this.current!==current)return;
      try{
        this.hooks.echoStart?.();
        const stop=await this.hooks.echo(current.midi);
        if(generation!==this.generation){stop?.();return;}
        this.stopEcho=stop;
        this.timer=setTimeout(()=>{if(generation!==this.generation)return;this.stopEcho=null;this.hooks.echoEnd?.();this.current=null;this.pump();},650);
      }catch{this.failed({id:current.id,message:'音名已报出，但电脑琴音未能播放，请先开启声音。'});}
    },Math.max(0,this.hooks.audioDelay()));
  }
  failed(event){if(this.current?.id!==event.id)return;clearTimeout(this.timer);this.stopEcho?.();this.stopEcho=null;this.hooks.echoEnd?.();this.hooks.warning?.(event.message);this.current=null;this.pump();}
  cancel(){this.generation++;clearTimeout(this.timer);this.stopEcho?.();this.stopEcho=null;this.queue=[];this.current=null;this.hooks.echoEnd?.();}
}
