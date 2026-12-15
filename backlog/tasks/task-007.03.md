---
id: TASK-007.03
title: Verify end-to-end V1 playable campaign loop with persistence, rival adaptation, and telemetry
status: To Do
priority: high
milestone: v1-s6
labels:
  - area:world
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-v1-world
dependencies:
  - TASK-005.03
  - TASK-007.04
  - TASK-007.07
---

## Goal
Proof-only convergence gate: prove a custom prompted fighter validates, renders, fights a campaign in Tauri v2, triggers rival adaptation and faction shift, persists across restart, and passes `arena trace-check`.

## Extension Point & Boundary
Proof-only join leaf verifying full V1 across S1–S6.

## Direct Steps
1. Run automated E2E workspace test covering FighterPackage -> compile/validate -> campaign matches -> SQLite reload -> rival adaptation.
2. Run `arena trace-check` on full session JSONL with 0 budget violations.
3. Verify `pnpm run tauri:dev` displays persisted campaign and rival memory cleanly.

## Acceptance Criteria
- [ ] `cargo test --workspace` and `node ./scripts/traceability.mjs --check` both pass with 0 errors.
- [ ] `arena trace-check` exits 0 on full campaign trace.
- [ ] Tauri desktop app shows adapted rivals and persisted fighter history after restart.

## Verify Command
```bash
cargo test --workspace && node ./scripts/traceability.mjs --check
```
