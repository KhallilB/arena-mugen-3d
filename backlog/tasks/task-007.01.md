---
id: TASK-007.01
title: Implement embedded SQLite append-only WorldEvent ledger, scars/titles, and WAL persistence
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
  - TASK-006.01
  - TASK-002.05
---

## Goal
Persist fighter profiles, match outcomes, scars, titles, and append-only WorldEvent history in embedded SQLite (WAL mode) so the world remembers every fighter across restarts.

## Extension Point & Boundary
crates/world + docs/specs/world-ledger.md. Extension point: append-only WorldEvent enum.

## Direct Steps
1. Write docs/specs/world-ledger.md freezing SQLite tables, WAL settings, and migrations.
2. Add low-level rusqlite dependency and implement idempotent schema bootstrap.
3. Add integration test proving fighter history, scars, and titles survive DB close/reopen.

## Acceptance Criteria
- [ ] docs/specs/world-ledger.md matches actual SQLite schema.
- [ ] WAL mode enabled; restart test preserves 100% of fighter memory events.
- [ ] Ledger writes emit telemetry spans.

## Verify Command
```bash
cargo test -p world
```
