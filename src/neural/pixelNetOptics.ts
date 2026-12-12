import * as THREE from 'three/webgpu';
import {
  Fn,
  positionLocal,
  positionWorld,
  normalWorld,
  cameraPosition,
  screenUV,
  viewportSharedTexture,
  dFdx,
  dFdy,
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
  atan,
  exp,
  pow,
  sqrt,
  length,
  dot,
  cross,
  normalize,
  max,
  fract,
  floor,
  tanh,
} from 'three/tsl';
import type { FilmUniforms } from '../shaders';
import { evalLinear4, type NeuralLayer4 } from './mlpNodes';

/**
 * `Pixel-Net` Optical & Volumetric Neural Shaders (`4 -> 4 -> 4` compact `tanh` MLPs):
 *   1. Audio/Strike-Coupled Unseen Sphere of the Universe (Shots 03 & 06):
 *      Restrained silver-halide Snell dispersion via `viewportSharedTexture` + Jacobian caustics
 *      (ZERO gaudy RGB rainbows — true to Painting 1 stark monochrome!).
 *   2. 100% ZERO-PNG Live 3D Volumetric Raymarched Neural Eclipse Orb (Shots 07-12):
 *      Rendered on a true 3D volumetric bounding sphere (`BackSide` ray-sphere integration!),
 *      NOT a flat floating PNG billboard! Works from every 360° Step-Inside camera angle AND
 *      in the planar mirror reflection!
 *   3. 100% ZERO-PNG Live 360° Neural Cosmic Void Sky Dome (Shots 07-12):
 *      Pure spherical neural nebula MLP + dual-scale starfield + oxidized moss atmospheric horizon.
 */

const SPHERE_NET_L1: NeuralLayer4 = {
  W: [
    1.18, -0.64, 0.82, 0.55,
    -0.72, 1.14, 0.48, -0.66,
    0.61, 0.79, -1.05, 0.42,
    -0.54, -0.48, 0.73, 0.96,
  ],
  b: [0.12, -0.18, 0.24, -0.09],
};

const SPHERE_NET_L2: NeuralLayer4 = {
  W: [
    0.84, -0.52, 0.46, 0.38,
    0.49, 0.88, -0.61, -0.31,
    -0.57, 0.41, 0.79, -0.44,
    0.33, -0.62, 0.51, 0.74,
  ],
  b: [0.0, 0.0, 0.08, -0.05],
};

const ECLIPSE_ORB_L1: NeuralLayer4 = {
  W: [
    1.26, -0.78, 0.91, 0.64,
    -0.71, 1.18, -0.62, 0.74,
    0.83, 0.67, -1.12, -0.55,
    -0.74, -0.64, 0.88, 0.98,
  ],
  b: [0.16, -0.22, 0.14, -0.11],
};

const ECLIPSE_ORB_L2: NeuralLayer4 = {
  W: [
    0.94, -0.58, 0.65, 0.46,
    0.56, 0.88, -0.73, -0.39,
    -0.68, 0.54, 0.91, -0.48,
    0.49, -0.71, 0.58, 0.85,
  ],
  b: [-0.04, 0.06, -0.09, 0.04],
};

const ECLIPSE_PROMINENCE_L1: NeuralLayer4 = {
  W: [
    1.08, 0.66, -0.84, 0.52,
    -0.64, 1.12, 0.58, -0.48,
    0.76, -0.59, 0.98, 0.63,
    -0.52, 0.72, -0.61, 0.94,
  ],
  b: [-0.11, 0.17, -0.08, 0.13],
};

const ECLIPSE_SKY_L1: NeuralLayer4 = {
  W: [
    0.96, -0.51, 0.74, 0.38,
    -0.54, 0.91, 0.48, -0.61,
    0.66, 0.43, -0.94, 0.51,
    -0.59, -0.46, 0.56, 0.85,
  ],
  b: [0.08, -0.14, 0.19, -0.07],
};

