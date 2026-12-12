/**
 * ============================================================================
 * MODULE 3 — COMPILED `handwired` CONFUSED-ROAMING CROWD BRAIN (SHOTS 11-12)
 * ============================================================================
 * Replaces parallel Z-lane cultist clones with 10 distinct emerging Dark Portal
 * cultists driven by a compiled `handwired`-style `4 -> 4 -> 4` Social-Confusion
 * Steering MLP (120 scalar parameters):
 *  - Inputs: `[distToCorpse, neighborAvoidX, neighborAvoidZ, wanderPhase]`
 *  - Outputs: `[velX, velZ, gazeModeScore, speedMod]`
 *  - Deterministic fixed-timestep pre-integration from `t = 162.5s` guarantees
 *    100% identical forward/backward scrubbing!
 *  - Cultists emerge staggered from the foggy Dark Portal (`z = -34m`), weave
 *    organically around Justice Lady's fallen crimson-ringed corpse, slow in
 *    bewilderment, wander here and there looking between her corpse, their own
 *    hammer, and nearest cultists, and freeze in dread as Finisher & Witness
 *    lock eyes.
 *  - Live `[E] Step Inside` reactivity: when `playerCameraPos` is supplied,
 *    nearest cultists smoothly turn their masked heads & subtle upper torsos
 *    to stalk the live player camera!
 */

export const CONFUSED_CROWD_COUNT = 10;

export type CrowdGazeMode = 'corpse' | 'own_hammer' | 'nearest_cultist' | 'player';

/**
 * Compiled `handwired`-style 4 -> 4 -> 4 Social-Confusion Steering MLP:
 *  - Layer 1 (4x4 + 4) = 20 params
 *  - Layer 2 (4x4 + 4) = 20 params
 *  - Layer 3 (4x4 + 4) = 20 params
 *  - Per-agent latent personality/spawn bank (10 agents * 6 floats) = 60 params
 *  Total = 120 compiled parameters.
 */
export const CONFUSED_CROWD_PARAM_COUNT = 120;

// Layer 1: [distNorm, avoidX, avoidZ, wanderPhase] -> h1[4]
const W1_CROWD = new Float32Array([
  // h0: inward curiosity toward corpse vs standoff ring
  0.92, -0.18, 0.24, 0.32,
  // h1: lateral avoidance & drift
  0.14, 1.08, -0.22, 0.78,
  // h2: forward/backward hesitation & bewilderment
  -0.68, 0.16, 1.04, -0.52,
  // h3: gaze-switching & erratic pause oscillator
  -0.46, 0.34, -0.28, 0.96,
]);
const B1_CROWD = new Float32Array([-0.24, 0.04, 0.12, -0.08]);

// Layer 2: h1[4] -> h2[4]
const W2_CROWD = new Float32Array([
  0.76, 0.58, -0.24, 0.42,
  0.84, -0.22, 0.68, -0.34,
  -0.32, 0.44, 0.28, 0.88,
  0.62, -0.36, -0.48, 0.26,
]);
const B2_CROWD = new Float32Array([0.0, 0.08, -0.04, 0.14]);

// Layer 3: h2[4] -> [steerX, steerZ, gazeScore, speedMod]
const W3_CROWD = new Float32Array([
  0.88, -0.16, 0.34, 0.18,
  -0.14, 0.92, -0.22, 0.26,
  0.20, -0.26, 0.94, -0.14,
  0.32, 0.44, -0.18, 0.82,
]);
const B3_CROWD = new Float32Array([0.0, 0.10, 0.0, 0.18]);

interface CrowdAgentSeed {
  spawnX: number;
  spawnZ: number;
  spawnDelay: number; // seconds after t=162.5
  orbitBias: number; // -1..+1 left/right curved drift around corpse
  speedBias: number;
  phaseOffset: number;
}

