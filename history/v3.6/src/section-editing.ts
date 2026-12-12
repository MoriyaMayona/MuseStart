import {uid,nowISO,tracks,type Project} from './model.ts';
import {spokenInteger,type SectionRequest} from './section-commands.ts';
export function orderedSections(p:Project){const ids=[...new Set(p.arrangement.map(x=>x.sectionId))];return [...ids,...Object.keys(p.sections).filter(id=>!ids.includes(id))].map(id=>p.sections[id]);}
export function resolveSection(p:Project,current:string,reference:string){const ordered=orderedSections(p),ref=reference.toUpperCase().replace(/^第/,'');const found=['当前','这一','本'].includes(ref)?p.sections[current]:ordered.find(s=>s.name.toUpperCase()===ref)||ordered[spokenInteger(ref)-1];if(!found)throw Error('没有找到该段，请说段落列表。');return found;}
export function nextSectionName(p:Project){for(let i=0;i<1024;i++){const name=i<26?String.fromCharCode(65+i):'段落'+(i+1);if(!Object.values(p.sections).some(s=>s.name===name))return name;}throw Error('段落数量已达上限。');}
export function editSections(project:Project,current:string,request:Extract<SectionRequest,{action:'copy'|'delete'|'move'|'order'}>){
 const next=structuredClone(project);let selected=current;const source=request.action==='order'?null:resolveSection(next,current,request.section);
 if(request.action==='copy'){
  if(Object.keys(next.sections).length>=1024||next.arrangement.length>=4096)throw Error('段落或排列数量已达上限。');
  const original=source!,takes=Object.values(next.takes).filter(t=>t.sectionId===original.id),captureIds=new Set(takes.map(t=>t.captureId));
  const captures=Object.values(next.captures).filter(c=>captureIds.has(c.id));const ids=new Map<string,string>();const register=(id:string|null|undefined)=>{if(id&&!ids.has(id))ids.set(id,uid());};register(original.id);for(const t of tracks)for(const l of original.tracks[t].layers)register(l.id);
  for(const take of takes){register(take.id);register(take.operationId);register(take.captureId);for(const event of take.events){register(event.id);if(event.value.kind==='note')register(event.value.noteId);}}
  for(const capture of captures)register(capture.id);
  const remap=(value:unknown,key=''):unknown=>{if(typeof value==='string')return /(?:Id|Ids)$|^id$/.test(key)?ids.get(value)??value:value;if(Array.isArray(value))return value.map(v=>remap(v,key));if(value&&typeof value==='object'){if('sha256' in value)return structuredClone(value);return Object.fromEntries(Object.entries(value).map(([k,v])=>[ids.get(k)??k,remap(v,key==='pinnedTakes'?'takeIds':k)]));}return value;};
  const copy=remap(original) as typeof original;copy.name=nextSectionName(next);next.sections[copy.id]=copy;
  for(const take of takes){const cloned=remap(take) as typeof take;next.takes[cloned.id]=cloned;}for(const capture of captures){const cloned=remap(capture) as typeof capture;next.captures[cloned.id]=cloned;}
  const index=next.arrangement.map(x=>x.sectionId).lastIndexOf(original.id),instance=next.arrangement[index];next.arrangement.splice(index+1,0,{instanceId:uid(),sectionId:copy.id,repeatCount:1,pinnedTakes:instance?remap(instance.pinnedTakes) as typeof instance.pinnedTakes:{melody:[],drums:[],chords:[]}});selected=copy.id;
 }else if(request.action==='delete'){
  if(Object.keys(next.sections).length<=1)throw Error('至少保留一段；可以新建作品从A段重新开始。');const id=source!.id,index=orderedSections(next).findIndex(s=>s.id===id);delete next.sections[id];next.arrangement=next.arrangement.filter(x=>x.sectionId!==id);const removedCaptures=new Set<string>();for(const [key,t]of Object.entries(next.takes))if(t.sectionId===id){removedCaptures.add(t.captureId);delete next.takes[key];}for(const id of removedCaptures)if(!Object.values(next.takes).some(t=>t.captureId===id))delete next.captures[id];if(next.compositionTask?.sectionId===id)delete next.compositionTask;if(selected===id){const ordered=orderedSections(next);selected=ordered[Math.min(index,ordered.length-1)].id;}
 }else if(request.action==='move'){
  const id=source!.id,items=next.arrangement.filter(x=>x.sectionId===id),rest=next.arrangement.filter(x=>x.sectionId!==id);let index:number;
  if(request.placement==='position'){const ordered=[...new Set(rest.map(x=>x.sectionId))];const pos=request.target==='first'?1:request.target==='last'?ordered.length+1:Number(request.target);if(!Number.isInteger(pos)||pos<1||pos>ordered.length+1)throw Error('移动位置超出段落范围。');index=pos===ordered.length+1?rest.length:rest.findIndex(x=>x.sectionId===ordered[pos-1]);}
  else{const target=resolveSection(next,current,request.target);if(target.id===id)throw Error('目标和当前段相同，无需移动。');index=request.placement==='before'?rest.findIndex(x=>x.sectionId===target.id):rest.map(x=>x.sectionId).lastIndexOf(target.id)+1;}
  rest.splice(index,0,...items);next.arrangement=rest;
 }else if(request.action==='order'){
  const ids=request.sections.map(ref=>resolveSection(next,current,ref).id);if(new Set(ids).size!==ids.length||ids.length!==Object.keys(next.sections).length)throw Error('请把每个段落按希望的顺序说一遍，不能重复或遗漏。');next.arrangement=ids.flatMap(id=>next.arrangement.filter(x=>x.sectionId===id));
 }
 next.updatedAt=nowISO();return {project:next,sectionId:selected};
}
