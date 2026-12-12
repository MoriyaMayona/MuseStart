/* Two meters, three cumulative edits per meter, and independent configuration takes. */
(()=>{'use strict';
const names=['开镲','闭镲','拍手','底鼓'],keys=['style','drum','kit','matrixEnabled','matrixBits','meter','bpm','drumVolume'];
const mask=indices=>Array.from({length:32},(_,i)=>indices.includes(i)?'1':'0').join('');
const tasks=[
 {meter:'4/4',title:'四拍子',explanation:'四四拍，每小节数一、二、三、四，再回到一。每两格是一拍，共用8格。听第一拍的落脚，再感受四拍一组。',parts:[
  {bits:mask([24,28]),instruction:'先在底鼓行按下第1和第5格，对应第1拍和第3拍；其余格弹起。'},
  {bits:mask([24,28,18,22]),instruction:'保留底鼓1、5格，再在拍手行按下第3和第7格，对应第2拍和第4拍。'},
  {bits:mask([24,28,18,22,8,9,10,11,12,13,14,15]),instruction:'保留底鼓与拍手，再把闭镲行第1至第8格按下，听每拍两次的细分。'}]},
 {meter:'3/4',title:'三拍子',explanation:'三四拍，每小节数一、二、三，再回到一。每两格仍是一拍，但只用前6格，第7和第8格不发声。与刚才四拍一组比较，三拍就重新落到第一拍。',parts:[
  {bits:mask([24]),instruction:'先只在底鼓行按下第1格，标出每小节第一拍。前6格中其他位置弹起。'},
  {bits:mask([24,18,20]),instruction:'保留底鼓第1格，在拍手行按下第3和第5格，对应第2拍和第3拍。'},
  {bits:mask([24,18,20,8,9,10,11,12,13]),instruction:'保留底鼓与拍手，把闭镲行第1至第6格按下。第7和第8格不参与三拍子播放。'}]}
];
for(const task of tasks){task.bits=task.parts[0].bits;task.template=task.parts[2].bits;task.instruction=task.parts[0].instruction}
const num=t=>({一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8}[t]||+t);
function parse(text){let t=text.replace(/[，。！？!?\s]/g,'').replace(/^(?:豆包|请|帮我|我想|我要|给我)+/,'');let m;
 if(/^(?:可以)?一起(?:播放|听)(?:吗|吧|看看)?$/.test(t)||/^(?:把)?(?:旋律和鼓点|鼓点和旋律|两轨|两个音轨)(?:对齐)?一起播放(?:看看|吧)?$/.test(t))return {type:'mix'};
 if(/^(?:开始录制|开始记录|录一下|录制一下)鼓点(?:配置|音轨)?$/.test(t))return {type:'record',action:'start'};
 if(/^(?:把)?(?:当前|这套)?鼓点(?:配置|音轨)?(?:保存|记住)(?:下来)?$/.test(t))return {type:'record',action:'save'};
 if(/^(检查|核对)(?:一下)?(矩阵|鼓点|图案|节奏)$/.test(t)||/^(?:我)?(?:已经)?(?:编辑|按|设置|做|弄)(?:好|完)(?:了)?$/.test(t))return {type:'matrix-check'};
 if(/^(?:学习|切换到|改成|换成|拍号)?(?:三四拍|三四拍子|3\/4拍)$/.test(t))return {type:'meter',index:1};
 if(/^(?:学习|切换到|改成|换成|拍号)?(?:四四拍|四四拍子|4\/4拍)$/.test(t))return {type:'meter',index:0};
 if(/^(一起播放|一起播|一起听|合起来播放|合起来听|两个一起播放|两轨一起播放|播放旋律和鼓点|播放鼓点和旋律|播放旋律与鼓点|听合奏效果|播放合奏|听整首效果|播放整首效果|循环播放整首)$/.test(t))return {type:'mix'};
 if(/^(播放|回放|试听)(?:(?:已保存的?|保存的)鼓点(?:录音|音轨|录制)?|鼓点(?:录音|音轨|录制))$/.test(t))return {type:'saved-preview',saved:/已保存|保存的/.test(t)};
 if(/^(开始|学习|进入|认识)?矩阵(练习|教学|编辑|用法)?$/.test(t))return {type:'matrix-start'};
 if(/^(听|播放|回放)(目标节奏|目标鼓点|矩阵示范|目标图案)$/.test(t))return {type:'matrix-demo'};
 if(/^(检查|核对)(矩阵|鼓点|图案|节奏)$/.test(t))return {type:'matrix-check'};
 if(/^(矩阵下一步|下一个节奏|下一种节奏|完成矩阵练习|下一种拍号)$/.test(t))return {type:'matrix-next'};
 if((m=t.match(/^(?:听|试听|播放|示范)([三四34])(?:拍子|拍|\/4)(?:模板|矩阵模板)$/)))return {type:'template-demo',index:num(m[1])===3?1:0};
 if((m=t.match(/^(?:学习|切换到|切换|比较|练习|听|播放|示范)?([三四34])(?:拍子|拍|\/4)(?:模板|矩阵|节奏)?$/)))return {type:'meter',index:num(m[1])===3?1:0};
 if((m=t.match(/^(?:载入|加载|应用)([三四34])(?:拍子|拍|\/4)(?:模板|矩阵模板)$/)))return {type:'load-template',index:num(m[1])===3?1:0};
 if(/^(?:开始|录制|记录|保存|保留|确认|停止|结束|取消|重录|重新录制)(?:这个|当前|这套)?鼓点(?:录音|音轨|配置|录制)?$/.test(t))return {type:'record',action:/取消/.test(t)?'cancel':/重录|重新录制/.test(t)?'retry':/保存|保留|确认/.test(t)?'save':/停止|结束/.test(t)?'stop':'start'};
 if((m=t.match(/^(?:换成|换到|换|切换到|选择|采用|保留)?第?([一二三123])(?:种|个)?(?:鼓点|预设)$/))||(m=t.match(/^(?:选择|采用|保留)?(?:预设|鼓点)([一二三123])$/)))return {type:'preset',index:num(m[1])-1};
 if(/^(?:播放|听|回放|循环播放|继续播放)(?:整首)?(?:当前伴奏|鼓点示范|鼓点|自定义鼓点)$/.test(t))return {type:'solo'};
 if(/^(?:只听|只播放|单独听|单独播放)鼓点$/.test(t))return {type:'solo'};
 if((m=t.match(/^(?:试听|听一下|听)(开镲|闭镲|拍手|底鼓)$/)))return {type:'audition',row:names.indexOf(m[1])};
 if((m=t.match(/^(按下|打开|开启|弹起|关闭|取消)(?:矩阵)?(?:第?([一二三四1234])行|(开镲|闭镲|拍手|底鼓)(?:行)?)(?:的)?第?([一二三四五六七八12345678])(?:格|键)$/)))return {type:'cell',row:m[2]?num(m[2])-1:names.indexOf(m[3]),col:num(m[4])-1,down:/按下|打开|开启/.test(m[1])};
 return null;}
function check(actual,target,meter='4/4'){return [...target].flatMap((v,i)=>meter==='3/4'&&i%8>=6||actual[i]===v?[]:[names[i>>3]+'第'+(i%8+1)+'格'+(v==='1'?'按下':'弹起')]);}
const snapshot=s=>Object.fromEntries(keys.map(k=>[k,structuredClone(s[k])]));
function validate(take){const s=take?.settings,g=take?.groove;if(take?.target!=='drums'||typeof take.id!=='string'||![0,1].includes(take.song)||!s||!['2/4','3/4','4/4','5/4','6/4','6/8','9/8','12/8'].includes(s.meter)||!Number.isFinite(s.bpm)||s.bpm<40||s.bpm>180||typeof s.matrixEnabled!=='boolean'||! /^[01]{32}$/.test(s.matrixBits)||!Workstation.catalog().styles.some(x=>x.id===s.style)||!Workstation.catalog().kits.some(x=>x.id===s.kit)||!Number.isInteger(s.drum)||s.drum<0||s.drum>2||!Number.isFinite(s.drumVolume)||s.drumVolume<0||s.drumVolume>100||!g||!Number.isInteger(g.bars)||g.bars<1||g.bars>16||!Number.isFinite(g.barTicks)||g.barTicks<=0||g.beatTicks!==96||!Array.isArray(g.events)||g.events.length>2048||g.events.some(e=>!Number.isFinite(e.tick)||e.tick<0||e.tick>=g.barTicks*g.bars||typeof e.slot!=='string'||e.slot.length>40||!Number.isFinite(e.velocity)||e.velocity<0||e.velocity>127))throw Error('鼓点配置记录无效');return take;}
window.DrumCourse={tasks,names,keys,parse,check,snapshot,validate};
})();