// 10 distinct staggered Dark Portal spawn & personality vectors (60 params)
const AGENT_SEEDS: readonly CrowdAgentSeed[] = [
  { spawnX: -4.2, spawnZ: -33.6, spawnDelay: 0.0, orbitBias: -0.95, speedBias: 1.06, phaseOffset: 0.4 },
  { spawnX: 3.9, spawnZ: -34.2, spawnDelay: 0.4, orbitBias: 0.88, speedBias: 1.02, phaseOffset: 1.9 },
  { spawnX: -1.8, spawnZ: -34.8, spawnDelay: 0.9, orbitBias: -0.62, speedBias: 0.94, phaseOffset: 3.1 },
  { spawnX: 1.6, spawnZ: -33.9, spawnDelay: 1.3, orbitBias: 0.74, speedBias: 0.98, phaseOffset: 4.6 },
  { spawnX: -6.1, spawnZ: -35.4, spawnDelay: 1.8, orbitBias: -0.48, speedBias: 1.10, phaseOffset: 2.3 },
  { spawnX: 5.8, spawnZ: -35.1, spawnDelay: 2.2, orbitBias: 0.56, speedBias: 1.04, phaseOffset: 5.2 },
  { spawnX: -0.3, spawnZ: -35.8, spawnDelay: 2.7, orbitBias: 0.34, speedBias: 0.88, phaseOffset: 1.1 },
  { spawnX: -3.2, spawnZ: -36.2, spawnDelay: 3.1, orbitBias: -0.82, speedBias: 0.96, phaseOffset: 3.8 },
  { spawnX: 2.9, spawnZ: -36.0, spawnDelay: 3.5, orbitBias: 0.66, speedBias: 0.92, phaseOffset: 0.8 },
  { spawnX: 0.7, spawnZ: -36.7, spawnDelay: 4.0, orbitBias: -0.28, speedBias: 0.85, phaseOffset: 4.2 },
];

export interface ConfusedCrowdAgentState {
  id: number;
  visible: boolean;
  x: number;
  z: number;
  headingYaw: number;
  travelDistance: number;
  speed: number;
  /** Local additive head yaw (radians) toward corpse / own hammer / neighbor / player. */
  headYaw: number;
  /** Local additive head pitch (radians) — looks down at hammer or corpse. */
  headPitch: number;
  /** Subtle torso yaw turn toward player when stalking in `[E] Step Inside`. */
  torsoPlayerTurn: number;
  gazeMode: CrowdGazeMode;
  /** 0..1 dread freeze factor as Finisher & Witness lock eyes in Shot 12. */
  dreadFreeze: number;
  scale: number;
  seed: number;
}

export interface Point2D {
  x: number;
  z: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const u = clamp01((x - edge0) / (edge1 - edge0));
  return u * u * (3 - 2 * u);
}

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/**
 * Evaluate the compiled `4 -> 4 -> 4` Social-Confusion Steering MLP for one agent step.
 */
export function evalSocialConfusionMlp(
  distToCorpse: number,
  neighborAvoidX: number,
  neighborAvoidZ: number,
  wanderPhase: number,
): [number, number, number, number] {
  const x0 = clamp((distToCorpse - 6.0) / 14.0, -1, 1);
  const x1 = clamp(neighborAvoidX, -1, 1);
  const x2 = clamp(neighborAvoidZ, -1, 1);
  const x3 = Math.sin(wanderPhase);

  const h1_0 = Math.tanh(W1_CROWD[0] * x0 + W1_CROWD[1] * x1 + W1_CROWD[2] * x2 + W1_CROWD[3] * x3 + B1_CROWD[0]);
  const h1_1 = Math.tanh(W1_CROWD[4] * x0 + W1_CROWD[5] * x1 + W1_CROWD[6] * x2 + W1_CROWD[7] * x3 + B1_CROWD[1]);
  const h1_2 = Math.tanh(W1_CROWD[8] * x0 + W1_CROWD[9] * x1 + W1_CROWD[10] * x2 + W1_CROWD[11] * x3 + B1_CROWD[2]);
  const h1_3 = Math.tanh(W1_CROWD[12] * x0 + W1_CROWD[13] * x1 + W1_CROWD[14] * x2 + W1_CROWD[15] * x3 + B1_CROWD[3]);

  const h2_0 = Math.tanh(W2_CROWD[0] * h1_0 + W2_CROWD[1] * h1_1 + W2_CROWD[2] * h1_2 + W2_CROWD[3] * h1_3 + B2_CROWD[0]);
  const h2_1 = Math.tanh(W2_CROWD[4] * h1_0 + W2_CROWD[5] * h1_1 + W2_CROWD[6] * h1_2 + W2_CROWD[7] * h1_3 + B2_CROWD[1]);
  const h2_2 = Math.tanh(W2_CROWD[8] * h1_0 + W2_CROWD[9] * h1_1 + W2_CROWD[10] * h1_2 + W2_CROWD[11] * h1_3 + B2_CROWD[2]);
  const h2_3 = Math.tanh(W2_CROWD[12] * h1_0 + W2_CROWD[13] * h1_1 + W2_CROWD[14] * h1_2 + W2_CROWD[15] * h1_3 + B2_CROWD[3]);

  const steerX = Math.tanh(W3_CROWD[0] * h2_0 + W3_CROWD[1] * h2_1 + W3_CROWD[2] * h2_2 + W3_CROWD[3] * h2_3 + B3_CROWD[0]);
  const steerZ = Math.tanh(W3_CROWD[4] * h2_0 + W3_CROWD[5] * h2_1 + W3_CROWD[6] * h2_2 + W3_CROWD[7] * h2_3 + B3_CROWD[1]);
  const gazeScore = Math.tanh(W3_CROWD[8] * h2_0 + W3_CROWD[9] * h2_1 + W3_CROWD[10] * h2_2 + W3_CROWD[11] * h2_3 + B3_CROWD[2]);
  const speedMod = 0.5 + 0.5 * Math.tanh(W3_CROWD[12] * h2_0 + W3_CROWD[13] * h2_1 + W3_CROWD[14] * h2_2 + W3_CROWD[15] * h2_3 + B3_CROWD[3]);

  return [steerX, steerZ, gazeScore, speedMod];
}

