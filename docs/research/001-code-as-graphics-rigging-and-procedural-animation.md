# Research Paper 001: Code-as-Graphics Modeling, Procedural Rigging, and Animation for Coding Agents

**Date:** 2026-12-15  
**Status:** Active Foundation Reference  
**Areas:** `rig`, `render`, `telemetry`

## 1. Problem Statement
We want frontier coding agents (Claude Code, Codex, Cursor) and local coding agents (OpenCode + Qwen) to generate visually compelling, animation-ready 3D fighting characters from natural-language prompts—without relying on Blender, external DCC suites, or black-box 3D diffusion services.

## 2. Empirical Evidence from Current Literature (2025–2026)
1. **Iterative code-generation beats single-pass 3D generation (*3DCodeBench*, *CodeGen-3D*, *MeshCoder*):** LLMs produce dramatically higher geometric fidelity when they author structured procedural recipes inside an iterative execution loop that returns compiler/validator tracebacks and multi-view rendered images.
2. **Rigid & parametric articulation works; zero-shot organic skinning fails (*PartCrafter*, *MeshLLM*, local Qwen-3D studies):** Coding LLMs—especially local 27B–35B models—handle compositional layouts, parametric primitives, booleans/SDFs, and kinematic hierarchies well, but fail on zero-shot organic quad topology and smooth vertex weight painting, producing self-intersecting joints and non-manifold geometry.
3. **v0 `arena-mugen-3d` lessons (`archive/v0-tauri-threejs`, ADR-0005):** Even with external Meshy meshes and headless Blender, normalizing 7 fighters required geodesic parallel-transport canonicalization and coaxial rigid-shaft skinning to keep limbs from warping during combat animations.

## 3. Architectural Implications for `crates/rig`
- **Data-only declarative DSL, never arbitrary code:** Fighters are authored as strict, flat JSON + JSON Schema specs (per Research Paper 005) describing named body segments attached to our canonical 16-bone skeleton (`hips`, `spine`, `chest`, `neck`, `head`, `shoulder_l/r`, `upper_arm_l/r`, `forearm_l/r`, `hand_l/r`, `thigh_l/r`, `shin_l/r`, `foot_l/r`).
- **Articulated stylized geometry first:** Lean into stylized articulated/parametric/SDF-compiled silhouettes (armored warriors, mechs, golems, stylized low-poly fighters) where bone-attached rigid/smooth-blended parts deform cleanly with zero manual weight-painting.
- **Closed-loop visual + geometric feedback:** `crates/rig` emits machine-readable invariant diagnostics (height bounds, bone-reach ratios, joint-angle limits, part inter-penetration), and `crates/render` outputs a 4-view headless PNG turntable so coding agents can inspect and self-correct their own fighter in 1–3 turns.
- **Procedural combat animation layer:** Combat moves compose from canonical pose keyframes + analytical IK/spring/follow-through curves driven by fixed 60Hz ticks, so every valid fighter automatically inherits readable idle, locomotion, hitstun, and custom attack animations.

## 4. Telemetry & Validation Metrics (Dogfooding Bar)
Every rig build must emit a `telemetry::TraceEvent` recording:
- `compile_us` (target `< 25ms` per fighter)
- `vertex_count` / `triangle_count` (hard budget cap for runtime + future marketplace safety)
- `bbox_height_m` (must lie within `[1.0, 2.6]`)
- `joint_clipping_violations` (must equal `0` across rest + test poses)
- `agent_repair_turns` (track how many turns frontier vs. local models need to reach a valid fighter)

## 5. Open Risks to Test in Wave 0
- Whether stylized parametric/SDF code-as-graphics silhouettes pass a blind visual-appeal bar with mainstream auto-battler players (`>=6/10` pass threshold).
- Whether local models (Qwen via OpenCode/Ollama) achieve `>=3/5` first-pass or self-repaired valid fighters on the DSL.
