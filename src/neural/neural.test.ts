import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildBrutalistCorridorGeometry, BAKED_LM_GUTTER_PX } from '../baking/corridorGeometry';
import {
  floatToHalf,
  halfToFloat,
  decodeRgbeToFloatRGB,
  parseNlm1ToHalfRGBA,
  parseNpr1ToPackedAtlas,
  evalBakedProbeSHCPU,
  type BakedGiMeta,
} from './bakedGi';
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
import {
  STYLE_MOTION_MLP_PARAM_COUNT,
  evalStyleMotionMlp,
  evaluateCoupledSpineJhatka,
  evaluateCrawlerNailPlacement,
  evaluateWeirdSphereTouchPush,
  evaluateWeirdPattiRip,
  evaluateJlRisePointCollapse,
  evaluateFinisherTwoHandGesture,
  type CultistStyleId,
} from './neuralMotion';
import {
  evaluateJusticeLadyFacialState,
  applyArkitMorphFrame,
} from './facialRig';
import {
  CONFUSED_CROWD_COUNT,
  CONFUSED_CROWD_PARAM_COUNT,
  evaluateConfusedCrowd,
} from './confusedCrowd';
import {
  buildSaariTrainClothGeometry,
  buildBlackPattiClothGeometry,
  buildCultistShroudGeometry,
  computeCapsuleDeltaQuat,
  computeCalibratedClothWindForce,
  computePattiRipImpulse,
  SAARI_SEG_X,
  SAARI_SEG_Z,
  SAARI_MASS_KG,
  PATTI_MASS_KG,
  SHROUD_MASS_KG,
  PATTI_CLOTH_SEG_U,
  PATTI_CLOTH_SEG_V,
  SHROUD_SEG_X,
  SHROUD_SEG_Z,
} from './nedoCloth';
import { validateClothMesh } from 'nedo-web-sim';
import { evaluateBreathAudioEnvelope } from '../audio';

