using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;

// The model plans/explains; the local course controller owns progress and tool execution.
public sealed class DianPaiAI:MonoBehaviour {
 [Serializable] public class Config {public string apiKey;public string model="deepseek-flash";}
 [Serializable] public class Message {public string role,content;public Message(string r,string c){role=r;content=c;}}
 [Serializable] class Thinking {public string type="disabled";}
 [Serializable] class Format {public string type="json_object";}
 [Serializable] class Request {public Format response_format=new Format();public string model;public Message[] messages;public int max_tokens;public float temperature=.3f;public bool stream=false;public Thinking thinking=new Thinking();}
 [Serializable] class Choice {public Message message;public string finish_reason;}
 [Serializable] class Response {public Choice[] choices;}
 [Serializable] class Explanation {public string tool,explanation;}
 public DianPaiSequencer engine;public DianPaiSpeech speaker;public DianPaiTeachingAgent agent;
 public bool Active=>agent&&agent.Active;
 public bool Busy{get;private set;}
 public string Status=>Busy?networkStatus:agent?agent.Status:networkStatus;
 public string LastReply{get;private set;}="";string networkStatus="DS待命";
 public string ConfigPath=>Path.GetFullPath(Path.Combine(Application.dataPath,"../../.local/deepseek.json"));
 UnityWebRequest request;Coroutine pending;int generation;
 public event Action<string,string> Dialogue;
 public const string Rules="你是点拍的视障初学者鼓点老师。中文口语，无Markdown。教学要连贯，围绕固定课程目标，不临时换目标。硬件4行16列：开镲、闭镲、拍手、底鼓；每步是分母的音符单位，4/4每格四分音符，16格四小节；无时间细分，不能输入半拍/切分。N/D仅floor(16/N)*N步有效，BPM以四分音符为基准。自锁键按一次下沉开启，再按一次弹起关闭，软件不能自动回弹，物理和内存独立。不能用灯光描述鼓点状态。两旋钮：拍号弹起分子、下沉分母；音速弹起音量、下沉BPM。64矩阵键没有自动语音反馈，用户主动检查时才反馈。你只规划与答疑，实际试听和校验由程序工具完成；不能声称已修改、清空、播放。没有军鼓音色，用拍手替代需说明。风格无法在本机准确表达时明确是简化入门骨架，不冒充原版经典节奏。";
 public const string PlanRules="生成一节从听觉示范到分层练习再改编的完整微课，只返回JSON：{\"title\":\"课程名\",\"objective\":\"可检验目标，最多60字\",\"intro\":\"简短风格介绍及本机简化限制，最多100字\",\"principle\":\"底鼓、拍手、镲各自作用与重拍，最多100字\",\"numerator\":4,\"denominator\":4,\"bpm\":90,\"kick\":[1,3],\"clap\":[2,4],\"closedHat\":[1,2,3,4],\"openHat\":[]}。数组是一小节内从1计数的拍号分母单位位置，不是16分步；程序会把这一小节重复至完整16步中的有效小节。默认4/4，bpm60至140；numerator可2,3,4,6，denominator4或8。kick非空；开闭镲不能同位置。摇滚基础用底鼓1,3/拍手2,4/闭镲每拍；电子四拍底鼓每拍。只选一个稳定、适配硬件的节奏作为整节课目标。爵士摇摆、雷鬼切分等不能在本机精确还原，课程名/介绍必须写简化。不要为了模仿真实风格谎称本机支持八分细分。用户需求不是音乐节奏学习时也提供适合初学者的微课，不能添加硬件控件。";
 public void Init(){if(agent)return;agent=gameObject.AddComponent<DianPaiTeachingAgent>();agent.ai=this;agent.engine=engine;agent.speaker=speaker;agent.Init();}
 public void Reply(string text){LastReply=text;Dialogue?.Invoke("老师",text);engine.Say(text);}
 public void Ask(string text){if(!agent)Init();Dialogue?.Invoke("你",text);speaker.PauseForInput();agent.Handle(text);}
 public string State(){var s=engine.Song;var b=new StringBuilder($"乐段{s.selected+1}，{s.numerator}/{s.denominator}，{engine.ActiveSteps}有效步，BPM{s.bpm}。");string[] names={"开镲","闭镲","拍手","底鼓"};for(int r=0;r<4;r++){b.Append(names[r]+"下沉[");for(int t=0;t<16;t++)if(engine.PhysicalGet(r,t))b.Append((t+1)+",");b.Append("]内存[");for(int t=0;t<engine.ActiveSteps;t++)if(engine.Get(s.selected,r,t))b.Append((t+1)+",");b.Append("]; ");}return b.ToString();}
 void AbortRequest(){generation++;if(request!=null)request.Abort();if(pending!=null)StopCoroutine(pending);pending=null;request?.Dispose();request=null;Busy=false;}
 public void Cancel(){AbortRequest();if(agent)agent.Pause();}
 public void EndLesson(){Cancel();if(agent)agent.Suspend();}
 public void Plan(string text){AbortRequest();pending=StartCoroutine(Send(Rules+PlanRules,text,1400,raw=>{try{var p=JsonUtility.FromJson<DianPaiCourse>(raw);DianPaiTeachingAgent.Validate(p);agent.Accept(p);}catch{Reply("课程计划格式或节奏范围不正确，原来的进度还在，请换一种说法重试。");}}));}
 public void Explain(string question){AbortRequest();string context=agent?agent.Context():"没有正在进行的课程";string prompt=Rules+"只返回JSON {\"tool\":\"explain\",\"explanation\":\"回答\"}。你可以调用一个教学工具：check（用户表达已完成、想推进时，程序会重新检查再推进）；repeat（重说当前任务）；preview_music（听完整示范）；preview_drums（只听目标鼓点）；compare（对比试听）；resume（恢复暂停的试听或重述当前任务）；pause（暂停）；explain（回答疑问）。根据自然语言意图选择，不要在用户问为什么时跳进度。没有课程时只能explain。工具由程序执行，一次最多一个，不能清空、覆盖或移动按键。explain时回答当前疑问，最多140个汉字；结合固定课程计划、已完成层和当前任务，不要重置或改写课程，不另行安排按键，不宣称尚未校验的正确性。最后提示可以说继续学习回到当前任务。";pending=StartCoroutine(Send(prompt,context+"\n"+State()+"\n问题："+question,400,raw=>{try{var x=JsonUtility.FromJson<Explanation>(raw);if(agent&&agent.RunTool(x.tool))return;if(string.IsNullOrWhiteSpace(x.explanation))throw new Exception();string answer=x.explanation.Trim();if(answer.Length>180)answer=answer.Substring(0,180);agent?.Remember(question,answer);Reply(answer);}catch{Reply("解释没有完整返回，课程进度仍保留，请重试或说继续学习。");}}));}
 IEnumerator Send(string system,string text,int maxTokens,Action<string> accept){
  Config config=null;try{config=JsonUtility.FromJson<Config>(File.ReadAllText(ConfigPath));}catch{}
  if(config==null||string.IsNullOrWhiteSpace(config.apiKey)){Reply("DeepSeek密钥未配置，已有课程仍可继续练习。");yield break;}
  int id=generation;Busy=true;networkStatus=maxTokens>1000?"DS正在规划完整课程":"DS正在结合课程答疑";
  var body=new Request{model=config.model,max_tokens=maxTokens,messages=new[]{new Message("system",system),new Message("user",text)}};
  request=new UnityWebRequest("https://api.deepseek.com/chat/completions","POST");request.uploadHandler=new UploadHandlerRaw(Encoding.UTF8.GetBytes(JsonUtility.ToJson(body)));request.downloadHandler=new DownloadHandlerBuffer();request.SetRequestHeader("Content-Type","application/json");request.SetRequestHeader("Authorization","Bearer "+config.apiKey.Trim());request.timeout=45;
  yield return request.SendWebRequest();if(id!=generation)yield break;
  string raw=null;long code=request.responseCode;if(request.result==UnityWebRequest.Result.Success)try{var result=JsonUtility.FromJson<Response>(request.downloadHandler.text);if(result.choices!=null&&result.choices.Length>0&&result.choices[0].finish_reason=="stop")raw=result.choices[0].message.content;}catch{}
  request.Dispose();request=null;Busy=false;pending=null;
  if(string.IsNullOrWhiteSpace(raw)){networkStatus="DS连接失败，进度保留";Reply(code==401?"DeepSeek密钥验证失败，已有课程仍保留":code==402?"DeepSeek余额不足，已有课程仍可继续":"网络未返回完整内容，进度没有丢失。可重试；已有课程可说继续学习。");yield break;}
  accept(raw);
 }
 void OnDestroy(){AbortRequest();}
}
