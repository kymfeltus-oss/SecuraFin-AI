$ErrorActionPreference = 'Stop'
Write-Host 'SecuraFin-AI Project Memory API - Phase 3 upgrade'
if (!(Test-Path '.\package.json')) { throw 'Run this script from the SecuraFin-AI project root.' }
npm install
npm run db:migrate
npm run db:verify
npm test
Write-Host ''
Write-Host 'Phase 3 upgrade complete. Start with: npm run dev'
Write-Host 'Then run in a second terminal: npm run test:integration'
