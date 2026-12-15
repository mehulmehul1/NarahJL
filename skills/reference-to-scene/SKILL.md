---
name: reference-to-scene
description: Convert concept paintings or architectural references into validated *.scene.json manifests, C++17 4-bounce GI bakes, and visually verified lighting setups.
---

# Reference-to-Scene (`Narah Studio Engine`)

Use this skill when building or upgrading a 3D environment from reference paintings, film stills, or architectural briefs.

## 1. Decompose the Reference Image

Before writing JSON or geometry, extract 5 concrete measurements from the reference:
1. **Proportions & Clearance Envelope**: Width, soffit height, atrium height, depth -> encode in `corridorBounds` inside `scenes/<name>.scene.json` so Gate-1 camera safety and Step-Inside walking never clip walls.
2. **Hero Sightline & Focal Depth**: Camera height, focal length (`fov`), hero subject Z-distance, and foreground/midground/background layering.
3. **Light Key-to-Fill Ratio & Color Temperature**: Identify distinct physical emitters (e.g., warm sodium tube `lm_tube` vs. cold slate-cyan clerestory slits `lm_clerestory`) so each maps to an independent linear GI channel.
4. **Micro-Architecture**: List physical seams, bevels, plinths, corbels, grates, conduits, and debris that must be real geometry (never flat `BoxGeometry` slabs) so path-traced contact shadows read crisply.
5. **Material Roughness Contrast**: Pair high-roughness porous concrete (`0.78–0.92`) against specular wet puddles or forged iron (`0.12–0.28`) so PMREM reflections pop.

## 2. Author Declarative JSON First

1. Put reusable assemblies (lighting rigs, hero props, actor templates) in `public/projects/<id>/prefabs/*.prefab.json`.
2. Express the environment in `public/projects/<id>/scenes/<name>.scene.json` with valid Tier-1 components (`proceduralArchitecture`, `instancedMesh`, `light`, `neuralFluid`, `gradeVolume`, `particles`).
3. Validate schemas cleanly with `npx tsx --test src/engine/ecs/ecs.test.ts`.

## 3. Bake 4-Bounce GI & NTC Assets

```bash
npx tsx scripts/bake_narah_gi.ts --project public/projects/<id>
npx tsx scripts/train_ntc_node.ts --project public/projects/<id>
```

Keep direct spotlights soft (`penumbra >= 0.75`, restrained intensity) so 4-bounce baked GI and micro-architecture relief shine through in the midtones and shadows.

## 4. Mandatory 3-Round Headless Visual Critique Loop

1. Render hero camera frames at `1440x900` via Playwright (`?t=<sec>&paused=1`) plus `[I]` GI debug pass.
2. Inspect each screenshot side-by-side against the reference painting: check luminance histogram, shadow floor lift, warm/cold bounce separation, contact shadows, and silhouette readability.
3. Refine geometry/emitters/exposure and re-bake until zero flat walls, zero crushed blacks, and zero console errors remain.
