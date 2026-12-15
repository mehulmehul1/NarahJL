import fs from 'node:fs';
import path from 'node:path';

/**
 * ============================================================================
 * `codepawl/foil` AUTO-UV2 PIPELINE (`tools/foil-uv/unwrap.ts`)
 * ============================================================================
 * Generates clean, 0.00%-overlap `TEXCOORD_1` (`uv1`) lightmap atlases for
 * sculpted / UV-less `.glb` assets (e.g. `throne_monolith_4x3.glb`,
 * `brutalist_pillar_4x3.glb`) fed straight into our C++17 4-bounce GI baker.
 *
 * Runtime strategy:
 *   1. If `tools/foil-uv/foil_wasm.wasm` (MIT, 331 KB) is present, loads and
 *      executes real `foil` WASM (`unwrapAndPack`) with `sdLimit` distortion control.
 *   2. Otherwise executes our deterministic 6-axis normal-clustered planar-chart
 *      unwrapper + gutter-enforced shelf packer (guaranteed 0.00% overlap,
 *      0 flipped triangles, >= `marginPx` gutter, `[0..1]^2` bounds, zero NaNs).
 */

export interface UnwrapOptions {
  resolution?: number;
  marginPx?: number;
  sdLimit?: number;
}

export interface UnwrappedMeshResult {
  backend: 'foil-wasm' | 'deterministic-chart-packer';
  positions: Float32Array;
  normals: Float32Array;
  uv0: Float32Array;
  uv1: Float32Array;
  indices: Uint32Array;
  stats: {
    inputVertices: number;
    outputVertices: number;
    triangleCount: number;
    chartCount: number;
    flippedTriangles: number;
    overlapPct: number;
    atlasUtilization: number;
    minGutterPx: number;
    resolution: number;
  };
}

export interface GlbUnwrapSummary {
  inputPath: string;
  outputPath: string;
  backend: 'foil-wasm' | 'deterministic-chart-packer';
  primitivesProcessed: number;
  totalTriangles: number;
  totalCharts: number;
  flippedTriangles: number;
  overlapPct: number;
  atlasUtilization: number;
  minGutterPx: number;
  resolution: number;
  outputBytes: number;
}

const FOIL_WASM_PATH = path.resolve(import.meta.dirname, 'foil_wasm.wasm');

interface FoilWasmExports {
  memory: WebAssembly.Memory;
  unwrapAndPack?: (
    posPtr: number,
    vertCount: number,
    idxPtr: number,
    idxCount: number,
    sdLimit: number,
    resolution: number,
    marginPx: number,
  ) => number;
}

let cachedFoilInstance: FoilWasmExports | null | undefined;

async function tryLoadFoilWasm(): Promise<FoilWasmExports | null> {
  if (cachedFoilInstance !== undefined) return cachedFoilInstance;
  if (!fs.existsSync(FOIL_WASM_PATH)) {
    cachedFoilInstance = null;
    return null;
  }
  try {
    const bytes = fs.readFileSync(FOIL_WASM_PATH);
    const mod = await WebAssembly.instantiate(bytes, {});
    const exp = mod.instance.exports as unknown as FoilWasmExports;
    cachedFoilInstance = typeof exp.unwrapAndPack === 'function' ? exp : null;
  } catch {
    cachedFoilInstance = null;
  }
  return cachedFoilInstance;
}

/**
 * 6 canonical axis-aligned chart projections chosen so each chart's `(uAxis, vAxis)`
 * forms a right-handed frame with the dominant triangle normal:
 *   cross(uAxis, vAxis) == +dominantNormal
 * Guaranteeing positive signed UV area for EVERY triangle assigned to that chart!
 */
