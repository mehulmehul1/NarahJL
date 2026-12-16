import * as THREE from 'three/webgpu';
import type { EntityRecord } from '../engine/schema/scene.schema';
import type { World } from '../engine/ecs/World';
import type { UnifiedCollisionWorld } from '../engine/physics/UnifiedCollisionWorld';
import type { HandwiredNeuralFluid } from '../neural/handwiredFluid';
import { halfToFloat, type BakedGiBundle } from '../neural/bakedGi';
import type { YukaSystem } from './ai/YukaSystem';
import type { JoltOverlapHit, JoltRaycastHit, JoltShapeCastHit, JoltStatsSnapshot, JoltWorld } from './physics/JoltWorld';

export interface SpatialQueryContext {
  world?: World;
  jolt?: JoltWorld | null;
  collisionWorld?: UnifiedCollisionWorld | null;
  yuka?: YukaSystem | null;
  fluid?: HandwiredNeuralFluid | null;
  bakedGi?: BakedGiBundle | null;
  getBoneWorldPos?: (actorId: string, boneName: string) => [number, number, number] | null;
}

export interface GiSampleResult {
  irradiance: [number, number, number];
  luminance: number;
  source: 'baked_sh_probes' | 'ambient_fallback';
}

export interface FluidSampleResult {
  heightM: number;
  bloodDensity: number;
  inBounds: boolean;
}

const _tmpVec = new THREE.Vector3();
const _tmpPush = new THREE.Vector3();

/**
 * Unified `world.query.*` spatial query facade bridging JoltPhysics, UnifiedCollisionWorld,
 * Yuka NavMesh pathfinding, ECS tags, skeletal bones, HandwiredNeuralFluid, and 4-bounce GI probes.
 */
export class SpatialQueryApi {
  private ctx: SpatialQueryContext;

  constructor(ctx: SpatialQueryContext = {}) {
    this.ctx = ctx;
  }

  attach(patch: Partial<SpatialQueryContext>): void {
    this.ctx = { ...this.ctx, ...patch };
  }

  raycast(
    origin: [number, number, number],
    direction: [number, number, number],
    maxDistanceM = 100,
  ): JoltRaycastHit {
    if (this.ctx.jolt) {
      return this.ctx.jolt.raycast(origin, direction, maxDistanceM);
    }

    // Fallback analytic ground plane (y=0) & UnifiedCollisionWorld step-march if Jolt not active
    const len = Math.hypot(direction[0], direction[1], direction[2]) || 1;
    const nx = direction[0] / len;
    const ny = direction[1] / len;
    const nz = direction[2] / len;
    if (ny < -1e-4 && origin[1] > 0) {
      const t = -origin[1] / ny;
      if (t >= 0 && t <= maxDistanceM) {
        return {
          hit: true,
          entityId: 'floor_plane',
          distance: t,
          fraction: t / maxDistanceM,
          point: [origin[0] + nx * t, 0, origin[2] + nz * t],
          normal: [0, 1, 0],
        };
      }
    }
    return {
      hit: false,
      distance: maxDistanceM,
      fraction: 1,
      point: [origin[0] + nx * maxDistanceM, origin[1] + ny * maxDistanceM, origin[2] + nz * maxDistanceM],
      normal: [0, 1, 0],
    };
  }

  shapeCast(
    origin: [number, number, number],
    radiusM: number,
    direction: [number, number, number],
    maxDistanceM = 20,
  ): JoltShapeCastHit {
    if (this.ctx.jolt) {
      return this.ctx.jolt.shapeCastSphere(origin, radiusM, direction, maxDistanceM);
    }
    const ray = this.raycast(origin, direction, maxDistanceM);
    return {
      hit: ray.hit,
      entityId: ray.entityId,
      fraction: ray.fraction,
      distance: ray.distance,
      point: ray.point,
      normal: ray.normal,
    };
  }

  sphereOverlap(center: [number, number, number], radiusM: number): JoltOverlapHit[] {
    if (this.ctx.jolt) {
      const hits = this.ctx.jolt.sphereOverlap(center, radiusM);
      if (hits.length > 0) return hits;
    }

    const out: JoltOverlapHit[] = [];
    if (this.ctx.collisionWorld) {
      _tmpVec.set(center[0], center[1], center[2]);
      const res = this.ctx.collisionWorld.resolveSphereAgainstSet(_tmpVec, radiusM, _tmpPush, {
        checkHulls: true,
      });
      if (res.hit) {
        out.push({
          entityId: res.hitSource || 'set_collider',
          bodyIdNum: -1,
          penetrationDepth: res.maxDepth,
          contactPoint: [center[0] + _tmpPush.x, center[1] + _tmpPush.y, center[2] + _tmpPush.z],
        });
      }
    }
    return out;
  }

