# MCP Client Connection — Commercial Boundary

## What v0.3.0 actually contains

The Phase 3 repository publishes:

```text
GET /api/v1/agent/mcp/manifest
```

That route returns the deterministic tool contract for:

- `securafin_bootstrap`
- `securafin_submit_change_intent`
- `securafin_get_change_intent`
- `securafin_validate_change_intent`

`docs/MCP-ADAPTER.md` explicitly states that the manifest is **not** an MCP transport endpoint. Therefore there is no truthful Claude Desktop, Cursor or Codex MCP configuration that can point directly at v0.3.0 and work as an MCP server.

## Commercial release rule

Do not market v0.3.0 alone as "plug-and-play MCP".

Use one of these accurate descriptions:

- **MCP-ready tool contract**
- **MCP adapter-ready API**
- **Standardized MCP manifest for bootstrap and change validation**

If the commercial bundle includes the existing stdio transport wrapper from the later developer-access package (`mcp/server.mjs`), the Phases 1–3 API remains authoritative and the wrapper simply exposes those same operations to MCP hosts.

## Configuration when the stdio wrapper is included

The following examples assume:

```text
C:\Users\kymfe\OneDrive\Desktop\API\SecuraFin-AI\mcp\server.mjs
```

exists and accepts:

- `SECURAFIN_BASE_URL`
- `SECURAFIN_AGENT_KEY`

The server calls the existing HTTP API; it does not connect directly to PostgreSQL.

### Claude Desktop — `claude_desktop_config.json`

```json
{
  "mcpServers": {
    "securafin-ai": {
      "command": "node",
      "args": [
        "C:\\Users\\kymfe\\OneDrive\\Desktop\\API\\SecuraFin-AI\\mcp\\server.mjs"
      ],
      "env": {
        "SECURAFIN_BASE_URL": "http://127.0.0.1:4320",
        "SECURAFIN_AGENT_KEY": "sfagt_REPLACE_LOCALLY"
      }
    }
  }
}
```

### Cursor — project-local `.cursor/mcp.json`

```json
{
  "mcpServers": {
    "securafin-ai": {
      "command": "node",
      "args": [
        "C:\\Users\\kymfe\\OneDrive\\Desktop\\API\\SecuraFin-AI\\mcp\\server.mjs"
      ],
      "env": {
        "SECURAFIN_BASE_URL": "http://127.0.0.1:4320",
        "SECURAFIN_AGENT_KEY": "sfagt_REPLACE_LOCALLY"
      }
    }
  }
}
```

### Codex — `~/.codex/config.toml`

```toml
[mcp_servers.securafin_ai]
command = "node"
args = ["C:\\Users\\kymfe\\OneDrive\\Desktop\\API\\SecuraFin-AI\\mcp\\server.mjs"]

[mcp_servers.securafin_ai.env]
SECURAFIN_BASE_URL = "http://127.0.0.1:4320"
SECURAFIN_AGENT_KEY = "sfagt_REPLACE_LOCALLY"
```

### Claude Code — local stdio

Anthropic documents the local form as:

```text
claude mcp add <name> <command> [args...]
```

For SecuraFin-AI, set the two required environment variables in the shell that launches Claude Code, then add the Node server:

```powershell
$env:SECURAFIN_BASE_URL='http://127.0.0.1:4320'
$env:SECURAFIN_AGENT_KEY='sfagt_REPLACE_LOCALLY'
claude mcp add securafin-ai node "C:\Users\kymfe\OneDrive\Desktop\API\SecuraFin-AI\mcp\server.mjs"
```

## Security guidance

- Never commit a real `sfagt_` key in `.cursor/mcp.json`, Codex config, or a shared Claude config.
- Prefer per-agent credentials rather than reusing one key across hosts.
- Use the narrowest scopes needed by each host.
- Revoke the agent if a credential is exposed.
- The MCP process must not receive database admin credentials.
- An `allowed` change-intent decision is still not execution authorization.

## Current external configuration references

As of December 2026:

- Codex supports stdio MCP servers in `~/.codex/config.toml` under `[mcp_servers.<name>]` with `command`, `args`, and an optional `.env` table.
- Cursor supports local command-based servers in `.cursor/mcp.json` or `~/.cursor/mcp.json` under `mcpServers`.
- Claude Code supports local MCP processes using `claude mcp add <name> <command> [args...]`.

The commercial documentation should be rechecked against each host's current MCP configuration before every major release.
