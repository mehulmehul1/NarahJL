import JoltInit from 'jolt-physics/wasm-compat';
import * as THREE from 'three/webgpu';
import type { AutoCharacterHull } from '../../engine/physics/AutoCharacterHull';
import type { UnifiedCollisionWorld } from '../../engine/physics/UnifiedCollisionWorld';

type JoltModule = Awaited<ReturnType<typeof JoltInit>>;

export const JOLT_LAYER_NON_MOVING = 0;
export const JOLT_LAYER_MOVING = 1;
export const JOLT_LAYER_CHARACTER = 2;
export const JOLT_LAYER_PROP = 3;
const NUM_OBJECT_LAYERS = 4;

export interface JoltRaycastHit {
  hit: boolean;
  entityId?: string;
  bodyIdNum?: number;
  distance: number;
  fraction: number;
  point: [number, number, number];
  normal: [number, number, number];
}

export interface JoltShapeCastHit {
  hit: boolean;
  entityId?: string;
  fraction: number;
  distance: number;
  point: [number, number, number];
  normal: [number, number, number];
}

export interface JoltOverlapHit {
  entityId: string;
  bodyIdNum: number;
  penetrationDepth: number;
  contactPoint: [number, number, number];
}

export interface JoltStatsSnapshot {
  initialized: boolean;
  freeMemoryBytes: number;
  totalMemoryBytes: number;
  usedMemoryBytes: number;
  numBodies: number;
  activeRigidBodies: number;
  constraintsCount: number;
  charactersCount: number;
  vehiclesCount: number;
  ragdollsCount: number;
  propConstraintsCount: number;
  stepCount: number;
}

export interface CreateRigidBodyOptions {
  entityId: string;
  shape: 'box' | 'sphere' | 'capsule' | 'plane';
  motionType: 'static' | 'kinematic' | 'dynamic';
  position?: [number, number, number];
  rotation?: [number, number, number, number];
  size?: [number, number, number];
  radius?: number;
  height?: number;
  massKg?: number;
  friction?: number;
  restitution?: number;
  linearDamping?: number;
  angularDamping?: number;
  gravityFactor?: number;
  layer?: number;
  isSensor?: boolean;
  object3D?: THREE.Object3D;
}

export interface RigidBodyHandle {
  entityId: string;
  bodyId: ReturnType<JoltModule['BodyInterface']['prototype']['CreateAndAddBody']>;
  bodyIdNum: number;
  motionType: 'static' | 'kinematic' | 'dynamic';
  shapeRef: InstanceType<JoltModule['Shape']>;
  object3D?: THREE.Object3D;
}

export interface CharacterControllerOptions {
  entityId: string;
  position?: [number, number, number];
  radiusM?: number;
  heightM?: number;
  massKg?: number;
  maxSlopeDeg?: number;
  object3D?: THREE.Object3D;
}

export interface CharacterControllerHandle {
  entityId: string;
  character: InstanceType<JoltModule['CharacterVirtual']>;
  settings: InstanceType<JoltModule['CharacterVirtualSettings']>;
  shapeRef: InstanceType<JoltModule['Shape']>;
  innerShapeRef: InstanceType<JoltModule['Shape']>;
  radiusM: number;
  heightM: number;
  object3D?: THREE.Object3D;
}

export interface VehicleControllerOptions {
  entityId: string;
  kind?: 'wheeled' | 'motorcycle';
  position?: [number, number, number];
  chassisSize?: [number, number, number];
  massKg?: number;
  wheelRadiusM?: number;
  wheelWidthM?: number;
  maxTorqueNm?: number;
  maxSteerDeg?: number;
  object3D?: THREE.Object3D;
}

export interface VehicleControllerHandle {
  entityId: string;
  kind: 'wheeled' | 'motorcycle';
  bodyId: ReturnType<JoltModule['BodyInterface']['prototype']['CreateAndAddBody']>;
  bodyIdNum: number;
  constraint: InstanceType<JoltModule['VehicleConstraint']>;
  controller: InstanceType<JoltModule['WheeledVehicleController']>;
  stepListener: InstanceType<JoltModule['VehicleConstraintStepListener']>;
  tester: InstanceType<JoltModule['VehicleCollisionTesterRay']>;
  wheelCount: number;
  object3D?: THREE.Object3D;
}

export interface RagdollOptions {
  entityId: string;
  position?: [number, number, number];
  motorDriven?: boolean;
  totalMassKg?: number;
}

export interface RagdollHandle {
  entityId: string;
  ragdoll: InstanceType<JoltModule['Ragdoll']>;
  settings: InstanceType<JoltModule['RagdollSettings']>;
  skeleton: InstanceType<JoltModule['Skeleton']>;
  pose: InstanceType<JoltModule['SkeletonPose']>;
  motorDriven: boolean;
  partCount: number;
}

export interface PropConstraintOptions {
  entityId: string;
  anchorPosition: [number, number, number];
  armLengthM?: number;
  propMassKg?: number;
  collisionRadiusM?: number;
  swingDamping?: number;
}

export interface PropConstraintHandle {
  entityId: string;
  anchorBodyId: ReturnType<JoltModule['BodyInterface']['prototype']['CreateAndAddBody']>;
  anchorBodyIdNum: number;
  propBodyId: ReturnType<JoltModule['BodyInterface']['prototype']['CreateAndAddBody']>;
  propBodyIdNum: number;
  constraint: InstanceType<JoltModule['SixDOFConstraint']>;
  armLengthM: number;
}

/**
 * Zero-leak JoltPhysics.js (`jolt-physics/wasm-compat`) simulation facade.
 *
 * All per-step and per-query scratch objects (`RVec3`, `Vec3`, `Quat`, `RRayCast`,
 * `RMat44`, ray/shape collectors, and layer filters) are pre-allocated once at
 * initialization and reused without calling `new Jolt.*()` inside the hot loop.
 */
export class JoltWorld {
  readonly Jolt: JoltModule;
  readonly joltInterface: InstanceType<JoltModule['JoltInterface']>;
  readonly physicsSystem: InstanceType<JoltModule['PhysicsSystem']>;
  readonly bodyInterface: InstanceType<JoltModule['BodyInterface']>;
  readonly narrowPhase: InstanceType<JoltModule['NarrowPhaseQuery']>;
  readonly tempAllocator: InstanceType<JoltModule['TempAllocator']>;

  private readonly settings: InstanceType<JoltModule['JoltSettings']>;

