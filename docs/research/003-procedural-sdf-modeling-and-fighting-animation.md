# Research Paper 003: Procedural SDF/CSG Character Modeling and Fighting Animation

**Date:** 2026-12-15  
**Status:** Active Design Direction  
**Areas:** `rig`, `render`, `telemetry`

## 1. Why Simple Primitives Are Not Enough
Plain rigid capsules and boxes look like debug mannequins, not iconic fighters. To make "code as graphics" competitive with hand-modeled stylized games while staying easy for frontier and local coding agents to author, `crates/rig` needs expressive compositional modeling and snappy fighting-game motion.

## 2. Modeling Architecture: Compile-Time Per-Bone SDF + Smooth CSG
1. **Declarative Part Graphs per Bone:** Each of the 16 canonical bones owns a small list of SDF primitives (`capsule`, `box`, `ellipsoid`, `cone`, `torus`) combined via CSG operators (`union`, `subtract`, `smooth_union(k)`, `mirror_x`) plus flat/stylized material color zones.
2. **Compile-Time Meshing (Never Per-Frame Voxel Marching):** At fighter load/compile time, `crates/rig` evaluates each bone's local SDF bounding box and extracts an indexed triangle mesh via **Surface Nets** (smooth organic silhouettes) or **Dual Contouring** (sharp hard-edged armor, blades, and horns). At 60Hz runtime, the engine simply transforms each bone's cached mesh—giving zero per-frame polygonization overhead.
3. **Hard Budgets for Agents & Marketplace:** Every compiled fighter must stay within `MAX_TRIANGLES` (e.g., `12,000` tris), compile in `< 50ms`, and pass zero rest-pose limb-clipping checks.

## 3. Animation Architecture: Custom Keyframes + Procedural Layering (David Rosen Pattern)
Drawing from David Rosen's *Overgrowth* procedural animation principles and v0's coaxial skinning lessons:
1. **Declarative `AnimSpec` (Custom Animations):** Users and coding agents author compact keyframe clips (2–6 key poses per move: anticipation, contact, follow-through) with easing curves and explicit combat frame markers (`hit_active`, `cancel_window`, `vfx_anchor`).
2. **2-Bone Analytical IK:** Solves knee/ankle foot grounding and variable-height strike reach (`1.15m`–`2.45m` fighters) deterministically at 60Hz with zero iterative drift.
3. **Procedural Secondary Motion:** Layer spring-damper recoil (hit-react flinch, torso lean into acceleration, weapon/cape follow-through) and fighting-game **hitstop** (freeze-frame impact pause) over any custom clip so even minimal 3-keyframe moves feel weighty and readable.

## 4. Visual Verification for Coding Agents
Because static rest-pose turntables miss animation bugs, `crates/render` provides two headless commands:
- `arena render-preview <fighter>` — 4-view orthographic turntable PNG.
- `arena render-clip <fighter> <anim>` — 6-frame horizontal contact-sheet filmstrip PNG showing anticipation, peak contact, and recovery so coding agents can inspect motion and hitbox alignment directly.
