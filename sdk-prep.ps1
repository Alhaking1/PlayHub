# Extract classes.jar from every downloaded AAR into sdk-jars (prep for javac/d8)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$sdk  = Join-Path $root 'sdk'
$jd   = Join-Path $root 'sdk-jars'
Remove-Item -Recurse -Force $jd -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force $jd | Out-Null
Get-ChildItem $sdk -Filter *.aar | ForEach-Object {
  $tmp = Join-Path $root ('tmp-aar-' + $_.BaseName)
  Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
  Copy-Item $_.FullName ($tmp + '.zip') -Force
  Expand-Archive ($tmp + '.zip') $tmp -Force
  $cj = Join-Path $tmp 'classes.jar'
  if (Test-Path $cj) {
    Copy-Item $cj (Join-Path $jd ($_.BaseName + '.jar')) -Force
  }
  Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
  if (-not (Test-Path ($tmp + '.zip'))) {} else { Remove-Item -Force ($tmp + '.zip') -ErrorAction SilentlyContinue }
}
Get-ChildItem $jd | ForEach-Object { $_.Name }
