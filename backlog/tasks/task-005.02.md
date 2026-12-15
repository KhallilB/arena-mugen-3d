---
id: TASK-005.02
title: Package Agent Plugins 1.0.0 and verify E2E loop with frontier and local agents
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
  - TASK-005.01
---

## Goal
Finalize plugin/ (plugin.json, mcp.json, SKILL.md) referencing the 3 golden fixtures and verify the generate-validate-render loop on 1 frontier agent and 1 local agent (Qwen/OpenCode).

## Extension Point & Boundary
plugin/ + docs/guides/agent-plugin-setup.md.

## Direct Steps
1. Update plugin/skills/fighter-forge/SKILL.md with DSL grammar, reference examples, and MCP loop.
2. Validate plugin.json and mcp.json against Agent Plugins 1.0.0 schema.
3. Dogfood end-to-end with 1 frontier and 1 local agent; save session traces under traces/.

## Acceptance Criteria
- [ ] Single plugin/ package loads across frontier and local agents without per-agent forks.
- [ ] Both frontier and local agents produce >=1 valid rigged fighter with turntable + clip PNGs.
- [ ] Agent repair turns and error codes are captured in JSONL telemetry.

## Verify Command
```bash
cargo test -p agent
```
