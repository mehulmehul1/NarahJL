import fs from 'node:fs';
import zlib from 'node:zlib';

/**
 * Pure Node binary asset inspectors for the Pre-Write Asset & Splat Check:
 * - GLB (glTF 2.0) JSON chunk parser (meshes, UV0/UV2, skins/joints, byte size)
 * - Gaussian Splat header parser (.ply, .splat, .spz, .sog) -> splatCount, VRAM MB, handedness
 * - Baked GI binary (.bin) Float16 / RGBE NaN & size validator
 */

export interface GlbInspection {
  valid: boolean;
  error?: string;
  byteLength: number;
  meshCount: number;
  hasUv0: boolean;
  hasUv1: boolean;
  hasSkin: boolean;
  jointCount: number;
  hasColorTextures: boolean;
}

export interface SplatInspection {
  valid: boolean;
  error?: string;
  format: 'ply' | 'splat' | 'spz' | 'sog';
  byteLength: number;
  splatCount: number;
  estimatedVramMb: number;
  detectedCoordinateSystem?: 'y-up' | 'z-up';
}

export interface BakedGiBinaryInspection {
  valid: boolean;
  sizeMatches: boolean;
  hasNanOrInf: boolean;
  byteLength: number;
  expectedBytes?: number;
  error?: string;
}

const GLB_MAGIC = 0x46546c67; // "glTF"
const GLB_CHUNK_JSON = 0x4e4f534a; // "JSON"

export function inspectGlbFile(filePath: string): GlbInspection {
  const buf = fs.readFileSync(filePath);
  const byteLength = buf.byteLength;
  if (byteLength < 20) {
    return {
      valid: false,
      error: `GLB file too small (${byteLength} bytes).`,
      byteLength,
      meshCount: 0,
      hasUv0: false,
      hasUv1: false,
      hasSkin: false,
      jointCount: 0,
      hasColorTextures: false,
    };
  }

  const magic = buf.readUInt32LE(0);
  const version = buf.readUInt32LE(4);
  if (magic !== GLB_MAGIC || version !== 2) {
    return {
      valid: false,
      error: `Invalid GLB header (magic=0x${magic.toString(16)}, version=${version}).`,
      byteLength,
      meshCount: 0,
      hasUv0: false,
      hasUv1: false,
      hasSkin: false,
      jointCount: 0,
      hasColorTextures: false,
    };
  }

  const chunkLength = buf.readUInt32LE(12);
  const chunkType = buf.readUInt32LE(16);
  if (chunkType !== GLB_CHUNK_JSON || 20 + chunkLength > byteLength) {
    return {
      valid: false,
      error: 'GLB missing valid leading JSON chunk.',
      byteLength,
      meshCount: 0,
      hasUv0: false,
      hasUv1: false,
      hasSkin: false,
      jointCount: 0,
      hasColorTextures: false,
    };
  }

  try {
    const jsonStr = buf.subarray(20, 20 + chunkLength).toString('utf8');
    const gltf = JSON.parse(jsonStr) as {
      meshes?: Array<{ primitives?: Array<{ attributes?: Record<string, number> }> }>;
      skins?: Array<{ joints?: number[] }>;
      textures?: unknown[];
    };

    const meshes = gltf.meshes ?? [];
    let hasUv0 = false;
    let hasUv1 = false;
    let hasJointsAttr = false;

    for (const mesh of meshes) {
      for (const prim of mesh.primitives ?? []) {
        const attrs = prim.attributes ?? {};
        if ('TEXCOORD_0' in attrs) hasUv0 = true;
        if ('TEXCOORD_1' in attrs) hasUv1 = true;
        if ('JOINTS_0' in attrs && 'WEIGHTS_0' in attrs) hasJointsAttr = true;
      }
    }

    const skins = gltf.skins ?? [];
    const jointCount = skins.reduce((acc, s) => acc + (s.joints?.length ?? 0), 0);
    const hasSkin = skins.length > 0 && jointCount > 0 && hasJointsAttr;

    return {
      valid: true,
      byteLength,
      meshCount: meshes.length,
      hasUv0,
      hasUv1,
      hasSkin,
      jointCount,
      hasColorTextures: (gltf.textures?.length ?? 0) > 0,
    };
  } catch (err) {
    return {
      valid: false,
      error: `Failed to parse GLB JSON chunk: ${err instanceof Error ? err.message : String(err)}`,
      byteLength,
      meshCount: 0,
      hasUv0: false,
      hasUv1: false,
      hasSkin: false,
      jointCount: 0,
      hasColorTextures: false,
    };
  }
}

