import * as THREE from 'three/webgpu';
import {
  AutoCharacterHull,
  type CapsuleBoneSpec,
  type WorldCapsule,
} from './AutoCharacterHull';
import {
  UnifiedCollisionWorld,
  type StaticColliderEntry,
} from './UnifiedCollisionWorld';

/**
 * ============================================================================
 * NARAH PHYSICAL SET ENGINE (`PhysicalSet.ts`)
 * ============================================================================
 * Makes the 3D scene behave like a real physical film set automatically:
 *   1. Maintains `UnifiedCollisionWorld` (floor, dais, monolith throne, corridor
 *      walls, pillars, props) + `AutoCharacterHull` (14 live capsules per actor).
 *   2. Runs a real damped angular/chain collision push-out on Justice Lady's
 *      hanging iron `Taraazoo` weighing scale every frame so the iron pans
 *      physically deflect off her knees, thighs, torso, and monolith throne!
 *   3. Drives an optional live `Colliders & Hulls` debug wireframe overlay
 *      (green character capsules + cyan solid set boxes) toggled via `[F1]` Editor
 *      or MCP `studio_set_debug_view("colliders")`.
 */

export interface TaraazooAntiClipState {
  deflectionAngleZ: number;
  deflectionAngleX: number;
  leftPanLiftY: number;
  rightPanLiftY: number;
  activeDeflections: number;
  lastHitSource: string | null;
  maxPushCm: number;
}

export interface PhysicalSetStatus {
  staticColliderCount: number;
  characterHullCount: number;
  activeCapsuleCount: number;
  debugVisible: boolean;
  taraazooDeflections: number;
  taraazooMaxPushCm: number;
  taraazooLastHit: string | null;
  staticOverlaps: number;
}

const TARAAZOO_IGNORE_LIMBS: ReadonlySet<CapsuleBoneSpec['limbGroup']> = new Set([
  'left_arm',
]);

const _pivotPos = new THREE.Vector3();
const _panWorldPos = new THREE.Vector3();
const _pushVec = new THREE.Vector3();
const _armVec = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _capDir = new THREE.Vector3();
const _capMid = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();

/**
 * Resolve Taraazoo's two hanging iron pans against `UnifiedCollisionWorld`
 * (character thigh/torso/shin capsules + monolith throne/dais/floor) and return
 * smooth damped angular push-out so pans physically deflect instead of clipping!
 */
export function resolveTaraazooAntiClip(
  collisionWorld: UnifiedCollisionWorld,
  taraazoo: {
    root: THREE.Group;
    pendulum: THREE.Group;
    beamGroup: THREE.Group;
    leftPan: THREE.Group;
    rightPan: THREE.Group;
  },
  ownerEntityId: string,
  state: TaraazooAntiClipState,
  dt: number,
): void {
  taraazoo.root.updateMatrixWorld(true);
  taraazoo.pendulum.getWorldPosition(_pivotPos);

  const panRadius = 0.098; // iron bowl radius (0.088m) + 1cm safety rim clearance
  let targetAngleZ = 0;
  let targetAngleX = 0;
  let targetLeftLift = 0;
  let targetRightLift = 0;
  let deflections = 0;
  let maxPushM = 0;
  let lastHit: string | null = null;

  const pans: Array<{ grp: THREE.Group; isLeft: boolean }> = [
    { grp: taraazoo.leftPan, isLeft: true },
    { grp: taraazoo.rightPan, isLeft: false },
  ];

  for (const { grp, isLeft } of pans) {
    // Bowl bottom/center sits at local (0, -0.24, 0) inside each pan group
    _panWorldPos.set(0, -0.24, 0).applyMatrix4(grp.matrixWorld);

    const res = collisionWorld.resolveSphereAgainstSet(_panWorldPos, panRadius, _pushVec, {
      ignoreHullEntityId: ownerEntityId,
      ignoreHullLimbGroups: TARAAZOO_IGNORE_LIMBS,
    });

    if (res.hit && res.maxDepth > 0.001) {
      deflections++;
      if (res.maxDepth > maxPushM) {
        maxPushM = res.maxDepth;
        lastHit = res.hitSource;
      }
      _armVec.subVectors(_panWorldPos, _pivotPos);
      const leverLen = Math.max(0.28, _armVec.length());

      // Convert world push vector into smooth pendulum swing angles around X and Z
      const angZ = Math.atan2(_pushVec.x, leverLen) * 1.15;
      const angX = -Math.atan2(_pushVec.z, leverLen) * 1.15;
      targetAngleZ += angZ;
      targetAngleX += angX;

      if (_pushVec.y > 0.002) {
        const lift = Math.min(0.18, _pushVec.y * 1.05);
        if (isLeft) targetLeftLift = Math.max(targetLeftLift, lift);
        else targetRightLift = Math.max(targetRightLift, lift);
      }
    }
  }

  targetAngleZ = THREE.MathUtils.clamp(targetAngleZ, -0.58, 0.58);
  targetAngleX = THREE.MathUtils.clamp(targetAngleX, -0.58, 0.58);

  const safeDt = Math.max(1 / 120, Math.min(0.08, dt));
  state.deflectionAngleZ = THREE.MathUtils.damp(state.deflectionAngleZ, targetAngleZ, 18.0, safeDt);
  state.deflectionAngleX = THREE.MathUtils.damp(state.deflectionAngleX, targetAngleX, 18.0, safeDt);
  state.leftPanLiftY = THREE.MathUtils.damp(state.leftPanLiftY, targetLeftLift, 20.0, safeDt);
  state.rightPanLiftY = THREE.MathUtils.damp(state.rightPanLiftY, targetRightLift, 20.0, safeDt);
  state.activeDeflections = deflections;
  state.maxPushCm = Number((maxPushM * 100).toFixed(2));
  state.lastHitSource = lastHit;

  // Apply gentle deflection rotation onto pendulum & upward bowl lift when resting over stone/thigh
  if (Math.abs(state.deflectionAngleZ) > 1e-4) {
    taraazoo.pendulum.rotateZ(state.deflectionAngleZ);
  }
  if (Math.abs(state.deflectionAngleX) > 1e-4) {
    taraazoo.pendulum.rotateX(state.deflectionAngleX);
  }
  taraazoo.leftPan.position.y = state.leftPanLiftY;
  taraazoo.rightPan.position.y = state.rightPanLiftY;
}

