import * as THREE from 'three/webgpu';
import {
  Fn,
  uniform,
  texture,
  uv,
  attribute,
  vertexColor,
  positionLocal,
  positionWorld,
  normalLocal,
  normalWorld,
  normalView,
  cameraPosition,
  screenUV,
  float,
  vec2,
  vec3,
  vec4,
  color,
  mix,
  smoothstep,
  clamp,
  abs,
  sin,
  cos,
  atan,
  pow,
  sqrt,
  length,
  dot,
  normalize,
  max,
  fract,
  floor,
  step,
  exp,
  normalMap,
  bumpMap,
  pass,
  mrt,
  output,
  reflector,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import type { AssetManifest, SlicedPbrSet } from './assets';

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
    uBloodCenter: uniform(new THREE.Vector3(-1.8, 0.0, 3.2)),
    uBloodRadius: uniform(0.0),
    uMonochrome: uniform(1.0),
    uMossSplit: uniform(0.0),
    uCrimsonBleed: uniform(0.0),
    uWhiteLiminal: uniform(0.0),
    uSurveillance: uniform(0.0),
    uExposure: uniform(1.04),
    uVignette: uniform(0.58),
    uChromaticAberration: uniform(0.0),
    uDofBlur: uniform(0.0),
    uFocusDistance: uniform(6.0),
    uCutToBlack: uniform(0.0),
    uDropPhase: uniform(0.0),
  };
}

/**
 * Helper: Sample a texture via 3-axis Triplanar Projection using any position & normal node
 * (zero UV attribute required, zero UV seams!).
 */
type Vec3Node = typeof positionWorld;

function sampleTriplanarRGB(tex: THREE.Texture, pos: Vec3Node, norm: Vec3Node, scale: number) {
  const nAbs = abs(norm);
  const wRaw = pow(max(nAbs, vec3(0.001)), vec3(4.0));
  const w = wRaw.div(wRaw.x.add(wRaw.y).add(wRaw.z));
  const sx = texture(tex, pos.zy.mul(scale)).rgb;
  const sy = texture(tex, pos.xz.mul(scale)).rgb;
  const sz = texture(tex, pos.xy.mul(scale)).rgb;
  return sx.mul(w.x).add(sy.mul(w.y)).add(sz.mul(w.z));
}

function sampleTriplanarR(tex: THREE.Texture, pos: Vec3Node, norm: Vec3Node, scale: number) {
  const nAbs = abs(norm);
  const wRaw = pow(max(nAbs, vec3(0.001)), vec3(4.0));
  const w = wRaw.div(wRaw.x.add(wRaw.y).add(wRaw.z));
  const sx = texture(tex, pos.zy.mul(scale)).r;
  const sy = texture(tex, pos.xz.mul(scale)).r;
  const sz = texture(tex, pos.xy.mul(scale)).r;
  return sx.mul(w.x).add(sy.mul(w.y)).add(sz.mul(w.z));
}

/**
 * 1. STATIC ARCHITECTURE WORLD-SPACE TRIPLANAR MULTI-MAP PBR (Refinement #1 & #2):
 *    Projects full 4-map concrete/stone Albedo + Roughness + Height micro-bump seamlessly
 *    across UV-less 30k-vertex sculpted pillars, dais steps, low 5.8m bunker soffits,
 *    and the 15.5m recessed central atrium — multiplied by sculpted vertex-color cavity grime
 *    and damp rising-moisture darkening near y = 0.
 */
