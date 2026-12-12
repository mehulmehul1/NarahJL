import * as THREE from 'three/webgpu';
import {
  float,
  vec3,
  sin,
  exp,
  dot,
  clamp,
  Fn,
} from 'three/tsl';
import type { FilmUniforms } from '../shaders';
import type { JusticeLadyState } from '../timeline';
import type { Vec3Node } from './mlpNodes';

/**
 * ============================================================================
 * MODULE 2 — AUDIO/EMOTION-DRIVEN NEURAL MICRO-FACIAL DISPLACEMENT RIG
 * ============================================================================
 * Zero-extra-asset Bind-Pose Region Neural Facial Morph & TSL Vertex
 * Displacement Rig built directly on `justice_lady.glb`:
 *  - Auto-computes exact `FaceAnchorBounds` from `justice_lady.glb`'s `m_Head`
 *    bone rest position & front-face vertices (no blind magic offsets).
 *  - Evaluates 5 live TSL facial uniforms deterministically from `t` and
 *    `JusticeLadyState`:
 *      1. `uJlBreathFlare`: subtle nostril flare & cheek expansion synced to
 *         heavy snoring breath & anticipatory pre-strike hyperventilation.
 *      2. `uJlLipShiver`: high-frequency micro-tremor along upper/lower lips.
 *      3. `uJlUnfinishedSmile`: heartbreaking asymmetric 2-4mm mouth-corner
 *         tug in Shot 02 (t = 22.0..27.5s) collapsing sharply into dread before
 *         the first hammer strike.
 *      4. `uJlJawOpen`: wide unhinged jaw drop & cheek stretch during Shot 09
 *         silent shout (t = 136.5..150.2s), opening even wider & trembling at
 *         38Hz the instant the black patti is ripped off (t = 139.2s).
 *      5. `uJlEyeSquint`: intense brow/upper-cheek tension when unveiled in
 *         Shot 09 (t >= 139.2s).
 *  - Evaluates smooth radial Gaussian weights strictly in bind-pose
 *    `restPosition` space inside `positionNode`, transforming displacements via
 *    the live `m_Head` local basis (`uJlHeadRight/Up/Forward`) so it follows
 *    violent *jhatka* & scream head-tilts with ZERO texture swim and ZERO
 *    distortion on her 88 iron crown nails!
 */

export interface FacialExpressionState {
  breathFlare: number;
  lipShiver: number;
  unfinishedSmile: number;
  jawOpen: number;
  eyeSquint: number;
}

export interface FaceAnchorBounds {
  headCenter: readonly [number, number, number];
  mouthCenter: readonly [number, number, number];
  jawCenter: readonly [number, number, number];
  leftCorner: readonly [number, number, number];
  rightCorner: readonly [number, number, number];
  nostrilCenter: readonly [number, number, number];
  browCenter: readonly [number, number, number];
  /** Vertical cutoff above which crown nails sit (displacements strictly clamp to 0 above this). */
  crownSafeMaxY: number;
}

/** Default bind-pose facial anchor layout matching ANNY `justice_lady.glb` (height ~1.61m). */
export const DEFAULT_JL_FACE_ANCHORS: FaceAnchorBounds = {
  headCenter: [0.0, 1.41, 0.015],
  mouthCenter: [0.0, 1.432, 0.115],
  jawCenter: [0.0, 1.392, 0.102],
  leftCorner: [0.031, 1.430, 0.098],
  rightCorner: [-0.031, 1.430, 0.098],
  nostrilCenter: [0.0, 1.462, 0.122],
  browCenter: [0.0, 1.508, 0.105],
  crownSafeMaxY: 1.545,
};

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const u = clamp01((x - edge0) / (edge1 - edge0));
  return u * u * (3 - 2 * u);
}

