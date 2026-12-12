using System;
using System.IO;
using System.Text;
using UnityEngine;

public static class DianPaiWav {
 public static AudioClip Read(string path){using(var r=new BinaryReader(File.OpenRead(path))){if(new string(r.ReadChars(4))!="RIFF")throw new Exception("非WAV文件");r.ReadInt32();r.ReadChars(4);int channels=1,rate=24000,bits=16,format=1;byte[] pcm=null;while(r.BaseStream.Position+8<=r.BaseStream.Length){string tag=new string(r.ReadChars(4));int length=r.ReadInt32();long end=r.BaseStream.Position+length;if(length<0||end>r.BaseStream.Length)throw new Exception("WAV数据损坏");if(tag=="fmt "){format=r.ReadInt16();channels=r.ReadInt16();rate=r.ReadInt32();r.ReadInt32();r.ReadInt16();bits=r.ReadInt16();}if(tag=="data")pcm=r.ReadBytes(length);r.BaseStream.Position=Math.Min(r.BaseStream.Length,end+(length%2));}if(pcm==null||format!=1||bits!=16||channels<1||channels>2)throw new Exception("需要16位PCM WAV");float[] data=new float[pcm.Length/2];for(int i=0;i<data.Length;i++)data[i]=BitConverter.ToInt16(pcm,i*2)/32768f;var clip=AudioClip.Create(Path.GetFileName(path),data.Length/channels,channels,rate,false);clip.SetData(data,0);return clip;}}
 public static BinaryWriter Create(string path,int samples,int rate=48000,int channels=1){var w=new BinaryWriter(File.Create(path));w.Write(Encoding.ASCII.GetBytes("RIFF"));w.Write(36+samples*channels*2);w.Write(Encoding.ASCII.GetBytes("WAVEfmt "));w.Write(16);w.Write((short)1);w.Write((short)channels);w.Write(rate);w.Write(rate*channels*2);w.Write((short)(channels*2));w.Write((short)16);w.Write(Encoding.ASCII.GetBytes("data"));w.Write(samples*channels*2);return w;}
 public static void Write(string path,float[] data,int rate,int channels=1){using(var w=Create(path,data.Length/channels,rate,channels))foreach(var v in data)w.Write((short)Mathf.RoundToInt(Mathf.Clamp(v,-1,1)*32767));}
}
