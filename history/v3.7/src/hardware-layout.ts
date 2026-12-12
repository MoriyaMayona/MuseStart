/** Canonical performer-facing physical layout, confirmed 2026-12-09. Firmware calibration pending. */
export const hardwareLayout={
 perspective:'用户坐在设备前，面对顶面靠近身体的一排14枚长琴键。靠近身体为前，远离身体为后；左右以用户为准。',
 frontPanel:{location:'琴键下方、朝向身体的竖直面板',leftToRight:['拍号旋钮','音量旋钮','速度旋钮','助手键','录制键','播放暂停键']},
 leftSide:{location:'机身左侧面',chordsFarToNear:[8,7,6,5,4,3,2,1],knobsFarToNear:['主音','调式']},
 top:{piano:'顶面靠近身体的一排14枚长键，从左至右1至14；1至7为左组，8至14为右组',knobs:'顶面鼓点矩阵左侧，两个旋钮从远到近为风格、音色',auditions:'顶面两个旋钮与矩阵之间的一列四个鼓点试听键，从远到近为开镲、闭镲、拍手、底鼓',matrix:'顶面远离身体的4排乘8列按键；排从远到近为开镲、闭镲、拍手、底鼓，每排从左至右为时间位置1至8',rightKeysFarToNear:['手动编辑','预设1','预设2','预设3']},
 firmwareStatus:'这是本次确定的软件和后续固件基线；当前未连接实板，旧固件映射尚待单独校准烧录。不能声称旧固件已一致。'
};
export const controlLocations:Record<string,{name:string;location:string;purpose:string}>={
 assistant:{name:'助手键',location:'前面板，速度旋钮右边的第一个按键；它右边紧接录制键',purpose:'按住收音，松开提交；不按不收音'},
 record:{name:'录制键',location:'前面板，助手键右边、播放暂停键左边',purpose:'准备或确认录制、提前结束录制；依当前模式读回说明'},
 play:{name:'播放暂停键',location:'前面板最右边的按键，录制键右边',purpose:'播放、暂停、继续音乐；待确认章节时按下确认进入'},
 meter:{name:'拍号旋钮',location:'前面板最左边的旋钮',purpose:'设置节拍分组，如四四拍或三四拍'},
 volume:{name:'音量旋钮',location:'前面板第二个旋钮，拍号旋钮右边、速度旋钮左边',purpose:'调节音乐音量'},
 bpm:{name:'速度旋钮',location:'前面板第三个旋钮，音量旋钮右边、助手键左边',purpose:'调整每分钟拍数'},
 tonic:{name:'主音旋钮',location:'机身左侧的两个旋钮中，远离身体的一个',purpose:'选择音乐的主音，如C或D'},
 scale:{name:'调式旋钮',location:'机身左侧的两个旋钮中，靠近身体的一个',purpose:'选择大调、小调等调式'},
 style:{name:'风格旋钮',location:'顶面矩阵左侧的两个旋钮中，远离身体的一个',purpose:'切换整体伴奏风格'},
 tone:{name:'音色旋钮',location:'顶面矩阵左侧的两个旋钮中，靠近身体的一个',purpose:'切换乐器音色；按既有功能切换目标时也可调鼓组音色'},
 chords:{name:'八个和弦键',location:'机身左侧排成一列，从靠近身体到远离身体依次1至8，1在最近端，8在最远端',purpose:'按下选择和弦并持续伴奏'},
 piano:{name:'十四个琴键',location:'顶面靠近身体的一排长键，从左至右1至14',purpose:'按住发声，松开结束，左右各七枚'},
 auditions:{name:'鼓点试听键',location:'顶面风格音色旋钮与鼓点矩阵之间的一列四键，从远到近开镲、闭镲、拍手、底鼓',purpose:'试听单种鼓声，不改变编曲'},
 matrix:{name:'鼓点矩阵',location:'顶面琴键后方的四排八列；远到近开镲、闭镲、拍手、底鼓，每排左到右时间位置1至8',purpose:'手动设置各鼓声在不同时间位置是否发声'},
 manual:{name:'手动编辑键',location:'矩阵右侧一列四键中，最远离身体的一枚',purpose:'选择手动图案，之后可编辑矩阵'},
 presets:{name:'预设鼓点键',location:'矩阵右侧手动键朝身体方向的三枚，依次预设1、预设2、预设3',purpose:'选择当前风格下的三套预设鼓点，不改写原编曲'}
};
export function locateControl(id:string){const c=controlLocations[id];if(!c)throw Error('没有这个控件的位置资料');return `${c.name}在${c.location}。${c.purpose}。`;}
