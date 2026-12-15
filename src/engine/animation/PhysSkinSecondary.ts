import * as THREE from 'three/webgpu';

/**
 * ============================================================================
 * `zju3dv/PhysSkin` SECONDARY SOFT-TISSUE PLAYER (`PhysSkinSecondary.ts`)
 * ============================================================================
 * Zero-overhead runtime player for optional offline-baked `PhysSkin` secondary
 * elastic soft-tissue morph/displacement tracks (`public/jlassets/anims/*_physskin.json`).
 *
 * Behavior:
 *  - When no baked `*_physskin.json` file is present, runs as a pure 0-cost no-op.
 *  - When baked PhysSkin morph tracks are loaded onto a skinned mesh with matching
 *    `morphTargetDictionary` keys (e.g. `physskin_chest_heave`, `physskin_jhatka_lag`,
 *    `physskin_shoulder_jiggle`), interpolates and applies secondary soft-tissue
 *    inertia deterministically at any scrubbed timestamp!
 */

export interface PhysSkinFrame {
  time: number;
  /** Map of PhysSkin morph target channel -> normalized elastic displacement weight. */
  channels: Record<string, number>;
}

export interface PhysSkinTrack {
  schemaVersion: number;
  actorId: string;
  fps: number;
  stiffness?: number;
  damping?: number;
  frames: PhysSkinFrame[];
}

export interface PhysSkinPlayer {
  readonly actorId: string;
  readonly loaded: boolean;
  readonly track: PhysSkinTrack | null;
  setTrack: (track: PhysSkinTrack | null) => void;
  applyAtTime: (
    root: THREE.Object3D,
    t: number,
    impulseGain?: number,
  ) => { appliedTargets: number; peakWeight: number };
}

export function createPhysSkinPlayer(actorId: string, initialTrack: PhysSkinTrack | null = null): PhysSkinPlayer {
  let track: PhysSkinTrack | null = initialTrack;

  return {
    actorId,
    get loaded() {
      return Boolean(track && track.frames.length > 0);
    },
    get track() {
      return track;
    },
    setTrack(next) {
      track = next;
    },
    applyAtTime(root, t, impulseGain = 1.0) {
      // Zero-cost no-op when no offline PhysSkin cache is loaded
      if (!track || track.frames.length === 0) {
        return { appliedTargets: 0, peakWeight: 0 };
      }

      const frames = track.frames;
      let hi = 0;
      while (hi < frames.length - 1 && frames[hi].time < t) {
        hi++;
      }
      const lo = Math.max(0, hi - 1);
      const f0 = frames[lo];
      const f1 = frames[hi];
      const span = Math.max(1e-5, f1.time - f0.time);
      const alpha = lo === hi ? 0 : Math.max(0, Math.min(1, (t - f0.time) / span));

      let appliedTargets = 0;
      let peakWeight = 0;

      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return;
        for (const [channel, w0] of Object.entries(f0.channels)) {
          const idx = mesh.morphTargetDictionary[channel];
          if (idx === undefined) continue;
          const w1 = f1.channels[channel] ?? w0;
          const w = Math.max(-1, Math.min(1.5, (w0 + (w1 - w0) * alpha) * impulseGain));
          mesh.morphTargetInfluences[idx] = w;
          appliedTargets++;
          if (Math.abs(w) > peakWeight) peakWeight = Math.abs(w);
        }
      });

      return { appliedTargets, peakWeight };
    },
  };
}

/**
 * Best-effort optional loader for offline-baked `*_physskin.json` soft-tissue caches.
 * Quietly returns `null` when no baked cache exists (zero console errors).
 */
export async function tryLoadPhysSkinTrack(url: string): Promise<PhysSkinTrack | null> {
  try {
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const json = (await resp.json()) as PhysSkinTrack;
    if (!json || !Array.isArray(json.frames)) return null;
    return json;
  } catch {
    return null;
  }
}
