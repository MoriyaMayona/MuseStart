using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.UIElements;

public static class DianPaiBuild {
 public static void SetGameSize(){
  var assembly=typeof(Editor).Assembly;var type=assembly.GetType("UnityEditor.GameViewSizes");
  var singleton=typeof(ScriptableSingleton<>).MakeGenericType(type);var instance=singleton.GetProperty("instance").GetValue(null);
  var groupType=assembly.GetType("UnityEditor.GameViewSizeGroupType");var group=type.GetMethod("GetGroup").Invoke(instance,new[]{EnumValue(groupType,0)});
  var sizeType=assembly.GetType("UnityEditor.GameViewSize");var modeType=assembly.GetType("UnityEditor.GameViewSizeType");
  var size=System.Activator.CreateInstance(sizeType,System.Reflection.BindingFlags.Instance|System.Reflection.BindingFlags.Public|System.Reflection.BindingFlags.NonPublic,null,new object[]{EnumValue(modeType,1),1600,1000,"DianPai 1600x1000"},null);
  group.GetType().GetMethod("AddCustomSize").Invoke(group,new[]{size});int index=(int)group.GetType().GetMethod("GetTotalCount").Invoke(group,null)-1;
  var view=EditorWindow.GetWindow(assembly.GetType("UnityEditor.GameView"));view.GetType().GetProperty("selectedSizeIndex",System.Reflection.BindingFlags.Instance|System.Reflection.BindingFlags.Public|System.Reflection.BindingFlags.NonPublic).SetValue(view,index);
 }
 static object EnumValue(System.Type t,int i)=>System.Enum.ToObject(t,i);
 [MenuItem("DianPai/Create Demo Scene")]
 public static void Create(){
  AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);
  var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
  var go=new GameObject("DianPai_Workstation");var demo=go.AddComponent<DianPaiDemo>();
  demo.productPrefab=AssetDatabase.LoadAssetAtPath<GameObject>("Assets/DianPai/Models/DianPai.fbx");
  if(!demo.productPrefab)throw new System.Exception("Missing FBX");
  demo.drumClips=new AudioClip[4];string[] names={"open_hat","closed_hat","clap","kick"};
  for(int i=0;i<4;i++){string path="Assets/DianPai/Audio/"+names[i]+".wav";var importer=(AudioImporter)AssetImporter.GetAtPath(path);var settings=importer.defaultSampleSettings;settings.loadType=AudioClipLoadType.DecompressOnLoad;settings.compressionFormat=AudioCompressionFormat.PCM;importer.defaultSampleSettings=settings;importer.SaveAndReimport();demo.drumClips[i]=AssetDatabase.LoadAssetAtPath<AudioClip>(path);}
  demo.uiAsset=AssetDatabase.LoadAssetAtPath<VisualTreeAsset>("Assets/DianPai/Resources/DianPai.uxml");
  demo.chineseFont=AssetDatabase.LoadAssetAtPath<Font>("Assets/DianPai/Resources/msyh.ttc");
  var camera=new GameObject("Main Camera");camera.tag="MainCamera";var cam=camera.AddComponent<Camera>();camera.AddComponent<AudioListener>();var extra=camera.AddComponent<UniversalAdditionalCameraData>();extra.renderPostProcessing=true;
  var light=new GameObject("Key Light");var l=light.AddComponent<Light>();l.type=LightType.Directional;l.intensity=1.5f;l.shadows=LightShadows.Soft;light.transform.rotation=Quaternion.Euler(45,-25,0);
  var fill=new GameObject("Fill Light");var f=fill.AddComponent<Light>();f.type=LightType.Directional;f.intensity=.45f;fill.transform.rotation=Quaternion.Euler(65,150,0);
  var volume=new GameObject("Global Volume").AddComponent<Volume>();volume.isGlobal=true;
  var profile=ScriptableObject.CreateInstance<VolumeProfile>();var tone=profile.Add<Tonemapping>();tone.mode.Override(TonemappingMode.ACES);var bloom=profile.Add<Bloom>();bloom.intensity.Override(.15f);bloom.threshold.Override(1.2f);
  AssetDatabase.CreateAsset(profile,"Assets/DianPai/Resources/DemoVolume.asset");volume.sharedProfile=profile;
  RenderSettings.ambientMode=AmbientMode.Flat;RenderSettings.ambientLight=new Color(.5f,.53f,.58f);
  PlayerSettings.companyName="DianPaiStudio";PlayerSettings.productName="点拍交互演示";PlayerSettings.runInBackground=true;
  PlayerSettings.defaultScreenWidth=1600;PlayerSettings.defaultScreenHeight=1000;PlayerSettings.fullScreenMode=FullScreenMode.Windowed;
  QualitySettings.SetQualityLevel(QualitySettings.names.Length-1,true);
  EditorSceneManager.SaveScene(scene,"Assets/Scenes/DianPaiDemo.unity");
  EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene("Assets/Scenes/DianPaiDemo.unity",true)};
  AssetDatabase.SaveAssets();Debug.Log("DIANPAI_SCENE_READY");
 }
 [MenuItem("DianPai/Build Windows")]
 public static void Build(){
  var output=Path.GetFullPath(Path.Combine(Application.dataPath,"../../Build/点拍演示.exe"));Directory.CreateDirectory(Path.GetDirectoryName(output));
  var report=BuildPipeline.BuildPlayer(new BuildPlayerOptions{scenes=new[]{"Assets/Scenes/DianPaiDemo.unity"},locationPathName=output,target=BuildTarget.StandaloneWindows64,options=BuildOptions.None});
  if(report.summary.result!=UnityEditor.Build.Reporting.BuildResult.Succeeded)throw new System.Exception("Build failed: "+report.summary.result);
  Debug.Log("DIANPAI_BUILD_READY "+output);
 }
}
