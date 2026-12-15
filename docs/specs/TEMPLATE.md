# SPEC: <Short Direct Title>

- **Status:** Draft | Review | Accepted
- **Area:** `sim` | `rig` | `render` | `agent` | `world` | `telemetry`
- **Linked Slice / Ticket:** `SLICE-...` / `TASK-...`

## 1. Problem & Goal
Two to three sentences on what is missing, why it matters now, and what the demonstrable E2E outcome looks like.

## 2. Contract & Data Shape
Exact structs, CLI flags, MCP tool schemas, or file formats. Keep names direct and plain.

## 3. Hard Invariants
Falsifiable rules the engine must enforce (bounds, determinism, budgets, error messages).

## 4. Telemetry & Visual Proof
- **Trace spans emitted (`crates/telemetry`):** event names and required metric fields.
- **Visual / E2E proof:** exact CLI command, headless render output, or Tauri check that proves this slice works.

## 5. Non-Goals
What is explicitly out of scope for this spec.