/**
 * PhysicalSet orchestrator bundling `UnifiedCollisionWorld`, Taraazoo anti-clip state,
 * and live Three.js `Colliders & Hulls` debug wireframe visualization.
 */
export class PhysicalSet {
  readonly world = new UnifiedCollisionWorld();
  readonly debugGroup = new THREE.Group();
  readonly taraazooState: TaraazooAntiClipState = {
    deflectionAngleZ: 0,
    deflectionAngleX: 0,
    leftPanLiftY: 0,
    rightPanLiftY: 0,
    activeDeflections: 0,
    lastHitSource: null,
    maxPushCm: 0,
  };

  private debugVisible = false;
  private readonly staticWireMeshes = new Map<string, THREE.LineSegments>();
  private readonly capsuleMeshes = new Map<string, THREE.Mesh>();
  private readonly capsuleMat: THREE.MeshBasicMaterial;
  private readonly staticMat: THREE.LineBasicMaterial;
  private readonly sharedUnitCapsuleGeo: THREE.CapsuleGeometry;

  constructor(scene?: THREE.Scene) {
    this.debugGroup.name = 'physical_set_debug_overlay';
    this.debugGroup.visible = false;
    this.capsuleMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      wireframe: true,
      transparent: true,
      opacity: 0.62,
      depthTest: true,
    });
    this.staticMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.58,
    });
    this.sharedUnitCapsuleGeo = new THREE.CapsuleGeometry(1, 1, 4, 10);
    if (scene) {
      scene.add(this.debugGroup);
    }
  }

  /** Register baseline brutalist chamber architectural colliders (floor, dais, throne monolith, walls). */
  registerNarahChamberDefaults(): void {
    // 1. Infinite chamber floor plane (y = 0)
    this.world.registerStatic({
      id: 'set_floor_plane',
      entityId: 'mirror_floor',
      label: 'Chamber Mirror Floor',
      layer: 'floor',
      shape: { kind: 'plane', y: 0.0, minX: -24, maxX: 24, minZ: -52, maxZ: 48 },
      enabled: true,
    });

    // 2. Stepped stone dais under the throne (z = -5.5)
    this.world.registerStatic({
      id: 'set_throne_dais',
      entityId: 'throne_monolith',
      label: 'Throne Stepped Dais',
      layer: 'architecture',
      shape: { kind: 'box', min: [-1.85, 0.0, -7.25], max: [1.85, 0.24, -3.75] },
      enabled: true,
    });

    // 3. Monolith throne seat block & high backrest (matches world.ts throneGroup at z=-5.5)
    this.world.registerStatic({
      id: 'set_throne_seat',
      entityId: 'throne_monolith',
      label: 'Monolith Throne Seat Block',
      layer: 'furniture',
      shape: { kind: 'box', min: [-0.82, 0.24, -6.28], max: [0.82, 0.72, -5.06] },
      enabled: true,
    });
    this.world.registerStatic({
      id: 'set_throne_backrest',
      entityId: 'throne_monolith',
      label: 'Monolith Throne Backrest',
      layer: 'furniture',
      shape: { kind: 'box', min: [-0.88, 0.72, -6.36], max: [0.88, 2.08, -5.82] },
      enabled: true,
    });

    // 4. Left & right brutalist corridor perimeter walls
    this.world.registerStatic({
      id: 'set_left_wall',
      entityId: 'brutalist_corridor',
      label: 'Corridor Left Wall',
      layer: 'architecture',
      shape: { kind: 'box', min: [-6.4, 0.0, -38.0], max: [-5.6, 16.0, 26.0] },
      enabled: true,
    });
    this.world.registerStatic({
      id: 'set_right_wall',
      entityId: 'brutalist_corridor',
      label: 'Corridor Right Wall',
      layer: 'architecture',
      shape: { kind: 'box', min: [5.6, 0.0, -38.0], max: [6.4, 16.0, 26.0] },
      enabled: true,
    });
  }

  registerCharacterRig(
    entityId: string,
    rigRoot: THREE.Object3D,
    bones: Record<string, THREE.Object3D>,
  ): AutoCharacterHull {
    const hull = new AutoCharacterHull(entityId, rigRoot, bones);
    this.world.registerCharacterHull(hull);
    return hull;
  }

  setThroneActive(visible: boolean): void {
    this.world.setStaticEnabled('set_throne_dais', visible);
    this.world.setStaticEnabled('set_throne_seat', visible);
    this.world.setStaticEnabled('set_throne_backrest', visible);
  }

  setDebugVisible(visible: boolean): void {
    this.debugVisible = visible;
    this.debugGroup.visible = visible;
    if (visible) {
      this.syncDebugOverlay();
    }
  }

  isDebugVisible(): boolean {
    return this.debugVisible;
  }

  /** Sync wireframe debug meshes to live colliders & character capsules (only runs when debug overlay is ON). */
  syncDebugOverlay(): void {
    if (!this.debugVisible) return;

    // 1. Static box colliders (cyan wireframes)
    for (const col of this.world.listStatics()) {
      if (col.shape.kind !== 'box') continue;
      let wire = this.staticWireMeshes.get(col.id);
      if (!wire) {
        const sx = Math.max(0.05, col.shape.max[0] - col.shape.min[0]);
        const sy = Math.max(0.05, col.shape.max[1] - col.shape.min[1]);
        const sz = Math.max(0.05, col.shape.max[2] - col.shape.min[2]);
        const boxGeo = new THREE.BoxGeometry(sx, sy, sz);
        const edgesGeo = new THREE.EdgesGeometry(boxGeo);
        boxGeo.dispose();
        wire = new THREE.LineSegments(edgesGeo, this.staticMat);
        wire.position.set(
          (col.shape.min[0] + col.shape.max[0]) * 0.5,
          (col.shape.min[1] + col.shape.max[1]) * 0.5,
          (col.shape.min[2] + col.shape.max[2]) * 0.5,
        );
        this.debugGroup.add(wire);
        this.staticWireMeshes.set(col.id, wire);
      }
      wire.visible = col.enabled;
    }

    // 2. Live character capsules (emerald green wireframes)
    const activeKeys = new Set<string>();
    for (const hull of this.world.listCharacterHulls()) {
      for (const cap of hull.capsules) {
        const key = `${hull.entityId}:${cap.id}`;
        activeKeys.add(key);
        let mesh = this.capsuleMeshes.get(key);
        if (!mesh) {
          mesh = new THREE.Mesh(this.sharedUnitCapsuleGeo, this.capsuleMat);
          this.debugGroup.add(mesh);
          this.capsuleMeshes.set(key, mesh);
        }
        mesh.visible = cap.active;
        if (!cap.active) continue;

        _capDir.subVectors(cap.b, cap.a);
        const segLen = _capDir.length();
        _capMid.addVectors(cap.a, cap.b).multiplyScalar(0.5);
        mesh.position.copy(_capMid);
        if (segLen > 1e-4) {
          _capDir.multiplyScalar(1 / segLen);
          _tmpQuat.setFromUnitVectors(_upAxis, _capDir);
          mesh.quaternion.copy(_tmpQuat);
        } else {
          mesh.quaternion.identity();
        }
        // Unit CapsuleGeometry(1, 1) has total height = 3.0 (radius 1 + shaft 1 + radius 1)
        const totalH = segLen + cap.radius * 2;
        mesh.scale.set(cap.radius, Math.max(cap.radius, totalH / 3.0), cap.radius);
      }
    }

    for (const [k, m] of this.capsuleMeshes.entries()) {
      if (!activeKeys.has(k)) m.visible = false;
    }
  }

  getStatus(): PhysicalSetStatus {
    return {
      staticColliderCount: this.world.listStatics().filter((c) => c.enabled).length,
      characterHullCount: this.world.listCharacterHulls().length,
      activeCapsuleCount: this.world.getAllActiveCapsules().length,
      debugVisible: this.debugVisible,
      taraazooDeflections: this.taraazooState.activeDeflections,
      taraazooMaxPushCm: this.taraazooState.maxPushCm,
      taraazooLastHit: this.taraazooState.lastHitSource,
      staticOverlaps: this.world.auditStaticOverlaps().length,
    };
  }

  dispose(): void {
    for (const w of this.staticWireMeshes.values()) {
      w.geometry.dispose();
    }
    this.staticWireMeshes.clear();
    this.capsuleMeshes.clear();
    this.sharedUnitCapsuleGeo.dispose();
    this.capsuleMat.dispose();
    this.staticMat.dispose();
    this.debugGroup.clear();
  }
}

export type { StaticColliderEntry, WorldCapsule };
