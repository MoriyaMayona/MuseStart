using System;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using UnityEditor;
using UnityEngine;

public static class DianPaiV2Checks {
 public static object Run(){
  var go=new GameObject("Temporary_V2_Checks");var e=go.AddComponent<DianPaiSequencer>();e.enabled=false;e.Song=new DianPaiSong();
  var speech=go.AddComponent<DianPaiSpeech>();speech.Init();speech.enabled=false;
  var lesson=go.AddComponent<DianPaiLessons>();lesson.engine=e;lesson.speech=speech;lesson.Init();lesson.enabled=false;
  int checks=0;string dir=Path.GetFullPath(Path.Combine(Application.dataPath,"../../tests/v2-export"));Directory.CreateDirectory(dir);
  try{
   int feedback=0; e.Feedback+=_=>feedback++; e.AdjustmentFeedback+=_=>feedback++;
   for(int r=0;r<4;r++)for(int t=0;t<16;t++){e.SetPhysicalStep(r,t,true);if(!e.PhysicalGet(r,t)||!e.Get(0,r,t))throw new Exception("矩阵数据未更新");e.SetPhysicalStep(r,t,false);}
   e.Song.numerator=3;e.SetPhysicalStep(0,15,true);e.SetPhysicalStep(0,15,false);e.Song.numerator=4;
   if(feedback!=0)throw new Exception("矩阵触发了语音反馈");checks++;
   lesson.Begin(0);lesson.StartPractice();if(!e.LastMessage.Contains("第1步"))throw new Exception("缺少逐步教学提示");checks++;
   feedback=0;e.SetPhysicalStep(0,0,true);if(feedback!=0)throw new Exception("跟练按键自动播报");checks++;lesson.Hint();if(!e.LastMessage.Contains("多按"))throw new Exception("未识别多按");checks++;
   e.SetPhysicalStep(0,0,false);for(int s=0;s<16;s++){e.SetPhysicalStep(1,s,true);if(s%4==1||s%4==3)e.SetPhysicalStep(2,s,true);if(s%4==0||s%4==2)e.SetPhysicalStep(3,s,true);}lesson.Hint();if(!e.LastMessage.Contains("全部正确"))throw new Exception("完成检查失败");checks++;
   var song=new DianPaiSong();song.bpm=240;song.cells[48]=true;string[] names={"open_hat","closed_hat","clap","kick"};var clips=names.Select(n=>AssetDatabase.LoadAssetAtPath<AudioClip>("Assets/DianPai/Audio/"+n+".wav")).ToArray();
   string a=Path.Combine(dir,"without-metronome.wav"),b=Path.Combine(dir,"with-metronome.wav");var render=DianPaiExport.Render(song,clips,a);while(render.MoveNext()){}(render as IDisposable)?.Dispose();song.metronome=true;render=DianPaiExport.Render(song,clips,b);while(render.MoveNext()){}(render as IDisposable)?.Dispose();
   if(!File.ReadAllBytes(a).SequenceEqual(File.ReadAllBytes(b)))throw new Exception("节拍器混入导出");checks++;
   var wav=DianPaiWav.Read(a);float[] data=new float[wav.samples];wav.GetData(data,0);float peak=data.Max(x=>Mathf.Abs(x));if(wav.frequency!=48000||wav.samples!=192000||peak<=0)throw new Exception("导出时长或数据错误");checks++;UnityEngine.Object.DestroyImmediate(wav);
   return new{result="PASS",checks=checks,teaching=true,extraKeyDetection=true,completion=true,exportIgnoresMetronome=true,exportFrames=192000,exportPeak=peak};
  }finally{UnityEngine.Object.DestroyImmediate(go);}
 }
}
