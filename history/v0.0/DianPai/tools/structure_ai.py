from pathlib import Path
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Scripts/DianPaiAI.cs');s=p.read_text(encoding='utf-8');s=s.replace('[Serializable] class Request {','[Serializable] class Format {public string type="json_object";}\n [Serializable] public class Turn {public string explanation;public int track=-1,step=-1;public bool pressed=true;}\n [Serializable] class Request {public Format response_format=new Format();');s=s.replace('readonly List<Message> history=', 'Turn goal;\n readonly List<Message> history=');s=s.replace('history.Clear();}', 'history.Clear();goal=null;}');s=s.replace('public void Ask(string text){Cancel();', '''public void Ask(string text){
  if(text.Contains("学习")||text.Contains("想学")||text.Contains("教我")){history.Clear();goal=null;}
  if(goal!=null&&(text.Contains("下一步")||text.Contains("检查")||text.Contains("按错")||text.Contains("按对"))){
   bool physical=engine.PhysicalGet(goal.track,goal.step-1),memory=engine.Get(engine.Song.selected,goal.track,goal.step-1);
   if(physical!=goal.pressed||memory!=goal.pressed){speaker.PauseForInput();engine.Say(ActionText(goal)+(physical==goal.pressed?"键帽已到位，但内存不同；请先反向按一次，再按回目标状态。":"完成后输入检查按键。"));return;}
  }
  Cancel();''');s=s.replace('messages=new List<Message>{new Message("system",Rules)}','messages=new List<Message>{new Message("system",Rules+JsonRules)}');s=s.replace('  reply=reply.Trim();if(reply.Length>150)', '''  Turn turn=null;try{turn=JsonUtility.FromJson<Turn>(reply);}catch{}
  if(turn==null||string.IsNullOrWhiteSpace(turn.explanation)||turn.track < -1||turn.track>3||(turn.track>=0&&(turn.step<1||turn.step>engine.ActiveSteps))){Status="DS回复格式无效";engine.Say("教程步骤格式不正确，请重试");yield break;}
  string raw=reply;goal=turn.track>=0?turn:null;
  reply=turn.explanation.Trim();if(reply.Length>60)reply=reply.Substring(0,60);if(goal!=null)reply+="。"+ActionText(goal)+"完成后输入检查按键。";
  reply=reply.Trim();if(reply.Length>150)''');s=s.replace('history.Add(new Message("assistant",reply))','history.Add(new Message("assistant",raw))');idx=s.index(' public string State()');s=s[:idx]+''' public const string JsonRules="输出json对象，格式严格为{\\"explanation\\":\\"只用一句简短音乐概念说明，不写具体按键操作，也不写与按键状态有关的结论\\",\\"track\\":3,\\"step\\":1,\\"pressed\\":true}。track为0到3，step为1到有效步数，pressed是目标下沉true或弹起false，一次只有一个目标键。纯知识问答或旋钮教学不安排矩阵动作时track=-1、step=-1。不能在explanation里另外安排矩阵动作。自锁键一次按压后保持下沉且鼓点开启，再次按压才弹起且关闭，绝不能说弹起后确认开启。若物理与内存均已等于目标不要重复安排同一个目标。尽量从现有内容开始，先提醒保存；不能把当前乐段已有内容当空白。";
 public static string ActionText(Turn t)=>"请将"+new[]{"开镲","闭镲","拍手","底鼓"}[t.track]+"行第"+t.step+"步设为"+(t.pressed?"按下并保持下沉。":"弹起。")+"每按一次切换一次状态。";
'''+s[idx:];p.write_text(s,encoding='utf-8')