  // Pre-allocated scratch pool — ZERO per-frame allocations!
  private readonly scratchVec3: InstanceType<JoltModule['Vec3']>;
  private readonly scratchVec3B: InstanceType<JoltModule['Vec3']>;
  private readonly scratchVec3C: InstanceType<JoltModule['Vec3']>;
  private readonly scratchGravity: InstanceType<JoltModule['Vec3']>;
  private readonly scratchScaleOne: InstanceType<JoltModule['Vec3']>;
  private readonly scratchRVec3: InstanceType<JoltModule['RVec3']>;
  private readonly scratchRVec3B: InstanceType<JoltModule['RVec3']>;
  private readonly scratchRVec3Out: InstanceType<JoltModule['RVec3']>;
  private readonly scratchQuat: InstanceType<JoltModule['Quat']>;
  private readonly scratchQuatOut: InstanceType<JoltModule['Quat']>;
  private readonly scratchRMat44: InstanceType<JoltModule['RMat44']>;

  private readonly scratchRay: InstanceType<JoltModule['RRayCast']>;
  private readonly scratchRaySettings: InstanceType<JoltModule['RayCastSettings']>;
  private readonly scratchRayCollector: InstanceType<JoltModule['CastRayClosestHitCollisionCollector']>;

  private readonly scratchShapeCastSettings: InstanceType<JoltModule['ShapeCastSettings']>;
  private readonly scratchShapeCastCollector: InstanceType<JoltModule['CastShapeClosestHitCollisionCollector']>;

  private readonly scratchCollideSettings: InstanceType<JoltModule['CollideShapeSettings']>;
  private readonly scratchCollideAllCollector: InstanceType<JoltModule['CollideShapeAllHitCollisionCollector']>;

  private readonly scratchExtUpdateSettings: InstanceType<JoltModule['ExtendedUpdateSettings']>;
  private readonly scratchBpFilter: InstanceType<JoltModule['DefaultBroadPhaseLayerFilter']>;
  private readonly scratchObjFilter: InstanceType<JoltModule['DefaultObjectLayerFilter']>;
  private readonly scratchBodyFilter: InstanceType<JoltModule['BodyFilter']>;
  private readonly scratchShapeFilter: InstanceType<JoltModule['ShapeFilter']>;

  private readonly querySphereCache = new Map<string, InstanceType<JoltModule['SphereShape']>>();
  private readonly rigidBodies = new Map<string, RigidBodyHandle>();
  private readonly bodyNumToEntityId = new Map<number, string>();
  private readonly characters = new Map<string, CharacterControllerHandle>();
  private readonly vehicles = new Map<string, VehicleControllerHandle>();
  private readonly ragdolls = new Map<string, RagdollHandle>();
  private readonly propConstraints = new Map<string, PropConstraintHandle>();
  private readonly hullCapsules = new Map<string, RigidBodyHandle>();
  private readonly extraOwnedObjects: Array<{ release?: () => void }> = [];

  private stepCount = 0;
  private disposed = false;

  private constructor(jolt: JoltModule, opts?: { maxBodies?: number }) {
    this.Jolt = jolt;

    // 1. Setup collision layers & filters
    const objectFilter = new jolt.ObjectLayerPairFilterTable(NUM_OBJECT_LAYERS);
    objectFilter.EnableCollision(JOLT_LAYER_NON_MOVING, JOLT_LAYER_MOVING);
    objectFilter.EnableCollision(JOLT_LAYER_NON_MOVING, JOLT_LAYER_CHARACTER);
    objectFilter.EnableCollision(JOLT_LAYER_NON_MOVING, JOLT_LAYER_PROP);
    objectFilter.EnableCollision(JOLT_LAYER_MOVING, JOLT_LAYER_MOVING);
    objectFilter.EnableCollision(JOLT_LAYER_MOVING, JOLT_LAYER_CHARACTER);
    objectFilter.EnableCollision(JOLT_LAYER_MOVING, JOLT_LAYER_PROP);
    objectFilter.EnableCollision(JOLT_LAYER_CHARACTER, JOLT_LAYER_CHARACTER);
    objectFilter.EnableCollision(JOLT_LAYER_CHARACTER, JOLT_LAYER_PROP);
    objectFilter.EnableCollision(JOLT_LAYER_PROP, JOLT_LAYER_PROP);

    const BP_NON_MOVING = new jolt.BroadPhaseLayer(0);
    const BP_MOVING = new jolt.BroadPhaseLayer(1);
    const bpInterface = new jolt.BroadPhaseLayerInterfaceTable(NUM_OBJECT_LAYERS, 2);
    bpInterface.MapObjectToBroadPhaseLayer(JOLT_LAYER_NON_MOVING, BP_NON_MOVING);
    bpInterface.MapObjectToBroadPhaseLayer(JOLT_LAYER_MOVING, BP_MOVING);
    bpInterface.MapObjectToBroadPhaseLayer(JOLT_LAYER_CHARACTER, BP_MOVING);
    bpInterface.MapObjectToBroadPhaseLayer(JOLT_LAYER_PROP, BP_MOVING);
    jolt.destroy(BP_NON_MOVING);
    jolt.destroy(BP_MOVING);

    const objVsBp = new jolt.ObjectVsBroadPhaseLayerFilterTable(bpInterface, 2, objectFilter, NUM_OBJECT_LAYERS);

    const maxBodies = Math.max(64, opts?.maxBodies ?? 4096);
    const settings = new jolt.JoltSettings();
    settings.mMaxBodies = maxBodies;
    settings.mMaxBodyPairs = maxBodies;
    settings.mMaxContactConstraints = Math.max(256, Math.floor(maxBodies / 2));
    settings.mBroadPhaseLayerInterface = bpInterface;
    settings.mObjectVsBroadPhaseLayerFilter = objVsBp;
    settings.mObjectLayerPairFilter = objectFilter;
    this.settings = settings;

    this.joltInterface = new jolt.JoltInterface(settings);
    this.physicsSystem = this.joltInterface.GetPhysicsSystem();
    this.bodyInterface = this.physicsSystem.GetBodyInterface();
    this.narrowPhase = this.physicsSystem.GetNarrowPhaseQuery();
    this.tempAllocator = this.joltInterface.GetTempAllocator();

    // 2. Allocate persistent zero-leak scratch pool
    this.scratchVec3 = new jolt.Vec3(0, 0, 0);
    this.scratchVec3B = new jolt.Vec3(0, 0, 0);
    this.scratchVec3C = new jolt.Vec3(0, 0, 0);
    this.scratchGravity = new jolt.Vec3(0, -9.81, 0);
    this.scratchScaleOne = new jolt.Vec3(1, 1, 1);
    this.scratchRVec3 = new jolt.RVec3(0, 0, 0);
    this.scratchRVec3B = new jolt.RVec3(0, 0, 0);
    this.scratchRVec3Out = new jolt.RVec3(0, 0, 0);
    this.scratchQuat = new jolt.Quat(0, 0, 0, 1);
    this.scratchQuatOut = new jolt.Quat(0, 0, 0, 1);
    this.scratchRMat44 = new jolt.RMat44();

    this.scratchRay = new jolt.RRayCast();
    this.scratchRaySettings = new jolt.RayCastSettings();
    this.scratchRayCollector = new jolt.CastRayClosestHitCollisionCollector();

    this.scratchShapeCastSettings = new jolt.ShapeCastSettings();
    this.scratchShapeCastCollector = new jolt.CastShapeClosestHitCollisionCollector();

    this.scratchCollideSettings = new jolt.CollideShapeSettings();
    this.scratchCollideAllCollector = new jolt.CollideShapeAllHitCollisionCollector();

    this.scratchExtUpdateSettings = new jolt.ExtendedUpdateSettings();
    this.scratchExtUpdateSettings.mStickToFloorStepDown.Set(0, -0.45, 0);
    this.scratchExtUpdateSettings.mWalkStairsStepUp.Set(0, 0.35, 0);

    this.scratchBpFilter = new jolt.DefaultBroadPhaseLayerFilter(objVsBp, JOLT_LAYER_MOVING);
    this.scratchObjFilter = new jolt.DefaultObjectLayerFilter(objectFilter, JOLT_LAYER_MOVING);
    this.scratchBodyFilter = new jolt.BodyFilter();
    this.scratchShapeFilter = new jolt.ShapeFilter();
  }

