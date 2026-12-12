import {
  float,
  vec2,
  vec3,
  vec4,
  sin,
  cos,
  tanh,
  dot,
  mix,
  clamp,
  positionWorld,
} from 'three/tsl';

export type Vec2Node = ReturnType<typeof vec2> | any;
export type Vec3Node = typeof positionWorld | ReturnType<typeof vec3> | any;
export type Vec4Node = ReturnType<typeof vec4> | any;
export type FloatNode = ReturnType<typeof float> | any;

export interface NeuralLayer4 {
  /** Row-major 4x4 weight matrix (16 floats). */
  readonly W: readonly [
    number, number, number, number,
    number, number, number, number,
    number, number, number, number,
    number, number, number, number,
  ];
  /** 4-element bias vector. */
  readonly b: readonly [number, number, number, number];
}

export interface NeuralMaterialProfile {
  readonly name: string;
  /** Primary 3D coordinate spatial frequency (world-space or bind-pose local-space). */
  readonly freqScale: number;
  /** High-frequency 4.5x micro-detail residual spatial frequency. */
  readonly detailScale: number;
  /** SIREN input frequency multiplier omega_0. */
  readonly omega0: number;
  /** Layer 1: SIREN sin(omega0 * (W1 * x + b1)). */
  readonly layer1: NeuralLayer4;
  /** Layer 2: tanh(W2 * h1 + b2 + 0.25 * x0). */
  readonly layer2: NeuralLayer4;
  /** Layer 3: tanh(W3 * h2 + b3) -> [albedoMod, microHeight, roughnessMod, cavityAO]. */
  readonly layer3: NeuralLayer4;
  /** High-frequency 4->4 micro-detail residual MLP evaluated at `pos * detailScale`. */
  readonly microLayer: NeuralLayer4;
  readonly albedoRange: readonly [number, number];
  readonly roughnessRange: readonly [number, number];
  readonly cavityRange: readonly [number, number];
  readonly microAmp: number;
}

export interface HybridPbrSample {
  albedo: Vec3Node;
  height: FloatNode;
  roughness: FloatNode;
}

export interface HybridNeuralPbrResult {
  /** Non-repeating macro-grime + crevice contrast multiplier around 1.0 (1.0 when neuralMix = 0). */
  albedoFactor: FloatNode;
  /** Real-pore crevice mask [0..1] derived from inverted PBR height + neural cavity refinement. */
  creviceMask: FloatNode;
  /** Neural-refined surface roughness (raw pbrSample.roughness when neuralMix = 0). */
  roughness: FloatNode;
  /** Crevice-first oxidized moss/void bleed intensity [0..1] (0 when morphUniform = 0 or neuralMix = 0). */
  mossBleed: FloatNode;
  /** Combined heightfield fusing real artist PBR height with neural pore relief. */
  heightCombined: FloatNode;
}

/** Total learnable scalar parameters (weights + biases) in a single NeuralMaterialProfile. */
export function countProfileParams(profile: NeuralMaterialProfile): number {
  return (
    profile.layer1.W.length +
    profile.layer1.b.length +
    profile.layer2.W.length +
    profile.layer2.b.length +
    profile.layer3.W.length +
    profile.layer3.b.length +
    profile.microLayer.W.length +
    profile.microLayer.b.length
  );
}

/**
 * Portable 4x4 linear layer `y = W * x + b` compiled via 4 explicit `dot(vec4(...), x)` ops.
 * Compiles identically to clean WGSL (WebGPU) and GLSL (WebGL2) with zero matrix overload quirks.
 */
export function evalLinear4(
  x: Vec4Node,
  W: readonly number[],
  b: readonly [number, number, number, number],
) {
  const r0 = dot(vec4(W[0], W[1], W[2], W[3]), x).add(float(b[0]));
  const r1 = dot(vec4(W[4], W[5], W[6], W[7]), x).add(float(b[1]));
  const r2 = dot(vec4(W[8], W[9], W[10], W[11]), x).add(float(b[2]));
  const r3 = dot(vec4(W[12], W[13], W[14], W[15]), x).add(float(b[3]));
  return vec4(r0, r1, r2, r3);
}

/**
 * Live weight-morphed linear layer: `((1 - m) * W_A + m * W_B) * x + ((1 - m) * b_A + m * b_B)`.
 * By linearity, evaluating `mix(W_A*x + b_A, W_B*x + b_B, m)` performs exact per-layer weight
 * interpolation directly in the GPU shader with constant-folded weights.
 */
