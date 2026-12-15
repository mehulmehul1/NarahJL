import type * as THREE from 'three/webgpu';
import {
  EntitySchema,
  type ComponentKey,
  type ComponentMap,
  type CorridorBounds,
  type EntityRecord,
  type EnvironmentConfig,
  type GiConfig,
  type SceneDocument,
} from '../schema/scene.schema';
import { ComponentRegistry, defaultComponentRegistry } from './ComponentRegistry';
import { EventBus } from './EventBus';

/**
 * Deterministic frame pipeline phases executed in exact order by `World.tick()`.
 * Timeline -> Rig/Animation/Crowd/Face -> NeDO Cloth/SoftBody -> Handwired Fluid
 * -> Baked GI + RC-GI -> WebGPU HDR PostPipeline -> Spatial Audio.
 */
export type SystemPhase =
  | 'timeline'
  | 'animation'
  | 'cloth'
  | 'fluid'
  | 'gi'
  | 'render'
  | 'audio';

const PHASE_ORDER: readonly SystemPhase[] = [
  'timeline',
  'animation',
  'cloth',
  'fluid',
  'gi',
  'render',
  'audio',
];

export interface WorldTickContext {
  time: number;
  dt: number;
  playing: boolean;
}

export interface WorldSystem {
  readonly id: string;
  readonly phase: SystemPhase;
  update: (world: World, ctx: WorldTickContext) => void;
  dispose?: () => void;
}

export interface SceneSnapshot {
  schemaVersion: 1;
  id: string;
  name: string;
  corridorBounds?: CorridorBounds;
  environment: EnvironmentConfig;
  gi: GiConfig;
  entityCount: number;
  entities: EntityRecord[];
}

/**
 * Project-agnostic Entity-Component World store with typed queries, live Three.js
 * Object3D bindings, deterministic system execution, and JSON snapshot export.
 */
export class World {
  readonly registry: ComponentRegistry;
  readonly eventBus: EventBus;

  sceneId = 'untitled_scene';
  sceneName = 'Untitled Scene';
  corridorBounds: CorridorBounds | undefined;
  environment: EnvironmentConfig = {
    background: '#060709',
    fogColor: '#0d0f12',
    fogNear: 7.5,
    fogFar: 56.0,
    ambientCap: 0.18,
    pmremIntensity: 0.52,
  };
  gi: GiConfig = {
    bakedChannels: ['lm_tube', 'lm_clerestory'],
    probeBoundsMin: [-6.5, 0.0, -34.0],
    probeBoundsMax: [6.5, 16.0, 34.0],
    rc3dEnabled: true,
    rc3dBoundsMin: [-12.0, 0.0, -36.0],
    rc3dBoundsMax: [12.0, 16.0, 36.0],
    rc3dBounceGain: 0.42,
  };

  private readonly entities = new Map<string, EntityRecord>();
  private readonly objectBindings = new Map<string, THREE.Object3D>();
  private readonly systems: WorldSystem[] = [];

  constructor(
    registry: ComponentRegistry = defaultComponentRegistry,
    eventBus: EventBus = new EventBus(),
  ) {
    this.registry = registry;
    this.eventBus = eventBus;
  }

  configureMetadata(scene: Pick<SceneDocument, 'id' | 'name' | 'corridorBounds' | 'environment' | 'gi'>): void {
    this.sceneId = scene.id;
    this.sceneName = scene.name;
    this.corridorBounds = scene.corridorBounds ? { ...scene.corridorBounds } : undefined;
    this.environment = { ...scene.environment };
    this.gi = {
      ...scene.gi,
      bakedChannels: [...scene.gi.bakedChannels],
      probeBoundsMin: [...scene.gi.probeBoundsMin] as [number, number, number],
      probeBoundsMax: [...scene.gi.probeBoundsMax] as [number, number, number],
      rc3dBoundsMin: [...scene.gi.rc3dBoundsMin] as [number, number, number],
      rc3dBoundsMax: [...scene.gi.rc3dBoundsMax] as [number, number, number],
    };
  }

  upsertEntity(raw: EntityRecord): EntityRecord {
    const validated = EntitySchema.parse(raw);
    const cloned = structuredClone(validated);
    this.entities.set(cloned.id, cloned);
    this.syncBoundObject(cloned.id);
    this.eventBus.emit('entityMutated', { entityId: cloned.id, action: 'upsert' });
    return cloned;
  }