  static async create(opts?: { maxBodies?: number }): Promise<JoltWorld> {
    const jolt = await JoltInit();
    return new JoltWorld(jolt, opts);
  }

  private getOrCreateQuerySphere(radius: number): InstanceType<JoltModule['SphereShape']> {
    const bucket = Math.max(0.05, Math.round(radius * 20) / 20);
    const key = bucket.toFixed(2);
    let shape = this.querySphereCache.get(key);
    if (!shape) {
      shape = new this.Jolt.SphereShape(bucket);
      shape.AddRef();
      this.querySphereCache.set(key, shape);
    }
    return shape;
  }

  private createShape(opts: {
    shape: 'box' | 'sphere' | 'capsule' | 'plane';
    size?: [number, number, number];
    radius?: number;
    height?: number;
  }): InstanceType<JoltModule['Shape']> {
    const { Jolt } = this;
    if (opts.shape === 'plane') {
      this.scratchVec3.Set(0, 1, 0);
      const plane = new Jolt.Plane(this.scratchVec3, 0);
      const planeShape = new Jolt.PlaneShape(plane, undefined, 256);
      planeShape.AddRef();
      Jolt.destroy(plane);
      return planeShape;
    }
    if (opts.shape === 'sphere') {
      const s = new Jolt.SphereShape(Math.max(0.02, opts.radius ?? 0.5));
      s.AddRef();
      return s;
    }
    if (opts.shape === 'capsule') {
      const halfH = Math.max(0.04, (opts.height ?? 1.4) * 0.5);
      const rad = Math.max(0.02, opts.radius ?? 0.25);
      const c = new Jolt.CapsuleShape(halfH, rad);
      c.AddRef();
      return c;
    }
    const sz = opts.size ?? [1, 1, 1];
    this.scratchVec3.Set(Math.max(0.02, sz[0] * 0.5), Math.max(0.02, sz[1] * 0.5), Math.max(0.02, sz[2] * 0.5));
    const convexR = Math.min(0.03, sz[0] * 0.2, sz[1] * 0.2, sz[2] * 0.2);
    const box = new Jolt.BoxShape(this.scratchVec3, Math.max(0.005, convexR));
    box.AddRef();
    return box;
  }

  createRigidBody(opts: CreateRigidBodyOptions): RigidBodyHandle {
    const existing = this.rigidBodies.get(opts.entityId);
    if (existing) {
      this.removeRigidBody(opts.entityId);
    }

    const { Jolt } = this;
    const shape = this.createShape({
      shape: opts.shape,
      size: opts.size,
      radius: opts.radius,
      height: opts.height,
    });

    const p = opts.position ?? [0, 0, 0];
    const r = opts.rotation ?? [0, 0, 0, 1];
    this.scratchRVec3.Set(p[0], p[1], p[2]);
    this.scratchQuat.Set(r[0], r[1], r[2], r[3]);

    const motionEnum =
      opts.motionType === 'static'
        ? Jolt.EMotionType_Static
        : opts.motionType === 'kinematic'
          ? Jolt.EMotionType_Kinematic
          : Jolt.EMotionType_Dynamic;
    const layer =
      opts.layer ?? (opts.motionType === 'static' ? JOLT_LAYER_NON_MOVING : JOLT_LAYER_MOVING);

    const bcs = new Jolt.BodyCreationSettings(shape, this.scratchRVec3, this.scratchQuat, motionEnum, layer);
    bcs.mFriction = opts.friction ?? 0.55;
    bcs.mRestitution = opts.restitution ?? 0.15;
    bcs.mLinearDamping = opts.linearDamping ?? 0.08;
    bcs.mAngularDamping = opts.angularDamping ?? 0.12;
    bcs.mGravityFactor = opts.gravityFactor ?? 1.0;
    if (opts.isSensor) bcs.mIsSensor = true;

    if (opts.motionType === 'dynamic' && opts.massKg !== undefined) {
      bcs.mOverrideMassProperties = Jolt.EOverrideMassProperties_CalculateInertia;
      bcs.mMassPropertiesOverride.mMass = Math.max(0.05, opts.massKg);
    }

    const activation =
      opts.motionType === 'static' ? Jolt.EActivation_DontActivate : Jolt.EActivation_Activate;
    const rawBodyId = this.bodyInterface.CreateAndAddBody(bcs, activation);
    const bodyIdNum = rawBodyId.GetIndexAndSequenceNumber();
    const bodyId = new Jolt.BodyID(bodyIdNum);
    Jolt.destroy(bcs);

    const handle: RigidBodyHandle = {
      entityId: opts.entityId,
      bodyId,
      bodyIdNum,
      motionType: opts.motionType,
      shapeRef: shape,
      object3D: opts.object3D,
    };
    this.rigidBodies.set(opts.entityId, handle);
    this.bodyNumToEntityId.set(bodyIdNum, opts.entityId);
    return handle;
  }

  removeRigidBody(entityId: string): void {
    const h = this.rigidBodies.get(entityId);
    if (!h) return;
    if (this.bodyInterface.IsAdded(h.bodyId)) {
      this.bodyInterface.RemoveBody(h.bodyId);
    }
    this.bodyInterface.DestroyBody(h.bodyId);
    this.bodyNumToEntityId.delete(h.bodyIdNum);
    h.shapeRef.Release();
    this.Jolt.destroy(h.bodyId);
    this.rigidBodies.delete(entityId);
  }

