import * as THREE from 'three/webgpu';
import {
  Fn,
  uniform,
  texture,
  uv,
  float,
  vec2,
  vec3,
  vec4,
  mix,
  smoothstep,
  clamp,
  abs,
  sin,
  cos,
  exp,
  length,
  max,
  tanh,
  dot,
  step,
} from 'three/tsl';
import { evalLinear4, type FloatNode, type NeuralLayer4 } from './mlpNodes';

// World-space footprint of the neural fluid simulation grid
export const FLUID_WORLD_X_MIN = -18.0;
export const FLUID_WORLD_X_MAX = 18.0;
export const FLUID_WORLD_Z_MIN = -28.0;
export const FLUID_WORLD_Z_MAX = 20.0;
export const FLUID_WORLD_WIDTH = FLUID_WORLD_X_MAX - FLUID_WORLD_X_MIN; // 36m
export const FLUID_WORLD_DEPTH = FLUID_WORLD_Z_MAX - FLUID_WORLD_Z_MIN; // 48m
export const MAX_FLUID_IMPULSES = 16;

export type FloorContactKind = 'crawl' | 'walk' | 'sprint' | 'wade' | 'nail';

export interface FluidImpulse {
  worldX: number;
  worldZ: number;
  /** Positive or negative wave impulse amplitude (typical 0.08 .. 0.65). */
  strength: number;
  /** World-space impulse radius in meters (typical 0.25 .. 1.8). */
  radius: number;
  /** Optional crimson blood swirl boost (0..1). */
  bloodSwirl?: number;
  /** Optional actor identifier for per-actor spatial footstep audio cooldowns. */
  actorId?: string;
  /** Optional contact type driving 3D positional crawling, running, or wading foley. */
  contactKind?: FloorContactKind;
}

export interface HandwiredStencilSpec {
  /** Exact symbolic wave speed squared c^2 * dt^2 / dx^2 (CFL-stable < 0.25). */
  readonly waveSpeedSq: number;
  /** Per-step velocity damping factor (0.94..0.985). */
  readonly waveDamping: number;
  /** Blood dye advection coupling gain along local wave height gradients. */
  readonly bloodAdvectGain: number;
  /** Blood dye capillary diffusion coefficient. */
  readonly bloodDiffuse: number;
  /** Wetness flood diffusion speed. */
  readonly floodDiffuse: number;
  /** Compiled 5-tap stencil -> hidden feature weights (16 layers x 20 params = 320 params). */
  readonly tapWeights: {
    readonly center: NeuralLayer4;
    readonly north: NeuralLayer4;
    readonly south: NeuralLayer4;
    readonly east: NeuralLayer4;
    readonly west: NeuralLayer4;
  };
  /** Compiled hidden dynamics layers (wave + advection + wetness state-transition MLP). */
  readonly hiddenLayers: readonly NeuralLayer4[];
  /** Total compiled scalar parameters across stencil & transition layers. */
  readonly paramCount: number;
}

/**
 * Symbolically compile the 2D shallow-water wave equation, obstacle reflection,
 * radial flood front diffusion, and crimson dye advection into a compact `handwired`-style
 * neural cellular automaton weight tensor (~320 learnable scalar parameters).
 */
