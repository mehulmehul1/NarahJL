import * as THREE from 'three/webgpu';
import {
  Fn,
  uv,
  attribute,
  texture,
  positionLocal,
  positionWorld,
  normalWorld,
  cameraPosition,
  vertexColor,
  color,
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
  tanh,
  atan,
  pow,
  exp,
  dot,
  normalize,
  fract,
  bumpMap,
} from 'three/tsl';
import {
  countProfileParams,
  evalLinear4,
  evalNeuralMaterial3D,
  evalNeuralDomainWarp,
  evalHybridNeuralPbr,
  type NeuralLayer4,
  type NeuralMaterialProfile,
  type Vec3Node,
  type FloatNode,
} from './mlpNodes';
import {
  FLUID_WORLD_X_MIN,
  FLUID_WORLD_Z_MIN,
  FLUID_WORLD_WIDTH,
  FLUID_WORLD_DEPTH,
  type HandwiredNeuralFluid,
} from './handwiredFluid';
import {
  decodeNtcPbr,
  decodeTriplanarNtcPbr,
  NTC_ECLIPSE_VOID_WEIGHTS,
  NTC_WHITE_LIMINAL_WEIGHTS,
  type NtcLoadedMaterial,
} from './ntcDecoder';
import {
  createJusticeLadyFacialPositionNode,
  type FaceAnchorBounds,
} from './facialRig';
import type { RadianceCascades3D } from './radianceCascades3D';
import type { SlicedPbrSet } from '../assets';
import type { FilmUniforms } from '../shaders';

// ============================================================================
// 10 COMPACT (< 1 KB EACH) NEURAL MATERIAL PROFILES (800 SCALAR PARAMS TOTAL)
// Used as living PBR-conditioned neural transformers in Hybrid Neural-Guided PBR!
// ============================================================================

export const NEURAL_WALL_CONCRETE: NeuralMaterialProfile = {
  name: 'NEURAL_WALL_CONCRETE',
  freqScale: 0.72,
  detailScale: 3.4,
  omega0: 2.35,
  layer1: {
    W: [
      0.86, -0.44, 0.58, 0.31,
      -0.51, 0.91, 0.37, -0.48,
      0.42, 0.63, -0.79, 0.29,
      -0.38, -0.54, 0.61, 0.74,
    ],
    b: [0.18, -0.24, 0.31, -0.15],
  },
  layer2: {
    W: [
      0.74, -0.52, 0.46, 0.28,
      0.49, 0.68, -0.57, -0.33,
      -0.61, 0.41, 0.77, -0.36,
      0.34, -0.58, 0.48, 0.72,
    ],
    b: [-0.08, 0.14, -0.11, 0.06],
  },
  layer3: {
    W: [
      0.68, 0.44, -0.51, 0.33,
      -0.46, 0.79, 0.54, -0.28,
      0.52, -0.37, 0.64, 0.45,
      0.39, 0.55, -0.42, 0.71,
    ],
    b: [0.05, 0.0, 0.12, 0.08],
  },
  microLayer: {
    W: [
      0.92, -0.61, 0.48, 0.37,
      -0.54, 0.88, -0.63, 0.44,
      0.62, 0.41, -0.84, -0.52,
      -0.49, 0.57, 0.68, 0.76,
    ],
    b: [0.12, -0.09, 0.15, -0.14],
  },
  albedoRange: [0.24, 0.68],
  roughnessRange: [0.68, 0.96],
  cavityRange: [0.46, 1.06],
  microAmp: 0.42,
};

export const NEURAL_PILLAR_STONE: NeuralMaterialProfile = {
  name: 'NEURAL_PILLAR_STONE',
  freqScale: 0.88,
  detailScale: 4.1,
  omega0: 2.65,
  layer1: {
    W: [
      0.95, -0.52, 0.61, -0.34,
      -0.48, 1.02, -0.43, 0.56,
      0.64, 0.41, -0.91, 0.49,
      -0.57, -0.64, 0.52, 0.84,
    ],
    b: [0.22, -0.31, 0.19, 0.08],
  },
  layer2: {
    W: [
      0.82, -0.63, 0.47, 0.35,
      0.56, 0.78, -0.68, -0.31,
      -0.59, 0.48, 0.84, -0.44,
      0.41, -0.66, 0.53, 0.79,
    ],
    b: [-0.12, 0.18, -0.07, -0.11],
  },
  layer3: {
    W: [
      0.75, 0.48, -0.58, 0.29,
      -0.52, 0.86, 0.61, -0.34,
      0.49, -0.44, 0.72, 0.41,
      0.46, 0.59, -0.51, 0.76,
    ],
    b: [0.02, -0.04, 0.18, 0.04],
  },
  microLayer: {
    W: [
      1.04, -0.68, 0.54, 0.42,
      -0.61, 0.96, -0.58, 0.49,
      0.58, 0.47, -0.92, -0.46,
      -0.53, 0.64, 0.71, 0.82,
    ],
    b: [-0.06, 0.11, -0.13, 0.09],
  },
  albedoRange: [0.30, 0.84],
  roughnessRange: [0.64, 0.96],
  cavityRange: [0.42, 1.08],
  microAmp: 0.48,
};

export const NEURAL_ECLIPSE_VOID: NeuralMaterialProfile = {
  name: 'NEURAL_ECLIPSE_VOID',
  freqScale: 0.46,
  detailScale: 2.1,
  omega0: 1.55,
  layer1: {
    W: [
      0.44, -0.28, 0.36, 0.22,
      -0.32, 0.51, 0.24, -0.34,
      0.29, 0.38, -0.46, 0.18,
      -0.26, -0.31, 0.42, 0.49,
    ],
    b: [-0.28, -0.19, 0.14, -0.32],
  },
  layer2: {
    W: [
      0.48, -0.31, 0.27, 0.19,
      0.32, 0.44, -0.35, -0.22,
      -0.39, 0.26, 0.51, -0.24,
      0.21, -0.37, 0.33, 0.46,
    ],
    b: [-0.36, -0.14, 0.22, -0.28],
  },
  layer3: {
    W: [
      0.52, 0.29, -0.34, 0.21,
      -0.31, 0.48, 0.33, -0.19,
      0.37, -0.25, 0.49, 0.28,
      0.27, 0.34, -0.29, 0.51,
    ],
    b: [-0.55, -0.24, 0.34, -0.45],
  },
  microLayer: {
    W: [
      0.58, -0.36, 0.31, 0.24,
      -0.34, 0.52, -0.39, 0.28,
      0.39, 0.26, -0.54, -0.31,
      -0.29, 0.38, 0.44, 0.51,
    ],
    b: [-0.22, -0.16, 0.18, -0.24],
  },
  albedoRange: [0.02, 0.14],
  roughnessRange: [0.76, 0.98],
  cavityRange: [0.20, 0.62],
  microAmp: 0.28,
};

