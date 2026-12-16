import test from 'node:test';
import assert from 'node:assert/strict';
import { YukaSystem } from './YukaSystem';
import { UnifiedCollisionWorld } from '../../engine/physics/UnifiedCollisionWorld';
import { EventBus } from '../../engine/ecs/EventBus';

test('YukaSystem builds NavMesh, computes NavPath, executes steering behaviors, Vision/Memory, Fuzzy/FSM, and JSON snapshots', () => {
  const bus = new EventBus();
  const colWorld = new UnifiedCollisionWorld();
  colWorld.registerStatic({
    id: 'pillar_center',
    entityId: 'pillar_center',
    label: 'Center Pillar',
    layer: 'architecture',
    shape: { kind: 'box', min: [-0.8, 0, -0.8], max: [0.8, 3.5, 0.8] },
    enabled: true,
  });

  const yuka = new YukaSystem({ eventBus: bus, collisionWorld: colWorld });
  try {
    const regionCount = yuka.buildNavMesh({
      boundsMin: [-6, 0, -6],
      boundsMax: [6, 0, 6],
      cellSizeM: 1.5,
      agentRadiusM: 0.35,
    });
    assert.ok(regionCount > 16, `Expected carved NavMesh regions > 16, got ${regionCount}`);

    const path = yuka.findNavPath([-4.5, 0, -4.5], [4.5, 0, 4.5]);
    assert.ok(path.length >= 2, 'Expected valid NavMesh path');
    assert.equal(yuka.hasLineOfSight([-3, 1.4, -3], [-3, 1.4, 3]), true);
    assert.equal(yuka.hasLineOfSight([-3, 1.4, 0], [3, 1.4, 0]), false);

    yuka.createAgent({
      id: 'leader',
      position: [-4, 0, 0],
      maxSpeedMps: 2.8,
      behaviors: ['followPath', 'obstacleAvoidance', 'wander'],
      patrolWaypoints: [
        [-4, 0, -3],
        [4, 0, -3],
        [4, 0, 3],
        [-4, 0, 3],
      ],
      vision: { fovDeg: 140, rangeM: 12, memorySpanSec: 6 },
      fuzzyProfile: 'sentinel',
      initialState: 'patrol',
    });

    yuka.createAgent({
      id: 'pursuer',
      position: [-4.5, 0, 1.5],
      maxSpeedMps: 2.6,
      targetEntityId: 'leader',
      behaviors: ['pursuit', 'offsetPursuit', 'arrive', 'flocking', 'evade'],
      vision: { fovDeg: 130, rangeM: 12, memorySpanSec: 6 },
      fuzzyProfile: 'cultist_dread',
      initialState: 'idle',
    });

    for (let i = 0; i < 60; i++) {
      yuka.update(1 / 30, { x: 5.5, z: 5.5 });
    }

    const snap = yuka.toJSON();
    assert.equal(snap.agentCount, 2);
    assert.ok(snap.navMeshRegionCount > 0);
    const leaderAfter = yuka.getAgent('leader');
    assert.ok(leaderAfter);
    assert.notDeepEqual(
      [leaderAfter.vehicle.position.x, leaderAfter.vehicle.position.z],
      [-4, 0],
      'Leader agent should move along steering path',
    );

    // Restore from snapshot cleanly
    snap.agents[0].position = [1.25, 0, -2.5];
    yuka.fromJSON(snap);
    assert.ok(Math.abs((yuka.getAgent('leader')?.vehicle.position.x ?? 0) - 1.25) < 1e-4);
  } finally {
    yuka.dispose();
  }
});