const ECLIPSE_SKY_L2: NeuralLayer4 = {
  W: [
    0.78, -0.54, 0.46, 0.33,
    0.51, 0.82, -0.58, -0.29,
    -0.61, 0.41, 0.76, -0.44,
    0.38, -0.63, 0.49, 0.74,
  ],
  b: [-0.12, 0.04, -0.08, 0.02],
};

// 7 layers x 20 params = 140 optical/volumetric neural parameters across Sphere + 3D Eclipse + 360 Sky
export const PIXEL_NET_OPTICS_PARAM_COUNT =
  (SPHERE_NET_L1.W.length + SPHERE_NET_L1.b.length) * 7;

/**
 * 1. AUDIO/STRIKE-COUPLED `Pixel-Net` UNSEEN SPHERE OF THE UNIVERSE (Shots 03 & 06):
 *    - Compact `4 -> 4 -> 4` `tanh` MLP evaluated over `[centeredUV.x, centeredUV.y, radialDist, phase]`
 *      modulated by live `uSphereAudioEnergy` & `uStrikeImpulse`.
 *    - Ultra-restrained silver-halide Snell refraction (`viewportSharedTexture` at tight dispersion
 *      offsets `0.652, 0.660, 0.668` desaturated for stark Painting 1 monochrome horror — NO neon RGB!).
 *    - Screen-space Jacobian (`dFdx`/`dFdy`) subtle silver caustic filaments.
 *    - Cleanly responds to `[N]` (`u.uNeuralMix`) for live A/B comparison!
 */
