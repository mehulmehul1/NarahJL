/**
 * Complete catalog of 84 deterministic machine-readable static validation rules
 * for the Narah Studio Engine Validator (`E_*` errors and `W_*` warnings).
 */

export type DiagnosticSeverity = 'error' | 'warning';

export type RuleCategory =
  | 'schema'
  | 'asset'
  | 'cinema'
  | 'rig'
  | 'gi'
  | 'physics'
  | 'perf'
  | 'splat';

export interface RuleDefinition {
  readonly code: string;
  readonly severity: DiagnosticSeverity;
  readonly category: RuleCategory;
  readonly summary: string;
  readonly defaultFixHint: string;
}

export interface Diagnostic {
  code: string;
  severity: DiagnosticSeverity;
  category: RuleCategory;
  file: string;
  entityId?: string;
  jsonPointer?: string;
  message: string;
  fixHint: string;
}

export interface ValidationReport {
  projectDir: string;
  projectId: string;
  rulesCatalogCount: number;
  errorCount: number;
  warningCount: number;
  passed: boolean;
  checkedFiles: string[];
  checkedAssets: number;
  corridorFramesAudited: number;
  diagnostics: Diagnostic[];
}

export const RULES_CATALOG: readonly RuleDefinition[] = [
  // ── SCHEMA RULES (E_SCHEMA_01 .. E_SCHEMA_15) ────────────────────────────
  {
    code: 'E_SCHEMA_01',
    severity: 'error',
    category: 'schema',
    summary: 'project.json missing or unreadable',
    defaultFixHint: 'Ensure public/projects/<id>/project.json exists and contains valid UTF-8 JSON.',
  },
  {
    code: 'E_SCHEMA_02',
    severity: 'error',
    category: 'schema',
    summary: 'project.json failed Zod schema validation',
    defaultFixHint: 'Fix the invalid field reported in jsonPointer against ProjectSchema.',
  },
  {
    code: 'E_SCHEMA_03',
    severity: 'error',
    category: 'schema',
    summary: 'entryScene file missing or unreadable',
    defaultFixHint: 'Verify project.json entryScene points to an existing *.scene.json file.',
  },
  {
    code: 'E_SCHEMA_04',
    severity: 'error',
    category: 'schema',
    summary: 'Scene JSON failed Zod schema validation',
    defaultFixHint: 'Correct the scene field to match SceneSchema in src/engine/schema/scene.schema.ts.',
  },
  {
    code: 'E_SCHEMA_05',
    severity: 'error',
    category: 'schema',
    summary: 'entryTimeline file missing or unreadable',
    defaultFixHint: 'Verify project.json entryTimeline points to an existing *.timeline.json file.',
  },
  {
    code: 'E_SCHEMA_06',
    severity: 'error',
    category: 'schema',
    summary: 'Timeline JSON failed Zod schema validation',
    defaultFixHint: 'Correct the timeline field to match TimelineSchema in src/engine/schema/timeline.schema.ts.',
  },
  {
    code: 'E_SCHEMA_07',
    severity: 'error',
    category: 'schema',
    summary: 'Referenced prefab JSON missing or unreadable',
    defaultFixHint: 'Ensure the entity prefab path resolves inside the project directory.',
  },
  {
    code: 'E_SCHEMA_08',
    severity: 'error',
    category: 'schema',
    summary: 'Prefab JSON failed Zod schema validation',
    defaultFixHint: 'Fix the prefab file to conform to PrefabSchema.',
  },
  {
    code: 'E_SCHEMA_09',
    severity: 'error',
    category: 'schema',
    summary: 'Duplicate entity ID detected in scene',
    defaultFixHint: 'Assign a unique stable string id to every entity in scene.entities.',
  },
  {
    code: 'E_SCHEMA_10',
    severity: 'error',
    category: 'schema',
    summary: 'Entity parent references a non-existent entity ID',
    defaultFixHint: 'Set entity.parent to an existing entity id or remove the parent property.',
  },
  {
    code: 'E_SCHEMA_11',
    severity: 'error',
    category: 'schema',
    summary: 'Cyclic parent-child hierarchy detected',
    defaultFixHint: 'Break the parent reference cycle so the scene graph forms a DAG.',
  },
  {
    code: 'E_SCHEMA_12',
    severity: 'error',
    category: 'schema',
    summary: 'Scene defines no main camera entity',
    defaultFixHint: 'Add an entity with components.camera.isMain = true.',
  },
  {
    code: 'E_SCHEMA_13',
    severity: 'error',
    category: 'schema',
    summary: 'Scene entity list is empty',
    defaultFixHint: 'Author at least one camera and stage entity in scene.entities.',
  },
  {
    code: 'E_SCHEMA_14',
    severity: 'error',
    category: 'schema',
    summary: 'Transform contains non-finite coordinates (NaN or Infinity)',
    defaultFixHint: 'Replace NaN/Infinity values in transform.position, rotation, or scale with finite numbers.',
  },
  {
    code: 'E_SCHEMA_15',
    severity: 'error',
    category: 'schema',
    summary: 'Transform scale contains zero or negative axis',
    defaultFixHint: 'Use strictly positive scale multipliers (> 0) to preserve surface normal winding.',
  },

  // ── ASSET & SPLAT PRE-CHECK RULES (E_ASSET_01..12, W_ASSET_01..06) ───────
  {
    code: 'E_ASSET_01',
    severity: 'error',
    category: 'asset',
    summary: 'Referenced mesh GLB asset missing on disk',
    defaultFixHint: 'Place the missing .glb file under project.assetRoot or update components.mesh.asset.',
  },
  {
    code: 'E_ASSET_02',
    severity: 'error',
    category: 'asset',
    summary: 'Referenced instancedMesh GLB asset missing on disk',
    defaultFixHint: 'Place the missing instanced .glb file under project.assetRoot or use a procedural layout key.',
  },
  {
    code: 'E_ASSET_03',
    severity: 'error',
    category: 'asset',
    summary: 'Referenced retargetRig skeleton GLB missing on disk',
    defaultFixHint: 'Ensure components.retargetRig.skeletonAsset exists under project.assetRoot.',
  },
  {
    code: 'E_ASSET_04',
    severity: 'error',
    category: 'asset',
    summary: 'Referenced baked GI meta JSON missing on disk',
    defaultFixHint: 'Run tools/gi-baker --project <dir> or fix scene.gi.bakedMetaPath.',
  },
  {
    code: 'E_ASSET_05',
    severity: 'error',
    category: 'asset',
    summary: 'Baked GI binary lightmap or probe file missing on disk',
    defaultFixHint: 'Re-run tools/gi-baker so all .bin files referenced in baked_gi_meta.json exist.',
  },
  {
    code: 'E_ASSET_06',
    severity: 'error',
    category: 'asset',
    summary: 'NTC neural material manifest or latent PNG pair missing on disk',
    defaultFixHint: 'Run scripts/train_ntc_node.ts --project <dir> to generate neural/ntc_weights.json and *_hi/_lo.png.',
  },
  {
    code: 'E_ASSET_07',
    severity: 'error',
    category: 'asset',
    summary: 'Referenced animation clip (.fbx/.glb) missing under anims/',
    defaultFixHint: 'Export the missing Mixamo clip into <assetRoot>/anims/<clip>.fbx or .glb.',
  },
  {
    code: 'E_ASSET_08',
    severity: 'error',
    category: 'asset',
    summary: 'Referenced Gaussian Splat (.spz/.sog/.ply/.splat) missing on disk',
    defaultFixHint: 'Export the 3DGRUT / SuperSplat capture into project.assetRoot and match splat3d.src.',
  },
  {
    code: 'E_ASSET_09',
    severity: 'error',
    category: 'asset',
    summary: 'GLB binary header invalid or corrupt JSON chunk',
    defaultFixHint: 'Re-export the corrupted .glb file using glTF 2.0 binary format.',
  },
  {
    code: 'E_ASSET_10',
    severity: 'error',
    category: 'asset',
    summary: 'GLB file contains zero renderable meshes',
    defaultFixHint: 'Ensure at least one mesh primitive is exported inside the .glb asset.',
  },
  {
    code: 'E_ASSET_11',
    severity: 'error',
    category: 'asset',
    summary: 'Mesh with bakedGiMode="uv1" lacks TEXCOORD_1 (UV2) attribute',
    defaultFixHint: 'Unwrap non-overlapping UV2 lightmap coordinates or switch material.bakedGiMode to "probes".',
  },
  {
    code: 'E_ASSET_12',
    severity: 'error',
    category: 'asset',
    summary: 'RetargetRig character GLB lacks skinned mesh joints/weights',
    defaultFixHint: 'Export the character GLB with an armature skin (JOINTS_0 & WEIGHTS_0) for canonical retargeting.',
  },
  {
    code: 'W_ASSET_01',
    severity: 'warning',
    category: 'asset',
    summary: 'W_ASSET_SPLAT_BUDGET: Gaussian Splat exceeds web budget (>1.5M splats or >250 MB VRAM)',
    defaultFixHint: 'Decimate or compress the splat in SuperSplat (.spz/.sog) or set splat3d.maxSplats <= 1500000.',
  },
  {
    code: 'W_ASSET_02',
    severity: 'warning',
    category: 'asset',
    summary: 'W_ASSET_SPLAT_ZUP: Gaussian Splat authored in Z-up coordinate space',
    defaultFixHint: 'SplatSystem will apply -90° X rotation at runtime; re-export as Y-up for zero transform overhead.',
  },
  {
    code: 'W_ASSET_03',
    severity: 'warning',
    category: 'asset',
    summary: 'Material channel color-space mismatch risk (sRGB vs Linear)',
    defaultFixHint: 'Verify albedo textures use sRGB and normal/roughness/NTC latent maps bind as Linear/NoColorSpace.',
  },
  {
    code: 'W_ASSET_04',
    severity: 'warning',
    category: 'asset',
    summary: 'GLB asset exceeds 25 MB web streaming budget',
    defaultFixHint: 'Apply meshopt / Draco compression or texture resizing before shipping.',
  },
  {
    code: 'W_ASSET_05',
    severity: 'warning',
    category: 'asset',
    summary: 'NTC neural material PSNR below 26 dB crispness threshold',
    defaultFixHint: 'Re-bake with scripts/train_ntc_node.ts --hi-res 256 --lo-res 64 for sharper high-frequency detail.',
  },
  {
    code: 'W_ASSET_06',
    severity: 'warning',
    category: 'asset',
    summary: 'GLB mesh missing primary UV0 coordinates for PBR/NTC sampling',
    defaultFixHint: 'Generate UV0 texture coordinates in Blender before re-exporting.',
  },

  // ── CINEMA & TIMELINE RULES (E_CINEMA_01 .. E_CINEMA_15) ─────────────────
  {
    code: 'E_CINEMA_01',
    severity: 'error',
    category: 'cinema',
    summary: 'Timeline contains zero shots',
    defaultFixHint: 'Define at least one shot spanning [0, duration] in timeline.shots.',
  },
  {
    code: 'E_CINEMA_02',
    severity: 'error',
    category: 'cinema',
    summary: 'Shot end timestamp is not strictly greater than start timestamp',
    defaultFixHint: 'Ensure shot.end > shot.start for every shot.',
  },
  {
    code: 'E_CINEMA_03',
    severity: 'error',
    category: 'cinema',
    summary: 'Non-contiguous shots detected (gap or overlap between adjacent shots)',
    defaultFixHint: 'Align each shot.start to equal the previous shot.end with zero gaps or overlaps.',
  },
  {
    code: 'E_CINEMA_04',
    severity: 'error',
    category: 'cinema',
    summary: 'First shot does not start at t = 0.0s',
    defaultFixHint: 'Set timeline.shots[0].start = 0.',
  },
  {
    code: 'E_CINEMA_05',
    severity: 'error',
    category: 'cinema',
    summary: 'Last shot does not end at timeline.duration',
    defaultFixHint: 'Align the final shot.end with timeline.duration.',
  },
  {
    code: 'E_CINEMA_06',
    severity: 'error',
    category: 'cinema',
    summary: 'Duplicate shot code detected in timeline.shots',
    defaultFixHint: 'Use unique two-digit codes (01, 02, ...) for each shot.',
  },
  {
    code: 'E_CINEMA_07',
    severity: 'error',
    category: 'cinema',
    summary: 'Camera clipped outside scene.corridorBounds during 1,801-frame audit',
    defaultFixHint: 'Pull camera keyframes inside corridorBounds while chamber is solid (eclipseMix < 0.78).',
  },
  {
    code: 'E_CINEMA_08',
    severity: 'error',
    category: 'cinema',
    summary: 'Evaluated or keyframed camera position/target is non-finite',
    defaultFixHint: 'Ensure all camera coordinates and look-at targets are finite numbers.',
  },
  {
    code: 'E_CINEMA_09',
    severity: 'error',
    category: 'cinema',
    summary: 'Camera FOV outside safe optical range [12°, 110°]',
    defaultFixHint: 'Clamp camera FOV between 12 and 110 degrees.',
  },
  {
    code: 'E_CINEMA_10',
    severity: 'error',
    category: 'cinema',
    summary: 'Camera focusDistance must be strictly positive',
    defaultFixHint: 'Set camera.focusDistance >= 0.2 meters.',
  },
  {
    code: 'E_CINEMA_11',
    severity: 'error',
    category: 'cinema',
    summary: 'Caption interval invalid or outside [0, duration]',
    defaultFixHint: 'Ensure 0 <= caption.start < caption.end <= timeline.duration.',
  },
  {
    code: 'E_CINEMA_12',
    severity: 'error',
    category: 'cinema',
    summary: 'Strike event timestamp falls outside [0, duration]',
    defaultFixHint: 'Place strikeEvent.time strictly inside [0, timeline.duration].',
  },
  {
    code: 'E_CINEMA_13',
    severity: 'error',
    category: 'cinema',
    summary: 'Actor track references unknown entityId',
    defaultFixHint: 'Match actorTrack.entityId to an existing entity id in scene.entities.',
  },
  {
    code: 'E_CINEMA_14',
    severity: 'error',
    category: 'cinema',
    summary: 'World curve points are not monotonically increasing in time',
    defaultFixHint: 'Sort worldCurve.points by ascending time with no duplicate timestamps.',
  },
  {
    code: 'E_CINEMA_15',
    severity: 'error',
    category: 'cinema',
    summary: 'Camera track references unknown shotCode',
    defaultFixHint: 'Set cameraTrack.shotCode to match a shot.code defined in timeline.shots.',
  },

  // ── RIG, CLOTH & ANIMATION RULES (E_RIG_01 .. E_RIG_12) ──────────────────
  {
    code: 'E_RIG_01',
    severity: 'error',
    category: 'rig',
    summary: 'RetargetRig missing skeletonAsset path',
    defaultFixHint: 'Specify a valid character GLB under components.retargetRig.skeletonAsset.',
  },
  {
    code: 'E_RIG_02',
    severity: 'error',
    category: 'rig',
    summary: 'RetargetRig defaultClip is empty',
    defaultFixHint: 'Assign a valid Mixamo clip key such as seated_idle or creepy_walk.',
  },
  {
    code: 'E_RIG_03',
    severity: 'error',
    category: 'rig',
    summary: 'RetargetRig targetHeightM out of anatomical bounds [0.5m, 3.5m]',
    defaultFixHint: 'Use SI human anatomical height in meters (e.g. 1.68m).',
  },
  {
    code: 'E_RIG_04',
    severity: 'error',
    category: 'rig',
    summary: 'Charcoal NTC skinned character missing zeroSwimRestAttributes',
    defaultFixHint: 'Set retargetRig.zeroSwimRestAttributes = true so neural surface detail never swims.',
  },
  {
    code: 'E_RIG_05',
    severity: 'error',
    category: 'rig',
    summary: 'NeDO cloth pinBone does not follow canonical m_<Bone> naming',
    defaultFixHint: 'Prefix canonical skeleton pinBone with "m_" (e.g. m_Hips, m_Head).',
  },
  {
    code: 'E_RIG_06',
    severity: 'error',
    category: 'rig',
    summary: 'NeDO cloth mesh subdivision segments out of stable solver bounds',
    defaultFixHint: 'Keep segments within [2..64] per axis for deterministic WebGPU/CPU cloth simulation.',
  },
  {
    code: 'E_RIG_07',
    severity: 'error',
    category: 'rig',
    summary: 'NeDO cloth massKg must be strictly positive',
    defaultFixHint: 'Provide realistic SI cloth mass in kg (e.g. 0.14 kg patti, 1.65 kg saari).',
  },
  {
    code: 'E_RIG_08',
    severity: 'error',
    category: 'rig',
    summary: 'NeDO cloth maxWindG exceeds physical stability limit (1.5g)',
    defaultFixHint: 'Clamp nedoCloth.maxWindG <= 1.5 to prevent wild cloth instability.',
  },
  {
    code: 'E_RIG_09',
    severity: 'error',
    category: 'rig',
    summary: 'ARKitFace component attached to entity without a RetargetRig',
    defaultFixHint: 'Attach components.retargetRig alongside arkitFace so facial blendshapes bind to the head rig.',
  },
  {
    code: 'E_RIG_10',
    severity: 'error',
    category: 'rig',
    summary: 'CrowdBrain agentCount outside valid range [1..64]',
    defaultFixHint: 'Configure crowdBrain.agentCount between 1 and 64.',
  },
  {
    code: 'E_RIG_11',
    severity: 'error',
    category: 'rig',
    summary: 'Actor track beat references animation clip missing on disk',
    defaultFixHint: 'Ensure <assetRoot>/anims/<clip>.fbx or .glb exists for every beat clip.',
  },
  {
    code: 'E_RIG_12',
    severity: 'error',
    category: 'rig',
    summary: 'Actor track beat interval invalid (end <= start or out of timeline duration)',
    defaultFixHint: 'Ensure 0 <= beat.start < beat.end <= timeline.duration.',
  },

  // ── GI & PHYSICS RULES (E_GI_01..06, E_PHYSICS_01..06) ───────────────────
  {
    code: 'E_GI_01',
    severity: 'error',
    category: 'gi',
    summary: 'baked_gi_meta.json failed structural parsing',
    defaultFixHint: 'Re-run tools/gi-baker to emit a clean baked_gi_meta.json manifest.',
  },
  {
    code: 'E_GI_02',
    severity: 'error',
    category: 'gi',
    summary: 'Baked GI binary file size mismatches header / expected byte count',
    defaultFixHint: 'Re-bake lightmaps and L1 SH probes so binary payloads are complete and uncorrupted.',
  },
  {
    code: 'E_GI_03',
    severity: 'error',
    category: 'gi',
    summary: 'Baked GI Float16/RGBE binary contains NaN or Infinite radiance texels',
    defaultFixHint: 'Clamp fireflies and re-run tools/gi-baker to eliminate NaN/Inf radiance values.',
  },
  {
    code: 'E_GI_04',
    severity: 'error',
    category: 'gi',
    summary: 'GI probeBoundsMin is not strictly less than probeBoundsMax on all axes',
    defaultFixHint: 'Ensure scene.gi.probeBoundsMin[i] < scene.gi.probeBoundsMax[i] for X, Y, Z.',
  },
  {
    code: 'E_GI_05',
    severity: 'error',
    category: 'gi',
    summary: 'RC-GI 3D bounds are inverted (rc3dBoundsMin >= rc3dBoundsMax)',
    defaultFixHint: 'Ensure scene.gi.rc3dBoundsMin[i] < scene.gi.rc3dBoundsMax[i] for X, Y, Z.',
  },
  {
    code: 'E_GI_06',
    severity: 'error',
    category: 'gi',
    summary: 'Light giChannel references a baked channel not declared in scene.gi.bakedChannels',
    defaultFixHint: 'Add the channel to scene.gi.bakedChannels or set light.giChannel to "none" / "rc3d_dynamic".',
  },
  {
    code: 'E_PHYSICS_01',
    severity: 'error',
    category: 'physics',
    summary: 'NeuralFluid grid resolution must be power-of-two in [64..512]',
    defaultFixHint: 'Use 64, 128, 256, or 512 for components.neuralFluid.resolution.',
  },
  {
    code: 'E_PHYSICS_02',
    severity: 'error',
    category: 'physics',
    summary: 'NeuralFluid footprintX is inverted (minX >= maxX)',
    defaultFixHint: 'Ensure neuralFluid.footprintX[0] < neuralFluid.footprintX[1].',
  },
  {
    code: 'E_PHYSICS_03',
    severity: 'error',
    category: 'physics',
    summary: 'NeuralFluid footprintZ is inverted (minZ >= maxZ)',
    defaultFixHint: 'Ensure neuralFluid.footprintZ[0] < neuralFluid.footprintZ[1].',
  },
  {
    code: 'E_PHYSICS_04',
    severity: 'error',
    category: 'physics',
    summary: 'NeuralFluid spatial cell size violates handwired CFL wave stability',
    defaultFixHint: 'Keep cell size (extent / resolution) >= 0.02m so wave advection stays CFL-stable at 60Hz.',
  },
  {
    code: 'E_PHYSICS_05',
    severity: 'error',
    category: 'physics',
    summary: 'NeDO soft-body stiffness/damping values outside stable range',
    defaultFixHint: 'Keep stiffness in [0.01..1] and damping in [0.01..1].',
  },
  {
    code: 'E_PHYSICS_06',
    severity: 'error',
    category: 'physics',
    summary: 'VolumetricShaft cone dimensions invalid',
    defaultFixHint: 'Ensure lengthM > 0 and radii are strictly positive.',
  },

  // ── PERFORMANCE & LOOKDEV WARNINGS (W_PERF_01 .. W_PERF_10) ──────────────
  {
    code: 'W_PERF_01',
    severity: 'warning',
    category: 'perf',
    summary: 'High scene entity count (> 150 entities)',
    defaultFixHint: 'Batch repeated static props into InstancedMesh components.',
  },
  {
    code: 'W_PERF_02',
    severity: 'warning',
    category: 'perf',
    summary: 'More than 3 real-time shadow-casting lights active in scene',
    defaultFixHint: 'Disable castShadow on secondary fill lights and rely on baked 4-bounce GI + RC-GI.',
  },
  {
    code: 'W_PERF_03',
    severity: 'warning',
    category: 'perf',
    summary: 'InstancedMesh batch exceeds 20,000 instances',
    defaultFixHint: 'Consider LOD clustering or frustum culling for massive instance batches.',
  },
  {
    code: 'W_PERF_04',
    severity: 'warning',
    category: 'perf',
    summary: 'Particle emitter count exceeds 2,000 particles',
    defaultFixHint: 'Reduce particles.count to preserve smooth 60 FPS on integrated GPUs.',
  },
  {
    code: 'W_PERF_05',
    severity: 'warning',
    category: 'perf',
    summary: 'Shadow map resolution exceeds 2048px',
    defaultFixHint: 'Keep renderer.shadowMapSize <= 2048 for balanced VRAM and crisp shadows.',
  },
  {
    code: 'W_PERF_06',
    severity: 'warning',
    category: 'perf',
    summary: 'Environment ambientCap > 0.45 risks washing out chiaroscuro shadows',
    defaultFixHint: 'Keep environment.ambientCap <= 0.35 so 4-bounce GI shadows retain depth.',
  },
  {
    code: 'W_PERF_07',
    severity: 'warning',
    category: 'perf',
    summary: 'Environment pmremIntensity > 1.5 may over-brighten damp stone reflections',
    defaultFixHint: 'Tune environment.pmremIntensity around 0.45–0.85 for subtle metallic/wet speculars.',
  },
  {
    code: 'W_PERF_08',
    severity: 'warning',
    category: 'perf',
    summary: 'PixelNetOptics raymarchSteps > 24 increases fragment shader cost',
    defaultFixHint: '12–16 volumetric raymarch steps with jittered dithering hits the best quality/perf ratio.',
  },
  {
    code: 'W_PERF_09',
    severity: 'warning',
    category: 'perf',
    summary: 'NeuralFluid resolution > 256 increases per-frame PDE bandwidth',
    defaultFixHint: 'Use 256 (auto-clamped to 128 on software WebGL2) for optimal real-time fluid performance.',
  },
  {
    code: 'W_PERF_10',
    severity: 'warning',
    category: 'perf',
    summary: 'Hero stone/concrete material missing NTC neural compression binding',
    defaultFixHint: 'Assign material.ntcKey for crisp compressed high-frequency PBR shading.',
  },

  // ── GAUSSIAN SPLAT STRUCTURAL RULES (E_SPLAT_01 .. E_SPLAT_02) ───────────
  {
    code: 'E_SPLAT_01',
    severity: 'error',
    category: 'splat',
    summary: 'Gaussian Splat binary header corrupt or unparseable',
    defaultFixHint: 'Verify the .ply, .splat, .spz, or .sog file was exported cleanly by 3DGRUT or SuperSplat.',
  },
  {
    code: 'E_SPLAT_02',
    severity: 'error',
    category: 'splat',
    summary: 'splat3d.format does not match splat3d.src file extension',
    defaultFixHint: 'Align splat3d.format ("spz" | "sog" | "ply" | "splat") with the file extension of splat3d.src.',
  },

  // ── PHYSICAL SET CLIPPING & COLLISION AUDIT RULES (E_CLIP_* / W_CLIP_*) ─
  {
    code: 'E_CLIP_CLOTH_PIN',
    severity: 'error',
    category: 'physics',
    summary: 'NeDO cloth pinned anchor starts spawned inside a solid Physical Set collider',
    defaultFixHint: 'Offset the cloth anchor or parent entity transform outside solid throne/wall/floor colliders.',
  },
  {
    code: 'W_CLIP_PROP_BODY',
    severity: 'warning',
    category: 'physics',
    summary: 'Hanging or held prop intersects character AutoCharacterHull capsule at hero timestamp',
    defaultFixHint: 'Enable PhysicalSet Taraazoo anti-clip deflection or adjust hand/prop offset to clear thighs/torso.',
  },
  {
    code: 'W_CLIP_SOLID_OVERLAP',
    severity: 'warning',
    category: 'physics',
    summary: 'Two static scene prop/furniture colliders unintentionally overlap',
    defaultFixHint: 'Separate overlapping static props or run SurfaceSnap ([End] in [F1] Editor / studio_snap_to_surface).',
  },
] as const;

export const RULES_BY_CODE = new Map<string, RuleDefinition>(
  RULES_CATALOG.map((rule) => [rule.code, rule]),
);

export function createDiagnostic(
  code: string,
  file: string,
  message: string,
  opts?: {
    entityId?: string;
    jsonPointer?: string;
    fixHint?: string;
  },
): Diagnostic {
  const rule = RULES_BY_CODE.get(code);
  return {
    code,
    severity: rule?.severity ?? (code.startsWith('W_') ? 'warning' : 'error'),
    category: rule?.category ?? 'schema',
    file,
    entityId: opts?.entityId,
    jsonPointer: opts?.jsonPointer,
    message,
    fixHint: opts?.fixHint ?? rule?.defaultFixHint ?? 'Review project JSON and assets.',
  };
}
