import * as THREE from 'three/webgpu';
import type { MotionBrickRecord, MotionBrickTrack } from '../schema/timeline.schema';

/**
 * ============================================================================
 * COMPOSABLE `MotionBricks` RUNTIME & POSE INERTIALIZER (`MotionBricksSystem.ts`)
 * ============================================================================
 * Implements NVlabs MotionBricks-style multi-body-part timeline composition
 * directly inside NARAH STUDIO ENGINE:
 *   - 5 disjoint/composable canonical `m_<Bone>` masks (`full`, `lowerBody`,
 *     `torsoHead`, `leftArm`, `rightArm`)
 *   - Smootherstep `easeIn` / `easeOut` envelope weighting
 *   - Zero-pop `PoseInertializer` angular/positional decay across discontinuous
 *     transitions while preserving 100% deterministic timeline scrubbing!
 *   - Supports `.fbx` / `.bvh` / `.glb` `AnimationClip` sources AND procedural
 *     acting pose presets (`point_eclipse`, `hold_taraazoo`, `two_finger_pinch`,
 *     `hammer_gesture`, `awe_freeze`, `coupled_breath_jhatka`).
 */

const LEFT_HAND_FINGERS = [
  'm_LeftHandThumb1', 'm_LeftHandThumb2', 'm_LeftHandThumb3',
  'm_LeftHandIndex1', 'm_LeftHandIndex2', 'm_LeftHandIndex3',
  'm_LeftHandMiddle1', 'm_LeftHandMiddle2', 'm_LeftHandMiddle3',
  'm_LeftHandRing1', 'm_LeftHandRing2', 'm_LeftHandRing3',
  'm_LeftHandPinky1', 'm_LeftHandPinky2', 'm_LeftHandPinky3',
] as const;

const RIGHT_HAND_FINGERS = [
  'm_RightHandThumb1', 'm_RightHandThumb2', 'm_RightHandThumb3',
  'm_RightHandIndex1', 'm_RightHandIndex2', 'm_RightHandIndex3',
  'm_RightHandMiddle1', 'm_RightHandMiddle2', 'm_RightHandMiddle3',
  'm_RightHandRing1', 'm_RightHandRing2', 'm_RightHandRing3',
  'm_RightHandPinky1', 'm_RightHandPinky2', 'm_RightHandPinky3',
] as const;

const LOWER_BODY_BONES = [
  'm_Hips',
  'm_LeftUpLeg',
  'm_LeftLeg',
  'm_LeftFoot',
  'm_LeftToeBase',
  'm_RightUpLeg',
  'm_RightLeg',
  'm_RightFoot',
  'm_RightToeBase',
] as const;

const TORSO_HEAD_BONES = [
  'm_Spine',
  'm_Spine1',
  'm_Spine2',
  'm_Neck',
  'm_Head',
] as const;

const LEFT_ARM_BONES = [
  'm_LeftShoulder',
  'm_LeftArm',
  'm_LeftForeArm',
  'm_LeftHand',
  ...LEFT_HAND_FINGERS,
] as const;

const RIGHT_ARM_BONES = [
  'm_RightShoulder',
  'm_RightArm',
  'm_RightForeArm',
  'm_RightHand',
  ...RIGHT_HAND_FINGERS,
] as const;

export const BODY_PART_MASKS: Readonly<Record<MotionBrickTrack, ReadonlySet<string>>> = {
  full: new Set<string>([
    ...LOWER_BODY_BONES,
    ...TORSO_HEAD_BONES,
    ...LEFT_ARM_BONES,
    ...RIGHT_ARM_BONES,
  ]),
  lowerBody: new Set<string>(LOWER_BODY_BONES),
  torsoHead: new Set<string>(TORSO_HEAD_BONES),
  leftArm: new Set<string>(LEFT_ARM_BONES),
  rightArm: new Set<string>(RIGHT_ARM_BONES),
};

