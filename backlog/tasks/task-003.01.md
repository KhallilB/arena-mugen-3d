---
id: TASK-003.01
title: Implement FileTraceSink JSONL writer, arena trace-check CLI, and agent-ergonomics schema
status: To Do
priority: high
created_date: 2026-12-15
milestone: v1-s1
labels:
  - area:telemetry
  - vertical:create
  - release:v1
  - horizon:now
  - slice:SLICE-wave0-spike
dependencies: []
---

## Goal
Extend `crates/telemetry` with append-only JSONL file export (`FileTraceSink`), structured agent-ergonomics metric fields (`model`, `error_code`, `repair_turns`), and automated budget enforcement via `arena trace-check`.

## Boundary
- **In scope:** `FileTraceSink`, `AgentMetricEvent`, `BudgetRule` thresholds, `check_budgets` evaluator in `crates/telemetry`, and `arena trace-check <file.jsonl>` subcommand in `crates/agent`.
- **Out of scope:** Aggregated multi-file model reports and CI golden-trace diffs (`TASK-003.02`), and Tauri live UI streaming (`TASK-007.02`).

## Precision
- **Default latency budgets:** `rig::compile <= 50_000us`, `rig::eval_pose <= 200us`, `sim::step_tick <= 1_000us`, `render::frame_bridge <= 2_500us`.
- **CLI exit codes (`arena trace-check`):** `0` all events pass, `1` one or more `ok == false` or latency budget violations, `2` missing file or malformed JSONL line.
- **Durability:** Every `record()` flushes a single valid newline-delimited JSON line immediately so partial runs never lose telemetry.

## Direct Steps
1. Add Red tests in `crates/telemetry` for JSONL write/read round-trip, `ok=false` failure, latency breach, and malformed line handling.
2. Implement `FileTraceSink`, `AgentMetricEvent`, and `check_budgets` in `crates/telemetry`.
3. Wire `arena trace-check <file.jsonl>` in `crates/agent` and verify exit codes `0`, `1`, and `2` in tests.

## Acceptance Criteria
- [ ] `FileTraceSink` writes flushed, valid newline-delimited JSONL for `TraceEvent` and `AgentMetricEvent`.
- [ ] `arena trace-check` exits `0` on valid traces, `1` on `ok=false` or budget violations, and `2` on parse errors.
- [ ] End-to-end smoke test passes on JSONL output produced by `arena health`.

## Plan Drift & Size
- Size projection: ~260 lines against 400-line ceiling.
- Readiness pass: 2026-12-15 added Boundary, Precision latency defaults and CLI exit codes, and Size projection.

## Verify Command
```bash
cargo test -p telemetry -p agent
```
