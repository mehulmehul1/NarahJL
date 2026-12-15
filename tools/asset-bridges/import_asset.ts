import fs from 'node:fs';
import path from 'node:path';
import {
  inspectGlbFile,
  inspectSplatFile,
  type GlbInspection,
  type SplatInspection,
} from '../../src/validator/assetInspectors';
import { unwrapGlbUv2 } from '../foil-uv/unwrap';
import { SceneSchema, type EntityRecord } from '../../src/engine/schema/scene.schema';

const ROOT_DIR = process.cwd();
const SAFE_ENTITY_ID_RE = /^[a-z0-9_-]{2,64}$/;
const SPLAT_EXTS = new Set(['.spz', '.ply', '.splat', '.sog']);
const MESH_EXTS = new Set(['.glb', '.gltf']);

export type ExternalAssetSourceKind =
  | 'sand3d'
  | 'image-to-sculpt'
  | '3dgrut'
  | 'supersplat'
  | 'generic';

export interface ImportExternalAssetRequest {
  project?: string;
  inputPath: string;
  entityId: string;
  name?: string;
  sourceKind?: ExternalAssetSourceKind;
  position?: [number, number, number];
  scale?: [number, number, number];
  snapToSurface?: boolean;
  autoUnwrapUv2?: boolean;
}

export interface ImportExternalAssetResult {
  ok: boolean;
  entityId?: string;
  assetKind?: 'mesh' | 'splat3d';
  copiedAssetPath?: string;
  sceneAssetRelPath?: string;
  inspection?: GlbInspection | SplatInspection;
  uv2Unwrapped?: boolean;
  scenePath?: string;
  error?: string;
}

function resolveProjectDir(projectArg: string): string {
  const projectsRoot = path.resolve(ROOT_DIR, 'public/projects');
  let candidate = path.isAbsolute(projectArg)
    ? path.resolve(projectArg)
    : path.resolve(ROOT_DIR, projectArg);
  if (!fs.existsSync(path.join(candidate, 'project.json'))) {
    candidate = path.resolve(projectsRoot, projectArg);
  }
  if (!candidate.startsWith(projectsRoot + path.sep) || !fs.existsSync(path.join(candidate, 'project.json'))) {
    throw new Error(`Project "${projectArg}" not found under public/projects/.`);
  }
  return candidate;
}

/**
 * Unified importer for external 3D authoring pipelines:
 * - Sandflow/sand3d (`dust-research-v1-9b` text/image-to-3D `.glb` or `.spz`)
 * - gokayfem/image-to-sculpt (sculpted `.glb` -> auto-UV2 via `foil`)
 * - 3DGRUT / SuperSplat (`.spz` / `.ply` / `.splat` / `.sog` Gaussian Splats)
 *
 * Enforces Working Rule #2 binary asset Pre-Check -> optional `foil` UV2 unwrap -> confined copy
 * under `public/<assetRoot>/imported/` -> Zod-validated registration in `*.scene.json` with `snapToSurface`.
 */
