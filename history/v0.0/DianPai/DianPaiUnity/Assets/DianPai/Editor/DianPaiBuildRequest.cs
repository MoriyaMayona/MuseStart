using System;
using System.IO;
using UnityEditor;
using UnityEngine;

// A persisted request survives domain reload, so Pipeline eval assemblies are absent at build time.
[InitializeOnLoad] public static class DianPaiBuildRequest {
 static double readyAt;
 static DianPaiBuildRequest(){EditorApplication.update+=Poll;readyAt=EditorApplication.timeSinceStartup+4;}
 static void Poll(){
  string request=Path.GetFullPath(Path.Combine(Application.dataPath,"../dianpai-build.request"));
  if(!File.Exists(request)||EditorApplication.isPlayingOrWillChangePlaymode||EditorApplication.isCompiling||EditorApplication.isUpdating||EditorApplication.timeSinceStartup<readyAt)return;
  File.Delete(request);
  try{DianPaiBuild.Build();File.WriteAllText(Path.GetFullPath(Path.Combine(Application.dataPath,"../../exports/build-result.txt")),"SUCCESS");}
  catch(Exception e){File.WriteAllText(Path.GetFullPath(Path.Combine(Application.dataPath,"../../exports/build-result.txt")),e.ToString());Debug.LogException(e);}
 }
}

// Quiet matrix release: 2026-10-22.

// DeepSeek teaching release.

// Persisted teaching agent release.
