import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countProfileParams,
  evalLinear4CPU,
  evalNeuralMaterial3DCPU,
  evalHybridNeuralPbrCPU,
  evalNeuralVolumetricFieldCPU,
  interpolateProfilesCPU,
} from './mlpNodes';
import { PIXEL_NET_OPTICS_PARAM_COUNT } from './pixelNetOptics';
import {
  ALL_NEURAL_MATERIAL_PROFILES,
  NEURAL_WALL_CONCRETE,
  NEURAL_ECLIPSE_VOID,
  NEURAL_WHITE_LIMINAL,
  TOTAL_NEURAL_MATERIAL_PARAMS,
} from './neuralMaterials';
import {
  compileHandwiredStencil,
  stepHandwiredCellCPU,
  worldToFluidUV,
  FLUID_WORLD_X_MIN,
  FLUID_WORLD_X_MAX,
  FLUID_WORLD_Z_MIN,
  FLUID_WORLD_Z_MAX,
} from './handwiredFluid';
import {
  NTC_MLP_PARAMS_PER_MATERIAL,
  NTC_ECLIPSE_VOID_WEIGHTS,
  NTC_WHITE_LIMINAL_WEIGHTS,
  decodeNtcPbrCPU,
  validateNtcManifest,
} from './ntcDecoder';
import {
  RC_WORLD_MIN,
  RC_WORLD_MAX,
  RC_VOXEL_DIM,
  RC_VOXEL_TILES,
  RC_VOXEL_ATLAS_W,
  RC_VOXEL_ATLAS_H,
  RC_C2_ATLAS_W,
  RC_C2_ATLAS_H,
  RC_C1_ATLAS_W,
  RC_C1_ATLAS_H,
  RC_C0_ATLAS_W,
  RC_C0_ATLAS_H,
  RC_MULTI_BOUNCE_GAIN,
  worldToRcUVW,
  gridIndexToAtlasUV,
  octahedralDecodeCPU,
  octahedralEncodeCPU,
} from './radianceCascades3D';

test('all neural material profiles are compact (< 1 KB / 80 params each) and bounded', () => {
  assert.equal(ALL_NEURAL_MATERIAL_PROFILES.length, 10);
  assert.equal(TOTAL_NEURAL_MATERIAL_PARAMS, 800);

  for (const profile of ALL_NEURAL_MATERIAL_PROFILES) {
    assert.equal(countProfileParams(profile), 80, `${profile.name} should have 80 scalar params`);
    const sample = evalNeuralMaterial3DCPU([1.3, 2.4, -3.7], [0, 1, 0], profile);
    assert.ok(Number.isFinite(sample.albedoMod));
    assert.ok(Number.isFinite(sample.microHeight));
    assert.ok(Number.isFinite(sample.roughnessMod));
    assert.ok(Number.isFinite(sample.cavityAO));
    assert.ok(
      sample.albedoMod >= profile.albedoRange[0] - 1e-6 &&
        sample.albedoMod <= profile.albedoRange[1] + 1e-6,
    );
    assert.ok(sample.microHeight >= 0 && sample.microHeight <= 1);
    assert.ok(
      sample.roughnessMod >= profile.roughnessRange[0] - 1e-6 &&
        sample.roughnessMod <= profile.roughnessRange[1] + 1e-6,
    );
  }
});

test('live (W, b) weight-morphing transitions smoothly from concrete to eclipse void and white liminal', () => {
  const pos: [number, number, number] = [2.2, 1.8, -5.1];
  const norm: [number, number, number] = [0.6, 0.8, 0.0];

  const base = evalNeuralMaterial3DCPU(pos, norm, NEURAL_WALL_CONCRETE);
  const midEclipse = evalNeuralMaterial3DCPU(
    pos,
    norm,
    interpolateProfilesCPU(NEURAL_WALL_CONCRETE, NEURAL_ECLIPSE_VOID, 0.5),
  );
  const fullEclipse = evalNeuralMaterial3DCPU(pos, norm, NEURAL_ECLIPSE_VOID);
  const fullWhite = evalNeuralMaterial3DCPU(pos, norm, NEURAL_WHITE_LIMINAL);

  assert.ok(fullEclipse.albedoMod < base.albedoMod, 'Eclipse void should be darker than concrete');
  assert.ok(fullWhite.albedoMod > base.albedoMod, 'White liminal should be brighter than concrete');
  assert.ok(
    midEclipse.albedoMod < base.albedoMod && midEclipse.albedoMod > fullEclipse.albedoMod,
    'Mid-morph concrete->eclipse should sit smoothly between endpoints',
  );
});

