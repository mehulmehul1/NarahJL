import * as THREE from 'three/webgpu';
import {
  Fn,
  uniform,
  uv,
  positionWorld,
  normalWorld,
  normalView,
  cameraPosition,
  screenUV,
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
  pow,
  exp,
  sqrt,
  length,
  dot,
  normalize,
  max,
  fract,
  floor,
  texture,
  bumpMap,
  pass,
  mrt,
  output,
  reflector,
  nodeObject,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import {
  evalHybridNeuralPbr,
  evalNeuralDomainWarp,
  evalNeuralVolumetricField,
} from './neural/mlpNodes';
import {
  NEURAL_FLOOR_GRIT,
  NEURAL_ECLIPSE_VOID,
} from './neural/neuralMaterials';
import {
  FLUID_WORLD_X_MIN,
  FLUID_WORLD_Z_MIN,
  FLUID_WORLD_WIDTH,
  FLUID_WORLD_DEPTH,
  type HandwiredNeuralFluid,
} from './neural/handwiredFluid';
import {
  decodeNtcPbr,
  NTC_ECLIPSE_VOID_WEIGHTS,
  type NtcLoadedMaterial,
} from './neural/ntcDecoder';
import type { RadianceCascades3D } from './neural/radianceCascades3D';
import type { BakedGiBundle } from './neural/bakedGi';
import type { SlicedPbrSet } from './assets';

export type FilmUniforms = ReturnType<typeof createFilmUniforms>;

export function createFilmUniforms() {
  return {
    uTime: uniform(0.0),
    uFluorescentK: uniform(1.0),
    uOrbGlow: uniform(0.0),
    uOrbPos: uniform(new THREE.Vector3(0.4, 1.65, 0.8)),
    uEclipseMix: uniform(0.0),
    uMirrorFlood: uniform(0.0),
    uScreamIntensity: uniform(0.0),
    uRippleEnergy: uniform(0.18),
    uSphereAudioEnergy: uniform(0.22),
    uStrikeImpulse: uniform(0.0),
    uVacuumSilence: uniform(0.0),
    uBloodCenter: uniform(new THREE.Vector3(-1.8, 0.0, 3.2)),
    uBloodRadius: uniform(0.0),
    uMonochrome: uniform(1.0),
    uMossSplit: uniform(0.0),
    uCrimsonBleed: uniform(0.0),
    uSurveillance: uniform(0.0),
    uExposure: uniform(1.04),
    uVignette: uniform(0.58),
    uChromaticAberration: uniform(0.0),
    uDofBlur: uniform(0.0),
    uFocusDistance: uniform(6.0),
    uCutToBlack: uniform(0.0),
    uDropPhase: uniform(0.0),
    uNeuralMix: uniform(1.0),
    /** 0 = Final Cinema, 1 = Raw Baked + Dynamic GI Only, 2 = NTC Decoded Normals & Height */
    uDebugMode: uniform(0.0),
    uGiIntensity: uniform(1.0),
    /** 1.0 on SDR displays; up to 2.6 on extended-range WebGPU HDR displays. */
    uHdrHeadroom: uniform(1.0),
    /** Live 8x procedural mineral/stone micro-detail normal & relief gain (editable in [F1] Inspector). */
    uMicroDetailStrength: uniform(1.0),
    /** Live damp olive-green kaayi moss/algae coverage multiplier (editable in [F1] Inspector). */
    uKaayiCoverage: uniform(1.0),
    /** Live dry-vs-wet roughness & weathered mineral wear contrast (editable in [F1] Inspector). */
    uWearContrast: uniform(1.0),
  };
}

/**
 * 1. CRISP HYBRID NEURAL-GUIDED GRITTY FLOOR + LIVE PLANAR REFLECTOR + `handwired` NEURAL FLUID:
 *    - Restores real artist `08_floor_grit_{albedo,normal,height,roughness}.png` for Act I tactile bunker concrete!
 *    - Feeds real PBR grit into `evalHybridNeuralPbr` with low-frequency neural anti-tiling & pore capillary coupling.
 *    - Samples live 256x256 (128x128 software GL) ping-pong `HandwiredNeuralFluid` RGBA buffer:
 *        * `R`: crisp restrained wave ripples (`0.08..0.18` normal scale) so Painting 2 reflection stays razor-sharp!
 *        * `B`: organically advected velvety oxblood-crimson blood dye beneath Justice Lady's head
 *        * `A`: Painting 1 organic puddles & Shot 07 radial flood front
 *    - Preserves Painting 2's horizontal matte-dark painterly brush-streaks & razor-white horizon seam!
 */
export function createMirrorFloorMaterial(
  floorGritPbr: SlicedPbrSet,
  neuralFluid: HandwiredNeuralFluid,
  u: FilmUniforms,
  isSoftwareGl: boolean,
  rc3d?: RadianceCascades3D,
  floorNtc?: NtcLoadedMaterial | null,
  bakedGi?: BakedGiBundle | null,
): {
  material: THREE.MeshStandardNodeMaterial;
  reflectorTarget: THREE.Object3D;
} {
  const reflection = reflector({
    resolutionScale: isSoftwareGl ? 0.36 : 0.78,
    bounces: false,
  });

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.78,
    metalness: 0.08,
  });

  const wp = positionWorld;
  const wn = normalize(normalWorld);

  // Subtle low-frequency neural domain offset eliminates visible tiling of 08_floor_grit_*.png down the 60m corridor
  const domainWarp = evalNeuralDomainWarp(wp, 0.21);
  const floorUV = wp.xz.mul(0.32).add(domainWarp.xz.mul(0.22).mul(u.uNeuralMix));

  const decodedFloor = floorNtc
    ? decodeNtcPbr(floorNtc.hiTex, floorNtc.loTex, floorUV, floorNtc.weights, {
        eclipseTarget: NTC_ECLIPSE_VOID_WEIGHTS,
        eclipseUniform: u.uEclipseMix,
        creviceGated: true,
      })
    : null;

  const gritAlb = decodedFloor ? decodedFloor.albedo : texture(floorGritPbr.albedo, floorUV).rgb;
  const gritNorm = decodedFloor
    ? decodedFloor.normal
    : normalize(texture(floorGritPbr.normal, floorUV).rgb.mul(2.0).sub(1.0));
  const gritH = decodedFloor ? decodedFloor.height : texture(floorGritPbr.height, floorUV).r;
  const gritR = decodedFloor ? decodedFloor.roughness : texture(floorGritPbr.roughness, floorUV).r;

  // Map world (x, z) into normalized [0..1]^2 fluid grid UV
  const fluidUV = vec2(
    wp.x.sub(float(FLUID_WORLD_X_MIN)).div(float(FLUID_WORLD_WIDTH)),
    wp.z.sub(float(FLUID_WORLD_Z_MIN)).div(float(FLUID_WORLD_DEPTH)),
  );
  const inFluidBounds = smoothstep(0.0, 0.03, fluidUV.x)
    .mul(smoothstep(1.0, 0.97, fluidUV.x))
    .mul(smoothstep(0.0, 0.03, fluidUV.y))
    .mul(smoothstep(1.0, 0.97, fluidUV.y));
  const clampedFluidUV = fluidUV.clamp(vec2(0.004), vec2(0.996));
  const fTexel = float(1.0 / neuralFluid.resolution);

  const fluidC = neuralFluid.textureNode.sample(clampedFluidUV);
  const fluidE = neuralFluid.textureNode.sample(clampedFluidUV.add(vec2(fTexel, 0.0)).clamp(vec2(0.004), vec2(0.996)));
  const fluidW = neuralFluid.textureNode.sample(clampedFluidUV.sub(vec2(fTexel, 0.0)).clamp(vec2(0.004), vec2(0.996)));
  const fluidN = neuralFluid.textureNode.sample(clampedFluidUV.add(vec2(0.0, fTexel)).clamp(vec2(0.004), vec2(0.996)));
  const fluidS = neuralFluid.textureNode.sample(clampedFluidUV.sub(vec2(0.0, fTexel)).clamp(vec2(0.004), vec2(0.996)));

  const waveHeight = fluidC.x.mul(inFluidBounds);
  const waveGrad = vec2(fluidE.x.sub(fluidW.x), fluidN.x.sub(fluidS.x)).mul(inFluidBounds);
  const fluidBlood = clamp(fluidC.z.mul(inFluidBounds), 0.0, 1.0);
  // Outside the 36m x 48m local simulation box, distant horizon sea transitions cleanly via uMirrorFlood
  const rawWetness = clamp(mix(smoothstep(0.32, 0.85, u.uMirrorFlood), fluidC.w, inFluidBounds), 0.0, 1.0);
  // In Hybrid Neural mode, puddles seep into real concrete pores/depressions first!
  const porePoolBias = float(1.0).sub(gritH).mul(0.28).mul(u.uNeuralMix);
  const wetness = clamp(rawWetness.add(porePoolBias.mul(smoothstep(0.06, 0.55, rawWetness))), 0.0, 1.0);

  const hybridGrit = evalHybridNeuralPbr(
    { albedo: gritAlb, height: gritH, roughness: gritR },
    wp,
    wn,
    wetness.mul(1.25).sub(0.3),
    NEURAL_FLOOR_GRIT,
    NEURAL_ECLIPSE_VOID,
    u.uEclipseMix,
    u.uNeuralMix,
  );

  // Subtle, crisp wave shimmer that boosts cleanly on Shot 09 38Hz scream & impacts without muddying Painting 2's reflection!
  const kineticBoost = clamp(u.uScreamIntensity.mul(0.85).add(u.uStrikeImpulse.mul(0.65)), 0.0, 1.0);
  const waveHighlightGain = mix(float(0.14), float(0.42), kineticBoost).mul(u.uNeuralMix);

  const floorSurface = Fn(() => {
    // Painting 2: Organic broad irregular horizontal matte-dark painterly water brush-streaks!
    const hWarp1 = sin(wp.x.mul(0.065).add(cos(wp.z.mul(0.14)).mul(2.2))).mul(2.4);
    const hWarp2 = cos(wp.x.mul(0.16).sub(wp.z.mul(0.09))).mul(1.5);
    const broadStreak = sin(wp.z.mul(0.28).add(hWarp1)).mul(0.5).add(0.5);
    const medStreak = cos(wp.z.mul(0.78).add(hWarp2).add(u.uTime.mul(0.08))).mul(0.5).add(0.5);
    const patchBreak = sin(wp.x.mul(0.11).add(wp.z.mul(0.055))).mul(0.5).add(0.5);
    const darkBrushMask = smoothstep(
      0.22,
      0.86,
      broadStreak.mul(0.50).add(medStreak.mul(0.32)).add(patchBreak.mul(0.18)),
    );
    const waterStreaks = mix(float(0.12), float(1.16), darkBrushMask);

    const rippleShimmer = length(waveGrad).mul(1.15);
    const reflRGB = reflection.rgb;

    const V = normalize(cameraPosition.sub(wp));
    const NdotV = clamp(abs(V.y), 0.0, 1.0);
    const fresnel = pow(float(1.0).sub(NdotV), 3.2);

    // Real artist 08_floor_grit_albedo.png (or baked NTC) modulated by Hybrid Neural macro-grime & crevice AO
    const microFloorGrain = sin(wp.x.mul(18.5).add(cos(wp.z.mul(22.0)).mul(1.7)))
      .mul(cos(wp.z.mul(19.5).sub(wp.x.mul(14.0))))
      .mul(0.5)
      .add(0.5);
    const wearGrainMod = mix(float(1.0), mix(float(0.86), float(1.16), microFloorGrain), clamp(u.uWearContrast.mul(0.55), 0.0, 1.0));
    const dryConcrete = gritAlb.mul(vec3(0.58, 0.60, 0.63)).mul(hybridGrit.albedoFactor).mul(wearGrainMod).toVar();
    // Damp filthy olive-green kaayi (algae) margins ringing Act 1 concrete puddles & pores
    const puddleRim = smoothstep(0.04, 0.42, wetness).mul(float(1.0).sub(smoothstep(0.45, 0.90, wetness)));
    const poreMoss = smoothstep(0.30, 0.78, float(1.0).sub(gritH).mul(0.60).add(domainWarp.w.mul(0.40)));
    const floorKaayi = clamp(puddleRim.mul(1.35).add(wetness.mul(0.28)).mul(poreMoss).mul(u.uKaayiCoverage), 0.0, 0.82)
      .mul(float(1.0).sub(u.uMirrorFlood));
    dryConcrete.assign(mix(dryConcrete, vec3(0.052, 0.132, 0.036), floorKaayi));
    const wetConcrete = dryConcrete.mul(mix(float(0.34), float(0.22), clamp(u.uWearContrast.mul(0.5), 0.0, 1.0)));
    const baseCol = mix(dryConcrete, wetConcrete, wetness);

    // Live 3D neural fluid caustic shimmer coupled to wave gradients & blood arterial coagulation
    const fluidField = evalNeuralVolumetricField(wp, u.uTime.mul(1.2), 0.72);
    const causticFilaments = pow(fluidField.x.mul(fluidField.y), 1.65)
      .mul(rippleShimmer.mul(1.85).add(0.18))
      .mul(wetness)
      .mul(u.uNeuralMix);

    // Mirror water puddles in Act I with restrained physical fluid ripples + subtle neural caustics
    const rippleTint = mix(vec3(0.54, 0.58, 0.64), vec3(0.42, 0.56, 0.30), u.uEclipseMix);
    const mirrorCol = reflRGB
      .mul(mix(float(0.78), waterStreaks, u.uMirrorFlood))
      .add(vec3(0.010, 0.018, 0.009).mul(u.uEclipseMix).mul(darkBrushMask))
      .add(
        rippleTint
          .mul(abs(waveHeight).mul(0.50).add(rippleShimmer.mul(0.45)).add(causticFilaments.mul(0.55)))
          .mul(waveHighlightGain)
          .mul(wetness),
      );

    // In Act I (uMirrorFlood = 0), puddles sit inside diffuse+specular lit concrete floor;
    // In Painting 2 (uMirrorFlood -> 1), suppress direct GGX point-light ovals and route pure mirror to emissiveNode!
    const act1Col = mix(
      baseCol,
      mirrorCol,
      wetness.mul(mix(float(0.76), float(0.94), fresnel)),
    );
    const combined = mix(act1Col, vec3(0.006, 0.010, 0.006), u.uMirrorFlood.mul(0.94)).toVar();

    // Shot 10-12: Organically advected velvety arterial oxblood-crimson blood dye + neural coagulation grain!
    const bloodMask = smoothstep(0.06, 0.52, fluidBlood);
    const bloodEdgeSheen = smoothstep(0.08, 0.88, fluidBlood);
    const coagMod = mix(float(1.0), mix(float(0.76), float(1.18), fluidField.x), u.uNeuralMix);
    const arterialCrimson = mix(vec3(0.26, 0.008, 0.010), vec3(0.075, 0.002, 0.003), bloodEdgeSheen)
      .mul(coagMod)
      .add(reflRGB.mul(vec3(0.11, 0.008, 0.009)));
    combined.assign(mix(combined, arterialCrimson, bloodMask.mul(0.96)));

    return combined;
  });

  // Separate self-lit Painting 2 mirror reflection pass so orbPoint/rimDir never stamp specular ovals on the water!
  const floodEmissive = Fn(() => {
    const hWarp1 = sin(wp.x.mul(0.065).add(cos(wp.z.mul(0.14)).mul(2.2))).mul(2.4);
    const hWarp2 = cos(wp.x.mul(0.16).sub(wp.z.mul(0.09))).mul(1.5);
    const broadStreak = sin(wp.z.mul(0.28).add(hWarp1)).mul(0.5).add(0.5);
    const medStreak = cos(wp.z.mul(0.78).add(hWarp2).add(u.uTime.mul(0.08))).mul(0.5).add(0.5);
    const patchBreak = sin(wp.x.mul(0.11).add(wp.z.mul(0.055))).mul(0.5).add(0.5);
    const darkBrushMask = smoothstep(
      0.22,
      0.86,
      broadStreak.mul(0.50).add(medStreak.mul(0.32)).add(patchBreak.mul(0.18)),
    );
    const waterStreaks = mix(float(0.12), float(1.16), darkBrushMask);

    const V = normalize(cameraPosition.sub(wp));
    const NdotV = clamp(abs(V.y), 0.0, 1.0);
    const distHorizon = length(wp.xz);
    const horizonSeam = smoothstep(38.0, 108.0, distHorizon)
      .mul(pow(float(1.0).sub(NdotV), 7.5))
      .mul(u.uEclipseMix);

    const fluidField = evalNeuralVolumetricField(wp, u.uTime.mul(1.1), 0.65);
    const rippleShimmer = length(waveGrad).mul(1.15);
    const causticFilaments = pow(fluidField.x.mul(fluidField.y), 1.7)
      .mul(rippleShimmer.mul(1.6).add(0.12))
      .mul(wetness)
      .mul(u.uNeuralMix);

    const reflRGB = reflection.rgb;
    const mirrorCol = reflRGB
      .mul(waterStreaks)
      .add(vec3(0.010, 0.018, 0.009).mul(u.uEclipseMix).mul(darkBrushMask))
      .add(
        vec3(0.42, 0.56, 0.30)
          .mul(abs(waveHeight).mul(0.46).add(rippleShimmer.mul(0.40)).add(causticFilaments.mul(0.48)))
          .mul(waveHighlightGain)
          .mul(wetness),
      );

    const bloodDist = length(wp.xz.sub(u.uBloodCenter.xz));
    const bloodWarp = fluidField.x.sub(0.5).mul(0.55).add(fluidField.y.sub(0.5).mul(0.32));
    const radialBlood = float(1.0)
      .sub(smoothstep(u.uBloodRadius.mul(0.35), u.uBloodRadius.add(0.45), bloodDist.add(bloodWarp)))
      .mul(smoothstep(0.02, 0.18, u.uBloodRadius));
    const effectiveBlood = clamp(fluidBlood.max(radialBlood.mul(0.88)), 0.0, 1.0);
    const bloodMask = smoothstep(0.06, 0.48, effectiveBlood);
    const bloodEdgeSheen = smoothstep(0.10, 0.88, effectiveBlood);
    const coagMod = mix(float(1.0), mix(float(0.78), float(1.24), fluidField.x), u.uNeuralMix);
    const arterialCrimson = mix(vec3(0.46, 0.014, 0.016), vec3(0.16, 0.004, 0.005), bloodEdgeSheen)
      .mul(coagMod)
      .add(reflRGB.mul(vec3(0.14, 0.010, 0.011)));

    const surface = mix(
      mirrorCol.add(vec3(0.92, 0.95, 0.86).mul(horizonSeam).mul(1.85)),
      arterialCrimson,
      bloodMask.mul(0.96),
    );
    return surface.mul(u.uMirrorFlood);
  });

  const floorBaseColor = floorSurface();
  const floorBaseEmissive = floodEmissive();
  const dynamicGiFloor = rc3d
    ? rc3d.sampleGI(wp, wn, u.uGiIntensity)
    : vec3(0.0, 0.0, 0.0);
  const bakedGiFloor = bakedGi
    ? bakedGi.sampleBakedRectLightmapGI(
        wp,
        bakedGi.meta.floorLightmapRect,
        u.uFluorescentK,
        u.uEclipseMix,
      )
    : vec3(0.0, 0.0, 0.0);
  const totalRawGiFloor = bakedGiFloor.add(dynamicGiFloor);

  const isDebugGi = smoothstep(0.5, 0.9, u.uDebugMode).mul(float(1.0).sub(smoothstep(1.1, 1.5, u.uDebugMode)));
  const isDebugNtc = smoothstep(1.5, 1.9, u.uDebugMode);
  const isAnyDebug = clamp(isDebugGi.add(isDebugNtc), 0.0, 1.0);

  // Inject real 4-bounce baked lightmap GI + dynamic 3D RC-GI bounce onto Act I floor (attenuated cleanly on Painting 2 mirror sea!)
  const act1FloorWeight = float(1.0).sub(u.uMirrorFlood.mul(0.88));
  const bakedFloorBounce = bakedGiFloor
    .mul(floorBaseColor.mul(1.22).add(0.015))
    .mul(act1FloorWeight);
  const dynamicFloorBounce = dynamicGiFloor
    .mul(floorBaseColor.mul(1.35).add(0.16))
    .mul(float(1.0).sub(u.uMirrorFlood.mul(0.64)))
    .mul(u.uNeuralMix);
  const cinemaFloorEmissive = floorBaseEmissive.add(bakedFloorBounce).add(dynamicFloorBounce);
  const ntcDebugVis = gritNorm.mul(0.5).add(0.5).mul(mix(float(0.62), float(1.16), gritH));

  mat.colorNode = mix(floorBaseColor, vec3(0.0), isAnyDebug);
  mat.emissiveNode = mix(
    mix(cinemaFloorEmissive, totalRawGiFloor.mul(0.85), isDebugGi),
    ntcDebugVis,
    isDebugNtc,
  );

  // Glossy puddles in Act I; high diffuse roughness during Painting 2 flood so scene PointLights never stamp oval glints!
  const dryRoughFloor = clamp(
    hybridGrit.roughness.sub(0.5).mul(mix(float(0.75), float(1.38), clamp(u.uWearContrast.mul(0.5), 0.0, 1.0))).add(0.5),
    0.16,
    0.97,
  );
  const act1Rough = mix(dryRoughFloor, float(0.07), wetness.mul(0.86));
  mat.roughnessNode = clamp(mix(act1Rough, float(0.88), u.uMirrorFlood), 0.06, 0.97);
  mat.metalnessNode = mix(mix(float(0.04), float(0.24), wetness.mul(0.65)), float(0.0), u.uMirrorFlood);

  // Restrained fluid normal bump (~0.08..0.16 scale) + 8x mineral micro-grit relief on exposed Act I stone!
  const microGritH = sin(wp.x.mul(29.0).add(wp.z.mul(17.0)))
    .mul(cos(wp.z.mul(31.0).sub(wp.x.mul(23.0))))
    .mul(0.075)
    .mul(u.uMicroDetailStrength);
  const fluidBumpScale = mix(float(0.08), float(0.17), kineticBoost).mul(u.uNeuralMix);
  const combinedHeight = mix(clamp(hybridGrit.heightCombined.add(microGritH), 0.0, 1.0), waveHeight.mul(0.5).add(0.5), wetness);
  mat.normalNode = bumpMap(
    combinedHeight,
    mix(float(0.062).mul(mix(float(0.55), float(1.35), clamp(u.uMicroDetailStrength.mul(0.5), 0.0, 1.0))), fluidBumpScale, wetness),
  );

  return {
    material: mat,
    reflectorTarget: reflection.target,
  };
}

