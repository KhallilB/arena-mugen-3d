---
id: TASK-002.04
title: Implement declarative AiProfile runner, arena sim-match, and 100-match balance sweep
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
  - TASK-002.03
  - TASK-005.00
---

## Goal
Drive auto-battler fighters from declarative AI strategy weights with delayed perception and stalemate escalation, plus `arena sim-match` and `arena sim-sweep` CLIs.

## Extension Point & Boundary
crates/sim::ai + crates/agent CLI. Extension point: AiPolicy trait for rival counter-adaptation.

## Direct Steps
1. Add Red tests for delayed perception, posture switching, and stalemate escalation.
2. Implement declarative AiProfile evaluator in crates/sim.
3. Wire `arena sim-match` and `arena sim-sweep --matches 100` printing JSON win/stalemate metrics.

## Acceptance Criteria
- [ ] `arena sim-match` outputs deterministic winner, rounds, and replay hash.
- [ ] 100-match mirror sweep on reference fighters stays within 40–60% win rate with <5% stalemates.

## Verify Command
```bash
cargo test -p sim -p agent
```
