---
id: TASK-004.04
title: Implement real-time 3D arena stage pass, dynamic fighting camera, hit-sparks, and hitbox overlay
status: To Do
priority: high
milestone: v1-s5
labels:
  - area:render
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-v1-desktop-loop
dependencies:
  - TASK-004.01
  - TASK-001.04
  - TASK-002.03
---

## Goal
Extend crates/render from static fighter captures into a live 2-fighter 3D arena with stage floor/walls, dynamic distance-tracking camera, hit-spark bursts, and toggleable hitbox wireframes.

## Extension Point & Boundary
crates/render::arena. Extension point: StageTheme and DebugOverlayPass.

## Direct Steps
1. Implement dynamic 2-fighter framing camera and stylized stage geometry pass.
2. Bind FighterState bone transforms + hitstop + hit-spark VFX to wgpu scene renderer.
3. Add headless multi-frame arena render test verifying 2 fighters + hitboxes render cleanly.

## Acceptance Criteria
- [ ] 2-fighter arena renders cleanly across variable heights and camera distances.
- [ ] Debug hitbox wireframe overlay toggles without affecting combat determinism.

## Verify Command
```bash
cargo test -p render
```