  registerFloorPlane(entityId = 'floor_plane', y = 0): RigidBodyHandle {
    return this.createRigidBody({
      entityId,
      shape: 'plane',
      motionType: 'static',
      position: [0, y, 0],
      layer: JOLT_LAYER_NON_MOVING,
    });
  }

  syncFromUnifiedCollisionWorld(colWorld: UnifiedCollisionWorld): number {
    let count = 0;
    for (const col of colWorld.listStatics()) {
      if (!col.enabled) continue;
      const bodyKey = `static_${col.id}`;
      if (col.shape.kind === 'plane') {
        this.createRigidBody({
          entityId: bodyKey,
          shape: 'plane',
          motionType: 'static',
          position: [0, col.shape.y, 0],
        });
        count++;
      } else if (col.shape.kind === 'box') {
        const w = Math.max(0.05, col.shape.max[0] - col.shape.min[0]);
        const h = Math.max(0.05, col.shape.max[1] - col.shape.min[1]);
        const d = Math.max(0.05, col.shape.max[2] - col.shape.min[2]);
        this.createRigidBody({
          entityId: bodyKey,
          shape: 'box',
          motionType: 'static',
          size: [w, h, d],
          position: [
            (col.shape.min[0] + col.shape.max[0]) * 0.5,
            (col.shape.min[1] + col.shape.max[1]) * 0.5,
            (col.shape.min[2] + col.shape.max[2]) * 0.5,
          ],
        });
        count++;
      } else if (col.shape.kind === 'sphere') {
        this.createRigidBody({
          entityId: bodyKey,
          shape: 'sphere',
          motionType: 'static',
          radius: col.shape.radius,
          position: col.shape.center,
        });
        count++;
      }
    }
    this.physicsSystem.OptimizeBroadPhase();
    return count;
  }

  /**
   * Synchronizes character AutoCharacterHull capsules as kinematic bodies so held props,
   * dynamic debris, and Jolt raycasts collide seamlessly against live actor anatomy.
   */
  syncCharacterHullCapsules(actorId: string, hull: AutoCharacterHull): void {
    const segs = hull.capsules;
    for (let i = 0; i < segs.length; i++) {
      const cap = segs[i];
      const key = `hull_${actorId}_${cap.id}`;
      const cx = (cap.a.x + cap.b.x) * 0.5;
      const cy = (cap.a.y + cap.b.y) * 0.5;
      const cz = (cap.a.z + cap.b.z) * 0.5;
      const dx = cap.b.x - cap.a.x;
      const dy = cap.b.y - cap.a.y;
      const dz = cap.b.z - cap.a.z;
      const len = Math.max(0.06, Math.hypot(dx, dy, dz));

      let handle = this.hullCapsules.get(key);
      if (!handle) {
        handle = this.createRigidBody({
          entityId: key,
          shape: 'capsule',
          motionType: 'kinematic',
          radius: cap.radius,
          height: len,
          position: [cx, cy, cz],
          layer: JOLT_LAYER_CHARACTER,
        });
        this.hullCapsules.set(key, handle);
      } else {
        // Compute capsule Y-axis alignment quaternion without allocating THREE temporaries
        const nx = dx / len;
        const ny = dy / len;
        const nz = dz / len;
        const dot = Math.max(-1, Math.min(1, ny));
        let qx = 0;
        let qy = 0;
        let qz = 0;
        let qw = 1;
        if (dot < -0.9999) {
          qx = 1;
          qw = 0;
        } else if (dot < 0.9999) {
          // cross([0,1,0], [nx,ny,nz]) = [nz, 0, -nx]
          const s = Math.sqrt((1 + dot) * 2);
          qx = nz / s;
          qy = 0;
          qz = -nx / s;
          qw = s * 0.5;
        }
        this.scratchRVec3.Set(cx, cy, cz);
        this.scratchQuat.Set(qx, qy, qz, qw);
        this.bodyInterface.SetPositionAndRotation(
          handle.bodyId,
          this.scratchRVec3,
          this.scratchQuat,
          this.Jolt.EActivation_Activate,
        );
      }
    }
  }

  createCharacterController(opts: CharacterControllerOptions): CharacterControllerHandle {
    const existing = this.characters.get(opts.entityId);
    if (existing) this.removeCharacterController(opts.entityId);

    const { Jolt } = this;
    const radius = opts.radiusM ?? 0.32;
    const height = opts.heightM ?? 1.72;
    const halfCyl = Math.max(0.1, (height - radius * 2) * 0.5);
    const capSettings = new Jolt.CapsuleShapeSettings(halfCyl, radius);

    this.scratchVec3.Set(0, height * 0.5, 0);
    this.scratchQuat.Set(0, 0, 0, 1);
    const rtSettings = new Jolt.RotatedTranslatedShapeSettings(this.scratchVec3, this.scratchQuat, capSettings);
    const standingShape = rtSettings.Create().Get();
    standingShape.AddRef();
    Jolt.destroy(rtSettings);

    const innerCap = new Jolt.CapsuleShape(halfCyl * 0.95, radius * 0.95);
    innerCap.AddRef();

    const settings = new Jolt.CharacterVirtualSettings();
    settings.mMass = opts.massKg ?? 72;
    settings.mMaxSlopeAngle = ((opts.maxSlopeDeg ?? 48) * Math.PI) / 180;
    settings.mShape = standingShape;
    settings.mInnerBodyShape = innerCap;
    settings.mInnerBodyLayer = JOLT_LAYER_CHARACTER;
    settings.mCharacterPadding = 0.02;

    const p = opts.position ?? [0, 0, 0];
    this.scratchRVec3.Set(p[0], p[1], p[2]);
    this.scratchQuat.Set(0, 0, 0, 1);
    const character = new Jolt.CharacterVirtual(
      settings,
      this.scratchRVec3,
      this.scratchQuat,
      this.physicsSystem,
    );

    const handle: CharacterControllerHandle = {
      entityId: opts.entityId,
      character,
      settings,
      shapeRef: standingShape,
      innerShapeRef: innerCap,
      radiusM: radius,
      heightM: height,
      object3D: opts.object3D,
    };
    this.characters.set(opts.entityId, handle);
    return handle;
  }

  removeCharacterController(entityId: string): void {
    const h = this.characters.get(entityId);
    if (!h) return;
    this.Jolt.destroy(h.character);
    this.Jolt.destroy(h.settings);
    h.shapeRef.Release();
    h.innerShapeRef.Release();
    this.characters.delete(entityId);
  }

