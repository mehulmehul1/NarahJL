import test from 'node:test';
import assert from 'node:assert/strict';
import { JoltWorld } from './JoltWorld';
import { SpatialQueryApi } from '../SpatialQueryApi';
import { UnifiedCollisionWorld } from '../../engine/physics/UnifiedCollisionWorld';

test('JoltWorld steps 1,000 frames with zero WASM memory growth and supports queries, characters, vehicles, ragdolls & prop constraints', async () => {
  const jolt = await JoltWorld.create({ maxBodies: 512 });

  try {
    jolt.createRigidBody({
      entityId: 'test_floor',
      shape: 'box',
      motionType: 'static',
      position: [0, -0.5, 0],
      size: [40, 1, 40],
    });

    jolt.createRigidBody({
      entityId: 'falling_crate',
      shape: 'box',
      motionType: 'dynamic',
      position: [0, 3.0, 0],
      size: [0.6, 0.6, 0.6],
      massKg: 12,
    });

    jolt.createCharacterController({
      entityId: 'hero_cap',
      position: [-3, 0.1, 0],
      radiusM: 0.32,
      heightM: 1.72,
    });

    jolt.createVehicleController({
      entityId: 'buggy',
      kind: 'wheeled',
      position: [4, 1.0, 0],
    });

    jolt.createRagdoll({
      entityId: 'test_ragdoll',
      position: [-6, 1.6, 0],
      motorDriven: true,
    });

    jolt.createPropConstraint({
      entityId: 'test_taraazoo',
      anchorPosition: [0, 1.4, -2],
      armLengthM: 0.42,
      propMassKg: 1.15,
    });

    // Warm up 200 steps, measure WASM heap, then step 800 more times (total 1,000 steps)
    for (let i = 0; i < 200; i++) {
      jolt.updateCharacterController('hero_cap', [0.5, 0, 0], 1 / 60, i === 10 ? 4.2 : 0);
      jolt.setVehicleInput('buggy', 0.4, 0.1);
      jolt.updatePropConstraintAnchor('test_taraazoo', [Math.sin(i * 0.05) * 0.12, 1.4, -2]);
      jolt.step(1 / 60);
    }

    const memAfterWarmup = jolt.getStats().usedMemoryBytes;

    for (let i = 200; i < 1000; i++) {
      jolt.updateCharacterController('hero_cap', [0.5, 0, 0], 1 / 60, 0);
      jolt.setVehicleInput('buggy', 0.4, 0.1);
      jolt.updatePropConstraintAnchor('test_taraazoo', [Math.sin(i * 0.05) * 0.12, 1.4, -2]);
      jolt.step(1 / 60);
    }

    const stats = jolt.getStats();
    assert.equal(stats.stepCount, 1000);
    assert.equal(stats.charactersCount, 1);
    assert.equal(stats.vehiclesCount, 1);
    assert.equal(stats.ragdollsCount, 1);
    assert.equal(stats.propConstraintsCount, 1);
    assert.ok(
      stats.usedMemoryBytes - memAfterWarmup <= 1024,
      `Expected zero WASM heap leak across 800 hot-loop steps (diff=${stats.usedMemoryBytes - memAfterWarmup} bytes)`,
    );

    const cratePos = jolt.getBodyPosition('falling_crate');
    assert.ok(cratePos && cratePos[1] > -0.1 && cratePos[1] < 0.8, `Crate should rest on floor, got y=${cratePos?.[1]}`);

    const rayHit = jolt.raycast([0, 5, 0], [0, -1, 0], 20);
    assert.equal(rayHit.hit, true);

    const shapeHit = jolt.shapeCastSphere([0, 5, 0], 0.25, [0, -1, 0], 20);
    assert.equal(shapeHit.hit, true);

    const colWorld = new UnifiedCollisionWorld();
    const spatial = new SpatialQueryApi({ jolt, collisionWorld: colWorld });
    const groundY = spatial.getGroundHeight(2, 2, 5);
    assert.ok(Math.abs(groundY) < 0.08, `Expected floor ground height ~0m, got ${groundY}`);
  } finally {
    jolt.dispose();
  }
});
