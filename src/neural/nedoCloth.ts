import * as THREE from 'three/webgpu';
import {
  createWorld,
  ClothPresets,
  weldSurfaceMesh,
  validateClothMesh,
  type World,
  type ClothBody,
  type Collider,
  type Vec3Tuple,
} from 'nedo-web-sim';
import {
  createThreeBinding,
  createThreeSyncGroup,
  getWebGPUDevice,
  type ThreeBinding,
  type ThreeSyncGroup,
  type ThreeRendererLike,
} from 'nedo-web-sim/three';

/**
 * ============================================================================
 * REAL WEBGPU `NeDO` CLOTH ENGINE (`nedo-web-sim`) + DETERMINISTIC FALLBACK
 * ============================================================================
 * Physically calibrated SI cloth simulation for `NARAH LORE 1 — (7) THE JUSTICE LADY`:
 *  1. Justice Lady's 4.72m heavy handloom black Saari train (`14 x 28` welded mesh):
 *     - True arc-length-preserving drape (zero elastic compression snap on reset!)
 *     - Heavy damped silk (`density=0.28 kg/m²`, `strainDamping=0.0045`, `dampingRate=1.15`)
 *     - Zero indoor Act 1 wind; gentle dignified breeze in Painting 2; calm blood-pool settle in Shot 10.
 *  2. Justice Lady's Black Patti blindfold (`24 x 4` welded mesh):
 *     - Pre-shaped circular eye-wrap + smooth vertical knot tails in rest geometry (zero twist strain!)
 *     - Calibrated for its true ~14g mass: zero Act 1 flutter, realistic ~1.3 m/s human yank impulse
 *       when unpinned at `t = 139.2s`, settling flat onto the mirror sea (`y = 0.02m`).
 *  3-5. Tailored heavy linen shoulder mantles (`6 x 12` welded meshes) on upright hero cultists
 *     (`sprinter`, `weird`, `finisher`) with rear-collar offset & per-cultist torso capsule colliders
 *     (disabled on `crawler` while crawling on all fours so nothing clips limbs or floor).
 */

export const SAARI_SEG_X = 14;
export const SAARI_SEG_Z = 28;
export const SAARI_TOTAL_LENGTH = 4.72;
export const PATTI_CLOTH_SEG_U = 36;
export const PATTI_CLOTH_SEG_V = 10;
export const SHROUD_SEG_X = 6;
export const SHROUD_SEG_Z = 12;
export const PATTI_UNPIN_TIME = 139.2;

export type HeroShroudId = 'crawler' | 'sprinter' | 'weird' | 'finisher';
export const HERO_SHROUD_IDS: readonly HeroShroudId[] = [
  'crawler',
  'sprinter',
  'weird',
  'finisher',
] as const;

export const SAARI_MASS_KG = 1.32;
export const PATTI_MASS_KG = 0.0145;
export const SHROUD_MASS_KG = 0.125;

export interface BuiltClothMeshData {
  geometry: THREE.BufferGeometry;
  rawPositions: Float32Array;
  rawTriangles: Uint32Array;
  simPositions: Float32Array;
  simTriangles: Uint32Array;
  renderToSim: Uint32Array;
  pinIndices: number[];
  /** For Black Patti: subset of `sim` vertices along the knot tails (cols 0..3 & 21..24) left unpinned! */
  secondaryFreeIndices?: number[];
  uvCoords: Float32Array;
}

export interface NedoClothDiagnostics {
  backend: 'webgpu-nedo' | 'webgl2-fallback';
  activeBodies: number;
  totalSimVertices: number;
  velocityEnergy: number;
  pattiPinned: boolean;
}

export interface ShroudAnchorInput {
  visible: boolean;
  leftShoulder: THREE.Vector3;
  rightShoulder: THREE.Vector3;
  spineTop: THREE.Vector3;
  hipsPos: THREE.Vector3;
  facingYaw: number;
  speedBoost: number;
}

export interface NedoClothStepInput {
  t: number;
  dt: number;
  jlWaistPos: THREE.Vector3;
  jlFacingYaw: number;
  jlStandProgress: number;
  jlDead: boolean;
  jlSaariWind: number;
  jlHeadPos: THREE.Vector3;
  jlHeadQuat: THREE.Quaternion;
  jlTorsoA: THREE.Vector3;
  jlTorsoB: THREE.Vector3;
  jlLeftLegA: THREE.Vector3;
  jlLeftLegB: THREE.Vector3;
  jlRightLegA: THREE.Vector3;
  jlRightLegB: THREE.Vector3;
  weirdPullHandPos: THREE.Vector3;
  throneVisible: boolean;
  screamIntensity: number;
  eclipseMix: number;
  shrouds: Record<HeroShroudId, ShroudAnchorInput>;
}

export interface NedoClothSystem {
  readonly mode: 'webgpu-nedo' | 'webgl2-fallback';
  readonly saariTrainMesh: THREE.Mesh;
  readonly pattiMesh: THREE.Mesh;
  readonly shroudMeshes: Record<HeroShroudId, THREE.Mesh>;
  /** Ensure Three.js allocates GPU vertex buffers for every cloth mesh before first NeDO sync. */
  warmupBuffers: (renderOnce: () => void) => void;
  /** Advance cloth physics (handles scrub jumps with 16 settle substeps + dynamic SDF colliders). */
  step: (input: NedoClothStepInput) => void;
  /** Live normalized cloth motion energy in `[0, 1]` driving spatial cloth rustle audio. */
  getClothVelocityEnergy: () => number;
  getDiagnostics: () => NedoClothDiagnostics;
  dispose: () => void;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const u = clamp01((x - edge0) / (edge1 - edge0 || 1e-6));
  return u * u * (3 - 2 * u);
}

/**
 * Pure SI wind force helper (Newtons) calibrated to cloth mass so fabrics NEVER flutter wildly:
 *  - Act 1 indoor bunker (`eclipseMix < 0.05`) or `dead`: strictly `[0, 0, 0]`.
 *  - Painting 2 open sea: gentle steady rearward breeze (`<= 0.14 g`).
 *  - Shot 09 38Hz shockwave: controlled low-frequency swell (`<= 0.36 g` total).
 */
export function computeCalibratedClothWindForce(
  massKg: number,
  facingYaw: number,
  t: number,
  eclipseMix: number,
  standProgress: number,
  screamIntensity: number,
  dead: boolean,
): [number, number, number] {
  if (dead || (eclipseMix < 0.04 && screamIntensity < 0.02)) {
    return [0, 0, 0];
  }
  const gWeight = massKg * 9.81;
  const backX = -Math.sin(facingYaw);
  const backZ = -Math.cos(facingYaw);
  const crossX = Math.cos(facingYaw);
  const crossZ = -Math.sin(facingYaw);

  // Slow, regal wind swell (0.75 rad/s breeze, 2.1 rad/s shockwave — never high-frequency buzzing!)
  const breezeG = eclipseMix * (0.045 + standProgress * 0.085);
  const shockG = screamIntensity * 0.24;
  const slowSwell = 0.85 + 0.15 * Math.sin(t * 0.85);
  const backForce = gWeight * (breezeG + shockG) * slowSwell;
  const crossForce = gWeight * (eclipseMix * 0.018 + screamIntensity * 0.055) * Math.sin(t * 0.72);
  const liftForce = gWeight * (screamIntensity * 0.045);

  return [
    backX * backForce + crossX * crossForce,
    liftForce,
    backZ * backForce + crossZ * crossForce,
  ];
}

/**
 * Pure SI rip impulse helper (N·s) for the ~14.5g Black Patti blindfold so unpinning produces
 * a realistic ~1.35 m/s human-hand yank rather than supersonic launch!
 */
export function computePattiRipImpulse(
  dirX: number,
  dirY: number,
  dirZ: number,
  massKg = PATTI_MASS_KG,
): [number, number, number] {
  const len = Math.hypot(dirX, dirY, dirZ) || 1;
  const ux = dirX / len;
  const uy = Math.max(0.22, dirY / len + 0.25);
  const uz = dirZ / len;
  const uLen = Math.hypot(ux, uy, uz) || 1;
  const targetDeltaV = 1.35; // realistic crisp human hand yank speed (m/s)
  const jMag = massKg * targetDeltaV;
  return [(ux / uLen) * jMag, (uy / uLen) * jMag, (uz / uLen) * jMag];
}

