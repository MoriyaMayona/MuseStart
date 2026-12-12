// Recognize direct mode commands; leave explanations and negated phrases to dialogue.
export function spokenTeachingMode(text=''){
  const s=String(text).normalize('NFKC').replace(/[\s，,。.!！?？、：:]/g,'');
  if(/如果|假如|什么是|是什么意思|会怎样|会怎么样|怎么开启|如何开启/.test(s))return null;
  if(/(?:别|不要|不用|不需要|停止|取消)(?:再|给我)?(?:报|播报|念|讲解|告诉我|说)[\s\S]*(?:音名|什么音|哪个音|按的|按下|琴键|按键)/.test(s)||/^(?:我想|我要|我想要|请)?(?:自由弹琴|自由演奏|普通演奏|自己弹琴)(?:了|吧)?$/.test(s))return false;
  if(!/(?:不|别|不要|不用)(?:再)?(?:告诉我|报|播报|讲解|开启|进入)/.test(s)&&/(?:我(?:待会|等会|一会|现在|先|接下来|要|会|准备)?按|每次(?:我)?按|等我按|我先点击|我待会点击)[\s\S]*(?:告诉我|报音名|播报|说出|讲出)[\s\S]*(?:音|什么|啥|哪个|按的|按了)/.test(s))return true;
  const m=s.match(/^(?:(?:豆包|你好|请|帮我|给我|麻烦你|现在|我想要|我想|我要|能不能|能否|可不可以|可以|那么|那|好的|好))*(开启|打开|进入|启动|关闭|关掉|退出|结束|停用|停止|取消)(?:一下)?教学模式(?:吧|一下|好吗|好不好|可以吗|谢谢|了|哦|啊|呀)*$/);
  if(!m)return null;
  return ['开启','打开','进入','启动'].includes(m[1]);
}
export function spokenVolumeTargets(text=''){
  const s=String(text).replace(/^(?:你好[，,\s]*)?(?:豆包|小豆包|助手)(?:[，,、：:\s]+|(?=请|帮我|把|能不能|给我))/,'');
  const found=new Set();
  if(/琴|键盘|乐器|音乐|\b(?:piano|keyboard|music)\b/i.test(s))found.add('piano');
  if(/豆包|你的|你(?:说话|讲话|声音|音量|播报|讲解|大声|小声|轻声)|语音|人声|说话|讲话|讲解|播报|助手|\b(?:voice|assistant|your)\b/i.test(s))found.add('voice');
  return found;
}
const TARGETS={voice:'豆包',piano:'琴键'};
const exactKeys=(args,allowed)=>args&&typeof args==='object'&&!Array.isArray(args)&&Object.keys(args).every(k=>allowed.includes(k));
export class VoiceControls {
  constructor(hooks){this.hooks=hooks;this.teachingMode=false;this.pendingVolume=null;this.lastModeAction=null;}
  setTeachingMode(args){
    if(!exactKeys(args,['enabled'])||typeof args.enabled!=='boolean')throw Error('请明确开启或关闭教学模式。');
    this.teachingMode=args.enabled;this.lastModeAction={enabled:args.enabled,at:Date.now()};this.hooks.modeChanged(this.teachingMode);
    return {ok:true,teachingMode:this.teachingMode,text:this.teachingMode
      ?'教学模式已开启，按下实体琴键后，豆包会报音名，再播放对应琴音。'
      :'教学模式已关闭，按键只发琴音；语音对话仍然开启，可以继续控制模式、音量或提问。'};
  }
  shouldAnnounce({event,active,manualMuted,musicMuted,recording,playing}){
    return this.teachingMode&&event.type==='note.on'&&/^COM\d+$/i.test(event.source||'')&&!!active&&!manualMuted&&!musicMuted&&!recording&&!playing;
  }
  adjustVolume(args,now=Date.now()){
    if(!exactKeys(args,['target','operation','amount','level'])||!['voice','piano','unspecified'].includes(args.target)||!['increase','decrease','set'].includes(args.operation))throw Error('音量参数不正确。');
    if(args.operation==='set'){
      if(!Number.isInteger(args.level)||args.level<0||args.level>100||args.amount!==undefined)throw Error('请指定0到100的音量百分比。');
    }else if(args.level!==undefined||(args.amount!==undefined&&(!Number.isInteger(args.amount)||args.amount<1||args.amount>100)))throw Error('音量调整幅度应为1到100个百分点。');
    if(this.hooks.getUtterance&&args.target!=='unspecified'&&!spokenVolumeTargets(this.hooks.getUtterance()).has(args.target))args={...args,target:'unspecified'};
    const request={...args};
    if(args.target==='unspecified'){
      this.pendingVolume={...request,at:now};
      return {ok:false,needsClarification:true,changed:false,question:'你想调整豆包的音量，还是琴键的音量？',text:'你想调整豆包的音量，还是琴键的音量？'};
    }
    this.pendingVolume=null;
    const before=this.hooks.getLevels()[args.target],amount=args.amount??10;
    const requested=args.operation==='set'?args.level:before+(args.operation==='increase'?amount:-amount);
    const after=Math.max(0,Math.min(100,requested));
    this.hooks.setLevel(args.target,after);
    return {ok:true,changed:after!==before,target:args.target,before,level:after,levels:this.hooks.getLevels(),
      text:after===before?`${TARGETS[args.target]}音量已经是${after}%。`:`已将${TARGETS[args.target]}音量从${before}%调到${after}%。`};
  }
  resolveVolumeTarget(args,now=Date.now()){
    if(!exactKeys(args,['target'])||!Object.hasOwn(TARGETS,args.target))throw Error('请选择豆包音量或琴键音量。');
    if(this.hooks.getUtterance&&!spokenVolumeTargets(this.hooks.getUtterance()).has(args.target))return {ok:false,changed:false,needsClarification:true,text:'你想调整豆包的音量，还是琴键的音量？'};
    const request=this.pendingVolume;
    if(!request||now-request.at>120000){this.pendingVolume=null;return {ok:false,changed:false,text:'请再告诉我，需要把音量调大、调小，还是调到多少。'};}
    const {at,...change}=request;
    return this.adjustVolume({...change,target:args.target},now);
  }
  clearPendingVolume(){this.pendingVolume=null;}
  snapshot(now=Date.now()){
    const pending=this.pendingVolume&&now-this.pendingVolume.at<=120000?this.pendingVolume:null;
    return {available:true,teachingMode:this.teachingMode,lastModeAction:this.lastModeAction,levels:this.hooks.getLevels(),pendingVolume:pending};
  }
}