export const BUILTIN_MOTION_PRESETS = new Set<string>([
  'point_eclipse',
  'hold_taraazoo',
  'two_finger_pinch',
  'hammer_gesture',
  'awe_freeze',
  'coupled_breath_jhatka',
]);

/** Normalize any raw or canonical bone key (`LeftArm` or `m_LeftArm`) to `m_<Bone>`. */
export function normalizeBrickBoneKey(boneKey: string): string {
  return boneKey.startsWith('m_') ? boneKey : `m_${boneKey}`;
}

/** Check whether a bone (either `m_LeftArm` or `LeftArm`) is included in a track mask. */
export function isBoneInTrackMask(track: MotionBrickTrack, boneKey: string): boolean {
  if (track === 'full') return true;
  return BODY_PART_MASKS[track].has(normalizeBrickBoneKey(boneKey));
}

/** C2-continuous Perlin smootherstep: 6u^5 - 15u^4 + 10u^3. */
export function smootherstep01(x: number): number {
  const u = x <= 0 ? 0 : x >= 1 ? 1 : x;
  return u * u * u * (u * (u * 6 - 15) + 10);
}

/**
 * Evaluate the smooth composite weight in [0..1] for a MotionBrick at film time `t`.
 * Returns 0 outside `[startT, endT]` or when `enabled === false`.
 */
export function computeBrickEnvelopeWeight(brick: MotionBrickRecord, t: number): number {
  if (brick.enabled === false) return 0;
  if (t < brick.startT || t > brick.endT) return 0;
  const dur = Math.max(1e-4, brick.endT - brick.startT);
  const localT = t - brick.startT;
  const remainT = brick.endT - t;

  const effIn = Math.min(brick.easeIn, dur * 0.5);
  const effOut = Math.min(brick.easeOut, dur * 0.5);

  const wIn = effIn > 1e-4 ? smootherstep01(localT / effIn) : 1;
  const wOut = effOut > 1e-4 ? smootherstep01(remainT / effOut) : 1;
  const baseW = Math.max(0, Math.min(1, brick.weight));
  return baseW * wIn * wOut;
}

// ============================================================================
// ZERO-POP POSE INERTIALIZER (Exponentially Damped Angular Offset Decay)
// ============================================================================

const _inertIdentity = new THREE.Quaternion();
const _inertInv = new THREE.Quaternion();

export class PoseInertializer {
  private readonly prevQuats = new Map<string, THREE.Quaternion>();
  private readonly offsets = new Map<string, THREE.Quaternion>();
  private lastTime = Number.NaN;
  private readonly halfLifeSec: number;

  constructor(halfLifeSec = 0.085) {
    this.halfLifeSec = Math.max(0.015, halfLifeSec);
  }

  /** Clear inertial offsets (called on deterministic scrub / timeline jump). */
  reset(): void {
    this.prevQuats.clear();
    this.offsets.clear();
    this.lastTime = Number.NaN;
  }