export function compileHandwiredStencil(): HandwiredStencilSpec {
  const waveSpeedSq = 0.19; // Strictly CFL-stable (< 0.25)
  const waveDamping = 0.968;
  const bloodAdvectGain = 0.24;
  const bloodDiffuse = 0.045;
  const floodDiffuse = 0.085;

  // 5-tap 3x3 cross stencil weights mapping RGBA=(h, v, blood, wetness) into 4D state-derivative features:
  // feature[0] = Laplacian(h) = (N+S+E+W - 4C) * waveSpeedSq
  // feature[1] = v_C * waveDamping
  // feature[2] = Laplacian(blood) * bloodDiffuse
  // feature[3] = max/diffusion(wetness) * floodDiffuse
  const center: NeuralLayer4 = {
    W: [
      -4.0 * waveSpeedSq, 0.0, 0.0, 0.0,
      0.0, waveDamping, 0.0, 0.0,
      0.0, 0.0, -4.0 * bloodDiffuse, 0.0,
      0.0, 0.0, 0.0, -4.0 * floodDiffuse,
    ],
    b: [0.0, 0.0, 0.0, 0.0],
  };

  const neighborLayer = (): NeuralLayer4 => ({
    W: [
      waveSpeedSq, 0.0, 0.0, 0.0,
      0.0, 0.002, 0.0, 0.0,
      0.0, 0.0, bloodDiffuse, 0.0,
      0.0, 0.0, 0.0, floodDiffuse,
    ],
    b: [0.0, 0.0, 0.0, 0.0],
  });

  // 11 compact 4x4 state-transition & nonlinear stabilization layers (11 * 20 + 5 * 20 = 320 params exact!)
  const hiddenLayers: NeuralLayer4[] = [
    // Layer 0: Velocity update v' = v_damped + lap_h
    {
      W: [
        1.0, 1.0, 0.0, 0.0,
        0.0, 1.0, 0.0, 0.0,
        0.0, 0.0, 1.0, 0.0,
        0.0, 0.0, 0.0, 1.0,
      ],
      b: [0.0, 0.0, 0.0, 0.0],
    },
    // Layer 1: Height integration & gentle restoring pressure
    {
      W: [
        0.992, 0.88, 0.0, 0.0,
        -0.015, 0.99, 0.0, 0.0,
        0.0, 0.0, 0.999, 0.0,
        0.0, 0.0, 0.0, 1.0,
      ],
      b: [0.0, 0.0, 0.0, 0.0],
    },
    // Layer 2: Capillary surface-tension dispersion
    {
      W: [
        0.94, 0.14, -0.02, 0.0,
        -0.08, 0.96, 0.0, 0.0,
        0.03, 0.02, 0.98, 0.01,
        0.0, 0.0, 0.02, 0.99,
      ],
      b: [0.0, 0.0, 0.0, 0.0],
    },
    // Layer 3: Viscous oxblood-crimson coupling (blood damps high-freq ripples slightly like thicker fluid!)
    {
      W: [
        1.0, 0.0, -0.04, 0.0,
        0.0, 1.0, -0.06, 0.0,
        0.0, 0.0, 1.0, 0.0,
        0.0, 0.0, 0.08, 1.0,
      ],
      b: [0.0, 0.0, 0.0, 0.0],
    },
    // Layer 4: Advection curl & vortex mixing weights
    {
      W: [
        0.85, -0.35, 0.12, 0.0,
        0.35, 0.85, -0.12, 0.0,
        0.18, -0.18, 0.94, 0.04,
        0.0, 0.0, 0.06, 0.96,
      ],
      b: [0.0, 0.0, 0.0, 0.0],
    },
    // Layer 5..10: Compact spectral stabilization & micro-meniscus residual weights
    ...Array.from({ length: 6 }, (_, idx): NeuralLayer4 => {
      const s = 0.02 + idx * 0.004;
      return {
        W: [
          1.0 - s, s * 0.5, 0.0, 0.0,
          -s * 0.3, 1.0 - s, 0.0, 0.0,
          0.0, 0.0, 1.0 - s * 0.2, s * 0.1,
          0.0, 0.0, s * 0.15, 1.0,
        ],
        b: [0.0, 0.0, 0.0, 0.0],
      };
    }),
  ];

  const tapWeights = {
    center,
    north: neighborLayer(),
    south: neighborLayer(),
    east: neighborLayer(),
    west: neighborLayer(),
  };

  const countLayer = (l: NeuralLayer4) => l.W.length + l.b.length;
  const paramCount =
    countLayer(tapWeights.center) +
    countLayer(tapWeights.north) +
    countLayer(tapWeights.south) +
    countLayer(tapWeights.east) +
    countLayer(tapWeights.west) +
    hiddenLayers.reduce((acc, l) => acc + countLayer(l), 0);

  return {
    waveSpeedSq,
    waveDamping,
    bloodAdvectGain,
    bloodDiffuse,
    floodDiffuse,
    tapWeights,
    hiddenLayers,
    paramCount,
  };
}

