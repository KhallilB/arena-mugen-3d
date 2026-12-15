---
id: TASK-002.05
title: Implement pre-match tactical commands, equippable traits/relics, and run-bracket progression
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
  - TASK-002.04
---

## Goal
Add the strategic auto-battler loop between fights: pre-match posture/tactic commands, draftable traits/relics that modify combat stats/triggers, and a structured multi-bout tournament run bracket.

## Extension Point & Boundary
crates/sim::meta. Extension point: TraitEffect enum applied cleanly at MatchSetup time.

## Direct Steps
1. Write docs/specs/autobattler-meta-loop.md defining traits, tactics, and bracket rules.
2. Add Red tests proving pre-match tactics and traits measurably shift combat outcomes.
3. Implement TacticalCommand, TraitLoadout, and TournamentBracket in crates/sim.

## Acceptance Criteria
- [ ] Pre-match tactic and trait loadouts apply deterministically into MatchSetup.
- [ ] Full 5-bout headless campaign run completes E2E and emits bracket telemetry.

## Verify Command
```bash
cargo test -p sim
```
