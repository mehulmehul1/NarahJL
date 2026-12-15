import * as THREE from 'three/webgpu';
import type { JusticeLadyState } from '../timeline';

/**
 * ============================================================================
 * ZERO-OVERHEAD 52-ARKIT FACIAL MOCAP DROP-IN HOOK (`facialRig.ts`)
 * ============================================================================
 * Synthetic Gaussian sine-wave vertex wobbling has been removed so Justice Lady's
 * face stays rock-solid with zero rubbery distortion today, while providing a clean
 * drop-in `morphTargetInfluences` playback hook ready for real 52-ARKit JSON tracks
 * recorded from facial mocap tomorrow!
 */

export interface FacialExpressionState {
  breathFlare: number;
  lipShiver: number;
  unfinishedSmile: number;
  jawOpen: number;
  eyeSquint: number;
}

export interface ArkitMorphFrame {
  /** Timestamp in seconds relative to clip start. */
  time: number;
  /** Map of standard Apple ARKit 52 blendshape names -> weight in [0, 1]. */
  weights: Record<string, number>;
}

export interface ArkitMorphTrack {
  readonly fps: number;
  readonly frames: readonly ArkitMorphFrame[];
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const u = clamp01((x - edge0) / (edge1 - edge0 || 1e-6));
  return u * u * (3 - 2 * u);
}

/**
 * Deterministic screenplay emotion curve evaluator (pure metadata / ARKit fallback cue).
 * Does NOT apply synthetic rubber vertex displacement onto `justice_lady.glb`.
 */
export function evaluateJusticeLadyFacialState(
  t: number,
  jlState: Pick<
    JusticeLadyState,
    'dead' | 'breathPhase' | 'lipTremble' | 'screamIntensity' | 'pattiDetached'
  >,
  hyperventilation: number,
): FacialExpressionState {
  if (jlState.dead) {
    return {
      breathFlare: 0,
      lipShiver: 0,
      unfinishedSmile: 0,
      jawOpen: 0.16,
      eyeSquint: 0,
    };
  }

  const breathFlare = clamp01(
    jlState.breathPhase * 0.55 + hyperventilation * 0.65 + jlState.screamIntensity * 0.35,
  );
  const macroWindow = smoothstep(16.0, 18.5, t) * (1.0 - smoothstep(32.5, 34.0, t));
  const lipShiver = clamp01(
    jlState.lipTremble * 0.85 + macroWindow * 0.25 + hyperventilation * 0.4 + jlState.screamIntensity * 0.55,
  );
  const smileRise = smoothstep(21.8, 24.0, t);
  const smileCollapse = 1.0 - smoothstep(27.2, 28.4, t);
  const unfinishedSmile = clamp01(smileRise * smileCollapse);

  const screamWindow = smoothstep(136.3, 137.4, t) * (1.0 - smoothstep(149.4, 150.6, t));
  const pattiShockBoost = jlState.pattiDetached ? smoothstep(139.15, 139.65, t) : 0.0;
  const jawOpen = clamp01(
    Math.max(
      hyperventilation * 0.18,
      (jlState.screamIntensity * 0.72 + screamWindow * 0.22 + pattiShockBoost * 0.28) * screamWindow,
    ),
  );

  const unveiledTension = jlState.pattiDetached
    ? smoothstep(139.18, 139.8, t) * (1.0 - smoothstep(151.8, 153.0, t))
    : 0.0;
  const eyeSquint = clamp01(unveiledTension * 0.88 + hyperventilation * 0.38);

  return {
    breathFlare,
    lipShiver,
    unfinishedSmile,
    jawOpen,
    eyeSquint,
  };
}

/**
 * Clean zero-overhead drop-in playback hook for real 52-ARKit `morphTargetInfluences` tracks.
 * When a real ARKit JSON track is provided and the mesh exposes matching `morphTargetDictionary`
 * entries, linearly interpolates & writes blendshape weights directly without per-frame GC.
 */
export function applyArkitMorphFrame(
  mesh: Pick<THREE.Mesh, 'morphTargetDictionary' | 'morphTargetInfluences'> | null | undefined,
  track: ArkitMorphTrack | null | undefined,
  clipTime: number,
): boolean {
  if (!mesh || !track || track.frames.length === 0) return false;
  const dict = mesh.morphTargetDictionary;
  const infl = mesh.morphTargetInfluences;
  if (!dict || !infl) return false;

  const frames = track.frames;
  let i1 = 0;
  while (i1 < frames.length - 1 && frames[i1].time < clipTime) {
    i1++;
  }
  const i0 = Math.max(0, i1 - 1);
  const f0 = frames[i0];
  const f1 = frames[i1];
  const span = Math.max(1e-5, f1.time - f0.time);
  const alpha = i0 === i1 ? 0 : clamp01((clipTime - f0.time) / span);

  for (const name of Object.keys(dict)) {
    const idx = dict[name];
    const w0 = f0.weights[name] ?? 0;
    const w1 = f1.weights[name] ?? w0;
    infl[idx] = w0 + (w1 - w0) * alpha;
  }
  return true;
}

