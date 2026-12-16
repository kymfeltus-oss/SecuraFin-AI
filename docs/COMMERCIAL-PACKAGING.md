# Commercial Packaging — Phases 1–3

## Product category

**SecuraFin-AI Project Memory & Agent Governance API**

Technical tagline:

> **Persistent project memory. Deterministic change-impact checks. Scoped agent guardrails.**

Plain-English value proposition:

> SecuraFin-AI gives coding agents a project memory that your team controls, versions and approves. Before an agent changes a protected part of the system, it must load the current project context, declare what it intends to change, and pass deterministic checks tied to that exact context.

## Why this is different from vector-only agent memory

Vector databases optimize retrieval similarity. SecuraFin-AI is a governance layer. Its commercial value comes from authoritative state and deterministic controls:

- every project record has a stable slug, kind, version and approval state;
- revisions are immutable and updates require the expected version;
- agent context is filtered by allowed kinds, minimum importance and maximum record count;
- bootstrapped context receives a deterministic SHA-256 fingerprint;
- change intents are bound to that fingerprint;
- stale context is blocked;
- protected components must be acknowledged;
- protected or sensitive destructive changes require review;
- applicable business, security, test and design controls are returned with validation;
- agent/project credentials are separate and scoped;
- PostgreSQL forced RLS isolates project data;
- audit, activity and usage evidence is retained by the system.

SecuraFin-AI does not need embeddings or an LLM to make these decisions.

---

# Package A — Done-For-You Team Setup

**Price:** $1,500–$2,500 one time

**Positioning:** A 48-hour implementation service for teams that already use AI coding agents but do not have a durable project-memory and change-governance layer.

## $1,500 Founding Team Setup

Recommended scope:

- 1 organization / 1 SecuraFin-AI project;
- local/private deployment using the existing repository and PostgreSQL 17 compose stack;
- operator key provisioning;
- up to 10 approved protected-component records;
- up to 10 approved business/security/test/design control records;
- up to 2 agent identities;
- per-agent allowed memory kinds, importance threshold and context cap;
- one blocked-change demonstration;
- one `review_required` demonstration;
- project key rotation/revocation handoff;
- MCP manifest validation and client-connection preparation;
- 60-minute team handoff.

## $2,500 Team Setup Plus

Recommended scope:

- up to 3 projects under the engagement;
- up to 25 protected components per project;
- up to 25 approved control/requirement records per project;
- up to 5 agent identities per project;
- agent-specific context policies;
- two release-gate scenarios per project;
- key rotation/revocation procedure;
- audit/activity/usage walkthrough;
- MCP client configuration when an actual MCP transport wrapper is included in the deployment;
- written onboarding inventory and 14-day configuration support.

## 48-hour delivery checklist

### Hours 0–4 — Intake and boundary mapping

- Identify the application/repository being governed.
- Inventory architecture, critical services and protected components.
- Identify business rules, security requirements, test requirements and design standards.
- Decide which records are `approved` and agent-visible.
- Identify AI coding hosts/agents that will receive identities.

### Hours 4–12 — Provisioning

- Run `scripts/setup-local.ps1` if this is a new private installation.
- Run `npm run db:verify`.
- Provision organization/project using `npm run project:create -- "<organization>" "<project>"`.
- Create a replacement scoped project key where appropriate with `npm run key:create`.
- Verify `GET /api/v1/context`.

### Hours 12–24 — Project intelligence baseline

Create approved records through `POST /api/v1/memory` using the existing kinds:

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

For each record, set tags, importance, approval state and agent visibility intentionally.

### Hours 24–32 — Agent identities

- Register each coding agent through `POST /api/v1/agents`.
- Assign allowed memory kinds.
- Set `min_importance`.
- Set `max_context_records`.
- Assign only required scopes from `context:read`, `change:submit`, `change:read`.
- Store each one-time `sfagt_` key securely.
- Verify `POST /api/v1/agent/bootstrap`.

