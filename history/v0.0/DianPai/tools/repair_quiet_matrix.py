from pathlib import Path
root=Path('DianPai/DianPaiUnity/Assets/DianPai')
p=root/'Scripts/DianPaiSequencer.cs'
s=p.read_text(encoding='utf-8');a=s.index(' public void SetStep(');b=s.index(' public void ToggleStep(',a)
s=s[:a]+''' // Matrix edits are intentionally silent, including disabled tail presses.
 public void SetStep(int r,int s,bool on){if(r<0||r>3||s<0||s>=ActiveSteps)return;Song.cells[Song.selected*64+r*16+s]=on;Change();}
 public void SetPhysicalStep(int r,int s,bool on){
  if(r<0||r>3||s<0||s>15)return;
  if(on&&s>=ActiveSteps)return;
  physicalCells[r*16+s]=on;
  if(s<ActiveSteps)SetStep(r,s,on);else Change();
 }
'''+s[b:];p.write_text(s,encoding='utf-8')
p=root/'Scripts/DianPaiLessons.cs';s=p.read_text(encoding='utf-8');s=s.replace('float checkAt;bool checkPending,completed;','bool completed;');s=s.replace('engine.Changed+=()=>{if(Practising){checkPending=true;checkAt=Time.unscaledTime+.18f;}};','');s=s.replace(';checkPending=false;', ';');s=s.replace(' void Update(){if(checkPending&&Time.unscaledTime>=checkAt){checkPending=false;Hint();}}\n','');p.write_text(s,encoding='utf-8')
p=root/'Scripts/DianPaiDemo.cs';s=p.read_text(encoding='utf-8');a=s.index(' void SpeakFocus(){');b=s.index('\n',a);s=s[:a]+' void SpeakFocus(){focusStep=Mathf.Clamp(focusStep,0,engine.ActiveSteps-1); /* Matrix navigation remains silent; ask explicitly for guidance. */ }'+s[b:];p.write_text(s,encoding='utf-8')
p=root/'Scripts/DianPaiCommands.cs';s=p.read_text(encoding='utf-8').replace('浅灰键下沉表示物理按键开启','这六十四枚鼓点键操作时不自动播报；跟练时可说下一步或检查按键获得提示。浅灰键下沉表示物理按键开启');p.write_text(s,encoding='utf-8')
p=root/'Editor/DianPaiV2Checks.cs';s=p.read_text(encoding='utf-8');needle='   lesson.Begin(0);';s=s.replace(needle,'''   int feedback=0; e.Feedback+=_=>feedback++; e.AdjustmentFeedback+=_=>feedback++;
   for(int r=0;r<4;r++)for(int t=0;t<16;t++){e.SetPhysicalStep(r,t,true);if(!e.PhysicalGet(r,t)||!e.Get(0,r,t))throw new Exception("矩阵数据未更新");e.SetPhysicalStep(r,t,false);}
   e.Song.numerator=3;e.SetPhysicalStep(0,15,true);e.SetPhysicalStep(0,15,false);e.Song.numerator=4;
   if(feedback!=0)throw new Exception("矩阵触发了语音反馈");checks++;
'''+needle);s=s.replace('   e.SetPhysicalStep(0,0,true);lesson.Hint();','   feedback=0;e.SetPhysicalStep(0,0,true);if(feedback!=0)throw new Exception("跟练按键自动播报");checks++;lesson.Hint();');p.write_text(s,encoding='utf-8')
p=Path('DianPai/README.md');s=p.read_text(encoding='utf-8');s=s.replace('逐步提示应按下的行和步数。可说','在主动询问时提示应按下的行和步数。64枚矩阵键按下、复位、禁用步操作和跟练按键均不触发自动播报；键盘方向键移动焦点也保持安静。可说');p.write_text(s,encoding='utf-8')
