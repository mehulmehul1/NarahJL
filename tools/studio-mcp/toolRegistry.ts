import { z } from 'zod';

/**
 * ============================================================================
 * NARAH STUDIO ENGINE — MCP TOOL REGISTRY (SINGLE SOURCE OF TRUTH)
 * ============================================================================
 * Every MCP tool definition (50 precision tools across 8 studio families) lives
 * here with strict Zod input schemas, descriptions, and execution target tags
 * (`local-cli` vs `viewport-ws` vs `hybrid`).
 *
 * Consumed directly by:
 *   1. `tools/studio-mcp/server.ts` (live `@modelcontextprotocol/sdk` server)
 *   2. `scripts/generate_ai_docs.ts` (auto-generates `docs/for-ai/engine-for-ai.md`)
 *   3. `tools/studio-mcp/mcp.test.ts` (schema & uniqueness unit tests)
 */

export type McpToolFamily =
  | 'project_asset'
  | 'scene_ecs'
  | 'cinema_timeline'
  | 'lighting_gi'
  | 'physics_neural'
  | 'spatial_vision'
  | 'validation_selftest'
  | 'docs_discovery';

export interface StudioToolDef<T extends z.ZodRawShape = z.ZodRawShape> {
  readonly name: string;
  readonly family: McpToolFamily;
  readonly execution: 'local-cli' | 'viewport-ws' | 'hybrid';
  readonly description: string;
  readonly inputShape: T;
}

const ProjectIdArg = z
  .string()
  .regex(/^[a-z0-9-]+$/, 'Must be lowercase kebab-case project ID')
  .default('narah-justice-lady')
  .describe('Target project ID under public/projects/<id>/ (default: "narah-justice-lady").');

const Vec3Arg = z
  .tuple([z.number(), z.number(), z.number()])
  .describe('3D Cartesian coordinates [x, y, z] in SI meters (Y-up).');

