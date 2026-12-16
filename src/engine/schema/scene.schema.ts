import { z } from 'zod';

/**
 * Strict Zod schema for declarative `*.scene.json` files and all 18 Tier-1 ECS components.
 */

export const Vec3Schema = z
  .tuple([z.number(), z.number(), z.number()])
  .describe('3D Cartesian vector [x, y, z] in meters (right-handed Y-up).');

export const ColorHexSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Expected 6-digit hex color string like #1a1c20')
  .describe('sRGB hexadecimal color string (#RRGGBB).');

// ============================================================================
// TIER-1 ENGINE COMPONENT SCHEMAS
// ============================================================================

export const TransformComponentSchema = z
  .object({
    position: Vec3Schema.default([0, 0, 0]).describe('Local position [x, y, z] in meters.'),
    rotation: Vec3Schema.default([0, 0, 0]).describe('Euler XYZ rotation in radians.'),
    scale: Vec3Schema.default([1, 1, 1]).describe('Local scale multiplier [sx, sy, sz].'),
    snapToSurface: z
      .boolean()
      .optional()
      .describe('Automatically drop entity flush onto the UnifiedCollisionWorld support surface below it.'),
  })
  .describe('Spatial transform component.');

export const MeshComponentSchema = z
  .object({
    asset: z.string().optional().describe('Relative GLB asset path under project.assetRoot.'),
    primitive: z
      .enum(['box', 'plane', 'sphere', 'cylinder', 'capsule', 'custom'])
      .optional()
      .describe('Optional procedural primitive geometry when not backed by a GLB asset.'),
    dimensions: Vec3Schema.optional().describe('Primitive dimensions [width, height, depth] in meters.'),
    castShadow: z.boolean().default(true).describe('Whether this mesh casts real-time shadows.'),
    receiveShadow: z.boolean().default(true).describe('Whether this mesh receives shadows.'),
    visible: z.boolean().default(true).describe('Initial visibility flag.'),
  })
  .describe('Static or hero mesh component backed by GLB or procedural geometry.');

export const ProceduralArchitectureComponentSchema = z
  .object({
    preset: z
      .enum(['brutalist_corridor_v2', 'studio_cyclorama', 'custom'])
      .default('brutalist_corridor_v2')
      .describe('Shared micro-architecture generator used identically by runtime and offline C++17 GI baker.'),
    lightmapResolution: z
      .number()
      .int()
      .min(256)
      .max(2048)
      .default(1024)
      .describe('Packed UV1 lightmap atlas resolution in pixels.'),
    kaayiMossHeightM: z
      .number()
      .min(0)
      .max(2.0)
      .default(0.42)
      .describe('Damp plinth green kaayi moss elevation band in meters.'),
  })
  .describe('Dense architectural geometry generator synchronized with the offline BVH lightmap baker.');

export const InstancedMeshComponentSchema = z
  .object({
    asset: z.string().describe('Asset or procedural geometry key to instance (e.g. "forged_nail", "brutalist_pillar_4x3.glb").'),
    count: z.number().int().min(1).max(100000).describe('Total GPU instance count.'),
    layout: z
      .enum(['pillar_colonade', 'crown_spiral', 'rubble_scatter', 'clerestory_slits', 'custom'])
      .default('custom')
      .describe('Procedural placement rule or explicit transform list.'),
    frustumCulled: z.boolean().default(false).describe('Disable frustum culling for dynamically animated instances.'),
  })
  .describe('GPU-instanced mesh batch for repeated architectural props, forged nails, or foliage.');

export const MaterialComponentSchema = z
  .object({
    preset: z
      .enum([
        'wallConcrete',
        'throneStone',
        'walkwayFissure',
        'floorGrit',
        'charcoalSkin',
        'forgedIron',
        'saariSilk',
        'blackPatti',
        'splinteredWood',
        'wetTears',
        'mirrorFloor',
        'eclipseOrb',
        'standardPbr',
      ])
      .describe('Production TSL/NTC material preset name.'),
    tint: ColorHexSchema.optional().describe('Optional albedo tint multiplier.'),
    roughness: z.number().min(0).max(1).optional().describe('Override base roughness [0..1].'),
    metalness: z.number().min(0).max(1).optional().describe('Override base metalness [0..1].'),
    ntcKey: z
      .enum(['wallConcrete', 'throneStone', 'walkwayFissure', 'floorGrit', 'charcoal'])
      .optional()
      .describe('Optional Neural Texture Compression latent atlas key.'),
    bakedGiMode: z
      .enum(['none', 'uv1', 'probes'])
      .default('probes')
      .describe('How this surface samples the 4-bounce baked GI bundle.'),
    dissolveWithEclipse: z
      .boolean()
      .default(false)
      .describe('Whether surface crevices morph into Act II cosmic void under uEclipseMix.'),
  })
  .describe('Hybrid NTC Neural PBR / TSL surface shading configuration.');

