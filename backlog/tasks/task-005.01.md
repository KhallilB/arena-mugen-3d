---
id: TASK-005.01
title: Implement native stdio MCP server (arena mcp) exposing fighter forge tools
status: To Do
priority: high
milestone: v1-s3
labels:
  - area:agent
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-wave0-spike
dependencies:
  - TASK-001.03
  - TASK-004.02
  - TASK-004.03
  - TASK-005.00
---

## Goal
Expose validate_fighter, render_turntable, render_clip, and list_reference_fighters over stdio JSON-RPC MCP from the single native `arena` binary.

## Extension Point & Boundary
crates/agent::mcp + docs/specs/agent-mcp-contract.md. Extension point: McpTool trait registry.

## Direct Steps
1. Write docs/specs/agent-mcp-contract.md freezing tool names, JSON schemas, and error payloads.
2. Implement stdio JSON-RPC MCP loop in crates/agent.
3. Add automated stdio round-trip tests covering every tool and verifying telemetry spans.

## Acceptance Criteria
- [ ] docs/specs/agent-mcp-contract.md matches actual MCP tool schemas.
- [ ] All MCP tools pass automated stdio JSON-RPC integration tests.
- [ ] Every MCP invocation emits a crates/telemetry span.

## Verify Command
```bash
cargo test -p agent
```
