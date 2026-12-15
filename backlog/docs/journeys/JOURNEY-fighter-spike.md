---
id: JOURNEY-fighter-spike
kind: journey
vertical: create
status: active
---

# Prompt to Living-World Auto-Battler V1

## Outcome

A developer or player can prompt a custom code-as-graphics fighter through a frontier or local coding agent, visually verify its SDF/CSG rig and procedural animations, test its power-budgeted moveset in a dense fighting auto-battler, watch 60fps matches inside Tauri v2, and progress through a persistent world that grows and adapts to their character.

## Who

Solo engine developer dogfooding with coding agents, followed by early external auto-battler testers.

## Path

1. Freeze contracts, compile SDF/CSG rigs + custom/procedural animations, verify via headless turntables/filmstrips, and clear the Wave 0 proof spike (`SLICE-wave0-spike`).
2. Deepen 60Hz fighting mechanics, AI balance sweeps, pre-match tactics/traits, and campaign brackets (`SLICE-v1-autobattler`).
3. Render live 60fps 3D arena playback and HUD/inspector inside Tauri v2 (`SLICE-v1-desktop-loop`).
4. Persist fighter memory, evolving Nemesis rivals, and faction territory control in SQLite feeding back into combat (`SLICE-v1-world`).

## Signals

- `>=4/5` frontier and `>=3/5` local coding-agent fighters compile and rig with 0 clipping violations.
- `>=6/10` external auto-battler players rate silhouettes/clips appealing in a blind test.
- Live 1280×720@60fps Tauri frame bridge holds `p95 <= 2.5ms` and full campaign restart preserves rival adaptation.

## Slices

- `SLICE-wave0-spike` — Contracts, SDF/CSG modeling, custom/procedural anims, headless visuals, MCP plugin, and Wave 0 proof gate (`S1`–`S3`).
- `SLICE-v1-autobattler` — Dense 60Hz fighting mechanics, AI balance sweeps, pre-match tactics/traits, and run brackets (`S4`).
- `SLICE-v1-desktop-loop` — Live 60fps `wgpu` arena inside Tauri v2, HUD, inspector, and frame-budget verification (`S5`).
- `SLICE-v1-world` — SQLite world ledger, Nemesis rival adaptation, faction territory modifiers, and full V1 campaign proof (`S6`).

## Status

Not yet walkable (0 of 4 slices demonstrable).
