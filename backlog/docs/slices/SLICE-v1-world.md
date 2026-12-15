---
id: SLICE-v1-world
kind: slice
area: world
vertical: create
journey: JOURNEY-fighter-spike
release: v1
status: active
---

# Growing, Remembering World and V1 Playable Campaign Proof

## Why

A flat match log does not feel like a living world. Persistent SQLite history, evolving Nemesis rivals that adapt to counter your past wins, and shifting faction arena modifiers turn individual auto-battles into an evolving campaign.

## Promise

Enter a custom fighter into the regional league, fight a campaign where surviving rivals adapt to your dominant strategy and territory shifts control, restart Tauri v2, and see the entire world state preserved.

## Preconditions

- Wave 0 gate (`TASK-006.01`), campaign meta-loop (`TASK-002.05`), and live Tauri arena (`TASK-007.02`) complete.

## Steps

1. Persist append-only `WorldEvent` history, scars, and titles in embedded SQLite WAL mode.
2. Run Nemesis Grudge & Adaptation Matrix and faction territory modifiers feeding back into `MatchSetup`.
3. Surface world map/rival dossiers in Tauri v2 and execute the end-to-end V1 convergence proof (`TASK-007.03`).

## Expected Result

Rivals demonstrably counter your previous winning strategy, faction territory alters arena rules deterministically, and restart persistence + `arena trace-check` pass with 0 violations.

## Failure Paths

- Corrupted or schema-mismatched SQLite state fails closed with explicit migration diagnostics.

## Evidence

- `crates/world/src/lib.rs` (`tracks_fighter_rivalry_history`)
- `docs/research/004-dense-autobattler-progression-and-reactive-world-memory.md`
- `TASK-007.03`

## Owning Tickets

| Ticket | What it delivers |
|---|---|
| TASK-007.01 | Embedded SQLite append-only WorldEvent ledger, scars/titles, and WAL persistence |
| TASK-007.05 | Nemesis Grudge & Adaptation Matrix for evolving rivals |
| TASK-007.06 | Faction territory control and arena/rivalry modifiers feeding back into MatchSetup |
| TASK-007.07 | Tauri v2 world map, faction standing, rival grudge cards, and campaign bracket UI |
| TASK-007.03 | End-to-end V1 playable campaign proof with persistence, rival adaptation, and telemetry |

## Status

Not yet demonstrable (0 of 5 tickets done).
