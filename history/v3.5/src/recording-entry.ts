export type EntryValues={title:string;meter:string;bpm:number;bars:number;tonic:number;scaleId:string};
export type EntryPatch=Partial<EntryValues>&{projectId?:string|null};
const meters=['2/4','3/4','4/4','5/4','6/4','7/8', '11/8', '6/8','9/8','12/8'];
const scales=['major','minor','harmonicMinor','dorian','mixolydian','lydian','phrygian','locrian'];
export class RecordingEntry {
 kind:'new'|'existing'|null=null;values:Partial<EntryValues>={};projectId:string|null=null;
 update(action:string,patch:EntryPatch={},projects:{id:string;title:string}[]=[]){
  if(!['new','existing','update','defaults'].includes(action))throw Error('设置操作无效');
  const values={...this.values},kind=action==='new'?'new':action==='existing'?'existing':this.kind;let projectId=this.projectId;
  for(const [key,value] of Object.entries(patch)){if(value===null||value===undefined)continue;
   if(key==='title'){if(typeof value!=='string'||!value.trim()||value.length>100)throw Error('作品名称需要1至100个字');values.title=value.trim();}
   if(key==='meter'){if(!meters.includes(String(value)))throw Error('不支持这个拍号，请重新说明');values.meter=String(value);}
   if(key==='bpm'||key==='bars'||key==='tonic'){const n=value as number;if(!Number.isInteger(n)||n<(key==='bpm'?40:key==='bars'?1:0)||n>(key==='bpm'?180:key==='bars'?1024:11))throw Error('速度40至180，小节数1至1024，主音0至11');values[key]=n;}
   if(key==='scaleId'){if(!scales.includes(String(value)))throw Error('不支持这个调式');values.scaleId=String(value);}
   if(key==='projectId'){if(!projects.some(p=>p.id===value))throw Error('没有找到这个作品，请重新选择');projectId=String(value);}
  }
  if(action==='defaults'){if(kind!=='new')throw Error('请先明确新建还是继续');Object.assign(values,{meter:values.meter??'4/4',bpm:values.bpm??90,bars:values.bars??4,tonic:values.tonic??0,scaleId:values.scaleId??'major'});}
  this.kind=kind;this.values=values;this.projectId=projectId;
 }
 get missing(){return (['meter','bpm','bars','tonic','scaleId'] as const).filter(key=>this.values[key]===undefined);}
 get next(){if(!this.kind)return 'intent';if(this.kind==='existing')return this.projectId?'confirm':'project';for(const key of ['meter','bpm','bars','tonic','scaleId'] as const)if(this.values[key]===undefined)return key;return 'confirm';}
 question(projects:{id:string;title:string}[]=[]){const reply='请按住助手键说话，松开提交。';const next=this.next;
  if(next==='intent')return '已进入分轨录制。先录旋律，再配鼓点与和弦。你想新建作品还是继续已有作品？新建时请一次告诉我拍号、速度、这一段的小节数、主音和调式，也可以一起说作品名。例如：新建一首，四四拍，速度一百二十，八小节，D小调。没说到的参数我再追问。'+reply;
  if(next==='project')return projects.length?'要继续哪首作品？已有'+projects.map((p,i)=>`${i+1}，${p.title}`).join('；')+'。请说作品名称或序号。'+reply:'还没有可继续的作品，要新建一首吗？'+reply;
  const questions:Record<string,string>={meter:'用什么拍号？例如四四拍；不确定可以说推荐。',bpm:'速度设为每分钟多少拍？建议先用90拍。',bars:'这一段录多少小节？建议先用4小节。',tonic:'用哪个主音？例如C；不确定建议用C。',scaleId:'用什么调式？例如大调或小调；不确定建议大调。'};
  return next==='confirm'?'设置已收齐，等待录制键确认。':'还需要'+this.missing.map(key=>({meter:'拍号',bpm:'速度',bars:'小节数',tonic:'主音',scaleId:'调式'}[key])).join('、')+'。可以一句话一起告诉我，已说过的参数会保留。'+reply;
 }
}
