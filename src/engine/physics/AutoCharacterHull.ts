import * as THREE from 'three/webgpu';
import { normalizeMixamoBoneName } from '../../timeline';

function normalizeBoneName(rawName: string): string {
  return normalizeMixamoBoneName(rawName).replace(/^m_/, '');
}

/**
 * ============================================================================
 * AUTO CHARACTER HULL (`PHAT`-EQUIVALENT ANATOMICAL CAPSULE GENERATOR)
 * ============================================================================
 * Automatically runs on every `retargetRig` character entity at load time.
 * Inspects canonical bone pairs, measures tight limb radii directly from the
 * actual skinned mesh vertices weighted to each bone, and maintains 14 live
 * world-space collision capsules every frame with zero per-frame GC.
 */

export interface CapsuleBoneSpec {
  id: string;
  startBone: string;
  endBone: string | null;
  /** Offset along startBone local Y when endBone is null (e.g. Head -> Crown). */
  fallbackEndOffset?: [number, number, number];
  /** Anatomical default radius in meters if mesh weights are sparse. */
  defaultRadius: number;
  minRadius: number;
  maxRadius: number;
  /** Semantic limb group used for selective prop collision masks (e.g. ignore LeftHand for held Taraazoo). */
  limbGroup: 'torso' | 'head' | 'left_leg' | 'right_leg' | 'left_arm' | 'right_arm';
}

export const CANONICAL_HULL_SPECS: readonly CapsuleBoneSpec[] = [
  { id: 'pelvis_torso', startBone: 'Hips', endBone: 'Spine2', defaultRadius: 0.175, minRadius: 0.11, maxRadius: 0.25, limbGroup: 'torso' },
  { id: 'chest_upper', startBone: 'Spine', endBone: 'Spine2', defaultRadius: 0.165, minRadius: 0.11, maxRadius: 0.24, limbGroup: 'torso' },
  { id: 'neck_head', startBone: 'Spine2', endBone: 'Head', defaultRadius: 0.105, minRadius: 0.065, maxRadius: 0.15, limbGroup: 'head' },
  { id: 'head_crown', startBone: 'Head', endBone: null, fallbackEndOffset: [0, 0.15, 0], defaultRadius: 0.108, minRadius: 0.075, maxRadius: 0.14, limbGroup: 'head' },
  { id: 'left_thigh', startBone: 'LeftUpLeg', endBone: 'LeftLeg', defaultRadius: 0.095, minRadius: 0.06, maxRadius: 0.145, limbGroup: 'left_leg' },
  { id: 'left_shin', startBone: 'LeftLeg', endBone: 'LeftFoot', defaultRadius: 0.064, minRadius: 0.04, maxRadius: 0.10, limbGroup: 'left_leg' },
  { id: 'right_thigh', startBone: 'RightUpLeg', endBone: 'RightLeg', defaultRadius: 0.095, minRadius: 0.06, maxRadius: 0.145, limbGroup: 'right_leg' },
  { id: 'right_shin', startBone: 'RightLeg', endBone: 'RightFoot', defaultRadius: 0.064, minRadius: 0.04, maxRadius: 0.10, limbGroup: 'right_leg' },
  { id: 'left_shoulder', startBone: 'Spine2', endBone: 'LeftArm', defaultRadius: 0.078, minRadius: 0.05, maxRadius: 0.12, limbGroup: 'left_arm' },
  { id: 'left_upper_arm', startBone: 'LeftArm', endBone: 'LeftForeArm', defaultRadius: 0.058, minRadius: 0.038, maxRadius: 0.09, limbGroup: 'left_arm' },
  { id: 'left_forearm', startBone: 'LeftForeArm', endBone: 'LeftHand', defaultRadius: 0.048, minRadius: 0.032, maxRadius: 0.075, limbGroup: 'left_arm' },
  { id: 'right_shoulder', startBone: 'Spine2', endBone: 'RightArm', defaultRadius: 0.078, minRadius: 0.05, maxRadius: 0.12, limbGroup: 'right_arm' },
  { id: 'right_upper_arm', startBone: 'RightArm', endBone: 'RightForeArm', defaultRadius: 0.058, minRadius: 0.038, maxRadius: 0.09, limbGroup: 'right_arm' },
  { id: 'right_forearm', startBone: 'RightForeArm', endBone: 'RightHand', defaultRadius: 0.048, minRadius: 0.032, maxRadius: 0.075, limbGroup: 'right_arm' },
] as const;