export function evalMorphedLinear4(
  x: Vec4Node,
  layerA: NeuralLayer4,
  layerB: NeuralLayer4,
  morph: FloatNode,
) {
  const yA = evalLinear4(x, layerA.W, layerA.b);
  const yB = evalLinear4(x, layerB.W, layerB.b);
  return mix(yA, yB, morph);
}

/**
 * Three-way weight-morphed linear layer used by brutalist architecture to morph its actual
 * MLP weights across both Shot 07 Eclipse dissolution (`uEclipseMix`) and `[F] White Liminal`.
 */
export function evalTriMorphedLinear4(
  x: Vec4Node,
  baseLayer: NeuralLayer4,
  eclipseLayer: NeuralLayer4,
  whiteLayer: NeuralLayer4,
  eclipseMix: FloatNode,
  whiteMix: FloatNode,
) {
  const yBase = evalLinear4(x, baseLayer.W, baseLayer.b);
  const yEclipse = evalLinear4(x, eclipseLayer.W, eclipseLayer.b);
  const yWhite = evalLinear4(x, whiteLayer.W, whiteLayer.b);
  return mix(mix(yBase, yEclipse, eclipseMix), yWhite, whiteMix);
}

/**
 * Low-frequency 3D neural domain warp & macro-grime generator for breaking visible PBR tiling
 * down the 60m brutalist corridor without smearing photographic micro-detail.
 * Returns `vec4(warpX, warpY, warpZ, macroGrime01)`.
 */
export function evalNeuralDomainWarp(pos3: Vec3Node, freq = 0.24) {
  const p = pos3.mul(float(freq));
  const wX = sin(p.y.mul(1.31).add(cos(p.z.mul(0.89).add(0.4)))).mul(0.28);
  const wY = cos(p.z.mul(1.13).sub(sin(p.x.mul(0.97).sub(1.1)))).mul(0.24);
  const wZ = sin(p.x.mul(1.27).add(cos(p.y.mul(0.83).add(2.3)))).mul(0.28);
  // Subtle vertical rain/condensation grime streaks along concrete walls & piers
  const streak = sin(pos3.x.mul(1.85).add(pos3.z.mul(1.62)).add(wX.mul(3.2))).mul(0.5).add(0.5);
  const patch = cos(p.x.mul(1.6).sub(p.z.mul(1.2)).add(p.y.mul(0.7))).mul(0.5).add(0.5);
  const macroGrime = clamp(patch.mul(0.62).add(streak.mul(0.38)), 0.0, 1.0);
  return vec4(wX, wY, wZ, macroGrime);
}

/**
 * HYBRID NEURAL-GUIDED PBR EVALUATOR:
 * Feeds REAL artist PBR samples (`albedo`, `height`, `roughness`) + world position/normal +
 * extra physical signal (fluid wetness, elevation, fresnel, or crevice eclipse gate) INTO a
 * compact weight-morphed per-pixel MLP.
 *
 * - When `neuralMix = 1.0`: Full Hybrid Neural-Guided PBR (non-repeating macro-grime, real-pore
 *   crevice contrast, fluid-coupled capillary roughness, crevice-first moss/void morphing).
 * - When `neuralMix = 0.0`: Exact Classic PBR baseline passthrough for instantaneous `[N]` A/B!
 */