  /**
   * Detect discontinuous pose jumps (> ~14° single-frame delta) during continuous forward playback
   * and decay the offset smoothly to identity so cuts/brick transitions never pop!
   * During backward/large timeline scrubs (`dt <= 0` or `dt > 0.25s`), automatically resets for
   * 100% deterministic scrubbing parity!
   */
  apply(bones: Record<string, THREE.Object3D>, t: number): void {
    const dt = Number.isFinite(this.lastTime) ? t - this.lastTime : 0;
    this.lastTime = t;

    if (dt <= 0.0001 || dt > 0.25) {
      // Scrubbed or paused: store current target pose cleanly with zero lag
      this.offsets.clear();
      for (const [k, b] of Object.entries(bones)) {
        if (!k.startsWith('m_')) continue;
        let q = this.prevQuats.get(k);
        if (!q) {
          q = new THREE.Quaternion();
          this.prevQuats.set(k, q);
        }
        q.copy(b.quaternion);
      }
      return;
    }

    const decay = Math.exp((-Math.LN2 * dt) / this.halfLifeSec);

    for (const [k, b] of Object.entries(bones)) {
      if (!k.startsWith('m_')) continue;
      const prev = this.prevQuats.get(k);
      if (prev) {
        const dot = Math.min(1, Math.abs(prev.dot(b.quaternion)));
        // > ~14 deg sudden jump -> capture delta into damped inertial offset
        if (dot < 0.9925) {
          let off = this.offsets.get(k);
          if (!off) {
            off = new THREE.Quaternion();
            this.offsets.set(k, off);
          }
          _inertInv.copy(b.quaternion).invert();
          off.copy(prev).multiply(_inertInv).normalize();
        }
      }

      const off = this.offsets.get(k);
      if (off) {
        off.slerp(_inertIdentity, 1 - decay).normalize();
        if (Math.abs(off.w) > 0.99998) {
          this.offsets.delete(k);
        } else {
          b.quaternion.premultiply(off).normalize();
        }
      }

      let store = this.prevQuats.get(k);
      if (!store) {
        store = new THREE.Quaternion();
        this.prevQuats.set(k, store);
      }
      store.copy(b.quaternion);
    }
  }
}

// ============================================================================
// MASKED CLIP EVALUATOR & PROCEDURAL POSE PRESETS (ZERO PER-FRAME GC)
// ============================================================================

const _mbQ = new THREE.Quaternion();
const _mbQA = new THREE.Quaternion();
const _mbQB = new THREE.Quaternion();
const _mbV = new THREE.Vector3();
const _mbDelta = new THREE.Quaternion();
const _mbAxisX = new THREE.Vector3(1, 0, 0);
const _mbAxisY = new THREE.Vector3(0, 1, 0);
const _mbAxisZ = new THREE.Vector3(0, 0, 1);

function sampleQuatTrackLocal(track: THREE.KeyframeTrack, t: number, out: THREE.Quaternion): THREE.Quaternion {
  const times = track.times;
  const vals = track.values;
  const n = times.length;
  if (n === 0) return out.identity();
  if (n === 1 || t <= times[0]) {
    return out.set(vals[0], vals[1], vals[2], vals[3]).normalize();
  }
  if (t >= times[n - 1]) {
    const o = (n - 1) * 4;
    return out.set(vals[o], vals[o + 1], vals[o + 2], vals[o + 3]).normalize();
  }
  let lo = 0;
  let hi = n - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= t) lo = mid;
    else hi = mid;
  }
  const span = times[hi] - times[lo];
  const alpha = span > 1e-6 ? (t - times[lo]) / span : 0;
  const o0 = lo * 4;
  const o1 = hi * 4;
  _mbQA.set(vals[o0], vals[o0 + 1], vals[o0 + 2], vals[o0 + 3]).normalize();
  _mbQB.set(vals[o1], vals[o1 + 1], vals[o1 + 2], vals[o1 + 3]).normalize();
  return out.copy(_mbQA).slerp(_mbQB, alpha).normalize();
}

function sampleVec3TrackLocal(track: THREE.KeyframeTrack, t: number, out: THREE.Vector3): THREE.Vector3 {
  const times = track.times;
  const vals = track.values;
  const n = times.length;
  if (n === 0) return out.set(0, 0, 0);
  if (n === 1 || t <= times[0]) {
    return out.set(vals[0], vals[1], vals[2]);
  }
  if (t >= times[n - 1]) {
    const o = (n - 1) * 3;
    return out.set(vals[o], vals[o + 1], vals[o + 2]);
  }
  let lo = 0;
  let hi = n - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= t) lo = mid;
    else hi = mid;
  }
  const span = times[hi] - times[lo];
  const alpha = span > 1e-6 ? (t - times[lo]) / span : 0;
  const o0 = lo * 3;
  const o1 = hi * 3;
  return out.set(
    vals[o0] + (vals[o1] - vals[o0]) * alpha,
    vals[o0 + 1] + (vals[o1 + 1] - vals[o0 + 1]) * alpha,
    vals[o0 + 2] + (vals[o1 + 2] - vals[o0 + 2]) * alpha,
  );
}