export const LightComponentSchema = z
  .object({
    kind: z
      .enum(['directional', 'spot', 'point', 'hemisphere', 'area_tube', 'clerestory_array'])
      .describe('Physical light emitter archetype.'),
    color: ColorHexSchema.describe('Primary linear-converted emitter tint (#RRGGBB).'),
    groundColor: ColorHexSchema.optional().describe('Secondary ground bounce tint for hemisphere lights.'),
    intensity: z.number().min(0).max(500).describe('Base physical intensity.'),
    distance: z.number().min(0).max(200).optional().describe('Attenuation range in meters (0 = infinite).'),
    decay: z.number().min(0).max(4).optional().describe('Physical distance falloff exponent.'),
    angle: z.number().min(0.05).max(1.57).optional().describe('Spot cone half-angle in radians.'),
    penumbra: z.number().min(0).max(1).optional().describe('Spot penumbra softness [0..1].'),
    castShadow: z.boolean().default(false).describe('Enable real-time shadow mapping.'),
    giChannel: z
      .enum(['lm_tube', 'lm_clerestory', 'rc3d_dynamic', 'none'])
      .default('none')
      .describe('Synchronized baked or dynamic GI channel modulated by this light.'),
  })
  .describe('Direct light emitter optionally linked to a multi-bounce GI channel.');

export const CameraComponentSchema = z
  .object({
    fov: z.number().min(12).max(120).default(45).describe('Vertical field of view in degrees.'),
    near: z.number().min(0.01).max(10).default(0.1).describe('Near clipping plane in meters.'),
    far: z.number().min(20).max(2000).default(380).describe('Far clipping plane in meters.'),
    focusDistance: z.number().min(0.2).max(200).default(6.5).describe('Optical Bokeh DOF focus distance in meters.'),
    dofBlur: z.number().min(0).max(1).default(0.18).describe('Bokeh depth-of-field blur strength [0..1].'),
    isMain: z.boolean().default(true).describe('Marks the primary render camera.'),
  })
  .describe('Perspective cinema or gameplay camera component.');

export const RetargetRigComponentSchema = z
  .object({
    skeletonAsset: z.string().describe('Skinned character GLB asset path under project.assetRoot.'),
    defaultClip: z.string().default('seated_idle').describe('Default Mixamo FBX animation clip key.'),
    stylePersonality: z
      .enum(['crawler', 'walker', 'sprinter', 'weird', 'relentless', 'confused'])
      .optional()
      .describe('8->8->8 Style-Conditioned Neural Motion MLP personality latent vector.'),
    targetHeightM: z.number().min(0.5).max(3.5).default(1.7).describe('Normalized anatomical actor height in meters.'),
    zeroSwimRestAttributes: z
      .boolean()
      .default(true)
      .describe('Bake bind-pose restPosition and restNormal vertex attributes for zero-swim neural shading.'),
  })
  .describe('Canonical m_<Bone> Mixamo-to-ANNY skeletal retargeting and neural motion rig.');

export const ArkitFaceComponentSchema = z
  .object({
    enabled: z.boolean().default(true).describe('Enable ARKit-52 blendshape / expression rig driver.'),
    blinkRateHz: z.number().min(0).max(2).default(0.22).describe('Natural involuntary blink cadence in Hz.'),
    breathingCoupled: z.boolean().default(true).describe('Couple jaw/nostril dilation to screenplay breathing envelope.'),
  })
  .describe('Facial acting and ARKit-52 blendshape hook component.');

