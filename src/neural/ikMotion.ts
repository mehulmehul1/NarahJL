import * as THREE from 'three/webgpu';

/**
 * ============================================================================
 * WORLD-SPACE ANALYTICAL 2-BONE ARM IK & PHYSICAL STRIKE / PATTI CLOTH ENGINE
 * ============================================================================
 * Replaces approximate Euler arm hacks with exact, bone-axis-agnostic
 * analytical 2-bone IK so hands hit real physical world targets:
 *  - Justice Lady seated pose: Right arm cleanly behind her back, Left arm
 *    raised in front holding the inseparable iron Taraazoo clearly in view.
 *  - Clean overhead hammer strike arc: Wind-up straight overhead -> sharp
 *    vertical-forward smash landing directly onto Justice Lady's live crown
 *    -> crisp damped iron rebound.
 *  - Shot 04 Crawler single-nail placement: Left hand physically carries the
 *    nail straight onto JL's scalp, holds it upright while right arm raises
 *    the hammer, retracts cleanly out of the strike path, then hammer hits
 *    that exact nail head!
 *  - Shot 09 Weird One patti rip: Both hands physically reach the back-of-head
 *    knot, grip it, and Weird One's pulling hand continuously unwraps & yanks
 *    a soft deforming cloth-ribbon patti straight off her eyes!
 */

// Reusable scratch vectors & quaternions (zero per-frame GC allocations)
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _toPole = new THREE.Vector3();
const _bendAxis = new THREE.Vector3();
const _bendNormal = new THREE.Vector3();
const _bTarget = new THREE.Vector3();
const _curDir = new THREE.Vector3();
const _desDir = new THREE.Vector3();
const _worldDeltaQ = new THREE.Quaternion();
const _parentWorldQ = new THREE.Quaternion();
const _boneWorldQ = new THREE.Quaternion();
const _desiredLocalQ = new THREE.Quaternion();
const _hY = new THREE.Vector3();
const _hX = new THREE.Vector3();
const _hZ = new THREE.Vector3();
const _hMat = new THREE.Matrix4();
const _hWorldQ = new THREE.Quaternion();

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const u = clamp01((x - edge0) / (edge1 - edge0 || 1e-6));
  return u * u * (3 - 2 * u);
}

/**
 * Pure analytical 2-bone elbow world position solver (unit-testable, zero Three.js dependency).
 */
export function solveTwoBoneElbowPoint(
  shoulder: readonly [number, number, number],
  target: readonly [number, number, number],
  pole: readonly [number, number, number],
  len1: number,
  len2: number,
): {
  elbow: [number, number, number];
  clampedTarget: [number, number, number];
} {
  const dx = target[0] - shoulder[0];
  const dy = target[1] - shoulder[1];
  const dz = target[2] - shoulder[2];
  const rawDist = Math.hypot(dx, dy, dz);
  const safeDist = rawDist > 1e-5 ? rawDist : 1e-5;
  const minDist = Math.abs(len1 - len2) + 0.015;
  const maxDist = (len1 + len2) * 0.992;
  const d = clamp(safeDist, minDist, maxDist);

  const ux = dx / safeDist;
  const uy = dy / safeDist;
  const uz = dz / safeDist;

  // Law of cosines for shoulder angle alpha
  const cosAlpha = clamp((len1 * len1 + d * d - len2 * len2) / (2 * len1 * d), -1, 1);
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  // Project pole direction orthogonal to (shoulder -> target)
  const px = pole[0] - shoulder[0];
  const py = pole[1] - shoulder[1];
  const pz = pole[2] - shoulder[2];
  const pDot = px * ux + py * uy + pz * uz;
  let bx = px - pDot * ux;
  let by = py - pDot * uy;
  let bz = pz - pDot * uz;
  let bLen = Math.hypot(bx, by, bz);
  if (bLen < 1e-4) {
    // Degenerate pole fallback: bend outward/downward
    bx = -uz;
    by = -0.35;
    bz = ux;
    bLen = Math.hypot(bx, by, bz) || 1;
  }
  bx /= bLen;
  by /= bLen;
  bz /= bLen;

  const along = len1 * cosAlpha;
  const out = len1 * sinAlpha;

  return {
    elbow: [
      shoulder[0] + ux * along + bx * out,
      shoulder[1] + uy * along + by * out,
      shoulder[2] + uz * along + bz * out,
    ],
    clampedTarget: [
      shoulder[0] + ux * d,
      shoulder[1] + uy * d,
      shoulder[2] + uz * d,
    ],
  };
}

