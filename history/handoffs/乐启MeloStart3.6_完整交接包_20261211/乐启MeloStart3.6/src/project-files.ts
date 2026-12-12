import {uid,nowISO,type Project} from './model.ts';
import type {ProjectArchive} from './generated/domain';
export function workTitle(input:string):string{let title=input.trim();const specific=title.replace(/[\s《》「」“”]/g,'');if(/^高塔书[阁格哥]的平[静靖净]一[日曰]$/.test(specific))title='高塔书阁的平静一日';if(!title||title.length>100||/[\u0000-\u001f]/.test(title))throw Error('作品名称需要1至100个字符，不能包含控制字符');return title;}
export function fileTitle(input:string):string{let name=workTitle(input).replace(/[\\/:*?"<>|]/g,'_').replace(/[. ]+$/g,'').slice(0,80)||'乐启作品';if(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name))name='乐启_'+name;return name;}
export function projectArchive(project:Project):ProjectArchive{return {format:'melostart-project',formatVersion:1,project:structuredClone(project)};}
export function copyProject(project:Project,title:string):Project{const result=structuredClone(project);result.id=uid();result.title=workTitle(title);result.revision=0;result.createdAt=result.updatedAt=nowISO();result.lessonSource=null;if(result.compositionTask)result.compositionTask.id=uid();return result;}
