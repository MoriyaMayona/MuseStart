(()=>{'use strict';
const layout='以用户身体一侧为前方。上面靠前是14个旋律琴键，左右各七个。琴键后面是4行8列鼓点矩阵；矩阵左侧有4个鼓声试听键，右侧4个预设键，前三个选预设，第四个进入手动。风格和音色旋钮在矩阵左侧试听键旁。左侧面有8个和弦键，其下是主音、调式旋钮。前面从左到右是拍号、音量、速度旋钮，以及助手、录制、播放暂停键。助手键复用原节拍器键。你可以先摸索，不需要一次记住。';
const keys='旋律琴键从左到右分两组，每组七键。初始C大调依次为哆来咪发嗦拉西，再高一个八度重复。第1至7键是C3至B3，第8至14键是C4至B4。主音或调式旋钮会改变对应音高与音之间的距离，但实体顺序不变。可以逐键试听报唱名；有兴趣可追问移调、调式，不急着理解也可以以后体验。';
const say=t=>window.AssistantSpeech?.say(t);
function accepts(t){return /找.*(琴键|和弦|旋钮|矩阵|录制|播放|按钮)|还有哪些.*(琴键|按键|按钮)|介绍.*(布局|按键)|认识按钮|回到.*阶段|加上.*鼓点.*(播放|演奏)|一起回放|回放.*(旋律|鼓点|和弦)/.test(t)}
async function command(t){if(!accepts(t))return false;if(/回到.*阶段/.test(t)){const map={'按钮':9,'节拍':8,'琴键':0,'旋律':1,'鼓点':2,'和弦':3,'乐理':4,'改编':6,'作品':7};for(const [k,v]of Object.entries(map))if(t.includes(k)){await SongLesson.enterStage(v);return true}}if(/加上.*鼓点|一起回放|回放.*(旋律|鼓点|和弦)/.test(t)){await SongLesson.playChordRange(0,SongLesson.state()?.totalBars||16,{drums:true});return true}await say((/琴键/.test(t)?keys+'。':'')+layout+'不记得时随时问我，不必退出当前教学。');return true}
window.Onboarding={layout,keys,accepts,command};
})();