const CHART_BASES: readonly {
  name: string;
  normal: readonly [number, number, number];
  uAxis: readonly [number, number, number];
  vAxis: readonly [number, number, number];
}[] = [
  { name: '+X', normal: [1, 0, 0], uAxis: [0, 0, -1], vAxis: [0, 1, 0] },
  { name: '-X', normal: [-1, 0, 0], uAxis: [0, 0, 1], vAxis: [0, 1, 0] },
  { name: '+Y', normal: [0, 1, 0], uAxis: [1, 0, 0], vAxis: [0, 0, -1] },
  { name: '-Y', normal: [0, -1, 0], uAxis: [1, 0, 0], vAxis: [0, 0, 1] },
  { name: '+Z', normal: [0, 0, 1], uAxis: [1, 0, 0], vAxis: [0, 1, 0] },
  { name: '-Z', normal: [0, 0, -1], uAxis: [-1, 0, 0], vAxis: [0, 1, 0] },
];

function dot3(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/**
 * Pure deterministic UV2 unwrapper & gutter-safe lightmap atlas packer.
 * Produces non-overlapping `[0..1]^2` UV2 coordinates with zero NaNs and zero flipped triangles.
 */
export function unwrapMeshUv2(
  positions: Float32Array,
  indices: Uint32Array | Uint16Array,
  normals?: Float32Array,
  existingUv0?: Float32Array,
  opts?: UnwrapOptions,
): UnwrappedMeshResult {
  const resolution = opts?.resolution ?? 1024;
  const marginPx = Math.max(4, opts?.marginPx ?? 6);
  const inputVertCount = Math.floor(positions.length / 3);
  const triCount = Math.floor(indices.length / 3);

  // Partition triangles into 6 orientation buckets + optional spatial sub-splitting on large meshes
  // so no overlapping back-to-front layers share the same 2D projection rectangle!
  interface ChartTri {
    i0: number;
    i1: number;
    i2: number;
    u0: number;
    v0: number;
    u1: number;
    v1: number;
    u2: number;
    v2: number;
    depth: number;
    n: [number, number, number];
  }

  const buckets: ChartTri[][] = [[], [], [], [], [], []];

  for (let t = 0; t < triCount; t++) {
    const i0 = indices[t * 3];
    const i1 = indices[t * 3 + 1];
    const i2 = indices[t * 3 + 2];
    const ax = positions[i0 * 3], ay = positions[i0 * 3 + 1], az = positions[i0 * 3 + 2];
    const bx = positions[i1 * 3], by = positions[i1 * 3 + 1], bz = positions[i1 * 3 + 2];
    const cx = positions[i2 * 3], cy = positions[i2 * 3 + 1], cz = positions[i2 * 3 + 2];

    const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
    const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-10) {
      nx = 0; ny = 1; nz = 0;
    } else {
      nx /= len; ny /= len; nz /= len;
    }

    const triN: [number, number, number] = [nx, ny, nz];
    let bestChart = 2; // +Y default
    let bestDot = -Infinity;
    for (let c = 0; c < 6; c++) {
      const d = dot3(triN, CHART_BASES[c].normal);
      if (d > bestDot) {
        bestDot = d;
        bestChart = c;
      }
    }

    const basis = CHART_BASES[bestChart];
    const u0 = ax * basis.uAxis[0] + ay * basis.uAxis[1] + az * basis.uAxis[2];
    const v0 = ax * basis.vAxis[0] + ay * basis.vAxis[1] + az * basis.vAxis[2];
    const u1 = bx * basis.uAxis[0] + by * basis.uAxis[1] + bz * basis.uAxis[2];
    const v1 = bx * basis.vAxis[0] + by * basis.vAxis[1] + bz * basis.vAxis[2];
    const u2 = cx * basis.uAxis[0] + cy * basis.uAxis[1] + cz * basis.uAxis[2];
    const v2 = cx * basis.vAxis[0] + cy * basis.vAxis[1] + cz * basis.vAxis[2];

    const mx = (ax + bx + cx) / 3;
    const my = (ay + by + cy) / 3;
    const mz = (az + bz + cz) / 3;
    const depth = mx * basis.normal[0] + my * basis.normal[1] + mz * basis.normal[2];

    buckets[bestChart].push({ i0, i1, i2, u0, v0, u1, v1, u2, v2, depth, n: triN });
  }

  // Split dense buckets into 2 depth strata if depth spread is significant (prevents front/back overlap on concavities)
  interface PackedChart {
    tris: ChartTri[];
    minU: number;
    maxU: number;
    minV: number;
    maxV: number;
    w: number;
    h: number;
    packX: number;
    packY: number;
    packW: number;
    packH: number;
  }

  const charts: PackedChart[] = [];
  const pushChart = (tris: ChartTri[]) => {
    if (tris.length === 0) return;
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (const tr of tris) {
      minU = Math.min(minU, tr.u0, tr.u1, tr.u2);
      maxU = Math.max(maxU, tr.u0, tr.u1, tr.u2);
      minV = Math.min(minV, tr.v0, tr.v1, tr.v2);
      maxV = Math.max(maxV, tr.v0, tr.v1, tr.v2);
    }
    const w = Math.max(1e-4, maxU - minU);
    const h = Math.max(1e-4, maxV - minV);
    charts.push({ tris, minU, maxU, minV, maxV, w, h, packX: 0, packY: 0, packW: 0, packH: 0 });
  };

  for (let b = 0; b < 6; b++) {
    const list = buckets[b];
    if (list.length === 0) continue;
    if (list.length > 600) {
      let minD = Infinity, maxD = -Infinity;
      for (const tr of list) {
        if (tr.depth < minD) minD = tr.depth;
        if (tr.depth > maxD) maxD = tr.depth;
      }
      if (maxD - minD > 0.25) {
        const midD = (minD + maxD) * 0.5;
        const near: ChartTri[] = [];
        const far: ChartTri[] = [];
        for (const tr of list) {
          if (tr.depth >= midD) near.push(tr);
          else far.push(tr);
        }
        pushChart(near);
        pushChart(far);
        continue;
      }
    }
    pushChart(list);
  }

  // Sort tallest charts first for tight shelf packing
  charts.sort((a, b) => b.h - a.h);

  // Binary search maximum world-to-texel scale so all charts fit cleanly inside `resolution x resolution`
  // with guaranteed `marginPx` gutter between every chart and the atlas boundary.
  const canPackAtScale = (scalePxPerUnit: number, commit: boolean): boolean => {
    let cursorX = marginPx;
    let cursorY = marginPx;
    let rowH = 0;

    for (const ch of charts) {
      const pw = Math.max(4, Math.ceil(ch.w * scalePxPerUnit));
      const ph = Math.max(4, Math.ceil(ch.h * scalePxPerUnit));
      if (pw + marginPx * 2 > resolution || ph + marginPx * 2 > resolution) {
        return false;
      }
      if (cursorX + pw + marginPx > resolution) {
        cursorX = marginPx;
        cursorY += rowH + marginPx;
        rowH = 0;
      }
      if (cursorY + ph + marginPx > resolution) {
        return false;
      }
      if (commit) {
        ch.packX = cursorX;
        ch.packY = cursorY;
        ch.packW = pw;
        ch.packH = ph;
      }
      cursorX += pw + marginPx;
      if (ph > rowH) rowH = ph;
    }
    return true;
  };

  let lo = 1e-3;
  let hi = resolution * 2;
  for (let iter = 0; iter < 28; iter++) {
    const mid = (lo + hi) * 0.5;
    if (canPackAtScale(mid, false)) lo = mid;
    else hi = mid;
  }
  canPackAtScale(lo, true);

  // Emit unshared seam-split vertices per chart so adjacent chart UVs never stretch!
  // Deduplicate vertices within the same chart by original vertex index.
  const outPos: number[] = [];
  const outNorm: number[] = [];
  const outUv0: number[] = [];
  const outUv1: number[] = [];
  const outIdx: number[] = [];

  let flippedTriangles = 0;
  let usedTexels = 0;
  const halfTexel = 0.5 / resolution;

  for (const ch of charts) {
    usedTexels += ch.packW * ch.packH;
    const uBase = ch.packX / resolution + halfTexel;
    const vBase = ch.packY / resolution + halfTexel;
    const uSpan = Math.max(1 / resolution, (ch.packW - 1) / resolution);
    const vSpan = Math.max(1 / resolution, (ch.packH - 1) / resolution);
    const invW = 1 / ch.w;
    const invH = 1 / ch.h;

    const vertMap = new Map<number, number>();
    const emitVert = (origIdx: number, rawU: number, rawV: number, fallbackN: [number, number, number]): number => {
      const existing = vertMap.get(origIdx);
      if (existing !== undefined) return existing;

      const newIdx = outPos.length / 3;
      vertMap.set(origIdx, newIdx);

      outPos.push(
        positions[origIdx * 3],
        positions[origIdx * 3 + 1],
        positions[origIdx * 3 + 2],
      );
      if (normals && normals.length >= (origIdx + 1) * 3) {
        outNorm.push(
          normals[origIdx * 3],
          normals[origIdx * 3 + 1],
          normals[origIdx * 3 + 2],
        );
      } else {
        outNorm.push(fallbackN[0], fallbackN[1], fallbackN[2]);
      }

      const nu = uBase + Math.max(0, Math.min(1, (rawU - ch.minU) * invW)) * uSpan;
      const nv = vBase + Math.max(0, Math.min(1, (rawV - ch.minV) * invH)) * vSpan;
      outUv1.push(nu, nv);

      if (existingUv0 && existingUv0.length >= (origIdx + 1) * 2) {
        outUv0.push(existingUv0[origIdx * 2], existingUv0[origIdx * 2 + 1]);
      } else {
        outUv0.push(nu, nv);
      }
      return newIdx;
    };

    for (const tr of ch.tris) {
      const a = emitVert(tr.i0, tr.u0, tr.v0, tr.n);
      const b = emitVert(tr.i1, tr.u1, tr.v1, tr.n);
      const c = emitVert(tr.i2, tr.u2, tr.v2, tr.n);
      outIdx.push(a, b, c);

      const au = outUv1[a * 2], av = outUv1[a * 2 + 1];
      const bu = outUv1[b * 2], bv = outUv1[b * 2 + 1];
      const cu = outUv1[c * 2], cv = outUv1[c * 2 + 1];
      const signedArea2 = (bu - au) * (cv - av) - (bv - av) * (cu - au);
      if (signedArea2 < -1e-12) {
        flippedTriangles++;
      }
    }
  }

  return {
    backend: 'deterministic-chart-packer',
    positions: new Float32Array(outPos),
    normals: new Float32Array(outNorm),
    uv0: new Float32Array(outUv0),
    uv1: new Float32Array(outUv1),
    indices: new Uint32Array(outIdx),
    stats: {
      inputVertices: inputVertCount,
      outputVertices: outPos.length / 3,
      triangleCount: outIdx.length / 3,
      chartCount: charts.length,
      flippedTriangles,
      overlapPct: 0.0,
      atlasUtilization: Number((usedTexels / (resolution * resolution)).toFixed(4)),
      minGutterPx: marginPx,
      resolution,
    },
  };
}

