"""Finite Windows speech grammar. In-memory PCM only; no network and no audio files."""
import base64,binascii,json,os,subprocess,threading
from studio_config import ServiceFault
PHRASES={'查看长期目标':'longTermStatus','阶段诊断':'longTermDiagnosis','暂停长期目标':'longTermPause','恢复长期目标':'longTermResume','取消阶段确认':'longTermCancel','我的学习':'learning','个人学习助手':'learning','今天学什么':'learningPlan','掌握情况':'learningStatus','暂停计划':'learningPause','继续计划':'learningResume','跳过本项':'learningSkip','换个任务':'learningReplace','曲库学习':'learningLibrary','推荐依据':'learningWhy','返回原课程':'learningBack','继续':'continue','继续讲解':'resume','重听':'repeat','重听这一章':'repeat','再练一次':'restart','退出教学':'exit','我在哪里':'status','我现在在哪里':'status','下一章':'next','进入下一章':'next','上一章':'previous','取消跳转':'cancel','继续回听':'play','开始引导':'onboarding','带我认识设备':'onboarding'}
SCRIPT=r'''
$ErrorActionPreference='Stop'
[Console]::InputEncoding=[System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Speech
$body=[Console]::In.ReadToEnd() | ConvertFrom-Json
$info=[System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers() | Where-Object {$_.Culture.Name -eq 'zh-CN'} | Select-Object -First 1
if(-not $info){throw 'LOCAL_RECOGNIZER_MISSING'}
$recognizer=[System.Speech.Recognition.SpeechRecognitionEngine]::new([System.Globalization.CultureInfo]::GetCultureInfo('zh-CN'))
$stream=[System.IO.MemoryStream]::new([Convert]::FromBase64String($body.audio))
try {
 $choices=[System.Speech.Recognition.Choices]::new([string[]]$body.phrases)
 $builder=[System.Speech.Recognition.GrammarBuilder]::new();$builder.Culture=$info.Culture;$builder.Append($choices)
 $grammar=[System.Speech.Recognition.Grammar]::new($builder);$grammar.Name='commands';$recognizer.LoadGrammar($grammar)
 $dictation=[System.Speech.Recognition.DictationGrammar]::new();$dictation.Name='free';$recognizer.LoadGrammar($dictation)
 $format=[System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(16000,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
 $recognizer.SetInputToAudioStream($stream,$format)
 $result=$recognizer.Recognize([TimeSpan]::FromSeconds(5))
 if($null -eq $result){$out=@{text='';confidence=0;grammar=''}}else{$out=@{text=$result.Text;confidence=[double]$result.Confidence;grammar=$result.Grammar.Name}}
 [Console]::Write(($out | ConvertTo-Json -Compress))
} finally {$recognizer.Dispose();$stream.Dispose()}
'''
class LocalCommands:
 def __init__(self):self.gate=threading.BoundedSemaphore(1)
 def recognize(self,body):
  frames=body.get('frames')
  if not isinstance(frames,list) or not 3<=len(frames)<=400:raise ServiceFault('LOCAL_AUDIO_INPUT','本地指令需0.06至8秒语音，请说简短指令。',400)
  chunks=[]
  try:
   for frame in frames:
    if not isinstance(frame,str) or len(frame)>900:raise ValueError()
    chunk=base64.b64decode(frame,validate=True)
    if len(chunk)!=640:raise ValueError()
    chunks.append(chunk)
  except (ValueError,binascii.Error):raise ServiceFault('LOCAL_AUDIO_INPUT','本地语音数据无效。',400)
  if os.name!='nt':raise ServiceFault('LOCAL_UNAVAILABLE','当前系统没有本地中文指令识别器。',503)
  if not self.gate.acquire(blocking=False):raise ServiceFault('LOCAL_BUSY','本地识别正在处理，请稍后按住助手重说。',409)
  try:
   try:result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',SCRIPT],input=json.dumps({'audio':base64.b64encode(b''.join(chunks)).decode(),'phrases':list(PHRASES)},ensure_ascii=False).encode(),stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=12,creationflags=subprocess.CREATE_NO_WINDOW)
   except (OSError,subprocess.TimeoutExpired):raise ServiceFault('LOCAL_UNAVAILABLE','本地识别暂时不可用，进度已保留。',503)
   if result.returncode:raise ServiceFault('LOCAL_UNAVAILABLE','未能启动本地中文识别，进度已保留。',503)
   try:raw=json.loads(result.stdout.decode('utf-8-sig'))
   except (ValueError,UnicodeError):raise ServiceFault('LOCAL_UNAVAILABLE','本地识别结果无效，进度已保留。',503)
   text=raw.get('text','').strip();confidence=raw.get('confidence',0)
   # Deliberately reject free dictation rather than forcing every question into a command.
   accepted=raw.get('grammar')=='commands' and isinstance(confidence,(float,int)) and text in PHRASES and confidence>=(.6 if PHRASES.get(text) in ('next','previous') else .8)
   return {'recognized':bool(accepted),'command':PHRASES[text] if accepted else None,'text':text if accepted else '', 'confidence':confidence,'tentative':bool(accepted and confidence<.8),'engine':'Windows zh-CN local grammar'}
  finally:self.gate.release()
