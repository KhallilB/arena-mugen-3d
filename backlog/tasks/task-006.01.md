---
id: TASK-006.01
title: Run 10-day Wave 0 proof spike and re-gate BUILD FOUNDATION
status: To Do
priority: high
milestone: v1-s3
labels:
  - area:telemetry
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-wave0-spike
dependencies:
  - TASK-003.02
  - TASK-005.02
---

## Goal
Proof-only gate: generate 5 distinct fighters each via frontier and local agents, run a 10-player blind visual appeal + workflow test, and update the living validation ledger before unlocking desktop/world stages.

## Extension Point & Boundary
Proof-only join leaf (no new engine features). Updates proprietary-agent-fighter-engine.json.

## Direct Steps
1. Generate 5 fighters with frontier agent and 5 with local Qwen agent via plugin/.
2. Run blind silhouette/clip appeal + agent-plugin vs in-game-prompt test with 10 mainstream players.
3. Append empirical results to proprietary-agent-fighter-engine.json and lock v1 non-goals.

## Acceptance Criteria
- [ ] >=4/5 frontier and >=3/5 local fighters compile and rig with 0 clipping violations.
- [ ] >=6/10 mainstream players rate silhouettes/clips appealing blind; workflow preference recorded.
- [ ] Living validation HTML report updated with new run and explicit gate decision.

## Verify Command
```bash
node ./scripts/traceability.mjs --check
```
