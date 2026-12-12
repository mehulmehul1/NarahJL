import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { normalizeMixamoBoneName } from './timeline';
import { bakeBindPoseRestAttributes } from './retarget';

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
  kana: {
    meta: KanaLightMeta;
  };
  eclipse: {
    orbRgba: THREE.Texture;
    sky360: THREE.Texture;
  };
  charcoal: SlicedPbrSet;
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

function configureTexture(
  tex: THREE.Texture,
  isColor: boolean,
  repeat = false,
  anisotropy = 4,
): THREE.Texture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

async function fetchWithFallback<T>(
  relPath: string,
  loader: (url: string) => Promise<T>,
): Promise<{ data: T; base: string } | null> {
  for (const base of ASSET_BASES) {
    try {
      const data = await loader(`${base}${relPath}`);
      return { data, base };
    } catch {
      // Try next fallback base
    }
  }
  return null;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    img.src = url;
  });
}

function loadTextureUrl(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(url, resolve, undefined, reject);
  });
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

/**
 * Slice a 2x2 single-pass PBR sheet (`character_charcoal_sheet.png`) on an offscreen Canvas:
 * Top-Left = Albedo (sRGB), Top-Right = Normal (Linear),
 * Bottom-Left = Height (Linear), Bottom-Right = Roughness (Linear).
 */
