import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { unwrapMeshUv2, extractBakedGlbTriangles } from './unwrap';

function buildUnitCubeMesh(): { positions: Float32Array; indices: Uint32Array } {
  const positions = new Float32Array([
    // Front (+Z)
    -0.5, -0.5,  0.5,   0.5, -0.5,  0.5,   0.5,  0.5,  0.5,  -0.5,  0.5,  0.5,
    // Back (-Z)
     0.5, -0.5, -0.5,  -0.5, -0.5, -0.5,  -0.5,  0.5, -0.5,   0.5,  0.5, -0.5,
    // Right (+X)
     0.5, -0.5,  0.5,   0.5, -0.5, -0.5,   0.5,  0.5, -0.5,   0.5,  0.5,  0.5,
    // Left (-X)
    -0.5, -0.5, -0.5,  -0.5, -0.5,  0.5,  -0.5,  0.5,  0.5,  -0.5,  0.5, -0.5,
    // Top (+Y)
    -0.5,  0.5,  0.5,   0.5,  0.5,  0.5,   0.5,  0.5, -0.5,  -0.5,  0.5, -0.5,
    // Bottom (-Y)
    -0.5, -0.5, -0.5,   0.5, -0.5, -0.5,   0.5, -0.5,  0.5,  -0.5, -0.5,  0.5,
  ]);
  const indices = new Uint32Array([
     0,  1,  2,   0,  2,  3,
     4,  5,  6,   4,  6,  7,
     8,  9, 10,   8, 10, 11,
    12, 13, 14,  12, 14, 15,
    16, 17, 18,  16, 18, 19,
    20, 21, 22,  20, 22, 23,
  ]);
  return { positions, indices };
}

test('unwrapMeshUv2 produces valid [0..1]^2 non-overlapping UV2 charts with zero flipped triangles and zero NaNs', () => {
  const { positions, indices } = buildUnitCubeMesh();
  const res = unwrapMeshUv2(positions, indices, undefined, undefined, {
    resolution: 512,
    marginPx: 6,
  });

  assert.equal(res.stats.triangleCount, 12);
  assert.equal(res.stats.chartCount, 6);
  assert.equal(res.stats.flippedTriangles, 0);
  assert.equal(res.stats.overlapPct, 0);
  assert.ok(res.stats.atlasUtilization > 0.2, `Expected reasonable atlas utilization, got ${res.stats.atlasUtilization}`);
  assert.equal(res.uv1.length, res.stats.outputVertices * 2);

  for (let i = 0; i < res.uv1.length; i++) {
    const val = res.uv1[i];
    assert.ok(Number.isFinite(val), `NaN/Inf UV2 at index ${i}`);
    assert.ok(val >= 0 && val <= 1, `UV2 out of [0..1] bounds at index ${i}: ${val}`);
  }
});

test('baked throne_monolith_uv2.glb exists and carries valid TEXCOORD_1 lightmap coordinates', () => {
  const uv2Path = path.resolve(process.cwd(), 'public/jlassets/baked/throne_monolith_uv2.glb');
  assert.ok(fs.existsSync(uv2Path), 'Expected public/jlassets/baked/throne_monolith_uv2.glb from GI bake');
  const tris = extractBakedGlbTriangles(uv2Path, {
    position: [0, 0, 0],
    scale: [1, 1, 1],
  });
  assert.ok(tris.length > 10000, `Expected >10,000 baked throne triangles, got ${tris.length}`);

  let validUvCount = 0;
  for (let i = 0; i < Math.min(tris.length, 5000); i++) {
    const t = tris[i];
    for (const uv of [t.uv0, t.uv1, t.uv2]) {
      assert.ok(Number.isFinite(uv[0]) && Number.isFinite(uv[1]));
      assert.ok(uv[0] >= 0 && uv[0] <= 1 && uv[1] >= 0 && uv[1] <= 1);
      validUvCount++;
    }
  }
  assert.ok(validUvCount > 0);
});