export const NEURAL_WHITE_LIMINAL: NeuralMaterialProfile = {
  name: 'NEURAL_WHITE_LIMINAL',
  freqScale: 0.62,
  detailScale: 3.8,
  omega0: 1.85,
  layer1: {
    W: [
      0.54, -0.29, 0.37, 0.21,
      -0.33, 0.61, 0.24, -0.28,
      0.29, 0.42, -0.52, 0.19,
      -0.24, -0.35, 0.39, 0.48,
    ],
    b: [0.34, 0.22, -0.11, 0.28],
  },
  layer2: {
    W: [
      0.52, -0.34, 0.28, 0.19,
      0.31, 0.48, -0.38, -0.21,
      -0.41, 0.28, 0.53, -0.24,
      0.22, -0.39, 0.31, 0.47,
    ],
    b: [0.28, 0.16, -0.09, 0.24],
  },
  layer3: {
    W: [
      0.48, 0.31, -0.36, 0.22,
      -0.32, 0.54, 0.37, -0.19,
      0.38, -0.24, 0.49, 0.31,
      0.26, 0.39, -0.28, 0.46,
    ],
    b: [0.46, 0.08, -0.18, 0.38],
  },
  microLayer: {
    W: [
      0.64, -0.41, 0.33, 0.26,
      -0.37, 0.61, -0.43, 0.31,
      0.42, 0.29, -0.59, -0.34,
      -0.33, 0.39, 0.47, 0.52,
    ],
    b: [0.18, -0.04, 0.08, 0.16],
  },
  albedoRange: [0.68, 0.96],
  roughnessRange: [0.58, 0.88],
  cavityRange: [0.76, 1.06],
  microAmp: 0.26,
};

export const NEURAL_THRONE_MONOLITH: NeuralMaterialProfile = {
  name: 'NEURAL_THRONE_MONOLITH',
  freqScale: 1.15,
  detailScale: 5.2,
  omega0: 2.85,
  layer1: {
    W: [
      1.08, -0.59, 0.67, -0.42,
      -0.54, 1.12, -0.48, 0.63,
      0.71, 0.46, -0.98, 0.54,
      -0.63, -0.71, 0.58, 0.92,
    ],
    b: [-0.14, 0.26, -0.21, 0.11],
  },
  layer2: {
    W: [
      0.88, -0.68, 0.52, 0.39,
      0.61, 0.84, -0.73, -0.35,
      -0.64, 0.53, 0.89, -0.48,
      0.46, -0.71, 0.58, 0.85,
    ],
    b: [-0.16, 0.09, -0.14, -0.08],
  },
  layer3: {
    W: [
      0.82, 0.53, -0.62, 0.34,
      -0.58, 0.91, 0.66, -0.38,
      0.54, -0.48, 0.78, 0.46,
      0.51, 0.64, -0.55, 0.81,
    ],
    b: [-0.08, -0.06, 0.21, -0.04],
  },
  microLayer: {
    W: [
      1.12, -0.74, 0.59, 0.46,
      -0.66, 1.04, -0.63, 0.53,
      0.64, 0.51, -0.98, -0.51,
      -0.58, 0.69, 0.76, 0.88,
    ],
    b: [-0.09, 0.14, -0.16, 0.06],
  },
  albedoRange: [0.16, 0.56],
  roughnessRange: [0.58, 0.94],
  cavityRange: [0.34, 1.04],
  microAmp: 0.52,
};

export const NEURAL_FLOOR_GRIT: NeuralMaterialProfile = {
  name: 'NEURAL_FLOOR_GRIT',
  freqScale: 0.64,
  detailScale: 3.1,
  omega0: 2.25,
  layer1: {
    W: [
      0.82, -0.39, 0.55, 0.26,
      -0.46, 0.86, 0.34, -0.44,
      0.39, 0.58, -0.75, 0.31,
      -0.34, -0.49, 0.57, 0.69,
    ],
    b: [0.09, -0.17, 0.24, -0.12],
  },
  layer2: {
    W: [
      0.71, -0.48, 0.42, 0.25,
      0.46, 0.64, -0.52, -0.29,
      -0.56, 0.38, 0.72, -0.33,
      0.31, -0.54, 0.44, 0.67,
    ],
    b: [-0.11, 0.12, -0.08, 0.04],
  },
  layer3: {
    W: [
      0.64, 0.41, -0.48, 0.29,
      -0.43, 0.74, 0.51, -0.26,
      0.49, -0.34, 0.61, 0.42,
      0.36, 0.52, -0.39, 0.66,
    ],
    b: [-0.04, 0.02, 0.14, 0.02],
  },
  microLayer: {
    W: [
      0.88, -0.57, 0.44, 0.34,
      -0.51, 0.84, -0.59, 0.41,
      0.58, 0.38, -0.79, -0.48,
      -0.46, 0.53, 0.64, 0.72,
    ],
    b: [0.08, -0.07, 0.11, -0.09],
  },
  albedoRange: [0.16, 0.48],
  roughnessRange: [0.58, 0.94],
  cavityRange: [0.44, 1.04],
  microAmp: 0.44,
};

export const NEURAL_CHARCOAL_SKIN: NeuralMaterialProfile = {
  name: 'NEURAL_CHARCOAL_SKIN',
  freqScale: 4.8,
  detailScale: 21.5,
  omega0: 2.55,
  layer1: {
    W: [
      0.92, -0.49, 0.63, -0.36,
      -0.53, 0.98, -0.41, 0.58,
      0.66, 0.38, -0.89, 0.47,
      -0.54, -0.61, 0.49, 0.82,
    ],
    b: [-0.18, 0.24, -0.14, 0.19],
  },
  layer2: {
    W: [
      0.78, -0.59, 0.44, 0.32,
      0.53, 0.74, -0.64, -0.28,
      -0.56, 0.45, 0.81, -0.41,
      0.38, -0.62, 0.49, 0.75,
    ],
    b: [-0.09, -0.14, 0.16, -0.07],
  },
  layer3: {
    W: [
      0.72, 0.46, -0.54, 0.27,
      -0.49, 0.82, 0.58, -0.31,
      0.47, -0.41, 0.69, 0.38,
      0.43, 0.56, -0.48, 0.73,
    ],
    b: [-0.14, 0.04, 0.24, -0.06],
  },
  microLayer: {
    W: [
      0.98, -0.64, 0.51, 0.39,
      -0.58, 0.91, -0.55, 0.46,
      0.55, 0.44, -0.88, -0.43,
      -0.51, 0.61, 0.68, 0.78,
    ],
    b: [0.05, -0.08, 0.12, -0.11],
  },
  albedoRange: [0.22, 0.82],
  roughnessRange: [0.46, 0.94],
  cavityRange: [0.48, 1.08],
  microAmp: 0.46,
};

