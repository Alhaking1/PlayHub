# Waits for the phone, installs the patched build, then captures AdMob logs
$ErrorActionPreference = 'SilentlyContinue'
$adb = "$env:ANDROID_HOME\platform-tools\adb.exe"
$log = Join-Path $PSScriptRoot 'device-results.txt'
'waiting for device...' | Out-File $log -Encoding utf8

for ($i = 0; $i -lt 720; $i++) {
  & $adb start-server 2>$null | Out-Null
  $d = (& $adb devices) -match '\tdevice$'
  if ($d) { break }
  Start-Sleep 5
}
if (-not $d) { 'DEVICE NEVER CAME BACK' | Out-File $log -Append -Encoding utf8; exit 1 }

'connected, installing...' | Out-File $log -Append -Encoding utf8
& $adb install -r (Join-Path (Split-Path $PSScriptRoot -Parent) 'QuoridorPro-debug.apk') 2>&1 | Out-File $log -Append -Encoding utf8

& $adb shell am force-stop com.quoridorstudio.quoridorpro
& $adb logcat -c
& $adb shell am start -n com.quoridorstudio.quoridorpro/.MainActivity
Start-Sleep 30
$pid0 = (& $adb shell pidof com.quoridorstudio.quoridorpro).Trim()
"PID: $pid0" | Out-File $log -Append -Encoding utf8
& $adb forward --remove tcp:9222 2>$null
& $adb forward tcp:9222 "localabstract:webview_devtools_remote_$pid0" | Out-File $log -Append -Encoding utf8
& $adb logcat -d | Select-String -Pattern 'AAA|Ad failed|onAdLoaded|gmob' -SimpleMatch:$false | Select-Object -First 14 |
  ForEach-Object { $l = $_.Line.Trim(); if ($l.Length -gt 320) { $l = $l.Substring(0, 320) }; $l } |
  Out-File $log -Append -Encoding utf8
'DONE' | Out-File $log -Append -Encoding utf8
