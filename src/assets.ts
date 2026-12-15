import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { normalizeMixamoBoneName } from './timeline';
import { bakeBindPoseRestAttributes } from './retarget';
import {
  validateNtcManifest,
  type NtcBundle,
  type NtcLoadedMaterial,
  type NtcMaterialKey,
} from './neural/ntcDecoder';
import { loadBakedGiBundle, type BakedGiBundle } from './neural/bakedGi';

declare const __HAS_LOCAL_NTC__: boolean | undefined;
declare const __HAS_LOCAL_BAKED_GI__: boolean | undefined;
declare const __CUSTOM_MOCAP_FILES__: string[] | undefined;

export const ASSET_BASES = [
  '/jlassets/',
  'https://cdn.jsdelivr.net/gh/mehulmehul1/JLassets@main/',
  'https://raw.githubusercontent.com/mehulmehul1/JLassets/main/',
] as const;

export type FilmAnimKey =
  | 'seated_idle'
  | 'stand_up'
  | 'death_collapse'
  | 'crawl'
  | 'creepy_walk'
  | 'sprint'
  | 'hammer_smash';

export type CustomMocapKey =
  | 'crawler_ritual'
  | 'weird_touch_push'
  | 'weird_patti_rip'
  | 'finisher_gesture';

export const CUSTOM_MOCAP_KEYS: readonly CustomMocapKey[] = [
  'crawler_ritual',
  'weird_touch_push',
  'weird_patti_rip',
  'finisher_gesture',
];

export interface LoadedAnimSource {
  sourceType: 'fbx' | 'glb';
  fbxRoot: THREE.Group | null;
  clip: THREE.AnimationClip;
}

export interface KanaLightMeta {
  light_overhead_max_linear: number;
  alignment_shift_px: { dx: number; dy: number };
  nb3_gain_rgb: [number, number, number];
  reinhard_K: number;
  camera_focal_mm: number;
  camera_height_m: number;
  depth_near_m: number;
  depth_far_m: number;
}

export interface SlicedPbrSet {
  albedo: THREE.Texture;
  normal: THREE.Texture;
  height: THREE.Texture;
  roughness: THREE.Texture;
}

export interface AssetManifest {
  props: {
    throne: THREE.Group | null;
    pillar: THREE.Group | null;
    mask: THREE.Group | null;
    hammer: THREE.Group | null;
    pauldron: THREE.Group | null;
  };
  characters: {
    justiceLady: THREE.Group | null;
    cultistGaunt: THREE.Group | null;
    cultistSprinter: THREE.Group | null;
    cultistWeird: THREE.Group | null;
  };
  animSources: Record<FilmAnimKey, LoadedAnimSource | null>;
  customAnimSources: Partial<Record<CustomMocapKey, LoadedAnimSource>>;
  kana: {
    meta: KanaLightMeta;
  };
  charcoal: SlicedPbrSet;
  ntc: NtcBundle | null;
  bakedGi: BakedGiBundle | null;
  pbr: {
    wallConcrete: SlicedPbrSet;
    walkwayFissure: {
      albedo: THREE.Texture;
      normal: THREE.Texture;
      height: THREE.Texture;
    };
    throneStone: SlicedPbrSet;
    floorGrit: SlicedPbrSet;
  };
  summary: {
    loaded: number;
    fallbacks: number;
    fbxLoaded: number;
    neuralMode: boolean;
    ntcLoaded: boolean;
    ntcCompressedKb: number;
    ntcMeanPsnrDb: number;
    bakedGiLoaded: boolean;
    surfacePngs: number;
    source: string;
  };
}

const DEFAULT_KANA_META: KanaLightMeta = {
  light_overhead_max_linear: 0.7897,
  alignment_shift_px: { dx: 0.02, dy: -0.02 },
  nb3_gain_rgb: [0.914, 0.914, 0.914],
  reinhard_K: 0.97,
  camera_focal_mm: 35.0,
  camera_height_m: 1.45,
  depth_near_m: 1.0,
  depth_far_m: 32.0,
};