  updateCharacterController(
    entityId: string,
    desiredVelocity: [number, number, number],
    dt: number,
    jumpSpeed = 0,
  ): { position: [number, number, number]; velocity: [number, number, number]; grounded: boolean } {
    const h = this.characters.get(entityId);
    if (!h) {
      return { position: [0, 0, 0], velocity: [0, 0, 0], grounded: false };
    }
    const { Jolt } = this;
    const grounded = h.character.GetGroundState() === Jolt.EGroundState_OnGround;
    const curVel = h.character.GetLinearVelocity();
    let vy = curVel.GetY() - 9.81 * dt;
    if (grounded && vy < 0) vy = -0.1;
    if (grounded && jumpSpeed > 0) vy = jumpSpeed;

    this.scratchVec3.Set(desiredVelocity[0], vy, desiredVelocity[2]);
    h.character.SetLinearVelocity(this.scratchVec3);

    h.character.ExtendedUpdate(
      Math.max(1 / 240, Math.min(0.05, dt)),
      this.scratchGravity,
      this.scratchExtUpdateSettings,
      this.scratchBpFilter,
      this.scratchObjFilter,
      this.scratchBodyFilter,
      this.scratchShapeFilter,
      this.tempAllocator,
    );

    const pos = h.character.GetPosition();
    const vel = h.character.GetLinearVelocity();
    const outPos: [number, number, number] = [pos.GetX(), pos.GetY(), pos.GetZ()];
    const outVel: [number, number, number] = [vel.GetX(), vel.GetY(), vel.GetZ()];
    if (h.object3D) {
      h.object3D.position.set(outPos[0], outPos[1], outPos[2]);
    }
    return {
      position: outPos,
      velocity: outVel,
      grounded: h.character.GetGroundState() === Jolt.EGroundState_OnGround,
    };
  }

  createVehicleController(opts: VehicleControllerOptions): VehicleControllerHandle {
    const existing = this.vehicles.get(opts.entityId);
    if (existing) this.removeVehicleController(opts.entityId);

    const { Jolt } = this;
    const kind = opts.kind ?? 'wheeled';
    const size = opts.chassisSize ?? (kind === 'motorcycle' ? [0.68, 0.78, 2.05] : [1.85, 0.72, 4.1]);
    const wheelR = opts.wheelRadiusM ?? 0.36;
    const wheelW = opts.wheelWidthM ?? 0.24;

    const body = this.createRigidBody({
      entityId: opts.entityId,
      shape: 'box',
      motionType: 'dynamic',
      size,
      massKg: opts.massKg ?? (kind === 'motorcycle' ? 240 : 1180),
      position: opts.position ?? [0, 1.1, 0],
      object3D: opts.object3D,
    });

    const vcs = new Jolt.VehicleConstraintSettings();
    vcs.mUp.Set(0, 1, 0);
    vcs.mForward.Set(0, 0, 1);

    const maxSteerRad = ((opts.maxSteerDeg ?? 34) * Math.PI) / 180;
    const halfW = kind === 'motorcycle' ? 0 : size[0] * 0.48;
    const halfZ = size[2] * 0.36;
    const wheelSpecs: Array<[number, number, number, boolean]> =
      kind === 'motorcycle'
        ? [
            [0, -0.22, halfZ, true],
            [0, -0.22, -halfZ, false],
          ]
        : [
            [-halfW, -0.22, halfZ, true],
            [halfW, -0.22, halfZ, true],
            [-halfW, -0.22, -halfZ, false],
            [halfW, -0.22, -halfZ, false],
          ];

    for (const [wx, wy, wz, steerable] of wheelSpecs) {
      const ws = new Jolt.WheelSettingsWV();
      ws.mPosition.Set(wx, wy, wz);
      ws.mRadius = wheelR;
      ws.mWidth = wheelW;
      ws.mSuspensionMinLength = 0.22;
      ws.mSuspensionMaxLength = 0.56;
      ws.mSuspensionSpring.mFrequency = 1.6;
      ws.mSuspensionSpring.mDamping = 0.55;
      ws.mMaxSteerAngle = steerable ? maxSteerRad : 0;
      ws.mMaxHandBrakeTorque = steerable ? 0 : 4000;
      vcs.mWheels.push_back(ws);
    }

    const controllerSettings =
      kind === 'motorcycle'
        ? new Jolt.MotorcycleControllerSettings()
        : new Jolt.WheeledVehicleControllerSettings();
    controllerSettings.mEngine.mMaxTorque = opts.maxTorqueNm ?? 520;
    controllerSettings.mEngine.mMaxRPM = 6500;
    const diff = new Jolt.VehicleDifferentialSettings();
    diff.mLeftWheel = kind === 'motorcycle' ? 1 : 2;
    diff.mRightWheel = kind === 'motorcycle' ? 1 : 3;
    controllerSettings.mDifferentials.push_back(diff);
    vcs.mController = controllerSettings;

    const joltBody = this.physicsSystem.GetBodyLockInterfaceNoLock().TryGetBody(body.bodyId);
    const constraint = new Jolt.VehicleConstraint(joltBody, vcs);
    const tester = new Jolt.VehicleCollisionTesterRay(JOLT_LAYER_MOVING);
    constraint.SetVehicleCollisionTester(tester);

    const stepListener = new Jolt.VehicleConstraintStepListener(constraint);
    this.physicsSystem.AddConstraint(constraint);
    this.physicsSystem.AddStepListener(stepListener);

    const controller = Jolt.castObject(
      constraint.GetController(),
      kind === 'motorcycle' ? Jolt.MotorcycleController : Jolt.WheeledVehicleController,
    );

    // WheelSettings and ControllerSettings are Ref-owned by `vcs`, so destroying `vcs` releases them cleanly.
    Jolt.destroy(diff);
    Jolt.destroy(vcs);

    const handle: VehicleControllerHandle = {
      entityId: opts.entityId,
      kind,
      bodyId: body.bodyId,
      bodyIdNum: body.bodyIdNum,
      constraint,
      controller,
      stepListener,
      tester,
      wheelCount: wheelSpecs.length,
      object3D: opts.object3D,
    };
    this.vehicles.set(opts.entityId, handle);
    return handle;
  }

  setVehicleInput(entityId: string, forward: number, steer: number, brake = 0, handBrake = 0): void {
    const v = this.vehicles.get(entityId);
    if (!v) return;
    this.bodyInterface.ActivateBody(v.bodyId);
    v.controller.SetDriverInput(forward, steer, brake, handBrake);
  }