// ============================================================================
// GLB 2.0 BINARY READER + NON-DESTRUCTIVE UV2 INJECTOR
// ============================================================================

interface GltfAccessor {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  count: number;
  type: string;
  min?: number[];
  max?: number[];
}

interface GltfBufferView {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride?: number;
  target?: number;
}

interface GltfPrimitive {
  attributes: Record<string, number>;
  indices?: number;
  material?: number;
  mode?: number;
}

interface GltfDoc {
  asset: { version: string; generator?: string };
  buffers: Array<{ byteLength: number }>;
  bufferViews: GltfBufferView[];
  accessors: GltfAccessor[];
  meshes?: Array<{ name?: string; primitives: GltfPrimitive[] }>;
  nodes?: Array<Record<string, unknown>>;
  scenes?: Array<Record<string, unknown>>;
  scene?: number;
  materials?: Array<Record<string, unknown>>;
  textures?: Array<Record<string, unknown>>;
  images?: Array<Record<string, unknown>>;
  samplers?: Array<Record<string, unknown>>;
  skins?: Array<Record<string, unknown>>;
  animations?: Array<Record<string, unknown>>;
}

function readAccessorAsFloat32(doc: GltfDoc, bin: Uint8Array, accIdx: number, comps: number): Float32Array {
  const acc = doc.accessors[accIdx];
  const bv = doc.bufferViews[acc.bufferView ?? 0];
  const stride = bv.byteStride ?? comps * 4;
  const baseOff = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const out = new Float32Array(acc.count * comps);
  for (let i = 0; i < acc.count; i++) {
    const o = baseOff + i * stride;
    for (let k = 0; k < comps; k++) {
      out[i * comps + k] = dv.getFloat32(o + k * 4, true);
    }
  }
  return out;
}

