import * as THREE from 'three/webgpu';
import * as YUKA from 'yuka';
import type { EventBus } from '../../engine/ecs/EventBus';
import type { UnifiedCollisionWorld } from '../../engine/physics/UnifiedCollisionWorld';

export type SteeringBehaviorType =
  | 'arrive'
  | 'pursuit'
  | 'evade'
  | 'wander'
  | 'obstacleAvoidance'
  | 'offsetPursuit'
  | 'followPath'
  | 'flocking';

export interface NavMeshBuildOptions {
  boundsMin: [number, number, number];
  boundsMax: [number, number, number];
  cellSizeM?: number;
  agentRadiusM?: number;
  obstacles?: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
}

export interface CreateAiAgentOptions {
  id: string;
  position: [number, number, number];
  maxSpeedMps?: number;
  maxForce?: number;
  behaviors?: SteeringBehaviorType[];
  targetEntityId?: string;
  patrolWaypoints?: [number, number, number][];
  object3D?: THREE.Object3D;
  vision?: {
    fovDeg: number;
    rangeM: number;
    memorySpanSec: number;
    eyeHeightM?: number;
  };
  fuzzyProfile?: 'sentinel' | 'companion' | 'cultist_dread';
  initialState?: string;
}

class PatrolGoal extends YUKA.Goal<YUKA.Vehicle> {
  override activate(): void {
    this.status = 1;
  }
  override execute(): void {
    this.status = 1;
  }
}

class ApproachGoal extends YUKA.Goal<YUKA.Vehicle> {
  override activate(): void {
    this.status = 1;
  }
  override execute(): void {
    this.status = 1;
  }
}

class PatrolEvaluator extends YUKA.GoalEvaluator<YUKA.Vehicle> {
  private readonly getDesire: () => number;
  constructor(bias: number, getDesire: () => number) {
    super(bias);
    this.getDesire = getDesire;
  }
  override calculateDesirability(): number {
    return this.getDesire();
  }
  override setGoal(owner: YUKA.Vehicle): void {
    if (owner && 'brain' in owner) {
      const think = (owner as unknown as { brain: YUKA.Think<YUKA.Vehicle> }).brain;
      if (!(think.subgoals[0] instanceof PatrolGoal)) {
        think.clearSubgoals();
        think.addSubgoal(new PatrolGoal(owner));
      }
    }
  }
}

class ApproachEvaluator extends YUKA.GoalEvaluator<YUKA.Vehicle> {
  private readonly getDesire: () => number;
  constructor(bias: number, getDesire: () => number) {
    super(bias);
    this.getDesire = getDesire;
  }
  override calculateDesirability(): number {
    return this.getDesire();
  }
  override setGoal(owner: YUKA.Vehicle): void {
    if (owner && 'brain' in owner) {
      const think = (owner as unknown as { brain: YUKA.Think<YUKA.Vehicle> }).brain;
      if (!(think.subgoals[0] instanceof ApproachGoal)) {
        think.clearSubgoals();
        think.addSubgoal(new ApproachGoal(owner));
      }
    }
  }
}

class NamedAgentState extends YUKA.State<YUKA.GameEntity> {
  readonly id: string;
  constructor(id: string) {
    super();
    this.id = id;
  }
  override enter(): void {}
  override execute(): void {}
  override exit(): void {}
}

export interface ManagedAiAgent {
  id: string;
  vehicle: YUKA.Vehicle;
  behaviors: SteeringBehaviorType[];
  targetEntityId?: string;
  arriveBehavior?: YUKA.ArriveBehavior;
  pursuitBehavior?: YUKA.PursuitBehavior;
  evadeBehavior?: YUKA.EvadeBehavior;
  offsetPursuitBehavior?: YUKA.OffsetPursuitBehavior;
  vision?: YUKA.Vision;
  memory?: YUKA.MemorySystem;
  fuzzyModule?: YUKA.FuzzyModule;
  brain?: YUKA.Think<YUKA.Vehicle>;
  stateMachine?: YUKA.StateMachine<YUKA.GameEntity>;
  currentStateName: string;
  lastAlertScore: number;
  visibleTargetIds: string[];
  object3D?: THREE.Object3D;
}

