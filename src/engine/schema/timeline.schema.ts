import { z } from 'zod';
import { Vec3Schema } from './scene.schema';

/**
 * Strict Zod schema for deterministic `*.timeline.json` cinema screenplay files.
 */

export const ShotSchema = z
  .object({
    id: z.number().int().min(1).describe('1-based sequential shot index.'),
    code: z.string().min(1).describe('Two-digit formatted shot code (e.g. "01", "12").'),
    title: z.string().min(1).describe('Screenplay beat title displayed in HUD and NLE timeline.'),
    start: z.number().min(0).describe('Shot start time in seconds.'),
    end: z.number().positive().describe('Shot end time in seconds.'),
    act: z.union([z.literal(1), z.literal(2), z.literal(3)]).describe('Narrative Act (1, 2, or 3).'),
  })
  .refine((s) => s.end > s.start, { message: 'Shot end time must exceed start time.' })
  .describe('Single contiguous shot interval on the master cinema timeline.');

export const StrikeEventSchema = z
  .object({
    time: z.number().min(0).describe('Exact hammer-impact timestamp in seconds.'),
    actor: z
      .enum(['crawler', 'walker', 'sprinter', 'relentlessA', 'relentlessB', 'finisher'])
      .describe('Striking actor entity role.'),
    intensity: z.number().min(0.1).max(3.0).describe('Impact force scaling cervical jhatka, fluid ripples, and foley.'),
    sphereBurst: z
      .enum(['laugh', 'gunshot', 'gasp', 'cry', 'vacuum'])
      .describe('Unseen Sphere spectral voice burst triggered synchronously on impact.'),
    heroKineticAccent: z.boolean().optional().describe('Trigger 2-frame kinetic micro-freeze & optical shock accent.'),
    fatal: z.boolean().optional().describe('Marks the fatal Shot 10 blow triggering collapse and arterial blood pool.'),
  })
  .describe('Deterministic hammer-strike impact event.');

export const CaptionSchema = z
  .object({
    start: z.number().min(0).describe('Caption fade-in start time in seconds.'),
    end: z.number().positive().describe('Caption fade-out end time in seconds.'),
    text: z.string().min(1).describe('On-screen title, whisper, subtitle, or finale card text.'),
    style: z
      .enum(['title', 'subtitle', 'whisper', 'finale'])
      .describe('Typographic presentation style.'),
  })
  .refine((c) => c.end > c.start, { message: 'Caption end time must exceed start time.' })
  .describe('Timed screenplay title or subtitle overlay.');

export const CameraKeyframeSchema = z
  .object({
    time: z.number().min(0).describe('Keyframe timestamp in seconds.'),
    position: Vec3Schema.describe('Camera world position [x, y, z] in meters.'),
    target: Vec3Schema.describe('Camera look-at target [x, y, z] in meters.'),
    fov: z.number().min(12).max(110).default(45).describe('Vertical FOV in degrees.'),
    roll: z.number().default(0).describe('Dutch roll angle in radians.'),
    focusDistance: z.number().min(0.2).max(200).optional().describe('Bokeh DOF focus distance in meters.'),
  })
  .describe('Declarative camera keyframe.');

export const CameraTrackSchema = z
  .object({
    shotCode: z.string().min(1).describe('Associated shot code.'),
    interpolation: z.enum(['linear', 'smoothstep', 'catmullRom']).default('smoothstep').describe('Interpolation curve between keyframes.'),
    keyframes: z.array(CameraKeyframeSchema).min(1).describe('Ordered camera keyframes within this shot.'),
  })
  .describe('Per-shot declarative camera track.');

export const ActorBeatSchema = z
  .object({
    start: z.number().min(0).describe('Beat start timestamp in seconds.'),
    end: z.number().positive().describe('Beat end timestamp in seconds.'),
    clip: z.string().min(1).describe('Primary Mixamo FBX animation clip key.'),
    secondaryClip: z.string().optional().describe('Optional crossfade secondary clip key.'),
    positionStart: Vec3Schema.optional().describe('Actor world position at beat start.'),
    positionEnd: Vec3Schema.optional().describe('Actor world position at beat end.'),
    actionNote: z.string().optional().describe('Director staging note for AI agents and animators.'),
  })
  .describe('Single timed acting beat for a character entity.');

export const MotionBrickTrackSchema = z
  .enum(['full', 'lowerBody', 'torsoHead', 'leftArm', 'rightArm'])
  .describe('Body-part bone mask track for composable MotionBricks layering.');