export const NedoClothComponentSchema = z
  .object({
    preset: z.enum(['saari_train', 'black_patti', 'cultist_shroud']).describe('Calibrated cloth garment archetype.'),
    segments: z.tuple([z.number().int().min(2), z.number().int().min(2)]).describe('Welded cloth mesh subdivision [segU, segV].'),
    massKg: z.number().min(0.001).max(20).describe('SI calibrated cloth mass in kilograms.'),
    pinBone: z.string().describe('Canonical bone name anchoring pinned kinematic vertices.'),
    maxWindG: z.number().min(0).max(1.5).default(0.45).describe('Hard SI wind force ceiling in g to prevent wild flutter.'),
  })
  .describe('WebGPU NeDO real-time cloth simulation body with software WebGL2 deterministic fallback.');

export const NedoSoftBodyComponentSchema = z
  .object({
    asset: z.string().optional().describe('Optional deformable mesh asset.'),
    stiffness: z.number().min(0.01).max(1).default(0.45).describe('Volumetric soft-body stiffness [0..1].'),
    damping: z.number().min(0).max(1).default(0.18).describe('Velocity damping factor [0..1].'),
  })
  .describe('Deformable volumetric soft-body simulation component.');

export const NeuralFluidComponentSchema = z
  .object({
    resolution: z.number().int().min(64).max(512).default(256).describe('Simulation grid resolution (auto-clamped to 128 on software WebGL2).'),
    footprintX: z.tuple([z.number(), z.number()]).default([-8, 8]).describe('World-space X simulation bounds [minX, maxX] in meters.'),
    footprintZ: z.tuple([z.number(), z.number()]).default([-16, 16]).describe('World-space Z simulation bounds [minZ, maxZ] in meters.'),
    maxImpulses: z.number().int().min(1).max(32).default(16).describe('Maximum concurrent wave/blood impulses per step.'),
  })
  .describe('Compiled 320-parameter handwired CFL-stable wave and crimson advection fluid solver.');

export const PixelNetOpticsComponentSchema = z
  .object({
    kind: z.enum(['volumetric_eclipse_orb', 'refraction_sphere', 'caustic_lens']).describe('Pixel-Net / volumetric TSL optical shader archetype.'),
    raymarchSteps: z.number().int().min(4).max(32).default(16).describe('3D volumetric raymarching step count.'),
    baseRadiusM: z.number().min(0.1).max(30).default(10.8).describe('Base optical sphere radius in meters.'),
    coronaColor: ColorHexSchema.default('#8ac24c').describe('Scattering corona accent color.'),
  })
  .describe('16-step volumetric raymarching and Pixel-Net MLP optics component.');

export const CrowdBrainComponentSchema = z
  .object({
    agentCount: z.number().int().min(1).max(64).default(10).describe('Number of non-collinear autonomous crowd agents.'),
    mlpParams: z.number().int().default(120).describe('Handwired social-attention MLP parameter count.'),
    startTimeSec: z.number().min(0).default(162.5).describe('Timeline activation timestamp in seconds.'),
    reactiveToStepInside: z.boolean().default(true).describe('Whether agents dynamically turn toward the Step-Inside explorer.'),
  })
  .describe('Handwired social-MLP autonomous crowd controller.');

export const AudioSourceComponentSchema = z
  .object({
    cue: z.string().describe('Named procedural or spatial audio cue key (e.g. "fluorescent_hum", "jl_breath", "footstep_wet", "cloth_snap").'),
    spatial: z.boolean().default(true).describe('Route through 3D HRTF PannerNode.'),
    gain: z.number().min(0).max(2).default(1.0).describe('Base channel gain multiplier.'),
    loop: z.boolean().default(false).describe('Continuous looping emitter.'),
  })
  .describe('3D HRTF positional audio emitter component.');

export const GradeVolumeComponentSchema = z
  .object({
    act: z.union([z.literal(1), z.literal(2), z.literal(3)]).describe('Screenplay act associated with this look profile.'),
    monochrome: z.number().min(0).max(1).describe('Silver-halide desaturation blend [0..1].'),
    mossSplit: z.number().min(0).max(1).describe('Act II oxidized moss-green split-tone weight [0..1].'),
    crimsonBleed: z.number().min(0).max(1).describe('Act III arterial crimson selective isolation weight [0..1].'),
    exposure: z.number().min(0.2).max(3.0).describe('Target exposure multiplier.'),
    vignette: z.number().min(0).max(1).default(0.32).describe('Optical lens vignette falloff.'),
  })
  .describe('Selective filmic color-grading volume.');

