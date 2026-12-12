param([string]$InputFile,[string]$OutputFile)
$ErrorActionPreference='Stop'
try {
 Add-Type -AssemblyName System.Speech
 $text=[IO.File]::ReadAllText($InputFile,[Text.Encoding]::UTF8)
 $s=New-Object System.Speech.Synthesis.SpeechSynthesizer
 $voices=@($s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -eq 'zh-CN' })
 if($voices.Count -gt 0){$s.SelectVoice($voices[0].VoiceInfo.Name)}
 $s.Rate=0
 $format=New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(24000,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
 $s.SetOutputToWaveFile($OutputFile,$format)
 $s.Speak($text)
 $s.Dispose()
} catch { [IO.File]::WriteAllText($OutputFile+'.error',$_.Exception.Message);exit 1 }