test('evalLinear4CPU computes exact row-major 4x4 affine transform', () => {
  const I = [
    1, 0, 0, 0,
    0, 2, 0, 0,
    0, 0, 3, 0,
    0, 0, 0, 4,
  ];
  const res = evalLinear4CPU([1, 2, 3, 4], I, [0.5, -0.5, 1.0, -1.0]);
  assert.deepEqual(res, [1.5, 3.5, 10.0, 15.0]);
});

test('compileHandwiredStencil compiles 320 CFL-stable parameters and preserves bounded fluid/blood evolution', () => {
  const spec = compileHandwiredStencil();
  assert.equal(spec.paramCount, 320);
  assert.ok(spec.waveSpeedSq > 0 && spec.waveSpeedSq < 0.25, 'Wave speed squared must satisfy 2D CFL < 0.25');
  assert.ok(spec.waveDamping > 0.9 && spec.waveDamping < 1.0);

  // Run 60 steps of a single-cell damped oscillator with blood & wetness and verify stability
  let cell: [number, number, number, number] = [0.6, 0.15, 0.8, 0.9];
  const zero: [number, number, number, number] = [0.0, 0.0, 0.2, 0.9];
  for (let i = 0; i < 60; i++) {
    cell = stepHandwiredCellCPU(cell, zero, zero, zero, zero, spec, 0);
    assert.ok(cell.every(Number.isFinite), 'All fluid channels must stay finite');
    assert.ok(Math.abs(cell[0]) < 1.2, 'Wave height must stay bounded');
    assert.ok(cell[2] >= 0 && cell[2] <= 1, 'Blood channel must remain within [0, 1]');
    assert.ok(cell[3] >= 0 && cell[3] <= 1, 'Wetness channel must remain within [0, 1]');
  }
  assert.ok(Math.abs(cell[0]) < 0.15, 'Isolated impulse should damp smoothly over 60 steps');
});

test('worldToFluidUV maps simulation footprint corners cleanly to [0, 1]', () => {
  assert.deepEqual(worldToFluidUV(FLUID_WORLD_X_MIN, FLUID_WORLD_Z_MIN), [0, 0]);
  assert.deepEqual(worldToFluidUV(FLUID_WORLD_X_MAX, FLUID_WORLD_Z_MAX), [1, 1]);
  const [u, v] = worldToFluidUV(0, -4);
  assert.equal(u, 0.5);
  assert.equal(v, 0.5);
});

test('evalHybridNeuralPbrCPU preserves exact Classic PBR when neuralMix=0 and gates crevices when neuralMix=1', () => {
  const pos: [number, number, number] = [1.8, 0.7, -4.2];
  const norm: [number, number, number] = [0.0, 1.0, 0.0];
  const creviceSample = { albedoLuma: 0.42, height: 0.14, roughness: 0.88 };
  const ridgeSample = { albedoLuma: 0.58, height: 0.86, roughness: 0.78 };

  const classic = evalHybridNeuralPbrCPU(
    creviceSample,
    pos,
    norm,
    0.8,
    NEURAL_WALL_CONCRETE,
    NEURAL_ECLIPSE_VOID,
    0.6,
    0.0,
  );
  assert.equal(classic.albedoFactor, 1.0);
  assert.equal(classic.roughness, creviceSample.roughness);
  assert.equal(classic.mossBleed, 0.0);

  const hybridCrevice = evalHybridNeuralPbrCPU(
    creviceSample,
    pos,
    norm,
    0.8,
    NEURAL_WALL_CONCRETE,
    NEURAL_ECLIPSE_VOID,
    0.6,
    1.0,
  );
  const hybridRidge = evalHybridNeuralPbrCPU(
    ridgeSample,
    pos,
    norm,
    0.8,
    NEURAL_WALL_CONCRETE,
    NEURAL_ECLIPSE_VOID,
    0.6,
    1.0,
  );

  assert.ok(Number.isFinite(hybridCrevice.albedoFactor));
  assert.ok(hybridCrevice.roughness >= 0.06 && hybridCrevice.roughness <= 0.98);
  assert.ok(
    hybridCrevice.mossBleed > hybridRidge.mossBleed,
    'Shot 07 Eclipse moss/void bleed must advance in real stone crevices before high ridges',
  );
});

