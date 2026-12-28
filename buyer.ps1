param(
  [Parameter(Position=0)]
  [ValidateRange(1,10000)]
  [int]$Count = 1,
  [switch]$LocalTest
)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$sha = [Security.Cryptography.SHA256]::Create()
try {
  $bytes = New-Object byte[] 16
  $codes = New-Object 'System.Collections.Generic.List[string]'
  $hashes = New-Object 'System.Collections.Generic.List[string]'
  for ($i = 0; $i -lt $Count; $i++) {
    $rng.GetBytes($bytes)
    $code = [BitConverter]::ToString($bytes).Replace("-","")
    $hash = [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($code))).Replace("-","").ToLowerInvariant()
    $codes.Add(($code -replace '(.{4})(?=.)','$1-'))
    $hashes.Add("('$hash')")
  }
  $folder = if ($LocalTest) { 'tmp/test-codes' } else { 'private' }
  $target = if ($LocalTest) { '--local' } else { '--remote' }
  New-Item -ItemType Directory -Force -Path $folder | Out-Null
  $id = [Guid]::NewGuid().ToString('N').Substring(0,12)
  $file = "$folder/Trackiee-$Count-$id.txt"
  $pending = "$file.pending"
  if ($Count -eq 1) {
    "Trackiee activation code`n$($codes[0])`nhttps://trackiee-climb-27.lumina-shop.workers.dev/" | Set-Content -Encoding ascii $pending
  } else {
    $codes | Set-Content -Encoding ascii $pending
  }
  # Only hashes go to D1. Keep the original list private until all inserts succeed.
  for ($i = 0; $i -lt $Count; $i += 75) {
    $n = [Math]::Min(75, $Count - $i)
    $values = $hashes.GetRange($i,$n) -join ','
    $result = wrangler.cmd d1 execute trackiee-climb-27 $target --json --command "INSERT INTO members(code_hash) VALUES $values RETURNING 1 AS inserted"
    if ($LASTEXITCODE -ne 0 -or ($result | ConvertFrom-Json)[0].results.Count -ne $n) {
      throw "Batch incomplete. Do not distribute $pending."
    }
  }
  Move-Item -LiteralPath $pending -Destination $file
  Write-Output $file
} finally {
  $rng.Dispose()
  $sha.Dispose()
  Pop-Location
}