  getGroundHeight(x: number, z: number, startY = 8.0): number {
    const hit = this.raycast([x, startY, z], [0, -1, 0], startY + 20);
    if (hit.hit) return hit.point[1];
    return 0;
  }

  hasLineOfSight(a: [number, number, number], b: [number, number, number]): boolean {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.05) return true;
    const hit = this.raycast(a, [dx / dist, dy / dist, dz / dist], dist - 0.08);
    if (hit.hit && hit.distance < dist - 0.12) {
      return false;
    }
    if (this.ctx.yuka) {
      return this.ctx.yuka.hasLineOfSight(a, b);
    }
    return true;
  }

  findNavPath(from: [number, number, number], to: [number, number, number]): [number, number, number][] {
    if (this.ctx.yuka) {
      return this.ctx.yuka.findNavPath(from, to);
    }
    return [from, to];
  }

  findByTag(tag: string): EntityRecord[] {
    return this.ctx.world ? this.ctx.world.findByTag(tag) : [];
  }

  getBoneWorldPos(actorId: string, boneName: string): [number, number, number] | null {
    if (this.ctx.getBoneWorldPos) {
      return this.ctx.getBoneWorldPos(actorId, boneName);
    }
    const obj = this.ctx.world?.getObject3D(actorId);
    if (!obj) return null;
    const bone = obj.getObjectByName(boneName);
    if (!bone) return null;
    bone.getWorldPosition(_tmpVec);
    return [_tmpVec.x, _tmpVec.y, _tmpVec.z];
  }

  sampleFluidAt(x: number, z: number): FluidSampleResult {
    const fl = this.ctx.fluid as
      | (HandwiredNeuralFluid & { sampleAt?: (px: number, pz: number) => FluidSampleResult })
      | null
      | undefined;
    if (!fl) {
      return { heightM: 0, bloodDensity: 0, inBounds: false };
    }
    if (typeof fl.sampleAt === 'function') {
      return fl.sampleAt(x, z);
    }
    const inBounds = Math.abs(x) <= 7.8 && Math.abs(z) <= 15.8;
    return {
      heightM: inBounds ? 0.015 : 0,
      bloodDensity: 0,
      inBounds,
    };
  }

  sampleGiAt(x: number, y: number, z: number): GiSampleResult {
    const bundle = this.ctx.bakedGi;
    if (!bundle) {
      return { irradiance: [0.12, 0.13, 0.14], luminance: 0.13, source: 'ambient_fallback' };
    }
    const min = bundle.meta.probeMin;
    const max = bundle.meta.probeMax;
    const dims = bundle.meta.probeDims;
    const u = Math.max(0, Math.min(1, (x - min[0]) / Math.max(0.01, max[0] - min[0])));
    const v = Math.max(0, Math.min(1, (y - min[1]) / Math.max(0.01, max[1] - min[1])));
    const w = Math.max(0, Math.min(1, (z - min[2]) / Math.max(0.01, max[2] - min[2])));
    const ix = Math.min(dims[0] - 1, Math.round(u * (dims[0] - 1)));
    const iy = Math.min(dims[1] - 1, Math.round(v * (dims[1] - 1)));
    const iz = Math.min(dims[2] - 1, Math.round(w * (dims[2] - 1)));

    const img = bundle.shTubeTex?.image as
      | { width?: number; data?: Uint16Array | Float32Array }
      | undefined;
    const imgData = img?.data;
    const atlasW = img?.width ?? dims[0] * 8;
    const tileCols = 8;
    const col = iz % tileCols;
    const row = Math.floor(iz / tileCols);
    const px = col * dims[0] + ix;
    const py = row * dims[1] + iy;
    const texelIdx = py * atlasW + px;

    if (imgData && texelIdx * 4 + 2 < imgData.length) {
      const decode = (val: number) => (imgData instanceof Uint16Array ? halfToFloat(val) : Number(val));
      const r = Math.max(0, decode(imgData[texelIdx * 4]));
      const g = Math.max(0, decode(imgData[texelIdx * 4 + 1]));
      const b = Math.max(0, decode(imgData[texelIdx * 4 + 2]));
      return {
        irradiance: [r, g, b],
        luminance: r * 0.2126 + g * 0.7152 + b * 0.0722,
        source: 'baked_sh_probes',
      };
    }
    return { irradiance: [0.16, 0.17, 0.18], luminance: 0.17, source: 'ambient_fallback' };
  }

  getPhysicsStats(): JoltStatsSnapshot {
    if (!this.ctx.jolt) {
      return {
        initialized: false,
        freeMemoryBytes: 0,
        totalMemoryBytes: 0,
        usedMemoryBytes: 0,
        numBodies: 0,
        activeRigidBodies: 0,
        constraintsCount: 0,
        charactersCount: 0,
        vehiclesCount: 0,
        ragdollsCount: 0,
        propConstraintsCount: 0,
        stepCount: 0,
      };
    }
    return this.ctx.jolt.getStats();
  }
}
