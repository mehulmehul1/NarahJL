import { HAMMER_STRIKES } from '../timeline';

/**
 * ============================================================================
 * MODULE 1 — STYLE-CONDITIONED NEURAL MOTION RESIDUAL & PHYSICS SPINE ENGINE
 * ============================================================================
 * Deterministic, zero-GC neural motion conditioning layer running atop exact
 * retargeted Mixamo -> ANNY skeletal poses (`retarget.ts`):
 *  1. Compact `8 -> 8 -> 8` tanh Style-Conditioned Gait & Personality MLP
 *     (144 scalar weights) outputting bounded continuous bone-angle residuals
 *     so NO two cultists move like identical zombie clones.
 *  2. Coupled Damped Cervical-Spine *Jhatka* & Heavy Snoring-to-Fear Breath
 *     Engine propagating impact waves down Head -> Neck -> Spine2 -> Spine1 ->
 *     LeftShoulder -> LeftArm -> Taraazoo, plus 2.8s anticipatory hyperventilation
 *     before every strike and perpetual Taraazoo left-arm weight drag.
 *  3. Five Bespoke Screenplay Acting Controllers matching `Narah JL.txt`:
 *     - Beat 1 (Shot 04): Crawler's left-hand two-finger single-nail placement
 *     - Beat 2 (Shot 06-07): Weird One hesitant stick touch + Sphere push
 *     - Beat 3 (Shot 09): Weird One stealth crouch behind JL + two-hand patti rip
 *     - Beat 4 (Shot 08-10): Justice Lady heavy throne rise, Eclipse point, collapse
 *     - Beat 5 (Shot 12): Finisher chilling two-hand hammering pantomime toward Witness
 */

export type CultistStyleId =
  | 'crawler'
  | 'walker'
  | 'sprinter'
  | 'weird'
  | 'relentless'
  | 'confused';

/** Distinct 3D personality latent style vectors `[aggression, asymmetry, eerieHesitation]`. */
export const STYLE_VECTORS: Record<CultistStyleId, readonly [number, number, number]> = {
  // Heavy asymmetric shoulder drag, hunched desperate neck thrust
  crawler: [0.62, 0.94, -0.35],
  // Unnervingly serene upright poise, subtle tilted curious head
  walker: [-0.72, -0.24, 0.42],
  // Forward coiled torso lean, aggressive shoulder whip
  sprinter: [0.96, 0.32, -0.88],
  // Twitchy erratic head cocking, awkward hunched curiosity
  weird: [-0.18, 0.78, 0.95],
  // Rhythmic mechanical march, deadened rigid gaze
  relentless: [0.54, -0.68, -0.52],
  // Hesitant uneven sway, bewildered side-to-side head scans
  confused: [-0.46, 0.44, 0.86],
};

export interface MotionResidual {
  spinePitch: number;
  spineTwist: number;
  spineRoll: number;
  headTilt: number;
  headTurn: number;
  shoulderAsym: number;
  armSway: number;
  hipDrop: number;
}

/** 8 -> 8 -> 8 tanh MLP = 8*8 + 8 + 8*8 + 8 = 144 parameters. */
export const STYLE_MOTION_MLP_PARAM_COUNT = 144;

// Layer 1: 8x8 row-major weights mapping
// [cycleSin, cycleCos, speedNorm, styleA, styleB, styleC, tension, seed] -> hidden[8]
const W1_STYLE = new Float32Array([
  // h0: forward aggression / sprint coil
  0.22, -0.18, 0.64, 0.88, 0.14, -0.36, 0.48, 0.12,
  // h1: lateral gait torsion
  0.84, 0.24, 0.52, 0.36, -0.28, 0.18, 0.26, -0.31,
  // h2: asymmetric drag / crawl roll
  -0.34, 0.78, 0.28, 0.16, 0.92, -0.12, 0.32, 0.44,
  // h3: eerie curious head tilt
  0.18, -0.42, -0.22, -0.44, 0.54, 0.90, -0.16, 0.62,
  // h4: erratic head scan / confusion
  0.56, 0.48, -0.18, -0.28, 0.32, 0.84, 0.42, -0.74,
  // h5: shoulder counter-whip
  -0.76, 0.34, 0.68, 0.64, 0.58, -0.24, 0.38, 0.22,
  // h6: arm counterbalance pendulum
  0.90, -0.28, 0.72, 0.42, -0.36, 0.26, 0.18, -0.48,
  // h7: weighted hip drop / mechanical bounce
  0.16, 0.88, 0.58, 0.30, 0.46, -0.42, 0.24, 0.19,
]);

