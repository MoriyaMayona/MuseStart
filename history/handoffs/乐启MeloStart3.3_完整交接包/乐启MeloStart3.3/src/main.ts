import {VoiceOpening} from './voice-opening';
import {hardwareLayout,controlLocations,locateControl} from './hardware-layout';
import {guideNext,guidePrompt,guideCompletion,GuideReminder,chordSpeech,nextPanelChapter,wrongGuideAction,observeGuide,type GuideAction} from './onboarding';
import {LessonEngine,chapters} from './lessons';
import {Assistant} from './assistant';
import {RecordingEntry,type EntryPatch} from './recording-entry';
import {KeySpeech} from './key-speech';
import {GuideSpeech} from './guide-speech';
import {workTitle,fileTitle,projectArchive,copyProject} from './project-files';
import {startComposition,compositionProgress,afterTrackCommit} from './composition';
import {recordingSummary} from './recording-flow';
import {buildPlaybackPlan,resumeSounds,type PlaybackPlan,type ReviewScope} from './playback';
import layout from './console.html?raw';
import {AudioEngine,compile,legacy,midiFor,presetBits,scaleNames,type Sound} from './audio';
import {StorageClient} from './storage';
import {sourceGroove} from './groove';
import {SerialController} from './hardware';
import {keyboardMapping} from './keyboard';
import {initialState,transition,type Mode} from './state';
import {uid,nowISO,makeProject,makeSection,makeLayer,tracks,labels,beatsPerBar,currentLayer,selectedTake,onsetGraceMs,normalizeNotes,correctEvents,spliceEvents,applyTakes,type Project,type Section,type Settings,type Track,type Take,type MusicEvent,type RawCapture,type Snapshot} from './model';
import type {AssetRef} from './generated/domain';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=new AudioEngine(),storage=new StorageClient();
let project:Project,sectionId='',track:Track='melody',selection:Track[]=[...tracks],state=initialState(),bits='0'.repeat(32),preset=0;
let settings:Settings,resources:Record<string,AssetRef>,rangeStart=0,rangeEnd=16,overdub=false,rawPlayback=false,pausedSeconds=0,playStart=0,manualDrums=false,manualBits='0'.repeat(32),physicalMatrix:string|null=null;
const liveSettings=()=>({settings,bits,manual:manualDrums,preset});
const hardware=new SerialController({piano:(i,p)=>safe(()=>piano(i,p)),chord:i=>safe(()=>chord(i)),matrix:incoming=>{if(incoming===physicalMatrix)return;physicalMatrix=incoming;if(incoming!==bits)report('实体矩阵与当前鼓点不同；输入“进入矩阵编辑”确认采用面板，或复位实体键。');},encoder:(n,d)=>safe(()=>encoder(n,d)),encoderSwitch:(n,p)=>{if(n===7&&p){toneTarget=toneTarget==='drums'?'music':'drums';report(toneTarget==='drums'?'音色旋钮调节鼓点':'音色旋钮调节旋律与和弦');}},status:text=>{$('consoleConnection').textContent=text;},fault:()=>{pianoIntent.clear();audio.stop();if(capture)safe(()=>finish(true,false,'deviceLost'));}});
type Capture={mode:Mode;deadline:number|null;id:string;base:number;start:number;end:number;grace:number;events:MusicEvent[];notes:{id:string;midi:number;start:number;end:number;sequence:number}[];held:Map<number,{id:string;midi:number;start:number;sequence:number}>;raw:RawCapture;settings:Settings;track:Track;sectionId:string;layerId:string;old:Take|null;overdub:boolean;timer:ReturnType<typeof setInterval>|null;batch:number};
let capture:Capture|null=null;let sequence=0;let saving=false;let messageText='';const pianoIntent=new Set<number>();
let previousWorkspace:string|null=null;let exporting=false;const savedFileUrls:string[]=[];
function offerSavedFile(blob:Blob,name:string,label:string){const url=URL.createObjectURL(blob);savedFileUrls.push(url);const link=document.createElement('a');link.href=url;link.download=name;link.textContent=label+'：'+name;$('savedWorkFiles').append(link,document.createElement('br'));link.click();}
async function saveNamedWork(title:string,operation:'rename'|'copy',formats:'project'|'wav'|'both',spoken=true){
 if(capture||recordStarting||saving||exporting||state.transport==='finalizing')throw Error('请先结束录制并等待保存/导出完成，再命名保存');const name=workTitle(title);
 const pending=localStorage.getItem('melostart-unsaved-take');if(pending){try{if(JSON.parse(pending).id===project.id)throw Error('当前作品还有未提交的录制草稿，不能把旧正式版假称为本次录制已保存');}catch(error){if((error as Error).message.includes('未提交'))throw error;}}
 resetReview();exporting=true;for(const url of savedFileUrls)URL.revokeObjectURL(url);savedFileUrls.length=0;$('savedWorkFiles').replaceChildren();$('saveWorkResult').textContent='正在保存工程…';render();
 try{
  if(operation==='copy'){project=await storage.create(copyProject(project,name));previousWorkspace=null;lessons.leave();state.mode='multitrack';workspacePending=false;closeWorkChoice();}else{if(storage.readOnly&&name!==project.title)throw Error('当前作品只读，可选择另存为独立副本');if(name!==project.title){const next=structuredClone(project);next.title=name;next.updatedAt=nowISO();await save(next);}}
  const snapshot=structuredClone(project),result={status:'complete',projectId:project.id,title:project.title,operation,projectSaved:true,editableFileReady:false,wavReady:false,error:''};recordingPrepared=null;preparedTrack=null;await refreshProjectChoices();
  if(formats==='project'||formats==='both'){offerSavedFile(new Blob([JSON.stringify(projectArchive(snapshot),null,2)],{type:'application/json;charset=utf-8'}),fileTitle(name)+'.melostart.json','下载可编辑工程');result.editableFileReady=true;}
  if(formats==='wav'||formats==='both'){try{$('saveWorkResult').textContent='工程已保存，正在生成全曲WAV…';const first=snapshot.arrangement[0]?.sectionId;if(!first)throw Error('工程没有段落');const plan=buildPlaybackPlan(snapshot,first,'song',tracks,false);if(!plan.sounds.length)throw Error('没有可导出的已录音符');const wav=await audio.wav(plan.sounds,{...snapshot.sections[first].settings,bpm:60},plan.duration);offerSavedFile(wav,fileTitle(name)+'.wav','下载WAV');result.wavReady=true;}catch(error){result.status='partial';result.error=(error as Error).message;}}
  const message=result.status==='complete'?`《${name}》工程已保存${operation==='copy'?'为独立副本，原作品保留':''}。${result.editableFileReady?'可编辑工程文件已生成，':''}${result.wavReady?'WAV已生成，':''}可在下方下载；以后可从作品列表打开继续编辑。`:`《${name}》工程已保存${result.editableFileReady?'，可编辑工程文件已生成':''}，但WAV未生成：${result.error}。工程仍可打开编辑。`;$('saveWorkResult').textContent=message;guide.say(message,spoken);return result;
 }catch(error){$('saveWorkResult').textContent='命名保存未完成：'+(error as Error).message;throw error;}finally{exporting=false;render();}
}
async function importWorkFile(file:File){
 if(capture||saving||exporting||recordStarting)throw Error('请先结束录制并等待保存完成');if(file.size>32*1024*1024)throw Error('工程文件超过32MB导入限制');assistant.cancel();resetReview();exporting=true;render();
 try{let archive:any;try{archive=JSON.parse(await file.text());}catch{throw Error('工程文件不是有效JSON');}if(archive?.schemaVersion===1&&!archive.format)archive={format:'melostart-project',formatVersion:1,project:archive};const imported=await storage.importProject(archive);project=imported;sectionId=project.arrangement[0].sectionId;settings=structuredClone(section().settings);restoreTaskDrums();rangeStart=0;rangeEnd=section().lengthBeats;state.mode='multitrack';state.pending=null;previousWorkspace=null;lessons.leave();workspacePending=false;recordingPrepared=null;preparedTrack=null;selection=[...tracks];rawPlayback=false;track='melody';$<HTMLSelectElement>('trackSelect').value=track;manualTaskTarget=false;reviewScope='song';reviewConfirmed=true;closeWorkChoice();await refreshProjectChoices();guide.say('已导入《'+project.title+'》为独立工程，可按播放键听全曲，或选择声部继续编辑；已有作品未被覆盖。');}finally{exporting=false;render();}
}


let recordingEntry:RecordingEntry|null=null,entryCommitting=false;let entryExistingProject:Project|null=null;
let workspacePending=false,preparedTrack:Track|null=null,manualTaskTarget=false;let availableProjects:{id:string;title:string;lessonSource?:unknown}[]=[];
function entryPrompt(){const entry=recordingEntry;if(!entry)return '';if(entry.kind==='existing'&&entry.projectId&&!entryExistingProject)return '正在读取已有作品设置，请稍候；不会开始录制。';if(entry.next!=='confirm')return entry.question(availableProjects);if(entry.kind==='existing'){const p=availableProjects.find(p=>p.id===entry.projectId),saved=entryExistingProject?.sections[entryExistingProject.arrangement[0]?.sectionId];return `将继续《${p?.title}》。${saved?`${saved.settings.meter}拍，每分钟${saved.settings.bpm}拍，每段${saved.plannedBars}小节。`:''}按录制键打开并读回原有曲子设置；不会覆盖已有录制。要改选请按住助手键说话。`;}
 const v=entry.values;return `请核对：新建《${v.title||'我的三轨作品'}》，${v.meter}拍，每分钟${v.bpm}拍，每段${v.bars}小节，主音${['C','升C','D','降E','E','F','升F','G','降A','A','降B','B'][v.tonic!]}，${scaleNames[v.scaleId!]}。先录旋律，再录鼓点和和弦。按录制键确认并进入预备拍；如需修改，请按住助手键说话。`;}
async function beginRecordingEntry(spoken=true){if(capture||saving||exporting)throw Error('请先完成当前录制或保存');closeWorkChoice();recordingEntry=new RecordingEntry();entryExistingProject=null;workspacePending=true;recordingPrepared=null;preparedTrack=null;await refreshProjectChoices();guide.say('按键播报已开启，可随时让助手关闭。'+entryPrompt(),spoken);render();}
async function configureEntry(action:string,patch:EntryPatch={},spoken=true){if(!recordingEntry||!workspacePending||state.mode!=='multitrack')throw Error('当前没有待确认的分轨入口设置');if(action==='cancel'){recordingEntry=null;workspacePending=false;state.mode='free';guide.say('已取消分轨设置，原作品保持不变，回到自由演奏。',spoken);render();return {cancelled:true};}const entry=recordingEntry;entry.update(action,patch,availableProjects);if(entry.kind==='existing'&&entry.projectId){entryExistingProject=null;const loaded=await storage.request('/api/v3/projects/'+entry.projectId);if(recordingEntry!==entry||!workspacePending)return {cancelled:true};entryExistingProject=loaded;}const question=entryPrompt();guide.say(question,spoken);return {next:recordingEntry.next,values:recordingEntry.values,question,requiresRecordKey:recordingEntry.next==='confirm'};}
function prepared(){return recordingPrepared===recordingSignature(preparedTrack??track);}
function taskHere(){return project.compositionTask?.sectionId===sectionId&&project.compositionTask.phase!=='paused'?project.compositionTask:null;}
function restoreTaskDrums(){const setup=project.compositionTask?.drumSetup;preset=setup?.preset??0;manualDrums=setup?.manual??false;manualBits=setup?.bits??'0'.repeat(32);bits=manualDrums?manualBits:presetBits(settings.styleId,preset,settings.meter);}
function closeWorkChoice(){const panel=$<HTMLDialogElement>('workChoicePanel');if(panel?.open)panel.close();}
function showWorkChoice(){const panel=$<HTMLDialogElement>('workChoicePanel');if(panel&&!panel.open)panel.show();}
async function refreshProjectChoices(){availableProjects=(await storage.list()).filter(p=>!p.lessonSource);for(const id of ['projectSelect','taskProjectSelect']){const select=$<HTMLSelectElement>(id);if(select){select.replaceChildren(...availableProjects.map(p=>new Option(p.title,p.id)));select.value=project.id;}}}
async function openWork(id:string,announce=true){if(capture||saving||exporting)throw Error('先结束录制并等待保存/导出再切换作品');resetReview();guide.cancel();const loaded=await storage.load(id);project=loaded;sectionId=project.arrangement[0].sectionId;settings=structuredClone(section().settings);restoreTaskDrums();rangeStart=0;rangeEnd=section().lengthBeats;recordingPrepared=null;preparedTrack=null;manualTaskTarget=false;workspacePending=false;state.pending=null;state.mode='multitrack';reviewScope='song';reviewConfirmed=true;selection=[...tracks];rawPlayback=false;previousWorkspace=null;lessons.leave();closeWorkChoice();await refreshProjectChoices();render();if(announce)guide.say('已打开'+project.title+'，已有录制保持不变。');}
async function createWork(options:{title:string;bpm:number;meter:string;bars:number;tonic:number;scaleId:string;guided:boolean},announce=true){
 if(capture||saving||recordStarting||exporting)throw Error('先结束录制并等待保存/导出再新建作品');resetReview();guide.cancel();recordingPrepared=null;preparedTrack=null;const base:Settings={bpm:options.bpm,meter:options.meter as Settings['meter'],tonic:options.tonic,scaleId:options.scaleId,styleId:'pop',chordPatternId:'99',melodyInstrument:resources.acoustic_grand_piano,chordInstrument:resources.acoustic_grand_piano,drumKit:{...resources.kits,id:'acoustic'},preset:resources['demo-loops']};
 let next=makeProject(base,options.title.trim()||'我的三轨作品');const sid=next.arrangement[0].sectionId;next.sections[sid].plannedBars=options.bars;next.sections[sid].lengthBeats=options.bars*beatsPerBar(base.meter);if(options.guided)next=startComposition(next,sid);saving=true;render();try{const created=await storage.create(next);project=created;sectionId=sid;settings=structuredClone(base);rangeStart=0;rangeEnd=section().lengthBeats;track='melody';selection=[...tracks];overdub=false;rawPlayback=false;bits='0'.repeat(32);manualBits=bits;manualDrums=false;preset=0;bits=presetBits(settings.styleId,preset,settings.meter);previousWorkspace=null;lessons.leave();state.mode=options.guided?'multitrack':'free';state.pending=null;workspacePending=false;recordingPrepared=null;preparedTrack=null;manualTaskTarget=false;closeWorkChoice();}finally{saving=false;render();}
 await refreshProjectChoices();if(options.guided)await proposeTaskNext(announce,true);else guide.say('已新建'+project.title+'，旧作品保持不变。',announce);return assistantContext();
}
async function controlComposition(action:string,announce=true){
 if(capture||saving)throw Error('先结束录制并等待保存');if(storage.readOnly)throw Error('当前作品只读，可以新建独立作品');resetReview();let next=structuredClone(project);
 if(!next.compositionTask||next.compositionTask.sectionId!==sectionId)next=startComposition(next,sectionId,{preset,manual:manualDrums,bits:manualBits});const task=next.compositionTask!;
 if(action==='pause'){task.phase='paused';recordingPrepared=null;preparedTrack=null;}else if(action==='retry'){task.phase='active';task.waiting='none';task.pendingTrack=task.pendingTrack??track;}else{if(task.waiting!=='none'&&action!=='continue')throw Error('还有提前结束或打断的录制，请明确选择继续下一轨或重录');const missing=compositionProgress(next)!.missing;task.pendingTrack=missing[0]??null;task.phase=missing.length?'active':'ready';task.waiting='none';}
 await save(next);workspacePending=false;closeWorkChoice();manualTaskTarget=false;state.pending=null;state.mode='multitrack';restoreTaskDrums();await proposeTaskNext(announce);return assistantContext();
}
async function proposeTaskNext(spoken=true,created=false){
 const progress=compositionProgress(project),task=taskHere();if(!progress||!task)return;
 if(task.waiting!=='none'){recordingPrepared=null;preparedTrack=null;guide.say('这段录制已保留。请按住助手说明继续下一轨还是重录当前轨，也可在作品与设置中选择，尚未自动推进。',spoken);return;}
 if(!task.pendingTrack){recordingPrepared=null;preparedTrack=null;selection=[...tracks];rawPlayback=false;selectReview('section');guide.say(progress.audible?`三轨已保存，可以继续编辑。按播放键回听${section().name}段全部三轨，节拍器不会加入。`:'三轨资料已保存，但有声部静音或无有效声音，暂不宣布三轨合奏就绪。',spoken);return;}
 await prepareRecording(false,task.pendingTrack);manualTaskTarget=false;const count=progress.completed.length;guide.say(created?`已新建${project.title}，${section().name}段，${window.ChordRules.noteNames(legacy(settings))[settings.tonic]}${scaleNames[settings.scaleId]}，${settings.meter}拍，速度${settings.bpm}，${section().plannedBars}小节。节奏会自动校正，原始演奏也会保留。先录${labels[task.pendingTrack]}，按录制键确认开始。`:`已保存${count}个声部。下一轨录${labels[task.pendingTrack]}，沿用当前设置${task.pendingTrack==='drums'?('和'+(manualDrums?'手动矩阵':'预设'+(preset+1))):''}。${task.pendingTrack==='chords'?'会播放旋律和鼓点作为参照，每小节按一次和弦键，可以在下一小节换键。':''}按录制键确认，或按住助手提出修改。`,spoken);
}