export const VolumetricShaftComponentSchema = z
  .object({
    lengthM: z.number().min(0.5).max(30).default(6.2).describe('Shaft cone length in meters.'),
    radiusTopM: z.number().min(0.05).max(10).default(0.35).describe('Top emitter aperture radius in meters.'),
    radiusBottomM: z.number().min(0.1).max(20).default(2.4).describe('Bottom spread radius in meters.'),
    color: ColorHexSchema.default('#d8e2ee').describe('Dust scattering beam tint.'),
    opacity: z.number().min(0).max(1).default(0.18).describe('Peak additive volumetric density.'),
  })
  .describe('Volumetric light shaft cone synchronized with an overhead or clerestory emitter.');

export const ParticlesComponentSchema = z
  .object({
    kind: z.enum(['dust_motes', 'falling_nails', 'water_drops', 'ash']).describe('GPU particle emitter preset.'),
    count: z.number().int().min(1).max(5000).default(240).describe('Active particle count.'),
    bounds: Vec3Schema.default([10, 8, 24]).describe('Emitter bounding box [width, height, depth] in meters.'),
  })
  .describe('Lightweight instanced atmospheric or debris particle emitter.');

export const Splat3DComponentSchema = z
  .object({
    src: z.string().min(1).describe('Asset-root-relative path to a .spz, .sog, .ply, or .splat Gaussian Splat file.'),
    format: z
      .enum(['spz', 'sog', 'ply', 'splat'])
      .default('spz')
      .describe('Gaussian Splat container format (3DGRUT / SuperSplat / Spark compatible).'),
    coordinateSystem: z
      .enum(['y-up', 'z-up'])
      .default('y-up')
      .describe('Source capture coordinate convention; z-up assets are automatically rotated to Three.js Y-up.'),
    maxSplats: z
      .number()
      .int()
      .min(1000)
      .max(10000000)
      .optional()
      .describe('Optional runtime splat count cap for web VRAM budgeting.'),
    opacity: z.number().min(0).max(1).default(1.0).describe('Global splat opacity multiplier [0..1].'),
    tint: ColorHexSchema.optional().describe('Optional sRGB tint color applied to decoded splat albedo.'),
    enableDepthWrite: z
      .boolean()
      .default(false)
      .describe('Write depth buffer for opaque splat shells (default false for clean alpha blending).'),
  })
  .describe('3D Gaussian Splatting component compatible with 3DGRUT, SuperSplat, and Spark assets.');

export const ColliderComponentSchema = z
  .object({
    shape: z
      .enum(['auto', 'box', 'plane', 'sphere', 'capsule'])
      .default('auto')
      .describe('Physical Set collision primitive shape ("auto" fits tightly from mesh bounds).'),
    layer: z
      .enum(['floor', 'architecture', 'furniture', 'prop'])
      .default('prop')
      .describe('Collision layer used by UnifiedCollisionWorld, NeDO cloth, SurfaceSnap, and E_CLIP linter.'),
    size: Vec3Schema.optional().describe('Optional explicit box dimensions [w, h, d] in meters.'),
    radius: z.number().min(0.01).max(20).optional().describe('Optional sphere/capsule radius in meters.'),
    height: z.number().min(0.02).max(30).optional().describe('Optional capsule shaft height in meters.'),
    offset: Vec3Schema.default([0, 0, 0]).describe('Local center offset [x, y, z] in meters.'),
    isTrigger: z.boolean().default(false).describe('Non-blocking trigger volume when true.'),
  })
  .describe('Unified Physical Set collider shared by NeDO cloth, held props, SurfaceSnap, and clipping validator.');

export const RigidBodyComponentSchema = z
  .object({
    motionType: z.enum(['static', 'kinematic', 'dynamic']).default('dynamic').describe('Jolt body motion type.'),
    shape: z.enum(['box', 'sphere', 'capsule', 'plane']).default('box').describe('Rigid body collision primitive.'),
    size: Vec3Schema.default([1, 1, 1]).describe('Box extents [w, h, d] in meters.'),
    radius: z.number().min(0.02).max(50).default(0.5).describe('Sphere/capsule radius in meters.'),
    height: z.number().min(0.05).max(50).default(1.4).describe('Capsule cylindrical shaft height in meters.'),
    massKg: z.number().min(0.01).max(100000).default(15.0).describe('Rigid body mass in kilograms.'),
    friction: z.number().min(0).max(2).default(0.55).describe('Surface friction coefficient [0..2].'),
    restitution: z.number().min(0).max(1).default(0.15).describe('Bounciness coefficient [0..1].'),
    linearDamping: z.number().min(0).max(5).default(0.08).describe('Linear velocity damping.'),
    angularDamping: z.number().min(0).max(5).default(0.12).describe('Angular velocity damping.'),
    gravityFactor: z.number().min(-2).max(4).default(1.0).describe('Gravity scale multiplier.'),
  })
  .describe('JoltPhysics.js rigid-body simulation component.');