test('all neural material profiles are compact (< 1 KB / 80 params each) and bounded', () => {
  assert.equal(ALL_NEURAL_MATERIAL_PROFILES.length, 9);
  assert.equal(TOTAL_NEURAL_MATERIAL_PARAMS, 720);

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

test('live (W, b) weight-morphing transitions smoothly from concrete to eclipse void', () => {
  const pos: [number, number, number] = [2.2, 1.8, -5.1];
  const norm: [number, number, number] = [0.6, 0.8, 0.0];

  const base = evalNeuralMaterial3DCPU(pos, norm, NEURAL_WALL_CONCRETE);
  const midEclipse = evalNeuralMaterial3DCPU(
    pos,
    norm,
    interpolateProfilesCPU(NEURAL_WALL_CONCRETE, NEURAL_ECLIPSE_VOID, 0.5),
  );
  const fullEclipse = evalNeuralMaterial3DCPU(pos, norm, NEURAL_ECLIPSE_VOID);

  assert.ok(fullEclipse.albedoMod < base.albedoMod, 'Eclipse void should be darker than concrete');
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

  // Morph toward Eclipse Void (darker obsidian + green tint)
  const morphedEclipse = decodeNtcPbrCPU([0.6, 0.58, 0.55, 0.52], [0.48, 0.2, 0.7, 0.6], weights, {
    eclipseTarget: NTC_ECLIPSE_VOID_WEIGHTS,
    eclipseMix: 1.0,
    creviceGated: false,
  });

  assert.ok(morphedEclipse.albedo[0] < base.albedo[0], 'Eclipse void morph must darken concrete red channel');
  assert.ok(
    morphedEclipse.albedo[1] > morphedEclipse.albedo[0],
    'Eclipse void morph should carry Painting 2 moss-green tint',
  );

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

test('neuralMotion: 8->8->8 style MLP stays bounded across all 6 cultist styles and distinguishes personalities', () => {
  assert.equal(STYLE_MOTION_MLP_PARAM_COUNT, 144);
  const styles: CultistStyleId[] = [
    'crawler',
    'walker',
    'sprinter',
    'weird',
    'relentless',
    'confused',
  ];
  const outputs = new Map<CultistStyleId, ReturnType<typeof evalStyleMotionMlp>>();
  for (const st of styles) {
    const r = evalStyleMotionMlp(0.5, 0.866, 0.7, st, 0.65, 1.7);
    outputs.set(st, r);
    for (const [k, v] of Object.entries(r)) {
      assert.ok(Number.isFinite(v), `${st}.${k} must be finite`);
      assert.ok(Math.abs(v) < 0.35, `${st}.${k}=${v} must stay physically bounded`);
    }
  }
  const sprinter = outputs.get('sprinter')!;
  const walker = outputs.get('walker')!;
  assert.ok(
    Math.abs(sprinter.spinePitch - walker.spinePitch) > 0.05,
    'Sprinter and Gentle Walker must produce distinct torso pitch signatures',
  );
});

test('neuralMotion: coupled cervical-spine jhatka, anticipatory hyperventilation, and all 5 acting beats', () => {
  // Anticipatory hyperventilation ramps before first strike (t = 55.2s)
  const preCalm = evaluateCoupledSpineJhatka(50.0, false, 0);
  const preFear = evaluateCoupledSpineJhatka(54.9, false, 0);
  assert.ok(preFear.hyperventilation > 0.75 && preFear.hyperventilation > preCalm.hyperventilation);

  // Propagating coupled impact wave after strike at 55.2s
  const atImpact = evaluateCoupledSpineJhatka(55.25, false, 0);
  const waveMid = evaluateCoupledSpineJhatka(55.42, false, 0);
  const settled = evaluateCoupledSpineJhatka(58.0, false, 0);
  assert.ok(atImpact.headPitch > 0.25, 'Immediate head jhatka whip must fire on impact');
  assert.ok(waveMid.spine2Pitch > 0.04, 'Impact wave must propagate into thoracic Spine2');
  assert.ok(Math.abs(waveMid.taraazooWave) > 0.02, 'Impact wave must excite Taraazoo chain');
  assert.ok(Math.abs(settled.headPitch) < 0.02, 'Coupled wave must damp back to stillness');

  // Beat 1: Crawler two-finger nail placement
  const b1Place = evaluateCrawlerNailPlacement(53.6);
  const b1Pause = evaluateCrawlerNailPlacement(54.5);
  const b1Driven = evaluateCrawlerNailPlacement(55.4);
  assert.equal(b1Place.nailVisible, true);
  assert.ok(b1Place.reachWeight > 0.5 && b1Pause.nailLerpToCrown > 0.9 && b1Driven.hammeredDepth > 0.8);

  // Beat 2: Weird One stick touch + Eclipse push
  const b2Touch = evaluateWeirdSphereTouchPush(98.0);
  const b2Push = evaluateWeirdSphereTouchPush(108.0);
  assert.ok(b2Touch.touchReach > 0.85 && b2Push.pushWeight > 0.75);

  // Beat 3: Weird One stealth crouch + patti rip + 38Hz recoil
  const b3Rip = evaluateWeirdPattiRip(139.0);
  const b3Recoil = evaluateWeirdPattiRip(139.8);
  assert.ok(b3Rip.leftReach > 0.7 && b3Recoil.recoilBack > 0.5);

  // Beat 4: JL throne rise weight-shift & dead-drop collapse
  const b4Rise = evaluateJlRisePointCollapse(120.2, 0.5, 0.4, false);
  const b4Dead = evaluateJlRisePointCollapse(155.0, 1.0, 0.0, true);
  assert.ok(b4Rise.torsoForwardShift > 0.2 && b4Dead.collapseWeight > 0.8);

  // Beat 5: Finisher two-hand hammering pantomime with TWO distinct phantom taps before cut to black
  const tap1 = evaluateFinisherTwoHandGesture(175.55);
  const valley = evaluateFinisherTwoHandGesture(176.02);
  const tap2 = evaluateFinisherTwoHandGesture(176.50);
  assert.ok(tap1.leftNailRaise > 0.85 && tap2.rightHammerRaise > 0.9);
  assert.ok(
    tap1.phantomTapOffset > 0.65 && tap2.phantomTapOffset > 0.75 && valley.phantomTapOffset < 0.35,
    'Finisher pantomime must perform two distinct slow phantom downward tapping beats',
  );
});

test('facialRig: clean screenplay expression telemetry & zero-overhead ARKit 52-blendshape drop-in hook', () => {
  const shot02Smile = evaluateJusticeLadyFacialState(
    24.5,
    { dead: false, breathPhase: 0.6, lipTremble: 0.5, screamIntensity: 0, pattiDetached: false },
    0,
  );
  const postSmileCollapse = evaluateJusticeLadyFacialState(
    29.0,
    { dead: false, breathPhase: 0.6, lipTremble: 0.5, screamIntensity: 0, pattiDetached: false },
    0,
  );
  assert.ok(shot02Smile.unfinishedSmile > 0.5, 'Unfinished smile must peak gently in Shot 02');
  assert.ok(postSmileCollapse.unfinishedSmile < 0.05, 'Unfinished smile must collapse sharply before first strike');

  const shot09Scream = evaluateJusticeLadyFacialState(
    141.0,
    { dead: false, breathPhase: 0.8, lipTremble: 1.0, screamIntensity: 0.95, pattiDetached: true },
    0.1,
  );
  assert.ok(shot09Scream.jawOpen > 0.65, 'Shot 09 silent shout must open jaw wide');
  assert.ok(shot09Scream.eyeSquint > 0.65, 'Unveiled Shot 09 face must exhibit intense brow/eye squint');

  // Verify ARKit 52-blendshape track interpolation hook
  const mockMesh = {
    morphTargetDictionary: { jawOpen: 0, mouthSmileLeft: 1 },
    morphTargetInfluences: [0, 0],
  };
  applyArkitMorphFrame(
    mockMesh,
    {
      fps: 30,
      frames: [
        { time: 0.0, weights: { jawOpen: 0.0, mouthSmileLeft: 0.2 } },
        { time: 1.0, weights: { jawOpen: 0.8, mouthSmileLeft: 0.6 } },
      ],
    },
    0.5,
  );
  assert.ok(Math.abs(mockMesh.morphTargetInfluences[0] - 0.4) < 1e-5);
  assert.ok(Math.abs(mockMesh.morphTargetInfluences[1] - 0.4) < 1e-5);
});

test('baked NTC bundle exists on disk with valid schema, 10 latent PNGs, and > 25 dB mean PSNR', () => {
  const ntcJsonPath = path.join(process.cwd(), 'public', 'jlassets', 'neural', 'ntc_weights.json');
  assert.ok(fs.existsSync(ntcJsonPath), 'public/jlassets/neural/ntc_weights.json must be baked on disk');
  const parsed = JSON.parse(fs.readFileSync(ntcJsonPath, 'utf8'));
  assert.equal(validateNtcManifest(parsed), true, 'Baked ntc_weights.json must pass validateNtcManifest');
  assert.ok(parsed.meanPsnrDb > 28.0, `Expected mean PSNR > 28 dB for 256x64 NTC, got ${parsed.meanPsnrDb}`);
  assert.ok(parsed.totalCompressionRatio > 25.0, `Expected >25x NTC compression ratio, got ${parsed.totalCompressionRatio}`);

  for (const key of ['wallConcrete', 'walkwayFissure', 'throneStone', 'floorGrit', 'charcoal'] as const) {
    const entry = parsed.materials[key];
    assert.ok(
      fs.existsSync(path.join(process.cwd(), 'public', 'jlassets', entry.hiFile)),
      `Missing baked Hi latent PNG: ${entry.hiFile}`,
    );
    assert.ok(
      fs.existsSync(path.join(process.cwd(), 'public', 'jlassets', entry.loFile)),
      `Missing baked Lo latent PNG: ${entry.loFile}`,
    );
  }
});

test('confusedCrowd: 120-param handwired MLP drives 10 distinct non-collinear cultists with deterministic scrub replay & Step-Inside reactivity', () => {
  assert.equal(CONFUSED_CROWD_COUNT, 10);
  assert.equal(CONFUSED_CROWD_PARAM_COUNT, 120);

  const corpse = { x: -2.4, z: 3.0 };
  const finisher = { x: -3.5, z: 4.5 };
  const witness = { x: 0.8, z: 5.2 };

  const passA = evaluateConfusedCrowd(170.4, corpse, finisher, witness, null);
  evaluateConfusedCrowd(164.0, corpse, finisher, witness, null);
  const passB = evaluateConfusedCrowd(170.4, corpse, finisher, witness, null);
  assert.deepEqual(passA, passB, 'Confused crowd trajectories must be 100% scrub-deterministic');
  assert.equal(passA.length, 10);

  const headings = passA.map((a) => Math.round(a.headingYaw * 100) / 100);
  const uniqueHeadings = new Set(headings);
  assert.ok(uniqueHeadings.size >= 6, `Expected organic dispersed headings, got ${uniqueHeadings.size} unique`);
  const minX = Math.min(...passA.map((a) => a.x));
  const maxX = Math.max(...passA.map((a) => a.x));
  assert.ok(maxX - minX > 8.0, 'Confused crowd must disperse organically across the mirror sea');

  const firstAgent = passA[0];
  const nearPlayer = { x: firstAgent.x + 2.5, z: firstAgent.z + 1.2 };
  const reactive = evaluateConfusedCrowd(170.4, corpse, finisher, witness, nearPlayer);
  assert.equal(reactive[0].gazeMode, 'player');
  assert.notEqual(reactive[0].headYaw, passA[0].headYaw);
});

test('nedoCloth: all 3 welded cloth meshes pass validateClothMesh, preserve restPosition/restNormal, and isolate free patti knot tails', () => {
  const saari = buildSaariTrainClothGeometry(SAARI_SEG_X, SAARI_SEG_Z);
  const patti = buildBlackPattiClothGeometry(PATTI_CLOTH_SEG_U, PATTI_CLOTH_SEG_V);
  const shroud = buildCultistShroudGeometry(SHROUD_SEG_X, SHROUD_SEG_Z);

  for (const [label, data] of [
    ['saari', saari],
    ['patti', patti],
    ['shroud', shroud],
  ] as const) {
    const check = validateClothMesh(data.simPositions, data.simTriangles);
    assert.equal(check.valid, true, `${label} cloth mesh must pass validateClothMesh`);
    assert.ok(data.geometry.getAttribute('restPosition'), `${label} must preserve restPosition for zero-swim NTC/Hybrid shading`);
    assert.ok(data.geometry.getAttribute('restNormal'), `${label} must preserve restNormal`);
    assert.ok(data.pinIndices.length > 0, `${label} must define kinematic pin indices`);
  }

  assert.equal(saari.pinIndices.length, SAARI_SEG_X + 1, 'Saari waist row must pin all 15 top vertices');
  assert.equal(shroud.pinIndices.length, SHROUD_SEG_X + 1, 'Cultist shroud must pin all 7 shoulder vertices');
  assert.ok(
    (patti.secondaryFreeIndices?.length ?? 0) > 0,
    'Black Patti must leave rear knot tail columns unpinned for live flutter',
  );
  const pattiPinSet = new Set(patti.pinIndices);
  for (const tailIdx of patti.secondaryFreeIndices ?? []) {
    assert.equal(pattiPinSet.has(tailIdx), false, 'Patti knot tail vertex must not overlap pinned wrap vertices');
  }
});

test('nedoCloth: computeCapsuleDeltaQuat produces exact midpoint and delta quaternion for aligned, 90deg, and 180deg bones', () => {
  const mid: [number, number, number] = [0, 0, 0];
  const quat: [number, number, number, number] = [0, 0, 0, 1];

  // Identity when aligned along +Y
  computeCapsuleDeltaQuat([0, 1, 0], [1, 0.5, -2], [1, 1.5, -2], mid, quat);
  assert.deepEqual(mid, [1, 1, -2]);
  assert.ok(Math.abs(quat[3] - 1) < 1e-6 && Math.hypot(quat[0], quat[1], quat[2]) < 1e-6);

  // 90 deg rotation from +Y to +X (rotate -90 deg around Z)
  computeCapsuleDeltaQuat([0, 1, 0], [0, 0, 0], [2, 0, 0], mid, quat);
  assert.deepEqual(mid, [1, 0, 0]);
  const qNorm = Math.hypot(quat[0], quat[1], quat[2], quat[3]);
  assert.ok(Math.abs(qNorm - 1) < 1e-5, 'Delta quaternion must be unit length');
  assert.ok(Math.abs(quat[2] + Math.SQRT1_2) < 1e-5 && Math.abs(quat[3] - Math.SQRT1_2) < 1e-5);

  // 180 deg flip (+Y -> -Y)
  computeCapsuleDeltaQuat([0, 1, 0], [0, 2, 0], [0, 0, 0], mid, quat);
  assert.deepEqual(mid, [0, 1, 0]);
  assert.ok(Math.abs(quat[3]) < 1e-5 && Math.abs(Math.hypot(quat[0], quat[1], quat[2]) - 1) < 1e-5);
});

test('audio: evaluateBreathAudioEnvelope transitions 0.31Hz labored snoring -> 1.85Hz fear panting -> dead silence at 153.2s', () => {
  const calm = evaluateBreathAudioEnvelope(12.0, false, 0.0);
  const panic = evaluateBreathAudioEnvelope(54.8, false, 1.0);
  const deadFlag = evaluateBreathAudioEnvelope(140.0, true, 0.9);
  const postDeathTime = evaluateBreathAudioEnvelope(153.2, false, 0.8);

  assert.ok(Math.abs(calm.rateHz - 0.31) < 1e-6, `Baseline snoring rate should be 0.31Hz, got ${calm.rateHz}`);
  assert.ok(calm.snoreFlutter > 0.9, 'Baseline calm breathing should carry labored snore flutter');
  assert.ok(Math.abs(panic.rateHz - 1.85) < 1e-6, `Peak fear panting rate should be 1.85Hz, got ${panic.rateHz}`);
  assert.ok(panic.gain > calm.gain && panic.formantHz > calm.formantHz);
  assert.equal(panic.snoreFlutter, 0, 'Peak hyperventilation panting should suppress baseline snore rattle');
  assert.equal(deadFlag.gain, 0);
  assert.equal(deadFlag.rateHz, 0);
  assert.equal(postDeathTime.gain, 0);
  assert.equal(postDeathTime.rateHz, 0);
});

test('nedoCloth: SI forces stay zero indoors, bounded (< 0.45g) in wind/shockwave, and rip impulse yields realistic human yank speed', () => {
  // Act 1 indoor bunker: strictly ZERO wind so cloth never flutters indoors!
  assert.deepEqual(computeCalibratedClothWindForce(SAARI_MASS_KG, 0, 14.0, 0.0, 0.0, 0.0, false), [0, 0, 0]);
  assert.deepEqual(computeCalibratedClothWindForce(PATTI_MASS_KG, 0, 14.0, 0.0, 0.0, 0.0, false), [0, 0, 0]);
  assert.deepEqual(computeCalibratedClothWindForce(SAARI_MASS_KG, 0, 160.0, 1.0, 1.0, 0.0, true), [0, 0, 0]);

  // Painting 2 open sea breeze & Shot 09 shockwave stay physically calm (<= 0.45 g!)
  for (const mass of [SAARI_MASS_KG, PATTI_MASS_KG, SHROUD_MASS_KG]) {
    const breeze = computeCalibratedClothWindForce(mass, 0.4, 128.0, 1.0, 1.0, 0.0, false);
    const breezeG = Math.hypot(breeze[0], breeze[1], breeze[2]) / (mass * 9.81);
    assert.ok(breezeG > 0.05 && breezeG < 0.20, `Breeze G-load ${breezeG} should stay dignified (0.05..0.20g)`);

    const shock = computeCalibratedClothWindForce(mass, 0.4, 140.0, 1.0, 1.0, 1.0, false);
    const shockG = Math.hypot(shock[0], shock[1], shock[2]) / (mass * 9.81);
    assert.ok(shockG > 0.25 && shockG < 0.45, `Shockwave G-load ${shockG} must stay bounded (< 0.45g)`);
  }

  // Black Patti rip impulse produces realistic ~1.35 m/s human yank speed (NOT 200 m/s!)
  const j = computePattiRipImpulse(0.8, 0.2, -0.5, PATTI_MASS_KG);
  const deltaV = Math.hypot(j[0], j[1], j[2]) / PATTI_MASS_KG;
  assert.ok(deltaV >= 1.0 && deltaV <= 2.0, `Expected human yank speed 1..2 m/s, got ${deltaV} m/s`);
});

test('corridorGeometry: dense brutalist micro-architecture packs valid non-overlapping UV1 atlas with >= 6px gutter', () => {
  const built = buildBrutalistCorridorGeometry();
  assert.ok(built.stats.bakedTriCount >= 1500, 'Expected dense micro-architecture concrete triangles');
  assert.ok(built.stats.occluderTriCount >= 5000, 'Expected pier/throne/iron occluder triangles');
  assert.ok(built.stats.minGutterPx >= BAKED_LM_GUTTER_PX);
  assert.ok(built.stats.texelsPerMeter > 2.0);

  // Verify every UV1 coordinate across all baked triangles stays strictly inside [0, 1]^2
  for (const tri of built.bakeTriangles) {
    for (const uvPair of [tri.uv0, tri.uv1, tri.uv2]) {
      assert.ok(uvPair[0] >= 0 && uvPair[0] <= 1, `UV1 u out of range: ${uvPair[0]}`);
      assert.ok(uvPair[1] >= 0 && uvPair[1] <= 1, `UV1 v out of range: ${uvPair[1]}`);
    }
  }
  // Verify runtime BufferGeometries expose valid uv1 attributes
  for (const geo of [
    built.geometries.leftWingConcrete,
    built.geometries.rightWingConcrete,
    built.geometries.ceilingConcrete,
    built.geometries.chamberStaticConcrete,
    built.geometries.daisConcrete,
    built.geometries.darkPortalConcrete,
  ]) {
    assert.ok(geo.getAttribute('position').count > 0);
    assert.ok(geo.getAttribute('uv1').count === geo.getAttribute('position').count);
  }
});

test('bakedGi: Float16 & Ward RGBE decoders round-trip accurately and disk 4-bounce GI bundle verifies directional chiaroscuro', () => {
  for (const val of [0, 0.015, 0.5, 1.0, 2.75, 14.5, -0.35]) {
    const h = floatToHalf(val);
    const back = halfToFloat(h);
    assert.ok(Math.abs(back - val) <= Math.max(0.002, Math.abs(val) * 0.004), `f16 round-trip failed for ${val} -> ${back}`);
  }
  const rgbeSample = new Uint8Array([192, 128, 64, 129]); // ~[1.5, 1.0, 0.5]
  const [rr, rg, rb] = decodeRgbeToFloatRGB(rgbeSample, 0);
  assert.ok(rr > rg && rg > rb && rr > 1.4 && rr < 1.6);

  const jlAssetsDir = path.resolve(process.cwd(), 'public/jlassets');
  const metaPath = path.join(jlAssetsDir, 'baked/baked_gi_meta.json');
  assert.ok(fs.existsSync(metaPath), 'public/jlassets/baked/baked_gi_meta.json must exist on disk');
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as BakedGiMeta;
  assert.equal(meta.lmRes, 1024);
  assert.equal(meta.bounces, 4);
  assert.deepEqual(meta.probeDims, [32, 20, 64]);

  const lmTubeBuf = fs.readFileSync(path.join(jlAssetsDir, meta.files.lmTube));
  const lmParsed = parseNlm1ToHalfRGBA(
    lmTubeBuf.buffer.slice(lmTubeBuf.byteOffset, lmTubeBuf.byteOffset + lmTubeBuf.byteLength),
  );
  assert.equal(lmParsed.width, 1024);
  assert.equal(lmParsed.height, 1024);

  const shTubeBuf = fs.readFileSync(path.join(jlAssetsDir, meta.files.probesTube));
  const shParsed = parseNpr1ToPackedAtlas(
    shTubeBuf.buffer.slice(shTubeBuf.byteOffset, shTubeBuf.byteOffset + shTubeBuf.byteLength),
  );
  assert.equal(shParsed.atlasW, 256);
  assert.equal(shParsed.atlasH, 480);

  // Evaluate 4-bounce directional SH irradiance beneath the crooked tube vs deep occluded side alcove!
  const throneUp = evalBakedProbeSHCPU(
    shParsed.rawHalfProbes,
    meta.probeDims,
    meta.probeMin,
    meta.probeMax,
    [0.0, 1.6, -5.0],
    [0.0, 1.0, 0.0],
  );
  const throneDown = evalBakedProbeSHCPU(
    shParsed.rawHalfProbes,
    meta.probeDims,
    meta.probeMin,
    meta.probeMax,
    [0.0, 1.6, -5.0],
    [0.0, -1.0, 0.0],
  );
  const deepAlcove = evalBakedProbeSHCPU(
    shParsed.rawHalfProbes,
    meta.probeDims,
    meta.probeMin,
    meta.probeMax,
    [-9.5, 1.6, 12.0],
    [1.0, 0.0, 0.0],
  );
  assert.ok(throneUp[0] > 0.05, `Expected bright overhead tube irradiance at throne, got ${throneUp[0]}`);
  assert.ok(throneUp[0] > throneDown[0] * 1.4, 'Up-facing normal beneath tube must receive stronger L1 SH irradiance than down-facing');
  assert.ok(throneUp[0] > deepAlcove[0] * 3.0, 'Hero throne zone must be dramatically brighter than deep occluded side alcove');
});





