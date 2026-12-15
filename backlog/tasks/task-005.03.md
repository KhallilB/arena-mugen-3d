---
id: TASK-005.03
title: Expose balance_report MCP tool so coding agents auto-verify custom movesets
status: To Do
priority: medium
milestone: v1-s4
labels:
  - area:agent
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-v1-autobattler
dependencies:
  - TASK-002.04
  - TASK-005.01
---

## Goal
Add `balance_report` to `arena mcp` so coding agents run a fast headless sweep of any newly prompted fighter against the 3 reference archetypes and tune overpowered/underpowered moves.

## Extension Point & Boundary
crates/agent::mcp.

## Direct Steps
1. Add balance_report tool schema to docs/specs/agent-mcp-contract.md.
2. Implement headless sweep runner in MCP server returning per-archetype win rates and flags.
3. Add stdio MCP integration test asserting over-tuned movesets are flagged.

## Acceptance Criteria
- [ ] `balance_report` returns structured win-rate matrix and power-budget warnings over stdio MCP.
- [ ] Telemetry tracks sweep duration and balance flags.

## Verify Command
```bash
cargo test -p agent
```
