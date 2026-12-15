---
id: CAP-rig
kind: charter
area: rig
status: active
---

# rig

Owns the data-only code-as-graphics fighter DSL, compile-time per-bone SDF/CSG mesh builder, canonical 16-bone skeleton, custom animation DSL, and procedural IK/secondary-motion evaluator.

## Owns

- Declarative `FighterSpec`, `AnimSpec`, and `FighterPackage` manifest schemas (ADR-0002).
- Compile-time per-bone SDF + smooth-CSG Surface Nets / Dual Contouring mesh extraction (Research Paper 003).
- Kinematic invariant validation (height bounds, bone-reach ratios, triangle caps, zero rest-pose clipping).
- 2-bone analytical IK, declarative keyframe clip evaluation, and spring-damper procedural secondary motion.

## Does Not Own

- GPU device management, shaders, or PNG/canvas output (owned by `render`).
- Combat hitboxes, frame data, or match rules (owned by `sim`).

## Contracts

- `docs/decisions/0002-data-only-fighter-dsl-and-telemetry-first-verification.md`

## Specs

- `docs/research/001-code-as-graphics-rigging-and-procedural-animation.md`
- `docs/research/003-procedural-sdf-modeling-and-fighting-animation.md`

## Key Packages

- `crates/rig`

## Related Areas

- `render`, `sim`, `agent`, `telemetry`