  removeEntity(id: string): boolean {
    const existed = this.entities.delete(id);
    this.objectBindings.delete(id);
    if (existed) {
      this.eventBus.emit('entityMutated', { entityId: id, action: 'remove' });
    }
    return existed;
  }

  getEntity(id: string): EntityRecord | undefined {
    return this.entities.get(id);
  }

  listEntities(): EntityRecord[] {
    return Array.from(this.entities.values());
  }

  findByTag(tag: string): EntityRecord[] {
    const out: EntityRecord[] = [];
    for (const ent of this.entities.values()) {
      if (ent.tags.includes(tag)) out.push(ent);
    }
    return out;
  }

  queryByComponent<K extends ComponentKey>(key: K): EntityRecord[] {
    const out: EntityRecord[] = [];
    for (const ent of this.entities.values()) {
      if (ent.components[key] !== undefined) out.push(ent);
    }
    return out;
  }

  patchComponent<K extends ComponentKey>(
    entityId: string,
    key: K,
    patch: Partial<NonNullable<ComponentMap[K]>>,
  ): NonNullable<ComponentMap[K]> {
    const ent = this.entities.get(entityId);
    if (!ent) {
      throw new Error(`World.patchComponent: entity "${entityId}" not found.`);
    }
    const existing = ent.components[key] ?? this.registry.createDefault(key);
    const merged = { ...(existing as Record<string, unknown>), ...(patch as Record<string, unknown>) };
    const validated = this.registry.validateComponent(key, merged);
    ent.components[key] = validated;
    this.syncBoundObject(entityId);
    this.eventBus.emit('entityMutated', {
      entityId,
      action: 'patch',
      componentKey: String(key),
    });
    return validated;
  }

  bindObject3D(entityId: string, obj: THREE.Object3D, syncNow = false): void {
    this.objectBindings.set(entityId, obj);
    obj.userData.entityId = entityId;
    if (syncNow) {
      this.syncBoundObject(entityId);
    }
  }

  getObject3D(entityId: string): THREE.Object3D | undefined {
    return this.objectBindings.get(entityId);
  }

  private syncBoundObject(entityId: string): void {
    const ent = this.entities.get(entityId);
    const obj = this.objectBindings.get(entityId);
    if (!ent || !obj) return;
    obj.visible = ent.enabled && (ent.components.mesh?.visible ?? true);
    const tr = ent.components.transform;
    if (tr) {
      obj.position.set(tr.position[0], tr.position[1], tr.position[2]);
      obj.rotation.set(tr.rotation[0], tr.rotation[1], tr.rotation[2]);
      obj.scale.set(tr.scale[0], tr.scale[1], tr.scale[2]);
    }
  }

  registerSystem(system: WorldSystem): void {
    const idx = this.systems.findIndex((s) => s.id === system.id);
    if (idx >= 0) {
      this.systems[idx] = system;
    } else {
      this.systems.push(system);
    }
    this.systems.sort((a, b) => PHASE_ORDER.indexOf(a.phase) - PHASE_ORDER.indexOf(b.phase));
  }

  tick(ctx: WorldTickContext): void {
    for (let i = 0; i < this.systems.length; i++) {
      this.systems[i].update(this, ctx);
    }
  }

  getSceneSnapshot(): SceneSnapshot {
    return {
      schemaVersion: 1,
      id: this.sceneId,
      name: this.sceneName,
      corridorBounds: this.corridorBounds ? { ...this.corridorBounds } : undefined,
      environment: { ...this.environment },
      gi: {
        ...this.gi,
        bakedChannels: [...this.gi.bakedChannels],
        probeBoundsMin: [...this.gi.probeBoundsMin] as [number, number, number],
        probeBoundsMax: [...this.gi.probeBoundsMax] as [number, number, number],
        rc3dBoundsMin: [...this.gi.rc3dBoundsMin] as [number, number, number],
        rc3dBoundsMax: [...this.gi.rc3dBoundsMax] as [number, number, number],
      },
      entityCount: this.entities.size,
      entities: this.listEntities().map((e) => structuredClone(e)),
    };
  }

  dispose(): void {
    for (const sys of this.systems) {
      sys.dispose?.();
    }
    this.systems.length = 0;
    this.objectBindings.clear();
    this.entities.clear();
    this.eventBus.clear();
  }
}
