import * as THREE from 'three/webgpu';
import {
  texture,
  float,
  vec2,
  vec3,
  vec4,
  dot,
  tanh,
  exp,
  sqrt,
  max,
  abs,
  pow,
  mix,
  clamp,
  normalize,
} from 'three/tsl';
import type { FloatNode, Vec2Node, Vec3Node, Vec4Node } from './mlpNodes';

export type NtcMaterialKey =
  | 'wallConcrete'
  | 'walkwayFissure'
  | 'throneStone'
  | 'floorGrit'
  | 'charcoal';

export interface NtcOutputHead {
  /** Row-major 8x8 output weight matrix (64 floats). */
  readonly W2: readonly number[];
  /** 8-element output bias vector. */
  readonly b2: readonly number[];
}

export interface NtcMaterialWeights extends NtcOutputHead {
  /** Row-major 8x8 hidden weight matrix (64 floats). */
  readonly W1: readonly number[];
  /** 8-element hidden bias vector. */
  readonly b1: readonly number[];
  readonly hiFile: string;
  readonly loFile: string;
  readonly hiSize: number;
  readonly loSize: number;
  readonly wrapU: boolean;
  readonly wrapV: boolean;
  readonly psnrDb: number;
  readonly origBytes: number;
  readonly compressedBytes: number;
  readonly compressionRatio: number;
}

export interface NtcWeightsManifest {
  readonly schemaVersion: number;
  readonly architecture: string;
  readonly channels: readonly string[];
  readonly meanPsnrDb: number;
  readonly totalOrigBytes: number;
  readonly totalCompressedBytes: number;
  readonly totalCompressionRatio: number;
  readonly materials: Record<NtcMaterialKey, NtcMaterialWeights>;
}

export interface NtcLoadedMaterial {
  readonly key: NtcMaterialKey;
  readonly hiTex: THREE.Texture;
  readonly loTex: THREE.Texture;
  readonly weights: NtcMaterialWeights;
}

export interface NtcBundle {
  readonly manifest: NtcWeightsManifest;
  readonly materials: Record<NtcMaterialKey, NtcLoadedMaterial>;
  readonly totalCompressedKb: number;
}

export interface DecodedNtcPbr {
  albedo: Vec3Node;
  normal: Vec3Node;
  height: FloatNode;
  roughness: FloatNode;
  cavityAO: FloatNode;
}

export interface DecodedNtcPbrCPU {
  albedo: [number, number, number];
  normal: [number, number, number];
  height: number;
  roughness: number;
  cavityAO: number;
}

export interface NtcMorphOptions {
  /** Optional target `(W2, b2)` head for Shot 07 Eclipse void morphing. */
  eclipseTarget?: NtcOutputHead;
  /** `uEclipseMix` uniform `[0..1]`. */
  eclipseUniform?: FloatNode;
  /** Optional target `(W2, b2)` head for `[F] White Liminal Room` morphing. */
  whiteTarget?: NtcOutputHead;
  /** `uWhiteLiminal` uniform `[0..1]`. */
  whiteUniform?: FloatNode;
  /** When true, gates Shot 07 Eclipse weight-morphing by decoded stone crevices (`1 - height`). */
  creviceGated?: boolean;
}

/**
 * Total scalar MLP parameters per trained NTC material:
 * `W1(64) + b1(8) + W2(64) + b2(8) = 144` floats (576 bytes).
 */
export const NTC_MLP_PARAMS_PER_MATERIAL = 144;

/**
 * Live Weight-Space Morph Target #1 — Painting 2 Oxidized Moss-Green Eclipse Void `(W2, b2)`.
 * Interpolating `(W2, b2) -> NTC_ECLIPSE_VOID_WEIGHTS` shifts decoded surface channels into
 * pitch-obsidian cavities with muted oxidized moss-green stipple while keeping cracks sharp.
 */
