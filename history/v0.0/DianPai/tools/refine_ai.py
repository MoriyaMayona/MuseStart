from pathlib import Path
p=Path('DianPai/tools/test_deepseek.py');s=p.read_text(encoding='utf-8-sig');a=s.index("data=json.dumps(");b=s.index('\nr=urllib',a);s=s[:a]+'''import re
code=Path('DianPai/DianPaiUnity/Assets/DianPai/Scripts/DianPaiAI.cs').read_text(encoding='utf-8-sig')
rules=re.search(r'public const string Rules="([^"]+)"',code).group(1)
data=json.dumps({'model':c['model'],'messages':[{'role':'system','content':rules},{'role':'user','content':'当前乐段1，4/4，有效16步，BPM98。所有矩阵物理和内存均关闭。我想学摇滚，请给第一步。'}],'max_tokens':320,'thinking':{'type':'disabled'}}).encode()
'''+s[b:];p.write_text(s,encoding='utf-8')
p=Path('DianPai/DianPaiUnity/Assets/DianPai/Scripts/DianPaiCommands.cs');s=p.read_text(encoding='utf-8');s=s.replace('if(s=="")return;','if(s=="")return;if(ai&&ai.Busy)ai.Cancel();speaker.PauseForInput();');s=s.replace('if(s=="取消"){','if(s=="取消"){if(ai)ai.EndLesson();');p.write_text(s,encoding='utf-8')