export const CharacterControllerComponentSchema = z
  .object({
    radiusM: z.number().min(0.15).max(2.0).default(0.32).describe('Capsule radius in meters.'),
    heightM: z.number().min(0.6).max(3.5).default(1.72).describe('Total standing height in meters.'),
    massKg: z.number().min(20).max(300).default(72).describe('Virtual character mass in kilograms.'),
    maxSlopeDeg: z.number().min(10).max(75).default(48).describe('Maximum walkable slope angle in degrees.'),
    walkSpeedMps: z.number().min(0.5).max(20).default(3.6).describe('Nominal walk speed in m/s.'),
    sprintSpeedMps: z.number().min(1).max(30).default(6.8).describe('Sprint speed in m/s.'),
    jumpSpeedMps: z.number().min(0).max(20).default(5.4).describe('Vertical jump impulse in m/s.'),
  })
  .describe('Jolt CharacterVirtual kinematic/dynamic character controller.');

export const VehicleControllerComponentSchema = z
  .object({
    kind: z.enum(['wheeled', 'motorcycle']).default('wheeled').describe('Jolt vehicle chassis controller type.'),
    chassisSize: Vec3Schema.default([1.85, 0.72, 4.1]).describe('Chassis box dimensions [w, h, d] in meters.'),
    massKg: z.number().min(80).max(20000).default(1180).describe('Vehicle chassis mass in kilograms.'),
    wheelRadiusM: z.number().min(0.15).max(1.5).default(0.36).describe('Wheel radius in meters.'),
    wheelWidthM: z.number().min(0.08).max(0.8).default(0.24).describe('Wheel tire width in meters.'),
    maxTorqueNm: z.number().min(50).max(10000).default(520).describe('Engine peak drive torque in Nm.'),
    maxSteerDeg: z.number().min(5).max(60).default(34).describe('Front axle maximum steer angle in degrees.'),
  })
  .describe('Jolt WheeledVehicleController / MotorcycleController component.');

export const RagdollComponentSchema = z
  .object({
    preset: z.enum(['humanoid_limbs', 'custom']).default('humanoid_limbs').describe('Multi-body humanoid ragdoll layout.'),
    motorDriven: z.boolean().default(true).describe('Use DriveToPoseUsingMotors active ragdoll stabilization.'),
    motorStiffness: z.number().min(0).max(500).default(48).describe('Angular motor frequency/stiffness.'),
    motorDamping: z.number().min(0).max(10).default(1.2).describe('Angular motor damping ratio.'),
    totalMassKg: z.number().min(10).max(250).default(66).describe('Total humanoid ragdoll mass in kg.'),
  })
  .describe('Jolt active/passive skeletal ragdoll component.');

export const PropConstraintComponentSchema = z
  .object({
    kind: z.enum(['hanging_pendulum', 'hinge', 'fixed_socket']).default('hanging_pendulum').describe('Jolt SixDOFConstraint archetype.'),
    attachEntityId: z.string().default('justice_lady').describe('Parent character or fixture entity id.'),
    pinBone: z.string().default('m_LeftHand').describe('Canonical m_<Bone> anchor name.'),
    pivotOffset: Vec3Schema.default([0, -0.06, 0.04]).describe('Local anchor offset from bone world transform.'),
    armLengthM: z.number().min(0.05).max(3.0).default(0.46).describe('Pendulum rod/chain length in meters.'),
    propMassKg: z.number().min(0.05).max(50).default(1.15).describe('Suspended prop mass in kg.'),
    collisionRadiusM: z.number().min(0.03).max(1.0).default(0.11).describe('Prop collision radius against character hulls & throne.'),
    swingDamping: z.number().min(0).max(10).default(1.8).describe('Pendulum angular damping.'),
  })
  .describe('Jolt SixDOFConstraint suspended/held prop constraint (e.g. Justice Lady Taraazoo).');

