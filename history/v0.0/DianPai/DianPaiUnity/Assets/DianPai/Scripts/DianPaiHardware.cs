using System;
using System.Collections.Generic;
using System.Net;
using System.Net.Sockets;
using System.Text;
using UnityEngine;

[Serializable] public class DianPaiPacket {
 public int v=1,seq,track,step,value,delta;public string session,type,control;
}
[Serializable] public class DianPaiSnapshot {
 public int v=1,ack,selected,group,numerator,denominator,activeSteps,songLength,playingPattern,playStep;
 public long revision;public float bpm,volume;public bool chain,metronome,meterDown,levelDown,playing;
 public bool narration,recording,exporting;
 public string type="state",cells,physicalCells,status="ok",error="";
}
public sealed class DianPaiHardware:MonoBehaviour {
 public DianPaiSequencer engine;public DianPaiCommands commands; public bool allowLan;public int port=15160;
 public string Status{get;private set;}="未开启"; public int received;
 UdpClient udp;IPEndPoint peer;float sendAt;
 readonly Dictionary<string,int> last=new Dictionary<string,int>();
 public void Open(bool lan){Close();allowLan=lan;try{udp=new UdpClient(new IPEndPoint(lan?IPAddress.Any:IPAddress.Loopback,port));udp.Client.Blocking=false;Status=(lan?"局域网":"本机测试")+" UDP :"+port;}catch(Exception e){Status=e.Message;}}
 void Start(){Open(false);engine.Changed+=Changed;}
 void Changed(){Send(0);}
 public bool Dispatch(DianPaiPacket m){
  if(m.type=="talk.press"&&commands!=null){commands.TalkDown();return true;}
  if(m.type=="talk.release"&&commands!=null){commands.TalkUp();return true;}
  if(m.type=="narration.set"&&commands!=null&&(m.value==0||m.value==1)){commands.speaker.SetEnabled(m.value==1);return true;}
  if(m.type=="button"&&commands!=null){switch(m.control){case "save":commands.SaveExplicit();return true;case "export":commands.exporter.Begin();return true;case "narration":commands.speaker.SetEnabled(!commands.speaker.Enabled);return true;}}
  if(m.type=="step.set"){if(m.track<0||m.track>3||m.step<0||m.step>15||(m.step>=engine.ActiveSteps&&m.value==1)||(m.value!=0&&m.value!=1))return false;engine.SetPhysicalStep(m.track,m.step,m.value==1);return true;}
  if(m.type=="detent.set"&&(m.control=="meter"||m.control=="level")&&(m.value==0||m.value==1)){engine.SetDetent(m.control,m.value==1);return true;}
  if(m.type=="encoder"&&(m.control=="meter"||m.control=="level")&&Math.Abs((long)m.delta)<=20){engine.Rotate(m.control,m.delta);return true;}
  if(m.type=="pattern.select"&&m.value>=0&&m.value<DianPaiSequencer.Capacity){engine.Select(m.value);return true;}
  if(m.type=="button"){
   switch(m.control){case "play":engine.Play();return true;case "pause":engine.Pause();return true;case "restart":engine.Restart();return true;case "mode":engine.ToggleMode();return true;case "metronome":engine.ToggleMetronome();return true;case "previous":engine.Page(-1);return true;case "next":engine.Page(1);return true;case "audition":if(m.track<0||m.track>3)return false;engine.Audition(m.track);return true;}
  }
  return m.type=="hello"||m.type=="state.get";
 }
 void Update(){if(udp==null)return;for(int i=0;i<32&&udp.Available>0;i++)try{
  IPEndPoint sender=new IPEndPoint(IPAddress.Any,0);byte[] bytes=udp.Receive(ref sender);if(bytes.Length>2048)continue;
  var m=JsonUtility.FromJson<DianPaiPacket>(Encoding.UTF8.GetString(bytes));
  if(m==null||m.v!=1||m.seq<1||string.IsNullOrEmpty(m.session)||m.session.Length>64){continue;}
  peer=sender;received++;
  string key=sender.ToString()+"/"+m.session;
  if(last.TryGetValue(key,out int previous)&&m.seq<=previous){Send(m.seq);continue;}
  if(last.Count>64)last.Clear();
  bool ok=Dispatch(m);last[key]=m.seq;Send(m.seq,ok?"":"无效或已禁用的输入");
 }catch(Exception e){Status="协议错误："+e.Message;}
 if(Time.unscaledTime>sendAt){sendAt=Time.unscaledTime+.5f;Send(0);}}
 public DianPaiSnapshot Snapshot(int ack=0,string error=""){
  var s=engine.Song;var bits=new StringBuilder(64);var physical=new StringBuilder(64);for(int r=0;r<4;r++)for(int c=0;c<16;c++){bits.Append(engine.Get(s.selected,r,c)?'1':'0');physical.Append(engine.PhysicalGet(r,c)?'1':'0');}
  return new DianPaiSnapshot{ack=ack,revision=engine.revision,selected=s.selected,group=s.group,numerator=s.numerator,denominator=s.denominator,activeSteps=engine.ActiveSteps,songLength=s.songLength,bpm=s.bpm,volume=s.volume,chain=s.chain,metronome=s.metronome,meterDown=s.meterDown,levelDown=s.levelDown,playing=engine.Playing,playingPattern=engine.PlayingPattern,playStep=engine.CurrentStep,cells=bits.ToString(),physicalCells=physical.ToString(),narration=commands!=null&&commands.speech,recording=commands!=null&&commands.recognition.Recording,exporting=commands!=null&&commands.exporter.Busy,status=error==""?"ok":"rejected",error=error};
 }
 void Send(int ack,string error=""){if(udp==null||peer==null)return;try{byte[] b=Encoding.UTF8.GetBytes(JsonUtility.ToJson(Snapshot(ack,error)));udp.Send(b,b.Length,peer);}catch(SocketException e){Status=e.Message;}}
 void Close(){if(udp!=null){udp.Close();udp=null;}peer=null;last.Clear();}
 void OnDestroy(){if(engine)engine.Changed-=Changed;Close();}
}