export function createWorldTriplanarPbrMaterial(
  pbr: SlicedPbrSet,
  u: FilmUniforms,
  options: {
    tileScale?: number;
    tintHex?: number;
    useVertexColor?: boolean;
    bumpScale?: number;
    moistureHeight?: number;
    dissolveWithEclipse?: boolean;
  } = {},
): THREE.MeshStandardNodeMaterial {
  const tileScale = options.tileScale ?? 0.36;
  const tintHex = options.tintHex ?? 0x9c9fa4;
  const useVC = options.useVertexColor ?? false;
  const bumpScale = options.bumpScale ?? 0.045;
  const moistureH = options.moistureHeight ?? 1.45;
  const dissolve = options.dissolveWithEclipse ?? false;

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.9,
    metalness: 0.04,
    transparent: dissolve,
  });

  const wp = positionWorld;
  const wn = normalize(normalWorld);

  const albTri = sampleTriplanarRGB(pbr.albedo, wp, wn, tileScale);
  const roughTri = sampleTriplanarR(pbr.roughness, wp, wn, tileScale);
  const heightTri = sampleTriplanarR(pbr.height, wp, wn, tileScale);

  const surfaceColor = Fn(() => {
    // Rising damp concrete darkening near the wet mirror floor
    const dampBand = float(1.0).sub(smoothstep(0.0, moistureH, wp.y));
    const macroGrime = sin(wp.x.mul(0.55).add(wp.z.mul(0.42))).mul(cos(wp.y.mul(0.75))).mul(0.14).add(0.88);
    // Micro-cavity AO from height map
    const microAO = mix(float(0.52), float(1.05), smoothstep(0.12, 0.88, heightTri));

    const col = albTri.mul(color(tintHex)).mul(macroGrime).mul(microAO).toVar();

    // Preserve sculpted cavity vertex colors on brutalist_pillar_4x3.glb
    if (useVC) {
      const vc = vertexColor().rgb;
      col.mulAssign(mix(vec3(0.45), vc.mul(1.25), 0.72));
    }

    // Damp lower concrete turns deep wet charcoal-slate
    col.mulAssign(mix(float(1.0), float(0.46), dampBand));

    // Faint cold rim from central atrium light-well on top-facing crevices
    const topCatch = smoothstep(0.35, 0.92, wn.y).mul(0.08).mul(u.uFluorescentK);
    col.addAssign(vec3(topCatch));

    return col;
  });

  const dampRough = float(1.0).sub(smoothstep(0.0, moistureH, wp.y));
  mat.colorNode = surfaceColor();
  mat.roughnessNode = clamp(mix(roughTri.mul(0.55).add(0.42), float(0.16), dampRough.mul(0.78)), 0.14, 0.97);
  mat.normalNode = bumpMap(heightTri, float(bumpScale));

  if (dissolve) {
    // Shot 07: Physically dissolve brutalist piers & walls smoothly into ink fog as eclipse awakens
    const dissolveNoise = fract(sin(dot(floor(wp.xz.mul(6.0)), vec2(12.9898, 78.233))).mul(43758.5453));
    const fadeEdge = smoothstep(0.12, 0.86, u.uEclipseMix.add(dissolveNoise.mul(0.14)));
    mat.opacityNode = float(1.0).sub(fadeEdge);
  }

  return mat;
}

/**
 * 2. ZERO-SWIM BIND-POSE LOCAL TRIPLANAR CHARACTER MATERIAL (Refinement #1 & #7):
 *    Reads pre-baked `restPosition` & `restNormal` attributes captured BEFORE skinning so the
 *    sliced 2x2 `character_charcoal_sheet.png` soot/charcoal PBR grain stays 100% locked
 *    to moving ANNY bodies (`justice_lady.glb`, `cultist_*.glb`) with ZERO texture swimming
 *    and ZERO missing-UV console warnings!
 */
export function createSkinnedTriplanarCharcoalMaterial(
  assets: AssetManifest,
  u: FilmUniforms,
  options: {
    tintHex?: number;
    tileScale?: number;
    rimStrength?: number;
    sheenRoughness?: number;
  } = {},
): THREE.MeshStandardNodeMaterial {
  const tintHex = options.tintHex ?? 0x262628;
  const tileScale = options.tileScale ?? 2.8;
  const rimStrength = options.rimStrength ?? 0.34;

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: options.sheenRoughness ?? 0.84,
    metalness: 0.08,
  });

  const restPos = attribute('restPosition', 'vec3');
  const restNorm = normalize(attribute('restNormal', 'vec3'));

  const alb = sampleTriplanarRGB(assets.charcoal.albedo, restPos, restNorm, tileScale);
  const rough = sampleTriplanarR(assets.charcoal.roughness, restPos, restNorm, tileScale);
  const height = sampleTriplanarR(assets.charcoal.height, restPos, restNorm, tileScale);

  const charColor = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const fresnel = pow(float(1.0).sub(clamp(abs(dot(N, viewDir)), 0.0, 1.0)), 3.5);

    // Stark top-lit chiaroscuro mask so close-up faces stay half-drowned in velvet shadow (Refinement #7)
    const topRimMask = smoothstep(-0.25, 0.72, N.y).mul(0.65).add(0.35);

    const rimChamber = vec3(0.56, 0.60, 0.66).mul(u.uFluorescentK.mul(0.75).add(0.08));
    const rimEclipse = vec3(0.46, 0.68, 0.28).mul(u.uOrbGlow.mul(0.9).add(0.22));
    const rimCol = mix(rimChamber, rimEclipse, u.uEclipseMix);

    // Subtle bind-pose-locked micro-soot stipple (never swims!)
    const microCavity = mix(float(0.62), float(1.08), smoothstep(0.15, 0.85, height));
    const baseSoot = alb.mul(color(tintHex)).mul(microCavity);

    return baseSoot.add(rimCol.mul(fresnel).mul(topRimMask).mul(rimStrength));
  });

  mat.colorNode = charColor();
  mat.roughnessNode = clamp(rough.mul(0.55).add(0.38), 0.34, 0.96);
  mat.normalNode = bumpMap(height, float(0.022));
  return mat;
}