export function evalHybridNeuralPbr(
  pbrSample: HybridPbrSample,
  worldPos: Vec3Node,
  worldNorm: Vec3Node,
  extraSignal: FloatNode,
  profileA: NeuralMaterialProfile,
  profileB: NeuralMaterialProfile,
  morphUniform: FloatNode,
  neuralMix: FloatNode,
): HybridNeuralPbrResult {
  const pbrLuma = dot(pbrSample.albedo, vec3(0.2126, 0.7152, 0.0722));
  const domain = evalNeuralDomainWarp(worldPos, profileA.freqScale * 0.34);

  // PBR-conditioned 4D neural input: [pbrAlbedoLuma, pbrHeight, pbrRoughness, extraSignal]
  const xPbr = vec4(
    pbrLuma.mul(2.0).sub(1.0),
    pbrSample.height.mul(2.0).sub(1.0),
    pbrSample.roughness.mul(2.0).sub(1.0),
    clamp(extraSignal, -1.0, 1.0),
  );

  // Inject subtle low-frequency 3D macro variation so identical PBR texels never repeat identically
  const nBias = dot(worldNorm, vec3(0.45, 0.78, 0.43));
  const macroBias = vec4(
    domain.w.sub(0.5).mul(0.65),
    domain.x.mul(0.85),
    domain.y.mul(0.85),
    nBias.mul(0.35),
  );

  // Weight-morphed 2-layer PBR-conditioned MLP (interpolating profileA -> profileB live!)
  const h1 = tanh(
    evalMorphedLinear4(xPbr.add(macroBias.mul(0.42)), profileA.layer2, profileB.layer2, morphUniform),
  );
  const netOut = tanh(
    evalMorphedLinear4(h1.add(xPbr.mul(0.28)), profileA.layer3, profileB.layer3, morphUniform),
  );

  // Elevated high-frequency neural micro-pitting & damp grain branch (breaks up PBR close-ups!)
  const pMicro = worldPos.mul(float(profileA.detailScale * 0.55));
  const xMicro = vec4(
    sin(pMicro.x.add(h1.x.mul(0.75))),
    sin(pMicro.y.add(h1.y.mul(0.75))),
    sin(pMicro.z.add(h1.z.mul(0.75))),
    cos(pMicro.x.sub(pMicro.y).add(pMicro.z).mul(0.85).add(pbrSample.height.mul(2.4))),
  );
  const microOut = tanh(
    evalMorphedLinear4(xMicro, profileA.microLayer, profileB.microLayer, morphUniform),
  );

  // Real concrete/stone pore crevice mask strictly anchored to real artist pbrSample.height!
  const rawCrevice = clamp(float(1.0).sub(pbrSample.height), 0.0, 1.0);
  const creviceMask = clamp(
    rawCrevice.add(netOut.w.mul(0.15).add(microOut.w.mul(0.08)).mul(neuralMix)),
    0.0,
    1.0,
  );

  // Non-repeating macro-grime + micro-pitting contrast (preserving 100% of photographic PNG crispness!)
  const macroContrast = mix(float(0.74), float(1.20), domain.w);
  const microGrain = float(1.0).add(microOut.x.mul(0.11));
  const neuralAlbedoMod = clamp(
    macroContrast
      .mul(float(1.0).add(netOut.x.mul(0.22)))
      .mul(microGrain)
      .mul(float(1.0).sub(creviceMask.mul(0.25))),
    0.40,
    1.36,
  );
  const albedoFactor = mix(float(1.0), neuralAlbedoMod, neuralMix);

  // Neural roughness refinement: glossy micro-damp inside deep pores, mineral micro-sparkle on ridges
  const neuralRough = clamp(
    pbrSample.roughness.add(netOut.z.mul(0.14)).add(microOut.z.mul(0.07)).sub(creviceMask.mul(0.13)),
    0.10,
    0.98,
  );
  const roughness = mix(pbrSample.roughness, neuralRough, neuralMix);

  // Crevice-first oxidized moss/void bleed driven by real stone cavities + neural caustic field
  const creviceGate = clamp(
    morphUniform.mul(1.55).sub(pbrSample.height.mul(0.62)).add(netOut.y.mul(0.14)).add(microOut.y.mul(0.06)),
    0.0,
    1.0,
  );
  const mossBleed = creviceGate.mul(morphUniform).mul(neuralMix);

  // Fuse real artist heightfield with multi-scale neural pore relief
  const heightCombined = clamp(
    pbrSample.height.add(netOut.y.mul(0.10).add(microOut.y.mul(0.08)).mul(neuralMix)),
    0.0,
    1.0,
  );

  return {
    albedoFactor,
    creviceMask,
    roughness,
    mossBleed,
    heightCombined,
  };
}

const VOLUMETRIC_L1: NeuralLayer4 = {
  W: [
    1.14, -0.62, 0.78, 0.44,
    -0.58, 1.08, -0.49, 0.61,
    0.72, 0.51, -1.04, -0.46,
    -0.63, -0.52, 0.74, 0.92,
  ],
  b: [0.14, -0.18, 0.12, -0.09],
};

const VOLUMETRIC_L2: NeuralLayer4 = {
  W: [
    0.86, -0.54, 0.62, 0.39,
    0.51, 0.82, -0.66, -0.34,
    -0.62, 0.47, 0.84, -0.41,
    0.42, -0.64, 0.52, 0.78,
  ],
  b: [-0.05, 0.08, -0.06, 0.04],
};

