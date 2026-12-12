"""Build fixed short labels using the same local Chinese voice (no AI)."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from guide_speech import GuideSpeech
root=Path(__file__).resolve().parents[1]
service=GuideSpeech(root/'tests/tmp/key-speech-build')
folder=root/'public/key-speech';folder.mkdir(parents=True,exist_ok=True)
names=['do','re','mi','fa','sol','la','si']
texts=[*[f'{i+1}，{names[i%7]}' for i in range(14)],*[f'和弦{i+1}' for i in range(8)],*[f'预设鼓组{i+1}' for i in range(3)],'手动矩阵',*[n+suffix for n in ['开镲','闭镲','拍手','底鼓'] for suffix in ['',*[str(i+1) for i in range(8)]]]]
for text in texts:
 path=folder/(text+'.wav')
 if not path.exists():path.write_bytes(service.render({'text':text}))
print('Built',len(texts),'fixed key labels')