export const NavMeshComponentSchema = z
  .object({
    boundsMin: Vec3Schema.default([-12, -0.2, -34]).describe('Walkable navigation bounds minimum corner.'),
    boundsMax: Vec3Schema.default([12, 4.0, 34]).describe('Walkable navigation bounds maximum corner.'),
    cellSizeM: z.number().min(0.25).max(8.0).default(1.5).describe('Grid/polygon tessellation step in meters.'),
    agentRadiusM: z.number().min(0.1).max(2.0).default(0.35).describe('Inflated obstacle clearance radius.'),
    autoBuildObstacles: z.boolean().default(true).describe('Carve holes around static furniture/architecture colliders.'),
  })
  .describe('Yuka NavMesh & A* spatial pathfinding surface.');

export const AiAgentComponentSchema = z
  .object({
    role: z.enum(['patrol', 'pursuer', 'evader', 'witness', 'crowd']).default('crowd').describe('High-level AI archetype.'),
    maxSpeedMps: z.number().min(0.1).max(25).default(2.6).describe('Steering maximum linear speed in m/s.'),
    maxForce: z.number().min(0.1).max(100).default(12.0).describe('Maximum steering acceleration force.'),
    behaviors: z
      .array(z.enum(['arrive', 'pursuit', 'evade', 'wander', 'obstacleAvoidance', 'offsetPursuit', 'followPath', 'flocking']))
      .default(['wander', 'obstacleAvoidance'])
      .describe('Active Yuka steering behaviors.'),
    targetEntityId: z.string().optional().describe('Optional target entity id for pursuit/evade/arrive.'),
    patrolWaypoints: z.array(Vec3Schema).default([]).describe('Optional FollowPath world waypoints.'),
  })
  .describe('Yuka Vehicle autonomous steering agent component.');

export const VisionSensorComponentSchema = z
  .object({
    fovDeg: z.number().min(10).max(360).default(110).describe('Horizontal field of view in degrees.'),
    rangeM: z.number().min(0.5).max(200).default(16).describe('Maximum sight distance in meters.'),
    memorySpanSec: z.number().min(0.5).max(60).default(6.0).describe('Yuka MemorySystem retention window in seconds.'),
    eyeHeightM: z.number().min(0.1).max(4).default(1.52).describe('Sensor eye offset height in meters.'),
  })
  .describe('Yuka Vision + MemorySystem line-of-sight perception sensor.');

export const FuzzyBrainComponentSchema = z
  .object({
    profile: z.enum(['sentinel', 'companion', 'cultist_dread']).default('cultist_dread').describe('FuzzyModule + Think goal evaluator profile.'),
    updateHz: z.number().min(1).max(60).default(10).describe('Goal arbitration tick rate in Hz.'),
    initialState: z.string().default('idle').describe('Initial Yuka StateMachine state key.'),
  })
  .describe('Yuka FuzzyModule + Think goal-driven AI brain + StateMachine.');

export const TriggerVolumeComponentSchema = z
  .object({
    shape: z.enum(['box', 'sphere']).default('box').describe('Trigger volume geometry shape.'),
    size: Vec3Schema.default([2.5, 2.5, 2.5]).describe('Trigger box dimensions [w, h, d] in meters.'),
    radius: z.number().min(0.1).max(100).default(2.0).describe('Trigger sphere radius in meters.'),
    onEnterEvent: z.string().default('trigger:enter').describe('EventBus event emitted when actor enters.'),
    onExitEvent: z.string().default('trigger:exit').describe('EventBus event emitted when actor exits.'),
    once: z.boolean().default(false).describe('Fire at most once per run.'),
    targetTag: z.string().default('player').describe('Semantic tag filtered for overlaps (or "*" for any).'),
  })
  .describe('Spatial EventBus trigger volume for gameplay cues and dialogue.');

export const VirtualMeshComponentSchema = z
  .object({
    maxTrisPerCluster: z.number().int().min(16).max(512).default(96).describe('Target triangles per spatial meshlet cluster.'),
    lodErrorPx: z.number().min(0.25).max(32).default(1.8).describe('Screen-space geometric error budget in pixels.'),
    frustumCulling: z.boolean().default(true).describe('Enable per-meshlet sphere frustum culling.'),
    drawBoundsDebug: z.boolean().default(false).describe('Draw color-coded meshlet cluster bounds in lookdev mode.'),
  })
  .describe('Nanite-style virtualized meshlet streaming, culling, and screen-space LOD component.');