/**
 * World-space analytical 2-bone arm IK solver for ANNY/Mixamo skeletons.
 * Rotates `upperBone` (Arm) and `lowerBone` (ForeArm) so `endBone` (Hand) lands cleanly
 * on `targetWorld` with natural elbow orientation toward `poleWorld`.
 */
export function solveTwoBoneArmIK(
  root: THREE.Object3D,
  upperBone: THREE.Object3D | undefined,
  lowerBone: THREE.Object3D | undefined,
  endBone: THREE.Object3D | undefined,
  targetWorld: THREE.Vector3,
  poleWorld: THREE.Vector3,
  weight: number,
): void {
  const w = clamp01(weight);
  if (w < 0.002 || !upperBone || !lowerBone || !endBone) return;
  if (!upperBone.parent || !lowerBone.parent) return;

  root.updateMatrixWorld(true);
  upperBone.getWorldPosition(_a);
  lowerBone.getWorldPosition(_b);
  endBone.getWorldPosition(_c);

  const l1 = _a.distanceTo(_b);
  const l2 = _b.distanceTo(_c);
  if (l1 < 0.03 || l2 < 0.03) return;

  _toTarget.subVectors(targetWorld, _a);
  const rawDist = _toTarget.length();
  const minDist = Math.abs(l1 - l2) + 0.015;
  const maxDist = (l1 + l2) * 0.992;
  const d = clamp(rawDist, minDist, maxDist);
  if (rawDist < 1e-5) {
    _toTarget.set(0, -1, 0);
  } else {
    _toTarget.divideScalar(rawDist);
  }

  const cosAlpha = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  // Orthonormal bend direction toward poleWorld
  _toPole.subVectors(poleWorld, _a);
  _bendNormal.copy(_toPole).addScaledVector(_toTarget, -_toPole.dot(_toTarget));
  if (_bendNormal.lengthSq() < 1e-6) {
    _bendAxis.set(0, 1, 0).cross(_toTarget);
    if (_bendAxis.lengthSq() < 1e-6) _bendAxis.set(1, 0, 0);
    _bendNormal.copy(_bendAxis).normalize();
  } else {
    _bendNormal.normalize();
  }

  // Desired world elbow position
  _bTarget
    .copy(_a)
    .addScaledVector(_toTarget, l1 * cosAlpha)
    .addScaledVector(_bendNormal, l1 * sinAlpha);

  // 1. Rotate upperBone so (A -> B) aligns onto (A -> B_target)
  _curDir.subVectors(_b, _a).normalize();
  _desDir.subVectors(_bTarget, _a).normalize();
  _worldDeltaQ.setFromUnitVectors(_curDir, _desDir);

  upperBone.parent.getWorldQuaternion(_parentWorldQ);
  upperBone.getWorldQuaternion(_boneWorldQ);
  _desiredLocalQ
    .copy(_parentWorldQ)
    .invert()
    .multiply(_worldDeltaQ)
    .multiply(_boneWorldQ);
  upperBone.quaternion.slerp(_desiredLocalQ, w);
  upperBone.updateMatrixWorld(true);

  // 2. Re-read elbow & hand world positions, then rotate lowerBone so (B -> C) aligns onto (B -> target)
  lowerBone.getWorldPosition(_b);
  endBone.getWorldPosition(_c);
  _curDir.subVectors(_c, _b).normalize();
  _desDir.subVectors(targetWorld, _b);
  if (_desDir.lengthSq() < 1e-6) return;
  _desDir.normalize();

  _worldDeltaQ.setFromUnitVectors(_curDir, _desDir);
  lowerBone.parent.getWorldQuaternion(_parentWorldQ);
  lowerBone.getWorldQuaternion(_boneWorldQ);
  _desiredLocalQ
    .copy(_parentWorldQ)
    .invert()
    .multiply(_worldDeltaQ)
    .multiply(_boneWorldQ);
  lowerBone.quaternion.slerp(_desiredLocalQ, w);
  lowerBone.updateMatrixWorld(true);
}