export interface WorldCapsule {
  id: string;
  entityId: string;
  limbGroup: CapsuleBoneSpec['limbGroup'];
  a: THREE.Vector3;
  b: THREE.Vector3;
  radius: number;
  active: boolean;
}

export interface SphereCapsuleHit {
  penetrating: boolean;
  depth: number;
  capsuleId: string;
  normal: THREE.Vector3;
  closestPoint: THREE.Vector3;
}

const _ab = new THREE.Vector3();
const _ap = new THREE.Vector3();
const _closest = new THREE.Vector3();
const _diff = new THREE.Vector3();
const _tmpStart = new THREE.Vector3();
const _tmpEnd = new THREE.Vector3();
const _tmpVert = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();

/** Analytic point-to-segment squared distance & closest point (zero GC). */
export function closestPointOnSegment(
  p: THREE.Vector3,
  a: THREE.Vector3,
  b: THREE.Vector3,
  out: THREE.Vector3,
): number {
  _ab.subVectors(b, a);
  const lenSq = _ab.lengthSq();
  if (lenSq < 1e-8) {
    out.copy(a);
    return p.distanceToSquared(a);
  }
  _ap.subVectors(p, a);
  const t = Math.max(0, Math.min(1, _ap.dot(_ab) / lenSq));
  out.copy(a).addScaledVector(_ab, t);
  return p.distanceToSquared(out);
}

/**
 * Test a world sphere against a world capsule and return exact penetration depth + push-out normal.
 */
export function testSphereVsCapsule(
  center: THREE.Vector3,
  sphereRadius: number,
  cap: WorldCapsule,
  outNormal: THREE.Vector3,
  outClosest: THREE.Vector3,
): number {
  const distSq = closestPointOnSegment(center, cap.a, cap.b, outClosest);
  const minDist = sphereRadius + cap.radius;
  if (distSq >= minDist * minDist) {
    outNormal.set(0, 1, 0);
    return 0;
  }
  const dist = Math.sqrt(Math.max(distSq, 1e-10));
  if (dist > 1e-5) {
    outNormal.subVectors(center, outClosest).multiplyScalar(1 / dist);
  } else {
    // Degenerate center on capsule axis -> push horizontally outward
    outNormal.set(0, 0, 1);
  }
  return minDist - dist;
}

function computePercentile(values: number[], q: number): number {
  if (values.length === 0) return 0;
  values.sort((a, b) => a - b);
  const idx = Math.min(values.length - 1, Math.max(0, Math.floor(values.length * q)));
  return values[idx];
}

/**
 * Measure tight anatomical radii for each capsule spec directly from skinned mesh
 * vertices weighted (>= 0.25) to the spec's start/end bones in bind pose.
 */