export function createPixelNetUnseenSphereMaterial(
  u: FilmUniforms,
): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const sphereFn = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const NdotV = clamp(abs(dot(N, viewDir)), 0.0, 1.0);
    const fresnel = pow(float(1.0).sub(NdotV), 2.5);

    const localP = normalize(positionLocal);
    const centeredUV = vec2(localP.x, localP.y);
    const radialDist = length(centeredUV);
    const audioBoost = float(1.0).add(u.uSphereAudioEnergy.mul(1.85)).add(u.uStrikeImpulse.mul(2.4));
    const phase = sin(u.uTime.mul(0.9).add(localP.z.mul(2.2)));

    const x0 = vec4(
      centeredUV.x.mul(1.4),
      centeredUV.y.mul(1.4),
      radialDist.mul(1.6),
      phase.mul(audioBoost.mul(0.55)),
    );
    const h1 = tanh(evalLinear4(x0, SPHERE_NET_L1.W, SPHERE_NET_L1.b));
    const netOut = tanh(evalLinear4(h1, SPHERE_NET_L2.W, SPHERE_NET_L2.b));

    // Optical refraction vector driven by Pixel-Net output + spherical normal curvature (gated by uNeuralMix!)
    const lensStrength = float(0.017)
      .add(u.uSphereAudioEnergy.mul(0.022))
      .add(u.uStrikeImpulse.mul(0.028))
      .mul(u.uNeuralMix);
    const baseOffset = netOut.xy.add(centeredUV.mul(0.45)).mul(lensStrength).mul(fresnel.mul(0.68).add(0.32));

    // Tight, silver-halide optical dispersion (ZERO gaudy neon rainbows — stays true to Painting 1 monochrome!)
    const uvR = screenUV.add(baseOffset.mul(0.652)).clamp(vec2(0.002), vec2(0.998));
    const uvG = screenUV.add(baseOffset.mul(0.660)).clamp(vec2(0.002), vec2(0.998));
    const uvB = screenUV.add(baseOffset.mul(0.668)).clamp(vec2(0.002), vec2(0.998));

    const refrR = viewportSharedTexture(uvR).r;
    const refrG = viewportSharedTexture(uvG).g;
    const refrB = viewportSharedTexture(uvB).b;
    const rawRefr = vec3(refrR, refrG, refrB);
    const refrLuma = dot(rawRefr, vec3(0.2126, 0.7152, 0.0722));
    // Desaturate subtle chromatic fringes into ghostly silver-halide optical glass
    const refractedRGB = mix(vec3(refrLuma), rawRefr, 0.22);

    // Screen-space Jacobian dFdx/dFdy caustics measuring optical lensing convergence
    const warpField = netOut.xy.mul(audioBoost);
    const dWarpX = dFdx(warpField);
    const dWarpY = dFdy(warpField);
    const jacobian = clamp(length(dWarpX).add(length(dWarpY)).mul(15.0), 0.0, 1.0);
    const causticShimmer = pow(jacobian, 1.9).mul(0.24).mul(float(0.55).add(u.uSphereAudioEnergy)).mul(u.uNeuralMix);

    // Subtle silver-halide optical ghost rim + refracted background
    const silverRim = vec3(0.74, 0.78, 0.82)
      .mul(fresnel.mul(0.24).add(causticShimmer))
      .mul(float(0.65).add(u.uStrikeImpulse.mul(0.85)));

    const visibleBeforeAwaken = float(1.0).sub(smoothstep(0.0, 0.22, u.uOrbGlow));
    const classicFallbackRGB = vec3(0.45, 0.48, 0.52).mul(fresnel.mul(0.32));
    const finalRGB = mix(classicFallbackRGB, refractedRGB.add(silverRim), u.uNeuralMix);
    const classicAlpha = fresnel.mul(0.34);
    const hybridAlpha = clamp(fresnel.mul(0.72).add(0.22).add(causticShimmer.mul(0.36)), 0.0, 0.90);
    const alpha = mix(classicAlpha, hybridAlpha, u.uNeuralMix).mul(visibleBeforeAwaken);

    return vec4(finalRGB, alpha);
  });

  const out = sphereFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 2. 100% ZERO-PNG LIVE 3D VOLUMETRIC RAYMARCHED NEURAL ECLIPSE ORB (Shots 07-12):
 *    - Mounted on a real 3D volumetric bounding sphere (`SphereGeometry(3.0, 64, 48)`, `BackSide`) —
 *      ZERO PNGs, ZERO flat billboard planes! Orbits naturally in 3D during `[E] Step Inside` AND
 *      reflects cleanly inside `reflector()` mirror water!
 *    - Traces the exact active camera ray against the 3D sphere centered at `u.uOrbPos`, computing:
 *        * Pure obsidian pitch-black 3D occulting planetary sphere (`rCore = 0.395`)
 *        * 3D spherical lower oxidized moss-green risograph-stippled crescent (`#4e7c1f -> #8cae48`)
 *        * 3-tap volumetric raymarched `Pixel-Net` corona plasma + striated radial god-rays
 *        * Live audio-coupled breath, hammer shockwave rings, Shot 09 38Hz fracture, and Shot 10
 *          `uVacuumSilence` dead-still freeze!
 */