test('evalNeuralVolumetricFieldCPU stays bounded in [0,1] for densities and Pixel-Net optics has 140 params', () => {
  assert.equal(PIXEL_NET_OPTICS_PARAM_COUNT, 140);
  const f1 = evalNeuralVolumetricFieldCPU([0.5, 2.8, -5.1], 12.4, 0.62);
  const f2 = evalNeuralVolumetricFieldCPU([0.5, 2.8, -5.1], 18.9, 0.62);
  assert.ok(f1.every(Number.isFinite));
  assert.ok(f1[0] >= 0 && f1[0] <= 1 && f1[1] >= 0 && f1[1] <= 1);
  assert.notEqual(f1[0], f2[0], 'Neural volumetric turbulence should evolve organically over time');
});

test('decodeNtcPbrCPU reconstructs bounded PBR channels, unit normals, and crevice-gated live (W2, b2) morphing', () => {
  assert.equal(NTC_MLP_PARAMS_PER_MATERIAL, 144);
  assert.equal(NTC_ECLIPSE_VOID_WEIGHTS.W2.length, 64);
  assert.equal(NTC_ECLIPSE_VOID_WEIGHTS.b2.length, 8);
  assert.equal(NTC_WHITE_LIMINAL_WEIGHTS.W2.length, 64);
  assert.equal(NTC_WHITE_LIMINAL_WEIGHTS.b2.length, 8);

  const identity64 = Array.from({ length: 64 }, (_, i) => (Math.floor(i / 8) === i % 8 ? 1.2 : 0.0));
  const weights = {
    W1: identity64,
    b1: [0, 0, 0, 0, 0, 0, 0, 0],
    W2: identity64,
    b2: [0, 0, 0, 0, 0, 0, 0.3, 0.2],
  };

  const base = decodeNtcPbrCPU([0.6, 0.58, 0.55, 0.52], [0.48, 0.2, 0.7, 0.6], weights);
  assert.ok(base.albedo.every((c) => c >= 0 && c <= 1));
  assert.ok(base.height >= 0 && base.height <= 1);
  assert.ok(base.roughness >= 0 && base.roughness <= 1);
  assert.ok(base.cavityAO >= 0 && base.cavityAO <= 1);
  const nLen = Math.hypot(base.normal[0], base.normal[1], base.normal[2]);
  assert.ok(Math.abs(nLen - 1.0) < 1e-5, 'Decoded analytical normal must be unit length');
  assert.ok(base.normal[2] > 0, 'Decoded analytical normalZ must point outward (+Z)');

  // Morph toward Eclipse Void (darker obsidian + green tint) and White Liminal (brighter concrete)
  const morphedEclipse = decodeNtcPbrCPU([0.6, 0.58, 0.55, 0.52], [0.48, 0.2, 0.7, 0.6], weights, {
    eclipseTarget: NTC_ECLIPSE_VOID_WEIGHTS,
    eclipseMix: 1.0,
    creviceGated: false,
  });
  const morphedWhite = decodeNtcPbrCPU([0.6, 0.58, 0.55, 0.52], [0.48, 0.2, 0.7, 0.6], weights, {
    whiteTarget: NTC_WHITE_LIMINAL_WEIGHTS,
    whiteMix: 1.0,
  });

  assert.ok(morphedEclipse.albedo[0] < base.albedo[0], 'Eclipse void morph must darken concrete red channel');
  assert.ok(
    morphedEclipse.albedo[1] > morphedEclipse.albedo[0],
    'Eclipse void morph should carry Painting 2 moss-green tint',
  );
  assert.ok(morphedWhite.albedo[0] > base.albedo[0], 'White liminal morph must lift concrete brightness');

  // Crevice-gating check: deep crevice (low height latent) should morph further than high ridge at eclipseMix=0.55
  const crevice = decodeNtcPbrCPU([0.6, 0.58, 0.55, 0.5], [0.5, 0.1, 0.7, 0.6], weights, {
    eclipseTarget: NTC_ECLIPSE_VOID_WEIGHTS,
    eclipseMix: 0.55,
    creviceGated: true,
  });
  const ridge = decodeNtcPbrCPU([0.6, 0.58, 0.55, 0.5], [0.5, 0.95, 0.7, 0.6], weights, {
    eclipseTarget: NTC_ECLIPSE_VOID_WEIGHTS,
    eclipseMix: 0.55,
    creviceGated: true,
  });
  assert.ok(
    crevice.albedo[0] < ridge.albedo[0],
    'Crevice-gated NTC morphing must darken deep crevices before raised stone ridges',
  );
});

