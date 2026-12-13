"""Provider intent adapters: only implemented, checked UI operations."""
import json
from pathlib import Path
def enum(values):return {'type':'string','enum':values.split()}
def integer(a,b):return {'type':'integer','minimum':a,'maximum':b}
specs=[
 ('long_term_learning','五条长期路线：和弦伴奏、节奏、旋律、乐理、分段录制。setup收集每周次数、每次分钟数和可选周数；未明确值填null，不替用户猜。status查询，diagnose阶段诊断，pause/resume暂停恢复，advance提出下一阶段建议，cancel取消待确认或暂停。不得编造成绩、代按确认、宣布通过；目标和阶段都等待实体播放键双击。',{'action':enum('setup status diagnose pause resume advance cancel'),'target':{'anyOf':[enum('chordAccompaniment rhythm melody theory segmentedRecording'),{'type':'null'}]},'sessionsPerWeek':{'type':['integer','null'],'minimum':1,'maximum':7},'sessionMinutes':{'type':['integer','null'],'minimum':5,'maximum':60},'weeks':{'type':['integer','null'],'minimum':1,'maximum':52}}),
 ('learning_support','个人学习助手：仅根据用户明确意图准备学习/复习计划、查看依据或进度、暂停、换任务和曲库入口。不得修改评分或宣布用户掌握，不直接进入任务；安排后等实体播放键双击确认。未说的goal/minutes填null。',{'action':enum('open plan why status pause resume replace library'),'goal':{'anyOf':[enum('start theory chords melody rhythm record'),{'type':'null'}]},'minutes':{'type':['integer','null'],'minimum':5,'maximum':60}}),
 ('section_edit','通过自然语言管理段落：add新增，switch切换，list查询当前段及顺序，copy独立复制，delete删除，move移动，order完整排序。重新录制不是新增；当前是哪一段只能查询。自由演奏新增直接沿用当前设置，分轨新增收集独立参数。编辑只提出操作，用户按录制键或双击播放键确认执行，不自动录音，可随时取消。',{'action':enum('add switch list copy delete move order'),'bars':{'type':['integer','null'],'minimum':1,'maximum':1024},'section':{'type':['string','null'],'maxLength':100},'target':{'type':['string','null'],'maxLength':100},'placement':{'anyOf':[enum('before after position'),{'type':'null'}]},'sections':{'type':['array','null'],'items':{'type':'string','maxLength':100},'maxItems':1024}}),
 ('locate_control','按演奏者面对设备的方向，查询实体控件位置和功能；以此工具位置为准，不依赖网页颜色或电脑键盘，不声称旧固件已校准',{'control':enum('assistant record play meter volume bpm tonic scale style tone chords piano auditions matrix manual presets')}),
 ('restart_practice','仅引导模式：请求从头复习当前章。先询问确认，用户按原播放键后才重新讲解并操作；不立即重置，不声称已开始。保留原记录和录音',{}),
 ('recording_setup','分轨入口一次询问全部参数，用户一句话给多个值时必须一次提取全部明确值并合并。new明确新建，existing继续，update补充或修改已明确的值，defaults仅用户明确同意推荐默认时使用，cancel取消。未说的字段必须null，不替用户猜值；仅追问仍缺少的参数，可一次询问所有缺项，不重复询问已给值。主音C至B对应0至11，D小调必须同时设置tonic=2和scaleId=minor。仅暂存设置，最后请用户按录制键确认。',{'action':enum('new existing update defaults cancel'),'title':{'type':['string','null'],'maxLength':100},'meter':{'anyOf':[enum('2/4 3/4 4/4 5/4 6/4 6/8 7/8 9/8 11/8 12/8'),{'type':'null'}]},'bpm':{'type':['integer','null'],'minimum':40,'maximum':180},'bars':{'type':['integer','null'],'minimum':1,'maximum':1024},'tonic':{'type':['integer','null'],'minimum':0,'maximum':11},'scaleId':{'anyOf':[enum('major minor harmonicMinor dorian mixolydian lydian phrygian locrian'),{'type':'null'}]},'projectId':{'type':['string','null'],'maxLength':128}}),
 ('set_key_speech','开启或关闭当前模式按键播报，不改变音乐音量或录制内容',{'enabled':{'type':'boolean'}}),
 ('save_project','命名保存当前已录内容，不重新录制。rename重命名当前作品，copy另存独立副本保留原作；title为真实作品名；命名保存默认both：可编辑工程与全曲WAV。说保存为某名字但未区分重命名/副本时先澄清；仅新建空白项目不能代替保存当前录制。',{'title':{'type':'string','minLength':1,'maxLength':100},'operation':enum('rename copy'),'formats':enum('project wav both')}),
 ('create_project','明确新建意图后创建独立作品，不覆盖当前作品；guided为true时准备三轨任务，用户按R才录制',{'title':{'type':'string','maxLength':100},'bpm':integer(40,180),'meter':enum('2/4 3/4 4/4 5/4 6/4 6/8 7/8 9/8 11/8 12/8'),'bars':integer(1,1024),'tonic':integer(0,11),'scaleId':enum('major minor harmonicMinor dorian mixolydian lydian phrygian locrian'),'guided':{'type':'boolean'}}),
 ('open_project','根据状态中的作品ID明确选择已有作品；不会录制',{'projectId':{'type':'string','minLength':1,'maxLength':128}}),
 ('composition_task','当前作品当前段的三轨任务：start开始或恢复；pause暂停；continue在用户明确确认继续后准备下一轨；可提前结束或跳过试听，不要求完整回听。retry重录当前轨；都不自动开录',{'action':enum('start pause continue retry')}),
 ('get_status','查询当前模式、章节、段落、录制状态和设置',{}),
 ('recommend_chapter','推荐章节；只准备跳转，请用户双击播放键确认',{'chapterId':enum('G01 G02 G03 G04 G05 G06 G07 P01 P02 P03 P04 P05 P11 P12 P13 P14 P15 P16 P17 P18 P19 P20 T01 T02 T03 T04 T05 T06 T07 T08')}),
 ('select_mode','选择功能；教学只准备跳转',{'mode':enum('onboarding performanceLesson theoryLesson multitrack free personalCoach')}),
 ('prepare_recording','参数问清后准备录制；不会开始录制，用户须按录制键。续写指用户继续演奏',{'track':enum('melody drums chords'),'meter':enum('2/4 3/4 4/4 5/4 6/4 6/8 7/8 9/8 11/8 12/8'),'bpm':integer(40,180),'bars':integer(1,1024),'edit':enum('replace overdub')}),
 ('select_tracks','选择回听声部，不自动播放',{'tracks':{'type':'array','items':enum('melody drums chords'),'minItems':1,'maxItems':3,'uniqueItems':True}}),
 ('set_playback_range','选择全曲、当前段、小节或自由伴奏循环；不自动播放。非bars时fromBar/toBar填1即可',{'scope':enum('section bars song live'),'fromBar':integer(1,1024),'toBar':integer(1,1024)}),
 ('transport','播放、暂停、停止；不能启动录制或确认教学跳转',{'action':enum('play pause stop')}),
 ('report_understanding','记录掌握反馈；继续只推荐下一章，需播放键确认',{'report':enum('understood unsure repeat skip continue')}),
 ('explanation','控制固定教程讲解，与音乐播放独立；引导模式repeat或已完成后resume仅请求复习确认，待用户按播放键，不直接开始',{'action':enum('resume repeat pause exit')}),
 ('set_music_parameter','调整已有控件，使用状态给出的选项ID',{'parameter':enum('volume bpm tonic scale meter style tone'),'value':{'type':'string','maxLength':100}}),
 ('undo','撤销最近一次已保存编辑',{}),('cancel_navigation','取消待确认教学跳转或段落新增、复制、删除、排序，包括清除未齐的新段参数',{})]
tools=[{'type':'function','name':n,'description':d,'parameters':{'type':'object','properties':p,'required':list(p),'additionalProperties':False}} for n,d,p in specs]
(Path(__file__).resolve().parents[1]/'contracts/assistant-tools.json').write_text(json.dumps(tools,ensure_ascii=False,indent=2),encoding='utf-8')
print('Generated',len(tools),'implemented assistant intents')
