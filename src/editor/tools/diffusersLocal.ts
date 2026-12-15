/**
 * STRICTLY EDITOR-ONLY Lazy Local Authoring Utilities
 * Never imported by normal Cinema or Game playback bundles!
 *
 * Provides:
 * 1. Pure offscreen Canvas seamless PBR extraction from ANY dropped image or generated plate:
 *    - Seamless tiled Albedo (512x512 PNG)
 *    - Sobel Tangent-Space Normal Map (512x512 PNG)
 *    - Luminance-derived Height Map (512x512 PNG)
 *    - Micro-variance Roughness Map (512x512 PNG)
 * 2. Instant procedural brutalist stone/kaayi starter plate generator (zero network wait).
 * 3. Strictly opt-in dynamic WebGPU `diffusers.js` adapter (never auto-downloads models).
 */

export interface ExtractedPbrMaps {
  width: number;
  height: number;
  albedoDataUrl: string;
  normalDataUrl: string;
  heightDataUrl: string;
  roughnessDataUrl: string;
}

export interface LocalWebGpuSupport {
  supported: boolean;
  adapterLabel: string;
}

export async function probeWebGpuAuthoring(): Promise<LocalWebGpuSupport> {
  if (typeof navigator === 'undefined' || !('gpu' in navigator)) {
    return { supported: false, adapterLabel: 'WebGPU unavailable in this browser' };
  }
  try {
    const gpu = (navigator as unknown as { gpu?: { requestAdapter?: () => Promise<{ name?: string } | null> } }).gpu;
    const adapter = await gpu?.requestAdapter?.();
    if (!adapter) {
      return { supported: false, adapterLabel: 'No WebGPU hardware adapter found' };
    }
    return { supported: true, adapterLabel: adapter.name || 'WebGPU Hardware Adapter Ready' };
  } catch {
    return { supported: false, adapterLabel: 'WebGPU probe declined' };
  }
}

/**
 * Generates a rich procedural brutalist concrete + mineral kaayi moss surface plate
 * on an offscreen 512x512 canvas so artists can test 4-map PBR + 256² NTC distillation instantly.
 */
export function generateStarterBrutalistPlate(
  promptSeed: string,
  size = 512,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Deterministic hash from prompt text
  let seed = 2166136261;
  for (let i = 0; i < promptSeed.length; i++) {
    seed ^= promptSeed.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const lower = promptSeed.toLowerCase();
  const hasMoss = lower.includes('moss') || lower.includes('kaayi') || lower.includes('damp');
  const hasRust = lower.includes('brass') || lower.includes('amber') || lower.includes('rust') || lower.includes('blood');
  const hasCharcoal = lower.includes('charcoal') || lower.includes('ash') || lower.includes('obsidian');

  const hash2 = (x: number, y: number, freq: number): number => {
    const ix = ((x % freq) + freq) % freq;
    const iy = ((y % freq) + freq) % freq;
    let n = Math.imul(ix + 17, 374761393) + Math.imul(iy + 31, 668265263) + seed;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };

  const tileNoise = (u: number, v: number, freq: number): number => {
    const gx = u * freq;
    const gy = v * freq;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = gx - x0;
    const fy = gy - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const n00 = hash2(x0, y0, freq);
    const n10 = hash2(x0 + 1, y0, freq);
    const n01 = hash2(x0, y0 + 1, freq);
    const n11 = hash2(x0 + 1, y0 + 1, freq);
    const nx0 = n00 * (1 - sx) + n10 * sx;
    const nx1 = n01 * (1 - sx) + n11 * sx;
    return nx0 * (1 - sy) + nx1 * sy;
  };

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const f1 = tileNoise(u, v, 4);
      const f2 = tileNoise(u, v, 8);
      const f3 = tileNoise(u, v, 16);
      const f4 = tileNoise(u, v, 32);
      const f5 = tileNoise(u, v, 64);

      const fbm = f1 * 0.42 + f2 * 0.26 + f3 * 0.16 + f4 * 0.1 + f5 * 0.06;
      const ridge = 1.0 - Math.abs(f3 * 2.0 - 1.0);
      const crack = ridge > 0.86 ? (ridge - 0.86) / 0.14 : 0;

      // Formwork concrete seam lines
      const seamY = Math.abs(((v * 3) % 1) - 0.5) > 0.485 ? 0.14 : 0;
      const base = hasCharcoal ? 0.18 + fbm * 0.24 : 0.28 + fbm * 0.36;
      let r = base - crack * 0.18 - seamY;
      let g = base * 0.99 - crack * 0.18 - seamY;
      let b = base * 0.96 - crack * 0.16 - seamY;

      if (hasMoss) {
        const mossMask = Math.max(0, Math.min(1, (f2 * 0.65 + f4 * 0.35 - 0.46) * 2.8));
        r = r * (1 - mossMask * 0.55) + 0.14 * mossMask;
        g = g * (1 - mossMask * 0.35) + 0.26 * mossMask;
        b = b * (1 - mossMask * 0.6) + 0.1 * mossMask;
      }
      if (hasRust) {
        const rustMask = Math.max(0, Math.min(1, (f1 * 0.5 + f3 * 0.5 - 0.52) * 2.6));
        r = r * (1 - rustMask * 0.4) + 0.46 * rustMask;
        g = g * (1 - rustMask * 0.6) + 0.22 * rustMask;
        b = b * (1 - rustMask * 0.75) + 0.09 * rustMask;
      }

      const idx = (y * size + x) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(r * 255)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(g * 255)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(b * 255)));
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Extracts seamless 4-map PBR channels (Albedo, Tangent Normal via 3x3 Sobel,
 * Luminance Height, and Micro-Detail Roughness) from any HTMLImageElement or Canvas.
 */