/**
 * Compact 3D Neural Volumetric Field (`4 -> 4 -> 4` `tanh` MLP) driving live swirling cathedral
 * dust cones, clerestory shafts, drifting ash haze, and fluid caustic filaments.
 * Returns `vec4(density01, wisp01, swirlX, swirlY)`.
 */
export function evalNeuralVolumetricField(
  worldPos: Vec3Node,
  timeNode: FloatNode,
  scale = 0.48,
): Vec4Node {
  const p = worldPos.mul(float(scale));
  const t = timeNode.mul(0.32);
  const x0 = vec4(
    sin(p.x.add(t.mul(0.65)).add(cos(p.z.mul(0.85)))),
    sin(p.y.sub(t.mul(0.92)).add(sin(p.x.mul(0.72)))),
    cos(p.z.add(t.mul(0.48)).sub(sin(p.y.mul(0.68)))),
    sin(p.x.mul(0.6).add(p.y.mul(0.45)).sub(p.z.mul(0.55)).add(t)),
  );
  const h1 = tanh(evalLinear4(x0, VOLUMETRIC_L1.W, VOLUMETRIC_L1.b));
  const out = tanh(evalLinear4(h1.add(x0.mul(0.22)), VOLUMETRIC_L2.W, VOLUMETRIC_L2.b));
  return vec4(
    out.x.mul(0.5).add(0.5),
    out.y.mul(0.5).add(0.5),
    out.z,
    out.w,
  );
}

/**
 * Evaluate a 3-layer SIREN + tanh Per-Pixel 3D Neural Material MLP + 4.5x high-frequency
 * micro-detail residual MLP (used by iron/wood/patti accents and pure neural fallback).
 */
export function evalNeuralMaterial3D(
  pos3: Vec3Node,
  norm3: Vec3Node,
  profile: NeuralMaterialProfile,
): Vec4Node {
  const p = pos3.mul(float(profile.freqScale));
  const warp = sin(vec3(p.y, p.z, p.x).mul(1.37).add(vec3(0.41, 1.93, 3.17))).mul(0.32);
  const pw = p.add(warp);
  const nBias = dot(norm3, vec3(0.577, 0.577, 0.577));

  const x0 = vec4(
    sin(pw.x),
    sin(pw.y),
    sin(pw.z),
    cos(pw.x.add(pw.y).sub(pw.z).mul(0.75).add(nBias.mul(1.35))),
  );

  const h1 = sin(evalLinear4(x0, profile.layer1.W, profile.layer1.b).mul(float(profile.omega0)));
  const h2 = tanh(evalLinear4(h1, profile.layer2.W, profile.layer2.b).add(x0.mul(0.25)));
  const outMain = tanh(evalLinear4(h2, profile.layer3.W, profile.layer3.b));

  const pm = pos3.mul(float(profile.detailScale));
  const xm = vec4(
    sin(pm.x.add(h1.x.mul(0.65))),
    sin(pm.y.add(h1.y.mul(0.65))),
    sin(pm.z.add(h1.z.mul(0.65))),
    cos(pm.x.sub(pm.y).add(pm.z).mul(0.85).add(h1.w.mul(0.5))),
  );
  const outMicro = tanh(evalLinear4(xm, profile.microLayer.W, profile.microLayer.b));

  const mAmp = float(profile.microAmp);
  const albedoRaw = clamp(outMain.x.mul(0.74).add(outMicro.x.mul(mAmp)).mul(0.5).add(0.5), 0.0, 1.0);
  const heightRaw = clamp(outMain.y.mul(0.64).add(outMicro.y.mul(mAmp.mul(1.18))).mul(0.5).add(0.5), 0.0, 1.0);
  const roughRaw = clamp(outMain.z.mul(0.72).add(outMicro.z.mul(mAmp.mul(0.9))).mul(0.5).add(0.5), 0.0, 1.0);
  const aoRaw = clamp(outMain.w.mul(0.76).add(outMicro.w.mul(mAmp.mul(0.8))).mul(0.5).add(0.5), 0.0, 1.0);

  return vec4(
    mix(float(profile.albedoRange[0]), float(profile.albedoRange[1]), albedoRaw),
    heightRaw,
    mix(float(profile.roughnessRange[0]), float(profile.roughnessRange[1]), roughRaw),
    mix(float(profile.cavityRange[0]), float(profile.cavityRange[1]), aoRaw),
  );
}

