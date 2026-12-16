import * as THREE from 'three/webgpu';

export interface CrowdBricksOptions {
  agentCount?: number;
  ringRadiusMinM?: number;
  ringRadiusMaxM?: number;
  silhouetteHeightM?: number;
  fogTint?: string;
  portalCenter?: [number, number, number];
  arenaBounds?: { halfX: number; minZ: number; maxZ: number };
}

export interface CrowdBricksAgent {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  phase: number;
  speed: number;
  scale: number;
  homeAngle: number;
  homeRadius: number;
  dreadMix: number;
}

export interface CrowdBricksStats {
  agentCount: number;
  drawCalls: number;
  activeVisibleCount: number;
}

const _dummyObj = new THREE.Object3D();
const _tmpColor = new THREE.Color();

/**
 * CrowdBricks GPU-Instanced Silhouette System:
 * Renders 32–200+ eerie misty cultist silhouettes in just 4 InstancedMesh draw calls
 * (robed torso+legs, cowled head, left arm, right arm), driven by MotionBricks gait phase,
 * Yuka-style neighbor separation + hero/throne clearance, and atmospheric depth fade.
 */
export class CrowdBricksSystem {
  readonly group = new THREE.Group();
  readonly agents: CrowdBricksAgent[] = [];

  private readonly torsoMesh: THREE.InstancedMesh;
  private readonly headMesh: THREE.InstancedMesh;
  private readonly leftArmMesh: THREE.InstancedMesh;
  private readonly rightArmMesh: THREE.InstancedMesh;
  private readonly sharedMat: THREE.MeshStandardMaterial;
  private readonly portalCenter: [number, number, number];
  private readonly arenaBounds: { halfX: number; minZ: number; maxZ: number };
  private activeVisibleCount = 0;

  constructor(opts: CrowdBricksOptions = {}) {
    const count = Math.max(1, Math.min(512, opts.agentCount ?? 36));
    const h = opts.silhouetteHeightM ?? 1.74;
    const minR = opts.ringRadiusMinM ?? 4.8;
    const maxR = Math.max(minR + 0.5, opts.ringRadiusMaxM ?? 13.5);
    this.portalCenter = opts.portalCenter ?? [0, 0, -25.0];
    this.arenaBounds = opts.arenaBounds ?? { halfX: 11.5, minZ: -31.5, maxZ: 24.0 };

    this.group.name = 'crowdbricks_instanced_group';

    this.sharedMat = new THREE.MeshStandardMaterial({
      color: opts.fogTint ?? '#19211b',
      roughness: 0.92,
      metalness: 0.04,
      transparent: true,
      opacity: 0.88,
      depthWrite: true,
    });

    // Build stylized robed silhouette primitives scaled cleanly to silhouetteHeightM
    const torsoGeo = new THREE.CylinderGeometry(0.16, 0.31, h * 0.68, 8);
    torsoGeo.translate(0, h * 0.34, 0);

    const headGeo = new THREE.SphereGeometry(0.115, 8, 7);
    headGeo.scale(0.92, 1.18, 0.95);
    headGeo.translate(0, h * 0.77, 0);

    const armGeo = new THREE.CapsuleGeometry(0.048, h * 0.28, 3, 6);
    armGeo.translate(0, -h * 0.14, 0);

    this.torsoMesh = new THREE.InstancedMesh(torsoGeo, this.sharedMat, count);
    this.headMesh = new THREE.InstancedMesh(headGeo, this.sharedMat, count);
    this.leftArmMesh = new THREE.InstancedMesh(armGeo, this.sharedMat, count);
    this.rightArmMesh = new THREE.InstancedMesh(armGeo, this.sharedMat, count);

    for (const m of [this.torsoMesh, this.headMesh, this.leftArmMesh, this.rightArmMesh]) {
      m.frustumCulled = false;
      m.castShadow = false;
      m.receiveShadow = true;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.group.add(m);
    }

    // Deterministic Halton-inspired spawn ring around the Dark Portal & chamber mist
    for (let i = 0; i < count; i++) {
      const frac = i / count;
      const jitter = Math.sin(i * 12.9898) * 0.5 + 0.5;
      const angle = frac * Math.PI * 1.45 - Math.PI * 0.725 + (jitter - 0.5) * 0.25;
      const radius = minR + ((i * 0.6180339) % 1) * (maxR - minR);
      const x = Math.max(-this.arenaBounds.halfX, Math.min(this.arenaBounds.halfX, this.portalCenter[0] + Math.sin(angle) * radius * 0.92));
      const z = Math.max(this.arenaBounds.minZ, Math.min(this.arenaBounds.maxZ, this.portalCenter[2] + Math.cos(angle) * radius));
      this.agents.push({
        x,
        y: 0,
        z,
        vx: Math.sin(i * 1.7) * 0.4,
        vz: Math.cos(i * 2.1) * 0.4,
        yaw: angle + Math.PI,
        phase: (i * 0.43) % (Math.PI * 2),
        speed: 0.75 + (jitter * 0.65),
        scale: 0.92 + jitter * 0.18,
        homeAngle: angle,
        homeRadius: radius,
        dreadMix: 0,
      });
    }
    this.syncMatrices(0, 1);
  }

