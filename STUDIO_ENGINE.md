# NARAH STUDIO ENGINE

Data-driven, AI-native WebGPU 3D Cinema & Story-Driven Game Engine evolved in-place from `NARAH LORE 1 — (7) THE JUSTICE LADY`.

## Quick Start

```bash
npm install
npm run dev          # Port 3000 — boots ?project=narah-justice-lady by default
npm run build        # Production Vite bundle
npm run lint         # Strict TypeScript check
npm run validate     # 87-rule static validator (schema, binary GLB/GI, E_CLIP, 1,801-frame corridor)
npm run mcp          # Live AI-Native Studio MCP server (50 tools)
npm run docs:ai      # Regenerate docs/for-ai/llms.txt & engine-for-ai.md
npm run desktop:dev  # Tauri v2 desktop shell dev mode
npm run desktop:build
```

Switch projects or workspace spaces via URL query params:

- `/?project=narah-justice-lady` — Default cinema project (`public/projects/narah-justice-lady/`)
- `/?project=<your-id>` — Boot any future studio project under `public/projects/<your-id>/`
- `/?mode=gym` · `/?mode=zoo` · `/?mode=museum` — In-engine calibration & lookdev spaces (`[1]`–`[4]`)

## Architecture Layout

```
src/
├── engine/
│   ├── schema/         # Strict Zod schemas (project, scene, timeline, prefab — 32 ECS components)
│   ├── ecs/            # World, ComponentRegistry, SceneLoader, EventBus
│   ├── assets/         # Project-agnostic AssetManager (GLB, FBX, NTC, Baked GI)
│   ├── render/         # WebGPU TSL uniforms, HDR, cinema post pipeline, VirtualMeshSystem (meshlets)
│   ├── crowds/         # CrowdBricksSystem (4-draw-call GPU instanced skeletal silhouettes)
│   ├── gi/             # C++17 4-bounce lightmaps/L1 SH + 3D Voxel Radiance Cascades GI
│   ├── neural/         # 256/64 NTC decoder, TSL MLPs, handwired fluid, Pixel-Net optics, NeDO cloth
│   ├── animation/      # MotionBricksSystem, PoseInertializer, Mixamo -> ANNY retarget, ARKit-52, PhysSkin
│   ├── physics/        # PhysicalSet, AutoCharacterHull, UnifiedCollisionWorld, E_CLIP push-out
│   ├── splats/         # WebGPU-safe 3D Gaussian Splatting runtime (.spz/.ply/.splat/.sog)
│   ├── mcp/            # Live Dev Viewport WebSocket RPC client bridge (/__studio/ws)
│   └── audio/          # 3D HRTF spatial audio & convolution reverb
├── gameplay/
│   ├── physics/        # Zero-leak JoltPhysics.js WASM core (CharacterVirtual, Vehicle, Ragdoll, SixDOF)
│   ├── ai/             # YukaSystem (NavMesh, 8 steering behaviors, Vision/Memory, Fuzzy/FSM)
│   ├── SpatialQueryApi.ts      # Unified world.query.* API (Jolt + Yuka + ECS + Fluid + GI)
│   ├── InputActionMap.ts       # Action-mapped keyboard/pointer bindings & buffering
│   ├── DialogueAndTriggers.ts  # EventBus-driven cutscenes, proximity zones & branching dialogue
│   └── SaveState.ts            # LocalStorage save slots + Jolt/Yuka/ECS restore
├── cinema/
│   ├── CinemaSequencer.ts      # Deterministic screenplay runner + EventBus emitter
│   ├── StepInsideRig.ts        # [E] Walk / [V] Free-Fly / [C] Return-to-Film rig
│   └── MasterVideoExporter.ts  # Fixed-timestep 30fps/60fps WebM & PNG capture
├── editor/             # Lazy-loaded [F1] Live Viewport Editor (Outliner, Timeline, MotionBricks, CharBaby, AssetStudio)
├── validator/          # 87-rule static project & binary asset validator
└── studio/             # In-engine Gym (G1–G4), Zoo (Z1–Z3), and Museum (M1–M5) spaces

src-tauri/              # Tauri v2 desktop packaging shell
tools/
├── studio-mcp/         # 50-tool @modelcontextprotocol/sdk server
├── foil-uv/            # codepawl/foil Auto-UV2 lightmap unwrapper
├── city-gen/           # Procedural GLB + SceneSchema city blockout generator
├── asset-bridges/      # Sand3D / Image-to-Sculpt / 3DGRUT / SuperSplat importers
├── motion-bridge/      # NVlabs/motionbricks + PhysSkin sidecar client
├── gi-baker/           # Multi-threaded C++17 SAH-BVH 4-bounce GI baker
└── self-test/          # Headless Playwright Chromium --self-test harness
```

## Runtime Inspection (`window.__engine`)

In the browser console or Playwright scripts:
- `window.__engine.project` — Validated `project.json`
- `window.__engine.world.listEntities()` / `.findByTag('hero')` / `.patchComponent(id, key, patch)`
- `window.__engine.query` — `SpatialQueryApi` (`raycast`, `shapeCast`, `sphereOverlap`, `findNavPath`, `hasLineOfSight`, `sampleFluidAt`, `sampleGiAt`, `getPhysicsStats`)
- `window.__engine.getSceneSnapshot()` — Deterministic JSON snapshot of the live scene
- `window.__film` — Playback, seek, mode switch, `[F1]` editor, and export controls
