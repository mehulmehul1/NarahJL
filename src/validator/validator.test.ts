import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RULES_CATALOG, validateLiveBundle, validateProjectOnDisk } from './index';

test('RULES_CATALOG defines 80+ unique machine-readable rule codes', () => {
  assert.ok(RULES_CATALOG.length >= 80, `Expected >= 80 rules, got ${RULES_CATALOG.length}`);
  const codes = new Set(RULES_CATALOG.map((r) => r.code));
  assert.equal(codes.size, RULES_CATALOG.length, 'Duplicate rule codes found in RULES_CATALOG');
});

test('validateProjectOnDisk passes narah-justice-lady with 0 errors and 1801 corridor frames', async () => {
  const report = await validateProjectOnDisk(path.resolve('public/projects/narah-justice-lady'));
  assert.equal(report.passed, true, `Unexpected errors: ${JSON.stringify(report.diagnostics, null, 2)}`);
  assert.equal(report.errorCount, 0);
  assert.equal(report.corridorFramesAudited, 1801);
  assert.ok(report.checkedAssets >= 20, `Expected >= 20 inspected assets, got ${report.checkedAssets}`);
});

test('broken scene triggers E_SCHEMA_09 (duplicate ID), E_SCHEMA_11 (parent cycle), and E_SCHEMA_12 (missing main camera)', () => {
  const report = validateLiveBundle({
    project: {
      schemaVersion: 1,
      id: 'broken-test',
      title: 'Broken Test',
      type: 'film',
      assetRoot: '/jlassets/',
      entryScene: 'scenes/main.scene.json',
    },
    scene: {
      schemaVersion: 1,
      id: 'broken_scene',
      name: 'Broken Scene',
      entities: [
        { id: 'dup', name: 'A', parent: 'b', components: {} },
        { id: 'dup', name: 'A2', components: {} },
        { id: 'b', name: 'B', parent: 'dup', components: {} },
      ],
    },
  });

  const codes = new Set(report.diagnostics.map((d) => d.code));
  assert.equal(report.passed, false);
  assert.ok(codes.has('E_SCHEMA_09'), 'Expected E_SCHEMA_09 for duplicate entity ID');
  assert.ok(codes.has('E_SCHEMA_11'), 'Expected E_SCHEMA_11 for cyclic parent chain');
  assert.ok(codes.has('E_SCHEMA_12'), 'Expected E_SCHEMA_12 for missing main camera');
});

test('broken timeline triggers E_CINEMA_03 (shot gap) and E_CINEMA_07 (camera corridor clip)', () => {
  const report = validateLiveBundle({
    project: {
      schemaVersion: 1,
      id: 'corridor-test',
      title: 'Corridor Test',
      type: 'film',
      assetRoot: '/jlassets/',
      entryScene: 'scenes/main.scene.json',
      entryTimeline: 'timelines/main.timeline.json',
    },
    scene: {
      schemaVersion: 1,
      id: 'corridor_scene',
      name: 'Corridor Scene',
      corridorBounds: {
        minY: 0.25,
        lowerMaxY: 5.2,
        atriumMaxY: 14.4,
        atriumHalfX: 4.25,
        lowerHalfX: 5.05,
        minZ: -33.5,
        maxZ: 34.0,
      },
      entities: [
        {
          id: 'main_camera',
          name: 'Cam',
          components: { camera: { fov: 45, near: 0.1, far: 300, focusDistance: 5, dofBlur: 0, isMain: true } },
        },
      ],
    },
    timeline: {
      schemaVersion: 1,
      id: 'tl',
      title: 'TL',
      duration: 20,
      fps: 30,
      evaluatorProfile: 'declarative_keyframes',
      shots: [
        { id: 1, code: '01', title: 'One', start: 0, end: 8, act: 1 },
        { id: 2, code: '02', title: 'Two', start: 10, end: 20, act: 1 },
      ],
      cameraTracks: [
        {
          shotCode: '01',
          interpolation: 'smoothstep',
          keyframes: [
            { time: 0, position: [14.0, 2.0, 0.0], target: [0, 1.5, -5], fov: 45, roll: 0 },
          ],
        },
      ],
    },
  });

  const codes = new Set(report.diagnostics.map((d) => d.code));
  assert.ok(codes.has('E_CINEMA_03'), 'Expected E_CINEMA_03 for non-contiguous shot gap');
  assert.ok(codes.has('E_CINEMA_07'), 'Expected E_CINEMA_07 for camera clipping outside corridorBounds');
});