const B1_STYLE = new Float32Array([0.08, -0.04, 0.06, 0.10, -0.06, 0.04, -0.02, 0.05]);

// Layer 2: 8x8 row-major weights mapping hidden[8] -> raw[8]
// [spinePitch, spineTwist, spineRoll, headTilt, headTurn, shoulderAsym, armSway, hipDrop]
const W2_STYLE = new Float32Array([
  // spinePitch
  0.82, 0.10, 0.28, -0.24, -0.14, 0.18, 0.06, 0.22,
  // spineTwist
  0.14, 0.86, -0.16, 0.12, 0.26, 0.42, -0.20, 0.08,
  // spineRoll
  -0.12, 0.24, 0.88, 0.20, -0.18, 0.36, 0.10, -0.14,
  // headTilt
  -0.22, 0.08, 0.32, 0.90, 0.34, -0.14, 0.06, 0.12,
  // headTurn
  0.08, -0.26, 0.14, 0.38, 0.88, 0.16, -0.12, -0.18,
  // shoulderAsym
  0.26, 0.18, 0.62, -0.12, 0.10, 0.84, -0.22, 0.16,
  // armSway
  0.18, -0.30, 0.16, 0.14, -0.10, 0.34, 0.92, 0.12,
  // hipDrop
  0.24, 0.12, 0.36, -0.16, 0.08, 0.20, 0.14, 0.86,
]);

const B2_STYLE = new Float32Array([0.04, 0.0, 0.02, 0.05, 0.0, 0.03, 0.0, 0.02]);

// Physical angular / positional bounds (radians, hipDrop in meters) so skeletal poses never break
const RESIDUAL_SCALES = [
  0.20, // spinePitch (rad)
  0.18, // spineTwist (rad)
  0.14, // spineRoll (rad)
  0.22, // headTilt (rad)
  0.26, // headTurn (rad)
  0.17, // shoulderAsym (rad)
  0.24, // armSway (rad)
  0.032, // hipDrop (meters)
] as const;

// Zero-GC scratch buffers for evalStyleMotionMlp
const _in8 = new Float32Array(8);
const _h8 = new Float32Array(8);

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const u = clamp01((x - edge0) / (edge1 - edge0));
  return u * u * (3 - 2 * u);
}

/**
 * Evaluate the compact `8 -> 8 -> 8` tanh Style-Conditioned Gait & Personality MLP.
 * 100% deterministic and zero-GC when `out` is supplied.
 */
export function evalStyleMotionMlp(
  cyclePhaseSin: number,
  cyclePhaseCos: number,
  speedNorm: number,
  style: CultistStyleId,
  tension: number,
  seed: number,
  out?: MotionResidual,
): MotionResidual {
  const sv = STYLE_VECTORS[style];
  _in8[0] = Math.max(-1, Math.min(1, cyclePhaseSin));
  _in8[1] = Math.max(-1, Math.min(1, cyclePhaseCos));
  _in8[2] = clamp01(speedNorm);
  _in8[3] = sv[0];
  _in8[4] = sv[1];
  _in8[5] = sv[2];
  _in8[6] = clamp01(tension);
  _in8[7] = Math.sin(seed * 12.9898) * 0.85;

  for (let r = 0; r < 8; r++) {
    let sum = B1_STYLE[r];
    const row = r * 8;
    for (let c = 0; c < 8; c++) {
      sum += W1_STYLE[row + c] * _in8[c];
    }
    _h8[r] = Math.tanh(sum);
  }

  const target: MotionResidual = out ?? {
    spinePitch: 0,
    spineTwist: 0,
    spineRoll: 0,
    headTilt: 0,
    headTurn: 0,
    shoulderAsym: 0,
    armSway: 0,
    hipDrop: 0,
  };

  for (let r = 0; r < 8; r++) {
    let sum = B2_STYLE[r];
    const row = r * 8;
    for (let c = 0; c < 8; c++) {
      sum += W2_STYLE[row + c] * _h8[c];
    }
    const val = Math.tanh(sum) * RESIDUAL_SCALES[r];
    switch (r) {
      case 0:
        target.spinePitch = val;
        break;
      case 1:
        target.spineTwist = val;
        break;
      case 2:
        target.spineRoll = val;
        break;
      case 3:
        target.headTilt = val;
        break;
      case 4:
        target.headTurn = val;
        break;
      case 5:
        target.shoulderAsym = val;
        break;
      case 6:
        target.armSway = val;
        break;
      case 7:
        target.hipDrop = val;
        break;
    }
  }

  return target;
}

