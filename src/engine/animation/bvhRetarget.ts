import * as THREE from 'three/webgpu';
import { BVHLoader } from 'three/addons/loaders/BVHLoader.js';
import {
  retargetMixamoClipToAnny,
  type RetargetedClipResult,
  type SkeletonBindMap,
} from '../../retarget';

/**
 * ============================================================================
 * NATIVE `.bvh` MOTION BRICK LOADER & ANNY/MIXAMO RETARGETER (`bvhRetarget.ts`)
 * ============================================================================
 * Parses standard Biovision Hierarchy (`.bvh`) files exported from
 * `NVlabs/motionbricks`, SMPL/HumanML3D, Rokoko, or Mixamo using Three.js
 * `BVHLoader`, normalizes SMPL/MotionBricks joint aliases onto canonical
 * `m_<Bone>` Mixamo/ANNY bone names, and conjugates bind poses via our exact
 * world-space quaternion retargeter (`retargetMixamoClipToAnny`) so every BVH
 * brick scrubs deterministically with zero bone twisting!
 */

const BVH_TO_MIXAMO_ALIAS: Record<string, string> = {
  pelvis: 'Hips',
  root: 'Hips',
  hips: 'Hips',
  spine: 'Spine',
  spine1: 'Spine1',
  spine2: 'Spine2',
  spine3: 'Spine2',
  chest: 'Spine2',
  upperchest: 'Spine2',
  neck: 'Neck',
  head: 'Head',
  left_hip: 'LeftUpLeg',
  lefthip: 'LeftUpLeg',
  l_hip: 'LeftUpLeg',
  leftupleg: 'LeftUpLeg',
  leftthigh: 'LeftUpLeg',
  left_knee: 'LeftLeg',
  leftknee: 'LeftLeg',
  l_knee: 'LeftLeg',
  leftleg: 'LeftLeg',
  leftshin: 'LeftLeg',
  left_ankle: 'LeftFoot',
  leftankle: 'LeftFoot',
  l_ankle: 'LeftFoot',
  leftfoot: 'LeftFoot',
  left_foot: 'LeftToeBase',
  l_foot: 'LeftToeBase',
  lefttoebase: 'LeftToeBase',
  right_hip: 'RightUpLeg',
  righthip: 'RightUpLeg',
  r_hip: 'RightUpLeg',
  rightupleg: 'RightUpLeg',
  rightthigh: 'RightUpLeg',
  right_knee: 'RightLeg',
  rightknee: 'RightLeg',
  r_knee: 'RightLeg',
  rightleg: 'RightLeg',
  rightshin: 'RightLeg',
  right_ankle: 'RightFoot',
  rightankle: 'RightFoot',
  r_ankle: 'RightFoot',
  rightfoot: 'RightFoot',
  right_foot: 'RightToeBase',
  r_foot: 'RightToeBase',
  righttoebase: 'RightToeBase',
  left_collar: 'LeftShoulder',
  leftcollar: 'LeftShoulder',
  l_collar: 'LeftShoulder',
  leftshoulder: 'LeftShoulder',
  left_shoulder: 'LeftArm',
  l_shoulder: 'LeftArm',
  leftarm: 'LeftArm',
  leftupperarm: 'LeftArm',
  left_elbow: 'LeftForeArm',
  leftelbow: 'LeftForeArm',
  l_elbow: 'LeftForeArm',
  leftforearm: 'LeftForeArm',
  left_wrist: 'LeftHand',
  leftwrist: 'LeftHand',
  l_wrist: 'LeftHand',
  lefthand: 'LeftHand',
  right_collar: 'RightShoulder',
  rightcollar: 'RightShoulder',
  r_collar: 'RightShoulder',
  rightshoulder: 'RightShoulder',
  right_shoulder: 'RightArm',
  r_shoulder: 'RightArm',
  rightarm: 'RightArm',
  rightupperarm: 'RightArm',
  right_elbow: 'RightForeArm',
  rightelbow: 'RightForeArm',
  r_elbow: 'RightForeArm',
  rightforearm: 'RightForeArm',
  right_wrist: 'RightHand',
  rightwrist: 'RightHand',
  r_wrist: 'RightHand',
  righthand: 'RightHand',
};

export interface ParsedBvhSource {
  root: THREE.Group;
  skeleton: THREE.Skeleton;
  clip: THREE.AnimationClip;
  boneCount: number;
  frameCount: number;
  fps: number;
}

