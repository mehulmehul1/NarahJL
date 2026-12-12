import * as THREE from 'three/webgpu';
import { normalizeMixamoBoneName } from './timeline';

export interface BoneBindInfo {
  canonical: string;
  bone: THREE.Bone;
  parentCanonical: string | null;
  restLocalPos: THREE.Vector3;
  restLocalQuat: THREE.Quaternion;
  restWorldQuat: THREE.Quaternion;
  restWorldPos: THREE.Vector3;
}

export interface SkeletonBindMap {
  bonesByName: Map<string, BoneBindInfo>;
  orderedBones: BoneBindInfo[]; // topological parent-before-child order
  hipsRestWorldY: number;
}

export interface RootMotionCurve {
  duration: number;
  sampleTimes: Float32Array;
  cumulativeDist: Float32Array; // scaled meters along horizontal travel
  totalDistance: number;
}

export interface RetargetedClipResult {
  clip: THREE.AnimationClip;
  rootMotion: RootMotionCurve;
  hipsHeightScale: number;
  startHipsY: number;
  endHipsY: number;
  strikeImpactTime: number; // meaningful for hammer_smash
}

/**
 * Bake `restPosition` and `restNormal` vertex attributes onto every mesh in an ANNY character
 * hierarchy BEFORE skinning, so TSL local rest-pose triplanar shading stays 100% locked
 * to moving limbs with ZERO texture swimming (Refinement #1).
 */
export function bakeBindPoseRestAttributes(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const geo = mesh.geometry;
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && !geo.getAttribute('restPosition')) {
      const restPos = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        restPos[i * 3] = pos.getX(i);
        restPos[i * 3 + 1] = pos.getY(i);
        restPos[i * 3 + 2] = pos.getZ(i);
      }
      geo.setAttribute('restPosition', new THREE.BufferAttribute(restPos, 3));
    }
    if (norm && !geo.getAttribute('restNormal')) {
      const restNorm = new Float32Array(norm.count * 3);
      for (let i = 0; i < norm.count; i++) {
        restNorm[i * 3] = norm.getX(i);
        restNorm[i * 3 + 1] = norm.getY(i);
        restNorm[i * 3 + 2] = norm.getZ(i);
      }
      geo.setAttribute('restNormal', new THREE.BufferAttribute(restNorm, 3));
    }
  });
}

/**
 * Extract canonical parent-before-child bone bind-pose world & local transforms from any
 * Mixamo FBX or ANNY GLB skeleton.
 */
export function extractSkeletonBindMap(root: THREE.Object3D): SkeletonBindMap {
  root.updateMatrixWorld(true);
  const bonesByName = new Map<string, BoneBindInfo>();
  const orderedBones: BoneBindInfo[] = [];

  const visit = (node: THREE.Object3D, parentCanonical: string | null) => {
    let curCanonical = parentCanonical;
    if ((node as THREE.Bone).isBone) {
      const bone = node as THREE.Bone;
      const canonical = normalizeMixamoBoneName(bone.name);
      if (!bonesByName.has(canonical)) {
        const restWorldPos = new THREE.Vector3();
        const restWorldQuat = new THREE.Quaternion();
        bone.getWorldPosition(restWorldPos);
        bone.getWorldQuaternion(restWorldQuat);

        const info: BoneBindInfo = {
          canonical,
          bone,
          parentCanonical,
          restLocalPos: bone.position.clone(),
          restLocalQuat: bone.quaternion.clone().normalize(),
          restWorldQuat: restWorldQuat.normalize(),
          restWorldPos,
        };
        bonesByName.set(canonical, info);
        orderedBones.push(info);
        curCanonical = canonical;
      }
    }
    for (const child of node.children) {
      visit(child, curCanonical);
    }
  };

  visit(root, null);

  const hipsInfo = bonesByName.get('m_Hips');
  const hipsRestWorldY = hipsInfo ? Math.max(0.01, Math.abs(hipsInfo.restWorldPos.y)) : 1.0;

  return { bonesByName, orderedBones, hipsRestWorldY };
}

