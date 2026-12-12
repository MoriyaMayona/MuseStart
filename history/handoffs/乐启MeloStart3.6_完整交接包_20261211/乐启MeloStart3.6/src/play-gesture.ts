export class PlayGesture {
 timer:ReturnType<typeof setTimeout>|undefined;blockedUntil=0;key='';
 single:()=>void;double:()=>void;context:()=>string;windowMs:number;
 constructor(single:()=>void,double:()=>void,context:()=>string,windowMs=400){this.single=single;this.double=double;this.context=context;this.windowMs=windowMs;}
 press(){const now=Date.now();if(now<this.blockedUntil)return;const key=this.context();if(this.timer){clearTimeout(this.timer);this.timer=undefined;if(key===this.key){this.blockedUntil=now+this.windowMs;this.double();}return;}this.key=key;this.timer=setTimeout(()=>{this.timer=undefined;if(this.context()===key)this.single();},this.windowMs);}
 cancel(){clearTimeout(this.timer);this.timer=undefined;}
}
