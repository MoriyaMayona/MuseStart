(()=>{'use strict';
const layout='以用户身体一侧为前方。上面靠前是14个旋律琴键，左右各七个。琴键后面是4行8列鼓点矩阵；矩阵左侧有4个鼓声试听键，右侧4个预设键，前三个选预设，第四个进入手动。风格和音色旋钮在矩阵左侧试听键旁。左侧面有8个和弦键，其下是主音、调式旋钮。前面从左到右是拍号、音量、速度旋钮，以及助手、录制、播放暂停键。助手键复用原节拍器键。你可以先摸索，不需要一次记住。';
const keys='旋律琴键从左到右分两组，每组七键。初始C大调依次为哆来咪发嗦拉西，再高一个八度重复。第1至7键是C3至B3，第8至14键是C4至B4。主音或调式旋钮会改变对应音高与音之间的距离，但实体顺序不变。可以逐键试听报唱名；有兴趣可追问移调、调式，不急着理解也可以以后体验。';
const say=t=>window.AssistantSpeech?.say(t);
function accepts(t){return /找.*(琴键|和弦|旋钮|矩阵|录制|播放|按钮)|还有哪些.*(琴键|按键|按钮)|介绍.*(布局|按键)|认识按钮|回到.*阶段|加上.*鼓点.*(播放|演奏)|一起回放|回放.*(旋律|鼓点|和弦)/.test(t)}
async function command(t){if(!accepts(t))return false;if(/回到.*阶段/.test(t)){const map={'按钮':9,'节拍':8,'琴键':0,'旋律':1,'鼓点':2,'和弦':3,'乐理':4,'改编':6,'作品':7};for(const [k,v]of Object.entries(map))if(t.includes(k)){await SongLesson.enterStage(v);return true}}if(/加上.*鼓点|一起回放|回放.*(旋律|鼓点|和弦)/.test(t)){await SongLesson.playChordRange(0,SongLesson.state()?.totalBars||16,{drums:true});return true}await say((/琴键/.test(t)?keys+'。':'')+layout+'不记得时随时问我，不必退出当前教学。');return true}
const modeNotes={
'大调':'三级音与主音构成大三度，常有明亮、开阔的感觉，但不代表所有大调音乐都快乐。先弹第1、3、5键，再按顺序弹1到7键。',
'自然小调':'与同主音大调相比，第3、第6、第7级降低半音，常显得柔和、内敛。比较第1到第3键，再听第6、第7键。',
'和声小调':'在自然小调基础上升高第7级，让第7级更靠近主音，回到主音的倾向更明显。听第6、第7键之间较宽的距离，再从第7键到第8键。',
'多利亚':'像自然小调，但第6级升高半音。保留小调色彩，同时常有较舒展的感觉。试第3、第6键，再回第1键。',
'混合利底亚':'像大调，但第7级降低半音，常有较松弛、开放的感觉。比较第7到第8键，不急着记术语。',
'利底亚':'像大调，但第4级升高半音，常带悬浮、明亮的色彩。慢慢弹第3、第4、第5键，听中间音的变化。',
'弗里几亚':'像自然小调，但第2级降低半音，第1到第2键仅相隔半音，常产生紧张、贴近的感觉。先比较这两个键。',
'洛克里亚':'像自然小调，但第2、第5级降低半音，主音上的三和弦是减三和弦，通常较不稳定。试第1、第3、第5键；这只是探索，不要求现在掌握。'};
const names=['C','升C','D','降E','E','F','升F','G','降A','A','降B','B'];
const keyIntroduction=keys+'现在摸到左侧和弦键下方的主音、调式旋钮；网页可用同名选择框。先保持大调，只把主音从C切到D，再弹相同位置的1、3、5键：整体音高改变，音之间的关系保留。不同主音没有固定的快乐或悲伤性格。然后保持主音不变，把调式从大调切到自然小调，再比较1、3、5键。调式改变音之间的距离，实体排列仍不变。每次只改一个旋钮，我会在切换后介绍当前特点。听不懂可以追问，或说下一步，以后再学。';
let tonalTimer=null;
window.addEventListener('workstation',e=>{const x=e.detail;if(x.type!=='change'||!['tonic','scale'].includes(x.action)||window.SongLesson?.state()?.stageId!=='explore')return;clearTimeout(tonalTimer);tonalTimer=setTimeout(()=>{if(window.SongLesson?.state()?.stageId!=='explore')return;const s=Workstation.getState().selected;void say(x.action==='tonic'?'现在主音是'+names[s.tonic]+'，调式仍为'+s.scale+'。在这个网页中，键号顺序不变，旋律与和弦一起移动到新主音。再弹第1、3、5键比较整体高低；主音名称本身没有固定情绪。': '现在是'+names[s.tonic]+s.scale+'。'+modeNotes[s.scale]+'不理解的地方随时追问，也可以继续自由试听。');},450)});
window.addEventListener('lesson-state',e=>{if(e.detail.state?.stageId!=='explore')clearTimeout(tonalTimer)});
window.Onboarding={layout,keys,keyIntroduction,modeNotes,accepts,command};
})();