/**
 * 3. ZERO-CLIPPING CLONED-WEIGHT SKINNED SAARI FABRIC MATERIAL (Refinement #3):
 *    Applied to ANNY's cloned torso/hip/leg skinned shell (`+1.8cm` normal offset, shared JOINTS_0/WEIGHTS_0).
 *    Uses bind-pose `restPosition` / `restNormal` for diagonal *pallu* drape pleat folds & handloom micro-weave!
 */
export function createSkinnedSaariMaterial(
  assets: AssetManifest,
  u: FilmUniforms,
): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.9,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const restPos = attribute('restPosition', 'vec3');
  const restNorm = normalize(attribute('restNormal', 'vec3'));

  // Subtle diagonal pallu drape fold & lower skirt pleating evaluated in bind-pose space (zero swimming!)
  const diagCoord = restPos.x.mul(16.0).add(restPos.y.mul(13.0)).add(restPos.z.mul(5.0));
  const pleatCoord = atan(restPos.x, restPos.z).mul(14.0);
  const isSkirt = float(1.0).sub(smoothstep(0.75, 1.02, restPos.y));
  const foldWave = mix(sin(diagCoord).mul(0.5).add(0.5), sin(pleatCoord).mul(0.5).add(0.5), isSkirt);

  const weave = sampleTriplanarR(assets.charcoal.height, restPos, restNorm, 7.5);
  const fineWeave = sin(restPos.x.mul(190.0)).mul(sin(restPos.y.mul(190.0))).mul(0.05).add(0.95);

  const saariColor = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const grazing = pow(float(1.0).sub(clamp(abs(dot(N, viewDir)), 0.0, 1.0)), 2.8);

    // Subtle woven zari border accent diagonally across chest pallu & lower hem
    const palluEdge = exp(abs(restPos.x.mul(1.8).sub(restPos.y.sub(1.12)).mul(5.5)).mul(-3.2));
    const hemBorder = exp(abs(restPos.y.sub(0.12)).mul(-14.0));
    const borderMask = clamp(palluEdge.mul(0.75).add(hemBorder), 0.0, 1.0);

    const foldShade = mix(float(0.62), float(1.12), foldWave);
    const baseCloth = vec3(0.014, 0.015, 0.017).mul(foldShade).mul(fineWeave);
    const borderTint = vec3(0.038, 0.040, 0.044);

    const rimChamber = vec3(0.36, 0.39, 0.44).mul(u.uFluorescentK.mul(0.65).add(0.08));
    const rimEclipse = vec3(0.32, 0.48, 0.20).mul(u.uOrbGlow.mul(0.75).add(0.18));
    const sheen = mix(rimChamber, rimEclipse, u.uEclipseMix).mul(grazing).mul(0.24);

    return mix(baseCloth, borderTint, borderMask.mul(0.55)).add(sheen);
  });

  mat.colorNode = saariColor();
  mat.roughnessNode = clamp(mix(float(0.92), float(0.64), weave.mul(0.5)), 0.55, 0.96);
  mat.normalNode = bumpMap(foldWave.mul(0.65).add(weave.mul(0.35)), float(0.018));
  return mat;
}

/**
 * 4. LIVE TSL PLANAR REFLECTOR INFINITE MIRROR-WATER & GRITTY CONCRETE FLOOR (Refinement #5):
 *    - Shots 01-06: Damp gritty concrete (`08_floor_grit_*`) + organic mirror puddles flanking the fissure
 *    - Shot 07: Wet puddles flood radially outward from the central fissure (`x = 0`) into Painting 2's sea!
 *    - Shots 08-12: Infinite dark mirror-water broken by Painting 2's long horizontal matte-dark
 *      brush-streaks, razor-thin luminous white horizon seam, 38Hz shockwave ripples, and
 *      expanding velvety oxblood-crimson blood pool beneath Justice Lady's fallen head.
 */