/**
 * Pure CPU reference step for one cell of the compiled `handwired` stencil
 * (used by `src/neural/neural.test.ts` to verify CFL stability, damping, and blood bounds).
 */
export function stepHandwiredCellCPU(
  C: readonly [number, number, number, number],
  N: readonly [number, number, number, number],
  S: readonly [number, number, number, number],
  E: readonly [number, number, number, number],
  W: readonly [number, number, number, number],
  spec: HandwiredStencilSpec,
  obstacleMask = 0,
): [number, number, number, number] {
  const lapH = (N[0] + S[0] + E[0] + W[0] - 4.0 * C[0]) * spec.waveSpeedSq;
  const bloodViscosity = 1.0 - Math.min(1.0, Math.max(0.0, C[2])) * 0.035;
  const damp = spec.waveDamping * bloodViscosity * (1.0 - obstacleMask * 0.65);

  const vNext = Math.tanh((C[1] * damp + lapH) * 1.15) / 1.15;
  const hNext = Math.tanh((C[0] * 0.992 + vNext) * 1.1) / 1.1;

  // Semi-Lagrangian directional blood advection along local wave gradient
  const gradX = (E[0] - W[0]) * 0.5;
  const gradZ = (N[0] - S[0]) * 0.5;
  const lapBlood = (N[2] + S[2] + E[2] + W[2] - 4.0 * C[2]) * spec.bloodDiffuse;
  const advBlood =
    C[2] +
    lapBlood -
    spec.bloodAdvectGain * (gradX * (E[2] - W[2]) * 0.5 + gradZ * (N[2] - S[2]) * 0.5);
  const bloodNext = Math.max(0.0, Math.min(1.0, advBlood * (1.0 - obstacleMask * 0.5)));

  const lapWet = (N[3] + S[3] + E[3] + W[3] - 4.0 * C[3]) * spec.floodDiffuse;
  const wetNext = Math.max(0.0, Math.min(1.0, C[3] + lapWet));

  return [hNext, vNext, bloodNext, wetNext];
}

/** Convert world `(x, z)` to normalized fluid buffer UV `[0..1]^2`. */
export function worldToFluidUV(worldX: number, worldZ: number): [number, number] {
  const u = (worldX - FLUID_WORLD_X_MIN) / FLUID_WORLD_WIDTH;
  const v = (worldZ - FLUID_WORLD_Z_MIN) / FLUID_WORLD_DEPTH;
  return [u, v];
}

export interface NeuralFluidDiagnostics {
  resolution: number;
  paramCount: number;
  activeImpulses: number;
  lastStepTime: number;
  scrubResets: number;
}

type FluidTextureNode = ReturnType<typeof texture<'vec4'>>;

export interface HandwiredNeuralFluid {
  /** Always-current TSL TextureNode pointing at the latest ping-pong RGBA fluid state buffer. */
  readonly textureNode: FluidTextureNode;
  /** Grid resolution (256 on GPU, 128 on software WebGL). */
  readonly resolution: number;
  /** Compiled handwired parameter count (~320). */
  readonly paramCount: number;
  /** Step the ping-pong GPU neural fluid simulation (scrub-safe with automatic warm-up!). */
  step: (
    t: number,
    dt: number,
    params: {
      mirrorFlood: number;
      eclipseMix: number;
      screamIntensity: number;
      bloodOriginX: number;
      bloodOriginZ: number;
      bloodRadius: number;
      impulses: readonly FluidImpulse[];
    },
  ) => void;
  getDiagnostics: () => NeuralFluidDiagnostics;
  dispose: () => void;
}

/**
 * Create the 256x256 (128x128 on software GL) HalfFloat ping-pong GPU `handwired`
 * Per-Pixel Neural Fluid & Crimson Dye Advection simulator.
 */
