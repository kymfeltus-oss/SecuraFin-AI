# Commercial Readiness — What Can Be Sold Now vs. What Is Not Yet Certified

## Sellable now

### 1. Founding-team / managed setup engagements

The repository supports a credible paid implementation service today because the core technical behavior exists and has real HTTP/PostgreSQL integration coverage:

- project-scoped memory;
- immutable revisions;
- forced RLS;
- approved project intelligence;
- separate agent credentials;
- bounded agent bootstrap;
- deterministic context fingerprints;
- protected-component validation;
- stale-context blocking;
- audit, agent activity and usage evidence.

Recommended commercial language:

> "Founding Team Setup" or "Managed Project Intelligence Setup"

Avoid claiming production certification unless the remaining production gates are completed.

## Not yet present in v0.3.0

### Self-serve commercial infrastructure

The current code does not contain:

- public account signup;
- Stripe/billing integration;
- subscription-entitlement enforcement;
- project limits by paid plan;
- revision visibility/retention by paid plan;
- hosted tenant administration;
- customer-facing billing portal.

The pricing matrix in the commercial kit is therefore a launch policy, not current runtime enforcement.

### Live MCP transport

`/api/v1/agent/mcp/manifest` is an adapter contract, not a live MCP server.

If the existing stdio wrapper is included in the commercial bundle, host integration becomes operational without changing the Phases 1–3 authoritative API. If it is not included, market Phase 3 as **MCP-ready**, not plug-and-play MCP.

### Execution authorization

Phase 3 validation does not deploy, write code, approve production execution or execute infrastructure changes.

`allowed` means only that the current deterministic validator did not find a blocking/review condition. It does not grant execution authority.

## Production-readiness gates still called out by the repository

Before public production SaaS, complete and record:

- independent security review;
- production capacity/load test;
- off-host recovery drill;
- persistent production secrets/credential management;
- public developer onboarding and billing;
- official MCP transport/conformance testing if MCP is part of the public promise.

## Recommended launch sequence

### Stage 1 — Paid founding deployments

Sell the $1,500–$2,500 implementation service to a small number of development teams. Use their real repositories to validate memory taxonomy, protected-component mapping and the change-intent workflow.

### Stage 2 — Founding self-hosted license

Offer the $299 one-time self-hosted v1.x license with explicit scope and no hosted SLA.

### Stage 3 — Hosted Developer / Pro

Launch $19 and $79 monthly plans only after entitlement enforcement, signup/billing, secret handling, recovery and capacity gates are complete.

### Stage 4 — Business

Launch $299 Business after multi-project administration, operational support expectations and production evidence are mature enough for team buyers.