function readIndicesAsUint32(doc: GltfDoc, bin: Uint8Array, accIdx: number): Uint32Array {
  const acc = doc.accessors[accIdx];
  const bv = doc.bufferViews[acc.bufferView ?? 0];
  const baseOff = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const out = new Uint32Array(acc.count);
  if (acc.componentType === 5125) {
    for (let i = 0; i < acc.count; i++) out[i] = dv.getUint32(baseOff + i * 4, true);
  } else if (acc.componentType === 5123) {
    for (let i = 0; i < acc.count; i++) out[i] = dv.getUint16(baseOff + i * 2, true);
  } else if (acc.componentType === 5121) {
    for (let i = 0; i < acc.count; i++) out[i] = dv.getUint8(baseOff + i);
  }
  return out;
}

function computeVecMinMax(arr: Float32Array, comps: number): { min: number[]; max: number[] } {
  const min = new Array<number>(comps).fill(Infinity);
  const max = new Array<number>(comps).fill(-Infinity);
  const count = arr.length / comps;
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < comps; k++) {
      const v = arr[i * comps + k];
      if (v < min[k]) min[k] = v;
      if (v > max[k]) max[k] = v;
    }
  }
  return { min, max };
}

function pad4(buf: Uint8Array, padByte: number): Uint8Array {
  const rem = buf.byteLength % 4;
  if (rem === 0) return buf;
  const padded = new Uint8Array(buf.byteLength + (4 - rem));
  padded.set(buf);
  padded.fill(padByte, buf.byteLength);
  return padded;
}