  /**
   * Advances confused misty silhouette steering + separation + MotionBricks gait phase.
   */
  update(
    timeSec: number,
    dt: number,
    visibilityEnvelope: number,
    focusWorldPos?: [number, number, number],
  ): void {
    const env = Math.max(0, Math.min(1, visibilityEnvelope));
    this.group.visible = env > 0.01;
    if (!this.group.visible) {
      this.activeVisibleCount = 0;
      return;
    }
    this.sharedMat.opacity = Math.min(0.88, env * 0.88);
    const clampedDt = Math.max(1 / 120, Math.min(0.05, dt));
    const n = this.agents.length;
    const focusX = focusWorldPos ? focusWorldPos[0] : 0;
    const focusZ = focusWorldPos ? focusWorldPos[2] : -6.2;

    for (let i = 0; i < n; i++) {
      const a = this.agents[i];
      // 1. Confused wandering swirl around assigned portal sector
      const wanderYaw = Math.sin(timeSec * 0.48 + i * 1.37) * 1.45 + Math.cos(timeSec * 0.27 + i * 2.11) * 0.85;
      const targetX = this.portalCenter[0] + Math.sin(a.homeAngle + Math.sin(timeSec * 0.21 + i) * 0.35) * a.homeRadius * 0.88;
      const targetZ = this.portalCenter[2] + Math.cos(a.homeAngle + Math.cos(timeSec * 0.19 + i) * 0.3) * a.homeRadius;

      let ax = (targetX - a.x) * 0.35 + Math.sin(wanderYaw) * 0.55;
      let az = (targetZ - a.z) * 0.35 + Math.cos(wanderYaw) * 0.55;

      // 2. Yuka-style neighbor separation + hero/throne clearance ring (never clip heroes or camera center!)
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const b = this.agents[j];
        const dx = a.x - b.x;
        const dz = a.z - b.z;
        const d2 = dx * dx + dz * dz;
        if (d2 > 1e-4 && d2 < 2.25) {
          const inv = 1 / Math.sqrt(d2);
          const push = (1.5 - d2 * inv) * 1.6;
          ax += dx * inv * push;
          az += dz * inv * push;
        }
      }

      // Keep minimum 2.3m clearance from active focal hero position
      const fdx = a.x - focusX;
      const fdz = a.z - focusZ;
      const fd = Math.hypot(fdx, fdz);
      if (fd > 0.01 && fd < 2.4) {
        const rep = (2.4 - fd) * 2.4;
        ax += (fdx / fd) * rep;
        az += (fdz / fd) * rep;
      }

      a.vx = (a.vx + ax * clampedDt) * 0.92;
      a.vz = (a.vz + az * clampedDt) * 0.92;
      const spd = Math.hypot(a.vx, a.vz);
      if (spd > a.speed) {
        a.vx = (a.vx / spd) * a.speed;
        a.vz = (a.vz / spd) * a.speed;
      }

      a.x = Math.max(-this.arenaBounds.halfX, Math.min(this.arenaBounds.halfX, a.x + a.vx * clampedDt));
      a.z = Math.max(this.arenaBounds.minZ, Math.min(this.arenaBounds.maxZ, a.z + a.vz * clampedDt));

      // Occasionally snap head/torso toward focus witness/explorer with eerie dread
      const lookYaw = Math.atan2(focusX - a.x, focusZ - a.z);
      const moveYaw = spd > 0.08 ? Math.atan2(a.vx, a.vz) : lookYaw;
      a.dreadMix = 0.5 + 0.5 * Math.sin(timeSec * 0.65 + i * 1.73);
      const targetYaw = moveYaw + Math.sin(lookYaw - moveYaw) * a.dreadMix * 0.65;
      const diff = Math.atan2(Math.sin(targetYaw - a.yaw), Math.cos(targetYaw - a.yaw));
      a.yaw += diff * Math.min(1, clampedDt * 3.5);
      a.phase += Math.max(0.4, spd * 2.4) * clampedDt;
    }

