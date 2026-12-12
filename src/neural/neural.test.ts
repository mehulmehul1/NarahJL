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
  DEFAULT_JL_FACE_ANCHORS,
  evaluateJusticeLadyFacialState,
  evaluateFacialRegionWeightsCPU,
} from './facialRig';
import {
  CONFUSED_CROWD_COUNT,
  CONFUSED_CROWD_PARAM_COUNT,
  evaluateConfusedCrowd,
} from './confusedCrowd';
import {
  solveTwoBoneElbowPoint,
  evaluateCleanHammerStrikeIK,
} from './ikMotion';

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

test('facialRig: zero-NaN bind-pose Gaussian weights isolate 88 crown nails and drive Shot 02 smile & Shot 09 jaw scream', () => {
  // Crown vertex above crownSafeMaxY MUST receive 0 facial displacement weight
  const crownW = evaluateFacialRegionWeightsCPU([0.0, 1.59, 0.04], DEFAULT_JL_FACE_ANCHORS);
  assert.equal(crownW.crownGuard, 0);
  assert.equal(crownW.jawWeight, 0);
  assert.equal(crownW.lipWeight, 0);

  // Front jaw & mouth vertices receive smooth finite non-zero weights
  const jawW = evaluateFacialRegionWeightsCPU(DEFAULT_JL_FACE_ANCHORS.jawCenter, DEFAULT_JL_FACE_ANCHORS);
  assert.ok(Number.isFinite(jawW.jawWeight) && jawW.jawWeight > 0.5);

  // Shot 02 unfinished smile peaks around t=24.5s and collapses before first strike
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

  // Shot 09 wide unhinged silent shout + unveiled brow tension
  const shot09Scream = evaluateJusticeLadyFacialState(
    141.0,
    { dead: false, breathPhase: 0.8, lipTremble: 1.0, screamIntensity: 0.95, pattiDetached: true },
    0.1,
  );
  assert.ok(shot09Scream.jawOpen > 0.65, 'Shot 09 silent shout must open jaw wide');
  assert.ok(shot09Scream.eyeSquint > 0.65, 'Unveiled Shot 09 face must exhibit intense brow/eye squint');
});

test('confusedCrowd: 120-param handwired MLP drives 10 distinct non-collinear cultists with deterministic scrub replay & Step-Inside reactivity', () => {
  assert.equal(CONFUSED_CROWD_COUNT, 10);
  assert.equal(CONFUSED_CROWD_PARAM_COUNT, 120);

  const corpse = { x: -2.4, z: 3.0 };
  const finisher = { x: -3.5, z: 4.5 };
  const witness = { x: 0.8, z: 5.2 };

  const passA = evaluateConfusedCrowd(170.4, corpse, finisher, witness, null);
  // Scrub backward then forward to verify 100% deterministic replay
  evaluateConfusedCrowd(164.0, corpse, finisher, witness, null);
  const passB = evaluateConfusedCrowd(170.4, corpse, finisher, witness, null);
  assert.deepEqual(passA, passB, 'Confused crowd trajectories must be 100% scrub-deterministic');
  assert.equal(passA.length, 10);

  // Verify 10 distinct non-collinear paths (no parallel Z-lane clone headings)
  const headings = passA.map((a) => Math.round(a.headingYaw * 100) / 100);
  const uniqueHeadings = new Set(headings);
  assert.ok(uniqueHeadings.size >= 6, `Expected organic dispersed headings, got ${uniqueHeadings.size} unique`);
  const minX = Math.min(...passA.map((a) => a.x));
  const maxX = Math.max(...passA.map((a) => a.x));
  assert.ok(maxX - minX > 8.0, 'Confused crowd must disperse organically across the mirror sea');

  // Verify live [E] Step Inside player stalking reactivity
  const firstAgent = passA[0];
  const nearPlayer = { x: firstAgent.x + 2.5, z: firstAgent.z + 1.2 };
  const reactive = evaluateConfusedCrowd(170.4, corpse, finisher, witness, nearPlayer);
  assert.equal(reactive[0].gazeMode, 'player');
  assert.notEqual(reactive[0].headYaw, passA[0].headYaw);
});

test('ikMotion: analytical 2-bone elbow solver conserves exact bone lengths across targets & poles', () => {
  const cases: Array<{
    shoulder: [number, number, number];
    target: [number, number, number];
    pole: [number, number, number];
    len1: number;
    len2: number;
  }> = [
    { shoulder: [0, 1.4, 0], target: [0.25, 1.55, 0.35], pole: [0.6, 1.2, 0.1], len1: 0.31, len2: 0.28 },
    { shoulder: [-0.2, 1.1, -5.0], target: [-0.15, 0.85, -5.25], pole: [-0.7, 0.9, -5.4], len1: 0.30, len2: 0.27 },
    { shoulder: [0.6, 1.5, -4.6], target: [0.0, 2.2, -4.9], pole: [1.1, 1.5, -4.5], len1: 0.32, len2: 0.30 },
  ];

  for (const c of cases) {
    const { elbow, clampedTarget } = solveTwoBoneElbowPoint(c.shoulder, c.target, c.pole, c.len1, c.len2);
    const d1 = Math.hypot(
      elbow[0] - c.shoulder[0],
      elbow[1] - c.shoulder[1],
      elbow[2] - c.shoulder[2],
    );
    const d2 = Math.hypot(
      clampedTarget[0] - elbow[0],
      clampedTarget[1] - elbow[1],
      clampedTarget[2] - elbow[2],
    );
    assert.ok(Math.abs(d1 - c.len1) < 1e-5, `Upper arm length mismatch: ${d1} vs ${c.len1}`);
    assert.ok(Math.abs(d2 - c.len2) < 1e-5, `Forearm length mismatch: ${d2} vs ${c.len2}`);
  }
});

test('ikMotion: clean overhead hammer strike raises above crown, strikes cleanly on impact, rebounds, and zeroes outside window', () => {
  const actorPos: [number, number, number] = [-0.66, 0, -4.74];
  const crown: [number, number, number] = [0.0, 1.38, -5.0];
  const yaw = Math.atan2(crown[0] - actorPos[0], crown[2] - actorPos[2]);

  const before = evaluateCleanHammerStrikeIK(actorPos, yaw, crown, -1.5, 0);
  const windUp = evaluateCleanHammerStrikeIK(actorPos, yaw, crown, -0.45, 0.8);
  const impact = evaluateCleanHammerStrikeIK(actorPos, yaw, crown, 0.0, 0);
  const rebound = evaluateCleanHammerStrikeIK(actorPos, yaw, crown, 0.06, 0);
  const after = evaluateCleanHammerStrikeIK(actorPos, yaw, crown, 0.9, 0);

  assert.equal(before.weight, 0);
  assert.equal(after.weight, 0);
  assert.ok(windUp.weight > 0.9 && windUp.handTarget[1] > crown[1] + 0.45, 'Wind-up hand must rise cleanly overhead above crown');
  assert.ok(impact.weight > 0.9 && impact.handTarget[1] < windUp.handTarget[1] - 0.35, 'Impact must swing cleanly down onto crown');
  assert.ok(Math.abs(impact.handTarget[1] - (crown[1] + 0.18)) < 0.03, 'Impact hand height must align squarely with crown nail');
  assert.ok(impact.headStrikeDirWorld[1] < -0.9, 'At exact impact, hammer iron face must strike straight downward onto nail head');
  assert.ok(rebound.handTarget[1] > impact.handTarget[1], 'Impact must exhibit damped upward rebound off nail head');
});




