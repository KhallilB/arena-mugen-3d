# North Star — `arena-mugen-3d`

**One-line vision:** Build a proprietary, agent-first Rust 3D fighting auto-battler engine where fighters are forged as code, rigged and animated procedurally through frontier or local coding agents, and tested in a dense persistent world that grows and remembers every fighter—laying the foundation for a safe, fair, player-driven character marketplace.

---

## 1. Why This Exists (and Why It Is Hard)

Most fighting games lock characters inside proprietary art pipelines (Maya, Blender, hand-painted skin weights, manual frame-data tuning). Most UGC sandboxes (M.U.G.E.N., Steam Workshop mods) swing to the opposite extreme: anyone can upload anything, so balance collapses into 1-frame exploits, visuals clash, and arbitrary scripts create security nightmares.

`arena-mugen-3d` bets on a third path: **treat a 3D fighter—its silhouette, skeleton, animations, moveset, and AI—as structured, verifiable code compiled by a purpose-built low-level engine.**

That is intentionally ambitious. To pull it off without collapsing under scope, five hard problems must reinforce each other rather than fight each other:

1. **A proprietary low-level engine shaped for coding agents**, not just human clicks.
2. **Code-as-graphics modeling, rigging, and animation** that looks stylized and readable without Blender or black-box 3D diffusion.
3. **One universal plugin surface** that works across both frontier coding agents and local models.
4. **A dense fighting auto-battler** whose rules stay fair even when every character has a custom moveset.
5. **A living world** that remembers your fighter's history, adapts rivals to counter you, and carries cleanly into a future marketplace.

---

## 2. System Architecture at a Glance

Every layer has one direct owner, unidirectional dependencies, and structured telemetry from Day 1.

```mermaid
flowchart LR
  Agents["Frontier & Local Agents<br/>(Claude, Codex, Cursor, OpenCode)"] -->|MCP + SKILL.md| AgentCLI["crates/agent<br/>(arena CLI & MCP)"]
  AgentCLI --> Rig["crates/rig<br/>(SDF/CSG DSL, 16-Bone Rig, IK & Anims)"]
  AgentCLI --> Sim["crates/sim<br/>(60Hz Combat, Power Budget, AI, Meta)"]
  AgentCLI --> Render["crates/render<br/>(Offscreen wgpu, Turntables, Arena)"]
  World["crates/world<br/>(SQLite Ledger, Rivals, Factions)"] -->|MatchSetup| Sim
  Sim -->|MatchOutcome| World
  Rig --> Render
  Sim --> Render
  Render -->|"Binary Channel (~2KB FramePacket)"| Tauri["src-tauri + desktop/<br/>(Tauri v2 Shell, WebGL2 & HUD)"]
  World --> Tauri
  Rig -.-> Telemetry["crates/telemetry<br/>(JSONL Spans & Budgets)"]
  Sim -.-> Telemetry
  Render -.-> Telemetry
  World -.-> Telemetry
  AgentCLI -.-> Telemetry
  Telemetry --> Tauri
```

---

## 3. The Five Pillars

### Pillar 1 — Proprietary Low-Level Engine Tuned for Agent Efficiency
We build on a six-crate Rust workspace (`telemetry`, `rig`, `sim`, `render`, `world`, `agent`) plus a thin Tauri v2 desktop host (`src-tauri`). We restrict external dependencies to low-level primitives (`wgpu`, `glam`, `png`, `serde`, `rusqlite`, `tauri`) and forbid heavyweight game-engine frameworks or runtime Blender/Three.js dependencies (`ADR-0001`).

Why? Because **agent efficiency is an architectural property, not an afterthought**:
- **Headless by default:** Simulation, rigging, validation, and even 3D rendering (`ADR-0003`) run headlessly from a single native binary (`arena`). An agent can compile a fighter, inspect 4-view PNGs and 6-frame attack strips, and run a 100-match balance sweep in seconds without opening a window.
- **Fail-closed machine diagnostics:** Every invalid bone proportion, clipping limb, or over-budget move returns a structured JSON error naming the exact rule and bone/move id so an agent repairs it in 1–2 turns instead of guessing.
- **Telemetry as a first-class crate:** Every subsystem emits JSONL spans (`crates/telemetry`). We measure compile time, render time, match determinism, validation error taxonomy, and model repair turns—so we tune the engine for coding agents using real data.