/**
 * 2. Henyey-Greenstein Volumetric Overhead Spotlight Cone Material.
 */
export function createVolumetricConeMaterial(u: FilmUniforms): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const coneFn = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const lightDir = normalize(vec3(0.06, -1.0, 0.04));
    const cosTheta = dot(viewDir.negate(), lightDir);

    const g = float(0.64);
    const g2 = g.mul(g);
    const hgDenom = pow(max(float(1.0).add(g2).sub(g.mul(2.0).mul(cosTheta)), 0.05), 1.5);
    const hg = float(1.0).sub(g2).div(hgDenom.mul(12.566));

    const vFade = smoothstep(0.0, 0.28, uv().y).mul(smoothstep(1.0, 0.12, uv().y));
    const edgeFade = pow(abs(dot(normalize(normalWorld), viewDir)), 1.75);

    const neuralSmoke = evalNeuralVolumetricField(positionWorld, u.uTime.mul(1.1), 0.62);
    const dustMod = mix(
      float(0.86),
      mix(float(0.52), float(1.38), neuralSmoke.x.mul(0.62).add(neuralSmoke.y.mul(0.38))),
      u.uNeuralMix,
    );
    const strikeLift = float(1.0).add(u.uStrikeImpulse.mul(0.28));

    const intensity = vFade.mul(edgeFade).mul(hg.mul(0.55).add(0.32)).mul(dustMod).mul(u.uFluorescentK).mul(strikeLift);
    return vec4(0.98, 0.88, 0.74, clamp(intensity.mul(0.25), 0.0, 0.42));
  });

  const coneOut = coneFn();
  mat.colorNode = coneOut.rgb;
  mat.opacityNode = coneOut.a;
  return mat;
}