  removeVehicleController(entityId: string): void {
    const v = this.vehicles.get(entityId);
    if (!v) return;
    this.physicsSystem.RemoveStepListener(v.stepListener);
    this.physicsSystem.RemoveConstraint(v.constraint);
    this.Jolt.destroy(v.stepListener);
    this.vehicles.delete(entityId);
    this.removeRigidBody(entityId);
  }

  createRagdoll(opts: RagdollOptions): RagdollHandle {
    const existing = this.ragdolls.get(opts.entityId);
    if (existing) this.removeRagdoll(opts.entityId);

    const { Jolt } = this;
    const skeleton = new Jolt.Skeleton();
    const jRoot = new Jolt.JPHString('hips', 4);
    const jChest = new Jolt.JPHString('chest', 5);
    const jHead = new Jolt.JPHString('head', 4);
    const jLeftArm = new Jolt.JPHString('left_arm', 8);
    const jRightArm = new Jolt.JPHString('right_arm', 9);
    skeleton.AddJoint(jRoot, -1);
    skeleton.AddJoint(jChest, 0);
    skeleton.AddJoint(jHead, 1);
    skeleton.AddJoint(jLeftArm, 1);
    skeleton.AddJoint(jRightArm, 1);
    Jolt.destroy(jRoot);
    Jolt.destroy(jChest);
    Jolt.destroy(jHead);
    Jolt.destroy(jLeftArm);
    Jolt.destroy(jRightArm);

    const ragSettings = new Jolt.RagdollSettings();
    ragSettings.mSkeleton = skeleton;
    ragSettings.mParts.resize(5);

    const origin = opts.position ?? [0, 1.35, 0];
    const partDefs: Array<{ offset: [number, number, number]; r: number; halfH: number; mass: number }> = [
      { offset: [0, 0.0, 0], r: 0.14, halfH: 0.14, mass: (opts.totalMassKg ?? 66) * 0.28 },
      { offset: [0, 0.34, 0], r: 0.15, halfH: 0.18, mass: (opts.totalMassKg ?? 66) * 0.34 },
      { offset: [0, 0.66, 0], r: 0.11, halfH: 0.09, mass: (opts.totalMassKg ?? 66) * 0.12 },
      { offset: [-0.28, 0.34, 0], r: 0.07, halfH: 0.2, mass: (opts.totalMassKg ?? 66) * 0.13 },
      { offset: [0.28, 0.34, 0], r: 0.07, halfH: 0.2, mass: (opts.totalMassKg ?? 66) * 0.13 },
    ];

    for (let i = 0; i < 5; i++) {
      const part = ragSettings.mParts.at(i);
      const pd = partDefs[i];
      const cap = new Jolt.CapsuleShape(pd.halfH, pd.r);
      part.SetShape(cap);
      part.mPosition.Set(origin[0] + pd.offset[0], origin[1] + pd.offset[1], origin[2] + pd.offset[2]);
      part.mRotation.Set(0, 0, 0, 1);
      part.mMotionType = Jolt.EMotionType_Dynamic;
      part.mObjectLayer = JOLT_LAYER_CHARACTER;
      part.mOverrideMassProperties = Jolt.EOverrideMassProperties_CalculateInertia;
      part.mMassPropertiesOverride.mMass = pd.mass;
      if (i > 0) {
        const s = new Jolt.SwingTwistConstraintSettings();
        s.mSpace = Jolt.EConstraintSpace_WorldSpace;
        s.mPosition1.Set(origin[0] + pd.offset[0] * 0.65, origin[1] + pd.offset[1] - 0.1, origin[2]);
        s.mPosition2.Set(origin[0] + pd.offset[0] * 0.65, origin[1] + pd.offset[1] - 0.1, origin[2]);
        s.mNormalHalfConeAngle = 0.65;
        s.mPlaneHalfConeAngle = 0.55;
        s.mTwistMinAngle = -0.45;
        s.mTwistMaxAngle = 0.45;
        part.mToParent = s;
      }
    }

    ragSettings.DisableParentChildCollisions();
    ragSettings.Stabilize();

    const ragdoll = ragSettings.CreateRagdoll(0, 0, this.physicsSystem);
    ragdoll.AddToPhysicsSystem(Jolt.EActivation_Activate);

    const pose = new Jolt.SkeletonPose();
    pose.SetSkeleton(skeleton);
    ragdoll.GetPose(pose);
    pose.CalculateJointStates();

    const handle: RagdollHandle = {
      entityId: opts.entityId,
      ragdoll,
      settings: ragSettings,
      skeleton,
      pose,
      motorDriven: opts.motorDriven ?? true,
      partCount: 5,
    };
    this.ragdolls.set(opts.entityId, handle);
    return handle;
  }

  removeRagdoll(entityId: string): void {
    const r = this.ragdolls.get(entityId);
    if (!r) return;
    r.ragdoll.RemoveFromPhysicsSystem();
    this.Jolt.destroy(r.pose);
    this.Jolt.destroy(r.ragdoll);
    this.ragdolls.delete(entityId);
  }

  /**
   * Creates a Jolt SixDOFConstraint pendulum + sphere collider suspended from a
   * kinematic anchor body (e.g., Justice Lady's LeftHand holding the Taraazoo).
   */
  createPropConstraint(opts: PropConstraintOptions): PropConstraintHandle {
    const existing = this.propConstraints.get(opts.entityId);
    if (existing) this.removePropConstraint(opts.entityId);

    const { Jolt } = this;
    const armLen = Math.max(0.08, opts.armLengthM ?? 0.46);
    const radius = Math.max(0.04, opts.collisionRadiusM ?? 0.11);

    const anchorHandle = this.createRigidBody({
      entityId: `${opts.entityId}_anchor`,
      shape: 'sphere',
      motionType: 'kinematic',
      radius: 0.03,
      position: opts.anchorPosition,
      layer: JOLT_LAYER_PROP,
      isSensor: true,
    });

    const propHandle = this.createRigidBody({
      entityId: `${opts.entityId}_prop`,
      shape: 'sphere',
      motionType: 'dynamic',
      radius,
      massKg: opts.propMassKg ?? 1.15,
      position: [opts.anchorPosition[0], opts.anchorPosition[1] - armLen, opts.anchorPosition[2]],
      linearDamping: 0.45,
      angularDamping: opts.swingDamping ?? 1.8,
      layer: JOLT_LAYER_PROP,
    });

    const cSettings = new Jolt.SixDOFConstraintSettings();
    cSettings.mSpace = Jolt.EConstraintSpace_LocalToBodyCOM;
    cSettings.mPosition1.Set(0, 0, 0);
    cSettings.mPosition2.Set(0, armLen, 0);
    cSettings.MakeFixedAxis(Jolt.SixDOFConstraintSettings_EAxis_TranslationX);
    cSettings.MakeFixedAxis(Jolt.SixDOFConstraintSettings_EAxis_TranslationY);
    cSettings.MakeFixedAxis(Jolt.SixDOFConstraintSettings_EAxis_TranslationZ);
    cSettings.SetLimitedAxis(Jolt.SixDOFConstraintSettings_EAxis_RotationX, -0.65, 0.65);
    cSettings.SetLimitedAxis(Jolt.SixDOFConstraintSettings_EAxis_RotationY, -0.45, 0.45);
    cSettings.SetLimitedAxis(Jolt.SixDOFConstraintSettings_EAxis_RotationZ, -0.65, 0.65);

    const twoBody = this.bodyInterface.CreateConstraint(cSettings, anchorHandle.bodyId, propHandle.bodyId);
    this.physicsSystem.AddConstraint(twoBody);
    const sixDof = Jolt.castObject(twoBody, Jolt.SixDOFConstraint);
    Jolt.destroy(cSettings);

    const handle: PropConstraintHandle = {
      entityId: opts.entityId,
      anchorBodyId: anchorHandle.bodyId,
      anchorBodyIdNum: anchorHandle.bodyIdNum,
      propBodyId: propHandle.bodyId,
      propBodyIdNum: propHandle.bodyIdNum,
      constraint: sixDof,
      armLengthM: armLen,
    };
    this.propConstraints.set(opts.entityId, handle);
    return handle;
  }