/** Sample a QuaternionKeyframeTrack at exact time `t` with normalized SLERP. */
function sampleQuatTrack(
  track: THREE.KeyframeTrack,
  t: number,
  out: THREE.Quaternion,
  qA: THREE.Quaternion,
  qB: THREE.Quaternion,
): THREE.Quaternion {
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
  // Binary search for segment
  let lo = 0;
  let hi = n - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= t) lo = mid;
    else hi = mid;
  }
  const dt = times[hi] - times[lo];
  const alpha = dt > 1e-6 ? (t - times[lo]) / dt : 0;
  const o0 = lo * 4;
  const o1 = hi * 4;
  qA.set(vals[o0], vals[o0 + 1], vals[o0 + 2], vals[o0 + 3]).normalize();
  qB.set(vals[o1], vals[o1 + 1], vals[o1 + 2], vals[o1 + 3]).normalize();
  return out.copy(qA).slerp(qB, alpha).normalize();
}

/** Sample a VectorKeyframeTrack at exact time `t` with linear interpolation. */
function sampleVec3Track(track: THREE.KeyframeTrack, t: number, out: THREE.Vector3): THREE.Vector3 {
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
  const dt = times[hi] - times[lo];
  const alpha = dt > 1e-6 ? (t - times[lo]) / dt : 0;
  const o0 = lo * 3;
  const o1 = hi * 3;
  return out.set(
    vals[o0] + (vals[o1] - vals[o0]) * alpha,
    vals[o0 + 1] + (vals[o1 + 1] - vals[o0 + 1]) * alpha,
    vals[o0 + 2] + (vals[o1 + 2] - vals[o0 + 2]) * alpha,
  );
}

/**
 * Exact World-Space Bind-Pose Quaternion Retargeting (`Mixamo FBX -> ANNY GLB`):
 *
 * For every shared bone b:
 *   C_b = inv(W_src_0[b]) * W_dst_0[b]
 * At every resampled frame k:
 *   W_src[b](k) = W_src[parent](k) * q_src_local[b](k)
 *   W_dst[b](k) = W_src[b](k) * C_b
 *   q_dst_local[b](k) = inv(W_dst[parent](k)) * W_dst[b](k)
 *
 * Also retargets full scaled `m_Hips.position.y` (`H_anny / H_fbx`) and extracts
 * exact arc-length XZ root-motion curves so footsteps lock 1:1 to the floor!
 */
