# MCP adapter boundary

Phase 3 publishes an authenticated tool manifest at `/api/v1/agent/mcp/manifest` but does not pretend that endpoint is an MCP transport.

The future adapter should wrap the existing authoritative agent operations rather than duplicate their logic:

- `securafin_bootstrap` -> `POST /api/v1/agent/bootstrap`
- `securafin_submit_change_intent` -> `POST /api/v1/agent/change-intents`
- `securafin_get_change_intent` -> `GET /api/v1/agent/change-intents/{id}`
- `securafin_validate_change_intent` -> `POST /api/v1/agent/change-intents/{id}/validate`

Target the official Model Context Protocol TypeScript v2 server SDK and remote Streamable HTTP transport. Keep project/agent authorization in SecuraFin-AI; an MCP adapter must not bypass scoped agent credentials or deterministic validation.