export function createMirrorFloorMaterial(
  assets: AssetManifest,
  u: FilmUniforms,
  isSoftwareGl: boolean,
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

  const tiledUV = positionWorld.xz.mul(0.19);
  const floorTex = texture(assets.pbr.floorGrit.albedo, tiledUV).rgb;
  const floorRough = texture(assets.pbr.floorGrit.roughness, tiledUV).r;

  const floorSurface = Fn(() => {
    const wp = positionWorld;

    // Organic wet puddles flanking the central fissure in Act I (matching Painting 1)
    const p1 = exp(length(wp.xz.sub(vec2(-2.9, 1.5))).mul(-0.44));
    const p2 = exp(length(wp.xz.sub(vec2(3.1, -0.6))).mul(-0.46));
    const p3 = exp(length(wp.xz.sub(vec2(-3.8, -4.4))).mul(-0.36));
    const p4 = exp(length(wp.xz.sub(vec2(2.6, 3.6))).mul(-0.38));
    const p5 = exp(length(wp.xz.sub(vec2(-2.2, -9.5))).mul(-0.34));
    const organicNoise = sin(wp.x.mul(1.7).add(sin(wp.z.mul(1.3)))).mul(0.5).add(0.5);
    const localPuddle = clamp(
      p1.add(p2).add(p3).add(p4).add(p5).mul(organicNoise.mul(0.55).add(0.55)),
      0.0,
      1.0,
    );

    // Shot 07 Radial Flood Wave expanding outward from the central fissure (Refinement #5)
    const radialDist = length(vec2(wp.x.mul(1.35), wp.z.add(2.0).mul(0.45)));
    const floodFrontRadius = u.uMirrorFlood.mul(58.0);
    const radialFloodMask = float(1.0).sub(
      smoothstep(max(floodFrontRadius.sub(4.5), 0.0), floodFrontRadius.add(0.5), radialDist),
    ).mul(smoothstep(0.01, 0.12, u.uMirrorFlood));

    const wetness = clamp(max(localPuddle, max(radialFloodMask, smoothstep(0.72, 0.98, u.uMirrorFlood))), 0.0, 1.0);

    // Expanding concentric 38Hz shockwave ripples (Shot 09) & ceiling water-drop rings (Act I)
    const distFromJL = length(wp.xz.sub(u.uBloodCenter.xz));
    const screamWave = sin(distFromJL.mul(4.8).sub(u.uTime.mul(11.5)))
      .mul(exp(distFromJL.mul(-0.085)))
      .mul(u.uScreamIntensity);

    const dropDist = length(wp.xz.sub(vec2(-2.9, 1.5)));
    const dropRing = sin(dropDist.mul(14.5).sub(u.uDropPhase.mul(18.0)))
      .mul(exp(abs(dropDist.sub(u.uDropPhase.mul(2.5))).mul(-4.5)))
      .mul(float(1.0).sub(u.uDropPhase))
      .mul(float(1.0).sub(u.uEclipseMix));

    // Painting 2: Organic irregular horizontal matte-dark painterly water brush-streaks!
    const hWarp1 = sin(wp.x.mul(0.08).add(cos(wp.z.mul(0.19)).mul(1.8))).mul(2.1);
    const hWarp2 = cos(wp.x.mul(0.21).sub(wp.z.mul(0.13))).mul(1.3);
    const broadStreak = sin(wp.z.mul(0.42).add(hWarp1)).mul(0.5).add(0.5);
    const medStreak = cos(wp.z.mul(1.18).add(hWarp2).add(u.uTime.mul(0.10))).mul(0.5).add(0.5);
    const patchBreak = sin(wp.x.mul(0.14).add(wp.z.mul(0.07))).mul(0.5).add(0.5);
    const darkBrushMask = smoothstep(
      0.18,
      0.86,
      broadStreak.mul(0.48).add(medStreak.mul(0.34)).add(patchBreak.mul(0.18)),
    );
    const waterStreaks = mix(float(0.18), float(1.18), darkBrushMask);

    const reflRGB = reflection.rgb;

    const V = normalize(cameraPosition.sub(wp));
    const NdotV = clamp(abs(V.y), 0.0, 1.0);
    const fresnel = pow(float(1.0).sub(NdotV), 3.2);

    // Painting 2 razor-thin luminous pale-white/moss horizon seam right where water meets sky
    const distHorizon = length(wp.xz);
    const horizonSeam = smoothstep(38.0, 108.0, distHorizon)
      .mul(pow(float(1.0).sub(NdotV), 7.5))
      .mul(u.uEclipseMix);

    // Damp gritty concrete base (velvet dark in Act I shadows)
    const dryConcrete = floorTex.mul(vec3(0.36, 0.365, 0.38));
    const wetConcrete = dryConcrete.mul(0.26);
    const baseCol = mix(dryConcrete, wetConcrete, wetness);

    // Mirror water surface with horizontal dark brush-streaks + crisp planar reflection
    const mirrorCol = reflRGB
      .mul(mix(float(0.76), waterStreaks, u.uMirrorFlood))
      .add(vec3(0.015, 0.026, 0.014).mul(u.uEclipseMix).mul(darkBrushMask))
      .add(vec3(0.42, 0.50, 0.34).mul(abs(screamWave).mul(0.45).add(abs(dropRing).mul(0.28))));

    const combined = mix(
      baseCol,
      mirrorCol,
      wetness.mul(mix(float(0.78), float(0.95), clamp(fresnel.add(u.uMirrorFlood.mul(0.58)), 0.0, 1.0))),
    ).toVar();

    // Add razor-thin luminous white-moss Painting 2 horizon seam
    combined.addAssign(vec3(0.92, 0.95, 0.86).mul(horizonSeam).mul(1.85));

    // Shot 10-12: Velvety arterial oxblood-crimson blood pool beneath Justice Lady's fallen head
    const rel = wp.xz.sub(u.uBloodCenter.xz);
    const ang = atan(rel.y, rel.x);
    const bloodDist = length(rel);
    const poolHarmonics = sin(ang.mul(2.0).add(0.4))
      .mul(0.065)
      .add(cos(ang.mul(3.0).sub(1.1)).mul(0.045))
      .add(sin(ang.mul(5.0).add(0.7)).mul(0.022));
    const effectiveR = max(u.uBloodRadius, 0.01);
    const bloodMask = float(1.0)
      .sub(smoothstep(max(effectiveR.sub(0.35), 0.0), effectiveR, bloodDist.add(poolHarmonics.mul(effectiveR))))
      .mul(step(0.02, u.uBloodRadius));

    const coreDark = smoothstep(0.0, effectiveR.mul(0.88), bloodDist);
    const arterialCrimson = mix(vec3(0.14, 0.004, 0.005), vec3(0.34, 0.012, 0.014), coreDark).add(
      reflRGB.mul(vec3(0.18, 0.014, 0.014)),
    );
    combined.assign(mix(combined, arterialCrimson, bloodMask.mul(0.96)));

    return combined;
  });

  mat.colorNode = floorSurface();
  mat.roughnessNode = mix(floorRough.mul(0.82).add(0.16), float(0.05), u.uMirrorFlood);
  mat.metalnessNode = mix(float(0.04), float(0.32), u.uMirrorFlood);
  mat.normalNode = normalMap(
    texture(assets.pbr.floorGrit.normal, tiledUV),
    vec2(float(0.72).mul(float(1.0).sub(u.uMirrorFlood.mul(0.88)))),
  );

  return {
    material: mat,
    reflectorTarget: reflection.target,
  };
}

