---
id: TASK-007.06
title: Implement faction territory control and arena/rivalry modifiers feeding back into MatchSetup
status: To Do
priority: high
milestone: v1-s6
labels:
  - area:world
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-v1-world
dependencies:
  - TASK-007.05
---

## Goal
Make tournament victories shift faction control over arenas and feed active arena modifiers, scars, and nemesis bonuses directly into `crates/sim::MatchSetup`.

## Extension Point & Boundary
crates/world::factions -> crates/sim::MatchSetup bridge.

## Direct Steps
1. Add Red tests verifying tournament wins flip arena faction control and alter MatchSetup modifiers.
2. Implement FactionMap and build_match_setup(world, player_id, rival_id) in crates/world.
3. Verify world-modified matches remain 100% deterministic in crates/sim.

## Acceptance Criteria
- [ ] Faction control shifts persist in SQLite and change active arena modifiers.
- [ ] World memory (scars/nemesis/arena) demonstrably alters combat setup deterministically.

## Verify Command
```bash
cargo test -p world -p sim
```
