# Product Requirements Document (PRD) — `arena-mugen-3d` V1

**Status:** Active V1 Baseline  
**Date:** 2026-12-15  
**North Star:** [docs/north-star.md](north-star.md)  
**Execution Board:** 28 atomic Waveboard tickets across Stages `S1`–`S6` ([traceability.md](../backlog/docs/traceability.md))

---

## 1. Product Summary & Target Users

`arena-mugen-3d` is a proprietary, low-level Rust 3D fighting auto-battler engine with a thin Tauri v2 desktop app. Players and coding agents create unique, rigged, animated 3D fighters as declarative code ("code as graphics"), test them inside a fair deterministic fighting auto-battler, and campaign through a persistent world that remembers their fighter and adapts rivals to counter their winning strategies.

- **Primary V1 creator/dogfood user:** Developers and coding-agent users (Claude Code, Codex CLI, Cursor, and local agents such as OpenCode + Qwen/Ollama) authoring fighters via the native `arena` CLI/MCP plugin.
- **Primary V1 player target (validated at Wave 0):** Fighting-game and auto-battler players who want deep between-fight strategy, unique expressive fighters, and a reactive persistent league. *(Wave 0 `TASK-006.01` explicitly tests whether mainstream players adopt coding-agent plugins directly or need an in-game prompt wrapper over the same DSL.)*

---

## 2. Core User Loops (V1)

### Loop A — Prompt-to-Fighter Creation Loop (`S1`–`S3`)
1. User prompts a frontier or local coding agent using `plugin/skills/fighter-forge/SKILL.md`.
2. Agent authors a flat JSON `FighterPackage` (model, stance, motion style, custom animation overrides, power-budgeted moveset, AI profile) guided by published JSON Schemas and 3 reference archetypes.
3. Agent runs `validate_fighter`, `render_turntable`, `render_clip`, and `balance_report` over `arena mcp`.
4. Engine returns structured JSON diagnostics, 4-view PNG turntables, 6-frame animation contact sheets, and 100-match win-rate matrices; agent self-repairs until all checks pass.

### Loop B — Dense Fighting Auto-Battler Loop (`S4`–`S5`)
1. Player picks a validated fighter inside the Tauri v2 desktop app.
2. Before each bout, player configures tactical posture commands (`rushdown`, `counter_poke`, `zone_control`, `meter_burn`) and equips earned traits/relics.
3. Engine executes a deterministic 60Hz best-of-3 match (guard/blockstun, hitstop, knockback/wall-bounce, special meter, bone-attached WYSIWYG capsule hitboxes) while streaming ~2 KB/frame `FramePacket`s to the raw WebGL2 `<canvas>` at 60fps.
4. Player inspects live HUD, hitbox debug overlays, and telemetry, then advances through the regional campaign bracket.

### Loop C — Growing, Remembering World Loop (`S6`)
1. `crates/sim` emits a `MatchOutcome` (`winner`, `dominant_move_tags`, `ko_margin`, `replay_hash`).
2. `crates/world` appends a `WorldEvent` row to embedded SQLite (WAL mode), updating fighter scars/titles, faction territory control, and the **Nemesis Grudge & Adaptation Matrix**.
3. Surviving rivals level up and swap `AiProfile`/counter-traits to punish the player's dominant winning pattern.
4. Territory shifts alter active arena modifiers that feed directly back into `crates/sim::MatchSetup` on the next bout and survive app restarts.

---

## 3. Functional Requirements by Subsystem

### 3.1 Modeling, Rigging & Unique Animations (`crates/rig`)
- **Flat JSON + JSON Schema DSL:** Zero RON/YAML; flat shallow schemas (`schemas/*.schema.json`) compatible with `llama.cpp`/Ollama grammar-constrained decoding (`Research Paper 005`).
- **Hybrid Per-Bone Meshing:** Fast Surface Nets over per-bone local SDF + `smin` for smooth organic body parts + exact analytic parametric meshes (beveled prisms, tapered blades, lathed cones) for sharp armor/weapons. Hard cap: `<= 12,000` triangles, `< 50ms` compile time.
- **Canonical 16-Bone Humanoid + Weapon Sockets:** Fixed bone hierarchy plus `weapon_l` / `weapon_r` sockets, height bounds `[1.0, 2.6]m`, zero rest-pose limb clipping.
- **4-Layer Unique Animation System ([spec](specs/unique-animation-and-fighter-dsl.md)):**
  1. Canonical state slots (`idle`, `walk_fwd`, `walk_back`, `guard`, `hitstun`, `blockstun`, `knockdown`, `ko`, `light`, `heavy`, `special_1`, `special_2`, `throw`, `super`) with archetype default inheritance + per-fighter custom overrides.
  2. Per-character `StanceSpec` (base posture, spine tilt, guard silhouette) blended additively.
  3. Per-character `MotionStyle` (`weight`, `snappiness`, `overshoot`, `recoil_damping`).
  4. Sparse-keyframe `AnimSpec` (3–8 key poses + easing + frame markers) + 2-bone analytical IK + **Two-Pass Pose Split** (deterministic `GameplayPose` for hitboxes; render-only `RenderPose` for cosmetic springs).