// ============================================================================
// 2. COUPLED DAMPED CERVICAL-SPINE JHATKA & SNORING-TO-FEAR BREATH ENGINE
// ============================================================================
export interface CoupledSpineJhatkaState {
  headPitch: number;
  headRoll: number;
  neckPitch: number;
  spine2Pitch: number;
  spine1Pitch: number;
  leftShoulderDrop: number;
  leftArmRecoil: number;
  taraazooWave: number;
  /** 0..1 anticipatory hyperventilation peaking in the 2.8s before each strike. */
  hyperventilation: number;
  /** Combined chest breath heave (snoring baseline + rapid pre-strike gasp). */
  breathHeave: number;
  /** Perpetual heavy Taraazoo downward drag & nervous tremor on left arm. */
  taraazooArmDrag: number;
}

/**
 * Computes a propagating multi-joint damped cervical-spine *jhatka* wave across
 * Head -> Neck -> Spine2 -> Spine1 -> LeftShoulder -> LeftArm -> Taraazoo, plus
 * Justice Lady's heavy snoring baseline and 2.8s anticipatory fear hyperventilation
 * snapping back into eerie stoic stillness immediately after each impact.
 */
export function evaluateCoupledSpineJhatka(
  t: number,
  dead: boolean,
  screamIntensity: number,
  out?: CoupledSpineJhatkaState,
): CoupledSpineJhatkaState {
  const res: CoupledSpineJhatkaState = out ?? {
    headPitch: 0,
    headRoll: 0,
    neckPitch: 0,
    spine2Pitch: 0,
    spine1Pitch: 0,
    leftShoulderDrop: 0,
    leftArmRecoil: 0,
    taraazooWave: 0,
    hyperventilation: 0,
    breathHeave: 0,
    taraazooArmDrag: 0,
  };

  if (dead) {
    res.headPitch = 0;
    res.headRoll = 0;
    res.neckPitch = 0;
    res.spine2Pitch = 0;
    res.spine1Pitch = 0;
    res.leftShoulderDrop = 0;
    res.leftArmRecoil = 0;
    res.taraazooWave = 0;
    res.hyperventilation = 0;
    res.breathHeave = 0;
    res.taraazooArmDrag = 0;
    return res;
  }

  let headP = 0;
  let headR = 0;
  let neckP = 0;
  let s2P = 0;
  let s1P = 0;
  let lShDrop = 0;
  let lArmRec = 0;
  let tzWave = 0;
  let hyper = 0;
  let postStrikeStillness = 0;

  for (let i = 0; i < HAMMER_STRIKES.length; i++) {
    const s = HAMMER_STRIKES[i];
    const dt = t - s.time;

    // 2.8s anticipatory fear hyperventilation building toward strike impact
    if (dt >= -2.8 && dt < 0.0) {
      const lead = 1.0 - -dt / 2.8; // 0 -> 1 right at impact
      const env = lead * lead * s.intensity;
      if (env > hyper) hyper = env;
    }

    // Propagating damped cervical-spine wave AFTER impact (each lower vertebra lags ~35-55ms)
    if (dt >= 0.0 && dt < 2.2) {
      const sign = i % 2 === 0 ? 1 : -1;
      const amp = s.intensity;

      // Head receives immediate sharp whiplash + damped ringing
      const wHead = Math.exp(-dt * 5.4) * Math.sin(dt * 23.0 + 0.35);
      headP += (Math.exp(-dt * 4.8) * 0.44 + wHead * 0.14) * amp;
      headR += Math.exp(-dt * 4.6) * Math.sin(dt * 19.5) * 0.18 * sign * amp;

      // Neck follows 32ms later
      const dtNeck = Math.max(0, dt - 0.032);
      if (dt > 0.032) {
        neckP += Math.exp(-dtNeck * 4.6) * (0.24 + Math.sin(dtNeck * 18.0) * 0.08) * amp;
      }

      // Upper thoracic Spine2 follows 68ms later
      const dtS2 = Math.max(0, dt - 0.068);
      if (dt > 0.068) {
        s2P += Math.exp(-dtS2 * 4.1) * (0.16 + Math.sin(dtS2 * 14.5) * 0.05) * amp;
      }

      // Mid-spine Spine1 absorbs remaining compression 108ms later
      const dtS1 = Math.max(0, dt - 0.108);
      if (dt > 0.108) {
        s1P += Math.exp(-dtS1 * 3.8) * 0.095 * amp;
      }

      // LeftShoulder & LeftArm dip under the jolt -> excites Taraazoo chain wave 140ms later
      const dtArm = Math.max(0, dt - 0.115);
      if (dt > 0.115) {
        lShDrop += Math.exp(-dtArm * 3.6) * 0.14 * amp;
        lArmRec += Math.exp(-dtArm * 3.2) * Math.sin(dtArm * 11.5) * 0.15 * amp;
      }
      const dtTz = Math.max(0, dt - 0.145);
      if (dt > 0.145) {
        tzWave += Math.exp(-dtTz * 1.95) * Math.sin(dtTz * 7.8) * 0.32 * amp;
      }

      // Eerie stoic stillness snapping back 0.45..1.55s after jhatka recoil
      if (dt > 0.35 && dt < 1.65) {
        const still = Math.sin(clamp01((dt - 0.35) / 1.3) * Math.PI);
        if (still > postStrikeStillness) postStrikeStillness = still;
      }
    }
  }

  // Heavy labored snoring heave (0.31 Hz) + fast anticipatory gasp (1.85 Hz) damped by stoic stillness
  const snoreCycle = Math.pow(0.5 + 0.5 * Math.sin(t * 1.95), 1.45);
  const panicBreath = (0.5 + 0.5 * Math.sin(t * 11.6)) * hyper;
  const stillnessDamp = 1.0 - postStrikeStillness * 0.72;
  const breathHeave =
    (snoreCycle * 0.058 + panicBreath * 0.072 + screamIntensity * 0.085) * stillnessDamp;

  // Perpetual heavy Taraazoo weight drag on left shoulder/arm + faint nervous tremor
  const tremor = Math.sin(t * 17.4) * (0.012 + hyper * 0.022 + screamIntensity * 0.028);
  const taraazooArmDrag = 0.085 + tremor;

  res.headPitch = Math.max(-0.55, Math.min(0.62, headP));
  res.headRoll = Math.max(-0.32, Math.min(0.32, headR));
  res.neckPitch = Math.max(-0.30, Math.min(0.38, neckP));
  res.spine2Pitch = Math.max(-0.22, Math.min(0.28, s2P));
  res.spine1Pitch = Math.max(-0.16, Math.min(0.18, s1P));
  res.leftShoulderDrop = Math.max(-0.12, Math.min(0.24, lShDrop + taraazooArmDrag * 0.55));
  res.leftArmRecoil = Math.max(-0.26, Math.min(0.26, lArmRec));
  res.taraazooWave = Math.max(-0.45, Math.min(0.45, tzWave));
  res.hyperventilation = clamp01(hyper);
  res.breathHeave = breathHeave;
  res.taraazooArmDrag = taraazooArmDrag;
  return res;
}