export const NTC_ECLIPSE_VOID_WEIGHTS: NtcOutputHead = {
  W2: [
    // Row 0: albedoR -> deep pitch obsidian
     0.18, -0.14,  0.10, -0.08,  0.12, -0.10,  0.08, -0.06,
    // Row 1: albedoG -> subtle oxidized moss-green lift in crevices
     0.32,  0.22, -0.16,  0.18,  0.24, -0.14,  0.16,  0.12,
    // Row 2: albedoB -> deep ink void
     0.14, -0.12,  0.08, -0.06,  0.10, -0.08,  0.06, -0.05,
    // Row 3: normalX -> keep crisp micro-relief response
     0.55, -0.35,  0.42, -0.28,  0.30,  0.24, -0.22,  0.18,
    // Row 4: normalY -> keep crisp micro-relief response
    -0.38,  0.52, -0.26,  0.44, -0.24,  0.32,  0.20, -0.25,
    // Row 5: height -> deepen fracture contrast
     0.48,  0.34, -0.42,  0.36,  0.40, -0.30,  0.26, -0.22,
    // Row 6: roughness -> matte obsidian chalk & damp seams
    -0.25,  0.38,  0.28, -0.20,  0.34,  0.22, -0.18,  0.16,
    // Row 7: cavityAO -> strong chiaroscuro crevice occlusion
     0.42,  0.30, -0.26,  0.28,  0.35, -0.22,  0.24, -0.18,
  ],
  b2: [-3.15, -1.65, -3.25, 0.0, 0.0, -0.45, 0.72, -0.65],
};

/**
 * Live Weight-Space Morph Target #2 — `[F] White Liminal Room` `(W2, b2)`.
 * Bleaches flat concrete planes bright sterile white while keeping real decoded fractures dark.
 */
export const NTC_WHITE_LIMINAL_WEIGHTS: NtcOutputHead = {
  W2: [
    // Rows 0..2: albedoRGB -> bright chalk-white concrete
     0.32,  0.24, -0.18,  0.20,  0.28, -0.14,  0.18, -0.12,
     0.32,  0.24, -0.18,  0.20,  0.28, -0.14,  0.18, -0.12,
     0.34,  0.25, -0.17,  0.21,  0.29, -0.13,  0.19, -0.11,
    // Rows 3..5: normalXY & height preserved
     0.58, -0.34,  0.40, -0.26,  0.32,  0.22, -0.20,  0.18,
    -0.36,  0.54, -0.24,  0.42, -0.22,  0.30,  0.22, -0.24,
     0.52,  0.36, -0.38,  0.34,  0.42, -0.28,  0.28, -0.20,
    // Row 6: roughness -> chalky matte brutalist white
    -0.18,  0.26,  0.20, -0.14,  0.24,  0.16, -0.12,  0.12,
    // Row 7: cavityAO -> preserve hairline dark concrete cracks
     0.55,  0.38, -0.32,  0.34,  0.44, -0.26,  0.30, -0.22,
  ],
  b2: [1.65, 1.70, 1.78, 0.0, 0.0, 0.15, 1.35, 0.45],
};

/** Portable TSL sigmoid `1 / (1 + exp(-x))` for `vec4` (100% WGSL + GLSL safe). */
function sigmoidVec4(v: Vec4Node) {
  return vec4(1.0).div(vec4(1.0).add(exp(v.negate())));
}

/**
 * Exact portable `8 -> 8` affine transform split cleanly into two `vec4` halves `(inA, inB)`
 * evaluated via `dot(vec4(...), ...)` blocks (zero WGSL/GLSL matrix overload quirks!).
 */
function evalLinear8x8TSL(
  inA: Vec4Node,
  inB: Vec4Node,
  W: readonly number[],
  b: readonly number[],
): { lo: Vec4Node; hi: Vec4Node } {
  const row = (r: number) => {
    const o = r * 8;
    const dA = dot(vec4(W[o], W[o + 1], W[o + 2], W[o + 3]), inA);
    const dB = dot(vec4(W[o + 4], W[o + 5], W[o + 6], W[o + 7]), inB);
    return dA.add(dB).add(float(b[r]));
  };
  return {
    lo: vec4(row(0), row(1), row(2), row(3)),
    hi: vec4(row(4), row(5), row(6), row(7)),
  };
}

/**
 * Evaluate the 8 -> 8 -> 8 NTC decoder directly from already-sampled latent vectors
 * `zHi, zLo in [-1, 1]^4`, with optional crevice-gated `(W2, b2)` live weight-morphing!
 */