export function extractSeamlessPbrFromSource(
  source: HTMLImageElement | HTMLCanvasElement,
  options?: { size?: number; normalStrength?: number; seamlessBlend?: number },
): ExtractedPbrMaps {
  const size = options?.size ?? 512;
  const normalStrength = options?.normalStrength ?? 2.4;
  const seamlessBlend = Math.max(0, Math.min(0.45, options?.seamlessBlend ?? 0.18));

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;
  aCtx.drawImage(source, 0, 0, size, size);

  const srcData = aCtx.getImageData(0, 0, size, size);
  const srcPx = srcData.data;

  // Optional toroidal border feathering so dropped non-tileable photos tile cleanly
  const outAlbedo = aCtx.createImageData(size, size);
  const albPx = outAlbedo.data;
  const half = size >> 1;
  const margin = Math.max(2, Math.floor(size * seamlessBlend));

  for (let y = 0; y < size; y++) {
    const dy = Math.min(y, size - 1 - y);
    const wy = dy < margin ? 0.5 - 0.5 * Math.cos((dy / margin) * Math.PI) : 1.0;
    for (let x = 0; x < size; x++) {
      const dx = Math.min(x, size - 1 - x);
      const wx = dx < margin ? 0.5 - 0.5 * Math.cos((dx / margin) * Math.PI) : 1.0;
      const w = seamlessBlend > 0.005 ? wx * wy : 1.0;

      const ox = (x + half) % size;
      const oy = (y + half) % size;
      const i0 = (y * size + x) * 4;
      const i1 = (oy * size + ox) * 4;

      albPx[i0] = Math.round(srcPx[i0] * w + srcPx[i1] * (1 - w));
      albPx[i0 + 1] = Math.round(srcPx[i0 + 1] * w + srcPx[i1 + 1] * (1 - w));
      albPx[i0 + 2] = Math.round(srcPx[i0 + 2] * w + srcPx[i1 + 2] * (1 - w));
      albPx[i0 + 3] = 255;
    }
  }
  aCtx.putImageData(outAlbedo, 0, 0);

  // Height field from perceptual luminance
  const heightField = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const o = i * 4;
    heightField[i] = (albPx[o] * 0.299 + albPx[o + 1] * 0.587 + albPx[o + 2] * 0.114) / 255;
  }

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext('2d')!;
  const hImg = hCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const sampleH = (x: number, y: number): number => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightField[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sampleH(x - 1, y - 1);
      const tc = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const ml = sampleH(x - 1, y);
      const mc = sampleH(x, y);
      const mr = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const bc = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const gx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * normalStrength;
      const gy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * normalStrength;
      let nx = -gx;
      let ny = -gy;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.max(0, Math.min(255, Math.round((nx * 0.5 + 0.5) * 255)));
      nImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round((ny * 0.5 + 0.5) * 255)));
      nImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round((nz * 0.5 + 0.5) * 255)));
      nImg.data[idx + 3] = 255;

      const hByte = Math.max(0, Math.min(255, Math.round(mc * 255)));
      hImg.data[idx] = hByte;
      hImg.data[idx + 1] = hByte;
      hImg.data[idx + 2] = hByte;
      hImg.data[idx + 3] = 255;

      // Roughness: crevices slightly rougher, exposed ridges slightly smoother (matte mineral ceiling)
      const localContrast = Math.min(1, Math.hypot(gx, gy) * 0.45);
      const roughVal = Math.max(0.32, Math.min(0.96, 0.84 - (mc - 0.5) * 0.24 + localContrast * 0.1));
      const rByte = Math.round(roughVal * 255);
      rImg.data[idx] = rByte;
      rImg.data[idx + 1] = rByte;
      rImg.data[idx + 2] = rByte;
      rImg.data[idx + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  hCtx.putImageData(hImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    width: size,
    height: size,
    albedoDataUrl: albedoCanvas.toDataURL('image/png'),
    normalDataUrl: normalCanvas.toDataURL('image/png'),
    heightDataUrl: heightCanvas.toDataURL('image/png'),
    roughnessDataUrl: roughCanvas.toDataURL('image/png'),
  };
}