/**
 * Pure helper: compute exact NeDO capsule delta quaternion rotating bind axis `restDir`
 * onto current world direction `curDir = normalize(bNow - aNow)`.
 * (Per `nedo-web-sim` rule #1, capsule `setTransform(midpoint, deltaQuat)` takes a DELTA quaternion!)
 */
export function computeCapsuleDeltaQuat(
  restDir: readonly [number, number, number],
  aNow: readonly [number, number, number],
  bNow: readonly [number, number, number],
  outMid: [number, number, number],
  outQuat: [number, number, number, number],
): void {
  outMid[0] = 0.5 * (aNow[0] + bNow[0]);
  outMid[1] = 0.5 * (aNow[1] + bNow[1]);
  outMid[2] = 0.5 * (aNow[2] + bNow[2]);

  let dx = bNow[0] - aNow[0];
  let dy = bNow[1] - aNow[1];
  let dz = bNow[2] - aNow[2];
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-5) {
    outQuat[0] = 0;
    outQuat[1] = 0;
    outQuat[2] = 0;
    outQuat[3] = 1;
    return;
  }
  dx /= len;
  dy /= len;
  dz /= len;

  const rx = restDir[0];
  const ry = restDir[1];
  const rz = restDir[2];
  const dot = rx * dx + ry * dy + rz * dz;

  if (dot > 0.99999) {
    outQuat[0] = 0;
    outQuat[1] = 0;
    outQuat[2] = 0;
    outQuat[3] = 1;
    return;
  }
  if (dot < -0.99999) {
    const ax = Math.abs(rx) < 0.9 ? 1 : 0;
    const ay = Math.abs(rx) < 0.9 ? 0 : 1;
    const az = 0;
    const cx = ry * az - rz * ay;
    const cy = rz * ax - rx * az;
    const cz = rx * ay - ry * ax;
    const cl = Math.hypot(cx, cy, cz) || 1;
    outQuat[0] = cx / cl;
    outQuat[1] = cy / cl;
    outQuat[2] = cz / cl;
    outQuat[3] = 0;
    return;
  }

  const cx = ry * dz - rz * dy;
  const cy = rz * dx - rx * dz;
  const cz = rx * dy - ry * dx;
  const w = 1 + dot;
  const qLen = Math.hypot(cx, cy, cz, w) || 1;
  outQuat[0] = cx / qLen;
  outQuat[1] = cy / qLen;
  outQuat[2] = cz / qLen;
  outQuat[3] = w / qLen;
}

/**
 * Pure welded cloth mesh generator for Justice Lady's 4.72m sweeping black Saari train (`14 x 28`).
 * Rest mesh uses exact uniform arc-length rows along a calm hanging/trailing profile so
 * `reset()` never injects elastic compression snap-back!
 * Preserves `restPosition` & `restNormal` attributes for zero-swim bind-pose silk shading.
 */
