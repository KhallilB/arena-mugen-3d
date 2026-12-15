---
name: fighter-forge
description: Create, validate, visually inspect, and balance-test a code-as-graphics 3D fighter for arena-mugen-3d using the native arena CLI/MCP tools.
license: MIT
compatibility: claude-code, codex, cursor, opencode
---

# Fighter Forge

Use this workflow whenever a user prompts a new fighter or asks to edit an existing fighter's silhouette, rig, procedural animation, or moveset.

## Loop
1. Author or edit the declarative fighter spec (never write arbitrary executable code).
2. Validate geometry, canonical 16-bone alignment, and move power-budget invariants via `arena` CLI/MCP.
3. Render a 4-view headless turntable PNG and inspect for silhouette clarity, proportion, and limb clipping.
4. Run a headless 60Hz balance sweep and inspect the emitted telemetry JSONL before marking the fighter ready.
