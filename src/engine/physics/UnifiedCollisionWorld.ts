import * as THREE from 'three/webgpu';
import {
  AutoCharacterHull,
  closestPointOnSegment,
  testSphereVsCapsule,
  type CapsuleBoneSpec,
  type WorldCapsule,
} from './AutoCharacterHull';

/**
 * ============================================================================
 * UNIFIED COLLISION WORLD (SINGLE SOURCE OF TRUTH FOR THE ENTIRE PHYSICAL SET)
 * ============================================================================
 * Every static set collider (floor, dais, monolith throne, walls, pillars, props)
 * and every dynamic `AutoCharacterHull` registers ONCE here.
 * Shared automatically across:
 *   1. `nedoCloth` (Saari train, Black Patti, cultist shrouds)
 *   2. Held / hanging props (`Taraazoo` physical anti-clip guard)
 *   3. `SurfaceSnap` (`snapToSurface` & `[End]` hotkey in `[F1]` Editor)
 *   4. Spatial MCP queries (`studio_query_raycast`, `studio_query_ground_height`, `studio_query_bounds`)
 *   5. Automated `E_CLIP_*` / `W_CLIP_*` validator audits
 */

export type StaticColliderShape =
  | {
      kind: 'plane';
      /** Horizontal plane height Y (normal = +Y). */
      y: number;
      minX?: number;
      maxX?: number;
      minZ?: number;
      maxZ?: number;
    }
  | {
      kind: 'box';
      min: [number, number, number];
      max: [number, number, number];
    }
  | {
      kind: 'sphere';
      center: [number, number, number];
      radius: number;
    }
  | {
      kind: 'capsule';
      a: [number, number, number];
      b: [number, number, number];
      radius: number;
    };

export interface StaticColliderEntry {
  id: string;
  entityId: string;
  label: string;
  layer: 'floor' | 'architecture' | 'furniture' | 'prop';
  shape: StaticColliderShape;
  enabled: boolean;
}

export interface RaycastHit {
  hit: boolean;
  distance: number;
  point: [number, number, number];
  normal: [number, number, number];
  entityId: string;
  colliderId: string;
}

export interface GroundHeightHit {
  hit: boolean;
  y: number;
  normal: [number, number, number];
  entityId: string;
  colliderId: string;
}

export interface StaticOverlapReport {
  entityA: string;
  entityB: string;
  overlapVolumeM3: number;
  maxPenetrationCm: number;
}

const _boxMin = new THREE.Vector3();
const _boxMax = new THREE.Vector3();
const _clamped = new THREE.Vector3();
const _normal = new THREE.Vector3();
const _closest = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _ray = new THREE.Ray();
const _hitPt = new THREE.Vector3();
const _box3 = new THREE.Box3();
const _sphere = new THREE.Sphere();
const _capA = new THREE.Vector3();
const _capB = new THREE.Vector3();

function testSphereVsAabb(
  center: THREE.Vector3,
  radius: number,
  min: readonly [number, number, number],
  max: readonly [number, number, number],
  outNormal: THREE.Vector3,
): number {
  _clamped.set(
    Math.max(min[0], Math.min(max[0], center.x)),
    Math.max(min[1], Math.min(max[1], center.y)),
    Math.max(min[2], Math.min(max[2], center.z)),
  );
  const dx = center.x - _clamped.x;
  const dy = center.y - _clamped.y;
  const dz = center.z - _clamped.z;
  const distSq = dx * dx + dy * dy + dz * dz;
  if (distSq >= radius * radius) return 0;

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    outNormal.set(dx / dist, dy / dist, dz / dist);
    return radius - dist;
  }
  // Sphere center is inside box -> push along shallowest face
  const dMinX = center.x - min[0];
  const dMaxX = max[0] - center.x;
  const dMinY = center.y - min[1];
  const dMaxY = max[1] - center.y;
  const dMinZ = center.z - min[2];
  const dMaxZ = max[2] - center.z;
  const best = Math.min(dMinX, dMaxX, dMinY, dMaxY, dMinZ, dMaxZ);
  if (best === dMaxY) outNormal.set(0, 1, 0);
  else if (best === dMinY) outNormal.set(0, -1, 0);
  else if (best === dMaxZ) outNormal.set(0, 0, 1);
  else if (best === dMinZ) outNormal.set(0, 0, -1);
  else if (best === dMaxX) outNormal.set(1, 0, 0);
  else outNormal.set(-1, 0, 0);
  return radius + best;
}

