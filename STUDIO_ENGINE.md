# NARAH STUDIO ENGINE

Data-driven, AI-native WebGPU 3D Cinema & Game Studio Engine evolved in-place from `NARAH LORE 1 — (7) THE JUSTICE LADY`.

## Quick Start

```bash
npm install
npm run dev          # Port 3000 — boots ?project=narah-justice-lady by default
npm run build        # Production Vite bundle
npm run lint         # Strict TypeScript check
```

Switch projects or workspace spaces via URL query params:

- `/?project=narah-justice-lady` — Default cinema project (`public/projects/narah-justice-lady/`)
- `/?project=<your-id>` — Boot any future studio project under `public/projects/<your-id>/`
- `/?mode=gym` · `/?mode=zoo` · `/?mode=museum` — In-engine calibration & lookdev spaces (`[1]`–`[4]`)

## Architecture Layout

```
src/
├── engine/
│   ├── schema/         # Strict Zod schemas (project, scene, timeline, prefab)
│   ├── ecs/            # World, ComponentRegistry, SceneLoader, EventBus
│   ├── assets/         # Project-agnostic AssetManager (GLB, FBX, NTC, Baked GI)
│   ├── render/         # WebGPU TSL uniforms, Extended-Range HDR, cinema post pipeline
│   ├── gi/             # C++17 4-bounce lightmaps/L1 SH + 3D Voxel Radiance Cascades GI
│   ├── neural/         # NTC decoder, TSL MLPs, handwired fluid, Pixel-Net optics, NeDO cloth
│   ├── animation/      # Mixamo -> ANNY m_<Bone> retarget, neural motion, IK, ARKit-52, crowd
│   └── audio/          # 3D HRTF spatial audio & convolution reverb
├── cinema/
│   ├── CinemaSequencer.ts      # Deterministic screenplay runner + EventBus emitter
│   ├── StepInsideRig.ts        # [E] Walk / [V] Free-Fly / [C] Return-to-Film rig
│   └── MasterVideoExporter.ts  # Fixed-timestep 30fps/60fps WebM & PNG capture
└── studio/             # In-engine Gym, Zoo, and Museum lookdev spaces

public/
├── jlassets/           # Shared binary art, GLBs, FBX clips, NTC grids, baked GI
└── projects/
    └── narah-justice-lady/
        ├── project.json
        ├── scenes/liminal_chamber.scene.json
        ├── timelines/narah_180s.timeline.json
        └── prefabs/{cultist_hammerer,hero_fluorescent_tube}.prefab.json

skills/                 # Studio AI Agent Skills (shaders, scenes, sculpts, directing)
tools/gi-baker/         # Standalone multi-threaded C++17 SAH-BVH 4-bounce GI baker
```

## Runtime Inspection (`window.__engine`)

In the browser console or Playwright scripts:
- `window.__engine.project` — Validated `project.json`
- `window.__engine.world.listEntities()` / `.findByTag('hero')` / `.patchComponent(id, key, patch)`
- `window.__engine.getSceneSnapshot()` — Deterministic JSON snapshot of the live scene
- `window.__film` — Playback, seek, mode switch, and export controls

## Offline Bakers (Multi-Project CLI)

Both offline bakers accept `--project <dir>` (resolving output directories from `project.json`'s `assetRoot`):

```bash
# 1. Re-bake 4-bounce path-traced HDR lightmaps + 3D L1 SH probe volumes (C++17)
npx tsx scripts/bake_narah_gi.ts --project public/projects/narah-justice-lady

# 2. Re-train Pure-Node Neural Texture Compression (NTC) latent pyramids + 8->8->8 MLPs
npx tsx scripts/train_ntc_node.ts --project public/projects/narah-justice-lady
```

## Creating a New Project

1. Copy `public/projects/narah-justice-lady/` to `public/projects/<your-project-id>/`.
2. Update `project.json` (`id`, `title`, `subtitle`, `type`, `assetRoot`, `entryScene`, `entryTimeline`).
3. Define entities and prefabs in `scenes/*.scene.json` (validated automatically by Zod on load).
4. Open `/?project=<your-project-id>` in the browser.

## Studio AI Agent Skills

- `skills/neural-shader-craft/SKILL.md` — Fused TSL shader craft, `Pixel-Net` MLPs, and `handwired` `(W,b)` weight-morphing
- `skills/reference-to-scene/SKILL.md` — Concept art -> `*.scene.json`, lighting ratios, GI bake, and visual critique
- `skills/image-to-sculpt/SKILL.md` — Concept art -> hero GLBs, `m_<Bone>` retargeting, rest-pose baking, NeDO cloth
- `skills/bmgd-director/SKILL.md` — Screenplay -> `*.timeline.json`, blocking, camera safety, and audio sync
