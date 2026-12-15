# SPEC: Unique Character Animations and Code-as-Graphics Fighter DSL

- **Status:** Accepted Baseline for `TASK-001.01` & `TASK-001.04`
- **Area:** `rig` (with `sim` hitbox contract)
- **Linked Slice / Tickets:** `SLICE-wave0-spike` / `TASK-001.01`, `TASK-001.02`, `TASK-001.04`, `TASK-002.01`

## 1. Problem & Goal
Every character in `arena-mugen-3d` must move, stand, and attack with a distinct visual identity (boxer crouch vs. samurai draw-cut vs. 2.4m golem slam) while remaining 100% compatible with our shared 60Hz fighting-game state machine, deterministic capsule hitboxes, and power-budget rules.

## 2. Coordinate System & Canonical Skeleton
- **Coordinate convention:** Right-handed, **Y-up**, meters (`+X` character right, `+Y` up, `+Z` facing opponent).
- **16 Canonical Bones:** `hips`, `spine`, `chest`, `neck`, `head`, `shoulder_l`, `upper_arm_l`, `forearm_l`, `hand_l`, `shoulder_r`, `upper_arm_r`, `forearm_r`, `hand_r`, `thigh_l`, `shin_l`, `foot_l` *(plus symmetric `thigh_r`, `shin_r`, `foot_r` in full 19-bone or mirrored leg pair—frozen explicitly in `TASK-001.01`)* + 2 rigid attachment sockets (`weapon_l`, `weapon_r`).
- **Height bounds:** `[1.0, 2.6]` meters.

## 3. The 4-Layer Unique Animation Contract

### Layer 1 — Canonical State Slots + Override Inheritance
`crates/sim` addresses animations exclusively by canonical slot name:
- **Utility slots (inherited from `base_archetype` unless overridden):** `idle`, `walk_fwd`, `walk_back`, `guard`, `hitstun`, `blockstun`, `knockdown`, `ko`.
- **Combat move slots (character-authored):** `light`, `heavy`, `special_1`, `special_2`, `throw`, `super`.

A newly prompted fighter only needs to supply its `StanceSpec`, `MotionStyle`, and 3–4 custom attack `AnimSpec` clips to be immediately playable, and can override any utility clip for total uniqueness.

### Layer 2 — `StanceSpec` (Per-Character Base Posture)
Additive rest-pose personality applied over utility clips:
```json
{
  "hip_height_ratio": 0.92,
  "spine_pitch_deg": 12.0,
  "guard_hand_l": [0.18, 1.35, 0.28],
  "guard_hand_r": [-0.14, 1.28, 0.34],
  "stance_width_m": 0.42
}
```

### Layer 3 — `MotionStyle` (Per-Character Timing & Physics Feel)
Bounded scalar feel parameters driving interpolation and Pass 2 secondary motion:
```json
{
  "weight": 0.75,
  "snappiness": 0.40,
  "overshoot": 0.20,
  "recoil_damping": 0.65
}
```
All fields strictly clamped to `[0.0, 1.0]`.

### Layer 4 — Sparse-Keyframe `AnimSpec` + Bone-Attached WYSIWYG Hitboxes
Each custom clip defines **2 to 8 key poses** (`frame`, `easing`, bone Euler rotations in degrees or IK hand/foot targets) plus combat markers (`hit_active`, `cancel_window`).
- **Bone-attached hitbox binding:** Every attacking `MoveSpec` binds its active capsule to a bone or weapon socket (`hand_r`, `foot_l`, `weapon_r`) with local offset and radius (`radius_m` in `[0.04, 0.35]`).
- **Two-Pass Pose Split (Determinism Invariant):**
  - **Pass 1 (`GameplayPose`):** Evaluates `AnimSpec` + `StanceSpec` + 2-bone analytical IK. Drives 60Hz hit/hurtbox capsules, swept-reach power-budget scoring, and replay hashes.
  - **Pass 2 (`RenderPose`):** Layers `MotionStyle` spring recoil, hitstop shake, and follow-through strictly for rendering; never alters `GameplayPose`.

## 4. Flat JSON Schema & `FighterPackage` Manifest
- Strict, flat JSON only (no RON/YAML, no deep recursive `oneOf`/`anyOf`) so local models (`llama.cpp`/Ollama/Qwen) achieve 0% syntax errors via grammar-constrained decoding.
- `FighterPackage` bundles `fighter_spec`, `stance`, `motion_style`, `anims`, `moveset`, `ai_profile`, and `sha256` content digest.

## 5. Hard Invariants & Fail-Closed `RigError`
- Max SDF + analytic parts per bone: `16`; max total parts per fighter: `128`; max compiled triangles: `12,000`.
- Max keyframes per `AnimSpec` clip: `8`; keyframe indices must be strictly ascending within `[0, total_frames]`.
- Any unknown bone/socket name, NaN/Inf float, out-of-range scalar, or duplicate clip name returns a structured `RigError { code, path, detail }`.

## 6. Telemetry & Visual Proof
- Emits `rig::validate_spec` and `rig::eval_pose` JSONL spans (`duration_us`, `part_count`, `clip_count`, `ok`).
- Visually proven via `arena render-preview` (4-view turntable) and `arena render-clip` (6-frame motion strip with hitbox wireframes).

## 7. Non-Goals
- 60fps raw mocap/BVH baking, arbitrary runtime scripting inside animations, or facial blendshapes in v1.
