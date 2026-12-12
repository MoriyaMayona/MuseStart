import {create,chord,timing} from './core.mjs';
export const lessons=[
 {title:'先认识暂停与查询',body:'你随时可以停下来。先试听，再修改，每次修改都可以撤销。这里不要求先记住全部控件功能。',task:'听一次完整示范，再点暂停和查询。',check:(e,f)=>f.demo&&f.queried,hints:['先听整体，不急着按键。','播放和暂停在右下，查询在上方辅助区。']},
 {title:'听四种鼓声',body:'A到D依次是开镲、闭镲、拍手、底鼓。它们也对应矩阵的四列。',task:'分别试听A、B、C、D。',check:(e,f)=>f.pads.size===4,hints:['注意开镲和闭镲的尾音差别。','A—D在前面左上方。']},
 {title:'拍点在哪里',body:'当前4/4细分2，一小节8格：第1、3、5、7排是四个拍点。矩阵从上往下读取，不用的第9—12排不会拖长小节。',task:'在底鼓列按第1、5排，其他位置保持弹起。',check:e=>e.p.bars[e.bar].drums.every((a,c)=>a.every((v,r)=>v===(c===3&&(r===0||r===4)))),hints:['两次底鼓相隔两拍。','底鼓是第4列，按第1排和第5排。']},
 {title:'让拍手加入',body:'拍手放在第二、第四拍，与底鼓交错。默认网格下它们是第3、第7排。',task:'保留底鼓1、5，加入拍手3、7。',check:e=>e.p.bars[e.bar].drums.every((a,c)=>a.every((v,r)=>v===((c===3&&(r===0||r===4))||(c===2&&(r===2||r===6))))),hints:['先听鼓示范，找出两个交替声部。','拍手第3列，位置3和7。']},
 {title:'主音与旋律',body:'14个琴键的音高固定为C3到B4的白键，第8键是中央C。修改和弦主音或音阶不会改变实体琴键的音高。',task:'选旋律轨，在当前小节位置1、3、5写入第8、10、12键，时长两格。',check:e=>[60,64,67].every((n,i)=>e.p.bars[e.bar].melody.some(v=>v.midi===n&&v.pos===i*2&&v.duration===2)),hints:['按琴键只试听，写入才保存。','先选择旋律轨、位置和时长，再按确认写入。']},
 {title:'和弦提供背景',body:'默认第一级和弦包含主音、三音、五音。先听单独和弦，再加入刚才的旋律。',task:'选和弦轨，按槽1，在位置1写入持续一小节的和弦。',check:e=>e.p.bars[e.bar].chords.some(v=>v.pos===0&&v.duration===timing(e.p).cells),hints:['和弦进行与伴奏型是两个任务。','选择和弦轨、位置1、时长一小节，按槽1再确认写入。']},
 {title:'试试分解伴奏型',body:'矩阵切到伴奏型后四列是一音、三音、五音、七音。切换前必须复位和对齐，不会把旧鼓点误写到模板。',task:'切到伴奏型；对齐后尝试输入至少四个起音，试听当前和弦。',check:e=>e.p.template.flat().filter(Boolean).length>=4,hints:['用四分细分网格可以更直观地理解1535。','你也可以先用预设演奏型，不必立即编复杂模板。']},
 {title:'学习和弦编辑',body:'入门保护默认七个和弦，只允许编辑第8槽。性质、根音、转位、音区与演奏型分别保存，取消不会影响旧槽。',task:'选槽8，说“编辑这个和弦”，调整性质并确认保存。',check:(e,f)=>f.slotEdited,hints:['先选槽8，再进入编辑。','旋钮1切换属性，加减预览，点击保存和弦修改。']},
 {title:'录下一句演奏',body:'先确认哪条轨、哪一小节，预备一小节后开始。保留前不会覆盖原作品；按暂停结束成待确认片段。',task:'选择旋律轨，录制一小节，试听后保留。',check:(e,f)=>f.takeKept,hints:['不擅长跟拍可以继续逐步编写。','录制按钮后先确认，再等待预备拍。']},
 {title:'组合与独立修改',body:'三个声部共享时间，但可以独立静音、修改、调音量。独听结束会恢复原来的静音状态。',task:'作品中加入鼓、旋律、和弦，独立修改一处并保存。再换一个新素材试试。',check:(e,f)=>e.p.bars.some(b=>b.drums.flat().some(Boolean))&&e.p.bars.some(b=>b.melody.length)&&e.p.bars.some(b=>b.chords.length)&&f.saved,hints:['先分别听，再一起听。','软件只检查结构，迁移任务与真实学习效果需要老师或用户测试。']}
];
export function demonstration(){const p=create();for(let b=0;b<4;b++){const a=p.bars[b];a.drums[3][0]=a.drums[3][4]=true;a.drums[2][2]=a.drums[2][6]=true;for(let i=0;i<8;i++)a.drums[1][i]=true;[0,2,4,2].forEach((v,i)=>a.melody.push({pos:i*2,duration:1.8,midi:60+[0,2,4,5,7,9,11][(v+b)%7]}));const slot=p.slots[[0,4,5,3][b]];a.chords.push({...chord(p,slot),pos:0,duration:8,pattern:slot.pattern});}return p;}

