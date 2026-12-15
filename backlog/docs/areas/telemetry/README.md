---
id: CAP-telemetry
kind: charter
area: telemetry
status: active
---

# telemetry

Owns structured JSONL span tracing, latency/invariant budget enforcement, golden-trace regression tests, and agent-ergonomics metrics across every engine subsystem.

## Owns

- `TraceEvent`, `TraceSink`, `FileTraceSink`, and `trace_span` instrumentation primitives.
- `arena trace-check` budget assertions and CI determinism regression checks.
- Agent-efficiency telemetry (error taxonomy, repair turns, and compile/render/sim timing per model) used to tune the engine for coding agents.

## Does Not Own

- Subsystem domain logic (owned by `rig`, `sim`, `render`, `world`, `agent`).

## Contracts

- `docs/decisions/0002-data-only-fighter-dsl-and-telemetry-first-verification.md`

## Specs

- `docs/research/001-code-as-graphics-rigging-and-procedural-animation.md`

## Key Packages

- `crates/telemetry`

## Related Areas

- `rig`, `sim`, `render`, `agent`, `world`