### Pillar 2 — Code-as-Graphics Modeling, Rigging & Procedural Animation
Coding agents—especially local 27B–35B models—struggle with zero-shot organic quad topology and manual vertex weight painting, but excel at structured compositional geometry inside a feedback loop (`Research Paper 001`, `Research Paper 003`).

Our modeling and rigging system (`crates/rig`) is designed around that reality:
- **Data-only declarative DSL (`ADR-0002`):** Fighters never run arbitrary executable code. A `FighterPackage` contains declarative specs (`FighterSpec`, `AnimSpec`, `MoveSpec`, `AiProfile`) plus a SHA-256 manifest.
- **Compile-time per-bone SDF + Smooth CSG:** Each of the 16 canonical humanoid bones owns a local Signed Distance Field graph (`capsule`, `box`, `ellipsoid`, `cone`, `torus` combined via `union`, `subtract`, `smooth_union`, `mirror_x` and flat stylized color zones). At compile time, `crates/rig` meshes each bone via Surface Nets (smooth forms) or Dual Contouring (sharp armor/blades) within a strict `12,000`-triangle cap. At 60Hz runtime, meshes simply follow bone transforms with zero per-frame voxel marching.
- **Custom keyframes + procedural layering:** Users and agents author compact `AnimSpec` keyframe poses with combat markers (`hit_active`, `cancel_window`). On top of those clips, the engine layers **2-bone analytical IK** (foot grounding and multi-height strike reach across `1.15m`–`2.45m` fighters), **spring-damper secondary motion** (hit-react recoil and momentum lean), and **hitstop** freeze frames.
- **Closed-loop visual proof:** `arena render-preview` produces 4-view orthographic turntables and `arena render-clip` produces 6-frame motion contact sheets with optional hitbox overlays, letting both humans and coding agents see motion and silhouette bugs directly.

### Pillar 3 — Universal Coding-Agent Plugins (Frontier + Local)
Rather than maintaining brittle per-IDE integrations, we ship **one native binary (`arena`)** exposing both CLI subcommands and a stdio MCP server, packaged as an **Agent Plugins 1.0.0** bundle (`plugin/plugin.json`, `plugin/mcp.json`, `plugin/skills/fighter-forge/SKILL.md`). That single package natively targets Claude Code, Codex CLI, Cursor, and local coding agents such as OpenCode + Qwen/Ollama (`Research Paper 002`).

To make local models actually succeed, we ship **3 canonical reference archetypes** (`iron_striker` rushdown, `stone_warden` grappler, `arc_sentinel` zoner) as verified few-shot fixtures and track per-model repair turns in `crates/telemetry`.

### Pillar 4 — A Dense, Fair Fighting Auto-Battler
In an auto-battler, players cannot out-micro broken frame data—so balance failures kill retention twice as fast (`Research Paper 002`, `Research Paper 004`).

`crates/sim` pairs real fighting-game depth with hard mathematical guardrails:
- **Deterministic 60Hz combat:** Analytical segment-to-segment capsule hit/hurtboxes, guard/blockstun/chip damage, hitstop, knockback and wall-bounce, special/super meter, multi-height spacing, and best-of-3 round rules—all verified by deterministic replay hashes.
- **Power-budget move grammar:** Every custom move's startup, active window, recovery, hitbox volume, and damage are coupled to a fixed fighter point budget. 1-frame startups and full-screen disjointed hitboxes are structurally rejected before a match starts.
- **Automated balance sweeps:** `arena sim-sweep` and the `balance_report` MCP tool run 100-match headless benchmarks against reference archetypes so agents tune custom movesets objectively.
- **Strategic between-fight loop:** Before locking in a bout, players issue tactical posture commands (`rushdown`, `counter_poke`, `zone_control`, `meter_burn`), equip earned traits/relics, and navigate structured multi-bout campaign brackets.

### Pillar 5 — A World That Grows and Remembers Your Character
A match log is not a world. `crates/world` runs a macro state machine connected to `crates/sim` strictly through `MatchSetup` and `MatchOutcome` (`Research Paper 004`):
- **Append-only SQLite `WorldEvent` ledger:** Crash-safe WAL persistence tracks every fighter's lineage, victories, defeats, scars, and earned titles across restarts.
- **Nemesis Grudge & Adaptation Matrix:** Surviving rivals record *how* you beat them (dominant move tags, comeback margins). When they return, they level up and adapt their `AiProfile` and counter-traits to punish your previous winning pattern.
- **Living territory & combat feedback:** Campaign outcomes shift faction control over arenas, altering active arena modifiers (wall-bounce intensity, meter gain) that feed directly back into `crates/sim::MatchSetup`.
- **Marketplace-ready by construction (v2):** Because every v1 fighter is a sandboxed, power-budgeted, SHA-256-signed `FighterPackage`, a future v2 public character marketplace can plug directly onto the v1 format without rewriting the engine.

