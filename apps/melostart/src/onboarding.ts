import {allModesIntroduction,modeChoiceIntroduction} from './mode-introductions.ts';
import {locateControl} from './hardware-layout.ts';
import type {LessonSession} from './generated/domain';
export type GuideAction='locationAnswer'|'leftKey'|'rightKey'|'recordSaved'|'reviewEnded'|'volumeKnob'|'tempoKnob'|'meterKnob'|'chordKey'|'tonicKnob'|'scaleKnob'|'styleKnob'|'toneKnob'|'drumAudition'|'presetSelected'|'manualSelected'|'matrixChanged';
const steps:Record<string,GuideAction[]>={G01:['locationAnswer'],G02:['leftKey','rightKey'],G03:['recordSaved','reviewEnded'],G04:['volumeKnob','tempoKnob','meterKnob'],G05:['chordKey','tonicKnob','scaleKnob'],G06:['styleKnob','toneKnob','drumAudition'],G07:['presetSelected','matrixChanged']};
export function guideNext(session:LessonSession):GuideAction|null{const done=new Set(session.observations.filter(o=>o.status==='observed').map(o=>o.message));return (steps[session.source.chapterId]??[]).find(step=>!done.has('guide-action:'+step))??null;}
export function guidePrompt(session:LessonSession):string{
 const step=guideNext(session);const prompts:Record<GuideAction,string>={locationAnswer:'请回到朝向身体的前面板，从左端数过三个旋钮，接着的第一枚按键是助手。后续按住说话，松开提交；当前引导可以直接问我一个问题。',leftKey:'把手放到顶面靠近身体的一排长琴键，从最左边开始，第1至7枚是左侧七音组。请按住其中一枚，再松开。',rightKey:'左组操作已记录。沿同一排长琴键向右，第8至14枚是右侧七音组。请按住其中一枚，再松开。',recordSaved:locateControl('record')+'现在录下一小段。按录制键，听完预备拍后弹几枚琴键；可以等待自动结束，也可以再按录制键提前结束。',reviewEnded:locateControl('play')+'录制已保存。请按播放键听刚才的一小段，回听会自动结束；播放键也可以暂停和继续。' ,volumeKnob:locateControl('volume')+'请只转动一格，再弹一枚琴键试听音乐音量。',tempoKnob:locateControl('bpm')+'先按机身左侧的一枚和弦键，听当前的伴奏速度。保持和弦播放，再转动速度旋钮，比较伴奏变快或变慢。',meterKnob:locateControl('meter')+'请转动一格，换一种拍号。',chordKey:locateControl('chords')+'先短按其中一枚，听到和弦后可按播放暂停键停下。',tonicKnob:locateControl('tonic')+'请转动一格，试换主音。',scaleKnob:locateControl('scale')+'请转动一格，试换调式。',styleKnob:locateControl('style')+'请转动一格，切换风格。',toneKnob:locateControl('tone')+'请转动一格，换一个音色，再弹一枚琴键听变化。',drumAudition:locateControl('auditions')+'先短按其中一枚，听单个鼓声。',presetSelected:locateControl('presets')+'请短按任意一枚，听鼓点循环。',manualSelected:locateControl('manual')+'请短按切到手动；手动图案可能是空白，下一步再添加鼓点。',matrixChanged:locateControl('manual')+'先按手动键，再到矩阵按下或复位任意格子，编辑鼓点。编辑后按播放键试听，满意后按住助手说继续；这是同一个操作环节。'};
 return step?prompts[step]:'';
}
export function observeGuide(session:LessonSession,action:GuideAction,evidenceIds:string[]=[]):boolean{
 if(session.source.mode!=='onboarding'||guideNext(session)!==action)return false;
 session.observations.push({metric:'inputPosition',status:'observed',value:1,unit:'count',evidenceIds,message:'guide-action:'+action});session.phase=guideNext(session)?'practice':'feedback';return true;
}

