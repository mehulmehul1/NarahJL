/**
 * Zero-PyTorch Pure-Node Neural Texture Compression (NTC) Baker
 * Uses ONLY Node built-ins (`fs`, `path`, `zlib`) — ZERO pip, ZERO Python, ZERO native addons!
 *
 * Trains a compact 2-level periodic/clamped latent feature pyramid (`128x128` Hi + `32x32` Lo RGBA8)
 * + an `8 -> 8 -> 8` (`tanh` -> `sigmoid`) per-pixel MLP decoder directly on the 5 real artist
 * PBR texture sets in `public/jlassets/`, matching `src/neural/ntcDecoder.ts` bit-for-bit!
 *
 * Outputs:
 *   - `public/jlassets/neural/<name>_hi.png` (128x128 RGBA8)
 *   - `public/jlassets/neural/<name>_lo.png` (32x32 RGBA8)
 *   - `public/jlassets/neural/ntc_weights.json` (schemaVersion 1)
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT_DIR = process.cwd();

function parseNtcCliArgs(): {
  projectId: string;
  assetsDir: string;
  outDir: string;
  hiSize: number;
  loSize: number;
  trainRes: number;
  steps: number;
  batchSize: number;
  singleKey: string | null;
  inputDir: string | null;
} {
  const args = process.argv.slice(2);
  let projectArg = 'public/projects/narah-justice-lady';
  let hiSize = 256;
  let loSize = 64;
  let trainResArg = 0;
  let steps = 540;
  let batchSize = 6144;
  let singleKey: string | null = null;
  let inputDir: string | null = null;

  const readIntArg = (flag: string, i: number): [number, number] => {
    if (args[i] === flag && args[i + 1]) {
      return [Number.parseInt(args[i + 1], 10), i + 1];
    }
    return [Number.parseInt(args[i].slice(flag.length + 1), 10), i];
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--project' && args[i + 1]) {
      projectArg = args[++i];
    } else if (args[i].startsWith('--project=')) {
      projectArg = args[i].slice('--project='.length);
    } else if (args[i] === '--single' && args[i + 1]) {
      singleKey = args[++i];
    } else if (args[i].startsWith('--single=')) {
      singleKey = args[i].slice('--single='.length);
    } else if (args[i] === '--input-dir' && args[i + 1]) {
      inputDir = args[++i];
    } else if (args[i].startsWith('--input-dir=')) {
      inputDir = args[i].slice('--input-dir='.length);
    } else if (args[i] === '--hi-res' || args[i].startsWith('--hi-res=')) {
      const [val, nextI] = readIntArg('--hi-res', i);
      if (Number.isFinite(val) && val >= 32) hiSize = val;
      i = nextI;
    } else if (args[i] === '--lo-res' || args[i].startsWith('--lo-res=')) {
      const [val, nextI] = readIntArg('--lo-res', i);
      if (Number.isFinite(val) && val >= 8) loSize = val;
      i = nextI;
    } else if (args[i] === '--train-res' || args[i].startsWith('--train-res=')) {
      const [val, nextI] = readIntArg('--train-res', i);
      if (Number.isFinite(val) && val >= 64) trainResArg = val;
      i = nextI;
    } else if (args[i] === '--steps' || args[i].startsWith('--steps=')) {
      const [val, nextI] = readIntArg('--steps', i);
      if (Number.isFinite(val) && val >= 50) steps = val;
      i = nextI;
    } else if (args[i] === '--batch-size' || args[i].startsWith('--batch-size=')) {
      const [val, nextI] = readIntArg('--batch-size', i);
      if (Number.isFinite(val) && val >= 256) batchSize = val;
      i = nextI;
    }
  }

  let projectDir = path.isAbsolute(projectArg) ? projectArg : path.resolve(ROOT_DIR, projectArg);
  if (!fs.existsSync(path.join(projectDir, 'project.json'))) {
    const byId = path.join(ROOT_DIR, 'public/projects', projectArg);
    if (fs.existsSync(path.join(byId, 'project.json'))) {
      projectDir = byId;
    }
  }

  let projectId = 'narah-justice-lady';
  let assetsDir = path.join(ROOT_DIR, 'public', 'jlassets');
  const manifestPath = path.join(projectDir, 'project.json');
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as {
      id?: string;
      assetRoot?: string;
    };
    const cleanRoot = (manifest.assetRoot ?? '/jlassets/').replace(/^\/+|\/+$/g, '');
    projectId = manifest.id ?? path.basename(projectDir);
    assetsDir = path.join(ROOT_DIR, 'public', cleanRoot);
  }

  const trainRes = trainResArg > 0 ? trainResArg : Math.max(384, hiSize);
  return {
    projectId,
    assetsDir,
    outDir: path.join(assetsDir, 'neural'),
    hiSize,
    loSize,
    trainRes,
    steps,
    batchSize,
    singleKey,
    inputDir: inputDir ? (path.isAbsolute(inputDir) ? inputDir : path.resolve(ROOT_DIR, inputDir)) : null,
  };
}

const NTC_CONFIG = parseNtcCliArgs();
const ASSETS_DIR = NTC_CONFIG.assetsDir;
const OUT_DIR = NTC_CONFIG.outDir;

const TRAIN_RES = NTC_CONFIG.trainRes;
const HI_SIZE = NTC_CONFIG.hiSize;
const LO_SIZE = NTC_CONFIG.loSize;
const CHANNELS = 8; // [albedoR, albedoG, albedoB, normalX, normalY, height, roughness, cavityAO]
const CHANNEL_WEIGHTS = new Float32Array([1.2, 1.2, 1.2, 2.2, 2.2, 2.2, 1.0, 1.0]);

// ============================================================================
// 1. PURE NODE PNG DECODER & RGBA8 PNG ENCODER (ONLY `zlib`)
// ============================================================================

interface DecodedImage {
  width: number;
  height: number;
  rgba: Uint8Array;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(filePath: string): DecodedImage {
  const buf = fs.readFileSync(filePath);
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) {
    if (buf[i] !== sig[i]) {
      throw new Error(`Invalid PNG signature in ${filePath}`);
    }
  }

  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 6;
  let interlace = 0;
  let palette: Uint8Array | null = null;
  let trns: Uint8Array | null = null;
  const idatChunks: Buffer[] = [];

  let offset = 8;
  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (type === 'IHDR') {
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      bitDepth = buf[dataStart + 8];
      colorType = buf[dataStart + 9];
      interlace = buf[dataStart + 12];
    } else if (type === 'PLTE') {
      palette = new Uint8Array(buf.subarray(dataStart, dataEnd));
    } else if (type === 'tRNS') {
      trns = new Uint8Array(buf.subarray(dataStart, dataEnd));
    } else if (type === 'IDAT') {
      idatChunks.push(buf.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (interlace !== 0) {
    throw new Error(`Interlaced PNG unsupported: ${filePath}`);
  }
  if (bitDepth !== 8 && bitDepth !== 16) {
    throw new Error(`Unsupported PNG bitDepth=${bitDepth} in ${filePath}`);
  }

  const samplesPerPixel =
    colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 3 ? 1 : colorType === 4 ? 2 : 4;
  const bytesPerSample = bitDepth === 16 ? 2 : 1;
  const bpp = samplesPerPixel * bytesPerSample;
  const stride = width * bpp;

  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const raw = new Uint8Array(height * stride);

  for (let y = 0; y < height; y++) {
    const rowIn = y * (stride + 1);
    const filter = inflated[rowIn];
    const rowOut = y * stride;
    for (let x = 0; x < stride; x++) {
      const filtByte = inflated[rowIn + 1 + x];
      const a = x >= bpp ? raw[rowOut + x - bpp] : 0;
      const b = y > 0 ? raw[rowOut - stride + x] : 0;
      const c = x >= bpp && y > 0 ? raw[rowOut - stride + x - bpp] : 0;
      let recon = filtByte;
      if (filter === 1) recon = (filtByte + a) & 0xff;
      else if (filter === 2) recon = (filtByte + b) & 0xff;
      else if (filter === 3) recon = (filtByte + ((a + b) >>> 1)) & 0xff;
      else if (filter === 4) recon = (filtByte + paethPredictor(a, b, c)) & 0xff;
      raw[rowOut + x] = recon;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const s = i * bpp;
    const d = i * 4;
    if (colorType === 6) {
      rgba[d] = raw[s];
      rgba[d + 1] = raw[s + bytesPerSample];
      rgba[d + 2] = raw[s + 2 * bytesPerSample];
      rgba[d + 3] = raw[s + 3 * bytesPerSample];
    } else if (colorType === 2) {
      rgba[d] = raw[s];
      rgba[d + 1] = raw[s + bytesPerSample];
      rgba[d + 2] = raw[s + 2 * bytesPerSample];
      rgba[d + 3] = 255;
    } else if (colorType === 0) {
      const g = raw[s];
      rgba[d] = g;
      rgba[d + 1] = g;
      rgba[d + 2] = g;
      rgba[d + 3] = 255;
    } else if (colorType === 4) {
      const g = raw[s];
      rgba[d] = g;
      rgba[d + 1] = g;
      rgba[d + 2] = g;
      rgba[d + 3] = raw[s + bytesPerSample];
    } else if (colorType === 3 && palette) {
      const idx = raw[s];
      rgba[d] = palette[idx * 3] ?? 0;
      rgba[d + 1] = palette[idx * 3 + 1] ?? 0;
      rgba[d + 2] = palette[idx * 3 + 2] ?? 0;
      rgba[d + 3] = trns && idx < trns.length ? trns[idx] : 255;
    }
  }

  return { width, height, rgba };
}

function makePngChunk(type: string, data: Uint8Array): Buffer {
  const out = Buffer.allocUnsafe(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 4, 'ascii');
  out.set(data, 8);
  const crcVal = crc32(out.subarray(4, 8 + data.length));
  out.writeUInt32BE(crcVal, 8 + data.length);
  return out;
}

function encodePngRgba(width: number, height: number, rgba: Uint8Array): Buffer {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bitDepth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  // Apply PNG Sub filter (type 1) for compact latent grid compression
  const stride = width * 4;
  const raw = Buffer.allocUnsafe(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const outRow = y * (stride + 1);
    const inRow = y * stride;
    raw[outRow] = 1; // Sub filter
    for (let x = 0; x < stride; x++) {
      const cur = rgba[inRow + x];
      const prev = x >= 4 ? rgba[inRow + x - 4] : 0;
      raw[outRow + 1 + x] = (cur - prev) & 0xff;
    }
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    sig,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', new Uint8Array(0)),
  ]);
}

// ============================================================================
// 2. IMAGE RESAMPLING, 2x2 ATLAS SLICING & 8-CHANNEL PBR TARGET PACKING
// ============================================================================

function sampleImageBilinear(
  img: DecodedImage,
  u: number,
  v: number,
  u0 = 0,
  v0 = 0,
  uSpan = 1,
  vSpan = 1,
): [number, number, number] {
  const sx = (u0 + u * uSpan) * img.width - 0.5;
  const sy = (v0 + v * vSpan) * img.height - 0.5;
  const x0 = Math.max(0, Math.min(img.width - 1, Math.floor(sx)));
  const y0 = Math.max(0, Math.min(img.height - 1, Math.floor(sy)));
  const x1 = Math.max(0, Math.min(img.width - 1, x0 + 1));
  const y1 = Math.max(0, Math.min(img.height - 1, y0 + 1));
  const fx = Math.max(0, Math.min(1, sx - x0));
  const fy = Math.max(0, Math.min(1, sy - y0));

  const i00 = (y0 * img.width + x0) * 4;
  const i10 = (y0 * img.width + x1) * 4;
  const i01 = (y1 * img.width + x0) * 4;
  const i11 = (y1 * img.width + x1) * 4;

  const w00 = (1 - fx) * (1 - fy);
  const w10 = fx * (1 - fy);
  const w01 = (1 - fx) * fy;
  const w11 = fx * fy;

  const r = (img.rgba[i00] * w00 + img.rgba[i10] * w10 + img.rgba[i01] * w01 + img.rgba[i11] * w11) / 255;
  const g =
    (img.rgba[i00 + 1] * w00 + img.rgba[i10 + 1] * w10 + img.rgba[i01 + 1] * w01 + img.rgba[i11 + 1] * w11) /
    255;
  const b =
    (img.rgba[i00 + 2] * w00 + img.rgba[i10 + 2] * w10 + img.rgba[i01 + 2] * w01 + img.rgba[i11 + 2] * w11) /
    255;
  return [r, g, b];
}

interface MaterialSpec {
  key: string;
  wrapU: boolean;
  wrapV: boolean;
  albedo?: string;
  normal?: string;
  height?: string;
  roughness?: string;
  atlas2x2?: string;
}

const MATERIAL_SPECS: readonly MaterialSpec[] = [
  {
    key: 'wallConcrete',
    wrapU: true,
    wrapV: true,
    albedo: 'textures/05_wall_concrete_albedo.png',
    normal: 'textures/05_wall_concrete_normal.png',
    height: 'textures/05_wall_concrete_height.png',
    roughness: 'textures/05_wall_concrete_roughness.png',
  },
  {
    key: 'walkwayFissure',
    wrapU: false,
    wrapV: true,
    albedo: 'textures/06_walkway_fissure_albedo.png',
    normal: 'textures/06_walkway_fissure_normal.png',
    height: 'textures/06_walkway_fissure_height.png',
  },
  {
    key: 'throneStone',
    wrapU: true,
    wrapV: true,
    albedo: 'textures/07_throne_stone_albedo.png',
    normal: 'textures/07_throne_stone_normal.png',
    height: 'textures/07_throne_stone_height.png',
    roughness: 'textures/07_throne_stone_roughness.png',
  },
  {
    key: 'floorGrit',
    wrapU: true,
    wrapV: true,
    albedo: 'textures/08_floor_grit_albedo.png',
    normal: 'textures/08_floor_grit_normal.png',
    height: 'textures/08_floor_grit_height.png',
    roughness: 'textures/08_floor_grit_roughness.png',
  },
  {
    key: 'charcoal',
    wrapU: true,
    wrapV: true,
    atlas2x2: 'character_charcoal_sheet.png',
  },
];

function buildTargetTensor(spec: MaterialSpec): { target: Float32Array; origBytes: number } {
  const target = new Float32Array(TRAIN_RES * TRAIN_RES * CHANNELS);
  const heights = new Float32Array(TRAIN_RES * TRAIN_RES);
  let origBytes = 0;

  if (spec.atlas2x2) {
    const p = path.join(ASSETS_DIR, spec.atlas2x2);
    origBytes += fs.statSync(p).size;
    const sheet = decodePng(p);
    for (let y = 0; y < TRAIN_RES; y++) {
      const v = (y + 0.5) / TRAIN_RES;
      for (let x = 0; x < TRAIN_RES; x++) {
        const u = (x + 0.5) / TRAIN_RES;
        // 2x2 quadrants: TL=albedo, TR=normal, BL=height, BR=roughness
        const alb = sampleImageBilinear(sheet, u, v, 0.0, 0.0, 0.5, 0.5);
        const nrm = sampleImageBilinear(sheet, u, v, 0.5, 0.0, 0.5, 0.5);
        const hgt = sampleImageBilinear(sheet, u, v, 0.0, 0.5, 0.5, 0.5);
        const rgh = sampleImageBilinear(sheet, u, v, 0.5, 0.5, 0.5, 0.5);

        const idx = y * TRAIN_RES + x;
        const hVal = hgt[0] * 0.299 + hgt[1] * 0.587 + hgt[2] * 0.114;
        const rVal = rgh[0] * 0.299 + rgh[1] * 0.587 + rgh[2] * 0.114;
        heights[idx] = hVal;

        const o = idx * CHANNELS;
        target[o] = alb[0];
        target[o + 1] = alb[1];
        target[o + 2] = alb[2];
        target[o + 3] = nrm[0];
        target[o + 4] = nrm[1];
        target[o + 5] = hVal;
        target[o + 6] = rVal;
      }
    }
  } else {
    const resolveAsset = (p: string) => (path.isAbsolute(p) ? p : path.join(ASSETS_DIR, p));
    const pAlb = resolveAsset(spec.albedo!);
    const pNrm = resolveAsset(spec.normal!);
    const pHgt = resolveAsset(spec.height!);
    origBytes += fs.statSync(pAlb).size + fs.statSync(pNrm).size + fs.statSync(pHgt).size;
    const imgAlb = decodePng(pAlb);
    const imgNrm = decodePng(pNrm);
    const imgHgt = decodePng(pHgt);
    let imgRgh: DecodedImage | null = null;
    if (spec.roughness) {
      const pRgh = resolveAsset(spec.roughness);
      if (fs.existsSync(pRgh)) {
        origBytes += fs.statSync(pRgh).size;
        imgRgh = decodePng(pRgh);
      }
    }

    for (let y = 0; y < TRAIN_RES; y++) {
      const v = (y + 0.5) / TRAIN_RES;
      for (let x = 0; x < TRAIN_RES; x++) {
        const u = (x + 0.5) / TRAIN_RES;
        const alb = sampleImageBilinear(imgAlb, u, v);
        const nrm = sampleImageBilinear(imgNrm, u, v);
        const hgt = sampleImageBilinear(imgHgt, u, v);
        const hVal = hgt[0] * 0.299 + hgt[1] * 0.587 + hgt[2] * 0.114;
        let rVal: number;
        if (imgRgh) {
          const rgh = sampleImageBilinear(imgRgh, u, v);
          rVal = rgh[0] * 0.299 + rgh[1] * 0.587 + rgh[2] * 0.114;
        } else {
          rVal = Math.max(0.25, Math.min(0.96, 0.76 + (hVal - 0.5) * 0.14));
        }

        const idx = y * TRAIN_RES + x;
        heights[idx] = hVal;
        const o = idx * CHANNELS;
        target[o] = alb[0];
        target[o + 1] = alb[1];
        target[o + 2] = alb[2];
        target[o + 3] = nrm[0];
        target[o + 4] = nrm[1];
        target[o + 5] = hVal;
        target[o + 6] = rVal;
      }
    }
  }

  // Compute Cavity AO identically to `train_ntc.py` via 5x5 local neighborhood height concavity
  for (let y = 0; y < TRAIN_RES; y++) {
    for (let x = 0; x < TRAIN_RES; x++) {
      let sum = 0;
      for (let dy = -2; dy <= 2; dy++) {
        const yy = spec.wrapV
          ? (y + dy + TRAIN_RES) % TRAIN_RES
          : Math.max(0, Math.min(TRAIN_RES - 1, y + dy));
        for (let dx = -2; dx <= 2; dx++) {
          const xx = spec.wrapU
            ? (x + dx + TRAIN_RES) % TRAIN_RES
            : Math.max(0, Math.min(TRAIN_RES - 1, x + dx));
          sum += heights[yy * TRAIN_RES + xx];
        }
      }
      const blur = sum / 25;
      const h = heights[y * TRAIN_RES + x];
      const concavity = Math.max(0, Math.min(0.55, (blur - h) * 2.4));
      const cavityAO = Math.max(0.05, Math.min(1.0, 0.42 + 0.58 * h - concavity * 0.45));
      target[(y * TRAIN_RES + x) * CHANNELS + 7] = cavityAO;
    }
  }

  return { target, origBytes };
}

// ============================================================================
// 3. FAST PURE-NODE MINI-BATCH ADAM NTC TRAINER (MATCHING `ntcDecoder.ts` BIT-FOR-BIT)
// ============================================================================

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function quantizeLatent(val: number): number {
  const c = Math.max(-1, Math.min(1, val));
  const q = Math.round((c * 0.5 + 0.5) * 255) / 255;
  return q * 2 - 1;
}

function wrapOrClamp(idx: number, size: number, wrap: boolean): number {
  if (wrap) {
    const m = idx % size;
    return m < 0 ? m + size : m;
  }
  return idx < 0 ? 0 : idx >= size ? size - 1 : idx;
}

interface TrainedMaterial {
  W1: number[];
  b1: number[];
  W2: number[];
  b2: number[];
  hiRgba: Uint8Array;
  loRgba: Uint8Array;
  psnrDb: number;
}

function trainNtcMaterial(
  spec: MaterialSpec,
  target: Float32Array,
  seed: number,
): TrainedMaterial {
  const rng = makeRng(seed);

  // Parameters: latHi (128*128*4), latLo (32*32*4), W1 (64), b1 (8), W2 (64), b2 (8)
  const hiLen = HI_SIZE * HI_SIZE * 4;
  const loLen = LO_SIZE * LO_SIZE * 4;
  const totalParams = hiLen + loLen + 64 + 8 + 64 + 8;

  const params = new Float32Array(totalParams);
  const grads = new Float32Array(totalParams);
  const m1 = new Float32Array(totalParams);
  const m2 = new Float32Array(totalParams);

  const offHi = 0;
  const offLo = offHi + hiLen;
  const offW1 = offLo + loLen;
  const offB1 = offW1 + 64;
  const offW2 = offB1 + 8;
  const offB2 = offW2 + 64;

  // Smart warm-start initialization: seed Hi grid with high-freq [albedoLuma, normalX, normalY, height]
  // and Lo grid with macro [albedoR, albedoG, albedoB, roughness] so Adam converges rapidly & sharply!
  for (let y = 0; y < HI_SIZE; y++) {
    const sy = Math.min(TRAIN_RES - 1, Math.floor(((y + 0.5) / HI_SIZE) * TRAIN_RES));
    for (let x = 0; x < HI_SIZE; x++) {
      const sx = Math.min(TRAIN_RES - 1, Math.floor(((x + 0.5) / HI_SIZE) * TRAIN_RES));
      const to = (sy * TRAIN_RES + sx) * CHANNELS;
      const ho = offHi + (y * HI_SIZE + x) * 4;
      const lum = (target[to] + target[to + 1] + target[to + 2]) / 3;
      params[ho] = (lum * 2 - 1) * 0.65 + (rng() - 0.5) * 0.12;
      params[ho + 1] = (target[to + 3] * 2 - 1) * 0.65 + (rng() - 0.5) * 0.12;
      params[ho + 2] = (target[to + 4] * 2 - 1) * 0.65 + (rng() - 0.5) * 0.12;
      params[ho + 3] = (target[to + 5] * 2 - 1) * 0.65 + (rng() - 0.5) * 0.12;
    }
  }
  for (let y = 0; y < LO_SIZE; y++) {
    const sy = Math.min(TRAIN_RES - 1, Math.floor(((y + 0.5) / LO_SIZE) * TRAIN_RES));
    for (let x = 0; x < LO_SIZE; x++) {
      const sx = Math.min(TRAIN_RES - 1, Math.floor(((x + 0.5) / LO_SIZE) * TRAIN_RES));
      const to = (sy * TRAIN_RES + sx) * CHANNELS;
      const lo = offLo + (y * LO_SIZE + x) * 4;
      params[lo] = (target[to] * 2 - 1) * 0.65 + (rng() - 0.5) * 0.12;
      params[lo + 1] = (target[to + 1] * 2 - 1) * 0.65 + (rng() - 0.5) * 0.12;
      params[lo + 2] = (target[to + 2] * 2 - 1) * 0.65 + (rng() - 0.5) * 0.12;
      params[lo + 3] = (target[to + 6] * 2 - 1) * 0.65 + (rng() - 0.5) * 0.12;
    }
  }

  // Xavier init + clean identity diagonal for W1 and W2
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      params[offW1 + r * 8 + c] = (r === c ? 0.85 : 0) + (rng() - 0.5) * 0.35;
      params[offW2 + r * 8 + c] = (r === c ? 1.1 : 0) + (rng() - 0.5) * 0.35;
    }
    params[offB1 + r] = 0;
    params[offB2 + r] = 0;
  }

  // Precompute exact bilinear sampling indices & weights for all 256x256 pixels for ultra-fast inner loop!
  const NPIX = TRAIN_RES * TRAIN_RES;
  const hiIdx = new Int32Array(NPIX * 4);
  const hiW = new Float32Array(NPIX * 4);
  const loIdx = new Int32Array(NPIX * 4);
  const loW = new Float32Array(NPIX * 4);

  for (let y = 0; y < TRAIN_RES; y++) {
    const v = (y + 0.5) / TRAIN_RES;
    const hfy = v * HI_SIZE - 0.5;
    const hy0 = Math.floor(hfy);
    const hwy = hfy - hy0;
    const hy0w = wrapOrClamp(hy0, HI_SIZE, spec.wrapV);
    const hy1w = wrapOrClamp(hy0 + 1, HI_SIZE, spec.wrapV);

    const lfy = v * LO_SIZE - 0.5;
    const ly0 = Math.floor(lfy);
    const lwy = lfy - ly0;
    const ly0w = wrapOrClamp(ly0, LO_SIZE, spec.wrapV);
    const ly1w = wrapOrClamp(ly0 + 1, LO_SIZE, spec.wrapV);

    for (let x = 0; x < TRAIN_RES; x++) {
      const u = (x + 0.5) / TRAIN_RES;
      const pIdx = (y * TRAIN_RES + x) * 4;

      const hfx = u * HI_SIZE - 0.5;
      const hx0 = Math.floor(hfx);
      const hwx = hfx - hx0;
      const hx0w = wrapOrClamp(hx0, HI_SIZE, spec.wrapU);
      const hx1w = wrapOrClamp(hx0 + 1, HI_SIZE, spec.wrapU);
      hiIdx[pIdx] = offHi + (hy0w * HI_SIZE + hx0w) * 4;
      hiIdx[pIdx + 1] = offHi + (hy0w * HI_SIZE + hx1w) * 4;
      hiIdx[pIdx + 2] = offHi + (hy1w * HI_SIZE + hx0w) * 4;
      hiIdx[pIdx + 3] = offHi + (hy1w * HI_SIZE + hx1w) * 4;
      hiW[pIdx] = (1 - hwx) * (1 - hwy);
      hiW[pIdx + 1] = hwx * (1 - hwy);
      hiW[pIdx + 2] = (1 - hwx) * hwy;
      hiW[pIdx + 3] = hwx * hwy;

      const lfx = u * LO_SIZE - 0.5;
      const lx0 = Math.floor(lfx);
      const lwx = lfx - lx0;
      const lx0w = wrapOrClamp(lx0, LO_SIZE, spec.wrapU);
      const lx1w = wrapOrClamp(lx0 + 1, LO_SIZE, spec.wrapU);
      loIdx[pIdx] = offLo + (ly0w * LO_SIZE + lx0w) * 4;
      loIdx[pIdx + 1] = offLo + (ly0w * LO_SIZE + lx1w) * 4;
      loIdx[pIdx + 2] = offLo + (ly1w * LO_SIZE + lx0w) * 4;
      loIdx[pIdx + 3] = offLo + (ly1w * LO_SIZE + lx1w) * 4;
      loW[pIdx] = (1 - lwx) * (1 - lwy);
      loW[pIdx + 1] = lwx * (1 - lwy);
      loW[pIdx + 2] = (1 - lwx) * lwy;
      loW[pIdx + 3] = lwx * lwy;
    }
  }

  // Scratch vectors (zero GC in inner loop!)
  const z = new Float64Array(8);
  const h = new Float64Array(8);
  const dPre = new Float64Array(8);
  const dH = new Float64Array(8);
  const dZ = new Float64Array(8);

  const TOTAL_STEPS = NTC_CONFIG.steps;
  const BATCH_SIZE = NTC_CONFIG.batchSize;
  const beta1 = 0.9;
  const beta2 = 0.999;
  const eps = 1e-8;
  const invBatch = 1.0 / (BATCH_SIZE * CHANNELS);

  // Shuffled pixel index deck for clean uniform epoch coverage
  const deck = new Int32Array(NPIX);
  for (let i = 0; i < NPIX; i++) deck[i] = i;
  let deckPos = NPIX;

  const reshuffle = () => {
    for (let i = NPIX - 1; i > 0; i--) {
      const j = (rng() * (i + 1)) | 0;
      const tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }
    deckPos = 0;
  };

  for (let step = 1; step <= TOTAL_STEPS; step++) {
    grads.fill(0);
    const useQat = step > TOTAL_STEPS * 0.72;
    const progress = (step - 1) / TOTAL_STEPS;
    const lr = 0.032 * (0.12 + 0.88 * 0.5 * (1 + Math.cos(Math.PI * progress)));

    for (let b = 0; b < BATCH_SIZE; b++) {
      if (deckPos >= NPIX) reshuffle();
      const pix = deck[deckPos++];
      const p4 = pix * 4;

      const h0 = hiIdx[p4];
      const h1 = hiIdx[p4 + 1];
      const h2 = hiIdx[p4 + 2];
      const h3 = hiIdx[p4 + 3];
      const hw0 = hiW[p4];
      const hw1 = hiW[p4 + 1];
      const hw2 = hiW[p4 + 2];
      const hw3 = hiW[p4 + 3];

      const l0 = loIdx[p4];
      const l1 = loIdx[p4 + 1];
      const l2 = loIdx[p4 + 2];
      const l3 = loIdx[p4 + 3];
      const lw0 = loW[p4];
      const lw1 = loW[p4 + 1];
      const lw2 = loW[p4 + 2];
      const lw3 = loW[p4 + 3];

      // Bilinear sample Hi & Lo latent vectors (with QAT STE in final 28% of steps!)
      for (let c = 0; c < 4; c++) {
        let vh0 = params[h0 + c];
        let vh1 = params[h1 + c];
        let vh2 = params[h2 + c];
        let vh3 = params[h3 + c];
        let vl0 = params[l0 + c];
        let vl1 = params[l1 + c];
        let vl2 = params[l2 + c];
        let vl3 = params[l3 + c];
        if (useQat) {
          vh0 = quantizeLatent(vh0);
          vh1 = quantizeLatent(vh1);
          vh2 = quantizeLatent(vh2);
          vh3 = quantizeLatent(vh3);
          vl0 = quantizeLatent(vl0);
          vl1 = quantizeLatent(vl1);
          vl2 = quantizeLatent(vl2);
          vl3 = quantizeLatent(vl3);
        }
        z[c] = vh0 * hw0 + vh1 * hw1 + vh2 * hw2 + vh3 * hw3;
        z[4 + c] = vl0 * lw0 + vl1 * lw1 + vl2 * lw2 + vl3 * lw3;
      }

      // Layer 1: h = tanh(W1 * z + b1)
      for (let r = 0; r < 8; r++) {
        const ro = offW1 + r * 8;
        const s =
          params[offB1 + r] +
          params[ro] * z[0] +
          params[ro + 1] * z[1] +
          params[ro + 2] * z[2] +
          params[ro + 3] * z[3] +
          params[ro + 4] * z[4] +
          params[ro + 5] * z[5] +
          params[ro + 6] * z[6] +
          params[ro + 7] * z[7];
        h[r] = Math.tanh(s);
      }

      // Layer 2: pred = sigmoid(W2 * h + b2) + weighted MSE loss gradient
      const tOff = pix * CHANNELS;
      for (let r = 0; r < 8; r++) {
        const ro = offW2 + r * 8;
        const pre =
          params[offB2 + r] +
          params[ro] * h[0] +
          params[ro + 1] * h[1] +
          params[ro + 2] * h[2] +
          params[ro + 3] * h[3] +
          params[ro + 4] * h[4] +
          params[ro + 5] * h[5] +
          params[ro + 6] * h[6] +
          params[ro + 7] * h[7];
        const pred = 1.0 / (1.0 + Math.exp(-pre));
        const err = pred - target[tOff + r];
        const g = 2.0 * CHANNEL_WEIGHTS[r] * err * pred * (1.0 - pred) * invBatch;
        dPre[r] = g;
        grads[offB2 + r] += g;
        for (let c = 0; c < 8; c++) {
          grads[ro + c] += g * h[c];
        }
      }

      // Backprop through Layer 2 -> h -> tanh
      for (let c = 0; c < 8; c++) {
        let sum = 0;
        for (let r = 0; r < 8; r++) {
          sum += params[offW2 + r * 8 + c] * dPre[r];
        }
        dH[c] = sum * (1.0 - h[c] * h[c]);
        grads[offB1 + c] += dH[c];
        const ro = offW1 + c * 8;
        for (let k = 0; k < 8; k++) {
          grads[ro + k] += dH[c] * z[k];
        }
      }

      // Backprop through Layer 1 -> z -> bilinear latent grid corners
      for (let k = 0; k < 8; k++) {
        let sum = 0;
        for (let r = 0; r < 8; r++) {
          sum += params[offW1 + r * 8 + k] * dH[r];
        }
        dZ[k] = sum;
      }

      for (let c = 0; c < 4; c++) {
        const gHi = dZ[c];
        grads[h0 + c] += gHi * hw0;
        grads[h1 + c] += gHi * hw1;
        grads[h2 + c] += gHi * hw2;
        grads[h3 + c] += gHi * hw3;

        const gLo = dZ[4 + c];
        grads[l0 + c] += gLo * lw0;
        grads[l1 + c] += gLo * lw1;
        grads[l2 + c] += gLo * lw2;
        grads[l3 + c] += gLo * lw3;
      }
    }

    // Adam update (with bias correction) + latent clamp to [-1, 1]
    const bc1 = 1.0 - Math.pow(beta1, step);
    const bc2 = 1.0 - Math.pow(beta2, step);
    const stepLr = (lr * Math.sqrt(bc2)) / bc1;

    for (let i = 0; i < totalParams; i++) {
      const g = grads[i];
      if (g === 0) continue;
      const nm1 = beta1 * m1[i] + (1 - beta1) * g;
      const nm2 = beta2 * m2[i] + (1 - beta2) * g * g;
      m1[i] = nm1;
      m2[i] = nm2;
      let val = params[i] - (stepLr * nm1) / (Math.sqrt(nm2) + eps);
      if (i < offW1) {
        if (val < -1) val = -1;
        else if (val > 1) val = 1;
      }
      params[i] = val;
    }
  }

  // Quantize Hi & Lo latent grids to exact RGBA8 bytes & evaluate EXACT quantized PSNR across all 256x256 pixels!
  const hiRgba = new Uint8Array(hiLen);
  const loRgba = new Uint8Array(loLen);
  const qHi = new Float32Array(hiLen);
  const qLo = new Float32Array(loLen);

  for (let i = 0; i < hiLen; i++) {
    const b = Math.max(0, Math.min(255, Math.round((params[offHi + i] * 0.5 + 0.5) * 255)));
    hiRgba[i] = b;
    qHi[i] = (b / 255) * 2 - 1;
  }
  for (let i = 0; i < loLen; i++) {
    const b = Math.max(0, Math.min(255, Math.round((params[offLo + i] * 0.5 + 0.5) * 255)));
    loRgba[i] = b;
    qLo[i] = (b / 255) * 2 - 1;
  }

  let mseSum = 0;
  for (let pix = 0; pix < NPIX; pix++) {
    const p4 = pix * 4;
    const h0 = hiIdx[p4] - offHi;
    const h1 = hiIdx[p4 + 1] - offHi;
    const h2 = hiIdx[p4 + 2] - offHi;
    const h3 = hiIdx[p4 + 3] - offHi;
    const l0 = loIdx[p4] - offLo;
    const l1 = loIdx[p4 + 1] - offLo;
    const l2 = loIdx[p4 + 2] - offLo;
    const l3 = loIdx[p4 + 3] - offLo;

    for (let c = 0; c < 4; c++) {
      z[c] = qHi[h0 + c] * hiW[p4] + qHi[h1 + c] * hiW[p4 + 1] + qHi[h2 + c] * hiW[p4 + 2] + qHi[h3 + c] * hiW[p4 + 3];
      z[4 + c] =
        qLo[l0 + c] * loW[p4] + qLo[l1 + c] * loW[p4 + 1] + qLo[l2 + c] * loW[p4 + 2] + qLo[l3 + c] * loW[p4 + 3];
    }

    for (let r = 0; r < 8; r++) {
      const ro = offW1 + r * 8;
      let s = params[offB1 + r];
      for (let c = 0; c < 8; c++) s += params[ro + c] * z[c];
      h[r] = Math.tanh(s);
    }

    const tOff = pix * CHANNELS;
    for (let r = 0; r < 8; r++) {
      const ro = offW2 + r * 8;
      let pre = params[offB2 + r];
      for (let c = 0; c < 8; c++) pre += params[ro + c] * h[c];
      const pred = 1.0 / (1.0 + Math.exp(-pre));
      const diff = pred - target[tOff + r];
      mseSum += diff * diff;
    }
  }

  const mse = mseSum / (NPIX * CHANNELS);
  const psnrDb = 10 * Math.log10(1.0 / Math.max(mse, 1e-10));

  const round6 = (v: number) => Math.round(v * 1e6) / 1e6;
  const W1 = Array.from(params.subarray(offW1, offW1 + 64), round6);
  const b1 = Array.from(params.subarray(offB1, offB1 + 8), round6);
  const W2 = Array.from(params.subarray(offW2, offW2 + 64), round6);
  const b2 = Array.from(params.subarray(offB2, offB2 + 8), round6);

  return { W1, b1, W2, b2, hiRgba, loRgba, psnrDb };
}

// ============================================================================
// 4. MAIN ENTRYPOINT — BAKE ALL 5 ARTIST PBR TEXTURE SETS INTO `public/jlassets/neural/`
// ============================================================================

function main() {
  const t0 = Date.now();
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outJsonPath = path.join(OUT_DIR, 'ntc_weights.json');

  // Optional single-material incremental distillation (`--single <key> --input-dir <dir>`)
  if (NTC_CONFIG.singleKey) {
    const cleanKey = NTC_CONFIG.singleKey.trim();
    if (!/^[a-zA-Z0-9_-]{2,48}$/.test(cleanKey)) {
      throw new Error(`Invalid --single material key "${cleanKey}".`);
    }
    const inDir = NTC_CONFIG.inputDir;
    if (!inDir || !fs.existsSync(inDir)) {
      throw new Error(`--single requires an existing --input-dir containing albedo.png, normal.png, height.png.`);
    }
    const spec: MaterialSpec = {
      key: cleanKey,
      wrapU: true,
      wrapV: true,
      albedo: path.join(inDir, 'albedo.png'),
      normal: path.join(inDir, 'normal.png'),
      height: path.join(inDir, 'height.png'),
      roughness: fs.existsSync(path.join(inDir, 'roughness.png')) ? path.join(inDir, 'roughness.png') : undefined,
    };

    const { target, origBytes } = buildTargetTensor(spec);
    const trained = trainNtcMaterial(spec, target, 4242);
    const hiFile = `neural/${cleanKey}_hi.png`;
    const loFile = `neural/${cleanKey}_lo.png`;
    const hiBuf = encodePngRgba(HI_SIZE, HI_SIZE, trained.hiRgba);
    const loBuf = encodePngRgba(LO_SIZE, LO_SIZE, trained.loRgba);
    fs.writeFileSync(path.join(ASSETS_DIR, hiFile), hiBuf);
    fs.writeFileSync(path.join(ASSETS_DIR, loFile), loBuf);

    const compressedBytes = hiBuf.length + loBuf.length + 144 * 4;
    const ratio = origBytes / Math.max(compressedBytes, 1);

    const existingManifest = fs.existsSync(outJsonPath)
      ? (JSON.parse(fs.readFileSync(outJsonPath, 'utf8')) as {
          schemaVersion?: number;
          architecture?: string;
          channels?: string[];
          materials?: Record<string, { psnrDb?: number; origBytes?: number; compressedBytes?: number }>;
        })
      : {};
    const mergedMaterials: Record<string, { psnrDb?: number; origBytes?: number; compressedBytes?: number; [k: string]: unknown }> = {
      ...(existingManifest.materials ?? {}),
      [cleanKey]: {
        W1: trained.W1,
        b1: trained.b1,
        W2: trained.W2,
        b2: trained.b2,
        hiFile,
        loFile,
        hiSize: HI_SIZE,
        loSize: LO_SIZE,
        wrapU: true,
        wrapV: true,
        psnrDb: Math.round(trained.psnrDb * 100) / 100,
        origBytes,
        compressedBytes,
        compressionRatio: Math.round(ratio * 100) / 100,
      },
    };

    const entries = Object.values(mergedMaterials);
    const totalOrigBytes = entries.reduce((acc, m) => acc + (m.origBytes ?? 0), 0);
    const totalCompressedBytes = entries.reduce((acc, m) => acc + (m.compressedBytes ?? 0), 0);
    const meanPsnrDb =
      Math.round((entries.reduce((acc, m) => acc + (m.psnrDb ?? 0), 0) / Math.max(entries.length, 1)) * 100) / 100;
    const totalCompressionRatio =
      Math.round((totalOrigBytes / Math.max(totalCompressedBytes, 1)) * 100) / 100;

    const mergedManifest = {
      schemaVersion: existingManifest.schemaVersion ?? 1,
      architecture:
        existingManifest.architecture ?? `2-level-latent-${HI_SIZE}x${LO_SIZE}-mlp-8x8x8-tanh-sigmoid`,
      channels: existingManifest.channels ?? [
        'albedoR',
        'albedoG',
        'albedoB',
        'normalX',
        'normalY',
        'height',
        'roughness',
        'cavityAO',
      ],
      meanPsnrDb,
      totalOrigBytes,
      totalCompressedBytes,
      totalCompressionRatio,
      materials: mergedMaterials,
    };

    const tmpOut = `${outJsonPath}.tmp`;
    fs.writeFileSync(tmpOut, JSON.stringify(mergedManifest, null, 2));
    fs.renameSync(tmpOut, outJsonPath);

    console.log(
      JSON.stringify({
        ok: true,
        materialKey: cleanKey,
        hiFile,
        loFile,
        psnrDb: Math.round(trained.psnrDb * 100) / 100,
        compressedKb: Number((compressedBytes / 1024).toFixed(1)),
        compressionRatio: Math.round(ratio * 100) / 100,
        elapsedSec: Number(((Date.now() - t0) / 1000).toFixed(2)),
      }),
    );
    return;
  }

  const materials: Record<string, unknown> = {};
  let totalOrigBytes = 0;
  let totalCompressedBytes = 0;
  let psnrAccum = 0;

  console.log(
    `=== Pure-Node NTC Baker [${NTC_CONFIG.projectId}] (${HI_SIZE}x${HI_SIZE} Hi + ${LO_SIZE}x${LO_SIZE} Lo | train=${TRAIN_RES}px | steps=${NTC_CONFIG.steps}) ===`,
  );

  for (let i = 0; i < MATERIAL_SPECS.length; i++) {
    const spec = MATERIAL_SPECS[i];
    const mt0 = Date.now();
    const { target, origBytes } = buildTargetTensor(spec);
    const trained = trainNtcMaterial(spec, target, 1337 + i * 97);

    const hiFile = `neural/${spec.key}_hi.png`;
    const loFile = `neural/${spec.key}_lo.png`;
    const hiBuf = encodePngRgba(HI_SIZE, HI_SIZE, trained.hiRgba);
    const loBuf = encodePngRgba(LO_SIZE, LO_SIZE, trained.loRgba);
    fs.writeFileSync(path.join(ASSETS_DIR, hiFile), hiBuf);
    fs.writeFileSync(path.join(ASSETS_DIR, loFile), loBuf);

    const mlpBytes = 144 * 4;
    const compressedBytes = hiBuf.length + loBuf.length + mlpBytes;
    const ratio = origBytes / Math.max(compressedBytes, 1);

    totalOrigBytes += origBytes;
    totalCompressedBytes += compressedBytes;
    psnrAccum += trained.psnrDb;

    materials[spec.key] = {
      W1: trained.W1,
      b1: trained.b1,
      W2: trained.W2,
      b2: trained.b2,
      hiFile,
      loFile,
      hiSize: HI_SIZE,
      loSize: LO_SIZE,
      wrapU: spec.wrapU,
      wrapV: spec.wrapV,
      psnrDb: Math.round(trained.psnrDb * 100) / 100,
      origBytes,
      compressedBytes,
      compressionRatio: Math.round(ratio * 100) / 100,
    };

    const elapsed = ((Date.now() - mt0) / 1000).toFixed(2);
    console.log(
      `  [${spec.key.padEnd(14)}] PSNR=${trained.psnrDb.toFixed(2)} dB | ` +
        `${(origBytes / (1024 * 1024)).toFixed(2)} MB -> ${(compressedBytes / 1024).toFixed(1)} KB ` +
        `(${ratio.toFixed(1)}x) | ${elapsed}s`,
    );
  }

  const meanPsnrDb = Math.round((psnrAccum / MATERIAL_SPECS.length) * 100) / 100;
  const totalCompressionRatio = Math.round((totalOrigBytes / Math.max(totalCompressedBytes, 1)) * 100) / 100;

  const manifest = {
    schemaVersion: 1,
    architecture: `2-level-latent-${HI_SIZE}x${LO_SIZE}-mlp-8x8x8-tanh-sigmoid`,
    channels: [
      'albedoR',
      'albedoG',
      'albedoB',
      'normalX',
      'normalY',
      'height',
      'roughness',
      'cavityAO',
    ],
    meanPsnrDb,
    totalOrigBytes,
    totalCompressedBytes,
    totalCompressionRatio,
    materials,
  };

  fs.writeFileSync(outJsonPath, JSON.stringify(manifest, null, 2));

  const totalSec = ((Date.now() - t0) / 1000).toFixed(2);
  console.log(
    `\n[DONE in ${totalSec}s] Mean PSNR=${meanPsnrDb.toFixed(2)} dB | ` +
      `Total: ${(totalOrigBytes / (1024 * 1024)).toFixed(2)} MB -> ${(totalCompressedBytes / 1024).toFixed(1)} KB ` +
      `(${totalCompressionRatio.toFixed(1)}x) -> ${path.relative(ROOT_DIR, outJsonPath)}`,
  );
}

main();