export function createLiveNeuralEclipseOrbMaterial(
  u: FilmUniforms,
): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
  });

  const orbFn = Fn(() => {
    const centerW = u.uOrbPos;
    const fragRel = positionWorld.sub(centerW);
    const sphereRadiusW = max(length(fragRel), 0.001);

    // Exact ray from active camera (main OR reflector virtual camera!) through the 3D bounding sphere
    const ro = cameraPosition.sub(centerW);
    const rd = normalize(positionWorld.sub(cameraPosition));
    const tClosest = max(float(0.0), dot(ro.negate(), rd));
    const closestVec = ro.add(rd.mul(tClosest));

    // Normalized 3D impact point in planet-radius units (r = 0 center, r = 0.395 limb, r = 1.0 outer corona)
    const p3Mid = closestVec.div(sphereRadiusW);
    const r = length(p3Mid);

    // Perspective-aligned orthonormal basis perpendicular to ray for radial corona rays & lower crescent
    const worldUp = vec3(0.0, 1.0, 0.0);
    const rightAxis = normalize(cross(worldUp, rd).add(vec3(0.0001, 0.0, 0.0)));
    const upAxis = normalize(cross(rd, rightAxis));
    const p2 = vec2(dot(p3Mid, rightAxis), dot(p3Mid, upAxis));
    const ang = atan(p2.y, p2.x);

    // Freeze corona turbulence dead-still on Final Nail vacuum silence (`t = 153.2s`)
    const motionGate = float(1.0).sub(u.uVacuumSilence);
    const livePhase = u.uTime.mul(motionGate);

    // 3D volumetric ray samples (front, mid, back through the corona shell!)
    const chordHalf = sqrt(max(float(1.0).sub(r.mul(r)), 0.001));
    const p3Front = p3Mid.sub(rd.mul(chordHalf.mul(0.42)));
    const p3Back = p3Mid.add(rd.mul(chordHalf.mul(0.42)));

    // Stage 1: 3D `Pixel-Net` volumetric plasma & atmospheric scattering MLP (front + mid + back integration)
    const audioAmp = float(0.68).add(u.uSphereAudioEnergy.mul(0.65)).add(u.uStrikeImpulse.mul(0.55));
    const xMid = vec4(
      p3Mid.x.mul(2.1).add(sin(livePhase.mul(0.18)).mul(0.18)),
      p3Mid.y.mul(2.1).sub(cos(livePhase.mul(0.14)).mul(0.15)),
      p3Mid.z.mul(2.1).add(r.mul(1.2)),
      sin(ang.mul(3.0).add(livePhase.mul(0.34))).mul(audioAmp),
    );
    const hMid = tanh(evalLinear4(xMid, ECLIPSE_ORB_L1.W, ECLIPSE_ORB_L1.b));
    const netMid = tanh(evalLinear4(hMid.add(xMid.mul(0.24)), ECLIPSE_ORB_L2.W, ECLIPSE_ORB_L2.b));

    // Volumetric front/back filament MLP evaluating real 3D solar prominences around the spherical shell
    const xShell = vec4(
      p3Front.x.mul(3.4).add(netMid.x.mul(0.55)),
      p3Front.y.mul(3.4).add(netMid.y.mul(0.55)),
      p3Back.z.mul(3.4).sub(livePhase.mul(0.26)),
      cos(p3Back.x.mul(2.8).sub(p3Front.y.mul(2.4)).add(livePhase.mul(0.22))),
    );
    const promOut = tanh(evalLinear4(xShell, ECLIPSE_PROMINENCE_L1.W, ECLIPSE_PROMINENCE_L1.b));

    // Shot 09 38Hz scream micro-fracture radial distortion
    const screamWarp = netMid.xy.mul(0.032).mul(u.uScreamIntensity).mul(motionGate).mul(u.uNeuralMix);
    const p2Warped = p2.add(screamWarp);
    const rW = length(p2Warped);
    const angW = atan(p2Warped.y, p2Warped.x);

    // Dual-layer risograph stipple dither locked to 3D planet-ray coordinates (authentic Painting 2 tactile print grain!)
    const stippleCoord = p2Warped.mul(0.5).add(0.5);
    const stippleFine = fract(sin(dot(stippleCoord.mul(540.0), vec2(12.9898, 78.233))).mul(43758.5453));
    const stippleCoarse = fract(sin(dot(floor(stippleCoord.mul(215.0)), vec2(39.346, 11.135))).mul(24634.6345));
    const risoGrain = clamp(
      stippleFine.mul(0.54).add(stippleCoarse.mul(0.46)).add(netMid.z.mul(0.18).mul(u.uNeuralMix)),
      0.0,
      1.0,
    );

    // Organic non-uniform hand-painted corona filaments sculpted by the 3D volumetric prominence MLP
    const neuralRayMod = mix(
      float(0.84),
      netMid.y.mul(0.36).add(promOut.x.mul(0.34)).add(0.76),
      u.uNeuralMix,
    );
    const organicAng = angW.add(netMid.w.mul(0.18)).add(promOut.y.mul(0.14));
    const rays1 = sin(organicAng.mul(13.0).add(livePhase.mul(0.08))).mul(0.5).add(0.5);
    const rays2 = cos(organicAng.mul(27.0).sub(livePhase.mul(0.11)).add(netMid.x.mul(0.9))).mul(0.5).add(0.5);
    const rays3 = sin(organicAng.mul(41.0).add(promOut.z.mul(1.2))).mul(0.5).add(0.5);
    const rayField = rays1.mul(0.38).add(rays2.mul(0.36)).add(rays3.mul(0.26));
    const rays = mix(float(0.24), pow(rayField, 1.35), 0.72).mul(neuralRayMod);
    const rayBand = smoothstep(0.35, 0.43, rW).mul(float(1.0).sub(smoothstep(0.45, 0.96, rW)));

    // Volumetric shockwave ring expanding through corona on hammer strikes
    const strikeRing = exp(abs(rW.sub(0.52).sub(u.uStrikeImpulse.mul(0.18))).mul(-16.0))
      .mul(u.uStrikeImpulse)
      .mul(0.65)
      .mul(u.uNeuralMix);

    // Exact 3D occulting planetary sphere (`rCore = 0.395`) + 3D spherical lower oxidized moss-green crescent
    const rCore = float(0.395);
    const innerDisk = float(1.0).sub(smoothstep(rCore.sub(0.008), rCore.add(0.008), rW));

    // Analytical 3D sphere normal on the occulting planet for true volumetric crescent depth when orbiting!
    const coreZ = sqrt(max(rCore.mul(rCore).sub(rW.mul(rW)), 0.0));
    const coreNormal = normalize(
      rightAxis.mul(p2Warped.x).add(upAxis.mul(p2Warped.y)).sub(rd.mul(coreZ)),
    );
    const lowerHemisphere = smoothstep(0.08, -0.36, p2Warped.y);
    const offsetCenter = length(p2Warped.sub(vec2(0.0, 0.145)));
    const crescentGeo = smoothstep(0.265, 0.435, offsetCenter).mul(innerDisk).mul(lowerHemisphere);
    const volumetricRimCurve = pow(float(1.0).sub(clamp(abs(dot(coreNormal, rd)), 0.0, 1.0)), 1.4);
    const neuralCaustic = netMid.x.mul(0.5).add(0.5);
    const crescentDithered = smoothstep(
      0.12,
      0.86,
      crescentGeo
        .mul(mix(float(0.86), float(1.14), volumetricRimCurve))
        .add(risoGrain.sub(0.5).mul(0.32))
        .add(neuralCaustic.sub(0.5).mul(0.14).mul(u.uNeuralMix)),
    ).mul(crescentGeo.mul(1.32));

    // Outer volumetric atmosphere + prominence wisps hugging the limb
    const lowerWeight = smoothstep(0.48, -0.46, p2Warped.y).mul(0.76).add(0.24);
    const rimHalo = exp(abs(rW.sub(rCore)).mul(-14.5)).mul(lowerWeight);
    const prominenceWisps = exp(max(rW.sub(rCore), 0.0).mul(-6.2))
      .mul(smoothstep(-0.15, 0.85, promOut.z.add(promOut.w.mul(0.4))))
      .mul(0.55)
      .mul(u.uNeuralMix);
    const outerAtmo = exp(max(rW.sub(0.39), 0.0).mul(-4.4))
      .mul(0.46)
      .mul(risoGrain.mul(0.48).add(0.62))
      .mul(float(1.0).sub(smoothstep(0.76, 1.0, rW)));

    const audioPulse = float(1.0).add(u.uSphereAudioEnergy.mul(0.18).mul(motionGate).mul(u.uNeuralMix));
    const breath = sin(livePhase.mul(0.82)).mul(0.06).mul(u.uNeuralMix).add(0.98).mul(audioPulse);
    const screamFlicker = sin(livePhase.mul(38.0)).mul(0.26).mul(u.uScreamIntensity).mul(motionGate).add(1.0);

    // Authentic Painting 2 oxidized moss-green + dusty chartreuse palette (never neon, never clips white!)
    const mossDeep = vec3(0.21, 0.40, 0.10).mul(risoGrain.mul(0.60).add(0.56));
    const mossHighlight = vec3(0.42, 0.60, 0.22).mul(risoGrain.mul(0.45).add(0.66));
    const crescentCol = mix(mossDeep, mossHighlight, smoothstep(0.25, 0.85, crescentDithered));
    const paleRayColor = vec3(0.70, 0.78, 0.58).mul(risoGrain.mul(0.34).add(0.74));
    const dustyHorizonGlow = vec3(0.84, 0.88, 0.72)
      .mul(exp(abs(p2Warped.y.add(0.42)).mul(-6.8)))
      .mul(rayBand);

    const coronaRgb = crescentCol
      .mul(crescentDithered.mul(0.96).add(rimHalo.mul(0.76)).add(outerAtmo.mul(0.84)).add(prominenceWisps))
      .add(paleRayColor.mul(rays).mul(rayBand).mul(0.66))
      .add(dustyHorizonGlow.mul(0.42))
      .add(vec3(0.52, 0.68, 0.30).mul(strikeRing))
      .mul(breath)
      .mul(screamFlicker);

    // Guarantee upper & center occulting planetary sphere stays PURE OBSIDIAN PITCH-BLACK (Painting 2)
    const coreDarkMask = innerDisk.mul(
      float(1.0).sub(clamp(crescentDithered.mul(1.18).add(rimHalo.mul(0.72)), 0.0, 1.0)),
    );
    const finalRgb = mix(coronaRgb, vec3(0.0012, 0.0024, 0.0012), coreDarkMask);

    // Clean radial falloff to zero before the bounding sphere edge (zero hard polygon silhouette!)
    const sphereEdgeFade = float(1.0).sub(smoothstep(0.84, 0.995, r));
    const volumetricAlpha = max(
      innerDisk,
      rayBand
        .mul(rays)
        .mul(0.76)
        .add(rimHalo.mul(0.90))
        .add(outerAtmo.mul(0.80))
        .add(prominenceWisps.mul(0.72))
        .add(strikeRing),
    ).mul(sphereEdgeFade);

    const alpha = clamp(volumetricAlpha, 0.0, 1.0).mul(smoothstep(0.0, 0.25, u.uOrbGlow));
    return vec4(finalRgb, alpha);
  });

  const out = orbFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 3. 100% ZERO-PNG LIVE 360° NEURAL COSMIC VOID SKY DOME (Shots 07-12):
 *    - Pure spherical `4 -> 4 -> 4` `Pixel-Net` nebula MLP + oxidized moss-green atmospheric
 *      scattering + luminous Painting 2 horizon seam + multi-scale crisp procedural starfield!
 */