  updatePropConstraintAnchor(
    entityId: string,
    anchorWorldPos: [number, number, number],
  ): { propPos: [number, number, number]; tiltX: number; tiltZ: number } | null {
    const h = this.propConstraints.get(entityId);
    if (!h) return null;

    this.scratchRVec3.Set(anchorWorldPos[0], anchorWorldPos[1], anchorWorldPos[2]);
    this.scratchQuat.Set(0, 0, 0, 1);
    this.bodyInterface.SetPositionAndRotation(
      h.anchorBodyId,
      this.scratchRVec3,
      this.scratchQuat,
      this.Jolt.EActivation_Activate,
    );

    this.bodyInterface.GetPositionAndRotation(h.propBodyId, this.scratchRVec3Out, this.scratchQuatOut);
    const px = this.scratchRVec3Out.GetX();
    const py = this.scratchRVec3Out.GetY();
    const pz = this.scratchRVec3Out.GetZ();
    const dx = px - anchorWorldPos[0];
    const dz = pz - anchorWorldPos[2];
    const dy = Math.min(-0.08, py - anchorWorldPos[1]);
    return {
      propPos: [px, py, pz],
      tiltZ: Math.atan2(dx, -dy),
      tiltX: Math.atan2(-dz, -dy),
    };
  }

  removePropConstraint(entityId: string): void {
    const h = this.propConstraints.get(entityId);
    if (!h) return;
    this.physicsSystem.RemoveConstraint(h.constraint);
    this.propConstraints.delete(entityId);
    this.removeRigidBody(`${entityId}_anchor`);
    this.removeRigidBody(`${entityId}_prop`);
  }

  getBodyPosition(entityId: string): [number, number, number] | null {
    const h = this.rigidBodies.get(entityId);
    if (!h) return null;
    this.bodyInterface.GetPositionAndRotation(h.bodyId, this.scratchRVec3Out, this.scratchQuatOut);
    return [this.scratchRVec3Out.GetX(), this.scratchRVec3Out.GetY(), this.scratchRVec3Out.GetZ()];
  }

  step(dt: number): void {
    if (this.disposed) return;
    const clampedDt = Math.max(1 / 240, Math.min(0.05, dt));
    const collisionSteps = clampedDt > 1 / 50 ? 2 : 1;

    for (const rag of this.ragdolls.values()) {
      if (rag.motorDriven && rag.ragdoll.IsActive()) {
        rag.ragdoll.DriveToPoseUsingMotors(rag.pose);
      }
    }

    this.joltInterface.Step(clampedDt, collisionSteps);
    this.stepCount++;

    // Sync Three.js Object3Ds attached to dynamic bodies & vehicles with zero allocations
    for (const rb of this.rigidBodies.values()) {
      if (!rb.object3D || rb.motionType === 'static') continue;
      this.bodyInterface.GetPositionAndRotation(rb.bodyId, this.scratchRVec3Out, this.scratchQuatOut);
      rb.object3D.position.set(
        this.scratchRVec3Out.GetX(),
        this.scratchRVec3Out.GetY(),
        this.scratchRVec3Out.GetZ(),
      );
      rb.object3D.quaternion.set(
        this.scratchQuatOut.GetX(),
        this.scratchQuatOut.GetY(),
        this.scratchQuatOut.GetZ(),
        this.scratchQuatOut.GetW(),
      );
    }
  }

  raycast(
    origin: [number, number, number],
    direction: [number, number, number],
    maxDistanceM = 100,
  ): JoltRaycastHit {
    const len = Math.hypot(direction[0], direction[1], direction[2]) || 1;
    const dist = Math.max(0.01, maxDistanceM);
    const nx = direction[0] / len;
    const ny = direction[1] / len;
    const nz = direction[2] / len;

    this.scratchRVec3.Set(origin[0], origin[1], origin[2]);
    this.scratchVec3.Set(nx * dist, ny * dist, nz * dist);
    this.scratchRay.mOrigin = this.scratchRVec3;
    this.scratchRay.mDirection = this.scratchVec3;
    this.scratchRayCollector.Reset();

    this.narrowPhase.CastRay(
      this.scratchRay,
      this.scratchRaySettings,
      this.scratchRayCollector,
      this.scratchBpFilter,
      this.scratchObjFilter,
      this.scratchBodyFilter,
      this.scratchShapeFilter,
    );

    if (!this.scratchRayCollector.HadHit()) {
      return {
        hit: false,
        distance: dist,
        fraction: 1,
        point: [origin[0] + nx * dist, origin[1] + ny * dist, origin[2] + nz * dist],
        normal: [0, 1, 0],
      };
    }

    const hit = this.scratchRayCollector.mHit;
    const f = hit.mFraction;
    const hitDist = f * dist;
    const bodyIdNum = hit.mBodyID.GetIndexAndSequenceNumber();
    return {
      hit: true,
      entityId: this.bodyNumToEntityId.get(bodyIdNum),
      bodyIdNum,
      distance: hitDist,
      fraction: f,
      point: [origin[0] + nx * hitDist, origin[1] + ny * hitDist, origin[2] + nz * hitDist],
      normal: [0, 1, 0],
    };
  }

