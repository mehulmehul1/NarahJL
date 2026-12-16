import type { FilmAnimKey } from '../assets';
import type { CultistStyleId } from '../neural/neuralMotion';

export type AppMode = 'film' | 'gym' | 'zoo' | 'museum';
export type StudioSpace = Exclude<AppMode, 'film'>;
export type StudioLightPreset = 'studio' | 'act1' | 'act2' | 'act3';
export type GymActorId = 'justiceLady' | 'cultistGaunt' | 'cultistSprinter' | 'cultistWeird';
export type SurfaceInspectorMode = 'final' | 'gi' | 'normals';
export type RcEmitterMode = 'crimson' | 'moss' | 'dual';
export type NtcChannelMode = 'lit' | 'albedo' | 'normal' | 'roughness' | 'height';

export interface StudioStationSpec {
  id: string;
  code: string;
  space: StudioSpace;
  title: string;
  subtitle: string;
  anchor: readonly [number, number, number];
  plaquePos: readonly [number, number, number];
  plaqueRotY: number;
  cameraPos: readonly [number, number, number];
  cameraTarget: readonly [number, number, number];
  specs: readonly string[];
  description: string;
}

export interface GymControlState {
  actorId: GymActorId;
  clipKey: FilmAnimKey;
  clipPlaying: boolean;
  clipTime: number;
  clipDuration: number;
  clipSpeed: number;
  styleId: CultistStyleId;
  showSkeleton: boolean;
  clothWindG: number;
  clothWireframe: boolean;
  pattiRipped: boolean;
  showClearanceBounds: boolean;
  sandboxVehicleThrottle: number;
  sandboxVehicleSteer: number;
  sandboxShowMeshletBounds: boolean;
  sandboxStats: string;
}

export interface ZooControlState {
  turntableSpin: boolean;
  neuralPbrEnabled: boolean;
  inspectorMode: SurfaceInspectorMode;
  eclipseMorph: number;
}

export interface MuseumControlState {
  tubeGiGain: number;
  clerestoryGiGain: number;
  showShProbes: boolean;
  rcEmitterMode: RcEmitterMode;
  rcBounceGain: number;
  rcRawOnly: boolean;
  ntcMorph: number;
  ntcChannel: NtcChannelMode;
  fluidFlood: number;
  eclipseDensity: number;
  crowdAttractOrbit: boolean;
}

export interface StudioHudState {
  lightPreset: StudioLightPreset;
  activeStationId: string;
  hoveredStationId: string | null;
  clothBackend: 'WebGPU NeDO' | 'Calibrated WebGL2';
  gym: GymControlState;
  zoo: ZooControlState;
  museum: MuseumControlState;
}

/** Canonical NarahJL spatial constants verified by Gate 1 (1,801-frame corridor safety audit). */
export const NARAH_METRICS = {
  actorHeightM: 1.70,
  throneDaisHeightM: 0.48,
  throneBackHeightM: 1.65,
  walkwayWidthM: 2.60,
  safeCorridorHalfWidthM: 3.80,
  sideAisleSoffitY: 5.80,
  atriumCeilingY: 15.50,
  tubeHangHeightM: 5.15,
  saariTrainLengthM: 4.72,
} as const;

export const STUDIO_OVERVIEW_CAMERAS: Record<
  StudioSpace,
  { pos: readonly [number, number, number]; target: readonly [number, number, number] }
> = {
  gym: { pos: [0.0, 5.2, 13.8], target: [0.0, 1.25, -2.0] },
  zoo: { pos: [0.0, 4.5, 14.5], target: [0.0, 1.05, 0.8] },
  museum: { pos: [0.0, 5.0, 14.8], target: [0.0, 1.35, -1.2] },
};

