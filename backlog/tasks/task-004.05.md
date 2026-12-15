---
id: TASK-004.05
title: Build Tauri v2 binary Channel (FramePacket -> raw WebGL2) and benchmark 60fps latency
status: To Do
priority: high
milestone: v1-s5
labels:
  - area:render
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-v1-desktop-loop
dependencies:
  - TASK-004.04
  - TASK-006.01
---

## Goal
Implement the refined ADR-0003 desktop bridge: upload each fighter's CompiledMesh once at match load, then stream compact ~2 KB/frame binary FramePackets (32 bone matrices + camera + hit-sparks + HUD state) over a Tauri v2 binary Channel into a zero-dependency raw WebGL2 `<canvas>` shader in `desktop/`.

## Extension Point & Boundary
src-tauri + desktop/ (zero Three.js, zero npm bundler, zero macOSPrivateApi). Binary FramePacket layout versioned cleanly for future VFX/stage extensions.

## Direct Steps
1. Implement binary FramePacket serializer and Tauri v2 Channel streamer in src-tauri.
2. Implement zero-dependency raw WebGL2 cel/lambert renderer in desktop/ consuming CompiledMesh once and FramePacket at 60Hz.
3. Benchmark 60Hz Channel latency + JS frame time and record p95 in telemetry.

## Acceptance Criteria
- [ ] Live 3D arena renders at 60fps inside Tauri v2 with zero macOSPrivateApi hacks and zero Three.js/Vite deps.
- [ ] FramePacket stays <= 4 KB/frame and telemetry records p95 IPC + draw latency <= 2.5ms.

## Verify Command
```bash
cargo test -p arena-desktop -p render
```
