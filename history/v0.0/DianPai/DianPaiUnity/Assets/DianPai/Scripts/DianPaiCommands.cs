using System;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using UnityEngine;

public sealed class DianPaiCommands:MonoBehaviour {
 public DianPaiAI ai;public DianPaiSequencer engine;public DianPaiSpeech speaker;public DianPaiRecognition recognition;public DianPaiExport exporter;public DianPaiLessons lessons;
 public bool speech{get=>speaker&&speaker.Enabled;set{if(speaker)speaker.SetEnabled(value);}}
 public string LastTranscript{get;private set;}="";public bool FirstTutorialOffered{get;private set;}
 int confirmPattern=-1;bool tutorialOnRelease;string pendingOpen;
 public void QueueSpeech(string s){speaker.Speak(s);}
 public void Init(){recognition.Result+=r=>{LastTranscript=r.text??"";if(!r.ok){speaker.Speak(r.error??"识别失败，请输入文字",true);return;}if(r.confidence<.45f){speaker.Speak("没有听清，请重试或检查下方识别文本",true);return;}Execute(r.text);};}
 public void Welcome(){speaker.Speak("你好，欢迎使用点拍。想了解键盘布局和操作方法，请按一下最左侧的说话键，收听功能说明与按键操作教程。",true);}
 public void TalkDown(){if(ai)ai.Cancel();lessons.PauseForInput();speaker.PauseForInput();engine.Pause(false);if(!FirstTutorialOffered){FirstTutorialOffered=true;tutorialOnRelease=true;return;}recognition.Begin();}
 public void TalkUp(){if(tutorialOnRelease){tutorialOnRelease=false;StartTutorial();return;}recognition.End();}
 public void CancelInput(){tutorialOnRelease=false;recognition.Cancel();}
 public void StartTutorial(){if(ai)ai.EndLesson();FirstTutorialOffered=true;lessons.Stop();engine.Pause(false);speaker.BeginTutorial(new[]{
  "欢迎来到点拍操作教程。最左侧贯穿面板的竖直长键是说话键。教程播报时按住它，会立即暂停播报并收音，松开后识别指令。你可以说继续教程，恢复刚才的进度。",
  "上方从左到右，先是操作播报自锁开关，下沉时开启，弹起时关闭。接着是节拍器开关，播放时提供带小节重音的提示，不进入最终导出的音乐。",
  "然后是两只推拉旋钮。拍号旋钮弹起时，旋转调整拍号分子，也就是每小节包含的单位数量；按下后旋转调整分母，也就是音符单位。音量速度旋钮弹起时调音量，按下后调每分钟速度。两个参数分别保存，切换档位不会让另一个参数跳变。旋转停止后才播报最终值。",
  "右上角的两枚按键依次为保存和导出。保存会留下可恢复的完整作品快照。导出会生成可编辑的作品文件和鼓点音乐文件，不包含节拍器、操作播报或教学伴奏。",
  "中间一排左侧依次是播放、暂停、从头播放、循环串联切换。右侧是上一组、六枚互锁乐段键和下一组，翻页每次跨六个乐段，翻页本身不切换当前乐段。",
  "下方四行十六列是鼓点键，从上到下依次为开镲、闭镲、拍手和底鼓。每行最左边较宽的青色键只试听，不添加鼓点。这六十四枚鼓点键操作时不自动播报；跟练时可说下一步或检查按键获得提示。浅灰键下沉表示物理按键开启，弹起表示关闭。软件清空、换段或载入作品不能自动移动机械按键，你可以问怎么复位，按提示手动对齐内存。",
  "每格对应拍号分母指定的音符单位。四四拍时每步是四分音符，十六步是四小节。三四拍只使用十五步，六八拍使用十二步，禁用尾步不等待也不发声。本版没有时间细分和撤销按键。",
  "你可以说试听底鼓、把速度调到每分钟九十拍、切换到第八个乐段、当前状态、怎么复位、保存作品或导出作品。清空会先确认目标，并提醒你手动复位。",
  "还可以说学习摇滚或学习电子舞曲。系统会先播放原创片段，讲解鼓点，再分别播放完整片段和内部鼓点。说开始跟练后，我会逐步提示需要按哪些键，检查漏按和多按。这些是适合当前网格的入门骨架，不代表该风格所有复杂节奏。",
  "功能介绍完毕。再次按住最左侧说话键输入指令，松开结束。你也可以使用下方文字框。现在试着试听、按格编鼓并播放，做出属于你自己的节奏吧。"
 });}
 public void SaveExplicit(){if(!engine.Save())return;try{string dir=Path.Combine(Application.persistentDataPath,"SavedWorks");Directory.CreateDirectory(dir);string path=Path.Combine(dir,"作品-"+DateTime.Now.ToString("yyyyMMdd-HHmmss-fff")+".json");File.WriteAllText(path,JsonUtility.ToJson(engine.Song,true));engine.Say("作品已保存，完整乐段和设置已写入快照");}catch(Exception e){engine.Say("保存快照失败："+e.Message);}}
 int Number(string s){if(int.TryParse(s,out int n))return n;int total=0,digit=0;string symbols="零一二三四五六七八九";foreach(char c in s){if(c=='两'){digit=2;continue;}int k=symbols.IndexOf(c);if(k>=0){digit=k;continue;}if(c=='十'||c=='百'){total+=(digit==0?1:digit)*(c=='十'?10:100);digit=0;}}return total+digit;}
 public void Execute(string text){string s=text.Replace(" ","").Trim('。','！','!','？','?');if(s=="")return;if(ai)ai.Cancel();speaker.PauseForInput();
  if(s=="取消"){if(ai)ai.EndLesson();confirmPattern=-1;pendingOpen=null;engine.Say("已取消");return;}
  if(s=="确认清空"){if(confirmPattern==engine.Song.selected){engine.ClearCurrent();confirmPattern=-1;}else engine.Say("请先指定要清空的当前乐段");return;}
  if(s=="确认打开最近保存"){if(pendingOpen==null){engine.Say("请先说打开最近保存");return;}try{var song=JsonUtility.FromJson<DianPaiSong>(File.ReadAllText(pendingOpen));DianPaiSequencer.Validate(song);engine.Pause(false);engine.Song=song;engine.Select(song.selected);engine.Say("作品已载入内存，请手动对齐按键，可以问怎么复位");pendingOpen=null;}catch(Exception e){engine.Say("打开失败："+e.Message);}return;}
  confirmPattern=-1;pendingOpen=null;
  if(s.Contains("停止课程")||s.Contains("暂停课程")){if(ai)ai.EndLesson();engine.Say("课程已暂停，进度保留。可说继续学习");return;}
  if(ai&&(s.Contains("学习")||s.Contains("教我")||s.Contains("想学")||s.StartsWith("问老师")||s.Contains("课程")||s.Contains("确认准备练习"))){lessons.Stop();ai.Ask(s);return;}
  if(ai&&ai.Active&&(s=="下一步"||s.Contains("开始跟练")||s.Contains("检查")||s.Contains("按错")||s.Contains("继续")||s.Contains("为什么")||s.Contains("没听懂")||s.Contains("再说")||s.Contains("按对")||s.Contains("听示范")||s.Contains("试听")||s.Contains("改编")||s=="好了"||s=="完成了"||s=="我按好了")){ai.Ask(s);return;}
  if(s.Contains("继续")){if(lessons.Paused)lessons.Resume();else speaker.ResumeTutorial();return;}
  if(s.Contains("介绍键盘")||s.Contains("操作教程")||s.Contains("功能说明")||s.Contains("重听教程")){StartTutorial();return;}
  if(s.Contains("暂停教程")){if(ai)ai.Cancel();lessons.PauseForInput();speaker.PauseForInput();return;}
  if(s.Contains("停止教程")){if(ai)ai.EndLesson();lessons.Stop();speaker.StopTutorial();engine.Say("教程已停止");return;}
  if(s.Contains("开始跟练")){lessons.StartPractice();return;}
  if(s.Contains("重新试听")&&lessons.HasLesson){lessons.Begin(s.Contains("电子")?1:0);return;}
  if(s.Contains("学习")&&(s.Contains("摇滚")||s.Contains("流行")||s.Contains("电子")||s.Contains("舞曲"))){lessons.Begin(s.Contains("电子")||s.Contains("舞曲")?1:0);return;}
  if((s.Contains("下一步")||s.Contains("按错")||s.Contains("检查"))&&lessons.HasLesson){lessons.Hint();return;}
  if(s.Contains("关闭播报")){speaker.SetEnabled(false);return;}if(s.Contains("开启播报")||s.Contains("打开播报")){speaker.SetEnabled(true);return;}
  if(s.Contains("导出")){exporter.Begin();return;}
  if(s.Contains("打开最近保存")){try{string dir=Path.Combine(Application.persistentDataPath,"SavedWorks");pendingOpen=Directory.GetFiles(dir,"*.json").OrderByDescending(x=>x).FirstOrDefault();engine.Say(pendingOpen==null?"还没有手动保存的作品":"打开会替换当前内存。请说确认打开最近保存，或取消");}catch{engine.Say("还没有手动保存的作品");}return;}
  if(s.Contains("保存")){SaveExplicit();return;}
  if(s.Contains("复位")||s.Contains("哪些按键")||s.Contains("按错")||s.Contains("按对")){engine.Say(engine.DescribeAlignment());return;}
  if(s.Contains("当前状态")||s.Contains("当前乐段")){if(!s.Contains("清空")){engine.Say($"当前乐段{engine.Song.selected+1}，拍号{engine.Song.numerator}/{engine.Song.denominator}，速度{engine.Song.bpm}，有{engine.MismatchCount}个按键位置与内存不同");return;}}
  if(s.Contains("独听")||s.Contains("只听")){engine.Say("请手动复位其他音色行的下沉按键，只保留目标音色行需要的鼓点，再按播放。复位会改变当前乐段，建议先保存。系统不会自动抬起按键");return;}
  if(s.Contains("清空")){confirmPattern=engine.Song.selected;engine.Say($"将清空乐段{confirmPattern+1}内存，不自动抬起按键。请说确认清空或取消");return;}
  var speed=Regex.Match(s,@"(?:速度|每分钟)[^0-9零一二三四五六七八九十百两]*([0-9零一二三四五六七八九十百两]+)");if(speed.Success){engine.SetTempo(Number(speed.Groups[1].Value));return;}
  var pattern=Regex.Match(s,@"第([0-9零一二三四五六七八九十两]+)(?:个)?乐段");if(pattern.Success){engine.Select(Number(pattern.Groups[1].Value)-1);return;}
  if(s.Contains("节拍器")){bool on=s.Contains("打开")||s.Contains("开启");bool off=s.Contains("关闭");if(on||off){if(engine.Song.metronome!=on)engine.ToggleMetronome();else engine.Say(on?"节拍器已开启":"节拍器已关闭");return;}}
  string[] names={"开镲","闭镲","拍手","底鼓"};for(int r=0;r<4;r++)if(s.Contains(names[r])){if(s.Contains("试听")){engine.Audition(r);return;}if(s.Contains("加入")||s.Contains("添加")){var numbers=Regex.Matches(s,@"(?:第|、|，)([0-9零一二三四五六七八九十两]+)");if(numbers.Count==0)break;foreach(Match m in numbers){int step=Number(m.Groups[1].Value)-1;if(step<0||step>=engine.ActiveSteps){engine.Say("包含禁用或越界步，未修改");return;}}foreach(Match m in numbers)engine.SetStep(r,Number(m.Groups[1].Value)-1,true);engine.Say("内存鼓点已修改，请手动对齐按键，可询问怎么复位");return;}}
  if(s=="播放"){engine.Play();return;}if(s=="暂停"){engine.Pause();return;}if(s=="从头播放"){engine.Restart();return;}
  if(ai){lessons.Stop();ai.Ask(s);}else engine.Say("本地指令未识别");
 }
}