function sliceCharcoalSheet(img: HTMLImageElement, anisotropy: number): SlicedPbrSet {
  const halfW = Math.max(256, Math.min(1024, Math.floor(img.width / 2)));
  const halfH = Math.max(256, Math.min(1024, Math.floor(img.height / 2)));

  const extractQuadrant = (qx: number, qy: number, isColor: boolean): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = halfW;
    canvas.height = halfH;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(
      img,
      qx * (img.width / 2),
      qy * (img.height / 2),
      img.width / 2,
      img.height / 2,
      0,
      0,
      halfW,
      halfH,
    );
    const tex = new THREE.CanvasTexture(canvas);
    return configureTexture(tex, isColor, true, anisotropy) as THREE.CanvasTexture;
  };

  return {
    albedo: extractQuadrant(0, 0, true),
    normal: extractQuadrant(1, 0, false),
    height: extractQuadrant(0, 1, false),
    roughness: extractQuadrant(1, 1, false),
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
 * Load the entire JLassets manifest:
 * - All 4 ANNY skinned GLB characters (including `justice_lady.glb`) with pre-baked bind-pose
 *   `restPosition` & `restNormal` attributes for zero-swim local triplanar shading
 * - All 7 genuine Adobe Mixamo `.fbx` mocap clips (with automatic `.glb` fallback)
 * - Full 4-map concrete, stone, fissure, floor grit, and sliced 2x2 charcoal PBR texture sets
 * - Painting 2 eclipse orb & 360 sky textures (zero flat back-wall backdrop poster!)
 */
export async function loadAllAssets(
  onProgress?: (progress: number, label: string) => void,
  anisotropy = 4,
): Promise<AssetManifest> {
  THREE.Cache.enabled = true;
  const gltfLoader = new GLTFLoader();
  gltfLoader.setCrossOrigin('anonymous');
  const fbxLoader = new FBXLoader();
  fbxLoader.setCrossOrigin('anonymous');

  let loadedCount = 0;
  let fallbackCount = 0;
  let fbxLoaded = 0;
  let primarySource = ASSET_BASES[0] as string;
  const totalTasks = 36;
  let completedTasks = 0;

  const bump = (label: string) => {
    completedTasks++;
    onProgress?.(Math.min(1, completedTasks / totalTasks), label);
  };

  const loadTex = async (
    relPath: string,
    isColor: boolean,
    repeat: boolean,
    fallback: [number, number, number, number],
  ): Promise<THREE.Texture> => {
    const res = await fetchWithFallback(relPath, loadTextureUrl);
    bump(relPath);
    if (res) {
      loadedCount++;
      primarySource = res.base;
      return configureTexture(res.data, isColor, repeat, anisotropy);
    }
    fallbackCount++;
    return makeFallbackTexture(
      fallback[0],
      fallback[1],
      fallback[2],
      fallback[3],
      isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace,
    );
  };

  const loadPropGlb = async (relPath: string, bakeRest = false): Promise<THREE.Group | null> => {
    const res = await fetchWithFallback(relPath, (url) => loadGlbUrl(gltfLoader, url));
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
    // Primary: real Adobe Mixamo motion-captured `.fbx` (retargeted mathematically to ANNY!)
    const fbxRes = await fetchWithFallback(`anims/${name}.fbx`, (url) => loadFbxUrl(fbxLoader, url));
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

    // Fallback: ANNY `.glb` clip
    const glbRes = await fetchWithFallback(`anims/${name}.glb`, (url) => loadGlbUrl(gltfLoader, url));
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
  ] = await Promise.all([
    loadPropGlb('throne_monolith_4x3.glb'),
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
  ]);

  const [
    kanaMetaRes,
    orbRgba,
    sky360,
    charcoalImgRes,
    wallAlbedo,
    wallNormal,
    wallHeight,
    wallRoughness,
    fissureAlbedo,
    fissureNormal,
    fissureHeight,
    throneAlbedo,
    throneNormal,
    throneHeight,
    throneRoughness,
    floorAlbedo,
    floorNormal,
    floorHeight,
    floorRoughness,
  ] = await Promise.all([
    fetchWithFallback('kana/light_meta.json', async (url) => {
      const r = await fetch(url);
      if (!r.ok) throw new Error(String(r.status));
      return (await r.json()) as KanaLightMeta;
    }),
    loadTex('eclipse_orb_rgba.png', true, false, [30, 50, 25, 255]),
    loadTex('eclipse_sky_360.png', true, false, [6, 10, 6, 255]),
    fetchWithFallback('character_charcoal_sheet.png', loadImage),
    loadTex('textures/05_wall_concrete_albedo.png', true, true, [75, 75, 75, 255]),
    loadTex('textures/05_wall_concrete_normal.png', false, true, [128, 128, 255, 255]),
    loadTex('textures/05_wall_concrete_height.png', false, true, [128, 128, 128, 255]),
    loadTex('textures/05_wall_concrete_roughness.png', false, true, [210, 210, 210, 255]),
    loadTex('textures/06_walkway_fissure_albedo.png', true, true, [95, 95, 95, 255]),
    loadTex('textures/06_walkway_fissure_normal.png', false, true, [128, 128, 255, 255]),
    loadTex('textures/06_walkway_fissure_height.png', false, true, [180, 180, 180, 255]),
    loadTex('textures/07_throne_stone_albedo.png', true, true, [80, 80, 80, 255]),
    loadTex('textures/07_throne_stone_normal.png', false, true, [128, 128, 255, 255]),
    loadTex('textures/07_throne_stone_height.png', false, true, [128, 128, 128, 255]),
    loadTex('textures/07_throne_stone_roughness.png', false, true, [200, 200, 200, 255]),
    loadTex('textures/08_floor_grit_albedo.png', true, true, [62, 62, 62, 255]),
    loadTex('textures/08_floor_grit_normal.png', false, true, [128, 128, 255, 255]),
    loadTex('textures/08_floor_grit_height.png', false, true, [128, 128, 128, 255]),
    loadTex('textures/08_floor_grit_roughness.png', false, true, [185, 185, 185, 255]),
  ]);

  let charcoal: SlicedPbrSet;
  if (charcoalImgRes) {
    loadedCount++;
    charcoal = sliceCharcoalSheet(charcoalImgRes.data, anisotropy);
  } else {
    fallbackCount++;
    charcoal = {
      albedo: makeFallbackTexture(32, 32, 32, 255, THREE.SRGBColorSpace),
      normal: makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace),
      height: makeFallbackTexture(128, 128, 128, 255, THREE.NoColorSpace),
      roughness: makeFallbackTexture(215, 215, 215, 255, THREE.NoColorSpace),
    };
  }

  const meta = kanaMetaRes ? kanaMetaRes.data : DEFAULT_KANA_META;
  if (kanaMetaRes) loadedCount++;

  sky360.wrapS = THREE.RepeatWrapping;
  sky360.wrapT = THREE.ClampToEdgeWrapping;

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
    kana: { meta },
    eclipse: { orbRgba, sky360 },
    charcoal,
    pbr: {
      wallConcrete: {
        albedo: wallAlbedo,
        normal: wallNormal,
        height: wallHeight,
        roughness: wallRoughness,
      },
      walkwayFissure: {
        albedo: fissureAlbedo,
        normal: fissureNormal,
        height: fissureHeight,
      },
      throneStone: {
        albedo: throneAlbedo,
        normal: throneNormal,
        height: throneHeight,
        roughness: throneRoughness,
      },
      floorGrit: {
        albedo: floorAlbedo,
        normal: floorNormal,
        height: floorHeight,
        roughness: floorRoughness,
      },
    },
    summary: {
      loaded: loadedCount,
      fallbacks: fallbackCount,
      fbxLoaded,
      source: primarySource,
    },
  };

  console.info(
    `[ASSET MANIFEST] source=${primarySource} | loaded=${loadedCount} | fbxMocap=${fbxLoaded}/7 | fallbacks=${fallbackCount} | ` +
      `props=[throne:${!!throne},pillar:${!!pillar},mask:${!!mask},hammer:${!!hammer},pauldron:${!!pauldron}] | ` +
      `chars=[jl:${!!justiceLady},gaunt:${!!cultistGaunt},sprint:${!!cultistSprinter},weird:${!!cultistWeird}]`,
  );

  onProgress?.(1, 'Ready');
  return manifest;
}