export async function importExternalAsset(
  req: ImportExternalAssetRequest,
): Promise<ImportExternalAssetResult> {
  if (!SAFE_ENTITY_ID_RE.test(req.entityId)) {
    return {
      ok: false,
      error: 'entityId must be 2–64 lowercase letters, digits, underscores, or hyphens.',
    };
  }

  const resolvedInput = path.isAbsolute(req.inputPath)
    ? path.resolve(req.inputPath)
    : path.resolve(ROOT_DIR, req.inputPath);

  if (!fs.existsSync(resolvedInput) || !fs.statSync(resolvedInput).isFile()) {
    return { ok: false, error: `Input asset file not found: ${req.inputPath}` };
  }

  const ext = path.extname(resolvedInput).toLowerCase();
  const isSplat = SPLAT_EXTS.has(ext);
  const isMesh = MESH_EXTS.has(ext);
  if (!isSplat && !isMesh) {
    return {
      ok: false,
      error: `Unsupported asset extension "${ext}". Supported: .glb, .gltf, .spz, .ply, .splat, .sog.`,
    };
  }

  // 1. Mandatory Working Rule #2 Pre-Check before touching project files
  let inspection: GlbInspection | SplatInspection | undefined;
  let needsUv2 = false;
  if (isSplat) {
    const fmt = ext.slice(1) as 'spz' | 'ply' | 'splat' | 'sog';
    const splatCheck = inspectSplatFile(resolvedInput, fmt);
    inspection = splatCheck;
    if (!splatCheck.valid) {
      return {
        ok: false,
        inspection: splatCheck,
        error: `Splat Pre-Check failed: ${splatCheck.error ?? 'invalid splat file'}`,
      };
    }
  } else if (ext === '.glb') {
    const glbCheck = inspectGlbFile(resolvedInput);
    inspection = glbCheck;
    if (!glbCheck.valid) {
      return {
        ok: false,
        inspection: glbCheck,
        error: `GLB Pre-Check failed: ${glbCheck.error ?? 'invalid glb file'}`,
      };
    }
    needsUv2 = !glbCheck.hasUv1;
  }

  const projectDir = resolveProjectDir(req.project ?? 'public/projects/narah-justice-lady');
  const manifest = JSON.parse(fs.readFileSync(path.join(projectDir, 'project.json'), 'utf8')) as {
    assetRoot?: string;
    entryScene?: string;
  };
  const cleanAssetRoot = (manifest.assetRoot ?? '/jlassets/').replace(/^\/+|\/+$/g, '');
  const assetsRoot = path.resolve(ROOT_DIR, 'public', cleanAssetRoot);
  const importedDir = path.resolve(assetsRoot, 'imported');
  if (!importedDir.startsWith(assetsRoot + path.sep)) {
    return { ok: false, error: 'Path confinement rejected imported assets directory.' };
  }
  fs.mkdirSync(importedDir, { recursive: true });

  const destFile = path.resolve(importedDir, `${req.entityId}${ext}`);
  if (!destFile.startsWith(importedDir + path.sep)) {
    return { ok: false, error: 'Path confinement rejected asset copy target.' };
  }

  let uv2Unwrapped = false;
  if (isMesh && ext === '.glb' && req.autoUnwrapUv2 !== false && needsUv2) {
    await unwrapGlbUv2(resolvedInput, destFile, { resolution: 1024, marginPx: 6, sdLimit: 4.2 });
    uv2Unwrapped = true;
  } else {
    fs.copyFileSync(resolvedInput, destFile);
  }

  const sceneAssetRelPath = `imported/${req.entityId}${ext}`;
  const entryScene = manifest.entryScene ?? 'scenes/main.scene.json';
  const scenePath = path.resolve(projectDir, entryScene);
  if (!scenePath.startsWith(projectDir + path.sep) || !fs.existsSync(scenePath)) {
    return { ok: false, error: `Entry scene "${entryScene}" not found.` };
  }

  const rawScene = JSON.parse(fs.readFileSync(scenePath, 'utf8')) as {
    entities?: EntityRecord[];
    [key: string]: unknown;
  };
  const existingEntities = Array.isArray(rawScene.entities) ? rawScene.entities : [];
  const sourceTag = req.sourceKind ?? 'generic';
  const pos = req.position ?? [0, 0, -4];
  const scl = req.scale ?? [1, 1, 1];

  const newEntity: EntityRecord = isSplat
    ? {
        id: req.entityId,
        name: req.name ?? req.entityId,
        tags: ['imported', sourceTag, 'splat3d'],
        enabled: true,
        components: {
          transform: {
            position: pos,
            rotation: [0, 0, 0],
            scale: scl,
            snapToSurface: req.snapToSurface ?? false,
          },
          splat3d: {
            src: sceneAssetRelPath,
            format: ext.slice(1) as 'spz' | 'ply' | 'splat' | 'sog',
            coordinateSystem: 'y-up',
            opacity: 1.0,
            tint: '#ffffff',
            enableDepthWrite: false,
            maxSplats: 150000,
          },
        },
      }
    : {
        id: req.entityId,
        name: req.name ?? req.entityId,
        tags: ['imported', sourceTag, 'prop'],
        enabled: true,
        components: {
          transform: {
            position: pos,
            rotation: [0, 0, 0],
            scale: scl,
            snapToSurface: req.snapToSurface ?? true,
          },
          mesh: {
            asset: sceneAssetRelPath,
            castShadow: true,
            receiveShadow: true,
            visible: true,
          },
          collider: {
            shape: 'box',
            layer: 'prop',
            size: [1, 1, 1],
            offset: [0, 0.5, 0],
            isTrigger: false,
          },
        },
      };

  const nextEntities = existingEntities.filter((e) => e.id !== req.entityId);
  nextEntities.push(newEntity);

  const parsed = SceneSchema.safeParse({ ...rawScene, entities: nextEntities });
  if (!parsed.success) {
    return {
      ok: false,
      error: `Scene Zod validation failed after registering imported asset: ${parsed.error.issues[0]?.message ?? 'unknown'}`,
    };
  }

  const tmpScene = `${scenePath}.tmp`;
  fs.writeFileSync(tmpScene, JSON.stringify(parsed.data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpScene, scenePath);

  return {
    ok: true,
    entityId: req.entityId,
    assetKind: isSplat ? 'splat3d' : 'mesh',
    copiedAssetPath: path.relative(ROOT_DIR, destFile),
    sceneAssetRelPath,
    inspection,
    uv2Unwrapped,
    scenePath: path.relative(ROOT_DIR, scenePath),
  };
}

// CLI entrypoint:
// npx tsx tools/asset-bridges/import_asset.ts --input ./sculpt.glb --id hero_idol --source image-to-sculpt --project public/projects/narah-justice-lady
const isCli =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith('import_asset.ts');

if (isCli) {
  const args = process.argv.slice(2);
  const getArg = (flag: string, fallback = ''): string => {
    const idx = args.indexOf(flag);
    return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
  };
  const parseVec3 = (raw: string, fallback: [number, number, number]): [number, number, number] => {
    if (!raw) return fallback;
    const parts = raw.split(',').map((s) => Number.parseFloat(s.trim()));
    if (parts.length === 3 && parts.every(Number.isFinite)) {
      return [parts[0], parts[1], parts[2]];
    }
    return fallback;
  };

  importExternalAsset({
    project: getArg('--project', 'public/projects/narah-justice-lady'),
    inputPath: getArg('--input', ''),
    entityId: getArg('--id', ''),
    name: getArg('--name', '') || undefined,
    sourceKind: (getArg('--source', 'generic') as ExternalAssetSourceKind) || 'generic',
    position: parseVec3(getArg('--pos', ''), [0, 0, -4]),
    scale: parseVec3(getArg('--scale', ''), [1, 1, 1]),
    snapToSurface: getArg('--snap', 'true') !== 'false',
    autoUnwrapUv2: getArg('--unwrap-uv2', 'true') !== 'false',
  })
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
      if (!res.ok) process.exit(1);
    })
    .catch((err) => {
      console.error(err instanceof Error ? err.message : String(err));
      process.exit(1);
    });
}
