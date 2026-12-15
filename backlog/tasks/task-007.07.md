---
id: TASK-007.07
title: Wire Tauri v2 world map, faction standing, rival grudge cards, and campaign bracket UI
status: To Do
priority: medium
milestone: v1-s6
labels:
  - area:render
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-v1-world
dependencies:
  - TASK-007.02
  - TASK-007.06
---

## Goal
Surface the living world inside Tauri v2: regional faction map, rival grudge/adaptation cards showing why a rival countered you, fighter scar/title sheet, and campaign progression.

## Extension Point & Boundary
src-tauri + desktop/ (thin UI views over crates/world IPC).

## Direct Steps
1. Add Tauri IPC commands get_world_state, get_rival_dossier, and advance_campaign.
2. Add world/campaign and rival-grudge panels in desktop/index.html.
3. Verify Rust IPC unit tests and live `pnpm run tauri:dev` walkthrough.

## Acceptance Criteria
- [ ] Tauri IPC tests pass for world state, rival dossiers, and campaign advancement.
- [ ] Desktop UI clearly shows rival adaptations, faction shifts, and fighter titles.

## Verify Command
```bash
cargo test -p arena-desktop
```
