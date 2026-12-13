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
  floor,
  mod,
  min,
  max,
  length,
  dot,
  normalize,
  step,
  pow,
} from 'three/tsl';
import type { FloatNode, Vec2Node, Vec3Node } from './mlpNodes';

// ============================================================================
// 3D VOXEL RADIANCE CASCADES GLOBAL ILLUMINATION CONSTANTS & BOUNDS
// World volume: x in [-12, 12], y in [0, 16], z in [-40, 24]
// ============================================================================
export const RC_WORLD_MIN: readonly [number, number, number] = [-12.0, 0.0, -40.0];
export const RC_WORLD_MAX: readonly [number, number, number] = [12.0, 16.0, 24.0];
export const RC_WORLD_SIZE: readonly [number, number, number] = [24.0, 16.0, 64.0];

// Voxel volume: 48 x 32 x 96 packed into 12 x 8 Z-tiles = 576 x 256 2D HalfFloat atlas
export const RC_VOXEL_DIM: readonly [number, number, number] = [48, 32, 96];
export const RC_VOXEL_TILES: readonly [number, number] = [12, 8];
export const RC_VOXEL_ATLAS_W = RC_VOXEL_DIM[0] * RC_VOXEL_TILES[0]; // 576
export const RC_VOXEL_ATLAS_H = RC_VOXEL_DIM[1] * RC_VOXEL_TILES[1]; // 256

// Cascade 2 (Far [6.0..42.0m]): 6 x 4 x 12 probes, 8x8 octahedral rays (4x3 Z-tiles -> 192 x 96)
export const RC_C2_PROBES: readonly [number, number, number] = [6, 4, 12];
export const RC_C2_OCT = 8;
export const RC_C2_TILES: readonly [number, number] = [4, 3];
export const RC_C2_ATLAS_W = RC_C2_PROBES[0] * RC_C2_TILES[0] * RC_C2_OCT; // 192
export const RC_C2_ATLAS_H = RC_C2_PROBES[1] * RC_C2_TILES[1] * RC_C2_OCT; // 96

// Cascade 1 (Mid [1.6..6.2m]): 12 x 8 x 24 probes, 4x4 octahedral rays (6x4 Z-tiles -> 288 x 128)
export const RC_C1_PROBES: readonly [number, number, number] = [12, 8, 24];
export const RC_C1_OCT = 4;
export const RC_C1_TILES: readonly [number, number] = [6, 4];
export const RC_C1_ATLAS_W = RC_C1_PROBES[0] * RC_C1_TILES[0] * RC_C1_OCT; // 288
export const RC_C1_ATLAS_H = RC_C1_PROBES[1] * RC_C1_TILES[1] * RC_C1_OCT; // 128

// Cascade 0 (Near [0.0..1.8m] -> Final 3D Irradiance Volume): 24 x 16 x 48 probes (8x6 Z-tiles -> 192 x 96)
export const RC_C0_PROBES: readonly [number, number, number] = [24, 16, 48];
export const RC_C0_TILES: readonly [number, number] = [8, 6];
export const RC_C0_ATLAS_W = RC_C0_PROBES[0] * RC_C0_TILES[0]; // 192
export const RC_C0_ATLAS_H = RC_C0_PROBES[1] * RC_C0_TILES[1]; // 96

export const RC_MULTI_BOUNCE_GAIN = 0.42;
export const RC_MAX_ACTOR_OCCLUDERS = 6;