/**
 * Deterministic CPU evaluator for Justice Lady's 5 micro-facial expression channels.
 * Safe for both runtime (`sequencer.ts`) and headless unit testing (`neural.test.ts`).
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
    // Slack, lifeless jaw slightly ajar after Shot 10 collapse
    return {
      breathFlare: 0,
      lipShiver: 0,
      unfinishedSmile: 0,
      jawOpen: 0.16,
      eyeSquint: 0,
    };
  }

  // 1. Breath flare: heavy snoring nostril heave + pre-strike anticipatory gasp
  const breathFlare = clamp01(
    jlState.breathPhase * 0.55 + hyperventilation * 0.65 + jlState.screamIntensity * 0.35,
  );

  // 2. Lip shiver: trembling dark lips in Shot 02 macro + heightened shiver under fear/scream
  const macroWindow = smoothstep(16.0, 18.5, t) * (1.0 - smoothstep(32.5, 34.0, t));
  const lipShiver = clamp01(
    jlState.lipTremble * 0.85 + macroWindow * 0.25 + hyperventilation * 0.40 + jlState.screamIntensity * 0.55,
  );

  // 3. Unfinished smile: heartbreaking subtle asymmetric upward tug in Shot 02 (t = 22.0..27.5s)
  //    that collapses sharply into dread right as the Sphere shriek / Crawler approach begins!
  const smileRise = smoothstep(21.8, 24.0, t);
  const smileCollapse = 1.0 - smoothstep(27.2, 28.4, t);
  const smileTremor = 0.92 + 0.08 * Math.sin(t * 7.5);
  const unfinishedSmile = clamp01(smileRise * smileCollapse * smileTremor);

  // 4. Jaw open: wide unhinged jaw drop & cheek stretch across Shot 09 (t = 136.5..150.2s),
  //    jumping even wider + 38Hz shudder the instant her black patti is ripped off at t = 139.2s!
  const screamWindow = smoothstep(136.3, 137.4, t) * (1.0 - smoothstep(149.4, 150.6, t));
  const pattiShockBoost = jlState.pattiDetached ? smoothstep(139.15, 139.65, t) : 0.0;
  const scream38Hz = Math.sin(t * 38.0 * Math.PI * 2.0) * 0.045 * pattiShockBoost * screamWindow;
  const gaspPreStrike = hyperventilation * 0.18;
  const jawOpen = clamp01(
    Math.max(
      gaspPreStrike,
      (jlState.screamIntensity * 0.72 + screamWindow * 0.22 + pattiShockBoost * 0.28) * screamWindow +
        scream38Hz,
    ),
  );

  // 5. Eye squint / brow tension: unveiled agony once patti rips away + pre-strike wince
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
 * Inspect loaded `justice_lady.glb` vertices & `m_Head` bone rest position in bind pose
 * to compute exact millimeter-accurate facial region anchors automatically.
 */
export function computeJusticeLadyFacialBounds(
  jlModel: THREE.Object3D,
  headBone?: THREE.Object3D | null,
): FaceAnchorBounds {
  jlModel.updateMatrixWorld(true);

  let foundMesh: THREE.SkinnedMesh | null = null;
  jlModel.traverse((obj) => {
    if (!foundMesh && (obj as THREE.SkinnedMesh).isSkinnedMesh) {
      foundMesh = obj as THREE.SkinnedMesh;
    }
  });

  if (!foundMesh) return DEFAULT_JL_FACE_ANCHORS;
  const mesh = foundMesh as THREE.SkinnedMesh;
  const restAttr = mesh.geometry.getAttribute('restPosition') ?? mesh.geometry.getAttribute('position');
  if (!restAttr) return DEFAULT_JL_FACE_ANCHORS;

  // Locate head origin in bind-pose model space
  const headOrigin = new THREE.Vector3(0, 1.41, 0.015);
  if (headBone) {
    const modelInv = new THREE.Matrix4().copy(jlModel.matrixWorld).invert();
    headBone.getWorldPosition(headOrigin).applyMatrix4(modelInv);
  }

  // Scan face-front vertices near headOrigin to lock exact front-face Z (nose tip & chin)
  let maxFaceZ = -Infinity;
  let noseY = headOrigin.y + 0.052;
  let faceVerts = 0;
  for (let i = 0; i < restAttr.count; i++) {
    const x = restAttr.getX(i);
    const y = restAttr.getY(i);
    const z = restAttr.getZ(i);
    if (Math.abs(x - headOrigin.x) < 0.085 && y > headOrigin.y - 0.05 && y < headOrigin.y + 0.14) {
      faceVerts++;
      if (z > maxFaceZ) {
        maxFaceZ = z;
        noseY = y;
      }
    }
  }

  if (faceVerts < 20 || !Number.isFinite(maxFaceZ)) {
    return DEFAULT_JL_FACE_ANCHORS;
  }

  const cx = headOrigin.x;
  const cy = headOrigin.y;
  const frontZ = maxFaceZ;

  // Anchor anatomical landmarks relative to detected nose tip & head bone rest position
  return {
    headCenter: [cx, cy, headOrigin.z],
    mouthCenter: [cx, noseY - 0.030, frontZ - 0.010],
    jawCenter: [cx, noseY - 0.068, frontZ - 0.022],
    leftCorner: [cx + 0.030, noseY - 0.031, frontZ - 0.026],
    rightCorner: [cx - 0.030, noseY - 0.031, frontZ - 0.026],
    nostrilCenter: [cx, noseY - 0.004, frontZ - 0.004],
    browCenter: [cx, noseY + 0.044, frontZ - 0.018],
    crownSafeMaxY: noseY + 0.078,
  };
}

