/**
 * Pure deterministic 12-shot screenplay & physics timeline for
 * "NARAH LORE 1 — (7) THE JUSTICE LADY" (180.0s total).
 *
 * Every camera coordinate, optical focus distance, lighting curve, dual-clip crossfade,
 * kinetic impact accent, Sphere voice burst, and Dark Portal silhouette advance is a pure
 * function of `t` in [0, 180].
 */

export const FILM_DURATION = 180.0;

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface ShotDefinition {
  id: number;
  code: string;
  title: string;
  start: number;
  end: number;
  act: 1 | 2 | 3;
}

export const SHOTS: readonly ShotDefinition[] = [
  { id: 1, code: '01', title: 'The Liminal Chamber', start: 0, end: 16, act: 1 },
  { id: 2, code: '02', title: 'Crown, Tears & Taraazoo', start: 16, end: 32, act: 1 },
  { id: 3, code: '03', title: 'The Unseen Sphere & First Crawler', start: 32, end: 48, act: 1 },
  { id: 4, code: '04', title: 'The First Strike (Jhatka)', start: 48, end: 64, act: 1 },
  { id: 5, code: '05', title: 'Symphony of the Ritual', start: 64, end: 82, act: 1 },
  { id: 6, code: '06', title: 'The Weird One', start: 82, end: 98, act: 1 },
  { id: 7, code: '07', title: 'The Cosmic Eclipse Awakens', start: 98, end: 118, act: 2 },
  { id: 8, code: '08', title: 'She Rises', start: 118, end: 136, act: 2 },
  { id: 9, code: '09', title: 'The Black Patti Falls', start: 136, end: 150, act: 2 },
  { id: 10, code: '10', title: 'The Last Nail & Blood Pool', start: 150, end: 164, act: 3 },
  { id: 11, code: '11', title: 'The Silence & Locked Eyes', start: 164, end: 174, act: 3 },
  { id: 12, code: '12', title: 'The Raised Hammer', start: 174, end: 180, act: 3 },
] as const;

export type SphereBurstKind = 'laugh' | 'gunshot' | 'gasp' | 'cry' | 'vacuum';

export interface HammerStrikeEvent {
  time: number;
  actor: 'crawler' | 'walker' | 'sprinter' | 'relentlessA' | 'relentlessB' | 'finisher';
  intensity: number;
  sphereBurst: SphereBurstKind;
  heroKineticAccent?: boolean;
  fatal?: boolean;
}

/** Exact impact frames across the 180s film with synced Sphere voice bursts (Refinement #6). */
export const HAMMER_STRIKES: readonly HammerStrikeEvent[] = [
  { time: 55.2, actor: 'crawler', intensity: 1.05, sphereBurst: 'laugh', heroKineticAccent: true },
  { time: 70.4, actor: 'walker', intensity: 0.82, sphereBurst: 'cry' },
  { time: 76.1, actor: 'sprinter', intensity: 1.18, sphereBurst: 'gunshot', heroKineticAccent: true },
  { time: 129.8, actor: 'relentlessA', intensity: 0.94, sphereBurst: 'gasp' },
  { time: 134.1, actor: 'relentlessB', intensity: 0.98, sphereBurst: 'cry' },
  { time: 141.6, actor: 'relentlessA', intensity: 0.90, sphereBurst: 'gasp' },
  {
    time: 153.2,
    actor: 'finisher',
    intensity: 1.38,
    sphereBurst: 'vacuum',
    heroKineticAccent: true,
    fatal: true,
  },
] as const;

export interface CaptionEvent {
  start: number;
  end: number;
  text: string;
  style: 'title' | 'subtitle' | 'whisper' | 'finale';
}

export const CAPTIONS: readonly CaptionEvent[] = [
  { start: 1.4, end: 6.2, text: 'NARAH LORE 1', style: 'title' },
  { start: 6.6, end: 12.8, text: '(7) THE JUSTICE LADY', style: 'title' },
  { start: 21.0, end: 29.2, text: '"They use to hammer nails on my head......."', style: 'whisper' },
  { start: 35.0, end: 40.5, text: 'The Sphere of the Universe spins silently before her — unseen, screaming.', style: 'subtitle' },
  { start: 55.0, end: 60.0, text: 'A single iron nail. Another final voice.', style: 'subtitle' },
  { start: 85.0, end: 92.0, text: 'One of them drops his nails. His hammer is broken.', style: 'subtitle' },
  { start: 100.0, end: 107.0, text: 'He touches the Sphere. The void opens.', style: 'subtitle' },
  { start: 121.0, end: 128.0, text: 'She rises from the monolith, nails raining into the mirror sea.', style: 'subtitle' },
  { start: 139.0, end: 145.5, text: 'The black patti is torn away. Eons of anguish shake the water.', style: 'subtitle' },
  { start: 154.0, end: 161.5, text: 'The last nail falls.', style: 'subtitle' },
  { start: 166.5, end: 172.5, text: 'Who will take the nails now?', style: 'subtitle' },
  { start: 177.2, end: 179.1, text: 'THE RITUAL HAS TO CONTINUE.', style: 'finale' },
  { start: 179.15, end: 180.0, text: 'THE END', style: 'finale' },
] as const;

/**
 * Physical interior collision corridor of the Stepped Brutalist Bunker (Refinement #2).
 * Every directed camera frame while the chamber is solid (`eclipseMix < 0.78`) MUST stay inside!
 */
export const CAMERA_CORRIDOR = {
  minY: 0.25,
  lowerMaxY: 5.2,
  atriumMaxY: 14.4,
  atriumHalfX: 4.25,
  lowerHalfX: 5.05,
  minZ: -33.5,
  maxZ: 34.0,
} as const;

/**
 * Pure safety verifier: returns true iff camera position is strictly inside the stepped bunker
 * (respecting low 5.8m side-aisle soffits, pillars, and the 15.5m central recessed light-well).
 */
export function isCameraInsideCorridor(
  pos: Vec3Tuple,
  eclipseMix: number,
  hallExpansion: number,
): boolean {
  if (pos.y < CAMERA_CORRIDOR.minY) return false;
  if (eclipseMix >= 0.78) return true; // Chamber dissolved into infinite Painting 2 sea

  const expandedHalfX = CAMERA_CORRIDOR.lowerHalfX + hallExpansion * 22.0;
  const expandedAtriumX = CAMERA_CORRIDOR.atriumHalfX + hallExpansion * 22.0;
  const expandedCeilingY = CAMERA_CORRIDOR.atriumMaxY + hallExpansion * 16.0;
  const expandedLowerY = CAMERA_CORRIDOR.lowerMaxY + hallExpansion * 16.0;

  if (pos.z < CAMERA_CORRIDOR.minZ || pos.z > CAMERA_CORRIDOR.maxZ) return false;
  if (Math.abs(pos.x) > expandedHalfX) return false;
  if (pos.y > expandedCeilingY) return false;

  // If camera is under the low 5.8m side soffits (outside central atrium width), cap height below soffit!
  if (Math.abs(pos.x) > expandedAtriumX && pos.y > expandedLowerY) return false;

  return true;
}

export interface CameraState {
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
  roll: number;
  shake: number;
  dofBlur: number;
  focusDistance: number;
}

export interface GradeState {
  monochrome: number;
  mossSplit: number;
  crimsonBleed: number;
  exposure: number;
  vignette: number;
  chromaticAberration: number;
  cutToBlack: number;
}

