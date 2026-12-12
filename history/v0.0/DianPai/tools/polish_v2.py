from pathlib import Path
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Scripts/DianPaiDemo.cs');s=p.read_text(encoding='utf-8-sig');key='  Button(options,"导出目录",()=>{System.IO.Directory.CreateDirectory(exporter.ExportRoot);Application.OpenURL(new Uri(exporter.ExportRoot).AbsoluteUri);});';
if key not in s:s=s.replace('  lanButton=Button(options,',key+'\n  lanButton=Button(options,')
p.write_text(s,encoding='utf-8-sig')
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Scripts/DianPaiHardware.cs');s=p.read_text(encoding='utf-8-sig');key='  if(m.type=="narration.set"&&commands!=null&&(m.value==0||m.value==1)){commands.speaker.SetEnabled(m.value==1);return true;}';
if key not in s:s=s.replace('  if(m.type=="button"&&commands!=null)',key+'\n  if(m.type=="button"&&commands!=null)')
p.write_text(s,encoding='utf-8-sig')
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Scripts/DianPaiLessons.cs');s=p.read_text(encoding='utf-8-sig').replace('routine=null;demo.Stop();Presenting=false;Paused=false;Practising=true;','routine=null;demo.Stop();speech.PauseForInput();Presenting=false;Paused=false;Practising=true;');p.write_text(s,encoding='utf-8-sig')
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Scripts/DianPaiRecognition.cs');s=p.read_text(encoding='utf-8-sig').replace('void Update(){if(Recording&&Microphone.GetPosition(device)>=recording.samples-1600)End();','void Update(){if(Recording&&(!Microphone.IsRecording(device)||Microphone.GetPosition(device)>=recording.samples-1600))End();');p.write_text(s,encoding='utf-8-sig')