export interface YukaSnapshot {
  navMeshRegionCount: number;
  agentCount: number;
  agents: Array<{
    id: string;
    position: [number, number, number];
    velocity: [number, number, number];
    state: string;
    alertScore: number;
    visibleTargets: string[];
  }>;
  entityManagerJson: Record<string, unknown>;
}

/**
 * Yuka Game AI Engine wrapper providing NavMesh pathfinding, 8 SteeringBehaviors,
 * Vision + MemorySystem perception, FuzzyModule + Think goal arbitration, StateMachine,
 * and full JSON state serialization.
 */
export class YukaSystem {
  readonly entityManager = new YUKA.EntityManager();
  readonly obstacles: YUKA.GameEntity[] = [];
  navMesh: YUKA.NavMesh | null = null;

  private readonly agents = new Map<string, ManagedAiAgent>();
  private readonly eventBus?: EventBus;
  private collisionWorld?: UnifiedCollisionWorld | null;
  private elapsedSec = 0;

  // Reusable scratch vectors
  private readonly tmpFrom = new YUKA.Vector3();
  private readonly tmpTo = new YUKA.Vector3();
  private readonly tmpTargetPos = new YUKA.Vector3();

  constructor(opts?: { eventBus?: EventBus; collisionWorld?: UnifiedCollisionWorld | null }) {
    this.eventBus = opts?.eventBus;
    this.collisionWorld = opts?.collisionWorld ?? null;
  }

  attachCollisionWorld(colWorld: UnifiedCollisionWorld | null): void {
    this.collisionWorld = colWorld;
    this.obstacles.length = 0;
    if (!colWorld) return;
    for (const col of colWorld.listStatics()) {
      if (!col.enabled || col.layer === 'floor') continue;
      if (col.shape.kind === 'box') {
        const obs = new YUKA.GameEntity();
        obs.name = col.id;
        obs.position.set(
          (col.shape.min[0] + col.shape.max[0]) * 0.5,
          (col.shape.min[1] + col.shape.max[1]) * 0.5,
          (col.shape.min[2] + col.shape.max[2]) * 0.5,
        );
        obs.boundingRadius =
          Math.max(col.shape.max[0] - col.shape.min[0], col.shape.max[2] - col.shape.min[2]) * 0.5 + 0.2;
        this.obstacles.push(obs);
      } else if (col.shape.kind === 'sphere') {
        const obs = new YUKA.GameEntity();
        obs.name = col.id;
        obs.position.set(col.shape.center[0], col.shape.center[1], col.shape.center[2]);
        obs.boundingRadius = col.shape.radius + 0.2;
        this.obstacles.push(obs);
      }
    }
  }