export const NEURAL_SAARI_FABRIC: NeuralMaterialProfile = {
  name: 'NEURAL_SAARI_FABRIC',
  freqScale: 7.4,
  detailScale: 34.0,
  omega0: 2.9,
  layer1: {
    W: [
      1.14, -0.38, 0.42, 0.28,
      -0.41, 1.08, -0.34, 0.52,
      0.48, 0.34, -0.96, 0.41,
      -0.46, -0.52, 0.44, 0.86,
    ],
    b: [0.12, -0.19, 0.28, -0.11],
  },
  layer2: {
    W: [
      0.84, -0.52, 0.48, 0.29,
      0.47, 0.79, -0.58, -0.32,
      -0.54, 0.49, 0.78, -0.38,
      0.36, -0.58, 0.52, 0.74,
    ],
    b: [-0.14, 0.11, 0.18, -0.09],
  },
  layer3: {
    W: [
      0.69, 0.42, -0.51, 0.29,
      -0.46, 0.84, 0.54, -0.34,
      0.52, -0.39, 0.68, 0.41,
      0.39, 0.54, -0.44, 0.71,
    ],
    b: [-0.24, 0.02, 0.31, -0.08],
  },
  microLayer: {
    W: [
      1.08, -0.56, 0.49, 0.36,
      -0.52, 1.02, -0.48, 0.42,
      0.54, 0.41, -0.92, -0.44,
      -0.48, 0.59, 0.64, 0.79,
    ],
    b: [0.06, -0.05, 0.14, -0.07],
  },
  albedoRange: [0.38, 1.15],
  roughnessRange: [0.64, 0.96],
  cavityRange: [0.54, 1.06],
  microAmp: 0.44,
};

export const NEURAL_FORGED_IRON: NeuralMaterialProfile = {
  name: 'NEURAL_FORGED_IRON',
  freqScale: 9.2,
  detailScale: 42.0,
  omega0: 3.1,
  layer1: {
    W: [
      1.18, -0.64, 0.72, -0.41,
      -0.61, 1.14, -0.53, 0.66,
      0.74, 0.49, -1.06, 0.58,
      -0.67, -0.74, 0.62, 0.96,
    ],
    b: [0.24, -0.28, 0.16, -0.21],
  },
  layer2: {
    W: [
      0.91, -0.71, 0.56, 0.42,
      0.64, 0.88, -0.76, -0.39,
      -0.68, 0.57, 0.92, -0.52,
      0.49, -0.74, 0.61, 0.88,
    ],
    b: [-0.11, 0.19, -0.16, 0.08],
  },
  layer3: {
    W: [
      0.86, 0.58, -0.66, 0.38,
      -0.61, 0.94, 0.69, -0.41,
      0.58, -0.52, 0.82, 0.49,
      0.54, 0.68, -0.59, 0.84,
    ],
    b: [0.06, -0.08, -0.22, 0.12],
  },
  microLayer: {
    W: [
      1.16, -0.78, 0.63, 0.49,
      -0.69, 1.08, -0.66, 0.56,
      0.68, 0.54, -1.04, -0.54,
      -0.61, 0.73, 0.79, 0.92,
    ],
    b: [-0.08, 0.12, -0.18, 0.09],
  },
  albedoRange: [0.36, 1.18],
  roughnessRange: [0.24, 0.86],
  cavityRange: [0.42, 1.12],
  microAmp: 0.54,
};

export const NEURAL_SPLINTERED_WOOD: NeuralMaterialProfile = {
  name: 'NEURAL_SPLINTERED_WOOD',
  freqScale: 3.6,
  detailScale: 16.0,
  omega0: 2.75,
  layer1: {
    W: [
      1.26, -0.28, 0.44, 0.22,
      -0.31, 0.74, -0.36, 0.48,
      0.52, 0.29, -0.94, 0.38,
      -0.42, -0.38, 0.54, 0.78,
    ],
    b: [0.16, -0.22, 0.29, -0.14],
  },
  layer2: {
    W: [
      0.86, -0.49, 0.44, 0.29,
      0.44, 0.72, -0.56, -0.31,
      -0.52, 0.46, 0.79, -0.36,
      0.34, -0.56, 0.49, 0.71,
    ],
    b: [-0.12, 0.14, -0.09, 0.05],
  },
  layer3: {
    W: [
      0.74, 0.44, -0.52, 0.28,
      -0.48, 0.82, 0.56, -0.32,
      0.51, -0.38, 0.69, 0.41,
      0.41, 0.55, -0.46, 0.72,
    ],
    b: [-0.06, 0.03, 0.22, -0.04],
  },
  microLayer: {
    W: [
      1.06, -0.52, 0.48, 0.34,
      -0.49, 0.94, -0.51, 0.41,
      0.56, 0.39, -0.89, -0.42,
      -0.46, 0.58, 0.66, 0.76,
    ],
    b: [0.07, -0.09, 0.14, -0.08],
  },
  albedoRange: [0.32, 0.92],
  roughnessRange: [0.72, 0.97],
  cavityRange: [0.46, 1.06],
  microAmp: 0.48,
};

/** Compact residual neural layer enhancing dry-brush charcoal skin & rim contrast in Shot 02 macro. */
const CHARCOAL_RESIDUAL_LAYER: NeuralLayer4 = {
  W: [
    0.88, -0.46, 0.34, 0.28,
    -0.38, 0.82, 0.42, -0.24,
    0.44, -0.52, 0.68, 0.32,
    -0.29, 0.56, -0.38, 0.74,
  ],
  b: [-0.08, 0.06, 0.12, -0.05],
};

export const ALL_NEURAL_MATERIAL_PROFILES: readonly NeuralMaterialProfile[] = [
  NEURAL_WALL_CONCRETE,
  NEURAL_PILLAR_STONE,
  NEURAL_ECLIPSE_VOID,
  NEURAL_WHITE_LIMINAL,
  NEURAL_THRONE_MONOLITH,
  NEURAL_FLOOR_GRIT,
  NEURAL_CHARCOAL_SKIN,
  NEURAL_SAARI_FABRIC,
  NEURAL_FORGED_IRON,
  NEURAL_SPLINTERED_WOOD,
];

export const TOTAL_NEURAL_MATERIAL_PARAMS = ALL_NEURAL_MATERIAL_PROFILES.reduce(
  (acc, p) => acc + countProfileParams(p),
  0,
);