// ============================================================================
// 3. FIVE BESPOKE SCREENPLAY ACTING CONTROLLERS (`Narah JL.txt`)
// ============================================================================

/** Beat 1 (Shot 04 — t = 51.8..55.5s): Crawler's left-hand two-finger single-nail placement. */
export interface CrawlerNailPlacementState {
  /** 0..1 Crawler left arm + forearm reaching toward JL's crown. */
  reachWeight: number;
  /** 0..1 thumb & index pinch pose. */
  pinchAmount: number;
  /** 0..1 chilling frozen anticipation pause before hammer strike (54.2..54.85s). */
  anticipationPause: number;
  /** Whether the detached single "placed nail" mesh should be visible. */
  nailVisible: boolean;
  /** 0 = held between Crawler's left fingers -> 1 = seated upright on JL's scalp crown. */
  nailLerpToCrown: number;
  /** 0..1 how deeply the nail has been hammered into her scalp at t >= 55.2s. */
  hammeredDepth: number;
}

export function evaluateCrawlerNailPlacement(t: number): CrawlerNailPlacementState {
  if (t < 51.4 || t > 57.6) {
    return {
      reachWeight: 0,
      pinchAmount: 0,
      anticipationPause: 0,
      nailVisible: false,
      nailLerpToCrown: 0,
      hammeredDepth: 0,
    };
  }
  const reachIn = smoothstep(51.8, 53.35, t);
  const reachOut = 1.0 - smoothstep(54.75, 55.35, t);
  const reachWeight = reachIn * reachOut;
  const pinchAmount = smoothstep(51.6, 52.6, t) * (1.0 - smoothstep(54.6, 55.05, t));
  const anticipationPause =
    smoothstep(54.15, 54.42, t) * (1.0 - smoothstep(54.82, 55.02, t));
  // Nail transfers smoothly from Crawler's pinched fingers onto JL's scalp crown at 53.3..54.2s
  const nailLerpToCrown = smoothstep(53.25, 54.25, t);
  // Hammer drives the placed nail down into her skull at 55.2s!
  const hammeredDepth = smoothstep(55.16, 55.34, t);
  return {
    reachWeight,
    pinchAmount,
    anticipationPause,
    nailVisible: t >= 51.6 && t <= 57.5,
    nailLerpToCrown,
    hammeredDepth,
  };
}

