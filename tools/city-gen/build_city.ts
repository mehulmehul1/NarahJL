import fs from 'node:fs';
import path from 'node:path';
import { SceneSchema, type SceneDocument, type EntityRecord } from '../../src/engine/schema/scene.schema';
import { unwrapGlbUv2 } from '../foil-uv/unwrap';

/**
 * ============================================================================
 * GENERIC MAP-TO-3D CITY BLOCKOUT GENERATOR (`tools/city-gen/build_city.ts`)
 * ============================================================================
 * Inspired by ZhengRui/build-3d-city (MIT): converts GeoJSON footprints OR a
 * `(lat, lon, radiusM)` coordinate seed (deterministic offline procedural city
 * blocks, avenues, plaza, & canal/waterbed) into:
 *   1. Valid binary glTF 2.0 `.glb` city geometry (multi-material: buildings,
 *      roads, canal water) ready for `mesh.asset`
 *   2. Zod-validated `*.scene.json` declarative blockout (`SceneSchema.parse`)
 *   3. Optional `codepawl/foil` Auto-UV2 lightmap unwrap pass (`--uv2`)
 *
 * Notice: NEVER writes outside caller-specified `--out-dir` and does NOT touch
 * `public/projects/narah-justice-lady/`.
 */

export interface CityBlockoutOptions {
  lat: number;
  lon: number;
  radiusM: number;
  outDir: string;
  name?: string;
  geojsonPath?: string;
  uv2?: boolean;
}

export interface CityBlockoutResult {
  glbPath: string;
  sceneJsonPath: string;
  buildingCount: number;
  roadCount: number;
  waterCount: number;
  totalTriangles: number;
  uv2Applied: boolean;
}

interface MeshGeometryAccumulator {
  name: string;
  baseColor: [number, number, number, number];
  roughness: number;
  metalness: number;
  positions: number[];
  normals: number[];
  uvs: number[];
  indices: number[];
}

