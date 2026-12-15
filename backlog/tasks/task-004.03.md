---
id: TASK-004.03
title: Implement 6-frame animation contact-sheet renderer and arena render-clip CLI
status: To Do
priority: high
milestone: v1-s2
labels:
  - area:render
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-wave0-spike
dependencies:
  - TASK-001.04
  - TASK-004.02
---

## Goal
Render a 6-frame horizontal contact-sheet PNG (anticipation, peak contact, recovery) for any custom animation clip so coding agents can inspect motion and hitbox alignment.

## Extension Point & Boundary
crates/render::filmstrip + crates/agent CLI.

## Direct Steps
1. Implement multi-frame posed mesh rendering and horizontal RGBA tile stitching.
2. Wire `arena render-clip <pkg> <anim> --out <file.png>` with optional wireframe hitbox overlay.
3. Add E2E test generating contact sheets for strike and guard clips.

## Acceptance Criteria
- [ ] `arena render-clip` produces a crisp 6-panel PNG strip.
- [ ] Hitbox active frames highlight visibly when --show-hitboxes is passed.
- [ ] Telemetry logs clip render timing.

## Verify Command
```bash
cargo test -p render -p agent
```
