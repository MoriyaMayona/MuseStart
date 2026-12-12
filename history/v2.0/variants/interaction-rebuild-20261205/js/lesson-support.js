/* Shared lesson decisions are deterministic; the assistant supplies explanations. */
(()=>{
const stages=[
 {id:'explore',title:'认识琴键',goal:'先只认识琴键：下方有左右两组、各7个键。请按右组第一个键，听主音哆；暂时不用管其他区域。',help:'网页下方右侧七键组的第一个键标着C4。点击并松开即可发声，也可以用键盘I键。'},
 {id:'melody',title:'从旋律开始',goal:'先听当前小节示范与逐音键位说明，再跟弹录制。默认简短报键，录完核对音高顺序。',help:'点击示范听当前分句，或按录制键，在预备拍后弹奏。可以保留自己的版本，不必一次完全一致。'},
 {id:'drums',title:'先配上鼓点',goal:'旋律之外，鼓点帮助组织时间。先听预设鼓点，再说一起播放与个人旋律比较；认识4行8列并逐行编辑，比较三拍与四拍，单独录制鼓点配置。',help:'鼓点区最右侧四个按钮，前三个是预设1、2、3，第四个是手动。可以说播放鼓点示范、换第二种鼓点、开始矩阵练习；没有实体示范键。'},
 {id:'chords',title:'跟着音乐试和弦',goal:'当前小节会循环，请跟着旋律按左侧和弦键。所有8个键都可以试，喜欢的选择可以按录制留下。',help:'和弦键在左侧，编号1至8。可以在小节中途换键；建议之外的选择也可以录下保留。'},
 {id:'concepts',title:'听懂刚才的变化',goal:'同一首旋律，鼓点安排时间，和弦形成和声背景。速度是快慢，节奏是声音与留空的位置。先调整速度，再按示范听变化。',help:'可以改变速度或音色后试听。想多听某个概念，可以说“解释主音”“解释调式”或“解释和弦”。'},
 {id:'arrange',title:'有依据地做选择',goal:'留意本小节的长音和句尾，比较两个候选。共同音可作入门线索，但不是唯一规则。跟着循环按两个不同和弦比较，准备好按录制。',help:'点示范听当前小节，试两个不同和弦，再说哪一种更像结束、哪一种更紧张。也可以保留别的选择。'},
 {id:'edit',title:'做一点自己的改编',goal:'现在认识鼓点矩阵：4行、每行8个键。行对应四种鼓声，列表示时间先后。4/4下每两格一拍；先只改底鼓一行，再按示范比较变化。',help:'可以换预设、旋转风格或音色。进入手动编辑前，请先检查实体矩阵与作品图案是否一致。'},
 {id:'finish',title:'听见自己的作品',goal:'播放整首并比较。已录内容和未录内容分别说明；教学进度与已接受片段自动存为本机学习草稿。',help:'可以返回任意阶段或分句。学习草稿保存在当前浏览器；重要片段请先保留，再退出页面。'}
];
stages.push({id:'pulse',title:'节拍入门',goal:'听按下与松手提示音，练习短按、长按和二三四拍分组。',help:'高滴按下，低滴松手。可以自由重试或跳过。'},{id:'orientation',title:'认识按钮与布局',goal:'先自由探索所有区域，再进入节拍和琴键唱名学习。',help:'随时询问琴键、矩阵、和弦键、旋钮的位置。'});
const concepts={
 '主音':'主音是这段调性音乐的中心。先听一句的落脚感，再把旋律整体移高比较；移动主音不等于改变调式。',
 '调式':'调式涉及各音之间的关系。大调与自然小调可以产生不同色彩，但不能简单说一种永远快乐、另一种永远悲伤。',
 '拍号':'拍号说明节拍怎样分组。4/4常按四个四分拍感受；6/8通常按两个附点大拍感受，不是单纯把四拍加快。',
 '和弦':'几个音一起形成和声。一个和弦可整块弹，也可分解弹。给旋律配和弦时，可以听长音、重拍及句尾的关系；并不是每个旋律音都要换和弦。',
 '节奏':'先感受稳定的拍，再听哪些位置发声、哪些留空。速度相同，击打的位置不同，节奏也会不同。',
 '风格':'风格与鼓点、伴奏音型、重音和织体等有关。只换乐器音色，不等于完成所有风格变化。'
};
class PromptScheduler{
 constructor({speak,busy,clock=()=>Date.now()}){Object.assign(this,{speak,busy,clock});this.preference='balanced';this.reset()}
 reset(){this.task=null;this.last=this.clock();this.waited=0;this.offered=false;this.paused=false}
 enter(id,text,help){this.reset();this.task={id,text,help};this.speak(text)}
 activity(){this.last=this.clock();this.waited=0}
 tick(){const now=this.clock(),elapsed=Math.max(0,Math.min(now-this.last,1000));this.last=now;if(!this.task||this.paused||this.offered||this.preference==='explore'||this.busy())return;this.waited+=elapsed;const limit=this.preference==='guided'?10000:15000;if(this.waited>=limit){this.offered=true;this.speak('需要一点帮助吗？'+this.task.help)}}
}
function phrases(song){return Array.from({length:Math.ceil(song.bars/2)},(_,i)=>({startBar:i*2,endBar:Math.min(song.bars,i*2+2),phrase:i+1,notes:song.melody.filter(n=>n[0]>=i*8&&n[0]<i*8+8)}))}
window.LessonSupport={stages,concepts,PromptScheduler,phrases};
})();