export function decodeNtcLatentsTSL(
  zHi: Vec4Node,
  zLo: Vec4Node,
  weights: NtcMaterialWeights,
  morph?: NtcMorphOptions,
): DecodedNtcPbr {
  // Hidden layer: h = tanh(W1 @ [zHi, zLo] + b1)
  const hLin = evalLinear8x8TSL(zHi, zLo, weights.W1, weights.b1);
  const hA = tanh(hLin.lo);
  const hB = tanh(hLin.hi);

  // Base output pre-activation: pre = W2 @ h + b2
  const baseLin = evalLinear8x8TSL(hA, hB, weights.W2, weights.b2);
  let outLo = baseLin.lo;
  let outHi = baseLin.hi;

  // Live `(W2, b2)` weight-space morphing for Shot 07 Eclipse dissolution (crevice-first!)
  if (morph?.eclipseTarget && morph.eclipseUniform) {
    const baseHeight = float(1.0).div(float(1.0).add(exp(baseLin.hi.y.negate())));
    const m = morph.creviceGated
      ? clamp(morph.eclipseUniform.mul(1.48).sub(baseHeight.mul(0.54)), 0.0, 1.0).mul(morph.eclipseUniform)
      : morph.eclipseUniform;
    const eclLin = evalLinear8x8TSL(hA, hB, morph.eclipseTarget.W2, morph.eclipseTarget.b2);
    outLo = mix(outLo, eclLin.lo, m);
    outHi = mix(outHi, eclLin.hi, m);
  }

  // Live `(W2, b2)` weight-space morphing for `[F] White Liminal Room`
  if (morph?.whiteTarget && morph.whiteUniform) {
    const whtLin = evalLinear8x8TSL(hA, hB, morph.whiteTarget.W2, morph.whiteTarget.b2);
    outLo = mix(outLo, whtLin.lo, morph.whiteUniform);
    outHi = mix(outHi, whtLin.hi, morph.whiteUniform);
  }

  const yA = sigmoidVec4(outLo); // [albedoR, albedoG, albedoB, normalX_01]
  const yB = sigmoidVec4(outHi); // [normalY_01, height, roughness, cavityAO]

  const albedo = vec3(yA.x, yA.y, yA.z);
  const nx = yA.w.mul(2.0).sub(1.0);
  const ny = yB.x.mul(2.0).sub(1.0);
  const nz = sqrt(max(float(1.0).sub(nx.mul(nx)).sub(ny.mul(ny)), 0.01));
  const normal = normalize(vec3(nx, ny, nz));

  return {
    albedo,
    normal,
    height: yB.y,
    roughness: yB.z,
    cavityAO: yB.w,
  };
}

/**
 * Runtime Three.js TSL WebGPU NTC Decoder (`decodeNtcPbr`):
 * Samples the 2-level periodic latent pyramid (`latHiTex 128x128` + `latLoTex 32x32`) at `uvNode`,
 * unpacks `[0, 1] -> [-1, 1]`, and runs the exact `8 -> 8 -> 8` MLP decoder to reconstruct
 * `[albedo.rgb, normal.xyz, height, roughness, cavityAO]` per pixel!
 */
export function decodeNtcPbr(
  latHiTex: THREE.Texture,
  latLoTex: THREE.Texture,
  uvNode: Vec2Node,
  weights: NtcMaterialWeights,
  morph?: NtcMorphOptions,
): DecodedNtcPbr {
  const zHi = texture(latHiTex, uvNode).mul(2.0).sub(1.0);
  const zLo = texture(latLoTex, uvNode).mul(2.0).sub(1.0);
  return decodeNtcLatentsTSL(zHi, zLo, weights, morph);
}

/**
 * Zero-Swim Triplanar NTC Decoder:
 * Projects world-space (`positionWorld`) for static architecture or bind-pose (`restPosition`)
 * for skinned ANNY characters onto 3 orthogonal planes, blends the 2-level latent vectors in
 * latent space, and runs the `8 -> 8 -> 8` MLP ONCE per pixel for crisp, high-FPS WebGPU decoding!
 */
export function decodeTriplanarNtcPbr(
  ntcMat: NtcLoadedMaterial,
  posNode: Vec3Node,
  normNode: Vec3Node,
  uvScale: number,
  uvWarpOffset?: Vec3Node,
  morph?: NtcMorphOptions,
): DecodedNtcPbr {
  const bw = pow(abs(normNode), vec3(4.0));
  const blend = bw.div(bw.x.add(bw.y).add(bw.z).add(0.0001));

  const p = uvWarpOffset ? posNode.mul(float(uvScale)).add(uvWarpOffset) : posNode.mul(float(uvScale));
  const uvX = vec2(p.z, p.y);
  const uvY = vec2(p.x, p.z);
  const uvZ = vec2(p.x, p.y);

  const zHi = texture(ntcMat.hiTex, uvX)
    .mul(blend.x)
    .add(texture(ntcMat.hiTex, uvY).mul(blend.y))
    .add(texture(ntcMat.hiTex, uvZ).mul(blend.z))
    .mul(2.0)
    .sub(1.0);

  const zLo = texture(ntcMat.loTex, uvX)
    .mul(blend.x)
    .add(texture(ntcMat.loTex, uvY).mul(blend.y))
    .add(texture(ntcMat.loTex, uvZ).mul(blend.z))
    .mul(2.0)
    .sub(1.0);

  return decodeNtcLatentsTSL(zHi, zLo, ntcMat.weights, morph);
}

