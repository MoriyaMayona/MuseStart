export interface Groove {id:string;bars:number;barTicks:number;beatTicks:number;events:{tick:number;slot:string;velocity:number}[];}
export function sourceGroove(style:string,index:number,meter:string):Groove{
 const original=window.DM.grooves.PATTERNS.filter((g:any)=>g.styleId===style)[index];
 if(!original)throw Error('原版鼓点预设不存在');
 // Exact adaptation from the supplied stable app.js groove(): retain full source bars.
 if(original.meter.join('/')===meter)return structuredClone(original);
 const [n,d]=meter.split('/').map(Number),target=(d===8?(n%3===0?n/3:n/2):n)*96;
 return structuredClone({...original,meter:[n,d],beatTicks:96,barTicks:target,events:original.events.map((e:any)=>({...e,tick:Math.floor(e.tick/original.barTicks)*target+Math.round((e.tick%original.barTicks)/original.barTicks*target)}))});
}
export function overview(g:Groove,rows:string[],cells=8):string{
 const bits=Array(32).fill('0');for(const event of g.events){const row=rows.indexOf(event.slot);if(row>=0){const col=Math.min(cells-1,Math.floor((event.tick%g.barTicks)/g.barTicks*cells));bits[row*8+col]='1';}}return bits.join('');
}
