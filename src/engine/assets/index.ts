import { loadAllAssets, type AssetManifest } from '../../assets';

export {
  ASSET_BASES,
  CUSTOM_MOCAP_KEYS,
  loadAllAssets,
  type AssetManifest,
  type CustomMocapKey,
  type FilmAnimKey,
  type KanaLightMeta,
  type LoadedAnimSource,
  type SlicedPbrSet,
} from '../../assets';

/**
 * Project-agnostic asset manager wrapper caching loaded bundles per `assetRoot`.
 */
export class AssetManager {
  private readonly cache = new Map<string, Promise<AssetManifest>>();

  load(
    assetRoot: string,
    onProgress?: (progress: number, label: string) => void,
    anisotropy = 4,
  ): Promise<AssetManifest> {
    const key = `${assetRoot}::${anisotropy}`;
    const existing = this.cache.get(key);
    if (existing) return existing;
    const promise = loadAllAssets(onProgress, anisotropy, assetRoot);
    this.cache.set(key, promise);
    return promise;
  }

  clear(): void {
    this.cache.clear();
  }
}