/**
 * 5. Central Raised Fissure Walkway Material (displaced inward along `06_walkway_fissure_height.png`).
 */
export function createFissureWalkwayMaterial(
  assets: AssetManifest,
  u: FilmUniforms,
): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({
    transparent: true,
  });

  const walkUV = uv().mul(vec2(1.0, 3.2));
  const hSample = texture(assets.pbr.walkwayFissure.height, walkUV).r;

  const crackMask = float(1.0).sub(smoothstep(0.18, 0.52, hSample));
  mat.positionNode = positionLocal.sub(vec3(0.0, crackMask.mul(0.095), 0.0));

  const meniscusFlow = Fn(() => {
    const baseAlb = texture(assets.pbr.walkwayFissure.albedo, walkUV).rgb;
    const wave = sin(walkUV.y.mul(22.0).sub(u.uTime.mul(1.8)).add(sin(walkUV.x.mul(14.0)))).mul(0.5).add(0.5);
    const liquidCol = vec3(0.01, 0.011, 0.012).add(vec3(0.08, 0.085, 0.09).mul(pow(wave, 4.0)));
    return mix(baseAlb.mul(0.62), liquidCol, crackMask);
  });

  mat.colorNode = meniscusFlow();
  mat.roughnessNode = mix(float(0.76), float(0.04), crackMask);
  mat.metalnessNode = mix(float(0.05), float(0.48), crackMask);
  mat.normalNode = normalMap(texture(assets.pbr.walkwayFissure.normal, walkUV), vec2(1.3));
  mat.opacityNode = float(1.0).sub(smoothstep(0.12, 0.78, u.uMirrorFlood));

  return mat;
}