export function guideCompletion(session:LessonSession):string{
 const names:Record<string,string>={G01:'助手键已经认识了。需要继续时，可以按住助手说下一章。',G02:'找对了，左右两组琴键已经试过。接下来探索同在顶面的风格、音色和鼓声试听。',G03:'很好，前面板的录制和回听已经完成。接下来换到顶面，从靠近身体的长琴键开始。',G04:'很好，前面板的三个旋钮已经试过。仍在这个面板，接下来认识录制与播放。',G05:'三个面板的基础探索已经完成。接下来有四种模式。'+allModesIntroduction+modeChoiceIntroduction+'你想进入哪一种？请按住助手键说演奏教学、乐理教学、分轨录制或自由演奏，也可以继续留在这里探索。',G06:'顶面风格、音色和鼓声试听已经试过。',G07:'顶面探索完成。接下来把手移到机身左侧面，认识和弦与调性。'};
 return names[session.source.chapterId]??'本章操作已记录。';
}

export const panelOrder=['G01','G04','G03','G02','G06','G07','G05'];
export function nextPanelChapter(id:string){const index=panelOrder.indexOf(id);return index<0?undefined:panelOrder[index+1];}
const actionLocation:Record<GuideAction,[string,string]>={
 locationAnswer:['助手键','前面板左端数过三个旋钮后的第一枚按键'],leftKey:['左侧七音组','顶面靠身体的长键排左半边，第1至7键'],rightKey:['右侧七音组','同一排长琴键右半边，第8至14键'],recordSaved:['录制键','前面板三个按键中的中间一枚'],reviewEnded:['播放暂停键','前面板最右边的按键'],volumeKnob:['音量旋钮','前面板从左数第二个旋钮'],tempoKnob:['速度旋钮','前面板从左数第三个旋钮'],meterKnob:['拍号旋钮','前面板最左边的旋钮'],chordKey:['和弦键','机身左侧面的一列八枚按键，从靠近身体到远离身体为一至八'],tonicKnob:['主音旋钮','机身左侧两个旋钮中远离身体的一个'],scaleKnob:['调式旋钮','机身左侧两个旋钮中靠近身体的一个'],styleKnob:['风格旋钮','顶面矩阵左边两个旋钮中远离身体的一个'],toneKnob:['音色旋钮','顶面矩阵左边两个旋钮中靠近身体的一个'],drumAudition:['鼓声试听键','顶面两个旋钮与矩阵之间的一列四键'],presetSelected:['预设键','顶面矩阵右侧四键中靠身体的三枚'],manualSelected:['手动键','顶面矩阵右侧四键中最远离身体的一枚'],matrixChanged:['鼓点矩阵','顶面远离身体的四排八列按键']};
export function wrongGuideAction(actual:GuideAction,target:GuideAction){const a=actionLocation[actual],t=actionLocation[target];return '您刚才操作的是'+a[0]+'，在'+a[1]+'。本次要找的是'+t[0]+'，在'+t[1]+'。请只试这个目标；刚才的操作不会算作目标完成。';}

export class GuideReminder{
 lastKey='';
 offer(session:LessonSession){const next=guideNext(session);if(!next||!session.heard)return null;const key=session.id+':'+next;if(this.lastKey===key)return null;this.lastKey=key;const done=session.observations.filter(o=>o.status==='observed'&&o.message?.startsWith('guide-action:')).map(o=>actionLocation[o.message!.slice(13) as GuideAction]?.[0]).filter(Boolean);return (done.length?'刚才已经体验了'+[...new Set(done)].join('、')+'。':'我们还在当前区域的第一个操作。')+'接下来只找'+actionLocation[next][0]+'，在'+actionLocation[next][1]+'。不着急，找不到可以直接告诉我。';}
}
export function chordSpeech(index:number,root:number,intervals:number[]){const names=['哆','升哆','来','升来','咪','发','升发','嗦','升嗦','拉','升拉','西'];return '和弦第'+(index+1)+'键，实际构成音为'+intervals.map(n=>names[((root+n)%12+12)%12]).join('、')+'。这里按固定音高唱名播报。';}
