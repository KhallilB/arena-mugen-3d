# Research Paper 005: Low-Level Contracts — Agent DSL, Hybrid Meshing, Frame-Data Budgets, and Tauri 60fps Streaming

**Date:** 2026-12-15  
**Status:** Active Implementation Reference  
**Areas:** `rig`, `sim`, `render`, `agent`, `telemetry`

## 1. Agent DSL Format: Flat JSON + JSON Schema (Drop RON)
Local inference runtimes (`llama.cpp`, Ollama, vLLM, XGrammar) compile **JSON Schema** directly into token-level finite-state logit masks, driving structural syntax errors to **0%** even on 7B–32B local models (Qwen2.5/3-Coder). By contrast, RON, YAML, and TOML lack native grammar-constrained decoding and require error-prone custom GBNF or retry loops.

**Rules for `crates/rig` & `crates/sim` schemas (`TASK-001.01`, `TASK-002.01`):**
- Author all fighter specs (`FighterSpec`, `AnimSpec`, `MoveSpec`, `AiProfile`, `FighterPackage`) in **strict JSON** backed by published JSON Schemas (`schemas/*.schema.json`).
- Keep schemas **flat and shallow**—avoid deeply nested recursive `oneOf`/`anyOf` trees that slow down local grammar mask compilation.
- When invoking local reasoning models (e.g., Qwen thinking variants), separate reasoning blocks from the schema-constrained JSON output stream.

## 2. Hybrid Per-Bone Meshing: Fast Surface Nets + Exact Analytic Gear
Pure **Fast Surface Nets** is blazing fast and SIMD-friendly in Rust, with trivial seam handling, but rounds sharp angles into blobs. Pure **Dual Contouring (QEF)** preserves sharp corners but requires per-cell 3×3 SVD solving, introduces chunk-seam cracks, and risks non-manifold inversions.

**Rules for `crates/rig::mesh` (`TASK-001.02`):**
- **Organic parts (`smooth_sdf`):** Compile per-bone local SDFs (`capsule`, `ellipsoid`, `smin`) using **Fast Surface Nets** for smooth limbs, torsos, and heads.
- **Hard-surface gear (`analytic`):** Compile sharp armor plates, blades, shields, and horns using **exact analytic parametric mesh builders** (beveled prisms, tapered blades, lathed cones) attached rigidly to the same 16 canonical bones.
- **Zero per-frame marching:** Meshing runs once at fighter load/compile time (`<50ms`, `<=12,000` triangles total).

## 3. Two-Pass Deterministic Pose Split
To prevent cosmetic procedural motion from breaking deterministic 60Hz hit registration or replay hashes (`TASK-001.04`, `TASK-002.02`):
- **Pass 1 — Gameplay Pose (Deterministic):** Canonical 16-bone transforms from `AnimSpec` keyframes + 2-bone analytical IK. Drives analytical capsule hit/hurtboxes and the simulation replay hash.
- **Pass 2 — Cosmetic Layer (Render-Only):** Spring-damper hit-react recoil, momentum lean, cape/weapon follow-through, and hitstop micro-shake layered strictly on top of Pass 1 for rendering; never mutates gameplay capsules.

## 4. Mathematical Fighting-Game Power Budget (`crates/sim`)
Every fighter's custom moveset is constrained by a finite **Power Budget (`B`)** grounded in frame-data Risk/Reward economics (`TASK-002.01`):
- Total duration: `T = S + A + R` (Startup, Active, Recovery).
- Block frame advantage: `FA_block = Blockstun - R`.
- Reaction tax: unreactable moves (`S < 15` frames, `<250ms`) carry a steep speed multiplier; reactable moves (`S >= 20`) earn larger reach/damage allowances.
- Move cost couples speed (`1/S`), spatial hitbox volume (`H`), reward (`Damage + Positional + Hit Advantage`), and defensive risk (`Recovery + max(0, -FA_block)`):
  - **Fast + Safe** (`S <= 6`, `FA_block >= -2`) → strictly low damage and short reach.
  - **Long Reach / High Damage** → must pay via slower startup (`S >= 14`), high whiff/block recovery (`FA_block <= -8`), or Special Meter cost.
- `sum(cost(move_i)) <= B_fighter` ensures rushdown, grappler, and zoner archetypes stay asymmetric yet fair.

## 5. Tauri v2 60fps Desktop Viewport Throughput (`ADR-0003` Refinement)
Benchmarks on macOS `WKWebView` show that streaming raw uncompressed RGBA frames (`3.68 MB` at 720p = `220 MB/s`; `8.29 MB` at 1080p = `480 MB/s`) over Tauri IPC or custom URI protocols causes continuous JS `ArrayBuffer` allocations, GC pressure, and main-thread stalls inside the `16.67ms` budget.

**Rules for `crates/render` & `src-tauri` (`TASK-004.05`):**
- **Headless CLI / Agent / CI renders:** `crates/render` (`wgpu`) renders deterministic offscreen PNG turntables (`arena render-preview`) and 6-frame clip strips (`arena render-clip`).
- **Live 60fps Tauri v2 desktop arena:** Upload each fighter's compiled `CompiledMesh` buffers **once at match load** (~50–200 KB), then stream compact **~2 KB/frame binary `FramePacket`s** (16 bone matrices × 2 fighters + camera + hit-sparks + HUD state = `~120 KB/s`, **1,800× smaller** than raw RGBA) over a Tauri v2 binary `Channel` into a zero-dependency raw WebGL2 `<canvas>` shader in `desktop/` matching our cel/lambert shading.
