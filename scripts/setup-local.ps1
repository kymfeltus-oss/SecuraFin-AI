$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Run-Native { param([string]$Exe, [string[]]$Arguments) & $Exe @Arguments; if ($LASTEXITCODE -ne 0) { throw "$Exe failed with exit $LASTEXITCODE" } }
if ((Test-Path .env.local) -xor (Test-Path .env.admin)) { throw 'Only one environment file exists. Review before continuing.' }
if (!(Test-Path .env.local)) {
  function New-Secret { $b = New-Object byte[] 32; $rng = [Security.Cryptography.RandomNumberGenerator]::Create(); try { $rng.GetBytes($b) } finally { $rng.Dispose() }; return ([BitConverter]::ToString($b)).Replace('-','').ToLowerInvariant() }
  $admin = New-Secret; $runtime = New-Secret
  $url = "postgresql://sf_memory_app:${runtime}@127.0.0.1:5447/securafin_memory"
  Set-Content -Encoding ascii .env.local "DATABASE_URL=$url"
  Set-Content -Encoding ascii .env.admin @("POSTGRES_PASSWORD=$admin", "RUNTIME_DB_PASSWORD=$runtime", "ADMIN_DATABASE_URL=postgresql://postgres:${admin}@127.0.0.1:5447/securafin_memory", "DATABASE_URL=$url")
}
Run-Native -Exe 'npm.cmd' -Arguments @('install')
Run-Native -Exe 'docker' -Arguments @('compose','--env-file','.env.admin','up','-d','--wait')
Run-Native -Exe 'npm.cmd' -Arguments @('run','db:setup')
Run-Native -Exe 'npm.cmd' -Arguments @('run','db:verify')
Run-Native -Exe 'npm.cmd' -Arguments @('test')
Write-Host 'Local setup complete. Next: npm run project:create -- "My organization" "My first application"'
