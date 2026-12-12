/* Pure music-data operations: grouped takes replace only their covered bars. */
(()=>{'use strict';
function split(take){const bars=take.bars||1,result={};for(let i=0;i<bars;i++){const events=[];for(const [j,n]of take.events.entries()){if(take.target==='chords'){if(n.start>=i*4&&n.start<(i+1)*4)events.push({...n,start:n.start-i*4});continue}const start=Math.max(n.start,i*4),end=Math.min(n.start+n.duration,(i+1)*4);if(end>start)events.push({...n,start:start-i*4,duration:end-start,linkId:n.linkId||take.id+':'+j})}result[take.bar+i]={...take,id:bars===1?take.id:take.id+':bar'+i,bars:1,bar:take.bar+i,events,accepted:true,parentId:take.id}}
return result}
function compile(takes,bars,{compact=false}={}){const result=[],links=new Map();for(let i=0;i<bars.length;i++){const bar=bars[i],take=takes[bar];if(!take)continue;for(const n of take.events){const at=(compact?i:bar-bars[0])*4+n.start,key=n.linkId&&n.linkId+'/'+take.settings.tone,previous=key&&links.get(key);if(previous&&Math.abs(previous[0]+previous[1]-at)<.00001){previous[1]+=n.duration;continue}const event=[at,n.duration,n.midi,{tone:take.settings.tone}];result.push(event);if(key)links.set(key,event)}}return result.sort((a,b)=>a[0]-b[0])}
window.CourseRounds={split,compile,sizes:[1,2,4,8],starts:(total,size)=>Array.from({length:Math.ceil(total/size)},(_,i)=>i*size)};
})();