export interface RcActorOccluder {
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface RadianceCascadesStepParams {
  fluorescentK: number;
  eclipseMix: number;
  hallExpansion: number;
  orbPosX: number;
  orbPosY: number;
  orbPosZ: number;
  orbGlow: number;
  sphereVisible: boolean;
  sphereAudioEnergy: number;
  bloodCenterX: number;
  bloodCenterZ: number;
  bloodRadius: number;
  crimsonBleed: number;
  throneVisible: boolean;
  /** When C++17 4-bounce baked lightmaps & 3D L1 SH probes own Act I, skip Act I tube/slit voxel emission to prevent double-lighting! */
  act1BakedActive?: boolean;
  actors: readonly RcActorOccluder[];
}

export interface RadianceCascadesDiagnostics {
  voxelDim: readonly [number, number, number];
  c0Dim: readonly [number, number, number];
  c1Dim: readonly [number, number, number];
  c2Dim: readonly [number, number, number];
  bounceGain: number;
  totalWarmups: number;
  frameCount: number;
}

type AtlasTexNode = ReturnType<typeof texture<'vec4'>>;

export interface RadianceCascades3D {
  /** Always-current TSL TextureNode pointing at Cascade 0's 24x16x48 packed 3D Irradiance Atlas. */
  readonly irradianceTextureNode: AtlasTexNode;
  /** Sample trilinear multi-bounce 3D Radiance Cascades GI at any world `(pos, normal)` in TSL! */
  sampleGI: (worldPos: Vec3Node, worldNormal: Vec3Node, giIntensity: FloatNode) => Vec3Node;
  /** Run GPU voxelization + Cascade 2 -> Cascade 1 -> Cascade 0 merge (scrub-safe with 3-bounce warm-up!). */
  update: (t: number, params: RadianceCascadesStepParams) => void;
  getDiagnostics: () => RadianceCascadesDiagnostics;
  dispose: () => void;
}

// ============================================================================
// PURE CPU MATH HELPERS (Unit-tested in `src/neural/neural.test.ts`)
// ============================================================================

/** Convert world `(x, y, z)` to normalized volume coordinates `[0..1]^3`. */
export function worldToRcUVW(x: number, y: number, z: number): [number, number, number] {
  return [
    (x - RC_WORLD_MIN[0]) / RC_WORLD_SIZE[0],
    (y - RC_WORLD_MIN[1]) / RC_WORLD_SIZE[1],
    (z - RC_WORLD_MIN[2]) / RC_WORLD_SIZE[2],
  ];
}

/** Map 3D grid index `(ix, iy, iz)` into packed 2D atlas UV `[0..1]^2`. */
export function gridIndexToAtlasUV(
  ix: number,
  iy: number,
  iz: number,
  dim: readonly [number, number, number],
  tiles: readonly [number, number],
): [number, number] {
  const tileX = iz % tiles[0];
  const tileY = Math.floor(iz / tiles[0]);
  const atlasW = dim[0] * tiles[0];
  const atlasH = dim[1] * tiles[1];
  return [(tileX * dim[0] + ix + 0.5) / atlasW, (tileY * dim[1] + iy + 0.5) / atlasH];
}

/** Decode octahedral UV `[0..1]^2` into a unit 3D direction vector (CPU reference twin). */
export function octahedralDecodeCPU(u: number, v: number): [number, number, number] {
  const fx = u * 2.0 - 1.0;
  const fy = v * 2.0 - 1.0;
  let nx = fx;
  let ny = fy;
  const nz = 1.0 - Math.abs(fx) - Math.abs(fy);
  if (nz < 0.0) {
    const ox = (1.0 - Math.abs(fy)) * (fx >= 0.0 ? 1.0 : -1.0);
    const oy = (1.0 - Math.abs(fx)) * (fy >= 0.0 ? 1.0 : -1.0);
    nx = ox;
    ny = oy;
  }
  const len = Math.hypot(nx, ny, nz) || 1.0;
  return [nx / len, ny / len, nz / len];
}

/** Encode a unit 3D direction vector into octahedral UV `[0..1]^2` (CPU reference twin). */
export function octahedralEncodeCPU(dx: number, dy: number, dz: number): [number, number] {
  const sum = Math.abs(dx) + Math.abs(dy) + Math.abs(dz) || 1.0;
  let px = dx / sum;
  let py = dy / sum;
  if (dz < 0.0) {
    const ox = (1.0 - Math.abs(py)) * (px >= 0.0 ? 1.0 : -1.0);
    const oy = (1.0 - Math.abs(px)) * (py >= 0.0 ? 1.0 : -1.0);
    px = ox;
    py = oy;
  }
  return [px * 0.5 + 0.5, py * 0.5 + 0.5];
}

// ============================================================================
// PORTABLE TSL PACKED 3D ATLAS & OCTAHEDRAL HELPERS (WebGPU WGSL + WebGL2 GLSL)
// ============================================================================

/** Decode octahedral UV in `[0..1]^2` into a unit 3D direction vector in TSL. */
function octahedralDecodeTSL(octUV: Vec2Node) {
  const f = octUV.mul(2.0).sub(1.0);
  const nz = float(1.0).sub(abs(f.x)).sub(abs(f.y));
  const t = max(nz.negate(), 0.0);
  const sx = mix(float(1.0), float(-1.0), step(0.0, f.x));
  const sy = mix(float(1.0), float(-1.0), step(0.0, f.y));
  const nx = f.x.add(sx.mul(t));
  const ny = f.y.add(sy.mul(t));
  return normalize(vec3(nx, ny, nz));
}

/**
 * Manual trilinear lookup in a 2D-packed 3D volume atlas (`dim = [DX, DY, DZ]`, `tiles = [TX, TY]`).
 * Clamps XY inside each Z-tile by half a texel so bilinear filtering NEVER bleeds across slices!
 */
function samplePacked3DAtlas(
  atlasTexNode: AtlasTexNode,
  uvw: Vec3Node,
  dim: readonly [number, number, number],
  tiles: readonly [number, number],
) {
  const dx = float(dim[0]);
  const dy = float(dim[1]);
  const dz = float(dim[2]);
  const txCount = float(tiles[0]);
  const tyCount = float(tiles[1]);

  const uSafe = clamp(uvw.x, float(0.5 / dim[0]), float(1.0 - 0.5 / dim[0]));
  const vSafe = clamp(uvw.y, float(0.5 / dim[1]), float(1.0 - 0.5 / dim[1]));
  const zf = clamp(uvw.z.mul(dz.sub(1.0)), 0.0, dz.sub(1.001));
  const z0 = floor(zf);
  const z1 = min(z0.add(1.0), dz.sub(1.0));
  const fz = zf.sub(z0);

  const tx0 = mod(z0, txCount);
  const ty0 = floor(z0.div(txCount));
  const uv0 = vec2(tx0.add(uSafe).div(txCount), ty0.add(vSafe).div(tyCount));

  const tx1 = mod(z1, txCount);
  const ty1 = floor(z1.div(txCount));
  const uv1 = vec2(tx1.add(uSafe).div(txCount), ty1.add(vSafe).div(tyCount));

  const s0 = atlasTexNode.sample(uv0);
  const s1 = atlasTexNode.sample(uv1);
  return mix(s0, s1, fz);
}

/**
 * Sample a specific angular bin `(octIx, octIy)` from a packed Cascade atlas (`probes`, `tiles`, `octDim`)
 * at a continuous 3D probe coordinate `probeF = vec3(px, py, pz)` using manual trilinear interpolation
 * across the 8 neighboring probes (zero cross-probe bleeding, zero raytracing noise!).
 */
function sampleCascadeProbeDir(
  atlasTexNode: AtlasTexNode,
  probeF: Vec3Node,
  octIx: FloatNode,
  octIy: FloatNode,
  probes: readonly [number, number, number],
  tiles: readonly [number, number],
  octDim: number,
) {
  const pxMax = float(probes[0] - 1);
  const pyMax = float(probes[1] - 1);
  const pzMax = float(probes[2] - 1);
  const pClamped = vec3(
    clamp(probeF.x, 0.0, pxMax),
    clamp(probeF.y, 0.0, pyMax),
    clamp(probeF.z, 0.0, pzMax),
  );
  const p0 = floor(pClamped);
  const p1 = vec3(
    min(p0.x.add(1.0), pxMax),
    min(p0.y.add(1.0), pyMax),
    min(p0.z.add(1.0), pzMax),
  );
  const f = pClamped.sub(p0);

  const txCount = float(tiles[0]);
  const atlasW = float(probes[0] * tiles[0] * octDim);
  const atlasH = float(probes[1] * tiles[1] * octDim);
  const oDim = float(octDim);

  const tapProbe = (ix: FloatNode, iy: FloatNode, iz: FloatNode) => {
    const tX = mod(iz, txCount);
    const tY = floor(iz.div(txCount));
    const pixelX = tX.mul(float(probes[0])).add(ix).mul(oDim).add(octIx).add(0.5);
    const pixelY = tY.mul(float(probes[1])).add(iy).mul(oDim).add(octIy).add(0.5);
    return atlasTexNode.sample(vec2(pixelX.div(atlasW), pixelY.div(atlasH)));
  };

  // Trilinear across 8 surrounding probes for smooth, shimmer-free cascade merging!
  const c000 = tapProbe(p0.x, p0.y, p0.z);
  const c100 = tapProbe(p1.x, p0.y, p0.z);
  const c010 = tapProbe(p0.x, p1.y, p0.z);
  const c110 = tapProbe(p1.x, p1.y, p0.z);
  const c001 = tapProbe(p0.x, p0.y, p1.z);
  const c101 = tapProbe(p1.x, p0.y, p1.z);
  const c011 = tapProbe(p0.x, p1.y, p1.z);
  const c111 = tapProbe(p1.x, p1.y, p1.z);

  const c00 = mix(c000, c100, f.x);
  const c10 = mix(c010, c110, f.x);
  const c01 = mix(c001, c101, f.x);
  const c11 = mix(c011, c111, f.x);
  const c0 = mix(c00, c10, f.y);
  const c1 = mix(c01, c11, f.y);
  return mix(c0, c1, f.z);
}

/**
 * Create the Real-Time 3-Level 3D Voxel Radiance Cascades Global Illumination Solver.
 * Runs 100% on 2D HalfFloat `RenderTarget` atlases -> works cleanly on BOTH WebGPU and WebGL2!
 */
export function createRadianceCascades3D(
  renderer: THREE.WebGPURenderer,
  isSoftwareGl: boolean,
): RadianceCascades3D {
  const makeAtlasRT = (w: number, h: number, nearest = false) =>
    new THREE.RenderTarget(w, h, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: nearest ? THREE.NearestFilter : THREE.LinearFilter,
      magFilter: nearest ? THREE.NearestFilter : THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    });