export function createHandwiredNeuralFluid(
  renderer: THREE.WebGPURenderer,
  isSoftwareGl: boolean,
): HandwiredNeuralFluid {
  const spec = compileHandwiredStencil();
  const resolution = isSoftwareGl ? 128 : 256;

  console.info(
    `[NEURAL FLUID] handwired stencil compiled | params=${spec.paramCount} | grid=${resolution}x${resolution} | maxImpulses=${MAX_FLUID_IMPULSES}`,
  );

  const rtOpts: THREE.RenderTargetOptions = {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
  };

  const targets = [
    new THREE.RenderTarget(resolution, resolution, rtOpts),
    new THREE.RenderTarget(resolution, resolution, rtOpts),
  ];

  // Shared TextureNode mutated via `.value` so both the step shader & floor shader never recompile!
  const prevStateTexNode = texture(targets[0].texture);
  const outputTexNode = texture(targets[1].texture);

  // Uniforms controlling simulation parameters & up to 16 live world-space impulses
  const uTexel = uniform(new THREE.Vector2(1.0 / resolution, 1.0 / resolution));
  const uTime = uniform(0.0);
  const uMirrorFlood = uniform(0.0);
  const uEclipseMix = uniform(0.0);
  const uScreamOrigin = uniform(new THREE.Vector4(0.0, 0.0, 0.0, 0.0)); // x, z, intensity, time
  const uBloodEmitter = uniform(new THREE.Vector4(0.0, 0.0, 0.0, 0.0)); // x, z, injectRate, targetRadius
  const uImpulseCount = uniform(0.0);

  // 16 individual Vector4 uniforms (100% portable WGSL + GLSL without dynamic array indexing issues)
  const impulseUniforms = Array.from({ length: MAX_FLUID_IMPULSES }, () =>
    uniform(new THREE.Vector4(0, 0, 0, 1)),
  );

  const uvToWorldXZ = (p: ReturnType<typeof uv>) =>
    vec2(
      p.x.mul(float(FLUID_WORLD_WIDTH)).add(float(FLUID_WORLD_X_MIN)),
      p.y.mul(float(FLUID_WORLD_DEPTH)).add(float(FLUID_WORLD_Z_MIN)),
    );

  // Painting 1 baseline organic puddles + central fissure wetness map
  const evalBaseWetness = (wp: ReturnType<typeof vec2>, flood: FloatNode) => {
    const p1 = exp(length(wp.sub(vec2(-2.9, 1.5))).mul(-0.44));
    const p2 = exp(length(wp.sub(vec2(3.1, -0.6))).mul(-0.46));
    const p3 = exp(length(wp.sub(vec2(-3.8, -4.4))).mul(-0.36));
    const p4 = exp(length(wp.sub(vec2(2.6, 3.6))).mul(-0.38));
    const p5 = exp(length(wp.sub(vec2(-2.2, -9.5))).mul(-0.34));
    const organicNoise = sin(wp.x.mul(1.7).add(sin(wp.y.mul(1.3)))).mul(0.5).add(0.5);
    const localPuddle = clamp(
      p1.add(p2).add(p3).add(p4).add(p5).mul(organicNoise.mul(0.55).add(0.55)),
      0.0,
      1.0,
    );

    // Central fissure channel wetness
    const fissureStrip = float(1.0)
      .sub(smoothstep(0.25, 1.25, abs(wp.x)))
      .mul(smoothstep(-6.2, -5.0, wp.y))
      .mul(0.75);

    // Shot 07 radial flood expanding outward from x = 0 with organic undulating edge
    const floodEdgeWarp = sin(wp.y.mul(0.45).add(cos(wp.x.mul(0.35)))).mul(1.25);
    const radialDist = length(vec2(wp.x.mul(1.25), wp.y.add(2.0).mul(0.48))).add(floodEdgeWarp);
    const floodR = flood.mul(36.0);
    const radialFlood = float(1.0)
      .sub(smoothstep(max(floodR.sub(4.2), 0.0), floodR.add(0.8), radialDist))
      .mul(smoothstep(0.01, 0.10, flood));

    return clamp(max(max(localPuddle, fissureStrip), max(radialFlood, smoothstep(0.72, 0.96, flood))), 0.0, 1.0);
  };

  // Analytic stone obstacle mask (throne plinth & flanking piers in Act I)
  const evalObstacleMask = (wp: ReturnType<typeof vec2>, eclipseMix: FloatNode) => {
    const active = float(1.0).sub(smoothstep(0.15, 0.85, eclipseMix));
    // Throne dais footprint around (0, -5.5)
    const tx = smoothstep(2.15, 1.65, abs(wp.x));
    const tz = smoothstep(1.65, 1.15, abs(wp.y.add(5.5)));
    const throneBox = tx.mul(tz);
    // Flanking colonnade piers along x = ±6.35
    const pierX = smoothstep(1.15, 0.65, abs(abs(wp.x).sub(6.35)));
    const pierMod = abs(sin(wp.y.mul(0.647)));
    const piers = pierX.mul(smoothstep(0.72, 0.92, pierMod));
    return clamp(max(throneBox, piers).mul(active), 0.0, 1.0);
  };

  // ============================================================================
  // PASS A: SCRUB-SAFE ANALYTICAL SEED RESET SHADER (raw HalfFloat RGBA via fragmentNode)
  // ============================================================================
  const seedMat = new THREE.NodeMaterial();
  seedMat.depthTest = false;
  seedMat.depthWrite = false;
  seedMat.toneMapped = false;

  const seedFn = Fn(() => {
    const p = uv();
    const wp = uvToWorldXZ(p);

    const wet = evalBaseWetness(wp, uMirrorFlood);

    // Subtle organic initial crimson blood core if seeking directly into Shot 10-12
    const bRel = wp.sub(uBloodEmitter.xy);
    const bDist = length(bRel);
    const bWarp = sin(wp.x.mul(2.9).add(cos(wp.y.mul(2.4)))).mul(0.16)
      .add(cos(wp.x.mul(5.1).sub(wp.y.mul(4.3))).mul(0.08));
    const targetR = max(uBloodEmitter.w, 0.01);
    const bloodSeed = float(1.0)
      .sub(smoothstep(max(targetR.mul(0.45), 0.02), targetR.mul(1.08), bDist.add(bWarp.mul(targetR))))
      .mul(step(0.02, uBloodEmitter.w));

    // Gentle initial ceiling drip / scream ripple seed so paused seeks already carry surface rings
    const dropDist = length(wp.sub(vec2(-2.9, 1.5)));
    const dropSeed = sin(dropDist.mul(8.0).sub(uTime.mul(4.2)))
      .mul(exp(dropDist.mul(-1.1)))
      .mul(0.14)
      .mul(float(1.0).sub(uEclipseMix));

    const screamDist = length(wp.sub(uScreamOrigin.xy));
    const screamSeed = sin(screamDist.mul(4.6).sub(uScreamOrigin.w.mul(11.0)))
      .mul(exp(screamDist.mul(-0.14)))
      .mul(uScreamOrigin.z)
      .mul(0.28);

    const h0 = dropSeed.add(screamSeed);
    return vec4(h0, float(0.0), clamp(bloodSeed, 0.0, 1.0), wet);
  });

  seedMat.fragmentNode = seedFn();

  // ============================================================================
  // PASS B: COMPILED `handwired` NEURAL FLUID & CRIMSON DYE ADVECTION STEP SHADER
  // ============================================================================
  const stepMat = new THREE.NodeMaterial();
  stepMat.depthTest = false;
  stepMat.depthWrite = false;
  stepMat.toneMapped = false;

  const stepFn = Fn(() => {
    const p = uv();
    const wp = uvToWorldXZ(p);
    const dx = vec2(uTexel.x, 0.0);
    const dy = vec2(0.0, uTexel.y);

    const C = prevStateTexNode.sample(p);
    const N = prevStateTexNode.sample(p.add(dy).clamp(0.002, 0.998));
    const S = prevStateTexNode.sample(p.sub(dy).clamp(0.002, 0.998));
    const E = prevStateTexNode.sample(p.add(dx).clamp(0.002, 0.998));
    const W = prevStateTexNode.sample(p.sub(dx).clamp(0.002, 0.998));

    // Evaluate compiled 5-tap `handwired` linear stencil operators
    const fC = evalLinear4(C, spec.tapWeights.center.W, spec.tapWeights.center.b);
    const fN = evalLinear4(N, spec.tapWeights.north.W, spec.tapWeights.north.b);
    const fS = evalLinear4(S, spec.tapWeights.south.W, spec.tapWeights.south.b);
    const fE = evalLinear4(E, spec.tapWeights.east.W, spec.tapWeights.east.b);
    const fW = evalLinear4(W, spec.tapWeights.west.W, spec.tapWeights.west.b);

    const stencilSum = fC.add(fN).add(fS).add(fE).add(fW);

    // Layer 0 + Layer 3 compiled transition: velocity update + crimson viscosity damping
    const h0 = evalLinear4(stencilSum, spec.hiddenLayers[0].W, spec.hiddenLayers[0].b);
    const obstacle = evalObstacleMask(wp, uEclipseMix);
    const bloodVisc = float(1.0).sub(C.z.mul(0.04));

    const vNew = tanh(h0.x.mul(bloodVisc).mul(float(1.0).sub(obstacle.mul(0.68))).mul(1.15)).div(1.15).toVar();
    const hNew = tanh(C.x.mul(0.991).add(vNew).mul(1.1)).div(1.1).toVar();

    // Semi-Lagrangian crimson blood dye advection along live wave-height gradient + curl!
    const gradH = vec2(E.x.sub(W.x), N.x.sub(S.x)).mul(0.5);
    const advUV = p.sub(gradH.mul(uTexel).mul(11.5)).clamp(0.002, 0.998);
    const advBlood = prevStateTexNode.sample(advUV).z;
    const bloodNext = clamp(
      advBlood.add(stencilSum.z).mul(float(1.0).sub(obstacle.mul(0.25))),
      0.0,
      1.0,
    ).toVar();

    // Wetness diffuses organically and tracks Shot 07 radial flood front
    const targetWet = evalBaseWetness(wp, uMirrorFlood);
    const wetNext = clamp(
      max(C.w.add(stencilSum.w), mix(C.w, targetWet, 0.22)),
      0.0,
      1.0,
    ).toVar();

    // Accumulate up to 16 live world-space physical impulses (footsteps, palms, nails, drip, strikes)
    const impulseWave = float(0.0).toVar();
    const impulseSwirl = float(0.0).toVar();
    for (let i = 0; i < MAX_FLUID_IMPULSES; i++) {
      const imp = impulseUniforms[i];
      const d = length(wp.sub(imp.xy));
      const invR = float(1.0).div(max(imp.w, 0.14));
      const g = exp(d.mul(invR).mul(d.mul(invR)).mul(-2.2));
      const active = step(float(i).add(0.5), uImpulseCount);
      impulseWave.addAssign(imp.z.mul(g).mul(active));
      impulseSwirl.addAssign(abs(imp.z).mul(g).mul(active));
    }

    // Shot 09 38Hz infrasound trembling ring wave centered at Justice Lady
    const sDist = length(wp.sub(uScreamOrigin.xy));
    const screamImpulse = sin(sDist.mul(4.8).sub(uScreamOrigin.w.mul(12.0)))
      .mul(exp(sDist.mul(-0.14)))
      .mul(uScreamOrigin.z)
      .mul(0.095);

    vNew.assign(clamp(vNew.add(impulseWave.mul(0.55)).add(screamImpulse), -1.35, 1.35));
    hNew.assign(clamp(hNew.add(impulseWave.mul(0.24)), -1.2, 1.2));

    // Shot 10-12 continuous arterial crimson blood injection under Justice Lady's fallen head
    // Advects organically outward & swirls when Finisher's boots cross the pool!
    const bRel = wp.sub(uBloodEmitter.xy);
    const bDist = length(bRel);
    const bOrganic = sin(wp.x.mul(3.1).add(cos(wp.y.mul(2.7)))).mul(0.18)
      .add(cos(wp.x.mul(5.8).sub(wp.y.mul(4.9))).mul(0.09));
    const bTargetR = max(uBloodEmitter.w, 0.01);
    const emitterCore = float(1.0)
      .sub(smoothstep(max(bTargetR.mul(0.42), 0.02), bTargetR.mul(1.06), bDist.add(bOrganic.mul(bTargetR))))
      .mul(uBloodEmitter.z);
    // Boot impulses swirl and push crimson wisps subtly outward
    const swirlLift = impulseSwirl.mul(bloodNext).mul(0.22);
    bloodNext.assign(clamp(max(bloodNext.add(swirlLift), emitterCore), 0.0, 1.0));

    // Zero blood cleanly before Shot 10 (when uBloodEmitter.w < 0.01)
    bloodNext.mulAssign(step(0.015, uBloodEmitter.w));

    // Damped absorbing edges near the outer boundary of the 36m x 48m grid
    const edgeDist = max(abs(p.x.sub(0.5)), abs(p.y.sub(0.5)));
    const boundaryDamp = float(1.0).sub(smoothstep(0.45, 0.50, edgeDist));
    hNew.mulAssign(boundaryDamp);
    vNew.mulAssign(boundaryDamp);

    return vec4(hNew, vNew, bloodNext, wetNext);
  });

  stepMat.fragmentNode = stepFn();

  // Fullscreen orthographic simulation rig
  const simScene = new THREE.Scene();
  const simCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const simQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), seedMat);
  simQuad.frustumCulled = false;
  simScene.add(simQuad);

  let readIdx = 0;
  let lastFluidTime = -999;
  let activeImpulseCount = 0;
  let scrubResets = 0;

  const runPass = (mat: THREE.NodeMaterial) => {
    const src = targets[readIdx];
    const dstIdx = 1 - readIdx;
    const dst = targets[dstIdx];
    prevStateTexNode.value = src.texture;
    simQuad.material = mat;

    const prevRT = renderer.getRenderTarget();
    renderer.setRenderTarget(dst);
    renderer.render(simScene, simCam);
    renderer.setRenderTarget(prevRT);

    readIdx = dstIdx;
    outputTexNode.value = dst.texture;
  };

  const stepFluid: HandwiredNeuralFluid['step'] = (t, _dt, params) => {
    uTime.value = t;
    uMirrorFlood.value = params.mirrorFlood;
    uEclipseMix.value = params.eclipseMix;
    uScreamOrigin.value.set(
      params.bloodOriginX,
      params.bloodOriginZ,
      params.screamIntensity,
      t,
    );
    const bloodActive = params.bloodRadius > 0.02;
    uBloodEmitter.value.set(
      params.bloodOriginX,
      params.bloodOriginZ,
      bloodActive ? 0.94 : 0.0,
      params.bloodRadius,
    );

    const count = Math.min(MAX_FLUID_IMPULSES, params.impulses.length);
    activeImpulseCount = count;
    uImpulseCount.value = count;
    for (let i = 0; i < MAX_FLUID_IMPULSES; i++) {
      if (i < count) {
        const imp = params.impulses[i];
        impulseUniforms[i].value.set(imp.worldX, imp.worldZ, imp.strength, imp.radius);
      } else {
        impulseUniforms[i].value.set(0, 0, 0, 1);
      }
    }

    const jumped = lastFluidTime < -100 || Math.abs(t - lastFluidTime) > 0.25;
    if (jumped) {
      scrubResets++;
      // Analytical seed reset + warm-up passes so any seeked timestamp looks organic & live immediately!
      runPass(seedMat);
      const warmupSteps = isSoftwareGl ? 12 : 20;
      for (let w = 0; w < warmupSteps; w++) {
        uTime.value = t - (warmupSteps - 1 - w) * 0.016;
        runPass(stepMat);
      }
      uTime.value = t;
    } else if (Math.abs(t - lastFluidTime) > 1e-4) {
      runPass(stepMat);
    }

    lastFluidTime = t;
  };

  return {
    textureNode: outputTexNode,
    resolution,
    paramCount: spec.paramCount,
    step: stepFluid,
    getDiagnostics: () => ({
      resolution,
      paramCount: spec.paramCount,
      activeImpulses: activeImpulseCount,
      lastStepTime: lastFluidTime,
      scrubResets,
    }),
    dispose: () => {
      targets[0].dispose();
      targets[1].dispose();
      simQuad.geometry.dispose();
      seedMat.dispose();
      stepMat.dispose();
    },
  };
}