### 3.2 Deterministic Fighting Auto-Battler (`crates/sim`)
- Fixed `60Hz` tick, zero GPU dependencies, deterministic `u64`-seeded RNG and replay state hash.
- Analytical segment-to-segment capsule collision driven strictly by **bone-attached WYSIWYG hitboxes** from `GameplayPose` (Pass 1).
- Formal **Power Budget (`sum(cost) <= B_fighter`)** coupling startup speed (`1/S`), swept hitbox volume/reach, damage/advantage, recovery/block risk, and unreactable reaction tax (`S < 15` frames).
- Full combat depth: guard/blockstun/chip, hitstop, knockback + wall-bounce, special meter, multi-height reach, best-of-3 rounds, declarative `AiProfile`, pre-match tactics/traits, and 5-bout campaign brackets.

### 3.3 Visual Verification & Live Tauri v2 Desktop (`crates/render`, `src-tauri`, `desktop/`)
- Offscreen `wgpu` renderer (`ADR-0003`) producing deterministic 4-view turntables (`arena render-preview`) and 6-frame animation contact sheets (`arena render-clip`) with optional hitbox wireframes.
- Live 60fps desktop playback via Tauri v2 binary `Channel` (`<= 4 KB/frame` `FramePacket`, `p95 <= 2.5ms`) into a zero-dependency raw WebGL2 `<canvas>` with HTML/CSS HUD, pre-match loadout UI, world map, and live telemetry panel. Zero `macOSPrivateApi` hacks and zero Three.js/Vite runtime bloat.

### 3.4 Universal Agent Plugin (`crates/agent`, `plugin/`)
- Single native Rust binary (`arena`) serving both CLI subcommands and stdio JSON-RPC MCP (`validate_fighter`, `render_turntable`, `render_clip`, `sim_match`, `balance_report`).
- Single Agent Plugins 1.0.0 package (`plugin/`) targeting Claude Code, Codex CLI, Cursor, and OpenCode/Ollama, shipped with 3 canonical reference fighters (`iron_striker`, `stone_warden`, `arc_sentinel`).

### 3.5 Persistent Reactive World (`crates/world`)
- Embedded SQLite WAL append-only `WorldEvent` ledger, fighter scars/titles, Nemesis Grudge & Adaptation Matrix, and faction territory arena modifiers.

### 3.6 Telemetry & Dogfooding (`crates/telemetry`)
- Day-1 JSONL `TraceEvent` spans across every crate, automated `arena trace-check` budget assertions, CI golden-trace determinism tests, and per-model agent-ergonomics reporting (`error_code`, `repair_turns`, latency).

---

## 4. Non-Functional Requirements & Hard Budgets

| Metric | Hard V1 Target | Enforcement |
|---|---|---|
| Fighter compile time | `< 50ms` per fighter | `crates/telemetry` + `arena trace-check` |
| Compiled mesh budget | `<= 12,000` triangles | `crates/rig` fail-closed validator |
| Gameplay pose evaluation | `< 200us` per fighter/frame | `crates/rig` + `arena trace-check` |
| Live desktop frame bridge | `<= 4 KB/frame`, `p95 <= 2.5ms` | `TASK-004.05`, `TASK-007.04`, `ADR-0003` |
| Untrusted fighter safety | `unsafe_code = "forbid"`, `unwrap_used = "deny"`, zero executable scripts | `Cargo.toml` lints + `ADR-0002` |
| Balance sweep fairness | Mirror win rate `40%–60%`, `< 5%` stalemates | `arena sim-sweep`, `TASK-002.04` |

---

## 5. Evidence Gates & Explicit V1 Non-Goals

- **Wave 0 Gate (`TASK-006.01`):** Must pass `>=4/5` frontier & `>=3/5` local valid fighters with 0 clipping, plus `>=6/10` blind mainstream silhouette/clip appeal, before opening `S5`/`S6` desktop/world investment.
- **V1 Convergence Gate (`TASK-007.03`):** Full end-to-end campaign in Tauri v2 with rival adaptation, faction shift, restart persistence, `cargo test --workspace`, `arena trace-check`, and `traceability --check` green.
- **Explicitly Deferred to V2:** Public UGC marketplace hosting/payments/DMCA portal (v1 freezes `FighterPackage` SHA-256 format so v2 is additive), online rollback PvP, photorealistic PBR, and free-text LLM narrative generation.