/**
 * Evaluate a single `AnimationClip` onto `bones`, strictly filtered by `track` body-part mask.
 * Bones outside `BODY_PART_MASKS[track]` are NEVER modified!
 */
export function evaluateMaskedClipOntoBones(
  clip: THREE.AnimationClip,
  clipTime: number,
  bones: Record<string, THREE.Object3D>,
  track: MotionBrickTrack,
  blendWeight: number,
  rootMotionLock = false,
): number {
  const w = Math.max(0, Math.min(1, blendWeight));
  if (w <= 0.0005) return 0;
  const dur = Math.max(0.01, clip.duration);
  const t = Math.max(0, Math.min(dur, clipTime));
  let affected = 0;

  for (let i = 0; i < clip.tracks.length; i++) {
    const tr = clip.tracks[i];
    const dotIdx = tr.name.indexOf('.');
    if (dotIdx < 0) continue;
    const boneKey = tr.name.slice(0, dotIdx);
    const prop = tr.name.slice(dotIdx + 1);
    if (!isBoneInTrackMask(track, boneKey)) continue;

    const bone = bones[boneKey] ?? bones[boneKey.replace(/^m_/, '')];
    if (!bone) continue;

    if (prop === 'quaternion') {
      sampleQuatTrackLocal(tr, t, _mbQ);
      if (w >= 0.999) {
        bone.quaternion.copy(_mbQ);
      } else {
        bone.quaternion.slerp(_mbQ, w).normalize();
      }
      affected++;
    } else if (prop === 'position' && (track === 'full' || track === 'lowerBody')) {
      sampleVec3TrackLocal(tr, t, _mbV);
      if (rootMotionLock) {
        _mbV.x = bone.position.x;
        _mbV.z = bone.position.z;
      }
      if (w >= 0.999) {
        bone.position.copy(_mbV);
      } else {
        bone.position.lerp(_mbV, w);
      }
      affected++;
    }
  }
  return affected;
}

function applyBoneAdditiveAxis(
  bones: Record<string, THREE.Object3D>,
  track: MotionBrickTrack,
  boneName: string,
  axis: THREE.Vector3,
  angleRad: number,
): boolean {
  if (!isBoneInTrackMask(track, boneName) || Math.abs(angleRad) < 1e-5) return false;
  const bone = bones[`m_${boneName}`] ?? bones[boneName];
  if (!bone) return false;
  _mbDelta.setFromAxisAngle(axis, angleRad);
  bone.quaternion.multiply(_mbDelta).normalize();
  return true;
}

/**
 * Evaluate built-in expressive additive pose presets strictly scoped to `brick.track` mask.
 */
