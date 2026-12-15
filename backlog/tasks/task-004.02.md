---
id: TASK-004.02
title: Implement 4-view orthographic turntable camera and arena render-preview CLI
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
  - TASK-001.02
  - TASK-004.01
---

## Goal
Auto-frame and render front, side, 3/4, and back orthographic PNGs of any FighterPackage via `arena render-preview` so humans and agents can visually verify silhouettes.

## Extension Point & Boundary
crates/render::turntable + crates/agent CLI.

## Direct Steps
1. Implement bounding-box auto-framing orthographic camera across 1.0m–2.6m heights.
2. Wire `arena render-preview <pkg> --out <dir>` writing 4 PNGs + manifest JSON.
3. Add E2E test verifying all 4 PNGs exist and emit render telemetry.

## Acceptance Criteria
- [ ] Writes front.png, side.png, three_quarter.png, and back.png.
- [ ] All 3 reference archetypes frame cleanly inside viewport margins.
- [ ] Telemetry records total render_us across all 4 views.

## Verify Command
```bash
cargo test -p render -p agent
```