  // 1. Dynamic 3D Voxel Scene Volume (48x32x96 packed into 576x256)
  const voxelRT = makeAtlasRT(RC_VOXEL_ATLAS_W, RC_VOXEL_ATLAS_H, false);
  // 2. Cascade 2 Far Field (6x4x12 probes x 8x8 dirs -> 192x96, nearest taps for angular bins)
  const cascade2RT = makeAtlasRT(RC_C2_ATLAS_W, RC_C2_ATLAS_H, true);
  // 3. Cascade 1 Mid Field (12x8x24 probes x 4x4 dirs -> 288x128, nearest taps for angular bins)
  const cascade1RT = makeAtlasRT(RC_C1_ATLAS_W, RC_C1_ATLAS_H, true);
  // 4. Cascade 0 Near Field -> Final 3D Irradiance Volume (24x16x48 -> 192x96, ping-pong for multi-bounce!)
  const cascade0RTs = [
    makeAtlasRT(RC_C0_ATLAS_W, RC_C0_ATLAS_H, false),
    makeAtlasRT(RC_C0_ATLAS_W, RC_C0_ATLAS_H, false),
  ];

  const voxelTexNode = texture(voxelRT.texture);
  const cascade2TexNode = texture(cascade2RT.texture);
  const cascade1TexNode = texture(cascade1RT.texture);
  const prevIrradianceTexNode = texture(cascade0RTs[0].texture);
  const outputIrradianceTexNode = texture(cascade0RTs[1].texture);

  // Live Uniforms driven each frame from `sequencer.ts`
  const uFluorescentK = uniform(1.0);
  const uEclipseMix = uniform(0.0);
  const uHallExpansion = uniform(0.0);
  const uOrbPos = uniform(new THREE.Vector3(20.5, 9.6, -24.0));
  const uOrbGlow = uniform(0.0);
  const uSphereGi = uniform(0.0);
  const uBloodEmitter = uniform(new THREE.Vector4(-1.8, 3.2, 0.0, 0.0)); // x, z, radius, crimsonBleed
  const uThroneVisible = uniform(1.0);
  const uAct1EmissiveGain = uniform(1.0);
  const uBounceEnable = uniform(0.0); // 0 on first warmup clear, 1 on subsequent multi-bounce passes

  // Up to 6 dynamic moving actor capsule occluders (Justice Lady + 5 nearby cultists)
  const actorUniforms = Array.from({ length: RC_MAX_ACTOR_OCCLUDERS }, () =>
    uniform(new THREE.Vector4(0, -100, 0, 0.01)),
  );

  // Helper: convert world position -> normalized UVW in [0..1]^3
  const worldToUVWTSL = (wp: Vec3Node) =>
    vec3(
      wp.x.sub(float(RC_WORLD_MIN[0])).div(float(RC_WORLD_SIZE[0])),
      wp.y.sub(float(RC_WORLD_MIN[1])).div(float(RC_WORLD_SIZE[1])),
      wp.z.sub(float(RC_WORLD_MIN[2])).div(float(RC_WORLD_SIZE[2])),
    );

  // Helper: Painting 2 directional sky + 21.6m Planetary Eclipse radiance when a ray exits the volume!
  const evalFarSkyRadiance = (dir: Vec3Node) => {
    const eclDir = normalize(uOrbPos.sub(vec3(0.0, 2.0, -4.0)));
    const towardOrb = pow(max(dot(dir, eclDir), 0.0), 5.0);
    const horizonBand = exp(abs(dir.y.sub(0.04)).mul(-11.0));
    const upperSky = smoothstep(-0.08, 0.55, dir.y);

    // Painting 2 oxidized moss-green planetary orb + luminous horizon seam (dims strongly during Act III blood-bleed so crimson floor GI dominates!)
    const act3SkyDim = float(1.0).sub(uBloodEmitter.w.mul(0.90));
    const eclipseSkyCol = vec3(0.14, 0.24, 0.09)
      .mul(upperSky.mul(0.55).add(0.20))
      .add(vec3(0.46, 0.62, 0.34).mul(horizonBand).mul(0.75))
      .add(vec3(0.95, 1.55, 0.52).mul(towardOrb).mul(uOrbGlow.mul(1.85).add(0.25)))
      .mul(uEclipseMix)
      .mul(act3SkyDim);

    // Act I cold high-altitude night-sky trickle through open atrium slits (zeroed when baked GI owns Act I)
    const act1SlitSky = vec3(0.025, 0.032, 0.042)
      .mul(upperSky)
      .mul(float(1.0).sub(uEclipseMix))
      .mul(uAct1EmissiveGain);

    return eclipseSkyCol.add(act1SlitSky);
  };