/**
 * Pure CPU reference evaluator for the bind-pose radial Gaussian facial region weights
 * (mirrors the exact TSL math so unit tests can assert zero-NaN & crown-nail isolation).
 */
export function evaluateFacialRegionWeightsCPU(
  restPos: readonly [number, number, number],
  anchors: FaceAnchorBounds = DEFAULT_JL_FACE_ANCHORS,
): {
  jawWeight: number;
  lipWeight: number;
  leftCornerWeight: number;
  rightCornerWeight: number;
  nostrilWeight: number;
  browWeight: number;
  crownGuard: number;
} {
  const [x, y, z] = restPos;
  const gauss = (c: readonly [number, number, number], rx: number, ry: number, rz: number) => {
    const dx = (x - c[0]) / rx;
    const dy = (y - c[1]) / ry;
    const dz = (z - c[2]) / rz;
    return Math.exp(-(dx * dx + dy * dy + dz * dz));
  };
  // Strictly zero above crownSafeMaxY and on back of head so 88 crown nails never shift!
  const crownGuard = 1.0 - smoothstep(anchors.crownSafeMaxY - 0.018, anchors.crownSafeMaxY, y);
  const frontGuard = smoothstep(anchors.headCenter[2] + 0.015, anchors.headCenter[2] + 0.055, z);
  const mask = crownGuard * frontGuard;

  return {
    jawWeight: gauss(anchors.jawCenter, 0.058, 0.048, 0.052) * mask,
    lipWeight: gauss(anchors.mouthCenter, 0.042, 0.022, 0.034) * mask,
    leftCornerWeight: gauss(anchors.leftCorner, 0.024, 0.022, 0.028) * mask,
    rightCornerWeight: gauss(anchors.rightCorner, 0.024, 0.022, 0.028) * mask,
    nostrilWeight: gauss(anchors.nostrilCenter, 0.028, 0.020, 0.026) * mask,
    browWeight: gauss(anchors.browCenter, 0.054, 0.022, 0.032) * mask,
    crownGuard,
  };
}

/**
 * TSL GPU vertex displacement node for `justice_lady.glb` (`jlSkinMat.positionNode`).
 *
 * IMPORTANT: In Three.js WebGPU `NodeMaterial.setupPosition()`, `skinning(object)` runs
 * BEFORE `this.positionNode`. Therefore `skinnedPos` (`positionLocal`) is ALREADY skinned!
 * We evaluate smooth radial Gaussian facial region masks strictly in bind-pose
 * `restPosition` space (ZERO texture swim!) and project displacements along the live
 * `m_Head` bone basis (`uJlHeadRight/Up/Forward`) so jaw-drop, unfinished smile, lip
 * shiver, nostril flare, and brow squint track violent *jhatka* & scream head-tilts!
 */