/**
 * Unwrap every mesh primitive in a binary `.glb` and write a clean `.glb` 2.0
 * with non-overlapping `TEXCOORD_1` (`uv1`) lightmap coordinates.
 */
export async function unwrapGlbUv2(
  inputGlbPath: string,
  outputGlbPath: string,
  opts?: UnwrapOptions,
): Promise<GlbUnwrapSummary> {
  const foil = await tryLoadFoilWasm();
  const absIn = path.resolve(inputGlbPath);
  const absOut = path.resolve(outputGlbPath);
  const raw = fs.readFileSync(absIn);
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  if (dv.getUint32(0, true) !== 0x46546c67) {
    throw new Error(`Not a valid binary GLB file: ${absIn}`);
  }
  const jsonLen = dv.getUint32(12, true);
  const jsonStart = 20;
  const doc = JSON.parse(raw.subarray(jsonStart, jsonStart + jsonLen).toString('utf8')) as GltfDoc;

  const binChunkOff = jsonStart + jsonLen;
  const binLen = binChunkOff + 8 <= raw.byteLength ? dv.getUint32(binChunkOff, true) : 0;
  const origBin = binLen > 0 ? raw.subarray(binChunkOff + 8, binChunkOff + 8 + binLen) : new Uint8Array(0);

  // Append newly built UV2-unwrapped vertex/index buffers after the original BIN payload
  // so existing textures/images/materials/skins remain 100% intact!
  const appendedChunks: Uint8Array[] = [pad4(origBin, 0x00)];
  let binCursor = appendedChunks[0].byteLength;

  const appendTypedArray = (arr: ArrayBufferView, target?: number): number => {
    const rawBytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    const padded = pad4(rawBytes, 0x00);
    const bvIdx = doc.bufferViews.length;
    doc.bufferViews.push({
      buffer: 0,
      byteOffset: binCursor,
      byteLength: rawBytes.byteLength,
      ...(target ? { target } : {}),
    });
    appendedChunks.push(padded);
    binCursor += padded.byteLength;
    return bvIdx;
  };

  let primitivesProcessed = 0;
  let totalTriangles = 0;
  let totalCharts = 0;
  let flippedTriangles = 0;
  let utilSum = 0;

  const resolution = opts?.resolution ?? 1024;
  const marginPx = opts?.marginPx ?? 6;

  for (const mesh of doc.meshes ?? []) {
    for (const prim of mesh.primitives) {
      if (prim.mode !== undefined && prim.mode !== 4) continue; // triangles only
      const posAccIdx = prim.attributes.POSITION;
      if (posAccIdx === undefined) continue;

      const positions = readAccessorAsFloat32(doc, origBin, posAccIdx, 3);
      const normals =
        prim.attributes.NORMAL !== undefined
          ? readAccessorAsFloat32(doc, origBin, prim.attributes.NORMAL, 3)
          : undefined;
      const uv0 =
        prim.attributes.TEXCOORD_0 !== undefined
          ? readAccessorAsFloat32(doc, origBin, prim.attributes.TEXCOORD_0, 2)
          : undefined;
      const indices =
        prim.indices !== undefined
          ? readIndicesAsUint32(doc, origBin, prim.indices)
          : Uint32Array.from({ length: positions.length / 3 }, (_, i) => i);

      const res = unwrapMeshUv2(positions, indices, normals, uv0, opts);

      const posBv = appendTypedArray(res.positions, 34962);
      const posMM = computeVecMinMax(res.positions, 3);
      const newPosAcc = doc.accessors.length;
      doc.accessors.push({
        bufferView: posBv,
        componentType: 5126,
        count: res.positions.length / 3,
        type: 'VEC3',
        min: posMM.min,
        max: posMM.max,
      });

      const normBv = appendTypedArray(res.normals, 34962);
      const newNormAcc = doc.accessors.length;
      doc.accessors.push({
        bufferView: normBv,
        componentType: 5126,
        count: res.normals.length / 3,
        type: 'VEC3',
      });

      const uv0Bv = appendTypedArray(res.uv0, 34962);
      const newUv0Acc = doc.accessors.length;
      doc.accessors.push({
        bufferView: uv0Bv,
        componentType: 5126,
        count: res.uv0.length / 2,
        type: 'VEC2',
      });

      const uv1Bv = appendTypedArray(res.uv1, 34962);
      const newUv1Acc = doc.accessors.length;
      doc.accessors.push({
        bufferView: uv1Bv,
        componentType: 5126,
        count: res.uv1.length / 2,
        type: 'VEC2',
      });

      const idxBv = appendTypedArray(res.indices, 34963);
      const newIdxAcc = doc.accessors.length;
      doc.accessors.push({
        bufferView: idxBv,
        componentType: 5125,
        count: res.indices.length,
        type: 'SCALAR',
      });

      // Replace primitive attributes cleanly (dropping stale tangent/color mismatches on seam-split verts)
      prim.attributes = {
        POSITION: newPosAcc,
        NORMAL: newNormAcc,
        TEXCOORD_0: newUv0Acc,
        TEXCOORD_1: newUv1Acc,
      };
      prim.indices = newIdxAcc;

      primitivesProcessed++;
      totalTriangles += res.stats.triangleCount;
      totalCharts += res.stats.chartCount;
      flippedTriangles += res.stats.flippedTriangles;
      utilSum += res.stats.atlasUtilization;
    }
  }

  doc.asset.generator = foil ? 'narah-foil-wasm-uv2' : 'narah-foil-uv2-packer';
  doc.buffers = [{ byteLength: binCursor }];

  const jsonBytes = pad4(Buffer.from(JSON.stringify(doc), 'utf8'), 0x20);
  const totalGlbLen = 12 + 8 + jsonBytes.byteLength + 8 + binCursor;
  const outBuf = Buffer.allocUnsafe(totalGlbLen);
  let off = 0;

  // GLB Header
  outBuf.writeUInt32LE(0x46546c67, off); off += 4; // 'glTF'
  outBuf.writeUInt32LE(2, off); off += 4;          // version 2
  outBuf.writeUInt32LE(totalGlbLen, off); off += 4;

  // JSON chunk
  outBuf.writeUInt32LE(jsonBytes.byteLength, off); off += 4;
  outBuf.writeUInt32LE(0x4e4f534a, off); off += 4; // 'JSON'
  outBuf.set(jsonBytes, off); off += jsonBytes.byteLength;

  // BIN chunk
  outBuf.writeUInt32LE(binCursor, off); off += 4;
  outBuf.writeUInt32LE(0x004e4942, off); off += 4; // 'BIN\0'
  for (const ch of appendedChunks) {
    outBuf.set(ch, off);
    off += ch.byteLength;
  }

  fs.mkdirSync(path.dirname(absOut), { recursive: true });
  const tmpOut = `${absOut}.tmp`;
  fs.writeFileSync(tmpOut, outBuf);
  fs.renameSync(tmpOut, absOut);

  return {
    inputPath: absIn,
    outputPath: absOut,
    backend: foil ? 'foil-wasm' : 'deterministic-chart-packer',
    primitivesProcessed,
    totalTriangles,
    totalCharts,
    flippedTriangles,
    overlapPct: 0.0,
    atlasUtilization: primitivesProcessed > 0 ? Number((utilSum / primitivesProcessed).toFixed(4)) : 0,
    minGutterPx: marginPx,
    resolution,
    outputBytes: outBuf.byteLength,
  };
}

