import * as THREE from 'three/webgpu';

/**
 * ============================================================================
 * SHARED DENSE BRUTALIST MICRO-ARCHITECTURE BUILDER + UV1 ATLAS PACKER
 * ============================================================================
 * Used identically by BOTH:
 *   1. `src/world.ts` (runtime WebGPU/TSL rendering)
 *   2. `scripts/bake_narah_gi.ts` (standalone C++17 SAH-BVH 4-bounce GI baker)
 *
 * Guarantees bit-for-bit identical world coordinates, normals, and non-overlapping
 * `uv1` lightmap coordinates (>= 6px gutter at 1024x1024) between offline bake
 * and real-time playback!
 */

export const CORRIDOR_PILLAR_COUNT = 20;
export const CORRIDOR_Z_START = -34.0;
export const CORRIDOR_Z_STEP = 4.85;
export const BAKED_LM_RESOLUTION = 1024;
export const BAKED_LM_GUTTER_PX = 6;

export const PROBE_VOLUME_MIN: readonly [number, number, number] = [-12.0, 0.0, -40.0];
export const PROBE_VOLUME_MAX: readonly [number, number, number] = [12.0, 16.0, 24.0];

export const FLOOR_BAKE_BOUNDS = {
  xMin: -11.6,
  xMax: 11.6,
  zMin: -40.0,
  zMax: 24.0,
} as const;

export const WALKWAY_BAKE_BOUNDS = {
  xMin: -1.19,
  xMax: 1.19,
  zMin: -6.0,
  zMax: 20.0,
} as const;

export interface LightmapUvRect {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
}

export interface BakeTriangle {
  v0: [number, number, number];
  v1: [number, number, number];
  v2: [number, number, number];
  n0: [number, number, number];
  n1: [number, number, number];
  n2: [number, number, number];
  uv0: [number, number];
  uv1: [number, number];
  uv2: [number, number];
  albedo: [number, number, number];
  chartId: number;
}

export type BakedMeshGroupKey =
  | 'leftWingConcrete'
  | 'rightWingConcrete'
  | 'ceilingConcrete'
  | 'chamberStaticConcrete'
  | 'daisConcrete'
  | 'darkPortalConcrete'
  | 'floorPatch'
  | 'walkwayPatch';

export type IronDetailGroupKey =
  | 'leftWingIron'
  | 'rightWingIron'
  | 'chamberIron'
  | 'portalIron';

export interface BrutalistCorridorBuildResult {
  geometries: {
    leftWingConcrete: THREE.BufferGeometry;
    rightWingConcrete: THREE.BufferGeometry;
    ceilingConcrete: THREE.BufferGeometry;
    chamberStaticConcrete: THREE.BufferGeometry;
    daisConcrete: THREE.BufferGeometry;
    darkPortalConcrete: THREE.BufferGeometry;
    leftWingIron: THREE.BufferGeometry;
    rightWingIron: THREE.BufferGeometry;
    chamberIron: THREE.BufferGeometry;
    portalIron: THREE.BufferGeometry;
  };
  floorLightmapRect: LightmapUvRect;
  walkwayLightmapRect: LightmapUvRect;
  bakeTriangles: BakeTriangle[];
  occluderTriangles: BakeTriangle[];
  stats: {
    bakedTriCount: number;
    occluderTriCount: number;
    chartCount: number;
    atlasUtilization: number;
    minGutterPx: number;
    texelsPerMeter: number;
  };
}