export const STUDIO_STATIONS: readonly StudioStationSpec[] = [
  // =========================================================================
  // THE GYM — Animation, Cloth Physics & Spatial Scale Metrics
  // =========================================================================
  {
    id: 'G1',
    code: 'G1',
    space: 'gym',
    title: 'Mixamo to ANNY Mocap Rig',
    subtitle: '7 Real FBX Clips + 8-8-8 Neural Style MLP',
    anchor: [-5.6, 0, -0.4],
    plaquePos: [-7.25, 0, 1.55],
    plaqueRotY: 0.32,
    cameraPos: [-5.9, 1.9, 4.9],
    cameraTarget: [-6.15, 1.05, -0.1],
    specs: [
      'Skeleton: Canonical m_<Bone> Bind-Pose Rest Map',
      'Mocap: 7 FBX Clips (Seated, Stand, Death, Crawl, Walk, Sprint, Smash)',
      'Style MLP: 144 params (6 personality latent vectors)',
      'Zero Swim: Bind-pose restPosition + restNormal attributes',
    ],
    description:
      'Live retargeting workbench for verifying quaternion bone transfers, root-motion pacing, neural style residuals, and cervical jhatka impacts.',
  },
  {
    id: 'G2',
    code: 'G2',
    space: 'gym',
    title: 'NeDO Cloth & Grip Stress Rig',
    subtitle: '4.72m Saari Train · 36x10 Folded Patti · Hammer Grip',
    anchor: [0.0, 0, -0.4],
    plaquePos: [-1.78, 0, 1.65],
    plaqueRotY: 0.24,
    cameraPos: [0.6, 1.85, 5.1],
    cameraTarget: [-0.35, 1.05, -0.35],
    specs: [
      'Saari Train: 14x28 welded mesh (1.32 kg SI calibrated)',
      'Black Patti: 36x10 folded cotton + free rear knot tails (14.5 g)',
      'Wind Envelope: 0.00g indoor calm to 0.45g shockwave cap',
      'Hammer Grip: Rigid anatomical RightHand palm mount',
    ],
    description:
      'Isolated physical stress rig for testing wind drag, shockwave bursts, Shot 09 patti-rip detach impulses, and rigid weapon alignment.',
  },
  {
    id: 'G3',
    code: 'G3',
    space: 'gym',
    title: 'Spatial Scale & Corridor Metrics',
    subtitle: '1:1 Brutalist Chamber Clearances (Gate 1 Audit)',
    anchor: [5.6, 0, -0.4],
    plaquePos: [7.45, 0, 1.55],
    plaqueRotY: -0.32,
    cameraPos: [5.9, 2.45, 6.4],
    cameraTarget: [6.0, 1.85, -0.4],
    specs: [
      'ANNY Human Reference: 1.70 m standing · 1.48 m seated eye-line',
      'Throne Dais: 0.48 m plinth · 1.65 m monolith backrest',
      'Walkway & Safe Lane: 2.60 m fissure · +/-3.80 m camera corridor',
      'Overhead Clearances: 5.80 m side soffit · 15.5 m atrium roof',
    ],
    description:
      'Physical 1-meter architectural gauge wall enshrining the exact spatial clearances verified across all 1,801 camera frames.',
  },
  {
    id: 'G4',
    code: 'G4',
    space: 'gym',
    title: 'Jolt Physics & Yuka AI Sandbox',
    subtitle: 'CharacterVirtual · Vehicle · Ragdoll · NavMesh · Meshlets · Crowd',
    anchor: [0.0, 0, -6.4],
    plaquePos: [-6.1, 0, -4.4],
    plaqueRotY: 0.36,
    cameraPos: [0.0, 4.2, 2.2],
    cameraTarget: [0.0, 0.9, -6.6],
    specs: [
      'Jolt WASM: Zero-leak CharacterVirtual, 4-wheel Vehicle, Ragdoll & SixDOF',
      'Yuka AI: 4 autonomous Steering + Vision agents on carved NavMesh',
      'VirtualMesh: Spatial triangle meshlets + frustum cull + LOD1 proxy',
      'CrowdBricks: 12-agent GPU-instanced patrol ring in 4 draw calls',
    ],
    description:
      'Live interactive gameplay sandbox verifying Jolt rigid bodies, vehicle suspension, active ragdolls, Yuka AI navigation/vision, virtualized meshlets, and instanced crowds.',
  },

  // =========================================================================
  // THE ZOO — Characters, Hero Props, Macro Nails & Material Calibration
  // =========================================================================
  {
    id: 'Z1',
    code: 'Z1',
    space: 'zoo',
    title: 'Characters, Props & Forged Nails',
    subtitle: '4 ANNY Actors · 5 Sculpted GLBs · 4x Macro Nail Plinth',
    anchor: [-0.8, 0, -2.0],
    plaquePos: [-6.4, 0, 0.35],
    plaqueRotY: 0.34,
    cameraPos: [-1.2, 2.1, 5.2],
    cameraTarget: [-1.2, 1.05, -2.0],
    specs: [
      'Actors: Justice Lady (88-nail crown + Taraazoo) & 3 Cultist Archetypes',
      'Hero GLBs: Pillar, Monolith Throne, Mask, Hammer, Pauldron',
      'Forged Nails: Straight, Bent & Twisted 8-sided rose-head spikes (4x)',
      'Pivots: Bottom-center grounded flush at y = 0.00 m',
    ],
    description:
      'Side-by-side scale and silhouette lineup of every sculpted character, prop, and close-up hero detail active in the film.',
  },
  {
    id: 'Z2',
    code: 'Z2',
    space: 'zoo',
    title: 'PBR & NTC Material Shader Balls',
    subtitle: '10 Production Shaders + Macbeth Chrome & 18% Gray',
    anchor: [0.0, 0, 3.2],
    plaquePos: [-5.1, 0, 3.6],
    plaqueRotY: 0.36,
    cameraPos: [-0.4, 2.45, 9.2],
    cameraTarget: [-0.4, 0.95, 3.1],
    specs: [
      'NTC Decoded: Wall Concrete, Throne Stone, Walkway, Floor Grit, Charcoal',
      'Physical TSL: Forged Rusted Iron, Saari, Folded Patti, Wood, Wet Tears',
      'Normal Pipeline: 3-channel tangent-to-view normals + micro height bump',
      'Live A/B: Toggle NTC vs Classic PBR, Raw GI, Normals & Eclipse Morph',
    ],
    description:
      'Calibrated material showcase spheres allowing instant roughness, metalness, clearcoat, sheen, and NTC compression inspection.',
  },
  {
    id: 'Z3',
    code: 'Z3',
    space: 'zoo',
    title: 'Act I / II / III Lookdev Lighting',
    subtitle: '4 Physical Light Rigs & Roughness Ramp Calibration',
    anchor: [5.6, 0, 1.2],
    plaquePos: [5.95, 0, 3.25],
    plaqueRotY: -0.34,
    cameraPos: [5.2, 2.05, 6.0],
    cameraTarget: [5.6, 1.05, 1.2],
    specs: [
      'Studio Calibrated: Neutral 3-point softbox + RoomEnvironment PMREM',
      'Act I Chamber: Warm sodium tube + cold cyan clerestory + rust bounce',
      'Act II Eclipse: Oxidized moss-green rim & volumetric ambient wrap',
      'Act III Crimson: Arterial blood pool uplight & silver-halide contrast',
    ],
    description:
      'Chrome mirror sphere, 18% matte gray ball, and 5-step roughness ramp for verifying specular roll-off across every film act.',
  },

  // =========================================================================
  // THE MUSEUM — Interactive Rendering & AI Systems Exhibits
  // =========================================================================
  {
    id: 'M1',
    code: 'M1',
    space: 'museum',
    title: '4-Bounce Lightmaps & L1 SH Probes',
    subtitle: 'C++17 BVH Path-Traced GI (362M Rays · Dual Emitters)',
    anchor: [-6.8, 0, -0.8],
    plaquePos: [-7.4, 0, 1.75],
    plaqueRotY: 0.28,
    cameraPos: [-6.4, 2.25, 4.9],
    cameraTarget: [-6.95, 1.25, -0.5],
    specs: [
      'Channel A: Crooked warm-sodium tube (1024px HDR + 32x20x64 L1 SH)',
      'Channel B: 20 cold slate-cyan clerestory slits (independent dim)',
      'Path Tracer: 4 bounces, 10,172 tris, 6 px chart gutter',
      'Interactive: Independently dim Tube vs Clerestory GI & toggle SH grid',
    ],
    description:
      'Architectural diorama paired with a live 75-probe L1 Spherical Harmonics lattice sampling the real baked chamber volume.',
  },
  {
    id: 'M2',
    code: 'M2',
    space: 'museum',
    title: '3D Voxel Radiance Cascades GI',
    subtitle: 'Dynamic Multi-Bounce Emissive Sandbox (48x32x96)',
    anchor: [-3.4, 0, -2.0],
    plaquePos: [-4.45, 0, 0.75],
    plaqueRotY: 0.22,
    cameraPos: [-3.3, 2.05, 4.2],
    cameraTarget: [-3.65, 1.15, -1.6],
    specs: [
      'Voxel Grid: 48x32x96 packed 2D atlas with 3 octahedral cascades',
      'Dynamic Emitters: Arterial Crimson Blood Pool & Moss Eclipse Orb',
      'Bounce Gain: Multi-bounce feedback loop (0.00 to 0.85)',
      'Interactive: Switch emitters and inspect upward GI wrap live',
    ],
    description:
      'Live volumetric lighting sandbox demonstrating real-time dynamic colored bounce on sculpted geometry without pre-baking.',
  },
  {
    id: 'M3',
    code: 'M3',
    space: 'museum',
    title: 'NTC Compression & Live (W, b) Morph',
    subtitle: '316.7 KB Neural Latent Atlas (27.75 dB Mean PSNR)',
    anchor: [0.0, 0, -2.5],
    plaquePos: [-1.45, 0, 0.25],
    plaqueRotY: 0.22,
    cameraPos: [0.25, 1.95, 3.7],
    cameraTarget: [-0.35, 1.15, -2.1],
    specs: [
      'Footprint: 5 hero PBR materials in 316.7 KB (10 compact latent PNGs)',
      'Live Morph: Continuous TSL MLP weight interpolation into Act II Void',
      'Crevice Gating: Pores & fissures morph ahead of raised concrete',
      'Interactive: Scrub Eclipse Morph (0-100%) & inspect PBR channels',
    ],
    description:
      'Side-by-side neural texture decoder pedestal proving real-time latent decompression and weight-space surface transformation.',
  },
  {
    id: 'M4',
    code: 'M4',
    space: 'museum',
    title: '128x128 Handwired Neural Fluid',
    subtitle: '320-Param CFL-Stable Wave & Crimson Advection Basin',
    anchor: [3.4, 0, -2.0],
    plaquePos: [4.65, 0, 0.65],
    plaqueRotY: -0.26,
    cameraPos: [3.2, 2.75, 3.3],
    cameraTarget: [3.65, 0.95, -1.65],
    specs: [
      'Stencil: 320 compiled handwired parameters (zero training drift)',
      'Channels: Wave height, velocity, arterial blood density & wetness',
      'Interaction: Click directly on the 3D basin water to spawn ripples',
      'Triggers: Water drop, arterial blood pulse, flood depth & clear',
    ],
    description:
      'Elevated tactile simulation tank executing the exact live wave and blood advection solver that drives the corridor mirror floor.',
  },
  {
    id: 'M5',
    code: 'M5',
    space: 'museum',
    title: 'Volumetric Eclipse & Confused Crowd',
    subtitle: '16-Step 3D Raymarch Orb · 120-Param Social MLP Arena',
    anchor: [6.8, 0, -0.8],
    plaquePos: [7.4, 0, 1.75],
    plaqueRotY: -0.28,
    cameraPos: [6.4, 2.45, 4.9],
    cameraTarget: [6.95, 1.45, -0.5],
    specs: [
      'Cosmic Eclipse: 16-step volumetric TSL raymarch + corona scattering',
      'Confused Crowd: 10 non-collinear agents driven by 120-param MLP',
      'Gaze Logic: Corpse, own hammer, nearest cultist & live attractor',
      'Interactive: Tune corona density and toggle live attractor orbit',
    ],
    description:
      'Dual finale exhibit pairing the planetary Act II volumetric eclipse shader with a live tabletop crowd-behavior arena.',
  },
];