  // ============================================================================
  // PASS 1: DYNAMIC GPU 3D VOXELIZATION + MULTI-BOUNCE FEEDBACK (`576 x 256`)
  // Output RGBA = (emissive + bouncedRadiance RGB, opticalDensity/Opacity A)
  // ============================================================================
  const voxelMat = new THREE.NodeMaterial();
  voxelMat.depthTest = false;
  voxelMat.depthWrite = false;
  voxelMat.toneMapped = false;

  const voxelFn = Fn(() => {
    const p = uv();
    const px = floor(p.x.mul(float(RC_VOXEL_ATLAS_W)));
    const py = floor(p.y.mul(float(RC_VOXEL_ATLAS_H)));

    const ix = mod(px, float(RC_VOXEL_DIM[0]));
    const iy = mod(py, float(RC_VOXEL_DIM[1]));
    const tileX = floor(px.div(float(RC_VOXEL_DIM[0])));
    const tileY = floor(py.div(float(RC_VOXEL_DIM[1])));
    const iz = tileY.mul(float(RC_VOXEL_TILES[0])).add(tileX);

    const uvw = vec3(
      ix.add(0.5).div(float(RC_VOXEL_DIM[0])),
      iy.add(0.5).div(float(RC_VOXEL_DIM[1])),
      iz.add(0.5).div(float(RC_VOXEL_DIM[2])),
    );
    const wp = vec3(
      uvw.x.mul(float(RC_WORLD_SIZE[0])).add(float(RC_WORLD_MIN[0])),
      uvw.y.mul(float(RC_WORLD_SIZE[1])).add(float(RC_WORLD_MIN[1])),
      uvw.z.mul(float(RC_WORLD_SIZE[2])).add(float(RC_WORLD_MIN[2])),
    );

    const chamberPresence = float(1.0).sub(smoothstep(0.14, 0.88, uEclipseMix));
    const expandX = uHallExpansion.mul(22.0);
    const expandY = uHallExpansion.mul(16.0);
    const absX = abs(wp.x);

    // --- A. STATIC & RECEDING ARCHITECTURAL OCCLUDERS ---
    // 1. Eroded brutalist colonnade pier rows at x = ±(6.35 + expandX), spacing 4.85m along Z!
    //    Piers solidly block central light so deep side alcoves behind them plunge into ink-black!
    const pierXDist = abs(absX.sub(float(6.35).add(expandX)));
    const pierZPhase = abs(mod(wp.z.add(34.0).add(2.425), 4.85).sub(2.425));
    const pierOcc = smoothstep(1.18, 0.72, pierXDist)
      .mul(smoothstep(1.05, 0.62, pierZPhase))
      .mul(step(wp.y, 5.85))
      .mul(step(-35.5, wp.z));

    // 2. Outer alcove walls at x = ±(11.0 + expandX)
    const outerWallOcc = smoothstep(float(10.3).add(expandX), float(10.95).add(expandX), absX)
      .mul(step(wp.y, 6.2));

    // 3. Low oppressive 5.8m side-aisle soffits (x >= 4.55 + expandX)
    const soffitOcc = smoothstep(float(4.35).add(expandX), float(4.85).add(expandX), absX)
      .mul(smoothstep(5.35, 5.65, wp.y))
      .mul(smoothstep(6.45, 6.05, wp.y));

    // 4. Central 15.5m atrium chasm walls (x in [4.55..5.35] + expandX, y in [5.8..15.6])
    //    with carved openings at high clerestory light-slits (y in [10.4..13.8])!
    const chasmX = smoothstep(0.55, 0.15, abs(absX.sub(float(4.88).add(expandX))));
    const slitZPhase = abs(mod(wp.z.add(26.0).add(3.6), 7.2).sub(3.6));
    const isSlitWindow = smoothstep(0.65, 0.25, slitZPhase)
      .mul(smoothstep(10.2, 10.6, wp.y))
      .mul(smoothstep(14.0, 13.6, wp.y));
    const chasmWallOcc = chasmX
      .mul(smoothstep(5.6, 6.1, wp.y))
      .mul(float(1.0).sub(isSlitWindow.mul(0.95)));

    // 5. High atrium ceiling slab at y = 15.4 + expandY
    const roofOcc = smoothstep(float(14.85).add(expandY), float(15.45).add(expandY), wp.y);

    // 6. Far back bulkhead at z = -38m with open Dark Portal doorway (|x| < 2.9, y < 7.2)
    const backZ = smoothstep(-36.8, -37.7, wp.z);
    const inPortalDoor = step(absX, 2.95).mul(step(wp.y, 7.25));
    const backWallOcc = backZ.mul(float(1.0).sub(inPortalDoor));

    const chamberOcc = clamp(
      max(max(max(pierOcc, outerWallOcc), max(soffitOcc, chasmWallOcc)), max(roofOcc, backWallOcc)),
      0.0,
      1.0,
    ).mul(chamberPresence);

    // 7. Persistent Dark Portal monolithic arch jambs & header (z ~ -36m .. -39m)
    const portalZ = smoothstep(1.3, 0.6, abs(wp.z.add(mix(float(38.0), float(34.0), uEclipseMix))));
    const portalJamb = smoothstep(0.65, 0.25, abs(absX.sub(3.4))).mul(step(wp.y, 8.2));
    const portalHeader = step(absX, 4.1).mul(smoothstep(7.2, 7.6, wp.y)).mul(smoothstep(8.6, 8.1, wp.y));
    const portalOcc = portalZ.mul(max(portalJamb, portalHeader));

    // 8. Monolith Throne + stepped dais at (0, 0..1.9, -5.5)
    const throneOcc = smoothstep(1.45, 0.95, absX)
      .mul(smoothstep(1.15, 0.72, abs(wp.z.add(5.55))))
      .mul(smoothstep(2.15, 1.55, wp.y))
      .mul(uThroneVisible);

    // 9. Concrete / mirror floor bounce plane at y <= 0.55m
    const floorOcc = smoothstep(0.62, 0.22, wp.y);

    // 10. Dynamic moving actor capsule occluders (Justice Lady + up to 5 active cultists)
    const actorOcc = float(0.0).toVar();
    for (let i = 0; i < RC_MAX_ACTOR_OCCLUDERS; i++) {
      const a = actorUniforms[i];
      const dXZ = length(vec2(wp.x.sub(a.x), wp.z.sub(a.z)));
      const dY = abs(wp.y.sub(a.y));
      const cap = smoothstep(a.w.add(0.32), a.w.mul(0.5), dXZ)
        .mul(smoothstep(0.95, 0.55, dY))
        .mul(step(0.08, a.w));
      actorOcc.assign(max(actorOcc, cap));
    }

    const solidOpacity = clamp(
      max(max(max(chamberOcc, portalOcc), max(throneOcc, floorOcc)), actorOcc),
      0.0,
      1.0,
    );

    // Surface diffuse albedo for physically plausible multi-bounce reflection
    const baseStoneAlbedo = vec3(0.36, 0.38, 0.41);
    const eclipseFloorAlbedo = vec3(0.18, 0.28, 0.12);
    const surfaceAlbedo = mix(
      mix(baseStoneAlbedo, eclipseFloorAlbedo, uEclipseMix.mul(floorOcc)),
      vec3(0.12, 0.13, 0.14),
      actorOcc.mul(0.75),
    );

    // --- B. REAL VOLUMETRIC EMISSIVE LIGHT SOURCES STAMPED DIRECTLY INTO VOXELS ---
    // 1. Crooked Overhead Fluorescent Tube (-0.22, 5.05, -4.85, tilted bar length ~2.1m)
    const tubeRel = wp.sub(vec3(-0.22, 5.05, -4.85));
    const tubeAlong = clamp(tubeRel.z, -1.05, 1.05);
    const tubeDist = length(vec3(tubeRel.x.sub(tubeAlong.mul(0.24)), tubeRel.y.sub(tubeAlong.mul(0.12)), tubeRel.z.sub(tubeAlong)));
    const tubeGlow = exp(tubeDist.mul(tubeDist).mul(-1.9)).mul(uFluorescentK).mul(uAct1EmissiveGain);
    const tubeEmissive = vec3(12.2, 12.9, 13.8).mul(tubeGlow);

    // Floor direct illumination pool beneath the overhead fluorescent spotlight so floor bounces real light up onto piers!
    const spotFloorDist = length(vec2(wp.x.mul(0.95), wp.z.add(4.85)));
    const spotFloorDirect = exp(spotFloorDist.mul(spotFloorDist).mul(-0.052))
      .mul(smoothstep(5.4, 4.2, absX))
      .mul(floorOcc)
      .mul(uFluorescentK)
      .mul(chamberPresence)
      .mul(uAct1EmissiveGain);
    const spotBounceSeed = vec3(2.85, 3.00, 3.20).mul(spotFloorDirect);

    // 2. High Clerestory Light-Slits (x = ±4.52, y = 10.4..13.8m) -> cold slate-blue shafts!
    const slitProx = smoothstep(0.95, 0.15, abs(absX.sub(float(4.52).add(expandX))))
      .mul(isSlitWindow)
      .mul(uAct1EmissiveGain);
    const slitEmissive = vec3(3.2, 3.8, 4.65).mul(slitProx).mul(chamberPresence);

    // 3. Unseen Sphere of the Universe (0.35, 1.62, -1.6) — restrained silver-halide pulse in Shots 03/06
    const sphereDist = length(wp.sub(vec3(0.35, 1.62, -1.6)));
    const sphereEmissive = vec3(1.65, 1.80, 2.0)
      .mul(exp(sphereDist.mul(sphereDist).mul(-1.15)))
      .mul(uSphereGi);

    // 4. 21.6m Planetary Eclipse Orb (when near/inside volume in Shot 07, plus far-sky bounce in Shots 08-12!)
    const orbDist = length(wp.sub(uOrbPos));
    const orbNearEmissive = vec3(3.4, 5.6, 1.8)
      .mul(exp(orbDist.mul(-0.22)))
      .mul(uOrbGlow)
      .mul(float(1.0).sub(uBloodEmitter.w.mul(0.90)));

    // 5. Shot 10-12 Arterial Crimson Blood Pool (`uBloodEmitter = (x, z, radius, crimsonBleed)`)
    //    Stamps vivid pure arterial red upward bounce radiance directly into floor voxels!
    const bDist = length(vec2(wp.x.sub(uBloodEmitter.x), wp.z.sub(uBloodEmitter.y)));
    const bRad = max(uBloodEmitter.z, 0.05);
    const bloodDisk = float(1.0)
      .sub(smoothstep(bRad.mul(0.22), bRad.mul(1.65), bDist))
      .mul(step(0.05, uBloodEmitter.z))
      .mul(smoothstep(2.15, 0.10, wp.y));
    const bloodEmissive = vec3(34.0, 0.02, 0.02)
      .mul(bloodDisk)
      .mul(max(uBloodEmitter.w, 0.72));

    // --- C. TRUE MULTI-BOUNCE TEMPORAL FEEDBACK (Infinite-Bounce Energy-Conserving GI!) ---
    const prevIrr = samplePacked3DAtlas(prevIrradianceTexNode, uvw, RC_C0_PROBES, RC_C0_TILES).rgb;
    const multiBounce = prevIrr
      .mul(surfaceAlbedo)
      .mul(float(RC_MULTI_BOUNCE_GAIN))
      .mul(solidOpacity)
      .mul(uBounceEnable);

    const totalEmissive = tubeEmissive
      .add(spotBounceSeed)
      .add(slitEmissive)
      .add(sphereEmissive)
      .add(orbNearEmissive)
      .add(bloodEmissive)
      .add(multiBounce);

    // Optical density: solid walls/piers block strongly, emissive air sources contribute radiance without blocking!
    const emissivePresence = clamp(tubeGlow.add(slitProx).add(bloodDisk).mul(0.85), 0.0, 1.0);
    const finalOpacity = clamp(max(solidOpacity, emissivePresence.mul(0.45)), 0.0, 1.0);

    return vec4(totalEmissive, finalOpacity);
  });