export class UnifiedCollisionWorld {
  private readonly statics = new Map<string, StaticColliderEntry>();
  private readonly hulls = new Map<string, AutoCharacterHull>();

  registerStatic(entry: StaticColliderEntry): void {
    this.statics.set(entry.id, entry);
  }

  unregisterStatic(id: string): void {
    this.statics.delete(id);
  }

  setStaticEnabled(id: string, enabled: boolean): void {
    const entry = this.statics.get(id);
    if (entry) entry.enabled = enabled;
  }

  registerCharacterHull(hull: AutoCharacterHull): void {
    this.hulls.set(hull.entityId, hull);
  }

  getCharacterHull(entityId: string): AutoCharacterHull | undefined {
    return this.hulls.get(entityId);
  }

  listStatics(): StaticColliderEntry[] {
    return Array.from(this.statics.values());
  }

  listCharacterHulls(): AutoCharacterHull[] {
    return Array.from(this.hulls.values());
  }

  updateAllCharacterHulls(): void {
    for (const hull of this.hulls.values()) {
      hull.update();
    }
  }

  /**
   * Auto-fit and register an axis-aligned box collider directly from a Three.js Object3D.
   */
  registerBoxFromObject3D(
    id: string,
    entityId: string,
    label: string,
    layer: StaticColliderEntry['layer'],
    obj: THREE.Object3D,
    shrinkPadding = 0.0,
  ): StaticColliderEntry | null {
    obj.updateMatrixWorld(true);
    _box3.setFromObject(obj);
    if (_box3.isEmpty()) return null;
    const min: [number, number, number] = [
      _box3.min.x + shrinkPadding,
      _box3.min.y + shrinkPadding,
      _box3.min.z + shrinkPadding,
    ];
    const max: [number, number, number] = [
      _box3.max.x - shrinkPadding,
      _box3.max.y - shrinkPadding,
      _box3.max.z - shrinkPadding,
    ];
    const entry: StaticColliderEntry = {
      id,
      entityId,
      label,
      layer,
      shape: { kind: 'box', min, max },
      enabled: obj.visible,
    };
    this.registerStatic(entry);
    return entry;
  }