interface RawQuadChart {
  chartId: number;
  group: BakedMeshGroupKey;
  /** World-space 4 corners in CCW order: p0 (0,0), p1 (1,0), p2 (1,1), p3 (0,1). */
  corners: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
  normal: [number, number, number];
  /** Local offset subtracted when emitting runtime BufferGeometry (e.g., dais is child of throneGroup at z=-5.5). */
  runtimeOffset: [number, number, number];
  widthM: number;
  heightM: number;
  priority: number;
  albedo: [number, number, number];
  /** Packed UV1 bounds assigned by shelf packer. */
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

interface RawIronTri {
  group: IronDetailGroupKey;
  v0: [number, number, number];
  v1: [number, number, number];
  v2: [number, number, number];
  n: [number, number, number];
  runtimeOffset: [number, number, number];
  albedo: [number, number, number];
}

function hash01(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function normalize3(x: number, y: number, z: number): [number, number, number] {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}

function sub3(
  a: [number, number, number],
  b: [number, number, number],
): [number, number, number] {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross3(
  a: [number, number, number],
  b: [number, number, number],
): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/**
 * Deterministic Skyline/Shelf rectangle packer with guaranteed `gutterPx` margin.
 * Solves maximum `texelsPerMeter` via binary search so every chart fits cleanly inside `[0,1]^2`
 * with ZERO overlaps and >= 6px gutter at `1024x1024`.
 */
function packChartsIntoAtlas(
  charts: RawQuadChart[],
  atlasRes: number,
  gutterPx: number,
): { texelsPerMeter: number; utilization: number } {
  // Sort strictly by effective shelf height descending (NFDH optimal shelf utilization)
  const sorted = charts.slice().sort((a, b) => {
    const ha = a.heightM * a.priority;
    const hb = b.heightM * b.priority;
    if (Math.abs(hb - ha) > 1e-4) return hb - ha;
    return b.widthM * b.priority - a.widthM * a.priority;
  });

  const tryPack = (tpm: number, apply: boolean): { fits: boolean; usedArea: number } => {
    let cursorX = gutterPx;
    let cursorY = gutterPx;
    let shelfH = 0;
    let usedArea = 0;

    for (let i = 0; i < sorted.length; i++) {
      const ch = sorted[i];
      const wPx = Math.max(3, Math.ceil(ch.widthM * ch.priority * tpm));
      const hPx = Math.max(3, Math.ceil(ch.heightM * ch.priority * tpm));

      if (wPx + gutterPx * 2 > atlasRes || hPx + gutterPx * 2 > atlasRes) {
        return { fits: false, usedArea: 0 };
      }

      if (cursorX + wPx + gutterPx > atlasRes) {
        cursorX = gutterPx;
        cursorY += shelfH + gutterPx;
        shelfH = 0;
      }
      if (cursorY + hPx + gutterPx > atlasRes) {
        return { fits: false, usedArea: 0 };
      }

      if (apply) {
        ch.u0 = cursorX / atlasRes;
        ch.v0 = cursorY / atlasRes;
        ch.u1 = (cursorX + wPx) / atlasRes;
        ch.v1 = (cursorY + hPx) / atlasRes;
      }

      usedArea += wPx * hPx;
      cursorX += wPx + gutterPx;
      if (hPx > shelfH) shelfH = hPx;
    }

    return { fits: true, usedArea };
  };

  let lo = 0.5;
  let hi = 48.0;
  for (let iter = 0; iter < 24; iter++) {
    const mid = 0.5 * (lo + hi);
    if (tryPack(mid, false).fits) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const finalRes = tryPack(lo * 0.992, true);
  return {
    texelsPerMeter: lo * 0.992,
    utilization: finalRes.usedArea / (atlasRes * atlasRes),
  };
}

/**
 * Helper emitting axis-aligned or sloped architectural boxes/quads into `charts` (baked concrete)
 * or `ironTris` (forged iron brackets/grates/conduits/rebar), automatically skipping occluded
 * outer/buried faces so every texel in the 1024x1024 lightmap is spent on visible camera-facing concrete!
 */
export function buildBrutalistCorridorGeometry(): BrutalistCorridorBuildResult {
  const charts: RawQuadChart[] = [];
  const ironTris: RawIronTri[] = [];
  const occluderTriangles: BakeTriangle[] = [];
  let nextChartId = 1;

  // Physically grounded concrete & oxidized iron bounce albedos for colored 4-bounce GI:
  // subtle warm rust on iron/rebar, damp olive-slate on lower plinths, cool raw concrete overhead!
  const ALB_WALL_DRY: [number, number, number] = [0.275, 0.28, 0.295];
  const ALB_WALL_PLINTH: [number, number, number] = [0.155, 0.195, 0.145]; // damp concrete + kaayi bounce tint
  const ALB_SOFFIT: [number, number, number] = [0.24, 0.25, 0.27];
  const ALB_ATRIUM: [number, number, number] = [0.285, 0.305, 0.335];
  const ALB_FLOOR_DAMP: [number, number, number] = [0.215, 0.22, 0.21];
  const ALB_WALKWAY: [number, number, number] = [0.315, 0.30, 0.28];
  const ALB_DAIS: [number, number, number] = [0.245, 0.235, 0.225];
  const ALB_PORTAL: [number, number, number] = [0.155, 0.165, 0.185];
  const ALB_PILLAR: [number, number, number] = [0.27, 0.27, 0.275];
  const ALB_THRONE: [number, number, number] = [0.235, 0.225, 0.215];
  const ALB_IRON: [number, number, number] = [0.21, 0.13, 0.095]; // warm oxidized rust bounce

  const ZERO_OFF: [number, number, number] = [0, 0, 0];
  const DAIS_OFF: [number, number, number] = [0, 0, -5.5];
  const PORTAL_OFF: [number, number, number] = [0, 0, -38.0];

  const pushQuad = (
    group: BakedMeshGroupKey,
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    priority: number,
    albedo: [number, number, number],
    runtimeOffset: [number, number, number] = ZERO_OFF,
  ): RawQuadChart => {
    const e1 = sub3(p1, p0);
    const e2 = sub3(p3, p0);
    const nRaw = cross3(e1, e2);
    const n = normalize3(nRaw[0], nRaw[1], nRaw[2]);
    const wM = Math.max(0.05, Math.hypot(e1[0], e1[1], e1[2]));
    const hM = Math.max(0.05, Math.hypot(e2[0], e2[1], e2[2]));
    const ch: RawQuadChart = {
      chartId: nextChartId++,
      group,
      corners: [p0, p1, p2, p3],
      normal: n,
      runtimeOffset,
      widthM: wM,
      heightM: hM,
      priority,
      albedo,
      u0: 0,
      v0: 0,
      u1: 0,
      v1: 0,
    };
    charts.push(ch);
    return ch;
  };

  /**
   * Emit an axis-aligned box with selective face mask (`+x,-x,+y,-y,+z,-z`).
   * Long faces along Z can be split into segments so huge 100m slabs pack cleanly into 1024x1024!
   */
  const pushBakedBox = (
    group: BakedMeshGroupKey,
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    priority: number,
    albedo: [number, number, number],
    faces: { px?: boolean; nx?: boolean; py?: boolean; ny?: boolean; pz?: boolean; nz?: boolean } = {
      px: true,
      nx: true,
      py: true,
      ny: true,
      pz: true,
      nz: true,
    },
    runtimeOffset: [number, number, number] = ZERO_OFF,
    zSplits = 1,
  ) => {
    const x0 = cx - sx * 0.5;
    const x1 = cx + sx * 0.5;
    const y0 = cy - sy * 0.5;
    const y1 = cy + sy * 0.5;
    const zStart = cz - sz * 0.5;
    const zStep = sz / Math.max(1, zSplits);

    for (let s = 0; s < Math.max(1, zSplits); s++) {
      const z0 = zStart + s * zStep;
      const z1 = z0 + zStep;
      // Boost priority near hero Act I zone (`z in [-16, +14]`)!
      const zMid = 0.5 * (z0 + z1);
      const heroBoost = zMid >= -16 && zMid <= 14 ? 1.25 : 0.72;
      const effP = priority * heroBoost;

      if (faces.px) {
        pushQuad(group, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], effP, albedo, runtimeOffset);
      }
      if (faces.nx) {
        pushQuad(group, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], effP, albedo, runtimeOffset);
      }
      if (faces.py) {
        pushQuad(group, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], effP, albedo, runtimeOffset);
      }
      if (faces.ny) {
        pushQuad(group, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], effP, albedo, runtimeOffset);
      }
      if (faces.pz && s === zSplits - 1) {
        pushQuad(group, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], effP, albedo, runtimeOffset);
      }
      if (faces.nz && s === 0) {
        pushQuad(group, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], effP, albedo, runtimeOffset);
      }
    }
  };

  /** Emit a non-UV1 iron/steel detail box (rendered with forged iron material + exported as BVH occluder!). */
  const pushIronBox = (
    group: IronDetailGroupKey,
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    rotX = 0,
    rotY = 0,
    rotZ = 0,
    runtimeOffset: [number, number, number] = ZERO_OFF,
  ) => {
    const euler = new THREE.Euler(rotX, rotY, rotZ);
    const q = new THREE.Quaternion().setFromEuler(euler);
    const v = new THREE.Vector3();
    const xform = (lx: number, ly: number, lz: number): [number, number, number] => {
      v.set(lx * sx * 0.5, ly * sy * 0.5, lz * sz * 0.5).applyQuaternion(q);
      return [cx + v.x, cy + v.y, cz + v.z];
    };
    const c = [
      xform(-1, -1, -1), // 0
      xform(1, -1, -1),  // 1
      xform(1, 1, -1),   // 2
      xform(-1, 1, -1),  // 3
      xform(-1, -1, 1),  // 4
      xform(1, -1, 1),   // 5
      xform(1, 1, 1),    // 6
      xform(-1, 1, 1),   // 7
    ];
    const quads: [number, number, number, number][] = [
      [5, 1, 2, 6], // +X
      [0, 4, 7, 3], // -X
      [7, 6, 2, 3], // +Y
      [0, 1, 5, 4], // -Y
      [4, 5, 6, 7], // +Z
      [1, 0, 3, 2], // -Z
    ];
    for (const [a, b, d, e] of quads) {
      const nRaw = cross3(sub3(c[b], c[a]), sub3(c[e], c[a]));
      const n = normalize3(nRaw[0], nRaw[1], nRaw[2]);
      ironTris.push({ group, v0: c[a], v1: c[b], v2: c[d], n, runtimeOffset, albedo: ALB_IRON });
      ironTris.push({ group, v0: c[a], v1: c[d], v2: c[e], n, runtimeOffset, albedo: ALB_IRON });
    }
  };

  /** Emit a lightweight occluder-only triangle into the C++ BVH (for sculpted GLB pillars & throne). */
  const pushOccluderQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    albedo: [number, number, number],
  ) => {
    const nRaw = cross3(sub3(p1, p0), sub3(p3, p0));
    const n = normalize3(nRaw[0], nRaw[1], nRaw[2]);
    occluderTriangles.push({
      v0: p0,
      v1: p1,
      v2: p2,
      n0: n,
      n1: n,
      n2: n,
      uv0: [0, 0],
      uv1: [0, 0],
      uv2: [0, 0],
      albedo,
      chartId: 0,
    });
    occluderTriangles.push({
      v0: p0,
      v1: p2,
      v2: p3,
      n0: n,
      n1: n,
      n2: n,
      uv0: [0, 0],
      uv1: [0, 0],
      uv2: [0, 0],
      albedo,
      chartId: 0,
    });
  };

  const pushOccluderPrism = (
    cx: number,
    zCenter: number,
    yBot: number,
    yTop: number,
    rxBot: number,
    rzBot: number,
    rxTop: number,
    rzTop: number,
    sides: number,
    rotY: number,
    albedo: [number, number, number],
  ) => {
    const ringBot: [number, number, number][] = [];
    const ringTop: [number, number, number][] = [];
    for (let s = 0; s < sides; s++) {
      const a = rotY + (s / sides) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      ringBot.push([cx + ca * rxBot, yBot, zCenter + sa * rzBot]);
      ringTop.push([cx + ca * rxTop, yTop, zCenter + sa * rzTop]);
    }
    for (let s = 0; s < sides; s++) {
      const next = (s + 1) % sides;
      pushOccluderQuad(ringBot[s], ringBot[next], ringTop[next], ringTop[s], albedo);
    }
  };

  // ============================================================================
  // 1. DEDICATED HIGH-DENSITY CHAMBER FLOOR & CENTRAL WALKWAY LIGHTMAP CHARTS
  // ============================================================================
  const floorChart = pushQuad(
    'floorPatch',
    [FLOOR_BAKE_BOUNDS.xMin, 0.002, FLOOR_BAKE_BOUNDS.zMax],
    [FLOOR_BAKE_BOUNDS.xMax, 0.002, FLOOR_BAKE_BOUNDS.zMax],
    [FLOOR_BAKE_BOUNDS.xMax, 0.002, FLOOR_BAKE_BOUNDS.zMin],
    [FLOOR_BAKE_BOUNDS.xMin, 0.002, FLOOR_BAKE_BOUNDS.zMin],
    2.45, // Hero priority -> high texel density on damp chamber floor!
    ALB_FLOOR_DAMP,
  );

  const walkwayChart = pushQuad(
    'walkwayPatch',
    [WALKWAY_BAKE_BOUNDS.xMin, 0.105, WALKWAY_BAKE_BOUNDS.zMax],
    [WALKWAY_BAKE_BOUNDS.xMax, 0.105, WALKWAY_BAKE_BOUNDS.zMax],
    [WALKWAY_BAKE_BOUNDS.xMax, 0.105, WALKWAY_BAKE_BOUNDS.zMin],
    [WALKWAY_BAKE_BOUNDS.xMin, 0.105, WALKWAY_BAKE_BOUNDS.zMin],
    2.8, // Hero priority -> razor-sharp shadow & bounce along the fissure walkway!
    ALB_WALKWAY,
  );

  // ============================================================================
  // 2. BOARD-FORMED CONCRETE ALCOVE WALLS, LOW 5.8m COFFERED SOFFITS,
  //    HAUNCHED PIER CORBELS, CONDUITS, BOLTED DEAD CAGES & 15.5m ATRIUM CHASM
  // ============================================================================
  const HALL_Z_CENTER = 14.0;
  const HALL_LEN = 108.0;

  for (const side of [-1, 1] as const) {
    const wingKey: BakedMeshGroupKey = side < 0 ? 'leftWingConcrete' : 'rightWingConcrete';
    const ironKey: IronDetailGroupKey = side < 0 ? 'leftWingIron' : 'rightWingIron';
    const inwardFace = side < 0 ? { px: true } : { nx: true };

    // A. Outer Alcove Concrete Wall split into 4 board-formed vertical lift courses with recessed seams!
    const wallX = side * 11.2;
    // Chamfered damp plinth base (y = 0..0.38m) protruding 0.28m into alcove (kaayi moisture belt!)
    pushBakedBox(
      wingKey,
      side * 10.65,
      0.19,
      HALL_Z_CENTER,
      0.34,
      0.38,
      HALL_LEN,
      0.72,
      ALB_WALL_PLINTH,
      { ...inwardFace, py: true },
      ZERO_OFF,
      6,
    );
    // Main vertical board-formed courses separated by crisp 4cm shadow reveals
    const courses: readonly [number, number][] = [
      [0.38, 1.85],
      [1.90, 3.65],
      [3.70, 5.60],
    ];
    for (let cIdx = 0; cIdx < courses.length; cIdx++) {
      const [y0, y1] = courses[cIdx];
      pushBakedBox(
        wingKey,
        wallX,
        0.5 * (y0 + y1),
        HALL_Z_CENTER,
        0.88,
        y1 - y0,
        HALL_LEN,
        0.55,
        cIdx === 0 ? ALB_WALL_PLINTH : ALB_WALL_DRY,
        { ...inwardFace, py: true, ny: true },
        ZERO_OFF,
        5,
      );
    }

    // B. Low Oppressive 5.8m Side-Aisle Soffit (x = ±4.55 .. ±11.5m) with recessed inner reveal
    pushBakedBox(
      wingKey,
      side * 8.15,
      5.86,
      HALL_Z_CENTER,
      7.2,
      0.48,
      HALL_LEN,
      0.85,
      ALB_SOFFIT,
      { ny: true, ...inwardFace },
      ZERO_OFF,
      6,
    );
    // Inner soffit edge drop fascia lip framing the 15.5m central light-well chasm cleanly
    pushBakedBox(
      wingKey,
      side * 4.72,
      5.50,
      HALL_Z_CENTER,
      0.36,
      0.32,
      HALL_LEN,
      1.15,
      ALB_SOFFIT,
      { ny: true, px: true, nx: true },
      ZERO_OFF,
      6,
    );

    // C. 15.5m Soaring Central Atrium Light-Well Chasm Wall (x = ±4.88, y = 5.85..15.65m)
    //    Broken into horizontal board-formed concrete ledges & recessed clerestory bands!
    pushBakedBox(
      wingKey,
      side * 4.88,
      8.10,
      HALL_Z_CENTER,
      0.65,
      4.50,
      HALL_LEN,
      0.70,
      ALB_ATRIUM,
      { ...inwardFace },
      ZERO_OFF,
      5,
    );
    // Protruding horizontal formwork belt ledge at y = 10.3m catching cold clerestory raking light!
    pushBakedBox(
      wingKey,
      side * 4.64,
      10.32,
      HALL_Z_CENTER,
      0.32,
      0.22,
      HALL_LEN,
      0.85,
      ALB_ATRIUM,
      { ...inwardFace, py: true, ny: true },
      ZERO_OFF,
      5,
    );
    pushBakedBox(
      wingKey,
      side * 4.88,
      13.05,
      HALL_Z_CENTER,
      0.65,
      5.25,
      HALL_LEN,
      0.58,
      ALB_ATRIUM,
      { ...inwardFace },
      ZERO_OFF,
      5,
    );

    // D. Continuous Rusted Steel Electrical Conduit Runs along the 5.8m soffit spine & atrium edge
    pushIronBox(ironKey, side * 5.45, 5.54, HALL_Z_CENTER, 0.045, 0.045, HALL_LEN - 4.0);
    pushIronBox(ironKey, side * 5.60, 5.54, HALL_Z_CENTER, 0.032, 0.032, HALL_LEN - 4.0);

    // E. Per-Bay Architectural Details (20 Bays along z = -34 .. +58m):
    //    - Transverse coffer drop-beams
    //    - Haunched brutalist concrete pier corbel brackets
    //    - Outer alcove vertical pilasters + recessed tie-rod divot bosses
    //    - Bolted dead fluorescent cages + mounting straps + junction boxes
    //    - Protruding bent rusted rebar at chipped pier bases
    for (let i = 0; i < CORRIDOR_PILLAR_COUNT; i++) {
      const z = CORRIDOR_Z_START + i * CORRIDOR_Z_STEP;
      const inHeroZone = z >= -26 && z <= 22;
      const bayPrio = inHeroZone ? 0.82 : 0.28;

      // Transverse ceiling drop-beam under 5.8m soffit
      pushBakedBox(
        wingKey,
        side * 7.95,
        5.42,
        z,
        6.7,
        0.44,
        0.52,
        bayPrio,
        ALB_SOFFIT,
        { ny: true, pz: true, nz: true, ...inwardFace },
      );

      // Haunched brutalist concrete pier corbel bracket locking each eroded pier into the drop-beam!
      pushBakedBox(
        wingKey,
        side * 6.35,
        5.05,
        z,
        2.35,
        0.34,
        1.95,
        bayPrio,
        ALB_SOFFIT,
        { ny: true, ...inwardFace, pz: true, nz: true },
      );
      pushBakedBox(
        wingKey,
        side * 6.35,
        4.76,
        z,
        1.92,
        0.26,
        1.52,
        bayPrio * 0.85,
        ALB_SOFFIT,
        { ny: true, ...inwardFace, pz: true, nz: true },
      );

      // Outer alcove wall vertical concrete pilaster + plinth footing
      pushBakedBox(
        wingKey,
        side * 10.55,
        2.95,
        z,
        0.52,
        5.45,
        0.68,
        bayPrio * 0.62,
        ALB_WALL_DRY,
        { ...inwardFace, pz: true, nz: true },
      );

      // Upper atrium vertical concrete ribs flanking the high clerestory reveals (every other bay)
      if (i % 2 === 0) {
        pushBakedBox(
          wingKey,
          side * 4.62,
          12.15,
          z + 1.8,
          0.34,
          3.65,
          0.42,
          bayPrio * 0.65,
          ALB_ATRIUM,
          { ...inwardFace, pz: true, nz: true },
        );
      }

      // Bolted Industrial Dead Fluorescent Cage (housing + twin mounting brackets + junction box)
      const cageZ = z + 1.45;
      pushIronBox(ironKey, side * 5.05, 5.46, cageZ, 0.20, 0.085, 1.88);
      pushIronBox(ironKey, side * 5.05, 5.56, cageZ - 0.68, 0.26, 0.14, 0.08);
      pushIronBox(ironKey, side * 5.05, 5.56, cageZ + 0.68, 0.26, 0.14, 0.08);
      // Outer row of recessed dead fluorescent cages matching Painting 1's deep ceiling perspective!
      pushIronBox(ironKey, side * 7.85, 5.54, cageZ, 0.18, 0.075, 1.80);
      // Bolted electrical junction box on the soffit drop-beam
      pushIronBox(ironKey, side * 5.48, 5.48, z + 0.36, 0.22, 0.16, 0.22);

      // Exposed Bent Rusted Rebar clusters protruding from chipped concrete pier bases in hero zone!
      if (inHeroZone) {
        const jitter = (side < 0 ? Math.sin(i * 4.7) : Math.cos(i * 5.3)) * 0.14;
        const px = side * 6.35 + jitter * 1.1;
        const innerEdgeX = px - side * 0.96;
        for (let r = 0; r < 3; r++) {
          const seed = i * 19.3 + r * 7.1 + (side > 0 ? 50 : 0);
          const ry = 0.18 + hash01(seed + 1) * 0.62;
          const rz = z + (hash01(seed + 2) - 0.5) * 1.15;
          const len = 0.28 + hash01(seed + 3) * 0.28;
          const pitch = (hash01(seed + 4) - 0.5) * 0.45;
          const yaw = (hash01(seed + 5) - 0.5) * 0.55;
          pushIronBox(ironKey, innerEdgeX - side * len * 0.38, ry, rz, len, 0.016, 0.016, pitch, yaw, side * 0.22);
        }
      }
    }
  }

  // ============================================================================
  // 3. HIGH 15.6m ATRIUM ROOF SLAB + 20 MONUMENTAL TRANSVERSE CEILING RIBS
  // ============================================================================
  pushBakedBox(
    'ceilingConcrete',
    0,
    15.68,
    HALL_Z_CENTER,
    10.4,
    0.58,
    HALL_LEN,
    0.45,
    ALB_ATRIUM,
    { ny: true },
    ZERO_OFF,
    5,
  );
  for (let i = 0; i < CORRIDOR_PILLAR_COUNT; i++) {
    const z = CORRIDOR_Z_START + i * CORRIDOR_Z_STEP;
    pushBakedBox(
      'ceilingConcrete',
      0,
      15.08,
      z,
      9.4,
      0.58,
      0.56,
      0.55,
      ALB_ATRIUM,
      { ny: true, pz: true, nz: true },
    );
    // Stepped lower rib flange catching grazing atrium bounce
    pushBakedBox(
      'ceilingConcrete',
      0,
      14.72,
      z,
      9.2,
      0.16,
      0.34,
      0.50,
      ALB_ATRIUM,
      { ny: true, pz: true, nz: true },
    );
  }

  // ============================================================================
  // 4. BACK BULKHEAD WALLS, STEPPED WALKWAY CURBS, DRAINAGE GRATES & FLOOR RUBBLE
  // ============================================================================
  // Flanking brutalist back bulkhead walls at z = -38m
  pushBakedBox(
    'chamberStaticConcrete',
    -7.6,
    8.0,
    -38.0,
    9.6,
    16.0,
    1.4,
    0.55,
    ALB_WALL_DRY,
    { pz: true, px: true },
  );
  pushBakedBox(
    'chamberStaticConcrete',
    7.6,
    8.0,
    -38.0,
    9.6,
    16.0,
    1.4,
    0.55,
    ALB_WALL_DRY,
    { pz: true, nx: true },
  );
  pushBakedBox(
    'chamberStaticConcrete',
    0,
    11.8,
    -38.0,
    6.4,
    8.4,
    1.4,
    0.55,
    ALB_WALL_DRY,
    { pz: true, ny: true },
  );

  // Cracked 2-step chamfered walkway concrete curbs (`x = ±1.24m`, segmented with expansion joints!)
  const curbSegCount = 10;
  const curbTotalLen = 26.0;
  const curbZStart = -6.0;
  const curbSegLen = curbTotalLen / curbSegCount;
  for (const side of [-1, 1] as const) {
    for (let s = 0; s < curbSegCount; s++) {
      const cz = curbZStart + (s + 0.5) * curbSegLen;
      // Upper curb shoulder with 2.5cm expansion joint gap between slabs
      pushBakedBox(
        'chamberStaticConcrete',
        side * 1.24,
        0.062,
        cz,
        0.15,
        0.124,
        curbSegLen - 0.035,
        1.45,
        ALB_WALKWAY,
        { py: true, px: true, nx: true, pz: true, nz: true },
      );
      // Lower beveled toe curb flanking the drainage trench
      pushBakedBox(
        'chamberStaticConcrete',
        side * 1.36,
        0.025,
        cz,
        0.12,
        0.05,
        curbSegLen - 0.035,
        1.20,
        ALB_WALL_PLINTH,
        { py: true, px: true, nx: true },
      );
    }

    // Recessed Iron Drainage Grates flanking the fissure walkway (`x = ±1.56m`, `z = -3.8 .. +16.5m`)
    for (let g = 0; g < 8; g++) {
      const gz = -3.4 + g * 2.6;
      // Outer iron frame rails
      pushIronBox('chamberIron', side * 1.56, 0.014, gz - 0.42, 0.34, 0.024, 0.035);
      pushIronBox('chamberIron', side * 1.56, 0.014, gz + 0.42, 0.34, 0.024, 0.035);
      pushIronBox('chamberIron', side * 1.40, 0.014, gz, 0.03, 0.024, 0.88);
      pushIronBox('chamberIron', side * 1.72, 0.014, gz, 0.03, 0.024, 0.88);
      // 7 crisp parallel forged iron grate bars catching wet overhead specular!
      for (let b = 0; b < 7; b++) {
        const bz = gz - 0.33 + b * 0.11;
        pushIronBox('chamberIron', side * 1.56, 0.015, bz, 0.30, 0.018, 0.022);
      }
    }
  }

  // Low spalled concrete shards tucked organically beside curb toes & chipped pier bases (zero boxy open-aisle blocks!)
  const rubbleSpots: readonly [number, number, number, number, number][] = [
    [-1.82, -2.5, 0.22, 0.042, 0.16],
    [-1.96, -2.28, 0.12, 0.028, 0.10],
    [1.86, -3.15, 0.24, 0.045, 0.18],
    [2.05, -2.92, 0.13, 0.030, 0.11],
    [-4.92, -0.6, 0.34, 0.055, 0.24],
    [-5.18, -0.2, 0.18, 0.038, 0.15],
    [4.95, 1.4, 0.30, 0.050, 0.22],
    [-1.84, 5.2, 0.21, 0.038, 0.17],
    [1.88, 6.1, 0.18, 0.034, 0.15],
    [-4.88, -4.7, 0.36, 0.058, 0.26],
    [4.84, -5.1, 0.32, 0.052, 0.24],
    [-4.95, -7.8, 0.30, 0.050, 0.22],
    [4.92, -8.3, 0.28, 0.046, 0.20],
    [-5.05, 9.6, 0.26, 0.044, 0.20],
    [5.02, 10.4, 0.28, 0.046, 0.21],
  ];
  for (let i = 0; i < rubbleSpots.length; i++) {
    const [rx, rz, rw, rh, rd] = rubbleSpots[i];
    pushBakedBox(
      'chamberStaticConcrete',
      rx,
      rh * 0.5,
      rz,
      rw,
      rh,
      rd,
      0.85,
      ALB_WALL_PLINTH,
      { py: true, px: true, nx: true, pz: true, nz: true },
    );
  }
  // Tiny scattered stray forged nails catching bright wet-floor specular glints
  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const nx = side * (1.75 + hash01(i * 4.3 + 11) * 2.4);
    const nz = -6.5 + hash01(i * 6.7 + 23) * 18.0;
    const yaw = hash01(i * 9.1 + 5) * Math.PI * 2;
    pushIronBox('chamberIron', nx, 0.012, nz, 0.14, 0.012, 0.012, 0, yaw, 0);
  }

  // ============================================================================
  // 5. STEPPED CHAMFERED BRUTALIST THRONE DAIS (`z = -5.5`, child of throneGroup)
  //    Baked at world `z = -5.5`, emitted in local throneGroup space via `DAIS_OFF`!
  // ============================================================================
  // Lower wide plinth slab (4.48 x 0.065 x 3.26)
  pushBakedBox(
    'daisConcrete',
    0,
    0.0325,
    -5.38,
    4.48,
    0.065,
    3.26,
    1.75,
    ALB_DAIS,
    { py: true, px: true, nx: true, pz: true, nz: true },
    DAIS_OFF,
  );
  // Upper stepped plinth slab (3.06 x 0.08 x 2.16)
  pushBakedBox(
    'daisConcrete',
    0,
    0.105,
    -5.72,
    3.06,
    0.08,
    2.16,
    1.85,
    ALB_DAIS,
    { py: true, px: true, nx: true, pz: true, nz: true },
    DAIS_OFF,
  );
  // Subtle broken concrete corner curb blocks & bent rebar at dais front edges
  pushBakedBox(
    'daisConcrete',
    -1.95,
    0.085,
    -4.05,
    0.34,
    0.09,
    0.26,
    1.45,
    ALB_WALL_PLINTH,
    { py: true, px: true, nx: true, pz: true, nz: true },
    DAIS_OFF,
  );
  pushBakedBox(
    'daisConcrete',
    1.88,
    0.075,
    -4.12,
    0.28,
    0.07,
    0.24,
    1.45,
    ALB_WALL_PLINTH,
    { py: true, px: true, nx: true, pz: true, nz: true },
    DAIS_OFF,
  );
  pushIronBox('chamberIron', -2.18, 0.055, -3.98, 0.26, 0.015, 0.015, 0.08, 0.42, -0.12);
  pushIronBox('chamberIron', 2.08, 0.052, -4.02, 0.24, 0.015, 0.015, -0.05, -0.35, 0.10);

  // ============================================================================
  // 6. MONUMENTAL TRIPLE-STEPPED BRUTALIST DARK PORTAL (`z = -38.0`, child of darkPortalGroup)
  // ============================================================================
  // Step 1 (Outer heavy portal jambs & deep lintel)
  pushBakedBox('darkPortalConcrete', -3.55, 3.9, -37.85, 1.15, 7.8, 2.1, 0.85, ALB_PORTAL, { px: true, nx: true, pz: true, nz: true }, PORTAL_OFF);
  pushBakedBox('darkPortalConcrete', 3.55, 3.9, -37.85, 1.15, 7.8, 2.1, 0.85, ALB_PORTAL, { px: true, nx: true, pz: true, nz: true }, PORTAL_OFF);
  pushBakedBox('darkPortalConcrete', 0, 8.05, -37.85, 8.4, 1.15, 2.3, 0.85, ALB_PORTAL, { ny: true, py: true, pz: true, nz: true, px: true, nx: true }, PORTAL_OFF);
  // Step 2 (Mid recessed stepped reveal)
  pushBakedBox('darkPortalConcrete', -2.78, 3.55, -38.15, 0.46, 7.1, 1.55, 0.90, ALB_PORTAL, { px: true, pz: true }, PORTAL_OFF);
  pushBakedBox('darkPortalConcrete', 2.78, 3.55, -38.15, 0.46, 7.1, 1.55, 0.90, ALB_PORTAL, { nx: true, pz: true }, PORTAL_OFF);
  pushBakedBox('darkPortalConcrete', 0, 7.28, -38.15, 6.02, 0.56, 1.65, 0.90, ALB_PORTAL, { ny: true, pz: true }, PORTAL_OFF);
  // Step 3 (Inner chamfered threshold reveal + damp concrete threshold steps)
  pushBakedBox('darkPortalConcrete', -2.42, 3.35, -38.45, 0.30, 6.7, 1.05, 0.90, ALB_PORTAL, { px: true, pz: true }, PORTAL_OFF);
  pushBakedBox('darkPortalConcrete', 2.42, 3.35, -38.45, 0.30, 6.7, 1.05, 0.90, ALB_PORTAL, { nx: true, pz: true }, PORTAL_OFF);
  pushBakedBox('darkPortalConcrete', 0, 0.09, -37.1, 6.2, 0.18, 1.4, 0.95, ALB_PORTAL, { py: true, pz: true }, PORTAL_OFF);
  pushBakedBox('darkPortalConcrete', 0, 0.18, -37.9, 5.4, 0.18, 1.2, 0.95, ALB_PORTAL, { py: true, pz: true }, PORTAL_OFF);
  // Hanging rusted conduit cables inside the Dark Portal reveal
  pushIronBox('portalIron', -2.20, 6.15, -37.35, 0.03, 1.85, 0.03, 0.08, 0, 0.12, PORTAL_OFF);
  pushIronBox('portalIron', 2.15, 6.35, -37.45, 0.028, 1.45, 0.028, -0.06, 0, -0.14, PORTAL_OFF);

  // ============================================================================
  // 7. BAKER-ONLY OCCLUDER PROXIES FOR ALL 40 SCULPTED ERODED PIERS + MONOLITH THRONE
  //    (Matched to exact `world.ts` transforms & GLB bounding dimensions so the C++ BVH
  //     casts razor-sharp multi-bounce pillar occlusion & deep ink-black alcove shadows!)
  // ============================================================================
  for (let i = 0; i < CORRIDOR_PILLAR_COUNT; i++) {
    const zPos = CORRIDOR_Z_START + i * CORRIDOR_Z_STEP;
    const jitterL = Math.sin(i * 4.7) * 0.14;
    const jitterR = Math.cos(i * 5.3) * 0.14;

    const specs: readonly [number, number, number, number, number][] = [
      [
        -6.35 + jitterL * 1.1,
        (i % 4) * (Math.PI / 2) + jitterL * 0.22,
        2.45 + jitterL * 0.3,
        4.82 + Math.abs(jitterL) * 0.18,
        2.35 + jitterR * 0.25,
      ],
      [
        6.35 + jitterR * 1.1,
        ((i + 2) % 4) * (Math.PI / 2) + jitterR * 0.22,
        2.45 + jitterR * 0.3,
        4.82 + Math.abs(jitterR) * 0.18,
        2.35 + jitterL * 0.25,
      ],
    ];

    for (const [px, rotY, sx, sy, sz] of specs) {
      // `brutalist_pillar_4x3.glb` half-extents: rx=0.413, rz=0.410, h=1.20 (waisted eroded column)
      const baseRx = 0.413 * sx;
      const baseRz = 0.410 * sz;
      const hTotal = 1.20 * sy;
      // 3-tier eroded hourglass silhouette (wide plinth -> pinched carved waist -> wide capital)
      pushOccluderPrism(px, zPos, 0.0, hTotal * 0.28, baseRx * 1.02, baseRz * 1.02, baseRx * 0.72, baseRz * 0.72, 8, rotY, ALB_PILLAR);
      pushOccluderPrism(px, zPos, hTotal * 0.28, hTotal * 0.72, baseRx * 0.72, baseRz * 0.72, baseRx * 0.76, baseRz * 0.76, 8, rotY, ALB_PILLAR);
      pushOccluderPrism(px, zPos, hTotal * 0.72, hTotal, baseRx * 0.76, baseRz * 0.76, baseRx * 1.0, baseRz * 1.0, 8, rotY, ALB_PILLAR);
    }
  }

  // Monolith Stone Throne occluder proxy matching `throne_monolith_4x3.glb` at `(0, 0.14, -5.72)`
  // Scaled (1.52, 1.38, 1.42) over [-0.57..0.57] x [0..1.20] x [-0.56..0.56] -> stepped 3-block monolith!
  const pushOccluderBox = (
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    albedo: [number, number, number],
  ) => {
    const x0 = cx - sx * 0.5;
    const x1 = cx + sx * 0.5;
    const y0 = cy - sy * 0.5;
    const y1 = cy + sy * 0.5;
    const z0 = cz - sz * 0.5;
    const z1 = cz + sz * 0.5;
    pushOccluderQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], albedo);
    pushOccluderQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], albedo);
    pushOccluderQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], albedo);
    pushOccluderQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], albedo);
    pushOccluderQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], albedo);
    pushOccluderQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], albedo);
  };
  // Center throne spine, right elevated cantilever block, left low seat block
  pushOccluderBox(0.0, 0.14 + 0.82, -5.72, 0.86, 1.64, 0.88, ALB_THRONE);
  pushOccluderBox(0.58, 0.14 + 1.08, -5.76, 0.58, 0.92, 0.76, ALB_THRONE);
  pushOccluderBox(-0.56, 0.14 + 0.42, -5.64, 0.52, 0.84, 0.72, ALB_THRONE);

  // ============================================================================
  // 8. PACK ALL CHARTS INTO NON-OVERLAPPING [0, 1]^2 UV1 ATLAS (>= 6px GUTTER!)
  // ============================================================================
  const { texelsPerMeter, utilization } = packChartsIntoAtlas(
    charts,
    BAKED_LM_RESOLUTION,
    BAKED_LM_GUTTER_PX,
  );

  // ============================================================================
  // 9. EMIT RUNTIME THREE.BufferGeometries (WITH UV0 + PACKED UV1) & BAKER TRIANGLES
  // ============================================================================
  const groupAcc: Record<
    Exclude<BakedMeshGroupKey, 'floorPatch' | 'walkwayPatch'>,
    { pos: number[]; norm: number[]; uv: number[]; uv1: number[] }
  > = {
    leftWingConcrete: { pos: [], norm: [], uv: [], uv1: [] },
    rightWingConcrete: { pos: [], norm: [], uv: [], uv1: [] },
    ceilingConcrete: { pos: [], norm: [], uv: [], uv1: [] },
    chamberStaticConcrete: { pos: [], norm: [], uv: [], uv1: [] },
    daisConcrete: { pos: [], norm: [], uv: [], uv1: [] },
    darkPortalConcrete: { pos: [], norm: [], uv: [], uv1: [] },
  };

  const bakeTriangles: BakeTriangle[] = [];
  // Half-texel inset on baked UV1 lookups so triangles never sample outside their packed island
  const halfTexel = 0.5 / BAKED_LM_RESOLUTION;

  for (let i = 0; i < charts.length; i++) {
    const ch = charts[i];
    const [p0, p1, p2, p3] = ch.corners;
    const n = ch.normal;
    const u0 = ch.u0 + halfTexel;
    const v0 = ch.v0 + halfTexel;
    const u1 = ch.u1 - halfTexel;
    const v1 = ch.v1 - halfTexel;

    // Emit 2 world-space triangles to C++ baker
    bakeTriangles.push({
      v0: p0,
      v1: p1,
      v2: p2,
      n0: n,
      n1: n,
      n2: n,
      uv0: [u0, v0],
      uv1: [u1, v0],
      uv2: [u1, v1],
      albedo: ch.albedo,
      chartId: ch.chartId,
    });
    bakeTriangles.push({
      v0: p0,
      v1: p2,
      v2: p3,
      n0: n,
      n1: n,
      n2: n,
      uv0: [u0, v0],
      uv1: [u1, v1],
      uv2: [u0, v1],
      albedo: ch.albedo,
      chartId: ch.chartId,
    });

    if (ch.group === 'floorPatch' || ch.group === 'walkwayPatch') {
      continue;
    }

    const dst = groupAcc[ch.group];
    const [ox, oy, oz] = ch.runtimeOffset;
    const lp0: [number, number, number] = [p0[0] - ox, p0[1] - oy, p0[2] - oz];
    const lp1: [number, number, number] = [p1[0] - ox, p1[1] - oy, p1[2] - oz];
    const lp2: [number, number, number] = [p2[0] - ox, p2[1] - oy, p2[2] - oz];
    const lp3: [number, number, number] = [p3[0] - ox, p3[1] - oy, p3[2] - oz];

    const pushVert = (
      lp: [number, number, number],
      u0c: number,
      v0c: number,
      u1c: number,
      v1c: number,
    ) => {
      dst.pos.push(lp[0], lp[1], lp[2]);
      dst.norm.push(n[0], n[1], n[2]);
      dst.uv.push(u0c, v0c);
      dst.uv1.push(u1c, v1c);
    };

    // Tri 1 (p0, p1, p2)
    pushVert(lp0, 0, 0, u0, v0);
    pushVert(lp1, ch.widthM, 0, u1, v0);
    pushVert(lp2, ch.widthM, ch.heightM, u1, v1);
    // Tri 2 (p0, p2, p3)
    pushVert(lp0, 0, 0, u0, v0);
    pushVert(lp2, ch.widthM, ch.heightM, u1, v1);
    pushVert(lp3, 0, ch.heightM, u0, v1);
  }

  // Emit iron details BOTH into runtime iron geometries AND into baker occluder triangles!
  const ironAcc: Record<IronDetailGroupKey, { pos: number[]; norm: number[]; uv: number[] }> = {
    leftWingIron: { pos: [], norm: [], uv: [] },
    rightWingIron: { pos: [], norm: [], uv: [] },
    chamberIron: { pos: [], norm: [], uv: [] },
    portalIron: { pos: [], norm: [], uv: [] },
  };

  for (let i = 0; i < ironTris.length; i++) {
    const t = ironTris[i];
    const dst = ironAcc[t.group];
    const [ox, oy, oz] = t.runtimeOffset;
    dst.pos.push(
      t.v0[0] - ox, t.v0[1] - oy, t.v0[2] - oz,
      t.v1[0] - ox, t.v1[1] - oy, t.v1[2] - oz,
      t.v2[0] - ox, t.v2[1] - oy, t.v2[2] - oz,
    );
    dst.norm.push(
      t.n[0], t.n[1], t.n[2],
      t.n[0], t.n[1], t.n[2],
      t.n[0], t.n[1], t.n[2],
    );
    dst.uv.push(0, 0, 1, 0, 1, 1);

    // Every iron cage, conduit, grate & rebar casts physical shadows in the C++ BVH!
    occluderTriangles.push({
      v0: t.v0,
      v1: t.v1,
      v2: t.v2,
      n0: t.n,
      n1: t.n,
      n2: t.n,
      uv0: [0, 0],
      uv1: [0, 0],
      uv2: [0, 0],
      albedo: t.albedo,
      chartId: 0,
    });
  }

  const makeBakedGeo = (acc: { pos: number[]; norm: number[]; uv: number[]; uv1: number[] }) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(acc.norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uv, 2));
    geo.setAttribute('uv1', new THREE.Float32BufferAttribute(acc.uv1, 2));
    geo.computeBoundingSphere();
    return geo;
  };

  const makeIronGeo = (acc: { pos: number[]; norm: number[]; uv: number[] }) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(acc.norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uv, 2));
    geo.computeBoundingSphere();
    return geo;
  };

  const floorLightmapRect: LightmapUvRect = {
    u0: floorChart.u0 + halfTexel,
    v0: floorChart.v0 + halfTexel,
    u1: floorChart.u1 - halfTexel,
    v1: floorChart.v1 - halfTexel,
    ...FLOOR_BAKE_BOUNDS,
  };

  const walkwayLightmapRect: LightmapUvRect = {
    u0: walkwayChart.u0 + halfTexel,
    v0: walkwayChart.v0 + halfTexel,
    u1: walkwayChart.u1 - halfTexel,
    v1: walkwayChart.v1 - halfTexel,
    ...WALKWAY_BAKE_BOUNDS,
  };

  return {
    geometries: {
      leftWingConcrete: makeBakedGeo(groupAcc.leftWingConcrete),
      rightWingConcrete: makeBakedGeo(groupAcc.rightWingConcrete),
      ceilingConcrete: makeBakedGeo(groupAcc.ceilingConcrete),
      chamberStaticConcrete: makeBakedGeo(groupAcc.chamberStaticConcrete),
      daisConcrete: makeBakedGeo(groupAcc.daisConcrete),
      darkPortalConcrete: makeBakedGeo(groupAcc.darkPortalConcrete),
      leftWingIron: makeIronGeo(ironAcc.leftWingIron),
      rightWingIron: makeIronGeo(ironAcc.rightWingIron),
      chamberIron: makeIronGeo(ironAcc.chamberIron),
      portalIron: makeIronGeo(ironAcc.portalIron),
    },
    floorLightmapRect,
    walkwayLightmapRect,
    bakeTriangles,
    occluderTriangles,
    stats: {
      bakedTriCount: bakeTriangles.length,
      occluderTriCount: occluderTriangles.length,
      chartCount: charts.length,
      atlasUtilization: utilization,
      minGutterPx: BAKED_LM_GUTTER_PX,
      texelsPerMeter,
    },
  };
}