  voxelMat.fragmentNode = voxelFn();

  // Helper: march `stepCount` steps along ray `[tStart .. tEnd]` through 3D voxel atlas
  const marchVoxelInterval = (
    originW: Vec3Node,
    dir: Vec3Node,
    tStart: number,
    tEnd: number,
    stepCount: number,
    stepSigma: number,
  ) => {
    const dt = (tEnd - tStart) / stepCount;
    const accum = vec3(0.0, 0.0, 0.0).toVar();
    const trans = float(1.0).toVar();

    for (let s = 0; s < stepCount; s++) {
      const tMid = float(tStart + (s + 0.5) * dt);
      const sp = originW.add(dir.mul(tMid));
      const uvw = worldToUVWTSL(sp);
      const inBounds = step(0.0, uvw.x)
        .mul(step(uvw.x, 1.0))
        .mul(step(0.0, uvw.y))
        .mul(step(uvw.y, 1.0))
        .mul(step(0.0, uvw.z))
        .mul(step(uvw.z, 1.0));

      const vox = samplePacked3DAtlas(voxelTexNode, uvw, RC_VOXEL_DIM, RC_VOXEL_TILES);
      const alpha = float(1.0).sub(exp(vox.w.mul(float(-dt * stepSigma)))).mul(inBounds);
      accum.addAssign(vox.rgb.mul(alpha).mul(trans));
      trans.mulAssign(float(1.0).sub(alpha));
    }

    return { radiance: accum, transmittance: trans };
  };