export function retargetMixamoClipToAnny(
  fbxRoot: THREE.Object3D,
  rawClip: THREE.AnimationClip,
  targetBind: SkeletonBindMap,
  clipName: string,
  options?: {
    sampleFps?: number;
    hipsYFloorOffsetMeters?: number; // shifts seated_idle so it aligns seamlessly with stand_up start
  },
): RetargetedClipResult {
  const srcBind = extractSkeletonBindMap(fbxRoot);
  const fps = options?.sampleFps ?? 30;
  const duration = Math.max(0.05, rawClip.duration);
  const numFrames = Math.max(2, Math.round(duration * fps) + 1);
  const sampleTimes = new Float32Array(numFrames);
  for (let k = 0; k < numFrames; k++) {
    sampleTimes[k] = (k / (numFrames - 1)) * duration;
  }

  // Index source clip tracks by canonical `m_<Bone>`
  const srcQuatTracks = new Map<string, THREE.KeyframeTrack>();
  let srcHipsPosTrack: THREE.KeyframeTrack | null = null;
  for (const tr of rawClip.tracks) {
    const norm = normalizeMixamoBoneName(tr.name);
    if (norm.endsWith('.quaternion')) {
      srcQuatTracks.set(norm.slice(0, -'.quaternion'.length), tr);
    } else if (norm === 'm_Hips.position') {
      srcHipsPosTrack = tr;
    }
  }

  // Precompute fixed bind-pose conjugation C_b = inv(W_src_0[b]) * W_dst_0[b]
  const conjByBone = new Map<string, THREE.Quaternion>();
  for (const dstInfo of targetBind.orderedBones) {
    const srcInfo = srcBind.bonesByName.get(dstInfo.canonical);
    if (srcInfo) {
      const c = srcInfo.restWorldQuat.clone().invert().multiply(dstInfo.restWorldQuat).normalize();
      conjByBone.set(dstInfo.canonical, c);
    }
  }

  // Hip height scale ratio (ANNY meters / Mixamo cm)
  const hipsHeightScale = targetBind.hipsRestWorldY / Math.max(0.01, srcBind.hipsRestWorldY);
  const hipsYOffset = options?.hipsYFloorOffsetMeters ?? 0;

  // Allocate output arrays for every target bone that has a source match
  const animatedTargetBones = targetBind.orderedBones.filter((b) => conjByBone.has(b.canonical));
  const outQuatArrays = new Map<string, Float32Array>();
  for (const b of animatedTargetBones) {
    outQuatArrays.set(b.canonical, new Float32Array(numFrames * 4));
  }
  const outHipsPos = new Float32Array(numFrames * 3);
  const cumulativeDist = new Float32Array(numFrames);

  // Reusable scratch variables
  const srcWorldQ = new Map<string, THREE.Quaternion>();
  const dstWorldQ = new Map<string, THREE.Quaternion>();
  const qSample = new THREE.Quaternion();
  const qA = new THREE.Quaternion();
  const qB = new THREE.Quaternion();
  const qParentInv = new THREE.Quaternion();
  const qLocalOut = new THREE.Quaternion();
  const vHips = new THREE.Vector3();
  const prevHipsXZ = new THREE.Vector2();
  const identityQ = new THREE.Quaternion();

  // Track RightHand downward strike velocity to detect exact impact frame for hammer_smash
  let startHipsY = targetBind.hipsRestWorldY;
  let endHipsY = targetBind.hipsRestWorldY;
  let strikeImpactTime = duration * 0.48;
  let bestDownScore = -Infinity;

  // Temporary vectors to estimate RightArm/ForeArm downward pitch in world space
  const _armDir = new THREE.Vector3();

  for (let k = 0; k < numFrames; k++) {
    const t = sampleTimes[k];

    // 1. Forward kinematics on source FBX skeleton to get W_src[b](k)
    srcWorldQ.clear();
    for (const sInfo of srcBind.orderedBones) {
      const tr = srcQuatTracks.get(sInfo.canonical);
      if (tr) {
        sampleQuatTrack(tr, t, qSample, qA, qB);
      } else {
        qSample.copy(sInfo.restLocalQuat);
      }
      const pWorld = sInfo.parentCanonical ? srcWorldQ.get(sInfo.parentCanonical) ?? identityQ : identityQ;
      const wQ = pWorld.clone().multiply(qSample).normalize();
      srcWorldQ.set(sInfo.canonical, wQ);
    }

    // 2. Conjugate into target ANNY world space, then convert into target parent local space
    dstWorldQ.clear();
    for (const dInfo of targetBind.orderedBones) {
      const conj = conjByBone.get(dInfo.canonical);
      const sW = srcWorldQ.get(dInfo.canonical);
      const pDstW = dInfo.parentCanonical ? dstWorldQ.get(dInfo.parentCanonical) ?? identityQ : identityQ;

      let dW: THREE.Quaternion;
      if (conj && sW) {
        dW = sW.clone().multiply(conj).normalize();
      } else {
        dW = pDstW.clone().multiply(dInfo.restLocalQuat).normalize();
      }
      dstWorldQ.set(dInfo.canonical, dW);

      const outArr = outQuatArrays.get(dInfo.canonical);
      if (outArr) {
        qParentInv.copy(pDstW).invert();
        qLocalOut.copy(qParentInv).multiply(dW).normalize();

        // Hemisphere alignment with previous frame so quaternion SLERP never flips 360 deg
        if (k > 0) {
          const prevIdx = (k - 1) * 4;
          const dot =
            qLocalOut.x * outArr[prevIdx] +
            qLocalOut.y * outArr[prevIdx + 1] +
            qLocalOut.z * outArr[prevIdx + 2] +
            qLocalOut.w * outArr[prevIdx + 3];
          if (dot < 0) {
            qLocalOut.set(-qLocalOut.x, -qLocalOut.y, -qLocalOut.z, -qLocalOut.w);
          }
        }

        const idx = k * 4;
        outArr[idx] = qLocalOut.x;
        outArr[idx + 1] = qLocalOut.y;
        outArr[idx + 2] = qLocalOut.z;
        outArr[idx + 3] = qLocalOut.w;
      }
    }

    // 3. Scaled vertical Hips.position.y + arc-length XZ root-motion integration
    if (srcHipsPosTrack) {
      sampleVec3Track(srcHipsPosTrack, t, vHips);
      const scaledY = vHips.y * hipsHeightScale + hipsYOffset;
      const clampedY = Math.max(0.06, scaledY);
      outHipsPos[k * 3] = 0;
      outHipsPos[k * 3 + 1] = clampedY;
      outHipsPos[k * 3 + 2] = 0;
      if (k === 0) {
        startHipsY = clampedY;
        prevHipsXZ.set(vHips.x * hipsHeightScale, vHips.z * hipsHeightScale);
        cumulativeDist[0] = 0;
      } else {
        const curX = vHips.x * hipsHeightScale;
        const curZ = vHips.z * hipsHeightScale;
        const stepDist = Math.hypot(curX - prevHipsXZ.x, curZ - prevHipsXZ.y);
        // Ignore single-frame loop-wrap jumps if any
        cumulativeDist[k] = cumulativeDist[k - 1] + (stepDist < 0.45 ? stepDist : 0);
        prevHipsXZ.set(curX, curZ);
      }
      if (k === numFrames - 1) endHipsY = clampedY;
    } else {
      outHipsPos[k * 3] = 0;
      outHipsPos[k * 3 + 1] = targetBind.hipsRestWorldY;
      outHipsPos[k * 3 + 2] = 0;
      cumulativeDist[k] = 0;
    }

    // 4. Detect downward hammer impact frame (when RightForeArm swings forward & down)
    if (clipName === 'hammer_smash') {
      const rArmW = srcWorldQ.get('m_RightForeArm') ?? srcWorldQ.get('m_RightArm');
      if (rArmW && t > duration * 0.25 && t < duration * 0.78) {
        _armDir.set(0, 1, 0).applyQuaternion(rArmW);
        // Forward (+Z) and downward (-Y) score peaks right at impact
        const score = _armDir.z * 0.85 - _armDir.y * 0.75;
        if (score > bestDownScore) {
          bestDownScore = score;
          strikeImpactTime = t;
        }
      }
    }
  }

  // Assemble Three.js AnimationClip targeting canonical `m_<Bone>` names
  const tracks: THREE.KeyframeTrack[] = [];
  tracks.push(new THREE.VectorKeyframeTrack('m_Hips.position', Array.from(sampleTimes), Array.from(outHipsPos)));
  for (const b of animatedTargetBones) {
    const arr = outQuatArrays.get(b.canonical);
    if (arr) {
      tracks.push(
        new THREE.QuaternionKeyframeTrack(`${b.canonical}.quaternion`, Array.from(sampleTimes), Array.from(arr)),
      );
    }
  }

  const totalDistance = cumulativeDist[numFrames - 1];
  return {
    clip: new THREE.AnimationClip(clipName, duration, tracks),
    rootMotion: {
      duration,
      sampleTimes,
      cumulativeDist,
      totalDistance,
    },
    hipsHeightScale,
    startHipsY,
    endHipsY,
    strikeImpactTime,
  };
}