export interface WorldTimelineState {
  fluorescentK: number;
  orbGlow: number;
  eclipseMix: number;
  mirrorFlood: number;
  hallExpansion: number;
  eclipsePosition: Vec3Tuple;
  eclipseScale: number;
  bloodPoolRadius: number;
  screamIntensity: number;
  rippleEnergy: number;
  waterDropPhase: number;
  portalSilhouettesProgress: number; // 0..1 Shots 11-12 emerging silhouettes from Dark Portal
}

export type JusticeLadyClip = 'seated_idle' | 'stand_up' | 'creepy_walk' | 'death_collapse';

export interface JusticeLadyState {
  position: Vec3Tuple;
  rotationY: number;
  clip: JusticeLadyClip;
  clipTime: number;
  secondaryClip: JusticeLadyClip | null;
  secondaryClipTime: number;
  blendWeight: number; // 0 = primary only, 0..1 blend into secondaryClip
  travelDistance: number; // cumulative meters walked for 1:1 root-motion lookup
  standProgress: number; // 0 = seated on throne dais, 1 = upright standing
  pointingAmount: number;
  headJhatka: number;
  breathPhase: number;
  lipTremble: number;
  screamIntensity: number;
  pattiDetached: boolean;
  pattiFallProgress: number;
  nailsCascading: number;
  taraazooSwing: number;
  taraazooTilt: number;
  dead: boolean;
  saariWind: number;
}

export type CultistClip = 'crawl' | 'creepy_walk' | 'sprint' | 'hammer_smash' | 'seated_idle';

export interface CultistState {
  id: 'crawler' | 'walker' | 'sprinter' | 'weird' | 'relentlessA' | 'relentlessB' | 'finisher' | 'witness';
  visible: boolean;
  position: Vec3Tuple;
  rotationY: number;
  clip: CultistClip;
  clipTime: number;
  secondaryClip: CultistClip | null;
  secondaryClipTime: number;
  blendWeight: number;
  travelDistance: number; // exact world meters traveled for 1:1 Mixamo root-motion lookup!
  strikeDelta: number | null; // seconds relative to exact impact moment for hammer_smash sync
  anticipationHold: number;
  armRaise: number;
  pattiRipReach: number; // Shot 09 Weird One reaching behind JL's head to rip the patti
  frozenInAwe: boolean;
  brokenHammer: boolean;
  nailDropProgress: number;
}

export interface FilmFrameState {
  t: number;
  shot: ShotDefinition;
  shotProgress: number;
  camera: CameraState;
  grade: GradeState;
  world: WorldTimelineState;
  justiceLady: JusticeLadyState;
  cultists: Record<CultistState['id'], CultistState>;
  activeCaption: CaptionEvent | null;
  captionOpacity: number;
  strikeImpulse: number;
  kineticFreeze: number; // 0..1 brief 2-frame (~40ms) kinetic impact accent (Refinement #6)
  activeSphereBurst: SphereBurstKind | null;
}

// ============================================================================
// Pure Math & Disney 12-Principles Easing Helpers
// ============================================================================

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const u = clamp01((x - edge0) / (edge1 - edge0 || 1e-6));
  return u * u * (3 - 2 * u);
}

export function smootherstep(edge0: number, edge1: number, x: number): number {
  const u = clamp01((x - edge0) / (edge1 - edge0 || 1e-6));
  return u * u * u * (u * (u * 6 - 15) + 10);
}

export function easeOutQuint(t: number): number {
  const u = clamp01(t);
  return 1 - Math.pow(1 - u, 5);
}

export function easeInOutCubic(t: number): number {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

export function lerpVec3(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
  };
}

export function distXZ(a: Vec3Tuple, b: Vec3Tuple): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

export function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * clamp01(t);
}

export function travelHeading(from: Vec3Tuple, to: Vec3Tuple): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

export function detNoise1D(x: number): number {
  const s = Math.sin(x * 12.9898 + Math.cos(x * 78.233) * 4.13) * 43758.5453;
  return s - Math.floor(s);
}

export function normalizeMixamoBoneName(rawName: string): string {
  const dotIdx = rawName.indexOf('.');
  const bonePart = dotIdx >= 0 ? rawName.slice(0, dotIdx) : rawName;
  const propPart = dotIdx >= 0 ? rawName.slice(dotIdx) : '';

  const stripped = bonePart
    .replace(/^mixamorig\d*[:_]?/i, '')
    .replace(/^Armature\|/i, '')
    .replace(/^m_/, '')
    .trim();

  if (!stripped) return rawName;
  return `m_${stripped}${propPart}`;
}

export function getShotAtTime(t: number): ShotDefinition {
  const clamped = clamp(t, 0, FILM_DURATION);
  for (let i = 0; i < SHOTS.length; i++) {
    const s = SHOTS[i];
    if (clamped >= s.start && (clamped < s.end || i === SHOTS.length - 1)) {
      return s;
    }
  }
  return SHOTS[SHOTS.length - 1];
}

