# arena-mugen-3d

Proprietary, agent-first Rust 3D fighting auto-battler engine with a Tauri v2 desktop shell.

## Architecture

- **`crates/telemetry`** — Structured JSONL tracing, timing spans, and dogfooding metric assertions.
- **`crates/rig`** — Data-only code-as-graphics fighter DSL, canonical 16-bone skeleton, procedural geometry, and procedural animations.
- **`crates/sim`** — Headless fixed-60Hz deterministic combat simulation, analytical capsule collision, and power-budget move validation.
- **`crates/render`** — Low-level `wgpu` renderer and deterministic headless turntable PNG capture.
- **`crates/world`** — Persistent league, fighter memory, rivalries, and tournament history.
- **`crates/agent`** — Unified `arena` CLI + MCP server and Agent Plugins 1.0.0 package (`plugin/`) for frontier and local coding agents.
- **`src-tauri`** — Thin Tauri v2 desktop shell (`desktop/index.html`).

## Commands

```bash
cargo test --workspace          # run all Rust unit tests across all crates + Tauri shell
cargo run --bin arena -- health # verify headless sim, rig, and telemetry pipeline
pnpm run traceability:check     # verify backlog/docs cross-references and Waveboard index
pnpm run tauri:dev              # launch the Tauri v2 desktop shell
```

## Documentation & Governance

- [North Star](docs/north-star.md) — Complete product vision, 5-pillar architecture, Wave 0 evidence gates, and `S1`–`S6` execution spine.
- [V1 PRD](docs/prd-v1.md) — Full product & functional requirements, hard performance budgets, and v1/v2 cutline.
- [Unique Animation & Fighter DSL Spec](docs/specs/unique-animation-and-fighter-dsl.md) — 4-layer unique character animation contract and flat JSON Schema DSL.
- [AGENTS.md](AGENTS.md) — Engineering rules, crate boundaries, and mandatory spec/ADR triggers.
- [Research Papers](docs/research/) — Evidence-backed technical foundations for code-as-graphics rigging, agent plugins, and UGC balance.
- [Architecture Decision Records](docs/decisions/README.md) — Durable record of major technical choices.
- [Specs](docs/specs/TEMPLATE.md) — Falsifiable spec template for new subsystems and contracts.
- [Backlog & Traceability](backlog/docs/INDEX.md) — Area charters, verticals, journeys, slices, and Waveboard execution graph.
