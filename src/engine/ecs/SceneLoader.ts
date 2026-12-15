import {
  validatePrefab,
  validateProject,
  validateScene,
  validateTimeline,
  type ComponentMap,
  type EntityRecord,
  type PrefabDocument,
  type ProjectConfig,
  type SceneDocument,
  type TimelineDocument,
} from '../schema';
import { World } from './World';

export interface LoadedProjectBundle {
  readonly projectDirUrl: string;
  readonly project: ProjectConfig;
  readonly scene: SceneDocument;
  readonly timeline: TimelineDocument | null;
  readonly prefabs: Record<string, PrefabDocument>;
}

/**
 * Pure helper: merge a prefab's default tags & components underneath a scene entity's overrides.
 * Returns the resolved root entity plus any instantiated child entities declared on the prefab.
 */
export function resolveEntityWithPrefab(
  entity: EntityRecord,
  prefab?: PrefabDocument,
): EntityRecord[] {
  if (!prefab) {
    return [structuredClone(entity)];
  }

  const mergedTags = Array.from(new Set([...prefab.tags, ...entity.tags]));
  const mergedComponents: Record<string, unknown> = structuredClone(prefab.components);
  for (const [key, overrideVal] of Object.entries(entity.components)) {
    if (overrideVal === undefined) continue;
    const baseVal = mergedComponents[key];
    if (
      baseVal &&
      typeof baseVal === 'object' &&
      !Array.isArray(baseVal) &&
      typeof overrideVal === 'object' &&
      !Array.isArray(overrideVal)
    ) {
      mergedComponents[key] = {
        ...(baseVal as Record<string, unknown>),
        ...(overrideVal as Record<string, unknown>),
      };
    } else {
      mergedComponents[key] = structuredClone(overrideVal);
    }
  }

  const resolvedRoot: EntityRecord = {
    ...structuredClone(entity),
    tags: mergedTags,
    components: mergedComponents as ComponentMap,
  };

  const results: EntityRecord[] = [resolvedRoot];
  for (const child of prefab.children) {
    results.push({
      id: `${entity.id}_${child.suffix}`,
      name: `${entity.name} · ${child.name}`,
      tags: Array.from(new Set([...mergedTags, ...child.tags])),
      enabled: entity.enabled,
      parent: entity.id,
      components: structuredClone(child.components),
    });
  }
  return results;
}

/**
 * Hydrate an ECS `World` deterministically from a validated `SceneDocument` and prefab map.
 */
export function hydrateWorldFromScene(
  world: World,
  scene: SceneDocument,
  prefabs: Record<string, PrefabDocument> = {},
): World {
  world.configureMetadata(scene);
  for (const rawEntity of scene.entities) {
    const prefab = rawEntity.prefab ? prefabs[rawEntity.prefab] : undefined;
    const resolvedList = resolveEntityWithPrefab(rawEntity, prefab);
    for (const ent of resolvedList) {
      world.upsertEntity(ent);
    }
  }
  return world;
}

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`SceneLoader: failed to fetch "${url}" (${res.status} ${res.statusText})`);
  }
  return res.json();
}

/**
 * Parse `?project=<id>` from URL search string, defaulting cleanly to `narah-justice-lady`.
 */
export function parseProjectIdFromSearch(search: string, fallback = 'narah-justice-lady'): string {
  const params = new URLSearchParams(search);
  const raw = (params.get('project') ?? '').trim().toLowerCase();
  if (/^[a-z0-9-]+$/.test(raw)) {
    return raw;
  }
  return fallback;
}

/**
 * Fetch and strictly Zod-validate `project.json`, `entryScene`, all referenced `*.prefab.json`
 * files, and optional `entryTimeline` from `/projects/<projectId>/`.
 */
export async function loadProjectBundle(projectId = 'narah-justice-lady'): Promise<LoadedProjectBundle> {
  const projectDirUrl = `/projects/${projectId}/`;
  const projectRaw = await fetchJson(`${projectDirUrl}project.json`);
  const project = validateProject(projectRaw);

  const sceneRaw = await fetchJson(`${projectDirUrl}${project.entryScene}`);
  const scene = validateScene(sceneRaw);

  // Deduplicate and load all referenced prefab templates in parallel
  const prefabPaths = Array.from(
    new Set(scene.entities.map((e) => e.prefab).filter((p): p is string => Boolean(p))),
  );
  const prefabs: Record<string, PrefabDocument> = {};
  await Promise.all(
    prefabPaths.map(async (relPath) => {
      const raw = await fetchJson(`${projectDirUrl}${relPath}`);
      prefabs[relPath] = validatePrefab(raw);
    }),
  );

  let timeline: TimelineDocument | null = null;
  if (project.entryTimeline) {
    const tlRaw = await fetchJson(`${projectDirUrl}${project.entryTimeline}`);
    timeline = validateTimeline(tlRaw);
  }

  return {
    projectDirUrl,
    project,
    scene,
    timeline,
    prefabs,
  };
}
