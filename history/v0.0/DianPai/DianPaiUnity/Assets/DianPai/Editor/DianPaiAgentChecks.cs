using System;
using System.Linq;
using UnityEngine;
using UnityEditor;

public static class DianPaiAgentChecks {
 public static DianPaiCourse Example()=>new DianPaiCourse{title="摇滚反拍入门",objective="编出底鼓强拍和拍手反拍",intro="本机四分音符网格的简化骨架，拍手代替军鼓",principle="底鼓在一三拍，拍手在二四拍，闭镲每拍",numerator=4,denominator=4,bpm=90,kick=new[]{1,3},clap=new[]{2,4},closedHat=new[]{1,2,3,4},openHat=new int[0]};
 public static object Run(){var g=new GameObject("Temporary_Agent_Checks");int checks=0;var e=g.AddComponent<DianPaiSequencer>();e.enabled=false;e.Song=new DianPaiSong();var speech=g.AddComponent<DianPaiSpeech>();speech.Init();speech.enabled=false;var ai=g.AddComponent<DianPaiAI>();ai.engine=e;ai.speaker=speech;var agent=g.AddComponent<DianPaiTeachingAgent>();agent.Persistence=false;agent.ai=ai;agent.engine=e;agent.speaker=speech;ai.agent=agent;agent.Init();
  try{
   DianPaiTeachingAgent.Validate(Example());checks++;
   var bad=Example();bad.openHat=new[]{1};bool rejected=false;try{DianPaiTeachingAgent.Validate(bad);}catch{rejected=true;}Check(rejected,"开闭镲冲突");checks++;
   agent.Accept(Example());bool[] target=(bool[])agent.Session.target.Clone();Check(target.Count(x=>x)==32,"四小节完整目标");checks++;
   agent.Advance();Check(agent.Session.phase==1&&agent.audio.Running,"完整示范工具");agent.Pause();Check(agent.audio.Paused,"试听可暂停");agent.audio.Stop();checks++;
   agent.Advance();Check(agent.Session.phase==2&&agent.audio.Running,"拆解鼓点工具");agent.audio.Stop();agent.Advance();Check(agent.Session.phase==4,"准备后进入跟练");checks++;
   int index=agent.Session.exercise,feedback=0;e.Feedback+=_=>feedback++;e.SetPhysicalStep(0,0,true);Check(feedback==0,"矩阵自动反馈");checks++;
   agent.Advance();Check(agent.Session.exercise==index&&e.LastMessage.Contains("多按"),"阻止错误推进");e.SetPhysicalStep(0,0,false);checks++;
   agent.Advance();Check(agent.Session.exercise==index&&e.LastMessage.Contains("漏按"),"识别漏按");checks++;
   foreach(int s in new[]{0,4,8,12})e.SetPhysicalStep(3,s,true);agent.Advance();Check(agent.Session.exercise==1,"组完成后推进且不换目标");checks++;
   e.SetPhysicalStep(3,0,false);agent.Advance();Check(agent.Session.exercise==1&&e.LastMessage.Contains("漏按"),"已完成任务回退检测");e.SetPhysicalStep(3,0,true);checks++;
   agent.Remember("为什么用拍手","因为本机没有军鼓，用拍手承担反拍");Check(agent.Session.exercise==1&&agent.Session.target.SequenceEqual(target),"答疑不重置目标");checks++;
   string serialized=agent.Serialize();agent.Restore(serialized);Check(agent.Session.exercise==1&&agent.Session.notes.Contains("拍手"),"恢复进度及上下文");checks++;
   e.Select(1);agent.Advance();Check(agent.Session.exercise==1&&e.LastMessage.Contains("切回"),"换乐段保留进度");e.Select(0);checks++;
   for(int r=0;r<4;r++)for(int s=0;s<16;s++)e.SetPhysicalStep(r,s,target[r*16+s]);agent.Advance();Check(agent.Session.phase==5&&agent.audio.Running,"整段核对并对比试听");agent.audio.Stop();checks++;
   agent.Advance();Check(agent.Session.phase==6&&!agent.Session.adapting,"改编邀请");agent.Advance();Check(agent.Session.adapting&&!agent.Session.target.SequenceEqual(target),"局部改编计划");checks++;
   for(int r=0;r<4;r++)for(int s=0;s<16;s++)e.SetPhysicalStep(r,s,agent.Session.target[r*16+s]);agent.Advance();Check(agent.Session.phase==7&&e.LastMessage.Contains("试试看"),"改编完成鼓励");checks++;
   var clips=new[]{"open_hat","closed_hat","clap","kick"}.Select(n=>AssetDatabase.LoadAssetAtPath<AudioClip>("Assets/DianPai/Audio/"+n+".wav")).ToArray();var clip=DianPaiTeachingAudio.Render(target,8,4,90,clips,true);float[] samples=new float[clip.samples];clip.GetData(samples,0);Check(samples.Any(x=>Math.Abs(x)>.001f)&&clip.samples==(int)Math.Round(8*60.0/90*24000)+12000,"非静音原创试听及拍值");UnityEngine.Object.DestroyImmediate(clip);checks++;
   var p68=Example();p68.numerator=6;p68.denominator=8;p68.kick=new[]{1,4};p68.clap=new[]{4};p68.closedHat=new[]{1,2,3,4,5,6};var t68=DianPaiTeachingAgent.Target(p68);Check(!Enumerable.Range(0,4).Any(r=>Enumerable.Range(12,4).Any(t=>t68[r*16+t])),"六八拍禁用尾部");checks++;
   agent.Accept(Example());agent.Advance();agent.audio.Stop();agent.Advance();agent.audio.Stop();e.SetPhysicalStep(3,0,true);agent.Advance();Check(agent.Session.phase==3&&e.Get(0,3,0),"有内容不能自动清空");checks++;
   int memory=e.Song.cells.Count(v=>v);e.Select(1);agent.ConfirmPrepare();Check(e.Song.cells.Count(v=>v)==memory&&e.LastMessage.Contains("切回"),"准备确认不能误清空其他乐段");e.Select(0);checks++;
   string dir=System.IO.Path.GetFullPath(System.IO.Path.Combine(Application.dataPath,"../../tests/agent-backup"));System.IO.Directory.CreateDirectory(dir);string blocker=System.IO.Path.Combine(dir,"not-a-directory.txt");System.IO.File.WriteAllText(blocker,"test");agent.BackupDirectory=System.IO.Path.Combine(blocker,"child");agent.ConfirmPrepare();Check(e.Get(0,3,0)&&e.LastMessage.Contains("备份失败"),"备份失败不清空");checks++;
   agent.BackupDirectory=dir;agent.ConfirmPrepare();Check(!e.Get(0,3,0)&&e.PhysicalGet(3,0)&&System.IO.Directory.GetFiles(dir,"教学前备份-*.json").Length>0,"显式确认先备份且不移动实体键");checks++;
   Check(!agent.RunTool("clear_song"),"拒绝未授权工具");checks++;
   return new{result="PASS",checks,coherentPlan=true,wrongKeyDetection=true,questionKeepsProgress=true,resume=true,comparison=true,variation=true,matrixSilent=true};
  }finally{UnityEngine.Object.DestroyImmediate(g);}
 }
 static void Check(bool value,string name){if(!value)throw new Exception("Agent检查失败："+name);}
}
