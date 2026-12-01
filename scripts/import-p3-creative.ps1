param([Parameter(Mandatory=$true)][string]$Zip)
$ErrorActionPreference='Stop'
function Run([scriptblock]$Command) { & $Command; if ($LASTEXITCODE -ne 0) { throw "Command failed ($LASTEXITCODE): $Command" } }
$root = (& git rev-parse --show-toplevel)
if ($LASTEXITCODE -ne 0) { throw 'Run from a Glasslight checkout.' }
Set-Location $root
if ((& git branch --show-current) -ne 'f1/p3-foundation') { throw 'Switch to f1/p3-foundation first.' }
if ((& git status --porcelain)) { throw 'Working tree is not clean. Preserve existing work first.' }
$zipPath=(Resolve-Path -LiteralPath $Zip).Path
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $zipPath).Hash.ToLowerInvariant() -ne '9529615254ebd549a0f6196eebb3eb27ad0417d67f479c14bb3139f7fc2c90af') { throw 'ZIP is not the exact approved creative package.' }
Run { git pull --ff-only origin f1/p3-foundation }
$dest=Join-Path $root 'creative/p3'
if (Test-Path -LiteralPath $dest) { throw 'creative/p3 already exists; refusing to overwrite.' }
$temp=Join-Path ([System.IO.Path]::GetTempPath()) ('glasslight-p3-'+[guid]::NewGuid())
try {
 Expand-Archive -LiteralPath $zipPath -DestinationPath $temp
 $source=Join-Path $temp 'glasslight-p3-creative'
 New-Item -ItemType Directory -Path (Split-Path $dest) -Force | Out-Null
 Move-Item -LiteralPath $source -Destination $dest
} finally { if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Recurse -Force } }
Run { node scripts/verify-p3-creative.mjs }
Run { npm ci }
Run { npm run verify:p3:integrated }
Run { git add -- creative/p3 }
Run { git commit -m 'F1: import approved original creative package v1.0.0-gpt' }
Run { git push origin f1/p3-foundation }
Write-Host 'Assets committed and pushed. Inspect PR #7 CI before claiming integrated verification.'