test('validateNtcManifest accepts valid 5-material manifests and rejects malformed payloads', () => {
  assert.equal(validateNtcManifest(null), false);
  assert.equal(validateNtcManifest({ schemaVersion: 1, materials: {} }), false);

  const mkEntry = (name: string) => ({
    W1: new Array(64).fill(0),
    b1: new Array(8).fill(0),
    W2: new Array(64).fill(0),
    b2: new Array(8).fill(0),
    hiFile: `${name}_hi.png`,
    loFile: `${name}_lo.png`,
    hiSize: 128,
    loSize: 32,
    wrapU: true,
    wrapV: true,
    psnrDb: 31.4,
    origBytes: 1_000_000,
    compressedBytes: 60_000,
    compressionRatio: 16.6,
  });
  const valid = {
    schemaVersion: 1,
    architecture: 'ntc-2level-8x8x8-tanh-sigmoid',
    channels: ['r', 'g', 'b', 'nx', 'ny', 'h', 'rough', 'ao'],
    meanPsnrDb: 31.4,
    totalOrigBytes: 5_000_000,
    totalCompressedBytes: 300_000,
    totalCompressionRatio: 16.6,
    materials: {
      wallConcrete: mkEntry('wallConcrete'),
      walkwayFissure: mkEntry('walkwayFissure'),
      throneStone: mkEntry('throneStone'),
      floorGrit: mkEntry('floorGrit'),
      charcoal: mkEntry('charcoal'),
    },
  };
  assert.equal(validateNtcManifest(valid), true);
});

test('3D Radiance Cascades bounds, packed 2D atlas geometry, bounce gain, and octahedral encoding round-trip', () => {
  assert.equal(RC_VOXEL_ATLAS_W, 576);
  assert.equal(RC_VOXEL_ATLAS_H, 256);
  assert.equal(RC_C2_ATLAS_W, 192);
  assert.equal(RC_C2_ATLAS_H, 96);
  assert.equal(RC_C1_ATLAS_W, 288);
  assert.equal(RC_C1_ATLAS_H, 128);
  assert.equal(RC_C0_ATLAS_W, 192);
  assert.equal(RC_C0_ATLAS_H, 96);
  assert.ok(RC_MULTI_BOUNCE_GAIN > 0 && RC_MULTI_BOUNCE_GAIN < 0.85, 'Multi-bounce gain must conserve energy');

  assert.deepEqual(worldToRcUVW(RC_WORLD_MIN[0], RC_WORLD_MIN[1], RC_WORLD_MIN[2]), [0, 0, 0]);
  assert.deepEqual(worldToRcUVW(RC_WORLD_MAX[0], RC_WORLD_MAX[1], RC_WORLD_MAX[2]), [1, 1, 1]);

  const [au, av] = gridIndexToAtlasUV(23, 15, 47, RC_VOXEL_DIM, RC_VOXEL_TILES);
  assert.ok(au > 0 && au < 1 && av > 0 && av < 1, 'Atlas UV must sit strictly inside [0, 1]^2');

  // Verify octahedral direction encode -> decode round-trip across all 8 octants
  const dirs: [number, number, number][] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0, 0, -1],
    [0.57735, 0.57735, 0.57735],
    [-0.57735, 0.57735, -0.57735],
    [0.40825, -0.8165, -0.40825],
    [-0.70711, -0.70711, 0.0],
  ];
  for (const [dx, dy, dz] of dirs) {
    const len = Math.hypot(dx, dy, dz);
    const ux = dx / len;
    const uy = dy / len;
    const uz = dz / len;
    const [u, v] = octahedralEncodeCPU(ux, uy, uz);
    assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1);
    const [rx, ry, rz] = octahedralDecodeCPU(u, v);
    const err = Math.hypot(rx - ux, ry - uy, rz - uz);
    assert.ok(err < 1e-5, `Octahedral round-trip error ${err} too large for [${ux},${uy},${uz}]`);
  }
});


