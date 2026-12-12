import {demoProject,makeDrums,compareDrums} from './music.mjs';
const drumTarget=()=>{const d=makeDrums();d[3][0]=d[3][8]=true;d[2][4]=d[2][12]=true;return d;};
export const COURSES=[
 {title:'第一次做音乐',steps:[
  {title:'先听一段完整音乐',text:'这是原创练习《初见四拍》。鼓点提供时间参照，旋律像可以哼唱的一句话，和弦把几个音组合成背景。先听完整示范，不急着记按键。',task:'点“听示范”，听完后暂停。你可以随时问“旋律在哪里”。',demo:'all',check:'heard'},
  {title:'认识四种鼓声',text:'顶面左侧四列依次是开镲、闭镲、拍手、底鼓。前面A、B、C、D四个键分别试听这四种声音。试听不会写进作品。',task:'分别按A、B、C、D，听出开镲的长尾音与闭镲的短声音。',check:'previews'},
  {title:'放下第一个底鼓',text:'16排是一小节的16个时间位置，最靠近前缘的是位置1。每四个位置为一拍；位置1、5、9、13分别是四个拍点。',task:'按下底鼓列的第1、第9个位置，其他位置保持弹起。然后检查。',demo:'kick',check:'kick'},
  {title:'让两个鼓声合作',text:'在底鼓之间加入拍手。位置5和13分别是第二拍、第四拍。矩阵不逐键播报，避免盖住音乐；需要时按查询。',task:'保留底鼓1、9，再加入拍手5、13。只需要这四个鼓点。',demo:'drums',check:'drums'},
  {title:'写入一句旋律',text:'顶面右侧15键属于当前调式的音。1到7是第一个八度，8是高一个八度的主音。先按键试听，再用下方编辑区写入，不会因为试音而误写。',task:'选择第一小节、旋律声部。在位置1写键1、位置5写键3、位置9写键5，均为四分音符。',demo:'melody',check:'melody'},
  {title:'加入一个和弦',text:'前面左侧和弦键一次奏出多个音。C大调的第一级默认是C、E、G。点击和弦键只试听；选好位置和时长，再写入。',task:'选和弦声部、第一小节、位置1、时长一小节，试听和弦键1并写入。',demo:'chords',check:'chord'},
  {title:'组合、撤回与保存',text:'你已经做出了鼓、旋律与和弦。完整播放后试着静音一个声部，听听少了什么。任何编辑都可以撤回，保存不会自动复位实体键。',task:'播放自己的作品，分别试一次静音，再恢复。按保存。',check:'saved'},
 ]},
 {title:'节奏：从模仿到改编',steps:[
  {title:'拍点与细分',text:'一小节四拍，每拍四个十六分位置。1、5、9、13是拍点；每隔两个位置会得到八分音符节奏。',task:'先听鼓点示范，再自己尝试闭镲1、3、5、7、9、11、13、15。保留或删除其他鼓声都可以。',demo:'allDrums',check:'hats'},
  {title:'改变结尾',text:'重复让人找到规律，局部变化制造期待。这里没有唯一正确答案。先保留原来的节奏，再只改一两个位置。',task:'完成一次改动，播放比较；用自己的话告诉AI你改了哪里。',check:'creative'},
 ]},
 {title:'旋律：音级与调式',steps:[
  {title:'为什么键上是这些音',text:'主音是音阶的起点，调式决定音之间的距离。大调和自然小调的间隔不同。改变设置只影响新输入，不会默默改写已有作品。',task:'在编辑区选择主音D、多利亚，点“应用到新输入”，再试听旋律键1到8。',check:'scale'},
  {title:'写两个有关联的乐句',text:'可以保留前一句的节奏，改变后一句的结尾。音符之间留空就是休止，不必把每个位置都填满。',task:'至少在两个不同小节各写入两个旋律音。试听比较并修改一处。',demo:'melody',check:'phrases'},
 ]},
 {title:'和弦：性质、转位与伴奏型',steps:[
  {title:'和弦里有哪些音',text:'七个默认和弦来自当前音阶叠置三度。调内不代表任意组合都悦耳。第8槽是自定义槽，可设置十二半音根音。',task:'选一个和弦，用旋钮1的上下键选择“性质”，再用加减改成属七；再次按和弦键试听。',check:'quality'},
  {title:'同一和弦，不同弹法',text:'转位改变最低音，不改变根音。伴奏型1535指根音、五音、三音、五音依次演奏；13(35)(35)最后两拍各有两个音同时响。',task:'选一个和弦，将演奏型改成1535，再试听。伴奏型按当前速度演奏一小节。',check:'pattern'},
  {title:'给四小节配和弦',text:'先选小节，再在起点写入持续一小节的和弦。可从1、5、6、4的顺序开始尝试，这只是练习材料，不是通用答案。',task:'在四个小节分别写入一个和弦，组合试听。当前若有其他和弦，先删除不需要的事件。',demo:'chords',check:'progression'},
 ]},
 {title:'独立作品与进阶',steps:[
  {title:'完成自己的三声部作品',text:'这次没有逐键答案。你可以逐步写入，也可以选择声部后按录制：四拍预备，录当前小节，试听后保留。',task:'至少四个鼓点、两个小节有旋律、四小节各有和弦。播放比较并保存。',check:'project'},
  {title:'从循环发展成段落',text:'接下来学习动机发展、A/B段落、声部留白、重音与律动，再到低音走向、转位和音色。参数更多不等于音乐更好。',task:'用导出JSON保留A版本，再改旋律结尾和一处伴奏，另存B版本。向AI说明两版联系与区别。',check:'creative'},
 ]}
];
export function lessonCheck(kind,p,flags){
 const pass=(ok,yes,no)=>({ok,message:ok?yes:no});
 if(kind==='heard')return pass(flags.heard,'已试听示范，可以继续。','先点听示范，建立完整的声音目标。');
 if(kind==='previews')return pass(flags.previews.size===4,'四种鼓声都试听过了。','还没有全部试听：请依次试A、B、C、D。');
 if(kind==='kick'||kind==='drums'){
  const target=drumTarget();if(kind==='kick')target[2].fill(false);
  const r=compareDrums(p.drums,target);const names=['开镲','闭镲','拍手','底鼓'];
  return {ok:r.ok,message:r.ok?'目标鼓点正确，没有多按或漏按。':[['缺少',r.missing],['多出',r.extra]].filter(x=>x[1].length).map(([name,a])=>name+'：'+a.slice(0,8).map(([r,s])=>names[r]+(s+1)).join('、')).join('；')};
 }
 if(kind==='melody'){const target=[{step:0,midi:60},{step:4,midi:64},{step:8,midi:67}];return pass(p.tonic===0&&p.mode==='major'&&p.melody.filter(e=>e.step<16).length===3&&target.every(t=>p.melody.some(e=>e.step===t.step&&e.midi===t.midi&&e.duration===4)),'第一小节的三个音正确。','这一课用C大调：第一小节位置1、5、9分别写键1、3、5，时长均为四分音符，其他旋律音先删除。');}
 if(kind==='chord')return pass(p.chords.some(e=>e.step===0&&e.duration===16&&e.notes.join(',')==='48,52,55'),'第一个C和弦已写入。','请在C大调第一小节起点写入原位调内和弦1，持续一小节。');
 if(kind==='saved')return pass(flags.saved,'作品已保存，可以继续。','请先播放检查，再点击保存。');
 if(kind==='hats')return pass(Array.from({length:8},(_,i)=>i*2).every(i=>p.drums[1][i]),'八个闭镲位置已齐。','闭镲列需要位置1、3、5、7、9、11、13、15。');
 if(kind==='scale')return pass(p.tonic===2&&p.mode==='dorian','当前为D多利亚。','请选主音D、调式多利亚，并应用到新输入。');
 if(kind==='phrases')return pass(new Set(p.melody.filter(e=>p.melody.filter(n=>Math.floor(n.step/16)===Math.floor(e.step/16)).length>=2).map(e=>Math.floor(e.step/16))).size>=2,'两个小节都有至少两个旋律音。请再听是否有联系。','至少在两个不同小节分别写入两个音。');
 if(kind==='quality')return pass(p.slots.some(s=>s.quality==='dom7'),'已设置属七和弦。','选和弦槽后，把性质改为属七。');
 if(kind==='pattern')return pass(p.slots.some(s=>s.pattern==='1535'),'已设置1535伴奏型。','用旋钮1切到演奏型，再选择1535。');
 if(kind==='progression')return pass([0,1,2,3].every(b=>p.chords.some(e=>e.step===b*16&&e.duration===16)),'四个小节都有完整和弦。请组合试听。','每个小节起点都需要一个持续一小节的和弦。');
 if(kind==='project')return pass(p.drums.flat().filter(Boolean).length>=4&&new Set(p.melody.map(e=>Math.floor(e.step/16))).size>=2&&[0,1,2,3].every(b=>p.chords.some(e=>Math.floor(e.step/16)===b))&&flags.saved,'作品结构完整。软件检查不能证明音乐质量或已经独立掌握；请完成新素材迁移任务。','需要至少四个鼓点、两个小节的旋律、四小节和弦，并保存。');
 return {ok:flags.edits>0,message:flags.edits>0?'已进行编辑。开放创作没有唯一正确答案，请试听并说明你的选择。':'请先尝试一次编辑，再比较试听。'};
}
export function lessonDemo(kind){const p=demoProject();if(kind==='kick'){p.drums=makeDrums();p.drums[3][0]=p.drums[3][8]=true;}if(kind==='drums')p.drums=drumTarget();return p;}