/**
 * Map actual world horizontal distance traveled (meters) to exact clip time via the extracted
 * Mixamo root-motion arc-length curve (guarantees 1:1 non-sliding footsteps!).
 */
export function sampleRootMotionClipTime(curve: RootMotionCurve, distanceMeters: number): number {
  if (curve.totalDistance <= 0.05 || curve.sampleTimes.length < 2) {
    return (distanceMeters * 0.85) % Math.max(0.1, curve.duration);
  }
  const d = ((distanceMeters % curve.totalDistance) + curve.totalDistance) % curve.totalDistance;
  const dists = curve.cumulativeDist;
  const times = curve.sampleTimes;
  let lo = 0;
  let hi = dists.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (dists[mid] <= d) lo = mid;
    else hi = mid;
  }
  const span = dists[hi] - dists[lo];
  const alpha = span > 1e-6 ? (d - dists[lo]) / span : 0;
  return times[lo] + (times[hi] - times[lo]) * alpha;
}

const _jointPos = new THREE.Vector3();
const GROUND_CONTACT_JOINTS = [
  'LeftFoot',
  'RightFoot',
  'LeftToeBase',
  'RightToeBase',
  'LeftHand',
  'RightHand',
  'LeftForeArm',
  'RightForeArm',
  'LeftLeg',
  'RightLeg',
  'Hips',
  'Head',
] as const;

