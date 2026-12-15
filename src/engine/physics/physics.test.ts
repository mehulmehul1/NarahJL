import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three/webgpu';
import {
  buildCapsulesFromGlbBuffer,
  UnifiedCollisionWorld,
  PhysicalSet,
  resolveTaraazooAntiClip,
  type TaraazooAntiClipState,
} from './index';

test('AutoCharacterHull derives anatomical capsules directly from real justice_lady.glb mesh vertices', () => {
  const glbPath = path.resolve(process.cwd(), 'public/jlassets/models/justice_lady.glb');
  assert.ok(fs.existsSync(glbPath), 'Expected public/jlassets/models/justice_lady.glb to exist');
  const buf = fs.readFileSync(glbPath);
  const { capsules } = buildCapsulesFromGlbBuffer(buf);

  assert.ok(
    capsules.length >= 10,
    `Expected >= 10 anatomical capsules derived from justice_lady.glb, got ${capsules.length}`,
  );
  for (const c of capsules) {
    assert.ok(Number.isFinite(c.radius) && c.radius >= 0.03 && c.radius <= 0.45, `Invalid radius on ${c.id}: ${c.radius}`);
    assert.ok(Number.isFinite(c.a[1]) && Number.isFinite(c.b[1]), `Non-finite endpoints on ${c.id}`);
  }
  const limbGroups = new Set(capsules.map((c) => c.limbGroup));
  assert.ok(limbGroups.has('torso'), 'Expected torso capsule');
  assert.ok(limbGroups.has('left_leg') || limbGroups.has('right_leg'), 'Expected leg capsules');
});

test('UnifiedCollisionWorld raycast, queryGroundHeight, snapObjectToSurface, and auditStaticOverlaps work accurately', () => {
  const set = new PhysicalSet();
  set.registerNarahChamberDefaults();

  // Ground height on open mirror floor (z = 2.0) should be y = 0.0
  const floorHit = set.world.queryGroundHeight(0, 2.0, 10);
  assert.equal(floorHit.hit, true);
  assert.ok(Math.abs(floorHit.y - 0.0) < 1e-4, `Expected floor y=0, got ${floorHit.y}`);

  // Ground height over throne dais (x = 1.2, z = -4.5) should hit dais top y = 0.24
  const daisHit = set.world.queryGroundHeight(1.2, -4.5, 10);
  assert.equal(daisHit.hit, true);
  assert.ok(Math.abs(daisHit.y - 0.24) < 1e-3, `Expected dais y=0.24, got ${daisHit.y}`);

  // Ground height over throne seat (x = 0, z = -5.5) should hit seat top y = 0.72
  const seatHit = set.world.queryGroundHeight(0, -5.5, 10);
  assert.equal(seatHit.hit, true);
  assert.ok(Math.abs(seatHit.y - 0.72) < 1e-3, `Expected throne seat y=0.72, got ${seatHit.y}`);

  // Snap a floating 0.6m cube onto the dais -> bottom sits flush at y = 0.24 (center at y = 0.54)
  const prop = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.6, 0.4));
  prop.position.set(1.2, 4.0, -4.5);
  const snapped = set.world.snapObjectToSurface('floating_prop', prop);
  assert.equal(snapped.snapped, true);
  assert.ok(Math.abs(prop.position.y - 0.54) < 0.02, `Expected snapped cube center y~0.54, got ${prop.position.y}`);

  // Clean chamber defaults have zero static solid overlaps
  assert.equal(set.world.auditStaticOverlaps().length, 0);

  // Adding an overlapping solid box on top of the throne seat triggers overlap detection
  set.world.registerStatic({
    id: 'bad_overlap_crate',
    entityId: 'bad_crate',
    label: 'Overlapping Crate',
    layer: 'prop',
    shape: { kind: 'box', min: [-0.3, 0.3, -5.8], max: [0.3, 0.9, -5.2] },
    enabled: true,
  });
  const overlaps = set.world.auditStaticOverlaps();
  assert.ok(overlaps.length >= 1, 'Expected auditStaticOverlaps to flag embedded crate');

  set.dispose();
});

test('resolveTaraazooAntiClip deflects iron scale pans away from throne seat and character capsules', () => {
  const world = new UnifiedCollisionWorld();
  world.registerStatic({
    id: 'throne_seat',
    entityId: 'throne_monolith',
    label: 'Throne Seat',
    layer: 'furniture',
    shape: { kind: 'box', min: [-0.82, 0.24, -6.28], max: [0.82, 0.72, -5.06] },
    enabled: true,
  });

  // Construct minimal Taraazoo hierarchy with left pan embedded inside the throne seat corner
  const root = new THREE.Group();
  root.position.set(0.76, 0.92, -5.4);
  const pendulum = new THREE.Group();
  const beamGroup = new THREE.Group();
  const leftPan = new THREE.Group();
  leftPan.position.set(-0.22, 0, 0); // bowl sits at world (0.54, 0.68, -5.4) -> inside seat box!
  const rightPan = new THREE.Group();
  rightPan.position.set(0.22, 0, 0);

  beamGroup.add(leftPan, rightPan);
  pendulum.add(beamGroup);
  root.add(pendulum);

  const state: TaraazooAntiClipState = {
    deflectionAngleZ: 0,
    deflectionAngleX: 0,
    leftPanLiftY: 0,
    rightPanLiftY: 0,
    activeDeflections: 0,
    lastHitSource: null,
    maxPushCm: 0,
  };

  resolveTaraazooAntiClip(world, { root, pendulum, beamGroup, leftPan, rightPan }, 'justice_lady', state, 1 / 60);

  assert.ok(state.activeDeflections >= 1, 'Expected embedded left pan to trigger anti-clip deflection');
  assert.ok(state.maxPushCm > 1.0, `Expected measurable penetration push-out (>1cm), got ${state.maxPushCm}cm`);
  assert.ok(
    Math.abs(state.deflectionAngleZ) > 0.005 || state.leftPanLiftY > 0.002,
    'Expected pendulum swing or upward pan lift',
  );
  assert.equal(state.lastHitSource, 'throne_seat');
});
