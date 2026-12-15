---
id: TASK-001.04
title: Implement AnimSpec evaluator, 2-bone analytical IK, and procedural secondary motion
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
  - TASK-001.02
  - TASK-001.03
---

## Goal
Implement the 4-layer unique animation & two-pass pose evaluator (`docs/specs/unique-animation-and-fighter-dsl.md`, Research Paper 005): Pass 1 computes deterministic 60Hz `GameplayPose` (`StanceSpec` + archetype fallback/custom `AnimSpec` keyframes + 2-bone analytical IK + bone-attached hitbox transforms); Pass 2 layers render-only `RenderPose` (`MotionStyle` spring recoil and follow-through) without mutating gameplay bones.

## Extension Point & Boundary
crates/rig::anim. Strict separation between GameplayPose (deterministic, consumed by crates/sim) and RenderPose (cosmetic springs layered on top, consumed by crates/render). Archetype clip inheritance allows fighters to override any subset of canonical state slots.

## Direct Steps
1. Add Red tests for bone-length preservation (1.000x ratio), joint limits, and 2-bone IK reach.
2. Implement bicubic/eased keyframe evaluation + analytical 2-bone IK + spring-damper recoil.
3. Author canonical idle, strike, guard, and hitstun clips for the 3 reference fighters.

## Acceptance Criteria
- [ ] Bone segment lengths stay invariant across all posed frames.
- [ ] 2-bone IK reaches targets across 1.15m–2.45m fighter heights within 1e-3m.
- [ ] Pose evaluation runs < 200us per fighter per frame.

## Verify Command
```bash
cargo test -p rig
```
