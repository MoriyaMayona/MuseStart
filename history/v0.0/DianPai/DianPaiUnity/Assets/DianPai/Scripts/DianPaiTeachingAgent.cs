using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEngine;

[Serializable] public class DianPaiCourse {
 public string title,objective,intro,principle;public int numerator=4,denominator=4;public float bpm=90;
 public int[] kick,clap,closedHat,openHat;
}
[Serializable] public class DianPaiTeachingSession {
 public int version=1,phase,exercise,pattern;public bool active=true,adapting;public DianPaiCourse plan;
 public string lastReply="",notes="";public bool[] target;
}
public sealed class DianPaiTeachingAgent:MonoBehaviour {
 public DianPaiAI ai;public DianPaiSequencer engine;public DianPaiSpeech speaker;public DianPaiTeachingAudio audio;
 public DianPaiTeachingSession Session{get;private set;}
 public bool Persistence=true;public string BackupDirectory;
 public bool Active=>Session!=null&&Session.active;
 public string Status=>Session==null?"教学Agent待命":(Active?"课程":"课程已暂停")+" · "+Session.plan.title+" · "+PhaseName;
 public string PhaseName=>Session==null?"未开始":Phases[Session.phase];
 public string Progress=>Session==null?"尚无课程 · 输入你想学习的风格":$"{Session.plan.title} · {Session.phase+1}/8 {PhaseName}"+(Session.phase==4||Session.phase==6&&Session.adapting?$" · 任务{Math.Min(Session.exercise+1,Exercises().Count)}/{Exercises().Count}":"");
 public string SessionPath=>Path.Combine(Application.persistentDataPath,"Teaching","agent-session-v1.json");
 static readonly string[] Phases={"认识目标","听完整示范","拆解鼓点","准备练习","分层跟练","对比回顾","尝试改编","课程完成"};
 static readonly string[] Names={"开镲","闭镲","拍手","底鼓"};
 public event Action Updated;
 sealed class Exercise {public int row;public int[] steps;public bool pressed=true;}
 public void Init(){audio=gameObject.AddComponent<DianPaiTeachingAudio>();audio.engine=engine;audio.speaker=speaker;audio.Init();if(Persistence&&File.Exists(SessionPath))try{Restore(File.ReadAllText(SessionPath));}catch{Debug.LogWarning("教学进度未载入：文件无效，作品数据不受影响");}}
 public static void Validate(DianPaiCourse p){
  if(p==null||string.IsNullOrWhiteSpace(p.title)||p.title.Length>80||string.IsNullOrWhiteSpace(p.objective)||p.objective.Length>160||string.IsNullOrWhiteSpace(p.intro)||p.intro.Length>240||string.IsNullOrWhiteSpace(p.principle)||p.principle.Length>240||Array.IndexOf(new[]{2,3,4,6},p.numerator)<0||Array.IndexOf(new[]{4,8},p.denominator)<0||float.IsNaN(p.bpm)||p.bpm<60||p.bpm>140)throw new ArgumentException("课程字段无效");
  foreach(var a in new[]{p.kick,p.clap,p.closedHat,p.openHat})if(a==null||a.Any(v=>v<1||v>p.numerator)||a.Distinct().Count()!=a.Length)throw new ArgumentException("课程拍位无效");
  if(p.kick.Length==0||p.closedHat.Intersect(p.openHat).Any())throw new ArgumentException("底鼓为空或开闭镲冲突");
 }
 public static bool[] Target(DianPaiCourse p){Validate(p);var cells=new bool[64];int[][] rows={p.openHat,p.closedHat,p.clap,p.kick};int active=16/p.numerator*p.numerator;for(int r=0;r<4;r++)for(int s=0;s<active;s++)cells[r*16+s]=Array.IndexOf(rows[r],s%p.numerator+1)>=0;return cells;}
 public string Serialize()=>Session==null?"":JsonUtility.ToJson(Session,true);
 public void Restore(string json){var s=JsonUtility.FromJson<DianPaiTeachingSession>(json);if(s==null||s.version!=1||s.phase<0||s.phase>7||s.exercise<0||s.exercise>64||s.pattern<0||s.pattern>=DianPaiSequencer.Capacity||s.target==null||s.target.Length!=64)throw new ArgumentException("课程进度无效");Validate(s.plan);if(!s.adapting&&!s.target.SequenceEqual(Target(s.plan)))throw new ArgumentException("目标与课程不一致");for(int r=0;r<4;r++)for(int c=16/s.plan.numerator*s.plan.numerator;c<16;c++)if(s.target[r*16+c])throw new ArgumentException("禁用步存在教学目标");Session=s;Updated?.Invoke();}
 void Save(){if(Persistence&&Session!=null)try{Directory.CreateDirectory(Path.GetDirectoryName(SessionPath));string temp=SessionPath+".tmp";File.WriteAllText(temp,Serialize());File.Copy(temp,SessionPath,true);File.Delete(temp);}catch{Debug.LogWarning("教学进度写入失败，当前课程仍保留在内存");}Updated?.Invoke();}
 void Say(string text){if(Session!=null){Session.lastReply=text;Save();}ai.Reply(text);}
 public void Accept(DianPaiCourse plan){Validate(plan);audio.Stop();speaker.StopTutorial();engine.Pause(false);Session=new DianPaiTeachingSession{plan=plan,pattern=engine.Song.selected,target=Target(plan)};Say("这节课学习"+plan.title+"。目标是"+plan.objective.TrimEnd('。','！')+"。我们依次听示范、拆解、跟练、对比，最后做一个小改编。每次只做一项。说下一步开始听。");}
 public void Pause(){audio?.Pause();}
 public void Suspend(){if(Session!=null){Session.active=false;Save();}}
 public void Remember(string question,string answer){if(Session==null)return;Session.notes+="\n问："+question+" 答："+answer;if(Session.notes.Length>1400)Session.notes=Session.notes.Substring(Session.notes.Length-1400);Save();}
 public string Context()=>Session==null?"尚未开始课程":JsonUtility.ToJson(Session.plan)+"\n进度："+Progress+"\n当前任务："+CurrentTask()+"\n此前问答："+Session.notes;
 bool NewTopic(string s)=>s.Contains("重新学习")||s.Contains("换个风格")||s.Contains("我想学")||s.Contains("我要学")||s.StartsWith("学习")||s.Contains("教我")||s.StartsWith("开始一节");
 public bool RunTool(string tool){if(Session==null)return false;Session.active=true;switch(tool){case "check":audio.Stop();Advance();return true;case "repeat":Repeat();return true;case "preview_music":PlayDemo(true);return true;case "preview_drums":PlayDemo(false);return true;case "compare":Compare();return true;case "resume":Handle("继续学习");return true;case "pause":Pause();Say("课程已暂停，进度保留。说继续学习可以恢复。");return true;default:return false;}}
 public void Handle(string text){
  string s=text.Replace(" ","").Trim('。','！','？','!','?');
  if(s.Contains("课程进度")||s=="学到哪了"||s=="课程计划"){if(Session==null){Say("还没有课程，请告诉我想学习哪种节奏。");return;}Say(Progress+"。"+CurrentTask());return;}
  if(s.Contains("确认准备练习")){ConfirmPrepare();return;}
  if(s=="继续学习"||s=="继续教程"||s=="恢复课程"||s=="继续"){
   if(Session==null){Say("还没有课程，请说我想学摇滚。");return;}Session.active=true;if(audio.Paused){audio.Resume();Save();return;}Repeat();return;
  }
  if(NewTopic(s)){audio.Stop();ai.Plan(s);return;}
  if(Session==null){ai.Explain(s);return;}
  Session.active=true;
  if(s.Contains("重听")||s.Contains("听示范")||s.Contains("重新试听")){PlayDemo(s.Contains("鼓点")?false:true);return;}
  if(s.Contains("对比试听")){Compare();return;}
  if(s=="重复这步"||s=="再说一遍"){Repeat();return;}
  if(s.Contains("下一步")||s.Contains("检查")||s.Contains("按错")||s.Contains("按对")||s.Contains("开始跟练")||s=="好了"||s=="完成了"||s=="我按好了"||s=="开始改编"||s=="开始吧"||s=="好的"||s=="好"||s=="继续吧"){
   if(audio.Running)audio.Stop();Advance();return;
  }
  if(s.Contains("先不改编")&&Session.phase==6){Finish();return;}
  if(s=="开始课程"){Repeat();return;}
  audio.Pause();ai.Explain(s);
 }
 public void Advance(){if(Session==null)return;Session.active=true;
  switch(Session.phase){
   case 0:Session.phase=1;Save();PlayDemo(true);break;
   case 1:Session.phase=2;Save();PlayDemo(false);break;
   case 2:Session.phase=3;Save();Prepare();break;
   case 3:Prepare();break;
   case 4:CheckPractice();break;
   case 5:Session.phase=6;Session.adapting=false;Save();Say("你已经感受到"+Session.plan.title+"的节奏了。现在试一个小改编：保留其他行，只改变一个拍位。说下一步开始，或者说先不改编。");break;
   case 6:if(!Session.adapting)StartVariation();else CheckPractice();break;
   case 7:Say("这节课已完成。你可以在这个节奏上自己改编，试试看吧。说听示范可以重听，或告诉我想学另一种风格。");break;
  }
 }
 int ActiveSteps=>16/Session.plan.numerator*Session.plan.numerator;
 bool ContextOK(){var p=Session.plan;if(engine.Song.selected!=Session.pattern){Say($"这节课绑定乐段{Session.pattern+1}，你现在在乐段{engine.Song.selected+1}。请切回原乐段，再说继续学习；进度不会重置。");return false;}if(engine.Song.numerator!=p.numerator||engine.Song.denominator!=p.denominator){Say($"课程使用{p.numerator}/{p.denominator}拍。请先用拍号旋钮恢复这个拍号，弹起调分子，下沉调分母，然后说检查按键。");return false;}return true;}
 bool AnyMemory(){for(int r=0;r<4;r++)for(int s=0;s<engine.ActiveSteps;s++)if(engine.Get(engine.Song.selected,r,s))return true;return false;}
 void Prepare(){Session.pattern=engine.Song.selected;Save();if(!ContextOK())return;
  if(AnyMemory()){Say("当前乐段有内容。请先保存并选择空乐段，或者说确认准备练习，我会备份当前作品后清空本乐段内存。实体按键仍需你手动复位。");return;}
  for(int r=0;r<4;r++){var steps=Enumerable.Range(0,16).Where(s=>engine.PhysicalGet(r,s)).Take(4).Select(s=>s+1).ToArray();if(steps.Length>0){Say("准备练习：请把"+Names[r]+"第"+string.Join("、",steps)+"步再按一次，使它们弹起。然后说检查按键。");return;}}
  Session.phase=4;Session.exercise=0;Session.adapting=false;Save();Say("准备完成。我们先编底鼓，再加拍手和镲；每个任务最多四个键。"+CurrentTask());
 }
 public void ConfirmPrepare(){if(Session==null||Session.phase!=3){Say("当前不在练习准备阶段，不清空任何内容。说下一步按课程继续。");return;}if(!ContextOK())return;
  try{if(AnyMemory()){string dir=BackupDirectory??Path.Combine(Application.persistentDataPath,"SavedWorks");Directory.CreateDirectory(dir);File.WriteAllText(Path.Combine(dir,"教学前备份-"+DateTime.Now.ToString("yyyyMMdd-HHmmss-fff")+".json"),JsonUtility.ToJson(engine.Song,true));engine.ClearCurrent();speaker.PauseForInput();}Prepare();}catch{Say("备份失败，未继续清空。请先手动保存作品。");}}
 List<Exercise> Exercises(){var result=new List<Exercise>();if(Session==null)return result;int[] order={3,2,1,0};if(Session.adapting){var original=Target(Session.plan);foreach(bool pressed in new[]{false,true})for(int r=0;r<4;r++){var steps=Enumerable.Range(0,ActiveSteps).Where(s=>original[r*16+s]!=Session.target[r*16+s]&&Session.target[r*16+s]==pressed).Select(s=>s+1).ToArray();for(int at=0;at<steps.Length;at+=4)result.Add(new Exercise{row=r,pressed=pressed,steps=steps.Skip(at).Take(4).ToArray()});}}
  else foreach(int r in order)for(int beat=0;beat<Session.plan.numerator;beat++){var steps=Enumerable.Range(0,ActiveSteps).Where(s=>s%Session.plan.numerator==beat&&Session.target[r*16+s]).Select(s=>s+1).ToArray();for(int at=0;at<steps.Length;at+=4)result.Add(new Exercise{row=r,steps=steps.Skip(at).Take(4).ToArray()});}return result;}
 string Task(Exercise x)=>"请把"+Names[x.row]+"第"+string.Join("、",x.steps)+"步设为"+(x.pressed?"下沉开启":"弹起关闭")+"，每按一次切换状态。完成后说检查按键。";
 public string CurrentTask(){if(Session==null)return "告诉我想学什么节奏";if(Session.phase==4||Session.phase==6&&Session.adapting){var list=Exercises();return Session.exercise<list.Count?Task(list[Session.exercise]):"检查整段是否完成";}switch(Session.phase){case 0:return "说下一步听原创示范";case 1:return "听完后说下一步拆解鼓点";case 2:return "听完后说下一步准备练习";case 3:return "选择空乐段并手动复位；再说检查按键";case 5:return "可说对比试听，或下一步尝试改编";case 6:return "说下一步开始改编，或先不改编";default:return "可以自行改编或开始新课程";}}
 bool At(int r,int s,bool desired)=>engine.PhysicalGet(r,s)==desired&&(s>=engine.ActiveSteps||engine.Get(engine.Song.selected,r,s)==desired);
 void Fix(int r,int s,bool desired){bool physical=engine.PhysicalGet(r,s);Say(physical==desired?Names[r]+"第"+(s+1)+"步键帽已到位，但内存不同。请反向按一次，再按回"+(desired?"下沉":"弹起")+"，然后说检查按键。":"检查发现"+Names[r]+"第"+(s+1)+"步"+(desired?"漏按，请按下保持下沉":"多按，请再按一次使它弹起")+"。改好后说检查按键。");}
 void CheckPractice(){if(!ContextOK())return;var list=Exercises();
  // Reject extra notes anywhere, and recheck earlier tasks so regressions cannot be called correct.
  for(int r=0;r<4;r++)for(int s=0;s<16;s++)if(!Session.target[r*16+s]&&!At(r,s,false)){Fix(r,s,false);return;}
  int through=Math.Min(Session.exercise,list.Count-1);for(int i=0;i<=through;i++)foreach(int step in list[i].steps)if(!At(list[i].row,step-1,list[i].pressed)){Fix(list[i].row,step-1,list[i].pressed);return;}
  Session.exercise=Math.Min(Session.exercise+1,list.Count);while(Session.exercise<list.Count&&list[Session.exercise].steps.All(step=>At(list[Session.exercise].row,step-1,list[Session.exercise].pressed)))Session.exercise++;
  if(Session.exercise<list.Count){Save();Say("这组已核对，继续同一节课。"+CurrentTask());return;}
  for(int r=0;r<4;r++)for(int s=0;s<16;s++)if(!At(r,s,Session.target[r*16+s])){Fix(r,s,Session.target[r*16+s]);return;}
  if(Session.adapting){Finish();return;}Session.phase=5;Save();Say("整段已核对正确。先听你编的鼓点，再听课程目标作比较。听完说下一步，我们做小改编。");Compare();
 }
 void StartVariation(){if(!ContextOK())return;var original=Target(Session.plan);Session.target=(bool[])original.Clone();bool changed=false;foreach(int r in new[]{2,0,1,3}){for(int s=0;s<Session.plan.numerator&&!changed;s++){int next=(s+1)%Session.plan.numerator;if(original[r*16+s]&&!original[r*16+next]&&!(r==0&&original[16+next])&&!(r==1&&original[next])){for(int bar=0;bar<ActiveSteps;bar+=Session.plan.numerator){Session.target[r*16+bar+s]=false;Session.target[r*16+bar+next]=true;}changed=true;}}if(changed)break;}
  if(!changed){Session.target[48]=!Session.target[48];}Session.adapting=true;Session.exercise=0;Save();Say("现在只移动一种音色的一个拍位，其他鼓点保持原样。"+CurrentTask());}
 void Finish(){Session.phase=7;Save();Say("你已经感受到"+Session.plan.title+(Session.adapting?"，也完成了自己的变化。":"。")+"现在可以在这个基础上做更多改编，自己试试看吧。想重听可以说听示范。");}
 bool[] Live(){var cells=new bool[64];for(int r=0;r<4;r++)for(int s=0;s<engine.ActiveSteps;s++)cells[r*16+s]=engine.Get(engine.Song.selected,r,s);return cells;}
 public void PlayDemo(bool music){if(Session==null)return;var p=Session.plan;bool[] original=Target(p);string label=music?"先听这段原创伴奏示范，速度"+p.bpm+"。"+p.intro:"我们拆开来听。"+p.principle+"。接着只听鼓点。";Say(label+"听完说下一步。");speaker.PauseForInput();audio.Play(original,Math.Min(ActiveSteps,p.numerator*2),p.denominator,p.bpm,music,label+"听完说下一步。");}
 public void Compare(){if(Session==null||!ContextOK())return;var p=Session.plan;audio.Play(Live(),ActiveSteps,p.denominator,engine.Song.bpm,false,"先听你当前乐段的鼓点，速度"+engine.Song.bpm+"。",Session.target);}
 void Repeat(){Save();if(Session.phase==4||Session.phase==6&&Session.adapting){if(!ContextOK())return;Say(Progress+"。"+CurrentTask());}else Say(Progress+"。"+CurrentTask());}
}
