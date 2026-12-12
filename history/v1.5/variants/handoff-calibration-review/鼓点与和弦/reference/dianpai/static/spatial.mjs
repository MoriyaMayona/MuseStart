// Physical positions are confirmed by the product owner, facing the buttons.
const NOTES=['C3','D3','E3','F3','G3','A3','B3','C4','D4','E4','F4','G4','A4','B4'];
const MIDIS=[48,50,52,53,55,57,59,60,62,64,65,67,69,71];
export const PHYSICAL_KEYS=Object.freeze(NOTES.map((note,i)=>Object.freeze({
  key:i+1,note,midi:MIDIS[i],frequency:440*2**((MIDIS[i]-69)/12),
  row:i<11?1:2,fromRight:i<11?i+1:i-10,
  gpio:i===0?3:21+i,
})));
export const PHYSICAL_LAYOUT=Object.freeze({
  confirmed:true,pitchMode:'fixed',viewpoint:'使用者正对按钮坐好时的左右',
  rows:[{row:1,depth:'远离身体的一排',rightToLeft:NOTES.slice(0,11)},
    {row:2,depth:'靠近身体的一排',rightToLeft:NOTES.slice(11)}],
  horizontalAlignmentKnown:false,counting:'不把起点计入移动键数；相邻键之间移动一次算一键。',
  touchSensing:false,
});
export function physicalKey(key){
  const result=PHYSICAL_KEYS[key-1];
  if(!Number.isInteger(key)||!result)throw Error('琴键编号应为1到14');
  return result;
}
export function resolveNote(input){
  if(typeof input!=='string'||input.length>30)return null;
  let s=input.normalize('NFKC').trim().replace(/中央\s*C/i,'C4').replace(/中音\s*C/i,'C4');
  s=s.replace(/[三四]/g,x=>x==='三'?'3':'4').replace(/\s/g,'');
  const m=s.match(/^([A-Ga-g])([#♯b♭]?)(-?\d)$/);
  if(!m)return null;
  const midi=({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1].toUpperCase()])+12*(+m[3]+1)+(m[2]==='#'||m[2]==='♯'?1:m[2]? -1:0);
  return PHYSICAL_KEYS.find(k=>k.midi===midi)||null;
}
export const positionText=k=>`第${k.row}排（${k.row===1?'远离':'靠近'}身体），从右往左数第${k.fromRight}个键`;
export function routeBetween(fromKey,toKey){
  const to=physicalKey(toKey),from=physicalKey(fromKey);
  if(from.key===to.key)return {direction:'stay',steps:0,text:`就是这个键，${to.note}。`};
  if(from.row===to.row){
    const delta=to.fromRight-from.fromRight,direction=delta>0?'left':'right',steps=Math.abs(delta);
    return {direction,steps,text:`沿同一排向${delta>0?'左':'右'}移动${steps}个键，就是${to.note}；不把起点算进去。`};
  }
  return {direction:to.row===2?'toward_body':'away_from_body',steps:null,
    text:`需要换排。先${to.row===2?'向身体方向':'向远离身体的方向'}找到第${to.row}排，在这一排从最右端往左数第${to.fromRight}个键，就是${to.note}。两排的横向对齐距离尚未测量，不能直接说它在正前方或正后方。`};
}
export function layoutLesson(){return '先正对按钮坐好，左右以你自己的左右为准。远离身体的第一排，从右到左依次是 C3、D3、E3、F3、G3、A3、B3、C4、D4、E4、F4。靠近身体的第二排，从右到左是 G4、A4、B4。每个键固定一个音，按下发声、松开结束。先轻按第一排最右端的 C3 作为起点；程序只能检测按下和松开，不能检测手指仅仅触摸，也不能保证手还停在上次按键的位置。';}

export class HardwareTutor {
  constructor(){this.devices={};this.pressed=new Map();this.lastPress=null;this.recent=[];this.target=null;this.feedback='先按一个实体键，建立位置起点。';this.verification=null;}
  status(devices={}){
    this.devices=Object.fromEntries(Object.entries(devices).map(([port,d])=>[port,{connected:!!d.connected,error:d.error||'',events:d.events||0}]));
    for(const [token,p]of this.pressed)if(!devices[p.device]?.connected)this.pressed.delete(token);
    if(this.lastPress&&!devices[this.lastPress.device]?.connected)this.lastPress=null;
  }
  event(ev,now=Date.now()){
    // Injected test events and browser clicks are never evidence of a real hand.
    if(!/^COM\d+$/i.test(ev.source||''))return null;
    const device=ev.device||ev.source;
    if(ev.type==='hello'){
      this.devices[device]={...this.devices[device],connected:!ev.disconnected};
      if(ev.disconnected||ev.syncing){
        for(const [token,p]of this.pressed)if(p.device===device)this.pressed.delete(token);
        if(this.lastPress?.device===device)this.lastPress=null;
        if(this.verification?.device===device)this.verification=null;
        this.feedback=ev.disconnected?'实体琴键已断开，请重新连接并按一个键建立起点。':'已连接，等待按下实体琴键。';
      }
      return null;
    }
    if(!['note.on','note.off'].includes(ev.type))return null;
    const k=physicalKey(ev.key+1),token=device+':'+k.key,at=Number.isFinite(ev.received)?ev.received*1000:now;
    this.devices[device]={...this.devices[device],connected:true};
    if(ev.type==='note.off'){
      this.pressed.delete(token);
      if(this.lastPress?.device===device&&this.lastPress.key===k.key)this.lastPress.down=false;
      if(this.verification?.waitingRelease===k.key){this.verification.waitingRelease=null;return this.verificationPrompt();}
      return null;
    }
    if(this.pressed.has(token))return null;
    const press={...k,device,at,down:true};this.pressed.set(token,press);
    // Old replayed events may reconstruct held state but cannot become a new anchor.
    if(now-at>15000)return null;
    this.lastPress=press;this.recent.push({...press});this.recent=this.recent.slice(-12);
    if(this.verification&&!this.verification.complete){
      const v=this.verification;
      if(v.device&&v.device!==device)return {ok:false,text:'核对时请只操作同一块开发板。'};
      v.device=device;
      if(v.waitingRelease||this.pressed.size!==1)return {ok:false,text:'请先把所有键松开，再一次只按一个键。'};
      const expected=v.next;
      if(k.key!==expected){v.failed=true;return {ok:false,text:`接线待核对：这一步应按${physicalKey(expected).note}，收到的编号对应${k.note}。请确认按的是提示的实体键；若是，请停止核对并检查接线映射。`};}
      v.checked.push(k.key);v.next++;v.waitingRelease=k.key;
      if(v.next>14){v.complete=true;this.feedback='14个键已依序核对完成，请松开最后一个键。';return {ok:true,text:this.feedback};}
      return {ok:true,text:`已收到${k.note}。请松开这个键。`};
    }
    if(this.target){
      const target=physicalKey(this.target.key);
      if(this.pressed.size>1){this.feedback='检测到同时按了多个键，请全部松开，再单独按一个键。';return {ok:false,text:this.feedback};}
      if(k.key===target.key){this.target.complete=true;this.target.reachedAt=at;this.feedback=`找到了，你刚按下的是${k.note}，${positionText(k)}。`;}
      else {this.target.complete=false;this.feedback=`你刚按下的是${k.note}。${routeBetween(k.key,target.key).text}`;}
      return {ok:k.key===target.key,text:this.feedback};
    }
    this.feedback=`你刚按下的是${k.note}，${positionText(k)}。`;
    return {ok:true,text:this.feedback,ordinary:true};
  }
  verificationPrompt(){const v=this.verification;if(!v)return null;
    const text=v.complete?'14个实体键已依序核对完成。':`第${v.next}步：请单独按下并松开${physicalKey(v.next).note}，${positionText(physicalKey(v.next))}。`;
    this.feedback=text;return {ok:true,text};
  }
  startVerification(){
    if(this.pressed.size)return {ok:false,text:'请先松开所有实体键，再开始核对。'};
    if(!Object.values(this.devices).some(d=>d.connected))return {ok:false,text:'请先连接开发板。'};
    this.target=null;this.verification={next:1,checked:[],waitingRelease:null,complete:false,failed:false,device:null};
    return this.verificationPrompt();
  }
  locate(note,start=false,now=Date.now()){
    const target=resolveNote(note);
    if(!target)return {ok:false,text:'请指定带音区的音名，例如 C3 或 C4。这台实体琴只有 C3 到 B4 的14个白键，没有独立的升降音键。'};
    const connected=Object.values(this.devices).some(d=>d.connected),anchor=this.lastPress;
    if(start&&!connected)return {ok:false,text:'开发板尚未连接，先连接后再练习。',target};
    if(start){this.verification=null;this.target={key:target.key,complete:false,startedAt:now};}
    let text=`${target.note}在${positionText(target)}。`,route=null;
    if(connected&&anchor&&now-anchor.at<=120000&&this.pressed.size<=1){
      route=routeBetween(anchor.key,target.key);
      text=`以你${anchor.down?'正按着':'刚才按过'}的${anchor.note}为起点。${route.text}${anchor.down?'':'如果手已经离开，请先重新按一下起点键确认位置。'}`;
    }else text+='请先单独按一个实体键，我再根据这个起点给你方向。';
    if(start)text+='找到后单独按一下，我会核对实际收到的按键。';
    if(start)this.feedback=text;
    return {ok:true,text,target,anchor:route?{...anchor,ageMs:Math.max(0,now-anchor.at)}:null,route,hardwareConnected:connected};
  }
  stop(){this.target=null;this.verification=null;return {ok:true,text:'已结束寻键与核对，恢复普通演奏。'};}
  snapshot(now=Date.now()){
    return {layout:PHYSICAL_LAYOUT,keyPitches:PHYSICAL_KEYS,devices:this.devices,
      pressed:[...this.pressed.values()],lastPress:this.lastPress?{...this.lastPress,ageMs:Math.min(121000,Math.floor(Math.max(0,now-this.lastPress.at)/1000)*1000),stale:now-this.lastPress.at>120000}:null,
      recent:this.recent,target:this.target,verification:this.verification,feedback:this.feedback};
  }
}