// Reusable scratch state for fixed-step deterministic simulation (zero per-frame heap churn)
const _px = new Float64Array(CONFUSED_CROWD_COUNT);
const _pz = new Float64Array(CONFUSED_CROWD_COUNT);
const _vx = new Float64Array(CONFUSED_CROWD_COUNT);
const _vz = new Float64Array(CONFUSED_CROWD_COUNT);
const _dist = new Float64Array(CONFUSED_CROWD_COUNT);
const _yaw = new Float64Array(CONFUSED_CROWD_COUNT);
const _gaze = new Float64Array(CONFUSED_CROWD_COUNT);

const SIM_START_T = 162.5;
const SIM_DT = 0.2;

/**
 * Deterministically evaluate all 10 confused roaming cultists at any timestamp `t`.
 * Uses fixed-timestep integration from fixed portal spawn seeds starting at `t = 162.5s`,
 * ensuring 100% identical results whether scrubbing forward, jumping, or playing backward.
 */
export function evaluateConfusedCrowd(
  t: number,
  corpsePos: Point2D,
  finisherPos: Point2D,
  witnessPos: Point2D,
  playerCameraPos?: Point2D | null,
): ConfusedCrowdAgentState[] {
  const results: ConfusedCrowdAgentState[] = [];

  if (t < SIM_START_T) {
    for (let i = 0; i < CONFUSED_CROWD_COUNT; i++) {
      const s = AGENT_SEEDS[i];
      results.push({
        id: i,
        visible: false,
        x: s.spawnX,
        z: s.spawnZ,
        headingYaw: 0,
        travelDistance: 0,
        speed: 0,
        headYaw: 0,
        headPitch: 0,
        torsoPlayerTurn: 0,
        gazeMode: 'corpse',
        dreadFreeze: 0,
        scale: 0.91 + (i % 4) * 0.045,
        seed: i * 1.73 + 0.5,
      });
    }
    return results;
  }

  // Initialize from fixed Dark Portal spawns
  for (let i = 0; i < CONFUSED_CROWD_COUNT; i++) {
    const s = AGENT_SEEDS[i];
    _px[i] = s.spawnX;
    _pz[i] = s.spawnZ;
    _vx[i] = s.orbitBias * 0.35;
    _vz[i] = 1.65;
    _dist[i] = 0;
    _yaw[i] = Math.atan2(_vx[i], _vz[i]);
    _gaze[i] = 0;
  }

  const clampedT = Math.min(180.0, t);
  const elapsed = clampedT - SIM_START_T;
  const fullSteps = Math.floor(elapsed / SIM_DT);
  const remDt = elapsed - fullSteps * SIM_DT;
  const totalSteps = fullSteps + (remDt > 1e-5 ? 1 : 0);

  for (let step = 0; step < totalSteps; step++) {
    const dt = step < fullSteps ? SIM_DT : remDt;
    const simT = SIM_START_T + step * SIM_DT + dt;
    // Dread freeze intensifies during Shot 12 eye-lock (t = 172.5..176.5s)
    const freeze = smoothstep(172.4, 176.2, simT);

    for (let i = 0; i < CONFUSED_CROWD_COUNT; i++) {
      const s = AGENT_SEEDS[i];
      const activeAge = simT - (SIM_START_T + s.spawnDelay);
      if (activeAge <= 0) continue;

      const cx = _px[i];
      const cz = _pz[i];

      // Vector toward Justice Lady's crimson-ringed corpse
      const toCorpseX = corpsePos.x - cx;
      const toCorpseZ = corpsePos.z - cz;
      const distCorpse = Math.hypot(toCorpseX, toCorpseZ) + 1e-4;
      const dirCorpseX = toCorpseX / distCorpse;
      const dirCorpseZ = toCorpseZ / distCorpse;

      // Pairwise neighbor + Finisher + Witness social separation
      let avoidX = 0;
      let avoidZ = 0;
      for (let j = 0; j < CONFUSED_CROWD_COUNT; j++) {
        if (i === j) continue;
        const dx = cx - _px[j];
        const dz = cz - _pz[j];
        const d2 = dx * dx + dz * dz;
        if (d2 < 10.5 && d2 > 1e-5) {
          const d = Math.sqrt(d2);
          const rep = (3.25 - d) / 3.25;
          avoidX += (dx / d) * rep * 1.45;
          avoidZ += (dz / d) * rep * 1.45;
        }
      }

      // Respect sacred hero corridor around Finisher, Witness, and the bloody corpse ring
      for (const hero of [
        { p: corpsePos, r: 4.8 },
        { p: finisherPos, r: 3.1 },
        { p: witnessPos, r: 3.2 },
      ]) {
        const dx = cx - hero.p.x;
        const dz = cz - hero.p.z;
        const d = Math.hypot(dx, dz) + 1e-4;
        if (d < hero.r) {
          const push = ((hero.r - d) / hero.r) * 2.2;
          avoidX += (dx / d) * push;
          avoidZ += (dz / d) * push;
        }
      }

      // Evaluate compiled 4->4->4 Social-Confusion Steering MLP
      const wanderPhase = activeAge * (0.48 + (i % 3) * 0.14) + s.phaseOffset;
      const [steerX, steerZ, gazeScore, speedMod] = evalSocialConfusionMlp(
        distCorpse,
        avoidX,
        avoidZ,
        wanderPhase,
      );
      _gaze[i] = gazeScore;

      // Tangential confused orbit around corpse once within ~12m so they disperse organically
      const tangentX = -dirCorpseZ * s.orbitBias;
      const tangentZ = dirCorpseX * s.orbitBias;
      const nearCorpse = 1.0 - smoothstep(4.5, 14.5, distCorpse);
      const approachWeight = smoothstep(5.2, 13.5, distCorpse);

      // Combine portal march, organic curving dispersion, MLP steering, and social avoidance
      let desVx =
        dirCorpseX * approachWeight * 1.25 +
        tangentX * (0.65 + nearCorpse * 1.15) +
        steerX * 1.15 +
        avoidX * 0.95;
      let desVz =
        dirCorpseZ * approachWeight * 1.65 +
        tangentZ * (0.45 + nearCorpse * 0.85) +
        steerZ * 0.95 +
        avoidZ * 0.95;

      // Keep roaming cultists mostly behind/flanking the dramatic tableau (z < -4.2) so Shot 12 stays crisp
      if (cz > -5.5) {
        desVz -= (cz + 5.5) * 0.85;
      }
      // Gentle lateral spread bounds (-13.5 .. +13.5)
      if (Math.abs(cx) > 12.5) {
        desVx -= Math.sign(cx) * (Math.abs(cx) - 12.5) * 0.65;
      }

      const desMag = Math.hypot(desVx, desVz) + 1e-4;
      // Slow down in bewilderment near corpse and freeze in dread as Shot 12 locks eyes
      const baseSpeed =
        (1.05 + 1.15 * speedMod) *
        s.speedBias *
        (1.0 - nearCorpse * 0.42) *
        (1.0 - freeze * 0.92);

      const targetVx = (desVx / desMag) * baseSpeed;
      const targetVz = (desVz / desMag) * baseSpeed;

      const inertia = clamp01(dt * 2.4);
      _vx[i] += (targetVx - _vx[i]) * inertia;
      _vz[i] += (targetVz - _vz[i]) * inertia;

      const stepDx = _vx[i] * dt;
      const stepDz = _vz[i] * dt;
      _px[i] += stepDx;
      _pz[i] += stepDz;
      _dist[i] += Math.hypot(stepDx, stepDz);

      const speedNow = Math.hypot(_vx[i], _vz[i]);
      if (speedNow > 0.08) {
        const targetYaw = Math.atan2(_vx[i], _vz[i]);
        const diff = wrapAngle(targetYaw - _yaw[i]);
        _yaw[i] = wrapAngle(_yaw[i] + diff * clamp01(dt * 3.8));
      }
    }
  }

  const finalFreeze = smoothstep(172.4, 176.2, clampedT);

  for (let i = 0; i < CONFUSED_CROWD_COUNT; i++) {
    const s = AGENT_SEEDS[i];
    const visible = clampedT >= SIM_START_T + s.spawnDelay * 0.55;
    const cx = _px[i];
    const cz = _pz[i];
    const headingYaw = _yaw[i];
    const speed = Math.hypot(_vx[i], _vz[i]);
    const gazeScore = _gaze[i];

    // Pick bewildered head-gaze target: corpse | own_hammer | nearest_cultist
    let gazeMode: CrowdGazeMode = 'corpse';
    let headYaw = 0;
    let headPitch = 0;

    if (finalFreeze > 0.45) {
      // Dread freeze: stare uneasily toward Finisher & Witness standoff
      const midX = (finisherPos.x + witnessPos.x) * 0.5;
      const midZ = (finisherPos.z + witnessPos.z) * 0.5;
      headYaw = clamp(wrapAngle(Math.atan2(midX - cx, midZ - cz) - headingYaw), -0.85, 0.85);
      headPitch = -0.05;
      gazeMode = 'corpse';
    } else if (gazeScore < -0.22) {
      // Glance down in bewilderment at their own heavy iron hammer
      gazeMode = 'own_hammer';
      headYaw = -0.28 + Math.sin(clampedT * 1.4 + s.phaseOffset) * 0.10;
      headPitch = 0.42;
    } else if (gazeScore > 0.28) {
      // Look sideways at nearest confused cultist
      gazeMode = 'nearest_cultist';
      let nearIdx = (i + 1) % CONFUSED_CROWD_COUNT;
      let bestD2 = Infinity;
      for (let j = 0; j < CONFUSED_CROWD_COUNT; j++) {
        if (i === j) continue;
        const d2 = (cx - _px[j]) ** 2 + (cz - _pz[j]) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          nearIdx = j;
        }
      }
      const ang = Math.atan2(_px[nearIdx] - cx, _pz[nearIdx] - cz);
      headYaw = clamp(wrapAngle(ang - headingYaw), -0.92, 0.92);
      headPitch = 0.04;
    } else {
      // Gaze warily toward Justice Lady's fallen body
      gazeMode = 'corpse';
      const ang = Math.atan2(corpsePos.x - cx, corpsePos.z - cz);
      headYaw = clamp(wrapAngle(ang - headingYaw), -0.88, 0.88);
      headPitch = 0.16;
    }

    // Live `[E] Step Inside` stalking reactivity: nearest cultists smoothly turn heads & torso toward live player!
    let torsoPlayerTurn = 0;
    if (playerCameraPos) {
      const pdx = playerCameraPos.x - cx;
      const pdz = playerCameraPos.z - cz;
      const pDist = Math.hypot(pdx, pdz);
      if (pDist < 15.0 && pDist > 0.3) {
        const react = 1.0 - smoothstep(4.0, 15.0, pDist);
        const toPlayerRel = wrapAngle(Math.atan2(pdx, pdz) - headingYaw);
        const clampedHead = clamp(toPlayerRel, -1.05, 1.05);
        headYaw = headYaw * (1 - react) + clampedHead * react;
        headPitch = headPitch * (1 - react) + -0.04 * react;
        torsoPlayerTurn = clamp(toPlayerRel * 0.42, -0.55, 0.55) * react;
        if (react > 0.35) gazeMode = 'player';
      }
    }

    results.push({
      id: i,
      visible,
      x: cx,
      z: cz,
      headingYaw,
      travelDistance: _dist[i],
      speed,
      headYaw,
      headPitch,
      torsoPlayerTurn,
      gazeMode,
      dreadFreeze: finalFreeze,
      scale: 0.91 + (i % 4) * 0.045,
      seed: i * 1.73 + 0.5,
    });
  }

  return results;
}
