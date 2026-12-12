using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

public sealed class DianPaiExport:MonoBehaviour {
 public DianPaiSequencer engine;public bool Busy{get;private set;}public string LastFolder{get;private set;}="";
 public string ExportRoot=>Path.Combine(Application.persistentDataPath,"Exports");
 sealed class Sample{public float[] data;public int rate,channels,frames;}
 sealed class Hit{public long start,end;public int track;}
 public void Begin(){if(Busy){engine.Say("正在导出，请稍候");return;}var snapshot=JsonUtility.FromJson<DianPaiSong>(JsonUtility.ToJson(engine.Song));StartCoroutine(Export(snapshot));}
 IEnumerator Export(DianPaiSong song){
  Busy=true;engine.Say("开始导出快照，音乐文件不包含节拍器和操作播报");string folder=Path.Combine(ExportRoot,DateTime.Now.ToString("yyyyMMdd-HHmmss-fff")+"-"+Guid.NewGuid().ToString("N").Substring(0,6));
  IEnumerator worker=null;Exception failure=null;
  try{Directory.CreateDirectory(folder);File.WriteAllText(Path.Combine(folder,"作品.json"),JsonUtility.ToJson(song,true));worker=Render(song,engine.drums,Path.Combine(folder,"鼓点.wav.part"));}catch(Exception e){failure=e;}
  if(worker!=null)while(true){bool next=false;try{next=worker.MoveNext();}catch(Exception e){failure=e;}if(failure!=null||!next)break;yield return worker.Current;}
  (worker as IDisposable)?.Dispose();
  if(failure==null){try{File.Move(Path.Combine(folder,"鼓点.wav.part"),Path.Combine(folder,"鼓点.wav"));File.WriteAllText(Path.Combine(folder,"说明.txt"),"音频为当前模式的一次完整播放，含鼓音余尾，不含节拍器、语音或教程伴奏。JSON为整首作品快照。导出期间后续编辑不改变此快照。\n");LastFolder=folder;engine.Say("导出完成。已生成鼓点WAV和可编辑作品JSON");}catch(Exception e){failure=e;}}
  if(failure!=null){Debug.LogException(failure);engine.Say("导出失败："+failure.Message+"。不完整文件保留在导出目录中");}Busy=false;
 }
 public static IEnumerator Render(DianPaiSong song,AudioClip[] clips,string path){
  DianPaiSequencer.Validate(song);const int rate=48000;int active=16/song.numerator*song.numerator;double duration=60.0/song.bpm*4/song.denominator;
  var samples=new Sample[4];for(int r=0;r<4;r++){if(!clips[r])throw new Exception("缺少第"+(r+1)+"轨音源");var c=clips[r];var data=new float[c.samples*c.channels];if(!c.GetData(data,0))throw new Exception("音源不能读取PCM");samples[r]=new Sample{data=data,rate=c.frequency,channels=c.channels,frames=c.samples};}
  int count=song.chain?song.songLength:1;var hits=new List<Hit>();var closes=new List<long>();
  for(int p=0;p<count;p++){int segment=song.chain?p:song.selected;for(int s=0;s<active;s++){long start=(long)Math.Round((p*active+s)*duration*rate);bool closed=song.cells[segment*64+16+s];if(closed)closes.Add(start);for(int r=0;r<4;r++)if(song.cells[segment*64+r*16+s]&&!(r==0&&closed))hits.Add(new Hit{start=start,end=start+(long)Math.Ceiling((double)samples[r].frames/samples[r].rate*rate),track=r});}}
  foreach(var h in hits)if(h.track==0)foreach(long close in closes)if(close>h.start&&close<h.end){h.end=close;break;}
  long total=(long)Math.Ceiling(count*active*duration*rate);foreach(var h in hits)total=Math.Max(total,h.end);if(total>int.MaxValue)throw new Exception("导出作品过长");
  using(var writer=DianPaiWav.Create(path,(int)total,rate)){
   int blocks=0;foreach(long ignored in new long[]{0}){for(long pos=0;pos<total;pos+=2048){int length=(int)Math.Min(2048,total-pos);var mix=new float[length];foreach(var hit in hits){long begin=Math.Max(pos,hit.start),end=Math.Min(pos+length,hit.end);if(begin>=end)continue;var sample=samples[hit.track];for(long frame=begin;frame<end;frame++){double source=(double)(frame-hit.start)*sample.rate/rate;int a=(int)source,b=Math.Min(sample.frames-1,a+1);if(a>=sample.frames)continue;float value=0;for(int ch=0;ch<sample.channels;ch++)value+=Mathf.Lerp(sample.data[a*sample.channels+ch],sample.data[b*sample.channels+ch],(float)(source-a));mix[(int)(frame-pos)]+=value/sample.channels*song.volume*.65f;}}
    foreach(float value in mix)writer.Write((short)Mathf.RoundToInt(Mathf.Clamp(value,-1,1)*32767));if(++blocks%64==0)yield return null;
   }}
  }
 }
}
