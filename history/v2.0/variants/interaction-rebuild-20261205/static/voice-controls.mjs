// Product adapter for the reference tool loop; music rendering stays in js/app.js.
import {voiceStateSnapshot} from './voice-state.mjs';
const volumeTools=['set_music_volume','set_assistant_volume'];
const volumeTargets={
 music:['volume','音乐总'],
 drums:['drumVolume','鼓点'],
 chords:['chordVolume','和弦'],
 piano:['pianoVolume','钢琴'],
};
const namedVolumeTarget=text=>/钢琴|琴键/.test(text)?'piano':/和弦/.test(text)?'chords':/鼓点|鼓组/.test(text)?'drums':'music';
const steps=['请选择一种音乐风格。再次选择当前风格也可以。','请选择一个鼓点，听它完整播放一次。','请选择一个和弦键，听完一小节。','选择合奏模式，再点击循环播放。','请实际调整共同速度和音乐总音量。','点击停止，结束这次伴奏。'];
export class StudioControls {
 constructor(workstation,schemas,hooks={}){this.w=workstation;this.schemas=new Map(schemas.map(t=>[t.name,t.parameters]));this.hooks=hooks;this.lesson=-1;this.baseline=null;this.adjusted=new Set();this.recent=[];this.seen=new Map();this.epoch=0;this.executing=0;this.assistantVolume=80;}
 validate(name,args){const s=this.schemas.get(name);if(!s||!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!Object.hasOwn(s.properties,k))||s.required.some(k=>!Object.hasOwn(args,k)))return false;for(const [k,v]of Object.entries(args)){const p=s.properties[k];if(p.type==='integer'&&(!Number.isInteger(v)||v<p.minimum||v>p.maximum)||p.type==='string'&&(typeof v!=='string'||v.length<(p.minLength||0)||v.length>(p.maxLength||500))||p.enum&&!p.enum.includes(v))return false}if(['set_music_volume','set_assistant_volume'].includes(name))return args.operation==='set'?Object.hasOwn(args,'level')&&!Object.hasOwn(args,'amount'):!Object.hasOwn(args,'level');if(name==='set_timbre')return (args.target==='drums'?this.w.catalog().kits.map(k=>k.id):this.w.catalog().timbres.chords.map(x=>x.id)).includes(args.timbre);return true}
 tutorial(){if(globalThis.SongLesson?.active())return globalThis.SongLesson.state();return this.lesson<0?null:{step:this.lesson+1,total:steps.length,instruction:steps[this.lesson]}}
 snapshot(){const state=this.w.getState(),catalog=this.w.catalog();state.interactionMode=globalThis.AppInputMode?.value()||'screen';state.project=globalThis.ProjectStudio?.snapshot();state.keyGuide=globalThis.KeyGuide?.snapshot();state.controller=globalThis.ControllerConnection?.snapshot();if(state.playback){state.playback.actual.volume=state.selected.volume;state.playback.effectiveMeter=this.w.debug?.meter?.(state.playback.actual,state.playback.part)||state.playback.actual.meter||'4/4'}return voiceStateSnapshot({...state,catalog:{styles:catalog.styles,drums:catalog.grooves.map(g=>({id:g.id,name:g.name,meter:g.meter,bars:g.bars})),chords:Array.from({length:8},(_,i)=>({option:i+1,name:globalThis.ChordRules?.harmony(state.selected,i).name})),kits:catalog.kits,chordTimbres:this.w.catalog().timbres.chords.map(x=>x.id)},assistantVolume:this.assistantVolume,tutorial:this.tutorial(),pendingOperations:state.playback?.pending?Object.entries(state.selected).filter(([k,v])=>v!==state.playback.actual[k]).map(([setting,value])=>({setting,value,status:'waiting-next-bar'})):[],recentOperations:this.recent.slice(-8)})}
 remember(name,args,result){this.recent.push({name,args,ok:result.ok,status:result.status||'applied',message:result.message||result.error||'',at:Date.now()});if(this.recent.length>30)this.recent.shift()}
 pending(name,args,state=this.w.getState()){const p=state.playback;if(!p?.pending)return false;const different=key=>state.selected[key]!==p.actual[key];if(name==='set_style')return different('style');if(name==='select_drum_pattern')return p.part!=='chords'&&(different('drum')||different('style'));if(name==='select_chord_option')return p.part!=='drums'&&(different('chord')||different('style'));if(name==='set_timbre')return args.target==='drums'?p.part!=='chords'&&different('kit'):p.part!=='drums'&&different('tone');if(name==='set_tempo')return different('bpm');if(name==='set_playback_mode')return different('mode');return name==='start_loop'||name==='play_once'}
 lessonChanged(){this.hooks.lesson?.(this.tutorial());this.hooks.state?.()}
 next(){this.baseline=null;this.lesson++;if(this.lesson>=steps.length){this.lesson=-1;this.hooks.notice?.('教学完成。你已经会选择伴奏、合奏、调速度和音量并停止。')}if(this.lesson===4)this.adjusted.clear();this.lessonChanged()}
 onEvent(e){if(e.type==='stop'&&!this.resetting){this.epoch++;this.hooks.stop?.()}if(this.lesson>=0){if(e.type==='change'){if(this.lesson===0&&e.action==='style')this.next();else if(this.lesson===1&&e.action==='drum')this.baseline='drums';else if(this.lesson===2&&e.action==='chord')this.baseline='chords';else if(this.lesson===4&&['bpm','volume'].includes(e.action)&&e.previous!==e.value){this.adjusted.add(e.action);if(this.adjusted.size===2)this.next()}}else if(e.type==='started'){if(this.lesson===1&&this.baseline==='drums'&&e.part==='drums'&&!e.loop)this.baseline='drums-started';if(this.lesson===2&&this.baseline==='chords'&&e.part==='chords'&&!e.loop)this.baseline='chords-started';if(this.lesson===3&&e.loop&&e.part==='ensemble')this.next()}else if(e.type==='complete'&&(this.lesson===1&&this.baseline==='drums-started'||this.lesson===2&&this.baseline==='chords-started'))this.next();else if(e.type==='stop'){this.baseline=null;if(this.lesson===5)this.next()}}
 if(['change','started','stop','complete','boundary','error'].includes(e.type)){if(!this.executing)this.remember('page:'+e.type,e.action?{action:e.action,value:e.value}:{},{ok:e.type!=='error',status:this.w.getState().playback?.pending?'pending':'applied',message:e.message||''});this.hooks.state?.();if(e.type==='error')this.hooks.notice?.(e.message)}}
 async apply(name,args,request={}){if((name==='start_tutorial'||name==='studio_action'&&args.action==='course')&&(/录制|重录/.test(globalThis.LastExplicitRequest||'')||globalThis.CreativeMode&&!/教学|教程|学习/.test(globalThis.LastExplicitRequest||'')))return {ok:false,status:'rejected',error:'当前是自由创作录制请求，不能启动教学。'};
  if(name==='studio_action'&&this.validate(name,args)){const message=await globalThis.ProjectStudio.action(args.action,args.value);return {ok:true,status:'applied',message}}
  let track=request.track;
  if(request.source==='model'){
   const text=request.utterance||'';
   if(name==='skip_step'&&!/跳过|略过/.test(text))throw Error('尚未收到跳过请求；只说完成了不能让教学过关。');
   if(name==='set_tempo'||volumeTools.includes(name)){
    const parsed=localRequest(text,this.snapshot());
    const relevant=Array.isArray(parsed)?parsed.filter(item=>name==='set_tempo'?item.name===name:volumeTools.includes(item.name)):[];
    if(relevant.length!==1)throw Error('请明确说出一项要调整的速度或音量。当前设置未改变。');
    ({name,arguments:args,track}=relevant[0]);
   }
  }
  if(!this.validate(name,args))throw Error('工具或参数无效，未执行。');
  const w=this.w;
  if(name==='query_state')return {ok:true,status:'observed',state:this.snapshot()};
  if(name==='start_tutorial'&&globalThis.SongLesson){const message=await SongLesson.action('course');return {ok:true,status:'applied',message,tutorial:SongLesson.state()}}
  if(globalThis.SongLesson?.active()&&['repeat_step','skip_step','exit_tutorial'].includes(name)){const message=await SongLesson.action({repeat_step:'repeat',skip_step:'next',exit_tutorial:'exit'}[name]);return {ok:true,status:'applied',message,tutorial:SongLesson.state()}}
  if(name==='start_tutorial'){globalThis.KeyGuide?.setTeaching(true);this.lesson=0;this.baseline=null;this.adjusted.clear();this.resetting=true;try{await w.operate('stop')}finally{this.resetting=false}this.lessonChanged();return {ok:true,status:'applied',tutorial:this.tutorial()}}
  if(name==='repeat_step')return {ok:true,status:'observed',tutorial:this.tutorial(),message:this.tutorial()?.instruction||'当前没有进行中的教学。'};
  if(name==='skip_step'){if(this.lesson<0)throw Error('当前没有进行中的教学。');this.next();return {ok:true,status:'applied',tutorial:this.tutorial()}}
  if(name==='exit_tutorial'){globalThis.KeyGuide?.setTeaching(false);this.lesson=-1;this.baseline=null;this.lessonChanged();return {ok:true,status:'applied',message:'已退出教学，对话和正常音乐保持原状态。'}}
  if(volumeTools.includes(name)){
   const assistant=name==='set_assistant_volume';
   const [setting,label]=assistant?[null,'助手']:volumeTargets[track]||volumeTargets.music;
   const before=assistant?this.assistantVolume:w.getState().selected[setting];
   const amount=args.amount??10;
   const level=Math.max(0,Math.min(100,args.operation==='set'?args.level:before+(args.operation==='increase'?amount:-amount)));
   if(assistant){this.assistantVolume=level;this.hooks.assistantVolume?.(level)}
   else await w.operate(setting,level);
   return {ok:true,status:'applied',before,level,target:assistant?'assistant':track||'music',message:'已将'+label+'音量调到'+level+'%。'};
  }
  const map={set_style:['style',args.style],select_drum_pattern:['drum',args.option-1],select_chord_option:['chord',args.option-1],set_timbre:[args.target==='drums'?'kit':'tone',args.timbre],set_playback_mode:['mode',args.mode],set_tempo:['bpm',args.bpm],play_once:['playOnce'],start_loop:['loop'],stop:['stop']};
  const operation=map[name];if(!operation)throw Error('未开放的操作。');const ok=await w.operate(...operation);if(!ok)throw Error('音乐未能开始，本次播放没有完成。');const pending=this.pending(name,args);return {ok:true,status:pending?'pending':'applied',message:pending?'已选中，等待下一小节切换。':name==='stop'?'已停止所有音乐。':'操作已执行。'};
 }
 async batch(items,request={}){
  if(!Array.isArray(items)||!items.length||items.length>12)return [];
  items=items.map(item=>item.call_id?item:{...item,call_id:crypto.randomUUID()});
  const epoch=this.epoch,results=[],fresh=new Set();this.executing++;
  try{const flushed=await this.w.transaction(async()=>{
   let cancelled=false;
   for(const item of items){const id=item.call_id;let result;
    if(this.seen.has(id))result=this.seen.get(id);
    else if(cancelled||this.epoch!==epoch){result={ok:false,status:'cancelled',error:'停止或新操作已取消旧任务。'};this.seen.set(id,result)}
    else{try{result=await this.apply(item.name,item.arguments||{},{...request,track:item.track});if(item.name==='stop')cancelled=true}catch(e){result={ok:false,status:'failed',error:e.message};cancelled=true;this.w.cancelDeferred()}this.seen.set(id,result);fresh.add(id)}
    results.push({call_id:id,result});
   }
  });
  if(flushed.started===false)for(const item of results)if(item.result.ok&&['play_once','start_loop','select_drum_pattern','select_chord_option','set_style'].includes(items.find(i=>i.call_id===item.call_id)?.name)){item.result.ok=false;item.result.status='failed';item.result.error='音乐未实际开始。'}
  const stopAt=items.findIndex(i=>i.name==='stop');for(const [index,item]of results.entries()){const source=items.find(i=>i.call_id===item.call_id);if(stopAt>=0&&index<stopAt&&['play_once','start_loop'].includes(source?.name)){item.result.ok=false;item.result.status='cancelled';item.result.error='本批次播放已被后续停止取消。'}else if(item.result.ok&&item.result.status!=='observed'){item.result.status=this.pending(source.name,source.arguments||{})?'pending':'applied';if(item.result.status==='pending')item.result.message='已选中，等待下一小节切换。';else if(item.result.message==='已选中，等待下一小节切换。')item.result.message='选择已应用。'}if(fresh.has(item.call_id))this.remember(source.name,source.arguments||{},item.result)}const state=this.snapshot();for(const item of results)item.result.state=state;
  if(this.seen.size>2000){const last=[...this.seen].slice(-1000);this.seen=new Map(last)}this.hooks.state?.();return results;
  }finally{this.executing--}
 }
}

