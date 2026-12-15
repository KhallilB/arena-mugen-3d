---
id: SLICE-v1-desktop-loop
kind: slice
area: render
vertical: create
journey: JOURNEY-fighter-spike
release: v1
status: active
---

# Live 60fps 3D Arena Playback and Inspector in Tauri v2

## Why

Players and developers need to watch live 60fps fights, configure pre-match tactics/traits, toggle hitbox debug overlays, and inspect live telemetry inside the native Tauri v2 desktop app without macOS private-API hacks.

## Promise

Launch `pnpm run tauri:dev`, select a fighter and pre-match loadout, watch a smooth 60fps 3D match rendered by `crates/render` via the ADR-0003 frame bridge, and inspect live telemetry.

## Preconditions

- Wave 0 proof gate (`TASK-006.01`) passed and `crates/render` offscreen pipeline (`TASK-004.01`) + fighting sim (`TASK-002.03`) complete.

## Steps

1. Render 2-fighter 3D arena, dynamic fighting camera, hit-sparks, and hitbox overlay via `crates/render`.
2. Upload `CompiledMesh` once at load, stream ~2 KB/frame binary `FramePacket`s over a Tauri v2 `Channel` to raw WebGL2 `<canvas>`, layer HUD + loadout + telemetry panels, and run 300-frame budget verification.

## Expected Result

Live 1280×720@60fps playback runs cleanly inside Tauri v2 with `p95` readback latency `<= 2.5ms` and 0 `arena trace-check` violations.

## Failure Paths

- If readback latency exceeds `2.5ms` p95, ADR-0003 revisit trigger activates the native `raw-window-handle` `RenderTarget` backend.

## Evidence

- `docs/decisions/0003-tauri-v2-wgpu-viewport-architecture.md`
- `src-tauri/src/lib.rs` (`health_command_returns_ok`)
- `TASK-007.04`

## Owning Tickets

| Ticket | What it delivers |
|---|---|
| TASK-004.04 | Real-time 3D arena stage pass, dynamic fighting camera, hit-sparks, and hitbox overlay |
| TASK-004.05 | Tauri v2 binary Channel (`FramePacket` -> raw WebGL2) and 60fps latency benchmark |
| TASK-007.02 | Tauri v2 desktop HUD, pre-match tactic/loadout screen, fighter inspector, and telemetry panel |
| TASK-007.04 | 60fps desktop frame-budget telemetry and zero-crash E2E render smoke test |

## Status

Not yet demonstrable (0 of 4 tickets done).