function seededRandom(seed: number): () => number {
  let s = Math.floor(Math.abs(seed * 1000003)) % 2147483647 || 1337;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function pushBox(
  acc: MeshGeometryAccumulator,
  cx: number,
  baseY: number,
  cz: number,
  w: number,
  h: number,
  d: number,
): void {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const y0 = baseY;
  const y1 = baseY + h;

  const faces: Array<{
    n: [number, number, number];
    verts: [[number, number, number], [number, number, number], [number, number, number], [number, number, number]];
  }> = [
    {
      n: [0, 1, 0],
      verts: [
        [cx - hw, y1, cz + hd],
        [cx + hw, y1, cz + hd],
        [cx + hw, y1, cz - hd],
        [cx - hw, y1, cz - hd],
      ],
    },
    {
      n: [0, 0, 1],
      verts: [
        [cx - hw, y0, cz + hd],
        [cx + hw, y0, cz + hd],
        [cx + hw, y1, cz + hd],
        [cx - hw, y1, cz + hd],
      ],
    },
    {
      n: [0, 0, -1],
      verts: [
        [cx + hw, y0, cz - hd],
        [cx - hw, y0, cz - hd],
        [cx - hw, y1, cz - hd],
        [cx + hw, y1, cz - hd],
      ],
    },
    {
      n: [1, 0, 0],
      verts: [
        [cx + hw, y0, cz + hd],
        [cx + hw, y0, cz - hd],
        [cx + hw, y1, cz - hd],
        [cx + hw, y1, cz + hd],
      ],
    },
    {
      n: [-1, 0, 0],
      verts: [
        [cx - hw, y0, cz - hd],
        [cx - hw, y0, cz + hd],
        [cx - hw, y1, cz + hd],
        [cx - hw, y1, cz - hd],
      ],
    },
  ];

  for (const f of faces) {
    const baseIdx = acc.positions.length / 3;
    const faceUvs: [number, number][] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    for (let k = 0; k < 4; k++) {
      acc.positions.push(f.verts[k][0], f.verts[k][1], f.verts[k][2]);
      acc.normals.push(f.n[0], f.n[1], f.n[2]);
      acc.uvs.push(faceUvs[k][0], faceUvs[k][1]);
    }
    acc.indices.push(baseIdx, baseIdx + 1, baseIdx + 2, baseIdx, baseIdx + 2, baseIdx + 3);
  }
}

function buildMultiMeshGlbBuffer(meshes: MeshGeometryAccumulator[]): Buffer {
  const nonEmpty = meshes.filter((m) => m.indices.length > 0);
  const binChunks: Buffer[] = [];
  let byteOffset = 0;

  const accessors: Record<string, unknown>[] = [];
  const bufferViews: Record<string, unknown>[] = [];
  const materials: Record<string, unknown>[] = [];
  const gltfMeshes: Record<string, unknown>[] = [];
  const nodes: Record<string, unknown>[] = [];

  for (let i = 0; i < nonEmpty.length; i++) {
    const m = nonEmpty[i];
    const posF32 = new Float32Array(m.positions);
    const normF32 = new Float32Array(m.normals);
    const uvF32 = new Float32Array(m.uvs);
    const idxU32 = new Uint32Array(m.indices);

    let minX = Infinity,
      minY = Infinity,
      minZ = Infinity;
    let maxX = -Infinity,
      maxY = -Infinity,
      maxZ = -Infinity;
    for (let v = 0; v < posF32.length; v += 3) {
      const x = posF32[v],
        y = posF32[v + 1],
        z = posF32[v + 2];
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }

    const posBuf = Buffer.from(posF32.buffer);
    const normBuf = Buffer.from(normF32.buffer);
    const uvBuf = Buffer.from(uvF32.buffer);
    const idxBuf = Buffer.from(idxU32.buffer);

    const posBv = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset, byteLength: posBuf.length, target: 34962 });
    binChunks.push(posBuf);
    byteOffset += posBuf.length;

    const normBv = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset, byteLength: normBuf.length, target: 34962 });
    binChunks.push(normBuf);
    byteOffset += normBuf.length;

    const uvBv = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset, byteLength: uvBuf.length, target: 34962 });
    binChunks.push(uvBuf);
    byteOffset += uvBuf.length;

    const idxBv = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset, byteLength: idxBuf.length, target: 34963 });
    binChunks.push(idxBuf);
    byteOffset += idxBuf.length;

    const posAcc = accessors.length;
    accessors.push({
      bufferView: posBv,
      componentType: 5126,
      count: posF32.length / 3,
      type: 'VEC3',
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
    });
    const normAcc = accessors.length;
    accessors.push({ bufferView: normBv, componentType: 5126, count: normF32.length / 3, type: 'VEC3' });
    const uvAcc = accessors.length;
    accessors.push({ bufferView: uvBv, componentType: 5126, count: uvF32.length / 2, type: 'VEC2' });
    const idxAcc = accessors.length;
    accessors.push({ bufferView: idxBv, componentType: 5125, count: idxU32.length, type: 'SCALAR' });

    const matIdx = materials.length;
    materials.push({
      name: `${m.name}_mat`,
      pbrMetallicRoughness: {
        baseColorFactor: m.baseColor,
        roughnessFactor: m.roughness,
        metallicFactor: m.metalness,
      },
    });

    const meshIdx = gltfMeshes.length;
    gltfMeshes.push({
      name: m.name,
      primitives: [
        {
          attributes: { POSITION: posAcc, NORMAL: normAcc, TEXCOORD_0: uvAcc },
          indices: idxAcc,
          material: matIdx,
        },
      ],
    });

    nodes.push({ name: m.name, mesh: meshIdx });
  }

  const binPad = (4 - (byteOffset % 4)) % 4;
  if (binPad > 0) {
    binChunks.push(Buffer.alloc(binPad, 0));
    byteOffset += binPad;
  }
  const binBuf = Buffer.concat(binChunks);

  const gltfJson = {
    asset: { version: '2.0', generator: 'narah-studio-city-gen' },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, idx) => idx) }],
    nodes,
    meshes: gltfMeshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binBuf.length }],
  };

  let jsonBuf = Buffer.from(JSON.stringify(gltfJson), 'utf8');
  const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
  if (jsonPad > 0) {
    jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
  }

  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const out = Buffer.alloc(totalLen);
  let off = 0;
  out.writeUInt32LE(0x46546c67, off);
  off += 4;
  out.writeUInt32LE(2, off);
  off += 4;
  out.writeUInt32LE(totalLen, off);
  off += 4;
  out.writeUInt32LE(jsonBuf.length, off);
  off += 4;
  out.writeUInt32LE(0x4e4f534a, off);
  off += 4;
  jsonBuf.copy(out, off);
  off += jsonBuf.length;
  out.writeUInt32LE(binBuf.length, off);
  off += 4;
  out.writeUInt32LE(0x004e4942, off);
  off += 4;
  binBuf.copy(out, off);
  return out;
}