  // ============================================================================
  // PASS 2: CASCADE 2 — FAR FIELD (`6x4x12` probes, `8x8` dirs, `[6.0..42.0m]`)
  // ============================================================================
  const cascade2Mat = new THREE.NodeMaterial();
  cascade2Mat.depthTest = false;
  cascade2Mat.depthWrite = false;
  cascade2Mat.toneMapped = false;

  const cascade2Fn = Fn(() => {
    const p = uv();
    const px = floor(p.x.mul(float(RC_C2_ATLAS_W)));
    const py = floor(p.y.mul(float(RC_C2_ATLAS_H)));

    const octIx = mod(px, float(RC_C2_OCT));
    const octIy = mod(py, float(RC_C2_OCT));
    const probeCellX = floor(px.div(float(RC_C2_OCT)));
    const probeCellY = floor(py.div(float(RC_C2_OCT)));

    const ix = mod(probeCellX, float(RC_C2_PROBES[0]));
    const iy = mod(probeCellY, float(RC_C2_PROBES[1]));
    const tileX = floor(probeCellX.div(float(RC_C2_PROBES[0])));
    const tileY = floor(probeCellY.div(float(RC_C2_PROBES[1])));
    const iz = tileY.mul(float(RC_C2_TILES[0])).add(tileX);

    const originW = vec3(
      ix.add(0.5).div(float(RC_C2_PROBES[0])).mul(float(RC_WORLD_SIZE[0])).add(float(RC_WORLD_MIN[0])),
      iy.add(0.5).div(float(RC_C2_PROBES[1])).mul(float(RC_WORLD_SIZE[1])).add(float(RC_WORLD_MIN[1])),
      iz.add(0.5).div(float(RC_C2_PROBES[2])).mul(float(RC_WORLD_SIZE[2])).add(float(RC_WORLD_MIN[2])),
    );

    const dir = octahedralDecodeTSL(
      vec2(octIx.add(0.5).div(float(RC_C2_OCT)), octIy.add(0.5).div(float(RC_C2_OCT))),
    );

    const steps = isSoftwareGl ? 6 : 10;
    const hit = marchVoxelInterval(originW, dir, 6.0, 42.0, steps, 0.55);
    const sky = evalFarSkyRadiance(dir);
    const finalRad = hit.radiance.add(sky.mul(hit.transmittance));
    return vec4(finalRad, hit.transmittance);
  });

  cascade2Mat.fragmentNode = cascade2Fn();

  // ============================================================================
  // PASS 3: CASCADE 1 — MID FIELD (`12x8x24` probes, `4x4` dirs, `[1.6..6.2m]`)
  // Marches near-mid interval and trilinearly merges 2x2 angular bins from Cascade 2!
  // ============================================================================
  const cascade1Mat = new THREE.NodeMaterial();
  cascade1Mat.depthTest = false;
  cascade1Mat.depthWrite = false;
  cascade1Mat.toneMapped = false;

  const cascade1Fn = Fn(() => {
    const p = uv();
    const px = floor(p.x.mul(float(RC_C1_ATLAS_W)));
    const py = floor(p.y.mul(float(RC_C1_ATLAS_H)));

    const octIx = mod(px, float(RC_C1_OCT));
    const octIy = mod(py, float(RC_C1_OCT));
    const probeCellX = floor(px.div(float(RC_C1_OCT)));
    const probeCellY = floor(py.div(float(RC_C1_OCT)));

    const ix = mod(probeCellX, float(RC_C1_PROBES[0]));
    const iy = mod(probeCellY, float(RC_C1_PROBES[1]));
    const tileX = floor(probeCellX.div(float(RC_C1_PROBES[0])));
    const tileY = floor(probeCellY.div(float(RC_C1_PROBES[1])));
    const iz = tileY.mul(float(RC_C1_TILES[0])).add(tileX);

    const originW = vec3(
      ix.add(0.5).div(float(RC_C1_PROBES[0])).mul(float(RC_WORLD_SIZE[0])).add(float(RC_WORLD_MIN[0])),
      iy.add(0.5).div(float(RC_C1_PROBES[1])).mul(float(RC_WORLD_SIZE[1])).add(float(RC_WORLD_MIN[1])),
      iz.add(0.5).div(float(RC_C1_PROBES[2])).mul(float(RC_WORLD_SIZE[2])).add(float(RC_WORLD_MIN[2])),
    );

    const dir = octahedralDecodeTSL(
      vec2(octIx.add(0.5).div(float(RC_C1_OCT)), octIy.add(0.5).div(float(RC_C1_OCT))),
    );

    const steps = isSoftwareGl ? 4 : 6;
    const hit = marchVoxelInterval(originW, dir, 1.6, 6.2, steps, 0.92);

    // Map Cascade 1 probe center into Cascade 2 continuous probe space and average its 2x2 child rays!
    const c2ProbeF = vec3(
      ix.add(0.5).mul(0.5).sub(0.5),
      iy.add(0.5).mul(0.5).sub(0.5),
      iz.add(0.5).mul(0.5).sub(0.5),
    );
    const oxBase = octIx.mul(2.0);
    const oyBase = octIy.mul(2.0);

    const f00 = sampleCascadeProbeDir(cascade2TexNode, c2ProbeF, oxBase, oyBase, RC_C2_PROBES, RC_C2_TILES, RC_C2_OCT);
    const f10 = sampleCascadeProbeDir(cascade2TexNode, c2ProbeF, oxBase.add(1.0), oyBase, RC_C2_PROBES, RC_C2_TILES, RC_C2_OCT);
    const f01 = sampleCascadeProbeDir(cascade2TexNode, c2ProbeF, oxBase, oyBase.add(1.0), RC_C2_PROBES, RC_C2_TILES, RC_C2_OCT);
    const f11 = sampleCascadeProbeDir(cascade2TexNode, c2ProbeF, oxBase.add(1.0), oyBase.add(1.0), RC_C2_PROBES, RC_C2_TILES, RC_C2_OCT);
    const farMerged = f00.add(f10).add(f01).add(f11).mul(0.25);

    const mergedRgb = hit.radiance.add(farMerged.rgb.mul(hit.transmittance));
    const mergedT = hit.transmittance.mul(farMerged.a);
    return vec4(mergedRgb, mergedT);
  });