// ============================================================================
// PORTABLE TRIPLANAR REAL ARTIST PBR SAMPLER (XY / ZY / XZ)
// ============================================================================
function sampleTriplanarPbr(
  pbrSet: SlicedPbrSet,
  pos3: Vec3Node,
  norm3: Vec3Node,
  uvScale: number,
  warpOffset?: Vec3Node,
) {
  const samplePos = warpOffset ? pos3.add(warpOffset) : pos3;
  const p = samplePos.mul(float(uvScale));

  const wRaw = pow(abs(norm3), vec3(4.0));
  const wSum = wRaw.x.add(wRaw.y).add(wRaw.z).add(0.0001);
  const w = wRaw.div(wSum);

  const uvX = vec2(p.z, p.y);
  const uvY = vec2(p.x, p.z);
  const uvZ = vec2(p.x, p.y);

  const alb = texture(pbrSet.albedo, uvX).rgb.mul(w.x)
    .add(texture(pbrSet.albedo, uvY).rgb.mul(w.y))
    .add(texture(pbrSet.albedo, uvZ).rgb.mul(w.z));

  const nrm = normalize(
    texture(pbrSet.normal, uvX).rgb.mul(2.0).sub(1.0).mul(w.x)
      .add(texture(pbrSet.normal, uvY).rgb.mul(2.0).sub(1.0).mul(w.y))
      .add(texture(pbrSet.normal, uvZ).rgb.mul(2.0).sub(1.0).mul(w.z)),
  );

  const h = texture(pbrSet.height, uvX).r.mul(w.x)
    .add(texture(pbrSet.height, uvY).r.mul(w.y))
    .add(texture(pbrSet.height, uvZ).r.mul(w.z));

  const r = texture(pbrSet.roughness, uvX).r.mul(w.x)
    .add(texture(pbrSet.roughness, uvY).r.mul(w.y))
    .add(texture(pbrSet.roughness, uvZ).r.mul(w.z));

  return { albedo: alb, normal: nrm, height: h, roughness: r };
}

/**
 * Shared Neural Frontier output router applied to EVERY film material:
 * - Mode 0 (`uDebugMode = 0`): Full PBR + Real-Time 3D Radiance Cascades indirect GI bounce!
 * - Mode 1 (`uDebugMode = 1`): Raw 3D Radiance Cascades GI Only (suppresses direct lights cleanly!)
 * - Mode 2 (`uDebugMode = 2`): Decoded NTC / Surface Normals & Height Relief Inspector!
 */
function applyFrontierGiAndDebug(
  mat: THREE.MeshStandardNodeMaterial,
  baseColorNode: Vec3Node,
  debugNormalNode: Vec3Node,
  heightNode: FloatNode,
  u: FilmUniforms | undefined,
  rc3d: RadianceCascades3D | undefined,
  giScale = 0.85,
  albedoGiFloor = 0.14,
): void {
  if (!u) {
    mat.colorNode = baseColorNode;
    return;
  }

  const wp = positionWorld;
  const wn = normalize(normalWorld);
  const rawGi = rc3d ? rc3d.sampleGI(wp, wn, u.uGiIntensity) : vec3(0.0, 0.0, 0.0);

  const isDebugGi = smoothstep(0.5, 0.9, u.uDebugMode).mul(
    float(1.0).sub(smoothstep(1.1, 1.5, u.uDebugMode)),
  );
  const isDebugNtc = smoothstep(1.5, 1.9, u.uDebugMode);
  const isAnyDebug = clamp(isDebugGi.add(isDebugNtc), 0.0, 1.0);

  const cinemaGi = rawGi
    .mul(baseColorNode.mul(float(giScale)).add(float(albedoGiFloor)))
    .mul(u.uNeuralMix);
  const giDebugVis = rawGi.mul(1.75);
  const ntcDebugVis = debugNormalNode.mul(0.5).add(0.5).mul(mix(float(0.62), float(1.18), heightNode));

  mat.colorNode = mix(baseColorNode, vec3(0.0), isAnyDebug);
  mat.emissiveNode = mix(mix(cinemaGi, giDebugVis, isDebugGi), ntcDebugVis, isDebugNtc);
}