export function buildSaariTrainClothGeometry(
  segX = SAARI_SEG_X,
  segZ = SAARI_SEG_Z,
): BuiltClothMeshData {
  const cols = segX + 1;
  const rows = segZ + 1;
  const vCount = cols * rows;
  const rawPositions = new Float32Array(vCount * 3);
  const restPos = new Float32Array(vCount * 3);
  const restNorm = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);

  // Rest geometry: flat clean trapezoid in XZ (exact arc length = SAARI_TOTAL_LENGTH)
  for (let r = 0; r < rows; r++) {
    const v = r / segZ; // 0 = waist anchor -> 1 = far hem tip (4.72m)
    const width = 0.48 + (1.85 - 0.48) * Math.pow(v, 0.85);
    for (let c = 0; c < cols; c++) {
      const u = c / segX;
      const idx = r * cols + c;
      const x = (u - 0.5) * width;
      const y = 0.03;
      const z = -0.18 - v * SAARI_TOTAL_LENGTH;

      rawPositions[idx * 3] = x;
      rawPositions[idx * 3 + 1] = y;
      rawPositions[idx * 3 + 2] = z;

      restPos[idx * 3] = (u - 0.5) * 1.1;
      restPos[idx * 3 + 1] = (1 - v) * 1.15;
      restPos[idx * 3 + 2] = -v * 1.8;

      restNorm[idx * 3] = 0;
      restNorm[idx * 3 + 1] = 1;
      restNorm[idx * 3 + 2] = 0;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  const triList: number[] = [];
  for (let r = 0; r < segZ; r++) {
    for (let c = 0; c < segX; c++) {
      const i00 = r * cols + c;
      const i10 = i00 + 1;
      const i01 = i00 + cols;
      const i11 = i01 + 1;
      triList.push(i00, i01, i10);
      triList.push(i10, i01, i11);
    }
  }
  const rawTriangles = new Uint32Array(triList);

  const welded = weldSurfaceMesh(rawPositions, rawTriangles, 1e-4);
  const validation = validateClothMesh(welded.simPositions, welded.simTriangles);
  if (!validation.valid) {
    throw new Error(`Saari train cloth mesh validation failed: ${validation.issues[0]?.message ?? 'unknown'}`);
  }

  const pinSet = new Set<number>();
  for (let c = 0; c < cols; c++) {
    pinSet.add(welded.renderToSim[c]);
  }
  const pinIndices = Array.from(pinSet).sort((a, b) => a - b);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(rawPositions.slice(), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(restNorm.slice(), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('restPosition', new THREE.BufferAttribute(restPos, 3));
  geo.setAttribute('restNormal', new THREE.BufferAttribute(restNorm, 3));
  geo.setIndex(new THREE.BufferAttribute(rawTriangles, 1));
  geo.computeVertexNormals();

  return {
    geometry: geo,
    rawPositions,
    rawTriangles,
    simPositions: welded.simPositions,
    simTriangles: welded.simTriangles,
    renderToSim: welded.renderToSim,
    pinIndices,
    uvCoords: uvs,
  };
}

/**
 * Compute smooth, strain-free head-local position and width tangent for Black Patti `(u, vNorm)`.
 * Columns `u in [0.16 .. 0.84]` wrap seamlessly around the eye-line; columns `0..0.16` and `0.84..1.0`
 * peel smoothly back and down from the rear knot with continuous twist (zero 90° fold seam!).
 */
function evalPattiLocalPose(
  u: number,
  vNorm: number,
  breezeStrength: number,
  t: number,
  outPos: THREE.Vector3,
  outSide: THREE.Vector3,
): void {
  const bandHalfH = 0.0265;
  const rx = 0.0855;
  const rz = 0.1105;
  const eyeY = 0.088;
  const eyeZ = 0.014;

  if (u < 0.16) {
    // Left rear knot tail emerging from thickened rear knot bulge with natural cotton pleat taper
    const s = (0.16 - u) / 0.16; // 0 at knot -> 1 at tail tip (length ~0.185m)
    const driftBack = breezeStrength * (0.042 + 0.016 * Math.sin(t * 1.4)) * s * s;
    const driftSide = breezeStrength * 0.010 * Math.sin(t * 1.1 + s * 2.0) * s;
    const knotPinch = 1.0 - 0.34 * Math.exp(-s * 5.2);
    const tailPleat = Math.sin(vNorm * Math.PI * 3.0 + s * 2.4) * 0.0018 * (1.0 - s * 0.4);
    outPos.set(
      -0.014 - s * 0.032 + driftSide,
      eyeY - s * 0.185,
      eyeZ - rz - 0.008 - s * 0.038 - driftBack + tailPleat,
    );
    // Smoothly rotate ribbon width from vertical (0,1,0) at knot to lateral (0.85,0.52,0) along tail
    const twistBlend = smoothstep(0.0, 0.55, s);
    outSide.set(twistBlend * 0.86, 1 - twistBlend * 0.65, 0).normalize();
    const widthScale = THREE.MathUtils.lerp(1.0, 0.68, s) * knotPinch;
    outPos.addScaledVector(outSide, vNorm * 2.0 * bandHalfH * widthScale);
  } else if (u > 0.84) {
    // Right rear knot tail
    const s = (u - 0.84) / 0.16;
    const driftBack = breezeStrength * (0.045 + 0.016 * Math.cos(t * 1.3)) * s * s;
    const driftSide = breezeStrength * 0.010 * Math.cos(t * 1.05 + s * 2.1) * s;
    const knotPinch = 1.0 - 0.34 * Math.exp(-s * 5.2);
    const tailPleat = Math.cos(vNorm * Math.PI * 3.0 + s * 2.2) * 0.0018 * (1.0 - s * 0.4);
    outPos.set(
      0.014 + s * 0.034 + driftSide,
      eyeY - s * 0.20,
      eyeZ - rz - 0.008 - s * 0.040 - driftBack + tailPleat,
    );
    const twistBlend = smoothstep(0.0, 0.55, s);
    outSide.set(twistBlend * 0.86, 1 - twistBlend * 0.65, 0).normalize();
    const widthScale = THREE.MathUtils.lerp(1.0, 0.68, s) * knotPinch;
    outPos.addScaledVector(outSide, vNorm * 2.0 * bandHalfH * widthScale);
  } else {
    // Snug hand-wrapped matte black cotton patti hugging temples while cleanly clearing brow ridge & nose bridge:
    // subtle asymmetric tension creases (1.6mm) + fine hem lip (1.1mm) + rear tie-knot gather
    const wrapU = (u - 0.16) / 0.68;
    const theta = -Math.PI + wrapU * Math.PI * 2.0;
    const frontFace = Math.max(0, Math.cos(theta));
    const rearKnot = Math.pow(Math.max(0, -Math.cos(theta)), 4.0);

    const creaseA = Math.sin(vNorm * Math.PI * 3.6 + theta * 0.85) * 0.5 + 0.5;
    const creaseB = Math.sin(vNorm * Math.PI * 6.4 - theta * 1.3 + 0.9) * 0.5 + 0.5;
    const pleatRadial = (creaseA * 0.68 + creaseB * 0.32) * 0.0016 * (0.6 + 0.4 * frontFace);
    const hemLip = smoothstep(0.36, 0.50, Math.abs(vNorm)) * 0.0011;
    const knotBulge = rearKnot * (0.0085 * (1.0 - Math.abs(vNorm) * 1.2));
    const noseArch = Math.pow(frontFace, 4.0) * (vNorm < 0 ? 0.0058 * (-vNorm * 2.0) : 0.0038);
    const browClearance = frontFace * 0.0068 + noseArch;

    const effRx = rx + pleatRadial + hemLip;
    const effRz = rz + browClearance + pleatRadial + hemLip + knotBulge;
    const knotHeightPinch = 1.0 - rearKnot * 0.24;
    const browDipY = Math.sin(theta * 2.0) * 0.0014 - Math.pow(frontFace, 4.0) * 0.0022;

    outPos.set(
      Math.sin(theta) * effRx,
      eyeY + browDipY,
      eyeZ + Math.cos(theta) * effRz,
    );
    outSide.set(0, 1, 0);
    outPos.addScaledVector(outSide, vNorm * 2.0 * bandHalfH * knotHeightPinch);
  }
}

/**
 * Pure welded cloth mesh generator for Justice Lady's Black Patti blindfold (`24 x 4`).
 * Built ALREADY IN ITS WRAPPED EYE-BAND + KNOT-TAIL SHAPE so NeDO rest edge lengths & angles
 * have ZERO pre-stress when pinned around her head!
 */
export function buildBlackPattiClothGeometry(
  segU = PATTI_CLOTH_SEG_U,
  segV = PATTI_CLOTH_SEG_V,
): BuiltClothMeshData {
  const cols = segU + 1;
  const rows = segV + 1;
  const vCount = cols * rows;
  const rawPositions = new Float32Array(vCount * 3);
  const restPos = new Float32Array(vCount * 3);
  const restNorm = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);

  const tmpPos = new THREE.Vector3();
  const tmpSide = new THREE.Vector3();

  for (let r = 0; r < rows; r++) {
    const vNorm = r / segV - 0.5;
    for (let c = 0; c < cols; c++) {
      const u = c / segU;
      const idx = r * cols + c;
      evalPattiLocalPose(u, vNorm, 0.0, 0.0, tmpPos, tmpSide);

      rawPositions[idx * 3] = tmpPos.x;
      rawPositions[idx * 3 + 1] = tmpPos.y;
      rawPositions[idx * 3 + 2] = tmpPos.z;

      restPos[idx * 3] = u - 0.5;
      restPos[idx * 3 + 1] = vNorm;
      restPos[idx * 3 + 2] = 0;

      restNorm[idx * 3] = 0;
      restNorm[idx * 3 + 1] = 0;
      restNorm[idx * 3 + 2] = 1;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = r / segV;
    }
  }

  const triList: number[] = [];
  for (let r = 0; r < segV; r++) {
    for (let c = 0; c < segU; c++) {
      const i00 = r * cols + c;
      const i10 = i00 + 1;
      const i01 = i00 + cols;
      const i11 = i01 + 1;
      triList.push(i00, i01, i10);
      triList.push(i10, i01, i11);
    }
  }
  const rawTriangles = new Uint32Array(triList);

  const welded = weldSurfaceMesh(rawPositions, rawTriangles, 1e-4);
  const validation = validateClothMesh(welded.simPositions, welded.simTriangles);
  if (!validation.valid) {
    throw new Error(`Black patti cloth mesh validation failed: ${validation.issues[0]?.message ?? 'unknown'}`);
  }

  // Head-wrap center columns (u in [4/24 .. 20/24]) pinned before Shot 09 rip; knot tails hang FREE!
  const pinSet = new Set<number>();
  const tailSet = new Set<number>();
  const minPinCol = Math.round(segU * 0.16);
  const maxPinCol = Math.round(segU * 0.84);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const simIdx = welded.renderToSim[r * cols + c];
      if (c >= minPinCol && c <= maxPinCol) {
        pinSet.add(simIdx);
      } else {
        tailSet.add(simIdx);
      }
    }
  }
  const pinIndices = Array.from(pinSet).sort((a, b) => a - b);
  const secondaryFreeIndices = Array.from(tailSet).sort((a, b) => a - b);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(rawPositions.slice(), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(restNorm.slice(), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('restPosition', new THREE.BufferAttribute(restPos, 3));
  geo.setAttribute('restNormal', new THREE.BufferAttribute(restNorm, 3));
  geo.setIndex(new THREE.BufferAttribute(rawTriangles, 1));
  geo.computeVertexNormals();

  return {
    geometry: geo,
    rawPositions,
    rawTriangles,
    simPositions: welded.simPositions,
    simTriangles: welded.simTriangles,
    renderToSim: welded.renderToSim,
    pinIndices,
    secondaryFreeIndices,
    uvCoords: uvs,
  };
}

/**
 * Pure welded cloth mesh generator for an upright Hero Cultist's tailored heavy linen back-mantle (`6 x 12`).
 * Compact 0.78m length (upper back to mid-thigh) with clean curved shoulder drape so it hangs solemnly
 * without tangling in limbs or flapping wildly!
 */
export function buildCultistShroudGeometry(
  segX = SHROUD_SEG_X,
  segZ = SHROUD_SEG_Z,
): BuiltClothMeshData {
  const cols = segX + 1;
  const rows = segZ + 1;
  const vCount = cols * rows;
  const rawPositions = new Float32Array(vCount * 3);
  const restPos = new Float32Array(vCount * 3);
  const restNorm = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);

  for (let r = 0; r < rows; r++) {
    const v = r / segZ; // 0 = rear shoulder collar -> 1 = weathered mid-thigh hem (0.78m)
    const width = 0.38 + v * 0.16;
    for (let c = 0; c < cols; c++) {
      const u = c / segX;
      const idx = r * cols + c;
      const tatter = v > 0.78 ? Math.sin(u * Math.PI * 5.0 + 0.6) * 0.045 * ((v - 0.78) / 0.22) : 0;
      const curveBack = Math.sin(u * Math.PI) * 0.04;
      const x = (u - 0.5) * width;
      const y = 1.48 - (v * 0.78 + tatter);
      const z = -0.15 - curveBack - v * 0.06;

      rawPositions[idx * 3] = x;
      rawPositions[idx * 3 + 1] = y;
      rawPositions[idx * 3 + 2] = z;

      restPos[idx * 3] = (u - 0.5) * 0.45;
      restPos[idx * 3 + 1] = 1.15 - v * 0.78;
      restPos[idx * 3 + 2] = -0.15 - v * 0.08;

      restNorm[idx * 3] = 0;
      restNorm[idx * 3 + 1] = 0;
      restNorm[idx * 3 + 2] = -1;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  const triList: number[] = [];
  for (let r = 0; r < segZ; r++) {
    for (let c = 0; c < segX; c++) {
      const i00 = r * cols + c;
      const i10 = i00 + 1;
      const i01 = i00 + cols;
      const i11 = i01 + 1;
      triList.push(i00, i01, i10);
      triList.push(i10, i01, i11);
    }
  }
  const rawTriangles = new Uint32Array(triList);

  const welded = weldSurfaceMesh(rawPositions, rawTriangles, 1e-4);
  const validation = validateClothMesh(welded.simPositions, welded.simTriangles);
  if (!validation.valid) {
    throw new Error(`Cultist shroud cloth mesh validation failed: ${validation.issues[0]?.message ?? 'unknown'}`);
  }

  const pinSet = new Set<number>();
  for (let c = 0; c < cols; c++) {
    pinSet.add(welded.renderToSim[c]);
  }
  const pinIndices = Array.from(pinSet).sort((a, b) => a - b);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(rawPositions.slice(), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(restNorm.slice(), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('restPosition', new THREE.BufferAttribute(restPos, 3));
  geo.setAttribute('restNormal', new THREE.BufferAttribute(restNorm, 3));
  geo.setIndex(new THREE.BufferAttribute(rawTriangles, 1));
  geo.computeVertexNormals();

  return {
    geometry: geo,
    rawPositions,
    rawTriangles,
    simPositions: welded.simPositions,
    simTriangles: welded.simTriangles,
    renderToSim: welded.renderToSim,
    pinIndices,
    uvCoords: uvs,
  };
}

/**
 * Evaluate exact wrapped world position of a Black Patti ribbon vertex `(u, vNorm)`
 * around Justice Lady's live head bone.
 */
function evalPattiWrappedVertexWorld(
  u: number,
  vNorm: number,
  headPos: THREE.Vector3,
  headQuat: THREE.Quaternion,
  breezeStrength: number,
  t: number,
  out: THREE.Vector3,
  tmpLocal: THREE.Vector3,
  tmpSide: THREE.Vector3,
): void {
  evalPattiLocalPose(u, vNorm, breezeStrength, t, tmpLocal, tmpSide);
  out.copy(tmpLocal).applyQuaternion(headQuat).add(headPos);
}

/**
 * Create the complete `NeDO` WebGPU real cloth physics system (sharing `WebGPURenderer`'s
 * `GPUDevice` with automatic zero-crash deterministic fallback on software WebGL2!).
 */
export async function createNedoClothSystem(
  scene: THREE.Scene,
  renderer: THREE.WebGPURenderer,
  materials: {
    saariMat: THREE.Material;
    pattiMat: THREE.Material;
    shroudMat: THREE.Material;
  },
  isSoftwareGl: boolean,
): Promise<NedoClothSystem> {
  // 1. Build clean welded & validated cloth meshes
  const saariData = buildSaariTrainClothGeometry(SAARI_SEG_X, SAARI_SEG_Z);
  const pattiData = buildBlackPattiClothGeometry(PATTI_CLOTH_SEG_U, PATTI_CLOTH_SEG_V);

  const saariTrainMesh = new THREE.Mesh(saariData.geometry, materials.saariMat);
  saariTrainMesh.name = 'NedoSaariTrainCloth';
  saariTrainMesh.castShadow = !isSoftwareGl;
  saariTrainMesh.receiveShadow = !isSoftwareGl;
  saariTrainMesh.frustumCulled = false;
  scene.add(saariTrainMesh);

  const pattiMesh = new THREE.Mesh(pattiData.geometry, materials.pattiMat);
  pattiMesh.name = 'NedoBlackPattiCloth';
  pattiMesh.castShadow = !isSoftwareGl;
  pattiMesh.receiveShadow = !isSoftwareGl;
  pattiMesh.frustumCulled = false;
  scene.add(pattiMesh);

  const shroudDatas = {} as Record<HeroShroudId, BuiltClothMeshData>;
  const shroudMeshes = {} as Record<HeroShroudId, THREE.Mesh>;
  for (const id of HERO_SHROUD_IDS) {
    const data = buildCultistShroudGeometry(SHROUD_SEG_X, SHROUD_SEG_Z);
    shroudDatas[id] = data;
    const mesh = new THREE.Mesh(data.geometry, materials.shroudMat);
    mesh.name = `NedoCultistShroud_${id}`;
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = !isSoftwareGl;
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    shroudMeshes[id] = mesh;
  }

  // 2. Backend Safety Guard: initialize real WebGPU `nedo-web-sim` ONLY when true WebGPU GPUDevice exists!
  let mode: 'webgpu-nedo' | 'webgl2-fallback' = 'webgl2-fallback';
  let world: World | null = null;
  let syncGroup: ThreeSyncGroup | null = null;
  let saariBody: ClothBody | null = null;
  let pattiBody: ClothBody | null = null;
  const shroudBodies: Partial<Record<HeroShroudId, ClothBody>> = {};
  const cultistTorsoCapsules: Partial<Record<HeroShroudId, Collider>> = {};
  const bindings: ThreeBinding[] = [];

  // GPU SDF colliders
  let throneBoxCollider: Collider | null = null;
  let daisBoxCollider: Collider | null = null;
  let torsoCapsule: Collider | null = null;
  let leftLegCapsule: Collider | null = null;
  let rightLegCapsule: Collider | null = null;
  const TORSO_REST_DIR: Vec3Tuple = [0, 1, 0];
  const LEG_REST_DIR: Vec3Tuple = [0, -1, 0];

  const rendererLike = renderer as unknown as ThreeRendererLike;
  const gpuDevice = !isSoftwareGl ? getWebGPUDevice(rendererLike) : undefined;

  if (gpuDevice) {
    try {
      world = await createWorld({
        device: gpuDevice,
        backend: 'webgpu',
        precision: 'auto',
        gravity: [0, -9.81, 0],
        fixedDt: 1 / 240,
        maxSubsteps: 4,
        solverIterations: 6,
        kinematicInterpolation: true,
        contact: {
          refreshMode: 'dat-exact',
          analyticSurfaceContact: true,
          bodyContactRadius: 0.008,
          bodyContactStiffness: 850,
          clothContactRadius: 0.0025,
          queryRadius: 0.015,
          restExclusionRadius: 0.016,
        },
        preloadPipelines: ['cloth', 'selfContact', 'skinning', 'analyticSurface'],
      });

      // Floor plane at y = 0.018m with realistic damp stone/water friction so cloth settles cleanly!
      world.addCollider({
        type: 'plane',
        normal: [0, 1, 0],
        offset: 0.018,
        friction: 0.72,
        label: 'mirror_floor_plane',
      });

      // Monolith throne seat base ONLY (top y = 0.60m -> >= 20cm below seated waist pins so pins NEVER embed!)
      throneBoxCollider = world.addCollider({
        type: 'box',
        center: [0, 0.30, -5.60],
        halfExtents: [0.50, 0.30, 0.36],
        friction: 0.62,
        label: 'monolith_throne_seat',
      });
      daisBoxCollider = world.addCollider({
        type: 'box',
        center: [0, 0.06, -5.55],
        halfExtents: [1.45, 0.06, 1.35],
        friction: 0.65,
        label: 'monolith_dais_box',
      });

      // Dynamic Justice Lady body SDF capsules (slightly inset so waist pin ring clears by >= 3cm!)
      torsoCapsule = world.addCollider({
        type: 'capsule',
        a: [0, 0.85, -5.4],
        b: [0, 1.40, -5.4],
        radius: 0.16,
        friction: 0.55,
        label: 'jl_torso_capsule',
      });
      leftLegCapsule = world.addCollider({
        type: 'capsule',
        a: [-0.11, 0.85, -5.4],
        b: [-0.11, 0.12, -5.4],
        radius: 0.095,
        friction: 0.55,
        label: 'jl_left_leg_capsule',
      });
      rightLegCapsule = world.addCollider({
        type: 'capsule',
        a: [0.11, 0.85, -5.4],
        b: [0.11, 0.12, -5.4],
        radius: 0.095,
        friction: 0.55,
        label: 'jl_right_leg_capsule',
      });

      // Cloth Body #1: 4.72m Heavy Handloom Black Saari Train (heavy, dignified, zero flutter!)
      saariBody = world.addCloth({
        positions: saariData.simPositions,
        triangles: saariData.simTriangles,
        pinnedVertices: saariData.pinIndices,
        material: {
          ...ClothPresets.silk,
          density: 0.28,
          triKe: 16,
          triKa: 32,
          edgeKe: 0.00045,
          strainDamping: 0.0045,
          dampingRate: 1.15,
          friction: 0.65,
          clothFriction: 0.55,
        },
        selfContact: true,
        label: 'jl_saari_train',
      });

      // Cloth Body #2: Justice Lady's Heavy Woven Cotton Black Patti Blindfold (zero pre-stress!)
      pattiBody = world.addCloth({
        positions: pattiData.simPositions,
        triangles: pattiData.simTriangles,
        pinnedVertices: pattiData.pinIndices,
        material: {
          ...ClothPresets.cotton,
          density: 0.24,
          triKe: 14,
          triKa: 28,
          edgeKe: 0.0006,
          strainDamping: 0.0045,
          dampingRate: 1.45,
          friction: 0.68,
        },
        selfContact: false,
        label: 'jl_black_patti',
      });

      const saariBinding = createThreeBinding({
        renderer: rendererLike,
        world,
        body: saariBody,
        mesh: saariTrainMesh,
        renderToSim: saariData.renderToSim,
        syncNormals: true,
        disableFrustumCulling: true,
      });
      const pattiBinding = createThreeBinding({
        renderer: rendererLike,
        world,
        body: pattiBody,
        mesh: pattiMesh,
        renderToSim: pattiData.renderToSim,
        syncNormals: true,
        disableFrustumCulling: true,
      });
      bindings.push(saariBinding, pattiBinding);

      // Cloth Bodies #3-#5: Heavy Coarse Linen Shoulder Mantles on Upright Hero Cultists (`sprinter`, `weird`, `finisher`)
      for (const id of HERO_SHROUD_IDS) {
        const sData = shroudDatas[id];
        const sBody = world.addCloth({
          positions: sData.simPositions,
          triangles: sData.simTriangles,
          pinnedVertices: sData.pinIndices,
          material: {
            ...ClothPresets.cotton,
            density: 0.34,
            triKe: 18,
            triKa: 36,
            edgeKe: 0.0009,
            strainDamping: 0.0045,
            dampingRate: 1.55,
            friction: 0.65,
          },
          selfContact: false,
          enabled: false,
          label: `cultist_shroud_${id}`,
        });
        shroudBodies[id] = sBody;

        // Per-cultist torso capsule collider so shoulder mantle drapes cleanly over the back!
        const cCol = world.addCollider({
          type: 'capsule',
          a: [0, 0.85, 0],
          b: [0, 1.45, 0],
          radius: 0.15,
          friction: 0.6,
          label: `cultist_torso_${id}`,
        });
        cCol.setEnabled(false);
        cultistTorsoCapsules[id] = cCol;

        bindings.push(
          createThreeBinding({
            renderer: rendererLike,
            world,
            body: sBody,
            mesh: shroudMeshes[id],
            renderToSim: sData.renderToSim,
            syncNormals: true,
            disableFrustumCulling: true,
          }),
        );
      }

      syncGroup = createThreeSyncGroup({
        renderer: rendererLike,
        world,
        bindings,
      });

      mode = 'webgpu-nedo';
      console.info(
        `[NeDO CLOTH] WebGPU active (SI-calibrated heavy drape) | precision=${world.precision} | ` +
          `saari=${saariBody.vertexCount}v | patti=${pattiBody.vertexCount}v`,
      );
    } catch (err) {
      console.warn('[NeDO CLOTH] WebGPU init failed, using deterministic fallback:', err);
      world?.dispose();
      world = null;
      syncGroup = null;
      mode = 'webgl2-fallback';
    }
  } else {
    console.info(
      '[NeDO CLOTH] Software WebGL2/headless fallback active (SI-calibrated heavy drape)',
    );
  }

  // Pre-allocated scratch buffers (zero per-frame GC!)
  const saariCols = SAARI_SEG_X + 1;
  const saariPinTargets = new Float32Array(saariData.pinIndices.length * 3);
  const saariSnapPos = new Float32Array(saariData.simPositions.length);

  const pattiCols = PATTI_CLOTH_SEG_U + 1;
  const pattiRows = PATTI_CLOTH_SEG_V + 1;
  const pattiPinTargets = new Float32Array(pattiData.pinIndices.length * 3);
  const pattiSnapPos = new Float32Array(pattiData.simPositions.length);

  const pattiSimU = new Float32Array(pattiData.simPositions.length / 3);
  const pattiSimVNorm = new Float32Array(pattiData.simPositions.length / 3);
  for (let r = 0; r < pattiRows; r++) {
    const vNorm = r / PATTI_CLOTH_SEG_V - 0.5;
    for (let c = 0; c < pattiCols; c++) {
      const u = c / PATTI_CLOTH_SEG_U;
      const sIdx = pattiData.renderToSim[r * pattiCols + c];
      pattiSimU[sIdx] = u;
      pattiSimVNorm[sIdx] = vNorm;
    }
  }

  const shroudPinBuffers = {} as Record<HeroShroudId, Float32Array>;
  const shroudSnapBuffers = {} as Record<HeroShroudId, Float32Array>;
  const shroudWasVisible: Record<HeroShroudId, boolean> = {
    crawler: false,
    sprinter: false,
    weird: false,
    finisher: false,
  };
  for (const id of HERO_SHROUD_IDS) {
    shroudPinBuffers[id] = new Float32Array(shroudDatas[id].pinIndices.length * 3);
    shroudSnapBuffers[id] = new Float32Array(shroudDatas[id].simPositions.length);
  }

  const _tmpV = new THREE.Vector3();
  const _tmpLocal = new THREE.Vector3();
  const _tmpSide = new THREE.Vector3();
  const _wHeadEye = new THREE.Vector3();
  const _wHeadKnot = new THREE.Vector3();
  const _pWrap = new THREE.Vector3();
  const _pPull = new THREE.Vector3();
  const _pDrop = new THREE.Vector3();
  const _pFinal = new THREE.Vector3();
  const _prevWaist = new THREE.Vector3();
  const _prevHead = new THREE.Vector3();
  const _mid: [number, number, number] = [0, 0, 0];
  const _quat: [number, number, number, number] = [0, 0, 0, 1];
  const _aArr: [number, number, number] = [0, 0, 0];
  const _bArr: [number, number, number] = [0, 0, 0];

  let lastClothT = -999;
  let pattiIsPinned = true;
  let pattiRipImpulseApplied = false;
  let clothVelocityEnergy = 0.0;
  let warmedUp = false;

  const warmupBuffers = (renderOnce: () => void) => {
    if (warmedUp) return;
    warmedUp = true;
    if (mode !== 'webgpu-nedo') return;
    const prevVis: Record<HeroShroudId, boolean> = {
      crawler: shroudMeshes.crawler.visible,
      sprinter: shroudMeshes.sprinter.visible,
      weird: shroudMeshes.weird.visible,
      finisher: shroudMeshes.finisher.visible,
    };
    for (const id of HERO_SHROUD_IDS) shroudMeshes[id].visible = true;
    renderOnce();
    for (const id of HERO_SHROUD_IDS) shroudMeshes[id].visible = prevVis[id];
  };

  /**
   * Arc-length-preserving analytical drape for Justice Lady's 4.72m Saari train.
   * Every row marches by the EXACT physical segment length `SAARI_TOTAL_LENGTH / SAARI_SEG_Z`
   * so calling `saariBody.reset(...)` NEVER introduces elastic compression snap-back!
   */
  const fillSaariDrapedPositions = (
    out: Float32Array,
    input: NedoClothStepInput,
    isSimLayout: boolean,
  ) => {
    const backX = -Math.sin(input.jlFacingYaw);
    const backZ = -Math.cos(input.jlFacingYaw);
    const rightX = Math.cos(input.jlFacingYaw);
    const rightZ = -Math.sin(input.jlFacingYaw);

    const anchorY = input.jlDead ? 0.10 : Math.max(0.32, input.jlWaistPos.y);
    const floorY = input.throneVisible && !input.jlDead ? 0.135 : 0.024;
    const endWidth = input.jlDead ? 1.62 : 1.85;
    const outdoorBreeze = input.jlDead ? 0 : input.eclipseMix * (0.28 + input.jlStandProgress * 0.55) + input.screamIntensity * 0.65;

    const rows = SAARI_SEG_Z + 1;
    const segLen = SAARI_TOTAL_LENGTH / SAARI_SEG_Z;

    // March exact arc-length centerline `(distBack, y)` from waist down to floor and trailing back!
    let curBack = 0.19;
    let curY = anchorY;

    for (let r = 0; r < rows; r++) {
      const v = r / SAARI_SEG_Z;
      if (r > 0) {
        const targetFloor = v > 0.28 && input.throneVisible && !input.jlDead ? 0.024 : floorY;
        const heightAboveFloor = Math.max(0, curY - targetFloor);
        if (heightAboveFloor > 0.008) {
          // Steep natural gravity cascade down from waist/throne onto the floor
          const dy = Math.min(heightAboveFloor, segLen * (input.jlDead ? 0.72 : 0.78));
          const dz = Math.sqrt(Math.max(0.0001, segLen * segLen - dy * dy));
          curY -= dy;
          curBack += dz;
        } else {
          curY = targetFloor;
          curBack += segLen;
        }
      }

      const width = THREE.MathUtils.lerp(0.48, endWidth, Math.pow(v, 0.85));
      for (let c = 0; c < saariCols; c++) {
        const u = c / SAARI_SEG_X;
        const sideOffset = (u - 0.5) * width;

        // Calm, heavy handloom cloth pleats (NO high-frequency buzzing; ZERO wind in Act 1 bunker!)
        const pleats = Math.cos(u * Math.PI * 5.0 + v * 2.2) * 0.014 * smoothstep(0.08, 0.45, v);
        const slowWave =
          outdoorBreeze > 0.01
            ? Math.sin(v * 5.5 - input.t * 1.15 + u * 2.4) * 0.022 * outdoorBreeze * v
            : 0;
        const y = Math.max(0.022, curY + pleats + Math.max(0, slowWave));

        const deadCurl = input.jlDead ? Math.sin(v * Math.PI * 0.78) * 0.72 : 0;
        const slowDrift =
          !input.jlDead && outdoorBreeze > 0.01
            ? Math.sin(input.t * 0.65 - v * 1.8) * 0.085 * outdoorBreeze * v * v
            : 0;

        // Gentle curved waist contour at row 0 so pinned edge clears torso capsule smoothly
        const waistBow = (1 - v) * (1 - Math.abs(u - 0.5) * 2.0) * 0.03;
        const wx = input.jlWaistPos.x + backX * (curBack + waistBow) + rightX * (sideOffset + deadCurl + slowDrift);
        const wz = input.jlWaistPos.z + backZ * (curBack + waistBow) + rightZ * (sideOffset + deadCurl + slowDrift);

        const targetIdx = isSimLayout ? saariData.renderToSim[r * saariCols + c] : r * saariCols + c;
        out[targetIdx * 3] = wx;
        out[targetIdx * 3 + 1] = y;
        out[targetIdx * 3 + 2] = wz;
      }
    }
  };

  /** Compute calm, weighty Black Patti positions (wrapped -> torn away -> settled flat on mirror sea). */
  const fillPattiFallbackPositions = (
    out: Float32Array,
    input: NedoClothStepInput,
    isSimLayout: boolean,
  ) => {
    const pullProgress = smoothstep(PATTI_UNPIN_TIME - 0.06, PATTI_UNPIN_TIME + 1.15, input.t);
    const dropProgress = smoothstep(PATTI_UNPIN_TIME + 1.25, PATTI_UNPIN_TIME + 3.8, input.t);
    const breeze = input.eclipseMix * 0.55 + input.screamIntensity * 0.6;

    _tmpSide.set(0, 1, 0).applyQuaternion(input.jlHeadQuat).normalize();
    _tmpLocal.set(0, 0, 1).applyQuaternion(input.jlHeadQuat).normalize();
    _wHeadEye.copy(input.jlHeadPos).addScaledVector(_tmpSide, 0.088).addScaledVector(_tmpLocal, 0.015);
    _wHeadKnot.copy(_wHeadEye).addScaledVector(_tmpLocal, -0.112);

    const pullDirX = input.weirdPullHandPos.x - _wHeadKnot.x;
    const pullDirY = input.weirdPullHandPos.y - _wHeadKnot.y;
    const pullDirZ = input.weirdPullHandPos.z - _wHeadKnot.z;
    const pullLen = Math.max(0.18, Math.hypot(pullDirX, pullDirY, pullDirZ));

    const dropAnchorX = _wHeadKnot.x + (pullDirX / pullLen) * (0.52 + dropProgress * 0.58);
    const dropAnchorZ = _wHeadKnot.z + (pullDirZ / pullLen) * (0.52 + dropProgress * 0.58);
    const bandHalfH = 0.025;

    for (let r = 0; r < pattiRows; r++) {
      const vNorm = r / PATTI_CLOTH_SEG_V - 0.5;
      for (let c = 0; c < pattiCols; c++) {
        const u = c / PATTI_CLOTH_SEG_U;
        evalPattiWrappedVertexWorld(
          u,
          vNorm,
          input.jlHeadPos,
          input.jlHeadQuat,
          breeze,
          input.t,
          _pWrap,
          _tmpLocal,
          _tmpSide,
        );

        if (pullProgress <= 0.0001) {
          _pFinal.copy(_pWrap);
        } else {
          const peelDelay = (1.0 - Math.abs(u - 0.5) * 2.0) * 0.34;
          const localPull = smoothstep(peelDelay * 0.3, 0.55 + peelDelay * 0.42, pullProgress);

          // Weighty, smooth tear-away cloth arc (low-frequency bend, NO buzzing!)
          const stripLen = 1.05;
          const outX = Math.cos(input.jlFacingYaw) * 0.65 + (pullDirX / pullLen) * 0.35;
          const outZ = -Math.sin(input.jlFacingYaw) * 0.65 + (pullDirZ / pullLen) * 0.35;
          const arcLift = Math.sin(u * Math.PI) * 0.14 + u * 0.08;
          const slowUndulation = Math.sin(u * 4.8 - input.t * 2.8) * 0.045 * u;
          const twist = Math.sin(u * 2.2 + 0.4) * 0.42;
          const widthY = Math.cos(twist) * vNorm * bandHalfH * 2.2;
          const widthZ = Math.sin(twist) * vNorm * bandHalfH * 1.2;

          const ripOriginX = THREE.MathUtils.lerp(_wHeadEye.x, input.weirdPullHandPos.x, 0.52);
          const ripOriginY = Math.max(_wHeadEye.y + 0.04, input.weirdPullHandPos.y + 0.12);
          const ripOriginZ = THREE.MathUtils.lerp(_wHeadEye.z, input.weirdPullHandPos.z, 0.52);

          _pPull.set(
            ripOriginX + outX * u * stripLen,
            Math.max(0.024, ripOriginY + arcLift + slowUndulation + widthY),
            ripOriginZ + outZ * u * stripLen + widthZ,
          );
          _pFinal.lerpVectors(_pWrap, _pPull, localPull);

          if (dropProgress > 0.001) {
            const dropEase = dropProgress * dropProgress;
            const gravityY = Math.max(0.020, _pFinal.y * (1 - dropEase) + 0.020 * dropEase);
            const curlAngle = u * 3.8 + 0.5;
            const flatX = dropAnchorX + Math.cos(curlAngle) * (0.14 + u * 0.32);
            const flatZ = dropAnchorZ + Math.sin(curlAngle) * (0.12 + u * 0.26);
            _pDrop.set(
              flatX + vNorm * bandHalfH * 1.8,
              gravityY,
              flatZ + Math.cos(curlAngle) * vNorm * bandHalfH * 1.5,
            );
            _pFinal.lerp(_pDrop, smoothstep(0.0, 1.0, dropProgress));
          }
        }

        const idx = isSimLayout ? pattiData.renderToSim[r * pattiCols + c] : r * pattiCols + c;
        out[idx * 3] = _pFinal.x;
        out[idx * 3 + 1] = _pFinal.y;
        out[idx * 3 + 2] = _pFinal.z;
      }
    }
  };

  /** Compute tailored heavy linen shoulder mantle vertex positions for an upright hero cultist. */
  const fillShroudPositions = (
    out: Float32Array,
    shroud: ShroudAnchorInput,
    data: BuiltClothMeshData,
    t: number,
    screamIntensity: number,
    isSimLayout: boolean,
  ) => {
    const cols = SHROUD_SEG_X + 1;
    const rows = SHROUD_SEG_Z + 1;
    const backX = -Math.sin(shroud.facingYaw);
    const backZ = -Math.cos(shroud.facingYaw);
    const rightX = Math.cos(shroud.facingYaw);
    const rightZ = -Math.sin(shroud.facingYaw);
    // Only trail back when genuinely sprinting or hit by Shot 09 shockwave!
    const motionDrag = clamp01((shroud.speedBoost - 0.45) * 1.45) + screamIntensity * 0.35;

    for (let r = 0; r < rows; r++) {
      const v = r / SHROUD_SEG_Z;
      for (let c = 0; c < cols; c++) {
        const u = c / SHROUD_SEG_X;
        const collarSag = Math.sin(u * Math.PI) * 0.035;
        const ax = THREE.MathUtils.lerp(shroud.leftShoulder.x, shroud.rightShoulder.x, u);
        const ay = THREE.MathUtils.lerp(shroud.leftShoulder.y, shroud.rightShoulder.y, u) - collarSag;
        const az = THREE.MathUtils.lerp(shroud.leftShoulder.z, shroud.rightShoulder.z, u);

        const tatter = v > 0.78 ? Math.sin(u * Math.PI * 5.0 + 0.6) * 0.045 * ((v - 0.78) / 0.22) : 0;
        const curveBack = Math.sin(u * Math.PI) * 0.04;
        const trail = (0.04 + motionDrag * 0.24) * v * v;
        const drop = (0.78 + tatter) * v * (1 - motionDrag * 0.14);
        const gentleSway =
          motionDrag > 0.05
            ? Math.sin(t * 2.2 - v * 3.2 + u * 2.0) * 0.022 * motionDrag * v
            : 0;

        const wx = ax + backX * (0.14 + curveBack + trail) + rightX * ((u - 0.5) * 0.10 * v + gentleSway);
        const wy = Math.max(0.03, ay - drop);
        const wz = az + backZ * (0.14 + curveBack + trail) + rightZ * ((u - 0.5) * 0.10 * v + gentleSway);

        const idx = isSimLayout ? data.renderToSim[r * cols + c] : r * cols + c;
        out[idx * 3] = wx;
        out[idx * 3 + 1] = wy;
        out[idx * 3 + 2] = wz;
      }
    }
  };

  /** Write pinned top-row waist targets for Justice Lady's 4.72m Saari train (smooth rear arc clearing torso). */
  const fillSaariPinTargets = (input: NedoClothStepInput) => {
    const backX = -Math.sin(input.jlFacingYaw);
    const backZ = -Math.cos(input.jlFacingYaw);
    const rightX = Math.cos(input.jlFacingYaw);
    const rightZ = -Math.sin(input.jlFacingYaw);
    const anchorY = input.jlDead ? 0.10 : Math.max(0.32, input.jlWaistPos.y);
    const waistW = 0.48;

    for (let i = 0; i < saariData.pinIndices.length; i++) {
      const u = i / Math.max(1, saariData.pinIndices.length - 1);
      const side = (u - 0.5) * waistW;
      const waistBow = (1 - Math.abs(u - 0.5) * 2.0) * 0.03;
      // 0.19..0.22m rear clearance keeps pinned waist vertices completely outside torsoCapsule & throneBox!
      saariPinTargets[i * 3] = input.jlWaistPos.x + backX * (0.19 + waistBow) + rightX * side;
      saariPinTargets[i * 3 + 1] = anchorY;
      saariPinTargets[i * 3 + 2] = input.jlWaistPos.z + backZ * (0.19 + waistBow) + rightZ * side;
    }
  };

  /** Write pinned head-wrap targets for Justice Lady's Black Patti (`t < 139.2s`). */
  const fillPattiPinTargets = (input: NedoClothStepInput) => {
    for (let i = 0; i < pattiData.pinIndices.length; i++) {
      const sIdx = pattiData.pinIndices[i];
      evalPattiWrappedVertexWorld(
        pattiSimU[sIdx],
        pattiSimVNorm[sIdx],
        input.jlHeadPos,
        input.jlHeadQuat,
        0.0,
        input.t,
        _tmpV,
        _tmpLocal,
        _tmpSide,
      );
      pattiPinTargets[i * 3] = _tmpV.x;
      pattiPinTargets[i * 3 + 1] = _tmpV.y;
      pattiPinTargets[i * 3 + 2] = _tmpV.z;
    }
  };

  const step = (input: NedoClothStepInput) => {
    const jumped = lastClothT < -100 || Math.abs(input.t - lastClothT) > 0.25;
    const safeDt = Math.min(1 / 20, Math.max(1 / 120, input.dt || 1 / 60));

    // Measure live anchor velocities + breeze for real-time spatial cloth rustle audio
    let anchorSpeed = 0;
    if (!jumped) {
      const waistSpd = _prevWaist.distanceTo(input.jlWaistPos) / safeDt;
      const headSpd = _prevHead.distanceTo(input.jlHeadPos) / safeDt;
      anchorSpeed = Math.min(1.0, waistSpd * 0.38 + headSpd * 0.18);
    }
    _prevWaist.copy(input.jlWaistPos);
    _prevHead.copy(input.jlHeadPos);

    const ripGust =
      input.t >= PATTI_UNPIN_TIME && input.t <= PATTI_UNPIN_TIME + 2.0
        ? Math.exp(-(input.t - PATTI_UNPIN_TIME) * 1.5) * 0.78
        : 0;
    const rawEnergy = clamp01(
      anchorSpeed * 0.50 +
        input.eclipseMix * (0.08 + input.jlStandProgress * 0.22) +
        input.screamIntensity * 0.65 +
        ripGust,
    );
    clothVelocityEnergy = jumped
      ? rawEnergy
      : clothVelocityEnergy + (rawEnergy - clothVelocityEnergy) * Math.min(1, safeDt * 6.0);

    const shouldPinPatti = input.t < PATTI_UNPIN_TIME;

    if (mode === 'webgpu-nedo' && world && syncGroup && saariBody && pattiBody) {
      // 1. Sync throne/dais colliders & Justice Lady's dynamic body SDF capsules (DELTA quat!)
      throneBoxCollider?.setEnabled(input.throneVisible);
      daisBoxCollider?.setEnabled(input.throneVisible);

      const syncCapsule = (
        col: Collider | null,
        restDir: Vec3Tuple,
        a: THREE.Vector3,
        b: THREE.Vector3,
        teleport: boolean,
      ) => {
        if (!col) return;
        _aArr[0] = a.x;
        _aArr[1] = a.y;
        _aArr[2] = a.z;
        _bArr[0] = b.x;
        _bArr[1] = b.y;
        _bArr[2] = b.z;
        computeCapsuleDeltaQuat(restDir, _aArr, _bArr, _mid, _quat);
        col.setTransform(_mid, _quat, teleport ? { teleport: true } : undefined);
      };

      syncCapsule(torsoCapsule, TORSO_REST_DIR, input.jlTorsoA, input.jlTorsoB, jumped);
      syncCapsule(leftLegCapsule, LEG_REST_DIR, input.jlLeftLegA, input.jlLeftLegB, jumped);
      syncCapsule(rightLegCapsule, LEG_REST_DIR, input.jlRightLegA, input.jlRightLegB, jumped);

      // 2. Saari train pins & SI-calibrated wind forces (ZERO Act 1 indoor flutter!)
      fillSaariPinTargets(input);
      if (jumped) {
        fillSaariDrapedPositions(saariSnapPos, input, true);
        saariBody.reset(saariSnapPos);
        saariBody.setPinTargets(saariData.pinIndices, saariPinTargets, { teleport: true });
      } else {
        saariBody.setPinTargets(saariData.pinIndices, saariPinTargets);
      }

      saariBody.clearForces();
      const saariForce = computeCalibratedClothWindForce(
        SAARI_MASS_KG,
        input.jlFacingYaw,
        input.t,
        input.eclipseMix,
        input.jlStandProgress,
        input.screamIntensity,
        input.jlDead,
      );
      if (saariForce[0] !== 0 || saariForce[1] !== 0 || saariForce[2] !== 0) {
        saariBody.applyForce(saariForce);
      }

      // 3. Black Patti Blindfold: pinned snug around eyes for t < 139.2s, physically UNPINNED at t >= 139.2s!
      if (jumped) {
        fillPattiFallbackPositions(pattiSnapPos, input, true);
        pattiBody.reset(pattiSnapPos);
        if (shouldPinPatti) {
          fillPattiPinTargets(input);
          for (let i = 0; i < pattiData.pinIndices.length; i++) {
            const idx = pattiData.pinIndices[i];
            pattiBody.pinVertex(
              idx,
              [pattiPinTargets[i * 3], pattiPinTargets[i * 3 + 1], pattiPinTargets[i * 3 + 2]],
              { teleport: true },
            );
          }
          pattiIsPinned = true;
          pattiRipImpulseApplied = false;
        } else {
          for (let i = 0; i < pattiData.pinIndices.length; i++) {
            pattiBody.unpinVertex(pattiData.pinIndices[i]);
          }
          pattiIsPinned = false;
          pattiRipImpulseApplied = true;
        }
      } else if (shouldPinPatti) {
        if (!pattiIsPinned) {
          fillPattiPinTargets(input);
          for (let i = 0; i < pattiData.pinIndices.length; i++) {
            const idx = pattiData.pinIndices[i];
            pattiBody.pinVertex(
              idx,
              [pattiPinTargets[i * 3], pattiPinTargets[i * 3 + 1], pattiPinTargets[i * 3 + 2]],
              { teleport: true },
            );
          }
          pattiIsPinned = true;
          pattiRipImpulseApplied = false;
        } else {
          fillPattiPinTargets(input);
          pattiBody.setPinTargets(pattiData.pinIndices, pattiPinTargets);
        }
        pattiBody.clearForces();
        const pattiWind = computeCalibratedClothWindForce(
          PATTI_MASS_KG,
          input.jlFacingYaw,
          input.t,
          input.eclipseMix,
          input.jlStandProgress,
          0,
          false,
        );
        if (pattiWind[0] !== 0 || pattiWind[1] !== 0 || pattiWind[2] !== 0) {
          pattiBody.applyForce(pattiWind);
        }
      } else {
        // Shot 09 RIP: physically unpin head wrap & apply calibrated ~1.35 m/s human-hand yank impulse!
        if (pattiIsPinned) {
          for (let i = 0; i < pattiData.pinIndices.length; i++) {
            pattiBody.unpinVertex(pattiData.pinIndices[i]);
          }
          pattiIsPinned = false;
        }
        pattiBody.clearForces();
        const outX = Math.cos(input.jlFacingYaw) * 0.6 + (input.weirdPullHandPos.x - input.jlHeadPos.x) * 0.4;
        const outY = 0.25 + (input.weirdPullHandPos.y - input.jlHeadPos.y) * 0.35;
        const outZ = -Math.sin(input.jlFacingYaw) * 0.6 + (input.weirdPullHandPos.z - input.jlHeadPos.z) * 0.4;

        if (!pattiRipImpulseApplied) {
          pattiBody.applyImpulse(computePattiRipImpulse(outX, outY, outZ, PATTI_MASS_KG));
          pattiRipImpulseApplied = true;
        }

        // Gentle SI breeze during Shot 09 shockwave so ribbon glides cleanly down to y = 0.02m
        if (input.screamIntensity > 0.05 && input.t < 141.8) {
          const pattiGust = computeCalibratedClothWindForce(
            PATTI_MASS_KG,
            input.jlFacingYaw,
            input.t,
            1.0,
            1.0,
            input.screamIntensity,
            false,
          );
          pattiBody.applyForce(pattiGust);
        }
      }

      // 4. Upright Hero Cultist Tailored Shoulder Mantles (`sprinter`, `weird`, `finisher` only!)
      for (const id of HERO_SHROUD_IDS) {
        const sIn = input.shrouds[id];
        const sBody = shroudBodies[id];
        const cCol = cultistTorsoCapsules[id] ?? null;
        const sMesh = shroudMeshes[id];
        const sData = shroudDatas[id];
        const active = id !== 'crawler' && sIn.visible;
        sMesh.visible = active;
        if (!sBody) continue;

        if (!active) {
          if (sBody.isEnabled) sBody.setEnabled(false);
          cCol?.setEnabled(false);
          shroudWasVisible[id] = false;
          continue;
        }

        const justAppeared = !shroudWasVisible[id];
        if (!sBody.isEnabled) sBody.setEnabled(true);
        cCol?.setEnabled(true);
        shroudWasVisible[id] = true;

        // Sync cultist torso capsule so shoulder mantle rests cleanly behind their back!
        syncCapsule(cCol, TORSO_REST_DIR, sIn.hipsPos, sIn.spineTop, jumped || justAppeared);

        const backX = -Math.sin(sIn.facingYaw);
        const backZ = -Math.cos(sIn.facingYaw);
        const pins = shroudPinBuffers[id];
        const pinCount = sData.pinIndices.length;
        for (let i = 0; i < pinCount; i++) {
          const u = i / Math.max(1, pinCount - 1);
          const collarSag = Math.sin(u * Math.PI) * 0.035;
          const curveBack = Math.sin(u * Math.PI) * 0.04;
          pins[i * 3] = THREE.MathUtils.lerp(sIn.leftShoulder.x, sIn.rightShoulder.x, u) + backX * (0.14 + curveBack);
          pins[i * 3 + 1] = THREE.MathUtils.lerp(sIn.leftShoulder.y, sIn.rightShoulder.y, u) - collarSag;
          pins[i * 3 + 2] = THREE.MathUtils.lerp(sIn.leftShoulder.z, sIn.rightShoulder.z, u) + backZ * (0.14 + curveBack);
        }

        if (jumped || justAppeared) {
          fillShroudPositions(shroudSnapBuffers[id], sIn, sData, input.t, input.screamIntensity, true);
          sBody.reset(shroudSnapBuffers[id]);
          sBody.setPinTargets(sData.pinIndices, pins, { teleport: true });
        } else {
          sBody.setPinTargets(sData.pinIndices, pins);
        }

        sBody.clearForces();
        // Zero idle wind; only gentle aerodynamic drag during sprint or Shot 09 shockwave!
        const dragG = clamp01((sIn.speedBoost - 0.55) * 1.1) * 0.28 + input.screamIntensity * 0.22;
        if (dragG > 0.005) {
          const fMag = SHROUD_MASS_KG * 9.81 * dragG;
          sBody.applyForce([backX * fMag, 0, backZ * fMag]);
        }
      }

      // 5. Execute single GPUCommandEncoder + queue.submit() (16 settle substeps on seek jump!)
      if (jumped) {
        syncGroup.stepAndSync(16);
      } else {
        syncGroup.advanceAndSync(safeDt);
      }
    } else {
      // Software WebGL2 / Headless deterministic cloth fallback (calm heavy drape matching GPU!)
      pattiIsPinned = shouldPinPatti;

      const sPos = saariData.geometry.getAttribute('position') as THREE.BufferAttribute;
      fillSaariDrapedPositions(sPos.array as Float32Array, input, false);
      sPos.needsUpdate = true;
      saariData.geometry.computeVertexNormals();

      const pPos = pattiData.geometry.getAttribute('position') as THREE.BufferAttribute;
      fillPattiFallbackPositions(pPos.array as Float32Array, input, false);
      pPos.needsUpdate = true;
      pattiData.geometry.computeVertexNormals();

      for (const id of HERO_SHROUD_IDS) {
        const sIn = input.shrouds[id];
        const sMesh = shroudMeshes[id];
        const active = id !== 'crawler' && sIn.visible;
        sMesh.visible = active;
        if (!active) continue;
        const sData = shroudDatas[id];
        const attr = sData.geometry.getAttribute('position') as THREE.BufferAttribute;
        fillShroudPositions(attr.array as Float32Array, sIn, sData, input.t, input.screamIntensity, false);
        attr.needsUpdate = true;
        sData.geometry.computeVertexNormals();
      }
    }

    lastClothT = input.t;
  };

  const totalSimVertices =
    saariData.simPositions.length / 3 +
    pattiData.simPositions.length / 3 +
    HERO_SHROUD_IDS.reduce((sum, id) => sum + shroudDatas[id].simPositions.length / 3, 0);

  return {
    mode,
    saariTrainMesh,
    pattiMesh,
    shroudMeshes,
    warmupBuffers,
    step,
    getClothVelocityEnergy: () => clothVelocityEnergy,
    getDiagnostics: () => ({
      backend: mode,
      activeBodies:
        2 + HERO_SHROUD_IDS.reduce((cnt, id) => cnt + (shroudMeshes[id].visible ? 1 : 0), 0),
      totalSimVertices,
      velocityEnergy: clothVelocityEnergy,
      pattiPinned: pattiIsPinned,
    }),
    dispose: () => {
      syncGroup?.dispose();
      for (const b of bindings) b.dispose();
      world?.dispose();
      scene.remove(saariTrainMesh);
      scene.remove(pattiMesh);
      saariData.geometry.dispose();
      pattiData.geometry.dispose();
      for (const id of HERO_SHROUD_IDS) {
        scene.remove(shroudMeshes[id]);
        shroudDatas[id].geometry.dispose();
      }
    },
  };
}
