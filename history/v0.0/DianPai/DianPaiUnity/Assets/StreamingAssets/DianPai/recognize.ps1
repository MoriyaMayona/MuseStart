param([string]$InputFile,[string]$OutputFile)
$ErrorActionPreference='Stop'
try {
 Add-Type -AssemblyName System.Speech
 $info=@([System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers() | Where-Object { $_.Culture.Name -eq 'zh-CN' })
 if($info.Count -eq 0){throw '未安装Windows中文语音识别引擎，请先安装，或使用文字指令。'}
 $r=New-Object System.Speech.Recognition.SpeechRecognitionEngine($info[0])
 $choices=New-Object System.Speech.Recognition.Choices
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
 $r.LoadGrammar($grammar)
 $r.SetInputToWaveFile($InputFile)
 $result=$r.Recognize([TimeSpan]::FromSeconds(20))
 if($null -eq $result){$o=@{ok=$false;text='';confidence=0;error='没有识别到清晰指令，请重试或输入文字。'}}
 else {$o=@{ok=$true;text=$result.Text;confidence=$result.Confidence;error=''}}
 $r.Dispose()
 [IO.File]::WriteAllText($OutputFile,($o|ConvertTo-Json -Compress),[Text.Encoding]::UTF8)
} catch { [IO.File]::WriteAllText($OutputFile,(@{ok=$false;text='';confidence=0;error=$_.Exception.Message}|ConvertTo-Json -Compress),[Text.Encoding]::UTF8);exit 1 }
