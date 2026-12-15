import * as THREE from 'three/webgpu';
import {
  clamp,
  float,
  floor,
  fract,
  max,
  min,
  mix,
  mul,
  add,
  sub,
  texture,
  uniform,
  vec2,
  vec3,
} from 'three/tsl';
import type { LightmapUvRect } from '../baking/corridorGeometry';

/**
 * ============================================================================
 * RUNTIME BAKED 4-BOUNCE PATH-TRACED GI LOADER + TSL SHADER SAMPLERS
 * ============================================================================
 * Loads the standalone C++17 SAH-BVH baker outputs from `public/jlassets/baked/`:
 *   - `lm_tube.bin` & `lm_clerestory.bin` (`NLM1` RGBE linear HDR -> HalfFloat RGBA DataTexture)
 *   - `probes_tube.bin` & `probes_clerestory.bin` (`NPR1` Float16 L1 SH -> 256x480 HalfFloat RGBA)
 *
 * WebGL2 / WebGPU Texture-Unit Discipline:
 *   - Lightmap surfaces bind ONLY 2 lightmap textures (`lmTubeTex`, `lmClerestoryTex`).
 *   - Probe-lit dynamic surfaces (pillars, throne, iron, characters, cloth) bind ONLY 2
 *     2D-packed 3D SH atlases (`shTubeTex`, `shClerestoryTex`), stacking all 3 RGBA HalfFloat
 *     SH bands vertically inside a single `256 x 480` texture (`8x8` Z-tiles of `32x20` per band).
 */

export interface BakedGiMeta {
  version: number;
  lmRes: number;
  spp: number;
  probeSpp: number;
  bounces: number;
  probeDims: [number, number, number];
  probeMin: [number, number, number];
  probeMax: [number, number, number];
  floorLightmapRect: LightmapUvRect;
  walkwayLightmapRect: LightmapUvRect;
  files: {
    lmTube: string;
    lmClerestory: string;
    probesTube: string;
    probesClerestory: string;
    lmThroneTube?: string;
    lmThroneClerestory?: string;
    throneUv2Glb?: string;
  };
  stats?: {
    bakedTriCount: number;
    occluderTriCount: number;
    chartCount: number;
    atlasUtilization: number;
    minGutterPx: number;
    texelsPerMeter: number;
  };
}

export interface BakedGiUniforms {
  /** Linear multiplier for Channel A (crooked overhead fluorescent tube 4-bounce GI). */
  uTubeGiGain: ReturnType<typeof uniform>;
  /** Linear multiplier for Channel B (high clerestory slit 4-bounce GI). */
  uClerestoryGiGain: ReturnType<typeof uniform>;
  /** Linear multiplier for 3D L1 SH probe volume (pillars, throne, iron, characters). */
  uProbeGiGain: ReturnType<typeof uniform>;
}

export interface BakedGiBundle {
  meta: BakedGiMeta;
  lmTubeTex: THREE.DataTexture;
  lmClerestoryTex: THREE.DataTexture;
  shTubeTex: THREE.DataTexture;
  shClerestoryTex: THREE.DataTexture;
  uniforms: BakedGiUniforms;
  /** Sample 4-bounce baked lightmap irradiance at UV1 (linear RGB, modulated by tube flicker & Act II dissolve). */
  sampleBakedLightmapGI: (
    uv1Node: any,
    uFluorescentK: any,
    uEclipseMix: any,
  ) => any;
  /** Sample 4-bounce baked lightmap irradiance over a world-space XZ rectangle (mirrorFloor & fissureWalkway). */
  sampleBakedRectLightmapGI: (
    worldPos: any,
    rect: LightmapUvRect,
    uFluorescentK: any,
    uEclipseMix: any,
  ) => any;
  /** True when UV2-unwrapped monolith throne 4-bounce lightmaps (`lm_throne_*.bin`) are loaded. */
  hasThroneLightmap: boolean;
  /** Sample 4-bounce baked lightmap irradiance dedicated to the UV2-unwrapped monolith throne. */
  sampleThroneBakedLightmapGI: (
    uv1Node: any,
    uFluorescentK: any,
    uEclipseMix: any,
  ) => any;
  /** Sample hardware-trilinear 3D L1 SH directional irradiance for sculpted pillars, throne, iron & characters. */
  sampleBakedProbeSH: (
    worldPos: any,
    worldNormal: any,
    uFluorescentK: any,
    uEclipseMix: any,
  ) => any;
  /** Re-fetch baked lightmaps & SH probes cache-busted and upload straight to live GPU textures. */
  reload: () => Promise<boolean>;
  dispose: () => void;
}

