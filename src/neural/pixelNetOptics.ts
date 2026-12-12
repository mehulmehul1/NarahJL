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
  min,
  max,
  step,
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
 * 2. 100% ZERO-PNG TRUE 16-STEP 3D VOLUMETRIC RAYMARCHED NEURAL ECLIPSE ORB (Shots 07-12):
 *    - Mounted on a real 3D volumetric bounding sphere (`SphereGeometry(3.0, 64, 48)`, `BackSide`) —
 *      ZERO PNGs, ZERO 2D camera-projected disks or polar sine stripes!
 *    - Computes exact ray-sphere `[tNear, tFar]` and solid core `tCore` intersections in true
 *      3D planet-local space (`rCore = 0.395`, `rOuter = 1.0`).
 *    - Marches 16 volumetric steps (8 on software GL) through a true 3D `Pixel-Net` swirling
 *      plasma density MLP with inward self-shadowing taps toward `(0, -0.36, 0)` + core occlusion
 *      casting real 3D volumetric god-rays that rotate & parallax cleanly in `[E] Step Inside`!
 *    - Composites a pitch-black 3D obsidian planetary core with lower oxidized moss-green
 *      spherical atmospheric scattering & planet-locked 3D risograph print stipple!
 */
export function createLiveNeuralEclipseOrbMaterial(
  u: FilmUniforms,
  isSoftwareGl = false,
): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
  });

  const stepCount = isSoftwareGl ? 8 : 16;

  const orbFn = Fn(() => {
    const centerW = u.uOrbPos;
    const fragRel = positionWorld.sub(centerW);
    const sphereRadiusW = max(length(fragRel), 0.001);

    // Exact ray from active camera (main OR reflector virtual camera!) in normalized planet-local space
    const roN = cameraPosition.sub(centerW).div(sphereRadiusW);
    const rd = normalize(positionWorld.sub(cameraPosition));

    const rCore = float(0.395);
    const b = dot(roN, rd);
    const ro2 = dot(roN, roN);

    // Outer volumetric corona bounding sphere intersection (R = 1.0)
    const discOuter = max(b.mul(b).sub(ro2.sub(1.0)), 0.0);
    const sqrtOuter = sqrt(discOuter);
    const tNear = max(float(0.0), b.negate().sub(sqrtOuter));
    const tFar = max(tNear, b.negate().add(sqrtOuter));

    // Inner solid obsidian planetary core intersection (R = rCore)
    const discCoreRaw = b.mul(b).sub(ro2.sub(rCore.mul(rCore)));
    const sqrtCore = sqrt(max(discCoreRaw, 0.0));
    const tCoreFront = b.negate().sub(sqrtCore);
    const tCoreBack = b.negate().add(sqrtCore);
    const hitCore = step(0.0, discCoreRaw).mul(step(0.0, tCoreBack));
    const tCore = max(tNear, tCoreFront);

    // March through the 3D corona up to solid planet hit (or full chord behind planet if ray misses core)
    const tEnd = mix(tFar, min(tFar, tCore), hitCore);
    const marchLen = max(tEnd.sub(tNear), 0.001);
    const dt = marchLen.div(float(stepCount));

    // Freeze volumetric plasma turbulence dead-still on Final Nail vacuum silence (`t = 153.2s`)
    const motionGate = float(1.0).sub(u.uVacuumSilence);
    const livePhase = u.uTime.mul(motionGate);
    const audioAmp = float(0.66).add(u.uSphereAudioEnergy.mul(0.68)).add(u.uStrikeImpulse.mul(0.58));
    const shockR = float(0.50).add(u.uStrikeImpulse.mul(0.24));

    // Light emission focus nestled in the lower atmospheric corona crescent (0, -0.36, 0)
    const lightFocus = vec3(0.0, -0.36, 0.0);

    // Subtle deterministic per-ray jitter breaks any step banding into fine risograph stipple
    const rayHash = fract(sin(dot(rd.xy.add(rd.z.mul(0.73)).mul(311.7), vec2(12.9898, 78.233))).mul(43758.5453));

    const accum = vec3(0.0, 0.0, 0.0).toVar();
    const trans = float(1.0).toVar();

    for (let s = 0; s < stepCount; s++) {
      const fracStep = float(s).add(rayHash.mul(0.72).add(0.14)).div(float(stepCount));
      const t = tNear.add(marchLen.mul(fracStep));
      const p3Raw = roN.add(rd.mul(t));

      // Shot 09 38Hz scream micro-fracture 3D warp
      const screamJolt = vec3(
        sin(p3Raw.y.mul(9.0).add(livePhase.mul(38.0))),
        cos(p3Raw.z.mul(9.0).sub(livePhase.mul(31.0))),
        sin(p3Raw.x.mul(9.0).add(livePhase.mul(27.0))),
      ).mul(0.026).mul(u.uScreamIntensity).mul(motionGate).mul(u.uNeuralMix);
      const p3 = p3Raw.add(screamJolt);

      const r3 = length(p3);
      const dir3 = p3.div(max(r3, 0.001));

      // Radial corona shell envelope (peaks near rCore = 0.395, sweeps far outward as sculpted 3D god-rays!)
      const shellDist = max(r3.sub(rCore), 0.0);
      const shellEnv = exp(shellDist.mul(-2.15)).mul(float(1.0).sub(smoothstep(0.84, 0.998, r3)));
      const lowerBias = smoothstep(0.75, -0.65, dir3.y).mul(0.52).add(0.48);

      // True 3D spherical filament coordinates (stretch radially so gas streams outward in 3D!)
      const radialCoord = dir3.mul(2.85).add(p3.mul(0.42));
      const xVol = vec4(
        radialCoord.x.add(sin(livePhase.mul(0.16).add(dir3.z.mul(1.8))).mul(0.24)),
        radialCoord.y.sub(cos(livePhase.mul(0.13).add(dir3.x.mul(1.8))).mul(0.22)),
        radialCoord.z.add(sin(r3.mul(3.4).sub(livePhase.mul(0.28))).mul(0.26)),
        cos(dir3.x.mul(3.2).sub(dir3.y.mul(2.7)).add(livePhase.mul(0.24))).mul(audioAmp),
      );
      const hVol = tanh(evalLinear4(xVol, ECLIPSE_ORB_L1.W, ECLIPSE_ORB_L1.b));
      const netVol = tanh(evalLinear4(hVol.add(xVol.mul(0.22)), ECLIPSE_ORB_L2.W, ECLIPSE_ORB_L2.b));

      // 3D prominence filament layer creating sculpted radial corona streamers in 3D space!
      // Higher angular frequency on dir3 produces unmistakable sweeping Painting 2 crepuscular rays in 3D!
      const xProm = vec4(
        dir3.x.mul(7.2).add(netVol.x.mul(0.48)),
        dir3.y.mul(7.2).add(netVol.y.mul(0.48)),
        dir3.z.mul(7.2).add(netVol.z.mul(0.42)),
        r3.mul(1.6).sub(livePhase.mul(0.18)),
      );
      const prom = tanh(evalLinear4(xProm, ECLIPSE_PROMINENCE_L1.W, ECLIPSE_PROMINENCE_L1.b));
      const rayShafts = pow(
        smoothstep(-0.28, 0.72, prom.x.mul(0.58).add(prom.y.mul(0.42)).add(netVol.z.mul(0.25))),
        1.45,
      );

      const neuralGas = clamp(
        netVol.x.mul(0.22).add(rayShafts.mul(1.22)).add(0.16),
        0.03,
        1.68,
      );
      const classicGas = float(0.62);
      const gasVal = mix(classicGas, neuralGas, u.uNeuralMix);

      // Inward self-shadowing tap toward lower bright focus (0, -0.36, 0) -> real 3D volumetric god-rays!
      const pShad = mix(p3, lightFocus, 0.36);
      const rShad = length(pShad);
      const dirShad = pShad.div(max(rShad, 0.001));
      const xShad = vec4(
        dirShad.x.mul(6.8).add(netVol.y.mul(0.38)),
        dirShad.y.mul(6.8).add(netVol.z.mul(0.38)),
        dirShad.z.mul(6.8).add(netVol.x.mul(0.38)),
        rShad.mul(1.5).sub(livePhase.mul(0.16)),
      );
      const shadOut = tanh(evalLinear4(xShad, ECLIPSE_PROMINENCE_L1.W, ECLIPSE_PROMINENCE_L1.b));
      const shadowClump = smoothstep(-0.30, 0.68, shadOut.x.mul(0.65).add(shadOut.z.mul(0.35)));

      // Geometric planetary core umbra: gas behind the planet relative to lightFocus dims into 3D crepuscular rays
      const toLight = normalize(lightFocus.sub(p3));
      const coreProj = dot(p3.negate(), toLight);
      const closestToCore = length(p3.add(toLight.mul(max(coreProj, 0.0))));
      const coreUmbra = smoothstep(rCore.mul(0.84), rCore.mul(1.16), closestToCore);
      const rayLight = mix(float(0.14), float(1.72), float(1.0).sub(shadowClump.mul(0.78))).mul(
        mix(float(0.30), float(1.0), coreUmbra),
      );

      // Hammer strike expanding 3D spherical shockwave shell
      const strikeShell = exp(abs(r3.sub(shockR)).mul(-15.0)).mul(u.uStrikeImpulse).mul(1.15).mul(u.uNeuralMix);

      // Beer-Lambert volumetric density & emission (authentic Painting 2 moss-green + pale chartreuse rays)
      const density = shellEnv.mul(gasVal).mul(lowerBias).mul(2.15).add(strikeShell.mul(0.75));
      const stepAlpha = float(1.0).sub(exp(density.mul(dt).mul(-1.75)));

      const mossDeep = vec3(0.14, 0.28, 0.07);
      const mossRay = vec3(0.58, 0.72, 0.36);
      const paleHorizon = vec3(0.86, 0.92, 0.70);
      const nearLimb = exp(shellDist.mul(-5.8)).mul(lowerBias);
      const scatterCol = mix(mossDeep, mossRay, clamp(rayLight.mul(0.58), 0.0, 1.0))
        .add(paleHorizon.mul(nearLimb).mul(rayLight).mul(0.52))
        .add(vec3(0.54, 0.72, 0.30).mul(strikeShell))
        .mul(rayLight.mul(0.82).add(0.24));

      accum.addAssign(scatterCol.mul(stepAlpha).mul(trans));
      trans.mulAssign(float(1.0).sub(stepAlpha));
    }

    // Solid 3D Obsidian Planetary Core + 3D Spherical Lower Moss-Green Rim + Planet-Locked 3D Risograph Stipple!
    const pCore = roN.add(rd.mul(tCore));
    const nCore = normalize(pCore);
    const coreRim = pow(float(1.0).sub(clamp(abs(dot(nCore, rd)), 0.0, 1.0)), 1.55);

    // 3D planet-locked print grain stipple (zero screen-space swimming during Step Inside orbit!)
    const stippleA = fract(sin(dot(nCore.xy.add(nCore.z.mul(1.37)).mul(480.0), vec2(12.9898, 78.233))).mul(43758.5453));
    const stippleB = fract(sin(dot(floor(nCore.xz.add(nCore.y.mul(0.83)).mul(190.0)), vec2(39.346, 11.135))).mul(24634.6345));
    const risoGrain = clamp(stippleA.mul(0.55).add(stippleB.mul(0.45)), 0.0, 1.0);

    // Lower hemisphere oxidized moss crescent wrapped natively in 3D around the southern limb
    const southCrescent = smoothstep(0.10, -0.62, nCore.y).mul(smoothstep(0.12, 0.88, coreRim.add(0.18)));
    const crescentDithered = smoothstep(0.16, 0.86, southCrescent.add(risoGrain.sub(0.5).mul(0.30))).mul(southCrescent.mul(1.35));
    const coreMoss = mix(vec3(0.19, 0.37, 0.095), vec3(0.46, 0.65, 0.25), crescentDithered)
      .mul(risoGrain.mul(0.48).add(0.64));
    const obsidianCore = vec3(0.0012, 0.0024, 0.0012);
    const coreRgb = mix(obsidianCore, coreMoss, clamp(crescentDithered.mul(0.95), 0.0, 0.96));

    // Apply subtle 3D risograph print texture to volumetric corona + audio breath + 38Hz scream pulse
    const audioPulse = float(1.0).add(u.uSphereAudioEnergy.mul(0.18).mul(motionGate).mul(u.uNeuralMix));
    const breath = sin(livePhase.mul(0.82)).mul(0.055).mul(u.uNeuralMix).add(0.98).mul(audioPulse);
    const screamFlicker = sin(livePhase.mul(38.0)).mul(0.24).mul(u.uScreamIntensity).mul(motionGate).add(1.0);
    const coronaLit = accum.mul(risoGrain.mul(0.26).add(0.86)).mul(breath).mul(screamFlicker);

    // Composite front volumetric corona over opaque 3D obsidian planetary core
    const finalRgb = coronaLit.add(coreRgb.mul(trans).mul(hitCore));
    const outerFade = float(1.0).sub(smoothstep(0.92, 0.999, length(roN.add(rd.mul(max(float(0.0), b.negate()))))));
    const volAlpha = float(1.0).sub(trans.mul(float(1.0).sub(hitCore)));
    const alpha = clamp(max(hitCore, volAlpha.mul(outerFade)), 0.0, 1.0).mul(smoothstep(0.0, 0.25, u.uOrbGlow));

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
