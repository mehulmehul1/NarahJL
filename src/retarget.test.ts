import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import {
  bakeBindPoseRestAttributes,
  extractSkeletonBindMap,
  retargetMixamoClipToAnny,
  sampleRootMotionClipTime,
  computeGroundContactCorrectionY,
} from './retarget';

// Provide browser-like `self` global for Three.js GLTFLoader in Node tsx environment
(globalThis as unknown as { self: typeof globalThis }).self = globalThis;

function loadGlbSync(relPath: string): Promise<THREE.Group> {
  const full = path.resolve(process.cwd(), relPath);
  const buf = fs.readFileSync(full);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    loader.parse(ab, '', (gltf) => resolve(gltf.scene as THREE.Group), reject);
  });
}

function loadFbxSync(relPath: string): THREE.Group {
  const full = path.resolve(process.cwd(), relPath);
  const buf = fs.readFileSync(full);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new FBXLoader();
  return loader.parse(ab, '') as THREE.Group;
}

const ALL_7_MIXAMO_CLIPS = [
  'seated_idle',
  'stand_up',
  'death_collapse',
  'crawl',
  'creepy_walk',
  'sprint',
  'hammer_smash',
] as const;

test('GATE 2: bakeBindPoseRestAttributes + exact Mixamo FBX -> ANNY retargeting on all 7 real mocap clips', async () => {
  const jlScene = await loadGlbSync('public/jlassets/models/justice_lady.glb');
  const gauntScene = await loadGlbSync('public/jlassets/models/cultist_gaunt.glb');

  // 1. Verify bind-pose restPosition / restNormal attributes for zero-swim local triplanar shading
  bakeBindPoseRestAttributes(jlScene);
  let jlMeshCount = 0;
  jlScene.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh && m.geometry) {
      jlMeshCount++;
      const pos = m.geometry.getAttribute('position');
      const restPos = m.geometry.getAttribute('restPosition');
      const restNorm = m.geometry.getAttribute('restNormal');
      assert.ok(restPos && restPos.count === pos.count, 'restPosition missing or wrong count');
      assert.ok(restNorm && restNorm.count === pos.count, 'restNormal missing or wrong count');
    }
  });
  assert.ok(jlMeshCount >= 1, 'Expected at least 1 mesh in justice_lady.glb');

  const jlBind = extractSkeletonBindMap(jlScene);
  const gauntBind = extractSkeletonBindMap(gauntScene);
  assert.ok(jlBind.orderedBones.length >= 40, `Expected >=40 ANNY bones on JL, got ${jlBind.orderedBones.length}`);
  assert.ok(jlBind.hipsRestWorldY > 0.7 && jlBind.hipsRestWorldY < 1.1);

  const seatedOffset = (55.8 - 12.7) * (jlBind.hipsRestWorldY / 99.79);
  let seatedStartY = 0;
  let standUpStartY = 0;

  // 2. Retarget all 7 Mixamo `.fbx` clips onto ANNY & verify math invariants
  for (const clipName of ALL_7_MIXAMO_CLIPS) {
    const fbx = loadFbxSync(`public/jlassets/anims/${clipName}.fbx`);
    assert.ok(fbx.animations && fbx.animations.length > 0, `No animation in ${clipName}.fbx`);

    const targetBind =
      clipName === 'seated_idle' || clipName === 'stand_up' || clipName === 'death_collapse'
        ? jlBind
        : gauntBind;

    const result = retargetMixamoClipToAnny(fbx, fbx.animations[0], targetBind, clipName, {
      sampleFps: 30,
      hipsYFloorOffsetMeters: clipName === 'seated_idle' ? seatedOffset : 0,
    });

    assert.ok(result.clip.tracks.length >= 20, `${clipName} should animate >=20 bones`);
    assert.ok(result.startHipsY > 0.05 && Number.isFinite(result.startHipsY), `${clipName} invalid startHipsY`);
    assert.ok(result.endHipsY > 0.05 && Number.isFinite(result.endHipsY), `${clipName} invalid endHipsY`);

    // Verify zero NaNs and unit-length quaternions across every bone & frame
    for (const tr of result.clip.tracks) {
      for (let i = 0; i < tr.values.length; i++) {
        assert.ok(Number.isFinite(tr.values[i]), `NaN found in ${clipName}:${tr.name}`);
      }
      if (tr.name.endsWith('.quaternion')) {
        for (let k = 0; k < tr.values.length; k += 4) {
          const len = Math.hypot(tr.values[k], tr.values[k + 1], tr.values[k + 2], tr.values[k + 3]);
          assert.ok(Math.abs(len - 1.0) < 1e-3, `Non-unit quaternion in ${clipName}:${tr.name} len=${len}`);
        }
      }
    }

    // Verify monotonic root-motion arc-length curve on locomotion clips
    if (clipName === 'crawl' || clipName === 'creepy_walk' || clipName === 'sprint') {
      assert.ok(
        result.rootMotion.totalDistance > 0.8,
        `${clipName} root motion distance too small: ${result.rootMotion.totalDistance}`,
      );
      const dists = result.rootMotion.cumulativeDist;
      for (let i = 1; i < dists.length; i++) {
        assert.ok(dists[i] >= dists[i - 1], `${clipName} rootMotion curve not monotonic`);
      }
      const midT = sampleRootMotionClipTime(result.rootMotion, result.rootMotion.totalDistance * 0.5);
      assert.ok(midT > 0 && midT < result.rootMotion.duration);
    }

    if (clipName === 'seated_idle') seatedStartY = result.startHipsY;
    if (clipName === 'stand_up') standUpStartY = result.startHipsY;
  }

  // 3. Verify grounded seated_idle -> stand_up vertical continuity (Refinement #4)
  assert.ok(
    Math.abs(seatedStartY - standUpStartY) < 0.08,
    `Expected seamless seated_idle (${seatedStartY.toFixed(3)}m) -> stand_up (${standUpStartY.toFixed(3)}m)`,
  );

  // 4. Verify lowest-joint ground contact correction lands cleanly on floorY = 0
  const bonesRecord: Record<string, THREE.Object3D> = {};
  for (const b of jlBind.orderedBones) {
    bonesRecord[b.canonical.replace(/^m_/, '')] = b.bone;
  }
  jlScene.position.set(0, 0.35, 0);
  const corr = computeGroundContactCorrectionY(jlScene, bonesRecord, 0.0, 0.05);
  assert.ok(corr < -0.2 && corr > -0.5, `Expected downward floor clamp around -0.35m, got ${corr.toFixed(3)}m`);
});