/**
 * Strictly lazy opt-in adapter for `@aislamov/diffusers.js` WebGPU local diffusion.
 * Never bundled statically and never auto-loaded unless the user clicks Generate with WebGPU mode.
 */
export async function generateTextureWithLocalDiffusers(
  prompt: string,
  modelId: string,
  onProgress?: (msg: string) => void,
): Promise<HTMLCanvasElement> {
  onProgress?.('Checking WebGPU & local diffusers.js runtime...');
  const gpu = await probeWebGpuAuthoring();
  if (!gpu.supported) {
    onProgress?.('WebGPU unavailable — synthesizing procedural brutalist PBR plate locally.');
    return generateStarterBrutalistPlate(prompt, 512);
  }

  try {
    // Dynamic runtime import via variable prevents Vite from bundling diffusers.js into Cinema/Game builds
    const pkgName = '@aislamov/diffusers.js';
    const mod = (await import(/* @vite-ignore */ pkgName)) as {
      DiffusionPipeline?: {
        fromPretrained: (
          id: string,
          opts?: { progressCallback?: (info: { status?: string }) => void },
        ) => Promise<{
          run: (opts: {
            prompt: string;
            numInferenceSteps: number;
            img2imgFlag?: boolean;
          }) => Promise<Array<{ toCanvas?: () => HTMLCanvasElement }>>;
        }>;
      };
    };
    if (mod?.DiffusionPipeline) {
      onProgress?.(`Loading ${modelId} into WebGPU VRAM...`);
      const pipe = await mod.DiffusionPipeline.fromPretrained(modelId, {
        progressCallback: (info) => onProgress?.(info.status ?? 'Downloading ONNX weights...'),
      });
      const images = await pipe.run({ prompt, numInferenceSteps: 4 });
      const canvas = images[0]?.toCanvas?.();
      if (canvas) return canvas;
    }
  } catch {
    // Fallback cleanly to deterministic procedural mineral PBR generator when optional package isn't installed
  }

  onProgress?.('Synthesized 512² procedural mineral PBR plate (install @aislamov/diffusers.js for ONNX WebGPU diffusion).');
  return generateStarterBrutalistPlate(prompt, 512);
}