/**
 * 6. Henyey-Greenstein Volumetric Overhead Spotlight Cone Material.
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

    const dust1 = sin(positionWorld.y.mul(2.5).sub(u.uTime.mul(0.42)).add(positionWorld.x.mul(1.7))).mul(0.5).add(0.5);
    const dust2 = cos(positionWorld.z.mul(3.2).add(u.uTime.mul(0.30))).mul(0.5).add(0.5);
    const dustMod = mix(float(0.58), float(1.28), dust1.mul(dust2));

    const intensity = vFade.mul(edgeFade).mul(hg.mul(0.55).add(0.32)).mul(dustMod).mul(u.uFluorescentK);
    return vec4(0.88, 0.91, 0.95, clamp(intensity.mul(0.26), 0.0, 0.44));
  });

  const coneOut = coneFn();
  mat.colorNode = coneOut.rgb;
  mat.opacityNode = coneOut.a;
  return mat;
}

/**
 * 7. Unreachable High Atrium Clerestory Light-Shaft Material (Refinement #2):
 *    Cold, narrow, cathedral-scale volumetric rays cutting down from y = 10–14m slits.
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
    const dustDrift = sin(p.y.mul(11.0).sub(u.uTime.mul(0.35)).add(positionWorld.z.mul(0.45))).mul(0.28).add(0.72);
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const facing = pow(abs(dot(normalize(normalWorld), viewDir)), 0.7);
    const active = float(1.0).sub(smoothstep(0.05, 0.65, u.uEclipseMix));
    const alpha = across.mul(along).mul(dustDrift).mul(facing).mul(0.125).mul(active);
    return vec4(0.78, 0.84, 0.90, alpha);
  });

  const out = shaftFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 8. Dark Portal Mist & Drifting Volumetric Ash Haze Material (Refinement #7).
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
    const drift = vec2(u.uTime.mul(0.011).mul(seed.mod(2.0).add(0.4)), u.uTime.mul(-0.007));
    const q = p.mul(vec2(3.4, 2.1)).add(drift).add(seed);
    const n1 = sin(q.x.mul(2.1).add(cos(q.y.mul(1.9)))).mul(0.5).add(0.5);
    const n2 = cos(q.x.mul(4.7).sub(sin(q.y.mul(3.8).add(u.uTime.mul(0.18))))).mul(0.5).add(0.5);
    const cloud = smoothstep(0.26, 0.88, n1.mul(n2));

    const rad = length(p.sub(0.5).mul(vec2(1.4, 1.8)));
    const mask = float(1.0).sub(smoothstep(0.16, 0.78, rad));

    const colChamber = vec3(0.68, 0.72, 0.76).mul(u.uFluorescentK.mul(0.7).add(0.12));
    const colEclipse = vec3(0.26, 0.42, 0.18).mul(u.uEclipseMix);
    const col = mix(colChamber, colEclipse, u.uEclipseMix);
    const alpha = cloud.mul(mask).mul(mix(float(0.036), float(0.062), u.uEclipseMix));

    return vec4(col, alpha);
  });

  const out = hazeFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 9. Painting 2 Cosmic Eclipse 360 Sky Dome Material:
 *    Pitch-black obsidian zenith, pinpoint stars, oxidized moss-green stippled atmospheric haze,
 *    and razor-sharp luminous pale-white horizon seam.
 */
export function createEclipseSkyMaterial(
  assets: AssetManifest,
  u: FilmUniforms,
): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    transparent: true,
  });

  const skyFn = Fn(() => {
    const p = uv();
    const skySample = texture(assets.eclipse.sky360, p).rgb;

    const cell = floor(p.mul(vec2(280.0, 140.0)));
    const rnd = fract(sin(dot(cell, vec2(127.1, 311.7))).mul(43758.5453));
    const twinkle = sin(u.uTime.mul(1.8).add(rnd.mul(40.0))).mul(0.35).add(0.65);
    const star = step(0.9968, rnd).mul(twinkle).mul(smoothstep(0.49, 0.56, p.y));

    // Stippled risograph atmosphere grain near the lower moss horizon
    const stipple = fract(sin(dot(p.mul(vec2(640.0, 320.0)), vec2(12.9898, 78.233))).mul(43758.5453));

    const horizonDist = abs(p.y.sub(0.5));
    const zenithDark = exp(horizonDist.mul(-5.8));
    const horizonGlow = exp(horizonDist.mul(-52.0)).mul(1.18);
    const mossAtmosphere = exp(horizonDist.mul(-9.0)).mul(0.28).mul(stipple.mul(0.38).add(0.75));

    const col = skySample
      .mul(zenithDark.mul(0.52).add(0.03))
      .add(vec3(0.19, 0.30, 0.11).mul(mossAtmosphere))
      .add(vec3(0.92, 0.96, 0.86).mul(horizonGlow))
      .add(vec3(0.95, 0.98, 0.88).mul(star).mul(0.95));

    return col;
  });

  mat.colorNode = skyFn();
  mat.opacityNode = smoothstep(0.02, 0.45, u.uEclipseMix);
  return mat;
}

/**
 * 10. Painting 2 Planetary Cosmic Eclipse Orb & Stippled Radial Corona Rays (Refinement #5):
 *     Colossal pitch-black void orb with TSL risograph stipple dithering directly inside
 *     the dull oxidized moss-green lower crescent and hand-painted striated radial god-rays!
 */