/**
 * Evaluate a live weight-morphed 3D Neural Material MLP interpolating `(W, b)`, `freqScale`,
 * `detailScale`, `omega0`, and output ranges across `baseProfile -> eclipseProfile -> whiteProfile`.
 */
export function evalTriMorphedNeuralMaterial3D(
  pos3: Vec3Node,
  norm3: Vec3Node,
  baseProfile: NeuralMaterialProfile,
  eclipseProfile: NeuralMaterialProfile,
  whiteProfile: NeuralMaterialProfile,
  eclipseMix: FloatNode,
  whiteMix: FloatNode,
): Vec4Node {
  const freq = mix(
    mix(float(baseProfile.freqScale), float(eclipseProfile.freqScale), eclipseMix),
    float(whiteProfile.freqScale),
    whiteMix,
  );
  const detailFreq = mix(
    mix(float(baseProfile.detailScale), float(eclipseProfile.detailScale), eclipseMix),
    float(whiteProfile.detailScale),
    whiteMix,
  );
  const omega0 = mix(
    mix(float(baseProfile.omega0), float(eclipseProfile.omega0), eclipseMix),
    float(whiteProfile.omega0),
    whiteMix,
  );

  const p = pos3.mul(freq);
  const warp = sin(vec3(p.y, p.z, p.x).mul(1.37).add(vec3(0.41, 1.93, 3.17))).mul(0.32);
  const pw = p.add(warp);
  const nBias = dot(norm3, vec3(0.577, 0.577, 0.577));

  const x0 = vec4(
    sin(pw.x),
    sin(pw.y),
    sin(pw.z),
    cos(pw.x.add(pw.y).sub(pw.z).mul(0.75).add(nBias.mul(1.35))),
  );

  const h1 = sin(
    evalTriMorphedLinear4(
      x0,
      baseProfile.layer1,
      eclipseProfile.layer1,
      whiteProfile.layer1,
      eclipseMix,
      whiteMix,
    ).mul(omega0),
  );
  const h2 = tanh(
    evalTriMorphedLinear4(
      h1,
      baseProfile.layer2,
      eclipseProfile.layer2,
      whiteProfile.layer2,
      eclipseMix,
      whiteMix,
    ).add(x0.mul(0.25)),
  );
  const outMain = tanh(
    evalTriMorphedLinear4(
      h2,
      baseProfile.layer3,
      eclipseProfile.layer3,
      whiteProfile.layer3,
      eclipseMix,
      whiteMix,
    ),
  );

  const pm = pos3.mul(detailFreq);
  const xm = vec4(
    sin(pm.x.add(h1.x.mul(0.65))),
    sin(pm.y.add(h1.y.mul(0.65))),
    sin(pm.z.add(h1.z.mul(0.65))),
    cos(pm.x.sub(pm.y).add(pm.z).mul(0.85).add(h1.w.mul(0.5))),
  );
  const outMicro = tanh(
    evalTriMorphedLinear4(
      xm,
      baseProfile.microLayer,
      eclipseProfile.microLayer,
      whiteProfile.microLayer,
      eclipseMix,
      whiteMix,
    ),
  );

  const mAmp = mix(
    mix(float(baseProfile.microAmp), float(eclipseProfile.microAmp), eclipseMix),
    float(whiteProfile.microAmp),
    whiteMix,
  );
  const albedoRaw = clamp(outMain.x.mul(0.74).add(outMicro.x.mul(mAmp)).mul(0.5).add(0.5), 0.0, 1.0);
  const heightRaw = clamp(outMain.y.mul(0.64).add(outMicro.y.mul(mAmp.mul(1.18))).mul(0.5).add(0.5), 0.0, 1.0);
  const roughRaw = clamp(outMain.z.mul(0.72).add(outMicro.z.mul(mAmp.mul(0.9))).mul(0.5).add(0.5), 0.0, 1.0);
  const aoRaw = clamp(outMain.w.mul(0.76).add(outMicro.w.mul(mAmp.mul(0.8))).mul(0.5).add(0.5), 0.0, 1.0);

  const albMin = mix(mix(float(baseProfile.albedoRange[0]), float(eclipseProfile.albedoRange[0]), eclipseMix), float(whiteProfile.albedoRange[0]), whiteMix);
  const albMax = mix(mix(float(baseProfile.albedoRange[1]), float(eclipseProfile.albedoRange[1]), eclipseMix), float(whiteProfile.albedoRange[1]), whiteMix);
  const rMin = mix(mix(float(baseProfile.roughnessRange[0]), float(eclipseProfile.roughnessRange[0]), eclipseMix), float(whiteProfile.roughnessRange[0]), whiteMix);
  const rMax = mix(mix(float(baseProfile.roughnessRange[1]), float(eclipseProfile.roughnessRange[1]), eclipseMix), float(whiteProfile.roughnessRange[1]), whiteMix);
  const cMin = mix(mix(float(baseProfile.cavityRange[0]), float(eclipseProfile.cavityRange[0]), eclipseMix), float(whiteProfile.cavityRange[0]), whiteMix);
  const cMax = mix(mix(float(baseProfile.cavityRange[1]), float(eclipseProfile.cavityRange[1]), eclipseMix), float(whiteProfile.cavityRange[1]), whiteMix);

  return vec4(
    mix(albMin, albMax, albedoRaw),
    heightRaw,
    mix(rMin, rMax, roughRaw),
    mix(cMin, cMax, aoRaw),
  );
}