export function evaluatePresetMotionBrick(
  preset: string,
  brick: MotionBrickRecord,
  t: number,
  bones: Record<string, THREE.Object3D>,
  w: number,
): number {
  const localT = t - brick.startT;
  let affected = 0;

  switch (preset) {
    case 'point_eclipse': {
      // Raises right arm cleanly toward the towering 21.6m Planetary Eclipse without disturbing lowerBody/leftArm
      if (applyBoneAdditiveAxis(bones, brick.track, 'RightShoulder', _mbAxisZ, -0.14 * w)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'RightArm', _mbAxisX, -1.18 * w)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'RightArm', _mbAxisY, 0.16 * w)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'RightForeArm', _mbAxisX, -0.16 * w)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'RightHand', _mbAxisX, -0.08 * w)) affected++;
      break;
    }

    case 'hold_taraazoo': {
      // Steady forged-iron Taraazoo weight poise on left shoulder/arm/wrist
      const microSway = Math.sin(localT * 1.45) * 0.032 * w;
      if (applyBoneAdditiveAxis(bones, brick.track, 'LeftShoulder', _mbAxisZ, 0.095 * w)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'LeftArm', _mbAxisX, -0.18 * w + microSway)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'LeftForeArm', _mbAxisX, -0.46 * w)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'LeftHand', _mbAxisZ, 0.06 * w)) affected++;
      break;
    }

    case 'two_finger_pinch': {
      // Cultist left-hand nail pinch & hold forward
      const holdPulse = Math.sin(localT * 2.1) * 0.025 * w;
      if (applyBoneAdditiveAxis(bones, brick.track, 'LeftArm', _mbAxisX, -0.78 * w + holdPulse)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'LeftForeArm', _mbAxisX, -0.58 * w)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'LeftHand', _mbAxisY, 0.18 * w)) affected++;
      break;
    }

    case 'hammer_gesture': {
      // Solemn raised hammer poise / overhead preparation on right arm
      const poiseBob = Math.sin(localT * 1.6) * 0.04 * w;
      if (applyBoneAdditiveAxis(bones, brick.track, 'RightShoulder', _mbAxisZ, -0.12 * w)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'RightArm', _mbAxisX, -1.04 * w + poiseBob)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'RightForeArm', _mbAxisX, -0.42 * w)) affected++;
      break;
    }

    case 'awe_freeze': {
      // Suspended cosmic awe posture when witnessing the Eclipse
      const tremble = Math.sin(localT * 6.0) * 0.014 * w;
      if (applyBoneAdditiveAxis(bones, brick.track, 'Spine2', _mbAxisX, -0.09 * w)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'Neck', _mbAxisX, -0.16 * w)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'Head', _mbAxisX, -0.22 * w + tremble)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'LeftArm', _mbAxisZ, 0.24 * w)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'RightArm', _mbAxisZ, -0.24 * w)) affected++;
      break;
    }

    case 'coupled_breath_jhatka': {
      // Subtle organic thoracic breath oscillation layered cleanly on torsoHead
      const heave = Math.sin(localT * 2.05) * 0.036 * w;
      if (applyBoneAdditiveAxis(bones, brick.track, 'Spine1', _mbAxisX, heave * 0.45)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'Spine2', _mbAxisX, heave)) affected++;
      if (applyBoneAdditiveAxis(bones, brick.track, 'Neck', _mbAxisX, -heave * 0.35)) affected++;
      break;
    }

    default:
      break;
  }

  return affected;
}

export interface MotionBrickEvalSummary {
  actorId: string;
  activeBrickIds: string[];
  activeTracks: MotionBrickTrack[];
  bonesAffected: number;
}

/**
 * Composable multi-track MotionBricks evaluator for a studio timeline.
 * Evaluates active bricks ordered by track specificity (`full` -> `lowerBody` ->
 * `torsoHead` -> `leftArm` -> `rightArm`) and explicit `priority`, with optional
 * `PoseInertializer` smoothing.
 */
const TRACK_ORDER: Record<MotionBrickTrack, number> = {
  full: 0,
  lowerBody: 1,
  torsoHead: 2,
  leftArm: 3,
  rightArm: 4,
};

export class MotionBricksSystem {
  private bricks: MotionBrickRecord[] = [];
  private readonly extraClips = new Map<string, THREE.AnimationClip>();
  private readonly inertializers = new Map<string, PoseInertializer>();

  constructor(initialBricks: readonly MotionBrickRecord[] = []) {
    this.setBricks(initialBricks);
  }

  setBricks(bricks: readonly MotionBrickRecord[]): void {
    this.bricks = bricks.map((b) => ({ ...b }));
  }

  getBricks(): MotionBrickRecord[] {
    return this.bricks.map((b) => ({ ...b }));
  }