  /**
   * Builds a connected Yuka NavMesh polygon grid over walkable XZ cells outside static obstacles.
   */
  buildNavMesh(opts: NavMeshBuildOptions): number {
    const cell = Math.max(0.4, opts.cellSizeM ?? 1.5);
    const pad = Math.max(0.05, opts.agentRadiusM ?? 0.35);
    const minX = opts.boundsMin[0];
    const maxX = opts.boundsMax[0];
    const minZ = opts.boundsMin[2];
    const maxZ = opts.boundsMax[2];
    const groundY = Math.max(0, opts.boundsMin[1]);

    const obstacleBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [
      ...(opts.obstacles ?? []),
    ];
    if (this.collisionWorld) {
      for (const col of this.collisionWorld.listStatics()) {
        if (!col.enabled || col.layer === 'floor') continue;
        if (col.shape.kind === 'box') {
          obstacleBoxes.push({
            minX: col.shape.min[0] - pad,
            maxX: col.shape.max[0] + pad,
            minZ: col.shape.min[2] - pad,
            maxZ: col.shape.max[2] + pad,
          });
        } else if (col.shape.kind === 'sphere') {
          obstacleBoxes.push({
            minX: col.shape.center[0] - col.shape.radius - pad,
            maxX: col.shape.center[0] + col.shape.radius + pad,
            minZ: col.shape.center[2] - col.shape.radius - pad,
            maxZ: col.shape.center[2] + col.shape.radius + pad,
          });
        }
      }
    }

    const polygons: YUKA.Polygon[] = [];
    for (let x = minX; x < maxX - 1e-4; x += cell) {
      const x1 = Math.min(maxX, x + cell);
      for (let z = minZ; z < maxZ - 1e-4; z += cell) {
        const z1 = Math.min(maxZ, z + cell);
        const cx = (x + x1) * 0.5;
        const cz = (z + z1) * 0.5;
        const blocked = obstacleBoxes.some(
          (b) => cx >= b.minX && cx <= b.maxX && cz >= b.minZ && cz <= b.maxZ,
        );
        if (blocked) continue;
        // CCW in XZ plane -> upward (+Y) polygon normal
        const poly = new YUKA.Polygon().fromContour([
          new YUKA.Vector3(x, groundY, z),
          new YUKA.Vector3(x, groundY, z1),
          new YUKA.Vector3(x1, groundY, z1),
          new YUKA.Vector3(x1, groundY, z),
        ]);
        polygons.push(poly);
      }
    }

    const nm = new YUKA.NavMesh();
    nm.mergeConvexRegions = false;
    if (polygons.length > 0) {
      nm.fromPolygons(polygons);
    }
    this.navMesh = nm;
    return polygons.length;
  }

  findNavPath(from: [number, number, number], to: [number, number, number]): [number, number, number][] {
    if (!this.navMesh || this.navMesh.regions.length === 0) {
      return [from, to];
    }
    this.tmpFrom.set(from[0], from[1], from[2]);
    this.tmpTo.set(to[0], to[1], to[2]);

    const startReg = this.navMesh.getClosestRegion(this.tmpFrom);
    const endReg = this.navMesh.getClosestRegion(this.tmpTo);
    const qStart = startReg
      ? new YUKA.Vector3(startReg.centroid.x, from[1], startReg.centroid.z)
      : this.tmpFrom;
    const qEnd = endReg
      ? new YUKA.Vector3(endReg.centroid.x, to[1], endReg.centroid.z)
      : this.tmpTo;

    const raw = this.navMesh.findPath(qStart, qEnd);
    if (!raw || raw.length === 0) {
      return [from, to];
    }
    const pts: [number, number, number][] = raw.map((v) => [v.x, v.y, v.z]);
    pts[0] = from;
    if (pts.length > 1) pts[pts.length - 1] = to;
    return pts;
  }

