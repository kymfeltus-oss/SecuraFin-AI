param(
  [string]$ProjectId = '602271de-5acd-4396-ab62-097ba9511f52',
  [string]$AgentId = '9769866f-85f3-424f-831a-8f7191271a1c'
)

$ErrorActionPreference = 'Stop'
$base = 'https://api.securafinai.com'

$keyOutput = node --env-file=.env.admin scripts/admin.mjs key $ProjectId `
  'codex-local-session' `
  'memory:read,memory:write,audit:read,billing:manage' `
  90 | Out-String

if ($LASTEXITCODE -ne 0) {
  throw 'Project-key generation failed.'
}

$projectKey = [string](($keyOutput | ConvertFrom-Json).api_key)
if ($projectKey -notmatch '^sfmem_[A-Za-z0-9_-]{43}$') {
  throw 'Generated project key failed validation.'
}

$headers = @{
  Authorization = "Bearer $projectKey"
  'Content-Type' = 'application/json'
}

$body = @{
  label = 'codex-local-session'
  scopes = @('context:read','change:submit','change:read')
  expires_days = 90
} | ConvertTo-Json -Compress

$issued = Invoke-RestMethod `
  -Method POST `
  -Uri "$base/api/v1/agents/$AgentId/key" `
  -Headers $headers `
  -Body $body `
  -ErrorAction Stop

$agentKey = ([string]$issued.data.agent_key).Trim()
if ($agentKey -notmatch '^sfagt_[A-Za-z0-9_-]{43}$') {
  throw 'Issued agent key failed validation.'
}

$env:SECURAFIN_BASE_URL = $base
$env:SECURAFIN_PROJECT_KEY = $projectKey
$env:SECURAFIN_AGENT_KEY = $agentKey

node scripts/apiClient.mjs context | Out-Host
if ($LASTEXITCODE -ne 0) {
  throw 'Project context verification failed.'
}

node scripts/apiClient.mjs bootstrapAgent '{}' | Out-Host
if ($LASTEXITCODE -ne 0) {
  throw 'Agent bootstrap failed.'
}

Write-Host 'SecuraFin session configured and bootstrap verified.'
