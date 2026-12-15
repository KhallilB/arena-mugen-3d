---
id: TASK-002.01
title: Freeze MoveSpec power-budget grammar, MatchSetup/MatchOutcome events, and RNG contract
status: To Do
priority: high
created_date: 2026-12-15
milestone: v1-s1
labels:
  - area:sim
  - vertical:create
  - release:v1
  - horizon:now
  - slice:SLICE-wave0-spike
dependencies: []
---

## Goal
Freeze strict flat JSON Schema (`schemas/moveset.schema.json`), the formal frame-data Risk/Reward + Reaction-Tax power-budget validator, `MatchSetup`/`MatchOutcome` boundary events, and deterministic `Rng` in `crates/sim`.

## Boundary
- **In scope:** `MoveSpec` (with bone/socket hitbox binding), `MovesetBudget`, `MatchSetup`, `MatchOutcome`, deterministic `u64`-seeded `Rng`, fail-closed `BudgetViolation`, and `docs/specs/sim-and-power-budget.md`.
- **Out of scope:** 60Hz collision loop (`TASK-002.02`), fighting depth mechanics (`TASK-002.03`), AI policy runner (`TASK-002.04`), and SQLite world storage (`TASK-007.01`).

## Precision
- Bounds: `startup` `[4, 60]`, `active` `[1, 12]`, `recovery` `[4, 90]`, `damage` `[1, 300]`, `radius_m` `[0.04, 0.35]`, `reach_m` `[0.20, 2.50]`.
- Budget (`B_fighter = 100.0`): `cost = 120/startup + 14*reach*radius + 0.25*damage + 1.5*max(0, fa_block) + (startup<15 ? 12 : 0) - 0.6*recovery - 0.15*meter`; `sum(cost) <= 100.0`.
- Breaches or missing bone bindings fail closed with `BudgetViolation { code, move_name, detail }`.

## Direct Steps
1. Write `docs/specs/sim-and-power-budget.md` and `schemas/moveset.schema.json` freezing the exact equation and constants.
2. Add Red unit tests rejecting 1-frame startups, safe long-range pokes, and over-budget movesets while approving balanced rushdown, grappler, and zoner kits.
3. Implement `MoveSpec`, `MovesetBudget`, `MatchSetup`, `MatchOutcome`, and deterministic `Rng` in `crates/sim`.

## Acceptance Criteria
- [ ] `docs/specs/sim-and-power-budget.md` and `schemas/moveset.schema.json` match `crates/sim` structs.
- [ ] Exploit moves (1-frame startup, oversized hitbox, over-budget total) fail closed with structured `BudgetViolation`.
- [ ] Balanced rushdown, grappler, and zoner test kits pass `MovesetBudget::validate`.
- [ ] `Rng` emits identical deterministic sequences across runs for the same `u64` seed.

## Plan Drift & Size
- Size projection: ~310 lines against 400-line ceiling.
- Readiness pass: 2026-12-15 added Boundary, Precision numeric budget equation, bone-attached hitbox binding, and Size projection.

## Verify Command
```bash
cargo test -p sim
```