// ============================================================================
// 1. HYBRID NEURAL-GUIDED PBR ARCHITECTURE MATERIAL
//    - Real artist triplanar PBR (`05_wall_concrete_*` / `07_throne_stone_*`)
//    - Low-frequency neural UV domain anti-tiling & vertical damp grime
//    - Live `handwiredFluid` capillary moisture creep climbing real stone pores first
//    - Crevice-first Shot 07 Eclipse moss/void dissolution gated by `pbrHeight`
//    - Crevice-aware `[F] White Liminal Room` preserving dark real concrete micro-cracks
//    - Instant `[N]` A/B toggle via `u.uNeuralMix` (`1.0` Hybrid Neural vs `0.0` Classic PBR)!
// ============================================================================
export function createHybridArchitectureMaterial(
  pbrSet: SlicedPbrSet,
  profile: NeuralMaterialProfile,
  neuralFluid: HandwiredNeuralFluid,
  u: FilmUniforms,
  options: {
    tintHex?: number;
    uvScale?: number;
    useVertexColor?: boolean;
    bumpScale?: number;
    moistureHeight?: number;
    dissolveWithEclipse?: boolean;
    morphWithEclipse?: boolean;
    ntcMat?: NtcLoadedMaterial | null;
    rc3d?: RadianceCascades3D;
  } = {},
): THREE.MeshStandardNodeMaterial {
  const tintHex = options.tintHex ?? 0xb8bcc2;
  const uvScale = options.uvScale ?? 0.34;
  const useVC = options.useVertexColor ?? false;
  const bumpScale = options.bumpScale ?? 0.062;
  const moistureH = options.moistureHeight ?? 1.55;
  const dissolve = options.dissolveWithEclipse ?? false;
  const morphEclipse = options.morphWithEclipse ?? dissolve;

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.9,
    metalness: 0.04,
    transparent: dissolve,
  });

  const wp = positionWorld;
  const wn = normalize(normalWorld);
  const eclipseMorphNode = morphEclipse ? u.uEclipseMix : float(0.0);

  // Subtle low-frequency neural domain offset breaks visible PNG repetition down the 60m corridor
  const domainWarp = evalNeuralDomainWarp(wp, 0.22);
  const uvWarpOffset = domainWarp.xyz.mul(0.28).mul(u.uNeuralMix);

  // Use trained 8->8->8 NTC triplanar decoder when baked weights are present; graceful Hybrid PBR fallback otherwise!
  const pbr = options.ntcMat
    ? decodeTriplanarNtcPbr(options.ntcMat, wp, wn, uvScale, uvWarpOffset, {
        eclipseTarget: morphEclipse ? NTC_ECLIPSE_VOID_WEIGHTS : undefined,
        eclipseUniform: morphEclipse ? u.uEclipseMix : undefined,
        whiteTarget: NTC_WHITE_LIMINAL_WEIGHTS,
        whiteUniform: u.uWhiteLiminal,
        creviceGated: true,
      })
    : sampleTriplanarPbr(pbrSet, wp, wn, uvScale, uvWarpOffset);

  // Sample live handwired neural fluid wetness & wave energy at the stone's floor footprint!
  const fluidUV = vec2(
    wp.x.sub(float(FLUID_WORLD_X_MIN)).div(float(FLUID_WORLD_WIDTH)),
    wp.z.sub(float(FLUID_WORLD_Z_MIN)).div(float(FLUID_WORLD_DEPTH)),
  ).clamp(vec2(0.004), vec2(0.996));
  const fluidAtBase = neuralFluid.textureNode.sample(fluidUV);
  const liveFloorWet = clamp(fluidAtBase.w.add(abs(fluidAtBase.x).mul(0.45)), 0.0, 1.0);

  // Capillary moisture creeps UP specifically inside real concrete pores & fractures first!
  const heightFade = float(1.0).sub(smoothstep(0.0, moistureH, wp.y));
  const poreCreep = float(1.0).sub(smoothstep(0.08, 0.84, pbr.height));
  const capillaryWetClassic = heightFade.mul(0.65);
  const capillaryWetHybrid = clamp(
    heightFade.mul(float(0.42).add(liveFloorWet.mul(0.65))).mul(float(0.48).add(poreCreep.mul(0.92))),
    0.0,
    1.0,
  );
  const capillaryWet = mix(capillaryWetClassic, capillaryWetHybrid, u.uNeuralMix);

  // Evaluate PBR-conditioned per-pixel MLP interpolating (W_concrete -> W_eclipseVoid)
  const hybrid = evalHybridNeuralPbr(
    pbr,
    wp,
    wn,
    capillaryWet.mul(1.2).sub(0.3),
    profile,
    NEURAL_ECLIPSE_VOID,
    eclipseMorphNode,
    u.uNeuralMix,
  );

  const surfaceColor = Fn(() => {
    // Base artist concrete albedo tinted + modulated by neural non-repeating macro-grime & cavity AO
    const baseCol = pbr.albedo.mul(color(tintHex)).mul(hybrid.albedoFactor).toVar();

    // Preserve sculpted cavity vertex colors on brutalist_pillar_4x3.glb!
    if (useVC) {
      const vc = vertexColor().rgb;
      baseCol.mulAssign(mix(vec3(0.42), vc.mul(1.32), 0.74));
    }

    // Capillary moisture creep darkens pores & lower concrete into glossy wet basalt-slate
    const wetDarken = mix(
      float(1.0),
      float(0.32),
      capillaryWet.mul(float(1.0).sub(u.uWhiteLiminal.mul(0.65))),
    );
    baseCol.mulAssign(wetDarken);

    // Crevice-first Shot 07 Eclipse oxidized moss stipple & void darkening bleeding from cracks!
    if (morphEclipse) {
      const mossStipple = fract(sin(dot(wp.xy.add(wp.z).mul(26.0), vec2(12.9898, 78.233))).mul(43758.5453));
      const mossVeinCol = vec3(0.24, 0.44, 0.13).mul(mossStipple.mul(0.45).add(0.68));
      const crackVoid = mix(baseCol, vec3(0.012, 0.022, 0.012), hybrid.mossBleed.mul(0.75));
      baseCol.assign(crackVoid.add(mossVeinCol.mul(hybrid.mossBleed).mul(0.42).mul(hybrid.creviceMask.add(0.25))));
    }

    // Crevice-aware [F] White Liminal Room: bleach flat planes crisp sterile white while preserving real dark micro-cracks!
    const whiteFlat = vec3(0.86, 0.87, 0.89).mul(mix(float(0.84), float(1.04), pbr.height));
    const whiteCreviceLine = mix(float(1.0), float(0.46), hybrid.creviceMask.mul(u.uNeuralMix).mul(0.78));
    const whiteCol = whiteFlat.mul(whiteCreviceLine);
    baseCol.assign(mix(baseCol, whiteCol, u.uWhiteLiminal));

    // Faint cold rim catch from central 15.5m atrium light-well on top-facing ledges
    const topCatch = smoothstep(0.42, 0.94, wn.y).mul(0.075).mul(u.uFluorescentK);
    baseCol.addAssign(vec3(topCatch));

    return baseCol;
  });

  const archCol = surfaceColor();
  applyFrontierGiAndDebug(mat, archCol, pbr.normal, hybrid.heightCombined, u, options.rc3d, 0.85, 0.12);
  mat.roughnessNode = clamp(
    mix(hybrid.roughness, float(0.14), capillaryWet.mul(0.82)),
    0.12,
    0.97,
  );
  mat.normalNode = bumpMap(hybrid.heightCombined, float(bumpScale));

  if (dissolve) {
    // Crevice-first dissolution when Hybrid Neural is ON (`uNeuralMix = 1`); flat linear wash when Classic PBR (`0`)!
    const classicFade = smoothstep(0.10, 0.88, u.uEclipseMix);
    const creviceThreshold = pbr.height.mul(0.48).add(domainWarp.w.mul(0.18));
    const neuralFade = smoothstep(0.08, 0.82, u.uEclipseMix.mul(1.38).sub(creviceThreshold));
    mat.opacityNode = float(1.0).sub(mix(classicFade, neuralFade, u.uNeuralMix));
  }

  return mat;
}

