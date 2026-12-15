---
id: TASK-003.02
title: Build agent-ergonomics telemetry report and golden-trace CI determinism guard
status: To Do
priority: high
milestone: v1-s3
labels:
  - area:telemetry
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-wave0-spike
dependencies:
  - TASK-003.01
  - TASK-005.02
---

## Goal
Aggregate error taxonomy, repair turns, and latency per model from JSONL traces so we tune the DSL for agent efficiency with data, and fail CI if golden trace invariants regress.

## Extension Point & Boundary
crates/telemetry::report + crates/agent CLI (`arena trace-report`).

## Direct Steps
1. Implement error-taxonomy and per-model repair-turn aggregator in crates/telemetry.
2. Wire `arena trace-report <dir>` printing markdown/JSON efficiency summary.
3. Add CI golden-trace regression test over the 3 reference fighters.

## Acceptance Criteria
- [ ] `arena trace-report` breaks down failures by rule, bone, and model.
- [ ] Golden-trace test fails immediately if compile/sim hashes or budgets drift.

## Verify Command
```bash
cargo test -p telemetry -p agent
```