/**
 * Clean, physically grounded overhead hammer strike arc (in world space).
 * Given a cultist's position, facing yaw, live crown target, and `strikeDelta = t - strikeTime`,
 * returns the exact right-hand world target, elbow pole, IK blend weight, and torso coil pitch!
 *
 * Phases:
 *  - `-1.25 .. -0.30s`: Smooth controlled raise straight overhead (elbow bent cleanly, hammer poised high)
 *  - `-0.30 ..  0.00s`: Fast accelerating vertical downward swing straight onto `crownTarget`!
 *  - ` 0.00 .. +0.16s`: Crisp damped iron impact bounce (`+11cm` recoil off nail head)
 *  - `+0.16 .. +0.62s`: Smooth follow-through & release back into carry pose
 */
export interface CleanHammerStrikeIK {
  weight: number;
  handTarget: [number, number, number];
  elbowPole: [number, number, number];
  handleDirWorld: [number, number, number];
  headStrikeDirWorld: [number, number, number];
  torsoPitch: number;
  wristSnap: number;
}

/**
 * Orient a cultist's hammer mesh (`cult_hammer_4x3.glb`, handle along local +Y,
 * forged iron hammer head bar along local +-X) cleanly in exact world space!
 * Eliminates chaotic sideways Mixamo wrist twist during overhead strikes & Shot 12 pantomime.
 */
export function orientHammerWorld(
  hammerNode: THREE.Object3D | undefined,
  handleDirWorld: readonly [number, number, number],
  headStrikeDirWorld: readonly [number, number, number],
  weight: number,
): void {
  const w = clamp01(weight);
  if (w < 0.002 || !hammerNode || !hammerNode.parent) return;

  hammerNode.parent.updateMatrixWorld(true);
  _hY.set(handleDirWorld[0], handleDirWorld[1], handleDirWorld[2]);
  if (_hY.lengthSq() < 1e-6) return;
  _hY.normalize();

  // Orthogonalize iron head strike face (+X) perpendicular to handle (+Y)
  _hX.set(headStrikeDirWorld[0], headStrikeDirWorld[1], headStrikeDirWorld[2]);
  _hX.addScaledVector(_hY, -_hX.dot(_hY));
  if (_hX.lengthSq() < 1e-6) {
    _hX.set(0, -1, 0).addScaledVector(_hY, _hY.y);
    if (_hX.lengthSq() < 1e-6) _hX.set(1, 0, 0);
  }
  _hX.normalize();

  // Right-handed basis: Z = X x Y
  _hZ.crossVectors(_hX, _hY).normalize();
  _hMat.makeBasis(_hX, _hY, _hZ);
  _hWorldQ.setFromRotationMatrix(_hMat);

  hammerNode.parent.getWorldQuaternion(_parentWorldQ);
  _desiredLocalQ.copy(_parentWorldQ).invert().multiply(_hWorldQ);
  hammerNode.quaternion.slerp(_desiredLocalQ, w);
}