export function createLiveNeuralEclipseSkyMaterial(
  u: FilmUniforms,
): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    transparent: true,
  });

  const skyFn = Fn(() => {
    const dir = normalize(positionLocal);
    const motionGate = float(1.0).sub(u.uVacuumSilence);
    const livePhase = u.uTime.mul(motionGate);

    const az = atan(dir.z, dir.x);
    const x0 = vec4(
      dir.x.mul(1.95).add(sin(livePhase.mul(0.06)).mul(0.14)),
      dir.y.mul(2.45),
      dir.z.mul(1.95).add(cos(livePhase.mul(0.05)).mul(0.14)),
      sin(az.mul(2.0).add(livePhase.mul(0.09))).mul(float(0.6).add(u.uSphereAudioEnergy.mul(0.5))),
    );
    const h1 = tanh(evalLinear4(x0, ECLIPSE_SKY_L1.W, ECLIPSE_SKY_L1.b));
    const netOut = tanh(evalLinear4(h1.add(x0.mul(0.22)), ECLIPSE_SKY_L2.W, ECLIPSE_SKY_L2.b));
    const nebula = netOut.x.mul(0.5).add(0.5);
    const mistRibbon = netOut.y.mul(0.5).add(0.5);

    // Subtle Painting 2 print stipple grain across the cosmic atmosphere
    const skyStipple = fract(
      sin(dot(vec2(az.mul(145.0), dir.y.mul(290.0)), vec2(12.9898, 78.233))).mul(43758.5453),
    );

    // Crisp circular pinpoint celestial starfield (zero rectangular cell artifacts even under chromatic aberration!)
    const starGrid = vec2(az.mul(84.0), dir.y.mul(140.0));
    const starCellA = floor(starGrid);
    const starLocal = fract(starGrid).sub(0.5);
    const starHashA = fract(sin(dot(starCellA, vec2(127.1, 311.7))).mul(43758.5453));
    const starJitter = vec2(
      fract(starHashA.mul(17.3)).sub(0.5).mul(0.55),
      fract(starHashA.mul(31.7)).sub(0.5).mul(0.55),
    );
    const starDot = smoothstep(0.13, 0.02, length(starLocal.sub(starJitter)));
    const starTwinkle = sin(livePhase.mul(2.4).add(starHashA.mul(42.0))).mul(0.25).add(0.75);
    const stars = smoothstep(0.992, 0.999, starHashA)
      .mul(starDot)
      .mul(smoothstep(0.06, 0.28, dir.y))
      .mul(starTwinkle)
      .mul(0.78);

    // Vertical horizon gradient: deep pitch-black zenith -> oxidized moss cosmic cloud -> luminous horizon seam
    const elev = clamp(dir.y, 0.0, 1.0);
    const horizonGlow = exp(abs(dir.y.sub(0.014)).mul(-24.0));
    const midAtmo = exp(elev.mul(-3.6)).mul(mix(float(0.55), float(1.25), nebula.mul(0.65).add(mistRibbon.mul(0.35))));

    // Directional aura concentrated toward the Eclipse azimuth (+X, -Z quadrant)
    const eclipseDir = normalize(vec3(20.5, 9.6, -24.0));
    const towardEclipse = pow(max(dot(dir, eclipseDir), 0.0), 3.6);

    const zenithCol = vec3(0.0025, 0.0055, 0.0028);
    const mossVoid = vec3(0.14, 0.24, 0.09).mul(skyStipple.mul(0.28).add(0.82));
    const horizonCol = vec3(0.78, 0.84, 0.66).mul(horizonGlow.mul(0.88));
    const eclipseAura = vec3(0.22, 0.36, 0.13).mul(towardEclipse).mul(0.72).mul(nebula.mul(0.5).add(0.65));

    const screamFlash = float(1.0).add(u.uScreamIntensity.mul(0.22).mul(sin(livePhase.mul(38.0)).mul(0.5).add(0.5)));
    const neuralSkyCol = zenithCol
      .add(mossVoid.mul(midAtmo))
      .add(eclipseAura)
      .add(horizonCol)
      .add(vec3(0.78, 0.86, 0.68).mul(stars))
      .mul(screamFlash);

    const classicSkyCol = mix(zenithCol, vec3(0.18, 0.26, 0.12), exp(elev.mul(-4.2))).add(horizonCol.mul(0.7));
    const finalSky = mix(classicSkyCol, neuralSkyCol, u.uNeuralMix);

    return vec4(finalSky, clamp(u.uEclipseMix, 0.0, 1.0));
  });

  const out = skyFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}
