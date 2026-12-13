import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three/webgpu';
import {
  buildBrutalistCorridorGeometry,
  BAKED_LM_RESOLUTION,
  PROBE_VOLUME_MIN,
  PROBE_VOLUME_MAX,
} from '../src/baking/corridorGeometry';

/**
 * ============================================================================
 * NARAH LORE 1 — C++17 MULTI-BOUNCE GI EXPORTER, COMPILER & BAKER RUNNER
 * ============================================================================
 * 1. Builds exact shared brutalist micro-architecture from `corridorGeometry.ts`.
 * 2. Exports `tools/gi-baker/narah_scene.bin` (`NGI1`) + `tools/gi-baker/narah_lights.json`.
 * 3. Compiles `tools/gi-baker/gi_baker.cpp` -> `tools/gi-baker/gi_baker` (`-O3 -std=c++17 -pthread`).
 * 4. Executes the multi-threaded 4-bounce path-traced bake into `public/jlassets/baked/`.
 * 5. Writes `public/jlassets/baked/baked_gi_meta.json` consumed by `src/neural/bakedGi.ts`.
 */

const ROOT = path.resolve(import.meta.dirname, '..');
const BAKER_DIR = path.join(ROOT, 'tools/gi-baker');
const OUT_DIR = path.join(ROOT, 'public/jlassets/baked');
const SCENE_BIN = path.join(BAKER_DIR, 'narah_scene.bin');
const LIGHTS_JSON = path.join(BAKER_DIR, 'narah_lights.json');
const BAKER_CPP = path.join(BAKER_DIR, 'gi_baker.cpp');
const BAKER_EXE = path.join(BAKER_DIR, 'gi_baker');

const LM_RES = BAKED_LM_RESOLUTION;
const SPP = Number(process.env.NARAH_GI_SPP ?? 128);
const PROBE_SPP = Number(process.env.NARAH_PROBE_SPP ?? 80);
const BOUNCES = 4;
const PROBE_DIMS: [number, number, number] = [32, 20, 64];

