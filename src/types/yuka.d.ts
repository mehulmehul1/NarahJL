declare module 'yuka' {
  export class Vector3 {
    x: number;
    y: number;
    z: number;
    constructor(x?: number, y?: number, z?: number);
    set(x: number, y: number, z: number): this;
    copy(v: Vector3): this;
    clone(): Vector3;
    distanceTo(v: Vector3): number;
    squaredDistanceTo(v: Vector3): number;
    length(): number;
    subVectors(a: Vector3, b: Vector3): this;
    addVectors(a: Vector3, b: Vector3): this;
    normalize(): this;
    multiplyScalar(s: number): this;
  }

  export class Quaternion {
    x: number;
    y: number;
    z: number;
    w: number;
    constructor(x?: number, y?: number, z?: number, w?: number);
    set(x: number, y: number, z: number, w: number): this;
    copy(q: Quaternion): this;
    fromEuler(x: number, y: number, z: number): this;
  }

  export class GameEntity {
    uuid: string;
    name: string;
    active: boolean;
    position: Vector3;
    rotation: Quaternion;
    scale: Vector3;
    forward: Vector3;
    up: Vector3;
    boundingRadius: number;
    updateOrientation: boolean;
    manager: EntityManager | null;
    constructor();
    start(): this;
    update(delta: number): this;
    resolveReferences(entities: Map<string, GameEntity>): this;
    setRenderComponent(renderComponent: unknown, callback: (entity: this, renderComponent: unknown) => void): this;
    getDirection(result: Vector3): Vector3;
    lookAt(target: Vector3): this;
    toJSON(): Record<string, unknown>;
    fromJSON(json: Record<string, unknown>): this;
  }

  export class MovingEntity extends GameEntity {
    velocity: Vector3;
    maxSpeed: number;
    getSpeed(): number;
    getSpeedSquared(): number;
  }

  export class SteeringBehavior {
    active: boolean;
    weight: number;
    calculate(vehicle: Vehicle, force: Vector3, delta: number): Vector3;
  }

  export class SteeringManager {
    behaviors: SteeringBehavior[];
    add(behavior: SteeringBehavior): this;
    remove(behavior: SteeringBehavior): this;
    clear(): this;
    calculate(delta: number, result: Vector3): Vector3;
  }

  export class Vehicle extends MovingEntity {
    mass: number;
    maxForce: number;
    maxTurnRate: number;
    steering: SteeringManager;
    smoother: unknown;
    neighbors: GameEntity[];
    neighborhoodRadius: number;
    updateNeighborhood: boolean;
    constructor();
  }

  export class ArriveBehavior extends SteeringBehavior {
    target: Vector3;
    deceleration: number;
    tolerance: number;
    constructor(target?: Vector3, deceleration?: number, tolerance?: number);
  }

  export class PursuitBehavior extends SteeringBehavior {
    evader: MovingEntity | null;
    predictionFactor: number;
    constructor(evader?: MovingEntity | null, predictionFactor?: number);
  }

  export class EvadeBehavior extends SteeringBehavior {
    pursuer: MovingEntity | null;
    panicDistance: number;
    predictionFactor: number;
    constructor(pursuer?: MovingEntity | null, panicDistance?: number, predictionFactor?: number);
  }

  export class WanderBehavior extends SteeringBehavior {
    radius: number;
    distance: number;
    jitter: number;
    constructor(radius?: number, distance?: number, jitter?: number);
  }

  export class ObstacleAvoidanceBehavior extends SteeringBehavior {
    obstacles: GameEntity[];
    dBoxMinLength: number;
    brakingWeight: number;
    constructor(obstacles?: GameEntity[]);
  }

  export class OffsetPursuitBehavior extends SteeringBehavior {
    leader: MovingEntity | null;
    offset: Vector3;
    constructor(leader?: MovingEntity | null, offset?: Vector3);
  }

  export class Path {
    loop: boolean;
    constructor();
    add(waypoint: Vector3): this;
    clear(): this;
    current(): Vector3;
    finished(): boolean;
    advance(): void;
  }

  export class FollowPathBehavior extends SteeringBehavior {
    path: Path;
    nextWaypointDistance: number;
    constructor(path?: Path, nextWaypointDistance?: number);
  }

  export class SeparationBehavior extends SteeringBehavior {
    constructor();
  }

  export class AlignmentBehavior extends SteeringBehavior {
    constructor();
  }

  export class CohesionBehavior extends SteeringBehavior {
    constructor();
  }

  export class EntityManager {
    entities: GameEntity[];
    constructor();
    add(entity: GameEntity): this;
    remove(entity: GameEntity): this;
    clear(): this;
    getEntityByName(name: string): GameEntity | null;
    update(delta: number): this;
    toJSON(): Record<string, unknown>;
    fromJSON(json: Record<string, unknown>): this;
  }

  export class Polygon {
    centroid: Vector3;
    constructor();
    fromContour(points: Vector3[]): this;
  }

  export class NavMesh {
    regions: Polygon[];
    mergeConvexRegions: boolean;
    constructor();
    fromPolygons(polygons: Polygon[]): this;
    getRegionForPoint(point: Vector3, epsilon?: number): Polygon | null;
    getClosestRegion(point: Vector3): Polygon | null;
    findPath(from: Vector3, to: Vector3): Vector3[];
  }

  export class MeshGeometry {
    constructor(vertices: Float32Array, indices?: Uint16Array | Uint32Array | null);
  }

  export class Vision {
    owner: GameEntity | null;
    obstacles: GameEntity[];
    range: number;
    fieldOfView: number;
    constructor(owner?: GameEntity | null);
    addObstacle(obstacle: GameEntity): this;
    removeObstacle(obstacle: GameEntity): this;
    visible(point: Vector3): boolean;
  }

  export class MemoryRecord {
    entity: GameEntity | null;
    timeLastSensed: number;
    lastSensedPosition: Vector3;
    timeBecameVisible: number;
    visible: boolean;
  }

  export class MemorySystem {
    owner: GameEntity | null;
    memorySpan: number;
    records: MemoryRecord[];
    constructor(owner?: GameEntity | null);
    getRecord(entity: GameEntity): MemoryRecord;
    createRecord(entity: GameEntity): void;
    deleteRecord(entity: GameEntity): void;
    hasRecord(entity: GameEntity): boolean;
    getValidMemoryRecords(currentTime: number, result?: MemoryRecord[]): MemoryRecord[];
    clear(): void;
  }

  export class FuzzySet {
    representativeValue: number;
    degreeOfMembership: number;
    computeDegreeOfMembership(value: number): number;
  }

  export class LeftShoulderFuzzySet extends FuzzySet {
    constructor(left?: number, midpoint?: number, right?: number);
  }

  export class RightShoulderFuzzySet extends FuzzySet {
    constructor(left?: number, midpoint?: number, right?: number);
  }

  export class TriangularFuzzySet extends FuzzySet {
    constructor(left?: number, midpoint?: number, right?: number);
  }

  export class FuzzyVariable {
    constructor();
    add(fuzzySet: FuzzySet): this;
    fuzzify(value: number): void;
    defuzzifyMaxAv(): number;
    defuzzifyCentroid(samples?: number): number;
  }

  export class FuzzyTerm {}

  export class FuzzyAND extends FuzzyTerm {
    constructor(...terms: FuzzyTerm[]);
  }

  export class FuzzyOR extends FuzzyTerm {
    constructor(...terms: FuzzyTerm[]);
  }

  export class FuzzyRule {
    constructor(antecedent: FuzzyTerm, consequent: FuzzyTerm);
  }

  export class FuzzyModule {
    flvs: Map<string, FuzzyVariable>;
    rules: FuzzyRule[];
    constructor();
    addFLV(name: string, flv: FuzzyVariable): this;
    addRule(rule: FuzzyRule): this;
    fuzzify(name: string, value: number): void;
    defuzzify(name: string, type?: string): number;
  }

  export class Goal<T extends GameEntity = GameEntity> {
    owner: T | null;
    status: number;
    constructor(owner?: T | null);
    activate(): void;
    execute(): void;
    terminate(): void;
    active(): boolean;
    inactive(): boolean;
    completed(): boolean;
    failed(): boolean;
  }

  export class CompositeGoal<T extends GameEntity = GameEntity> extends Goal<T> {
    subgoals: Goal<T>[];
    addSubgoal(goal: Goal<T>): this;
    clearSubgoals(): this;
    executeSubgoals(): number;
  }

  export class GoalEvaluator<T extends GameEntity = GameEntity> {
    characterBias: number;
    constructor(characterBias?: number);
    calculateDesirability(owner: T): number;
    setGoal(owner: T): void;
  }

  export class Think<T extends GameEntity = GameEntity> extends CompositeGoal<T> {
    evaluators: GoalEvaluator<T>[];
    constructor(owner?: T | null);
    addEvaluator(evaluator: GoalEvaluator<T>): this;
    removeEvaluator(evaluator: GoalEvaluator<T>): this;
    arbitrate(): void;
  }

  export class State<T extends GameEntity = GameEntity> {
    enter(entity: T): void;
    execute(entity: T): void;
    exit(entity: T): void;
  }

  export class StateMachine<T extends GameEntity = GameEntity> {
    owner: T | null;
    currentState: State<T> | null;
    previousState: State<T> | null;
    globalState: State<T> | null;
    states: Map<string, State<T>>;
    constructor(owner?: T | null);
    add(id: string, state: State<T>): this;
    changeTo(id: string): this;
    revert(): this;
    update(): this;
    in(id: string): boolean;
  }
}