---

## 4. How We Stay Honest: Evidence Gates & Non-Goals

Ambition without falsifiers turns into a 15-month engine rewrite with no game. We govern this project with two hard rules:

1. **Wave 0 Empirical Proof Gate (`TASK-006.01`):** Before building the full live Tauri frame bridge (`S5`) and SQLite world (`S6`), we prove the riskiest bet first:
   - `>=4/5` frontier-agent and `>=3/5` local-agent prompted fighters compile and rig with `0` clipping violations.
   - `>=6/10` external mainstream auto-battler players rate the code-as-graphics silhouettes and motion strips appealing in a blind test.
   - We measure whether mainstream players will adopt coding-agent plugins directly or require an in-game prompt wrapper over the same DSL (keeping `plugin/` as the Creator SDK).
2. **Explicit V1 Non-Goals (Deferred to V2):**
   - Public UGC marketplace hosting, payments, and DMCA moderation portal (format is ready in v1; hosting waits for v2).
   - Online rollback PvP netcode (v1 is local + async ghost/league battles).
   - Photorealistic PBR textures and motion-capture pipelines (v1 commits to stylized SDF/CSG + procedural animation).
   - Open-ended free-text LLM narrative RPG generation (v1 uses structured, deterministic world events, rival adaptations, and faction shifts).

---

## 5. V1 Execution Spine (`S1`–`S6`)

All work is decomposed into **28 atomic, single-owner Waveboard tickets** (`backlog/tasks/`) linked to 4 demonstrable end-to-end slices (`backlog/docs/traceability.md`):

| Stage | Focus | Demonstrable E2E Proof |
|---|---|---|
| **S1** | Frozen contracts (`FighterSpec`, `AnimSpec`, `MoveSpec`, `FighterPackage`), JSONL telemetry, 3 reference archetypes | `cargo test --workspace` + `arena trace-check` green on reference fixtures |
| **S2** | Per-bone SDF/CSG mesher, kinematic validator, custom anims + 2-bone IK/springs, headless `wgpu` turntables & filmstrips | `arena validate-fighter`, `arena render-preview`, `arena render-clip` emit verified PNGs & telemetry |
| **S3** | Native `arena mcp`, Agent Plugins 1.0.0 (`plugin/`), agent-ergonomics report, **Wave 0 Proof Gate** | Frontier + local agents complete loop; 10-player blind test clears `TASK-006.01` |
| **S4** | 60Hz fighting depth (guard, hitstop, knockback, meter, rounds), AI balance sweeps, tactics/traits/brackets, `balance_report` MCP | Deterministic 5-bout headless campaign + balanced 100-match sweeps |
| **S5** | Real-time 3D arena + hit-sparks/hitbox overlay, ADR-0003 Tauri frame bridge, desktop HUD & telemetry inspector | Live 60fps Tauri v2 fights within `2.5ms` p95 readback budget (`TASK-007.04`) |
| **S6** | SQLite `WorldEvent` ledger, Nemesis rival adaptation, faction arena modifiers, world UI, **V1 Campaign Proof** | Prompt fighter → campaign → rival adapts → faction shifts → restart Tauri → state persists & `arena trace-check` exits `0` (`TASK-007.03`) |

---

## 6. Foundational References

- [AGENTS.md](../AGENTS.md) — Crate boundaries, atomic ticket rules, and mandatory spec/ADR triggers.
- [ADR-0001](decisions/0001-rust-workspace-and-tauri-desktop-shell.md) · [ADR-0002](decisions/0002-data-only-fighter-dsl-and-telemetry-first-verification.md) · [ADR-0003](decisions/0003-tauri-v2-wgpu-viewport-architecture.md)
- [Research 001](research/001-code-as-graphics-rigging-and-procedural-animation.md) · [Research 002](research/002-agent-plugin-standards-and-ugc-autobattler-balance.md) · [Research 003](research/003-procedural-sdf-modeling-and-fighting-animation.md) · [Research 004](research/004-dense-autobattler-progression-and-reactive-world-memory.md) · [Research 005](research/005-low-level-contracts-meshing-budgets-and-frame-bridge.md)
- [Backlog Traceability Index](../backlog/docs/traceability.md)