export function createEclipseOrbMaterial(
  assets: AssetManifest,
  u: FilmUniforms,
): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const orbFn = Fn(() => {
    const p = uv();
    const centered = p.sub(0.5).mul(2.0);
    const r = length(centered);
    const ang = atan(centered.y, centered.x);

    const sprite = texture(assets.eclipse.orbRgba, p);

    // Dual-layer risograph stipple dither (fine grain + coarser dot screen matching Painting 2!)
    const stippleFine = fract(sin(dot(p.mul(520.0), vec2(12.9898, 78.233))).mul(43758.5453));
    const stippleCoarse = fract(sin(dot(floor(p.mul(220.0)), vec2(39.346, 11.135))).mul(24634.6345));
    const risoGrain = stippleFine.mul(0.58).add(stippleCoarse.mul(0.42));

    // Striated radial corona beams sweeping all around the planetary disk
    const rays1 = sin(ang.mul(32.0).add(u.uTime.mul(0.12))).mul(0.5).add(0.5);
    const rays2 = cos(ang.mul(54.0).sub(u.uTime.mul(0.18))).mul(0.5).add(0.5);
    const rays3 = sin(ang.mul(18.0).add(0.9)).mul(0.5).add(0.5);
    const rays = pow(rays1.mul(0.45).add(rays2.mul(0.35)).add(rays3.mul(0.20)), 1.6);
    const rayBand = smoothstep(0.34, 0.44, r).mul(float(1.0).sub(smoothstep(0.45, 0.98, r)));

    // Lower oxidized moss-green crescent caustic curving inside the bottom of the pitch-black orb
    const innerDisk = float(1.0).sub(smoothstep(0.388, 0.402, r));
    const offsetCenter = length(centered.sub(vec2(0.0, 0.145)));
    const crescentRaw = smoothstep(0.28, 0.44, offsetCenter).mul(innerDisk).mul(smoothstep(0.08, -0.36, centered.y));
    // Stippled dithered falloff edge inside the crescent!
    const crescentDithered = smoothstep(0.12, 0.88, crescentRaw.add(risoGrain.sub(0.5).mul(0.26))).mul(crescentRaw.mul(1.25));

    const rimHalo = exp(abs(r.sub(0.398)).mul(-14.0)).mul(smoothstep(0.32, -0.35, centered.y));
    const breath = sin(u.uTime.mul(0.85)).mul(0.09).add(0.96);
    const screamFlicker = sin(u.uTime.mul(38.0)).mul(0.28).mul(u.uScreamIntensity).add(1.0);

    const mossColor = vec3(0.30, 0.52, 0.15).mul(risoGrain.mul(0.52).add(0.64));
    const paleRayColor = vec3(0.76, 0.84, 0.66).mul(risoGrain.mul(0.28).add(0.80));

    const proceduralGlow = mossColor
      .mul(crescentDithered.mul(0.88).add(rimHalo.mul(0.72)))
      .add(paleRayColor.mul(rays).mul(rayBand).mul(0.48));

    const baseRgb = sprite.rgb.mul(0.78).add(proceduralGlow).mul(breath).mul(screamFlicker);
    // Keep the upper & center occulting planetary void pure obsidian pitch-black
    const coreDarkMask = innerDisk.mul(float(1.0).sub(clamp(crescentDithered.mul(1.18).add(rimHalo.mul(0.72)), 0.0, 1.0)));
    const finalRgb = mix(baseRgb, vec3(0.002, 0.004, 0.002), coreDarkMask);

    const alpha = clamp(
      max(sprite.a.mul(0.92), max(innerDisk, rayBand.mul(rays).mul(0.62).add(rimHalo.mul(0.82)))),
      0.0,
      1.0,
    ).mul(smoothstep(0.0, 0.25, u.uOrbGlow));

    return vec4(finalRgb, alpha);
  });

  const out = orbFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 11. Invisible Sphere of the Universe Heat-Refraction Shimmer (Shots 03 & 06).
 */
