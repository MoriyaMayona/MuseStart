/* Three cumulative 4/4 exercises; fixed physical rows are never called colours. */
(()=>{'use strict';
const names=['开镲','闭镲','拍手','底鼓'],mask=indices=>Array.from({length:32},(_,i)=>indices.includes(i)?'1':'0').join('');
const tasks=[
 {title:'先建立支撑',bits:mask([24,28]),instruction:'先只用底鼓行，在第1和第5格按下，也就是第1拍和第3拍。听低音怎样支撑旋律。'},
 {title:'加入回应',bits:mask([24,28,18,22]),instruction:'保留底鼓第1和第5格，再加入拍手行第3和第7格，也就是第2拍和第4拍。听两种鼓声怎样交替回应。'},
 {title:'加入细分',bits:mask([24,28,18,22,8,9,10,11,12,13,14,15]),instruction:'保留底鼓和拍手，再把闭镲行的第1至第8格按下。每两格一拍，听均匀的细分怎样把节奏连起来。'}
];
const num=t=>({一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8}[t]||+t);
function parse(text){let t=text.replace(/[，。！？!?\s]/g,'').replace(/^(?:豆包|请|帮我|我想|我要|给我)+/,'');let m;
 if(/^(开始|学习|进入|认识)?矩阵(练习|教学|编辑|用法)?$/.test(t))return {type:'matrix-start'};
 if(/^(听|播放|回放)(目标节奏|目标鼓点|矩阵示范|目标图案)$/.test(t))return {type:'matrix-demo'};
 if(/^(检查|核对)(矩阵|鼓点|图案|节奏)$/.test(t))return {type:'matrix-check'};
 if(/^(矩阵下一步|下一个节奏|下一种节奏|完成矩阵练习)$/.test(t))return {type:'matrix-next'};
 if((m=t.match(/^(?:换成|换到|换|切换到|选择|采用|保留)?第?([一二三123])(?:种|个)?(?:鼓点|预设)$/))||(m=t.match(/^(?:选择|采用|保留)?(?:预设|鼓点)([一二三123])$/)))return {type:'preset',index:num(m[1])-1,adopt:/采用|保留/.test(t)};
 if(/^(?:播放|听|回放|循环播放|继续播放)(?:整首)?(?:旋律和鼓点|旋律与鼓点|鼓点和旋律|合奏效果|当前伴奏|鼓点示范|整首效果|鼓点|自定义鼓点)$/.test(t))return {type:'mix'};
 if(/^(?:只听|只播放|单独听|单独播放)鼓点$/.test(t))return {type:'solo'};
 if((m=t.match(/^(?:试听|听一下|听)(开镲|闭镲|拍手|底鼓)$/)))return {type:'audition',row:names.indexOf(m[1])};
 if((m=t.match(/^(按下|打开|开启|弹起|关闭|取消)(?:矩阵)?(?:第?([一二三四1234])行|(开镲|闭镲|拍手|底鼓)(?:行)?)(?:的)?第?([一二三四五六七八12345678])(?:格|键)$/)))return {type:'cell',row:m[2]?num(m[2])-1:names.indexOf(m[3]),col:num(m[4])-1,down:/按下|打开|开启/.test(m[1])};
 return null;}
function check(actual,target){return [...target].flatMap((v,i)=>actual[i]===v?[]:[names[i>>3]+'第'+(i%8+1)+'格'+(v==='1'?'按下':'弹起')]);}
window.DrumCourse={tasks,names,parse,check};
})();