// ============================================================================
// 2. HYBRID NEURAL-GUIDED CENTRAL FISSURE WALKWAY MATERIAL
//    - Restores real `06_walkway_fissure_albedo/normal/height.png` & `-0.095m` crack carving!
//    - Couples the jagged jet-black liquid fissure directly to live `handwiredFluid` wave height!
// ============================================================================
export function createHybridFissureWalkwayMaterial(
  walkwayPbr: {
    albedo: THREE.Texture;
    normal: THREE.Texture;
    height: THREE.Texture;
  },
  neuralFluid: HandwiredNeuralFluid,
  u: FilmUniforms,
  rc3d?: RadianceCascades3D,
  walkwayNtc?: NtcLoadedMaterial | null,
): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({
    transparent: true,
  });

  const pUV = uv();
  // Stretch along corridor Z cleanly (2.4m wide x 26m long) so real fissure PNG / NTC stays razor-sharp
  const tiledUV = vec2(pUV.x, pUV.y.mul(3.5));

  const decodedWalk = walkwayNtc
    ? decodeNtcPbr(walkwayNtc.hiTex, walkwayNtc.loTex, tiledUV, walkwayNtc.weights, {
        whiteTarget: NTC_WHITE_LIMINAL_WEIGHTS,
        whiteUniform: u.uWhiteLiminal,
      })
    : null;

  const hTex = decodedWalk ? decodedWalk.height : texture(walkwayPbr.height, tiledUV).r;
  const albTex = decodedWalk ? decodedWalk.albedo : texture(walkwayPbr.albedo, tiledUV).rgb;
  const normTex = decodedWalk
    ? decodedWalk.normal
    : normalize(texture(walkwayPbr.normal, tiledUV).rgb.mul(2.0).sub(1.0));
  const albLuma = dot(albTex, vec3(0.2126, 0.7152, 0.0722));

  // Isolate the artist's jagged black fissure channel strictly from real height + albedo PNGs
  const heightCrack = float(1.0).sub(smoothstep(0.18, 0.50, hTex));
  const lumaCrack = float(1.0).sub(smoothstep(0.14, 0.42, albLuma));
  const crackMask = clamp(heightCrack.mul(0.68).add(lumaCrack.mul(0.52)), 0.0, 1.0);

  // Full 9.5cm carved sunken fissure displacement (walkway sits at y=0.105m so bottom clears y=0 floor!)
  mat.positionNode = positionLocal.sub(vec3(0.0, crackMask.mul(0.095), 0.0));

  const wp = positionWorld;
  const fluidUV = vec2(
    wp.x.sub(float(FLUID_WORLD_X_MIN)).div(float(FLUID_WORLD_WIDTH)),
    wp.z.sub(float(FLUID_WORLD_Z_MIN)).div(float(FLUID_WORLD_DEPTH)),
  ).clamp(vec2(0.004), vec2(0.996));
  const fTexel = float(1.0 / neuralFluid.resolution);
  const fC = neuralFluid.textureNode.sample(fluidUV);
  const fE = neuralFluid.textureNode.sample(fluidUV.add(vec2(fTexel, 0.0)).clamp(vec2(0.004), vec2(0.996)));
  const fN = neuralFluid.textureNode.sample(fluidUV.add(vec2(0.0, fTexel)).clamp(vec2(0.004), vec2(0.996)));
  const fluidWave = fC.x;
  const fluidSlope = abs(fE.x.sub(fC.x)).add(abs(fN.x.sub(fC.x)));

  const domain = evalNeuralDomainWarp(wp, 0.35);

  const walkwayColor = Fn(() => {
    // Non-repeating macro concrete weathering over real artist walkway PNG
    const macroGrime = mix(float(1.0), mix(float(0.74), float(1.14), domain.w), u.uNeuralMix);
    const stoneDark = albTex.mul(vec3(0.62, 0.64, 0.66)).mul(macroGrime);
    const stoneWhite = mix(vec3(0.76, 0.78, 0.80), vec3(0.92, 0.93, 0.95), hTex);
    const concreteSlab = mix(stoneDark, stoneWhite, u.uWhiteLiminal);

    // Jet ink-black liquid meniscus inside the fissure, physically pulsing with live handwiredFluid!
    const fluidShimmer = abs(fluidWave).mul(0.28).add(fluidSlope.mul(0.45)).mul(u.uNeuralMix);
    const edgeMeniscus = smoothstep(0.22, 0.78, crackMask).mul(float(1.0).sub(smoothstep(0.68, 0.98, crackMask)));
    const liquidCol = vec3(0.004, 0.0045, 0.0055)
      .add(vec3(0.14, 0.16, 0.19).mul(fluidShimmer.add(edgeMeniscus.mul(0.16))).mul(u.uFluorescentK.mul(0.8).add(0.2)));

    return mix(concreteSlab, liquidCol, crackMask);
  });

  const walkCol = walkwayColor();
  const bumpHeight = mix(hTex, float(0.12).add(fluidWave.mul(0.32).mul(u.uNeuralMix)), crackMask);
  applyFrontierGiAndDebug(mat, walkCol, normTex, bumpHeight, u, rc3d, 0.80, 0.10);
  mat.roughnessNode = clamp(
    mix(mix(float(0.88), float(0.68), hTex), mix(float(0.44), float(0.36), u.uNeuralMix), crackMask),
    0.30,
    0.96,
  );
  mat.metalnessNode = mix(float(0.04), float(0.05), crackMask);
  mat.normalNode = bumpMap(bumpHeight, float(0.072));
  mat.opacityNode = float(1.0).sub(smoothstep(0.12, 0.78, u.uMirrorFlood));

  return mat;
}

// ============================================================================
// 3. ZERO-SWIM HYBRID BIND-POSE CHARCOAL SKIN MATERIAL (ALL ANNY CHARACTERS)
//    - Restores real sliced 2x2 `character_charcoal_sheet.png` on bind-pose
//      `attribute('restPosition')` & `attribute('restNormal')` (ZERO texture swimming!)
//    - Feeds `[charcoalLuma, charcoalHeight, fresnel, topRimMask]` into a compact
//      residual neural layer enriching dry-brush soot contrast & chiaroscuro rim!
// ============================================================================
export function createHybridSkinnedCharcoalMaterial(
  charcoalPbr: SlicedPbrSet,
  u: FilmUniforms,
  options: {
    tintHex?: number;
    uvScale?: number;
    rimStrength?: number;
    sheenRoughness?: number;
    ntcMat?: NtcLoadedMaterial | null;
    rc3d?: RadianceCascades3D;
    /** Optional bind-pose facial anchor bounds (passed ONLY for ANNY Justice Lady skin mesh). */
    facialAnchors?: FaceAnchorBounds;
  } = {},
): THREE.MeshStandardNodeMaterial {
  const tintHex = options.tintHex ?? 0x3a3b40;
  const uvScale = options.uvScale ?? 2.35;
  const rimStrength = options.rimStrength ?? 0.36;

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: options.sheenRoughness ?? 0.84,
    metalness: 0.08,
  });

  // Strictly bind-pose rest coordinates -> 0.00% texture swimming on animated ANNY limbs!
  const restPos = attribute('restPosition', 'vec3');
  const restNorm = normalize(attribute('restNormal', 'vec3'));
  const pbr = options.ntcMat
    ? decodeTriplanarNtcPbr(options.ntcMat, restPos, restNorm, uvScale)
    : sampleTriplanarPbr(charcoalPbr, restPos, restNorm, uvScale);

  // Bind-pose 2-layer neural dry-brush charcoal stroke & soot-relief MLP (locked to rest pose!)
  const strokeCoord = restPos.mul(5.8);
  const strokeBasis = vec4(
    sin(strokeCoord.x.add(cos(strokeCoord.y.mul(1.7)))),
    cos(strokeCoord.y.mul(1.4).sub(sin(strokeCoord.z.mul(1.9)))),
    pbr.height.mul(2.0).sub(1.0),
    dot(restNorm, vec3(0.45, 0.78, 0.42)),
  );
  const charH1 = tanh(evalLinear4(strokeBasis, NEURAL_CHARCOAL_SKIN.layer2.W, NEURAL_CHARCOAL_SKIN.layer2.b));
  const charNet = tanh(
    evalLinear4(charH1.add(strokeBasis.mul(0.26)), CHARCOAL_RESIDUAL_LAYER.W, CHARCOAL_RESIDUAL_LAYER.b),
  );

  const charColor = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const fresnel = pow(float(1.0).sub(clamp(abs(dot(N, viewDir)), 0.0, 1.0)), 3.0);
    const topRimMask = smoothstep(-0.22, 0.72, N.y).mul(0.68).add(0.32);

    const charLuma = dot(pbr.albedo, vec3(0.2126, 0.7152, 0.0722));
    const sootGain = mix(
      float(1.0),
      clamp(float(0.95).add(charNet.x.mul(0.30)).mul(float(0.88).add(charLuma.mul(0.28))), 0.52, 1.42),
      u.uNeuralMix,
    );
    const rimNeuralBoost = mix(
      float(0.68),
      clamp(float(1.12).add(charNet.z.mul(0.32)), 0.76, 1.52),
      u.uNeuralMix,
    );

    // Chiaroscuro top-lit rim + subtle damp brow/shoulder sheen shifting cold silver -> oxidized moss eclipse
    const rimChamber = vec3(0.60, 0.64, 0.70).mul(u.uFluorescentK.mul(0.80).add(0.10));
    const rimEclipse = vec3(0.46, 0.70, 0.25).mul(u.uOrbGlow.mul(0.95).add(0.24));
    const rimCol = mix(rimChamber, rimEclipse, u.uEclipseMix);

    const baseSoot = pbr.albedo.mul(color(tintHex)).mul(sootGain);
    return baseSoot.add(rimCol.mul(fresnel).mul(topRimMask).mul(rimStrength).mul(rimNeuralBoost));
  });

  const charHeight = clamp(pbr.height.add(charNet.y.mul(0.16).mul(u.uNeuralMix)), 0.0, 1.0);
  // Real 3D RC-GI wraps characters cleanly (including faint upward arterial crimson blood bounce on Shot 10!)
  applyFrontierGiAndDebug(mat, charColor(), pbr.normal, charHeight, u, options.rc3d, 0.92, 0.16);
  mat.roughnessNode = clamp(
    mix(pbr.roughness, pbr.roughness.add(charNet.w.mul(0.14)).sub(0.05), u.uNeuralMix),
    0.28,
    0.96,
  );
  mat.normalNode = bumpMap(charHeight, mix(float(0.026), float(0.044), u.uNeuralMix));

  // Module 2: Apply audio/emotion-driven bind-pose micro-facial displacement ONLY on Justice Lady's skin mesh
  if (options.facialAnchors) {
    mat.positionNode = createJusticeLadyFacialPositionNode(
      positionLocal,
      restPos,
      u,
      options.facialAnchors,
    );
  }
  return mat;
}