  /**
   * Resolve a dynamic sphere (e.g. Taraazoo iron pan or held tool) against BOTH
   * character hulls and solid static set colliders (floor, throne monolith, dais, pillars).
   */
  resolveSphereAgainstSet(
    center: THREE.Vector3,
    radius: number,
    outPush: THREE.Vector3,
    opts?: {
      ignoreEntityId?: string;
      ignoreHullEntityId?: string;
      ignoreHullLimbGroups?: ReadonlySet<CapsuleBoneSpec['limbGroup']>;
      checkHulls?: boolean;
    },
  ): { hit: boolean; maxDepth: number; hitSource: string | null } {
    outPush.set(0, 0, 0);
    let maxDepth = 0;
    let hitSource: string | null = null;
    const probe = _boxMin.copy(center);

    // 1. Character capsules first (so props smoothly deflect around thighs/torso/shins)
    if (opts?.checkHulls !== false) {
      for (const hull of this.hulls.values()) {
        if (opts?.ignoreHullEntityId && hull.entityId === opts.ignoreHullEntityId && !opts.ignoreHullLimbGroups) {
          continue;
        }
        const ignoreGroups =
          opts?.ignoreHullEntityId === hull.entityId ? opts.ignoreHullLimbGroups : undefined;
        for (const cap of hull.capsules) {
          if (!cap.active) continue;
          if (ignoreGroups && ignoreGroups.has(cap.limbGroup)) continue;
          const depth = testSphereVsCapsule(probe, radius, cap, _normal, _closest);
          if (depth > 0) {
            outPush.addScaledVector(_normal, depth);
            probe.addScaledVector(_normal, depth);
            if (depth > maxDepth) {
              maxDepth = depth;
              hitSource = `${hull.entityId}:${cap.id}`;
            }
          }
        }
      }
    }

    // 2. Static set colliders (throne monolith, dais, floor, walls)
    for (const col of this.statics.values()) {
      if (!col.enabled) continue;
      if (opts?.ignoreEntityId && col.entityId === opts.ignoreEntityId) continue;

      let depth = 0;
      if (col.shape.kind === 'plane') {
        const s = col.shape;
        const inX = (s.minX === undefined || probe.x >= s.minX) && (s.maxX === undefined || probe.x <= s.maxX);
        const inZ = (s.minZ === undefined || probe.z >= s.minZ) && (s.maxZ === undefined || probe.z <= s.maxZ);
        if (inX && inZ && probe.y - radius < s.y) {
          depth = s.y - (probe.y - radius);
          _normal.set(0, 1, 0);
        }
      } else if (col.shape.kind === 'box') {
        depth = testSphereVsAabb(probe, radius, col.shape.min, col.shape.max, _normal);
      } else if (col.shape.kind === 'sphere') {
        const dx = probe.x - col.shape.center[0];
        const dy = probe.y - col.shape.center[1];
        const dz = probe.z - col.shape.center[2];
        const distSq = dx * dx + dy * dy + dz * dz;
        const minDist = radius + col.shape.radius;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(Math.max(distSq, 1e-10));
          _normal.set(dx / dist, dy / dist, dz / dist);
          depth = minDist - dist;
        }
      } else if (col.shape.kind === 'capsule') {
        _capA.set(...col.shape.a);
        _capB.set(...col.shape.b);
        const distSq = closestPointOnSegment(probe, _capA, _capB, _closest);
        const minDist = radius + col.shape.radius;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(Math.max(distSq, 1e-10));
          _normal.subVectors(probe, _closest).multiplyScalar(1 / dist);
          depth = minDist - dist;
        }
      }