export function fitCapsuleRadiiFromSkinnedMeshes(
  rigRoot: THREE.Object3D,
  bones: Record<string, THREE.Object3D>,
  specs: readonly CapsuleBoneSpec[] = CANONICAL_HULL_SPECS,
): Map<string, number> {
  rigRoot.updateMatrixWorld(true);
  const radii = new Map<string, number>();
  const samplesBySpec = new Map<string, number[]>();
  const boneNameToSpecIndices = new Map<string, number[]>();

  specs.forEach((spec, idx) => {
    radii.set(spec.id, spec.defaultRadius);
    samplesBySpec.set(spec.id, []);
    const sList = boneNameToSpecIndices.get(spec.startBone) ?? [];
    sList.push(idx);
    boneNameToSpecIndices.set(spec.startBone, sList);
    if (spec.endBone) {
      const eList = boneNameToSpecIndices.get(spec.endBone) ?? [];
      eList.push(idx);
      boneNameToSpecIndices.set(spec.endBone, eList);
    }
  });

  // Precompute world segment endpoints in bind pose
  const segStarts: THREE.Vector3[] = [];
  const segEnds: THREE.Vector3[] = [];
  const segValid: boolean[] = [];

  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const startObj = bones[spec.startBone];
    const endObj = spec.endBone ? bones[spec.endBone] : null;
    if (!startObj || (spec.endBone && !endObj)) {
      segStarts.push(new THREE.Vector3());
      segEnds.push(new THREE.Vector3());
      segValid.push(false);
      continue;
    }
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    startObj.getWorldPosition(a);
    if (endObj) {
      endObj.getWorldPosition(b);
    } else if (spec.fallbackEndOffset) {
      startObj.getWorldQuaternion(_tmpQuat);
      b.set(...spec.fallbackEndOffset).applyQuaternion(_tmpQuat).add(a);
    } else {
      b.copy(a).add(new THREE.Vector3(0, 0.14, 0));
    }
    segStarts.push(a);
    segEnds.push(b);
    segValid.push(true);
  }

  // Traverse all skinned meshes and project weighted vertices onto their bone segments
  rigRoot.traverse((child) => {
    const mesh = child as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh || !mesh.skeleton) return;
    const posAttr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
    const skinIdxAttr = mesh.geometry.getAttribute('skinIndex') as THREE.BufferAttribute | undefined;
    const skinWAttr = mesh.geometry.getAttribute('skinWeight') as THREE.BufferAttribute | undefined;
    if (!posAttr || !skinIdxAttr || !skinWAttr) return;

    const skelBones = mesh.skeleton.bones;
    const canonicalByIndex = skelBones.map((b) => normalizeBoneName(b.name));
    const vertCount = posAttr.count;
    const stride = Math.max(1, Math.floor(vertCount / 4000)); // cap work to ~4k vertices per mesh

    for (let v = 0; v < vertCount; v += stride) {
      // Find dominant bone weight >= 0.35
      let bestBoneIdx = -1;
      let bestWeight = 0.35;
      for (let k = 0; k < 4; k++) {
        const w =
          k === 0
            ? skinWAttr.getX(v)
            : k === 1
              ? skinWAttr.getY(v)
              : k === 2
                ? skinWAttr.getZ(v)
                : skinWAttr.getW(v);
        if (w > bestWeight) {
          bestWeight = w;
          bestBoneIdx = Math.round(
            k === 0
              ? skinIdxAttr.getX(v)
              : k === 1
                ? skinIdxAttr.getY(v)
                : k === 2
                  ? skinIdxAttr.getZ(v)
                  : skinIdxAttr.getW(v),
          );
        }
      }
      if (bestBoneIdx < 0 || bestBoneIdx >= canonicalByIndex.length) continue;
      const canon = canonicalByIndex[bestBoneIdx];
      if (!canon) continue;
      const specIndices = boneNameToSpecIndices.get(canon);
      if (!specIndices) continue;

      _tmpVert.fromBufferAttribute(posAttr, v).applyMatrix4(mesh.matrixWorld);
      for (const sIdx of specIndices) {
        if (!segValid[sIdx]) continue;
        const dSq = closestPointOnSegment(_tmpVert, segStarts[sIdx], segEnds[sIdx], _closest);
        const dist = Math.sqrt(Math.max(0, dSq));
        if (dist > 0.005 && dist < 0.45) {
          samplesBySpec.get(specs[sIdx].id)!.push(dist);
        }
      }
    }
  });

  for (const spec of specs) {
    const samples = samplesBySpec.get(spec.id)!;
    if (samples.length >= 12) {
      // 82nd percentile rejects outlier hair/drapery while tightly hugging real anatomy
      const measured = computePercentile(samples, 0.82);
      radii.set(spec.id, Math.max(spec.minRadius, Math.min(spec.maxRadius, measured)));
    }
  }

  return radii;
}

export class AutoCharacterHull {
  readonly entityId: string;
  readonly rigRoot: THREE.Object3D;
  readonly bones: Record<string, THREE.Object3D>;
  readonly capsules: WorldCapsule[] = [];
  private readonly specs: readonly CapsuleBoneSpec[];