export const MotionBrickSchema = z
  .object({
    id: z.string().min(1).describe('Unique MotionBrick identifier.'),
    actorId: z.string().min(1).describe('Target character entity id (e.g. "justice_lady", "cultist_crawler").'),
    track: MotionBrickTrackSchema,
    startT: z.number().min(0).describe('Brick start timestamp in seconds.'),
    endT: z.number().positive().describe('Brick end timestamp in seconds.'),
    source: z
      .string()
      .min(1)
      .describe(
        'Animation clip key, .fbx/.bvh/.glb path, or procedural pose preset (point_eclipse, hold_taraazoo, two_finger_pinch, hammer_gesture, awe_freeze, coupled_breath_jhatka).',
      ),
    weight: z.number().min(0).max(1).default(1).describe('Layer blend weight in [0..1].'),
    easeIn: z.number().min(0).max(10).default(0.35).describe('Smootherstep fade-in duration in seconds.'),
    easeOut: z.number().min(0).max(10).default(0.35).describe('Smootherstep fade-out duration in seconds.'),
    loop: z.boolean().optional().describe('Loop source clip continuously while active.'),
    speed: z.number().min(0.1).max(4).optional().describe('Playback speed multiplier for clip-backed bricks (default 1.0).'),
    rootMotionLock: z.boolean().optional().describe('Lock XZ root displacement when layering over staged blocking.'),
    priority: z.number().int().min(0).max(100).optional().describe('Higher priority bricks evaluate later in the stack.'),
    enabled: z.boolean().optional().describe('Optional live mute toggle in [F1] MotionBricks Editor (default true).'),
    prompt: z.string().optional().describe('Original NVlabs/motionbricks text prompt metadata for regeneration.'),
  })
  .refine((b) => b.endT > b.startT, { message: 'MotionBrick endT must exceed startT.' })
  .describe('Composable multi-body-part MotionBrick interval.');

export const ActorTrackSchema = z
  .object({
    entityId: z.string().min(1).describe('Target character entity id from *.scene.json.'),
    beats: z.array(ActorBeatSchema).min(1).describe('Ordered acting beats across the film.'),
    motionBricks: z.array(MotionBrickSchema).optional().describe('Optional inline per-actor composable MotionBricks.'),
  })
  .describe('Per-actor declarative screenplay staging track.');

export const WorldCurvePointSchema = z
  .object({
    time: z.number().min(0).describe('Timestamp in seconds.'),
    value: z.number().describe('Scalar curve value at this timestamp.'),
  })
  .describe('Scalar keyframe point on a world parameter curve.');

export const WorldCurveSchema = z
  .object({
    parameter: z
      .enum([
        'fluorescentK',
        'orbGlow',
        'eclipseMix',
        'mirrorFlood',
        'hallExpansion',
        'bloodPoolRadius',
        'screamIntensity',
        'portalSilhouettesProgress',
      ])
      .describe('Target deterministic world uniform/state channel.'),
    points: z.array(WorldCurvePointSchema).min(2).describe('Monotonic keyframe points defining the curve.'),
  })
  .describe('Declarative piecewise world-state curve.');

export const TimelineSchema = z
  .object({
    schemaVersion: z.literal(1).describe('Timeline schema version (currently 1).'),
    id: z.string().min(1).describe('Unique timeline identifier.'),
    title: z.string().min(1).describe('Human-readable screenplay timeline title.'),
    duration: z.number().positive().describe('Total film duration in seconds (e.g. 180.0).'),
    fps: z.number().int().min(12).max(120).default(30).describe('Reference authoring & export frame rate.'),
    evaluatorProfile: z
      .enum(['narah_justice_lady_180s', 'declarative_keyframes'])
      .default('declarative_keyframes')
      .describe('Deterministic evaluator profile: canonical Narah 180s film solver or pure keyframe track solver.'),
    shots: z.array(ShotSchema).min(1).describe('Contiguous shot definitions spanning [0, duration].'),
    strikeEvents: z.array(StrikeEventSchema).default([]).describe('Synchronized kinetic impact events.'),
    captions: z.array(CaptionSchema).default([]).describe('Timed titles, whispers, subtitles, and finale cards.'),
    cameraTracks: z.array(CameraTrackSchema).default([]).describe('Declarative camera keyframe tracks.'),
    actorTracks: z.array(ActorTrackSchema).default([]).describe('Declarative character acting & blocking tracks.'),
    motionBricks: z.array(MotionBrickSchema).default([]).describe('Composable multi-body-part MotionBricks timeline tracks.'),
    worldCurves: z.array(WorldCurveSchema).default([]).describe('Declarative world lighting, eclipse, fluid, and grade curves.'),
  })
  .describe('Declarative Narah Studio Engine cinema timeline (*.timeline.json).');

export type ShotRecord = z.infer<typeof ShotSchema>;
export type StrikeEventRecord = z.infer<typeof StrikeEventSchema>;
export type CaptionRecord = z.infer<typeof CaptionSchema>;
export type CameraTrackRecord = z.infer<typeof CameraTrackSchema>;
export type ActorTrackRecord = z.infer<typeof ActorTrackSchema>;
export type MotionBrickTrack = z.infer<typeof MotionBrickTrackSchema>;
export type MotionBrickRecord = z.infer<typeof MotionBrickSchema>;
export type WorldCurveRecord = z.infer<typeof WorldCurveSchema>;
export type TimelineDocument = z.infer<typeof TimelineSchema>;

export function validateTimeline(data: unknown): TimelineDocument {
  return TimelineSchema.parse(data);
}
