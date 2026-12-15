---
name: image-to-sculpt
description: Convert character and prop concept art into grounded GLBs, canonical m_<Bone> Mixamo/ANNY retarget rigs, zero-swim rest attributes, and NeDO cloth garments.
---

# Image-to-Sculpt (`Narah Studio Engine`)

Use this skill when creating, upgrading, or rigging hero characters, weapons, garments, and sculpted props for any Narah Studio Engine project.

## 1. Anatomical & Prop Grounding Rules

1. **Metric SI Scale**: Normalize humanoid characters to real-world height (`targetHeightM`, e.g., `1.68m–1.78m`) with soles resting strictly on `y = 0` (`computeGroundContactCorrectionY`). Never float actors or sink ankles through the floor.
2. **Hero Silhouette Detail**: Close-up hero elements (blindfolds/cloth folds, forged iron nail crowns, chiseled stone monoliths, ritual tools) must have genuine sculpted bevels, folded multi-layer geometry, and real normal/roughness variation — never bare primitives.
3. **Pivot Discipline**: Place prop pivots at natural grip or seating anchors (hammer handle grip, throne seat plane, mask bridge).

## 2. Canonical `m_<Bone>` Skeletal Retargeting

1. Normalize all Mixamo/FBX/GLB bone names via `normalizeMixamoBoneName()` -> canonical `m_Hips`, `m_Spine`, `m_Spine2`, `m_Neck`, `m_Head`, `m_LeftArm`, etc.
2. Always bake bind-pose `restPosition` and `restNormal` attributes onto skinned meshes via `bakeBindPoseRestAttributes()` right after GLB load so NTC / neural charcoal shaders never swim during deformation.
3. Drive locomotion clips (`crawl`, `creepy_walk`, `sprint`) via 1:1 root-motion travel distance (`sampleRootMotionClipTime`) to guarantee zero foot sliding.
4. Layer `8 -> 8 -> 8` style-conditioned neural motion (`src/neural/neuralMotion.ts`) and ARKit-52 facial micro-acting (`src/neural/facialRig.ts`) additively on top of base mocap.

## 3. Real-Time `NeDO` Cloth & Soft-Body Attachment

1. Declare garments in `*.prefab.json` / `*.scene.json` with `nedoCloth` (`preset`, `segments`, `massKg`, `pinBone`, `maxWindG`).
2. Keep `maxWindG <= 0.45` and use real SI cloth mass so heavy silk saaris and shrouds drape with solemn cinematic inertia rather than weightless paper flutter.
3. Verify every character and garment inside the **Gym (`?mode=gym`)** and **Zoo (`?mode=zoo`)** spaces across all 4 lighting presets (`Studio`, `Act I`, `Act II`, `Act III`) before shipping to a film timeline.
