using System;
using System.IO;
using UnityEngine;

[Serializable] public class DianPaiRecognitionResult{public bool ok;public string text,error;public float confidence;}
public sealed class DianPaiRecognition:MonoBehaviour {
 public string Status{get;private set;}="按住说话键收音，松开识别";public bool Recording{get;private set;}
 public event Action<DianPaiRecognitionResult> Result;
 AudioClip recording;string device,folder,output;System.Diagnostics.Process process;
 public void Begin(){
  if(process!=null){Status="上一次识别尚未结束";return;}
  try{if(Microphone.devices.Length==0)throw new Exception("未找到麦克风，请检查Windows麦克风权限");device=Microphone.devices[0];recording=Microphone.Start(device,false,20,16000);Recording=true;Status="正在收音，松开结束，最长20秒";}catch(Exception e){Status=e.Message;Result?.Invoke(new DianPaiRecognitionResult{error=Status});}
 }
 public void End(){if(!Recording)return;Recording=false;int frames=Microphone.GetPosition(device);if(frames<=0&&recording)frames=recording.samples;Microphone.End(device);
  if(!recording||frames<1600){Status="说话时间太短，请按住后再说";Result?.Invoke(new DianPaiRecognitionResult{error=Status});return;}
  try{folder=Path.Combine(Application.persistentDataPath,"Recognition");Directory.CreateDirectory(folder);string id=Guid.NewGuid().ToString("N");string input=Path.Combine(folder,id+".wav");output=Path.Combine(folder,id+".json");float[] data=new float[frames*recording.channels];recording.GetData(data,0);DianPaiWav.Write(input,data,recording.frequency,recording.channels);Destroy(recording);recording=null;string helper=Path.Combine(Application.streamingAssetsPath,"DianPai/recognize.ps1");string args="-NoProfile -NonInteractive -ExecutionPolicy Bypass -File \""+helper+"\" -InputFile \""+input+"\" -OutputFile \""+output+"\"";process=System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo("powershell.exe",args){UseShellExecute=false,CreateNoWindow=true});Status="正在本地识别";}catch(Exception e){Status=e.Message;Result?.Invoke(new DianPaiRecognitionResult{error=Status});}
 }
 void Update(){if(Recording&&(!Microphone.IsRecording(device)||Microphone.GetPosition(device)>=recording.samples-1600))End();if(process==null||!process.HasExited)return;process.Dispose();process=null;try{var r=JsonUtility.FromJson<DianPaiRecognitionResult>(File.ReadAllText(output));Status=r.ok?"识别："+r.text:r.error;Result?.Invoke(r);}catch(Exception e){Status="识别失败："+e.Message;Result?.Invoke(new DianPaiRecognitionResult{error=Status});}}
 public void Cancel(){if(Recording)Microphone.End(device);Recording=false;if(recording)Destroy(recording);recording=null;if(process!=null){try{if(!process.HasExited)process.Kill();}catch{}process.Dispose();process=null;}Status="收音已取消";}
 void OnDestroy(){Cancel();}
}
