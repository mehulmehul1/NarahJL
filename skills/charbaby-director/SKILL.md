---
name: charbaby-director
description: Directed-Games CharBaby 6-stage character art direction, rigging, ARKit-52 facial performance, and MotionBricks QA workflow for NARAH STUDIO ENGINE.
---

# CharBaby Character Director Skill (`NARAH STUDIO ENGINE`)

Adapted from the **`directed-games/charbaby`** methodology for ANNY humanoid characters, Mixamo + BVH MotionBricks retargeting, 52-ARKit blendshapes, NTC charcoal skin lookdev, and `AutoCharacterHull` physical set capsules.

Follow all **6 mandatory stages** in sequence whenever creating, restyling, or auditing a hero character or creature:

---

## Stage 1 — BRIEF (Silhouette, Scale & Dramatic Role)
- Define exact standing height (`targetHeightM` in `retargetRig`, e.g., `1.74m` for Justice Lady, `1.68m–1.76m` for cultists).
- State the 3 silhouette anchors that must read clearly in dark chiaroscuro (`18-24°` top light):
  1. Headgear / crown / blindfold (`Head_Crown`, `Black Patti`).
  2. Torso & drapery silhouette (`NeDO Saari`, shroud hem).
  3. Hand-held hero props (`LeftHand_Taraazoo`, `RightHand_Hammer`, `RightHand_BrokenStick`).
- Confirm Act I / II / III lighting readability before touching shaders.

## Stage 2 — ANATOMY (ANNY Skeleton & Zero-Swim Rest Pose)
- Verify the rig exposes canonical `m_<Bone>` names (`m_Hips`, `m_Spine`, `m_Spine1`, `m_Spine2`, `m_Neck`, `m_Head`, `m_LeftShoulder`..`m_LeftHand`, `m_RightShoulder`..`m_RightHand`, `m_LeftUpLeg`..`m_LeftToeBase`, `m_RightUpLeg`..`m_RightToeBase`).
- Enforce `zeroSwimRestAttributes: true` on charcoal-skin actors so `aRestPos`/`aRestNormal` lock mineral stone cracks to the mesh during skeletal skinning.
- Inspect via MCP (`studio_inspect_character_rig`) or `[F1] -> Characters (CharBaby)` to verify bone count, sole grounding (`soleOffset`), and rest pose neutrality.

## Stage 3 — MATERIAL (NTC 256² Skin + Cloth Contrast)
- Keep skin (`charcoal`) matte and mineral (`roughness >= 0.72`, zero plastic sheen) while letting wet blood streaks or brass props (`Taraazoo`, `Crown`) carry crisp specular highlights.
- Verify no cloth or skin material violates `E_SHADER_*` or `W_PERF_10`.
- Test under all 3 Act presets (`Act I Cold Brutalism`, `Act II Brass / Amber`, `Act III Dark Eclipse`).

## Stage 4 — RIGGING & PHYSICAL SET (Sockets, Capsules & MotionBricks)
- Verify every held prop socket (`Head_Crown`, `LeftHand_Taraazoo`, `RightHand_Hammer`) sits cleanly in the palm/crown with zero mesh interpenetration.
- Toggle `[F1] Colliders` (`studio_set_debug_view("colliders")`) and confirm `AutoCharacterHull` capsules hug torso, thighs, shins, and forearms so NeDO Saari cloth and the swinging Taraazoo scale deflect cleanly (`0` `E_CLIP_CLOTH_PIN` errors).
- Layer upper-body gestures (`torsoHead`, `leftArm`, `rightArm`) as composable **MotionBricks** over the base locomotion track (`lowerBody`/`full`) with `easeIn/easeOut >= 0.25s` and `PoseInertializer` enabled so transitions never pop.

## Stage 5 — POLISH (52-ARKit Facial Performance & PhysSkin)
- Audit hero close-ups (`Shot 02` unfinished smile + fear, `Shot 09` 38Hz scream) via `[F1] -> Characters -> ARKit-52` or `studio_set_arkit_preview`:
  - `shot02_unfinished_smile`: asymmetric `mouthSmileLeft/Right` + subtle `browInnerUp`.
  - `shot02_fear`: `eyeWideLeft/Right` + `browInnerUp` + `jawOpen`.
  - `shot09_38hz_scream`: full `jawOpen` + `mouthStretch` + `browDown`.
- Optionally attach an offline-baked `zju3dv/PhysSkin` JSON cache (`public/jlassets/anims/<actorId>_physskin.json`) for subtle soft-tissue clavicle/cheek follow-through without adding runtime GPU cost.

## Stage 6 — VERIFY (4-Angle Turnaround + Hero Shot Contact Sheet)
- Open `?mode=gym` (or click **Preview in Gym** inside `[F1] -> Characters`) and inspect the actor from Front, 3/4, Profile, and Back under Act I/II/III lighting.
- Capture a multi-shot contact sheet (`studio_capture_contact_sheet`) covering `t = 4s, 22s, 55.2s, 128s, 160s`.
- Run `npm run validate` and confirm **0 `E_*` errors** and **0 `E_CLIP_*` violations** before shipping.
