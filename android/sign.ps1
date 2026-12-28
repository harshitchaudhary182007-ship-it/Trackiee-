$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:LOCALAPPDATA 'TrackieeSigning'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$key = Join-Path $dir 'trackiee.p12'
$pass = Join-Path $dir 'password.dpapi'
$tools = "$env:LOCALAPPDATA/Android/Sdk/build-tools/37.0.0"
$release = Join-Path $PSScriptRoot 'build/outputs/apk/release'
$apk = Join-Path $release 'Trackiee.apk'
$unsigned = (Get-ChildItem $release -Filter '*unsigned.apk' | Select-Object -First 1).FullName
if (!$unsigned) { throw 'Run assembleRelease first' }
if (!(Test-Path $pass) -and !(Test-Path $key)) {
  $new = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
  ConvertTo-SecureString $new -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $pass
}
$env:TRACKIEE_PASS = [Net.NetworkCredential]::new('',(Get-Content $pass | ConvertTo-SecureString)).Password
try {
 if (!(Test-Path $key)) {
   keytool -genkeypair -keystore $key -storetype PKCS12 -storepass:env TRACKIEE_PASS -alias trackiee -keyalg RSA -keysize 3072 -validity 15000 -dname 'CN=Trackiee'
   if ($LASTEXITCODE) { throw 'Key creation failed' }
 }
 & "$tools/apksigner.bat" sign --ks $key --ks-pass env:TRACKIEE_PASS --out $apk $unsigned
 if ($LASTEXITCODE) {throw 'Signing failed'}
 $result = & "$tools/apksigner.bat" verify --verbose --print-certs $apk
 if ($LASTEXITCODE) {throw 'Verification failed'}
 $result
 $fingerprint = ($result | Select-String 'certificate SHA-256 digest: ([a-f0-9]{64})$').Matches[0].Groups[1].Value
 if ($fingerprint.Length -ne 64) {throw 'Missing certificate'}
 $formatted = ($fingerprint.ToUpperInvariant() -replace '(..)(?=.)','$1:')
 $target = @{namespace='android_app';package_name='app.trackiee.climb';sha256_cert_fingerprints=@($formatted)}
 ConvertTo-Json -Depth 6 -InputObject @(@{relation=@('delegate_permission/common.handle_all_urls');target=$target}) | Set-Content "$PSScriptRoot/assetlinks.json"
} finally { Remove-Item Env:TRACKIEE_PASS }