  cascade1Mat.fragmentNode = cascade1Fn();

  // ============================================================================
  // PASS 4: CASCADE 0 — NEAR FIELD (`24x16x48` probes -> Final 3D Irradiance Atlas `192 x 96`)
  // Integrates 2x2 near-field octahedral rays [0.15..1.8m] + trilinearly merged Cascade 1!
  // Stores RGB = spherical diffuse irradiance, A = vertical directional bias (upper vs lower)!
  // ============================================================================
  const cascade0Mat = new THREE.NodeMaterial();
  cascade0Mat.depthTest = false;
  cascade0Mat.depthWrite = false;
  cascade0Mat.toneMapped = false;

  const cascade0Fn = Fn(() => {
    const p = uv();
    const px = floor(p.x.mul(float(RC_C0_ATLAS_W)));
    const py = floor(p.y.mul(float(RC_C0_ATLAS_H)));

    const ix = mod(px, float(RC_C0_PROBES[0]));
    const iy = mod(py, float(RC_C0_PROBES[1]));
    const tileX = floor(px.div(float(RC_C0_PROBES[0])));
    const tileY = floor(py.div(float(RC_C0_PROBES[1])));
    const iz = tileY.mul(float(RC_C0_TILES[0])).add(tileX);

    const originW = vec3(
      ix.add(0.5).div(float(RC_C0_PROBES[0])).mul(float(RC_WORLD_SIZE[0])).add(float(RC_WORLD_MIN[0])),
      iy.add(0.5).div(float(RC_C0_PROBES[1])).mul(float(RC_WORLD_SIZE[1])).add(float(RC_WORLD_MIN[1])),
      iz.add(0.5).div(float(RC_C0_PROBES[2])).mul(float(RC_WORLD_SIZE[2])).add(float(RC_WORLD_MIN[2])),
    );

    const c1ProbeF = vec3(
      ix.add(0.5).mul(0.5).sub(0.5),
      iy.add(0.5).mul(0.5).sub(0.5),
      iz.add(0.5).mul(0.5).sub(0.5),
    );

    const irrSum = vec3(0.0, 0.0, 0.0).toVar();
    const upLuma = float(0.0).toVar();
    const downLuma = float(0.0).toVar();
    const nearSteps = isSoftwareGl ? 3 : 4;

    // Integrate all 2x2 = 4 near-field octahedral quadrants (each merges its 2x2 Cascade 1 sub-bins -> 16 total!)
    for (let oy = 0; oy < 2; oy++) {
      for (let ox = 0; ox < 2; ox++) {
        const dir = octahedralDecodeTSL(vec2((ox + 0.5) * 0.5, (oy + 0.5) * 0.5));
        const hit = marchVoxelInterval(originW, dir, 0.15, 1.8, nearSteps, 1.25);

        const c1Ox = float(ox * 2);
        const c1Oy = float(oy * 2);
        const m00 = sampleCascadeProbeDir(cascade1TexNode, c1ProbeF, c1Ox, c1Oy, RC_C1_PROBES, RC_C1_TILES, RC_C1_OCT);
        const m10 = sampleCascadeProbeDir(cascade1TexNode, c1ProbeF, c1Ox.add(1.0), c1Oy, RC_C1_PROBES, RC_C1_TILES, RC_C1_OCT);
        const m01 = sampleCascadeProbeDir(cascade1TexNode, c1ProbeF, c1Ox, c1Oy.add(1.0), RC_C1_PROBES, RC_C1_TILES, RC_C1_OCT);
        const m11 = sampleCascadeProbeDir(cascade1TexNode, c1ProbeF, c1Ox.add(1.0), c1Oy.add(1.0), RC_C1_PROBES, RC_C1_TILES, RC_C1_OCT);
        const midMerged = m00.add(m10).add(m01).add(m11).mul(0.25);

        const rayRad = hit.radiance.add(midMerged.rgb.mul(hit.transmittance));
        irrSum.addAssign(rayRad);

        const lum = dot(rayRad, vec3(0.25, 0.65, 0.10));
        upLuma.addAssign(lum.mul(max(dir.y, 0.0)));
        downLuma.addAssign(lum.mul(max(dir.y.negate(), 0.0)));
      }
    }

    const finalIrr = irrSum.mul(0.25);
    const vertBias = upLuma.sub(downLuma).div(upLuma.add(downLuma).add(0.001)).mul(0.5).add(0.5);
    return vec4(finalIrr, clamp(vertBias, 0.0, 1.0));
  });

  cascade0Mat.fragmentNode = cascade0Fn();