### Hours 32–40 — Release-gate validation

- Submit a change intent against the bootstrap fingerprint.
- Demonstrate `blocked` with an unacknowledged protected component.
- Submit a second intent that acknowledges the protected component.
- Demonstrate `review_required` for a protected change.
- Change approved memory and demonstrate stale-context blocking against an older fingerprint.
- Review required controls returned by the validator.

### Hours 40–44 — MCP boundary / host integration

- Verify `GET /api/v1/agent/mcp/manifest`.
- If the deployment includes the existing stdio transport wrapper, configure Claude/Cursor/Codex against that wrapper.
- If the deployment is pure v0.3.0, do **not** claim that the manifest endpoint itself is an MCP server.

### Hours 44–48 — Handoff

Deliver:

- project ID and key inventory (never keys in the written runbook);
- protected-component inventory;
- approved control inventory;
- agent identity inventory;
- key rotation and revocation procedure;
- example blocked and review-required validation evidence;
- service health, integration-test result and known production-readiness boundaries.

---

# Package B — Self-Serve Pricing

The table below is a **commercial entitlement design**. v0.3.0 contains usage metering and hard technical limits but does not yet contain subscription billing or plan-enforcement middleware.

| Feature | Developer | Pro | Business | Founding Lifetime |
|---|---:|---:|---:|---:|
| Price | $19/mo | $79/mo | $299/mo | $299 one time |
| Intended deployment | Hosted/self-hosted | Hosted/self-hosted | Hosted/private | Self-hosted |
| Projects | 1 | 5 | 25 | 3 |
| Active memory records / project | 250 | 750 | 1,000 | 1,000 |
| Revision history entitlement / record | 25 | 100 | 100 | 100 |
| Change-impact validations / month | 250 | 2,500 | 15,000 | Unlimited local use* |
| Agent identities / project | 1 | 5 | 25 | 10 |
| Protected/control records / project | 25 | 150 | 500 | 250 |
| Project memory CRUD + search | Yes | Yes | Yes | Yes |
| Approval states/tags/importance | Yes | Yes | Yes | Yes |
| Context fingerprints | Yes | Yes | Yes | Yes |
| Stale-context blocking | Yes | Yes | Yes | Yes |
| Protected-component acknowledgement | Yes | Yes | Yes | Yes |
| `review_required` decisions | Yes | Yes | Yes | Yes |
| Agent activity + usage API | 7-day commercial view | 30-day commercial view | 90-day commercial view | Local data |
| Operator audit API | Yes | Yes | Yes | Yes |
| Team onboarding | Docs | Priority docs | 1 onboarding session | Docs |
| Production SLA | No | Standard target | Business target | No hosted SLA |

\* "Unlimited local use" means no SecuraFin-AI hosted validation quota because the customer runs the software. It does not mean unlimited support, cloud infrastructure, or third-party services.

## Founding Lifetime License — recommended terms

The $299 founding offer should be positioned as a **self-hosted software license**, not lifetime hosted infrastructure.

Recommended promise:

- perpetual use of the purchased v1.x self-hosted release;
- up to 3 projects;
- up to 10 agent identities per project;
- 100 revision versions per record, matching the current code hard limit;
- local change-impact validation without a hosted metering charge;
- v1.x maintenance updates;
- no hosted compute/storage, uptime SLA, managed backups or indefinite support included.

This keeps the one-time offer economically sustainable.

---

# Technical hard limits in the current code

Commercial entitlements must stay within or deliberately change these current boundaries:

- project memory hard limit: 1,000 records;
- revision hard limit: 100 versions per record;
- context resolution max: 100 records;
- agent `max_context_records`: up to 250;
- memory importance: 1–5;
- tags: maximum 20 values, 40 characters each;
- agent credential expiration: 1–365 days;
- current database-backed rate meter: 120 requests/minute per active credential;
- usage query window: 1–90 days.

Do not advertise limits higher than these until the code changes and validation gates are rerun.