    this.syncMatrices(timeSec, env);
  }

  private syncMatrices(timeSec: number, env: number): void {
    const n = this.agents.length;
    const h = 1.74;
    let visible = 0;

    for (let i = 0; i < n; i++) {
      const a = this.agents[i];
      const bob = Math.abs(Math.sin(a.phase)) * 0.045;
      const sway = Math.sin(a.phase * 0.5 + i) * 0.06;
      const armSwing = Math.sin(a.phase) * 0.38;

      // Torso + robe
      _dummyObj.position.set(a.x, a.y + bob, a.z);
      _dummyObj.rotation.set(sway * 0.6, a.yaw, sway);
      _dummyObj.scale.setScalar(a.scale);
      _dummyObj.updateMatrix();
      this.torsoMesh.setMatrixAt(i, _dummyObj.matrix);

      // Cowled head with eerie confused tilt
      _dummyObj.position.set(a.x, a.y + bob, a.z);
      _dummyObj.rotation.set(Math.sin(timeSec * 1.4 + i) * 0.14, a.yaw + Math.sin(timeSec * 0.9 + i) * 0.25, sway * 1.4);
      _dummyObj.scale.setScalar(a.scale);
      _dummyObj.updateMatrix();
      this.headMesh.setMatrixAt(i, _dummyObj.matrix);

      const cosY = Math.cos(a.yaw);
      const sinY = Math.sin(a.yaw);
      const shoulderOffset = 0.22 * a.scale;
      const shoulderY = a.y + bob + h * 0.61 * a.scale;

      // Left arm
      _dummyObj.position.set(a.x + cosY * shoulderOffset, shoulderY, a.z - sinY * shoulderOffset);
      _dummyObj.rotation.set(armSwing, a.yaw, 0.12);
      _dummyObj.scale.setScalar(a.scale);
      _dummyObj.updateMatrix();
      this.leftArmMesh.setMatrixAt(i, _dummyObj.matrix);

      // Right arm
      _dummyObj.position.set(a.x - cosY * shoulderOffset, shoulderY, a.z + sinY * shoulderOffset);
      _dummyObj.rotation.set(-armSwing, a.yaw, -0.12);
      _dummyObj.scale.setScalar(a.scale);
      _dummyObj.updateMatrix();
      this.rightArmMesh.setMatrixAt(i, _dummyObj.matrix);

      // Per-instance subtle moss/mist depth shading
      const shade = 0.45 + 0.55 * (1 - Math.min(1, i / Math.max(1, n)));
      _tmpColor.setRGB(0.08 * shade, (0.14 + a.dreadMix * 0.04) * shade, 0.10 * shade);
      this.torsoMesh.setColorAt(i, _tmpColor);
      visible++;
    }

    this.torsoMesh.instanceMatrix.needsUpdate = true;
    this.headMesh.instanceMatrix.needsUpdate = true;
    this.leftArmMesh.instanceMatrix.needsUpdate = true;
    this.rightArmMesh.instanceMatrix.needsUpdate = true;
    if (this.torsoMesh.instanceColor) this.torsoMesh.instanceColor.needsUpdate = true;
    this.activeVisibleCount = env > 0.01 ? visible : 0;
  }

  getStats(): CrowdBricksStats {
    return {
      agentCount: this.agents.length,
      drawCalls: 4,
      activeVisibleCount: this.activeVisibleCount,
    };
  }

  dispose(): void {
    for (const m of [this.torsoMesh, this.headMesh, this.leftArmMesh, this.rightArmMesh]) {
      m.geometry.dispose();
    }
    this.sharedMat.dispose();
  }
}