      if (depth > 0) {
        outPush.addScaledVector(_normal, depth);
        probe.addScaledVector(_normal, depth);
        if (depth > maxDepth) {
          maxDepth = depth;
          hitSource = col.id;
        }
      }
    }

    return { hit: maxDepth > 0, maxDepth, hitSource };
  }

  /**
   * Analytic raycast against every enabled static set collider + active character hull capsule.
   */
  raycast(
    origin: readonly [number, number, number],
    direction: readonly [number, number, number],
    maxDist = 120,
    excludeEntityId?: string,
  ): RaycastHit {
    _rayOrigin.set(origin[0], origin[1], origin[2]);
    _rayDir.set(direction[0], direction[1], direction[2]).normalize();
    _ray.set(_rayOrigin, _rayDir);

    let bestDist = maxDist;
    let bestHit: RaycastHit = {
      hit: false,
      distance: maxDist,
      point: [0, 0, 0],
      normal: [0, 1, 0],
      entityId: '',
      colliderId: '',
    };

    for (const col of this.statics.values()) {
      if (!col.enabled) continue;
      if (excludeEntityId && col.entityId === excludeEntityId) continue;

      if (col.shape.kind === 'plane') {
        if (Math.abs(_rayDir.y) > 1e-6) {
          const t = (col.shape.y - _rayOrigin.y) / _rayDir.y;
          if (t >= 0 && t < bestDist) {
            const hx = _rayOrigin.x + _rayDir.x * t;
            const hz = _rayOrigin.z + _rayDir.z * t;
            const inX =
              (col.shape.minX === undefined || hx >= col.shape.minX) &&
              (col.shape.maxX === undefined || hx <= col.shape.maxX);
            const inZ =
              (col.shape.minZ === undefined || hz >= col.shape.minZ) &&
              (col.shape.maxZ === undefined || hz <= col.shape.maxZ);
            if (inX && inZ) {
              bestDist = t;
              bestHit = {
                hit: true,
                distance: Number(t.toFixed(4)),
                point: [Number(hx.toFixed(4)), Number(col.shape.y.toFixed(4)), Number(hz.toFixed(4))],
                normal: [0, _rayDir.y < 0 ? 1 : -1, 0],
                entityId: col.entityId,
                colliderId: col.id,
              };
            }
          }
        }
      } else if (col.shape.kind === 'box') {
        _box3.min.set(...col.shape.min);
        _box3.max.set(...col.shape.max);
        if (_ray.intersectBox(_box3, _hitPt)) {
          const d = _hitPt.distanceTo(_rayOrigin);
          if (d < bestDist) {
            bestDist = d;
            // Compute hit face normal
            const eps = 1e-3;
            let nx = 0, ny = 1, nz = 0;
            if (Math.abs(_hitPt.y - _box3.max.y) < eps) { nx = 0; ny = 1; nz = 0; }
            else if (Math.abs(_hitPt.y - _box3.min.y) < eps) { nx = 0; ny = -1; nz = 0; }
            else if (Math.abs(_hitPt.x - _box3.max.x) < eps) { nx = 1; ny = 0; nz = 0; }
            else if (Math.abs(_hitPt.x - _box3.min.x) < eps) { nx = -1; ny = 0; nz = 0; }
            else if (Math.abs(_hitPt.z - _box3.max.z) < eps) { nx = 0; ny = 0; nz = 1; }
            else if (Math.abs(_hitPt.z - _box3.min.z) < eps) { nx = 0; ny = 0; nz = -1; }
            bestHit = {
              hit: true,
              distance: Number(d.toFixed(4)),
              point: [Number(_hitPt.x.toFixed(4)), Number(_hitPt.y.toFixed(4)), Number(_hitPt.z.toFixed(4))],
              normal: [nx, ny, nz],
              entityId: col.entityId,
              colliderId: col.id,
            };
          }
        }
      } else if (col.shape.kind === 'sphere') {
        _sphere.center.set(...col.shape.center);
        _sphere.radius = col.shape.radius;
        if (_ray.intersectSphere(_sphere, _hitPt)) {
          const d = _hitPt.distanceTo(_rayOrigin);
          if (d < bestDist) {
            bestDist = d;
            _normal.subVectors(_hitPt, _sphere.center).normalize();
            bestHit = {
              hit: true,
              distance: Number(d.toFixed(4)),
              point: [Number(_hitPt.x.toFixed(4)), Number(_hitPt.y.toFixed(4)), Number(_hitPt.z.toFixed(4))],
              normal: [Number(_normal.x.toFixed(4)), Number(_normal.y.toFixed(4)), Number(_normal.z.toFixed(4))],
              entityId: col.entityId,
              colliderId: col.id,
            };
          }
        }
      }
    }

    // Also test active character hull capsules via bounding sphere / midpoint sphere approximation
    for (const hull of this.hulls.values()) {
      if (excludeEntityId && hull.entityId === excludeEntityId) continue;
      for (const cap of hull.capsules) {
        if (!cap.active) continue;
        _boxMax.addVectors(cap.a, cap.b).multiplyScalar(0.5);
        _sphere.center.copy(_boxMax);
        _sphere.radius = cap.a.distanceTo(cap.b) * 0.5 + cap.radius;
        if (_ray.intersectSphere(_sphere, _hitPt)) {
          const d = _hitPt.distanceTo(_rayOrigin);
          if (d < bestDist) {
            bestDist = d;
            _normal.subVectors(_hitPt, _sphere.center).normalize();
            bestHit = {
              hit: true,
              distance: Number(d.toFixed(4)),
              point: [Number(_hitPt.x.toFixed(4)), Number(_hitPt.y.toFixed(4)), Number(_hitPt.z.toFixed(4))],
              normal: [Number(_normal.x.toFixed(4)), Number(_normal.y.toFixed(4)), Number(_normal.z.toFixed(4))],
              entityId: hull.entityId,
              colliderId: `${hull.entityId}:${cap.id}`,
            };
          }
        }
      }
    }

    return bestHit;
  }

  /**
   * Drop a vertical ray downward at (x, z) starting from `fromY` to find exact support surface height.
   */
  queryGroundHeight(
    x: number,
    z: number,
    fromY = 20.0,
    excludeEntityId?: string,
  ): GroundHeightHit {
    const hit = this.raycast([x, fromY, z], [0, -1, 0], fromY + 10, excludeEntityId);
    if (!hit.hit) {
      return { hit: false, y: 0, normal: [0, 1, 0], entityId: '', colliderId: '' };
    }
    return {
      hit: true,
      y: hit.point[1],
      normal: hit.normal,
      entityId: hit.entityId,
      colliderId: hit.colliderId,
    };
  }

  /**
   * Drop an Object3D flush onto the exact UnifiedCollisionWorld surface directly beneath it.
   * Returns the applied Y delta (0 if already grounded or no surface found).
   */
  snapObjectToSurface(entityId: string, obj: THREE.Object3D): { snapped: boolean; targetY: number; supportEntityId: string } {
    obj.updateMatrixWorld(true);
    _box3.setFromObject(obj);
    const sampleX = _box3.isEmpty() ? obj.position.x : (_box3.min.x + _box3.max.x) * 0.5;
    const sampleZ = _box3.isEmpty() ? obj.position.z : (_box3.min.z + _box3.max.z) * 0.5;
    const topY = _box3.isEmpty() ? obj.position.y + 0.5 : _box3.max.y + 0.05;
    const currentBottomY = _box3.isEmpty() ? obj.position.y : _box3.min.y;

    const ground = this.queryGroundHeight(sampleX, sampleZ, topY, entityId);
    if (!ground.hit) {
      return { snapped: false, targetY: obj.position.y, supportEntityId: '' };
    }

    const deltaY = ground.y - currentBottomY;
    obj.position.y += deltaY;
    obj.updateMatrixWorld(true);
    return {
      snapped: true,
      targetY: Number(obj.position.y.toFixed(4)),
      supportEntityId: ground.entityId,
    };
  }

  /**
   * Detect unintended overlaps between distinct static prop/furniture box colliders.
   */
  auditStaticOverlaps(minPenetrationM = 0.04): StaticOverlapReport[] {
    const reports: StaticOverlapReport[] = [];
    const boxes = Array.from(this.statics.values()).filter(
      (c): c is StaticColliderEntry & { shape: Extract<StaticColliderShape, { kind: 'box' }> } =>
        c.enabled && c.shape.kind === 'box' && (c.layer === 'prop' || c.layer === 'furniture'),
    );

    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        if (a.entityId === b.entityId) continue;
        const ox = Math.min(a.shape.max[0], b.shape.max[0]) - Math.max(a.shape.min[0], b.shape.min[0]);
        const oy = Math.min(a.shape.max[1], b.shape.max[1]) - Math.max(a.shape.min[1], b.shape.min[1]);
        const oz = Math.min(a.shape.max[2], b.shape.max[2]) - Math.max(a.shape.min[2], b.shape.min[2]);
        if (ox > minPenetrationM && oy > minPenetrationM && oz > minPenetrationM) {
          reports.push({
            entityA: a.entityId,
            entityB: b.entityId,
            overlapVolumeM3: Number((ox * oy * oz).toFixed(4)),
            maxPenetrationCm: Number((Math.min(ox, oy, oz) * 100).toFixed(1)),
          });
        }
      }
    }
    return reports;
  }

  /** Export key character capsules for external consumers (e.g. debug inspector & NeDO cloth). */
  getAllActiveCapsules(): WorldCapsule[] {
    const out: WorldCapsule[] = [];
    for (const hull of this.hulls.values()) {
      for (const cap of hull.capsules) {
        if (cap.active) out.push(cap);
      }
    }
    return out;
  }
}
