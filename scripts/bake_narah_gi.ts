import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three/webgpu';
import {
  buildBrutalistCorridorGeometry,
  BAKED_LM_RESOLUTION,
  PROBE_VOLUME_MIN,
  PROBE_VOLUME_MAX,
  type BakeTriangle,
} from '../src/baking/corridorGeometry';
import { unwrapGlbUv2, extractBakedGlbTriangles } from '../tools/foil-uv/unwrap';

/**
 * ============================================================================
 * NARAH LORE 1 — C++17 MULTI-BOUNCE GI EXPORTER, `foil` AUTO-UV2 & BAKER RUNNER
 * ============================================================================
 * 1. Builds exact shared brutalist micro-architecture from `corridorGeometry.ts`.
 * 2. Runs `tools/foil-uv/unwrap.ts` non-destructively on `throne_monolith_4x3.glb`
 *    -> `baked/throne_monolith_uv2.glb` (`0.00%` overlap `TEXCOORD_1` lightmap atlas).
 * 3. Compiles `tools/gi-baker/gi_baker.cpp` -> `tools/gi-baker/gi_baker` (`-O3 -std=c++17 -pthread`).
 * 4. Pass 1: Executes 4-bounce corridor GI (`1024x1024`, 128 spp) + 3D L1 SH probes
 *    (with the sculpted monolith throne included as a real SAH-BVH shadow occluder!).
 * 5. Pass 2: Executes dedicated 4-bounce monolith throne GI (`512x512`, 128 spp, `--prefix throne_ --skip-probes`)
 *    so every carved fracture on the throne receives crisp path-traced lightmaps directly!
 * 6. Writes `baked/baked_gi_meta.json` consumed by `src/neural/bakedGi.ts`.
 */

const ROOT = path.resolve(import.meta.dirname, '..');
const BAKER_DIR = path.join(ROOT, 'tools/gi-baker');

function resolveProjectContext(): {
  projectId: string;
  outDir: string;
  assetRootDir: string;
  assetRootRel: string;
} {
  const args = process.argv.slice(2);
  let projectArg = 'public/projects/narah-justice-lady';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--project' && args[i + 1]) {
      projectArg = args[i + 1];
      i++;
    } else if (args[i].startsWith('--project=')) {
      projectArg = args[i].slice('--project='.length);
    }
  }

  let projectDir = path.isAbsolute(projectArg) ? projectArg : path.resolve(ROOT, projectArg);
  if (!fs.existsSync(path.join(projectDir, 'project.json'))) {
    const byId = path.join(ROOT, 'public/projects', projectArg);
    if (fs.existsSync(path.join(byId, 'project.json'))) {
      projectDir = byId;
    }
  }

  const manifestPath = path.join(projectDir, 'project.json');
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as {
      id?: string;
      assetRoot?: string;
    };
    const assetRootClean = (manifest.assetRoot ?? '/jlassets/').replace(/^\/+|\/+$/g, '');
    const assetRootDir = path.join(ROOT, 'public', assetRootClean);
    return {
      projectId: manifest.id ?? path.basename(projectDir),
      outDir: path.join(assetRootDir, 'baked'),
      assetRootDir,
      assetRootRel: `public/${assetRootClean}/baked`,
    };
  }

  const defaultAssets = path.join(ROOT, 'public/jlassets');
  return {
    projectId: 'narah-justice-lady',
    outDir: path.join(defaultAssets, 'baked'),
    assetRootDir: defaultAssets,
    assetRootRel: 'public/jlassets/baked',
  };
}

function writeSceneBin(
  outPath: string,
  bakeTriangles: BakeTriangle[],
  occluderTriangles: BakeTriangle[],
): number {
  const allTris = [...bakeTriangles, ...occluderTriangles];
  const headerBytes = 4 + 4 + 4 + 12 + 12; // 36 bytes
  const triBytes = 27 * 4 + 4; // 112 bytes per triangle
  const buf = Buffer.allocUnsafe(headerBytes + allTris.length * triBytes);
  let off = 0;

  buf.write('NGI1', off, 'ascii'); off += 4;
  buf.writeUInt32LE(allTris.length, off); off += 4;
  buf.writeUInt32LE(bakeTriangles.length, off); off += 4;
  for (let i = 0; i < 3; i++) { buf.writeFloatLE(PROBE_VOLUME_MIN[i], off); off += 4; }
  for (let i = 0; i < 3; i++) { buf.writeFloatLE(PROBE_VOLUME_MAX[i], off); off += 4; }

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
  fs.writeFileSync(outPath, buf);
  return buf.length;
}