/**
 * Lowest-joint ground contact clamp (Refinement #4):
 * Computes the lowest world Y across feet, toes, knees, hands, hips, and head relative to
 * the actor's root Y, returning the exact vertical lift needed so crawling palms, running feet,
 * and collapsing limbs kiss the planar floor (`floorY`) cleanly without floating or sinking.
 */
export function computeGroundContactCorrectionY(
  actorRoot: THREE.Object3D,
  bones: Record<string, THREE.Object3D>,
  floorY: number,
  soleOffset = 0.045,
): number {
  actorRoot.updateMatrixWorld(true);
  let minY = Infinity;
  for (const name of GROUND_CONTACT_JOINTS) {
    const b = bones[name];
    if (!b) continue;
    b.getWorldPosition(_jointPos);
    const pad = name.includes('Toe') ? soleOffset * 0.5 : name.includes('Hand') ? soleOffset * 0.65 : soleOffset;
    const contactY = _jointPos.y - pad;
    if (contactY < minY) minY = contactY;
  }
  if (!Number.isFinite(minY)) return 0;
  return floorY - minY;
}

const _evalQ = new THREE.Quaternion();
const _evalQA = new THREE.Quaternion();
const _evalQB = new THREE.Quaternion();
const _evalV = new THREE.Vector3();

/**
 * Direct deterministic AnimationClip evaluator (zero AnimationMixer cache-skip bugs on pause/scrub!):
 * - When `blendWeight >= 0.999`, writes sampled bone rotations & Hips position directly onto `bones`.
 * - When `0 < blendWeight < 0.999`, smoothly SLERPs/LERPs onto the already-evaluated primary pose!
 */
export function evaluateRetargetedClipOntoBones(
  clip: THREE.AnimationClip,
  time: number,
  bones: Record<string, THREE.Object3D>,
  blendWeight = 1.0,
): void {
  const w = Math.max(0, Math.min(1, blendWeight));
  if (w <= 0.0005) return;
  const dur = Math.max(0.01, clip.duration);
  const t = Math.max(0, Math.min(dur, time));

  for (let i = 0; i < clip.tracks.length; i++) {
    const tr = clip.tracks[i];
    const dotIdx = tr.name.indexOf('.');
    if (dotIdx < 0) continue;
    const boneKey = tr.name.slice(0, dotIdx);
    const prop = tr.name.slice(dotIdx + 1);
    const bone = bones[boneKey];
    if (!bone) continue;

    if (prop === 'quaternion') {
      sampleQuatTrack(tr, t, _evalQ, _evalQA, _evalQB);
      if (w >= 0.999) {
        bone.quaternion.copy(_evalQ);
      } else {
        bone.quaternion.slerp(_evalQ, w).normalize();
      }
    } else if (prop === 'position') {
      sampleVec3Track(tr, t, _evalV);
      if (w >= 0.999) {
        bone.position.copy(_evalV);
      } else {
        bone.position.lerp(_evalV, w);
      }
    }
  }
}