const guide=new GuideSpeech(report,()=>storage.token);
const keySpeech=new KeySpeech(()=>storage.token,()=>!state.holding&&!guide.assistantBusy);
let keySpeechEnabled=true,keySpeechVolume=.22,lessonEntryPrompt='';
function setKeySpeech(enabled:boolean){keySpeechEnabled=enabled;if(!enabled)keySpeech.cancel();const box=$<HTMLInputElement>('keySpeechEnabled');if(box)box.checked=enabled;return {enabled,volume:keySpeechVolume};}
function announceKey(text:string){if(state.mode==='onboarding'&&!state.holding){clearTimeout(autoListenTimer);voice?.cancel();}if(keySpeechEnabled)keySpeech.say(text,state.mode==='onboarding'?1:keySpeechVolume);if(state.mode==='onboarding')setTimeout(listenInGuide,1600);}
function modeSpeechPrompt(mode:Mode=state.mode){setKeySpeech(true);if(mode==='onboarding'){report('按键播报已开启。');return '按键播报已开启。';}const text='按键播报已开启，是否保留？可以按住助手说关闭按键播报，或在作品与设置中关闭。';report(text);return text;}
let recordingPrepared:string|null=null,recordStarting=false;
function recordingSignature(target:Track=track){return JSON.stringify([state.mode,project.id,project.revision,sectionId,target,settings,rangeStart,rangeEnd,overdub,bits,manualDrums,preset,section().tracks[target].selectedLayerId]);}
async function prepareRecording(spoken=true,target:Track=track){
 resetReview();lessons.cancelSpeech();const s=section(),hasTakes=tracks.some(t=>s.tracks[t].layers.some(l=>l.takeIds.length));
 if(hasTakes&&(s.settings.meter!==settings.meter||s.settings.bpm!==settings.bpm||s.settings.tonic!==settings.tonic||s.settings.scaleId!==settings.scaleId))throw Error('当前段已有录制，重录需要使用原拍号、速度和调性。想改变这些设置，请先新增段落。');
 if(JSON.stringify(s.settings)!==JSON.stringify(settings)){const next=structuredClone(project);next.sections[sectionId].settings=structuredClone(settings);if(s.settings.meter!==settings.meter){next.sections[sectionId].lengthBeats=s.plannedBars*beatsPerBar(settings.meter);rangeStart=0;rangeEnd=next.sections[sectionId].lengthBeats;}await save(next);}
 if(state.mode!=='multitrack')return '';if(taskHere()&&target==='drums'){const setup={preset,manual:manualDrums,bits:manualBits};if(JSON.stringify(project.compositionTask!.drumSetup)!==JSON.stringify(setup)){const next=structuredClone(project);next.compositionTask!.drumSetup=setup;await save(next);}}const bar=beatsPerBar(settings.meter);
 if(!Number.isInteger(rangeStart/bar)||!Number.isInteger(rangeEnd/bar))throw Error('录制范围需要是完整小节，请重新选择录制范围。');
 preparedTrack=target;recordingPrepared=recordingSignature(target);const references=tracks.filter(t=>t!==target&&section().tracks[t].layers.some(l=>!l.muted&&l.activeTakeId));guide.say(recordingSummary({section:section().name,track:target,meter:settings.meter,bpm:settings.bpm,from:rangeStart/bar+1,to:rangeEnd/bar,overdub,hasPrevious:!!selectedTake(project,section(),target),references})+(target==='drums'?`当前录入${manualDrums?'手动矩阵':'预设'+(preset+1)}。`:''),spoken);render();return guide.lastText;
}
function cancelCountIn(){const c=capture;if(!c)return;clearInterval(c.timer!);capture=null;audio.stop();state.transport='stopped';recordingPrepared=null;render();}