test('pre-write asset & splat inspector triggers E_ASSET_01, E_SPLAT_02, W_ASSET_01 (budget), and W_ASSET_02 (Z-up)', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'narah-val-'));
  try {
    fs.mkdirSync(path.join(tmpDir, 'scenes'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'assets', 'splats'), { recursive: true });

    // Create a synthetic PLY header declaring 2,200,000 Z-up splats (> 1.5M budget!)
    const plyHeader = [
      'ply',
      'format binary_little_endian 1.0',
      'comment captured z-up 3DGRUT',
      'element vertex 2200000',
      'property float x',
      'property float y',
      'property float z',
      'end_header\n',
    ].join('\n');
    fs.writeFileSync(path.join(tmpDir, 'assets', 'splats', 'heavy.ply'), plyHeader, 'utf8');

    fs.writeFileSync(
      path.join(tmpDir, 'project.json'),
      JSON.stringify({
        schemaVersion: 1,
        id: 'splat-audit',
        title: 'Splat Audit',
        type: 'film',
        assetRoot: './assets',
        entryScene: 'scenes/main.scene.json',
      }),
    );

    fs.writeFileSync(
      path.join(tmpDir, 'scenes', 'main.scene.json'),
      JSON.stringify({
        schemaVersion: 1,
        id: 'main',
        name: 'Main',
        entities: [
          {
            id: 'cam',
            name: 'Camera',
            components: { camera: { isMain: true, fov: 45, near: 0.1, far: 200, focusDistance: 4, dofBlur: 0 } },
          },
          {
            id: 'missing_prop',
            name: 'Missing Prop',
            components: { mesh: { asset: 'models/does_not_exist.glb' } },
          },
          {
            id: 'heavy_splat',
            name: 'Heavy Splat',
            components: {
              splat3d: {
                src: 'splats/heavy.ply',
                format: 'ply',
                coordinateSystem: 'y-up',
                opacity: 1,
                enableDepthWrite: false,
              },
            },
          },
          {
            id: 'mismatched_splat',
            name: 'Mismatch Splat',
            components: {
              splat3d: {
                src: 'splats/heavy.ply',
                format: 'spz',
                coordinateSystem: 'z-up',
                opacity: 1,
                enableDepthWrite: false,
              },
            },
          },
        ],
      }),
    );

    const report = await validateProjectOnDisk(tmpDir);
    const codes = new Set(report.diagnostics.map((d) => d.code));
    assert.ok(codes.has('E_ASSET_01'), 'Expected E_ASSET_01 for missing mesh GLB');
    assert.ok(codes.has('E_SPLAT_02'), 'Expected E_SPLAT_02 for splat format/extension mismatch');
    assert.ok(codes.has('W_ASSET_01'), 'Expected W_ASSET_01 (W_ASSET_SPLAT_BUDGET) for 2.2M splat cloud');
    assert.ok(codes.has('W_ASSET_02'), 'Expected W_ASSET_02 (W_ASSET_SPLAT_ZUP) for Z-up PLY');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Physical Set validator rules trigger E_CLIP_CLOTH_PIN and W_CLIP_SOLID_OVERLAP', () => {
  const report = validateLiveBundle({
    project: {
      schemaVersion: 1,
      id: 'clip-test',
      title: 'Clip Test',
      type: 'film',
      assetRoot: '/jlassets/',
      entryScene: 'scenes/main.scene.json',
    },
    scene: {
      schemaVersion: 1,
      id: 'clip_scene',
      name: 'Clip Scene',
      entities: [
        {
          id: 'main_camera',
          name: 'Cam',
          components: { camera: { isMain: true, fov: 45, near: 0.1, far: 200, focusDistance: 4, dofBlur: 0 } },
        },
        {
          id: 'crate_a',
          name: 'Crate A',
          components: {
            transform: { position: [0, 0.5, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
            collider: { shape: 'box', size: [1, 1, 1], offset: [0, 0, 0], layer: 'furniture', radius: 0.5, height: 1, isTrigger: false },
          },
        },
        {
          id: 'crate_b',
          name: 'Crate B',
          components: {
            transform: { position: [0.2, 0.5, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
            collider: { shape: 'box', size: [1, 1, 1], offset: [0, 0, 0], layer: 'prop', radius: 0.5, height: 1, isTrigger: false },
          },
        },
        {
          id: 'bad_cloth_actor',
          name: 'Bad Cloth Actor',
          components: {
            transform: { position: [0, 0.5, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
            nedoCloth: { preset: 'saari_train', segments: [14, 28], massKg: 1.32, pinBone: 'm_Hips', maxWindG: 0.45 },
          },
        },
      ],
    },
  });

  const codes = new Set(report.diagnostics.map((d) => d.code));
  assert.ok(codes.has('E_CLIP_CLOTH_PIN'), 'Expected E_CLIP_CLOTH_PIN for cloth pin inside solid collider');
  assert.ok(codes.has('W_CLIP_SOLID_OVERLAP'), 'Expected W_CLIP_SOLID_OVERLAP for overlapping solid colliders');
});