/**
 * 2b. Soft Photographic Fluorescent Halation Glow Card around the Crooked Overhead Tube:
 *     Delivers warm aged sodium-ivory halation halo around the 2.1m tube on BOTH WebGPU & WebGL2!
 */
export function createTubeHalationMaterial(u: FilmUniforms): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const haloFn = Fn(() => {
    const p = uv().sub(0.5).mul(2.0);
    // Elongated soft capsule falloff matching the 2.1m crooked tube silhouette
    const capsuleX = abs(p.x).mul(1.35);
    const capsuleY = max(abs(p.y).sub(0.32), float(0.0)).mul(1.55);
    const d2 = capsuleX.mul(capsuleX).add(capsuleY.mul(capsuleY));
    const innerCore = exp(d2.mul(-7.5)).mul(0.55);
    const outerMist = exp(d2.mul(-1.9)).mul(0.24);
    const edgeCut = float(1.0).sub(smoothstep(0.62, 1.0, length(p)));
    const active = float(1.0).sub(smoothstep(0.05, 0.72, u.uEclipseMix));
    const alpha = innerCore.add(outerMist).mul(edgeCut).mul(u.uFluorescentK).mul(active);
    return vec4(1.0, 0.90, 0.74, clamp(alpha, 0.0, 0.75));
  });

  const out = haloFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 3. Unreachable High Atrium Clerestory Light-Shaft Material (Neural Volumetric Dust):
 *    Cold slate-cyan cathedral-scale volumetric rays cutting down from y = 10-14m slits.
 */