/** Validate a fetched `ntc_weights.json` manifest strictly before activating NTC mode. */
export function validateNtcManifest(raw: unknown): raw is NtcWeightsManifest {
  if (!raw || typeof raw !== 'object') return false;
  const m = raw as Record<string, unknown>;
  if (m.schemaVersion !== 1 || !m.materials || typeof m.materials !== 'object') return false;
  const mats = m.materials as Record<string, unknown>;
  const required: NtcMaterialKey[] = [
    'wallConcrete',
    'walkwayFissure',
    'throneStone',
    'floorGrit',
    'charcoal',
  ];
  for (const k of required) {
    const entry = mats[k] as Record<string, unknown> | undefined;
    if (!entry) return false;
    if (!Array.isArray(entry.W1) || entry.W1.length !== 64) return false;
    if (!Array.isArray(entry.b1) || entry.b1.length !== 8) return false;
    if (!Array.isArray(entry.W2) || entry.W2.length !== 64) return false;
    if (!Array.isArray(entry.b2) || entry.b2.length !== 8) return false;
    if (typeof entry.hiFile !== 'string' || typeof entry.loFile !== 'string') return false;
  }
  return true;
}

/**
 * Pure CPU reference twin of `decodeNtcPbr` for deterministic `node:test` verification
 * (checks exact `8 -> 8 -> 8` math, analytical `normalZ`, and live `(W2, b2)` morphing!).
 */
export function decodeNtcPbrCPU(
  latHi01: readonly [number, number, number, number],
  latLo01: readonly [number, number, number, number],
  weights: Pick<NtcMaterialWeights, 'W1' | 'b1' | 'W2' | 'b2'>,
  options?: {
    eclipseTarget?: NtcOutputHead;
    eclipseMix?: number;
    whiteTarget?: NtcOutputHead;
    whiteMix?: number;
    creviceGated?: boolean;
  },
): DecodedNtcPbrCPU {
  const z = [
    latHi01[0] * 2 - 1,
    latHi01[1] * 2 - 1,
    latHi01[2] * 2 - 1,
    latHi01[3] * 2 - 1,
    latLo01[0] * 2 - 1,
    latLo01[1] * 2 - 1,
    latLo01[2] * 2 - 1,
    latLo01[3] * 2 - 1,
  ];

  const evalLin8 = (x: number[], W: readonly number[], b: readonly number[]) => {
    const out = new Array<number>(8);
    for (let r = 0; r < 8; r++) {
      let s = b[r];
      const o = r * 8;
      for (let c = 0; c < 8; c++) s += W[o + c] * x[c];
      out[r] = s;
    }
    return out;
  };
  const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));

  const h = evalLin8(z, weights.W1, weights.b1).map(Math.tanh);
  let pre = evalLin8(h, weights.W2, weights.b2);

  if (options?.eclipseTarget && (options.eclipseMix ?? 0) > 0) {
    const em = options.eclipseMix ?? 0;
    const baseHeight = sigmoid(pre[5]);
    const m = options.creviceGated
      ? Math.max(0, Math.min(1, em * 1.48 - baseHeight * 0.54)) * em
      : em;
    const ecl = evalLin8(h, options.eclipseTarget.W2, options.eclipseTarget.b2);
    pre = pre.map((v, i) => v * (1 - m) + ecl[i] * m);
  }

  if (options?.whiteTarget && (options.whiteMix ?? 0) > 0) {
    const wm = options.whiteMix ?? 0;
    const wht = evalLin8(h, options.whiteTarget.W2, options.whiteTarget.b2);
    pre = pre.map((v, i) => v * (1 - wm) + wht[i] * wm);
  }

  const y = pre.map(sigmoid);
  const nx = y[3] * 2 - 1;
  const ny = y[4] * 2 - 1;
  const nz = Math.sqrt(Math.max(1 - nx * nx - ny * ny, 0.01));
  const invLen = 1 / Math.hypot(nx, ny, nz);

  return {
    albedo: [y[0], y[1], y[2]],
    normal: [nx * invLen, ny * invLen, nz * invLen],
    height: y[5],
    roughness: y[6],
    cavityAO: y[7],
  };
}
