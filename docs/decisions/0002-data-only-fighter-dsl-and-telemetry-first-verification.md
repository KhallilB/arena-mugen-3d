# ADR-0002: Data-Only Fighter DSL and Telemetry-First Verification

- **Status:** Accepted (2026-12-15)

## Context
Users and coding agents (both frontier and local) will generate custom 3D fighters, rigs, animations, and movesets—eventually shared on a public marketplace. Allowing arbitrary executable code per fighter creates RCE security holes, breaks deterministic replay, and causes slow compile loops.

## Decision
1. **Data-only fighter DSL:** Fighters are declarative data specs compiled and validated by `crates/rig` and `crates/sim` against hard geometric, polygon, joint-limit, and power-budget invariants.
2. **Telemetry-first verification:** `crates/telemetry` is a Day-1 dependency of every crate. Every rig build, headless sim run, render capture, and agent tool call emits structured JSONL `TraceEvent` records used by automated E2E tests and dogfooding dashboards.

## Consequences
- Untrusted UGC fighters are sandboxed by construction—no arbitrary code execution.
- Coding agents receive structured, machine-readable diagnostics + headless PNG renders to self-correct in tight loops.
- Expressiveness is bounded by the DSL primitives we add intentionally over time.

## Non-goals
- Turing-complete user scripting (Lua/WASM fighter plugins) in v1.

## Revisit if
- The Wave 0 spike proves that declarative parametric/SDF specs cannot hit the visual-appeal bar (`>=6/10` blind mainstream player pass rate).