// ============================================================================
// 4. ZERO-CLIPPING HYBRID BIND-POSE SKINNED SAARI & 4.85m TRAIN MATERIAL
//    - Samples real sliced `character_charcoal_sheet.png` on bind-pose `restPosition`
//    - Elevates diagonal pallu folds & skirt pleats with a 2-layer neural handloom silk MLP!
// ============================================================================
export function createHybridSkinnedSaariMaterial(
  charcoalPbr: SlicedPbrSet,
  u: FilmUniforms,
  rc3d?: RadianceCascades3D,
  charcoalNtc?: NtcLoadedMaterial | null,
): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.88,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const restPos = attribute('restPosition', 'vec3');
  const restNorm = normalize(attribute('restNormal', 'vec3'));
  const pbr = charcoalNtc
    ? decodeTriplanarNtcPbr(charcoalNtc, restPos, restNorm, 3.1)
    : sampleTriplanarPbr(charcoalPbr, restPos, restNorm, 3.1);

  const diagCoord = restPos.x.mul(16.0).add(restPos.y.mul(13.0)).add(restPos.z.mul(5.0));
  const pleatCoord = atan(restPos.x, restPos.z).mul(14.0);
  const isSkirt = float(1.0).sub(smoothstep(0.75, 1.02, restPos.y));
  const foldWave = mix(sin(diagCoord).mul(0.5).add(0.5), sin(pleatCoord).mul(0.5).add(0.5), isSkirt);
  const fineWeave = sin(restPos.x.mul(190.0)).mul(sin(restPos.y.mul(190.0))).mul(0.06).add(0.94);

  // Bind-pose neural silk-weave & fold anisotropy MLP
  const xSilk = vec4(
    foldWave.mul(2.0).sub(1.0),
    pbr.height.mul(2.0).sub(1.0),
    sin(restPos.y.mul(9.5).add(restPos.x.mul(6.2))),
    cos(restPos.z.mul(8.4).sub(restPos.y.mul(5.1))),
  );
  const silkH1 = tanh(evalLinear4(xSilk, NEURAL_SAARI_FABRIC.layer2.W, NEURAL_SAARI_FABRIC.layer2.b));
  const silkNet = tanh(
    evalLinear4(silkH1.add(xSilk.mul(0.24)), NEURAL_SAARI_FABRIC.layer3.W, NEURAL_SAARI_FABRIC.layer3.b),
  );

  const saariColor = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const grazing = pow(float(1.0).sub(clamp(abs(dot(N, viewDir)), 0.0, 1.0)), 2.5);

    const palluEdge = exp(abs(restPos.x.mul(1.8).sub(restPos.y.sub(1.12)).mul(5.5)).mul(-3.2));
    const hemBorder = exp(abs(restPos.y.sub(0.12)).mul(-14.0));
    const borderMask = clamp(palluEdge.mul(0.75).add(hemBorder), 0.0, 1.0);

    // Pure dark obsidian handloom silk modulated by real charcoal grain + neural fold anisotropy
    const foldShade = mix(float(0.54), float(1.20), clamp(foldWave.add(silkNet.x.mul(0.16).mul(u.uNeuralMix)), 0.0, 1.0));
    const clothLuma = dot(pbr.albedo, vec3(0.3, 0.59, 0.11));
    const baseCloth = vec3(0.015, 0.016, 0.018)
      .mul(mix(float(0.76), float(1.26), clothLuma))
      .mul(foldShade)
      .mul(mix(float(1.0), fineWeave, u.uNeuralMix));
    const borderTint = vec3(0.044, 0.046, 0.052).mul(mix(float(0.74), float(1.18), pbr.height));

    // Subtle handloom silk sheen catching cold atrium light / oxidized moss eclipse rim
    const rimChamber = vec3(0.40, 0.43, 0.48).mul(u.uFluorescentK.mul(0.70).add(0.10));
    const rimEclipse = vec3(0.34, 0.54, 0.20).mul(u.uOrbGlow.mul(0.80).add(0.20));
    const sheenGain = mix(float(0.14), clamp(float(0.32).add(silkNet.z.mul(0.10)), 0.18, 0.44), u.uNeuralMix);
    const sheen = mix(rimChamber, rimEclipse, u.uEclipseMix).mul(grazing).mul(sheenGain);

    return mix(baseCloth, borderTint, borderMask.mul(0.60)).add(sheen);
  });

  const saariHeight = clamp(
    mix(pbr.height, foldWave.mul(0.52).add(pbr.height.mul(0.40)).add(silkNet.y.mul(0.12)), u.uNeuralMix),
    0.0,
    1.0,
  );
  applyFrontierGiAndDebug(mat, saariColor(), pbr.normal, saariHeight, u, rc3d, 0.65, 0.08);
  mat.roughnessNode = clamp(
    mix(pbr.roughness, mix(pbr.roughness, float(0.52), foldWave.mul(0.36).add(silkNet.w.mul(0.12))), u.uNeuralMix),
    0.46,
    0.96,
  );
  mat.normalNode = bumpMap(saariHeight, float(0.032));
  return mat;
}

