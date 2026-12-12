from pathlib import Path
folder=Path('DianPai/DianPaiUnity/Assets/StreamingAssets/DianPai')
def cn(n):
 if n<10:return '零一二三四五六七八九'[n]
 if n<100:return ('' if n//10==1 else cn(n//10))+'十'+(cn(n%10) if n%10 else '')
 return cn(n//100)+'百'+('零'+cn(n%100) if 0<n%100<10 else cn(n%100) if n%100 else '')
phrases=['播放','暂停','从头播放','介绍键盘','功能说明','继续教程','暂停教程','停止教程','开始跟练','下一步','检查按键','怎么复位','当前状态','保存作品','导出作品','打开最近保存','确认打开最近保存','清空当前乐段','确认清空','取消','关闭节拍器','开启节拍器','打开节拍器','关闭播报','开启播报','学习摇滚','我想学习摇滚','学习流行音乐','学习电子舞曲','我想学习电子舞曲','重新试听','在这个乐段第一第五第九第十三步加入底鼓']
for name in ['开镲','闭镲','拍手','底鼓']:phrases+=['试听'+name,'独听'+name]
for n in range(40,241):phrases+=['把速度调到每分钟'+cn(n)+'拍','速度'+cn(n),'每分钟'+cn(n)+'拍']
for n in range(1,25):phrases+=['切换到第'+cn(n)+'个乐段','选择第'+cn(n)+'个乐段']
(folder/'commands.txt').write_text('\n'.join(phrases),encoding='utf-8-sig')
p=folder/'recognize.ps1';s=p.read_text(encoding='utf-8-sig');s=s.replace(' $grammar=New-Object System.Speech.Recognition.DictationGrammar\n $r.LoadGrammar($grammar)', ''' $choices=New-Object System.Speech.Recognition.Choices
 $phrases=[IO.File]::ReadAllLines((Join-Path $PSScriptRoot 'commands.txt'),[Text.Encoding]::UTF8)
 $choices.Add([string[]]$phrases)
 $builder=New-Object System.Speech.Recognition.GrammarBuilder
 $builder.Culture=$info[0].Culture
 $builder.Append($choices)
 $commands=New-Object System.Speech.Recognition.Grammar($builder)
 $commands.Priority=100
 $r.LoadGrammar($commands)
 $grammar=New-Object System.Speech.Recognition.DictationGrammar
 $grammar.Weight=0.05
 $r.LoadGrammar($grammar)''');p.write_text(s,encoding='utf-8-sig')
