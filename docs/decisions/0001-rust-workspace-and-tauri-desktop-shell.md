# ADR-0001: Six Low-Level Rust Workspace Crates Plus a Thin Tauri v2 Desktop Shell

- **Status:** Accepted (2026-12-15)

## Context
The v0 prototype paired Three.js, TypeScript, Vite, Python rigging scripts, and headless Blender behind Tauri v2. Rebuilding for an agent-first proprietary engine requires deterministic headless simulation, fast CLI/MCP verification loops, minimal dependencies, and a desktop window for visual inspection and gameplay.

## Decision
Organize the repository as a single Rust Cargo workspace with six direct, single-purpose crates (`telemetry`, `rig`, `sim`, `render`, `world`, `agent`) plus `src-tauri` as a thin Tauri v2 desktop host serving a zero-build static shell (`desktop/index.html`). Restrict dependencies to low-level primitives (`wgpu`, `winit`, `glam`, `serde`, `rusqlite`, `tauri`) and forbid high-level game engine frameworks or Blender/Three.js runtime dependencies.

## Consequences
- Every subsystem (`sim`, `rig`, `world`, `agent`) compiles and tests headlessly with `cargo test --workspace` in seconds.
- Coding agents operate directly on one native `arena` CLI/MCP binary without juggling Python/Node/Blender toolchains.
- We accept owning our own minimal renderer (`crates/render`) and procedural rigging compiler (`crates/rig`).

## Non-goals
- Photorealistic PBR asset pipelines or web-browser Three.js runtimes.

## Revisit if
- Custom `wgpu` rendering maintenance consumes >50% of development time past Wave 1 without hitting visual quality targets.