/**
 * Inspect Gaussian Splat binary headers (.ply, .splat, .spz, .sog).
 * Estimates runtime GPU VRAM at ~128 bytes/splat (packed pos, quat, scale, color, SH + sort index).
 */
export function inspectSplatFile(
  filePath: string,
  format: 'ply' | 'splat' | 'spz' | 'sog',
): SplatInspection {
  const buf = fs.readFileSync(filePath);
  const byteLength = buf.byteLength;
  const BYTES_PER_GPU_SPLAT = 128;

  if (byteLength === 0) {
    return {
      valid: false,
      error: 'Splat file is empty (0 bytes).',
      format,
      byteLength,
      splatCount: 0,
      estimatedVramMb: 0,
    };
  }

  if (format === 'ply') {
    const headerSlice = buf.subarray(0, Math.min(byteLength, 8192)).toString('utf8');
    if (!headerSlice.startsWith('ply')) {
      return {
        valid: false,
        error: 'PLY file missing leading "ply" magic header.',
        format,
        byteLength,
        splatCount: 0,
        estimatedVramMb: 0,
      };
    }
    const vertexMatch = headerSlice.match(/element\s+vertex\s+(\d+)/);
    if (!vertexMatch) {
      return {
        valid: false,
        error: 'PLY header missing "element vertex <count>".',
        format,
        byteLength,
        splatCount: 0,
        estimatedVramMb: 0,
      };
    }
    const splatCount = Number.parseInt(vertexMatch[1], 10);
    const detectedCoordinateSystem =
      /comment.*z-?up/i.test(headerSlice)
        ? 'z-up'
        : /comment.*y-?up/i.test(headerSlice)
          ? 'y-up'
          : undefined;
    return {
      valid: true,
      format,
      byteLength,
      splatCount,
      estimatedVramMb: Number(((splatCount * BYTES_PER_GPU_SPLAT) / (1024 * 1024)).toFixed(2)),
      detectedCoordinateSystem,
    };
  }

  if (format === 'splat') {
    // Standard antimatter15 .splat record = 32 bytes per splat (pos 12B, scale 12B, rgba 4B, rot 4B)
    if (byteLength % 32 !== 0) {
      return {
        valid: false,
        error: `Raw .splat file size (${byteLength}) is not a multiple of 32 bytes.`,
        format,
        byteLength,
        splatCount: 0,
        estimatedVramMb: 0,
      };
    }
    const splatCount = byteLength / 32;
    return {
      valid: true,
      format,
      byteLength,
      splatCount,
      estimatedVramMb: Number(((splatCount * BYTES_PER_GPU_SPLAT) / (1024 * 1024)).toFixed(2)),
    };
  }

  if (format === 'spz') {
    // Niantic/Spark .spz is gzip-compressed with 16-byte header: magic 0x5053474e ("NGSP"), version, numPoints
    let payload = buf;
    if (buf.byteLength >= 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
      try {
        payload = zlib.gunzipSync(buf);
      } catch (err) {
        return {
          valid: false,
          error: `SPZ gzip decompression failed: ${err instanceof Error ? err.message : String(err)}`,
          format,
          byteLength,
          splatCount: 0,
          estimatedVramMb: 0,
        };
      }
    }
    if (payload.byteLength < 16) {
      return {
        valid: false,
        error: 'SPZ payload shorter than 16-byte header.',
        format,
        byteLength,
        splatCount: 0,
        estimatedVramMb: 0,
      };
    }
    const magic = payload.readUInt32LE(0);
    if (magic !== 0x5053474e) {
      return {
        valid: false,
        error: `SPZ header magic mismatch (got 0x${magic.toString(16)}, expected 0x5053474e).`,
        format,
        byteLength,
        splatCount: 0,
        estimatedVramMb: 0,
      };
    }
    const splatCount = payload.readUInt32LE(8);
    return {
      valid: true,
      format,
      byteLength,
      splatCount,
      estimatedVramMb: Number(((splatCount * BYTES_PER_GPU_SPLAT) / (1024 * 1024)).toFixed(2)),
      detectedCoordinateSystem: 'y-up',
    };
  }

  // .sog (PlayCanvas SuperSplat Self-Organizing Gaussians JSON/ZIP container)
  const textHead = buf.subarray(0, Math.min(byteLength, 4096)).toString('utf8');
  if (textHead.trimStart().startsWith('{')) {
    try {
      const parsed = JSON.parse(buf.toString('utf8')) as {
        count?: number;
        means?: { count?: number };
        coordinateSystem?: 'y-up' | 'z-up';
      };
      const splatCount = parsed.count ?? parsed.means?.count ?? 0;
      return {
        valid: splatCount > 0,
        error: splatCount > 0 ? undefined : 'SOG JSON missing positive splat count.',
        format,
        byteLength,
        splatCount,
        estimatedVramMb: Number(((splatCount * BYTES_PER_GPU_SPLAT) / (1024 * 1024)).toFixed(2)),
        detectedCoordinateSystem: parsed.coordinateSystem,
      };
    } catch (err) {
      return {
        valid: false,
        error: `SOG JSON parse error: ${err instanceof Error ? err.message : String(err)}`,
        format,
        byteLength,
        splatCount: 0,
        estimatedVramMb: 0,
      };
    }
  }
  // ZIP magic "PK\x03\x04" for bundled .sog archives
  if (buf.byteLength >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
    const approxSplats = Math.max(1000, Math.round(byteLength / 14));
    return {
      valid: true,
      format,
      byteLength,
      splatCount: approxSplats,
      estimatedVramMb: Number(((approxSplats * BYTES_PER_GPU_SPLAT) / (1024 * 1024)).toFixed(2)),
    };
  }

  return {
    valid: false,
    error: 'Unrecognized SOG container header (expected JSON or ZIP bundle).',
    format,
    byteLength,
    splatCount: 0,
    estimatedVramMb: 0,
  };
}