export const CrowdInstancedComponentSchema = z
  .object({
    agentCount: z.number().int().min(1).max(512).default(36).describe('GPU-instanced animated crowd silhouette count.'),
    startTimeSec: z.number().min(0).default(148.0).describe('Timeline activation timestamp in seconds.'),
    ringRadiusMinM: z.number().min(1).max(40).default(4.8).describe('Minimum emergence radius around portal/focus.'),
    ringRadiusMaxM: z.number().min(2).max(60).default(13.5).describe('Maximum dispersion radius around portal/focus.'),
    silhouetteHeightM: z.number().min(0.8).max(3.0).default(1.74).describe('Canonical anatomical crowd silhouette height in meters.'),
    fogTint: ColorHexSchema.default('#19211b').describe('Atmospheric misty silhouette tint.'),
    useMotionBricksPhase: z.boolean().default(true).describe('Drive GPU instance strides & sway from MotionBricks gait phase.'),
  })
  .describe('CrowdBricks GPU-instanced animated silhouette crowd with Yuka steering avoidance.');

export const ComponentMapSchema = z
  .object({
    transform: TransformComponentSchema.optional(),
    mesh: MeshComponentSchema.optional(),
    proceduralArchitecture: ProceduralArchitectureComponentSchema.optional(),
    instancedMesh: InstancedMeshComponentSchema.optional(),
    material: MaterialComponentSchema.optional(),
    light: LightComponentSchema.optional(),
    camera: CameraComponentSchema.optional(),
    retargetRig: RetargetRigComponentSchema.optional(),
    arkitFace: ArkitFaceComponentSchema.optional(),
    nedoCloth: NedoClothComponentSchema.optional(),
    nedoSoftBody: NedoSoftBodyComponentSchema.optional(),
    neuralFluid: NeuralFluidComponentSchema.optional(),
    pixelNetOptics: PixelNetOpticsComponentSchema.optional(),
    crowdBrain: CrowdBrainComponentSchema.optional(),
    audioSource: AudioSourceComponentSchema.optional(),
    gradeVolume: GradeVolumeComponentSchema.optional(),
    volumetricShaft: VolumetricShaftComponentSchema.optional(),
    particles: ParticlesComponentSchema.optional(),
    splat3d: Splat3DComponentSchema.optional(),
    collider: ColliderComponentSchema.optional(),
    rigidbody: RigidBodyComponentSchema.optional(),
    characterController: CharacterControllerComponentSchema.optional(),
    vehicleController: VehicleControllerComponentSchema.optional(),
    ragdoll: RagdollComponentSchema.optional(),
    propConstraint: PropConstraintComponentSchema.optional(),
    navMesh: NavMeshComponentSchema.optional(),
    aiAgent: AiAgentComponentSchema.optional(),
    visionSensor: VisionSensorComponentSchema.optional(),
    fuzzyBrain: FuzzyBrainComponentSchema.optional(),
    triggerVolume: TriggerVolumeComponentSchema.optional(),
    virtualMesh: VirtualMeshComponentSchema.optional(),
    crowdInstanced: CrowdInstancedComponentSchema.optional(),
  })
  .describe('Typed map of Tier-1 components attached to an entity.');

export const EntitySchema = z
  .object({
    id: z.string().min(1).describe('Stable unique entity identifier across scenes, timelines, and MCP queries.'),
    name: z.string().min(1).describe('Human-readable display name shown in hierarchy and logs.'),
    tags: z.array(z.string()).default([]).describe('Searchable semantic tags (e.g. ["hero", "actor", "act1"]).'),
    enabled: z.boolean().default(true).describe('Whether entity is active on initial load.'),
    parent: z.string().optional().describe('Optional parent entity id for hierarchical transforms.'),
    prefab: z.string().optional().describe('Optional project-relative *.prefab.json path whose components act as defaults.'),
    components: ComponentMapSchema.default({}).describe('Component overrides merged atop prefab defaults.'),
  })
  .describe('Declarative scene entity definition.');

export const CorridorBoundsSchema = z
  .object({
    minY: z.number().describe('Minimum safe camera/actor Y height in meters.'),
    lowerMaxY: z.number().describe('Maximum Y height under low side-aisle soffits in meters.'),
    atriumMaxY: z.number().describe('Maximum Y height inside central recessed atrium light-well in meters.'),
    atriumHalfX: z.number().describe('Half-width of central atrium clearance in meters.'),
    lowerHalfX: z.number().describe('Half-width of lower corridor clearance in meters.'),
    minZ: z.number().describe('Minimum safe corridor Z coordinate in meters.'),
    maxZ: z.number().describe('Maximum safe corridor Z coordinate in meters.'),
  })
  .describe('Physical interior corridor clearance envelope used by Gate-1 camera safety validation and Step-Inside clamping.');