function main() {
  fs.mkdirSync(BAKER_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  console.log('[BAKE-NARAH-GI] Building shared brutalist corridor geometry & packing UV1 atlas...');
  const built = buildBrutalistCorridorGeometry();
  const { bakeTriangles, occluderTriangles, floorLightmapRect, walkwayLightmapRect, stats } = built;

  console.log(
    `[BAKE-NARAH-GI] Geometry ready | bakedTris=${stats.bakedTriCount} | occluderTris=${stats.occluderTriCount} | ` +
      `charts=${stats.chartCount} | atlasUtil=${(stats.atlasUtilization * 100).toFixed(1)}% | ` +
      `texelsPerM=${stats.texelsPerMeter.toFixed(2)} | minGutter=${stats.minGutterPx}px`,
  );

  // 1. Write binary scene (`NGI1`)
  const allTris = [...bakeTriangles, ...occluderTriangles];
  const headerBytes = 4 + 4 + 4 + 12 + 12; // 36 bytes
  const triBytes = 27 * 4 + 4; // 112 bytes per triangle
  const buf = Buffer.allocUnsafe(headerBytes + allTris.length * triBytes);
  let off = 0;

  buf.write('NGI1', off, 'ascii');
  off += 4;
  buf.writeUInt32LE(allTris.length, off);
  off += 4;
  buf.writeUInt32LE(bakeTriangles.length, off);
  off += 4;
  for (let i = 0; i < 3; i++) {
    buf.writeFloatLE(PROBE_VOLUME_MIN[i], off);
    off += 4;
  }
  for (let i = 0; i < 3; i++) {
    buf.writeFloatLE(PROBE_VOLUME_MAX[i], off);
    off += 4;
  }

  for (let i = 0; i < allTris.length; i++) {
    const t = allTris[i];
    const floats = [
      t.v0[0], t.v0[1], t.v0[2],
      t.v1[0], t.v1[1], t.v1[2],
      t.v2[0], t.v2[1], t.v2[2],
      t.n0[0], t.n0[1], t.n0[2],
      t.n1[0], t.n1[1], t.n1[2],
      t.n2[0], t.n2[1], t.n2[2],
      t.uv0[0], t.uv0[1],
      t.uv1[0], t.uv1[1],
      t.uv2[0], t.uv2[1],
      t.albedo[0], t.albedo[1], t.albedo[2],
    ];
    for (let f = 0; f < 27; f++) {
      buf.writeFloatLE(floats[f], off);
      off += 4;
    }
    buf.writeUInt32LE(t.chartId, off);
    off += 4;
  }
  fs.writeFileSync(SCENE_BIN, buf);
  console.log(`[BAKE-NARAH-GI] Wrote ${SCENE_BIN} (${(buf.length / 1024).toFixed(1)} KB)`);

  // 2. Compute exact crooked 2.1m overhead fluorescent tube endpoints matching `world.ts`!
  const fixturePos = new THREE.Vector3(-0.22, 5.05, -4.85);
  const fixtureQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.08, 0.34, -0.22, 'XYZ'));
  const tubeA = new THREE.Vector3(0, 0, -1.05).applyQuaternion(fixtureQuat).add(fixturePos);
  const tubeB = new THREE.Vector3(0, 0, 1.05).applyQuaternion(fixtureQuat).add(fixturePos);
  const tubeDown = new THREE.Vector3(0, -1, 0).applyQuaternion(fixtureQuat).normalize();

  // Build all 20 unreachable high clerestory light-slits (`x = ±4.52`, `y = 10.4..13.8m`)
  const clerestoryLights: Array<Record<string, unknown>> = [];
  for (let i = 0; i < 10; i++) {
    const z = -26.0 + i * 7.2;
    clerestoryLights.push({
      type: 'rect',
      center: [-4.48, 12.1, z],
      uAxis: [0, 0, 0.42],
      vAxis: [0, 3.4, 0],
      normal: [1, -0.18, 0],
      // Cold high-altitude slate-cyan clerestory light contrasting warm sodium overhead tube
      emission: [1.35, 2.08, 3.25],
    });
    clerestoryLights.push({
      type: 'rect',
      center: [4.48, 12.1, z],
      uAxis: [0, 0, 0.42],
      vAxis: [0, 3.4, 0],
      normal: [-1, -0.18, 0],
      emission: [1.35, 2.08, 3.25],
    });
  }

  const lightsPayload = {
    groups: [
      {
        name: 'tube',
        lights: [
          {
            type: 'cylinder',
            a: [tubeA.x, tubeA.y, tubeA.z],
            b: [tubeB.x, tubeB.y, tubeB.z],
            radius: 0.036,
            downDir: [tubeDown.x, tubeDown.y, tubeDown.z],
            baffleBias: 0.22,
            // Warm aged sodium-ivory fluorescent radiance for authentic 4-bounce warm-vs-cold separation
            emission: [268.0, 224.0, 174.0],
          },
        ],
      },
      {
        name: 'clerestory',
        lights: clerestoryLights,
      },
    ],
  };
  fs.writeFileSync(LIGHTS_JSON, JSON.stringify(lightsPayload, null, 2));

  // 3. Compile standalone C++17 baker (`g++ -O3 -std=c++17 -pthread`)
  console.log('[BAKE-NARAH-GI] Compiling tools/gi-baker/gi_baker.cpp...');
  execFileSync('g++', ['-O3', '-std=c++17', '-pthread', '-Wall', '-Wextra', BAKER_CPP, '-o', BAKER_EXE], {
    stdio: 'inherit',
  });

  // 4. Run real 4-bounce multi-threaded GI bake!
  console.log(
    `[BAKE-NARAH-GI] Executing C++17 4-bounce GI bake (${LM_RES}x${LM_RES}, ${SPP} spp, probes ${PROBE_DIMS.join('x')} @ ${PROBE_SPP} spp)...`,
  );
  execFileSync(
    BAKER_EXE,
    [
      '--scene', SCENE_BIN,
      '--lights', LIGHTS_JSON,
      '--out', OUT_DIR,
      '--lm-res', String(LM_RES),
      '--spp', String(SPP),
      '--bounces', String(BOUNCES),
      '--probes', PROBE_DIMS.join('x'),
      '--probe-spp', String(PROBE_SPP),
    ],
    { stdio: 'inherit' },
  );

  // 5. Write runtime metadata manifest
  const fileSizes: Record<string, number> = {};
  for (const name of ['lm_tube.bin', 'lm_clerestory.bin', 'probes_tube.bin', 'probes_clerestory.bin']) {
    const p = path.join(OUT_DIR, name);
    fileSizes[name] = fs.statSync(p).size;
  }

  const meta = {
    version: 1,
    baker: 'gi_baker_cpp17_sah_bvh',
    lmRes: LM_RES,
    spp: SPP,
    probeSpp: PROBE_SPP,
    bounces: BOUNCES,
    probeDims: PROBE_DIMS,
    probeMin: Array.from(PROBE_VOLUME_MIN),
    probeMax: Array.from(PROBE_VOLUME_MAX),
    floorLightmapRect,
    walkwayLightmapRect,
    stats: {
      totalTriangles: allTris.length,
      bakedTriangles: stats.bakedTriCount,
      occluderTriangles: stats.occluderTriCount,
      chartCount: stats.chartCount,
      atlasUtilization: Number(stats.atlasUtilization.toFixed(4)),
      minGutterPx: stats.minGutterPx,
      texelsPerMeter: Number(stats.texelsPerMeter.toFixed(2)),
    },
    files: {
      lmTube: 'baked/lm_tube.bin',
      lmClerestory: 'baked/lm_clerestory.bin',
      probesTube: 'baked/probes_tube.bin',
      probesClerestory: 'baked/probes_clerestory.bin',
    },
    fileSizesBytes: fileSizes,
  };

  const metaPath = path.join(OUT_DIR, 'baked_gi_meta.json');
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
  console.log('[BAKE-NARAH-GI] Wrote', metaPath);
  for (const [k, sz] of Object.entries(fileSizes)) {
    console.log(`  - public/jlassets/baked/${k}: ${(sz / 1024).toFixed(1)} KB`);
  }
}

main();