/** Map SMPL / HumanML3D / Mixamo BVH bone names to canonical `m_<Bone>` strings. */
export function canonicalizeBvhJointName(rawName: string): string {
  const stripped = rawName
    .trim()
    .replace(/^mixamorig\d*:/i, '')
    .replace(/^mixamorig/i, '')
    .replace(/^m_/i, '');
  const key = stripped.toLowerCase().replace(/[\s.-]+/g, '');
  const mapped = BVH_TO_MIXAMO_ALIAS[key] ?? BVH_TO_MIXAMO_ALIAS[stripped.toLowerCase()];
  if (mapped) return `m_${mapped}`;
  return `m_${stripped}`;
}

/**
 * Parse raw `.bvh` ASCII text via Three.js `BVHLoader`, normalizing every bone
 * and track name onto canonical `m_<Bone>` ANNY/Mixamo conventions.
 */
export function parseBvhTextToSource(bvhText: string, clipName = 'bvh_brick'): ParsedBvhSource {
  if (!bvhText.includes('HIERARCHY') || !bvhText.includes('MOTION')) {
    throw new Error(`Invalid BVH payload for "${clipName}": missing HIERARCHY or MOTION section.`);
  }

  const loader = new BVHLoader();
  const parsed = loader.parse(bvhText);
  const root = new THREE.Group();
  root.name = `BVHRoot_${clipName}`;

  if (parsed.skeleton.bones.length === 0) {
    throw new Error(`BVH "${clipName}" produced 0 bones.`);
  }

  // Build mapping from original BVH bone names -> canonical `m_<Bone>`
  const renameMap = new Map<string, string>();
  for (const bone of parsed.skeleton.bones) {
    const canon = canonicalizeBvhJointName(bone.name);
    renameMap.set(bone.name, canon);
    bone.name = canon;
  }

  root.add(parsed.skeleton.bones[0]);
  root.updateMatrixWorld(true);

  const remappedTracks: THREE.KeyframeTrack[] = [];
  for (const track of parsed.clip.tracks) {
    // BVHLoader emits tracks like `.bones[Hips].quaternion` or `Hips.position`
    const bracketMatch = track.name.match(/^\.bones\[([^\]]+)\]\.(.+)$/);
    const dotMatch = track.name.match(/^([^.]+)\.(.+)$/);
    let rawBone = '';
    let prop = '';
    if (bracketMatch) {
      rawBone = bracketMatch[1];
      prop = bracketMatch[2];
    } else if (dotMatch) {
      rawBone = dotMatch[1];
      prop = dotMatch[2];
    } else {
      continue;
    }

    const canonBone = renameMap.get(rawBone) ?? canonicalizeBvhJointName(rawBone);
    const cloned = track.clone();
    cloned.name = `${canonBone}.${prop}`;
    remappedTracks.push(cloned);
  }

  const normalizedClip = new THREE.AnimationClip(
    clipName,
    Math.max(0.05, parsed.clip.duration),
    remappedTracks,
  );

  // Extract frame count & FPS metadata directly from MOTION header if present
  const framesMatch = bvhText.match(/Frames:\s*(\d+)/i);
  const frameTimeMatch = bvhText.match(/Frame Time:\s*([0-9.eE+-]+)/i);
  const frameCount = framesMatch ? Number.parseInt(framesMatch[1], 10) : Math.max(1, remappedTracks[0]?.times.length ?? 1);
  const frameTime = frameTimeMatch ? Number.parseFloat(frameTimeMatch[1]) : 1 / 30;
  const fps = frameTime > 1e-5 ? Math.round(1 / frameTime) : 30;

  return {
    root,
    skeleton: parsed.skeleton,
    clip: normalizedClip,
    boneCount: parsed.skeleton.bones.length,
    frameCount,
    fps,
  };
}

/**
 * Parse a `.bvh` text payload and retarget it cleanly onto a target ANNY skeleton
 * using exact world-space bind-pose quaternion conjugation.
 */
export function retargetBvhTextToAnny(
  bvhText: string,
  targetBind: SkeletonBindMap,
  clipName: string,
  sampleFps = 30,
): RetargetedClipResult {
  const src = parseBvhTextToSource(bvhText, clipName);
  return retargetMixamoClipToAnny(src.root, src.clip, targetBind, clipName, { sampleFps });
}

/**
 * Fetch a `.bvh` motion brick over HTTP and retarget it onto `targetBind`.
 */
export async function loadAndRetargetBvhBrick(
  url: string,
  targetBind: SkeletonBindMap,
  clipName: string,
  sampleFps = 30,
): Promise<RetargetedClipResult> {
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Failed to fetch BVH brick "${url}" (HTTP ${resp.status}).`);
  }
  const text = await resp.text();
  return retargetBvhTextToAnny(text, targetBind, clipName, sampleFps);
}
