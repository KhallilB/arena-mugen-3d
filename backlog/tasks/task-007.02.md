---
id: TASK-007.02
title: Build Tauri v2 desktop HUD, pre-match tactic/loadout screen, fighter inspector, and telemetry panel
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
  - TASK-004.05
  - TASK-002.05
---

## Goal
Deliver the interactive desktop UI layered cleanly over the 3D arena canvas: health/meter/round HUD, pre-match tactic & trait loadout picker, fighter turntable inspector, and live telemetry panel.

## Extension Point & Boundary
src-tauri + desktop/ (thin UI shell; zero sim/rig math).

## Direct Steps
1. Add Tauri IPC commands for fighter list, pre-match loadout, match control, and telemetry stream.
2. Build clean HUD, pre-match loadout panel, and hitbox-debug toggle in desktop/index.html.
3. Verify Rust IPC unit tests and live `pnpm run tauri:dev` launch.

## Acceptance Criteria
- [ ] All Tauri IPC commands covered by passing Rust unit tests.
- [ ] Desktop app lets a user pick tactics/traits, watch a live 3D fight, and inspect telemetry.

## Verify Command
```bash
cargo test -p arena-desktop
```