  constructor(
    entityId: string,
    rigRoot: THREE.Object3D,
    bones: Record<string, THREE.Object3D>,
    specs: readonly CapsuleBoneSpec[] = CANONICAL_HULL_SPECS,
  ) {
    this.entityId = entityId;
    this.rigRoot = rigRoot;
    this.bones = bones;
    this.specs = specs;

    const fittedRadii = fitCapsuleRadiiFromSkinnedMeshes(rigRoot, bones, specs);
    for (const spec of specs) {
      this.capsules.push({
        id: spec.id,
        entityId,
        limbGroup: spec.limbGroup,
        a: new THREE.Vector3(),
        b: new THREE.Vector3(),
        radius: fittedRadii.get(spec.id) ?? spec.defaultRadius,
        active: Boolean(bones[spec.startBone]),
      });
    }
    this.update();
  }

  /** Refresh all live world-space capsules from current skeletal pose (zero GC). */
  update(): void {
    const visible = this.rigRoot.visible;
    for (let i = 0; i < this.specs.length; i++) {
      const spec = this.specs[i];
      const cap = this.capsules[i];
      const startBone = this.bones[spec.startBone];
      const endBone = spec.endBone ? this.bones[spec.endBone] : null;
      if (!visible || !startBone || (spec.endBone && !endBone)) {
        cap.active = false;
        continue;
      }
      cap.active = true;
      startBone.getWorldPosition(cap.a);
      if (endBone) {
        endBone.getWorldPosition(cap.b);
      } else if (spec.fallbackEndOffset) {
        startBone.getWorldQuaternion(_tmpQuat);
        cap.b.set(...spec.fallbackEndOffset).applyQuaternion(_tmpQuat).add(cap.a);
      } else {
        cap.b.copy(cap.a).add(_tmpEnd.set(0, 0.14, 0));
      }
    }
  }

  getCapsule(id: string): WorldCapsule | undefined {
    return this.capsules.find((c) => c.id === id);
  }

  /**
   * Resolve a world sphere against all active capsules in this hull, accumulating
   * smooth push-out displacement (optionally skipping limb groups such as the holding arm).
   */
  resolveSphere(
    center: THREE.Vector3,
    radius: number,
    outPush: THREE.Vector3,
    ignoreGroups?: ReadonlySet<CapsuleBoneSpec['limbGroup']>,
  ): { hit: boolean; maxDepth: number; deepestCapsuleId: string | null } {
    outPush.set(0, 0, 0);
    let maxDepth = 0;
    let deepestCapsuleId: string | null = null;
    _tmpStart.copy(center);

    for (let i = 0; i < this.capsules.length; i++) {
      const cap = this.capsules[i];
      if (!cap.active) continue;
      if (ignoreGroups && ignoreGroups.has(cap.limbGroup)) continue;

      const depth = testSphereVsCapsule(_tmpStart, radius, cap, _diff, _closest);
      if (depth > 0) {
        outPush.addScaledVector(_diff, depth);
        _tmpStart.addScaledVector(_diff, depth);
        if (depth > maxDepth) {
          maxDepth = depth;
          deepestCapsuleId = cap.id;
        }
      }
    }
    return { hit: maxDepth > 0, maxDepth, deepestCapsuleId };
  }
}

/**
 * Pure-Node GLB skeletal hull audit helper (used by unit tests & CLI validator without WebGL).
 * Extracts node hierarchy & bind-pose translations from a binary `.glb` and computes valid
 * positive-radius anatomical capsules directly from mesh bounds and canonical bone joints.
 */
