import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { generateCityBlockout } from './build_city';
import { SceneSchema } from '../../src/engine/schema/scene.schema';
import { inspectGlbFile } from '../../src/validator/assetInspectors';

test('generateCityBlockout produces valid glTF 2.0 GLB and Zod-validated SceneSchema JSON without touching active projects', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'narah-city-gen-'));
  try {
    const res = await generateCityBlockout({
      lat: 12.9716,
      lon: 77.5946,
      radiusM: 90,
      outDir: tmpDir,
      name: 'unit_test_district',
      uv2: false,
    });

    assert.ok(fs.existsSync(res.glbPath), 'Expected generated city .glb on disk');
    assert.ok(fs.existsSync(res.sceneJsonPath), 'Expected generated *.scene.json on disk');
    assert.ok(res.buildingCount >= 4, `Expected >= 4 buildings, got ${res.buildingCount}`);
    assert.ok(res.totalTriangles >= 20, `Expected geometry triangles >= 20, got ${res.totalTriangles}`);

    const glbReport = inspectGlbFile(res.glbPath);
    assert.equal(glbReport.valid, true, `GLB inspector error: ${glbReport.error ?? 'unknown'}`);

    const rawScene = JSON.parse(fs.readFileSync(res.sceneJsonPath, 'utf8'));
    const parsedScene = SceneSchema.parse(rawScene);
    assert.equal(parsedScene.id, 'unit_test_district');
    assert.ok(parsedScene.entities.some((e) => e.components.virtualMesh !== undefined));
    assert.ok(parsedScene.entities.some((e) => e.components.navMesh !== undefined));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