/** Beat 2 (Shot 06-07 — t = 94.5..117.5s): Weird One hesitant stick touch + Sphere push. */
export interface WeirdSphereTouchPushState {
  /** 0..1 hesitant right-arm extension holding splintered stick toward Sphere. */
  touchReach: number;
  /** Nervous micro-stop tremor while testing the Unseen Sphere. */
  tremble: number;
  /** 0..1 leaning torso weight forward pushing the awakened Eclipse orb outward. */
  forwardLean: number;
  /** 0..1 two-handed push intensity on the expanding orb. */
  pushWeight: number;
}

export function evaluateWeirdSphereTouchPush(t: number): WeirdSphereTouchPushState {
  if (t < 94.2 || t > 118.2) {
    return { touchReach: 0, tremble: 0, forwardLean: 0, pushWeight: 0 };
  }
  // Hesitant stepped reach with micro-pauses culminating in contact at t = 98.0s
  const rawReach = smoothstep(94.5, 98.0, t);
  const hesitationStep = Math.sin(rawReach * Math.PI * 3.0) * 0.08 * (1.0 - rawReach);
  const touchReach =
    clamp01(rawReach - hesitationStep) * (1.0 - smoothstep(100.8, 102.0, t));
  const tremble =
    touchReach > 0.05 ? Math.sin(t * 28.0) * 0.045 * (1.0 - smoothstep(98.0, 99.6, t)) : 0;

  // Leaning torso forward to shove the awakened Planetary Eclipse outward (100.2..116.8s)
  const pushWeight = smoothstep(100.2, 102.6, t) * (1.0 - smoothstep(115.6, 117.5, t));
  const forwardLean = pushWeight * (0.85 + 0.15 * Math.sin(t * 2.6));
  return { touchReach, tremble, forwardLean, pushWeight };
}

/** Beat 3 (Shot 09 — t = 136.5..140.8s): Weird One stealth crouch behind JL + two-hand patti rip. */
export interface WeirdPattiRipState {
  crouchAmount: number;
  leftReach: number;
  rightReach: number;
  /** 0..1 violent backward recoil when 38Hz shockwave erupts at t = 139.2s. */
  recoilBack: number;
}

