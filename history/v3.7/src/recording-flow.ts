import type {Track} from './model.ts';
import {labels,beatsPerBar} from './model.ts';
export function metronomeGrid(meter:string){
 const [n,d]=meter.split('/').map(Number);if(!n||![4,8].includes(d))throw Error('拍号无效');
 return {bar:n*4/d,pulse:d===8?(n%3===0?1.5:.5):1};
}
export interface RecordingSummary {section:string;track:Track;meter:string;bpm:number;from:number;to:number;overdub:boolean;hasPrevious:boolean;references:Track[];}
export function recordingSummary(plan:RecordingSummary):string{
 const refs=plan.references.length?`录制时会播放已录的${plan.references.map(t=>labels[t]).join('、')}作为参照。`:'目前没有其他已录声部，先跟节拍器录制。';
 const edit=plan.overdub?'本次新增叠加层，保留原来的内容。':plan.hasPrevious?'本次替换所选层和范围，上一版可以撤销。':'本次录到当前空白层。';
 return `准备录制${plan.section}段的${labels[plan.track]}。拍号${plan.meter}，速度每分钟${plan.bpm}拍，第${plan.from}至${plan.to}小节，共${plan.to-plan.from+1}小节。${edit}${refs}正式录制约${Number(((plan.to-plan.from+1)*beatsPerBar(plan.meter)*60/plan.bpm).toFixed(1))}秒，另有一小节预备拍，录制全程有节拍器，结束自动保存。确认这些设置请再按录制键。需要修改，请按住助手键说出声部、拍号、速度和小节数，松开后等回答。`;
}
export const multitrackIntroduction='已进入分轨编辑录制。通常先录旋律，再听着旋律录鼓点和和弦。先按一次录制键听取设置，再按一次确认开始。预备一小节后跟节拍器演奏，到段尾自动保存。想修改拍号、速度、小节数或重录声部，请按住助手键说话。';