function makeFallbackTexture(
  r: number,
  g: number,
  b: number,
  a = 255,
  colorSpace: THREE.ColorSpace = THREE.NoColorSpace,
): THREE.DataTexture {
  const data = new Uint8Array([r, g, b, a]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function normalizeAssetRoot(root?: string): string {
  if (!root || !root.trim()) return ASSET_BASES[0];
  const trimmed = root.trim();
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

async function fetchWithFallback<T>(
  relPath: string,
  loader: (url: string) => Promise<T>,
  bases: readonly string[] = ASSET_BASES,
): Promise<{ data: T; base: string } | null> {
  for (const base of bases) {
    try {
      const data = await loader(`${base}${relPath}`);
      return { data, base };
    } catch {
      // Try next fallback base
    }
  }
  return null;
}

function loadGlbUrl(
  gltfLoader: GLTFLoader,
  url: string,
): Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }> {
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => resolve({ scene: gltf.scene as THREE.Group, animations: gltf.animations }),
      undefined,
      reject,
    );
  });
}

function loadFbxUrl(fbxLoader: FBXLoader, url: string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    fbxLoader.load(url, (grp) => resolve(grp as THREE.Group), undefined, reject);
  });
}

function loadTextureUrl(texLoader: THREE.TextureLoader, url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    texLoader.load(url, resolve, undefined, reject);
  });
}

function loadImageUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

/**
 * Slice the 2x2 artist `character_charcoal_sheet.png` into 4 seamless tiled PBR textures:
 * - Top-Left: Albedo (sRGB)
 * - Top-Right: Normal (Linear)
 * - Bottom-Left: Height (Linear)
 * - Bottom-Right: Roughness (Linear)
 */
function sliceCharcoalSheet(img: HTMLImageElement, anisotropy: number): SlicedPbrSet {
  const halfW = Math.max(1, Math.floor(img.naturalWidth / 2));
  const halfH = Math.max(1, Math.floor(img.naturalHeight / 2));

  const sliceQuadrant = (
    qx: number,
    qy: number,
    colorSpace: THREE.ColorSpace,
  ): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = halfW;
    canvas.height = halfH;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, qx * halfW, qy * halfH, halfW, halfH, 0, 0, halfW, halfH);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = colorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = anisotropy;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    albedo: sliceQuadrant(0, 0, THREE.SRGBColorSpace),
    normal: sliceQuadrant(1, 0, THREE.NoColorSpace),
    height: sliceQuadrant(0, 1, THREE.NoColorSpace),
    roughness: sliceQuadrant(1, 1, THREE.NoColorSpace),
  };
}

/** Normalize fallback `.glb` AnimationClip bone names if an `.fbx` is ever missing. */
function normalizeFallbackGlbClip(clip: THREE.AnimationClip, clipName: string): THREE.AnimationClip {
  const tracks: THREE.KeyframeTrack[] = [];
  for (const rawTrack of clip.tracks) {
    const normalizedName = normalizeMixamoBoneName(rawTrack.name);
    if (normalizedName.endsWith('.scale')) continue;
    const cloned = rawTrack.clone();
    cloned.name = normalizedName;
    if (normalizedName === 'm_Hips.position') {
      const vals = cloned.values;
      for (let i = 0; i < vals.length; i += 3) {
        vals[i] = 0;
        vals[i + 2] = 0;
      }
    }
    tracks.push(cloned);
  }
  return new THREE.AnimationClip(clipName, clip.duration, tracks);
}

/**
 * Load the project asset manifest in Hybrid Neural-Guided PBR / NTC Mode:
 * - Skinned GLB characters with pre-baked bind-pose `restPosition` & `restNormal`
 * - Sculpted prop GLBs
 * - Adobe Mixamo `.fbx` mocap clips (with automatic `.glb` fallback)
 * - Trained NTC latent grids (`neural/ntc_weights.json`) or full PBR surface maps
 * - C++17 4-bounce path-traced HDR lightmaps + 3D L1 SH probe volumes (`baked/`)
 */