export function evaluateCleanHammerStrikeIK(
  actorPos: readonly [number, number, number],
  actorYaw: number,
  crownTarget: readonly [number, number, number],
  strikeDelta: number,
  anticipationHold: number,
): CleanHammerStrikeIK {
  const fwdX = Math.sin(actorYaw);
  const fwdZ = Math.cos(actorYaw);
  // Exact Three.js right-handed Y-up basis: right = fwd x up = (-cos(yaw), 0, sin(yaw))
  const rightX = -Math.cos(actorYaw);
  const rightZ = Math.sin(actorYaw);

  if (strikeDelta < -1.35 || strikeDelta > 0.72) {
    return {
      weight: 0,
      handTarget: [actorPos[0], actorPos[1] + 1.2, actorPos[2]],
      elbowPole: [actorPos[0], actorPos[1] + 1.1, actorPos[2]],
      handleDirWorld: [fwdX * 0.7, 0.7, fwdZ * 0.7],
      headStrikeDirWorld: [0, -1, 0],
      torsoPitch: 0,
      wristSnap: 0,
    };
  }

  // Ready/carry point beside right hip
  const carryX = actorPos[0] + rightX * 0.30 + fwdX * 0.24;
  const carryY = actorPos[1] + 1.14;
  const carryZ = actorPos[2] + rightZ * 0.30 + fwdZ * 0.24;

  // Overhead cocked apex right above/slightly behind right shoulder (clean vertical strike plane!)
  const cockX = actorPos[0] + rightX * 0.22 - fwdX * 0.08;
  const cockY = Math.max(actorPos[1] + 1.94, crownTarget[1] + 0.50);
  const cockZ = actorPos[2] + rightZ * 0.22 - fwdZ * 0.08;

  // Exact contact hand point so the 38cm forward hammer head lands DEAD-CENTER on Justice Lady's crown nail!
  const hitX = crownTarget[0] - fwdX * 0.34 + rightX * 0.04;
  const hitY = crownTarget[1] + 0.18;
  const hitZ = crownTarget[2] - fwdZ * 0.34 + rightZ * 0.04;

  // Blend envelope cleanly in and out of the strike window
  const fadeIn = smoothstep(-1.35, -0.92, strikeDelta);
  const fadeOut = 1.0 - smoothstep(0.32, 0.70, strikeDelta);
  const weight = fadeIn * fadeOut;

  let hx = carryX;
  let hy = carryY;
  let hz = carryZ;
  let torsoPitch = 0;
  let wristSnap = 0;
  // Handle pitch angle in vertical strike plane (0 = straight forward +fwd, +PI/2 = straight up +Y, >PI/2 = cocked back)
  let handleAngle = 0.55;

  if (strikeDelta < -0.26) {
    // Wind-up overhead raise (plus subtle frozen anticipation hold for Crawler)
    const raiseU = smoothstep(-1.18, -0.34, strikeDelta);
    const holdLift = anticipationHold * 0.06;
    hx = carryX + (cockX - carryX) * raiseU;
    hy = carryY + (cockY - carryY) * raiseU + holdLift;
    hz = carryZ + (cockZ - carryZ) * raiseU;
    torsoPitch = -0.12 * raiseU;
    wristSnap = -0.32 * raiseU;
    handleAngle = 0.55 + (2.05 - 0.55) * raiseU; // Cocks cleanly overhead & slightly back (~117 deg)
  } else if (strikeDelta < 0.0) {
    // Crisp accelerating vertical downward smash onto crown nail!
    const swingU = clamp01((strikeDelta + 0.26) / 0.26);
    const accel = Math.pow(swingU, 2.3);
    const arcFwd = Math.sin(swingU * Math.PI) * 0.14;
    const arcUp = Math.sin(swingU * Math.PI) * 0.10;
    hx = cockX + (hitX - cockX) * accel + fwdX * arcFwd;
    hy = cockY + (hitY - cockY) * accel + arcUp;
    hz = cockZ + (hitZ - cockZ) * accel + fwdZ * arcFwd;
    torsoPitch = -0.12 + 0.32 * accel;
    wristSnap = -0.32 + 0.68 * accel;
    handleAngle = 2.05 + (-0.22 - 2.05) * accel; // Slams cleanly forward-slightly-down (-12 deg) at contact!
  } else {
    // Impact contact + sharp damped metallic rebound off the iron nail -> smooth recovery
    const bounce = Math.exp(-strikeDelta * 14.0) * Math.sin(strikeDelta * 26.0) * 0.11;
    const liftAfter = smoothstep(0.08, 0.45, strikeDelta);
    hx = hitX + (carryX - hitX) * liftAfter;
    hy = hitY + Math.max(0, bounce) + (carryY - hitY) * liftAfter;
    hz = hitZ + (carryZ - hitZ) * liftAfter;
    torsoPitch = 0.20 * (1.0 - smoothstep(0.05, 0.48, strikeDelta));
    wristSnap = 0.36 * (1.0 - smoothstep(0.06, 0.42, strikeDelta));
    handleAngle = -0.22 + Math.max(0, bounce) * 2.8 + (0.55 - -0.22) * liftAfter;
  }

  const cosA = Math.cos(handleAngle);
  const sinA = Math.sin(handleAngle);
  const handleDirWorld: [number, number, number] = [fwdX * cosA, sinA, fwdZ * cosA];
  // Iron hammer face (+X) is perpendicular to handle in the exact vertical strike plane (pointing forward-down!)
  const headStrikeDirWorld: [number, number, number] = [fwdX * sinA, -cosA, fwdZ * sinA];

  // Elbow pole sits anatomically outward on character's TRUE RIGHT side!
  const elbowPole: [number, number, number] = [
    actorPos[0] + rightX * 0.85 + fwdX * 0.25,
    actorPos[1] + 1.38 + (strikeDelta < -0.1 ? 0.22 : -0.12),
    actorPos[2] + rightZ * 0.85 + fwdZ * 0.25,
  ];

  return {
    weight,
    handTarget: [hx, hy, hz],
    elbowPole,
    handleDirWorld,
    headStrikeDirWorld,
    torsoPitch,
    wristSnap,
  };
}