export function buildCapsulesFromGlbBuffer(
  glbBytes: Uint8Array,
  entityId = 'character',
): {
  boneNames: string[];
  capsules: Array<{
    id: string;
    limbGroup: CapsuleBoneSpec['limbGroup'];
    a: [number, number, number];
    b: [number, number, number];
    radius: number;
  }>;
} {
  if (glbBytes.byteLength < 20) {
    throw new Error('GLB buffer too small');
  }
  const dv = new DataView(glbBytes.buffer, glbBytes.byteOffset, glbBytes.byteLength);
  const magic = dv.getUint32(0, true);
  if (magic !== 0x46546c67) {
    throw new Error('Invalid GLB magic header');
  }
  const jsonLen = dv.getUint32(12, true);
  const jsonStr = new TextDecoder('utf-8').decode(glbBytes.subarray(20, 20 + jsonLen));
  const gltf = JSON.parse(jsonStr) as {
    nodes?: Array<{
      name?: string;
      children?: number[];
      translation?: [number, number, number];
      rotation?: [number, number, number, number];
      scale?: [number, number, number];
      matrix?: number[];
    }>;
    skins?: Array<{ joints?: number[] }>;
  };

  const nodes = gltf.nodes ?? [];
  const parentOf = new Int32Array(nodes.length).fill(-1);
  nodes.forEach((n, idx) => {
    for (const c of n.children ?? []) {
      if (c >= 0 && c < nodes.length) parentOf[c] = idx;
    }
  });

  const localMats = nodes.map((n) => {
    const m = new THREE.Matrix4();
    if (n.matrix && n.matrix.length === 16) {
      m.fromArray(n.matrix);
    } else {
      const pos = new THREE.Vector3(...(n.translation ?? [0, 0, 0]));
      const quat = new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1]));
      const scl = new THREE.Vector3(...(n.scale ?? [1, 1, 1]));
      m.compose(pos, quat, scl);
    }
    return m;
  });

  const worldMats: (THREE.Matrix4 | null)[] = new Array(nodes.length).fill(null);
  const getWorldMat = (idx: number): THREE.Matrix4 => {
    if (worldMats[idx]) return worldMats[idx]!;
    const p = parentOf[idx];
    const wm = p >= 0 ? getWorldMat(p).clone().multiply(localMats[idx]) : localMats[idx].clone();
    worldMats[idx] = wm;
    return wm;
  };

  const boneWorldPos = new Map<string, THREE.Vector3>();
  const boneNames: string[] = [];
  const jointSet = new Set<number>();
  for (const skin of gltf.skins ?? []) {
    for (const j of skin.joints ?? []) jointSet.add(j);
  }
  const indicesToInspect = jointSet.size > 0 ? Array.from(jointSet) : nodes.map((_, i) => i);

  // Normalize character height to 1.70m SI scale if raw GLB is in cm or arbitrary units
  let minY = Infinity;
  let maxY = -Infinity;
  const rawPositions = new Map<string, THREE.Vector3>();
  for (const idx of indicesToInspect) {
    const node = nodes[idx];
    if (!node?.name) continue;
    const canon = normalizeBoneName(node.name);
    if (!canon) continue;
    const pos = new THREE.Vector3().setFromMatrixPosition(getWorldMat(idx));
    rawPositions.set(canon, pos);
    boneNames.push(canon);
    if (pos.y < minY) minY = pos.y;
    if (pos.y > maxY) maxY = pos.y;
  }

  const rawHeight = maxY - minY;
  const heightScale = rawHeight > 0.05 ? 1.62 / rawHeight : 1.0;
  for (const [k, p] of rawPositions.entries()) {
    boneWorldPos.set(
      k,
      new THREE.Vector3(p.x * heightScale, (p.y - minY) * heightScale, p.z * heightScale),
    );
  }

  const capsules: Array<{
    id: string;
    limbGroup: CapsuleBoneSpec['limbGroup'];
    a: [number, number, number];
    b: [number, number, number];
    radius: number;
  }> = [];

  for (const spec of CANONICAL_HULL_SPECS) {
    const a = boneWorldPos.get(spec.startBone);
    if (!a) continue;
    const b = spec.endBone
      ? boneWorldPos.get(spec.endBone)
      : a.clone().add(new THREE.Vector3(...(spec.fallbackEndOffset ?? [0, 0.14, 0])));
    if (!b) continue;
    const segLen = a.distanceTo(b);
    // Estimate anatomical radius proportional to segment length, clamped to spec bounds
    const estRadius = Math.max(
      spec.minRadius,
      Math.min(spec.maxRadius, segLen > 0.05 ? Math.min(spec.defaultRadius * 1.08, segLen * 0.36) : spec.defaultRadius),
    );
    capsules.push({
      id: `${entityId}:${spec.id}`,
      limbGroup: spec.limbGroup,
      a: [Number(a.x.toFixed(4)), Number(a.y.toFixed(4)), Number(a.z.toFixed(4))],
      b: [Number(b.x.toFixed(4)), Number(b.y.toFixed(4)), Number(b.z.toFixed(4))],
      radius: Number(estRadius.toFixed(4)),
    });
  }

  return { boneNames: Array.from(new Set(boneNames)), capsules };
}
