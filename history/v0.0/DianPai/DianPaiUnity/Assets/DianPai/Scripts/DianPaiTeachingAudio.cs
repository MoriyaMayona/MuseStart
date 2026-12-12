using System;
using System.Collections;
using UnityEngine;

// Original synthesized accompaniment plus licensed local drum samples; never changes the song.
public sealed class DianPaiTeachingAudio:MonoBehaviour {
 public DianPaiSequencer engine;public DianPaiSpeech speaker;
 AudioSource source;Coroutine routine;bool paused;string line="";bool resumeLine;
 public bool Running=>routine!=null;public bool Paused=>paused&&Running;
 public int Plays{get;private set;}
 public void Init(){source=gameObject.AddComponent<AudioSource>();source.playOnAwake=false;source.volume=.8f;}
 public static AudioClip Render(bool[] pattern,int count,int denominator,float bpm,AudioClip[] drums,bool music){
  const int rate=24000;double seconds=60.0/bpm*4/denominator;int body=(int)Math.Round(count*seconds*rate);float[] data=new float[body+rate/2];
  for(int r=0;r<4;r++){var clip=drums[r];if(!clip)continue;var samples=new float[clip.samples*clip.channels];clip.GetData(samples,0);for(int s=0;s<count;s++)if(pattern[r*16+s]&&!(r==0&&pattern[16+s])){int start=(int)Math.Round(s*seconds*rate);int length=(int)Math.Round(clip.length*rate);if(r==0)for(int next=s+1;next<count;next++)if(pattern[16+next]){length=Math.Min(length,(int)Math.Round((next-s)*seconds*rate));break;}for(int i=0;i<length&&start+i<data.Length;i++){int j=Math.Min(clip.samples-1,(int)((double)i*clip.frequency/rate));float sample=0;for(int ch=0;ch<clip.channels;ch++)sample+=samples[j*clip.channels+ch];data[start+i]+=sample/clip.channels*.65f;}}}
  if(music)for(int beat=0;beat<count;beat++){double hz=beat<count/2?110:130.8128;int start=(int)Math.Round(beat*seconds*rate);int duration=(int)(Math.Min(seconds*.8,.4)*rate);for(int i=0;i<duration&&start+i<data.Length;i++){double t=(double)i/rate;data[start+i]+=(float)((Math.Sin(2*Math.PI*hz*t)+.28*Math.Sin(2*Math.PI*hz*1.5*t))*.08*Math.Exp(-t*8));}}
  for(int i=0;i<data.Length;i++)data[i]=Mathf.Clamp(data[i],-.95f,.95f);var result=AudioClip.Create(music?"原创课程伴奏":"课程鼓点对比",data.Length,1,rate,false);result.SetData(data,0);return result;
 }
 public void Play(bool[] first,int count,int denominator,float bpm,bool music,string label,bool[] second=null){Stop();engine.Pause(false);routine=StartCoroutine(Present((bool[])first.Clone(),count,denominator,bpm,music,label,second==null?null:(bool[])second.Clone()));}
 IEnumerator Speak(string text){line=text;speaker.Speak(text,true);yield return null;while(speaker.Busy||paused)yield return null;line="";}
 IEnumerator Clip(bool[] cells,int count,int d,float bpm,bool music){source.clip=Render(cells,count,d,bpm,engine.drums,music);while(paused)yield return null;source.Play();Plays++;while(source.isPlaying||paused)yield return null;Destroy(source.clip);source.clip=null;}
 IEnumerator Present(bool[] cells,int count,int d,float bpm,bool music,string label,bool[] second){yield return Speak(label);yield return Clip(cells,count,d,bpm,music);if(second!=null){yield return Speak("接着听课程目标鼓点，对比刚才自己的版本。");yield return Clip(second,count,d,bpm,false);}routine=null;}
 public void Pause(){if(!Running)return;paused=true;if(source.isPlaying)source.Pause();if(line!="")resumeLine=true;}
 public void Resume(){if(!Paused)return;if(resumeLine&&line!="")speaker.Speak(line,true);resumeLine=false;paused=false;if(source.clip)source.UnPause();}
 public void Stop(){if(routine!=null)StopCoroutine(routine);routine=null;paused=resumeLine=false;line="";if(source){source.Stop();if(source.clip)Destroy(source.clip);source.clip=null;}}
 void OnDestroy(){Stop();}
}