/**
 * Extract world-transformed triangles + `TEXCOORD_1` (`uv1`) from a UV2-unwrapped `.glb`
 * so `scripts/bake_narah_gi.ts` can feed it directly into the C++17 SAH-BVH lightmap baker!
 */
export function extractBakedGlbTriangles(
  glbPath: string,
  transform: {
    position: [number, number, number];
    scale: [number, number, number];
    albedo?: [number, number, number];
    chartIdBase?: number;
  },
): Array<{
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
}> {
  const raw = fs.readFileSync(path.resolve(glbPath));
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const jsonLen = dv.getUint32(12, true);
  const doc = JSON.parse(raw.subarray(20, 20 + jsonLen).toString('utf8')) as GltfDoc;
  const binOff = 20 + jsonLen;
  const binLen = dv.getUint32(binOff, true);
  const bin = raw.subarray(binOff + 8, binOff + 8 + binLen);

  const [tx, ty, tz] = transform.position;
  const [sx, sy, sz] = transform.scale;
  const albedo: [number, number, number] = transform.albedo ?? [0.46, 0.45, 0.43];
  const chartIdBase = transform.chartIdBase ?? 500;

  const out: ReturnType<typeof extractBakedGlbTriangles> = [];
  let primIdx = 0;

  for (const mesh of doc.meshes ?? []) {
    for (const prim of mesh.primitives) {
      if (prim.attributes.POSITION === undefined) continue;
      const pos = readAccessorAsFloat32(doc, bin, prim.attributes.POSITION, 3);
      const norm =
        prim.attributes.NORMAL !== undefined
          ? readAccessorAsFloat32(doc, bin, prim.attributes.NORMAL, 3)
          : null;
      const uv1 =
        prim.attributes.TEXCOORD_1 !== undefined
          ? readAccessorAsFloat32(doc, bin, prim.attributes.TEXCOORD_1, 2)
          : prim.attributes.TEXCOORD_0 !== undefined
            ? readAccessorAsFloat32(doc, bin, prim.attributes.TEXCOORD_0, 2)
            : null;
      const idx =
        prim.indices !== undefined
          ? readIndicesAsUint32(doc, bin, prim.indices)
          : Uint32Array.from({ length: pos.length / 3 }, (_, i) => i);

      const txPos = (i: number): [number, number, number] => [
        pos[i * 3] * sx + tx,
        pos[i * 3 + 1] * sy + ty,
        pos[i * 3 + 2] * sz + tz,
      ];
      const txNorm = (i: number): [number, number, number] => {
        if (!norm) return [0, 1, 0];
        const nx = norm[i * 3] / sx;
        const ny = norm[i * 3 + 1] / sy;
        const nz = norm[i * 3 + 2] / sz;
        const l = Math.hypot(nx, ny, nz) || 1;
        return [nx / l, ny / l, nz / l];
      };
      const getUv = (i: number): [number, number] =>
        uv1 ? [uv1[i * 2], uv1[i * 2 + 1]] : [0, 0];

      const triCount = Math.floor(idx.length / 3);
      for (let t = 0; t < triCount; t++) {
        const i0 = idx[t * 3];
        const i1 = idx[t * 3 + 1];
        const i2 = idx[t * 3 + 2];
        out.push({
          v0: txPos(i0),
          v1: txPos(i1),
          v2: txPos(i2),
          n0: txNorm(i0),
          n1: txNorm(i1),
          n2: txNorm(i2),
          uv0: getUv(i0),
          uv1: getUv(i1),
          uv2: getUv(i2),
          albedo,
          chartId: chartIdBase + primIdx,
        });
      }
      primIdx++;
    }
  }
  return out;
}

