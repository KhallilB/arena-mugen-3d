---
id: SLICE-wave0-spike
kind: slice
area: rig
vertical: create
journey: JOURNEY-fighter-spike
release: v1
status: active
---

# Wave 0 Code-as-Graphics, Procedural Animation, and Agent-Plugin Proof

## Why

Before building full desktop and world layers, we need empirical proof that frontier and local coding agents can generate appealing, cleanly rigged, animated fighters via our declarative SDF/CSG DSL and unified MCP/plugin workflow.

## Promise

A coding agent prompts a fighter, validates its 16-bone rig and power budget, renders a 4-view turntable PNG and 6-frame animation contact sheet, and logs efficiency telemetry in one closed loop.

## Preconditions

- Clean Rust workspace (`crates/{telemetry,rig,sim,render,world,agent}`, `src-tauri`) compiles and passes `cargo test --workspace`.

## Steps

1. Freeze `FighterSpec`/`AnimSpec`/`MoveSpec` IRs, telemetry JSONL writer, and 3 canonical reference fighters.
2. Compile per-bone SDF/CSG meshes, kinematic invariants, 2-bone IK/secondary motion, and headless turntable + filmstrip renders.
3. Run `arena mcp` + `plugin/` across frontier and local agents, analyze error taxonomy, and execute the 10-day Wave 0 gate (`TASK-006.01`).

## Expected Result

Fighters compile in `<50ms` within `12,000` tris and 0 clipping violations, render crisp turntables and clip strips, and clear the Wave 0 visual + workflow thresholds.

## Failure Paths

- Invalid SDF bounds, bone proportions, or exploit moves fail closed with structured JSON diagnostics for agent self-repair.

## Evidence

- `crates/rig/src/lib.rs`, `crates/sim/src/lib.rs`, `crates/telemetry/src/lib.rs`, `crates/agent/src/lib.rs`
- `TASK-006.01`

## Owning Tickets

| Ticket | What it delivers |
|---|---|
| TASK-001.01 | Freeze FighterSpec SDF/CSG DSL, AnimSpec IR, 16-bone skeleton, and FighterPackage manifest |
| TASK-002.01 | Freeze MoveSpec power-budget grammar, MatchSetup/MatchOutcome events, and RNG contract |
| TASK-003.01 | FileTraceSink JSONL writer, `arena trace-check` CLI, and agent-ergonomics schema |
| TASK-005.00 | 3 canonical reference FighterPackages (rushdown, grappler, zoner) |
| TASK-001.02 | Compile-time per-bone SDF/CSG evaluator and Surface Nets / Dual Contouring mesher |
| TASK-001.03 | Kinematic invariant validator and `arena validate-fighter` CLI |
| TASK-001.04 | AnimSpec evaluator, 2-bone analytical IK, and procedural secondary motion |
| TASK-004.01 | Low-level `wgpu` offscreen RenderTarget, stylized cel/lambert pipeline, and PNG encoder |
| TASK-004.02 | 4-view orthographic turntable camera and `arena render-preview` CLI |
| TASK-004.03 | 6-frame animation contact-sheet renderer and `arena render-clip` CLI |
| TASK-005.01 | Native stdio MCP server (`arena mcp`) exposing fighter forge tools |
| TASK-005.02 | Agent Plugins 1.0.0 package and frontier + local agent E2E verification |
| TASK-003.02 | Agent-ergonomics telemetry report and golden-trace CI determinism guard |
| TASK-006.01 | 10-day Wave 0 proof spike and `BUILD FOUNDATION` re-gate |

## Status

Not yet demonstrable (0 of 14 tickets done).