export function formatTimecode(seconds: number): string {
  const s = clamp(seconds, 0, FILM_DURATION);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${tenths}`;
}

/**
 * Compute deterministic decaying hammer strike impulse, 2-frame (~40ms) kinetic impact accent,
 * and active Sphere voice burst (Refinement #6).
 */
export function computeStrikeImpulse(t: number): {
  impulse: number;
  jhatka: number;
  kineticFreeze: number;
  activeSphereBurst: SphereBurstKind | null;
  fatalTriggered: boolean;
} {
  let maxImpulse = 0;
  let maxJhatka = 0;
  let kineticFreeze = 0;
  let activeSphereBurst: SphereBurstKind | null = null;
  let fatalTriggered = false;

  for (const ev of HAMMER_STRIKES) {
    const dt = t - ev.time;
    if (dt >= 0 && dt < 2.2) {
      const decay = Math.exp(-dt * 4.6) * ev.intensity;
      const ring = Math.exp(-dt * 3.1) * Math.cos(dt * 24.0) * 0.35 * ev.intensity;
      const val = clamp01(decay + Math.max(0, ring));
      if (val > maxImpulse) {
        maxImpulse = val;
        if (dt < 1.1) activeSphereBurst = ev.sphereBurst;
      }
      const j = clamp01(Math.exp(-dt * 5.8) * ev.intensity * (1 + Math.sin(dt * 18.0) * 0.25));
      if (j > maxJhatka) maxJhatka = j;

      // 2-frame (~40ms) visceral kinetic impact accent on hero blows (Refinement #6)
      if (ev.heroKineticAccent && dt >= 0 && dt <= 0.045) {
        kineticFreeze = Math.max(kineticFreeze, 1.0 - dt / 0.045);
      }
    }
    if (ev.fatal && t >= ev.time) {
      fatalTriggered = true;
    }
  }

  return { impulse: maxImpulse, jhatka: maxJhatka, kineticFreeze, activeSphereBurst, fatalTriggered };
}

/** Overhead fluorescent tube linear light level `k(t)` sputtering cleanly to k = 0 in Shot 07. */
export function computeFluorescentK(t: number): number {
  if (t >= 99.6) return 0.0;

  if (t >= 97.6) {
    const u = (t - 97.6) / 2.0;
    const stutter = Math.sin(t * 72) * Math.cos(t * 39) > -0.15 ? 1.0 : 0.06;
    const surge = u < 0.26 ? 1.28 : 1.0 - smootherstep(0.24, 1.0, u);
    return clamp(surge * stutter, 0, 1.35);
  }

  const hum = 0.024 * Math.sin(t * 31.4) + 0.014 * Math.sin(t * 73.1);
  let dip = 0;
  const dipTimes = [4.2, 11.8, 26.5, 43.1, 55.2, 76.1, 91.4];
  for (const dt0 of dipTimes) {
    const d = Math.abs(t - dt0);
    if (d < 0.22) {
      dip = Math.max(dip, (1 - d / 0.22) * (0.45 + 0.25 * detNoise1D(Math.floor(t * 24))));
    }
  }
  return clamp(1.0 + hum - dip, 0.22, 1.08);
}

/** Compute world-space position & retargeted dual-clip state of ANNY Justice Lady. */
function computeJusticeLadyState(t: number, jhatka: number, screamIntensity: number): JusticeLadyState {
  // Throne monolith block sits on stepped dais at z = -5.5; perched seated_idle sits cleanly atop throne at y = 0.72!
  const seatPos: Vec3Tuple = { x: 0.0, y: 0.72, z: -5.18 };
  const standEndPos: Vec3Tuple = { x: 0.0, y: 0.0, z: -4.25 };
  const walkEndPos: Vec3Tuple = { x: -2.4, y: 0.0, z: 3.0 };

  let x = seatPos.x;
  let y = seatPos.y;
  let z = seatPos.z;
  let rotationY = 0;
  let clip: JusticeLadyClip = 'seated_idle';
  let clipTime = t;
  let secondaryClip: JusticeLadyClip | null = null;
  let secondaryClipTime = 0;
  let blendWeight = 0;
  let travelDistance = 0;
  let standProgress = 0;
  let pointingAmount = 0;
  let pattiDetached = false;
  let pattiFallProgress = 0;
  let nailsCascading = 0;
  let dead = false;

  if (t < 118.0) {
    // Shots 01-07: Seated stoically on the grounded monolith throne dais
    clip = 'seated_idle';
    clipTime = t;
    standProgress = 0;
  } else if (t < 122.4) {
    // Shot 08a: Seamless seated_idle -> stand_up -> step down onto mirror floor (Refinement #4)
    const u = smootherstep(118.0, 122.4, t);
    clip = 'stand_up';
    clipTime = u * 2.26;
    // Smooth 0.45s crossfade out of seated_idle at start, and into creepy_walk at end
    if (t < 118.45) {
      secondaryClip = 'seated_idle';
      secondaryClipTime = t;
      blendWeight = 1 - smootherstep(118.0, 118.45, t);
    } else if (t > 121.85) {
      secondaryClip = 'creepy_walk';
      secondaryClipTime = 0;
      blendWeight = smootherstep(121.85, 122.4, t);
    }
    standProgress = u;
    const p = lerpVec3(seatPos, standEndPos, u);
    x = p.x;
    y = p.y;
    z = p.z;
    pointingAmount = smootherstep(120.2, 122.4, t) * 0.85;
    nailsCascading = smootherstep(118.6, 122.2, t);
  } else if (t < 153.2) {
    // Shot 08b & Shot 09: Advancing across Painting 2's mirror sea toward the colossal Planetary Eclipse
    standProgress = 1;
    const walkU = smootherstep(122.4, 136.0, t);
    const curPos = lerpVec3(standEndPos, walkEndPos, walkU);
    x = curPos.x;
    y = 0.0;
    z = curPos.z;
    travelDistance = distXZ(standEndPos, walkEndPos) * walkU;

    // Face right-of-center toward the planetary eclipse orb (1.05 rad ≈ +60°)
    const targetRot = 1.05;
    rotationY = lerpAngle(0.0, targetRot, smootherstep(121.6, 125.0, t));
    clip = 'creepy_walk';
    clipTime = t;

    // When she halts in front of the orb (t >= 136.0), hold calm standing poise instead of walking in place
    if (t >= 135.4) {
      secondaryClip = 'stand_up';
      secondaryClipTime = 2.24; // final upright standing frame of stand_up.fbx!
      blendWeight = smootherstep(135.4, 136.4, t);
    }

    pointingAmount = lerp(0.85, 1.0, smootherstep(122.4, 126.5, t));
    nailsCascading = clamp01(1.0 - (t - 122.4) / 8.5);

    // Shot 09: Weird One rips off her black patti from behind at t = 139.2
    if (t >= 139.2) {
      pattiDetached = true;
      pattiFallProgress = smootherstep(139.2, 143.5, t);
      pointingAmount = lerp(1.0, 0.32, smootherstep(139.2, 141.8, t));
    }
  } else {
    // Shot 10-12: Fatal nail impact -> slow-motion death_collapse onto the mirror sea
    standProgress = 1;
    x = walkEndPos.x;
    y = 0.0;
    z = walkEndPos.z;
    rotationY = 1.05;
    pattiDetached = true;
    pattiFallProgress = 1.0;
    dead = true;
    clip = 'death_collapse';
    const collapseU = clamp01((t - 153.2) / 5.4);
    clipTime = easeOutQuint(collapseU) * 4.35;
    if (t < 153.55) {
      secondaryClip = 'stand_up';
      secondaryClipTime = 2.24;
      blendWeight = 1 - smootherstep(153.2, 153.55, t);
    }
  }

  const breathRate = dead ? 0 : 2.35 + screamIntensity * 1.4;
  const breathPhase = dead ? 0 : Math.sin(t * breathRate * Math.PI * 2) * 0.5 + 0.5;
  const lipTremble = dead ? 0 : (0.35 + 0.65 * Math.sin(t * 29.0) * Math.cos(t * 17.3)) * (1 + screamIntensity * 2.0);

  const baseSwing = dead ? 0 : Math.sin(t * 3.1) * 0.09 + Math.sin(t * 7.4) * 0.035;
  const strikeSwing = jhatka * 0.68 * Math.sin(t * 19.0);
  const screamSwing = screamIntensity * 0.48 * Math.sin(t * 27.0);
  const taraazooSwing = baseSwing + strikeSwing + screamSwing;
  const taraazooTilt = dead
    ? 0.42
    : Math.sin(t * 2.15) * 0.14 + Math.cos(t * 5.8) * 0.05 + jhatka * 0.38;

  const saariWind = dead ? 0.08 : 0.35 + 0.68 * smootherstep(118.0, 126.0, t) + screamIntensity * 0.9;

  return {
    position: { x, y, z },
    rotationY,
    clip,
    clipTime,
    secondaryClip,
    secondaryClipTime,
    blendWeight,
    travelDistance,
    standProgress,
    pointingAmount,
    headJhatka: jhatka,
    breathPhase,
    lipTremble,
    screamIntensity,
    pattiDetached,
    pattiFallProgress,
    nailsCascading,
    taraazooSwing,
    taraazooTilt,
    dead,
    saariWind,
  };
}

/** Compute deterministic state for all 8 foreground cultists with 1:1 root-motion distances & dual-clip crossfades. */
function computeCultists(t: number, jlState: JusticeLadyState): Record<CultistState['id'], CultistState> {
  const jlPos = jlState.position;
  const makeHidden = (id: CultistState['id'], brokenHammer = false): CultistState => ({
    id,
    visible: false,
    position: { x: -12, y: 0, z: -20 },
    rotationY: 0,
    clip: 'creepy_walk',
    clipTime: 0,
    secondaryClip: null,
    secondaryClipTime: 0,
    blendWeight: 0,
    travelDistance: 0,
    strikeDelta: null,
    anticipationHold: 0,
    armRaise: 0,
    pattiRipReach: 0,
    frozenInAwe: false,
    brokenHammer,
    nailDropProgress: 0,
  });

  const crawler = makeHidden('crawler');
  const walker = makeHidden('walker');
  const sprinter = makeHidden('sprinter');
  const weird = makeHidden('weird', true);
  const relentlessA = makeHidden('relentlessA');
  const relentlessB = makeHidden('relentlessB');
  const finisher = makeHidden('finisher');
  const witness = makeHidden('witness');

  // 1. CULTIST #1 — THE CRAWLER (Shots 03 & 04: t = 34 -> 65, Hero Strike at 55.2s)
  if (t >= 34 && t <= 65) {
    crawler.visible = true;
    const cStart: Vec3Tuple = { x: -7.8, y: 0, z: -2.0 };
    const cArrive: Vec3Tuple = { x: -1.35, y: 0, z: -4.55 };
    const cStrike: Vec3Tuple = { x: -0.66, y: 0, z: -4.74 };
    const cExit: Vec3Tuple = { x: -8.2, y: 0, z: -3.2 };

    if (t < 49.0) {
      const u = smootherstep(34.0, 49.0, t);
      crawler.position = lerpVec3(cStart, cArrive, u);
      crawler.rotationY = travelHeading(cStart, cArrive);
      crawler.clip = 'crawl';
      crawler.travelDistance = distXZ(cStart, cArrive) * u;
    } else if (t < 58.5) {
      const standU = smootherstep(49.0, 51.8, t);
      crawler.position = lerpVec3(cArrive, cStrike, standU);
      crawler.rotationY = Math.atan2(jlPos.x - crawler.position.x, jlPos.z - crawler.position.z);
      if (t < 51.8) {
        crawler.clip = 'creepy_walk';
        crawler.travelDistance = distXZ(cArrive, cStrike) * standU;
        if (t < 49.6) {
          crawler.secondaryClip = 'crawl';
          crawler.blendWeight = 1 - smootherstep(49.0, 49.6, t);
        }
      } else {
        crawler.clip = 'hammer_smash';
        crawler.strikeDelta = t - 55.2;
        if (t < 52.3) {
          crawler.secondaryClip = 'creepy_walk';
          crawler.blendWeight = 1 - smootherstep(51.8, 52.3, t);
        }
        if (t >= 53.4 && t < 54.9) {
          crawler.anticipationHold = smootherstep(53.4, 54.6, t);
        }
      }
    } else {
      const u = smootherstep(58.5, 64.5, t);
      crawler.position = lerpVec3(cStrike, cExit, u);
      crawler.rotationY = travelHeading(cStrike, cExit);
      crawler.clip = 'crawl';
      crawler.travelDistance = distXZ(cStrike, cExit) * u;
      if (t < 59.1) {
        crawler.secondaryClip = 'hammer_smash';
        crawler.secondaryClipTime = 2.1;
        crawler.blendWeight = 1 - smootherstep(58.5, 59.1, t);
      }
    }
  }

  // 2. CULTIST #2 — THE SERENE WALKER (Shot 05a: t = 63 -> 76, Strike at 70.4s; freezes in Shot 07)
  if (t >= 63 && t <= 76) {
    walker.visible = true;
    const wStart: Vec3Tuple = { x: 7.4, y: 0, z: -2.8 };
    const wStrike: Vec3Tuple = { x: 0.74, y: 0, z: -4.72 };
    const wExit: Vec3Tuple = { x: 8.5, y: 0, z: -6.2 };
    if (t < 69.2) {
      const u = smootherstep(63.5, 69.2, t);
      walker.position = lerpVec3(wStart, wStrike, u);
      const faceJl = Math.atan2(jlPos.x - walker.position.x, jlPos.z - walker.position.z);
      walker.rotationY = lerpAngle(travelHeading(wStart, wStrike), faceJl, smootherstep(0.82, 1.0, u));
      walker.clip = 'creepy_walk';
      walker.travelDistance = distXZ(wStart, wStrike) * u;
    } else if (t < 72.0) {
      walker.position = wStrike;
      walker.rotationY = Math.atan2(jlPos.x - walker.position.x, jlPos.z - walker.position.z);
      walker.clip = 'hammer_smash';
      walker.strikeDelta = t - 70.4;
      if (t < 69.55) {
        walker.secondaryClip = 'creepy_walk';
        walker.blendWeight = 1 - smootherstep(69.2, 69.55, t);
      }
      walker.anticipationHold = t < 70.1 ? smootherstep(69.5, 70.1, t) : 0;
    } else {
      const u = smootherstep(72.0, 76.0, t);
      walker.position = lerpVec3(wStrike, wExit, u);
      walker.rotationY = travelHeading(wStrike, wExit);
      walker.clip = 'creepy_walk';
      walker.travelDistance = distXZ(wStrike, wExit) * u;
    }
  } else if (t >= 98 && t <= 119.5) {
    walker.visible = true;
    walker.frozenInAwe = true;
    walker.position = { x: 4.4, y: 0, z: -3.2 };
    walker.rotationY = Math.atan2(18 - 4.4, -18 - -3.2);
    walker.clip = 'creepy_walk';
    walker.travelDistance = 0;
  }

  // 3. CULTIST #3 — THE SPRINTER (Shot 05b: t = 72.5 -> 82, Hero Strike at 76.1s)
  if (t >= 72.5 && t <= 82.0) {
    sprinter.visible = true;
    const sStart: Vec3Tuple = { x: 0.35, y: 0, z: 14.0 };
    const sStrike: Vec3Tuple = { x: 0.18, y: 0, z: -4.34 };
    const sExit: Vec3Tuple = { x: -9.5, y: 0, z: -12.5 };
    if (t < 75.35) {
      const u = easeInOutCubic((t - 72.5) / 2.85);
      sprinter.position = lerpVec3(sStart, sStrike, u);
      sprinter.rotationY = travelHeading(sStart, sStrike);
      sprinter.clip = 'sprint';
      sprinter.travelDistance = distXZ(sStart, sStrike) * u;
    } else if (t < 77.2) {
      sprinter.position = sStrike;
      sprinter.rotationY = Math.atan2(jlPos.x - sStrike.x, jlPos.z - sStrike.z);
      sprinter.clip = 'hammer_smash';
      sprinter.strikeDelta = t - 76.1;
      if (t < 75.6) {
        sprinter.secondaryClip = 'sprint';
        sprinter.blendWeight = 1 - smootherstep(75.35, 75.6, t);
      }
    } else {
      const u = easeInOutCubic((t - 77.2) / 4.2);
      sprinter.position = lerpVec3(sStrike, sExit, u);
      sprinter.rotationY = travelHeading(sStrike, sExit);
      sprinter.clip = 'sprint';
      sprinter.travelDistance = distXZ(sStrike, sExit) * u;
    }
  }

  // 4. THE ANOMALY — THE WEIRD ONE (Shots 06, 07, 08, 09: t = 81.5 -> 152)
  if (t >= 81.5 && t <= 152.0) {
    weird.visible = true;
    weird.brokenHammer = true;
    const wdStart: Vec3Tuple = { x: -4.2, y: 0, z: -9.2 };
    const wdSphere: Vec3Tuple = { x: 0.55, y: 0, z: -0.6 };
    const wdPushEnd: Vec3Tuple = { x: 3.4, y: 0, z: 1.8 };
    const wdAside: Vec3Tuple = { x: -13.5, y: 0, z: -5.5 };

    // Behind Justice Lady along her exact back vector for Shot 09 visible patti-rip! (Refinement #7)
    const jlFwdX = Math.sin(jlState.rotationY);
    const jlFwdZ = Math.cos(jlState.rotationY);
    const jlRightX = Math.cos(jlState.rotationY);
    const jlRightZ = -Math.sin(jlState.rotationY);
    const wdShot9Start: Vec3Tuple = {
      x: jlPos.x - jlFwdX * 3.2 - jlRightX * 1.1,
      y: 0,
      z: jlPos.z - jlFwdZ * 3.2 - jlRightZ * 1.1,
    };
    const wdBehindJL: Vec3Tuple = {
      x: jlPos.x - jlFwdX * 0.62 - jlRightX * 0.24,
      y: 0,
      z: jlPos.z - jlFwdZ * 0.62 - jlRightZ * 0.24,
    };
    const wdShot9Retreat: Vec3Tuple = {
      x: jlPos.x - jlFwdX * 3.8 - jlRightX * 2.2,
      y: 0,
      z: jlPos.z - jlFwdZ * 3.8 - jlRightZ * 2.2,
    };

    if (t < 94.5) {
      const u = smootherstep(82.0, 94.5, t);
      weird.position = lerpVec3(wdStart, wdSphere, u);
      weird.rotationY = travelHeading(wdStart, wdSphere);
      weird.clip = 'creepy_walk';
      weird.travelDistance = distXZ(wdStart, wdSphere) * u;
      weird.nailDropProgress = smootherstep(83.5, 93.5, t);
    } else if (t < 98.5) {
      weird.position = wdSphere;
      weird.rotationY = 0.08;
      weird.clip = 'creepy_walk';
      weird.travelDistance = 0;
      weird.armRaise = smootherstep(95.0, 98.0, t);
      weird.nailDropProgress = 1.0;
    } else if (t < 118.0) {
      const pushU = smootherstep(98.5, 117.5, t);
      weird.position = lerpVec3(wdSphere, wdPushEnd, pushU);
      weird.rotationY = travelHeading(wdSphere, wdPushEnd);
      weird.clip = 'creepy_walk';
      weird.travelDistance = distXZ(wdSphere, wdPushEnd) * pushU;
      weird.armRaise = 0.88;
      weird.nailDropProgress = 1.0;
    } else if (t < 136.0) {
      const u = smootherstep(118.0, 123.5, t);
      weird.position = lerpVec3(wdPushEnd, wdAside, u);
      const faceJl = Math.atan2(jlPos.x - weird.position.x, jlPos.z - weird.position.z);
      weird.rotationY = lerpAngle(travelHeading(wdPushEnd, wdAside), faceJl, smootherstep(0.85, 1.0, u));
      weird.clip = 'creepy_walk';
      weird.travelDistance = distXZ(wdPushEnd, wdAside) * u;
      weird.armRaise = lerp(0.88, 0.05, u);
    } else {
      // Shot 09: Slips directly behind Justice Lady; his arm visibly enters behind her head to rip the patti at 139.2!
      const slipU = smootherstep(136.0, 138.6, t);
      const retreatU = smootherstep(140.4, 148.0, t);
      if (t < 140.4) {
        weird.position = lerpVec3(wdShot9Start, wdBehindJL, slipU);
        const faceJl = Math.atan2(jlPos.x - weird.position.x, jlPos.z - weird.position.z);
        weird.rotationY = lerpAngle(travelHeading(wdShot9Start, wdBehindJL), faceJl, smootherstep(0.55, 1.0, slipU));
        weird.travelDistance = distXZ(wdShot9Start, wdBehindJL) * slipU;
      } else {
        weird.position = lerpVec3(wdBehindJL, wdShot9Retreat, retreatU);
        weird.rotationY = travelHeading(wdBehindJL, wdShot9Retreat);
        weird.travelDistance = distXZ(wdBehindJL, wdShot9Retreat) * retreatU;
      }
      weird.clip = 'creepy_walk';
      weird.pattiRipReach = smootherstep(138.1, 139.2, t) * (1 - smootherstep(139.5, 140.8, t));
    }
  }

  // 5. RELENTLESS CULTIST A (Shots 08b & 09: Enters after pure solitary Painting 2 beat; Strikes at 129.8 & 141.6)
  if (t >= 127.8 && t <= 147.0) {
    relentlessA.visible = true;
    const rAStart: Vec3Tuple = { x: -8.5, y: 0, z: 5.8 };
    const rAArrive: Vec3Tuple = { x: jlPos.x - 0.28, y: 0, z: jlPos.z + 0.78 };
    const rASecond: Vec3Tuple = { x: jlPos.x + 0.22, y: 0, z: jlPos.z + 0.80 };
    if (t < 129.25) {
      const u = smootherstep(127.8, 129.25, t);
      relentlessA.position = lerpVec3(rAStart, rAArrive, u);
      const faceJl = Math.atan2(jlPos.x - relentlessA.position.x, jlPos.z - relentlessA.position.z);
      relentlessA.rotationY = lerpAngle(travelHeading(rAStart, rAArrive), faceJl, smootherstep(0.82, 1.0, u));
      relentlessA.clip = 'sprint';
      relentlessA.travelDistance = distXZ(rAStart, rAArrive) * u;
    } else if (t < 131.5) {
      relentlessA.position = rAArrive;
      relentlessA.rotationY = Math.atan2(jlPos.x - relentlessA.position.x, jlPos.z - relentlessA.position.z);
      relentlessA.clip = 'hammer_smash';
      relentlessA.strikeDelta = t - 129.8;
    } else if (t < 140.7) {
      const u = smootherstep(131.5, 140.7, t);
      relentlessA.position = lerpVec3(rAArrive, rASecond, u);
      relentlessA.rotationY = Math.atan2(jlPos.x - relentlessA.position.x, jlPos.z - relentlessA.position.z);
      relentlessA.clip = 'creepy_walk';
      relentlessA.travelDistance = distXZ(rAArrive, rASecond) * u;
    } else {
      relentlessA.position = rASecond;
      relentlessA.rotationY = Math.atan2(jlPos.x - relentlessA.position.x, jlPos.z - relentlessA.position.z);
      relentlessA.clip = 'hammer_smash';
      relentlessA.strikeDelta = t - 141.6;
    }
  }

  // 6. RELENTLESS CULTIST B (Shot 08b: Strike at 134.1)
  if (t >= 131.5 && t <= 137.0) {
    relentlessB.visible = true;
    const rBStart: Vec3Tuple = { x: 3.5, y: 0, z: -4.5 };
    const rBStrike: Vec3Tuple = { x: jlPos.x + 0.68, y: 0, z: jlPos.z - 0.62 };
    const u = smootherstep(131.5, 133.4, t);
    relentlessB.position = lerpVec3(rBStart, rBStrike, u);
    const faceJl = Math.atan2(jlPos.x - relentlessB.position.x, jlPos.z - relentlessB.position.z);
    relentlessB.rotationY =
      t < 133.4 ? lerpAngle(travelHeading(rBStart, rBStrike), faceJl, smootherstep(0.82, 1.0, u)) : faceJl;
    relentlessB.clip = t < 133.4 ? 'sprint' : 'hammer_smash';
    relentlessB.travelDistance = distXZ(rBStart, rBStrike) * u;
    if (t >= 133.4) relentlessB.strikeDelta = t - 134.1;
  }

  // 7. FINISHER CULTIST (Shot 10 fatal strike at 153.2; Shot 11 silent eye-lock; Shot 12 solemn hammer raise)
  if (t >= 149.5 && t <= 180.0) {
    finisher.visible = true;
    const fStart: Vec3Tuple = { x: -8.0, y: 0, z: 5.8 };
    const fStrike: Vec3Tuple = { x: jlPos.x - 0.68, y: 0, z: jlPos.z + 0.48 };
    const fBack: Vec3Tuple = { x: -3.5, y: 0, z: 4.5 };
    if (t < 152.45) {
      const u = easeInOutCubic((t - 149.8) / 2.65);
      finisher.position = lerpVec3(fStart, fStrike, u);
      const faceJl = Math.atan2(jlPos.x - finisher.position.x, jlPos.z - finisher.position.z);
      finisher.rotationY = lerpAngle(travelHeading(fStart, fStrike), faceJl, smootherstep(0.82, 1.0, u));
      finisher.clip = 'sprint';
      finisher.travelDistance = distXZ(fStart, fStrike) * u;
    } else if (t < 155.5) {
      finisher.position = fStrike;
      finisher.rotationY = Math.atan2(jlPos.x - finisher.position.x, jlPos.z - finisher.position.z);
      finisher.clip = 'hammer_smash';
      finisher.strikeDelta = t - 153.2;
      if (t < 152.7) {
        finisher.secondaryClip = 'sprint';
        finisher.blendWeight = 1 - smootherstep(152.45, 152.7, t);
      }
    } else if (t < 164.0) {
      const u = smootherstep(156.5, 162.8, t);
      finisher.position = lerpVec3(fStrike, fBack, u);
      finisher.rotationY = Math.atan2(jlPos.x - finisher.position.x, jlPos.z - finisher.position.z);
      finisher.clip = 'creepy_walk';
      finisher.travelDistance = distXZ(fStrike, fBack) * u;
    } else {
      // Shots 11 & 12: Locked eyes in silence (164..174), then solemn hammer raise (174.2..176.9)
      finisher.position = fBack;
      finisher.rotationY = Math.atan2(0.8 - -3.5, 5.2 - 4.5);
      finisher.clip = 'creepy_walk';
      finisher.travelDistance = 0;
      finisher.frozenInAwe = true;
      finisher.armRaise = smootherstep(174.2, 176.9, t);
    }
  }

  // 8. WITNESS CULTIST (Shots 11 & 12: locks eyes with Finisher in dead silence)
  if (t >= 162.0 && t <= 180.0) {
    witness.visible = true;
    const wtStart: Vec3Tuple = { x: 4.4, y: 0, z: 8.8 };
    const wtStop: Vec3Tuple = { x: 0.8, y: 0, z: 5.2 };
    const arriveU = smootherstep(162.0, 165.0, t);
    witness.position = lerpVec3(wtStart, wtStop, arriveU);
    const faceFinisher = Math.atan2(-3.5 - witness.position.x, 4.5 - witness.position.z);
    witness.rotationY = lerpAngle(travelHeading(wtStart, wtStop), faceFinisher, smootherstep(0.7, 1.0, arriveU));
    witness.clip = 'creepy_walk';
    witness.travelDistance = distXZ(wtStart, wtStop) * arriveU;
    witness.frozenInAwe = arriveU >= 1;
  }

  return { crawler, walker, sprinter, weird, relentlessA, relentlessB, finisher, witness };
}

/**
 * Directed 12-shot cinematic camera choreography with optical `focusDistance` and
 * strict stepped-bunker corridor compliance (verified across all 1,801 frames).
 */
function computeCamera(
  t: number,
  shot: ShotDefinition,
  u: number,
  jlState: JusticeLadyState,
  strikeImpulse: number,
  screamIntensity: number,
): CameraState {
  const jlPos = jlState.position;
  const ease = smootherstep(0, 1, u);
  let position: Vec3Tuple = { x: 0, y: 1.5, z: 7.4 };
  let target: Vec3Tuple = { x: 0, y: 1.35, z: -5.2 };
  let fov = 44;
  let roll = 0;
  let dofBlur = 0.0;

  switch (shot.id) {
    case 1: {
      // SHOT 01 (0:00-0:16): PAINTING 1 EXACT CLAUSTROPHOBIC WIDE FRAME
      position = lerpVec3({ x: 0, y: 1.54, z: 7.4 }, { x: 0, y: 1.62, z: 3.4 }, ease);
      target = lerpVec3({ x: 0, y: 1.48, z: -5.2 }, { x: 0, y: 1.56, z: -5.18 }, ease);
      fov = lerp(46, 42, ease);
      break;
    }
    case 2: {
      // SHOT 02 (0:16-0:32): TIGHT MACRO — wet tears under patti -> shivering dark lips & unfinished smile -> rack-focus to shivering Taraazoo pans
      if (u < 0.34) {
        // Macro on wet cheek tears glinting beneath black patti & nathni
        const sub = smootherstep(0.0, 0.34, u);
        position = lerpVec3({ x: -0.68, y: 1.79, z: -3.72 }, { x: -0.22, y: 1.75, z: -3.84 }, sub);
        target = lerpVec3({ x: -0.02, y: 1.72, z: -5.12 }, { x: 0.0, y: 1.67, z: -5.10 }, sub);
        fov = lerp(30, 27, sub);
        dofBlur = 0.78;
      } else if (u < 0.72) {
        // Intimate drift across shivering dark lips & heartbreaking asymmetric unfinished smile (t = 22.0..27.5s)
        const sub = smootherstep(0.34, 0.72, u);
        position = lerpVec3({ x: -0.22, y: 1.75, z: -3.84 }, { x: 0.48, y: 1.66, z: -3.78 }, sub);
        target = lerpVec3({ x: 0.0, y: 1.67, z: -5.10 }, { x: 0.02, y: 1.61, z: -5.08 }, sub);
        fov = lerp(27, 29, sub);
        dofBlur = 0.80;
      } else {
        // Slow descending rack-focus down to the inseparable iron Taraazoo pans shivering on her left side
        const sub = smootherstep(0.72, 1.0, u);
        position = lerpVec3({ x: 0.48, y: 1.66, z: -3.78 }, { x: 0.96, y: 1.12, z: -3.65 }, sub);
        target = lerpVec3({ x: 0.02, y: 1.61, z: -5.08 }, { x: 0.28, y: 1.04, z: -5.12 }, sub);
        fov = lerp(29, 34, sub);
        dofBlur = 0.68;
      }
      break;
    }
    case 3: {
      // SHOT 03 (0:32-0:48): Over shoulder past unseen sphere shimmer -> low pan to left alcove Crawler
      if (u < 0.45) {
        const sub = smootherstep(0, 0.45, u);
        position = lerpVec3({ x: 1.15, y: 1.82, z: -6.2 }, { x: 0.85, y: 1.64, z: -3.9 }, sub);
        target = lerpVec3({ x: 0.0, y: 1.52, z: -0.6 }, { x: -1.8, y: 0.95, z: -1.8 }, sub);
      } else {
        const sub = smootherstep(0.45, 1.0, u);
        position = lerpVec3({ x: 0.85, y: 1.64, z: -3.9 }, { x: -2.1, y: 0.62, z: -0.3 }, sub);
        target = lerpVec3({ x: -1.8, y: 0.95, z: -1.8 }, { x: -4.4, y: 0.48, z: -3.4 }, sub);
      }
      fov = 42;
      dofBlur = 0.25;
      break;
    }
    case 4: {
      // SHOT 04 (0:48-1:04): Intimate 50mm side-profile on Crawler's left fingers placing single nail (52.2..54.5s) -> tighten for visceral skull jhatka (55.2s)
      if (u < 0.36) {
        const sub = smootherstep(0.0, 0.36, u);
        position = lerpVec3({ x: 1.72, y: 1.38, z: -2.95 }, { x: 1.36, y: 1.66, z: -3.72 }, sub);
        target = lerpVec3({ x: -0.45, y: 1.60, z: -5.08 }, { x: -0.18, y: 1.76, z: -5.12 }, sub);
        fov = lerp(38, 33, sub);
        dofBlur = 0.46;
      } else {
        const sub = smootherstep(0.36, 1.0, u);
        position = lerpVec3({ x: 1.36, y: 1.66, z: -3.72 }, { x: 1.16, y: 1.54, z: -3.30 }, sub);
        target = lerpVec3({ x: -0.18, y: 1.76, z: -5.12 }, { x: -0.06, y: 1.68, z: -5.16 }, sub);
        fov = lerp(33, 30, smootherstep(0.0, 0.32, sub));
        dofBlur = 0.52;
      }
      roll = strikeImpulse * -0.052;
      break;
    }
    case 5: {
      // SHOT 05 (1:04-1:22): Overlap Gentle Walker's serene exit in frame with Sprinter's sudden charge down central fissure -> 15.5m Atrium Crane (ZERO CLIP!)
      if (u < 0.36) {
        const sub = smootherstep(0, 0.36, u);
        position = lerpVec3({ x: 3.9, y: 1.38, z: -0.5 }, { x: 2.15, y: 1.46, z: -1.75 }, sub);
        target = lerpVec3({ x: 3.6, y: 1.42, z: -3.8 }, { x: 0.45, y: 1.44, z: -4.85 }, sub);
        fov = 40;
      } else if (u < 0.68) {
        // Whip-frame catching Walker drifting serenely off right while Sprinter charges dead-center down the fissure!
        const sub = smootherstep(0.36, 0.68, u);
        position = lerpVec3({ x: -1.95, y: 0.96, z: 6.4 }, { x: -1.55, y: 1.30, z: -1.45 }, sub);
        target = lerpVec3({ x: 0.85, y: 1.34, z: 2.2 }, { x: 0.10, y: 1.44, z: -4.95 }, sub);
        fov = lerp(49, 44, sub);
      } else {
        // Ascending crane strictly inside x = 0 central 15.5m recessed light-well chasm!
        const sub = smootherstep(0.68, 1.0, u);
        position = lerpVec3({ x: 0.0, y: 3.9, z: 2.0 }, { x: 0.0, y: 12.6, z: 6.8 }, sub);
        target = lerpVec3({ x: 0.0, y: 1.0, z: -5.1 }, { x: 0.0, y: 0.55, z: -5.8 }, sub);
        fov = 52;
      }
      break;
    }
    case 6: {
      // SHOT 06 (1:22-1:38): Intimate tracking profile on the Weird One + broken stick & dropping nails
      if (u < 0.52) {
        const sub = smootherstep(0, 0.52, u);
        position = lerpVec3({ x: -2.6, y: 1.12, z: -6.0 }, { x: -1.45, y: 0.95, z: -1.8 }, sub);
        target = lerpVec3({ x: -3.0, y: 1.08, z: -7.2 }, { x: 0.15, y: 1.05, z: -2.4 }, sub);
        fov = 38;
        dofBlur = 0.48;
      } else {
        const sub = smootherstep(0.52, 1.0, u);
        position = lerpVec3({ x: -1.5, y: 1.42, z: -2.7 }, { x: -1.1, y: 1.48, z: -1.7 }, sub);
        target = lerpVec3({ x: 0.55, y: 1.35, z: -0.4 }, { x: 0.65, y: 1.45, z: 0.9 }, sub);
        fov = 36;
        dofBlur = 0.35;
      }
      break;
    }
    case 7: {
      // SHOT 07 (1:38-1:58): Awakening — corridor-safe pullback tracking the receding piers into Painting 2!
      if (u < 0.42) {
        const sub = smootherstep(0, 0.42, u);
        position = lerpVec3({ x: -1.2, y: 1.46, z: -1.9 }, { x: -2.6, y: 1.48, z: 5.4 }, sub);
        target = lerpVec3({ x: 0.8, y: 1.55, z: 0.8 }, { x: 5.2, y: 3.4, z: -2.8 }, sub);
        fov = lerp(38, 44, sub);
      } else {
        const sub = smootherstep(0.42, 1.0, u);
        position = lerpVec3({ x: -2.6, y: 1.48, z: 5.4 }, { x: -4.8, y: 1.28, z: 14.8 }, sub);
        target = lerpVec3({ x: 5.2, y: 3.4, z: -2.8 }, { x: 6.2, y: 2.2, z: -8.5 }, sub);
        fov = lerp(44, 46, sub);
      }
      break;
    }
    case 8: {
      // SHOT 08 (1:58-2:16): PAINTING 2 EXACT PLANETARY COMPOSITION (18-24m orb right, JL + 4.8m train left)
      position = lerpVec3({ x: -3.6, y: 0.96, z: 16.4 }, { x: -3.2, y: 0.90, z: 18.2 }, ease);
      target = lerpVec3({ x: 4.2, y: 1.45, z: -7.5 }, { x: 4.7, y: 1.40, z: -8.2 }, ease);
      fov = lerp(47, 45, ease);
      break;
    }
    case 9: {
      // SHOT 09 (2:16-2:30): Front 3/4 chiaroscuro close-up — screaming jaw & unveiled face crisply lit while Weird One slips visibly behind her shoulder to rip patti (139.2s)!
      const faceYaw = jlState.rotationY;
      const orbitOffset = lerp(-0.44, 0.16, smootherstep(0.0, 0.72, u));
      const camYaw = faceYaw + orbitOffset;
      const dist = lerp(2.35, 1.48, smootherstep(0.24, 1.0, u));
      position = {
        x: jlPos.x + Math.sin(camYaw) * dist,
        y: lerp(1.44, 1.50, u),
        z: jlPos.z + Math.cos(camYaw) * dist,
      };
      // Frame slight lead behind her right shoulder during 0..0.38 so Weird One's crouched hands are clearly visible!
      const behindOffset = (1.0 - smootherstep(0.22, 0.45, u)) * 0.22;
      target = {
        x: jlPos.x - Math.sin(faceYaw) * behindOffset,
        y: lerp(1.42, 1.38, smootherstep(0.25, 0.85, u)),
        z: jlPos.z - Math.cos(faceYaw) * behindOffset,
      };
      fov = lerp(37, 30, smootherstep(0.28, 1.0, u));
      roll = Math.sin(t * 28.0) * 0.024 * screamIntensity;
      dofBlur = 0.56;
      break;
    }
    case 10: {
      // SHOT 10 (2:30-2:44): Final nail impact -> slow ascending overhead crane revealing arterial crimson blood pool
      if (u < 0.34) {
        const sub = smootherstep(0, 0.34, u);
        position = lerpVec3(
          { x: jlPos.x + 1.85, y: 1.38, z: jlPos.z + 2.7 },
          { x: jlPos.x + 1.45, y: 1.18, z: jlPos.z + 2.25 },
          sub,
        );
        target = { x: jlPos.x - 0.1, y: lerp(1.38, 0.45, sub), z: jlPos.z };
        fov = 38;
        dofBlur = 0.28;
      } else {
        const sub = smootherstep(0.34, 1.0, u);
        position = lerpVec3(
          { x: jlPos.x + 1.2, y: 2.2, z: jlPos.z + 2.6 },
          { x: jlPos.x + 0.15, y: 7.4, z: jlPos.z + 1.2 },
          sub,
        );
        target = { x: jlPos.x, y: 0.05, z: jlPos.z };
        fov = lerp(40, 44, sub);
      }
      break;
    }
    case 11: {
      // SHOT 11 (2:44-2:54): Restless floating handheld dolly weaving through the 10 confused roaming cultists around her crimson corpse -> lock onto Finisher & Witness eye-lock!
      const handheldX = Math.sin(t * 1.45) * 0.16 + Math.cos(t * 2.7) * 0.06;
      const handheldY = Math.sin(t * 1.9) * 0.055;
      if (u < 0.54) {
        const sub = smootherstep(0.0, 0.54, u);
        const basePos = lerpVec3({ x: 2.4, y: 1.42, z: 7.4 }, { x: -2.6, y: 1.38, z: 8.6 }, sub);
        position = { x: basePos.x + handheldX, y: basePos.y + handheldY, z: basePos.z };
        target = lerpVec3({ x: -2.0, y: 0.72, z: -2.5 }, { x: -1.4, y: 1.52, z: -4.5 }, sub);
        fov = lerp(44, 41, sub);
        roll = Math.sin(t * 1.15) * 0.016;
        dofBlur = 0.24;
      } else {
        // Settle into stark silent two-shot locking BOTH Finisher (-3.5, 4.5) and Witness (0.8, 5.2) with roaming crowd behind!
        const sub = smootherstep(0.54, 1.0, u);
        const basePos = lerpVec3({ x: -2.6, y: 1.38, z: 8.6 }, { x: -1.15, y: 1.36, z: 9.8 }, sub);
        position = { x: basePos.x + handheldX * (1 - sub), y: basePos.y + handheldY * (1 - sub), z: basePos.z };
        target = lerpVec3({ x: -1.4, y: 1.52, z: -4.5 }, { x: -1.35, y: 1.62, z: 2.2 }, sub);
        fov = lerp(41, 40, sub);
        dofBlur = 0.20;
      }
      break;
    }
    case 12: {
      // SHOT 12 (2:54-3:00): Tight devastating hero frame — BOTH Finisher's two-hand hammering gesture & Witness's motionless mask against dying eclipse & bewildered crowd!
      position = lerpVec3({ x: -0.65, y: 1.16, z: 10.2 }, { x: -1.15, y: 1.12, z: 8.85 }, ease);
      target = lerpVec3({ x: -1.45, y: 1.68, z: 4.1 }, { x: -1.55, y: 1.78, z: 3.6 }, ease);
      fov = lerp(39, 34, ease);
      dofBlur = 0.22;
      break;
    }
  }

  const breatheX = Math.sin(t * 0.7) * 0.016;
  const breatheY = Math.cos(t * 0.53) * 0.012;
  const shake = clamp01(strikeImpulse * 0.85 + screamIntensity * 0.9);
  const shakeX = (Math.sin(t * 67.0) * 0.055 + Math.cos(t * 103.0) * 0.035) * shake;
  const shakeY = (Math.cos(t * 79.0) * 0.05 + Math.sin(t * 119.0) * 0.03) * shake;

  const finalPos: Vec3Tuple = {
    x: position.x + breatheX + shakeX,
    y: Math.max(CAMERA_CORRIDOR.minY + 0.05, position.y + breatheY + shakeY),
    z: position.z,
  };

  // True optical focal distance for GPU Bokeh DepthOfFieldNode
  const focusDistance = Math.max(
    0.8,
    Math.hypot(target.x - finalPos.x, target.y - finalPos.y, target.z - finalPos.z),
  );

  return {
    position: finalPos,
    target,
    fov,
    roll,
    shake,
    dofBlur,
    focusDistance,
  };
}

/** Master deterministic timeline evaluator: returns the exact film state at time `t` in [0, 180]. */
export function evaluateTimeline(rawT: number): FilmFrameState {
  const t = clamp(rawT, 0, FILM_DURATION);
  const shot = getShotAtTime(t);
  const shotProgress = clamp01((t - shot.start) / (shot.end - shot.start));

  const { impulse: strikeImpulse, jhatka, kineticFreeze, activeSphereBurst } = computeStrikeImpulse(t);

  const screamIntensity =
    t >= 139.2 && t <= 150.2
      ? smootherstep(139.2, 140.4, t) * (1 - smootherstep(147.8, 150.2, t))
      : 0;

  const fluorescentK = computeFluorescentK(t);
  const orbGlow =
    t < 98.0
      ? 0.0
      : smootherstep(98.0, 100.5, t) * (1 - 0.52 * smootherstep(166.0, 177.0, t));

  const eclipseMix = smootherstep(98.6, 110.5, t);
  const mirrorFlood = smootherstep(99.2, 112.0, t);
  const hallExpansion = smootherstep(100.5, 118.0, t);

  // Painting 2 Planetary Eclipse Orb (18.2m diameter -> eclipseScale = 7.6 on 6m corona plane!)
  const orbGrow = smootherstep(98.2, 116.5, t);
  const eclipsePosition: Vec3Tuple = {
    x: lerp(0.55, 20.5, orbGrow),
    y: lerp(1.65, 9.6, orbGrow),
    z: lerp(0.8, -24.0, orbGrow),
  };
  const eclipseScale = lerp(0.45, 7.6, orbGrow) * (1 - 0.1 * smootherstep(166.0, 177.0, t));

  // Expanding crimson blood pool in Shots 10-12
  const bloodPoolRadius = t >= 155.2 ? smootherstep(155.2, 165.5, t) * 2.75 : 0.0;

  // Distant faceless silhouettes emerging out of the foggy Dark Portal in Shots 11-12 (Refinement #7)
  const portalSilhouettesProgress = smootherstep(162.5, 177.0, t);

  const rippleEnergy = clamp01(
    0.18 + strikeImpulse * 0.55 + screamIntensity * 1.15 + (t >= 118.5 && t <= 130 ? 0.45 : 0),
  );
  const waterDropPhase = (t * 0.42) % 1.0;

  const justiceLady = computeJusticeLadyState(t, jhatka, screamIntensity);
  const cultists = computeCultists(t, justiceLady);
  const camera = computeCamera(t, shot, shotProgress, justiceLady, strikeImpulse, screamIntensity);

  const mossSplit = smootherstep(98.5, 106.0, t) * (1 - 0.35 * smootherstep(166.0, 176.0, t));
  const monochrome = 1.0 - mossSplit;
  const crimsonBleed = smootherstep(154.8, 158.0, t);
  const cutToBlack = t >= 177.15 ? 1.0 : t < 0.8 ? 1.0 - smootherstep(0.0, 0.8, t) : 0.0;

  const grade: GradeState = {
    monochrome,
    mossSplit,
    crimsonBleed,
    exposure: lerp(1.06, 1.14, mossSplit) * (1 - 0.22 * smootherstep(166.0, 176.8, t)) + kineticFreeze * 0.14,
    vignette: lerp(0.54, 0.64, mossSplit) + screamIntensity * 0.18,
    chromaticAberration: strikeImpulse * 0.0068 + kineticFreeze * 0.011 + screamIntensity * 0.0085,
    cutToBlack,
  };

  let activeCaption: CaptionEvent | null = null;
  let captionOpacity = 0;
  for (const cap of CAPTIONS) {
    if (t >= cap.start && t <= cap.end) {
      activeCaption = cap;
      const fadeIn = smootherstep(cap.start, cap.start + 0.55, t);
      const fadeOut = 1 - smootherstep(cap.end - 0.55, cap.end, t);
      captionOpacity = cap.style === 'finale' ? 1.0 : Math.min(fadeIn, fadeOut);
      break;
    }
  }

  return {
    t,
    shot,
    shotProgress,
    camera,
    grade,
    world: {
      fluorescentK,
      orbGlow,
      eclipseMix,
      mirrorFlood,
      hallExpansion,
      eclipsePosition,
      eclipseScale,
      bloodPoolRadius,
      screamIntensity,
      rippleEnergy,
      waterDropPhase,
      portalSilhouettesProgress,
    },
    justiceLady,
    cultists,
    activeCaption,
    captionOpacity,
    strikeImpulse,
    kineticFreeze,
    activeSphereBurst,
  };
}