export function createClerestoryShaftMaterial(u: FilmUniforms): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const shaftFn = Fn(() => {
    const p = uv();
    const across = float(1.0).sub(smoothstep(0.0, 0.5, abs(p.x.sub(0.5))));
    const along = smoothstep(0.0, 0.25, p.y).mul(smoothstep(1.0, 0.1, p.y));
    const volField = evalNeuralVolumetricField(positionWorld, u.uTime.mul(0.85), 0.36);
    const dustDrift = mix(float(0.84), volField.x.mul(0.55).add(volField.y.mul(0.45)).mul(0.75).add(0.45), u.uNeuralMix);
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const facing = pow(abs(dot(normalize(normalWorld), viewDir)), 0.7);
    const active = float(1.0).sub(smoothstep(0.05, 0.65, u.uEclipseMix));
    const alpha = across.mul(along).mul(dustDrift).mul(facing).mul(0.15).mul(active);
    return vec4(0.62, 0.80, 0.96, alpha);
  });

  const out = shaftFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 4. Dark Portal Mist & Drifting Neural Volumetric Ash Haze Material.
 */
export function createHazeLayerMaterial(u: FilmUniforms, layerIndex: number): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const seed = float(layerIndex * 1.73 + 0.5);

  const hazeFn = Fn(() => {
    const p = uv();
    const volField = evalNeuralVolumetricField(
      positionWorld.add(vec3(seed.mul(2.1), seed.mul(0.9), float(0.0))),
      u.uTime.mul(0.75).add(seed),
      0.22,
    );
    const cloud = mix(
      float(0.48),
      smoothstep(0.18, 0.92, volField.x.mul(0.58).add(volField.y.mul(0.42))),
      u.uNeuralMix,
    );

    const rad = length(p.sub(0.5).mul(vec2(1.4, 1.8)));
    const mask = float(1.0).sub(smoothstep(0.16, 0.78, rad));

    const colChamber = vec3(0.68, 0.72, 0.76).mul(u.uFluorescentK.mul(0.7).add(0.12));
    const colEclipse = vec3(0.24, 0.40, 0.16).mul(u.uEclipseMix);
    const col = mix(colChamber, colEclipse, u.uEclipseMix);
    const screamSurge = float(1.0).add(u.uScreamIntensity.mul(0.42));
    const alpha = cloud.mul(mask).mul(mix(float(0.036), float(0.062), u.uEclipseMix)).mul(screamSurge);

    return vec4(col, alpha);
  });

  const out = hazeFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 12. MASTER WEBGPU CINEMA POST-PROCESSING RENDER PIPELINE (TSL):
 *     - Hardware GPU: MRT Ground-Truth Ambient Occlusion (`ao`) + True Optical Bokeh DOF (`dof` via viewZ)
 *       + Selective HDR Bloom/Halation
 *     - Dynamic Scaling: Gracefully skips expensive multi-pass AO/DOF/Bloom on software WebGL
 *     - Sub-frame micro-chromatic aberration spike on hero hammer impacts & 38Hz scream
 *     - 3-Act Silver-Halide Monochrome -> Oxidized Moss-Green Split -> Selective Arterial Crimson Bleed
 *     - White Liminal Room ([F]) & Surveillance Cam ([G]) modes
 *     - Physical 35mm linear Poisson shot noise + optical anamorphic vignette
 */
