# arena-mugen-3d — Engineering & Agent Rules

This repository builds a proprietary, agent-first Rust 3D fighting auto-battler engine with a thin Tauri v2 desktop shell. Read [docs/north-star.md](docs/north-star.md) for the full vision, five architectural pillars, and `S1`–`S6` stage gates.

## 1. Crate Boundaries (Pragmatic, Direct Naming)

Every concern lives in one obvious crate with unidirectional dependencies:

| Crate | Owns | Must NOT own |
|---|---|---|
| `crates/telemetry` | Structured JSONL trace spans, timing, dogfooding metric assertions | Domain logic, rendering, I/O policy |
| `crates/rig` | Data-only fighter DSL, canonical 16-bone skeleton, procedural mesh/SDF builder, procedural animation evaluator, rig validator | GPU/windowing, combat rules |
| `crates/sim` | Fixed-60Hz deterministic combat sim, analytical capsule hit/hurtboxes, power-budget move validator, AI runner, replay hash | GPU/windowing, file/network I/O |
| `crates/render` | Low-level `wgpu` renderer, camera, headless turntable PNG capture for visual verification | Combat rules, world persistence |
| `crates/world` | Persistent league, fighter memory, rivalries, tournament ledger | Rendering, raw rig compilation |
| `crates/agent` | Native `arena` CLI + MCP server bridging frontier and local coding agents to the engine | Engine math or rendering internals |
| `src-tauri` | Thin Tauri v2 desktop window & IPC host (`desktop/index.html`) | Core simulation or rigging logic |

## 2. Mandatory Spec & Decision-Gate Triggers

STOP and write or update a spec (`docs/specs/`) or ADR (`docs/decisions/`) **before writing code** whenever a change touches any of these high-impact boundaries:

1. **Fighter DSL or Canonical Skeleton (`crates/rig`)** — adding/changing geometry primitives, bone names, joint limits, or skinning/attachment rules.
2. **Simulation Determinism or Power Budget (`crates/sim`)** — changing tick rate, hitbox math, RNG/hash rules, or UGC move balance formulas.
3. **New External Dependency** — we use low-level primitives only (`wgpu`, `winit`, `glam`, `serde`, `rusqlite`, `tauri`). Any new crate requires a short justification in an ADR or spec.
4. **Agent Plugin or MCP Contract (`crates/agent`, `plugin/`)** — changing CLI JSON output shapes, MCP tool schemas, or `SKILL.md` workflows.
5. **World Schema or Sandbox Security (`crates/world`, `crates/rig`)** — changing persistent storage schemas or anything touching untrusted UGC fighter inputs.

Use `docs/specs/TEMPLATE.md` for feature/subsystem specs and `docs/decisions/README.md` for ADRs.

## 3. Small, Atomic, Demonstrable E2E Slices

- **No umbrella tickets:** Every Waveboard ticket (`backlog/tasks/`) must be an atomic, single-owner leaf (~100–400 hand-written lines, 1–3 focused ACs, 1 exact verify command). Never bundle a contract spec, runtime implementation, renderer pass, and UI consumer into one ticket.
- **Separate contracts from implementations for extensibility:** Because we are building a low-level framework to extend over time, freeze each subsystem's core IR, data schema, and extension traits first (`TASK-XXX.01`), then land concrete producers (`TASK-XXX.02+`) and proof harnesses behind those stable boundaries.
- **Demonstrable end-to-end proof:** Never merge an isolated internal layer with no runnable proof (CLI command, headless sim hash, turntable PNG, JSONL telemetry check, or Tauri IPC check).
- **Traceability:** Every ticket links to a `SLICE-` doc and `horizon:` label (`horizon:now` only for immediately unblocked tickets; `horizon:next` for downstream tickets).

## 4. Telemetry & Dogfooding First

- Instrument every major operation (rig compile, sim tick batch, headless render, agent tool call) with `crates/telemetry` JSONL spans.
- Dogfood our own `arena` CLI + MCP server and `plugin/skills/fighter-forge/SKILL.md` whenever testing fighter creation or balance—never bypass the agent workflow with ad-hoc manual hacks.
- Visual changes must produce deterministic headless renders (`crates/render`) and pass geometric/telemetry invariant checks (e.g., bounding box, joint limits, frame budget).

## 5. Governance Precedence, Validation Tiers & Hygiene

- **ADR precedence:** An accepted ADR under `docs/decisions/` outranks any prose rule or doc. If they disagree, follow the ADR and fix the stale doc.
- **Measure what ships:** Never record metrics or health by hand—every timing, accuracy, and repair-turn signal is generated from `crates/telemetry` or CI.
- **Math & simulation calibration:** Every formula (SDF meshing, IK, power-budget weights, rival adaptation) is documented in `docs/specs/` or `docs/research/` and guarded by deterministic tests—no magic numbers hidden in code.
- **Validation tiers:** Run `./scripts/check.sh --fast` during Red/Green iteration, `./scripts/check.sh` (`--submit`: fmt, clippy, workspace tests, `arena health`, traceability) before every PR, and `./scripts/check.sh --full` at stage gates.
- **Naming & safety:** Prefer direct, plain names (`FighterSpec`, `MoveBudget`, `TraceSink`). Library crates inherit `[workspace.lints]` (`unsafe_code = "forbid"`, `clippy::unwrap_used = "deny"`).
- **Code intelligence & index hygiene:** Use Infigraph (`search`, `get_doc_context`, `trace_callers`, `search_docs`) first for cross-crate lookups; re-index after structural merges (`infigraph index`) and prune merged worktrees promptly.
