from pathlib import Path
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Scripts/DianPaiSequencer.cs')
s=p.read_text(encoding='utf-8-sig')
s=s.replace('有效{ActiveSteps}步，播放已暂停");','有效{ActiveSteps}步，播放已暂停",true);')
s=s.replace('Mathf.RoundToInt(Song.volume*100)}");','Mathf.RoundToInt(Song.volume*100)}",true);')
s=s.replace('public void Save(){try{','public bool Save(){try{')
s=s.replace('File.Delete(tmp);dirty=false;}catch(Exception e){Debug.LogWarning("保存失败："+e.Message);}}','File.Delete(tmp);dirty=false;return true;}catch(Exception e){Debug.LogWarning("保存失败："+e.Message);Say("保存失败："+e.Message);return false;}}')
p.write_text(s,encoding='utf-8-sig')
