$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)

if (!(Test-Path '.env.admin')) { throw '.env.admin is missing. Run this only in the existing SecuraFin-AI project.' }
if (!(Test-Path '.env.local')) { throw '.env.local is missing. Run this only in the existing SecuraFin-AI project.' }

Write-Host 'Installing pinned Phase 2 dependencies...'
npm install
if ($LASTEXITCODE -ne 0) { throw 'npm install failed' }

Write-Host 'Applying additive database migration 002...'
npm run db:migrate
if ($LASTEXITCODE -ne 0) { throw 'database migration failed' }

Write-Host 'Verifying runtime role and forced RLS...'
npm run db:verify
if ($LASTEXITCODE -ne 0) { throw 'database verification failed' }

Write-Host 'Running Phase 2 unit tests...'
npm test
if ($LASTEXITCODE -ne 0) { throw 'unit tests failed' }

Write-Host ''
Write-Host 'Phase 2 upgrade complete.'
Write-Host 'Next: npm run dev'
Write-Host 'Then in a second PowerShell: npm run test:integration'