  shapeCastSphere(
    origin: [number, number, number],
    radiusM: number,
    direction: [number, number, number],
    maxDistanceM = 20,
  ): JoltShapeCastHit {
    const len = Math.hypot(direction[0], direction[1], direction[2]) || 1;
    const dist = Math.max(0.01, maxDistanceM);
    const nx = direction[0] / len;
    const ny = direction[1] / len;
    const nz = direction[2] / len;

    const sphere = this.getOrCreateQuerySphere(radiusM);
    this.scratchRVec3.Set(origin[0], origin[1], origin[2]);
    this.scratchRMat44.SetTranslation(this.scratchRVec3);
    this.scratchVec3.Set(nx * dist, ny * dist, nz * dist);
    const shapeCast = new this.Jolt.RShapeCast(sphere, this.scratchScaleOne, this.scratchRMat44, this.scratchVec3);
    this.scratchRVec3B.Set(0, 0, 0);
    this.scratchShapeCastCollector.Reset();

    this.narrowPhase.CastShape(
      shapeCast,
      this.scratchShapeCastSettings,
      this.scratchRVec3B,
      this.scratchShapeCastCollector,
      this.scratchBpFilter,
      this.scratchObjFilter,
      this.scratchBodyFilter,
      this.scratchShapeFilter,
    );
    this.Jolt.destroy(shapeCast);

    if (!this.scratchShapeCastCollector.HadHit()) {
      return {
        hit: false,
        fraction: 1,
        distance: dist,
        point: [origin[0] + nx * dist, origin[1] + ny * dist, origin[2] + nz * dist],
        normal: [0, 1, 0],
      };
    }

    const hit = this.scratchShapeCastCollector.mHit;
    const f = hit.mFraction;
    const bodyIdNum = hit.mBodyID2.GetIndexAndSequenceNumber();
    const cp = hit.mContactPointOn2;
    const ax = hit.mPenetrationAxis;
    return {
      hit: true,
      entityId: this.bodyNumToEntityId.get(bodyIdNum),
      fraction: f,
      distance: f * dist,
      point: [cp.GetX(), cp.GetY(), cp.GetZ()],
      normal: [ax.GetX(), ax.GetY(), ax.GetZ()],
    };
  }

  sphereOverlap(center: [number, number, number], radiusM: number): JoltOverlapHit[] {
    const sphere = this.getOrCreateQuerySphere(radiusM);
    this.scratchRVec3.Set(center[0], center[1], center[2]);
    this.scratchRMat44.SetTranslation(this.scratchRVec3);
    this.scratchRVec3B.Set(0, 0, 0);
    this.scratchCollideAllCollector.Reset();

    this.narrowPhase.CollideShape(
      sphere,
      this.scratchScaleOne,
      this.scratchRMat44,
      this.scratchCollideSettings,
      this.scratchRVec3B,
      this.scratchCollideAllCollector,
      this.scratchBpFilter,
      this.scratchObjFilter,
      this.scratchBodyFilter,
      this.scratchShapeFilter,
    );

    const out: JoltOverlapHit[] = [];
    const hits = this.scratchCollideAllCollector.mHits;
    const n = hits.size();
    for (let i = 0; i < n; i++) {
      const h = hits.at(i);
      const bodyIdNum = h.mBodyID2.GetIndexAndSequenceNumber();
      const cp = h.mContactPointOn2;
      out.push({
        entityId: this.bodyNumToEntityId.get(bodyIdNum) ?? `body_${bodyIdNum}`,
        bodyIdNum,
        penetrationDepth: h.mPenetrationDepth,
        contactPoint: [cp.GetX(), cp.GetY(), cp.GetZ()],
      });
    }
    return out;
  }

  getStats(): JoltStatsSnapshot {
    const freeMem =
      typeof this.joltInterface.sGetFreeMemory === 'function'
        ? this.joltInterface.sGetFreeMemory()
        : 0;
    const totalMem =
      typeof this.joltInterface.sGetTotalMemory === 'function'
        ? this.joltInterface.sGetTotalMemory()
        : 0;
    return {
      initialized: !this.disposed,
      freeMemoryBytes: freeMem,
      totalMemoryBytes: totalMem,
      usedMemoryBytes: Math.max(0, totalMem - freeMem),
      numBodies: this.physicsSystem.GetNumBodies(),
      activeRigidBodies: this.physicsSystem.GetNumActiveBodies(this.Jolt.EBodyType_RigidBody),
      constraintsCount: this.vehicles.size + this.propConstraints.size,
      charactersCount: this.characters.size,
      vehiclesCount: this.vehicles.size,
      ragdollsCount: this.ragdolls.size,
      propConstraintsCount: this.propConstraints.size,
      stepCount: this.stepCount,
    };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const { Jolt } = this;

    for (const id of Array.from(this.propConstraints.keys())) this.removePropConstraint(id);
    for (const id of Array.from(this.vehicles.keys())) this.removeVehicleController(id);
    for (const id of Array.from(this.ragdolls.keys())) this.removeRagdoll(id);
    for (const id of Array.from(this.characters.keys())) this.removeCharacterController(id);
    for (const id of Array.from(this.rigidBodies.keys())) this.removeRigidBody(id);
    this.hullCapsules.clear();

    for (const s of this.querySphereCache.values()) s.Release();
    this.querySphereCache.clear();

    for (const o of this.extraOwnedObjects) o.release?.();
    this.extraOwnedObjects.length = 0;

    Jolt.destroy(this.scratchShapeFilter);
    Jolt.destroy(this.scratchBodyFilter);
    Jolt.destroy(this.scratchObjFilter);
    Jolt.destroy(this.scratchBpFilter);
    Jolt.destroy(this.scratchExtUpdateSettings);
    Jolt.destroy(this.scratchCollideAllCollector);
    Jolt.destroy(this.scratchCollideSettings);
    Jolt.destroy(this.scratchShapeCastCollector);
    Jolt.destroy(this.scratchShapeCastSettings);
    Jolt.destroy(this.scratchRayCollector);
    Jolt.destroy(this.scratchRaySettings);
    Jolt.destroy(this.scratchRay);
    Jolt.destroy(this.scratchRMat44);
    Jolt.destroy(this.scratchQuatOut);
    Jolt.destroy(this.scratchQuat);
    Jolt.destroy(this.scratchRVec3Out);
    Jolt.destroy(this.scratchRVec3B);
    Jolt.destroy(this.scratchRVec3);
    Jolt.destroy(this.scratchScaleOne);
    Jolt.destroy(this.scratchGravity);
    Jolt.destroy(this.scratchVec3C);
    Jolt.destroy(this.scratchVec3B);
    Jolt.destroy(this.scratchVec3);

    Jolt.destroy(this.joltInterface);
    Jolt.destroy(this.settings);
  }
}
