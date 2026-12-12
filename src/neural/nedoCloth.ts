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
  type QuatTuple,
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
 * Drives 6 physical cloth bodies across `NARAH LORE 1 — (7) THE JUSTICE LADY`:
 *  1. Justice Lady's 4.85m sweeping black Saari train (`14 x 28` welded silk mesh,
 *     pinned to live `Spine`/`Hips`, colliding with floor, throne/dais boxes, and
 *     moving torso/leg SDF capsules).
 *  2. Justice Lady's Black Patti blindfold (`24 x 4` welded cotton/silk ribbon,
 *     wrapped around her `Head` eye-line with free fluttering rear knot tails for
 *     `t < 139.2s`, then PHYSICALLY UNPINNED at `t >= 139.2s` with a crisp yank
 *     force along Weird One's pull vector & 38Hz shockwave gusts onto the mirror sea).
 *  3-6. Tattered charcoal shoulder shrouds (`6 x 12` welded cotton strips) pinned to
 *     the 4 hero cultists (`crawler`, `sprinter`, `weird`, `finisher`), only stepped
 *     while each cultist is visible!
 *
 * Backend Guard:
 *  - True hardware WebGPU (`getWebGPUDevice(renderer)` valid && `!isSoftwareGl`):
 *    runs full GPU `NeDO` cloth (`precision: 'auto'`, 1 `GPUCommandEncoder`/frame).
 *  - Software WebGL2 / headless fallback: gracefully runs deterministic analytical
 *    vertex cloth simulation on the exact same welded meshes so CI & WebGL2 never crash!
 */

export const SAARI_SEG_X = 14;
export const SAARI_SEG_Z = 28;
export const PATTI_CLOTH_SEG_U = 24;
export const PATTI_CLOTH_SEG_V = 4;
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

export interface BuiltClothMeshData {
  geometry: THREE.BufferGeometry;
  rawPositions: Float32Array;
  rawTriangles: Uint32Array;
  simPositions: Float32Array;
  simTriangles: Uint32Array;
  renderToSim: Uint32Array;
  pinIndices: number[];
  /** For Black Patti: subset of `sim` vertices along the eye-wrap (cols 4..20); knot tails stay unpinned! */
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
    // 180° flip around any perpendicular axis
    let ax = Math.abs(rx) < 0.9 ? 1 : 0;
    let ay = Math.abs(rx) < 0.9 ? 0 : 1;
    let az = 0;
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
 * Pure welded cloth mesh generator for Justice Lady's 4.85m sweeping black Saari train (`14 x 28`).
 * Preserves `restPosition` & `restNormal` attributes for zero-swim bind-pose silk shading!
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