  getBricksForActor(actorId: string): MotionBrickRecord[] {
    return this.bricks.filter((b) => b.actorId === actorId).map((b) => ({ ...b }));
  }

  upsertBrick(brick: MotionBrickRecord): MotionBrickRecord {
    const idx = this.bricks.findIndex((b) => b.id === brick.id);
    const copy = { ...brick };
    if (idx >= 0) {
      this.bricks[idx] = copy;
    } else {
      this.bricks.push(copy);
    }
    return copy;
  }

  deleteBrick(id: string): boolean {
    const before = this.bricks.length;
    this.bricks = this.bricks.filter((b) => b.id !== id);
    return this.bricks.length < before;
  }

  registerClip(sourceKey: string, clip: THREE.AnimationClip): void {
    this.extraClips.set(sourceKey, clip);
  }

  getRegisteredClip(sourceKey: string): THREE.AnimationClip | undefined {
    return this.extraClips.get(sourceKey);
  }

  resetInertializers(): void {
    for (const inert of this.inertializers.values()) {
      inert.reset();
    }
  }

  /**
   * Compose all active bricks for `actorId` at film time `t` onto `bones`.
   * Pass `onlyAdditivePresets = true` when layering expressive upper-body / arm
   * bricks on top of NarahJL's canonical root-motion-synced base rig, or `false`
   * for pure declarative multi-track composition (Gym preview / future films).
   */
  evaluateActor(
    actorId: string,
    t: number,
    bones: Record<string, THREE.Object3D>,
    actorClips: Partial<Record<string, THREE.AnimationClip>>,
    options?: {
      onlyOverlayTracks?: boolean;
      useInertializer?: boolean;
    },
  ): MotionBrickEvalSummary {
    const active = this.bricks
      .filter((b) => b.actorId === actorId && b.enabled !== false && t >= b.startT && t <= b.endT)
      .filter((b) => {
        if (!options?.onlyOverlayTracks) return true;
        // Overlay mode applies additive/upper-body/arm presets + custom BVH/extra clips on top of base blocking
        return BUILTIN_MOTION_PRESETS.has(b.source) || this.extraClips.has(b.source);
      })
      .sort((a, b) => {
        const pa = a.priority ?? TRACK_ORDER[a.track];
        const pb = b.priority ?? TRACK_ORDER[b.track];
        if (pa !== pb) return pa - pb;
        return a.startT - b.startT;
      });

    const activeBrickIds: string[] = [];
    const activeTracks = new Set<MotionBrickTrack>();
    let bonesAffected = 0;

    for (const brick of active) {
      const w = computeBrickEnvelopeWeight(brick, t);
      if (w <= 0.0005) continue;

      activeBrickIds.push(brick.id);
      activeTracks.add(brick.track);

      if (BUILTIN_MOTION_PRESETS.has(brick.source)) {
        bonesAffected += evaluatePresetMotionBrick(brick.source, brick, t, bones, w);
        continue;
      }

      const clip = this.extraClips.get(brick.source) ?? actorClips[brick.source];
      if (!clip) continue;
      const dur = Math.max(0.01, clip.duration);
      const speed = brick.speed ?? 1.0;
      const localT = (t - brick.startT) * speed;
      const sampleT = brick.loop === false ? Math.min(dur - 0.001, Math.max(0, localT)) : ((localT % dur) + dur) % dur;

      bonesAffected += evaluateMaskedClipOntoBones(
        clip,
        sampleT,
        bones,
        brick.track,
        w,
        Boolean(brick.rootMotionLock),
      );
    }

    if (options?.useInertializer) {
      let inert = this.inertializers.get(actorId);
      if (!inert) {
        inert = new PoseInertializer();
        this.inertializers.set(actorId, inert);
      }
      inert.apply(bones, t);
    }

    return {
      actorId,
      activeBrickIds,
      activeTracks: Array.from(activeTracks),
      bonesAffected,
    };
  }
}
