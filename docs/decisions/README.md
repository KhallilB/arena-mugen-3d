# Architecture Decision Records

Write an ADR before changing any major boundary listed in [AGENTS.md](../../AGENTS.md): fighter DSL/rigging schema, simulation determinism/power-budget math, new external crates, agent plugin/MCP contracts, or world persistence/sandboxing.

| # | Decision | Status |
|---|---|---|
| [0001](0001-rust-workspace-and-tauri-desktop-shell.md) | Six low-level Rust workspace crates plus a thin Tauri v2 desktop shell | Accepted 2026-12-15 |
| [0002](0002-data-only-fighter-dsl-and-telemetry-first-verification.md) | Data-only fighter DSL and telemetry-first E2E verification | Accepted 2026-12-15 |
| [0003](0003-tauri-v2-wgpu-viewport-architecture.md) | Offscreen `wgpu` render pipeline with Tauri v2 canvas frame bridge | Accepted 2026-12-15 |

## Template
Every ADR includes: **Status**, **Context**, **Decision**, **Consequences**, **Non-goals**, and **Revisit if**.
