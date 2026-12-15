---
id: TASK-001.02
title: Implement compile-time per-bone SDF/CSG evaluator and Surface Nets / Dual Contouring mesher
status: To Do
priority: high
milestone: v1-s2
labels:
  - area:rig
  - vertical:create
  - release:v1
  - horizon:next
  - slice:SLICE-wave0-spike
dependencies:
  - TASK-001.01
  - TASK-003.01
---

## Goal
Compile each bone's hybrid geometry graph at load time (Research Paper 005): Fast Surface Nets over local SDF + `smin` for smooth organic body parts, plus exact analytic parametric meshes for sharp armor/blades/weapons—staying within `<50ms` and `<=12,000` tris.

## Extension Point & Boundary
crates/rig::mesh. Extension point: per-part dispatch between SmoothSdf (Fast Surface Nets) and AnalyticGear (beveled prism, tapered blade, lathed cone) emitting one unified CompiledMesh.

## Direct Steps
1. Add Red tests for watertight normals, bone_index tagging, mirror_x symmetry, sharp blade edges, and MAX_TRIANGLES cap.
2. Implement Fast Surface Nets extractor for organic SDF primitives (`capsule`, `ellipsoid`, `smin`) plus exact analytic mesh builders for sharp armor/weapons.
3. Emit compile_us and triangle_count telemetry spans on every compile.

## Acceptance Criteria
- [ ] CompiledMesh outputs valid positions, normals, colors, indices, and bone_index.
- [ ] Compile time < 50ms and triangles <= 12,000 on all 3 reference archetypes.
- [ ] Telemetry records compile_us and triangle_count.

## Verify Command
```bash
cargo test -p rig
```