// ============================================================================
// PURE CPU IEEE-754 HALF-FLOAT & RGBE HELPERS (Node-safe & Unit-Tested!)
// ============================================================================

export function floatToHalf(val: number): number {
  if (!Number.isFinite(val) || val === 0) return 0;
  const sign = val < 0 ? 0x8000 : 0;
  const absV = Math.abs(val);
  if (absV >= 65504) return sign | 0x7bff;
  if (absV < 6.103515625e-5) {
    return sign | Math.round(absV / 5.960464477539063e-8);
  }
  const exp = Math.floor(Math.log2(absV));
  const mantissa = Math.round((absV / Math.pow(2, exp) - 1) * 1024);
  if (mantissa === 1024) {
    return sign | ((exp + 16) << 10);
  }
  return sign | ((exp + 15) << 10) | (mantissa & 0x3ff);
}

export function halfToFloat(h: number): number {
  const s = (h & 0x8000) >> 15;
  const e = (h & 0x7c00) >> 10;
  const f = h & 0x03ff;
  if (e === 0) {
    return (s ? -1 : 1) * Math.pow(2, -14) * (f / 1024);
  }
  if (e === 31) {
    return f ? Number.NaN : (s ? -Infinity : Infinity);
  }
  return (s ? -1 : 1) * Math.pow(2, e - 15) * (1 + f / 1024);
}

/** Decode a single Ward RGBE 4-byte pixel into linear HDR `[r, g, b]`. */
export function decodeRgbeToFloatRGB(
  bytes: Uint8Array,
  byteOffset: number,
): [number, number, number] {
  const e = bytes[byteOffset + 3];
  if (e === 0) return [0, 0, 0];
  const scale = Math.pow(2, e - 128) / 256.0;
  return [
    (bytes[byteOffset] + 0.5) * scale,
    (bytes[byteOffset + 1] + 0.5) * scale,
    (bytes[byteOffset + 2] + 0.5) * scale,
  ];
}

/** Parse binary `NLM1` RGBE lightmap file into HalfFloat RGBA `Uint16Array` for `THREE.DataTexture`. */
export function parseNlm1ToHalfRGBA(buffer: ArrayBuffer): {
  width: number;
  height: number;
  data: Uint16Array;
} {
  const dv = new DataView(buffer);
  const magic =
    String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== 'NLM1') {
    throw new Error(`[BAKED-GI] Invalid lightmap magic '${magic}' (expected NLM1)`);
  }
  const width = dv.getUint32(4, true);
  const height = dv.getUint32(8, true);
  const pixels = width * height;
  const rgbe = new Uint8Array(buffer, 12, pixels * 4);
  const halfOut = new Uint16Array(pixels * 4);
  const oneHalf = floatToHalf(1.0);

  for (let i = 0; i < pixels; i++) {
    const o = i * 4;
    const e = rgbe[o + 3];
    if (e === 0) {
      halfOut[o] = 0;
      halfOut[o + 1] = 0;
      halfOut[o + 2] = 0;
      halfOut[o + 3] = oneHalf;
      continue;
    }
    const scale = Math.pow(2, e - 128) / 256.0;
    halfOut[o] = floatToHalf((rgbe[o] + 0.5) * scale);
    halfOut[o + 1] = floatToHalf((rgbe[o + 1] + 0.5) * scale);
    halfOut[o + 2] = floatToHalf((rgbe[o + 2] + 0.5) * scale);
    halfOut[o + 3] = oneHalf;
  }

  return { width, height, data: halfOut };
}