// ============================================================================
// PURE CPU REFERENCE PARITY (for deterministic node:test verification!)
// ============================================================================

export function evalLinear4CPU(
  x: readonly [number, number, number, number],
  W: readonly number[],
  b: readonly [number, number, number, number],
): [number, number, number, number] {
  return [
    W[0] * x[0] + W[1] * x[1] + W[2] * x[2] + W[3] * x[3] + b[0],
    W[4] * x[0] + W[5] * x[1] + W[6] * x[2] + W[7] * x[3] + b[1],
    W[8] * x[0] + W[9] * x[1] + W[10] * x[2] + W[11] * x[3] + b[2],
    W[12] * x[0] + W[13] * x[1] + W[14] * x[2] + W[15] * x[3] + b[3],
  ];
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function interpolateProfilesCPU(
  a: NeuralMaterialProfile,
  b: NeuralMaterialProfile,
  t: number,
): NeuralMaterialProfile {
  const lerpLayer = (la: NeuralLayer4, lb: NeuralLayer4): NeuralLayer4 => ({
    W: la.W.map((v, i) => lerp(v, lb.W[i], t)) as unknown as NeuralLayer4['W'],
    b: la.b.map((v, i) => lerp(v, lb.b[i], t)) as unknown as NeuralLayer4['b'],
  });
  return {
    name: `${a.name}->${b.name}@${t.toFixed(2)}`,
    freqScale: lerp(a.freqScale, b.freqScale, t),
    detailScale: lerp(a.detailScale, b.detailScale, t),
    omega0: lerp(a.omega0, b.omega0, t),
    layer1: lerpLayer(a.layer1, b.layer1),
    layer2: lerpLayer(a.layer2, b.layer2),
    layer3: lerpLayer(a.layer3, b.layer3),
    microLayer: lerpLayer(a.microLayer, b.microLayer),
    albedoRange: [lerp(a.albedoRange[0], b.albedoRange[0], t), lerp(a.albedoRange[1], b.albedoRange[1], t)],
    roughnessRange: [lerp(a.roughnessRange[0], b.roughnessRange[0], t), lerp(a.roughnessRange[1], b.roughnessRange[1], t)],
    cavityRange: [lerp(a.cavityRange[0], b.cavityRange[0], t), lerp(a.cavityRange[1], b.cavityRange[1], t)],
    microAmp: lerp(a.microAmp, b.microAmp, t),
  };
}

export function evalNeuralMaterial3DCPU(
  pos: readonly [number, number, number],
  norm: readonly [number, number, number],
  profile: NeuralMaterialProfile,
): { albedoMod: number; microHeight: number; roughnessMod: number; cavityAO: number } {
  const px = pos[0] * profile.freqScale;
  const py = pos[1] * profile.freqScale;
  const pz = pos[2] * profile.freqScale;

  const wx = px + Math.sin(py * 1.37 + 0.41) * 0.32;
  const wy = py + Math.sin(pz * 1.37 + 1.93) * 0.32;
  const wz = pz + Math.sin(px * 1.37 + 3.17) * 0.32;
  const nBias = (norm[0] + norm[1] + norm[2]) * 0.577;

  const x0: [number, number, number, number] = [
    Math.sin(wx),
    Math.sin(wy),
    Math.sin(wz),
    Math.cos((wx + wy - wz) * 0.75 + nBias * 1.35),
  ];

  const l1 = evalLinear4CPU(x0, profile.layer1.W, profile.layer1.b);
  const h1: [number, number, number, number] = [
    Math.sin(l1[0] * profile.omega0),
    Math.sin(l1[1] * profile.omega0),
    Math.sin(l1[2] * profile.omega0),
    Math.sin(l1[3] * profile.omega0),
  ];

  const l2 = evalLinear4CPU(h1, profile.layer2.W, profile.layer2.b);
  const h2: [number, number, number, number] = [
    Math.tanh(l2[0] + x0[0] * 0.25),
    Math.tanh(l2[1] + x0[1] * 0.25),
    Math.tanh(l2[2] + x0[2] * 0.25),
    Math.tanh(l2[3] + x0[3] * 0.25),
  ];

  const l3 = evalLinear4CPU(h2, profile.layer3.W, profile.layer3.b);
  const outMain = l3.map((v) => Math.tanh(v));

  const pmx = pos[0] * profile.detailScale;
  const pmy = pos[1] * profile.detailScale;
  const pmz = pos[2] * profile.detailScale;
  const xm: [number, number, number, number] = [
    Math.sin(pmx + h1[0] * 0.65),
    Math.sin(pmy + h1[1] * 0.65),
    Math.sin(pmz + h1[2] * 0.65),
    Math.cos((pmx - pmy + pmz) * 0.85 + h1[3] * 0.5),
  ];
  const outMicro = evalLinear4CPU(xm, profile.microLayer.W, profile.microLayer.b).map((v) => Math.tanh(v));

  const mAmp = profile.microAmp;
  const albedoRaw = clamp01((outMain[0] * 0.74 + outMicro[0] * mAmp) * 0.5 + 0.5);
  const heightRaw = clamp01((outMain[1] * 0.64 + outMicro[1] * mAmp * 1.18) * 0.5 + 0.5);
  const roughRaw = clamp01((outMain[2] * 0.72 + outMicro[2] * mAmp * 0.9) * 0.5 + 0.5);
  const aoRaw = clamp01((outMain[3] * 0.76 + outMicro[3] * mAmp * 0.8) * 0.5 + 0.5);

  return {
    albedoMod: lerp(profile.albedoRange[0], profile.albedoRange[1], albedoRaw),
    microHeight: heightRaw,
    roughnessMod: lerp(profile.roughnessRange[0], profile.roughnessRange[1], roughRaw),
    cavityAO: lerp(profile.cavityRange[0], profile.cavityRange[1], aoRaw),
  };
}

/** Pure CPU parity evaluator for `evalHybridNeuralPbr` (verified in `neural.test.ts`). */
export function evalHybridNeuralPbrCPU(
  pbr: { albedoLuma: number; height: number; roughness: number },
  worldPos: readonly [number, number, number],
  worldNorm: readonly [number, number, number],
  extraSignal: number,
  profileA: NeuralMaterialProfile,
  profileB: NeuralMaterialProfile,
  morph: number,
  neuralMix: number,
): {
  albedoFactor: number;
  creviceMask: number;
  roughness: number;
  mossBleed: number;
  heightCombined: number;
} {
  const freq = profileA.freqScale * 0.34;
  const px = worldPos[0] * freq;
  const py = worldPos[1] * freq;
  const pz = worldPos[2] * freq;
  const wX = Math.sin(py * 1.31 + Math.cos(pz * 0.89 + 0.4)) * 0.28;
  const wY = Math.cos(pz * 1.13 - Math.sin(px * 0.97 - 1.1)) * 0.24;
  const streak = Math.sin(worldPos[0] * 1.85 + worldPos[2] * 1.62 + wX * 3.2) * 0.5 + 0.5;
  const patch = Math.cos(px * 1.6 - pz * 1.2 + py * 0.7) * 0.5 + 0.5;
  const macroGrime = clamp01(patch * 0.62 + streak * 0.38);

  const clampedExtra = Math.max(-1, Math.min(1, extraSignal));
  const xPbr: [number, number, number, number] = [
    pbr.albedoLuma * 2 - 1,
    pbr.height * 2 - 1,
    pbr.roughness * 2 - 1,
    clampedExtra,
  ];
  const nBias = worldNorm[0] * 0.45 + worldNorm[1] * 0.78 + worldNorm[2] * 0.43;
  const xIn: [number, number, number, number] = [
    xPbr[0] + (macroGrime - 0.5) * 0.65 * 0.42,
    xPbr[1] + wX * 0.85 * 0.42,
    xPbr[2] + wY * 0.85 * 0.42,
    xPbr[3] + nBias * 0.35 * 0.42,
  ];

  const morphed = interpolateProfilesCPU(profileA, profileB, morph);
  const h1 = evalLinear4CPU(xIn, morphed.layer2.W, morphed.layer2.b).map((v) => Math.tanh(v)) as [
    number,
    number,
    number,
    number,
  ];
  const h2In: [number, number, number, number] = [
    h1[0] + xPbr[0] * 0.28,
    h1[1] + xPbr[1] * 0.28,
    h1[2] + xPbr[2] * 0.28,
    h1[3] + xPbr[3] * 0.28,
  ];
  const netOut = evalLinear4CPU(h2In, morphed.layer3.W, morphed.layer3.b).map((v) => Math.tanh(v));

  const mFreq = profileA.detailScale * 0.55;
  const xMicro: [number, number, number, number] = [
    Math.sin(worldPos[0] * mFreq + h1[0] * 0.75),
    Math.sin(worldPos[1] * mFreq + h1[1] * 0.75),
    Math.sin(worldPos[2] * mFreq + h1[2] * 0.75),
    Math.cos((worldPos[0] - worldPos[1] + worldPos[2]) * mFreq * 0.85 + pbr.height * 2.4),
  ];
  const microOut = evalLinear4CPU(xMicro, morphed.microLayer.W, morphed.microLayer.b).map((v) => Math.tanh(v));

  const rawCrevice = clamp01(1.0 - pbr.height);
  const creviceMask = clamp01(rawCrevice + (netOut[3] * 0.15 + microOut[3] * 0.08) * neuralMix);
  const macroContrast = lerp(0.74, 1.20, macroGrime);
  const microGrain = 1.0 + microOut[0] * 0.11;
  const neuralAlbedoMod = Math.max(
    0.40,
    Math.min(1.36, macroContrast * (1.0 + netOut[0] * 0.22) * microGrain * (1.0 - creviceMask * 0.25)),
  );
  const albedoFactor = lerp(1.0, neuralAlbedoMod, neuralMix);
  const neuralRough = Math.max(
    0.10,
    Math.min(0.98, pbr.roughness + netOut[2] * 0.14 + microOut[2] * 0.07 - creviceMask * 0.13),
  );
  const roughness = lerp(pbr.roughness, neuralRough, neuralMix);
  const creviceGate = clamp01(morph * 1.55 - pbr.height * 0.62 + netOut[1] * 0.14 + microOut[1] * 0.06);
  const mossBleed = creviceGate * morph * neuralMix;
  const heightCombined = clamp01(pbr.height + (netOut[1] * 0.10 + microOut[1] * 0.08) * neuralMix);

  return { albedoFactor, creviceMask, roughness, mossBleed, heightCombined };
}

export function evalNeuralVolumetricFieldCPU(
  worldPos: readonly [number, number, number],
  time: number,
  scale = 0.48,
): [number, number, number, number] {
  const px = worldPos[0] * scale;
  const py = worldPos[1] * scale;
  const pz = worldPos[2] * scale;
  const t = time * 0.32;
  const x0: [number, number, number, number] = [
    Math.sin(px + t * 0.65 + Math.cos(pz * 0.85)),
    Math.sin(py - t * 0.92 + Math.sin(px * 0.72)),
    Math.cos(pz + t * 0.48 - Math.sin(py * 0.68)),
    Math.sin(px * 0.6 + py * 0.45 - pz * 0.55 + t),
  ];
  const h1 = evalLinear4CPU(x0, VOLUMETRIC_L1.W, VOLUMETRIC_L1.b).map((v) => Math.tanh(v)) as [
    number,
    number,
    number,
    number,
  ];
  const h1Skip: [number, number, number, number] = [
    h1[0] + x0[0] * 0.22,
    h1[1] + x0[1] * 0.22,
    h1[2] + x0[2] * 0.22,
    h1[3] + x0[3] * 0.22,
  ];
  const out = evalLinear4CPU(h1Skip, VOLUMETRIC_L2.W, VOLUMETRIC_L2.b).map((v) => Math.tanh(v));
  return [out[0] * 0.5 + 0.5, out[1] * 0.5 + 0.5, out[2], out[3]];
}