export function createInvisibleSphereMaterial(u: FilmUniforms): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const shimmerFn = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const rim = pow(float(1.0).sub(clamp(abs(dot(N, viewDir)), 0.0, 1.0)), 3.6);
    const swirl = sin(positionLocal.y.mul(12.0).add(u.uTime.mul(2.4)).add(sin(positionLocal.x.mul(10.0)))).mul(0.5).add(0.5);
    const visibleBeforeAwaken = float(1.0).sub(smoothstep(0.0, 0.2, u.uOrbGlow));
    const alpha = rim.mul(swirl.mul(0.6).add(0.4)).mul(0.22).mul(visibleBeforeAwaken);
    return vec4(vec3(0.72, 0.76, 0.80), alpha);
  });

  const out = shimmerFn();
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

    const aoComposite = sceneColor.mul(mix(float(1.0), aoPass.getTextureNode().r, 0.72));

    // Real physical Bokeh Depth of Field rack-focusing dynamically to uFocusDistance!
    const dofPass = dof(aoComposite, viewZNode, u.uFocusDistance, float(45.0), u.uDofBlur.mul(2.4));
    const dofTex = (dofPass as unknown as { getTextureNode: () => typeof sceneColor }).getTextureNode();
    cinemaInput = mix(aoComposite, dofTex, smoothstep(0.02, 0.2, u.uDofBlur)) as typeof sceneColor;
  }

  const bloomNode = isSoftwareGl ? null : bloom(cinemaInput, 0.34, 0.48, 0.74);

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
    const caOffset = centered.mul(ca.mul(2.6));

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
      col.addAssign(bloomNode.rgb.mul(0.68));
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

    col.mulAssign(u.uExposure);

    const luma = dot(col, vec3(0.2126, 0.7152, 0.0722));

    // Act 1: Stark Silver-Halide Chiaroscuro Monochrome (velvet 95% ink blacks, crisp highlights)
    const silverCurve = smoothstep(0.022, 0.95, pow(max(luma, 0.0), 0.98));
    const silverCol = vec3(silverCurve.mul(0.96), silverCurve.mul(0.98), silverCurve);

    // Act 2: Painting 2 Obsidian + Oxidized Moss-Green & Dusty-Gold Split-Tone
    const shadowTint = vec3(0.014, 0.032, 0.016);
    const midMoss = vec3(0.36, 0.50, 0.22);
    const highGold = vec3(0.92, 0.94, 0.82);
    const splitCol = mix(
      mix(shadowTint, midMoss, smoothstep(0.02, 0.46, luma)),
      highGold,
      smoothstep(0.44, 0.95, luma),
    );
    const act2Col = mix(col.mul(vec3(0.86, 1.05, 0.78)), splitCol, 0.40);

    // Act 3: Selective Arterial Crimson Bleed — ONLY oxblood-crimson breaks obsidian monochrome
    const crimsonDetector = smoothstep(0.03, 0.13, col.r.sub(max(col.g, col.b).mul(1.42)));
    const act3Base = mix(silverCol.mul(0.82), act2Col.mul(0.70), 0.42);
    const act3Col = mix(act3Base, vec3(col.r.mul(1.25), col.g.mul(0.16), col.b.mul(0.14)), crimsonDetector);

    const act12 = mix(silverCol, act2Col, u.uMossSplit);
    col.assign(mix(act12, act3Col, u.uCrimsonBleed));

    // [F] White Liminal Room: High-key bleached concrete alternate dimension
    const bleachedLuma = pow(clamp(luma.mul(1.92).add(0.20), 0.0, 1.0), 0.70);
    const whiteLiminalCol = vec3(bleachedLuma.mul(0.97), bleachedLuma.mul(0.98), bleachedLuma);
    col.assign(mix(col, whiteLiminalCol, u.uWhiteLiminal));

    // [G] Surveillance Cam CRT scanlines
    const scanline = sin(sampleUV.y.mul(360.0).mul(3.14159)).mul(0.08).add(0.92);
    const survCol = vec3(luma.mul(0.84), luma.mul(0.95), luma.mul(0.86)).mul(scanline);
    col.assign(mix(col, survCol, u.uSurveillance));

    // 35mm Physical Cinema Sensor Noise (linear Poisson shot + read noise)
    const grainSeed = floor(u.uTime.mul(24.0)).mul(0.137);
    const nHash = fract(sin(dot(baseUV.mul(vec2(1440.0, 900.0)).add(grainSeed), vec2(12.9898, 78.233))).mul(43758.5453));
    const nHash2 = fract(sin(dot(baseUV.mul(vec2(720.0, 450.0)).sub(grainSeed), vec2(39.346, 11.135))).mul(24634.6345));
    const centeredNoise = nHash.add(nHash2).sub(1.0);
    const shotSigma = sqrt(max(luma, 0.002)).mul(0.040);
    const readSigma = float(0.014).add(u.uSurveillance.mul(0.024));
    col.addAssign(vec3(centeredNoise.mul(shotSigma.add(readSigma))));

    // Anamorphic optical vignette
    const vigDist = length(centered.mul(vec2(1.16, 1.38)));
    const vig = float(1.0).sub(smoothstep(0.30, 0.96, vigDist).mul(u.uVignette));
    col.mulAssign(vig);

    // Hard cut to pitch black
    col.mulAssign(float(1.0).sub(u.uCutToBlack));

    return vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
  });

  renderPipeline.outputNode = gradedOutput();
  return renderPipeline;
}