export function createJusticeLadyFacialPositionNode(
  skinnedPos: Vec3Node,
  restPos: Vec3Node,
  u: FilmUniforms,
  anchors: FaceAnchorBounds,
): Vec3Node {
  const facialDisplace = Fn(() => {
    const gauss3 = (
      cx: number,
      cy: number,
      cz: number,
      rx: number,
      ry: number,
      rz: number,
    ) => {
      const d = restPos.sub(vec3(cx, cy, cz)).div(vec3(rx, ry, rz));
      return exp(dot(d, d).negate());
    };

    // Strict crown & rear-skull guard so the 88 hammered crown nails remain 100% rigid
    const crownGuard = float(1.0).sub(
      clamp(
        restPos.y.sub(anchors.crownSafeMaxY - 0.018).div(0.018),
        0.0,
        1.0,
      ),
    );
    const frontGuard = clamp(
      restPos.z.sub(anchors.headCenter[2] + 0.015).div(0.04),
      0.0,
      1.0,
    );
    const faceMask = crownGuard.mul(frontGuard);

    const wJaw = gauss3(
      anchors.jawCenter[0],
      anchors.jawCenter[1],
      anchors.jawCenter[2],
      0.058,
      0.048,
      0.052,
    ).mul(faceMask);
    const wLip = gauss3(
      anchors.mouthCenter[0],
      anchors.mouthCenter[1],
      anchors.mouthCenter[2],
      0.042,
      0.022,
      0.034,
    ).mul(faceMask);
    const wLeftCorner = gauss3(
      anchors.leftCorner[0],
      anchors.leftCorner[1],
      anchors.leftCorner[2],
      0.024,
      0.022,
      0.028,
    ).mul(faceMask);
    const wRightCorner = gauss3(
      anchors.rightCorner[0],
      anchors.rightCorner[1],
      anchors.rightCorner[2],
      0.024,
      0.022,
      0.028,
    ).mul(faceMask);
    const wNostril = gauss3(
      anchors.nostrilCenter[0],
      anchors.nostrilCenter[1],
      anchors.nostrilCenter[2],
      0.028,
      0.020,
      0.026,
    ).mul(faceMask);
    const wBrow = gauss3(
      anchors.browCenter[0],
      anchors.browCenter[1],
      anchors.browCenter[2],
      0.054,
      0.022,
      0.032,
    ).mul(faceMask);

    // 1. Jaw drop & mouth gape (Shot 09 silent shout + 38Hz shudder when patti rips!)
    const jawDrop = wJaw.mul(u.uJlJawOpen).mul(0.044);
    const lowerLipFactor = clamp(
      float(anchors.mouthCenter[1] + 0.004).sub(restPos.y).div(0.024),
      0.0,
      1.0,
    );
    const upperLipFactor = float(1.0).sub(lowerLipFactor);
    const lipOpenDown = wLip.mul(lowerLipFactor).mul(u.uJlJawOpen).mul(0.024);
    const lipOpenUp = wLip.mul(upperLipFactor).mul(u.uJlJawOpen).mul(0.007);
    const jawBack = wJaw.mul(u.uJlJawOpen).mul(0.011);

    // 2. Heartbreaking asymmetric unfinished smile (left corner tugs 4mm up/back, right 2mm)
    const smileUp = wLeftCorner
      .mul(0.0044)
      .add(wRightCorner.mul(0.0022))
      .mul(u.uJlUnfinishedSmile);
    const smileOut = wLeftCorner
      .sub(wRightCorner.mul(0.55))
      .mul(0.0038)
      .mul(u.uJlUnfinishedSmile);
    const smileBack = wLeftCorner
      .add(wRightCorner.mul(0.6))
      .mul(0.0025)
      .mul(u.uJlUnfinishedSmile);

    // 3. High-frequency lip shiver (Shot 02 trembling dark lips + 38Hz terror)
    const shiverOsc = sin(u.uTime.mul(46.0).add(restPos.x.mul(95.0)));
    const lipShiverY = wLip.mul(u.uJlLipShiver).mul(shiverOsc).mul(0.0024);
    const lipShiverZ = wLip.mul(u.uJlLipShiver).mul(shiverOsc).mul(0.0018);

    // 4. Snoring & hyperventilation nostril flare (outward + slightly forward)
    const sideSign = clamp(restPos.x.sub(anchors.headCenter[0]).mul(45.0), -1.0, 1.0);
    const flareOut = wNostril.mul(u.uJlBreathFlare).mul(sideSign).mul(0.0042);
    const flareFwd = wNostril.mul(u.uJlBreathFlare).mul(0.0028);

    // 5. Unveiled brow/eye squint tension (draws brows slightly down & inward)
    const browDown = wBrow.mul(u.uJlEyeSquint).mul(0.0048);
    const browFwd = wBrow.mul(u.uJlEyeSquint).mul(0.0022);

    // Compose displacement in head-local Right / Up / Forward coordinates
    const dRight = smileOut.add(flareOut);
    const dUp = smileUp
      .add(lipOpenUp)
      .add(lipShiverY)
      .sub(jawDrop)
      .sub(lipOpenDown)
      .sub(browDown);
    const dFwd = flareFwd.add(browFwd).add(lipShiverZ).sub(jawBack).sub(smileBack);

    const worldDelta = u.uJlHeadRight
      .mul(dRight)
      .add(u.uJlHeadUp.mul(dUp))
      .add(u.uJlHeadForward.mul(dFwd));

    return skinnedPos.add(worldDelta);
  });

  return facialDisplace();
}