export const STUDIO_MCP_TOOLS = [
  // ── 1. PROJECT & ASSET (5 tools) ───────────────────────────────────────────
  {
    name: 'studio_get_project',
    family: 'project_asset',
    execution: 'local-cli',
    description: 'Read and validate project.json manifest, entry scene, entry timeline, and assetRoot for a studio project.',
    inputShape: {
      projectId: ProjectIdArg,
    },
  },
  {
    name: 'studio_list_assets',
    family: 'project_asset',
    execution: 'local-cli',
    description: 'List all 3D models (.glb), mocap clips (.fbx), textures (.png), baked GI (.bin), NTC atlases, and Gaussian Splats under project assetRoot.',
    inputShape: {
      projectId: ProjectIdArg,
      filterExt: z.string().optional().describe('Optional file extension filter such as ".glb", ".fbx", ".spz", or ".bin".'),
    },
  },
  {
    name: 'studio_inspect_asset',
    family: 'project_asset',
    execution: 'local-cli',
    description: 'Run binary pre-write asset inspection on a .glb, .spz/.sog/.ply/.splat Gaussian Splat, or baked GI .bin (UV/UV2, bone count, VRAM budget, handedness, NaN check).',
    inputShape: {
      projectId: ProjectIdArg,
      assetPath: z.string().min(1).describe('Asset-root-relative file path (e.g. "throne_monolith_4x3.glb" or "baked/lm_tube.bin").'),
    },
  },
  {
    name: 'studio_unwrap_uv2',
    family: 'project_asset',
    execution: 'local-cli',
    description: 'Run the foil Auto-UV2 pipeline on a sculpted/UV-less .glb to emit a 0.00%-overlap TEXCOORD_1 (uv1) lightmap atlas.',
    inputShape: {
      projectId: ProjectIdArg,
      inputAsset: z.string().min(1).describe('Source asset-root-relative .glb path.'),
      outputAsset: z.string().min(1).describe('Destination asset-root-relative .glb path (non-destructive output under baked/ recommended).'),
      resolution: z.number().int().min(256).max(2048).default(1024).describe('Target lightmap atlas resolution in pixels.'),
      marginPx: z.number().int().min(4).max(16).default(6).describe('Minimum pixel gutter between packed UV2 charts.'),
      sdLimit: z.number().min(1.5).max(12.0).default(4.2).describe('Symmetric Dirichlet distortion ceiling for foil WASM.'),
    },
  },
  {
    name: 'studio_bake_ntc',
    family: 'project_asset',
    execution: 'local-cli',
    description: 'Re-bake 256x256 Hi / 64x64 Lo Neural Texture Compression (NTC) latent pyramids and MLP weights for a studio project.',
    inputShape: {
      projectId: ProjectIdArg,
      hiRes: z.number().int().min(64).max(512).default(256).describe('High-frequency latent pyramid resolution.'),
      loRes: z.number().int().min(16).max(128).default(64).describe('Low-frequency latent pyramid resolution.'),
      steps: z.number().int().min(100).max(2000).default(540).describe('Coordinate-MLP optimization steps per material.'),
    },
  },
  {
    name: 'studio_bake_single_ntc_material',
    family: 'project_asset',
    execution: 'local-cli',
    description: 'Distill a single custom 4-map PBR directory (albedo/normal/height/roughness PNGs) into a 256x256 Hi / 64x64 Lo NTC latent pyramid merged into ntc_weights.json.',
    inputShape: {
      projectId: ProjectIdArg,
      materialKey: z.string().regex(/^[a-zA-Z0-9_-]{2,48}$/).describe('Unique NTC material key.'),
      inputDir: z.string().min(1).describe('Workspace-relative directory containing albedo.png, normal.png, height.png (and optional roughness.png).'),
      steps: z.number().int().min(100).max(1200).default(240).describe('Coordinate-MLP optimization steps.'),
    },
  },
  {
    name: 'studio_import_external_asset',
    family: 'project_asset',
    execution: 'local-cli',
    description: 'Import an external Sand3D, Image-to-Sculpt, 3DGRUT, or SuperSplat asset (.glb/.spz/.ply/.splat) with Pre-Check, foil UV2 auto-unwrap, and SurfaceSnap registration.',
    inputShape: {
      projectId: ProjectIdArg,
      inputPath: z.string().min(1).describe('Workspace-relative path to source .glb, .spz, .ply, or .splat file.'),
      entityId: z.string().regex(/^[a-z0-9_-]{2,64}$/).describe('Unique lowercase entity ID to register in the scene.'),
      name: z.string().optional().describe('Optional display name.'),
      sourceKind: z.enum(['sand3d', 'image-to-sculpt', '3dgrut', 'supersplat', 'generic']).default('generic').describe('Authoring pipeline origin tag.'),
      position: Vec3Arg.optional().describe('Initial world position [x, y, z].'),
      snapToSurface: z.boolean().default(true).describe('Drop imported mesh flush onto physical set surface.'),
      autoUnwrapUv2: z.boolean().default(true).describe('Automatically run foil UV2 unwrap when GLB lacks TEXCOORD_1.'),
    },
  },
  {
    name: 'studio_generate_city_blockout',
    family: 'project_asset',
    execution: 'local-cli',
    description: 'Generate a multi-material city blockout .glb + Zod-validated *.scene.json from (lat, lon, radiusM) or GeoJSON with optional foil UV2 unwrap.',
    inputShape: {
      lat: z.number().min(-90).max(90).default(12.9716).describe('Seed latitude in decimal degrees.'),
      lon: z.number().min(-180).max(180).default(77.5946).describe('Seed longitude in decimal degrees.'),
      radiusM: z.number().min(30).max(800).default(120).describe('City blockout half-extent radius in meters.'),
      outDir: z.string().default('.city-gen-out/default-city').describe('Workspace-relative output directory outside public/projects/.'),
      name: z.string().regex(/^[a-z0-9_-]{2,48}$/).default('city_blockout').describe('Output slug for .glb and .scene.json.'),
      geojsonPath: z.string().optional().describe('Optional workspace-relative GeoJSON polygon footprint file.'),
      uv2: z.boolean().default(false).describe('Run foil Auto-UV2 unwrap pass on generated city .glb.'),
    },
  },

  // ── 2. SCENE & ECS (8 tools) ───────────────────────────────────────────────
  {
    name: 'studio_get_scene_graph',
    family: 'scene_ecs',
    execution: 'hybrid',
    description: 'Return the complete live ECS entity hierarchy (IDs, names, tags, parents, transforms, attached component keys).',
    inputShape: {
      projectId: ProjectIdArg,
    },
  },
  {
    name: 'studio_get_entity',
    family: 'scene_ecs',
    execution: 'hybrid',
    description: 'Fetch full JSON component data and live world-space bounding box for a single entity by ID.',
    inputShape: {
      projectId: ProjectIdArg,
      entityId: z.string().min(1).describe('Unique entity ID from the scene graph.'),
    },
  },
  {
    name: 'studio_create_entity',
    family: 'scene_ecs',
    execution: 'hybrid',
    description: 'Create a new declarative entity in the live ECS world (and scene JSON) with strict Zod component validation.',
    inputShape: {
      projectId: ProjectIdArg,
      id: z.string().min(1).regex(/^[a-zA-Z0-9_-]+$/).describe('Unique entity ID.'),
      name: z.string().min(1).describe('Human-readable entity display name.'),
      parent: z.string().optional().describe('Optional parent entity ID.'),
      tags: z.array(z.string()).default([]).describe('Semantic entity tags.'),
      components: z.record(z.string(), z.unknown()).default({}).describe('Map of Tier-1 engine components.'),
    },
  },
  {
    name: 'studio_delete_entity',
    family: 'scene_ecs',
    execution: 'hybrid',
    description: 'Remove an entity by ID from the live ECS scene graph.',
    inputShape: {
      projectId: ProjectIdArg,
      entityId: z.string().min(1).describe('Entity ID to remove.'),
    },
  },
  {
    name: 'studio_patch_component',
    family: 'scene_ecs',
    execution: 'hybrid',
    description: 'Patch a single typed component (transform, light, material, gradeVolume, splat3d, collider, etc.) on an entity live.',
    inputShape: {
      projectId: ProjectIdArg,
      entityId: z.string().min(1).describe('Target entity ID.'),
      componentKey: z.string().min(1).describe('Tier-1 component key (e.g. "transform", "light", "material", "collider", "splat3d").'),
      patch: z.record(z.string(), z.unknown()).describe('Partial component fields to merge.'),
    },
  },
  {
    name: 'studio_instantiate_prefab',
    family: 'scene_ecs',
    execution: 'hybrid',
    description: 'Instantiate a reusable *.prefab.json under the project into the live ECS scene with optional transform override.',
    inputShape: {
      projectId: ProjectIdArg,
      prefabPath: z.string().min(1).describe('Project-relative prefab path (e.g. "prefabs/cultist_hammerer.prefab.json").'),
      entityId: z.string().min(1).regex(/^[a-zA-Z0-9_-]+$/).describe('Unique entity ID for the spawned instance.'),
      name: z.string().optional().describe('Optional override display name.'),
      position: Vec3Arg.optional().describe('Optional spawn position [x, y, z] in meters.'),
    },
  },
  {
    name: 'studio_snap_to_surface',
    family: 'scene_ecs',
    execution: 'viewport-ws',
    description: 'Drop an entity flush onto the exact UnifiedCollisionWorld physical surface beneath it (equivalent to [End] in [F1] Editor).',
    inputShape: {
      entityId: z.string().min(1).describe('Entity ID to drop onto the nearest set surface below.'),
    },
  },
  {
    name: 'studio_save_scene',
    family: 'scene_ecs',
    execution: 'viewport-ws',
    description: 'Validate the live ECS scene against Zod SceneSchema and persist it cleanly to public/projects/<id>/scenes/*.scene.json.',
    inputShape: {
      projectId: ProjectIdArg,
    },
  },

  // ── 3. CINEMA & NLE TIMELINE (7 tools) ─────────────────────────────────────
  {
    name: 'studio_list_shots',
    family: 'cinema_timeline',
    execution: 'hybrid',
    description: 'List all screenplay shots (code, name, act, start, end) and camera tracks from the active timeline.',
    inputShape: {
      projectId: ProjectIdArg,
    },
  },
  {
    name: 'studio_upsert_shot',
    family: 'cinema_timeline',
    execution: 'viewport-ws',
    description: 'Update or insert a shot entry (timing, name, FOV, or Bokeh DOF) on the live NLE timeline.',
    inputShape: {
      code: z.string().min(1).describe('Two-digit shot code (e.g. "01", "08").'),
      name: z.string().optional().describe('Optional shot title override.'),
      start: z.number().min(0).optional().describe('Shot start timestamp in seconds.'),
      end: z.number().min(0).optional().describe('Shot end timestamp in seconds.'),
      fov: z.number().min(12).max(120).optional().describe('Camera vertical FOV in degrees.'),
      dofBlur: z.number().min(0).max(1).optional().describe('Bokeh depth-of-field blur strength [0..1].'),
    },
  },
  {
    name: 'studio_set_camera',
    family: 'cinema_timeline',
    execution: 'viewport-ws',
    description: 'Position and aim the live cinema viewport camera directly in SI meters with optional FOV.',
    inputShape: {
      position: Vec3Arg.describe('Camera world position [x, y, z].'),
      target: Vec3Arg.describe('Camera look-at target [x, y, z].'),
      fov: z.number().min(12).max(120).optional().describe('Optional vertical FOV in degrees.'),
    },
  },
  {
    name: 'studio_seek_time',
    family: 'cinema_timeline',
    execution: 'viewport-ws',
    description: 'Deterministically scrub the live Cinema sequencer to an exact timestamp t (in seconds).',
    inputShape: {
      timeSec: z.number().min(0).max(600).describe('Exact film timestamp in seconds.'),
    },
  },
  {
    name: 'studio_set_playback',
    family: 'cinema_timeline',
    execution: 'viewport-ws',
    description: 'Control live Cinema playback state (play/pause) and playback speed multiplier.',
    inputShape: {
      playing: z.boolean().describe('True to play, false to pause.'),
      speed: z.number().min(0.1).max(4.0).optional().describe('Optional playback speed multiplier.'),
    },
  },
  {
    name: 'studio_set_grade',
    family: 'cinema_timeline',
    execution: 'viewport-ws',
    description: 'Live-adjust filmic color grade and surface lookdev uniforms (exposure, micro-detail relief, kaayi moss, wear contrast, GI bounce).',
    inputShape: {
      microDetailStrength: z.number().min(0).max(2.5).optional().describe('8x mineral micro-grain normal relief multiplier.'),
      kaayiCoverage: z.number().min(0).max(2.5).optional().describe('Damp plinth green kaayi moss coverage multiplier.'),
      wearContrast: z.number().min(0).max(2.5).optional().describe('Dry-vs-wet roughness wear contrast multiplier.'),
      giIntensity: z.number().min(0).max(3.0).optional().describe('Multi-bounce GI irradiance multiplier.'),
      exposure: z.number().min(0.2).max(3.0).optional().describe('Renderer ACESFilmic tone-mapping exposure.'),
    },
  },
  {
    name: 'studio_save_timeline',
    family: 'cinema_timeline',
    execution: 'viewport-ws',
    description: 'Validate and save the live NLE timeline back to public/projects/<id>/timelines/*.timeline.json.',
    inputShape: {
      projectId: ProjectIdArg,
    },
  },
  {
    name: 'studio_list_motion_bricks',
    family: 'cinema_timeline',
    execution: 'hybrid',
    description: 'List all composable body-part MotionBricks (full, lowerBody, torsoHead, leftArm, rightArm) on the active timeline.',
    inputShape: {
      projectId: ProjectIdArg,
      actorId: z.string().optional().describe('Optional actor entity ID filter (e.g. "justice_lady").'),
    },
  },
  {
    name: 'studio_upsert_motion_brick',
    family: 'cinema_timeline',
    execution: 'viewport-ws',
    description: 'Create or update a composable MotionBrick track clip live on an actor with PoseInertializer zero-pop easing.',
    inputShape: {
      id: z.string().min(1).describe('Unique MotionBrick ID.'),
      actorId: z.string().min(1).describe('Target actor entity ID (e.g. "justice_lady").'),
      track: z.enum(['full', 'lowerBody', 'torsoHead', 'leftArm', 'rightArm']).describe('Independent body-part bone mask lane.'),
      source: z.string().min(1).describe('Preset name, FBX clip key, or .bvh path under assetRoot.'),
      prompt: z.string().optional().describe('Optional natural-language director prompt.'),
      startT: z.number().min(0).describe('Brick start time in seconds.'),
      endT: z.number().min(0.1).describe('Brick end time in seconds.'),
      easeIn: z.number().min(0).max(10).default(0.35).describe('Fade-in blend duration in seconds.'),
      easeOut: z.number().min(0).max(10).default(0.35).describe('Fade-out blend duration in seconds.'),
      weight: z.number().min(0).max(1).default(1.0).describe('Layer blend weight [0..1].'),
      loop: z.boolean().default(false).describe('Loop clip over interval.'),
      speed: z.number().min(0.1).max(4).default(1.0).describe('Playback speed multiplier.'),
      enabled: z.boolean().default(true).describe('Enable or mute brick live.'),
    },
  },
  {
    name: 'studio_generate_motion_brick',
    family: 'cinema_timeline',
    execution: 'local-cli',
    description: 'Call the optional NVlabs/motionbricks PyTorch sidecar (MOTIONBRICKS_SERVER_URL) to synthesize a new .bvh brick, verify ANNY retargeting, and upsert it into the timeline.',
    inputShape: {
      projectId: ProjectIdArg,
      brickId: z.string().regex(/^[a-zA-Z0-9_-]{2,64}$/).describe('Unique brick ID for the generated .bvh file.'),
      actorId: z.string().min(1).describe('Target actor entity ID.'),
      track: z.enum(['full', 'lowerBody', 'torsoHead', 'leftArm', 'rightArm']).describe('Body-part track lane.'),
      prompt: z.string().min(3).describe('Natural-language motion prompt for NVlabs/motionbricks diffusion.'),
      startT: z.number().min(0).describe('Start timestamp in seconds.'),
      endT: z.number().min(0.5).describe('End timestamp in seconds.'),
      seed: z.number().int().default(42).describe('Deterministic diffusion seed.'),
    },
  },

  // ── 4. LIGHTING & GI (3 tools) ─────────────────────────────────────────────
  {
    name: 'studio_bake_cpp_gi',
    family: 'lighting_gi',
    execution: 'local-cli',
    description: 'Run the C++17 SAH-BVH 4-bounce GI baker (corridor 1024px + L1 SH probes + UV2 monolith throne 512px) for a project.',
    inputShape: {
      projectId: ProjectIdArg,
      spp: z.number().int().min(16).max(512).default(128).describe('Path-traced samples per texel.'),
      probeSpp: z.number().int().min(16).max(256).default(80).describe('Directional L1 SH probe samples.'),
    },
  },
  {
    name: 'studio_set_debug_view',
    family: 'lighting_gi',
    execution: 'viewport-ws',
    description: 'Switch the live viewport shader/debug visualization mode ("cinema" | "gi" | "ntc" | "colliders").',
    inputShape: {
      mode: z.enum(['cinema', 'gi', 'ntc', 'colliders']).describe('Viewport inspection mode.'),
    },
  },
  {
    name: 'studio_toggle_neural_pbr',
    family: 'lighting_gi',
    execution: 'viewport-ws',
    description: 'Toggle NTC Neural PBR decoding vs baseline PBR material lookdev in the live viewport.',
    inputShape: {
      enabled: z.boolean().describe('True to enable 256px NTC Neural PBR; false for baseline PBR.'),
    },
  },

  // ── 5. PHYSICS & NEURAL SIM (4 tools) ──────────────────────────────────────
  {
    name: 'studio_get_physical_set_status',
    family: 'physics_neural',
    execution: 'viewport-ws',
    description: 'Query live Physical Set status (static collider count, AutoCharacterHull count, active capsules, Taraazoo deflections, static overlaps).',
    inputShape: {},
  },
  {
    name: 'studio_inject_fluid_impulse',
    family: 'physics_neural',
    execution: 'viewport-ws',
    description: 'Inject a localized wave or crimson blood ripple impulse into the 320-parameter handwired neural fluid grid.',
    inputShape: {
      x: z.number().min(-12).max(12).describe('World X coordinate in meters.'),
      z: z.number().min(-24).max(24).describe('World Z coordinate in meters.'),
      strength: z.number().min(0.05).max(5.0).default(1.0).describe('Impulse wave amplitude.'),
      radiusM: z.number().min(0.05).max(3.0).default(0.45).describe('Impulse footprint radius in meters.'),
    },
  },
  {
    name: 'studio_configure_nedo',
    family: 'physics_neural',
    execution: 'viewport-ws',
    description: 'Inspect or adjust live NeDO real-time cloth diagnostics & wind/drape parameters.',
    inputShape: {
      resetAtTime: z.number().min(0).max(600).optional().describe('Optional timestamp to cleanly re-drape NeDO cloth bodies.'),
    },
  },
  {
    name: 'studio_set_lookdev_mode',
    family: 'physics_neural',
    execution: 'viewport-ws',
    description: 'Switch the live viewport workspace between Film, Gym, Zoo, and Museum.',
    inputShape: {
      mode: z.enum(['film', 'gym', 'zoo', 'museum']).describe('Target workspace mode.'),
    },
  },
  {
    name: 'studio_inspect_character_rig',
    family: 'physics_neural',
    execution: 'viewport-ws',
    description: 'Inspect a rigged character (CharBaby lookdev): ANNY bone count/names, held prop sockets, AutoCharacterHull capsules, PhysSkin cache status, and available ARKit morph targets.',
    inputShape: {
      actorId: z.string().min(1).default('justice_lady').describe('Character entity ID (e.g. "justice_lady", "cultist_weird").'),
    },
  },
  {
    name: 'studio_set_arkit_preview',
    family: 'physics_neural',
    execution: 'viewport-ws',
    description: 'Apply live 52-ARKit facial blendshape weights or a named screenplay preset ("neutral" | "shot02_unfinished_smile" | "shot02_fear" | "shot09_38hz_scream") onto an actor.',
    inputShape: {
      actorId: z.string().min(1).default('justice_lady').describe('Target character entity ID.'),
      preset: z.enum(['neutral', 'shot02_unfinished_smile', 'shot02_fear', 'shot09_38hz_scream']).optional().describe('Optional canonical ARKit facial preset.'),
      weights: z.record(z.string(), z.number().min(0).max(1)).optional().describe('Optional explicit ARKit blendshape weight map.'),
    },
  },

  // ── 6. SPATIAL QUERY & VISION (5 tools) ────────────────────────────────────
  {
    name: 'studio_query_raycast',
    family: 'spatial_vision',
    execution: 'viewport-ws',
    description: 'Cast an analytic ray against the UnifiedCollisionWorld (static set colliders + live AutoCharacterHull capsules).',
    inputShape: {
      origin: Vec3Arg.describe('Ray origin [x, y, z] in meters.'),
      direction: Vec3Arg.describe('Ray direction vector [dx, dy, dz].'),
      maxDist: z.number().min(0.1).max(500).default(100).describe('Maximum raycast distance in meters.'),
      excludeEntityId: z.string().optional().describe('Optional entity ID to ignore.'),
    },
  },
  {
    name: 'studio_query_ground_height',
    family: 'spatial_vision',
    execution: 'viewport-ws',
    description: 'Query exact physical surface height Y directly beneath world (x, z) inside UnifiedCollisionWorld.',
    inputShape: {
      x: z.number().describe('World X coordinate in meters.'),
      z: z.number().describe('World Z coordinate in meters.'),
      fromY: z.number().default(20).describe('Top ray origin Y in meters.'),
      excludeEntityId: z.string().optional().describe('Optional entity ID to ignore.'),
    },
  },
  {
    name: 'studio_query_bounds',
    family: 'spatial_vision',
    execution: 'viewport-ws',
    description: 'Return exact live world-space AABB min, max, center, and size (meters) of an entity.',
    inputShape: {
      entityId: z.string().min(1).describe('Entity ID whose live Three.js bounds to measure.'),
    },
  },
  {
    name: 'studio_query_navpath',
    family: 'spatial_vision',
    execution: 'viewport-ws',
    description: 'Compute a walkable Yuka NavMesh path (array of [x, y, z] waypoints) between two world points.',
    inputShape: {
      from: Vec3Arg.describe('Start world position [x, y, z].'),
      to: Vec3Arg.describe('Destination world position [x, y, z].'),
    },
  },
  {
    name: 'studio_query_los',
    family: 'spatial_vision',
    execution: 'viewport-ws',
    description: 'Test unobstructed line-of-sight between two world points across Jolt colliders and UnifiedCollisionWorld.',
    inputShape: {
      a: Vec3Arg.describe('Origin world position [x, y, z].'),
      b: Vec3Arg.describe('Target world position [x, y, z].'),
    },
  },
  {
    name: 'studio_query_overlap',
    family: 'spatial_vision',
    execution: 'viewport-ws',
    description: 'Query all Jolt rigid bodies and AutoCharacterHull capsules overlapping a world-space sphere.',
    inputShape: {
      center: Vec3Arg.describe('Sphere query center [x, y, z] in meters.'),
      radiusM: z.number().min(0.05).max(25).default(0.6).describe('Sphere query radius in meters.'),
    },
  },
  {
    name: 'studio_get_physics_stats',
    family: 'physics_neural',
    execution: 'viewport-ws',
    description: 'Inspect live JoltPhysics WASM heap usage, active rigid bodies, vehicles, ragdolls, characters, and SixDOF constraints.',
    inputShape: {},
  },
  {
    name: 'studio_capture_shot',
    family: 'spatial_vision',
    execution: 'viewport-ws',
    description: 'Seek to an optional timestamp/camera pose, render the live viewport, and return a PNG screenshot for visual critique.',
    inputShape: {
      timeSec: z.number().min(0).max(600).optional().describe('Optional film timestamp to seek before capture.'),
      debugMode: z.enum(['cinema', 'gi', 'ntc', 'colliders']).optional().describe('Optional debug view override.'),
      outputPath: z.string().optional().describe('Optional relative path inside .studio-captures/ to save PNG.'),
    },
  },
  {
    name: 'studio_capture_contact_sheet',
    family: 'spatial_vision',
    execution: 'viewport-ws',
    description: 'Capture a multi-timestamp labeled contact sheet PNG across key film shots for automated Afterlight visual critique.',
    inputShape: {
      timestamps: z
        .array(z.number().min(0).max(600))
        .min(1)
        .max(12)
        .default([4, 22, 55.2, 128, 160])
        .describe('Ordered timestamps in seconds to tile into the contact sheet.'),
      columns: z.number().int().min(1).max(4).default(3).describe('Grid column count.'),
    },
  },

  // ── 7. VALIDATION & SELF-TEST (4 tools) ────────────────────────────────────
  {
    name: 'studio_validate_project',
    family: 'validation_selftest',
    execution: 'local-cli',
    description: 'Run the full 87-rule static validator (schema, binary GLB/splat/GI assets, 1,801-frame corridor audit, and E_CLIP physical clipping checks).',
    inputShape: {
      projectId: ProjectIdArg,
    },
  },
  {
    name: 'studio_run_self_test',
    family: 'validation_selftest',
    execution: 'local-cli',
    description: 'Execute a declarative headless Playwright Chromium --self-test scenario JSON and return structured pass/fail metrics.',
    inputShape: {
      scenarioPath: z
        .string()
        .min(1)
        .default('public/projects/narah-justice-lady/scenarios/cinema_smoke.json')
        .describe('Workspace-relative path to a *.json self-test scenario.'),
    },
  },
  {
    name: 'studio_get_console_errors',
    family: 'validation_selftest',
    execution: 'viewport-ws',
    description: 'Return any captured runtime console errors or unhandled rejections from the live viewport.',
    inputShape: {},
  },
  {
    name: 'studio_get_perf_stats',
    family: 'validation_selftest',
    execution: 'viewport-ws',
    description: 'Return live renderer backend, draw calls, triangles, FPS estimate, NTC & Baked GI status, and Physical Set telemetry.',
    inputShape: {},
  },

  // ── 8. DOCUMENTATION & DISCOVERY (2 tools) ─────────────────────────────────
  {
    name: 'studio_get_engine_docs',
    family: 'docs_discovery',
    execution: 'local-cli',
    description: 'Read auto-generated docs/for-ai/llms.txt or docs/for-ai/engine-for-ai.md for instant AI agent onboarding.',
    inputShape: {
      doc: z.enum(['llms.txt', 'engine-for-ai.md']).default('llms.txt').describe('AI documentation file to return.'),
    },
  },
  {
    name: 'studio_list_rules',
    family: 'docs_discovery',
    execution: 'local-cli',
    description: 'List all 87 machine-readable E_*/W_* static validator rule codes, severities, and default fix hints.',
    inputShape: {
      category: z
        .enum(['schema', 'asset', 'cinema', 'rig', 'gi', 'physics', 'perf', 'splat'])
        .optional()
        .describe('Optional rule category filter.'),
    },
  },
] as const satisfies readonly StudioToolDef[];

export type StudioMcpToolName = (typeof STUDIO_MCP_TOOLS)[number]['name'];
