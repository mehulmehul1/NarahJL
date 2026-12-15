import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  SceneSchema,
  validatePrefab,
  validateProject,
  validateScene,
  validateTimeline,
  type PrefabDocument,
} from '../schema';
import {
  EventBus,
  World,
  hydrateWorldFromScene,
  parseProjectIdFromSearch,
} from './index';

const PROJECT_DIR = path.resolve(process.cwd(), 'public/projects/narah-justice-lady');

function readJson(relPath: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(PROJECT_DIR, relPath), 'utf-8'));
}

test('Project #1 (narah-justice-lady) declarative JSON manifests pass strict Zod schemas', () => {
  const project = validateProject(readJson('project.json'));
  assert.equal(project.id, 'narah-justice-lady');
  assert.equal(project.assetRoot, '/jlassets/');
  assert.equal(project.type, 'film');

  const scene = validateScene(readJson(project.entryScene));
  assert.equal(scene.id, 'liminal_chamber');
  assert.ok(scene.entities.length >= 20, 'Expected at least 20 top-level declarative entities');
  assert.ok(scene.corridorBounds, 'Expected explicit corridorBounds on liminal_chamber');

  const timeline = validateTimeline(readJson(project.entryTimeline!));
  assert.equal(timeline.duration, 180);
  assert.equal(timeline.shots.length, 12);
  assert.equal(timeline.strikeEvents.length, 7);
  assert.equal(timeline.captions.length, 13);

  const cultistPrefab = validatePrefab(readJson('prefabs/cultist_hammerer.prefab.json'));
  assert.equal(cultistPrefab.id, 'cultist_hammerer');
  assert.equal(cultistPrefab.children.length, 2);

  const tubePrefab = validatePrefab(readJson('prefabs/hero_fluorescent_tube.prefab.json'));
  assert.equal(tubePrefab.id, 'hero_fluorescent_tube');
  assert.equal(tubePrefab.children.length, 1);
});

test('hydrateWorldFromScene expands prefabs, merges component overrides, and supports snapshot round-trip', () => {
  const scene = validateScene(readJson('scenes/liminal_chamber.scene.json'));
  const prefabs: Record<string, PrefabDocument> = {
    'prefabs/cultist_hammerer.prefab.json': validatePrefab(readJson('prefabs/cultist_hammerer.prefab.json')),
    'prefabs/hero_fluorescent_tube.prefab.json': validatePrefab(readJson('prefabs/hero_fluorescent_tube.prefab.json')),
  };

  const world = new World();
  hydrateWorldFromScene(world, scene, prefabs);

  // Verify prefab child instantiation & deep component override merging
  const crawler = world.getEntity('cultist_crawler');
  assert.ok(crawler, 'cultist_crawler should exist');
  assert.equal(crawler.components.retargetRig?.defaultClip, 'crawl');
  assert.equal(crawler.components.retargetRig?.stylePersonality, 'crawler');
  assert.equal(crawler.components.nedoCloth?.preset, 'cultist_shroud');
  assert.ok(crawler.tags.includes('cultist') && crawler.tags.includes('crawler'));

  const crawlerHammer = world.getEntity('cultist_crawler_hammer');
  assert.ok(crawlerHammer, 'Prefab child cultist_crawler_hammer should be spawned');
  assert.equal(crawlerHammer.parent, 'cultist_crawler');
  assert.equal(crawlerHammer.components.mesh?.asset, 'cult_hammer_4x3.glb');

  const spotChild = world.getEntity('hero_tube_spot_key');
  assert.ok(spotChild, 'Prefab child hero_tube_spot_key should be spawned');
  assert.equal(spotChild.components.light?.giChannel, 'lm_tube');

  // Verify tag & component queries
  const heroes = world.findByTag('hero');
  assert.ok(heroes.length >= 5);
  const lights = world.queryByComponent('light');
  assert.ok(lights.length >= 4);

  // Verify live patchComponent validates and mutates cleanly
  const patched = world.patchComponent('hero_tube_spot_key', 'light', { intensity: 28.5 });
  assert.equal(patched.intensity, 28.5);
  assert.equal(world.getEntity('hero_tube_spot_key')?.components.light?.intensity, 28.5);

  // Verify deterministic getSceneSnapshot() validates back against SceneSchema
  const snapshot = world.getSceneSnapshot();
  assert.equal(snapshot.entityCount, world.listEntities().length);
  const reparsed = SceneSchema.parse(snapshot);
  assert.equal(reparsed.entities.length, snapshot.entityCount);

  world.dispose();
});

test('World.tick executes systems in deterministic phase order and EventBus delivers typed events', () => {
  const bus = new EventBus();
  const world = new World(undefined, bus);
  const executionOrder: string[] = [];

  world.registerSystem({ id: 'sys_audio', phase: 'audio', update: () => executionOrder.push('audio') });
  world.registerSystem({ id: 'sys_gi', phase: 'gi', update: () => executionOrder.push('gi') });
  world.registerSystem({ id: 'sys_timeline', phase: 'timeline', update: () => executionOrder.push('timeline') });
  world.registerSystem({ id: 'sys_cloth', phase: 'cloth', update: () => executionOrder.push('cloth') });

  world.tick({ time: 4.0, dt: 1 / 60, playing: true });
  assert.deepEqual(executionOrder, ['timeline', 'cloth', 'gi', 'audio']);

  const receivedShots: string[] = [];
  const off = bus.on('shotChange', (p) => receivedShots.push(p.shotCode));
  bus.emit('shotChange', { shotId: 1, shotCode: '01', shotTitle: 'The Liminal Chamber', act: 1, time: 0 });
  off();
  bus.emit('shotChange', { shotId: 2, shotCode: '02', shotTitle: 'Crown', act: 1, time: 16 });
  assert.deepEqual(receivedShots, ['01']);

  world.dispose();
});

test('parseProjectIdFromSearch parses valid kebab-case ids and rejects unsafe inputs', () => {
  assert.equal(parseProjectIdFromSearch('?project=jelly-demo'), 'jelly-demo');
  assert.equal(parseProjectIdFromSearch('?mode=gym&project=narah-justice-lady'), 'narah-justice-lady');
  assert.equal(parseProjectIdFromSearch('?project=../evil'), 'narah-justice-lady');
  assert.equal(parseProjectIdFromSearch(''), 'narah-justice-lady');
});
