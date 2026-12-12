param([string]$Port='COM3',[switch]$Probe)
$ErrorActionPreference='Stop'
$udp = [System.Net.Sockets.UdpClient]::new()
$udp.Connect('127.0.0.1',15160)
$udp.Client.ReceiveTimeout=400
$script:sequence=0
$session='fourkeys-'+[Guid]::NewGuid().ToString('N')
function Request($fields) {
  $script:sequence++
  $fields.v=1; $fields.session=$session; $fields.seq=$script:sequence
  $bytes=[Text.Encoding]::UTF8.GetBytes(($fields | ConvertTo-Json -Compress))
  for($attempt=0;$attempt -lt 5;$attempt++) {
    [void]$udp.Send($bytes,$bytes.Length)
    $deadline=[DateTime]::UtcNow.AddMilliseconds(600)
    while([DateTime]::UtcNow -lt $deadline) {
      try {
        $remote=[Net.IPEndPoint]::new([Net.IPAddress]::Any,0)
        $reply=[Text.Encoding]::UTF8.GetString($udp.Receive([ref]$remote)) | ConvertFrom-Json
        if($reply.ack -eq $script:sequence) {
          if($reply.status -eq 'rejected') {throw "Unity rejected input: $($reply.error)"}
          return $reply
        }
      } catch [Net.Sockets.SocketException] { }
    }
  }
  throw 'Unity did not acknowledge input. Start DianPai demo; keep hardware in local test mode.'
}
$serial=$null
try {
  $state=Request @{type='hello'}
  Write-Output "UNITY CONNECTED: pattern=$($state.selected+1), activeSteps=$($state.activeSteps)"
  if($Probe) {return}
  if($state.activeSteps -lt 13) {throw 'Select 4/4 (16 steps) before starting this test.'}
  $serial=[IO.Ports.SerialPort]::new($Port,115200,[IO.Ports.Parity]::None,8,[IO.Ports.StopBits]::One)
  $serial.ReadTimeout=200; $serial.WriteTimeout=1000
  $serial.DtrEnable=$false; $serial.RtsEnable=$false
  $serial.Open()
  $serial.RtsEnable=$true
  Start-Sleep -Milliseconds 100
  $serial.RtsEnable=$false
  Write-Output "SERIAL CONNECTED: $Port. KEY1/2/3/4 -> kick steps 1/5/9/13. Ctrl+C to stop."
  Start-Sleep -Milliseconds 1800
  $serial.Write('s')
  $pins=@(4,5,6,7); $steps=@(0,4,8,12)
  $buffer=""; $lastQuery=[DateTime]::UtcNow; $lastValues=@{}
  while($true) {
    if(([DateTime]::UtcNow-$lastQuery).TotalSeconds -ge 2) {$serial.Write('s');$lastQuery=[DateTime]::UtcNow}
    $buffer += $serial.ReadExisting()
    $newline=$buffer.IndexOf("`n")
    if($newline -lt 0) {Start-Sleep -Milliseconds 10;continue}
    $line=$buffer.Substring(0,$newline).Trim()
    $buffer=$buffer.Substring($newline+1)
    Write-Output ("SERIAL RAW: "+$line)
    if($line -match '^KEY([1-4]) GPIO(\d+) = (CLOSED|OPEN) \(([01])\)$') {
      $index=[int]$Matches[1]-1
      if([int]$Matches[2] -ne $pins[$index]) {throw "Unexpected GPIO: $line"}
      $value=if($Matches[3] -eq 'CLOSED'){1}else{0}
      if($lastValues.ContainsKey($index) -and $lastValues[$index] -eq $value) {continue}
      $reply=Request @{type='step.set';track=3;step=$steps[$index];value=$value}
      $expected=[string]$value
      if(([string]$reply.physicalCells)[48+$steps[$index]].ToString() -ne $expected) {throw 'Unity physical state verification failed'}
      $lastValues[$index]=$value
      Write-Output "$(Get-Date -Format HH:mm:ss) $line -> kick step $($steps[$index]+1) = $value [ACK $($reply.ack)]"
    }
  }
} catch {
  Write-Output "ERROR: $($_.Exception.Message)"
  Write-Output 'If COM3 is busy, close Arduino Serial Monitor / Serial Plotter, then restart this bridge.'
  exit 1
} finally {
  if($null -ne $serial) {$serial.Dispose()}
  $udp.Dispose()
}



