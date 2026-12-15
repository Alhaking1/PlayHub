# Manual APK build (no Gradle): aapt2 -> javac -> d8 -> aapt add -> zipalign -> apksigner
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot                     # QuoridorPro\
$m    = Join-Path $root 'android-manual'
$bt   = Join-Path $env:ANDROID_HOME 'build-tools\36.1.0'
$aj   = Join-Path $env:ANDROID_HOME 'platforms\android-36\android.jar'
$out  = Join-Path $root 'apkout'
$dest = Join-Path (Join-Path $root '..') 'PlayHub.apk'
$destLegacy = Join-Path (Join-Path $root '..') 'QuoridorPro-debug.apk'

New-Item -ItemType Directory -Force (Join-Path $m 'obj') | Out-Null
New-Item -ItemType Directory -Force $out | Out-Null

# refresh assets from www
Remove-Item -Recurse -Force (Join-Path $m 'assets\www') -ErrorAction SilentlyContinue
Copy-Item -Recurse -Force (Join-Path $root 'www') (Join-Path $m 'assets\www')

# AdMob classpath: every downloaded Mobile-Ads SDK jar (see fetch-sdk.js / sdk-prep.ps1)
$sdkjars = Join-Path $root 'sdk-jars'
$cp = "$aj;$sdkjars\*"

Write-Host '== [1/6] aapt package (v1: normalizes asset slashes) =='
$base = Join-Path $out 'app-unsigned-unaligned.apk'
Push-Location $m
& "$bt\aapt.exe" package -f -M AndroidManifest.xml -S res -A assets -I $aj -F $base
if ($LASTEXITCODE) { Pop-Location; throw 'aapt package failed' }
Pop-Location

Write-Host '== [2/7] javac =='
& javac -source 8 -target 8 -bootclasspath $aj -d (Join-Path $m 'obj') `
  -cp $cp (Get-ChildItem -Recurse (Join-Path $m 'src') -Filter *.java).FullName
if ($LASTEXITCODE) { throw 'javac failed' }

Write-Host '== [3/7] d8 (dex: app classes) =='
Push-Location $out
& "$bt\d8.bat" --release --min-api 26 --lib $aj --output . (Get-ChildItem -Recurse (Join-Path $m 'obj') -Filter *.class).FullName
if ($LASTEXITCODE) { Pop-Location; throw 'd8 failed' }
Pop-Location

Write-Host '== [3b/7] d8 (dex: AdMob SDK -> classes2..N, cached) =='
$sdkout = Join-Path $root 'sdkout'
$jarList = Get-ChildItem $sdkjars -Filter *.jar | Sort-Object Name
$marker  = Join-Path $root 'sdkopy.done'
$sig = ($jarList | ForEach-Object { $_.Name }) -join '`n'
if (-not (Test-Path $sdkout)) { New-Item -ItemType Directory -Force $sdkout | Out-Null }
if (-not (Test-Path $marker) -or ((Get-Content $marker -Raw -ErrorAction SilentlyContinue) -ne $sig)) {
  Push-Location $sdkout
  & "$bt\d8.bat" --release --min-api 26 --lib $aj --output . $jarList.FullName
  if ($LASTEXITCODE) { Pop-Location; throw 'sdk d8 failed' }
  Pop-Location
  Set-Content -Path $marker -Value $sig
}

Write-Host '== [4/7] add dex files (app classes.dex + sdk classes2..N) =='
Push-Location $out
& "$bt\aapt.exe" add $base 'classes.dex'
if ($LASTEXITCODE) { Pop-Location; throw 'aapt add failed' }
Pop-Location
if (Test-Path (Join-Path $root 'sdkout\classes.dex')) {
  $n = 2
  Get-ChildItem (Join-Path $root 'sdkout') -Filter 'classes*.dex' | Sort-Object Name | ForEach-Object {
    $name = 'classes' + $n + '.dex'
    Copy-Item $_.FullName (Join-Path $out $name) -Force
    Push-Location $out
    & "$bt\aapt.exe" add $base $name | Out-Null
    if ($LASTEXITCODE) { Pop-Location; throw "aapt add $name failed" }
    Pop-Location
    $n++
  }
}

Write-Host '== [5/7] zipalign =='
$aligned = Join-Path $out 'QuoridorPro-debug.apk'
& "$bt\zipalign.exe" -f 4 $base $aligned
if ($LASTEXITCODE) { throw 'zipalign failed' }

Write-Host '== [6/7] apksigner =='
$ks = Join-Path $env:USERPROFILE '.android\debug.keystore'
if (-not (Test-Path $ks)) {
  New-Item -ItemType Directory -Force (Split-Path $ks) | Out-Null
  & keytool -genkeypair -keystore $ks -storepass android -keypass android `
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 `
    -dname 'CN=Android Debug,O=Android,C=US'
  if ($LASTEXITCODE) { throw 'keytool failed' }
}
& "$bt\apksigner.bat" sign --ks $ks --ks-pass pass:android --key-pass pass:android $aligned
if ($LASTEXITCODE) { throw 'apksigner failed' }
& "$bt\apksigner.bat" verify $aligned

Copy-Item $aligned $dest -Force
Copy-Item $aligned $destLegacy -Force
Copy-Item $aligned (Join-Path $root 'QuoridorPro-debug.apk') -Force
Copy-Item $aligned (Join-Path $root 'PlayHub.apk') -Force
Write-Host ("SUCCESS: " + $dest)