/**
 * Pure vertex generator for the continuous deforming cloth-ribbon Black Patti (Shot 09).
 * Instead of blinking a rigid cylinder off and popping a second cylinder into thin air,
 * this continuously morphs a single soft fabric ribbon across 4 seamless physical states:
 *  - `pullProgress === 0`: Snugly wrapped around Justice Lady's eyes with two fluttering knot tails behind her head.
 *  - `0 < pullProgress < 1`: Unwrapping right off her eyes & streaming tautly into Weird One's yanking hand!
 *  - `dropProgress > 0`: Released from Weird One's recoiling hand, fluttering & collapsing softly flat onto the water (`y = 0.024m`)!
 */
export const PATTI_SEG_U = 36;
export const PATTI_SEG_V = 4;

export function buildDeformingPattiRibbon(
  pattiMat: THREE.Material,
  isSoftwareGl: boolean,
): {
  mesh: THREE.Mesh;
  updateRibbon: (
    headPos: THREE.Vector3,
    headQuat: THREE.Quaternion,
    pullHandWorld: THREE.Vector3,
    pullProgress: number,
    dropProgress: number,
    t: number,
  ) => void;
} {
  const geo = new THREE.PlaneGeometry(1.0, 1.0, PATTI_SEG_U, PATTI_SEG_V);
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const restPos = new Float32Array(posAttr.count * 3);
  const restNorm = new Float32Array(posAttr.count * 3);
  for (let i = 0; i < posAttr.count; i++) {
    restPos[i * 3] = posAttr.getX(i);
    restPos[i * 3 + 1] = posAttr.getY(i);
    restPos[i * 3 + 2] = 0;
    restNorm[i * 3 + 2] = 1;
  }
  geo.setAttribute('restPosition', new THREE.BufferAttribute(restPos, 3));
  geo.setAttribute('restNormal', new THREE.BufferAttribute(restNorm, 3));

  const mesh = new THREE.Mesh(geo, pattiMat);
  mesh.name = 'DeformingBlackPattiRibbon';
  mesh.castShadow = !isSoftwareGl;
  mesh.receiveShadow = !isSoftwareGl;
  mesh.frustumCulled = false;

  const _localPt = new THREE.Vector3();
  const _localUp = new THREE.Vector3();
  const _wHeadEye = new THREE.Vector3();
  const _wHeadKnot = new THREE.Vector3();
  const _wUp = new THREE.Vector3();
  const _wRight = new THREE.Vector3();
  const _wFwd = new THREE.Vector3();
  const _pWrap = new THREE.Vector3();
  const _pPull = new THREE.Vector3();
  const _pDrop = new THREE.Vector3();
  const _pFinal = new THREE.Vector3();
  const _ribbonSide = new THREE.Vector3();

  const updateRibbon = (
    headPos: THREE.Vector3,
    headQuat: THREE.Quaternion,
    pullHandWorld: THREE.Vector3,
    pullProgress: number,
    dropProgress: number,
    t: number,
  ) => {
    const pull = clamp01(pullProgress);
    const drop = clamp01(dropProgress);

    _wRight.set(1, 0, 0).applyQuaternion(headQuat).normalize();
    _wUp.set(0, 1, 0).applyQuaternion(headQuat).normalize();
    _wFwd.set(0, 0, 1).applyQuaternion(headQuat).normalize();

    // Exact eye band center & rear knot world coordinates on ANNY Justice Lady's head
    _wHeadEye.copy(headPos).addScaledVector(_wUp, 0.088).addScaledVector(_wFwd, 0.012);
    _wHeadKnot.copy(_wHeadEye).addScaledVector(_wFwd, -0.118);

    // Direction from knot toward Weird One's pulling hand
    const pullDirX = pullHandWorld.x - _wHeadKnot.x;
    const pullDirY = pullHandWorld.y - _wHeadKnot.y;
    const pullDirZ = pullHandWorld.z - _wHeadKnot.z;
    const pullLen = Math.max(0.18, Math.hypot(pullDirX, pullDirY, pullDirZ));

    // Drop landing center behind Justice Lady on the mirror water
    const dropAnchorX = _wHeadKnot.x + (pullDirX / pullLen) * (0.48 + drop * 0.55);
    const dropAnchorZ = _wHeadKnot.z + (pullDirZ / pullLen) * (0.48 + drop * 0.55);

    const cols = PATTI_SEG_U + 1;
    const rows = PATTI_SEG_V + 1;
    const bandHalfH = 0.029; // 5.8cm cloth blindfold width

    for (let r = 0; r < rows; r++) {
      const vNorm = r / PATTI_SEG_V - 0.5; // -0.5 .. +0.5 across ribbon width
      for (let c = 0; c < cols; c++) {
        const u = c / PATTI_SEG_U; // 0 = rear knot/tail start -> 0.5 = across eyes -> 1.0 = trailing tail end
        const idx = r * cols + c;

        // 1. WRAPPED STATE: wraps cleanly around eyes (u in 0.14..0.86) + two soft fluttering tails (u < 0.14 & u > 0.86)
        if (u < 0.14) {
          const tailU = (0.14 - u) / 0.14; // 0 at knot -> 1 at tail tip
          const flutter = Math.sin(t * 4.2 + tailU * 4.0) * 0.014 * tailU;
          _localPt.set(
            -0.022 - tailU * 0.025 + flutter,
            0.088 - tailU * 0.21,
            -0.112 - tailU * 0.045 + Math.cos(t * 3.5 + tailU * 3.0) * 0.01 * tailU,
          );
          _localUp.set(1, 0, 0);
        } else if (u > 0.86) {
          const tailU = (u - 0.86) / 0.14;
          const flutter = Math.cos(t * 3.9 + tailU * 4.5) * 0.015 * tailU;
          _localPt.set(
            0.022 + tailU * 0.028 + flutter,
            0.088 - tailU * 0.22,
            -0.112 - tailU * 0.05 + Math.sin(t * 3.2 + tailU * 3.2) * 0.01 * tailU,
          );
          _localUp.set(1, 0, 0);
        } else {
          // Wrap around skull oval from rear knot (-Z) -> left side -> front eyes (+Z) -> right side -> rear knot (-Z)
          const wrapU = (u - 0.14) / 0.72; // 0..1
          const theta = -Math.PI + wrapU * Math.PI * 2.0; // -PI (back) -> 0 (front eyes) -> +PI (back)
          const rx = 0.104;
          const rz = 0.116;
          _localPt.set(
            Math.sin(theta) * rx,
            0.088 + Math.sin(theta * 2.0) * 0.002,
            0.012 + Math.cos(theta) * rz,
          );
          _localUp.set(0, 1, 0);
        }

        // Convert wrapped vertex to world space
        _pWrap
          .copy(_localPt)
          .applyQuaternion(headQuat)
          .add(headPos);
        _ribbonSide.copy(_localUp).applyQuaternion(headQuat).normalize();
        const widthFactor = u < 0.14 || u > 0.86 ? 0.62 : 1.0;
        _pWrap.addScaledVector(_ribbonSide, vNorm * 2.0 * bandHalfH * widthFactor);

        // 2. PULLED/UNWRAPPED STATE: Ribbon streams visibly from Weird One's raised pulling hand (u = 0)
        // outward & across the green eclipse sky back toward Justice Lady's temple (u = 1)!
        const peelDelay = (1.0 - Math.abs(u - 0.5) * 2.0) * 0.42;
        const localPull = smoothstep(peelDelay * 0.35, 0.55 + peelDelay * 0.45, pull);

        // Trailing cloth strip streaming tautly from Weird One's pulling hand back toward her head + billowing wind!
        const stripLen = 0.92;
        const backX = -(pullDirX / pullLen);
        const backZ = -(pullDirZ / pullLen);
        const sag = Math.sin(u * Math.PI) * (0.075 + 0.04 * (1 - pull));
        const whip = Math.sin(u * 9.0 - t * 14.0) * 0.055 * u;
        const gentleTwist = Math.sin(u * 2.4 + t * 2.0) * 0.45;
        const widthY = Math.cos(gentleTwist) * vNorm * bandHalfH * 2.4;
        const widthZ = Math.sin(gentleTwist) * vNorm * bandHalfH * 1.4;

        _pPull.set(
          pullHandWorld.x + backX * u * stripLen * 0.72,
          pullHandWorld.y - sag - u * 0.14 + whip + widthY,
          pullHandWorld.z + backZ * u * stripLen * 0.72 + widthZ,
        );

        _pFinal.lerpVectors(_pWrap, _pPull, localPull);

        // 3. DROPPED STATE: After Weird One releases during 38Hz recoil, ribbon falls softly & drapes flat on the mirror sea!
        if (drop > 0.001) {
          const gravityY = Math.max(
            0.024,
            _pFinal.y * (1 - drop * drop) + 0.024 * (drop * drop),
          );
          const curlAngle = u * 4.2 + 0.6;
          const flatX = dropAnchorX + Math.cos(curlAngle) * (0.14 + u * 0.34);
          const flatZ = dropAnchorZ + Math.sin(curlAngle) * (0.12 + u * 0.28);
          const flutterDrop = (1 - drop) * Math.sin(t * 9.0 + u * 6.0) * 0.045;
          _pDrop.set(
            flatX + vNorm * bandHalfH * 1.9,
            gravityY + flutterDrop,
            flatZ + Math.cos(curlAngle) * vNorm * bandHalfH * 1.6,
          );
          const settleU = smoothstep(0.0, 1.0, drop);
          _pFinal.lerp(_pDrop, settleU);
        }

        posAttr.setXYZ(idx, _pFinal.x, _pFinal.y, _pFinal.z);
      }
    }

    posAttr.needsUpdate = true;
    geo.computeVertexNormals();
  };

  return { mesh, updateRibbon };
}