export const FILM_ANIM_LABELS: Record<FilmAnimKey, string> = {
  seated_idle: 'Seated Idle',
  stand_up: 'Stand Up',
  death_collapse: 'Death Collapse',
  crawl: 'Predatory Crawl',
  creepy_walk: 'Creepy Walk',
  sprint: 'Coiled Sprint',
  hammer_smash: 'Hammer Smash',
};

export const GYM_ACTOR_LABELS: Record<GymActorId, string> = {
  justiceLady: 'Justice Lady',
  cultistGaunt: 'Gaunt Cultist',
  cultistSprinter: 'Sprinter',
  cultistWeird: 'Weird One',
};

export const STUDIO_LIGHT_LABELS: Record<StudioLightPreset, string> = {
  studio: 'Studio Neutral',
  act1: 'Act I Sodium',
  act2: 'Act II Eclipse',
  act3: 'Act III Crimson',
};

export function parseModeFromSearch(search: string): AppMode {
  const params = new URLSearchParams(search);
  const raw = (params.get('mode') ?? '').trim().toLowerCase();
  if (raw === 'gym' || raw === 'zoo' || raw === 'museum' || raw === 'film') {
    return raw;
  }
  return 'film';
}

export function getStationsForSpace(space: StudioSpace): StudioStationSpec[] {
  return STUDIO_STATIONS.filter((s) => s.space === space);
}

