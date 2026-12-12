using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using UnityEngine;

// Audio is played by Unity, so a PTT interrupt can stop it within one frame.
public sealed class DianPaiSpeech:MonoBehaviour {
 public bool Enabled=true;public bool TutorialPaused{get;private set;}public int TutorialIndex{get;private set;}
 public string Status{get;private set;}="语音准备中";public string Caption{get;private set;}="";
 public bool HasActivity=>current!=""||process!=null||voice!=null&&voice.isPlaying;
 public bool Busy=>HasActivity||queue.Count>0||tutorial!=null&&!TutorialPaused;
 public int StartedUtterances{get;private set;}
 public float TutorialSeconds=>isTutorial&&voice&&started?voice.time:tutorialPosition;
 public event Action<string> CaptionChanged;
 AudioSource voice;System.Diagnostics.Process process;string wav,current="",cache;
 readonly Queue<string> queue=new Queue<string>();string adjustment="";float adjustmentAt;bool started,isTutorial;
 string[] tutorial;float tutorialPosition,resumePosition;
 public void Init(){voice=gameObject.AddComponent<AudioSource>();voice.playOnAwake=false;voice.volume=.85f;cache=Path.Combine(Application.persistentDataPath,"SpeechCache");Directory.CreateDirectory(cache);Status="中文语音就绪";}
 void Show(string text){Caption=text;CaptionChanged?.Invoke(text);}
 public void Speak(string text,bool required=false){if(!Enabled&&!required)return;queue.Enqueue(text);}
 public void Adjustment(string text){if(!Enabled)return;adjustment=text;adjustmentAt=Time.unscaledTime+.65f;}
 public void SetEnabled(bool value){Enabled=value;adjustment="";queue.Clear();if(!value&&!isTutorial)StopCurrent();Speak(value?"操作播报已开启":"操作播报已关闭",true);}
 public void BeginTutorial(string[] lines){StopCurrent();queue.Clear();tutorial=lines;TutorialIndex=0;TutorialPaused=false;tutorialPosition=resumePosition=0;isTutorial=false;}
 public void PauseForInput(){
  if(isTutorial){tutorialPosition=voice&&started?voice.time:0;TutorialPaused=true;}
  else if(tutorial!=null&&TutorialIndex<tutorial.Length)TutorialPaused=true;
  StopCurrent();queue.Clear();adjustment="";Status="播报已暂停，优先接收输入";
 }
 public void ResumeTutorial(){if(tutorial==null){Speak("没有暂停的教程，请说介绍键盘",true);return;}StopCurrent();queue.Clear();TutorialPaused=false;resumePosition=tutorialPosition;Status="继续教程";}
 public void StopTutorial(){StopCurrent();tutorial=null;TutorialPaused=false;queue.Clear();}
 void StopCurrent(){if(voice){voice.Stop();if(voice.clip)Destroy(voice.clip);voice.clip=null;}if(process!=null){try{if(!process.HasExited)process.Kill();}catch{}process.Dispose();process=null;}current="";started=false;isTutorial=false;}
 void StartText(string text,bool tutorialLine){current=text;isTutorial=tutorialLine;started=false;StartedUtterances++;Show(text);string hash;using(var sha=SHA256.Create())hash=BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(text))).Replace("-","");wav=Path.Combine(cache,hash+".wav");
  if(File.Exists(wav)){PlayFile();return;}
  #if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
  try{string input=Path.Combine(cache,hash+".txt");File.WriteAllText(input,text,new UTF8Encoding(false));string helper=Path.Combine(Application.streamingAssetsPath,"DianPai/tts.ps1");string args="-NoProfile -NonInteractive -ExecutionPolicy Bypass -File \""+helper+"\" -InputFile \""+input+"\" -OutputFile \""+wav+"\"";process=System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo("powershell.exe",args){UseShellExecute=false,CreateNoWindow=true});Status="生成中文播报";}catch(Exception e){Fail(e.Message);}
  #else
  Fail("本版语音输出仅支持Windows");
  #endif
 }
 void PlayFile(){try{voice.clip=DianPaiWav.Read(wav);voice.time=Mathf.Min(resumePosition,Mathf.Max(0,voice.clip.length-.02f));resumePosition=0;voice.Play();started=true;Status="正在播报";}catch(Exception e){Fail(e.Message);}}
 void Fail(string message){Status="语音不可用："+message;Debug.LogWarning(Status);Show(Status);current="";started=false;isTutorial=false;if(tutorial!=null)TutorialPaused=true;}
 void Update(){if(!voice)return;
  if(process!=null&&process.HasExited){int exit=process.ExitCode;process.Dispose();process=null;if(exit==0&&File.Exists(wav))PlayFile();else Fail(File.Exists(wav+".error")?File.ReadAllText(wav+".error"):"无法调用Windows中文语音");}
  if(current!=""){if(started&&!voice.isPlaying){bool finishedTutorial=isTutorial;StopCurrent();if(finishedTutorial){TutorialIndex++;tutorialPosition=0;if(tutorial!=null&&TutorialIndex>=tutorial.Length){tutorial=null;TutorialPaused=false;Status="教程结束";}}}else return;}
  if(adjustment!=""&&Time.unscaledTime>=adjustmentAt){queue.Enqueue(adjustment);adjustment="";}
  if(queue.Count>0){StartText(queue.Dequeue(),false);return;}
  if(tutorial!=null&&!TutorialPaused&&TutorialIndex<tutorial.Length)StartText(tutorial[TutorialIndex],true);
 }
 void OnDestroy(){StopCurrent();}
}
