---
id: TASK-002.02
title: Implement 60Hz analytical capsule collision and core combat state machine
status: To Do
priority: high
milestone: v1-s4
labels:
  - area:sim
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-v1-autobattler
dependencies:
  - TASK-002.01
  - TASK-003.01
---

## Goal
Implement zero-allocation segment-to-segment capsule collision and the deterministic 60Hz core combat FSM (idle, move, startup, active, recovery, hitstun, ko).

## Extension Point & Boundary
crates/sim::combat. Extension point: pure step_tick(state, inputs) with replay state hash.

## Direct Steps
1. Add Red tests for capsule intersection within 1e-4m and deterministic FSM transitions.
2. Implement segment-to-segment distance and capsule hit/hurtbox queries.
3. Implement fixed-60Hz step_tick emitting deterministic state hash and tick timing telemetry.

## Acceptance Criteria
- [ ] Analytical capsule tests pass hit/miss boundary assertions.
- [ ] Identical inputs + seed produce identical final state and replay hash.
- [ ] 1,000 ticks complete under budget with telemetry span.

## Verify Command
```bash
cargo test -p sim
```
