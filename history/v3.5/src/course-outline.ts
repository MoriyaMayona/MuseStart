import {theoryCurriculum} from './theory-curriculum.ts';
import {rhythmSections} from './performance-lesson.ts';
export interface OutlineSection {title:string;start:number;end:number;}
export function performanceSections(id:string):OutlineSection[]{if(id==='P11')return rhythmSections();const ranges:Record<string,[string,number,number][]>={
 P12:[['相邻音高与键位',0,2],['玛丽短句模仿',3,6],['四句连接',7,7]],
 P13:[['第1至4小节：短句到连接',0,2],['第5至8小节：回应句连接',3,5],['前八小节连续演奏',6,7]],
 P14:[['中段新材料：第9至12小节',0,2],['回归与整曲连续演奏',3,5],['可选复习：前八小节',6,7]],
 P15:[['单鼓与拍位',0,2],['双鼓组合',3,4],['指定完整图案',5,7]],
 P16:[['单和弦定点',0,3],['两和弦连接',4,5],['给定进行与收束',6,7]],
 P17:[['听参照进入短句',0,3],['连接两小节',4,5],['四小节配合',6,7]],
 P18:[['三声部录制',0,2],['作品回听检查',3,3],['命名与交付',4,4]],
 P19:[['认识分轨与录制',0,2],['编辑、交付与去向',3,5]],
 P20:[['自由演奏与同步录制',0,2],['保留与学习去向',3,4]]
 };return (ranges[id]??[]).map(([title,start,end])=>({title,start,end}));}
export interface TheoryUnit {title:string;lines:string[];}
export const theoryUnits:Record<string,TheoryUnit[]>=Object.fromEntries(Object.entries(theoryCurriculum).map(([id,units])=>[id,units.map(u=>({title:u.title,lines:u.lines}))]));
export function theorySections(id:string):OutlineSection[]{return theoryUnits[id]?[{title:'听觉概念与辨别',start:0,end:1},{title:'关系迁移与改编',start:2,end:3}]:[];}
