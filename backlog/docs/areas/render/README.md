---
id: CAP-render
kind: charter
area: render
status: active
---

# render

Owns the low-level offscreen `wgpu` rendering backend, headless visual verification captures (turntables and animation filmstrips), and the Tauri v2 desktop frame bridge + HUD shell.

## Owns

- Low-level `wgpu` offscreen `RenderTarget`, stylized lighting/cel-shader passes, and stage/hit-spark/hitbox debug overlays.
- Headless 4-view orthographic turntable PNGs (`render-preview`) and 6-frame animation contact sheets (`render-clip`).
- Live 60fps offscreen frame delivery into Tauri v2 (`src-tauri` + `desktop/index.html`) per ADR-0003.

## Does Not Own

- Geometry compilation or bone pose math (owned by `rig`).
- Combat rules or match state transitions (owned by `sim`).

## Contracts

- `docs/decisions/0003-tauri-v2-wgpu-viewport-architecture.md`

## Specs

- `docs/research/003-procedural-sdf-modeling-and-fighting-animation.md`

## Key Packages

- `crates/render`
- `src-tauri`

## Related Areas

- `rig`, `sim`, `agent`, `telemetry`
