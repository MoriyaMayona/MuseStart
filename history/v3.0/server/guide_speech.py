"""Generate fixed product prompts with the Windows voice; no microphone or AI."""
import hashlib,json,os,subprocess,threading
from pathlib import Path
from studio_config import ServiceFault
SCRIPT=r'''
$ErrorActionPreference='Stop'
[Console]::InputEncoding=[System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Speech
$body=[Console]::In.ReadToEnd() | ConvertFrom-Json
$speaker=[System.Speech.Synthesis.SpeechSynthesizer]::new()
$stream=[System.IO.MemoryStream]::new()
try {
 $speaker.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::NotSet,[System.Speech.Synthesis.VoiceAge]::NotSet,0,[System.Globalization.CultureInfo]::GetCultureInfo('zh-CN'))
 $speaker.Volume=100
 $speaker.SetOutputToWaveStream($stream)
 $speaker.Speak([string]$body.text)
 $speaker.SetOutputToNull()
 $bytes=$stream.ToArray()
 [Console]::OpenStandardOutput().Write($bytes,0,$bytes.Length)
} finally { $speaker.Dispose();$stream.Dispose() }
'''
class GuideSpeech:
 def __init__(self,root):self.root=Path(root)/'fixed-speech';self.lock=threading.Lock()
 def render(self,body):
  text=body.get('text')
  if not isinstance(text,str) or not 1<=len(text)<=1200:raise ServiceFault('SPEECH_INPUT','固定播报文本长度无效。',400)
  if os.name!='nt':raise ServiceFault('SPEECH_UNAVAILABLE','当前系统没有本机语音服务，可使用浏览器语音或阅读提示。',503)
  key=hashlib.sha256(('zh-CN:1:'+text).encode()).hexdigest();path=self.root/(key+'.wav')
  with self.lock:
   if path.exists():return path.read_bytes()
   try:
    result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',SCRIPT],input=json.dumps({'text':text},ensure_ascii=False).encode('utf-8'),stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=20,creationflags=subprocess.CREATE_NO_WINDOW)
   except (OSError,subprocess.TimeoutExpired):raise ServiceFault('SPEECH_UNAVAILABLE','本机语音生成失败，请使用浏览器语音或阅读提示。',503)
   audio=result.stdout
   if result.returncode or not audio.startswith(b'RIFF') or len(audio)<44:raise ServiceFault('SPEECH_UNAVAILABLE','本机中文音色不可用，请使用浏览器语音或阅读提示。',503)
   self.root.mkdir(parents=True,exist_ok=True)
   if len(list(self.root.glob('*.wav')))>=500:
    min(self.root.glob('*.wav'),key=lambda p:p.stat().st_mtime).unlink()
   temporary=path.with_suffix('.tmp');temporary.write_bytes(audio);temporary.replace(path)
   return audio