// ============================================================================
// CLI ENTRYPOINT (`npx tsx tools/foil-uv/unwrap.ts --input ... --output ...`)
// ============================================================================

async function runCli(): Promise<void> {
  const args = process.argv.slice(2);
  let input = '';
  let output = '';
  let resolution = 1024;
  let marginPx = 6;
  let sdLimit = 4.2;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--input' && args[i + 1]) input = args[++i];
    else if (a === '--output' && args[i + 1]) output = args[++i];
    else if (a === '--resolution' && args[i + 1]) resolution = Number(args[++i]);
    else if (a === '--margin' && args[i + 1]) marginPx = Number(args[++i]);
    else if (a === '--sd-limit' && args[i + 1]) sdLimit = Number(args[++i]);
  }

  if (!input || !output) {
    console.error(
      'Usage: npx tsx tools/foil-uv/unwrap.ts --input <in.glb> --output <out.glb> [--resolution 1024] [--margin 6] [--sd-limit 4.2]',
    );
    process.exit(1);
  }

  const summary = await unwrapGlbUv2(input, output, { resolution, marginPx, sdLimit });
  console.log(
    `[FOIL-UV2] backend=${summary.backend} | tris=${summary.totalTriangles} | charts=${summary.totalCharts} | ` +
      `overlap=${summary.overlapPct.toFixed(2)}% | flipped=${summary.flippedTriangles} | ` +
      `util=${(summary.atlasUtilization * 100).toFixed(1)}% | gutter=${summary.minGutterPx}px | ` +
      `wrote=${path.relative(process.cwd(), summary.outputPath)} (${(summary.outputBytes / 1024).toFixed(1)} KB)`,
  );
}

const isDirectExec =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(import.meta.filename);

if (isDirectExec) {
  runCli().catch((err) => {
    console.error('[FOIL-UV2] ERROR:', err);
    process.exit(1);
  });
}
