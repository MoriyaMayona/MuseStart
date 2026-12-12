import {performanceIds,exerciseBank} from './performance-lesson.ts';
import {performanceSections} from './course-outline.ts';
import {spokenInteger} from './section-commands.ts';
export function practiceNavigation(text:string,current:string,index:number){
 const t=text.replace(/[，,。！？!?‘’“”'"\s]/g,'');if(/不要|不想|别|怎么|如何/.test(t))return null;
 if(/玛丽|小羔羊|小羊羔/.test(t))return {chapter:'P12',index:3,reason:'内容定位'};
 if(/欢乐颂/.test(t)){if(/中段|中间/.test(t))return {chapter:'P13',index:4,reason:'内容定位'};if(/完整|整曲/.test(t))return {chapter:'P14',index:5,reason:'内容定位'};}
 const num='([一二三四五六七八九十两0-9]+)';const group=t.match(new RegExp('第'+num+'组'));const part=t.match(new RegExp('第'+num+'(?:部分|阶段)'));const course=t.match(new RegExp('第'+num+'(?:课|章)'));
 const relative=/上(?:一|一个)组|前一组|下(?:一|一个)组|后一组|上(?:一|一个)(?:部分|阶段)|下(?:一|一个)(?:部分|阶段)|上一课|下一课|上一章|下一章/.test(t);
 if(!relative&&!group&&!part)return null;
 let chapter=course?performanceIds[spokenInteger(course[1])-1]:current;if(!chapter)return {error:'没有这门课程，请选择第一至第九课。'};
 if(/上一课|上一章|下一课|下一章/.test(t)){const delta=/上一/.test(t)?-1:1;chapter=performanceIds[performanceIds.indexOf(current)+delta];if(!chapter)return {error:'已经到课程边界，未改变当前练习。'};}
 const sections=performanceSections(chapter);let target=chapter===current?index:0,reason='按指定组号';
 if(part){const section=sections[spokenInteger(part[1])-1];if(!section)return {error:'本课没有这个部分，请选择已有阶段。'};target=section.start+(group?spokenInteger(group[1])-1:0);if(target>section.end)return {error:'该部分没有这么多组，当前练习未改变。'};reason='部分内组号';}
 else if(/上一部分|上一个部分|上一阶段|上一个阶段|下一部分|下一个部分|下一阶段|下一个阶段/.test(t)){const at=sections.findIndex(s=>index>=s.start&&index<=s.end),delta=/上一/.test(t)?-1:1,section=sections[at+delta];if(!section)return {error:'已经到本课阶段边界，未改变当前练习。'};target=section.start;reason='相邻部分';}
 else if(group)target=spokenInteger(group[1])-1;
 else if(/上一组|上一个组|前一组|下一组|下一个组|后一组/.test(t)){target=index+(/上一|上一个|前一/.test(t)?-1:1);reason='按当前课的相邻组理解';}
 if(target>=exerciseBank(chapter).length&&/下一组|下一个组|后一组/.test(t)){const next=performanceIds[performanceIds.indexOf(chapter)+1];if(next)return {chapter:next,index:0,reason:'章节回顾'};}
 if(target<0||target>=exerciseBank(chapter).length)return {error:'已经到本课练习边界，未跳到其他课程。'};
 return {chapter,index:target,reason};
}