/** Complete canonical Apple ARKit 52 facial blendshape registry. */
export const ARKIT_52_BLENDSHAPES = [
  'browDownLeft', 'browDownRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight',
  'cheekPuff', 'cheekSquintLeft', 'cheekSquintRight',
  'eyeBlinkLeft', 'eyeBlinkRight', 'eyeLookDownLeft', 'eyeLookDownRight',
  'eyeLookInLeft', 'eyeLookInRight', 'eyeLookOutLeft', 'eyeLookOutRight',
  'eyeLookUpLeft', 'eyeLookUpRight', 'eyeSquintLeft', 'eyeSquintRight',
  'eyeWideLeft', 'eyeWideRight',
  'jawForward', 'jawLeft', 'jawOpen', 'jawRight',
  'mouthClose', 'mouthDimpleLeft', 'mouthDimpleRight', 'mouthFrownLeft', 'mouthFrownRight',
  'mouthFunnel', 'mouthLeft', 'mouthLowerDownLeft', 'mouthLowerDownRight',
  'mouthPressLeft', 'mouthPressRight', 'mouthPucker', 'mouthRight',
  'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper',
  'mouthSmileLeft', 'mouthSmileRight', 'mouthStretchLeft', 'mouthStretchRight',
  'mouthUpperUpLeft', 'mouthUpperUpRight',
  'noseSneerLeft', 'noseSneerRight', 'tongueOut',
] as const;

export type ArkitBlendshapeName = (typeof ARKIT_52_BLENDSHAPES)[number];

export const ARKIT_FACIAL_PRESETS: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  neutral: {},
  shot02_unfinished_smile: {
    mouthSmileLeft: 0.44,
    mouthSmileRight: 0.38,
    mouthPressLeft: 0.22,
    mouthPressRight: 0.24,
    mouthDimpleLeft: 0.28,
    mouthDimpleRight: 0.25,
    browInnerUp: 0.42,
    eyeSquintLeft: 0.24,
    eyeSquintRight: 0.24,
    cheekSquintLeft: 0.18,
    cheekSquintRight: 0.18,
  },
  shot02_fear: {
    browInnerUp: 0.78,
    browOuterUpLeft: 0.35,
    browOuterUpRight: 0.35,
    eyeWideLeft: 0.68,
    eyeWideRight: 0.68,
    jawOpen: 0.26,
    mouthStretchLeft: 0.54,
    mouthStretchRight: 0.54,
    mouthLowerDownLeft: 0.38,
    mouthLowerDownRight: 0.38,
    noseSneerLeft: 0.22,
    noseSneerRight: 0.22,
  },
  shot09_38hz_scream: {
    jawOpen: 0.92,
    mouthFunnel: 0.46,
    mouthUpperUpLeft: 0.68,
    mouthUpperUpRight: 0.68,
    mouthLowerDownLeft: 0.78,
    mouthLowerDownRight: 0.78,
    mouthStretchLeft: 0.72,
    mouthStretchRight: 0.72,
    browDownLeft: 0.62,
    browDownRight: 0.62,
    browInnerUp: 0.55,
    eyeSquintLeft: 0.85,
    eyeSquintRight: 0.85,
    noseSneerLeft: 0.64,
    noseSneerRight: 0.64,
  },
};

/**
 * Apply explicit ARKit-52 blendshape weights directly to every skinned mesh under `root`
 * that exposes matching `morphTargetDictionary` entries. Returns count of applied targets.
 */
export function applyArkitWeightsToRoot(
  root: THREE.Object3D | null | undefined,
  weights: Record<string, number>,
): { appliedTargets: number; availableMorphs: string[] } {
  if (!root) return { appliedTargets: 0, availableMorphs: [] };
  let appliedTargets = 0;
  const available = new Set<string>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return;
    for (const [name, idx] of Object.entries(mesh.morphTargetDictionary)) {
      available.add(name);
      if (name in weights) {
        mesh.morphTargetInfluences[idx] = clamp01(weights[name]);
        appliedTargets++;
      }
    }
  });
  return { appliedTargets, availableMorphs: Array.from(available) };
}

