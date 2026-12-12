from pathlib import Path
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Scripts/DianPaiSpeech.cs');s=p.read_text(encoding='utf-8-sig');line=' public bool Busy=>HasActivity||queue.Count>0||tutorial!=null&&!TutorialPaused;\n';s=s.replace(line+line,line);p.write_text(s,encoding='utf-8-sig')