  hasLineOfSight(a: [number, number, number], b: [number, number, number]): boolean {
    if (!this.collisionWorld) return true;
    const steps = 10;
    const probe = new THREE.Vector3();
    const push = new THREE.Vector3();
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      probe.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
      const res = this.collisionWorld.resolveSphereAgainstSet(probe, 0.1, push, { checkHulls: false });
      if (res.hit && res.hitSource !== 'floor_plane' && !(res.hitSource ?? '').includes('floor')) {
        return false;
      }
    }
    return true;
  }

  createAgent(opts: CreateAiAgentOptions): ManagedAiAgent {
    if (this.agents.has(opts.id)) {
      this.removeAgent(opts.id);
    }

    const vehicle = new YUKA.Vehicle();
    vehicle.name = opts.id;
    vehicle.position.set(opts.position[0], opts.position[1], opts.position[2]);
    vehicle.maxSpeed = opts.maxSpeedMps ?? 2.6;
    vehicle.maxForce = opts.maxForce ?? 12.0;
    vehicle.boundingRadius = 0.42;
    vehicle.neighborhoodRadius = 4.5;
    vehicle.updateNeighborhood = true;

    const behaviors = opts.behaviors ?? ['wander', 'obstacleAvoidance'];
    const agent: ManagedAiAgent = {
      id: opts.id,
      vehicle,
      behaviors,
      targetEntityId: opts.targetEntityId,
      currentStateName: opts.initialState ?? 'idle',
      lastAlertScore: 0,
      visibleTargetIds: [],
      object3D: opts.object3D,
    };

    for (const b of behaviors) {
      if (b === 'arrive') {
        const arrive = new YUKA.ArriveBehavior(new YUKA.Vector3(opts.position[0], opts.position[1], opts.position[2]), 1.6, 0.25);
        agent.arriveBehavior = arrive;
        vehicle.steering.add(arrive);
      } else if (b === 'pursuit') {
        const pursuit = new YUKA.PursuitBehavior(null, 1.0);
        agent.pursuitBehavior = pursuit;
        vehicle.steering.add(pursuit);
      } else if (b === 'evade') {
        const evade = new YUKA.EvadeBehavior(null, 8.0, 1.0);
        agent.evadeBehavior = evade;
        vehicle.steering.add(evade);
      } else if (b === 'wander') {
        const wander = new YUKA.WanderBehavior(1.4, 2.8, 1.2);
        wander.weight = 0.7;
        vehicle.steering.add(wander);
      } else if (b === 'obstacleAvoidance') {
        const obsAvoid = new YUKA.ObstacleAvoidanceBehavior(this.obstacles);
        obsAvoid.weight = 1.6;
        vehicle.steering.add(obsAvoid);
      } else if (b === 'offsetPursuit') {
        const offsetP = new YUKA.OffsetPursuitBehavior(null, new YUKA.Vector3(1.2, 0, -1.5));
        agent.offsetPursuitBehavior = offsetP;
        vehicle.steering.add(offsetP);
      } else if (b === 'followPath') {
        const path = new YUKA.Path();
        path.loop = true;
        const wps = opts.patrolWaypoints && opts.patrolWaypoints.length > 0
          ? opts.patrolWaypoints
          : [opts.position, [opts.position[0] + 2.5, opts.position[1], opts.position[2] + 2.5]];
        for (const wp of wps) path.add(new YUKA.Vector3(wp[0], wp[1], wp[2]));
        const follow = new YUKA.FollowPathBehavior(path, 0.75);
        vehicle.steering.add(follow);
      } else if (b === 'flocking') {
        const sep = new YUKA.SeparationBehavior();
        sep.weight = 1.35;
        const ali = new YUKA.AlignmentBehavior();
        ali.weight = 0.55;
        const coh = new YUKA.CohesionBehavior();
        coh.weight = 0.45;
        vehicle.steering.add(sep);
        vehicle.steering.add(ali);
        vehicle.steering.add(coh);
      }
    }

    if (opts.vision) {
      const vision = new YUKA.Vision(vehicle);
      vision.fieldOfView = (opts.vision.fovDeg * Math.PI) / 180;
      vision.range = opts.vision.rangeM;
      const memory = new YUKA.MemorySystem(vehicle);
      memory.memorySpan = opts.vision.memorySpanSec;
      agent.vision = vision;
      agent.memory = memory;
    }

    if (opts.fuzzyProfile) {
      const fm = new YUKA.FuzzyModule();
      const distFlv = new YUKA.FuzzyVariable();
      const close = new YUKA.LeftShoulderFuzzySet(0, 3, 7);
      const mid = new YUKA.TriangularFuzzySet(3, 7, 13);
      const far = new YUKA.RightShoulderFuzzySet(7, 13, 25);
      distFlv.add(close).add(mid).add(far);
      fm.addFLV('distance', distFlv);

      const alertFlv = new YUKA.FuzzyVariable();
      const calm = new YUKA.LeftShoulderFuzzySet(0, 15, 40);
      const wary = new YUKA.TriangularFuzzySet(20, 50, 80);
      const high = new YUKA.RightShoulderFuzzySet(60, 85, 100);
      alertFlv.add(calm).add(wary).add(high);
      fm.addFLV('alertness', alertFlv);

      fm.addRule(new YUKA.FuzzyRule(close, high));
      fm.addRule(new YUKA.FuzzyRule(mid, wary));
      fm.addRule(new YUKA.FuzzyRule(far, calm));
      agent.fuzzyModule = fm;

      const brain = new YUKA.Think<YUKA.Vehicle>(vehicle);
      (vehicle as unknown as { brain: YUKA.Think<YUKA.Vehicle> }).brain = brain;
      brain.addEvaluator(new PatrolEvaluator(0.8, () => Math.max(0.1, 1 - agent.lastAlertScore / 100)));
      brain.addEvaluator(new ApproachEvaluator(1.1, () => agent.lastAlertScore / 100));
      agent.brain = brain;

      const fsm = new YUKA.StateMachine<YUKA.GameEntity>(vehicle);
      fsm.add('idle', new NamedAgentState('idle'));
      fsm.add('patrol', new NamedAgentState('patrol'));
      fsm.add('alert', new NamedAgentState('alert'));
      fsm.add('flee', new NamedAgentState('flee'));
      fsm.changeTo(opts.initialState ?? 'idle');
      agent.stateMachine = fsm;
    }

    this.entityManager.add(vehicle);
    this.agents.set(opts.id, agent);
    return agent;
  }

  setAgentTargetPoint(agentId: string, point: [number, number, number]): void {
    const a = this.agents.get(agentId);
    if (!a) return;
    if (a.arriveBehavior) {
      a.arriveBehavior.target.set(point[0], point[1], point[2]);
    }
  }

  getAgent(id: string): ManagedAiAgent | undefined {
    return this.agents.get(id);
  }

  removeAgent(id: string): void {
    const a = this.agents.get(id);
    if (!a) return;
    this.entityManager.remove(a.vehicle);
    this.agents.delete(id);
  }

  update(dt: number, worldBoundsHalf?: { x: number; z: number }): void {
    const clampedDt = Math.max(1 / 240, Math.min(0.05, dt));
    this.elapsedSec += clampedDt;

    // Resolve pursuit/evade/offsetPursuit references dynamically
    for (const a of this.agents.values()) {
      const target = a.targetEntityId ? this.agents.get(a.targetEntityId)?.vehicle ?? null : null;
      if (a.pursuitBehavior) a.pursuitBehavior.evader = target;
      if (a.evadeBehavior) a.evadeBehavior.pursuer = target;
      if (a.offsetPursuitBehavior) a.offsetPursuitBehavior.leader = target;
      if (a.arriveBehavior && target) {
        a.arriveBehavior.target.copy(target.position);
      }
    }

    this.entityManager.update(clampedDt);

    for (const a of this.agents.values()) {
      // Optional soft arena clamping
      if (worldBoundsHalf) {
        if (Math.abs(a.vehicle.position.x) > worldBoundsHalf.x) {
          a.vehicle.position.x = Math.sign(a.vehicle.position.x) * worldBoundsHalf.x;
          a.vehicle.velocity.x *= -0.75;
        }
        if (Math.abs(a.vehicle.position.z) > worldBoundsHalf.z) {
          a.vehicle.position.z = Math.sign(a.vehicle.position.z) * worldBoundsHalf.z;
          a.vehicle.velocity.z *= -0.75;
        }
      }

      // Vision + MemorySystem update against other agents
      if (a.vision && a.memory) {
        a.visibleTargetIds.length = 0;
        let closestDist = 999;
        for (const other of this.agents.values()) {
          if (other.id === a.id) continue;
          this.tmpTargetPos.copy(other.vehicle.position);
          const inCone = a.vision.visible(this.tmpTargetPos);
          const losClear = inCone
            ? this.hasLineOfSight(
                [a.vehicle.position.x, a.vehicle.position.y + 1.5, a.vehicle.position.z],
                [other.vehicle.position.x, other.vehicle.position.y + 1.5, other.vehicle.position.z],
              )
            : false;
          if (!a.memory.hasRecord(other.vehicle)) {
            a.memory.createRecord(other.vehicle);
          }
          const rec = a.memory.getRecord(other.vehicle);
          rec.timeLastSensed = this.elapsedSec;
          rec.lastSensedPosition.copy(other.vehicle.position);
          rec.visible = losClear;
          if (losClear && rec.timeBecameVisible <= 0) {
            rec.timeBecameVisible = this.elapsedSec;
          }
          if (losClear) {
            a.visibleTargetIds.push(other.id);
            const d = a.vehicle.position.distanceTo(other.vehicle.position);
            if (d < closestDist) closestDist = d;
          }
        }

        if (a.fuzzyModule) {
          a.fuzzyModule.fuzzify('distance', Math.min(24, closestDist));
          a.lastAlertScore = a.fuzzyModule.defuzzify('alertness');
        }
      }

      if (a.brain && a.stateMachine) {
        a.brain.arbitrate();
        const nextState = a.lastAlertScore >= 55 ? 'alert' : a.vehicle.getSpeed() > 0.25 ? 'patrol' : 'idle';
        if (nextState !== a.currentStateName) {
          a.currentStateName = nextState;
          a.stateMachine.changeTo(nextState);
          this.eventBus?.emit('ai:stateChanged', {
            agentId: a.id,
            state: nextState,
            alertScore: a.lastAlertScore,
          });
        }
        a.stateMachine.update();
      }

      if (a.object3D) {
        a.object3D.position.set(a.vehicle.position.x, a.vehicle.position.y, a.vehicle.position.z);
        a.object3D.quaternion.set(
          a.vehicle.rotation.x,
          a.vehicle.rotation.y,
          a.vehicle.rotation.z,
          a.vehicle.rotation.w,
        );
      }
    }
  }

  toJSON(): YukaSnapshot {
    const agentsOut: YukaSnapshot['agents'] = [];
    for (const a of this.agents.values()) {
      agentsOut.push({
        id: a.id,
        position: [a.vehicle.position.x, a.vehicle.position.y, a.vehicle.position.z],
        velocity: [a.vehicle.velocity.x, a.vehicle.velocity.y, a.vehicle.velocity.z],
        state: a.currentStateName,
        alertScore: a.lastAlertScore,
        visibleTargets: [...a.visibleTargetIds],
      });
    }
    return {
      navMeshRegionCount: this.navMesh?.regions.length ?? 0,
      agentCount: this.agents.size,
      agents: agentsOut,
      entityManagerJson: this.entityManager.toJSON(),
    };
  }

  fromJSON(snapshot: YukaSnapshot): void {
    for (const saved of snapshot.agents) {
      const existing = this.agents.get(saved.id);
      if (!existing) continue;
      existing.vehicle.position.set(saved.position[0], saved.position[1], saved.position[2]);
      existing.vehicle.velocity.set(saved.velocity[0], saved.velocity[1], saved.velocity[2]);
      existing.currentStateName = saved.state;
      existing.lastAlertScore = saved.alertScore;
      existing.visibleTargetIds = [...saved.visibleTargets];
      existing.stateMachine?.changeTo(saved.state);
      if (existing.object3D) {
        existing.object3D.position.set(saved.position[0], saved.position[1], saved.position[2]);
      }
    }
  }

  dispose(): void {
    this.agents.clear();
    this.entityManager.clear();
    this.obstacles.length = 0;
    this.navMesh = null;
  }
}