function numberWords(s){return s.replace(/[零〇一二两三四五六七八九十百]+/g,w=>{const n={零:0,〇:0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};let total=0,current=0;for(const c of w){if(c==='百'){total+=(current||1)*100;current=0}else if(c==='十'){total+=(current||1)*10;current=0}else current=n[c]}return String(total+current)})}
function relativeAmount(text){const normalized=numberWords(text.replace(/(?:一点|1点)/g,'些'));const m=normalized.match(/(?:调小|调大|降低|提高|增大|减小|减少|增加|减|加|小|大|高|低)(\d+)/);return m?+m[1]:null}
export function localRequest(text,state){
 const studio=globalThis.ProjectStudio?.parse(text);if(studio)return studio;
 const raw=text.replace(/[。！？?!]/g,'').trim();
 if(/^(?:当前|现在的|已(?:经)?将|已(?:经)?把).*(?:速度|音量)/.test(raw)&&!/(?:请|帮我|想要|什么|多少|几成|吗)/.test(raw))return null;
 const normalized=raw.replace(/百分之([0-9零〇一二两三四五六七八九十百]+)/g,'$1%');const s=numberWords(normalized.replace(/\s/g,''));const action=(name,args={})=>({call_id:crypto.randomUUID(),name,arguments:args});
 if(/^(请|帮我)?(停止|停止播放|停止音乐|停下|停)(吧)?$/.test(s))return [action('stop')];
 if(/教我怎么用|开始教学/.test(s))return [action('start_tutorial')];if(/退出教学|结束教学/.test(s))return [action('exit_tutorial')];if(/^(请)?重复/.test(s))return [action('repeat_step')];if(/^(请)?跳过/.test(s))return [action('skip_step')];
 if(/现在选|(?:当前|现在).*(?:什么|多少|几成)/.test(s))return [action('query_state')];
 if(/接下来|下(?:一|1)步/.test(s))return {answer:state.tutorial?.instruction||'先选风格，再分别试听鼓点和和弦，然后点击合奏循环。'};
 if(/区别/.test(s))return {answer:'鼓点提供节奏与重音，和弦提供音高组合和进行；合奏时两者共用速度、拍号和起点。'};
 if(/没.*声音/.test(s))return {answer:state.selected.volume===0?'当前音乐总音量为零。可以调大总音量；助手音量独立。':!state.playback?'当前没有播放音乐，可以点击播放一次或循环播放。':'当前音频状态为'+state.audio+'。网页无法检测系统音量、扬声器连接或标签页是否静音，请检查这些项目。'};
 if(/怎么用|如何使用/.test(s))return {answer:'点击开始教学，按步骤选择风格、试听鼓点和和弦、合奏、调整速度和总音量，再停止。'};
 if(/为什么|是什么|多少|区别|特点|解释|能否/.test(s))return null;
 const parts=s.split(/然后|再接着|接着|，|,|并且|并/).filter(Boolean),out=[];
 for(const part of parts){let found=[];const push=(at,name,args,track)=>found.push({at,item:{...action(name,args),track}});let match;
  for(const style of state.catalog.styles){const at=part.indexOf(style.name);if(at>=0)push(at,'set_style',{style:style.id})}
  if((match=part.match(/鼓点(\d+)/)))push(match.index,'select_drum_pattern',{option:+match[1]});
  if((match=part.match(/和弦(?:方案)?(\d+)/)))push(match.index,'select_chord_option',{option:+match[1]});
  if(/换.*鼓组|换.*鼓.*音色/.test(part)){const kits=state.catalog.kits;push(0,'set_timbre',{target:'drums',timbre:kits[(kits.findIndex(k=>k.id===state.selected.kit)+1)%kits.length].id})}
  if((match=part.match(/速度(?:调整到|调到|调成|调为|改成|改为|设为|加到|降到|到)(\d+)(?![\d%])/)))push(match.index,'set_tempo',{bpm:+match[1]});
  if(/慢1点|慢一点/.test(part))push(0,'set_tempo',{bpm:Math.max(40,state.selected.bpm-10)});if(/快1点|快一点/.test(part))push(0,'set_tempo',{bpm:Math.min(180,state.selected.bpm+10)});
  const track=namedVolumeTarget(part),volMention=/音量|声音/.test(part);
  if(volMention||track!=='music'){
   const name=/助手|你的声音|你的音量|播报音量/.test(part)?'set_assistant_volume':'set_music_volume';
   if((volMention||part.includes('%'))&&(match=part.match(/(?:调整到|调到|调成|调为|改为|改成|设为|加到|降到)(\d+)/)))push(match.index,name,{operation:'set',level:+match[1]},track);
   else if(/调成一?半|调到一?半|设为一?半|调到1?半/.test(part))push(0,name,{operation:'set',level:50},track);
   else if((match=part.match(/调小|调大|降低|提高|增大|减小|减少|增加|[减加](?=\d)|小(?:1点|些|点)|大(?:1点|些|点)|高(?:1点|些|点)|低(?:1点|些|点)/))){
    const amount=relativeAmount(part);
    push(match.index,name,{operation:/小|低|减/.test(match[0])?'decrease':'increase',...(amount===null?{}:{amount})},track);
   }
  }
  if(/只播放鼓点|仅鼓点/.test(part))push(0,'set_playback_mode',{mode:'drums'});else if(/只播放和弦|仅和弦/.test(part))push(0,'set_playback_mode',{mode:'chords'});else if(/(?:1起|一起)播放|合奏/.test(part)){push(0,'set_playback_mode',{mode:'ensemble'});push(part.length,'start_loop',{})}
  if(/循环播放/.test(part)&&!found.some(x=>x.item.name==='start_loop'))push(part.indexOf('循环播放'),'start_loop',{});if(/播放(?:1|一)次/.test(part))push(part.indexOf('播放'),'play_once',{});
  if(!found.length)return null;out.push(...found.sort((a,b)=>a.at-b.at).map(x=>x.item));
 }
 return out.length?out:null;
}