  // Rest geometry: flat trapezoid hanging slightly rearward (Z-) from y = 0.95m down to y = 0.04m
  for (let r = 0; r < rows; r++) {
    const v = r / segZ; // 0 = waist anchor -> 1 = far hem tip (4.85m)
    const width = 0.46 + (1.95 - 0.46) * Math.pow(v, 0.85);
    for (let c = 0; c < cols; c++) {
      const u = c / segX; // 0..1 across width
      const idx = r * cols + c;
      const x = (u - 0.5) * width;
      const y = Math.max(0.035, 0.96 - Math.pow(v, 0.72) * 0.925);
      const z = -0.18 - v * 4.72;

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

  // Top waist row (row === 0) pinned kinematically to Justice Lady's Spine/Hips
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
 * Pure welded cloth mesh generator for Justice Lady's Black Patti blindfold (`24 x 4`).
 * Columns `4..20` form the eye-line wrap (`pinIndices`, pinned for `t < 139.2s` and
 * physically UNPINNED at `t >= 139.2s`); columns `0..3` & `21..24` form the fluttering rear knot tails!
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

  const totalLen = 1.06;
  const bandHeight = 0.058;

  for (let r = 0; r < rows; r++) {
    const vNorm = r / segV - 0.5;
    for (let c = 0; c < cols; c++) {
      const u = c / segU;
      const idx = r * cols + c;
      const x = (u - 0.5) * totalLen;
      const y = vNorm * bandHeight;
      const z = 0;

      rawPositions[idx * 3] = x;
      rawPositions[idx * 3 + 1] = y;
      rawPositions[idx * 3 + 2] = z;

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

  // Head-wrap center columns (u in [4/24 .. 20/24]) are pinned before Shot 09 rip; knot tails stay FREE!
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
 * Pure welded cloth mesh generator for a Hero Cultist's tattered charcoal shoulder shroud (`6 x 12`).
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
    const v = r / segZ; // 0 = shoulder pin -> 1 = tattered hem (1.15m)
    const width = 0.44 + v * 0.22;
    for (let c = 0; c < cols; c++) {
      const u = c / segX;
      const idx = r * cols + c;
      // Subtle tattered jagged hem length variation at bottom edge
      const tatter = v > 0.72 ? Math.sin(u * Math.PI * 5.0 + 0.7) * 0.085 * ((v - 0.72) / 0.28) : 0;
      const x = (u - 0.5) * width;
      const y = 1.55 - (v * 1.12 + tatter);
      const z = -0.14 - v * 0.24;

      rawPositions[idx * 3] = x;
      rawPositions[idx * 3 + 1] = y;
      rawPositions[idx * 3 + 2] = z;

      restPos[idx * 3] = (u - 0.5) * 0.55;
      restPos[idx * 3 + 1] = 1.25 - v * 0.95;
      restPos[idx * 3 + 2] = -0.15 - v * 0.22;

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
 * around Justice Lady's live head bone (leaving `u < 0.16` and `u > 0.84` as rear knot tails!).
 */
function evalPattiWrappedVertexWorld(
  u: number,
  vNorm: number,
  headPos: THREE.Vector3,
  headQuat: THREE.Quaternion,
  t: number,
  out: THREE.Vector3,
  tmpLocal: THREE.Vector3,
  tmpSide: THREE.Vector3,
): void {
  const bandHalfH = 0.029;
  if (u < 0.16) {
    const tailU = (0.16 - u) / 0.16;
    const flutter = Math.sin(t * 4.4 + tailU * 4.2) * 0.016 * tailU;
    tmpLocal.set(
      -0.022 - tailU * 0.028 + flutter,
      0.088 - tailU * 0.22,
      -0.114 - tailU * 0.048 + Math.cos(t * 3.6 + tailU * 3.0) * 0.012 * tailU,
    );
    tmpSide.set(1, 0, 0);
  } else if (u > 0.84) {
    const tailU = (u - 0.84) / 0.16;
    const flutter = Math.cos(t * 4.0 + tailU * 4.6) * 0.017 * tailU;
    tmpLocal.set(
      0.022 + tailU * 0.030 + flutter,
      0.088 - tailU * 0.23,
      -0.114 - tailU * 0.052 + Math.sin(t * 3.3 + tailU * 3.2) * 0.012 * tailU,
    );
    tmpSide.set(1, 0, 0);
  } else {
    const wrapU = (u - 0.16) / 0.68;
    const theta = -Math.PI + wrapU * Math.PI * 2.0;
    const rx = 0.105;
    const rz = 0.117;
    tmpLocal.set(
      Math.sin(theta) * rx,
      0.088 + Math.sin(theta * 2.0) * 0.002,
      0.012 + Math.cos(theta) * rz,
    );
    tmpSide.set(0, 1, 0);
  }

  out.copy(tmpLocal).applyQuaternion(headQuat).add(headPos);
  tmpSide.applyQuaternion(headQuat).normalize();
  const widthFactor = u < 0.16 || u > 0.84 ? 0.64 : 1.0;
  out.addScaledVector(tmpSide, vNorm * 2.0 * bandHalfH * widthFactor);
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
        solverIterations: 5,
        kinematicInterpolation: true,
        contact: {
          refreshMode: 'dat-exact',
          analyticSurfaceContact: true,
          bodyContactRadius: 0.009,
          bodyContactStiffness: 950,
          clothContactRadius: 0.0025,
          queryRadius: 0.015,
          restExclusionRadius: 0.016,
        },
        preloadPipelines: ['cloth', 'selfContact', 'skinning', 'analyticSurface'],
      });

      // Floor plane at y = 0.018m
      world.addCollider({
        type: 'plane',
        normal: [0, 1, 0],
        offset: 0.018,
        friction: 0.55,
        label: 'mirror_floor_plane',
      });

      // Monolith throne + stepped dais box colliders (toggled when throneGroup hides!)
      throneBoxCollider = world.addCollider({
        type: 'box',
        center: [0, 0.72, -5.55],
        halfExtents: [0.58, 0.72, 0.50],
        friction: 0.45,
        label: 'monolith_throne_box',
      });
      daisBoxCollider = world.addCollider({
        type: 'box',
        center: [0, 0.14, -5.55],
        halfExtents: [1.45, 0.14, 1.35],
        friction: 0.45,
        label: 'monolith_dais_box',
      });

      // Dynamic Justice Lady body SDF capsules (bind directions: torso +Y, legs -Y)
      torsoCapsule = world.addCollider({
        type: 'capsule',
        a: [0, 0.85, -5.4],
        b: [0, 1.40, -5.4],
        radius: 0.19,
        friction: 0.42,
        label: 'jl_torso_capsule',
      });
      leftLegCapsule = world.addCollider({
        type: 'capsule',
        a: [-0.11, 0.85, -5.4],
        b: [-0.11, 0.12, -5.4],
        radius: 0.11,
        friction: 0.42,
        label: 'jl_left_leg_capsule',
      });
      rightLegCapsule = world.addCollider({
        type: 'capsule',
        a: [0.11, 0.85, -5.4],
        b: [0.11, 0.12, -5.4],
        radius: 0.11,
        friction: 0.42,
        label: 'jl_right_leg_capsule',
      });

      // Cloth Body #1: 4.85m Sweeping Black Saari Train (`silk` preset)
      saariBody = world.addCloth({
        positions: saariData.simPositions,
        triangles: saariData.simTriangles,
        pinnedVertices: saariData.pinIndices,
        material: {
          ...ClothPresets.silk,
          density: 0.14,
          strainDamping: 0.0025,
          dampingRate: 0.45,
          friction: 0.45,
        },
        selfContact: true,
        label: 'jl_saari_train',
      });

      // Cloth Body #2: Justice Lady's Unpinnable Black Patti Blindfold (`cotton`/`silk` hybrid)
      pattiBody = world.addCloth({
        positions: pattiData.simPositions,
        triangles: pattiData.simTriangles,
        pinnedVertices: pattiData.pinIndices,
        material: {
          ...ClothPresets.cotton,
          density: 0.16,
          triKe: 12,
          triKa: 24,
          edgeKe: 0.00025,
          strainDamping: 0.002,
          dampingRate: 0.35,
          friction: 0.52,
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

      // Cloth Bodies #3-#6: Tattered Charcoal Shoulder Shrouds on Hero Cultists
      for (const id of HERO_SHROUD_IDS) {
        const sData = shroudDatas[id];
        const sBody = world.addCloth({
          positions: sData.simPositions,
          triangles: sData.simTriangles,
          pinnedVertices: sData.pinIndices,
          material: {
            ...ClothPresets.cotton,
            density: 0.18,
            strainDamping: 0.0022,
            dampingRate: 0.48,
            friction: 0.5,
          },
          selfContact: false,
          enabled: false,
          label: `cultist_shroud_${id}`,
        });
        shroudBodies[id] = sBody;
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
        `[NeDO CLOTH] WebGPU active | precision=${world.precision} | bodies=6 | ` +
          `saari=${saariBody.vertexCount}v | patti=${pattiBody.vertexCount}v | shrouds=4x${shroudBodies.crawler?.vertexCount ?? 91}v`,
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
      '[NeDO CLOTH] Software WebGL2/headless fallback active | 6 welded cloth bodies (saari + patti + 4 cultist shrouds)',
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

  // Build fast lookup from simIdx -> (u, vNorm) for patti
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
    // Per nedo-web-sim rule #6: keep all cloth meshes visible during first render so Three.js allocates GPUBuffers!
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

  /** Compute analytical draped vertex positions for Justice Lady's 4.85m Saari train (for reset & WebGL2 fallback). */
  const fillSaariDrapedPositions = (
    out: Float32Array,
    input: NedoClothStepInput,
    isSimLayout: boolean,
  ) => {
    const backX = -Math.sin(input.jlFacingYaw);
    const backZ = -Math.cos(input.jlFacingYaw);
    const rightX = Math.cos(input.jlFacingYaw);
    const rightZ = -Math.sin(input.jlFacingYaw);

    const trainLen = input.jlDead ? 2.35 : THREE.MathUtils.lerp(1.75, 4.85, input.jlStandProgress);
    const anchorY = input.jlDead ? 0.11 : Math.max(0.32, input.jlWaistPos.y);
    const endWidth = input.jlDead ? 1.65 : THREE.MathUtils.lerp(1.12, 2.05, input.jlStandProgress);
    const wind = input.jlSaariWind + input.screamIntensity * 1.4;

    const rows = SAARI_SEG_Z + 1;
    for (let r = 0; r < rows; r++) {
      const v = r / SAARI_SEG_Z;
      const width = THREE.MathUtils.lerp(input.jlDead ? 0.58 : 0.46, endWidth, Math.pow(v, 0.80));
      for (let c = 0; c < saariCols; c++) {
        const u = c / SAARI_SEG_X;
        const sideOffset = (u - 0.5) * width;
        // Catenary silk cascade: drops smoothly near her waist then glides & billows across the water!
        const droop = Math.pow(v, input.jlDead ? 0.36 : 0.42);
        let y = THREE.MathUtils.lerp(anchorY, 0.024, droop);

        // Keep seated drape cleanly clearing the throne/dais steps without penetrating
        if (input.throneVisible && !input.jlDead) {
          const distBackTmp = v * trainLen;
          const stepDrop = smoothstep(0.18, 0.55, distBackTmp);
          y = Math.max(y, THREE.MathUtils.lerp(anchorY * 0.78, 0.024, stepDrop));
        }

        const billowLift =
          !input.jlDead && v > 0.14
            ? Math.sin((v - 0.14) * Math.PI * 1.35) * 0.14 * wind * input.jlStandProgress
            : 0;
        const pleats = Math.cos(u * Math.PI * 6.0 + v * 3.5) * (input.jlDead ? 0.022 : 0.024) * v;
        const gust =
          Math.sin(v * 9.8 - input.t * (3.1 + input.screamIntensity * 8.5) + u * 4.2) *
            (0.055 * wind) *
            v *
            (1 - v * 0.18) +
          pleats +
          billowLift;
        y = Math.max(0.022, y + (input.jlDead ? pleats + Math.sin(v * 5.0) * 0.015 : gust));

        const distBack = 0.14 + v * trainLen;
        const deadCurl = input.jlDead ? Math.sin(v * Math.PI * 0.82) * 0.76 : 0;
        const sway = input.jlDead
          ? deadCurl
          : Math.sin(input.t * 1.65 - v * 3.4) * (0.18 * wind) * v * v;

        const wx = input.jlWaistPos.x + backX * distBack + rightX * (sideOffset + sway);
        const wz = input.jlWaistPos.z + backZ * distBack + rightZ * (sideOffset + sway);

        const targetIdx = isSimLayout ? saariData.renderToSim[r * saariCols + c] : r * saariCols + c;
        out[targetIdx * 3] = wx;
        out[targetIdx * 3 + 1] = y;
        out[targetIdx * 3 + 2] = wz;
      }
    }
  };

  /** Compute analytical Black Patti positions (wrapped -> torn/whipping -> settled on y=0.018 mirror sea). */
  const fillPattiFallbackPositions = (
    out: Float32Array,
    input: NedoClothStepInput,
    isSimLayout: boolean,
  ) => {
    const pullProgress = smoothstep(PATTI_UNPIN_TIME - 0.08, PATTI_UNPIN_TIME + 1.08, input.t);
    const dropProgress = smoothstep(PATTI_UNPIN_TIME + 1.15, PATTI_UNPIN_TIME + 4.1, input.t);

    _tmpSide.set(0, 1, 0).applyQuaternion(input.jlHeadQuat).normalize();
    _tmpLocal.set(0, 0, 1).applyQuaternion(input.jlHeadQuat).normalize();
    _wHeadEye.copy(input.jlHeadPos).addScaledVector(_tmpSide, 0.088).addScaledVector(_tmpLocal, 0.012);
    _wHeadKnot.copy(_wHeadEye).addScaledVector(_tmpLocal, -0.118);

    const pullDirX = input.weirdPullHandPos.x - _wHeadKnot.x;
    const pullDirY = input.weirdPullHandPos.y - _wHeadKnot.y;
    const pullDirZ = input.weirdPullHandPos.z - _wHeadKnot.z;
    const pullLen = Math.max(0.18, Math.hypot(pullDirX, pullDirY, pullDirZ));

    const dropAnchorX = _wHeadKnot.x + (pullDirX / pullLen) * (0.52 + dropProgress * 0.65);
    const dropAnchorZ = _wHeadKnot.z + (pullDirZ / pullLen) * (0.52 + dropProgress * 0.65);
    const bandHalfH = 0.036;

    for (let r = 0; r < pattiRows; r++) {
      const vNorm = r / PATTI_CLOTH_SEG_V - 0.5;
      for (let c = 0; c < pattiCols; c++) {
        const u = c / PATTI_CLOTH_SEG_U;
        evalPattiWrappedVertexWorld(
          u,
          vNorm,
          input.jlHeadPos,
          input.jlHeadQuat,
          input.t,
          _pWrap,
          _tmpLocal,
          _tmpSide,
        );

        if (pullProgress <= 0.0001) {
          _pFinal.copy(_pWrap);
        } else {
          const peelDelay = (1.0 - Math.abs(u - 0.5) * 2.0) * 0.36;
          const localPull = smoothstep(peelDelay * 0.3, 0.52 + peelDelay * 0.45, pullProgress);

          // Stream torn ribbon boldly upward & outward across open green sky in 38Hz shockwave!
          const stripLen = 1.18;
          const outX = Math.cos(input.jlFacingYaw) * 0.68 + (pullDirX / pullLen) * 0.32;
          const outZ = -Math.sin(input.jlFacingYaw) * 0.68 + (pullDirZ / pullLen) * 0.32;
          const arcLift = Math.sin(u * Math.PI) * (0.16 + input.screamIntensity * 0.14) + u * 0.14;
          const shockwaveWhip =
            Math.sin(u * 10.5 - input.t * (15.0 + input.screamIntensity * 14.0)) *
            (0.085 + input.screamIntensity * 0.095) *
            u;
          const twist = Math.sin(u * 2.8 + input.t * 2.6) * 0.52;
          const widthY = Math.cos(twist) * vNorm * bandHalfH * 2.5;
          const widthZ = Math.sin(twist) * vNorm * bandHalfH * 1.5;

          const ripOriginX = THREE.MathUtils.lerp(_wHeadEye.x, input.weirdPullHandPos.x, 0.55);
          const ripOriginY = Math.max(_wHeadEye.y + 0.06, input.weirdPullHandPos.y + 0.16);
          const ripOriginZ = THREE.MathUtils.lerp(_wHeadEye.z, input.weirdPullHandPos.z, 0.55);

          _pPull.set(
            ripOriginX + outX * u * stripLen,
            Math.max(0.025, ripOriginY + arcLift + shockwaveWhip + widthY),
            ripOriginZ + outZ * u * stripLen + widthZ,
          );
          _pFinal.lerpVectors(_pWrap, _pPull, localPull);

          if (dropProgress > 0.001) {
            const gravityY = Math.max(
              0.020,
              _pFinal.y * (1 - dropProgress * dropProgress) + 0.020 * (dropProgress * dropProgress),
            );
            const curlAngle = u * 4.4 + 0.55;
            const flatX = dropAnchorX + Math.cos(curlAngle) * (0.14 + u * 0.34);
            const flatZ = dropAnchorZ + Math.sin(curlAngle) * (0.12 + u * 0.28);
            const flutterDrop =
              (1 - dropProgress) * Math.sin(input.t * 11.0 + u * 6.5) * (0.045 + input.screamIntensity * 0.04);
            _pDrop.set(
              flatX + vNorm * bandHalfH * 1.9,
              Math.max(0.020, gravityY + flutterDrop),
              flatZ + Math.cos(curlAngle) * vNorm * bandHalfH * 1.6,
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

  /** Compute analytical trailing shoulder shroud vertex positions for a hero cultist. */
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
    const speedLift = clamp01(shroud.speedBoost);

    for (let r = 0; r < rows; r++) {
      const v = r / SHROUD_SEG_Z;
      for (let c = 0; c < cols; c++) {
        const u = c / SHROUD_SEG_X;
        const ax = THREE.MathUtils.lerp(shroud.leftShoulder.x, shroud.rightShoulder.x, u);
        const ay = THREE.MathUtils.lerp(shroud.leftShoulder.y, shroud.rightShoulder.y, u) + 0.02;
        const az = THREE.MathUtils.lerp(shroud.leftShoulder.z, shroud.rightShoulder.z, u);

        const tatter = v > 0.72 ? Math.sin(u * Math.PI * 5.0 + 0.7) * 0.075 * ((v - 0.72) / 0.28) : 0;
        const trail = (0.14 + speedLift * 0.52 + screamIntensity * 0.35) * v * v;
        const drop = (1.06 + tatter) * v * (1 - speedLift * 0.32);
        const flutter =
          Math.sin(t * (4.5 + speedLift * 8.0) - v * 7.5 + u * 3.8) * (0.032 + speedLift * 0.065) * v;

        const wx = ax + backX * (0.11 + trail) + rightX * ((u - 0.5) * 0.14 * v + flutter);
        const wy = Math.max(0.025, ay - drop + Math.abs(flutter) * 0.35);
        const wz = az + backZ * (0.11 + trail) + rightZ * ((u - 0.5) * 0.14 * v + flutter);

        const idx = isSimLayout ? data.renderToSim[r * cols + c] : r * cols + c;
        out[idx * 3] = wx;
        out[idx * 3 + 1] = wy;
        out[idx * 3 + 2] = wz;
      }
    }
  };

  /** Write pinned top-row waist targets for Justice Lady's 4.85m Saari train. */
  const fillSaariPinTargets = (input: NedoClothStepInput) => {
    const backX = -Math.sin(input.jlFacingYaw);
    const backZ = -Math.cos(input.jlFacingYaw);
    const rightX = Math.cos(input.jlFacingYaw);
    const rightZ = -Math.sin(input.jlFacingYaw);
    const anchorY = input.jlDead ? 0.095 : Math.max(0.32, input.jlWaistPos.y);
    const waistW = input.jlDead ? 0.54 : 0.46;

    for (let i = 0; i < saariData.pinIndices.length; i++) {
      const u = i / Math.max(1, saariData.pinIndices.length - 1);
      const side = (u - 0.5) * waistW;
      // Maintain >= 0.14m rear clearance from torso capsule so pinned ring never embeds in collider!
      saariPinTargets[i * 3] = input.jlWaistPos.x + backX * 0.16 + rightX * side;
      saariPinTargets[i * 3 + 1] = anchorY;
      saariPinTargets[i * 3 + 2] = input.jlWaistPos.z + backZ * 0.16 + rightZ * side;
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

    // Measure live anchor velocities + wind/shockwave speed for real-time cloth rustle audio!
    let anchorSpeed = 0;
    if (!jumped) {
      const waistSpd = _prevWaist.distanceTo(input.jlWaistPos) / safeDt;
      const headSpd = _prevHead.distanceTo(input.jlHeadPos) / safeDt;
      anchorSpeed = Math.min(1.0, (waistSpd * 0.42 + headSpd * 0.22));
    }
    _prevWaist.copy(input.jlWaistPos);
    _prevHead.copy(input.jlHeadPos);

    const ripGust =
      input.t >= PATTI_UNPIN_TIME && input.t <= PATTI_UNPIN_TIME + 2.2
        ? Math.exp(-(input.t - PATTI_UNPIN_TIME) * 1.4) * 0.85
        : 0;
    const rawEnergy = clamp01(
      anchorSpeed * 0.55 +
        input.jlSaariWind * (0.14 + input.jlStandProgress * 0.24) +
        input.screamIntensity * 0.72 +
        ripGust,
    );
    clothVelocityEnergy = jumped
      ? rawEnergy
      : clothVelocityEnergy + (rawEnergy - clothVelocityEnergy) * Math.min(1, safeDt * 7.5);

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
      ) => {
        if (!col) return;
        _aArr[0] = a.x;
        _aArr[1] = a.y;
        _aArr[2] = a.z;
        _bArr[0] = b.x;
        _bArr[1] = b.y;
        _bArr[2] = b.z;
        computeCapsuleDeltaQuat(restDir, _aArr, _bArr, _mid, _quat);
        col.setTransform(_mid, _quat, jumped ? { teleport: true } : undefined);
      };

      syncCapsule(torsoCapsule, TORSO_REST_DIR, input.jlTorsoA, input.jlTorsoB);
      syncCapsule(leftLegCapsule, LEG_REST_DIR, input.jlLeftLegA, input.jlLeftLegB);
      syncCapsule(rightLegCapsule, LEG_REST_DIR, input.jlRightLegA, input.jlRightLegB);

      // 2. Saari train pins & wind/38Hz shockwave forces
      fillSaariPinTargets(input);
      if (jumped) {
        fillSaariDrapedPositions(saariSnapPos, input, true);
        saariBody.reset(saariSnapPos);
        saariBody.setPinTargets(saariData.pinIndices, saariPinTargets, { teleport: true });
      } else {
        saariBody.setPinTargets(saariData.pinIndices, saariPinTargets);
      }

      // Real physical wind + Shot 08 cross-breeze + Shot 09 38Hz shockwave gusts -> heavy blood-pool settle
      saariBody.clearForces();
      if (!input.jlDead) {
        const backX = -Math.sin(input.jlFacingYaw);
        const backZ = -Math.cos(input.jlFacingYaw);
        const crossX = Math.cos(input.jlFacingYaw);
        const crossZ = -Math.sin(input.jlFacingYaw);
        const act1Draft = (1 - input.eclipseMix) * 0.45;
        const painting2Breeze = input.eclipseMix * (1.8 + input.jlStandProgress * 3.4);
        const shockGust = input.screamIntensity * 9.5;
        const flutterOsc = Math.sin(input.t * (2.6 + input.screamIntensity * 14.0));
        const windMag = act1Draft + painting2Breeze + shockGust;
        saariBody.applyForce([
          backX * windMag + crossX * flutterOsc * (0.65 + input.screamIntensity * 4.2),
          0.35 * input.jlStandProgress + input.screamIntensity * 3.8 * Math.abs(flutterOsc),
          backZ * windMag + crossZ * flutterOsc * (0.65 + input.screamIntensity * 4.2),
        ]);
      } else {
        // Gentle downward wet blood-pool drag in Shot 10 so silk pools naturally around her corpse
        saariBody.applyForce([0, -1.2, 0]);
      }

      // 3. Black Patti Blindfold: pinned around eyes for t < 139.2s, physically UNPINNED at t >= 139.2s!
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
        // Subtle corridor draft on the unpinned fluttering rear knot tails!
        pattiBody.clearForces();
        pattiBody.applyForce([
          Math.sin(input.t * 3.8) * 0.45,
          0.12,
          -0.65 - input.eclipseMix * 1.2,
        ]);
      } else {
        // Shot 09 RIP: physically unpin ALL head vertices & inject crisp outward yank impulse!
        if (pattiIsPinned) {
          for (let i = 0; i < pattiData.pinIndices.length; i++) {
            pattiBody.unpinVertex(pattiData.pinIndices[i]);
          }
          pattiIsPinned = false;
        }
        pattiBody.clearForces();
        const yankX = input.weirdPullHandPos.x - input.jlHeadPos.x;
        const yankY = input.weirdPullHandPos.y - input.jlHeadPos.y;
        const yankZ = input.weirdPullHandPos.z - input.jlHeadPos.z;
        const yankLen = Math.max(0.15, Math.hypot(yankX, yankY, yankZ));
        const dirX = yankX / yankLen;
        const dirY = yankY / yankLen;
        const dirZ = yankZ / yankLen;

        if (!pattiRipImpulseApplied) {
          pattiBody.applyImpulse([dirX * 1.45, Math.max(0.35, dirY * 0.9 + 0.45), dirZ * 1.45]);
          pattiRipImpulseApplied = true;
        }

        // During 38Hz scream wind, whip ribbon through the air; once scream subsides, let it drape onto y=0.018!
        if (input.screamIntensity > 0.05 && input.t < 142.5) {
          const whip = Math.sin(input.t * 22.0);
          pattiBody.applyForce([
            dirX * 2.8 + whip * 2.2 * input.screamIntensity,
            1.4 * input.screamIntensity,
            dirZ * 2.8 + Math.cos(input.t * 19.0) * 1.8 * input.screamIntensity,
          ]);
        }
      }

      // 4. Hero Cultist Shoulder Shrouds (only stepped when that cultist is visible!)
      for (const id of HERO_SHROUD_IDS) {
        const sIn = input.shrouds[id];
        const sBody = shroudBodies[id];
        const sMesh = shroudMeshes[id];
        const sData = shroudDatas[id];
        sMesh.visible = sIn.visible;
        if (!sBody) continue;

        if (!sIn.visible) {
          if (sBody.isEnabled) sBody.setEnabled(false);
          shroudWasVisible[id] = false;
          continue;
        }

        const justAppeared = !shroudWasVisible[id];
        if (!sBody.isEnabled) sBody.setEnabled(true);
        shroudWasVisible[id] = true;

        const pins = shroudPinBuffers[id];
        const pinCount = sData.pinIndices.length;
        for (let i = 0; i < pinCount; i++) {
          const u = i / Math.max(1, pinCount - 1);
          pins[i * 3] = THREE.MathUtils.lerp(sIn.leftShoulder.x, sIn.rightShoulder.x, u);
          pins[i * 3 + 1] = THREE.MathUtils.lerp(sIn.leftShoulder.y, sIn.rightShoulder.y, u) + 0.02;
          pins[i * 3 + 2] = THREE.MathUtils.lerp(sIn.leftShoulder.z, sIn.rightShoulder.z, u);
        }

        if (jumped || justAppeared) {
          fillShroudPositions(shroudSnapBuffers[id], sIn, sData, input.t, input.screamIntensity, true);
          sBody.reset(shroudSnapBuffers[id]);
          sBody.setPinTargets(sData.pinIndices, pins, { teleport: true });
        } else {
          sBody.setPinTargets(sData.pinIndices, pins);
        }

        sBody.clearForces();
        const backX = -Math.sin(sIn.facingYaw);
        const backZ = -Math.cos(sIn.facingYaw);
        const billow = 0.65 + sIn.speedBoost * 3.8 + input.screamIntensity * 4.5;
        sBody.applyForce([
          backX * billow + Math.sin(input.t * 4.2 + id.length) * 0.45,
          sIn.speedBoost * 0.8 + input.screamIntensity * 1.1,
          backZ * billow,
        ]);
      }

      // 5. Execute single GPUCommandEncoder + queue.submit() (16 settle substeps on seek jump!)
      if (jumped) {
        syncGroup.stepAndSync(16);
      } else {
        syncGroup.advanceAndSync(safeDt);
      }
    } else {
      // Software WebGL2 / Headless deterministic cloth fallback (exact same 6 welded meshes!)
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
        sMesh.visible = sIn.visible;
        if (!sIn.visible) continue;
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
      for (const b of bindings) b.dispose();
      syncGroup?.dispose();
      world?.dispose();
      saariData.geometry.dispose();
      pattiData.geometry.dispose();
      for (const id of HERO_SHROUD_IDS) shroudDatas[id].geometry.dispose();
    },
  };
}
