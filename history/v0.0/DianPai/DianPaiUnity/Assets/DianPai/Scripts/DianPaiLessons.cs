using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

public sealed class DianPaiLessons:MonoBehaviour {
 public DianPaiSequencer engine;public DianPaiSpeech speech;
 public bool Paused{get;private set;}public bool Presenting{get;private set;}public bool Practising{get;private set;}
 public string Status{get;private set;}="可说：学习摇滚、学习电子舞曲";
 public bool HasLesson=>target!=null;
 bool[] target;int kind;AudioSource demo;Coroutine routine;bool completed;string narration="",replay="";
 string Name=>kind==0?"流行摇滚反拍入门骨架":"电子舞曲四拍底鼓入门骨架";
 public void Init(){demo=gameObject.AddComponent<AudioSource>();demo.playOnAwake=false;demo.volume=.7f;}
 public void Begin(int lesson){Stop();kind=lesson;target=new bool[64];for(int s=0;s<16;s++){target[16+s]=true;if(s%4==1||s%4==3)target[32+s]=true;if(kind==1||s%4==0||s%4==2)target[48+s]=true;}engine.Pause(false);speech.StopTutorial();routine=StartCoroutine(Present());}
 IEnumerator Say(string line){narration=line;speech.Speak(line,true);yield return null;while(speech.Busy||Paused)yield return null;narration="";}
 IEnumerator Play(bool music){while(Paused)yield return null;demo.clip=MakeClip(music);demo.Play();float left=demo.clip.length;while(left>0){if(!Paused)left-=Time.unscaledDeltaTime;yield return null;}demo.Stop();Destroy(demo.clip);demo.clip=null;}
 IEnumerator Present(){Presenting=true;Status=Name;yield return Say("现在学习"+Name+"。这是适配四分音符网格的简化示例，不包含八分镲或切分。先听一段原创示范。");yield return Play(true);
  yield return Say(kind==0?"每小节第一、第三拍用底鼓，第二、第四拍用拍手形成反拍，闭镲每拍一次。本例用拍手代替军鼓，不代表所有摇滚歌曲都采用相同编法。":"底鼓每拍一次，拍手在第二、第四拍，闭镲每拍一次。这是四拍底鼓的入门骨架，真实电子舞曲还可以有更细的镲和变化。");
  yield return Say("再听一次完整示范。");yield return Play(true);yield return Say("现在去掉伴奏，只听里面的鼓点。");yield return Play(false);
  yield return Say("你可以说开始跟练。我会告诉你需要按下哪些键，并检查是否漏按或多按。由于按键不能自动升降，所有复位都需要你亲手完成。");Presenting=false;Status="示范结束，可说开始跟练或重新试听";routine=null;
 }
 AudioClip MakeClip(bool music){const int rate=24000;const float step=.6f;int body=(int)(8*step*rate);float[] data=new float[body+rate/2];
  for(int r=0;r<4;r++){var clip=engine.drums[r];if(!clip)continue;float[] sample=new float[clip.samples*clip.channels];clip.GetData(sample,0);for(int s=0;s<8;s++)if(target[r*16+s]){int start=(int)(s*step*rate);int max=(int)(clip.length*rate);for(int i=0;i<max&&start+i<data.Length;i++){int j=Mathf.Min(clip.samples-1,(int)((double)i*clip.frequency/rate));float value=0;for(int ch=0;ch<clip.channels;ch++)value+=sample[j*clip.channels+ch];data[start+i]+=value/clip.channels*.45f;}}}
  if(music)for(int beat=0;beat<8;beat++){float hz=beat<4?110:130.8128f;int start=(int)(beat*step*rate);for(int i=0;i<rate*.5f;i++){float t=(float)i/rate;data[start+i]+=(Mathf.Sin(2*Mathf.PI*hz*t)+.35f*Mathf.Sin(2*Mathf.PI*hz*1.5f*t))*.075f*Mathf.Exp(-t*7);}}
  for(int i=0;i<data.Length;i++)data[i]=Mathf.Clamp(data[i],-.95f,.95f);var result=AudioClip.Create("原创教学示范",data.Length,1,rate,false);result.SetData(data,0);return result;
 }
 public void StartPractice(){if(target==null){engine.Say("请先说学习摇滚或学习电子舞曲");return;}if(engine.Song.numerator!=4||engine.Song.denominator!=4){engine.Say("请先用拍号旋钮设为四四拍，再说开始跟练");return;}if(routine!=null)StopCoroutine(routine);routine=null;demo.Stop();speech.PauseForInput();Presenting=false;Paused=false;Practising=true;completed=false;Status="跟练："+Name;Hint();}
 public void Hint(){if(target==null){engine.Say("请先选择一项节奏学习");return;}string[] names={"开镲","闭镲","拍手","底鼓"};
  for(int r=0;r<4;r++)for(int s=0;s<16;s++)if(engine.PhysicalGet(r,s)&&!target[r*16+s]){engine.Say($"{names[r]}第{s+1}步多按了，请再按一次使它弹起");return;}
  for(int r=0;r<4;r++)for(int s=0;s<16;s++)if(target[r*16+s]&&!engine.PhysicalGet(r,s)){engine.Say($"下一步，请按下{names[r]}第{s+1}步并保持下沉");return;}
  for(int r=0;r<4;r++)for(int s=0;s<16;s++)if(engine.Get(engine.Song.selected,r,s)!=target[r*16+s]){engine.Say($"{names[r]}第{s+1}步的键帽与目标一致，但内存不同。请弹起再按下，使按键和内存对齐");return;}
  if(!completed){completed=true;Practising=false;Status="跟练完成，可自行改编";engine.Say("全部正确。你已经感受到"+Name+"的节奏了。现在可以移动一个鼓点，或者换一种音色，在这个基础上做出自己的改编，试试看吧。");}else engine.Say("这段节奏已经复刻正确，你可以自由改编");
 }
 public void PauseForInput(){if(!Presenting)return;Paused=true;if(demo.isPlaying)demo.Pause();else if(narration!="")replay=narration;Status="教学已暂停";}
 public void Resume(){if(!Paused){engine.Say("没有暂停的教学示范");return;}if(replay!=""){speech.Speak(replay,true);replay="";}if(demo.clip)demo.UnPause();Paused=false;Status=Name;}
 public void Stop(){if(routine!=null)StopCoroutine(routine);routine=null;if(demo){demo.Stop();if(demo.clip)Destroy(demo.clip);demo.clip=null;}Presenting=Practising=Paused=false;}
 void OnDestroy(){Stop();}
}
