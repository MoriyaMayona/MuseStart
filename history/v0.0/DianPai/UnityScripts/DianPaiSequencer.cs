using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

[Serializable] public class DianPaiSong {
 public int version=1,numerator=4,denominator=4,songLength=6,selected=0,group=0;
 public float bpm=98,volume=.65f;
 public bool chain,metronome,meterDown,levelDown;
 public bool[] cells=new bool[24*64];
}
public sealed class DianPaiSequencer:MonoBehaviour {
 public const int Capacity=24;
 public DianPaiSong Song=new DianPaiSong();
 public AudioClip[] drums=new AudioClip[4];
 // Mechanical latch position is independent of saved song data. Software cannot move it.
 readonly bool[] physicalCells=new bool[64];
 public bool PhysicalGet(int r,int s)=>physicalCells[r*16+s];
 public int MismatchCount {get {int n=0;for(int r=0;r<4;r++)for(int s=0;s<16;s++)if(PhysicalGet(r,s)!=(s<ActiveSteps&&Get(Song.selected,r,s)))n++;return n;}}
 public string DescribeAlignment(){
  var parts=new List<string>();string[] names={"开镲","闭镲","拍手","底鼓"};
  for(int r=0;r<4;r++){var press=new List<string>();var release=new List<string>();for(int s=0;s<16;s++){bool desired=s<ActiveSteps&&Get(Song.selected,r,s);if(desired&&!PhysicalGet(r,s))press.Add((s+1).ToString());if(!desired&&PhysicalGet(r,s))release.Add((s+1).ToString());}if(press.Count>0)parts.Add(names[r]+"按下第"+string.Join("、",press)+"步");if(release.Count>0)parts.Add(names[r]+"复位第"+string.Join("、",release)+"步");}
  return parts.Count==0?"按键与当前乐段内存一致":string.Join("；",parts)+"。请手动操作，系统不会自动升降按键";
 }
 public event Action Changed;
 public event Action<string> Feedback;
 public event Action<string> AdjustmentFeedback;
 public event Action<int,int> AudibleStep;
 public bool Playing{get;private set;}
 public int PlayingPattern{get;private set;}=-1;
 public int CurrentStep{get;private set;}=-1;
 public long revision{get;private set;}
 public int scheduledHits{get;private set;}
 public string LastMessage{get;private set;}="准备就绪";
 public int ActiveSteps=>16/Song.numerator*Song.numerator;
 public double StepSeconds=>60.0/Song.bpm*4.0/Song.denominator;
 public bool Get(int p,int r,int s)=>Song.cells[p*64+r*16+s];
 public string SavePath=>Path.Combine(Application.persistentDataPath,"dianpai-song-v1.json");
 struct Tick{public int p,s;public double time;}
 sealed class Voice{public AudioSource source;public double start,end;public int track;}
 readonly List<Voice> pool=new List<Voice>();
 readonly Queue<Tick> pending=new Queue<Tick>();
 AudioSource[] audition; AudioClip highClick,lowClick;
 int nextPattern,nextStep; double nextTime,remaining; bool dirty;float saveAt;
 void Awake(){
  Application.runInBackground=true; audition=new AudioSource[4];for(int r=0;r<4;r++)audition[r]=NewSource("Audition_"+r);
  highClick=Click(1550);lowClick=Click(850);
  if(File.Exists(SavePath))try{var s=JsonUtility.FromJson<DianPaiSong>(File.ReadAllText(SavePath));Validate(s);Song=s;}catch(Exception e){Debug.LogWarning("存档未载入："+e.Message);}
  nextPattern=Song.selected;
 }
 AudioSource NewSource(string n){var g=new GameObject(n);g.transform.SetParent(transform);var a=g.AddComponent<AudioSource>();a.playOnAwake=false;a.spatialBlend=0;return a;}
 AudioClip Click(float hz){int n=2400;var d=new float[n];for(int i=0;i<n;i++)d[i]=Mathf.Sin(2*Mathf.PI*hz*i/48000)*Mathf.Exp(-i/350f)*.15f;var c=AudioClip.Create("Metronome",n,1,48000,false);c.SetData(d,0);return c;}
 public static void Validate(DianPaiSong s){
  if(s==null||s.version!=1||s.cells==null||s.cells.Length!=Capacity*64||s.numerator<1||s.numerator>16||Array.IndexOf(new[]{2,4,8,16},s.denominator)<0||float.IsNaN(s.bpm)||s.bpm<40||s.bpm>240||float.IsNaN(s.volume)||s.volume<0||s.volume>1||s.selected<0||s.selected>=Capacity||s.group<0||s.group>=4||s.songLength<1||s.songLength>Capacity)throw new ArgumentException("无效作品数据");
 }
 public void Say(string s){LastMessage=s;Feedback?.Invoke(s);}
 void Change(string s="",bool adjustment=false){revision++;dirty=true;saveAt=Time.unscaledTime+.7f;Changed?.Invoke();if(s!=""){if(adjustment){LastMessage=s;AdjustmentFeedback?.Invoke(s);}else Say(s);}}
 public void SetStep(int r,int s,bool on){if(r<0||r>3||s<0||s>=ActiveSteps){Say("该时间步已禁用");return;}Song.cells[Song.selected*64+r*16+s]=on;Change($"{new[]{"开镲","闭镲","拍手","底鼓"}[r]}，第{s+1}步，{(on?"开启":"关闭")}");}
 public void SetPhysicalStep(int r,int s,bool on){
  if(r<0||r>3||s<0||s>15)return;
  if(on&&s>=ActiveSteps){Say("该时间步已禁用，请保持弹起");return;}
  physicalCells[r*16+s]=on;
  if(s<ActiveSteps)SetStep(r,s,on);else Change("禁用步按键已手动复位");
 }
 public void ToggleStep(int r,int s){if(r<0||r>3||s<0||s>15)return;SetPhysicalStep(r,s,!PhysicalGet(r,s));}
 public void Select(int p){if(p<0||p>=Capacity){Say("演示版范围为乐段1至24");return;}bool was=Playing;Pause(false);Song.selected=p;Song.group=p/6;nextPattern=p;nextStep=0;remaining=0;CurrentStep=-1;PlayingPattern=-1;Change($"乐段{p+1}，{(was?"已暂停，请播放":"已选择")}");}
 public void Page(int delta){Song.group=Mathf.Clamp(Song.group+delta,0,3);Change($"第{Song.group+1}组，乐段{Song.group*6+1}至{Song.group*6+6}，当前仍为乐段{Song.selected+1}");}
 public void Audition(int r){if(r<0||r>3)return;if(drums[r]){if(r==1)audition[0].Stop();audition[r].PlayOneShot(drums[r],Song.volume*.65f);}Say("试听"+new[]{"开镲","闭镲","拍手","底鼓"}[r]);}
 public void Play(){if(Playing)return;Playing=true;nextTime=AudioSettings.dspTime+Math.Max(.07,remaining);remaining=0;Changed?.Invoke();Say("播放");}
 public void Pause(bool speak=true){if(Playing){double now=AudioSettings.dspTime;if(pending.Count>0){var t=pending.Peek();nextPattern=t.p;nextStep=t.s;remaining=Math.Max(0,t.time-now);}else remaining=Math.Max(0,nextTime-now);}Playing=false;pending.Clear();foreach(var v in pool){v.source.Stop();v.end=0;}if(audition!=null)foreach(var a in audition)a.Stop();Changed?.Invoke();if(speak)Say("暂停，保留位置");}
 public void Restart(){Pause(false);nextPattern=Song.chain?0:Song.selected;nextStep=0;remaining=0;CurrentStep=-1;Play();}
 public void ToggleMode(){Pause(false);Song.chain=!Song.chain;nextPattern=Song.chain?0:Song.selected;nextStep=0;remaining=0;Change(Song.chain?"串联模式，到作品结尾停止":"当前乐段循环");}
 public void ToggleMetronome(){Song.metronome=!Song.metronome;Change(Song.metronome?"节拍器开启":"节拍器关闭");}
 public void SetDetent(string c,bool down){if(c=="meter")Song.meterDown=down;else if(c=="level")Song.levelDown=down;else return;Change(c=="meter"?(down?"旋转调分母":"旋转调分子"):(down?"旋转调速度":"旋转调音量"));}
 public void Rotate(string c,int d){d=Mathf.Clamp(d,-20,20);if(d==0)return;if(c=="meter"){Pause(false);if(Song.meterDown){int[] ds={2,4,8,16};Song.denominator=ds[Mathf.Clamp(Array.IndexOf(ds,Song.denominator)+Math.Sign(d),0,3)];}else Song.numerator=Mathf.Clamp(Song.numerator+d,1,16);nextStep=0;remaining=0;CurrentStep=-1;Change($"拍号{Song.numerator}/{Song.denominator}，有效{ActiveSteps}步，播放已暂停",true);}else if(c=="level"){if(Song.levelDown)Song.bpm=Mathf.Clamp(Song.bpm+d,40,240);else Song.volume=Mathf.Clamp01(Song.volume+.02f*d);Change(Song.levelDown?$"速度{Song.bpm}，四分音符每分钟":$"音量{Mathf.RoundToInt(Song.volume*100)}",true);}}
 public void SetTempo(float bpm){if(float.IsNaN(bpm)||bpm<40||bpm>240){Say("速度范围40至240");return;}Song.bpm=bpm;Change($"速度{bpm}，四分音符每分钟");}
 public void SetLength(int n){Song.songLength=Mathf.Clamp(n,1,Capacity);Change($"作品末尾为乐段{Song.songLength}");}
 public void LoadExample(){Pause(false);Song=new DianPaiSong();foreach(int s in new[]{0,4,8,12})Song.cells[48+s]=true;foreach(int s in new[]{1,3,5,7,9,11,13,15})Song.cells[16+s]=true;foreach(int s in new[]{2,6,10,14})Song.cells[32+s]=true;Song.cells[7]=true;Song.cells[64+48]=true;Song.cells[64+52]=true;Song.songLength=2;nextPattern=nextStep=0;CurrentStep=-1;PlayingPattern=-1;remaining=0;Change("示例已载入：每步四分音符，16步为4小节");}
 public void ClearCurrent(){Pause(false);Array.Clear(Song.cells,Song.selected*64,64);Change("当前乐段内存已清空。按键不会自动弹起，请手动复位所有下沉的鼓点键");}
 void ScheduleClip(AudioClip c,int track,double time,float gain){if(!c)return;double now=AudioSettings.dspTime;var v=pool.Find(x=>x.end<=now);if(v==null){v=new Voice{source=NewSource("ScheduledVoice")};pool.Add(v);}v.source.Stop();v.track=track;v.start=time;v.end=time+c.length;v.source.clip=c;v.source.volume=gain;v.source.PlayScheduled(time);scheduledHits++;}
 void Schedule(Tick t){bool closed=Get(t.p,1,t.s);if(closed)foreach(var v in pool)if(v.track==0&&v.start<=t.time&&v.end>t.time){v.source.SetScheduledEndTime(t.time);v.end=t.time;}for(int r=0;r<4;r++)if(Get(t.p,r,t.s)&&!(r==0&&closed))ScheduleClip(drums[r],r,t.time,Song.volume*.65f);if(Song.metronome){int pos=t.s%Song.numerator;bool group=Song.denominator==8&&Song.numerator>=6&&Song.numerator%3==0&&pos%3==0;ScheduleClip(pos==0||group?highClick:lowClick,4,t.time,pos==0?.65f:group?.45f:.25f);}}
 void Update(){double now=AudioSettings.dspTime;while(pending.Count>0&&pending.Peek().time<=now){var t=pending.Dequeue();PlayingPattern=t.p;CurrentStep=t.s;AudibleStep?.Invoke(t.p,t.s);}if(Playing){if(nextTime<now-.1){Pause(false);Say("播放中断过久，已暂停以避免补发鼓点");}else if(nextTime<=now+.05){if(nextPattern>=Song.songLength&&Song.chain){Playing=false;nextPattern=nextStep=0;remaining=0;Changed?.Invoke();Say("作品播放结束");}else{var t=new Tick{p=nextPattern,s=nextStep,time=nextTime};Schedule(t);pending.Enqueue(t);nextTime+=StepSeconds;nextStep++;if(nextStep>=ActiveSteps){nextStep=0;if(Song.chain)nextPattern++;}}}}if(dirty&&Time.unscaledTime>=saveAt)Save();}
 public bool Save(){try{Directory.CreateDirectory(Path.GetDirectoryName(SavePath));string tmp=SavePath+".tmp";File.WriteAllText(tmp,JsonUtility.ToJson(Song,true));if(File.Exists(SavePath))File.Copy(SavePath,SavePath+".bak",true);File.Copy(tmp,SavePath,true);File.Delete(tmp);dirty=false;return true;}catch(Exception e){Debug.LogWarning("保存失败："+e.Message);Say("保存失败："+e.Message);return false;}}
 void OnApplicationQuit(){Save();}
 void OnDisable(){Pause(false);}
}
