import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import {
  BODY_PART_MASKS,
  MotionBricksSystem,
  computeBrickEnvelopeWeight,
} from './MotionBricksSystem';
import { parseBvhTextToSource } from './bvhRetarget';

function createSyntheticAnnyRig(): Record<string, THREE.Object3D> {
  const boneNames = [
    'm_Hips',
    'm_Spine',
    'm_Spine1',
    'm_Spine2',
    'm_Neck',
    'm_Head',
    'm_LeftShoulder',
    'm_LeftArm',
    'm_LeftForeArm',
    'm_LeftHand',
    'm_RightShoulder',
    'm_RightArm',
    'm_RightForeArm',
    'm_RightHand',
    'm_LeftUpLeg',
    'm_LeftLeg',
    'm_LeftFoot',
    'm_RightUpLeg',
    'm_RightLeg',
    'm_RightFoot',
  ];
  const bones: Record<string, THREE.Object3D> = {};
  for (const name of boneNames) {
    const obj = new THREE.Object3D();
    obj.name = name;
    bones[name] = obj;
  }
  return bones;
}

test('computeBrickEnvelopeWeight smoothly eases in, holds peak, and eases out', () => {
  const brick = {
    id: 'test_env',
    actorId: 'justice_lady',
    track: 'rightArm' as const,
    source: 'point_eclipse',
    startT: 10,
    endT: 20,
    easeIn: 2,
    easeOut: 2,
    weight: 0.8,
    loop: false,
    speed: 1,
    enabled: true,
  };

  assert.equal(computeBrickEnvelopeWeight(brick, 9.5), 0);
  assert.equal(computeBrickEnvelopeWeight(brick, 10.0), 0);
  const midIn = computeBrickEnvelopeWeight(brick, 11.0);
  assert.ok(midIn > 0.35 && midIn < 0.45, `Expected ~0.40 at midpoint of easeIn, got ${midIn}`);
  assert.ok(Math.abs(computeBrickEnvelopeWeight(brick, 15.0) - 0.8) < 1e-6);
  const midOut = computeBrickEnvelopeWeight(brick, 19.0);
  assert.ok(midOut > 0.35 && midOut < 0.45, `Expected ~0.40 at midpoint of easeOut, got ${midOut}`);
  assert.equal(computeBrickEnvelopeWeight(brick, 20.5), 0);
});

test('MotionBricksSystem composes independent body-part tracks without overwriting other limbs', () => {
  const bones = createSyntheticAnnyRig();
  const sys = new MotionBricksSystem([
    {
      id: 'jl_left_taraazoo',
      actorId: 'justice_lady',
      track: 'leftArm',
      source: 'hold_taraazoo',
      startT: 10,
      endT: 30,
      easeIn: 0.5,
      easeOut: 0.5,
      weight: 1.0,
      loop: false,
      speed: 1,
      enabled: true,
    },
    {
      id: 'jl_right_point',
      actorId: 'justice_lady',
      track: 'rightArm',
      source: 'point_eclipse',
      startT: 10,
      endT: 30,
      easeIn: 0.5,
      easeOut: 0.5,
      weight: 1.0,
      loop: false,
      speed: 1,
      enabled: true,
    },
  ]);

  // Pre-seed lowerBody bone with a custom pose to verify upper-body bricks NEVER overwrite legs
  const legRest = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0.1, -0.05));
  bones.m_LeftUpLeg.quaternion.copy(legRest);

  const summary = sys.evaluateActor('justice_lady', 20, bones, {}, {
    onlyOverlayTracks: true,
    useInertializer: false,
  });

  assert.deepEqual(summary.activeBrickIds.sort(), ['jl_left_taraazoo', 'jl_right_point']);
  assert.ok(bones.m_LeftArm.quaternion.angleTo(new THREE.Quaternion()) > 0.1, 'Left arm must rotate');
  assert.ok(bones.m_RightArm.quaternion.angleTo(new THREE.Quaternion()) > 0.3, 'Right arm must rotate');
  assert.ok(
    bones.m_LeftUpLeg.quaternion.angleTo(legRest) < 1e-6,
    'Lower body leg pose must remain completely untouched by leftArm/rightArm bricks',
  );

  // Verify body-part masks have zero overlap between leftArm, rightArm, and lowerBody
  for (const b of BODY_PART_MASKS.leftArm) {
    assert.equal(BODY_PART_MASKS.rightArm.has(b), false);
    assert.equal(BODY_PART_MASKS.lowerBody.has(b), false);
  }
});

test('parseBvhTextToSource parses real BVH text into canonical m_<Bone> tracks', () => {
  const sampleBvh = `HIERARCHY
ROOT Hips
{
  OFFSET 0.0 95.0 0.0
  CHANNELS 6 Xposition Yposition Zposition Zrotation Xrotation Yrotation
  JOINT Spine
  {
    OFFSET 0.0 12.0 0.0
    CHANNELS 3 Zrotation Xrotation Yrotation
    JOINT RightArm
    {
      OFFSET -18.0 24.0 0.0
      CHANNELS 3 Zrotation Xrotation Yrotation
      End Site
      {
        OFFSET -28.0 0.0 0.0
      }
    }
  }
}
MOTION
Frames: 3
Frame Time: 0.033333
0 95 0 0 0 0 0 5 0 0 15 0
0 95 0 0 0 0 0 10 0 0 30 0
0 95 0 0 0 0 0 15 0 0 45 0
`;

  const parsed = parseBvhTextToSource(sampleBvh, 'unit_test_bvh');
  assert.ok(parsed.clip.duration > 0, 'Parsed BVH clip must have positive duration');
  assert.ok(parsed.boneCount >= 3, `Expected >= 3 canonical bones, got ${parsed.boneCount}`);
  const boneNames = parsed.skeleton.bones.map((b) => b.name);
  assert.ok(boneNames.includes('m_Hips'), `Expected canonical m_Hips in ${boneNames.join(', ')}`);
  assert.ok(boneNames.includes('m_RightArm'), `Expected canonical m_RightArm in ${boneNames.join(', ')}`);
});
