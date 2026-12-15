---
id: TASK-004.01
title: Stand up low-level wgpu offscreen RenderTarget, stylized cel/lambert pipeline, and PNG encoder
status: To Do
priority: high
milestone: v1-s2
labels:
  - area:render
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-wave0-spike
dependencies:
  - TASK-001.01
  - TASK-003.01
---

## Goal
Build the windowless offscreen wgpu backend (ADR-0003) that renders any CompiledMesh with stylized cel/lambert shading and writes deterministic RGBA/PNG bytes.

## Extension Point & Boundary
crates/render (adds low-level wgpu, glam, png). Extension point: RenderPass and RenderTarget traits.

## Direct Steps
1. Add low-level wgpu, glam, and png crates to workspace Cargo.toml (per ADR-0001).
2. Implement offscreen wgpu device, depth buffer, and stylized cel/lambert WGSL shader.
3. Add headless test rendering a sample mesh to non-blank PNG bytes with render_us telemetry.

## Acceptance Criteria
- [ ] Headless render succeeds with no OS window open.
- [ ] Output PNG decodes cleanly at requested resolution with shaded geometry.
- [ ] Telemetry records render_us.

## Verify Command
```bash
cargo test -p render
```
