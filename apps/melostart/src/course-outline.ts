import {theoryCurriculum} from './theory-curriculum.ts';
import {rhythmSections} from './performance-lesson.ts';
export interface OutlineSection {title:string;start:number;end:number;}
export function performanceSections(id:string):OutlineSection[]{if(id==='P11')return rhythmSections();const ranges:Record<string,[string,number,number][]>={
 P12:[['相邻音高与键位',0,2],['玛丽短句模仿',3,6],['四句连接',7,7]],
 P13:[['第1至4小节：短句到连接',0,2],['第5至8小节：回应句连接',3,5],['前八小节连续演奏',6,7]],
 P14:[['中段新材料：第9至12小节',0,2],['回归与整曲连续演奏',3,5],['可选复习：前八小节',6,7]],
 P15:[['单鼓与拍位',0,2],['双鼓组合',3,4],['指定完整图案',5,7],['风格对比',8,10],['不同拍号',11,16],['自由创作',17,17]],
 P16:[['定位与主属变化',0,1],['欢乐颂分句伴奏',2,6],['全曲伴奏',7,7]],
 P17:[['旋律配鼓点与和弦',0,2],['三声部合奏',3,3]],
 P19:[['准备与旋律实操',0,2],['鼓点与和弦实操',3,6],['命名保存',7,7],['新段接录与去向',8,9]],
 P20:[['准备与同步录制',0,2],['修改与命名保存',3,4],['新段接录与去向',5,6]]
 };return (ranges[id]??[]).map(([title,start,end])=>({title,start,end}));}
export interface TheoryUnit {title:string;lines:string[];}
export const theoryUnits:Record<string,TheoryUnit[]>=Object.fromEntries(Object.entries(theoryCurriculum).map(([id,units])=>[id,units.map(u=>({title:u.title,lines:u.lines}))]));
export function theorySections(id:string):OutlineSection[]{const titles:Record<string,string[]>={T01:['速度与重拍','休止与附点'],T02:['主音与音程','调式与移调'],T03:['构成音与三和弦','七和弦与和弦变化'],T04:['低音与排列','连接与回归'],T05:['主和弦与属和弦','展开与收束'],T06:['重复与句尾','问答与变奏'],T07:['重复与对比','回归与次序'],T08:['声部与密度','伴奏与合奏']};return (titles[id]??[]).map((title,i)=>({title,start:i*2,end:i*2+1}));}
