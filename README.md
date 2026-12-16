# NARAH STUDIO ENGINE

Reusable AI-native WebGPU 3D Cinema & Story-Driven Game Engine evolved in-place from `NARAH LORE 1 — (7) THE JUSTICE LADY`.

## Core Capabilities

- **3D Cinema & NLE Sequencer (`src/cinema/`)**: Deterministic shot sequencing, `StepInsideRig` (`[E]` walk / `[V]` free-fly), and fixed-timestep WebM/PNG export.
- **Data-Driven ECS (`src/engine/`)**: Strict Zod v4 schemas (`project.json`, `*.scene.json`, `*.timeline.json`, `*.prefab.json`) with **32 Tier-1 ECS components**, Gaussian Splatting (`SplatSystem`), `MotionBricksSystem`, `foil` Auto-UV2, and `PhysicalSet` (`AutoCharacterHull` + `UnifiedCollisionWorld`).
- **Gameplay, Physics & AI (`src/gameplay/`)**: Zero-leak `JoltPhysics.js` (`JoltWorld`: `CharacterVirtual`, `WheeledVehicleController`, `Ragdoll`, `SixDOFConstraint`), unified `SpatialQueryApi` (`window.__engine.query`), `YukaSystem` (`NavMesh`, 8 steering behaviors, `Vision` + `MemorySystem`, `FuzzyModule` + `Think` + `StateMachine`), `InputActionMap`, `DialogueAndTriggersSystem`, and `SaveStateManager`.
- **Rendering, Crowds & Streaming (`src/engine/`)**: C++17 SAH-BVH 4-bounce GI + 3D Voxel Radiance Cascades GI, `256x256` Hi / `64x64` Lo Neural Texture Compression (`NTC`), NeDO GPU cloth, 320-param Handwired Neural Fluid, `VirtualMeshSystem` meshlet LOD/culling, and 4-draw-call `CrowdBricksSystem`.
- **AI-Native Control Plane (`tools/studio-mcp/`)**: **50 precision MCP tools** across 8 families bridged live over `/__studio/ws`, **87-rule static validator** (`npm run validate`), Playwright Chromium `--self-test`, and auto-generated `docs/for-ai/llms.txt` (`npm run docs:ai`).
- **Lookdev Workbench & Desktop Export**: `[1]`–`[4]` Film / Gym (`G1`–`G4` including Jolt Physics & Yuka AI Sandbox) / Zoo / Museum, `[F1]` Live Studio Editor, procedural `tools/city-gen/build_city.ts`, and `src-tauri/` Tauri v2 desktop packaging.

## Quick Commands

```bash
npm install
npm run dev          # Port 3000 — boots ?project=narah-justice-lady by default
npm run build        # Production Vite bundle
npm run lint         # TypeScript check
npm run validate     # 87-rule static project + corridor + E_CLIP validator
npm run mcp          # Start Studio MCP server (50 tools -> live viewport WS)
npm run docs:ai      # Regenerate docs/for-ai/llms.txt & engine-for-ai.md
npm run self-test -- --scenario public/projects/narah-justice-lady/scenarios/cinema_smoke.json
npm run desktop:dev  # Launch native desktop shell (Tauri v2)
npm run desktop:build
```

See `STUDIO_ENGINE.md` and `docs/for-ai/engine-for-ai.md` for architecture, schemas, and AI agent conventions.
