# Research Paper 004: Dense Auto-Battler Meta-Loop and Reactive World Memory

**Date:** 2026-12-15  
**Status:** Active Design Direction  
**Areas:** `sim`, `world`, `telemetry`

## 1. Dual-Layer State Machine (Macro World ↔ Micro Combat)
To avoid spaghetti coupling between persistent world evolution and deterministic 60Hz combat, the engine separates two state machines connected only by typed commands and events:
- **Micro Layer (`crates/sim`):** Receives a frozen `MatchSetup` (two fighters, pre-match tactics/traits, arena modifiers, `u64` seed), executes deterministic 60Hz combat, and emits a `MatchOutcome` event (`winner`, `rounds`, `dominant_move_tags`, `damage_dealt`, `ko_margin`, `replay_hash`).
- **Macro Layer (`crates/world`):** Owns the persistent league, factions/arenas, campaign brackets, and the **Nemesis Grudge & Adaptation Matrix**. Consumes `MatchOutcome` events and produces the next `MatchSetup` with updated rival AI profiles and world modifiers.

## 2. Making the Auto-Battler Dense (Not Just Watch Mode)
Auto-battlers (*Mechabellum*, *Gladiator Guild Manager*, *Super Auto Pets*) create strategic depth between fights, not during real-time execution:
1. **Fighting-Game Combat Depth (`crates/sim`):** Guard/blockstun/chip damage, hitstop, knockback/wall-bounce, special/super meter economy, spacing/footsies, and best-of-3 round timers.
2. **Pre-Match Tactical Commands:** Players configure AI posture/priorities (`rushdown`, `counter_poke`, `zone_control`, `meter_burn`) and equip earned traits/relics or move modifiers before locking in the fight.
3. **Structured Run / Campaign Bracket:** Fighters progress through multi-tier regional circuits, rival ambushes, and championship bouts with meaningful risk/reward between fights.

## 3. A World That Grows and Remembers Your Character
1. **Persistent Rival Profiles & Grudge Matrix:** Surviving NPC/rival fighters record how you beat them (e.g., `beaten_by_rushdown`, `ringout_humiliation`, `low_hp_comeback`). When a rival returns, their `AiProfile` and counter-traits **adapt** to punish your dominant strategy.
2. **Scars, Titles & Faction Territory:** Victories shift faction control over arenas (changing arena modifiers like wall-bounce or meter gain) and stamp permanent titles/scars onto your fighter's persistent SQLite record.
3. **Determinism & Auditability:** Every world state mutation is an append-only `WorldEvent` row in SQLite so world history can be inspected, replayed, and tested deterministically.
