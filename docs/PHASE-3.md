# Phase 3 — Project Intelligence Gateway

Phase 3 turns Project Memory into a controlled intelligence gateway for development agents.

## Added

- Project-owned AI agent identities.
- Separate `sfagt_` agent credentials; project API keys and agent credentials cannot be interchanged.
- Per-agent allowed memory kinds, minimum importance, maximum context size and scopes.
- Agent bootstrap endpoint with deterministic project-context fingerprint.
- Change-intent submission tied to the context fingerprint used by the agent.
- Deterministic change validation with `allowed`, `review_required`, or `blocked` decisions.
- Stale-context blocking.
- Protected-component acknowledgement and human-review gates.
- Applicable business/security/test/design control discovery.
- Per-agent activity history and usage metering.
- MCP adapter manifest for a future official Streamable HTTP transport.
- Forced RLS on all Phase 3 tenant-scoped tables.

## Explicit boundary

Phase 3 does **not** execute code, deploy infrastructure, authorize production changes or let AI override rules. Validation produces a decision for a later execution/authorization layer.

The `/api/v1/agent/mcp/manifest` endpoint is an adapter contract, not an MCP protocol transport endpoint. The planned remote transport should use the official MCP TypeScript SDK and Streamable HTTP.
