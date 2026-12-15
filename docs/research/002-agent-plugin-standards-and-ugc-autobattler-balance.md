# Research Paper 002: Universal Coding-Agent Plugins and Fair UGC Auto-Battler Design

**Date:** 2026-12-15  
**Status:** Active Foundation Reference  
**Areas:** `agent`, `sim`, `world`, `telemetry`

## 1. Universal Coding-Agent Plugin Architecture
Across Claude Code, Codex CLI, Cursor, and local coding agents (OpenCode + Ollama/Qwen), extension surfaces have converged on three open layers:
1. **`SKILL.md` (Agent Skills):** Progressive-disclosure instructions (~100 tokens at startup; full workflow loaded on demand).
2. **MCP (Model Context Protocol):** Structured tool bridge returning machine-readable JSON diagnostics and visual artifact paths.
3. **Agent Plugins 1.0.0 (`plugin.json` + `skills/` + `mcp.json`):** Single distributable directory consumable across major frontier and local agents.

**Design Decision:** We ship **one native Rust binary (`arena`)** that serves both human/CI CLI commands and an MCP server over stdio, packaged inside `plugin/`. Zero per-agent code forks.

## 2. Why UGC Fighting Auto-Battlers Fail (and Our Structural Countermeasures)
Postmortems of M.U.G.E.N., *YOMI Hustle* Workshop, *SaltyBet*, and *Mechabellum* expose three recurring failure modes:
1. **Unconstrained Frame-Data Exploits:** Creators build 1-frame startups, full-screen disjointed hitboxes, and infinite combos. In an auto-battler, players cannot out-micro broken math, so imbalance kills retention twice as fast.
2. **Audience Mismatch:** Mainstream auto-battler players do not want to configure CLI coding agents just to play a match.
3. **Marketplace Security & IP Paradox (Roblox, VRChat, Steam Workshop):** Allowing arbitrary executable scripts in user-submitted characters creates immediate RCE/malware and performance-DoS risks.

## 3. Architectural Countermeasures
- **Hard Power-Budget Move Grammar (`crates/sim`):** Every custom moveset is a data-only list of move primitives scored against a fixed fighter point budget. Startup, active, recovery, hitbox volume, and damage are strictly coupled; any move violating invariants is rejected with structured feedback before entering a match.
- **Automated Balance Sweep Harness (`crates/sim` + `crates/telemetry`):** Before any fighter is marked league-ready, `arena sim-sweep` runs headless 60Hz mirrors and benchmark matchups in milliseconds and logs win-rate distribution, stalemate rate, and average round duration.
- **Data-Only Sandboxing:** Fighters never execute arbitrary Rust, JS, or WGSL. Geometry, rigs, movesets, and AI weights are strictly validated declarative data with hard polygon, bone, and tick-cost budgets.
- **Two-Track UX Separation (Tested in Wave 0):** Keep the coding-agent plugin (`plugin/`) clean and first-class for creators/modders and our own dogfooding, while validating whether mainstream players need an in-game prompt wrapper over the exact same DSL.