// ============================================================================
// 5. FORGED IRON (NAILS, TARAAZOO, HAMMERS, CHAINS, DEAD CAGES)
//    Clean metallic realism + subtle neural micro-pitting for Shot 02 macro glint!
// ============================================================================
export function createNeuralForgedIronMaterial(
  options: {
    baseHex?: number;
    rustTintHex?: number;
    metalness?: number;
    bumpScale?: number;
    uniforms?: FilmUniforms;
    rc3d?: RadianceCascades3D;
  } = {},
): THREE.MeshStandardNodeMaterial {
  const baseHex = options.baseHex ?? 0x524a44;
  const rustHex = options.rustTintHex ?? 0x3b241a;
  const metalness = options.metalness ?? 0.88;
  const bumpScale = options.bumpScale ?? 0.026;
  const nMix: FloatNode = options.uniforms ? options.uniforms.uNeuralMix : float(1.0);

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.36,
    metalness,
  });

  const neural = evalNeuralMaterial3D(positionLocal, normalize(normalWorld), NEURAL_FORGED_IRON);
  const rustMask = smoothstep(0.58, 0.88, neural.z).mul(nMix);

  const plainCol = color(baseHex);
  const hybridCol = mix(plainCol, color(rustHex), rustMask.mul(0.58)).mul(mix(float(1.0), neural.x.mul(neural.w), nMix));
  applyFrontierGiAndDebug(mat, hybridCol, normalize(normalWorld), neural.y, options.uniforms, options.rc3d, 0.52, 0.08);
  mat.roughnessNode = clamp(
    mix(float(0.36), mix(neural.z.mul(0.58), float(0.82), rustMask), nMix),
    0.18,
    0.92,
  );
  mat.metalnessNode = clamp(mix(float(metalness), float(0.24), rustMask), 0.18, 0.95);
  mat.normalNode = bumpMap(neural.y, float(bumpScale).mul(nMix));
  return mat;
}

// ============================================================================
// 6. BLACK PATTI BLINDFOLD, WET CHEEK TEARS & SPLINTERED WOOD
// ============================================================================
export function createNeuralBlackPattiMaterial(
  u?: FilmUniforms,
  rc3d?: RadianceCascades3D,
): THREE.MeshStandardNodeMaterial {
  const nMix: FloatNode = u ? u.uNeuralMix : float(1.0);
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.92,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const neural = evalNeuralMaterial3D(positionLocal.mul(2.4), normalize(normalWorld), NEURAL_SAARI_FABRIC);
  const threadWeave = sin(positionLocal.x.mul(260.0)).mul(sin(positionLocal.y.mul(260.0))).mul(0.08).add(0.92);
  const pattiCol = vec3(0.009, 0.009, 0.011).mul(mix(float(1.0), neural.x.mul(threadWeave), nMix));
  applyFrontierGiAndDebug(mat, pattiCol, normalize(normalWorld), neural.y, u, rc3d, 0.35, 0.03);
  mat.roughnessNode = clamp(mix(float(0.92), neural.z, nMix), 0.78, 0.97);
  mat.normalNode = bumpMap(neural.y, float(0.014).mul(nMix));
  return mat;
}

export function createNeuralWetTearMaterial(u: FilmUniforms): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.025,
    metalness: 0.28,
    transparent: true,
    opacity: 0.94,
  });

  const tearFn = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const fresnel = pow(float(1.0).sub(clamp(abs(dot(N, viewDir)), 0.0, 1.0)), 2.1);
    const shimmer = sin(positionLocal.y.mul(45.0).sub(u.uTime.mul(3.2))).mul(0.14).add(0.86);
    const base = vec3(0.82, 0.88, 0.95).mul(mix(float(0.95), shimmer, u.uNeuralMix));
    return base.add(vec3(0.38, 0.42, 0.48).mul(fresnel));
  });

  mat.colorNode = tearFn();
  return mat;
}

export function createNeuralSplinteredWoodMaterial(
  u?: FilmUniforms,
  rc3d?: RadianceCascades3D,
): THREE.MeshStandardNodeMaterial {
  const nMix: FloatNode = u ? u.uNeuralMix : float(1.0);
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.92,
    metalness: 0.04,
  });

  const stretched = vec3(positionLocal.x.mul(3.5), positionLocal.y.mul(0.45), positionLocal.z.mul(3.5));
  const neural = evalNeuralMaterial3D(stretched, normalize(normalWorld), NEURAL_SPLINTERED_WOOD);
  const woodCol = color(0x3e3024).mul(mix(float(1.0), neural.x.mul(neural.w), nMix));
  applyFrontierGiAndDebug(mat, woodCol, normalize(normalWorld), neural.y, u, rc3d, 0.72, 0.10);
  mat.roughnessNode = clamp(mix(float(0.92), neural.z, nMix), 0.72, 0.96);
  mat.normalNode = bumpMap(neural.y, float(0.035).mul(nMix));
  return mat;
}

/** Analytic Gaussian contact-shadow / dust-mote alpha material. */
export function createAnalyticRadialShadowMaterial(opacity = 0.82): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
  });
  const d = uv().sub(0.5).mul(2.0);
  const r2 = dot(d, d);
  const alpha = exp(r2.mul(-3.2)).mul(float(1.0).sub(smoothstep(0.65, 1.0, r2))).mul(float(opacity));
  mat.colorNode = vec3(0.0, 0.0, 0.0);
  mat.opacityNode = clamp(alpha, 0.0, 1.0);
  return mat;
}

export function createAnalyticDustMoteMaterial(u: FilmUniforms): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const d = uv().sub(0.5).mul(2.0);
  const r2 = dot(d, d);
  const radial = exp(r2.mul(-4.0)).mul(float(1.0).sub(smoothstep(0.6, 1.0, r2)));
  const col = mix(vec3(0.80, 0.84, 0.88), vec3(0.62, 0.82, 0.46), u.uEclipseMix);
  const baseOp = mix(u.uFluorescentK.mul(0.24).add(0.05), float(0.16), u.uEclipseMix);
  mat.colorNode = col;
  mat.opacityNode = clamp(radial.mul(baseOp), 0.0, 0.55);
  return mat;
}