export function evaluateWeirdPattiRip(t: number): WeirdPattiRipState {
  if (t < 136.2 || t > 142.2) {
    return { crouchAmount: 0, leftReach: 0, rightReach: 0, recoilBack: 0 };
  }
  const crouchAmount =
    smoothstep(136.5, 137.8, t) * (1.0 - smoothstep(139.5, 140.8, t));
  // Both hands sneak around her nailed crown to untie/yank the knot right at 139.2s
  const reachEnvelope =
    smoothstep(137.3, 138.85, t) * (1.0 - smoothstep(139.45, 140.4, t));
  const yankSpike = smoothstep(139.05, 139.25, t) * (1.0 - smoothstep(139.25, 139.65, t));
  const leftReach = clamp01(reachEnvelope + yankSpike * 0.35);
  const rightReach = clamp01(reachEnvelope * 0.92 + yankSpike * 0.28);
  const recoilBack = smoothstep(139.22, 139.75, t) * (1.0 - smoothstep(140.5, 141.9, t));
  return { crouchAmount, leftReach, rightReach, recoilBack };
}

/** Beat 4 (Shot 08-10): Justice Lady heavy throne rise, Eclipse point, & weighty collapse. */
export interface JlRisePointCollapseState {
  /** Forward torso weight-shift levering heavy nailed body off monolith throne. */
  torsoForwardShift: number;
  /** Bold right-arm gesture pointing straight toward the 21.6m Planetary Eclipse. */
  rightArmPoint: number;
  /** Left-arm strain dragging the inseparable iron Taraazoo. */
  leftArmDrag: number;
  /** Weighty dead-drop collapse multiplier into the shallow mirror sea (t >= 153.2s). */
  collapseWeight: number;
}

export function evaluateJlRisePointCollapse(
  t: number,
  standProgress: number,
  pointingAmount: number,
  dead: boolean,
): JlRisePointCollapseState {
  // Forward weight shift peaks mid-rise (standProgress ~ 0.35..0.72)
  const riseMid = Math.sin(clamp01(standProgress) * Math.PI);
  const torsoForwardShift = dead ? 0 : riseMid * 0.32;
  const rightArmPoint = dead ? 0 : clamp01(pointingAmount);
  const leftArmDrag = dead ? 0 : 0.24 + standProgress * 0.22 + rightArmPoint * 0.14;
  const collapseWeight = dead ? smoothstep(153.0, 154.6, t) : 0;
  return { torsoForwardShift, rightArmPoint, leftArmDrag, collapseWeight };
}

/**
 * Beat 5 (Shot 12 — t = 174.2..177.15s):
 * Finisher's chilling two-hand hammering pantomime directed straight at Witness
 * while locking eyes:
 *  - Left hand rises holding a pinched iron nail pointing toward Witness's skull height
 *  - Right hand lifts heavy iron hammer high (`armRaise > 0.85` at `t = 176.6`!) and
 *    performs TWO slow deliberate phantom downward tapping beats right before hard cut to black.
 */
export interface FinisherTwoHandGestureState {
  /** 0..1 left hand raised presenting pinched iron nail at Witness skull height. */
  leftNailRaise: number;
  /** 0..1 right hand holding iron hammer high in menacing strike-ready posture. */
  rightHammerRaise: number;
  /** 0..1 downward phantom tap pulse (two distinct slow beats at t ~ 175.45s & 176.45s). */
  phantomTapOffset: number;
  /** 0..1 cold locked eye-contact gaze intensity toward Witness. */
  eyeLockIntensity: number;
}

export function evaluateFinisherTwoHandGesture(t: number): FinisherTwoHandGestureState {
  if (t < 173.8) {
    return {
      leftNailRaise: 0,
      rightHammerRaise: 0,
      phantomTapOffset: 0,
      eyeLockIntensity: smoothstep(171.5, 173.8, t) * 0.65,
    };
  }
  const leftNailRaise = smoothstep(174.1, 175.05, t);
  const rightHammerRaise = smoothstep(174.35, 175.15, t);
  const eyeLockIntensity = smoothstep(173.8, 174.8, t);

  // Two slow, unmistakable downward phantom hammering taps directed at Witness:
  // Tap 1 peaks at t = 175.55s; Tap 2 peaks at t = 176.50s right before hard cut at 177.15s!
  const tap1 = Math.exp(-Math.pow((t - 175.55) / 0.24, 2));
  const tap2 = Math.exp(-Math.pow((t - 176.50) / 0.24, 2));
  const phantomTapOffset = clamp01(tap1 * 0.82 + tap2 * 0.96);

  return {
    leftNailRaise,
    rightHammerRaise,
    phantomTapOffset,
    eyeLockIntensity,
  };
}