let reviewScope:ReviewScope|'live'='live',activePlan:PlaybackPlan|null=null,playingSpan='',playGeneration=0,reviewConfirmed=false,formSectionKey='';
function resetReview(){playGeneration++;audio.stop();activePlan=null;pausedSeconds=0;playingSpan='';if(!capture)state.transport='stopped';}
function pauseReview(){playGeneration++;if(state.transport==='playing'&&activePlan){pausedSeconds=Math.min(activePlan.duration,pausedSeconds+Math.max(0,audio.clock()-playStart));state.transport='paused';}audio.stop();}
function selectReview(scope:ReviewScope|'live'){if(capture||saving)throw Error('请先结束录制并等待保存，再修改回听范围');if(scope==='live'&&state.mode!=='free')throw Error('伴奏循环仅在自由演奏模式使用');resetReview();reviewScope=scope;reviewConfirmed=true;render();}
let opening:VoiceOpening|undefined;let guideVoice:any,guideDone:(()=>void)|undefined,autoListenTimer:ReturnType<typeof setTimeout>|undefined;
function listenInGuide(){clearTimeout(autoListenTimer);if(state.mode!=='onboarding'||opening?.active||guide.phase!=='idle'||guide.assistantBusy||capture)return;autoListenTimer=setTimeout(()=>{if(state.mode!=='onboarding'||guide.phase!=='idle'||capture)return;if(keySpeech.loading||keySpeech.audio&&!keySpeech.audio.paused){listenInGuide();return;}voice.autoEnd=true;void voice.down().then(()=>{clearTimeout(autoListenTimer);autoListenTimer=setTimeout(()=>{if(voice.held)void voice.up();},10000);});},600);}
const guideReminder=new GuideReminder();
setInterval(()=>{const session=lessons.current;if(state.mode!=='onboarding'||opening?.active||!session||!voice?.held||voice.spoke||guide.phase!=='idle'||capture||saving||state.holding||guideReviewPending||explorePending||state.pending||state.transport==='playing'||pianoIntent.size)return;const start=(voice as any).listenStartedAt;if(!start||performance.now()-start<5000)return;const text=guideReminder.offer(session);if(text){voice.cancel();guide.say(text);}},500);
let advanceGuideAfterReply=false;
let lastUserRequest='';const guideHeld=new Set<number>();
type GuideReview={kind:'current'|'chapter';chapterId:string;sessionId:string;projectId:string};
let guideReviewPending:GuideReview|null=null,completionPending:{sessionId:string;text:string}|null=null;
const completionIssued=(session:NonNullable<typeof lessons.current>)=>session.observations.some(o=>o.message==='guide-completion-issued');
function flushGuideCompletion(){
 const next=completionPending,session=lessons.current;if(!next)return;
 if(!session||session.id!==next.sessionId||state.mode!=='onboarding'||guideNext(session)!==null||guideReviewPending||state.pending){completionPending=null;return;}
 if(guide.assistantBusy||guide.phase!=='idle'||state.holding||capture)return;completionPending=null;if(completionIssued(session))return;
 session.observations.push({metric:'listeningResponse',status:'observed',value:1,unit:'count',evidenceIds:[],message:'guide-completion-issued'});void lessons.persist().catch(fail);guide.say(next.text,true,()=>{const target=nextPanelChapter(session.source.chapterId);if(target&&lessons.current?.id===session.id&&state.mode==='onboarding'&&!guideReviewPending&&!state.pending&&!capture)void enterChapter(target).catch(fail);});
}
guide.onIdle=flushGuideCompletion;
let explorePending:{sessionId:string;action:GuideAction;evidence:string[];heard:boolean}|null=null;
const trialActions=new Set<GuideAction>(['volumeKnob','tempoKnob','meterKnob','styleKnob','toneKnob','presetSelected','manualSelected','matrixChanged','tonicKnob','scaleKnob','chordKey','drumAudition']);
function trialPrompt(){return explorePending?.action==='matrixChanged'?'可以继续编辑矩阵。按播放键试听当前手动鼓点，再按一次暂停。试听满意后，直接说继续。':'调整已生效。可以继续修改、弹琴或试听，不用着急；体验完请直接说继续。';}
function acceptTrial(){const pending=explorePending;if(!pending||pending.sessionId!==lessons.current?.id){explorePending=null;return false;}if(pending.action==='matrixChanged'&&!pending.heard){guide.say('请先按播放键听一遍当前手动鼓点，再说继续。');return true;}explorePending=null;guideAction(pending.action,pending.evidence,true,true);return true;}
let actualGuideCorrection='';
function guideAction(action:GuideAction,evidence:string[]=[],spoken=true,confirmed=false){
 const session=lessons.current;if(!session||guideReviewPending)return;
 if(!confirmed&&session.source.mode==='onboarding'&&guideNext(session)===action&&trialActions.has(action)){
 const same=explorePending?.sessionId===session.id&&explorePending.action===action;
 explorePending={sessionId:session.id,action,evidence,heard:same?explorePending!.heard:false};if(!same)guide.say(trialPrompt());return;
 }
 if(!observeGuide(session,action,evidence)){const expected=guideNext(session);if(session.source.mode==='onboarding'&&expected&&actualGuideCorrection!==action+':'+expected){actualGuideCorrection=action+':'+expected;const text=wrongGuideAction(action,expected);if(!state.holding&&!capture)guide.say(text);else report(text);}return;}actualGuideCorrection='';

 const id=session.id;void lessons.persist().then(()=>{if(lessons.current?.id!==id||state.mode!=='onboarding')return;if(guideNext(lessons.current)===null){if(!completionIssued(lessons.current))completionPending={sessionId:id,text:guideCompletion(lessons.current)};flushGuideCompletion();return;}if(spoken&&!state.holding&&!capture&&guide.phase==='idle')guidePractice();}).catch(fail);
}
let controlSpeechTimer:ReturnType<typeof setTimeout>|undefined;
function controlExplored(id:string){if(state.mode==='onboarding'&&!state.holding){clearTimeout(autoListenTimer);voice?.cancel();}const sessionId=lessons.current?.id;clearTimeout(controlSpeechTimer);controlSpeechTimer=setTimeout(()=>{const node=document.getElementById(id) as HTMLInputElement|HTMLSelectElement|null;if(!node)return;const names:Record<string,string>={volume:'音量',bpm:'速度',meter:'拍号',tonic:'主音',scale:'调式',style:'风格',tone:'音色'};const value=node instanceof HTMLSelectElement?node.selectedOptions[0]?.textContent:node.value;guide.say((names[id]??id)+'已调整为'+value+(id==='volume'?'%':id==='bpm'?'拍每分钟':''),true,()=>{if(lessons.current?.id===sessionId&&action[id])guideAction(action[id]);});},450);const action:Record<string,GuideAction>={volume:'volumeKnob',bpm:'tempoKnob',meter:'meterKnob',tonic:'tonicKnob',scale:'scaleKnob',style:'styleKnob',tone:'toneKnob'};}
function guidePractice(){if(explorePending?.sessionId===lessons.current?.id){guide.say(trialPrompt());return;}const session=lessons.current;if(session?.source.mode!=='onboarding'||guideReviewPending||guideNext(session)===null)return;const id=session.id,step=guideNext(session),prefix=lessonEntryPrompt;lessonEntryPrompt='';guide.say(prefix+guidePrompt(session),true,()=>{if(lessons.current?.id===id&&guideNext(lessons.current)!==step)guidePractice();});}
function reviewQuestion(){return '要从头复习“'+(chapters.find(c=>c.id===guideReviewPending?.chapterId)?.title??'本章')+'”吗？按播放键确认，或按住助手说取消。';}
function requestGuideReview(spoken=true,confirmed=false){
 const session=lessons.current;if(session?.source.mode!=='onboarding')throw Error('当前没有引导练习');if(capture||saving||exporting)throw Error('请先结束录制并等待保存');resetReview();lessons.cancelSpeech();completionPending=null;lessonEntryPrompt='';state.pending=null;
 guideReviewPending={kind:'current',chapterId:session.source.chapterId,sessionId:session.id,projectId:project.id};const question=reviewQuestion();guide.say(question,spoken);return {requiresPlayConfirmation:true,reviewStarted:false,question};
}
async function restartGuide(spoken=true){return requestGuideReview(spoken);}
async function confirmGuideReview(){const pending=guideReviewPending;if(!pending||pending.kind!=='current')return;
 if(capture||saving||exporting||state.holding)throw Error('请先结束当前操作再确认复习');if(lessons.current?.id!==pending.sessionId||project.id!==pending.projectId){guideReviewPending=null;throw Error('当前章节或作品已经变化，请重新选择复习');}
 await enterChapter(pending.chapterId,true);
}
function assistantAnswered(){
 const current=lessons.current;
 if(current?.source.mode==='onboarding'&&current.source.chapterId==='G01'&&!guideReviewPending&&guideNext(current)==='locationAnswer'){
  if(observeGuide(current,'locationAnswer')){advanceGuideAfterReply=true;completionPending=null;void lessons.persist().catch(fail);}return;
 }
 if(!/我.*哪|当前状态|当前位置/.test(lastUserRequest))return;
 const session=lessons.current;if(session?.source.mode!=='onboarding'||guideReviewPending||state.pending)return;
 const firstLocation=guideNext(session)==='locationAnswer';guideAction('locationAnswer',[],false);
 if(firstLocation){proposeChapter('G02');return;}
 if(guideNext(session)!==null)guidePractice();
}
async function localNavigation(frames:Int16Array[],active:()=>boolean,cause?:{reason?:string;code?:string;online?:boolean}){
 const failurePrefix=cause?.online&&cause.reason?cause.reason+'当前尝试的是本地基本指令。':'当前使用本地基本指令。';
 const contextKey=JSON.stringify([state.mode,lessons.chapter?.id,project.id]);
 if(!active())return true;if(frames.length>400){guide.say('本地指令请说简短一些，例如重听、退出教学或我在哪里。进度保留。');return true;}
 let result:any;try{const codec=await import(/* @vite-ignore */ '/static/voice-codec.mjs');if(!active())return true;result=await storage.request('/api/voice/local-command',{frames:frames.map(f=>codec.pcmBase64(f))});}catch(error){if(active())guide.say(failurePrefix+'本地识别也暂时不可用，当前进度已保留。');return true;}
 if(!active())return true;if(contextKey!==JSON.stringify([state.mode,lessons.chapter?.id,project.id])){guide.say('刚才的指令属于之前的页面状态，已取消。当前进度保留。');return true;}if(!result.recognized){guide.say(failurePrefix+'刚才这句没有匹配本地指令。请按住助手说重听、退出教学或我在哪里；自由问答需要云端语音恢复。');return true;}
 const text=result.text as string;lastUserRequest=text;assistant.history.push({role:'user',content:text});assistant.history=assistant.history.slice(-12);const epoch=guide.epoch;
 try{switch(result.command){
  case 'status':await command('/status');break;
  case 'resume':await command('继续讲解');break;
  case 'repeat':await command('重听');break;
  case 'restart':await restartGuide();break;
  case 'exit':if(!lessons.current)guide.say('当前没有正在进行的教学。');else await leaveLesson();break;
  case 'next':await command('下一章');if(result.tentative&&state.pending)guide.say('本地听到你可能想进入下一章。'+messageText+' 如果不是，请按住助手说取消跳转。');break;
  case 'previous':{const own=chapters.filter(c=>c.mode===lessons.chapter?.mode),index=own.findIndex(c=>c.id===lessons.chapter?.id);if(index>0){proposeChapter(own[index-1].id);if(result.tentative)guide.say('本地听到你可能想返回上一章。'+messageText+' 如果不是，请按住助手说取消跳转。');}else guide.say('当前已是本模式第一章，或尚未进入教学。');break;}
  case 'cancel':guideReviewPending=null;state.pending=null;guide.say('已取消待确认跳转，当前模式保持不变。');render();break;
  case 'play':if(state.pending||guideReviewPending){guide.say('已有待确认的章节。想继续回听，请先按住助手说取消跳转；我不会代替你按播放键确认章节。');break;}if(activePlan&&state.transport==='paused')await play();else guide.say('当前没有暂停的回听，需要播放时请按播放键。');break;
  case 'onboarding':await command('/mode onboarding');break;
  case 'continue':if(guideReviewPending)guide.say(reviewQuestion());else if(state.pending)guide.say('已有待确认章节，请按播放键进入；想取消请按住助手说取消跳转。');else if(activePlan&&state.transport==='paused')guide.say('要继续回听还是继续讲解？请按住助手说完整指令。');else if(lessons.current?.source.mode==='onboarding'&&guideNext(lessons.current)===null)await command('下一章');else await command('继续讲解');break;
  default:guide.say('本地不支持这项指令，当前进度保留。');
 }if(active()&&guide.epoch===epoch)guide.say(messageText||'当前进度已保留。');}catch(error){if(active())guide.say((error as Error).message+'。当前进度保留。');}
 return true;
}
let voice:any;let draftSave:Promise<unknown>=Promise.resolve();
const assistant=new Assistant({claimSpeech:()=>{keySpeech.cancel();return guide.hold();},request:text=>lastUserRequest=text,answer:assistantAnswered,context:assistantContext,execute:assistantTool,report,before:async()=>{voice?.cancel();guide.cancel();lessons.cancelSpeech();audio.stop();if(capture&&state.transport==='countIn')cancelCountIn();else if(capture)draftSave=finish(true);else{pauseReview();if(state.transport!=='paused')state.transport='stopped';render();}await draftSave;},token:()=>storage.token});
function assistantContext(){return {hardwareLayout,controlLocations,toneTarget,mode:state.mode,chapter:lessons.chapter?.id??null,exploration:explorePending?{action:explorePending.action,heard:explorePending.heard,instruction:trialPrompt()}:null,onboarding:lessons.current?.source.mode==='onboarding'?{next:guideNext(lessons.current),prompt:guidePrompt(lessons.current),phase:lessons.current.phase,flow:guideReviewPending?'reviewPending':guideNext(lessons.current)===null?'completed':lessons.visit,reviewPending:guideReviewPending,completionNoticeIssued:completionIssued(lessons.current)}:null,pendingNavigation:state.pending,transport:state.transport,recording:!!capture,recordingGuide:{prepared:prepared(),summary:guide.lastText,controls:'分轨模式首次R读摘要，再次R确认开始；修改参数后需重新确认'},holding:state.holding,dialogueMemory:assistant.history,readOnly:storage.readOnly,workspacePending,recordingEntry:recordingEntry?{kind:recordingEntry.kind,values:recordingEntry.values,projectId:recordingEntry.projectId,next:recordingEntry.next,question:entryPrompt()}:null,composition:compositionProgress(project),preparedTrack,drumSetup:{preset,manual:manualDrums,bits:manualBits},availableProjects,keySpeech:{enabled:keySpeechEnabled,volume:keySpeechVolume},savingCapabilities:{namedSave:true,editableArchive:true,wav:true,rename:true,copy:true,exporting},project:{id:project.id,title:project.title},section:{id:sectionId,name:section().name,bars:section().plannedBars},track,tracks:selection,range:{start:rangeStart,end:rangeEnd},reviewScope,reviewConfirmed,playbackSeconds:pausedSeconds,arrangement:project.arrangement.map(i=>({instanceId:i.instanceId,section:project.sections[i.sectionId].name,repeats:i.repeatCount})),overdub,settings,chapters:chapters.map(c=>({id:c.id,title:c.title,mode:c.mode})),options:{scale:Object.keys(scaleNames),style:window.DM.grooves.STYLES.map((s:any)=>s.id),tone:window.SampleBank.instruments.map((s:any)=>s.id)},limits:['延长已录段落尚未开放','教程完整音乐曲例尚未制作完毕']};}
async function assistantTool(name:string,a:any,active:()=>boolean):Promise<unknown>{
 if(!active())throw Error('旧请求已取消');
 if(name==='get_status')return assistantContext();
 if(capture||saving||exporting||state.transport==='finalizing')throw Error('请等待录制草稿保存后再操作');
 switch(name){
  case 'locate_control':return {description:locateControl(a.control),firmwareStatus:hardwareLayout.firmwareStatus};
  case 'restart_practice':return restartGuide(false);
  case 'save_project':return saveNamedWork(a.title,a.operation,a.formats,false);
  case 'create_project':if(workspacePending&&recordingEntry)return configureEntry('new',a,false);return createWork(a,false);
  case 'open_project':if(workspacePending&&recordingEntry)return configureEntry('existing',{projectId:a.projectId},false);await openWork(a.projectId,false);break;
  case 'composition_task':if(workspacePending)throw Error('请先逐项确认曲子设置，再按录制键；不能跳过入口确认');return controlComposition(a.action,false);
  case 'recommend_chapter':proposeChapter(a.chapterId,false);break;
  case 'recording_setup':{const {action,...patch}=a;return configureEntry(action,patch,false);}
  case 'set_key_speech':return setKeySpeech(a.enabled);
  case 'select_mode':await command('/mode '+a.mode,false);break;
  case 'cancel_navigation':guideReviewPending=null;state.pending=null;render();break;
  case 'select_tracks':resetReview();selection=a.tracks;render();break;
  case 'prepare_recording':{
   if(workspacePending)throw Error('请先明确新建作品还是继续已有作品');
   if(storage.readOnly)throw Error('当前作品只读');if(state.mode==='theoryLesson')throw Error('请先选择分轨录制或演奏教学');
   const s=section(),hasTake=tracks.some(t=>s.tracks[t].layers.some(l=>l.takeIds.length));
   if(hasTake&&(s.settings.meter!==a.meter||s.settings.bpm!==a.bpm||s.plannedBars!==a.bars))throw Error('已有录制的段落参数不能直接改；请在作品与设置新增段落后再准备录制');
   const next=structuredClone(project),ns=next.sections[sectionId];ns.settings={...settings,meter:a.meter,bpm:a.bpm};ns.plannedBars=a.bars;ns.lengthBeats=a.bars*beatsPerBar(a.meter);
   await save(next);if(!active())return {saved:true,cancelled:true};settings=structuredClone(section().settings);track=a.track;overdub=a.edit==='overdub';rangeStart=0;rangeEnd=ns.lengthBeats;
   $<HTMLSelectElement>('trackSelect').value=track;$<HTMLInputElement>('overdub').checked=overdub;$<HTMLInputElement>('bpm').value=String(a.bpm);$<HTMLSelectElement>('meter').value=a.meter;const summary=state.mode==='multitrack'?await prepareRecording(false):`已准备${labels[track]}，${a.meter}，${a.bpm}BPM，${a.bars}小节；请按录制键开始。`;return {prepared:true,message:summary};}
  case 'set_playback_range':{
   if(a.scope==='song'||a.scope==='section'||a.scope==='live'){selectReview(a.scope);break;}
   const from=a.scope==='section'?1:a.fromBar,to=a.scope==='section'?section().plannedBars:a.toBar;if(to<from||to>section().plannedBars)throw Error('小节范围超出当前段');selectReview('bars');rangeStart=(from-1)*beatsPerBar(settings.meter);rangeEnd=to*beatsPerBar(settings.meter);$('playRange').textContent=`第${from}至${to}小节`;render();break;}
  case 'transport':
   if(a.action==='stop'){resetReview();render();break;}
   if(guideReviewPending)throw Error('复习等待用户按原播放键确认，助手不能代按');if(state.pending)throw Error('教学跳转等待用户按原播放键确认，助手不能代按');
   if(a.action==='pause'){if(state.transport==='playing')await play();}else if(state.transport!=='playing')await play();break;
  case 'report_understanding':
   if(a.report==='continue'&&acceptTrial())return {continued:true};
   if(!lessons.current)throw Error('当前未进入章节');
   if(a.report==='repeat'){if(lessons.chapter?.mode==='onboarding')return requestGuideReview(false);await lessons.repeat();break;}
   if(a.report==='continue'||a.report==='skip'){await command('下一章',false);break;}
   await lessons.reportUnderstanding(a.report);break;
  case 'explanation':if(a.action==='resume'&&acceptTrial())return {continued:true};if(a.action==='exit')await leaveLesson();else if(!lessons.current)throw Error('当前未进入教程');else if(a.action==='pause')lessons.cancelSpeech();else if(lessons.chapter?.mode==='onboarding'&&(a.action==='repeat'||guideNext(lessons.current)===null))return requestGuideReview(false);else if(a.action==='repeat')await lessons.repeat();else lessons.speak();break;
  case 'set_music_parameter':{
   if(workspacePending&&recordingEntry){const fields:Record<string,string>={bpm:'bpm',meter:'meter',tonic:'tonic',scale:'scaleId'};if(fields[a.parameter])return configureEntry('update',{[fields[a.parameter]]:['bpm','tonic'].includes(a.parameter)?Number(a.value):a.value},false);}
   const el=$(a.parameter) as HTMLInputElement|HTMLSelectElement;
   if(el instanceof HTMLSelectElement){const value=String(a.value);if(!Array.from(el.options).some(o=>o.value===value))throw Error('此控件没有该选项，请使用状态中列出的ID');el.value=value;el.dispatchEvent(new Event('change'));}
   else {const value=Number(a.value);if(!Number.isFinite(value)||value<Number(el.min)||value>Number(el.max))throw Error('参数超出范围');el.value=String(value);el.dispatchEvent(new Event('input'));}break;}
  case 'undo':if(storage.readOnly)throw Error('当前作品只读');project=await storage.undo(project);render();break;
  default:throw Error('未开放此操作');
 }
 return assistantContext();
}
const lessons=new LessonEngine({completedVisit:()=>requestGuideReview(),practice:guidePractice,say:(text,done)=>{const prefix=lessonEntryPrompt;lessonEntryPrompt='';guide.say(prefix+text,true,done);},cancel:()=>guide.cancel(),load:()=>storage.request('/api/v3/lessons/progress'),save:session=>storage.request('/api/v3/lessons/progress',{lesson:session,expectedRevision:session.revision}),report});
async function enterChapter(id:string,review=false){
 const chapter=chapters.find(c=>c.id===id);if(!chapter)throw Error('章节不存在');const lessonSelection=lessons.select(id,review);
 const old={project,sectionId,settings:structuredClone(settings),rangeStart,rangeEnd,previousWorkspace,current:lessons.current,chapter:lessons.chapter,visit:lessons.visit,review:guideReviewPending};
 workspacePending=false;recordingEntry=null;completionPending=null;guideReviewPending=null;audio.stop();guideHeld.clear();
 try{
  if(chapter.mode!=='theoryLesson'){
   if(!previousWorkspace)previousWorkspace=project.id;const practiceSettings=structuredClone(settings);if(id==='G03'){practiceSettings.bpm=90;practiceSettings.meter='4/4';practiceSettings.tonic=0;practiceSettings.scaleId='major';}if(id==='P02'){practiceSettings.tonic=0;practiceSettings.scaleId='major';practiceSettings.meter='4/4';}
   const practice=makeProject(practiceSettings,(review?'复习练习 ':'课程练习 ')+chapter.title);practice.lessonSource=structuredClone(lessonSelection.session.source);if(id==='G03'){const s=practice.sections[practice.arrangement[0].sectionId];s.plannedBars=4;s.lengthBeats=16;}
   const existing=!review&&(await storage.list()).find(p=>p.lessonSource?.chapterId===id&&p.lessonSource?.mode===chapter.mode&&p.lessonSource?.courseVersion===practice.lessonSource!.courseVersion&&p.lessonSource?.taskId===practice.lessonSource!.taskId);
   project=existing?await storage.load(existing.id):await storage.create(practice);sectionId=project.arrangement[0].sectionId;settings=structuredClone(section().settings);rangeStart=0;rangeEnd=section().lengthBeats;track=id==='P03'?'drums':id==='P04'?'chords':'melody';$<HTMLSelectElement>('trackSelect').value=track;
  }
  resetReview();reviewScope='section';selection=[...tracks];rawPlayback=false;if(lessons.chapter?.mode!==chapter.mode)lessonEntryPrompt=modeSpeechPrompt(chapter.mode);state.mode=chapter.mode;state.transport='stopped';await lessons.enter(id,lessonSelection);render();
 }catch(error){guide.cancel();lessons.current=old.current;lessons.chapter=old.chapter;lessons.visit=old.visit;project=await storage.load(old.project.id);sectionId=old.sectionId;settings=old.settings;rangeStart=old.rangeStart;rangeEnd=old.rangeEnd;previousWorkspace=old.previousWorkspace;guideReviewPending=old.review?.kind==='current'?old.review:null;state.mode=old.chapter?.mode??'free';state.transport='stopped';render();throw error;}
}
function proposeChapter(id:string,spoken=true){
 const chapter=chapters.find(c=>c.id===id);if(!chapter)throw Error('章节不存在');if(capture)throw Error('请先结束录制');resetReview();lessons.cancelSpeech();completionPending=null;guideReviewPending=null;
 const existing=lessons.latest(id),review=chapter.mode==='onboarding'&&existing&&guideNext(existing)===null;
 move({type:'propose',mode:chapter.mode,chapter:id});if(review)guideReviewPending={kind:'chapter',chapterId:id,sessionId:existing.id,projectId:project.id};
 guide.say(review?'这一章你已经学过。要从头复习“'+chapter.title+'”，请按播放键确认，我会重新带你操作一次。':(existing&&chapter.mode==='onboarding'?'继续上次未完成的引导：':'建议进入'+(chapter.mode==='theoryLesson'?'乐理教学':chapter.mode==='performanceLesson'?'演奏教学':'引导')+'：')+chapter.title+'。按播放键进入，或按住助手说取消。',spoken);
}
async function leaveLesson(){guideReviewPending=null;completionPending=null;lessons.leave();if(previousWorkspace){project=await storage.load(previousWorkspace);previousWorkspace=null;sectionId=project.arrangement[0].sectionId;settings=structuredClone(section().settings);rangeStart=0;rangeEnd=section().lengthBeats;}resetReview();reviewScope='live';state.mode='free';state.pending=null;state.transport='stopped';audio.stop();guideHeld.clear();guide.say('已退出教学，练习和原作品分别保留。');}
const modeNames:Record<Mode,string>={onboarding:'引导',performanceLesson:'演奏教学',theoryLesson:'乐理教学',multitrack:'分轨编辑录制',free:'自由演奏与录制'};
let toneTarget:'drums'|'music'='drums';
function encoder(n:number,d:number){const ids=['volume','bpm','tonic','scale','meter','style','tone'];if(n===7&&toneTarget==='drums'){const kits=window.DM.kits.list();const i=kits.findIndex((k:any)=>k.id===settings.drumKit.id);settings.drumKit={...resources.kits,id:kits[(i+d+kits.length)%kits.length].id};recordDrumChange();report('鼓组音色：'+settings.drumKit.id);controlExplored('tone');return;}const el=$(ids[n-1]) as HTMLInputElement|HTMLSelectElement;if(el instanceof HTMLSelectElement){el.selectedIndex=(el.selectedIndex+d+el.options.length)%el.options.length;el.dispatchEvent(new Event('change'));}else{el.value=String(Math.max(Number(el.min),Math.min(Number(el.max),Number(el.value)+d*(n===1?5:1))));el.dispatchEvent(new Event('input'));}}
function recordDrumChange(){if(capture?.track==='drums')capture.events.push({id:uid(),position:capture.start+Math.max(0,audio.clock()-capture.base)*settings.bpm/60,sequence:sequence++,value:drumConfig()});}
function recordingProgressText(c:Capture){const elapsed=audio.clock()-c.base,bar=beatsPerBar(c.settings.meter),total=(c.end-c.start)/bar;if(elapsed<0)return `预备拍 · ${Math.ceil(-elapsed*c.settings.bpm/60)}拍后开始`;if(c.deadline===null)return `自由录制 · 已录${Math.floor(elapsed)}秒 · 按录制键结束`;return `录制 ${Math.min(total,Math.floor(elapsed*c.settings.bpm/60/bar)+1)}/${total}小节 · 剩余${Math.max(0,c.deadline-audio.clock()).toFixed(1)}秒`;}
function section():Section{return project.sections[sectionId];}
function report(text:string){messageText=text;$('taskHint').textContent=text;$('operationLog').textContent=text;render();}
function fail(error:unknown){const text=error instanceof Error?error.message:String(error);if(['multitrack','onboarding'].includes(state.mode)&&!capture&&!state.holding)guide.say(text);else report(text);}
function safe(task:()=>unknown){try{Promise.resolve(task()).catch(fail);}catch(e){fail(e);}}
function render(){
 if(!project)return;
 if($('saveNamedWork')){$<HTMLButtonElement>('saveNamedWork').disabled=exporting||saving||!!capture;$<HTMLInputElement>('importWorkFile').disabled=exporting||saving||!!capture;}
 if($('savedWorkTitle')&&document.activeElement!==$('savedWorkTitle'))$<HTMLInputElement>('savedWorkTitle').value=project.title;
 if($('captureProgress'))$('captureProgress').textContent=capture?recordingProgressText(capture):'';
 const progress=compositionProgress(project);$('compositionStatus')?.replaceChildren(document.createTextNode(progress?`三轨任务${progress.task.phase==='paused'?'（已暂停）':''} · ${project.sections[progress.task.sectionId].name}段 · `+tracks.map(t=>labels[t]+(progress.completed.includes(t)?'已保存':progress.task.pendingTrack===t?'待确认':'未录')).join(' / '):''));
 if($('compositionDecision')){$('compositionDecision').hidden=!progress||progress.task.waiting==='none';$('continuePartial').textContent=progress?.task.waiting==='draft'?'保留未采用草稿，重新准备当前轨':'接受已录部分，继续下一轨';}
 const formKey=sectionId+':'+section().plannedBars;if(formKey!==formSectionKey){formSectionKey=formKey;$<HTMLInputElement>('bars').value=String(section().plannedBars);$<HTMLInputElement>('fromBar').value='1';$<HTMLInputElement>('toBar').value=String(section().plannedBars);}if($('detailMeter'))$<HTMLSelectElement>('detailMeter').value=settings.meter;
 $('taskPrompt').textContent=`${modeNames[state.mode]} · ${playingSpan||section().name+'段'} · ${labels[track]} · ${{stopped:'准备',playing:'播放中',paused:'已暂停',countIn:'预备拍',recording:'录制中',finalizing:'正在保留'}[state.transport]}`;
 $('consoleSummary').textContent=`${project.title} · ${settings.meter} · ${settings.bpm} BPM · 第${project.revision}版${saving?' · 保存中':''}`;
 const scopeLabel=reviewScope==='song'?'全曲':reviewScope==='live'&&state.mode==='free'?'伴奏循环':reviewScope==='bars'?`小段 ${rangeStart}—${rangeEnd}拍`:'当前段';
 $('playRange').textContent=scopeLabel;if($('reviewScope'))$<HTMLSelectElement>('reviewScope').value=reviewScope==='live'&&state.mode!=='free'?'section':reviewScope;
 for(const t of tracks)if($('listen-'+t))$<HTMLInputElement>('listen-'+t).checked=selection.includes(t);
 $('consoleTransport').textContent=state.pending?'按播放键确认教学跳转':`范围：${scopeLabel} · ${selection.map(t=>labels[t]).join('、')}`;
 $('recordToggle').textContent=exporting?'正在生成文件':saving?'正在保存':state.transport==='recording'?'结束录制':state.transport==='countIn'?'取消预备':state.mode==='multitrack'&&prepared()?'确认录'+labels[preparedTrack??track]:'● 录制';
 for(let i=0;i<32;i++)$('matrix-'+i)?.setAttribute('aria-pressed',String(bits[i]==='1'));
 const ids=['sectionSelect','layerSelect','projectSelect'];
 if(!$('detailPanel').hasAttribute('data-populating')){
  $('detailPanel').setAttribute('data-populating','1');
  const sectionSelect=$<HTMLSelectElement>(ids[0]);sectionSelect.replaceChildren(...Object.values(project.sections).map(s=>new Option(s.name,s.id)));sectionSelect.value=sectionId;
  const layerSelect=$<HTMLSelectElement>(ids[1]);layerSelect.replaceChildren(...section().tracks[track].layers.map(l=>new Option(l.name+(l.activeTakeId?' · 已录':' · 空'),l.id)));layerSelect.value=section().tracks[track].selectedLayerId;
  $('detailPanel').removeAttribute('data-populating');
 }
}
function drumConfig():Extract<MusicEvent['value'],{kind:'drumConfig'}>{const value:Extract<MusicEvent['value'],{kind:'drumConfig'}>={kind:'drumConfig',bits,enabled:true,kit:settings.drumKit,preset:settings.preset};if(!manualDrums){const g=sourceGroove(settings.styleId,preset,settings.meter);value.sourceGroove={id:g.id,bars:g.bars,barTicks:g.barTicks,beatTicks:g.beatTicks,events:g.events.map(e=>({tick:e.tick,slot:e.slot,velocity:e.velocity}))};}return value;}
function snapshot():Snapshot{return {settings:structuredClone(settings),drumBits:bits,drumsEnabled:true,activeChord:null,heldNotes:[],trackGains:{melody:1,drums:1,chords:1}};}
function move(action:Parameters<typeof transition>[1]){if(action.type==='performed'||action.type==='assistantDown'&&guideReviewPending?.kind==='chapter')guideReviewPending=null;const next=transition(state,action,true);state=next.state;render();return next.effect;}
async function save(next:Project){saving=true;render();try{project=await storage.save(next);if(!project.sections[sectionId])sectionId=project.arrangement[0].sectionId;return project;}finally{saving=false;render();}}
function bindingsSounds(raw=false,only:Track[]=selection):Sound[]{
 const sounds:Sound[]=[];
 for(const t of only)for(const l of section().tracks[t].layers){if(l.muted||!l.activeTakeId)continue;let take=project.takes[l.activeTakeId];if(raw&&take.derivedFromTakeId)take=project.takes[take.derivedFromTakeId];
  for(const event of compile(take.events,take.initialSnapshot.settings,section().lengthBeats,t))sounds.push({...event,velocity:event.velocity*l.gain});}
 return sounds.sort((a,b)=>a.beat-b.beat);
}
async function play(){
 if(state.mode==='onboarding'&&lessons.chapter?.id==='G07'&&!state.pending&&!capture){
  if(state.transport==='playing'){audio.stop();state.transport='paused';render();return;}
  if(manualDrums&&!bits.includes('1')){guide.say('当前手动矩阵为空。请先按一个格子开启鼓声，再按播放键试听。');return;}
  await audio.ready(settings);await audio.live(liveSettings);state.transport='playing';if(explorePending?.action==='matrixChanged')explorePending.heard=true;render();report('正在试听当前鼓点，按播放键暂停；满意后说继续。');return;
 }

 if(guideReviewPending?.kind==='current'){guide.say(reviewQuestion());return;}
 if(state.mode==='multitrack'&&workspacePending){guide.say(entryPrompt());return;}
 if(recordStarting)return report('正在准备录制，请稍候。');
 const chapterTarget=state.pending?.chapter,reviewing=guideReviewPending?.kind==='chapter'&&guideReviewPending.chapterId===state.pending?.chapter,wasPaused=state.transport==='paused';
 if(state.transport==='playing'){pauseReview();if(!activePlan)move({type:'P'});render();return;}
 const effect=move({type:'P'});
 if(effect==='enterLesson'){if(chapterTarget)await enterChapter(chapterTarget,!!reviewing);return;}
 if(effect==='recordingOwnsTransport'){report(state.transport==='countIn'?'等待预备拍，按录制键可取消。':'请按录制键结束录制。');return;}
 if(effect!=='play')return;
 if(!reviewConfirmed&&project.arrangement.length>1&&!(state.mode==='free'&&reviewScope==='live')){state.transport='stopped';report('请选择播放全曲还是当前小段：在作品与设置中选择回听范围，或告诉助手，然后按播放键。');return;}
 const generation=++playGeneration;
 try{
  await audio.ready(settings);if(generation!==playGeneration||(state.transport as string)!=='playing')return;
  if(state.mode==='free'&&reviewScope==='live'){await audio.live(liveSettings);report('自由演奏：鼓点循环已启动，可弹琴或按和弦；播放键暂停。');return;}
  const scope=reviewScope==='live'?'section':reviewScope;
  if(!wasPaused||!activePlan){activePlan=buildPlaybackPlan(project,sectionId,scope,selection,rawPlayback,rangeStart,rangeEnd);pausedSeconds=0;}
  const plan=activePlan;
  if(!plan.sounds.length){resetReview();report('所选范围和声部没有已录音符；不会补入预设。');if(state.mode==='onboarding')guidePractice();return;}
  if(pausedSeconds>=plan.duration)pausedSeconds=0;
  await audio.prepareSounds(plan.sounds);if(generation!==playGeneration||(state.transport as string)!=='playing')return;
  const offset=pausedSeconds,sounds=resumeSounds(plan,offset);playStart=audio.clock()+.06;
  audio.start(sounds,60,playStart,()=>{if(generation!==playGeneration)return;resetReview();if(taskHere()?.phase==='ready'&&selection.length===3)guide.say('三轨回听已结束，工程已自动保存，可以继续编辑或离开。');else if(state.mode==='onboarding'&&lessons.chapter?.id==='G03'){guideAction('reviewEnded',lessons.current?.takeIds??[]);}else report('回听结束。再次按播放键从所选范围开头播放。');},plan.duration-offset,elapsed=>{
   const span=plan.spans.find(s=>s.start<=offset+elapsed&&s.end>offset+elapsed),label=span?`${span.name}段 · 第${span.repeat}遍 · ${span.bpm} BPM · ${span.meter}`:'';if(label!==playingSpan){playingSpan=label;render();}
  });report(`正在回听${scope==='song'?'全曲':scope==='bars'?'所选小段':'当前段'}，${selection.map(t=>labels[t]).join('、')}；播放键暂停／继续。`);
 }catch(error){resetReview();throw error;}
}
async function record(){
 if(state.mode==='onboarding'&&!capture&&lessons.chapter?.id!=='G03'){
  const chapter=lessons.chapter?.id;
  if((chapter==='G01'||chapter==='G02')&&lessons.current&&guideNext(lessons.current)===null){proposeChapter(chapter==='G01'?'G02':'G03');return;}
  const next=state.pending?'已有待确认章节，请按播放键进入。':lessons.current?guidePrompt(lessons.current):'请按住助手选择要探索的章节。';
  guide.say('这是录制键，用来开始和结束录制。当前没有开始录制；录制与回听会在相应章节带你练习。'+next);return;
 }
 if(!state.holding&&!saving&&!exporting&&!entryCommitting)guideReviewPending=null;
 if(entryCommitting)return;if(state.holding)return report('请先松开助手键，再按录制键确认。');if(saving||exporting||state.transport==='finalizing')return report('正在保存或生成文件，请稍候再确认。');
 if(recordStarting)return report('正在准备音频，请稍候。');
 if(state.mode==='multitrack'&&workspacePending){
  if(entryCommitting)return;if(recordingEntry?.kind==='existing'&&recordingEntry.projectId&&!entryExistingProject){guide.say(entryPrompt());return;}if(!recordingEntry||recordingEntry.next!=='confirm'){guide.say(recordingEntry?entryPrompt():'请按住助手说新建还是继续作品。');return;}
  const entry=recordingEntry;entryCommitting=true;try{if(entry.kind==='new'){const v=entry.values;await createWork({title:v.title||'我的三轨作品',meter:v.meter!,bpm:v.bpm!,bars:v.bars!,tonic:v.tonic!,scaleId:v.scaleId!,guided:true},false);recordingEntry=null;}else{await openWork(entry.projectId!,false);await controlComposition('start',false);recordingEntry=null;guide.say(`已打开《${project.title}》，${settings.meter}拍，每分钟${settings.bpm}拍，${section().plannedBars}小节。已有录制保留。`+(prepared()?'按录制键确认当前待录声部；要换轨请按住助手说话。':'按播放键回听，或按住助手选择要重录的声部。'));return;}}catch(error){workspacePending=true;recordingEntry=entry;throw error;}finally{entryCommitting=false;}
 }

 if(state.mode==='theoryLesson')return report('乐理章节不直接录作品；请切演奏教学或分轨录制。');
 lessons.cancelSpeech();
 if(storage.readOnly)return report('作品在其他页面编辑，当前只读，可演奏和回听；请关闭另一页面后重新打开再录制。');
 if(exporting)return report('正在生成文件，工程已保留，请等待后再录制。');
 if(saving)return report('正在保存，请稍候。');
 if(state.holding)return report('请先松开助手键。');
 if(capture){if(state.transport==='countIn'){cancelCountIn();guide.say('预备已取消，作品没有改变。再按录制键可以重新准备。');return;}return finish(false);}
 if(state.mode==='multitrack'&&!prepared()){const task=taskHere();if(task&&task.waiting!=='none'&&!manualTaskTarget){guide.say('请先说明继续下一轨还是重录，不会自动覆盖当前轨。');return;}await prepareRecording(true,!manualTaskTarget&&task?.pendingTrack?task.pendingTrack:track);return;}
 if(preparedTrack){track=preparedTrack;$<HTMLSelectElement>('trackSelect').value=track;}guide.cancel();recordingPrepared=null;preparedTrack=null;
 const target=recordingSignature(),targetGeneration=state.generation;recordStarting=true;try{await audio.ready(settings);}finally{recordStarting=false;}if(target!==recordingSignature()||targetGeneration!==state.generation||state.holding)return;if(!(audio as any).captureStateBound){(audio as any).captureStateBound=true;audio.context!.addEventListener('statechange',()=>{if(capture&&audio.context?.state!=='running')safe(()=>finish(true,false,'deviceLost'));});}resetReview();move({type:'R'});
 const s=section(),base=audio.clock()+.08+beatsPerBar(settings.meter)*60/settings.bpm;
 const grace=onsetGraceMs(settings.bpm),captureId=uid();
 capture={mode:state.mode,deadline:state.mode==='free'?null:base+(rangeEnd-rangeStart)*60/settings.bpm,id:captureId,base,start:rangeStart,end:rangeEnd,grace,events:[],notes:[],held:new Map(),raw:{id:captureId,audioStartMonotonicMs:performance.now()+(base-audio.clock())*1000,onsetGraceMs:grace,stopSeconds:0,lastCheckpointSeconds:0,events:[]},settings:structuredClone(settings),track,sectionId,layerId:overdub?uid():currentLayer(s,track).id,old:overdub?null:selectedTake(project,s,track),overdub,timer:null,batch:0};
 const c=capture;
 if(track==='drums')c.events.push({id:uid(),position:rangeStart,sequence:sequence++,value:drumConfig()});
 const beatDuration=60/settings.bpm,bar=beatsPerBar(settings.meter);

 const refs=bindingsSounds(false,tracks.filter(t=>t!==track)).filter(e=>e.beat>=rangeStart&&e.beat<rangeEnd).map(e=>({...e,beat:e.beat-rangeStart}));
 if(refs.length)audio.start(refs,settings.bpm,base,undefined,rangeEnd-rangeStart);
 audio.startMetronome(c.settings,base-bar*beatDuration,c.deadline??base);if(c.deadline!==null)audio.armRecordingEnd(c.deadline,()=>{if(capture===c)void finish(false,true).catch(fail);});
 let lastProgress='';
 c.timer=setInterval(()=>{
  if(capture!==c)return;
  if(audio.clock()>=base&&state.transport==='countIn'){state.transport='recording';if(c.track==='drums')void audio.live(liveSettings).catch(fail);report('正在录制，按录制键结束。');}
  const elapsed=audio.clock()-base;const progress=recordingProgressText(c);if(progress!==lastProgress){lastProgress=progress;$('captureProgress').textContent=progress;}
  if(elapsed>=0&&Math.floor(elapsed)>c.batch){c.batch=Math.floor(elapsed);c.raw.lastCheckpointSeconds=elapsed;c.raw.stopSeconds=elapsed;void storage.checkpoint(c.raw,c.batch).catch(()=>{});}
  if(c.deadline!==null&&audio.clock()>=c.deadline)void finish(false,true).catch(fail);
 },20);
 report(`录${labels[track]}，${settings.meter}，${settings.bpm}，范围${rangeStart}至${rangeEnd}拍；${overdub?'叠加新层':'替换所选层'}。`);
}
async function finish(interrupted=false,natural=false,interruptReason:Take['stopReason']='assistant'){
 const c=capture;if(!c)return;if(c.deadline!==null&&audio.clock()>=c.deadline-1e-7){natural=true;interrupted=false;}capture=null;clearInterval(c.timer!);state.transport='finalizing';render();
 const stop=Math.max(.001,Math.min(audio.clock()-c.base,natural?(c.end-c.start)*60/c.settings.bpm:7200));
 for(const n of c.held.values())c.notes.push({...n,end:stop});c.held.clear();audio.stop();
 if(c.mode==='free'){c.end=Math.max(c.start+beatsPerBar(c.settings.meter),c.start+Math.ceil(stop*c.settings.bpm/60/beatsPerBar(c.settings.meter))*beatsPerBar(c.settings.meter));}
 const actualEnd=Math.min(c.end,c.start+stop*c.settings.bpm/60);
 const notes=normalizeNotes(c.notes,c.start,stop,c.settings.bpm,c.grace,c.settings.melodyInstrument);
 const fresh=[...c.events,...notes].filter(e=>e.position<actualEnd);
 if(fresh.length&&c.track!=='melody'&&actualEnd<c.end-1e-7)fresh.push({id:uid(),position:actualEnd,sequence:sequence++,value:c.track==='drums'?{kind:'drumsStop'}:{kind:'chordStop'}});
 if(!fresh.length){state.transport='stopped';recordingPrepared=null;const text='没有录到演奏，旧版没有改变。按录制键可以重新准备。';if(['multitrack','onboarding'].includes(state.mode)&&!interrupted)guide.say(text);else report(text);return;}
 const grid=c.settings.meter.endsWith('/8')?.5:.25,corrected=correctEvents(fresh,grid,c.start,Math.max(actualEnd,c.start+.000001),lessons.chapter?.id==='P02'?window.ChordData.lessons[0].melody.filter((n:number[])=>n[0]<8).map((n:number[])=>({start:n[0],duration:n[1],midi:n[2]})):[]);
 c.raw.stopSeconds=stop;c.raw.lastCheckpointSeconds=stop;
 const base={sectionId:c.sectionId,track:c.track,layerId:c.layerId,parentTakeId:c.old?.id??null,operationId:uid(),createdAt:nowISO(),status:interrupted?'interrupted' as const:'complete' as const,stopReason:interrupted?interruptReason:natural?'natural' as const:'recordKey' as const,range:{start:c.start,end:c.end},initialSnapshot:{...snapshot(),settings:c.settings},renderEvents:[],renderer:{id:'melostart',version:'dev.1',sampleRate:48000 as const},captureId:c.id,quantization:{enabled:false,gridBeats:grid,strength:1 as const,pitchCorrection:lessons.chapter?.id==='P02',algorithmVersion:'quantize-2-tolerance'}};
 const merge=(events:MusicEvent[])=>spliceEvents(c.old?.events??[],events,c.start,c.end).filter(e=>e.position<c.end||e.position<section().lengthBeats);
 const raw:Take={...base,quantization:{...base.quantization,pitchCorrection:false},id:uid(),events:merge(fresh),derivedFromTakeId:null,timing:'raw',corrections:[]};
 const take:Take={...base,id:uid(),events:merge(corrected.events),derivedFromTakeId:raw.id,timing:'quantized',quantization:{...base.quantization,enabled:true},corrections:corrected.changes};
 let next=structuredClone(project);if(next.sections[c.sectionId].lengthBeats<c.end){next.sections[c.sectionId].lengthBeats=c.end;next.sections[c.sectionId].plannedBars=Math.ceil(c.end/beatsPerBar(c.settings.meter));}
 next=applyTakes(next,c.sectionId,c.track,raw,take,c.raw,!interrupted,c.overdub);next=afterTrackCommit(next,c.sectionId,c.track,interrupted?'draft':natural?'natural':'partial');let savedOK=false;
 localStorage.setItem('melostart-unsaved-take',JSON.stringify(next));
 try{await save(next);savedOK=true;if(lessons.current){lessons.current.takeIds.push(raw.id,take.id);lessons.current.observations.push({metric:'pitchOrder',status:'notMeasured',value:null,unit:'none',evidenceIds:[raw.id],message:'保留原始演奏用于评价；校正后的音符不作为掌握证明。'});await lessons.persist();}localStorage.removeItem('melostart-unsaved-take');const result=interrupted?'草稿已保存，未替换正式版。':`已保存${section().name}段的${labels[c.track]}，并采用节奏校正版。原始版及上一版保留，所选范围剩余留空。按播放键可以回听。${c.track==='melody'?'下一步可以听着旋律录鼓点。':c.track==='drums'?'下一步可以加入和弦，或重录任意声部。':'可以组合回听已录声部，也可以重录任意声部。'}需要切换声部，请按住助手键说话，或在作品与设置中选择。`;if(state.mode==='multitrack'&&!interrupted&&!state.holding&&!taskHere())guide.say(result);else report(result);}
 catch(e){const text='保存失败，草稿保留在当前浏览器：'+(e as Error).message;if(state.mode==='multitrack'&&!state.holding)guide.say(text);else report(text);}
 finally{recordingPrepared=null;preparedTrack=null;state.transport='stopped';rangeEnd=section().lengthBeats;if(!interrupted){reviewScope='section';reviewConfirmed=false;}render();}
 if(savedOK&&!interrupted&&c.mode==='onboarding'&&c.track==='melody'){guideAction('recordSaved',[raw.id,take.id]);}
 if(savedOK&&!interrupted&&!state.holding&&state.mode==='multitrack'&&taskHere())await proposeTaskNext();
}
function rawInput(index:number,pressed:boolean){const c=capture;if(!c)return;const relative=audio.clock()-c.base;if(relative< -c.grace/1000||c.deadline!==null&&audio.clock()>=c.deadline)return;
 c.raw.events.push({relativeSeconds:relative,input:{deviceId:'web',sequence:sequence++,connectionEpoch:1,receivedMonotonicMs:performance.now(),deviceMonotonicMs:null,value:{kind:'piano',index,pressed}}});
 if(c.track!=='melody')return;
 if(pressed){if(c.held.has(index))return;c.held.set(index,{id:uid(),midi:midiFor(c.settings,index),start:relative,sequence:sequence++});}
 else{const n=c.held.get(index);if(n){c.notes.push({...n,end:relative});c.held.delete(index);}}
}
async function piano(index:number,pressed:boolean){
 if(pressed){if(state.mode==='onboarding')guideHeld.add(index);announceKey(`${index+1}，${['do','re','mi','fa','sol','la','si'][index%7]}`);pianoIntent.add(index);move({type:'performed'});await audio.ready(settings);if(!pianoIntent.has(index))return;rawInput(index,true);await audio.noteOn(index,settings);if(!pianoIntent.has(index))audio.noteOff(index);}else{pianoIntent.delete(index);rawInput(index,false);audio.noteOff(index);if(guideHeld.delete(index))guideAction(index<7?'leftKey':'rightKey');}
 $('key-'+index).setAttribute('aria-pressed',String(pressed));
}
async function chord(index:number){
 const harmony=window.ChordRules.harmony(legacy(settings),index);announceKey(state.mode==='onboarding'?chordSpeech(index,harmony.root,harmony.intervals):'和弦'+(index+1));
 await audio.ready(settings);move({type:'performed'});const event:MusicEvent={id:uid(),position:0,sequence:sequence++,value:{kind:'chord',slot:index,voicing:(()=>{const h=window.ChordRules.harmony(legacy(settings),index);return h.intervals.map((interval:number)=>48+h.root+interval);})(),pattern:resources['legacy-patterns'],instrument:settings.chordInstrument}};
 if(capture?.track==='chords'){if(capture.deadline!==null&&audio.clock()>=capture.deadline)return;const relative=audio.clock()-capture.base;if(relative< -capture.grace/1000){report('预备拍尚未结束，这次试按不录入。');return;}event.position=capture.start+Math.max(0,relative)*settings.bpm/60;capture.events.push(event);capture.raw.events.push({relativeSeconds:relative,input:{deviceId:'web',sequence:sequence++,connectionEpoch:1,receivedMonotonicMs:performance.now(),deviceMonotonicMs:null,value:{kind:'chord',index,pressed:true}}});audio.monitorChord(event,capture.settings,Math.max(capture.base,audio.clock()+.02),capture.base+(capture.end-capture.start)*60/capture.settings.bpm);return;}
 // Preview uses the shared compiler, without starting a lesson or changing the project.
 if(!capture){await audio.triggerChord(index,liveSettings);state.transport='playing';render();guideAction('chordKey');}
 else for(const n of compile([event],settings,1,'chords'))audio.voices.add(audio.sound(audio.context!,audio.master!,n,audio.clock()+n.beat*60/settings.bpm,60/settings.bpm));
}
function pointer(button:HTMLElement,down:()=>void,up:()=>void){let held=false;button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);if(!held){held=true;down();}};const release=()=>{if(held){held=false;up();}};const cancelRelease=()=>{guideHeld.clear();release();};window.addEventListener('blur',cancelRelease);button.onblur=cancelRelease;button.onpointerup=release;button.onpointercancel=cancelRelease;button.onlostpointercapture=cancelRelease;button.onkeydown=e=>{if([' ','Enter'].includes(e.key)&&!e.repeat){e.preventDefault();if(!held){held=true;down();}}};button.onkeyup=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();release();}};}
async function command(text:string,announce=true){
 const t=text.trim();if(!t)return;const where=t.match(/^\/where (\w+)$/)?.[1];if(where)return guide.say(locateControl(where));
 if(/^(继续|下一步|继续讲解|好了|调整好了|试听好了)$/.test(t)&&acceptTrial())return;
 if(/^(开启|打开|关闭|关掉)按键播报$/.test(t)){const enabled=/^(开启|打开)/.test(t);setKeySpeech(enabled);guide.say('按键播报已'+(enabled?'开启':'关闭'));return;}
 const chapterRequest=t.match(/^\/lesson ([GPT]\d{2})$/i)?.[1]?.toUpperCase();if(chapterRequest)return proposeChapter(chapterRequest,announce);
 if(t==='取消'){guideReviewPending=null;completionPending=null;if(workspacePending&&recordingEntry)return configureEntry('cancel');state.pending=null;return report('已取消跳转。');}
 if(/^(再练一次|从头复习|复习本章|复习|重新引导)$/.test(t)&&lessons.chapter?.mode==='onboarding')return restartGuide(announce);
 if(/退出教学/.test(t))return leaveLesson();
 if(/继续讲解/.test(t)){if(lessons.current?.source.mode==='onboarding'&&(guideReviewPending||guideNext(lessons.current)===null))return requestGuideReview(announce);lessons.speak();return;}
 if(/重听|重复提示/.test(t)){if(lessons.current?.source.mode==='onboarding')return requestGuideReview(announce);await lessons.repeat();return;}
 if(/我懂了|没听懂|不确定/.test(t)){await lessons.reportUnderstanding(t.includes('懂了')?'understood':'unsure');return report('已记录你的理解反馈；不会据此伪造演奏通过。可重听或选择下一章。');}
 if(/下一阶段|下一章|下一步/.test(t)&&lessons.chapter){const own=chapters.filter(c=>c.mode===lessons.chapter!.mode),i=own.findIndex(c=>c.id===lessons.chapter!.id);if(own[i+1])return proposeChapter(own[i+1].id,announce);return report('本模式已到最后一章，可以选择其他模式；不会自动跳转。');}
 if(t==='试听示范'||t==='/demo'){if(!lessons.chapter)throw Error('请先进入章节');if(!['P02','G03'].includes(lessons.chapter.id))return report('本章专用音乐曲例仍在制作，当前可听固定讲解；不会用通用旋律冒充本章示范。');lessons.cancelSpeech();await audio.ready(settings);const notes=window.ChordData.lessons[0].melody.filter((n:number[])=>n[0]<8).map((n:number[])=>({track:'melody' as Track,beat:n[0],duration:n[1],midi:n[2],velocity:.65,instrument:settings.melodyInstrument}));state.transport='playing';audio.start(notes,settings.bpm,audio.clock()+.05,()=>{state.transport='stopped';render();},8);return report('正在播放素材短句示范；不写入作品。');}

 if(/进入矩阵编辑/.test(t)){if(physicalMatrix===null)throw Error('尚未收到实体矩阵数据');bits=physicalMatrix;manualBits=bits;manualDrums=true;recordDrumChange();guideAction('matrixChanged');await audio.live(liveSettings);return report('已确认采用实体矩阵，可继续编辑。');}
 const listen=t.match(/^\/listen (song|section|bars|live)$/)?.[1] as ReviewScope|'live'|undefined;if(listen){selectReview(listen);return report('已选择回听范围，请按播放键。');}
 if(t==='/status'||/我.*哪里|当前状态/.test(t)){const firstLocation=lessons.current?.source.mode==='onboarding'&&guideNext(lessons.current)==='locationAnswer';guideAction('locationAnswer',[],false);if(firstLocation){proposeChapter('G02');return;}return guide.say(`${modeNames[state.mode]}${lessons.chapter?'，'+lessons.chapter.title:''}，${section().name}段，${labels[track]}，${state.transport}，拍号${settings.meter}，速度${settings.bpm}，${section().plannedBars}小节。`);}
 const mode=t.match(/^\/mode (free|multitrack|onboarding|performanceLesson|theoryLesson)$/)?.[1] as Mode|undefined;
 if(mode){guideReviewPending=null;completionPending=null;if(entryCommitting)throw Error('正在确认作品设置，请稍候再切换模式');if(exporting)throw Error('正在生成文件，请稍候再切换模式');if(saving)throw Error('正在保存，请稍候再切换模式');if(capture)await finish(true);if(['onboarding','performanceLesson','theoryLesson'].includes(mode))return proposeChapter(mode==='onboarding'?'G01':mode==='performanceLesson'?'P01':'T01',announce);if(lessons.current)await leaveLesson();resetReview();reviewScope=mode==='free'?'live':'section';reviewConfirmed=false;state.mode=mode;state.pending=null;recordingPrepared=null;recordingEntry=null;workspacePending=false;const speechPrompt=modeSpeechPrompt();if(mode==='multitrack'){lessons.cancelSpeech();await beginRecordingEntry(announce);return;}guide.say('已进入'+modeNames[mode]+'。'+speechPrompt,announce);return;}
 if(/录制旋律|录制鼓点|录制和弦|^\/track /.test(t)){recordingPrepared=null;preparedTrack=null;manualTaskTarget=true;track=t.includes('鼓点')||t.endsWith('drums')?'drums':t.includes('和弦')||t.endsWith('chords')?'chords':'melody';return report('当前录'+labels[track]+'，请确认设置后按录制键。');}
 if(t==='/task start')return controlComposition('start');if(t==='/task continue')return controlComposition('continue');if(t==='/task retry')return controlComposition('retry');if(t==='/task pause')return controlComposition('pause');
 if(t.startsWith('/tracks ')){if(capture)throw Error('先结束录制再选择回听声部');const chosen=t.slice(8).split(',').filter(x=>tracks.includes(x as Track)) as Track[];if(!chosen.length)throw Error('音轨选择无效');resetReview();selection=chosen;return report('回听'+chosen.map(t=>labels[t]).join('、'));}
 if(t==='/play song'||t==='/play section'){selectReview(t.endsWith('song')?'song':'section');return play();}
 if(t==='/play'||t==='播放')return play();if(t==='/stop'||t==='停止'){if(capture)await finish(true);resetReview();return report('已停止。');}
 if(t==='/undo'||t.includes('撤销')){if(capture)throw Error('先结束录制再撤销');resetReview();project=await storage.undo(project);return report('已撤销最近一次编辑。');}
 if(t.includes('叠加')){overdub=true;return report('下次录制新增叠加层。');}if(t.includes('替换')){overdub=false;return report('下次替换所选层和范围。');}
 if(t.includes('原始版')){if(capture)throw Error('先结束录制再切换版本');resetReview();rawPlayback=true;return report('回听原始演奏。');}if(t.includes('校正版')){if(capture)throw Error('先结束录制再切换版本');resetReview();rawPlayback=false;return report('回听校正版。');}
 if(t==='/export'||t.includes('导出工程'))return download(new Blob([JSON.stringify(projectArchive(project),null,2)],{type:'application/json'}),fileTitle(project.title)+'.melostart.json');
 if(t.includes('导出音频')){const plan=buildPlaybackPlan(project,sectionId,reviewScope==='live'?'section':reviewScope,selection,rawPlayback,rangeStart,rangeEnd);if(!plan.sounds.length)throw Error('所选范围没有已录音符');return download(await audio.wav(plan.sounds,{...settings,bpm:60},plan.duration),project.title+'.wav');}
 report('这项自然语言指令尚未接入AI；可用 /status、/mode multitrack、/track melody、/tracks melody,chords、/play、/stop、/undo。');
}
function download(blob:Blob,name:string){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
function selectControl(mount:string,id:string,title:string,options:[string,string][],value:string,onChange:(v:string)=>void){const node=document.createElement('label');node.className='console-knob';node.textContent=title;const select=document.createElement('select');select.id=id;for(const [v,t]of options)select.add(new Option(t,v));select.value=value;let previous=select.value;select.onchange=()=>safe(()=>{onChange(select.value);if(select.value!==previous){previous=select.value;controlExplored(id);}});node.append(select);$(mount).append(node);}
async function init(){
 $('console').innerHTML=layout;
 const details=document.createElement('dialog');details.id='detailPanel';details.innerHTML=`<div class="dialog-head"><h2>作品与设置 · 开发版</h2><button id="closeDetails">关闭</button></div><p>可用：演奏、单段分轨录制、自动节奏校正与正式保存。教学目录与本地播报可用；助手按住收音，松开提交。完整曲例仍在制作。</p><fieldset><legend>按键播报</legend><label><input id="keySpeechEnabled" type="checkbox" checked>开启按键播报</label><label>播报音量<input id="keySpeechVolume" type="range" min="0" max="50" value="22"></label><p>独立提示音，不写入工程和WAV。每次进入模式默认开启，可随时关闭。</p></fieldset><label>作品<select id="projectSelect"></select></label><fieldset><legend>命名保存与导入</legend><label>作品名称<input id="savedWorkTitle" maxlength="100"></label><label>保存方式<select id="saveWorkOperation"><option value="rename">重命名当前作品</option><option value="copy">另存为独立副本，保留原作</option></select></label><label>文件格式<select id="saveWorkFormats"><option value="both">可编辑工程 + WAV</option><option value="project">仅可编辑工程</option><option value="wav">仅WAV（工程仍自动保存在本机）</option></select></label><button type="button" id="saveNamedWork">命名并保存</button><p id="saveWorkResult" role="status"></p><div id="savedWorkFiles"></div><label>导入可编辑工程<input id="importWorkFile" type="file" accept=".json,.melostart"></label><p>工程保留分轨、版本和进度，可重新打开编辑；WAV按全曲合成，不受临时独奏试听影响，也不能还原为分轨。</p></fieldset><label>段落<select id="sectionSelect"></select></label><label>录制层<select id="layerSelect"></select></label><label>拍号<select id="detailMeter"></select></label><label>小节数<input id="bars" type="number" min="1" max="1024" value="4"></label><button id="applyBars">应用段长</button><button id="addSection">新增段落</button><label>替换起始小节<input id="fromBar" type="number" min="1" value="1"></label><label>结束小节<input id="toBar" type="number" min="1" value="4"></label><button id="applyRange">应用录制范围</button><span id="playRange">当前段</span><label>回听范围<select id="reviewScope"><option value="live">自由演奏伴奏循环</option><option value="section">当前段</option><option value="bars">所选小节</option><option value="song">全曲（按段落编排顺序）</option></select></label><fieldset id="listenTracks"><legend>回听声部</legend><label><input id="listen-melody" type="checkbox" checked>旋律</label><label><input id="listen-drums" type="checkbox" checked>鼓点</label><label><input id="listen-chords" type="checkbox" checked>和弦</label></fieldset><label>录制声部<select id="trackSelect"><option value="melody">旋律</option><option value="drums">鼓点</option><option value="chords">和弦</option></select></label><label><input id="overdub" type="checkbox">叠加新层</label><label><input id="rawPlayback" type="checkbox">回听原始版</label><details><summary>AI设置 · 本机保存</summary><p id="aiConfigStatus"></p><form id="aiConfig"><label>DeepSeek API Key（留空保留）<input id="deepseekKey" type="password" autocomplete="new-password"></label><label>DeepSeek模型ID<input id="deepseekModel" autocomplete="off" placeholder="deepseek-flash"></label><label>豆包语音 API Key（留空复用已有配置）<input id="voiceKey" type="password" autocomplete="new-password"></label><button>保存AI设置</button></form><p>密钥仅提交给本机后端，保存于runtime/.local/doubao.json，不回显；请勿共享此文件。文字和语音使用各自的凭据。</p></details><div id="compositionDecision" hidden><p>本次录制提前结束或保留为草稿，请明确下一步。</p><button id="continuePartial" type="button">接受已录部分，继续下一轨</button><button id="retryComposition" type="button">重录待处理声部</button></div><p><button type="button" id="openWorkChoice">高级作品设置（调试备用）</button></p><p>文字助手与调试（/status 等快捷指令可离线使用）</p><form id="chat"><input id="message" aria-label="文字指令" autocomplete="off"><button>发送</button></form><p id="operationLog" role="status"></p>`;document.body.append(details);
 const workPanel=document.createElement('dialog');workPanel.id='workChoicePanel';workPanel.setAttribute('aria-labelledby','workChoiceTitle');workPanel.innerHTML=`<div class="dialog-head"><h2 id="workChoiceTitle">分轨录制 · 选择作品</h2><button id="closeWorkChoice">稍后选择</button></div><p>新建独立工程，或继续已有作品；不会自动覆盖旧录制。也可以按住原助手键说“新建一个作品，用默认设置，带我录完三轨”。</p><label>新作品名称<input id="newWorkTitle" value="我的三轨作品" maxlength="100"></label><div class="work-parameters"><label>拍号<select id="newWorkMeter"><option>4/4</option><option>3/4</option><option>2/4</option><option>5/4</option><option>6/4</option><option>6/8</option><option>9/8</option><option>12/8</option></select></label><label>速度<input id="newWorkBpm" type="number" min="40" max="180" value="90"></label><label>小节数<input id="newWorkBars" type="number" min="1" max="1024" value="4"></label></div><button id="createGuidedWork">新建并带我完成三轨</button><label>已有作品<select id="taskProjectSelect"></select></label><button id="continueGuidedWork">继续所选作品的三轨任务</button><button id="manualCurrentWork">手动编辑当前作品</button>`;document.body.append(workPanel);
 $('continuePartial').onclick=()=>safe(async()=>{await controlComposition(project.compositionTask?.waiting==='draft'?'retry':'continue');details.close();});$('retryComposition').onclick=()=>safe(async()=>{await controlComposition('retry');details.close();});
 $('closeWorkChoice').onclick=()=>workPanel.close();$('openWorkChoice').onclick=()=>{details.close();showWorkChoice();void refreshProjectChoices().catch(fail);};
 $('createGuidedWork').onclick=()=>safe(async()=>{const bpm=Number($<HTMLInputElement>('newWorkBpm').value),bars=Number($<HTMLInputElement>('newWorkBars').value);if(!Number.isInteger(bpm)||bpm<40||bpm>180||!Number.isInteger(bars)||bars<1||bars>1024)throw Error('速度范围40至180，小节数范围1至1024，均需整数');await createWork({title:$<HTMLInputElement>('newWorkTitle').value,bpm,meter:$<HTMLSelectElement>('newWorkMeter').value,bars,tonic:0,scaleId:'major',guided:true});});
 $('continueGuidedWork').onclick=()=>safe(async()=>{const id=$<HTMLSelectElement>('taskProjectSelect').value;if(!id)throw Error('没有可继续的作品，请先新建');await openWork(id,false);await controlComposition('start');});
 $('manualCurrentWork').onclick=()=>safe(async()=>{workspacePending=false;recordingEntry=null;closeWorkChoice();if(project.compositionTask&&project.compositionTask.phase!=='paused'){const next=structuredClone(project);next.compositionTask!.phase='paused';await save(next);}recordingPrepared=null;preparedTrack=null;manualTaskTarget=true;guide.say('已选择手动编辑'+project.title+'。按录制键先听取当前轨的参数，再确认开录。');});
 $('saveNamedWork').onclick=()=>safe(()=>saveNamedWork($<HTMLInputElement>('savedWorkTitle').value,$<HTMLSelectElement>('saveWorkOperation').value as 'rename'|'copy',$<HTMLSelectElement>('saveWorkFormats').value as 'project'|'wav'|'both'));$('importWorkFile').onchange=()=>safe(async()=>{const input=$<HTMLInputElement>('importWorkFile'),file=input.files?.[0];try{if(file)await importWorkFile(file);}finally{input.value='';}});
 const lessonPanel=document.createElement('dialog');lessonPanel.id='lessonEntryPanel';lessonPanel.setAttribute('aria-labelledby','modeChoiceTitle');lessonPanel.innerHTML='<div class="dialog-head"><h2 id="modeChoiceTitle">选择模式</h2><button id="closeLessonPanel">关闭</button></div><p id="currentModeLabel"></p><p>五种模式共用原有琴键和控制区。教学选章后按原播放键确认；演奏和录制模式可直接进入。</p><div id="modeChoices"></div>';
 const modeDescriptions:Record<Mode,string>={onboarding:'认识助手、琴键、播放与录制，其他控件用到时再学。',performanceLesson:'有目标地练习节拍、旋律、鼓点、和弦与合奏。',theoryLesson:'通过曲例学习拍号、调式、和弦转位、和弦功能、乐句与曲式。',multitrack:'逐段录旋律、鼓点与和弦，可选择声部、重录与叠加。',free:'自由弹奏、切换鼓点和和弦，并记录演奏。'};
 document.body.append(lessonPanel);
 for(const mode of ['onboarding','performanceLesson','theoryLesson','multitrack','free'] as Mode[]){
  const group=document.createElement('section');group.dataset.mode=mode;const heading=document.createElement('h3'),entry=document.createElement('button');entry.textContent=modeNames[mode]+(mode==='onboarding'?'模式':'');entry.dataset.modeEntry=mode;heading.append(entry);group.append(heading);const description=document.createElement('p');description.textContent=modeDescriptions[mode];group.append(description);
  const own=chapters.filter(c=>c.mode===mode);entry.onclick=()=>safe(async()=>{lessonPanel.close();if(own.length)proposeChapter(own[0].id);else{await command('/mode '+mode);}});
  if(own.length){const list=document.createElement('details'),summary=document.createElement('summary');summary.textContent='选择章节 · '+own.length+'章（可跳章）';list.append(summary);for(const c of own){const button=document.createElement('button');button.textContent=c.id+' '+c.title;button.onclick=()=>safe(()=>{lessonPanel.close();proposeChapter(c.id);});list.append(button);}group.append(list);const status=document.createElement('small');status.textContent=mode==='onboarding'?'助手问位置、左右琴键、短录制回听可逐步练习；待人工试用':'章节讲解与进度可用；完整曲例和练习检测待完成';group.append(status);}
  else{const status=document.createElement('small');status.textContent=mode==='multitrack'?'分轨与全曲回听可用；完整续写待完成':'即时演奏可用；完整操作时间线录制待完成';group.append(status);}
  $('modeChoices').append(group);
 }
 $('closeLessonPanel').onclick=()=>lessonPanel.close();
 const status=await storage.init();resources=await (await fetch('/resources.json')).json();
 settings={bpm:90,meter:'4/4',tonic:0,scaleId:'major',styleId:'pop',chordPatternId:'99',melodyInstrument:resources.acoustic_grand_piano,chordInstrument:resources.acoustic_grand_piano,drumKit:{...resources.kits,id:'acoustic'},preset:resources['demo-loops']};
 await lessons.init();
 const saved=await storage.list();availableProjects=saved.filter(p=>!p.lessonSource);const userProject=saved.find(p=>!p.lessonSource);project=userProject?await storage.load(userProject.id):await storage.create(makeProject(settings));sectionId=project.arrangement[0].sectionId;settings=structuredClone(section().settings);rangeEnd=section().lengthBeats;restoreTaskDrums();
 await refreshProjectChoices();
 $<HTMLSelectElement>('projectSelect').replaceChildren(...[...saved.length?saved:[{id:project.id,title:project.title}]].map(p=>new Option(p.title,p.id)));
 $('keySpeechEnabled').onchange=()=>setKeySpeech($<HTMLInputElement>('keySpeechEnabled').checked);$('keySpeechVolume').oninput=()=>{keySpeechVolume=Number($<HTMLInputElement>('keySpeechVolume').value)/100;};
 $('openDetails').onclick=()=>{closeWorkChoice();details.showModal();};$('closeDetails').onclick=()=>details.close();$('startLearning').onclick=()=>{if(capture||saving||entryCommitting)return report('请先结束录制并等待保存，再选择模式。');resetReview();lessons.cancelSpeech();state.transport='stopped';$('currentModeLabel').textContent='当前模式：'+modeNames[state.mode]+(lessons.chapter?' · '+lessons.chapter.title:'');for(const entry of lessonPanel.querySelectorAll<HTMLElement>('[data-mode-entry]'))entry.setAttribute('aria-current',String(entry.dataset.modeEntry===state.mode));render();lessonPanel.showModal();};$('freeExplore').onclick=()=>safe(()=>command('/mode free'));$('openConnection').onclick=()=>safe(async()=>{await audio.ready(settings);await hardware.connect();});
 const {PushToTalk}=await import(/* @vite-ignore */ '/static/ptt.mjs');
 voice=new PushToTalk({claimSpeech:()=>{keySpeech.cancel();return guide.hold();},localCommand:(...args:any[])=>opening?.active?(opening.answer(''),Promise.resolve(true)):(localNavigation as any)(...args),finished:()=>{if(opening?.active)void opening.finished();else if(advanceGuideAfterReply){advanceGuideAfterReply=false;setTimeout(()=>{if(state.mode==='onboarding'&&lessons.chapter?.id==='G01')void enterChapter('G04').catch(fail);},500);}else listenInGuide();},status:(text:string)=>{$('consoleVoice').textContent=text;},report,transcript:(text:string)=>{if(opening?.active){opening.answer(text);return;}lastUserRequest=text;if(explorePending&&/^(继续|下一步|好了|调整好了|试听好了)[。！!？?]*$/.test(text.trim())){voice.cancel();void command('继续');return;}assistant.history.push({role:'user',content:text});assistant.history=assistant.history.slice(-12);report('你：'+text);},answer:(text:string)=>{if(opening?.active)return;assistantAnswered();assistant.history.push({role:'assistant',content:text});assistant.history=assistant.history.slice(-12);},context:assistantContext,execute:(name:string,args:any,active:()=>boolean)=>assistant.execute(name,args,active),beforeSubmit:()=>draftSave,connection:()=>storage.request('/api/status')});
 guideVoice=new PushToTalk({status:()=>{},report,context:assistantContext,execute:()=>Promise.resolve({ok:false,error:'固定讲解不执行工具'}),beforeSubmit:()=>Promise.resolve(),connection:()=>storage.request('/api/status'),finished:()=>{const done=guideDone;guideDone=undefined;done?.();listenInGuide();}});
 guide.cloud={enabled:()=>state.mode==='onboarding',cancel:()=>{guideDone=undefined;guideVoice.cancel();clearTimeout(autoListenTimer);},say:(text,done)=>{voice.cancel();guideDone=done;setTimeout(()=>{if(guideDone===done)void guideVoice.speak(text);},500);}};
 $('assistantAttention').setAttribute('aria-label','按住助手键说话，松开提交');
 const configStatus=async()=>{const c=await storage.request('/api/status');$<HTMLInputElement>('deepseekModel').value=c.textModel||'deepseek-flash';$('aiConfigStatus').textContent=`云语音${c.configured?'已配置':'未配置'} · DeepSeek文字${c.textConfigured?'已配置':'未配置'}；本机支持有限关键词导航，需要说话时请按住助手键。`;};await configStatus();keySpeech.warm();
 $('aiConfig').onsubmit=e=>{e.preventDefault();safe(async()=>{assistant.cancel();voice.cancel();const body:Record<string,string>={};const key=$<HTMLInputElement>('deepseekKey'),model=$<HTMLInputElement>('deepseekModel'),vk=$<HTMLInputElement>('voiceKey');if(key.value.trim())body.deepseekApiKey=key.value.trim();if(model.value.trim())body.deepseekModel=model.value.trim();if(vk.value.trim())body.apiKey=vk.value.trim();try{await storage.request('/api/voice/config',body);await configStatus();report('AI设置已保存。');if(document.getElementById('voiceOpening')){const current=await storage.request('/api/status');if(current.configured){details.close();location.reload();}else $('aiConfigStatus').textContent='设置已保存，但豆包语音仍未配置，请填写豆包语音 API Key。';}}finally{key.value='';vk.value='';}});};
 pointer($('assistantAttention'),()=>safe(()=>{keySpeech.cancel();assistant.cancel();guide.cancel();lessons.cancelSpeech();audio.stop();if(capture&&state.transport==='countIn')cancelCountIn();else if(capture)draftSave=finish(true);else pauseReview();move({type:'assistantDown'});return voice.down();}),()=>{move({type:'assistantUp'});safe(()=>voice.up());});
 $('consoleVoice').textContent='未收音 · 按住助手键说话';$('consoleConnection').textContent='本机存储已连接 · 网页演奏';
 const rec=document.createElement('button');rec.id='recordToggle';rec.onclick=()=>safe(()=>{if(!state.holding){voice.cancel();assistant.cancel();}return record();});$('recordMount').append(rec);$('consolePlay').onclick=()=>safe(()=>{if(!state.holding){voice.cancel();assistant.cancel();guide.cancel();}if(guideReviewPending?.kind==='current')return confirmGuideReview();return play();});
 const manualAction=()=>{keySpeech.cancel();guide.cancel();assistant.cancel();voice.cancel();$('consoleVoice').textContent='未收音 · 按住助手键说话';};


 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.holding)manualAction();});
 const chordPads=document.createElement('div');chordPads.id='chords';$('chordMount').append(chordPads);for(let i=0;i<8;i++){const b=document.createElement('button');b.textContent=`${i+1}　${window.ChordRules.harmony(legacy(settings),i).name||'和弦'}`;b.onclick=()=>safe(()=>chord(i));chordPads.append(b);}
 const pianoRoot=document.createElement('div');pianoRoot.id='piano';$('pianoMount').append(pianoRoot);for(let i=0;i<14;i++){const b=document.createElement('button');b.id='key-'+i;b.innerHTML=`<span>${i+1}</span><small>${['1','2','3','4','5','6','7'][i%7]}</small>`;b.setAttribute('aria-label','第'+(i+1)+'琴键');pointer(b,()=>safe(()=>piano(i,true)),()=>safe(()=>piano(i,false)));pianoRoot.append(b);}
 const grid=document.createElement('div');grid.id='matrixGrid';$('matrixMount').append(grid);for(let i=0;i<32;i++){const b=document.createElement('button');b.id='matrix-'+i;b.setAttribute('aria-label',`鼓点第${Math.floor(i/8)+1}行第${i%8+1}格`);b.onclick=()=>{announceKey(['开镲','闭镲','拍手','底鼓'][Math.floor(i/8)]+(i%8+1));if(!manualDrums)bits=manualBits;manualDrums=true;bits=bits.slice(0,i)+(bits[i]==='1'?'0':'1')+bits.slice(i+1);manualBits=bits;if(capture?.track==='drums'){capture.events.push({id:uid(),position:capture.start+Math.max(0,audio.clock()-capture.base)*settings.bpm/60,sequence:sequence++,value:drumConfig()});}render();guideAction('matrixChanged');};grid.append(b);}
 const auditions=document.createElement('div');auditions.id='drumAuditions';$('auditionMount').append(auditions);['开镲','闭镲','拍手','底鼓'].forEach((name,i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>safe(async()=>{announceKey(name);await audio.audition(i,settings,state.mode==='onboarding'?undefined:manualDrums?bits:undefined);guideAction('drumAudition');});auditions.append(b);});
 document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(b=>b.onclick=()=>safe(async()=>{if(manualDrums)manualBits=bits;preset=Number(b.dataset.preset);announceKey('预设鼓组'+(preset+1));manualDrums=false;bits=presetBits(settings.styleId,preset,settings.meter);recordDrumChange();await audio.live(liveSettings);if(!capture)state.transport='playing';report('预设'+(preset+1)+'鼓点正在播放；可按播放键暂停。');guideAction('presetSelected');}));$('manualMode').onclick=()=>safe(async()=>{announceKey('手动矩阵');manualDrums=true;bits=manualBits;recordDrumChange();await audio.live(liveSettings);if(!capture)state.transport='playing';if(state.mode==='onboarding'&&lessons.chapter?.id==='G07'){audio.stop();state.transport='stopped';report('已进入手动矩阵。可以继续体验；说继续后开始编辑，编辑后按播放键试听。');}else report('手动矩阵正在循环播放。');guideAction('manualSelected');});
 selectControl('tonicMount','tonic','主音',Array.from({length:12},(_,i)=>[String(i),['C','升C','D','降E','E','F','升F','G','降A','A','降B','B'][i]]),String(settings.tonic),v=>{if(capture)throw Error('录制中不能改主音');settings.tonic=Number(v);render();});
 selectControl('scaleMount','scale','调式',Object.entries(scaleNames),settings.scaleId,v=>{if(capture)throw Error('录制中不能改调式');settings.scaleId=v;});
 selectControl('styleMount','style','风格',window.DM.grooves.STYLES.map((s:any)=>[s.id,s.name]),settings.styleId,v=>{settings.styleId=v;if(!manualDrums)bits=presetBits(v,preset,settings.meter);recordDrumChange();render();});
 selectControl('timbreMount','tone','音色',window.SampleBank.instruments.map((s:any)=>[s.id,s.name]),settings.melodyInstrument.id,v=>{settings.melodyInstrument=resources[v];settings.chordInstrument=resources[v];});
 selectControl('meterMount','meter','拍号',['2/4','3/4','4/4','5/4','6/4','6/8','9/8','12/8'].map(v=>[v,v]),settings.meter,v=>{if(capture)throw Error('录制中不能改拍号');settings.meter=v as Settings['meter'];render();});
 $<HTMLSelectElement>('detailMeter').replaceChildren(...Array.from($<HTMLSelectElement>('meter').options).map(o=>new Option(o.text,o.value)));$('detailMeter').onchange=()=>safe(()=>{if(capture)throw Error('录制中不能改拍号');settings.meter=$<HTMLSelectElement>('detailMeter').value as Settings['meter'];$<HTMLSelectElement>('meter').value=settings.meter;render();});
 for(const [mount,id,title,min,max,value]of [['volumeMount','volume','音量',0,100,80],['tempoMount','bpm','速度',40,180,settings.bpm]] as const){const l=document.createElement('label');l.className='console-knob';l.textContent=title;const input=document.createElement('input');input.id=id;input.type='range';input.min=String(min);input.max=String(max);input.value=String(value);let previous=input.value;input.oninput=()=>safe(()=>{if(id==='volume')audio.setVolume(Number(input.value)/100);else{if(capture)throw Error('录制中不能改速度');settings.bpm=Number(input.value);}render();if(input.value!==previous){previous=input.value;controlExplored(id);}});l.append(input);$(mount).append(l);}
 const song=document.createElement('select');for(const s of window.ChordData.lessons)song.add(new Option(s.title));$('songMount').append(song);
 $('trackSelect').onchange=()=>{if(capture)return report('先结束录制再切声部。');track=$<HTMLSelectElement>('trackSelect').value as Track;recordingPrepared=null;preparedTrack=null;manualTaskTarget=true;render();};$('overdub').onchange=()=>overdub=$<HTMLInputElement>('overdub').checked;$('rawPlayback').onchange=()=>{if(capture){$<HTMLInputElement>('rawPlayback').checked=rawPlayback;return report('先结束录制再切换回听版本。');}resetReview();rawPlayback=$<HTMLInputElement>('rawPlayback').checked;render();};
 $('reviewScope').onchange=()=>safe(()=>selectReview($<HTMLSelectElement>('reviewScope').value as ReviewScope|'live'));
 for(const t of tracks)$('listen-'+t).onchange=()=>safe(()=>{if(capture)throw Error('先结束录制再选择回听声部');const next=tracks.filter(t=>$<HTMLInputElement>('listen-'+t).checked);if(!next.length){render();throw Error('至少选择一个回听声部');}resetReview();selection=next;render();});
 $('layerSelect').onchange=()=>{section().tracks[track].selectedLayerId=$<HTMLSelectElement>('layerSelect').value;render();};
 $('projectSelect').onchange=()=>safe(()=>openWork($<HTMLSelectElement>('projectSelect').value));
 $('sectionSelect').onchange=()=>{if(capture)return report('请先结束录制。');resetReview();reviewConfirmed=false;sectionId=$<HTMLSelectElement>('sectionSelect').value;settings=structuredClone(section().settings);rangeStart=0;rangeEnd=section().lengthBeats;render();};
 $('applyBars').onclick=()=>safe(async()=>{if(capture)throw Error('请先结束录制');const bars=Number($<HTMLInputElement>('bars').value);if(!Number.isInteger(bars)||bars<1||bars>1024)throw Error('小节数无效');if(Object.keys(project.takes).length)throw Error('已有录制请新增段落；避免修改段长截断旧轨。');const next=structuredClone(project);next.sections[sectionId].settings=structuredClone(settings);next.sections[sectionId].plannedBars=bars;next.sections[sectionId].lengthBeats=bars*beatsPerBar(settings.meter);await save(next);rangeEnd=section().lengthBeats;report('段落参数已保存。');});
 $('addSection').onclick=()=>safe(async()=>{if(capture)throw Error('请先结束录制');const next=structuredClone(project),s=makeSection(settings,Number($<HTMLInputElement>('bars').value),String.fromCharCode(65+Object.keys(next.sections).length));next.sections[s.id]=s;next.arrangement.push({instanceId:uid(),sectionId:s.id,repeatCount:1,pinnedTakes:{melody:[],drums:[],chords:[]}});await save(next);sectionId=s.id;rangeStart=0;rangeEnd=s.lengthBeats;report('已新增段落。');});
 $('applyRange').onclick=()=>safe(()=>{if(capture)throw Error('先结束录制再选择范围');const a=Number($<HTMLInputElement>('fromBar').value),b=Number($<HTMLInputElement>('toBar').value);if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<a||b>section().plannedBars)throw Error('小节范围无效');selectReview('bars');rangeStart=(a-1)*beatsPerBar(settings.meter);rangeEnd=b*beatsPerBar(settings.meter);$('playRange').textContent=`第${a}至${b}小节`;report('范围已设置，录制前核对拍号、速度和小节。');});
 $('chat').onsubmit=e=>{e.preventDefault();const value=$<HTMLInputElement>('message').value;$<HTMLInputElement>('message').value='';voice.cancel();assistant.cancel();safe(()=>value.trim().startsWith('/')||/^(开启|打开|关闭|关掉)按键播报$/.test(value.trim())?command(value):assistant.text(value));};
 const heldKeys=new Set<string>();
 $('pianoMount').title='电脑键盘：Tab Q W E R T Y U I O P [ ] \\；按住发声，松开结束。输入框或对话框内不触发。';
 $('chordMount').title='电脑键盘：Z X C V B N M ,；按下触发，持续伴奏。';
 document.addEventListener('keydown',e=>{
  if((e.target as HTMLElement).closest('input,select,textarea,button,dialog,[contenteditable="true"]')||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  const mapped=keyboardMapping(e.code);if(!mapped)return;e.preventDefault();if(e.repeat||heldKeys.has(e.code))return;heldKeys.add(e.code);
  safe(()=>mapped.kind==='piano'?piano(mapped.index,true):chord(mapped.index));
 });
 document.addEventListener('keyup',e=>{if(heldKeys.delete(e.code)){const mapped=keyboardMapping(e.code);if(mapped?.kind==='piano'){e.preventDefault();safe(()=>piano(mapped.index,false));}}});
 window.addEventListener('blur',()=>{heldKeys.clear();guideHeld.clear();});
 window.addEventListener('blur',()=>{for(let i=0;i<14;i++){rawInput(i,false);audio.noteOff(i);}if(state.holding){move({type:'assistantUp'});manualAction();}});
 setInterval(()=>{if(project)void storage.renew(project).catch(e=>report('存储租约：'+e.message));},10000);
 const openingPanel=document.createElement('div');openingPanel.id='voiceOpening';openingPanel.setAttribute('role','dialog');openingPanel.setAttribute('aria-modal','true');openingPanel.style.cssText='position:fixed;inset:0;background:#f5f5f0;z-index:10000;display:grid;place-content:center;padding:48px;font-size:24px';openingPanel.innerHTML='<h1>乐启 MeloStart</h1><p>音乐入门辅助产品</p><p id="openingMessage" role="status">正在连接豆包语音…</p>';document.body.append(openingPanel);
 const openingConfig=document.createElement('button');openingConfig.id='openingAIConfig';openingConfig.textContent='AI配置 / 连接故障设置';openingConfig.onclick=()=>{opening?.close();voice.cancel();guide.cancel();details.showModal();const section=$('aiConfig').closest('details');if(section)section.open=true;$('voiceKey').focus();};openingPanel.append(openingConfig);
 details.addEventListener('close',()=>{if(document.getElementById('voiceOpening')&&!opening?.active)location.reload();});

 opening=new VoiceOpening(voice,text=>{const el=document.getElementById('openingMessage');if(el)el.textContent=text;report(text);},async mode=>{openingPanel.remove();if(mode==='onboarding')await enterChapter('G01');else if(mode==='performanceLesson')await enterChapter('P01');else if(mode==='theoryLesson')await enterChapter('T01');else await command('/mode '+mode);});
 document.addEventListener('keydown',e=>{if(document.getElementById('voiceOpening')&&!details.open){e.preventDefault();e.stopImmediatePropagation();}},true);
 window.addEventListener('pagehide',()=>opening?.close());
 void opening.start().catch(e=>{const el=document.getElementById('openingMessage');if(el)el.textContent='豆包欢迎暂时不可用：'+String(e);});
 window.MeloStart={get opening(){return opening;},localNavigation,configureEntry,keySpeech,setKeySpeech,audio,storage,hardware,lessons,assistant,guide,get voice(){return voice;},get project(){return project;},get capture(){return capture;},get state(){return state;},command,record,finish,piano,play,get settings(){return settings;},inspect:()=>({state,project,track,rangeStart,rangeEnd,saving,exporting,reviewScope,pausedSeconds,activePlan,drumSetup:{preset,manual:manualDrums,bits:manualBits},recordingPrepared:prepared()})};
 report(storage.readOnly?'作品正在另一页面编辑，当前只读；可演奏和回听，关闭另一页面后重新打开再录制。':localStorage.getItem('melostart-unsaved-take')?'检测到本机未提交草稿，请保留浏览器数据；恢复入口仍在开发。':'开发版已就绪：可弹奏、录制、校正、保存、回听；章节与本地固定播报已接入；文字助手可在作品与设置中使用，语音请按住助手键；完整曲例仍在制作。');
}
init().catch(error=>{console.error(error);$('taskPrompt').textContent='页面启动未完成';$('taskHint').textContent='加载失败：'+error.message+'。请刷新重试；作品没有被删除。';$('consoleConnection').textContent='初始化失败';const retry=document.createElement('button');retry.textContent='重新加载';retry.onclick=()=>location.reload();$('taskHint').after(retry);});
