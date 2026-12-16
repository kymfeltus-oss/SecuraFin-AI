# Client Onboarding Runbook

This runbook is grounded in the current v0.3.0 operator CLI and API routes. The operator CLI provisions database state and **project** credentials. Protected components, rules and **agent** identities are created through the HTTP API because `scripts/admin.mjs` does not contain commands for those resources.

## 0. Operating rules

- Never paste `sfmem_...` or `sfagt_...` credentials into tickets, chat logs or source control.
- The database stores credential digests; the plaintext key is shown only when issued.
- Project and agent keys are intentionally not interchangeable.
- Use a new key before revoking an old key during planned rotation.
- Treat `allowed` from change validation as a pre-change result, **not** production execution authorization.

---

## 1. New installation

```powershell
Set-Location 'C:\Users\kymfe\OneDrive\Desktop\API\SecuraFin-AI'
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\setup-local.ps1
npm run db:verify
```

Expected verification message:

```text
Runtime role and forced RLS verified
```

## 2. Provision organization, project and initial project key

```powershell
npm run project:create -- "CLIENT ORGANIZATION" "CLIENT PROJECT"
```

The command prints JSON containing:

- `tenant_id`
- project-key `id`
- `project_id`
- `scopes`
- `expires_at`
- one-time `api_key`

Store the key in the client's approved secret manager or secure local credential store.

## 3. Create a scoped replacement project key

Syntax implemented by `scripts/admin.mjs`:

```powershell
npm run key:create -- "<project_id>" "<label>" "<comma-separated-scopes>" <days>
```

Valid project scopes:

- `memory:read`
- `memory:write`
- `audit:read`

Example:

```powershell
npm run key:create -- `
  "<project_id>" `
  "client-owner-90d" `
  "memory:read,memory:write,audit:read" `
  90
```

Expiration must be 1–365 days.

## 4. Verify a project key before handoff

```powershell
$base = 'http://127.0.0.1:4320'
$projectKey = 'sfmem_REPLACE_LOCALLY'

Invoke-RestMethod `
  -Method GET `
  -Uri "$base/api/v1/context" `
  -Headers @{ Authorization = "Bearer $projectKey" }
```

## 5. Create the approved project baseline

Use `POST /api/v1/memory` with the project key.

Example protected component:

```powershell
$headers = @{
  Authorization = "Bearer $projectKey"
  'Content-Type' = 'application/json'
}

$body = @{
  slug = 'payments'
  kind = 'protected_component'
  title = 'Payment processing'
  content = @{
    purpose = 'Payment creation, confirmation and reconciliation boundary'
    change_policy = 'Acknowledge protection and require review before destructive or replacement changes'
  }
  source = 'client-onboarding'
  reason = 'Create approved protected-component baseline'
  tags = @('payments','financial')
  approval_state = 'approved'
  importance = 5
  agent_visible = $true
} | ConvertTo-Json -Depth 10

Invoke-RestMethod -Method POST -Uri "$base/api/v1/memory" -Headers $headers -Body $body
```

Repeat as needed for:

- `architecture`
- `business_rule`
- `decision`
- `design_standard`
- `protected_component`
- `test_requirement`
- `security_requirement`
- `integration`
- `operational_note`
- `requirement`

### Recommended minimum commercial baseline

For each client project, capture at least:

1. one architecture overview;
2. critical protected components;
3. non-negotiable business rules;
4. security requirements;
5. required regression/test controls;
6. integration boundaries;
7. known implementation decisions.

Set `approval_state='approved'` only after the client accepts the record as authoritative.

## 6. Register a coding agent

Agent provisioning is an HTTP operation, not an `admin.mjs` command.

```powershell
$agentBody = @{
  name = 'Codex - Client Project'
  provider = 'openai'
  external_ref = 'client-primary-coding-agent'
  allowed_kinds = @(
    'architecture','business_rule','decision','design_standard',
    'protected_component','test_requirement','security_requirement',
    'integration','operational_note','requirement'
  )
  min_importance = 1
  max_context_records = 100
  key_label = 'primary-agent-90d'
  key_scopes = @('context:read','change:submit','change:read')
  expires_days = 90
} | ConvertTo-Json -Depth 10

$agentCreated = Invoke-RestMethod `
  -Method POST `
  -Uri "$base/api/v1/agents" `
  -Headers $headers `
  -Body $agentBody

$agentId = $agentCreated.data.agent.id
$agentKey = $agentCreated.data.credential.agent_key
```

Valid agent scopes:

- `context:read`
- `change:submit`
- `change:read`

## 7. Bootstrap smoke test

```powershell
$agentHeaders = @{
  Authorization = "Bearer $agentKey"
  'Content-Type' = 'application/json'
}