/**
 * Parse binary `NPR1` 3D L1 SH probe volume into a 2D-packed HalfFloat RGBA atlas.
 * Layout:
 *   - `tileCols = 8`, `tileRows = ceil(nz / 8)` (for `32x20x64` -> `tileCols=8, tileRows=8`)
 *   - Single band dimensions: `bandW = nx * tileCols` (256), `bandH = ny * tileRows` (160)
 *   - Total atlas dimensions: `atlasW = bandW` (256), `atlasH = bandH * 3` (480)
 *   - Band 0 (`[0, bandH)`): `(L0.r, L0.g, L0.b, L1x.r)`
 *   - Band 1 (`[bandH, 2*bandH)`): `(L1x.g, L1x.b, L1y.r, L1y.g)`
 *   - Band 2 (`[2*bandH, 3*bandH)`): `(L1y.b, L1z.r, L1z.g, L1z.b)`
 */
export function parseNpr1ToPackedAtlas(buffer: ArrayBuffer): {
  nx: number;
  ny: number;
  nz: number;
  tileCols: number;
  tileRows: number;
  atlasW: number;
  atlasH: number;
  data: Uint16Array;
  rawHalfProbes: Uint16Array;
} {
  const dv = new DataView(buffer);
  const magic =
    String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== 'NPR1') {
    throw new Error(`[BAKED-GI] Invalid probe volume magic '${magic}' (expected NPR1)`);
  }
  const nx = dv.getUint32(4, true);
  const ny = dv.getUint32(8, true);
  const nz = dv.getUint32(12, true);
  const totalProbes = nx * ny * nz;
  const rawHalfProbes = new Uint16Array(buffer, 16, totalProbes * 12);

  const tileCols = 8;
  const tileRows = Math.ceil(nz / tileCols);
  const bandW = nx * tileCols;
  const bandH = ny * tileRows;
  const atlasW = bandW;
  const atlasH = bandH * 3;
  const data = new Uint16Array(atlasW * atlasH * 4);

  for (let iz = 0; iz < nz; iz++) {
    const col = iz % tileCols;
    const row = Math.floor(iz / tileCols);
    const tileX0 = col * nx;
    const tileY0 = row * ny;

    for (let iy = 0; iy < ny; iy++) {
      for (let ix = 0; ix < nx; ix++) {
        const srcBase = ((iz * ny + iy) * nx + ix) * 12;
        const px = tileX0 + ix;
        const pyBase = tileY0 + iy;

        // Band 0..2 direct 4-uint16 copy
        for (let band = 0; band < 3; band++) {
          const dstBase = ((band * bandH + pyBase) * atlasW + px) * 4;
          data[dstBase] = rawHalfProbes[srcBase + band * 4];
          data[dstBase + 1] = rawHalfProbes[srcBase + band * 4 + 1];
          data[dstBase + 2] = rawHalfProbes[srcBase + band * 4 + 2];
          data[dstBase + 3] = rawHalfProbes[srcBase + band * 4 + 3];
        }
      }
    }
  }

  return { nx, ny, nz, tileCols, tileRows, atlasW, atlasH, data, rawHalfProbes };
}

