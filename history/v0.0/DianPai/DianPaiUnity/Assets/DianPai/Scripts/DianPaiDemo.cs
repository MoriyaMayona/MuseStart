using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.UIElements;

public sealed class DianPaiDemo:MonoBehaviour {
 public GameObject productPrefab;public AudioClip[] drumClips;public Font chineseFont;public VisualTreeAsset uiAsset;
 public DianPaiSequencer engine;public DianPaiHardware hardware;public DianPaiCommands commands;
 public DianPaiAI ai;public DianPaiSpeech narrator;public DianPaiRecognition recognition;public DianPaiExport exporter;public DianPaiLessons lessons;
 public float maxAudioPeak;readonly float[] audioSamples=new float[512];
 readonly Dictionary<string,Transform> controls=new Dictionary<string,Transform>();
 readonly Dictionary<string,Vector3> home=new Dictionary<string,Vector3>();
 readonly Dictionary<string,Quaternion> rotations=new Dictionary<string,Quaternion>();
 readonly Dictionary<string,GameObject> pressedShadows=new Dictionary<string,GameObject>();
 readonly Dictionary<string,bool> held=new Dictionary<string,bool>();
 Camera cam;Transform model,cursor;UIDocument doc;Label readout,feedback,timing,connection,policy;TextField input;Label courseProgress;ScrollView dialogue;
 Button meterButton,levelButton,modeButton,metroButton,speechButton,lanButton;IntegerField lengthField;
 string mouseControl;int focusRow,focusStep; bool listening;float momentaryUntil;string flash="",shownTranscript="";
 readonly string[] tracks={"开镲","闭镲","拍手","底鼓"};
 static readonly Color Navy=new Color(.035f,.065f,.09f);
 void Start(){
  engine=gameObject.AddComponent<DianPaiSequencer>();engine.drums=drumClips;
  narrator=gameObject.AddComponent<DianPaiSpeech>();narrator.Init();
  recognition=gameObject.AddComponent<DianPaiRecognition>();
  exporter=gameObject.AddComponent<DianPaiExport>();exporter.engine=engine;
  lessons=gameObject.AddComponent<DianPaiLessons>();lessons.engine=engine;lessons.speech=narrator;lessons.Init();
  ai=gameObject.AddComponent<DianPaiAI>();ai.engine=engine;ai.speaker=narrator;ai.Init();
  commands=gameObject.AddComponent<DianPaiCommands>();commands.ai=ai;commands.engine=engine;commands.speaker=narrator;commands.recognition=recognition;commands.exporter=exporter;commands.lessons=lessons;commands.Init();engine.Feedback+=commands.QueueSpeech;engine.AdjustmentFeedback+=narrator.Adjustment;
  hardware=gameObject.AddComponent<DianPaiHardware>();hardware.engine=engine;hardware.commands=commands;
  engine.Changed+=Refresh;engine.Feedback+=s=>{if(feedback!=null)feedback.text=s;};engine.AudibleStep+=(p,s)=>Refresh();
  BuildModel();BuildUI();Refresh();narrator.CaptionChanged+=s=>{if(feedback!=null)feedback.text=s;};commands.Welcome();
 }
 Material Material(Color c){var m=new Material(Shader.Find("Universal Render Pipeline/Lit"));m.color=c;m.SetFloat("_Smoothness",.28f);return m;}
 void BuildModel(){
  var root=Instantiate(productPrefab);root.name="DianPai_Product";model=root.transform;model.position=Vector3.zero;
  var mats=new Dictionary<string,Material>{{"Navy",Material(Navy)},{"Recess",Material(new Color(.012f,.018f,.023f))},{"Orange",Material(new Color(.95f,.22f,.075f))},{"Teal",Material(new Color(.035f,.64f,.68f))},{"Ivory",Material(new Color(.76f,.75f,.69f))},{"Legend",Material(new Color(.88f,.89f,.86f))},{"Silver",Material(new Color(.45f,.49f,.5f))}};
  foreach(var r in root.GetComponentsInChildren<Renderer>()){var a=r.sharedMaterials;for(int i=0;i<a.Length;i++)if(a[i])foreach(var pair in mats)if(a[i].name.StartsWith(pair.Key)){a[i]=pair.Value;break;}r.sharedMaterials=a;}
  var bounds=new Bounds();bool first=true;foreach(var r in root.GetComponentsInChildren<Renderer>()){if(first){bounds=r.bounds;first=false;}else bounds.Encapsulate(r.bounds);}
  if(bounds.size.x>.001f)model.localScale*=.36f/bounds.size.x;
  foreach(var t in root.GetComponentsInChildren<Transform>()){
   string n=t.name;if(n.StartsWith("Step_")&&!n.Contains("Socket")&&!n.Contains("Number")||n.StartsWith("Audition_")&&!n.Contains("Socket")&&!n.Contains("Label")||n.StartsWith("Pattern_")&&!n.Contains("Socket")&&!n.Contains("Label")||n.StartsWith("Knob_")||Array.IndexOf(new[]{"Play","Pause","Reset","Loop","Previous","Next","Metronome","Voice_PTT","Narration","Save","Export"},n)>=0){
    controls[n]=t;home[n]=t.localPosition;rotations[n]=t.localRotation;var f=t.GetComponent<MeshFilter>();if(f&&!t.GetComponent<Collider>()){var b=t.gameObject.AddComponent<BoxCollider>();b.center=f.sharedMesh.bounds.center;b.size=f.sharedMesh.bounds.size;}
   }
  }
  foreach(string k in new[]{"Meter","LevelTempo"}){var pointer=Find(root.transform,k+"_Pointer");if(pointer&&controls.TryGetValue("Knob_"+k,out var knob))pointer.SetParent(knob,true);}
  var shadowMaterial=Material(new Color(.008f,.012f,.016f));
  foreach(var pair in controls)if(pair.Key.StartsWith("Step_")){
   var renderer=pair.Value.GetComponent<Renderer>();if(!renderer)continue;var b=renderer.bounds;
   var pocket=new GameObject("PressedPocket_"+pair.Key);pocket.transform.SetParent(model,true);
   float rimY=b.center.y+.0015f;float w=.0011f;
   ShadowStrip(pocket.transform,shadowMaterial,new Vector3(b.min.x-w*.25f,rimY,b.center.z),new Vector3(w,.0012f,b.size.z+w));
   ShadowStrip(pocket.transform,shadowMaterial,new Vector3(b.max.x+w*.25f,rimY,b.center.z),new Vector3(w,.0012f,b.size.z+w));
   ShadowStrip(pocket.transform,shadowMaterial,new Vector3(b.center.x,rimY,b.min.z-w*.25f),new Vector3(b.size.x+w,.0012f,w));
   ShadowStrip(pocket.transform,shadowMaterial,new Vector3(b.center.x,rimY,b.max.z+w*.25f),new Vector3(b.size.x+w,.0012f,w));
   pocket.SetActive(false);pressedShadows[pair.Key]=pocket;
  }
  var c=new GameObject("Playhead_Monitor");cursor=c.transform;c.AddComponent<MeshFilter>().sharedMesh=CubeMesh();c.AddComponent<MeshRenderer>().material=Material(new Color(.04f,.75f,.77f));cursor.localScale=new Vector3(.011f,.001f,.002f);cursor.gameObject.SetActive(false);
  cam=Camera.main;if(!cam){var g=new GameObject("Main Camera");g.tag="MainCamera";cam=g.AddComponent<Camera>();g.AddComponent<AudioListener>();}
  cam.transform.position=new Vector3(0,.42f,.26f);cam.transform.LookAt(new Vector3(0,.015f,0));cam.orthographic=true;cam.orthographicSize=.094f;cam.clearFlags=CameraClearFlags.SolidColor;cam.backgroundColor=new Color(.15f,.18f,.22f);cam.rect=new Rect(0,.47f,1,.39f);
  // Clear the entire output every frame; the product camera occupies only its centre.
  var backdrop=new GameObject("Backdrop Camera").AddComponent<Camera>();backdrop.depth=-10;backdrop.cullingMask=0;backdrop.clearFlags=CameraClearFlags.SolidColor;backdrop.backgroundColor=new Color(.07f,.09f,.12f);
  QualitySettings.shadows=ShadowQuality.All;Application.targetFrameRate=60;
 }
 static Mesh CubeMesh(){var g=GameObject.CreatePrimitive(PrimitiveType.Cube);var m=g.GetComponent<MeshFilter>().sharedMesh;Destroy(g);return m;}
 static void ShadowStrip(Transform parent,Material material,Vector3 position,Vector3 size){var g=new GameObject("RecessShadow");g.transform.SetParent(parent,true);g.transform.position=position;g.transform.localScale=size;g.AddComponent<MeshFilter>().sharedMesh=CubeMesh();var r=g.AddComponent<MeshRenderer>();r.sharedMaterial=material;r.shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;}
 static Transform Find(Transform root,string n){foreach(var t in root.GetComponentsInChildren<Transform>())if(t.name==n)return t;return null;}
 Button Button(VisualElement parent,string title,Action action){var b=new Button(action){text=title};parent.Add(b);return b;}
 void BuildUI(){
  doc=GetComponent<UIDocument>();if(!doc)doc=gameObject.AddComponent<UIDocument>();
  var settings=ScriptableObject.CreateInstance<PanelSettings>();settings.themeStyleSheet=Resources.Load<ThemeStyleSheet>("DianPaiTheme");settings.scaleMode=PanelScaleMode.ScaleWithScreenSize;settings.referenceResolution=new Vector2Int(1600,1000);settings.match=.5f;doc.panelSettings=settings;
  var root=doc.rootVisualElement;root.pickingMode=PickingMode.Ignore;root.focusable=true;root.Focus();
  if(chineseFont)root.style.unityFontDefinition=FontDefinition.FromFont(chineseFont);
  if(uiAsset)uiAsset.CloneTree(root);
  var top=root.Q<VisualElement>("top");var bottom=root.Q<VisualElement>("bottom");
  readout=top.Q<Label>("readout");timing=top.Q<Label>("timing");
  var row=bottom.Q<VisualElement>("actions");Button(row,"播放 / 空格",()=>engine.Play());Button(row,"暂停",()=>engine.Pause());Button(row,"从头播放",()=>engine.Restart());modeButton=Button(row,"",()=>engine.ToggleMode());metroButton=Button(row,"",()=>engine.ToggleMetronome());
  meterButton=Button(row,"",()=>engine.SetDetent("meter",!engine.Song.meterDown));Button(row,"−",()=>engine.Rotate("meter",-1));Button(row,"＋",()=>engine.Rotate("meter",1));
  levelButton=Button(row,"",()=>engine.SetDetent("level",!engine.Song.levelDown));Button(row,"−",()=>engine.Rotate("level",-1));Button(row,"＋",()=>engine.Rotate("level",1));
  var options=bottom.Q<VisualElement>("options");Button(options,"载入示例（需确认）",()=>{input.value="载入示例";engine.Say("再次点击确认载入示例，将替换当前作品");confirmExample=true;});Button(options,"确认载入示例",()=>{if(confirmExample){engine.LoadExample();confirmExample=false;input.value="";}});
  lengthField=new IntegerField("作品结尾"){value=engine.Song.songLength};lengthField.AddToClassList("length");lengthField.RegisterValueChangedCallback(e=>engine.SetLength(e.newValue));options.Add(lengthField);
  speechButton=Button(options,"操作播报：开",()=>narrator.SetEnabled(!narrator.Enabled));
  Button(options,"保存",()=>commands.SaveExplicit());Button(options,"导出WAV+JSON",()=>exporter.Begin());Button(options,"布局教程",()=>commands.StartTutorial());Button(options,"继续教程",()=>commands.Execute("继续教程"));
  Button(options,"导出目录",()=>{System.IO.Directory.CreateDirectory(exporter.ExportRoot);Application.OpenURL(new Uri(exporter.ExportRoot).AbsoluteUri);});
  lanButton=Button(options,"硬件：本机测试",()=>{hardware.Open(!hardware.allowLan);lanButton.text=hardware.allowLan?"硬件：局域网已开启":"硬件：本机测试";});
  input=bottom.Q<TextField>("command");Button(bottom.Q<VisualElement>("commandRow"),"发送（模拟说话）",()=>commands.Execute(input.value));
  courseProgress=bottom.Q<Label>("courseProgress");dialogue=bottom.Q<ScrollView>("dialogue");
  if(ai.agent.Session!=null){var restored=new Label("已恢复课程："+ai.agent.Progress+"。输入继续学习恢复当前任务。");restored.AddToClassList("dialogue-line");dialogue.Add(restored);}
  ai.Dialogue+=(who,text)=>{var line=new Label(who+"："+text);line.AddToClassList("dialogue-line");dialogue.Add(line);while(dialogue.childCount>30)dialogue.RemoveAt(0);dialogue.schedule.Execute(()=>dialogue.ScrollTo(line)).StartingIn(50);};
  var teaching=bottom.Q<VisualElement>("teachingActions");foreach(string command in new[]{"下一步","检查按键","听示范","解释一下","继续学习","课程进度"}){string c=command;Button(teaching,c,()=>commands.Execute(c));}
  input.RegisterCallback<KeyDownEvent>(e=>{if(e.keyCode==KeyCode.Return||e.keyCode==KeyCode.KeypadEnter){commands.Execute(input.value);e.StopPropagation();}});
  feedback=bottom.Q<Label>("feedback");connection=bottom.Q<Label>("connection");policy=bottom.Q<Label>("policy");
  root.RegisterCallback<KeyDownEvent>(e=>{var target=e.target as VisualElement;if(target!=null&&(target is TextField||target is IntegerField||target.GetFirstAncestorOfType<TextField>()!=null||target.GetFirstAncestorOfType<IntegerField>()!=null))return;if(e.target is Button&&(e.keyCode==KeyCode.Space||e.keyCode==KeyCode.Return))return;HandleKey(e);});
 }
 bool confirmExample;
 void HandleKey(KeyDownEvent e){bool used=true;switch(e.keyCode){case KeyCode.Space:if(engine.Playing)engine.Pause();else engine.Play();break;case KeyCode.RightArrow:focusStep=Mathf.Min(focusStep+1,engine.ActiveSteps-1);SpeakFocus();break;case KeyCode.LeftArrow:focusStep=Mathf.Max(0,focusStep-1);SpeakFocus();break;case KeyCode.UpArrow:focusRow=Mathf.Max(0,focusRow-1);SpeakFocus();break;case KeyCode.DownArrow:focusRow=Mathf.Min(3,focusRow+1);SpeakFocus();break;case KeyCode.Return:engine.ToggleStep(focusRow,focusStep);break;case KeyCode.F1:engine.Audition(0);break;case KeyCode.F2:engine.Audition(1);break;case KeyCode.F3:engine.Audition(2);break;case KeyCode.F4:engine.Audition(3);break;default:used=false;break;}if(used)e.StopPropagation();}
 void SpeakFocus(){focusStep=Mathf.Clamp(focusStep,0,engine.ActiveSteps-1); /* Matrix navigation remains silent; ask explicitly for guidance. */ }
 public void Activate(string n){
  if(n.StartsWith("Step_")){var a=n.Split('_');engine.ToggleStep(int.Parse(a[1]),int.Parse(a[2]));}
  else if(n.StartsWith("Audition_"))engine.Audition(int.Parse(n.Substring(9)));
  else if(n.StartsWith("Pattern_"))engine.Select(engine.Song.group*6+int.Parse(n.Substring(8)));
  else switch(n){case "Play":engine.Play();break;case "Pause":engine.Pause();break;case "Reset":engine.Restart();break;case "Loop":engine.ToggleMode();break;case "Previous":engine.Page(-1);break;case "Next":engine.Page(1);break;case "Metronome":engine.ToggleMetronome();break;case "Knob_Meter":engine.SetDetent("meter",!engine.Song.meterDown);break;case "Knob_LevelTempo":engine.SetDetent("level",!engine.Song.levelDown);break;case "Narration":narrator.SetEnabled(!narrator.Enabled);break;case "Save":commands.SaveExplicit();break;case "Export":exporter.Begin();break;case "Voice_PTT":listening=true;commands.TalkDown();break;}
  flash=n;momentaryUntil=Time.unscaledTime+.14f;Refresh();
 }
 void Refresh(){if(readout==null)return;var s=engine.Song;
  readout.text=$"点拍   /   {s.numerator}/{s.denominator}     {s.bpm:0} BPM · 四分音符基准     音量{s.volume*100:0}%     编辑乐段{s.selected+1}     第{s.group+1}组 [{s.group*6+1}–{s.group*6+6}]";
  timing.text=$"{(engine.Playing?"正在播放":"已暂停")}  ·  播放乐段{(engine.PlayingPattern<0?"—":(engine.PlayingPattern+1).ToString())} / 第{(engine.CurrentStep<0?"—":(engine.CurrentStep+1).ToString())}步    |    每步{s.denominator}分音符，{engine.StepSeconds:0.000}秒    |    {engine.ActiveSteps}有效步 = {engine.ActiveSteps/s.numerator}小节；尾部{16-engine.ActiveSteps}步禁用";
  meterButton.text="拍号档："+(s.meterDown?"↓分母":"↑分子");levelButton.text="音速档："+(s.levelDown?"↓BPM":"↑音量");modeButton.text=s.chain?"串联":"循环";metroButton.text=s.metronome?"节拍器：开":"节拍器：关";lengthField.SetValueWithoutNotify(s.songLength);
  policy.text="机械自锁模式：清空/换段只改变内存，键帽不自动升降。可询问“怎么复位”获得操作提示。无撤销键、无时间细分。";
 }
 string Hit(){var mouse=Mouse.current;if(mouse==null||cam==null)return null;Vector2 p=mouse.position.ReadValue();if(!cam.pixelRect.Contains(p))return null;var ray=cam.ScreenPointToRay(p);if(Physics.Raycast(ray,out var hit,10))for(Transform t=hit.transform;t!=null;t=t.parent)if(controls.ContainsKey(t.name))return t.name;return null;}
 void Update(){if(engine==null)return;AudioListener.GetOutputData(audioSamples,0);foreach(float sample in audioSamples)maxAudioPeak=Mathf.Max(maxAudioPeak,Mathf.Abs(sample));var mouse=Mouse.current;
  if(mouse!=null){string hit=Hit();if(mouse.leftButton.wasPressedThisFrame&&hit!=null){doc.rootVisualElement.Focus();mouseControl=hit;held[hit]=true;Activate(hit);}if(mouse.leftButton.wasReleasedThisFrame){if(mouseControl=="Voice_PTT"){listening=false;commands.TalkUp();}if(mouseControl!=null)held[mouseControl]=false;mouseControl=null;}
   float scroll=mouse.scroll.ReadValue().y;if(Mathf.Abs(scroll)>.01f&&hit!=null&&hit.StartsWith("Knob_"))engine.Rotate(hit=="Knob_Meter"?"meter":"level",scroll>0?1:-1);
  }
  foreach(var pair in controls){string n=pair.Key;bool down=held.TryGetValue(n,out bool h)&&h||flash==n&&Time.unscaledTime<momentaryUntil;
   if(n.StartsWith("Step_")){var a=n.Split('_');int r=int.Parse(a[1]),s=int.Parse(a[2]);down=engine.PhysicalGet(r,s);if(pressedShadows.TryGetValue(n,out var pocket))pocket.SetActive(down);}
   else if(n.StartsWith("Pattern_"))down=engine.Song.selected==engine.Song.group*6+int.Parse(n.Substring(8));
   else if(n=="Loop")down=engine.Song.chain;else if(n=="Metronome")down=engine.Song.metronome;else if(n=="Knob_Meter")down=engine.Song.meterDown;else if(n=="Knob_LevelTempo")down=engine.Song.levelDown;else if(n=="Narration")down=narrator.Enabled;
   float travel=n.StartsWith("Step_")?.004f:.0025f;Vector3 target=home[n]+new Vector3(0,down?-travel:0,0);pair.Value.localPosition=Vector3.Lerp(pair.Value.localPosition,target,1-Mathf.Exp(-Time.unscaledDeltaTime*24));
   if(n.StartsWith("Knob_")){float fraction=n=="Knob_Meter"?(engine.Song.meterDown?Array.IndexOf(new[]{2,4,8,16},engine.Song.denominator)/3f:(engine.Song.numerator-1)/15f):(engine.Song.levelDown?(engine.Song.bpm-40)/200f:engine.Song.volume);pair.Value.localRotation=Quaternion.AngleAxis(-135+fraction*270,Vector3.up)*rotations[n];}
  }
  if(engine.Playing&&engine.CurrentStep>=0&&controls.TryGetValue("Step_0_"+engine.CurrentStep.ToString("00"),out var step)){cursor.gameObject.SetActive(true);var p=step.position;cursor.position=new Vector3(p.x,p.y+.004f,p.z+.013f);}else cursor.gameObject.SetActive(false);
  if(speechButton!=null)speechButton.text="操作播报："+(narrator.Enabled?"开":"关");
  if(commands.LastTranscript!=shownTranscript){shownTranscript=commands.LastTranscript;if(shownTranscript!="")input.value=shownTranscript;}
  if(courseProgress!=null)courseProgress.text=ai.agent.Progress+"   认识 → 示范 → 拆解 → 准备 → 跟练 → 对比 → 改编";
  if(connection!=null)connection.text=hardware.Status+$" · {engine.MismatchCount}键待对齐 · "+recognition.Status+" · "+ai.Status+" · "+lessons.Status;
 }
 void OnApplicationFocus(bool focus){if(!focus){held.Clear();mouseControl=null;if(listening){listening=false;commands.CancelInput();engine.Say("失去焦点，收音已取消");}}}
}
