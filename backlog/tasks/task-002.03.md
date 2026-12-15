---
id: TASK-002.03
title: Implement fighting depth: guard/blockstun, hitstop, knockback/wall-bounce, meter, and rounds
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
  - TASK-002.02
---

## Goal
Deepen 60Hz combat into a real fighting game: guard/blockstun/chip damage, hitstop freeze frames, knockback + arena wall-bounce, special meter economy, multi-height spacing, and best-of-3 round timers.

## Extension Point & Boundary
crates/sim::mechanics. Extension point: ArenaModifier hooks (wall-bounce multiplier, meter gain).

## Direct Steps
1. Add Red tests for blockstun advantage, hitstop pause, wall-bounce, meter spend, and round timeout.
2. Implement guard, hitstop, knockback/wall-bounce, special gauge, and best-of-3 round state.
3. Verify determinism across full 3-round matches.

## Acceptance Criteria
- [ ] Guard, hitstop, knockback, meter, and round timer tests all pass deterministically.
- [ ] MatchOutcome records dominant_move_tags, ko_margin, and round breakdown.

## Verify Command
```bash
cargo test -p sim
```