export function createCinemaPostPipeline(
  renderer: THREE.WebGPURenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  u: FilmUniforms,
  isSoftwareGl: boolean,
): THREE.RenderPipeline {
  const renderPipeline = new THREE.RenderPipeline(renderer);
  const scenePass = pass(scene, camera);

  // Enable MRT view-space normals on hardware GPUs for Ground-Truth Ambient Occlusion (GTAO)
  if (!isSoftwareGl) {
    scenePass.setMRT(
      mrt({
        output,
        normal: normalView,
      }),
    );
  }

  const sceneColor = scenePass.getTextureNode('output');

  // Hardware GPU Cinema Stack: GTAO + Optical Bokeh Depth of Field + Selective HDR Bloom
  let cinemaInput = sceneColor;
  if (!isSoftwareGl) {
    const depthNode = scenePass.getTextureNode('depth');
    const normalNode = scenePass.getTextureNode('normal');
    const viewZNode = scenePass.getViewZNode();

    const aoPass = ao(depthNode, normalNode, camera);
    aoPass.radius.value = 0.65;
    aoPass.scale.value = 1.15;

    // CRITICAL FIX: Wire `dofPass` directly into the node graph (NEVER `.getTextureNode()`, which
    // returns a raw TextureNode that bypasses DepthOfFieldNode.setup/updateBefore and renders black
    // on every shot with dofBlur > 0 such as Shots 02, 03, 04, 06, 09, 10a, 11, 12!).
    // Pass `sceneColor` (valid PassTextureNode dimensions on frame 0) with physical 6.5m focal falloff.
    const dofPass = nodeObject(
      dof(sceneColor, viewZNode, u.uFocusDistance, float(6.5), u.uDofBlur.mul(1.85)),
    ) as unknown as typeof sceneColor;
    const dofBlended = mix(sceneColor, dofPass, smoothstep(0.02, 0.22, u.uDofBlur));
    cinemaInput = dofBlended.mul(mix(float(1.0), aoPass.getTextureNode().r, 0.68)) as typeof sceneColor;
  }

  // Tight selective HDR halation bloom: preserves crooked tube glow, wet floor specular streaks & iron glints
  const bloomNode = isSoftwareGl ? null : bloom(cinemaInput, 0.36, 0.44, 0.84);

  const gradedOutput = Fn(() => {
    const baseUV = screenUV;
    const centered = baseUV.sub(0.5);
    const r2 = dot(centered, centered);

    // [G] Surveillance Cam barrel distortion + 640x360 pixel grid
    const barrelUV = centered.mul(float(1.0).add(r2.mul(0.32))).add(0.5);
    const survQuantUV = floor(barrelUV.mul(vec2(640.0, 360.0))).div(vec2(640.0, 360.0));
    const sampleUV = mix(baseUV, survQuantUV, u.uSurveillance).clamp(0.001, 0.999);

    // Impact micro-chromatic aberration spike & 38Hz shockwave dispersion (Refinement #6)
    const ca = u.uChromaticAberration.add(u.uSurveillance.mul(0.0022));
    const caOffset = centered.mul(ca.mul(0.95));

    const rSamp = sceneColor.sample(sampleUV.add(caOffset).clamp(0.001, 0.999)).r;
    const gSamp = sceneColor.sample(sampleUV).g;
    const bSamp = sceneColor.sample(sampleUV.sub(caOffset).clamp(0.001, 0.999)).b;
    const baseSampled = vec3(rSamp, gSamp, bSamp);

    // On GPU blend our GTAO+DOF-processed cinemaInput with the CA-shifted edges cleanly
    const col = (isSoftwareGl
      ? baseSampled
      : mix(cinemaInput.rgb, baseSampled, clamp(ca.mul(85.0).add(u.uSurveillance), 0.0, 1.0))
    ).toVar();

    if (bloomNode) {
      col.addAssign(bloomNode.rgb.mul(0.72));
    }

    // Software fallback subtle edge softness when macro DOF is active
    if (isSoftwareGl) {
      const dofEdge = smoothstep(0.20, 0.65, length(centered)).mul(u.uDofBlur);
      const blurStep = vec2(0.0026, 0.0020).mul(dofEdge);
      const blurred = sceneColor
        .sample(sampleUV.add(blurStep).clamp(0.001, 0.999))
        .rgb.add(sceneColor.sample(sampleUV.sub(blurStep).clamp(0.001, 0.999)).rgb)
        .mul(0.5);
      col.assign(mix(col, blurred, dofEdge.mul(0.45)));
    }

    // Snapshot raw scene RGB into a dedicated shader variable before monochrome grading for [I] Debug Inspector!
    const rawDebugCol = vec3(col.x, col.y, col.z).toVar();
    const isDebug = smoothstep(0.5, 0.9, u.uDebugMode);

    col.mulAssign(u.uExposure);

    const luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    // Soft AgX/ACES-style highlight shoulder preserving >1.0 linear headroom on WebGPU HDR displays!
    const hdrPeak = max(u.uHdrHeadroom, float(1.0));
    const softShoulderLuma = luma.mul(float(1.0).add(luma.div(hdrPeak.mul(hdrPeak)))).div(float(1.0).add(luma));
    const highlightExcess = max(luma.sub(0.88), float(0.0));
    const hdrBoost = highlightExcess.mul(max(hdrPeak.sub(1.0), float(0.0))).mul(0.42);

    // Act 1: Lifted Silver-Halide Bleach-Bypass Grade preserving ~38% of real physical warm-sodium,
    // cold-clerestory, oxidized-rust, and damp olive-kaayi 4-bounce GI separation (NO crushed B&W blackout!)
    const liftedToe = pow(max(softShoulderLuma, 0.0).add(0.006), 0.84).sub(0.012);
    const silverBase = clamp(liftedToe, float(0.0), float(1.25)).add(hdrBoost);
    // Preserve physical RGB chroma ratio cleanly without neon clipping!
    const sceneChroma = col.div(max(luma, float(0.018)));
    const restrainedChroma = clamp(mix(vec3(1.0), sceneChroma, float(0.44)), vec3(0.66), vec3(1.42));
    // Subtle silver-halide cool-shadow / warm-highlight split reinforcing physical sodium vs. clerestory GI!
    const halideTone = mix(
      vec3(0.86, 0.93, 1.02),
      vec3(1.05, 0.98, 0.90),
      smoothstep(0.08, 0.62, silverBase),
    );
    const silverPure = vec3(silverBase).mul(restrainedChroma).mul(halideTone);
    const kaayiShadowGate = float(1.0).sub(smoothstep(0.36, 0.74, silverBase));
    const kaayiDetector = smoothstep(0.014, 0.082, col.g.sub(max(col.r, col.b).mul(1.12))).mul(kaayiShadowGate);
    const kaayiTint = vec3(
      silverBase.mul(0.68),
      silverBase.mul(0.88),
      silverBase.mul(0.52),
    );
    const silverCol = mix(silverPure, kaayiTint, kaayiDetector.mul(0.52));

    // Act 2: Painting 2 Obsidian + Oxidized Moss-Green & Dusty-Gold Split-Tone (preserves HDR horizon seam glow!)
    const shadowTint = vec3(0.014, 0.032, 0.016);
    const midMoss = vec3(0.36, 0.50, 0.22);
    const highGold = vec3(0.92, 0.94, 0.82).mul(float(1.0).add(hdrBoost.mul(0.85)));
    const splitCol = mix(
      mix(shadowTint, midMoss, smoothstep(0.02, 0.46, softShoulderLuma)),
      highGold,
      smoothstep(0.44, 0.95, softShoulderLuma),
    );
    const act2Col = mix(col.mul(vec3(0.86, 1.05, 0.78)), splitCol, 0.40);

    // Act 3: Selective Arterial Crimson Bleed — preserves BOTH the blood pool AND upward arterial 3D RC-GI bounce!
    const crimsonExcess = col.r.sub(max(col.g, col.b).mul(1.04));
    const crimsonDetector = smoothstep(0.0025, 0.026, crimsonExcess);
    const act3Base = mix(silverCol.mul(0.76), act2Col.mul(0.52), 0.24);
    const arterialBounceCol = vec3(
      col.r.mul(1.62),
      col.g.mul(0.14),
      col.b.mul(0.12),
    );
    const act3Col = mix(act3Base, arterialBounceCol, crimsonDetector);

    const act12 = mix(silverCol, act2Col, u.uMossSplit);
    col.assign(mix(act12, act3Col, u.uCrimsonBleed));

    // [G] Surveillance Cam CRT scanlines
    const scanline = sin(sampleUV.y.mul(360.0).mul(3.14159)).mul(0.08).add(0.92);
    const survCol = vec3(luma.mul(0.84), luma.mul(0.95), luma.mul(0.86)).mul(scanline);
    col.assign(mix(col, survCol, u.uSurveillance));

    // 35mm Physical Cinema Sensor Noise (linear Poisson shot + read noise)
    const grainSeed = floor(u.uTime.mul(24.0)).mul(0.137);
    const nHash = fract(sin(dot(baseUV.mul(vec2(1440.0, 900.0)).add(grainSeed), vec2(12.9898, 78.233))).mul(43758.5453));
    const nHash2 = fract(sin(dot(baseUV.mul(vec2(720.0, 450.0)).sub(grainSeed), vec2(39.346, 11.135))).mul(24634.6345));
    const centeredNoise = nHash.add(nHash2).sub(1.0);
    const shotSigma = sqrt(max(softShoulderLuma, 0.002)).mul(0.032);
    const readSigma = float(0.010).add(u.uSurveillance.mul(0.024));
    col.addAssign(vec3(centeredNoise.mul(shotSigma.add(readSigma))));

    // Restrained anamorphic optical vignette (keeps flanking piers, corbels & rebar cleanly visible!)
    const vigDist = length(centered.mul(vec2(1.12, 1.32)));
    const vig = float(1.0).sub(smoothstep(0.36, 0.98, vigDist).mul(u.uVignette.mul(0.76)));
    col.mulAssign(vig);

    // Hard cut to pitch black
    col.mulAssign(float(1.0).sub(u.uCutToBlack));

    // In [I] Debug Inspector modes (Raw Baked + Dynamic GI / NTC Normals & Height), output pure un-desaturated RGB!
    const debugTone = rawDebugCol.div(rawDebugCol.add(0.95)).mul(1.18);
    const finalRgb = mix(col, pow(clamp(debugTone, vec3(0.0), vec3(1.0)), vec3(0.92)), isDebug);
    return vec4(clamp(finalRgb, vec3(0.0), vec3(hdrPeak, hdrPeak, hdrPeak)), 1.0);
  });

  renderPipeline.outputNode = gradedOutput();
  return renderPipeline;
}
