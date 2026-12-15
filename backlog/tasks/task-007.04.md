---
id: TASK-007.04
title: Verify 60fps desktop frame-budget telemetry and zero-crash E2E render smoke test
status: To Do
priority: medium
milestone: v1-s5
labels:
  - area:telemetry
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-v1-desktop-loop
dependencies:
  - TASK-007.02
---

## Goal
Verify that live arena rendering + Tauri frame bridging stays within frame-time budgets and passes automated `arena trace-check` assertions.

## Extension Point & Boundary
crates/telemetry + src-tauri smoke harness.

## Direct Steps
1. Run automated 300-frame arena render + bridge benchmark emitting JSONL trace.
2. Assert p95 render + readback latency and 0 dropped invariants via `arena trace-check`.

## Acceptance Criteria
- [ ] 300-frame benchmark passes `arena trace-check` with 0 budget violations.
- [ ] Documented p95 FramePacket IPC + WebGL2 draw latency <= 2.5ms confirms ADR-0003 holds.

## Verify Command
```bash
cargo test -p telemetry -p arena-desktop
```
