---
id: CAP-agent
kind: charter
area: agent
status: active
---

# agent

Owns the unified native `arena` CLI + stdio MCP server, canonical reference fighter fixtures, and Agent Plugins 1.0.0 distribution for frontier and local coding agents.

## Owns

- Single native Rust binary (`arena`) exposing CLI subcommands and JSON-RPC stdio MCP tools (`validate_fighter`, `render_turntable`, `render_clip`, `sim_match`, `balance_report`).
- Agent Plugins 1.0.0 package (`plugin/plugin.json`, `plugin/mcp.json`, `plugin/skills/fighter-forge/SKILL.md`) targeting Claude Code, Codex CLI, Cursor, and local agents (OpenCode/Ollama).
- Canonical reference fighter specs (rushdown, grappler, zoner) so frontier and local models learn the DSL reliably.

## Does Not Own

- Rigging math, simulation rules, or GPU rendering internals (delegated to `rig`, `sim`, `render`).

## Contracts

- `docs/decisions/0002-data-only-fighter-dsl-and-telemetry-first-verification.md`

## Specs

- `docs/research/002-agent-plugin-standards-and-ugc-autobattler-balance.md`

## Key Packages

- `crates/agent`
- `plugin/`

## Related Areas

- `rig`, `sim`, `render`, `telemetry`
