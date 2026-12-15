# ADR-0003: Offscreen `wgpu` for Headless Verification and Tauri v2 Binary `Channel` + Raw WebGL2 for Live 60fps Playback

- **Status:** Accepted (2026-12-15, refined with macOS `WKWebView` throughput benchmarks in Research Paper 005)

## Context
The desktop app uses Tauri v2 (`src-tauri` + `desktop/index.html`) for UI/HUD/inspector controls while `crates/render` owns a low-level `wgpu` 3D engine. Two naïve approaches both hit hard macOS walls:
1. **Native `wgpu` Metal layer behind transparent `WKWebView`:** Requires `macOSPrivateApi: true`, Objective-C AppKit subview Z-order overrides, fragile mouse hit-testing pass-through, and risks transparency regressions in signed `.dmg` bundles.
2. **Streaming raw 60fps RGBA pixels over Tauri IPC / custom protocol:** At `1280×720@60fps` (`3.68 MB/frame` = `220 MB/s`), `WKWebView` boundary copies and JS `ArrayBuffer` GC stalls blow past the `16.67ms` frame budget.

## Decision
1. **Headless `wgpu` (`crates/render`) is the visual verification authority:** All headless CLI captures (`arena render-preview` 4-view turntables, `arena render-clip` 6-frame filmstrips, and CI visual goldens) render natively via offscreen `wgpu` with stylized cel/lambert WGSL shaders.
2. **Live 60fps desktop playback streams transforms, not pixels:** `src-tauri` sends each fighter's compiled `CompiledMesh` buffers once at match load (~50–200 KB), then streams compact binary `FramePacket`s (~2 KB/frame: 32 bone matrices + camera + hit-sparks + HUD state = `~120 KB/s`) over a Tauri v2 binary `Channel` to a zero-dependency raw WebGL2 `<canvas>` in `desktop/` using the matching cel/lambert shader.
3. **Zero high-level JS frameworks and zero private macOS APIs:** No Three.js, no Vite bundler, no `macOSPrivateApi: true`.

## Consequences
- Cuts IPC bandwidth by **~1,800×** vs. raw RGBA streaming, securing rock-solid 60fps on macOS, Windows, and Linux with `<0.5ms` IPC overhead.
- Keeps standard HTML/CSS HUD, loadout controls, and telemetry overlays cleanly layered above the `<canvas>` with zero Z-order or mouse-passthrough bugs.
- Requires maintaining one tiny (~150-line) cel/lambert vertex/fragment shader pair in `desktop/` alongside `crates/render`'s WGSL shader.

## Non-goals
- Three.js or npm frontend frameworks in `desktop/`.
- Native `CAMetalLayer` / `raw-window-handle` compositing in v1.

## Revisit if
- Shader parity between `crates/render` (WGSL) and `desktop/` (WebGL2) becomes a recurring maintenance burden past v1, or if future v2 effects require compute-shader-only GPU pipelines on screen.