export function getStationById(id: string): StudioStationSpec | undefined {
  return STUDIO_STATIONS.find((s) => s.id === id);
}

export function createInitialStudioHudState(): StudioHudState {
  return {
    lightPreset: 'studio',
    activeStationId: 'G1',
    hoveredStationId: null,
    clothBackend: 'Calibrated WebGL2',
    gym: {
      actorId: 'justiceLady',
      clipKey: 'seated_idle',
      clipPlaying: true,
      clipTime: 0,
      clipDuration: 4.0,
      clipSpeed: 1.0,
      styleId: 'weird',
      showSkeleton: false,
      clothWindG: 0.14,
      clothWireframe: false,
      pattiRipped: false,
      showClearanceBounds: true,
      sandboxVehicleThrottle: 0,
      sandboxVehicleSteer: 0,
      sandboxShowMeshletBounds: true,
      sandboxStats: 'Initializing Jolt WASM & Yuka AI...',
    },
    zoo: {
      turntableSpin: true,
      neuralPbrEnabled: true,
      inspectorMode: 'final',
      eclipseMorph: 0.0,
    },
    museum: {
      tubeGiGain: 1.0,
      clerestoryGiGain: 1.0,
      showShProbes: true,
      rcEmitterMode: 'crimson',
      rcBounceGain: 0.42,
      rcRawOnly: false,
      ntcMorph: 0.35,
      ntcChannel: 'lit',
      fluidFlood: 0.62,
      eclipseDensity: 1.0,
      crowdAttractOrbit: true,
    },
  };
}
