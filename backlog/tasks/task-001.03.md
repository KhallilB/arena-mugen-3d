---
id: TASK-001.03
title: Implement kinematic invariant validator and arena validate-fighter CLI
status: To Do
priority: high
milestone: v1-s2
labels:
  - area:rig
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-wave0-spike
dependencies:
  - TASK-001.01
  - TASK-003.01
---

## Goal
Enforce height bounds, bone-reach proportions, triangle caps, and zero rest-pose limb clipping, returning structured JSON diagnostics for coding-agent self-repair.

## Extension Point & Boundary
crates/rig::validate + crates/agent CLI. Extension point: composable RigRule checks.

## Direct Steps
1. Add Red tests for detached limbs, 4m height, over-budget tris, and torso/arm clipping.
2. Implement kinematic invariant rules returning Violation { rule, bone, detail }.
3. Wire `arena validate-fighter <pkg>` exiting non-zero on failure and logging telemetry.

## Acceptance Criteria
- [ ] Zero false passes on broken fighter fixtures.
- [ ] JSON diagnostics name exact rule and bone id for agent repair.
- [ ] `arena validate-fighter` passes on all 3 reference archetypes.

## Verify Command
```bash
cargo test -p rig -p agent
```