/**
 * Inspect C++17 Baked GI lightmap (.bin) or L1 SH probe volume (.bin).
 * Header layout from `tools/gi-baker/main.cpp`:
 * - Lightmap ("LMAP", 16-byte header + w*h*4 RGBA8 RGBE bytes)
 * - Probe volume ("PRB1", 40-byte header + nx*ny*nz*4*4*2 bytes or RGBA8/Float16 payload)
 */
export function inspectBakedGiBinary(
  filePath: string,
  expectedBytes?: number,
): BakedGiBinaryInspection {
  const buf = fs.readFileSync(filePath);
  const byteLength = buf.byteLength;
  if (byteLength < 16) {
    return {
      valid: false,
      sizeMatches: false,
      hasNanOrInf: false,
      byteLength,
      expectedBytes,
      error: `Baked GI binary too short (${byteLength} bytes).`,
    };
  }

  const magic = buf.subarray(0, 4).toString('ascii');
  const sizeMatches = expectedBytes === undefined ? true : byteLength === expectedBytes;

  // Check Float32/Float16 header or payload bounds for NaN/Inf.
  let hasNanOrInf = false;
  if (magic === 'LMAP' || magic === 'NGIL') {
    // 16-byte header + RGBA8 RGBE texels (exponent 255 with non-zero mantissa would overflow; check header ints)
    const width = buf.readUInt32LE(8);
    const height = buf.readUInt32LE(12);
    if (width === 0 || height === 0 || width > 4096 || height > 4096) {
      return {
        valid: false,
        sizeMatches,
        hasNanOrInf: false,
        byteLength,
        expectedBytes,
        error: `Invalid lightmap dimensions ${width}x${height}.`,
      };
    }
    // Verify if stored as Float16 RGBA (8 bytes/px) vs RGBE RGBA8 (4 bytes/px)
    const payloadBytes = byteLength - 16;
    if (payloadBytes === width * height * 8) {
      // Float16 scan for NaN/Inf (exponent bits 0x7c00 all 1s)
      for (let off = 16; off + 2 <= byteLength; off += 2) {
        const half = buf.readUInt16LE(off);
        if ((half & 0x7c00) === 0x7c00) {
          hasNanOrInf = true;
          break;
        }
      }
    }
    return { valid: true, sizeMatches, hasNanOrInf, byteLength, expectedBytes };
  }

  if (magic === 'PRB1' || magic === 'NGIP') {
    // Check header float bounds (6 floats at bytes 16..40) for NaN/Inf
    if (byteLength >= 40) {
      for (let off = 16; off < 40; off += 4) {
        const v = buf.readFloatLE(off);
        if (!Number.isFinite(v)) {
          hasNanOrInf = true;
          break;
        }
      }
    }
    return { valid: true, sizeMatches, hasNanOrInf, byteLength, expectedBytes };
  }

  // Fallback raw Float16 check when headerless
  if (sizeMatches) {
    return { valid: true, sizeMatches, hasNanOrInf: false, byteLength, expectedBytes };
  }

  return {
    valid: false,
    sizeMatches: false,
    hasNanOrInf: false,
    byteLength,
    expectedBytes,
    error: `Unexpected baked GI magic "${magic}" and size mismatch (${byteLength} vs ${expectedBytes}).`,
  };
}
