import type * as THREE from 'three/webgpu';
import {
  createFilmSequencer,
  type FilmSequencer,
  type SequencerVisualFlags,
} from '../sequencer';
import {
  FILM_DURATION,
  SHOTS,
  clamp,
  smootherstep,
  type CaptionEvent,
  type FilmFrameState,
  type ShotDefinition,
} from '../timeline';
import type { EventBus, TimelineDocument } from '../engine';
import type { FilmUniforms } from '../shaders';
import type { FilmWorld } from '../world';
import type { FilmCharacters } from '../characters';
import type { AudioLiveTelemetry, SpatialFilmAudio } from '../audio';
import type { HandwiredNeuralFluid } from '../neural/handwiredFluid';
import type { RadianceCascades3D } from '../neural/radianceCascades3D';
import type { NedoClothSystem } from '../neural/nedoCloth';

export interface CinemaSequencer extends FilmSequencer {
  readonly duration: number;
  readonly shots: readonly ShotDefinition[];
  readonly timelineDoc: TimelineDocument | null;
}

function resolveShotFromList(t: number, shots: readonly ShotDefinition[], duration: number): ShotDefinition {
  const clamped = clamp(t, 0, duration);
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    if (clamped >= s.start && (clamped < s.end || i === shots.length - 1)) {
      return s;
    }
  }
  return shots[shots.length - 1];
}

function resolveCaptionFromList(
  t: number,
  captions: readonly CaptionEvent[],
): { activeCaption: CaptionEvent | null; captionOpacity: number } {
  for (let i = 0; i < captions.length; i++) {
    const c = captions[i];
    if (t >= c.start && t <= c.end) {
      const fadeIn = smootherstep(c.start, Math.min(c.end, c.start + 0.55), t);
      const fadeOut = 1.0 - smootherstep(Math.max(c.start, c.end - 0.55), c.end, t);
      return { activeCaption: c, captionOpacity: Math.min(fadeIn, fadeOut) };
    }
  }
  return { activeCaption: null, captionOpacity: 0 };
}

/**
 * Data-driven Cinema Sequencer wrapping the deterministic WebGPU film pipeline.
 * Consumes a validated `*.timeline.json` document (shots, captions, strikes, duration)
 * and publishes `shotChange` and `strike` events onto the ECS `EventBus`.
 */
export function createCinemaSequencer(params: {
  uniforms: FilmUniforms;
  world: FilmWorld;
  characters: FilmCharacters;
  neuralFluid: HandwiredNeuralFluid;
  rc3d: RadianceCascades3D;
  audio: SpatialFilmAudio;
  nedoCloth: NedoClothSystem;
  act1BakedActive: boolean;
  timelineDoc?: TimelineDocument | null;
  eventBus?: EventBus;
}): CinemaSequencer {
  const {
    uniforms,
    world,
    characters,
    neuralFluid,
    rc3d,
    audio,
    nedoCloth,
    act1BakedActive,
    timelineDoc = null,
    eventBus,
  } = params;

  const baseSequencer = createFilmSequencer(
    uniforms,
    world,
    characters,
    neuralFluid,
    rc3d,
    audio,
    nedoCloth,
    act1BakedActive,
  );

  const duration = timelineDoc?.duration ?? FILM_DURATION;
  const shots: readonly ShotDefinition[] =
    timelineDoc && timelineDoc.shots.length > 0 ? timelineDoc.shots : SHOTS;
  const captions: readonly CaptionEvent[] | null =
    timelineDoc && timelineDoc.captions.length > 0 ? timelineDoc.captions : null;
  const strikes = timelineDoc?.strikeEvents ?? [];

  let lastShotCode = '';
  let lastEvalT = -1;

  const evaluateFilmAt: FilmSequencer['evaluateFilmAt'] = (
    t: number,
    camera: THREE.PerspectiveCamera,
    flags: SequencerVisualFlags,
    returnBlend,
    dt = 1 / 30,
  ): FilmFrameState => {
    const frame = baseSequencer.evaluateFilmAt(t, camera, flags, returnBlend, dt);

    // Apply declarative shot & caption definitions from *.timeline.json when supplied
    const resolvedShot = resolveShotFromList(frame.t, shots, duration);
    const resolvedCaption = captions ? resolveCaptionFromList(frame.t, captions) : null;

    const mergedFrame: FilmFrameState = {
      ...frame,
      shot: resolvedShot,
      shotProgress: clamp((frame.t - resolvedShot.start) / Math.max(1e-5, resolvedShot.end - resolvedShot.start), 0, 1),
      activeCaption: resolvedCaption ? resolvedCaption.activeCaption : frame.activeCaption,
      captionOpacity: resolvedCaption ? resolvedCaption.captionOpacity : frame.captionOpacity,
    };

    if (eventBus) {
      if (resolvedShot.code !== lastShotCode) {
        lastShotCode = resolvedShot.code;
        eventBus.emit('shotChange', {
          shotId: resolvedShot.id,
          shotCode: resolvedShot.code,
          shotTitle: resolvedShot.title,
          act: resolvedShot.act,
          time: frame.t,
        });
      }

      if (lastEvalT >= 0 && frame.t > lastEvalT && frame.t - lastEvalT < 0.25) {
        for (let i = 0; i < strikes.length; i++) {
          const ev = strikes[i];
          if (ev.time > lastEvalT && ev.time <= frame.t) {
            eventBus.emit('strike', {
              time: ev.time,
              actor: ev.actor,
              intensity: ev.intensity,
              sphereBurst: ev.sphereBurst,
              fatal: Boolean(ev.fatal),
            });
          }
        }
      }
      lastEvalT = frame.t;
    }

    return mergedFrame;
  };

  return {
    duration,
    shots,
    timelineDoc,
    evaluateFilmAt,
    getLatestAudioContext: (): AudioLiveTelemetry => baseSequencer.getLatestAudioContext(),
  };
}
