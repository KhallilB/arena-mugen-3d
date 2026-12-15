---
id: TASK-007.05
title: Implement Nemesis Grudge & Adaptation Matrix for evolving rivals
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
  - TASK-007.01
---

## Goal
Consume MatchOutcome events so surviving NPC/rival fighters level up, accumulate grudges, and adapt their AiProfile and counter-traits to punish your dominant winning strategy (Research Paper 004).

## Extension Point & Boundary
crates/world::rivals. Extension point: AdaptationRule table mapping dominant_move_tags to counter-profiles.

## Direct Steps
1. Add Red tests proving repeated rushdown wins cause a surviving rival to shift to counter-poke/anti-rush traits.
2. Implement GrudgeMatrix and RivalAdapter updating SQLite rival records deterministically.
3. Emit world_adapt telemetry spans logging old vs. new rival counter-profile.

## Acceptance Criteria
- [ ] Surviving rivals deterministically evolve AI posture and traits after defeats.
- [ ] Adaptation events persist in SQLite and appear in rival history.

## Verify Command
```bash
cargo test -p world
```