const PROJECT_CTX = resolveProjectContext();
const OUT_DIR = PROJECT_CTX.outDir;
const SCENE_BIN = path.join(BAKER_DIR, `${PROJECT_CTX.projectId}_scene.bin`);
const THRONE_SCENE_BIN = path.join(BAKER_DIR, `${PROJECT_CTX.projectId}_throne_scene.bin`);
const LIGHTS_JSON = path.join(BAKER_DIR, `${PROJECT_CTX.projectId}_lights.json`);
const BAKER_CPP = path.join(BAKER_DIR, 'gi_baker.cpp');
const BAKER_EXE = path.join(BAKER_DIR, 'gi_baker');

const LM_RES = BAKED_LM_RESOLUTION;
const THRONE_LM_RES = 512;
const SPP = Number(process.env.NARAH_GI_SPP ?? 128);
const PROBE_SPP = Number(process.env.NARAH_PROBE_SPP ?? 80);
const BOUNCES = 4;
const PROBE_DIMS: [number, number, number] = [32, 20, 64];

async function main() {
  fs.mkdirSync(BAKER_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  console.log(
    `[BAKE-NARAH-GI] Project="${PROJECT_CTX.projectId}" -> ${PROJECT_CTX.assetRootRel} | Building shared brutalist corridor geometry & packing UV1 atlas...`,
  );
  const built = buildBrutalistCorridorGeometry();
  const { bakeTriangles, occluderTriangles, floorLightmapRect, walkwayLightmapRect, stats } = built;

  // Step 1: Run `foil` Auto-UV2 non-destructively on `throne_monolith_4x3.glb` -> `baked/throne_monolith_uv2.glb`
  const rawThroneGlb = path.join(PROJECT_CTX.assetRootDir, 'throne_monolith_4x3.glb');
  const uv2ThroneGlb = path.join(OUT_DIR, 'throne_monolith_uv2.glb');
  let throneBakeTris: BakeTriangle[] = [];
  let throneUv2Stats: {
    backend: string;
    triangles: number;
    charts: number;
    overlapPct: number;
    flippedTriangles: number;
    atlasUtilization: number;
    minGutterPx: number;
  } | null = null;

  if (fs.existsSync(rawThroneGlb)) {
    const unwrapSummary = await unwrapGlbUv2(rawThroneGlb, uv2ThroneGlb, {
      resolution: THRONE_LM_RES,
      marginPx: 6,
      sdLimit: 4.2,
    });
    throneUv2Stats = {
      backend: unwrapSummary.backend,
      triangles: unwrapSummary.totalTriangles,
      charts: unwrapSummary.totalCharts,
      overlapPct: unwrapSummary.overlapPct,
      flippedTriangles: unwrapSummary.flippedTriangles,
      atlasUtilization: unwrapSummary.atlasUtilization,
      minGutterPx: unwrapSummary.minGutterPx,
    };
    console.log(
      `[BAKE-NARAH-GI] foil Auto-UV2 throne_monolith_4x3.glb -> baked/throne_monolith_uv2.glb | ` +
        `backend=${unwrapSummary.backend} | tris=${unwrapSummary.totalTriangles} | charts=${unwrapSummary.totalCharts} | ` +
        `overlap=${unwrapSummary.overlapPct.toFixed(2)}% | flipped=${unwrapSummary.flippedTriangles} | util=${(unwrapSummary.atlasUtilization * 100).toFixed(1)}%`,
    );

    // Match exact world transform in src/world.ts:
    //   throneGroup.position = (0, 0, -5.5)
    //   throneClone.position = (0, 0.14, -0.22), scale = (1.52, 1.38, 1.42)
    throneBakeTris = extractBakedGlbTriangles(uv2ThroneGlb, {
      position: [0, 0.14, -5.72],
      scale: [1.52, 1.38, 1.42],
      albedo: [0.48, 0.47, 0.45],
      chartIdBase: 500,
    });
  }

  console.log(
    `[BAKE-NARAH-GI] Geometry ready | corridorBakedTris=${stats.bakedTriCount} | occluderTris=${stats.occluderTriCount} | ` +
      `throneUv2Tris=${throneBakeTris.length} | charts=${stats.chartCount} | atlasUtil=${(stats.atlasUtilization * 100).toFixed(1)}% | ` +
      `texelsPerM=${stats.texelsPerMeter.toFixed(2)} | minGutter=${stats.minGutterPx}px`,
  );

  // 1. Write corridor binary scene (`NGI1`) including throne triangles as real occluders
  const corridorBytes = writeSceneBin(SCENE_BIN, bakeTriangles, [...occluderTriangles, ...throneBakeTris]);
  console.log(`[BAKE-NARAH-GI] Wrote ${SCENE_BIN} (${(corridorBytes / 1024).toFixed(1)} KB)`);

  // 2. Write dedicated throne lightmap binary scene (`NGI1`) where throne is baked against the entire corridor BVH!
  if (throneBakeTris.length > 0) {
    const throneBytes = writeSceneBin(THRONE_SCENE_BIN, throneBakeTris, [...bakeTriangles, ...occluderTriangles]);
    console.log(`[BAKE-NARAH-GI] Wrote ${THRONE_SCENE_BIN} (${(throneBytes / 1024).toFixed(1)} KB)`);
  }

  // 3. Compute exact crooked 2.1m overhead fluorescent tube endpoints matching `world.ts`!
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

  // 4. Compile standalone C++17 baker (`g++ -O3 -std=c++17 -pthread`)
  console.log('[BAKE-NARAH-GI] Compiling tools/gi-baker/gi_baker.cpp...');
  execFileSync('g++', ['-O3', '-std=c++17', '-pthread', '-Wall', '-Wextra', BAKER_CPP, '-o', BAKER_EXE], {
    stdio: 'inherit',
  });

  // 5. Pass 1 — Corridor 1024x1024 4-bounce GI + 32x20x64 L1 SH Probe Volume
  console.log(
    `[BAKE-NARAH-GI] Pass 1: Corridor C++17 4-bounce GI (${LM_RES}x${LM_RES}, ${SPP} spp, probes ${PROBE_DIMS.join('x')} @ ${PROBE_SPP} spp)...`,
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

  // 6. Pass 2 — Dedicated 512x512 4-bounce GI lightmap for UV2-unwrapped Monolith Throne!
  const hasThroneLm = throneBakeTris.length > 0;
  if (hasThroneLm) {
    console.log(
      `[BAKE-NARAH-GI] Pass 2: Monolith Throne C++17 4-bounce UV2 lightmap (${THRONE_LM_RES}x${THRONE_LM_RES}, ${SPP} spp, 4 bounces)...`,
    );
    execFileSync(
      BAKER_EXE,
      [
        '--scene', THRONE_SCENE_BIN,
        '--lights', LIGHTS_JSON,
        '--out', OUT_DIR,
        '--lm-res', String(THRONE_LM_RES),
        '--spp', String(SPP),
        '--bounces', String(BOUNCES),
        '--prefix', 'throne_',
        '--skip-probes',
      ],
      { stdio: 'inherit' },
    );
  }

  // 7. Write runtime metadata manifest
  const fileNames = [
    'lm_tube.bin',
    'lm_clerestory.bin',
    'probes_tube.bin',
    'probes_clerestory.bin',
    ...(hasThroneLm ? ['lm_throne_tube.bin', 'lm_throne_clerestory.bin'] : []),
  ];
  const fileSizes: Record<string, number> = {};
  for (const name of fileNames) {
    const p = path.join(OUT_DIR, name);
    fileSizes[name] = fs.statSync(p).size;
  }

  const meta = {
    version: 1,
    baker: 'gi_baker_cpp17_sah_bvh',
    lmRes: LM_RES,
    throneLmRes: hasThroneLm ? THRONE_LM_RES : undefined,
    spp: SPP,
    probeSpp: PROBE_SPP,
    bounces: BOUNCES,
    probeDims: PROBE_DIMS,
    probeMin: Array.from(PROBE_VOLUME_MIN),
    probeMax: Array.from(PROBE_VOLUME_MAX),
    floorLightmapRect,
    walkwayLightmapRect,
    stats: {
      totalTriangles: bakeTriangles.length + occluderTriangles.length + throneBakeTris.length,
      bakedTriangles: stats.bakedTriCount,
      occluderTriangles: stats.occluderTriCount,
      throneBakedTriangles: throneBakeTris.length,
      chartCount: stats.chartCount,
      atlasUtilization: Number(stats.atlasUtilization.toFixed(4)),
      minGutterPx: stats.minGutterPx,
      texelsPerMeter: Number(stats.texelsPerMeter.toFixed(2)),
    },
    throneUv2: throneUv2Stats,
    files: {
      lmTube: 'baked/lm_tube.bin',
      lmClerestory: 'baked/lm_clerestory.bin',
      probesTube: 'baked/probes_tube.bin',
      probesClerestory: 'baked/probes_clerestory.bin',
      ...(hasThroneLm
        ? {
            lmThroneTube: 'baked/lm_throne_tube.bin',
            lmThroneClerestory: 'baked/lm_throne_clerestory.bin',
            throneUv2Glb: 'baked/throne_monolith_uv2.glb',
          }
        : {}),
    },
    fileSizesBytes: fileSizes,
  };

  const metaPath = path.join(OUT_DIR, 'baked_gi_meta.json');
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
  console.log('[BAKE-NARAH-GI] Wrote', metaPath);
  for (const [k, sz] of Object.entries(fileSizes)) {
    console.log(`  - ${PROJECT_CTX.assetRootRel}/${k}: ${(sz / 1024).toFixed(1)} KB`);
  }
}

main().catch((err) => {
  console.error('[BAKE-NARAH-GI] ERROR:', err);
  process.exit(1);
});
