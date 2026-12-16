# Launch & Distribution Copy

## Landing-page hero

### Eyebrow

**SECURAFIN-AI / PROJECT MEMORY + AGENT GOVERNANCE**

### Headline

**Give coding agents memory you can audit — and guardrails they cannot hallucinate around.**

### Subhead

SecuraFin-AI stores your project's approved architecture, rules, protected components and decisions as versioned records. AI coding agents bootstrap against that exact state, submit what they intend to change, and receive a deterministic `allowed`, `review_required`, or `blocked` decision before any downstream execution layer acts.

### Primary CTA

**View the OpenAPI contract**

### Secondary CTA

**Check service readiness**

### Proof line

Next.js + PostgreSQL. Forced RLS. Separate project and agent credentials. No LLM dependency in the governance engine.

---

# Three-phase feature breakdown

## Phase 1 — Persistent Project Memory

**Stop re-explaining the project every session.**

Store architecture, decisions, requirements and operational knowledge under stable slugs. Every change is versioned, updates use optimistic concurrency, revisions are immutable, records can be archived/restored, and project mutations are auditable.

**Core capabilities**

- project-scoped `sfmem_` bearer credentials;
- memory CRUD and structured search;
- immutable revision history;
- archive and restore;
- project audit evidence;
- PostgreSQL forced RLS.

## Phase 2 — Application Intelligence

**Turn project context into an approved control plane.**

Tag and prioritize memory, mark records draft/approved/deprecated, identify protected components, and resolve only the project intelligence an agent should be allowed to see.

**Core capabilities**

- approved/draft/deprecated state;
- tags and importance ranking;
- agent-visible controls;
- protected-component records;
- business, security, test and design control records;
- deterministic context resolution and SHA-256 fingerprints;
- usage metering.

## Phase 3 — Agent Governance & Release Gates

**Make the agent declare the change before it makes the change.**

Every coding agent receives its own scoped identity. Before a protected change proceeds, the agent bootstraps current context, submits a change intent against the exact fingerprint it used, and receives deterministic validation.

**Core capabilities**

- project-owned agent identities;
- independent `sfagt_` credentials;
- scoped context and change permissions;
- stale-context blocking;
- protected-component acknowledgement;
- `allowed`, `review_required`, or `blocked` decisions;
- applicable business/security/test/design controls;
- agent activity and usage evidence;
- MCP-ready tool manifest.

---

# Why not just use vector memory?

**Retrieval is not governance.**

A similarity search may find a relevant paragraph. It does not prove that the paragraph is approved, current, visible to this agent, or the version the agent used when planning its change.

SecuraFin-AI provides deterministic project state:

- versioned records;
- explicit approval state;
- scoped agent visibility;
- context fingerprints;
- protected components;
- change-intent evidence;
- deterministic validation;
- RLS isolation and credential scopes.

Use vector search later if you want richer retrieval. Keep the authoritative rules deterministic.

---

# Pricing-table copy

| Plan | Price | Best for | Core entitlement |
|---|---:|---|---|
| **Developer** | **$19/mo** | Solo developers and one core app | 1 project, 1 agent, 250 impact checks/mo |
| **Pro** | **$79/mo** | Consultants and small product teams | 5 projects, 5 agents/project, 2,500 checks/mo |
| **Business** | **$299/mo** | Multi-app engineering teams | 25 projects, 25 agents/project, 15,000 checks/mo |
| **Founding Lifetime** | **$299 once** | Early self-hosted adopters | 3 projects, 10 agents/project, local validation, v1.x license |

### Pricing note

The $299 lifetime option is a self-hosted software license, not lifetime hosted compute, storage, uptime or managed support.

### Services CTA

**Want it configured for your team instead?**

Done-For-You Team Setup: **$1,500–$2,500 one time**. We provision the project, structure your approved project intelligence, map protected components, create agent identities, prove the release-gate behavior, and hand over the operating runbook within a 48-hour engagement window.

---

# Show HN post

## Title

**Show HN: SecuraFin-AI – deterministic project memory and guardrails for coding agents**

## Body

I built SecuraFin-AI because I kept running into the same failure mode with coding agents: the model could be capable, but the project context was transient and the guardrails were mostly instructions.

SecuraFin-AI is a small Next.js + PostgreSQL service that makes project knowledge explicit and versioned, then binds agent change proposals to the exact context they used.

The core flow is:

1. Store project architecture, rules, decisions, protected components and requirements as structured memory records.
2. Approve the records that are authoritative and choose which are agent-visible.
3. Give each coding agent a separate scoped identity/key.
4. The agent bootstraps approved context and receives a SHA-256 context fingerprint.
5. Before a risky change, it submits a change intent containing that fingerprint and the components it plans to touch.
6. The validator deterministically returns `allowed`, `review_required`, or `blocked`.

It blocks stale context and unacknowledged protected components. Acknowledged protected changes require review. Business/security/test/design controls that apply to the proposed change are returned with the validation result.

There is no LLM in the governance decision path. PostgreSQL forced RLS isolates projects, project keys and agent keys are separate, revisions are immutable, and there are audit/activity/usage records.

One thing I intentionally did not fake: in the Phase 3 build, the MCP endpoint is a tool manifest, not an MCP transport. I have a thin stdio wrapper for host integration, but the HTTP API remains authoritative.

I am interested in feedback on two questions:

- Would you want this enforced primarily in the IDE/MCP workflow, or as a CI/release gate?
- What project knowledge would you consider important enough to be deterministic rather than embedding/vector-only memory?

The goal is not to make the agent smarter. It is to make the project state and change rules harder to accidentally ignore.

---

# 60-second demo script

## 0–8 seconds — Problem

**Screen:** AI coding agent beside a project repository.

**Voice:**

"Coding agents are powerful, but project memory is often temporary and important rules are just prompts. SecuraFin-AI makes the project state deterministic."

## 8–20 seconds — Persistent memory

**Screen:** Show `auth` as an approved `protected_component`, plus a security requirement and test requirement.

**Voice:**

"Here, authentication is stored as an approved protected component. Security and regression requirements are versioned records with immutable history."

## 20–32 seconds — Agent bootstrap

**Screen:** Call `securafin_bootstrap` through the MCP wrapper, or `POST /api/v1/agent/bootstrap` directly in the Phase 3 API.

Highlight `context_fingerprint`.

**Voice:**

"The coding agent gets its own scoped identity and bootstraps only the approved context it is allowed to see. SecuraFin-AI fingerprints that exact project state."

## 32–46 seconds — Unsafe change

**Screen:** Agent submits a change intent to replace `auth` without acknowledging the protection.

Then validate.

**Voice:**

"Now the agent proposes replacing authentication. Before any execution layer can use that plan, the intent is validated against the exact context it used."

## 46–54 seconds — Block

**Screen:** Highlight:

```text
decision: blocked
unacknowledged_protections: [auth]
```

**Voice:**

"It is blocked deterministically — not because another model disagreed, but because the project says authentication is protected."

## 54–60 seconds — Close

**Screen:** Show three blocks: Memory → Impact → Guardrails.

**Voice:**

"Persistent project memory. Change-impact intelligence. Agent guardrails. SecuraFin-AI gives AI coding agents context they can use and rules they cannot silently overwrite."