$bootstrap = Invoke-RestMethod `
  -Method POST `
  -Uri "$base/api/v1/agent/bootstrap" `
  -Headers $agentHeaders `
  -Body '{}'

$bootstrap.data | ConvertTo-Json -Depth 12
```

Verify:

- expected project ID;
- expected agent identity;
- approved context only;
- protected components present;
- `context_fingerprint` is returned;
- record count does not exceed the agent policy.

## 8. Release-gate test — blocked

```powershell
$fingerprint = $bootstrap.data.context_fingerprint

$intentBody = @{
  title = 'Replace payment processing'
  summary = 'Proposed replacement of the current payment processing boundary.'
  context_fingerprint = $fingerprint
  changes = @(
    @{
      component = 'payments'
      action = 'replace'
      description = 'Replace the existing payment processing implementation.'
      memory_refs = @('payments')
      tags = @('payments','financial')
    }
  )
  acknowledged_protections = @()
} | ConvertTo-Json -Depth 10

$intent = Invoke-RestMethod `
  -Method POST `
  -Uri "$base/api/v1/agent/change-intents" `
  -Headers $agentHeaders `
  -Body $intentBody

$intentId = $intent.data.id

$validation = Invoke-RestMethod `
  -Method POST `
  -Uri "$base/api/v1/agent/change-intents/$intentId/validate" `
  -Headers $agentHeaders `
  -Body '{}'

$validation.data | ConvertTo-Json -Depth 12
```

Expected result: `status = blocked` with `payments` in `unacknowledged_protections`.

## 9. Release-gate test — review required

Submit a new change intent using the same current fingerprint, but include:

```powershell
acknowledged_protections = @('payments')
```

A protected change that has been acknowledged should return `review_required`. That result is evidence that the control was recognized; it is not execution authorization.

## 10. Stale-context test

1. Bootstrap the agent and save fingerprint A.
2. Update or create approved agent-visible memory through the project API.
3. Submit a change intent using fingerprint A.
4. Validate it.

Expected result: `blocked` with `stale_context = true` and a message instructing the agent to bootstrap again.

## 11. MCP contract validation

With the agent key:

```powershell
Invoke-RestMethod `
  -Method GET `
  -Uri "$base/api/v1/agent/mcp/manifest" `
  -Headers @{ Authorization = "Bearer $agentKey" }
```

The current v0.3.0 endpoint returns an adapter manifest. It is **not** itself an MCP transport.

See `MCP-CLIENT-CONNECTION.md` before configuring Claude, Cursor or Codex.

## 12. Rotate a project key

Create the replacement first:

```powershell
npm run key:create -- `
  "<project_id>" `
  "replacement-key" `
  "memory:read,memory:write,audit:read" `
  90
```

Verify the replacement with `GET /api/v1/context`, then revoke the old key using the old **key id**, not the plaintext key:

```powershell
npm run key:revoke -- "<old_key_id>"
```

Expected output:

```text
Key revoked
```

## 13. Rotate an agent key

Agent keys are issued through:

```text
POST /api/v1/agents/{id}/key
```

Example:

```powershell
$newAgentKeyBody = @{
  label = 'replacement-agent-key'
  scopes = @('context:read','change:submit','change:read')
  expires_days = 90
} | ConvertTo-Json -Depth 5

Invoke-RestMethod `
  -Method POST `
  -Uri "$base/api/v1/agents/$agentId/key" `
  -Headers $headers `
  -Body $newAgentKeyBody
```

The current API revokes all active agent credentials when the agent itself is revoked. There is no v0.3.0 route to revoke one individual agent key while keeping the agent active.

## 14. Revoke an agent

```powershell
Invoke-RestMethod `
  -Method POST `
  -Uri "$base/api/v1/agents/$agentId/revoke" `
  -Headers $headers `
  -Body '{}'
```

This changes the agent status to revoked and revokes its active credentials.

## 15. Client handoff checklist

- [ ] `npm run db:verify` passes.
- [ ] Project context call succeeds.
- [ ] Approved memory inventory reviewed by client.
- [ ] Protected components reviewed by client.
- [ ] Agent policies reviewed by client.
- [ ] Blocked-change demonstration captured.
- [ ] Review-required demonstration captured.
- [ ] Stale-context demonstration captured.
- [ ] Key rotation demonstrated.
- [ ] Agent revocation demonstrated.
- [ ] `/api/v1/audit` reviewed.
- [ ] `/api/v1/usage` reviewed.
- [ ] `/api/v1/agent/activity` reviewed.
- [ ] `/api/v1/agent/usage` reviewed.
- [ ] MCP transport boundary explained.
- [ ] Remaining production-readiness gates disclosed.
