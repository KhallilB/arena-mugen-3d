---
id: CAP-sim
kind: charter
area: sim
status: active
---

# sim

Owns the zero-GPU, fixed-60Hz deterministic fighting auto-battler simulation, power-budget move grammar, AI policy runner, and pre-match tactical loadout loop.

## Owns

- Data-only `MoveSpec` power-budget validator rejecting 1-frame or unbounded UGC exploits.
- Deterministic 60Hz combat FSM: guard/blockstun, hitstop, knockback/wall-bounce, special meter, multi-height capsule collision, and best-of-3 round rules.
- Declarative `AiProfile` policy execution, pre-match tactical commands, and trait/relic combat modifiers.
- Headless match runner, deterministic replay hashing, and 100-match balance sweep harness.

## Does Not Own

- Persistent cross-match league history, factions, or rival memory storage (owned by `world`).
- 3D rendering or desktop UI (owned by `render`).

## Contracts

- `docs/decisions/0001-rust-workspace-and-tauri-desktop-shell.md`
- `docs/decisions/0002-data-only-fighter-dsl-and-telemetry-first-verification.md`

## Specs

- `docs/research/002-agent-plugin-standards-and-ugc-autobattler-balance.md`
- `docs/research/004-dense-autobattler-progression-and-reactive-world-memory.md`

## Key Packages

- `crates/sim`

## Related Areas

- `rig`, `world`, `agent`, `telemetry`
