import json,urllib.request,urllib.error
from pathlib import Path
c=json.loads(Path('DianPai/.local/deepseek.json').read_text(encoding='utf-8-sig'))
import re
code=Path('DianPai/DianPaiUnity/Assets/DianPai/Scripts/DianPaiAI.cs').read_text(encoding='utf-8-sig')
rules=re.search(r'public const string Rules="([^"]+)"',code).group(1)
data=json.dumps({'model':c['model'],'messages':[{'role':'system','content':rules},{'role':'user','content':'当前乐段1，4/4，有效16步，BPM98。所有矩阵物理和内存均关闭。我想学摇滚，请给第一步。'}],'max_tokens':320,'thinking':{'type':'disabled'}}).encode()

r=urllib.request.Request('https://api.deepseek.com/chat/completions',data=data,headers={'Content-Type':'application/json','Authorization':'Bearer '+c['apiKey']})
try:
 with urllib.request.urlopen(r,timeout=50) as f: x=json.load(f)
 out={'ok':True,'model':x.get('model'),'reply':x['choices'][0]['message']['content']};Path('DianPai/exports/deepseek-smoke.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(out,ensure_ascii=False))
except urllib.error.HTTPError as e: print('HTTP',e.code)
except Exception as e: print(type(e).__name__)
