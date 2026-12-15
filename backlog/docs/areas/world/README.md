---
id: CAP-world
kind: charter
area: world
status: active
---

# world

Owns the persistent SQLite league ledger, evolving factions/arenas, Nemesis rival adaptation matrix, and campaign progression feeding back into combat.

## Owns

- Embedded SQLite append-only `WorldEvent` ledger (WAL mode, idempotent migrations).
- Persistent fighter profiles, win/loss history, scars, titles, and regional campaign brackets.
- Rival Grudge & Adaptation Matrix that evolves NPC `AiProfile` and counter-traits after defeats.
- Faction territory control and arena modifiers passed into `crates/sim` via `MatchSetup`.

## Does Not Own

- 60Hz real-time combat physics or move validation (owned by `sim`).
- Desktop rendering or UI layout (owned by `render`).

## Contracts

- `docs/decisions/0001-rust-workspace-and-tauri-desktop-shell.md`

## Specs

- `docs/research/004-dense-autobattler-progression-and-reactive-world-memory.md`

## Key Packages

- `crates/world`

## Related Areas

- `sim`, `render`, `telemetry`