/** Pure CPU trilinear L1 SH evaluation matching the TSL shader sampler (used by unit tests). */
export function evalBakedProbeSHCPU(
  rawHalfProbes: Uint16Array,
  dims: readonly [number, number, number],
  bMin: readonly [number, number, number],
  bMax: readonly [number, number, number],
  worldPos: readonly [number, number, number],
  worldNormal: readonly [number, number, number],
): [number, number, number] {
  const [nx, ny, nz] = dims;
  const fx = Math.max(0, Math.min(1, (worldPos[0] - bMin[0]) / (bMax[0] - bMin[0]))) * (nx - 1);
  const fy = Math.max(0, Math.min(1, (worldPos[1] - bMin[1]) / (bMax[1] - bMin[1]))) * (ny - 1);
  const fz = Math.max(0, Math.min(1, (worldPos[2] - bMin[2]) / (bMax[2] - bMin[2]))) * (nz - 1);

  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const z0 = Math.floor(fz);
  const x1 = Math.min(nx - 1, x0 + 1);
  const y1 = Math.min(ny - 1, y0 + 1);
  const z1 = Math.min(nz - 1, z0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;
  const tz = fz - z0;

  const coeffs = new Float32Array(12);
  const xs = [x0, x1];
  const ys = [y0, y1];
  const zs = [z0, z1];
  const wxs = [1 - tx, tx];
  const wys = [1 - ty, ty];
  const wzs = [1 - tz, tz];

  for (let kz = 0; kz < 2; kz++) {
    for (let ky = 0; ky < 2; ky++) {
      for (let kx = 0; kx < 2; kx++) {
        const w = wxs[kx] * wys[ky] * wzs[kz];
        const base = ((zs[kz] * ny + ys[ky]) * nx + xs[kx]) * 12;
        for (let c = 0; c < 12; c++) {
          coeffs[c] += halfToFloat(rawHalfProbes[base + c]) * w;
        }
      }
    }
  }

  const nl = Math.hypot(worldNormal[0], worldNormal[1], worldNormal[2]) || 1;
  const n0 = worldNormal[0] / nl;
  const n1 = worldNormal[1] / nl;
  const n2 = worldNormal[2] / nl;
  const dirScale = 0.62;

  return [
    Math.max(0, coeffs[0] + (coeffs[3] * n0 + coeffs[6] * n1 + coeffs[9] * n2) * dirScale),
    Math.max(0, coeffs[1] + (coeffs[4] * n0 + coeffs[7] * n1 + coeffs[10] * n2) * dirScale),
    Math.max(0, coeffs[2] + (coeffs[5] * n0 + coeffs[8] * n1 + coeffs[11] * n2) * dirScale),
  ];
}

// ============================================================================
// RUNTIME ASYNC LOADER & TSL NODE CONSTRUCTORS
// ============================================================================

function makeHalfFloatDataTexture(
  data: Uint16Array,
  width: number,
  height: number,
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.colorSpace = THREE.NoColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

export async function loadBakedGiBundle(baseUrl = '/jlassets/baked'): Promise<BakedGiBundle | null> {
  try {
    const metaResp = await fetch(`${baseUrl}/baked_gi_meta.json`);
    if (!metaResp.ok) return null;
    const meta = (await metaResp.json()) as BakedGiMeta;
    if (!meta || !meta.files) return null;

    const resolveFileUrl = (rel: string) => `${baseUrl}/${rel.replace(/^baked\//, '')}`;
    const [lmTubeBuf, lmClerBuf, shTubeBuf, shClerBuf] = await Promise.all([
      fetch(resolveFileUrl(meta.files.lmTube)).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} for ${meta.files.lmTube}`);
        return r.arrayBuffer();
      }),
      fetch(resolveFileUrl(meta.files.lmClerestory)).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} for ${meta.files.lmClerestory}`);
        return r.arrayBuffer();
      }),
      fetch(resolveFileUrl(meta.files.probesTube)).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} for ${meta.files.probesTube}`);
        return r.arrayBuffer();
      }),
      fetch(resolveFileUrl(meta.files.probesClerestory)).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} for ${meta.files.probesClerestory}`);
        return r.arrayBuffer();
      }),
    ]);

    const lmTubeParsed = parseNlm1ToHalfRGBA(lmTubeBuf);
    const lmClerParsed = parseNlm1ToHalfRGBA(lmClerBuf);
    const shTubeParsed = parseNpr1ToPackedAtlas(shTubeBuf);
    const shClerParsed = parseNpr1ToPackedAtlas(shClerBuf);

    const lmTubeTex = makeHalfFloatDataTexture(
      lmTubeParsed.data,
      lmTubeParsed.width,
      lmTubeParsed.height,
    );
    const lmClerestoryTex = makeHalfFloatDataTexture(
      lmClerParsed.data,
      lmClerParsed.width,
      lmClerParsed.height,
    );
    const shTubeTex = makeHalfFloatDataTexture(
      shTubeParsed.data,
      shTubeParsed.atlasW,
      shTubeParsed.atlasH,
    );
    const shClerestoryTex = makeHalfFloatDataTexture(
      shClerParsed.data,
      shClerParsed.atlasW,
      shClerParsed.atlasH,
    );

    // Optional dedicated 4-bounce UV2 lightmap for the sculpted Monolith Throne
    let lmThroneTubeTex: THREE.DataTexture | null = null;
    let lmThroneClerTex: THREE.DataTexture | null = null;
    if (meta.files.lmThroneTube && meta.files.lmThroneClerestory) {
      try {
        const [tTubeBuf, tClerBuf] = await Promise.all([
          fetch(resolveFileUrl(meta.files.lmThroneTube)).then((r) => (r.ok ? r.arrayBuffer() : null)),
          fetch(resolveFileUrl(meta.files.lmThroneClerestory)).then((r) => (r.ok ? r.arrayBuffer() : null)),
        ]);
        if (tTubeBuf && tClerBuf) {
          const tt = parseNlm1ToHalfRGBA(tTubeBuf);
          const tc = parseNlm1ToHalfRGBA(tClerBuf);
          lmThroneTubeTex = makeHalfFloatDataTexture(tt.data, tt.width, tt.height);
          lmThroneClerTex = makeHalfFloatDataTexture(tc.data, tc.width, tc.height);
        }
      } catch {
        lmThroneTubeTex = null;
        lmThroneClerTex = null;
      }
    }

    // Calibrated linear GI multipliers: colored 4-bounce GI owns ~75% of Act I diffuse wrap!
    const uTubeGiGain = uniform(2.55);
    const uClerestoryGiGain = uniform(1.62);
    const uProbeGiGain = uniform(2.05);

    const [nx, ny, nz] = meta.probeDims;
    const [minX, minY, minZ] = meta.probeMin;
    const [maxX, maxY, maxZ] = meta.probeMax;
    const invSpanX = 1.0 / (maxX - minX);
    const invSpanY = 1.0 / (maxY - minY);
    const invSpanZ = 1.0 / (maxZ - minZ);
    const tileCols = shTubeParsed.tileCols;
    const tileRows = shTubeParsed.tileRows;

    const sampleBakedLightmapGI = (
      uv1Node: any,
      uFluorescentK: any,
      uEclipseMix: any,
    ) => {
      const act1Weight = clamp(sub(float(1.0), mul(uEclipseMix, float(1.35))), float(0.0), float(1.0));
      const tubeIrr = texture(lmTubeTex, uv1Node).rgb;
      const clerIrr = texture(lmClerestoryTex, uv1Node).rgb;
      const combined = add(
        mul(tubeIrr, mul(uFluorescentK, uTubeGiGain)),
        mul(clerIrr, uClerestoryGiGain),
      );
      return mul(combined, act1Weight);
    };

    const sampleBakedRectLightmapGI = (
      worldPos: any,
      rect: LightmapUvRect,
      uFluorescentK: any,
      uEclipseMix: any,
    ) => {
      const invDx = 1.0 / Math.max(1e-4, rect.xMax - rect.xMin);
      const invDz = 1.0 / Math.max(1e-4, rect.zMax - rect.zMin);
      const rawX = mul(sub(worldPos.x, float(rect.xMin)), float(invDx));
      const rawZ = mul(sub(float(rect.zMax), worldPos.z), float(invDz));

      // Smooth fade at chamber bounds so 340m Painting 2 mirror sea has zero UV edge seam!
      const inX = mul(
        clamp(mul(add(rawX, float(0.015)), float(18.0)), float(0.0), float(1.0)),
        clamp(mul(sub(float(1.015), rawX), float(18.0)), float(0.0), float(1.0)),
      );
      const inZ = mul(
        clamp(mul(add(rawZ, float(0.015)), float(18.0)), float(0.0), float(1.0)),
        clamp(mul(sub(float(1.015), rawZ), float(18.0)), float(0.0), float(1.0)),
      );
      const inBounds = mul(inX, inZ);

      const fx = clamp(rawX, float(0.0), float(1.0));
      const fz = clamp(rawZ, float(0.0), float(1.0));
      const halfTex = 0.5 / meta.lmRes;
      const u0 = rect.u0 + halfTex;
      const u1 = Math.max(u0, rect.u1 - halfTex);
      const v0 = rect.v0 + halfTex;
      const v1 = Math.max(v0, rect.v1 - halfTex);
      const lmUV = vec2(mix(float(u0), float(u1), fx), mix(float(v0), float(v1), fz));
      return mul(sampleBakedLightmapGI(lmUV, uFluorescentK, uEclipseMix), inBounds);
    };

    const sampleProbeSliceEval = (
      atlasTex: THREE.DataTexture,
      zSliceIdx: any,
      uClamped: any,
      vClamped: any,
      normalNode: any,
    ) => {
      const col = sub(zSliceIdx, mul(floor(mul(zSliceIdx, float(1.0 / tileCols))), float(tileCols)));
      const row = floor(mul(zSliceIdx, float(1.0 / tileCols)));

      const atlasU = mul(add(col, uClamped), float(1.0 / tileCols));
      const tileV = mul(add(row, vClamped), float(1.0 / tileRows));

      const b0 = texture(atlasTex, vec2(atlasU, mul(tileV, float(1.0 / 3.0))));
      const b1 = texture(atlasTex, vec2(atlasU, mul(add(float(1.0), tileV), float(1.0 / 3.0))));
      const b2 = texture(atlasTex, vec2(atlasU, mul(add(float(2.0), tileV), float(1.0 / 3.0))));

      const l0 = vec3(b0.x, b0.y, b0.z);
      const l1x = vec3(b0.w, b1.x, b1.y);
      const l1y = vec3(b1.z, b1.w, b2.x);
      const l1z = vec3(b2.y, b2.z, b2.w);

      const dirTerm = add(
        add(mul(l1x, normalNode.x), mul(l1y, normalNode.y)),
        mul(l1z, normalNode.z),
      );
      return max(vec3(0.0, 0.0, 0.0), add(l0, mul(dirTerm, float(0.62))));
    };

    const sampleBakedProbeSH = (
      worldPos: any,
      worldNormal: any,
      uFluorescentK: any,
      uEclipseMix: any,
    ) => {
      const act1Weight = clamp(sub(float(1.0), mul(uEclipseMix, float(1.35))), float(0.0), float(1.0));
      // Offset sample position outward along worldNormal so sculpted pier & throne faces sample clean exterior air probes!
      const samplePos: any = add(worldPos, mul(worldNormal, float(0.36)));
      const uRaw = clamp(mul(sub(samplePos.x, float(minX)), float(invSpanX)), float(0.0), float(1.0));
      const vRaw = clamp(mul(sub(samplePos.y, float(minY)), float(invSpanY)), float(0.0), float(1.0));
      const wRaw = clamp(mul(sub(samplePos.z, float(minZ)), float(invSpanZ)), float(0.0), float(1.0));

      // Half-texel inset within each 32x20 tile prevents bilinear bleed across Z-tiles or SH bands!
      const uTile = clamp(
        add(mul(uRaw, float((nx - 1) / nx)), float(0.5 / nx)),
        float(0.5 / nx),
        float(1.0 - 0.5 / nx),
      );
      const vTile = clamp(
        add(mul(vRaw, float((ny - 1) / ny)), float(0.5 / ny)),
        float(0.5 / ny),
        float(1.0 - 0.5 / ny),
      );

      const zF = mul(wRaw, float(nz - 1));
      const z0 = floor(zF);
      const z1 = min(add(z0, float(1.0)), float(nz - 1));
      const zFrac = fract(zF);

      const tube0 = sampleProbeSliceEval(shTubeTex, z0, uTile, vTile, worldNormal);
      const tube1 = sampleProbeSliceEval(shTubeTex, z1, uTile, vTile, worldNormal);
      const tubeIrr = mix(tube0, tube1, zFrac);

      const cler0 = sampleProbeSliceEval(shClerestoryTex, z0, uTile, vTile, worldNormal);
      const cler1 = sampleProbeSliceEval(shClerestoryTex, z1, uTile, vTile, worldNormal);
      const clerIrr = mix(cler0, cler1, zFrac);

      const combined = add(
        mul(tubeIrr, mul(uFluorescentK, uTubeGiGain)),
        mul(clerIrr, uClerestoryGiGain),
      );
      return mul(mul(combined, uProbeGiGain), act1Weight);
    };

    const sampleThroneBakedLightmapGI = (
      uv1Node: any,
      uFluorescentK: any,
      uEclipseMix: any,
    ) => {
      if (!lmThroneTubeTex || !lmThroneClerTex) {
        return sampleBakedLightmapGI(uv1Node, uFluorescentK, uEclipseMix);
      }
      const act1Weight = clamp(sub(float(1.0), mul(uEclipseMix, float(1.35))), float(0.0), float(1.0));
      const tubeIrr = texture(lmThroneTubeTex, uv1Node).rgb;
      const clerIrr = texture(lmThroneClerTex, uv1Node).rgb;
      const combined = add(
        mul(tubeIrr, mul(uFluorescentK, uTubeGiGain)),
        mul(clerIrr, uClerestoryGiGain),
      );
      return mul(combined, act1Weight);
    };

    return {
      meta,
      lmTubeTex,
      lmClerestoryTex,
      shTubeTex,
      shClerestoryTex,
      hasThroneLightmap: Boolean(lmThroneTubeTex && lmThroneClerTex),
      uniforms: {
        uTubeGiGain,
        uClerestoryGiGain,
        uProbeGiGain,
      },
      sampleBakedLightmapGI,
      sampleThroneBakedLightmapGI,
      sampleBakedRectLightmapGI,
      sampleBakedProbeSH,
      reload: async () => {
        try {
          const bust = `?t=${Date.now()}`;
          const freshMetaResp = await fetch(`${baseUrl}/baked_gi_meta.json${bust}`, { cache: 'no-store' });
          if (!freshMetaResp.ok) return false;
          const freshMeta = (await freshMetaResp.json()) as BakedGiMeta;
          if (!freshMeta?.files) return false;
          const fetchBuf = async (rel: string) => {
            const r = await fetch(`${resolveFileUrl(rel)}${bust}`, { cache: 'no-store' });
            if (!r.ok) throw new Error(`HTTP ${r.status} for ${rel}`);
            return r.arrayBuffer();
          };
          const [tBuf, cBuf, stBuf, scBuf] = await Promise.all([
            fetchBuf(freshMeta.files.lmTube),
            fetchBuf(freshMeta.files.lmClerestory),
            fetchBuf(freshMeta.files.probesTube),
            fetchBuf(freshMeta.files.probesClerestory),
          ]);
          const updateTex = (tex: THREE.DataTexture, next: Uint16Array) => {
            const dst = tex.image?.data as Uint16Array | undefined;
            if (dst && dst.length === next.length) {
              dst.set(next);
              tex.needsUpdate = true;
            }
          };
          updateTex(lmTubeTex, parseNlm1ToHalfRGBA(tBuf).data);
          updateTex(lmClerestoryTex, parseNlm1ToHalfRGBA(cBuf).data);
          updateTex(shTubeTex, parseNpr1ToPackedAtlas(stBuf).data);
          updateTex(shClerestoryTex, parseNpr1ToPackedAtlas(scBuf).data);
          if (lmThroneTubeTex && lmThroneClerTex && freshMeta.files.lmThroneTube && freshMeta.files.lmThroneClerestory) {
            const [ttBuf, tcBuf] = await Promise.all([
              fetchBuf(freshMeta.files.lmThroneTube),
              fetchBuf(freshMeta.files.lmThroneClerestory),
            ]);
            updateTex(lmThroneTubeTex, parseNlm1ToHalfRGBA(ttBuf).data);
            updateTex(lmThroneClerTex, parseNlm1ToHalfRGBA(tcBuf).data);
          }
          return true;
        } catch {
          return false;
        }
      },
      dispose: () => {
        lmTubeTex.dispose();
        lmClerestoryTex.dispose();
        shTubeTex.dispose();
        shClerestoryTex.dispose();
        lmThroneTubeTex?.dispose();
        lmThroneClerTex?.dispose();
      },
    };
  } catch (err) {
    console.warn('[BAKED-GI] Failed to load baked GI bundle; falling back to dynamic GI:', err);
    return null;
  }
}