export async function loadAllAssets(
  onProgress?: (progress: number, label: string) => void,
  anisotropy = 4,
  assetRoot?: string,
): Promise<AssetManifest> {
  THREE.Cache.enabled = true;
  const primaryBase = normalizeAssetRoot(assetRoot);
  const resolvedBases: readonly string[] = Array.from(new Set([primaryBase, ...ASSET_BASES]));

  const gltfLoader = new GLTFLoader();
  gltfLoader.setCrossOrigin('anonymous');
  const fbxLoader = new FBXLoader();
  fbxLoader.setCrossOrigin('anonymous');
  const texLoader = new THREE.TextureLoader();
  texLoader.setCrossOrigin('anonymous');

  let loadedCount = 0;
  let fallbackCount = 0;
  let fbxLoaded = 0;
  let surfacePngsLoaded = 0;
  let primarySource = primaryBase;

  // Probe trained PyTorch NTC bundle (`<assetRoot>/neural/ntc_weights.json` + 10 tiny latent grids ~350 KB).
  // Uses build-time `__HAS_LOCAL_NTC__` (or `?ntc=1`) so unbaked builds never emit console 404 errors!
  const forceProbeNtc =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('ntc') === '1';
  const shouldProbeNtc =
    (typeof __HAS_LOCAL_NTC__ !== 'undefined' && __HAS_LOCAL_NTC__) || forceProbeNtc;

  let ntcBundle: NtcBundle | null = null;
  if (shouldProbeNtc) {
    try {
      const resp = await fetch(`${primaryBase}neural/ntc_weights.json`);
      if (resp.ok) {
        const rawJson: unknown = await resp.json();
        if (validateNtcManifest(rawJson)) {
          const loadLatentTex = async (
            relPath: string,
            wrapU: boolean,
            wrapV: boolean,
          ): Promise<THREE.Texture> => {
            const tex = await loadTextureUrl(texLoader, `${primaryBase}${relPath}`);
            tex.colorSpace = THREE.NoColorSpace;
            tex.flipY = false; // Matches PyTorch top-down latent grid coordinates bit-for-bit
            tex.wrapS = wrapU ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
            tex.wrapT = wrapV ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
            tex.generateMipmaps = false; // Never box-filter neural latent channels!
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.needsUpdate = true;
            loadedCount++;
            return tex;
          };

          const keys: NtcMaterialKey[] = [
            'wallConcrete',
            'walkwayFissure',
            'throneStone',
            'floorGrit',
            'charcoal',
          ];
          const entries = await Promise.all(
            keys.map(async (key): Promise<[NtcMaterialKey, NtcLoadedMaterial]> => {
              const w = rawJson.materials[key];
              const [hiTex, loTex] = await Promise.all([
                loadLatentTex(w.hiFile, w.wrapU, w.wrapV),
                loadLatentTex(w.loFile, w.wrapU, w.wrapV),
              ]);
              return [key, { key, hiTex, loTex, weights: w }];
            }),
          );
          const materials = Object.fromEntries(entries) as Record<NtcMaterialKey, NtcLoadedMaterial>;
          loadedCount++; // ntc_weights.json
          ntcBundle = {
            manifest: rawJson,
            materials,
            totalCompressedKb: Math.round((rawJson.totalCompressedBytes / 1024) * 10) / 10,
          };
        }
      }
    } catch {
      // Gracefully fall back to Hybrid Neural-Guided PBR
      ntcBundle = null;
    }
  }

  // Load C++17 4-bounce path-traced HDR lightmaps + 3D L1 SH probe volumes when present on disk
  const shouldProbeBakedGi =
    typeof __HAS_LOCAL_BAKED_GI__ !== 'undefined' && __HAS_LOCAL_BAKED_GI__;
  let bakedGiBundle: BakedGiBundle | null = null;
  if (shouldProbeBakedGi) {
    bakedGiBundle = await loadBakedGiBundle(`${primaryBase}baked`);
    if (bakedGiBundle) {
      loadedCount += 5; // meta + 2 HDR lightmaps + 2 L1 SH probe volumes
    }
  }

  const totalTasks = ntcBundle ? 17 : 33;
  let completedTasks = 0;

  const bump = (label: string) => {
    completedTasks++;
    onProgress?.(Math.min(1, completedTasks / totalTasks), label);
  };

  const loadPropGlb = async (relPath: string, bakeRest = false): Promise<THREE.Group | null> => {
    const res = await fetchWithFallback(relPath, (url) => loadGlbUrl(gltfLoader, url), resolvedBases);
    bump(relPath);
    if (res) {
      loadedCount++;
      primarySource = res.base;
      if (bakeRest) {
        bakeBindPoseRestAttributes(res.data.scene);
      }
      return res.data.scene;
    }
    fallbackCount++;
    return null;
  };

  const loadAnimSource = async (name: FilmAnimKey): Promise<LoadedAnimSource | null> => {
    const fbxRes = await fetchWithFallback(`anims/${name}.fbx`, (url) => loadFbxUrl(fbxLoader, url), resolvedBases);
    if (fbxRes && fbxRes.data.animations && fbxRes.data.animations.length > 0) {
      bump(`anims/${name}.fbx`);
      loadedCount++;
      fbxLoaded++;
      primarySource = fbxRes.base;
      return {
        sourceType: 'fbx',
        fbxRoot: fbxRes.data,
        clip: fbxRes.data.animations[0],
      };
    }

    const glbRes = await fetchWithFallback(`anims/${name}.glb`, (url) => loadGlbUrl(gltfLoader, url), resolvedBases);
    bump(`anims/${name}.glb`);
    if (glbRes && glbRes.data.animations && glbRes.data.animations.length > 0) {
      loadedCount++;
      return {
        sourceType: 'glb',
        fbxRoot: null,
        clip: normalizeFallbackGlbClip(glbRes.data.animations[0], name),
      };
    }
    fallbackCount++;
    return null;
  };

  const loadPbrMap = async (
    relPath: string,
    colorSpace: THREE.ColorSpace,
    wrapS: THREE.Wrapping = THREE.RepeatWrapping,
    wrapT: THREE.Wrapping = THREE.RepeatWrapping,
    fallbackRgba: [number, number, number, number] = [128, 128, 128, 255],
  ): Promise<THREE.Texture> => {
    const res = await fetchWithFallback(relPath, (url) => loadTextureUrl(texLoader, url), resolvedBases);
    bump(relPath);
    if (res) {
      loadedCount++;
      surfacePngsLoaded++;
      primarySource = res.base;
      const tex = res.data;
      tex.colorSpace = colorSpace;
      tex.wrapS = wrapS;
      tex.wrapT = wrapT;
      tex.anisotropy = anisotropy;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      return tex;
    }
    fallbackCount++;
    return makeFallbackTexture(
      fallbackRgba[0],
      fallbackRgba[1],
      fallbackRgba[2],
      fallbackRgba[3],
      colorSpace,
    );
  };

  const loadCharcoalPbr = async (): Promise<SlicedPbrSet> => {
    const res = await fetchWithFallback('character_charcoal_sheet.png', loadImageUrl, resolvedBases);
    bump('character_charcoal_sheet.png');
    if (res) {
      loadedCount++;
      surfacePngsLoaded++;
      primarySource = res.base;
      return sliceCharcoalSheet(res.data, anisotropy);
    }
    fallbackCount++;
    return {
      albedo: makeFallbackTexture(56, 56, 60, 255, THREE.SRGBColorSpace),
      normal: makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace),
      height: makeFallbackTexture(128, 128, 128, 255, THREE.NoColorSpace),
      roughness: makeFallbackTexture(210, 210, 210, 255, THREE.NoColorSpace),
    };
  };

  const makeNeutralPbrSet = (albHex: [number, number, number]): SlicedPbrSet => ({
    albedo: makeFallbackTexture(albHex[0], albHex[1], albHex[2], 255, THREE.SRGBColorSpace),
    normal: makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace),
    height: makeFallbackTexture(128, 128, 128, 255, THREE.NoColorSpace),
    roughness: makeFallbackTexture(210, 210, 210, 255, THREE.NoColorSpace),
  });

  const [
    throne,
    pillar,
    mask,
    hammer,
    pauldron,
    justiceLady,
    cultistGaunt,
    cultistSprinter,
    cultistWeird,
    animSeated,
    animStandUp,
    animDeath,
    animCrawl,
    animWalk,
    animSprint,
    animHammer,
    kanaMetaRes,
  ] = await Promise.all([
    loadPropGlb('baked/throne_monolith_uv2.glb').then((g) => g ?? loadPropGlb('throne_monolith_4x3.glb')),
    loadPropGlb('brutalist_pillar_4x3.glb'),
    loadPropGlb('cultist_mask_4x3.glb'),
    loadPropGlb('cult_hammer_4x3.glb'),
    loadPropGlb('cult_pauldron_4x3.glb'),
    loadPropGlb('models/justice_lady.glb', true),
    loadPropGlb('models/cultist_gaunt.glb', true),
    loadPropGlb('models/cultist_sprinter.glb', true),
    loadPropGlb('models/cultist_weird.glb', true),
    loadAnimSource('seated_idle'),
    loadAnimSource('stand_up'),
    loadAnimSource('death_collapse'),
    loadAnimSource('crawl'),
    loadAnimSource('creepy_walk'),
    loadAnimSource('sprint'),
    loadAnimSource('hammer_smash'),
    fetchWithFallback(
      'kana/light_meta.json',
      async (url) => {
        const r = await fetch(url);
        if (!r.ok) throw new Error(String(r.status));
        return (await r.json()) as KanaLightMeta;
      },
      resolvedBases,
    ).then((res) => {
      bump('kana/light_meta.json');
      return res;
    }),
  ]);

  // Optional Drop-In Custom Mocap Slots (`crawler_ritual`, `weird_touch_push`, `weird_patti_rip`, `finisher_gesture`):
  // Only fetches clips detected on disk via Vite's `__CUSTOM_MOCAP_FILES__` — ZERO console 404 warnings when absent!
  const customAnimSources: Partial<Record<CustomMocapKey, LoadedAnimSource>> = {};
  const availableCustomKeys = (
    typeof __CUSTOM_MOCAP_FILES__ !== 'undefined' && Array.isArray(__CUSTOM_MOCAP_FILES__)
      ? __CUSTOM_MOCAP_FILES__
      : []
  ).filter((k): k is CustomMocapKey => (CUSTOM_MOCAP_KEYS as readonly string[]).includes(k));

  if (availableCustomKeys.length > 0) {
    await Promise.all(
      availableCustomKeys.map(async (customKey) => {
        try {
          const fbxRoot = await loadFbxUrl(fbxLoader, `${primaryBase}anims/${customKey}.fbx`);
          if (fbxRoot.animations && fbxRoot.animations.length > 0) {
            customAnimSources[customKey] = {
              sourceType: 'fbx',
              fbxRoot,
              clip: fbxRoot.animations[0],
            };
            loadedCount++;
            fbxLoaded++;
          }
        } catch {
          // Silently ignore optional custom clip errors
        }
      }),
    );
  }

  // When trained NTC latent grids (~350 KB total) are present, skip heavy 4K artist PNG loads!
  let wallConcreteSet: SlicedPbrSet;
  let walkwayFissureSet: { albedo: THREE.Texture; normal: THREE.Texture; height: THREE.Texture };
  let throneStoneSet: SlicedPbrSet;
  let floorGritSet: SlicedPbrSet;
  let charcoalSet: SlicedPbrSet;

  if (ntcBundle) {
    wallConcreteSet = makeNeutralPbrSet([130, 134, 140]);
    const wf = makeNeutralPbrSet([112, 115, 118]);
    walkwayFissureSet = { albedo: wf.albedo, normal: wf.normal, height: wf.height };
    throneStoneSet = makeNeutralPbrSet([104, 106, 110]);
    floorGritSet = makeNeutralPbrSet([96, 98, 102]);
    charcoalSet = makeNeutralPbrSet([54, 54, 58]);
  } else {
    const [
      wallAlb,
      wallNorm,
      wallH,
      wallRough,
      walkAlb,
      walkNorm,
      walkH,
      throneAlb,
      throneNorm,
      throneH,
      throneRough,
      floorAlb,
      floorNorm,
      floorH,
      floorRough,
      charcoalLoaded,
    ] = await Promise.all([
      // 05_wall_concrete_*
      loadPbrMap('textures/05_wall_concrete_albedo.png', THREE.SRGBColorSpace),
      loadPbrMap('textures/05_wall_concrete_normal.png', THREE.NoColorSpace, THREE.RepeatWrapping, THREE.RepeatWrapping, [128, 128, 255, 255]),
      loadPbrMap('textures/05_wall_concrete_height.png', THREE.NoColorSpace),
      loadPbrMap('textures/05_wall_concrete_roughness.png', THREE.NoColorSpace, THREE.RepeatWrapping, THREE.RepeatWrapping, [216, 216, 216, 255]),
      // 06_walkway_fissure_*
      loadPbrMap('textures/06_walkway_fissure_albedo.png', THREE.SRGBColorSpace, THREE.ClampToEdgeWrapping, THREE.RepeatWrapping),
      loadPbrMap('textures/06_walkway_fissure_normal.png', THREE.NoColorSpace, THREE.ClampToEdgeWrapping, THREE.RepeatWrapping, [128, 128, 255, 255]),
      loadPbrMap('textures/06_walkway_fissure_height.png', THREE.NoColorSpace, THREE.ClampToEdgeWrapping, THREE.RepeatWrapping),
      // 07_throne_stone_*
      loadPbrMap('textures/07_throne_stone_albedo.png', THREE.SRGBColorSpace),
      loadPbrMap('textures/07_throne_stone_normal.png', THREE.NoColorSpace, THREE.RepeatWrapping, THREE.RepeatWrapping, [128, 128, 255, 255]),
      loadPbrMap('textures/07_throne_stone_height.png', THREE.NoColorSpace),
      loadPbrMap('textures/07_throne_stone_roughness.png', THREE.NoColorSpace, THREE.RepeatWrapping, THREE.RepeatWrapping, [208, 208, 208, 255]),
      // 08_floor_grit_*
      loadPbrMap('textures/08_floor_grit_albedo.png', THREE.SRGBColorSpace),
      loadPbrMap('textures/08_floor_grit_normal.png', THREE.NoColorSpace, THREE.RepeatWrapping, THREE.RepeatWrapping, [128, 128, 255, 255]),
      loadPbrMap('textures/08_floor_grit_height.png', THREE.NoColorSpace),
      loadPbrMap('textures/08_floor_grit_roughness.png', THREE.NoColorSpace, THREE.RepeatWrapping, THREE.RepeatWrapping, [202, 202, 202, 255]),
      // character_charcoal_sheet.png (2x2 sliced)
      loadCharcoalPbr(),
    ]);
    wallConcreteSet = { albedo: wallAlb, normal: wallNorm, height: wallH, roughness: wallRough };
    walkwayFissureSet = { albedo: walkAlb, normal: walkNorm, height: walkH };
    throneStoneSet = { albedo: throneAlb, normal: throneNorm, height: throneH, roughness: throneRough };
    floorGritSet = { albedo: floorAlb, normal: floorNorm, height: floorH, roughness: floorRough };
    charcoalSet = charcoalLoaded;
  }

  const meta = kanaMetaRes ? kanaMetaRes.data : DEFAULT_KANA_META;
  if (kanaMetaRes) loadedCount++;

  const manifest: AssetManifest = {
    props: { throne, pillar, mask, hammer, pauldron },
    characters: { justiceLady, cultistGaunt, cultistSprinter, cultistWeird },
    animSources: {
      seated_idle: animSeated,
      stand_up: animStandUp,
      death_collapse: animDeath,
      crawl: animCrawl,
      creepy_walk: animWalk,
      sprint: animSprint,
      hammer_smash: animHammer,
    },
    customAnimSources,
    kana: { meta },
    charcoal: charcoalSet,
    ntc: ntcBundle,
    bakedGi: bakedGiBundle,
    pbr: {
      wallConcrete: wallConcreteSet,
      walkwayFissure: walkwayFissureSet,
      throneStone: throneStoneSet,
      floorGrit: floorGritSet,
    },
    summary: {
      loaded: loadedCount,
      fallbacks: fallbackCount,
      fbxLoaded,
      neuralMode: true,
      ntcLoaded: ntcBundle !== null,
      ntcCompressedKb: ntcBundle?.totalCompressedKb ?? 0,
      ntcMeanPsnrDb: ntcBundle?.manifest.meanPsnrDb ?? 0,
      bakedGiLoaded: bakedGiBundle !== null,
      surfacePngs: surfacePngsLoaded,
      source: primarySource,
    },
  };

  console.info(
    `[ASSET MANIFEST] mode=${ntcBundle ? 'ntc-neural-pbr' : 'hybrid-neural-pbr'} | ` +
      `ntc=${ntcBundle ? `loaded(${ntcBundle.totalCompressedKb}KB,PSNR=${ntcBundle.manifest.meanPsnrDb}dB)` : 'fallback-hybrid'} | ` +
      `bakedGI=${bakedGiBundle ? `active(${bakedGiBundle.meta.lmRes}px,${bakedGiBundle.meta.bounces}b,${bakedGiBundle.meta.probeDims.join('x')})` : 'off'} | ` +
      `rc3dGI=active | eclipse=live-neural-3d | fluid=active | pixelNet=active | ` +
      `source=${primarySource} | loaded=${loadedCount} | surfacePNGs=${surfacePngsLoaded} | fbxMocap=${fbxLoaded}/7 | fallbacks=${fallbackCount} | ` +
      `props=[throne:${!!throne},pillar:${!!pillar},mask:${!!mask},hammer:${!!hammer},pauldron:${!!pauldron}] | ` +
      `chars=[jl:${!!justiceLady},gaunt:${!!cultistGaunt},sprint:${!!cultistSprinter},weird:${!!cultistWeird}]`,
  );

  onProgress?.(
    1,
    bakedGiBundle
      ? '4-Bounce Path-Traced GI + NTC + 3D RC-GI Ready'
      : ntcBundle
        ? 'NTC Neural Compression + 3D RC-GI Ready'
        : 'Hybrid Neural PBR + 3D RC-GI Ready',
  );
  return manifest;
}
