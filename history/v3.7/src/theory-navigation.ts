export function theoryNavigation(text:string,current?:string,index=0):{chapter:string;index:number;fresh?:boolean}|{error:string}|undefined{
 const t=text.replace(/[，,。！？!?\s]/g,'').replace(/^请/,'');
 const chapter=current?.startsWith('T')?current:'T01';
 if(/不要|别|不想|怎么|如何|为什么|会不会|能不能|吗|是否/.test(t))return;
 if(/^(再练一次|这一遍再来一次|这一组再来一次|重新练习)$/.test(t))return {chapter,index,fresh:true};
 const restart=/从头(?:开始|学|学习|重来)|重新开始|重新学习|重学/.test(t);
 if(restart){if(/模块|乐理|整个|全部/.test(t))return {chapter:'T01',index:0,fresh:true};if(/小节|本节|这一节|这节/.test(t))return {chapter,index,fresh:true};return {chapter,index:0,fresh:true};}
 if(/^(上一小节|上一个小节|返回上一小节|回到上一小节|上一组|返回上一组|回到上一组|下一小节|下一个小节|下一组)$/.test(t)){
  const n=index+(t.includes('上')?-1:1);return n<0||n>3?{error:'本章'+(n<0?'已是第一':'已是最后一')+'小节。可以说上一章、下一章，或指定章节。'}:{chapter,index:n};
 }
 if(/^(上一章|上一课|返回上一章|回到上一章|下一章|下一课)$/.test(t)){
  const n=Number(chapter.slice(1))+(t.includes('上')?-1:1);return n<1||n>8?{error:n<1?'乐理教学已是第一章。':'乐理教学已是最后一章，可复习或选择其他模式。'}:{chapter:'T'+String(n).padStart(2,'0'),index:0};
 }
 const aliases=['节拍与节奏|拍号与细分|节拍|节奏','主音音阶与调式|主音|音阶|调式','和弦构成','转位与连接|转位','和弦功能','动机与乐句|动机|乐句','曲式','织体与改编|织体|改编'];
 const named=aliases.findIndex(a=>new RegExp('^(?:进入|学习|我想学|我想学习|回到|返回)?(?:'+a+')$').test(t));
 if(named>=0)return {chapter:'T'+String(named+1).padStart(2,'0'),index:0};
 const m=t.match(/^(?:进入|跳到|跳转到|回到|返回)?(?:乐理教学)?第([一二三四五六七八1-8])(?:章|课)(?:第([一二三四1-4])(?:小节|组))?$/);
 const num=(v:string)=>/[1-8]/.test(v)?Number(v):'一二三四五六七八'.indexOf(v)+1;
 if(m)return {chapter:'T'+String(num(m[1])).padStart(2,'0'),index:m[2]?num(m[2])-1:0};
 const u=t.match(/^(?:进入|跳到|回到|返回)?第([一二三四五六七八1-8])(?:小节|组)$/);
 if(u)return num(u[1])>4?{error:'每章只有四个小节，请说第一至第四小节。'}:{chapter,index:num(u[1])-1};
}