function parseGeoJsonFeatures(
  geojsonPath: string,
  originLat: number,
  originLon: number,
  radiusM: number,
): Array<{ cx: number; cz: number; w: number; d: number; h: number; kind: 'building' | 'road' | 'water' }> {
  const raw = JSON.parse(fs.readFileSync(geojsonPath, 'utf8')) as {
    features?: Array<{
      properties?: Record<string, unknown>;
      geometry?: { type?: string; coordinates?: unknown };
    }>;
  };
  const features = raw.features ?? [];
  const metersPerDegLat = 111132.92;
  const metersPerDegLon = 111412.84 * Math.cos((originLat * Math.PI) / 180);

  const out: Array<{ cx: number; cz: number; w: number; d: number; h: number; kind: 'building' | 'road' | 'water' }> = [];

  for (const f of features) {
    const props = f.properties ?? {};
    const geom = f.geometry;
    if (!geom || !geom.coordinates) continue;

    let kind: 'building' | 'road' | 'water' = 'building';
    if (props.highway || props.kind === 'road') kind = 'road';
    else if (props.waterway || props.natural === 'water' || props.kind === 'water') kind = 'water';

    const ring =
      geom.type === 'Polygon'
        ? ((geom.coordinates as number[][][])[0] ?? [])
        : geom.type === 'LineString'
          ? (geom.coordinates as number[][])
          : [];
    if (ring.length < 2) continue;

    let minX = Infinity,
      maxX = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    for (const pt of ring) {
      const x = (pt[0] - originLon) * metersPerDegLon;
      const z = -(pt[1] - originLat) * metersPerDegLat;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    if (Math.hypot(cx, cz) > radiusM * 1.35) continue;

    const w = Math.max(2.5, maxX - minX);
    const d = Math.max(2.5, maxZ - minZ);
    const levels = Number(props['building:levels'] ?? props.levels ?? 0);
    const h = kind === 'building' ? Math.max(4, Number(props.height ?? (levels > 0 ? levels * 3.4 : 12))) : 0.22;
    out.push({ cx, cz, w, d, h, kind });
  }
  return out;
}

export async function generateCityBlockout(opts: CityBlockoutOptions): Promise<CityBlockoutResult> {
  const outDir = path.resolve(opts.outDir);
  fs.mkdirSync(outDir, { recursive: true });
  const slug = (opts.name ?? `city_${opts.lat.toFixed(3)}_${opts.lon.toFixed(3)}`).replace(/[^a-zA-Z0-9_-]/g, '_');

  const buildingsAcc: MeshGeometryAccumulator = {
    name: 'city_buildings',
    baseColor: [0.24, 0.25, 0.27, 1.0],
    roughness: 0.78,
    metalness: 0.08,
    positions: [],
    normals: [],
    uvs: [],
    indices: [],
  };
  const roadsAcc: MeshGeometryAccumulator = {
    name: 'city_roads',
    baseColor: [0.11, 0.12, 0.14, 1.0],
    roughness: 0.88,
    metalness: 0.04,
    positions: [],
    normals: [],
    uvs: [],
    indices: [],
  };
  const waterAcc: MeshGeometryAccumulator = {
    name: 'city_water',
    baseColor: [0.06, 0.16, 0.21, 1.0],
    roughness: 0.15,
    metalness: 0.35,
    positions: [],
    normals: [],
    uvs: [],
    indices: [],
  };

  let buildingCount = 0;
  let roadCount = 0;
  let waterCount = 0;
  const buildingColliders: EntityRecord[] = [];

  if (opts.geojsonPath && fs.existsSync(opts.geojsonPath)) {
    const parsed = parseGeoJsonFeatures(opts.geojsonPath, opts.lat, opts.lon, opts.radiusM);
    for (let i = 0; i < parsed.length; i++) {
      const f = parsed[i];
      if (f.kind === 'building') {
        pushBox(buildingsAcc, f.cx, 0, f.cz, f.w, f.h, f.d);
        buildingCount++;
        if (buildingColliders.length < 48) {
          buildingColliders.push({
            id: `block_bldg_${i}`,
            name: `City Building ${i}`,
            tags: ['city', 'architecture', 'blockout'],
            enabled: true,
            components: {
              transform: { position: [f.cx, f.h * 0.5, f.cz], rotation: [0, 0, 0], scale: [1, 1, 1] },
              collider: { shape: 'box', layer: 'architecture', size: [f.w, f.h, f.d], offset: [0, 0, 0], isTrigger: false },
            },
          });
        }
      } else if (f.kind === 'road') {
        pushBox(roadsAcc, f.cx, 0.01, f.cz, f.w, 0.08, f.d);
        roadCount++;
      } else {
        pushBox(waterAcc, f.cx, -0.1, f.cz, f.w, 0.12, f.d);
        waterCount++;
      }
    }
  } else {
    // Deterministic offline procedural urban grid seeded by (lat, lon)
    const rng = seededRandom(opts.lat * 101.3 + opts.lon * 71.7);
    const radius = Math.max(30, Math.min(800, opts.radiusM));
    const blockPitch = 28;
    const roadWidth = 7.5;
    const gridSteps = Math.max(1, Math.floor(radius / blockPitch));

    // Canal running along X = -blockPitch * 0.5
    const canalX = -blockPitch * 0.5;
    pushBox(waterAcc, canalX, -0.15, 0, 11.5, 0.16, radius * 2.1);
    waterCount = 1;

    // Orthogonal avenues
    for (let g = -gridSteps; g <= gridSteps; g++) {
      const coord = g * blockPitch;
      pushBox(roadsAcc, coord, 0.0, 0, roadWidth, 0.08, radius * 2.1);
      pushBox(roadsAcc, 0, 0.01, coord, radius * 2.1, 0.08, roadWidth);
      roadCount += 2;
    }

    // Parcels inside city blocks
    let bIdx = 0;
    for (let gx = -gridSteps; gx < gridSteps; gx++) {
      for (let gz = -gridSteps; gz < gridSteps; gz++) {
        const blockCenterX = (gx + 0.5) * blockPitch;
        const blockCenterZ = (gz + 0.5) * blockPitch;
        if (Math.abs(blockCenterX - canalX) < 8.5) continue;
        if (Math.hypot(blockCenterX, blockCenterZ) > radius) continue;

        const sub = rng() > 0.45 ? 2 : 1;
        for (let sx = 0; sx < sub; sx++) {
          const w = (blockPitch - roadWidth - 3.5) / sub;
          const d = (blockPitch - roadWidth - 3.5) * (0.65 + rng() * 0.25);
          const cx = blockCenterX + (sub === 2 ? (sx === 0 ? -w * 0.55 : w * 0.55) : 0);
          const cz = blockCenterZ + (rng() - 0.5) * 2.4;
          const distCenter = Math.hypot(cx, cz) / radius;
          const h = Math.round((8 + (1 - distCenter * 0.55) * (10 + rng() * 26)) * 10) / 10;

          pushBox(buildingsAcc, cx, 0, cz, w, h, d);
          buildingCount++;

          if (buildingColliders.length < 48) {
            buildingColliders.push({
              id: `city_block_${bIdx}`,
              name: `Urban Tower ${bIdx}`,
              tags: ['city', 'architecture', 'blockout'],
              enabled: true,
              components: {
                transform: {
                  position: [Number(cx.toFixed(2)), Number((h * 0.5).toFixed(2)), Number(cz.toFixed(2))],
                  rotation: [0, 0, 0],
                  scale: [1, 1, 1],
                },
                collider: {
                  shape: 'box',
                  layer: 'architecture',
                  size: [Number(w.toFixed(2)), Number(h.toFixed(2)), Number(d.toFixed(2))],
                  offset: [0, 0, 0],
                  isTrigger: false,
                },
              },
            });
          }
          bIdx++;
        }
      }
    }
  }

  const glbFilename = `${slug}.glb`;
  const glbPath = path.join(outDir, glbFilename);
  const glbBuffer = buildMultiMeshGlbBuffer([buildingsAcc, roadsAcc, waterAcc]);
  fs.writeFileSync(glbPath, glbBuffer);

  let uv2Applied = false;
  if (opts.uv2) {
    await unwrapGlbUv2(glbPath, glbPath, { resolution: 1024, marginPx: 4, sdLimit: 4.5 });
    uv2Applied = true;
  }

  const totalTriangles = Math.floor(
    (buildingsAcc.indices.length + roadsAcc.indices.length + waterAcc.indices.length) / 3,
  );

  const sceneDoc: SceneDocument = SceneSchema.parse({
    schemaVersion: 1,
    id: slug,
    name: `City Blockout (${opts.lat.toFixed(4)}, ${opts.lon.toFixed(4)})`,
    environment: {
      background: '#0b0e13',
      fogColor: '#131821',
      fogNear: 25,
      fogFar: Math.max(120, opts.radiusM * 1.6),
      ambientCap: 0.26,
      pmremIntensity: 0.6,
    },
    gi: {
      bakedChannels: ['lm_tube', 'lm_clerestory'],
      probeBoundsMin: [-opts.radiusM, 0, -opts.radiusM],
      probeBoundsMax: [opts.radiusM, 60, opts.radiusM],
      rc3dEnabled: true,
      rc3dBoundsMin: [-opts.radiusM, 0, -opts.radiusM],
      rc3dBoundsMax: [opts.radiusM, 60, opts.radiusM],
      rc3dBounceGain: 0.38,
    },
    entities: [
      {
        id: 'city_main_camera',
        name: 'Aerial Blockout Camera',
        tags: ['camera'],
        enabled: true,
        components: {
          transform: { position: [0, 32, opts.radiusM * 0.65], rotation: [-0.42, 0, 0], scale: [1, 1, 1] },
          camera: { fov: 48, near: 0.2, far: 1200, focusDistance: 45, dofBlur: 0.08, isMain: true },
        },
      },
      {
        id: 'city_sun_light',
        name: 'City Key Directional Light',
        tags: ['light'],
        enabled: true,
        components: {
          transform: { position: [40, 85, 30], rotation: [-0.85, 0.35, 0], scale: [1, 1, 1] },
          light: { kind: 'directional', color: '#fff1dd', intensity: 2.8, castShadow: true, giChannel: 'none' },
        },
      },
      {
        id: 'city_ground_plane',
        name: 'City Base Ground Plane',
        tags: ['floor', 'architecture'],
        enabled: true,
        components: {
          transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
          mesh: { primitive: 'plane', dimensions: [opts.radiusM * 2.5, 1, opts.radiusM * 2.5], castShadow: false, receiveShadow: true, visible: true },
          collider: { shape: 'plane', layer: 'floor', offset: [0, 0, 0], isTrigger: false },
          navMesh: {
            boundsMin: [-opts.radiusM, 0, -opts.radiusM],
            boundsMax: [opts.radiusM, 4, opts.radiusM],
            cellSizeM: 3.0,
            agentRadiusM: 0.5,
            autoBuildObstacles: true,
          },
        },
      },
      {
        id: 'city_geometry_mesh',
        name: `Generated City Blockout (${buildingCount} buildings)`,
        tags: ['city', 'architecture', 'virtualMesh'],
        enabled: true,
        components: {
          transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
          mesh: { asset: glbFilename, castShadow: true, receiveShadow: true, visible: true },
          virtualMesh: { maxTrisPerCluster: 128, lodErrorPx: 1.8, frustumCulling: true, drawBoundsDebug: false },
        },
      },
      ...buildingColliders,
    ],
  });

  const sceneJsonPath = path.join(outDir, `${slug}.scene.json`);
  fs.writeFileSync(sceneJsonPath, JSON.stringify(sceneDoc, null, 2));

  return {
    glbPath,
    sceneJsonPath,
    buildingCount,
    roadCount,
    waterCount,
    totalTriangles,
    uv2Applied,
  };
}

async function runCli(): Promise<void> {
  const args = process.argv.slice(2);
  let lat = 12.9716;
  let lon = 77.5946;
  let radiusM = 140;
  let outDir = '';
  let name: string | undefined;
  let geojsonPath: string | undefined;
  let uv2 = false;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--lat' && args[i + 1]) lat = Number(args[++i]);
    else if (a === '--lon' && args[i + 1]) lon = Number(args[++i]);
    else if (a === '--radius' && args[i + 1]) radiusM = Number(args[++i]);
    else if (a === '--out-dir' && args[i + 1]) outDir = args[++i];
    else if (a === '--name' && args[i + 1]) name = args[++i];
    else if (a === '--geojson' && args[i + 1]) geojsonPath = args[++i];
    else if (a === '--uv2') uv2 = true;
  }

  if (!outDir) {
    console.error(
      'Usage: npx tsx tools/city-gen/build_city.ts --lat 12.9716 --lon 77.5946 --radius 140 --out-dir <dir> [--geojson <file>] [--uv2]',
    );
    process.exit(1);
  }

  const res = await generateCityBlockout({ lat, lon, radiusM, outDir, name, geojsonPath, uv2 });
  console.log(
    `[CITY-GEN] buildings=${res.buildingCount} | roads=${res.roadCount} | water=${res.waterCount} | tris=${res.totalTriangles} | uv2=${res.uv2Applied} | glb=${path.relative(process.cwd(), res.glbPath)}`,
  );
}

const isDirectExec =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(import.meta.filename);

if (isDirectExec) {
  runCli().catch((err) => {
    console.error('[CITY-GEN] ERROR:', err);
    process.exit(1);
  });
}