export const EnvironmentSchema = z
  .object({
    background: ColorHexSchema.default('#060709').describe('Scene clear background color.'),
    fogColor: ColorHexSchema.default('#0d0f12').describe('Exponential/linear atmosphere fog color.'),
    fogNear: z.number().min(0).default(7.5).describe('Linear fog start distance in meters.'),
    fogFar: z.number().min(1).default(56.0).describe('Linear fog full extinction distance in meters.'),
    ambientCap: z.number().min(0).max(2).default(0.18).describe('Maximum ambient fill ceiling so chiaroscuro shadows never wash out.'),
    pmremIntensity: z.number().min(0).max(2).default(0.52).describe('RoomEnvironment PMREM specular reflection intensity.'),
  })
  .describe('Global scene atmosphere, fog, and environment map configuration.');

export const GiConfigSchema = z
  .object({
    bakedMetaPath: z.string().optional().describe('Asset-root-relative path to baked_gi_meta.json.'),
    bakedChannels: z
      .array(z.enum(['lm_tube', 'lm_clerestory']))
      .default(['lm_tube', 'lm_clerestory'])
      .describe('Independent linear 4-bounce baked lightmap & L1 SH channels modulated live in TSL.'),
    probeBoundsMin: Vec3Schema.default([-6.5, 0.0, -34.0]).describe('3D L1 SH probe volume world minimum corner.'),
    probeBoundsMax: Vec3Schema.default([6.5, 16.0, 34.0]).describe('3D L1 SH probe volume world maximum corner.'),
    rc3dEnabled: z.boolean().default(true).describe('Enable dynamic 3D Voxel Radiance Cascades GI for moving emissives.'),
    rc3dBoundsMin: Vec3Schema.default([-12.0, 0.0, -36.0]).describe('Dynamic 3D RC-GI voxel grid minimum corner.'),
    rc3dBoundsMax: Vec3Schema.default([12.0, 16.0, 36.0]).describe('Dynamic 3D RC-GI voxel grid maximum corner.'),
    rc3dBounceGain: z.number().min(0).max(0.95).default(0.42).describe('Dynamic multi-bounce feedback gain.'),
  })
  .describe('Hybrid baked 4-bounce GI + dynamic 3D Voxel Radiance Cascades GI configuration.');

export const SceneSchema = z
  .object({
    schemaVersion: z.literal(1).describe('Scene schema version (currently 1).'),
    id: z.string().min(1).describe('Unique scene identifier.'),
    name: z.string().min(1).describe('Human-readable scene name.'),
    corridorBounds: CorridorBoundsSchema.optional(),
    environment: EnvironmentSchema.default({
      background: '#060709',
      fogColor: '#0d0f12',
      fogNear: 7.5,
      fogFar: 56.0,
      ambientCap: 0.18,
      pmremIntensity: 0.52,
    }),
    gi: GiConfigSchema.default({
      bakedChannels: ['lm_tube', 'lm_clerestory'],
      probeBoundsMin: [-6.5, 0.0, -34.0],
      probeBoundsMax: [6.5, 16.0, 34.0],
      rc3dEnabled: true,
      rc3dBoundsMin: [-12.0, 0.0, -36.0],
      rc3dBoundsMax: [12.0, 16.0, 36.0],
      rc3dBounceGain: 0.42,
    }),
    entities: z.array(EntitySchema).describe('Ordered list of declarative scene entities.'),
  })
  .describe('Declarative Narah Studio Engine scene document (*.scene.json).');

export type ComponentMap = z.infer<typeof ComponentMapSchema>;
export type ComponentKey = keyof ComponentMap;
export type EntityRecord = z.infer<typeof EntitySchema>;
export type CorridorBounds = z.infer<typeof CorridorBoundsSchema>;
export type EnvironmentConfig = z.infer<typeof EnvironmentSchema>;
export type GiConfig = z.infer<typeof GiConfigSchema>;
export type SceneDocument = z.infer<typeof SceneSchema>;

export function validateScene(data: unknown): SceneDocument {
  return SceneSchema.parse(data);
}
