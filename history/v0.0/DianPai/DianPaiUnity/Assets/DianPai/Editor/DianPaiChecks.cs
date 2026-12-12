using System;
using UnityEngine;
public static class DianPaiChecks {
 public static string Run(){
  var go=new GameObject("Temporary_Core_Checks");var e=go.AddComponent<DianPaiSequencer>();e.enabled=false;e.Song=new DianPaiSong();int count=0;
  try{
   Check(e.ActiveSteps==16&&Near(e.StepSeconds,60.0/98),"4/4 timing");count++;
   e.Song.numerator=3;Check(e.ActiveSteps==15,"3/4 active steps");count++;
   e.SetStep(0,15,true);Check(!e.Get(0,0,15),"disabled input");count++;
   e.Song.numerator=6;e.Song.denominator=8;Check(e.ActiveSteps==12&&Near(e.StepSeconds,30.0/98),"6/8 timing");count++;
   e.Song.numerator=4;e.Song.denominator=4;e.SetStep(3,0,true);e.Select(1);Check(!e.Get(1,3,0)&&e.Get(0,3,0),"independent segments");count++;
   e.Page(1);Check(e.Song.selected==1&&e.Song.group==1,"paging does not select");count++;
   e.SetDetent("level",true);float volume=e.Song.volume;e.Rotate("level",1);Check(e.Song.volume==volume&&e.Song.bpm==99,"encoder isolation");count++;
   e.Restart();Check(e.Playing,"restart starts playback");count++;
   e.Pause();Check(!e.Playing,"pause");count++;
   bool rejected=false;try{var bad=new DianPaiSong();bad.denominator=3;DianPaiSequencer.Validate(bad);}catch(ArgumentException){rejected=true;}Check(rejected,"reject invalid song");count++;
   e.SetPhysicalStep(3,0,true);e.ClearCurrent();Check(e.PhysicalGet(3,0)&&!e.Get(e.Song.selected,3,0),"clear memory does not release mechanical latch");count++;
   Check(e.MismatchCount>0&&e.DescribeAlignment().Contains("复位"),"manual reset guidance");count++;
   e.ToggleStep(3,0);Check(!e.PhysicalGet(3,0)&&!e.Get(e.Song.selected,3,0),"manual release does not re-add cleared beat");count++;
   e.SetStep(0,1,true);Check(!e.PhysicalGet(0,1),"software edit cannot move physical key");count++;
   e.SetPhysicalStep(2,2,true);e.Select(2);Check(e.PhysicalGet(2,2),"segment selection cannot release physical key");count++;
   e.Song.numerator=3;e.SetPhysicalStep(0,15,true);Check(!e.PhysicalGet(0,15),"disabled tail does not accept a new latch press");count++;
   return "PASS "+count+" core checks";
  }finally{UnityEngine.Object.DestroyImmediate(go);}
 }
 static bool Near(double a,double b)=>Math.Abs(a-b)<1e-8;
 static void Check(bool condition,string message){if(!condition)throw new Exception("FAIL: "+message);}
}