  // Fullscreen pass rig
  const simScene = new THREE.Scene();
  const simCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const simQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), voxelMat);
  simQuad.frustumCulled = false;
  simScene.add(simQuad);

  let readC0Idx = 0;
  let lastUpdateT = -999;
  let totalWarmups = 0;
  let frameCount = 0;

  const runFullCascadePass = (enableMultiBounce: boolean) => {
    const prevRT = renderer.getRenderTarget();
    const writeC0Idx = 1 - readC0Idx;
    uBounceEnable.value = enableMultiBounce ? 1.0 : 0.0;
    prevIrradianceTexNode.value = cascade0RTs[readC0Idx].texture;

    // 1. Dynamic 3D Voxelization + Multi-Bounce Injection
    simQuad.material = voxelMat;
    renderer.setRenderTarget(voxelRT);
    renderer.render(simScene, simCam);

    // 2. Cascade 2 (Far Field)
    simQuad.material = cascade2Mat;
    renderer.setRenderTarget(cascade2RT);
    renderer.render(simScene, simCam);

    // 3. Cascade 1 (Mid Field merging Cascade 2)
    simQuad.material = cascade1Mat;
    renderer.setRenderTarget(cascade1RT);
    renderer.render(simScene, simCam);

    // 4. Cascade 0 (Near Field merging Cascade 1 -> Final 3D Irradiance Atlas)
    simQuad.material = cascade0Mat;
    renderer.setRenderTarget(cascade0RTs[writeC0Idx]);
    renderer.render(simScene, simCam);

    renderer.setRenderTarget(prevRT);
    readC0Idx = writeC0Idx;
    outputIrradianceTexNode.value = cascade0RTs[readC0Idx].texture;
  };

  console.info(
    `[3D RADIANCE CASCADES] initialized | voxels=${RC_VOXEL_DIM.join('x')} (${RC_VOXEL_ATLAS_W}x${RC_VOXEL_ATLAS_H}) | ` +
      `C2=${RC_C2_PROBES.join('x')}@${RC_C2_OCT}x${RC_C2_OCT} | C1=${RC_C1_PROBES.join('x')}@${RC_C1_OCT}x${RC_C1_OCT} | ` +
      `C0=${RC_C0_PROBES.join('x')} | bounce=${RC_MULTI_BOUNCE_GAIN}`,
  );

  const update: RadianceCascades3D['update'] = (t, params) => {
    uFluorescentK.value = params.fluorescentK;
    uEclipseMix.value = params.eclipseMix;
    uHallExpansion.value = params.hallExpansion;
    uOrbPos.value.set(params.orbPosX, params.orbPosY, params.orbPosZ);
    uOrbGlow.value = params.orbGlow;
    uSphereGi.value = params.sphereVisible ? 0.55 + params.sphereAudioEnergy * 0.95 : 0.0;
    uBloodEmitter.value.set(
      params.bloodCenterX,
      params.bloodCenterZ,
      params.bloodRadius,
      params.crimsonBleed,
    );
    uThroneVisible.value = params.throneVisible ? 1.0 : 0.0;
    uAct1EmissiveGain.value = params.act1BakedActive ? 0.0 : 1.0;

    for (let i = 0; i < RC_MAX_ACTOR_OCCLUDERS; i++) {
      if (i < params.actors.length) {
        const a = params.actors[i];
        actorUniforms[i].value.set(a.x, a.y, a.z, a.radius);
      } else {
        actorUniforms[i].value.set(0, -100, 0, 0.0);
      }
    }

    const jumped = lastUpdateT < -100 || Math.abs(t - lastUpdateT) > 0.25;
    if (jumped) {
      totalWarmups++;
      // Scrub-safe 3-bounce warm-up so seeking to ANY shot converges multi-bounce GI immediately!
      runFullCascadePass(false);
      runFullCascadePass(true);
      runFullCascadePass(true);
    } else if (!isSoftwareGl || frameCount % 2 === 0) {
      runFullCascadePass(true);
    }

    frameCount++;
    lastUpdateT = t;
  };

  /**
   * Sample smooth trilinear multi-bounce 3D Radiance Cascades GI at `(worldPos, worldNormal)`.
   * Gently nudges sample point +0.28m along `worldNormal` to prevent self-occlusion on solid walls/piers,
   * applies vertical directional hemisphere weighting from Cascade 0's encoded bias, and softly fades
   * to Eclipse sky ambient outside the `[-12..12] x [0..16] x [-40..24]` chamber bounds!
   */
  const sampleGI: RadianceCascades3D['sampleGI'] = (worldPos, worldNormal, giIntensity) => {
    const sampleP = worldPos.add(worldNormal.mul(0.28));
    const uvw = worldToUVWTSL(sampleP);

    const fadeX = smoothstep(0.0, 0.08, uvw.x).mul(smoothstep(1.0, 0.92, uvw.x));
    const fadeY = smoothstep(-0.02, 0.06, uvw.y).mul(smoothstep(1.0, 0.90, uvw.y));
    const fadeZ = smoothstep(0.0, 0.06, uvw.z).mul(smoothstep(1.0, 0.94, uvw.z));
    const insideFade = clamp(fadeX.mul(fadeY).mul(fadeZ), 0.0, 1.0);

    const packed = samplePacked3DAtlas(outputIrradianceTexNode, uvw, RC_C0_PROBES, RC_C0_TILES);
    const vertBias = packed.a.mul(2.0).sub(1.0); // +1 top-lit, -1 bottom-lit (floor/blood bounce!)
    const hemiWeight = clamp(float(0.76).add(worldNormal.y.mul(vertBias).mul(0.38)), 0.35, 1.28);

    // Outside chamber bounds during Painting 2 wide shots, blend seamlessly to far moss-green sky irradiance
    const outerEclipseIrr = vec3(0.14, 0.25, 0.08).mul(uOrbGlow.mul(0.80).add(0.25)).mul(uEclipseMix);
    const giRgb = mix(outerEclipseIrr, packed.rgb.mul(hemiWeight), insideFade);

    return giRgb.mul(giIntensity);
  };

  return {
    irradianceTextureNode: outputIrradianceTexNode,
    sampleGI,
    update,
    getDiagnostics: () => ({
      voxelDim: RC_VOXEL_DIM,
      c0Dim: RC_C0_PROBES,
      c1Dim: RC_C1_PROBES,
      c2Dim: RC_C2_PROBES,
      bounceGain: RC_MULTI_BOUNCE_GAIN,
      totalWarmups,
      frameCount,
    }),
    dispose: () => {
      voxelRT.dispose();
      cascade2RT.dispose();
      cascade1RT.dispose();
      cascade0RTs[0].dispose();
      cascade0RTs[1].dispose();
      simQuad.geometry.dispose();
      voxelMat.dispose();
      cascade2Mat.dispose();
      cascade1Mat.dispose();
      cascade0Mat.dispose();
    },
  };
}
