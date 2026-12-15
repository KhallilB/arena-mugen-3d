---
id: TASK-005.00
title: Author 3 canonical reference FighterPackages (rushdown, grappler, zoner) as golden fixtures
status: To Do
priority: high
milestone: v1-s1
labels:
  - area:agent
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-wave0-spike
dependencies:
  - TASK-001.01
  - TASK-002.01
---

## Goal
Create 3 distinct, hand-verified reference fighter packages (iron_striker, stone_warden, arc_sentinel) so frontier and local coding agents have high-signal few-shot examples and balance baselines.

## Extension Point & Boundary
fixtures/fighters/ + crates/agent fixture loader.

## Direct Steps
1. Author iron_striker (1.80m rushdown), stone_warden (2.35m grappler), and arc_sentinel (1.85m zoner).
2. Add automated workspace test deserializing and validating all 3 packages against rig + sim budgets.

## Acceptance Criteria
- [ ] All 3 reference FighterPackages deserialize cleanly and pass schema + power-budget checks.
- [ ] Fixtures span distinct heights, silhouettes, and moveset archetypes.

## Verify Command
```bash
cargo test -p rig -p sim -p agent
```
