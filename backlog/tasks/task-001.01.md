---
id: TASK-001.01
title: Freeze FighterSpec SDF/CSG DSL, AnimSpec IR, 16-bone skeleton, and FighterPackage manifest
status: To Do
priority: high
created_date: 2026-12-15
milestone: v1-s1
labels:
  - area:rig
  - vertical:create
  - release:v1
  - horizon:now
  - slice:SLICE-wave0-spike
dependencies: []
---

## Goal
Freeze strict, flat JSON + JSON Schema specs in `crates/rig` (`FighterSpec`, `StanceSpec`, `MotionStyle`, `AnimSpec`, `FighterPackage`) per `docs/specs/unique-animation-and-fighter-dsl.md` so all downstream crates and local coding agents share one stable contract.

## Boundary
- **In scope:** Flat JSON IR structs in `crates/rig`, published flat JSON Schemas under `schemas/` (`fighter.schema.json`, `anim.schema.json`, `package.schema.json`), fail-closed `RigError { code, path, detail }`, and canonical bone/socket enum (`16` bones + `weapon_l`/`weapon_r`).
- **Out of scope:** SDF meshing (`TASK-001.02`), kinematic clipping checks (`TASK-001.03`), pose evaluation (`TASK-001.04`), and RON/YAML formats.

## Precision
- Right-handed Y-up meters; `height_m` in `[1.0, 2.6]`; `<= 16` parts/bone, `<= 128` parts/fighter, `<= 8` ascending keyframes/clip; `MotionStyle` in `[0.0, 1.0]`; hitbox `radius_m` in `[0.04, 0.35]`.
- Unknown bones, NaN/Inf floats, or range breaches fail closed with `RigError { code, path, detail }`; flat JSON Schema only (zero recursive `oneOf`/`anyOf`).

## Direct Steps
1. Publish flat JSON Schemas under `schemas/` matching `docs/specs/unique-animation-and-fighter-dsl.md`.
2. Write Red unit tests in `crates/rig` for JSON round-trips and every fail-closed `RigError` case (NaN, bad bone, >8 keyframes, out-of-range `MotionStyle`).
3. Implement IR structs (`FighterSpec`, `StanceSpec`, `MotionStyle`, `AnimSpec`, `FighterPackage`) and validation in `crates/rig` with zero GPU deps.

## Acceptance Criteria
- [ ] Flat JSON Schemas in `schemas/` match `crates/rig` structs and `docs/specs/unique-animation-and-fighter-dsl.md`.
- [ ] Strict JSON round-trip tests pass for `FighterSpec`, `StanceSpec`, `MotionStyle`, `AnimSpec`, and `FighterPackage`.
- [ ] Unknown bones, NaN/Inf floats, out-of-range scalars, and invalid keyframe orders fail closed with `RigError`.
- [ ] `cargo clippy -p rig --all-targets -- -D warnings` and `cargo test -p rig` pass cleanly.

## Plan Drift & Size
- Size projection: ~320 lines against 400-line ceiling.
- Readiness pass: 2026-12-15 added Boundary, Precision numeric caps, unique animation IR (`StanceSpec`/`MotionStyle`/`AnimSpec`), and Size projection.

## Verify Command
```bash
cargo test -p rig
```
