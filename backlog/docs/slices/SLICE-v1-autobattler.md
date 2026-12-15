---
id: SLICE-v1-autobattler
kind: slice
area: sim
vertical: create
journey: JOURNEY-fighter-spike
release: v1
status: active
---

# Dense Fighting Auto-Battler Simulation and Campaign Meta-Loop

## Why

A bare 1v1 simulation is a tech demo, not a game. Players need real fighting-game depth (guard, hitstop, knockback, meter, rounds) paired with strategic between-fight tactics, traits, and tournament brackets.

## Promise

Run a deterministic 5-bout auto-battler campaign headlessly with pre-match tactical loadouts, traits, full fighting mechanics, and automated 100-match balance verification.

## Preconditions

- Frozen `MoveSpec` power-budget and `MatchSetup`/`MatchOutcome` contracts (`TASK-002.01`) and 3 reference fighters (`TASK-005.00`).

## Steps

1. Implement 60Hz capsule collision, fighting depth (guard, hitstop, knockback/wall-bounce, meter, rounds), and declarative AI runner.
2. Add pre-match tactical commands, equippable traits/relics, tournament run brackets, and the `balance_report` MCP tool.

## Expected Result

Headless matches and 5-bout campaigns run deterministically with balanced mirror win rates (40–60%) and `<5%` stalemate rate.

## Failure Paths

- Over-tuned UGC movesets or infinite loops fail `balance_report` and power-budget checks with structured diagnostics.

## Evidence

- `crates/sim/src/lib.rs` (`rejects_one_frame_exploit_move`, `headless_ticks_are_deterministic`)
- `TASK-002.05`, `TASK-005.03`

## Owning Tickets

| Ticket | What it delivers |
|---|---|
| TASK-002.02 | 60Hz analytical capsule collision and core combat state machine |
| TASK-002.03 | Fighting depth: guard/blockstun, hitstop, knockback/wall-bounce, meter, and rounds |
| TASK-002.04 | Declarative AiProfile runner, `arena sim-match`, and 100-match balance sweep |
| TASK-002.05 | Pre-match tactical commands, equippable traits/relics, and run-bracket progression |
| TASK-005.03 | `balance_report` MCP tool for agent moveset auto-verification |

## Status

Not yet demonstrable (0 of 5 tickets done).
