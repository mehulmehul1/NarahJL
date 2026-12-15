import fs from 'node:fs';
import path from 'node:path';
import { parseBvhTextToSource } from '../../src/engine/animation/bvhRetarget';
import {
  TimelineSchema,
  type MotionBrickRecord,
  type MotionBrickTrack,
} from '../../src/engine/schema/timeline.schema';

const ROOT_DIR = process.cwd();
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{2,64}$/;
const VALID_TRACKS = new Set<MotionBrickTrack>([
  'full',
  'lowerBody',
  'torsoHead',
  'leftArm',
  'rightArm',
]);

export interface GenerateMotionBrickRequest {
  project?: string;
  brickId: string;
  actorId: string;
  track: MotionBrickTrack;
  prompt: string;
  startT: number;
  endT: number;
  easeIn?: number;
  easeOut?: number;
  weight?: number;
  seed?: number;
  serverUrl?: string;
}

export interface GenerateMotionBrickResult {
  ok: boolean;
  brick?: MotionBrickRecord;
  bvhPath?: string;
  jointCount?: number;
  durationSec?: number;
  timelinePath?: string;
  error?: string;
  setupHint?: string;
}

function validateHttpUrl(raw: string): URL {
  const parsed = new URL(raw);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported MOTIONBRICKS_SERVER_URL protocol "${parsed.protocol}". Use http:// or https://.`);
  }
  return parsed;
}

function resolveProjectDir(projectArg: string): string {
  const projectsRoot = path.resolve(ROOT_DIR, 'public/projects');
  let candidate = path.isAbsolute(projectArg)
    ? path.resolve(projectArg)
    : path.resolve(ROOT_DIR, projectArg);

  if (!fs.existsSync(path.join(candidate, 'project.json'))) {
    candidate = path.resolve(projectsRoot, projectArg);
  }
  if (!candidate.startsWith(projectsRoot + path.sep) || !fs.existsSync(path.join(candidate, 'project.json'))) {
    throw new Error(`Project "${projectArg}" not found under public/projects/.`);
  }
  return candidate;
}

/**
 * Calls an external NVlabs/motionbricks PyTorch diffusion sidecar server (`MOTIONBRICKS_SERVER_URL`),
 * validates the returned `.bvh` skeleton against our ANNY canonical retargeter, writes it atomically
 * under `public/<assetRoot>/anims/bricks/<brickId>.bvh`, and upserts the brick into the project's timeline JSON.
 */
export async function generateMotionBrickViaSidecar(
  req: GenerateMotionBrickRequest,
): Promise<GenerateMotionBrickResult> {
  if (!SAFE_ID_RE.test(req.brickId)) {
    return { ok: false, error: 'brickId must be 2–64 alphanumeric/underscore/hyphen characters.' };
  }
  if (!VALID_TRACKS.has(req.track)) {
    return { ok: false, error: `Invalid track "${req.track}".` };
  }
  if (!req.prompt || !req.prompt.trim()) {
    return { ok: false, error: 'prompt must be a non-empty natural-language motion description.' };
  }
  if (!Number.isFinite(req.startT) || !Number.isFinite(req.endT) || req.endT <= req.startT) {
    return { ok: false, error: `Invalid time range [${req.startT}, ${req.endT}].` };
  }

  const rawServerUrl = (req.serverUrl ?? process.env.MOTIONBRICKS_SERVER_URL ?? '').trim();
  if (!rawServerUrl) {
    return {
      ok: false,
      error: 'MOTIONBRICKS_SERVER_URL is not configured.',
      setupHint:
        'Start the NVlabs/motionbricks sidecar (see tools/motion-bridge/SETUP_MOTIONBRICKS_AND_PHYSSKIN.md) and set MOTIONBRICKS_SERVER_URL=http://127.0.0.1:8188.',
    };
  }

  let endpointUrl: URL;
  try {
    const base = validateHttpUrl(rawServerUrl);
    endpointUrl = new URL('/generate_bvh', base);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }

  const projectDir = resolveProjectDir(req.project ?? 'public/projects/narah-justice-lady');
  const manifest = JSON.parse(fs.readFileSync(path.join(projectDir, 'project.json'), 'utf8')) as {
    assetRoot?: string;
    entryTimeline?: string;
  };
  const cleanAssetRoot = (manifest.assetRoot ?? '/jlassets/').replace(/^\/+|\/+$/g, '');
  const assetsRoot = path.resolve(ROOT_DIR, 'public', cleanAssetRoot);
  const bricksDir = path.resolve(assetsRoot, 'anims/bricks');
  if (!bricksDir.startsWith(assetsRoot + path.sep)) {
    return { ok: false, error: 'Path confinement rejected bricks output directory.' };
  }

  const durationSec = Math.max(0.5, Math.min(30, req.endT - req.startT));

  let bvhText = '';
  try {
    const response = await fetch(endpointUrl.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: req.prompt.trim(),
        body_part: req.track,
        duration_sec: Number(durationSec.toFixed(2)),
        fps: 30,
        seed: req.seed ?? 42,
      }),
    });
    if (!response.ok) {
      return {
        ok: false,
        error: `MotionBricks sidecar returned HTTP ${response.status}: ${await response.text().catch(() => '')}`,
      };
    }
    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const json = (await response.json()) as { bvh?: string; error?: string };
      if (!json.bvh) {
        return { ok: false, error: json.error ?? 'MotionBricks sidecar JSON response missing "bvh" field.' };
      }
      bvhText = json.bvh;
    } else {
      bvhText = await response.text();
    }
  } catch (err) {
    return {
      ok: false,
      error: `Failed to reach MotionBricks sidecar at ${endpointUrl.toString()}: ${
        err instanceof Error ? err.message : String(err)
      }`,
      setupHint: 'Check tools/motion-bridge/SETUP_MOTIONBRICKS_AND_PHYSSKIN.md for local/Colab FastAPI server setup.',
    };
  }

  // Verify the returned BVH parses cleanly into canonical m_<Bone> tracks before writing to disk
  let parsedSource;
  try {
    parsedSource = parseBvhTextToSource(bvhText, req.brickId);
  } catch (err) {
    return {
      ok: false,
      error: `Returned BVH failed verification: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  fs.mkdirSync(bricksDir, { recursive: true });
  const targetBvhPath = path.resolve(bricksDir, `${req.brickId}.bvh`);
  if (!targetBvhPath.startsWith(bricksDir + path.sep)) {
    return { ok: false, error: 'Path confinement rejected BVH write target.' };
  }
  const tmpBvh = `${targetBvhPath}.tmp`;
  fs.writeFileSync(tmpBvh, bvhText, 'utf8');
  fs.renameSync(tmpBvh, targetBvhPath);

  const relSource = `anims/bricks/${req.brickId}.bvh`;
  const brick: MotionBrickRecord = {
    id: req.brickId,
    actorId: req.actorId,
    track: req.track,
    source: relSource,
    prompt: req.prompt.trim(),
    startT: Number(req.startT.toFixed(3)),
    endT: Number(req.endT.toFixed(3)),
    easeIn: req.easeIn ?? 0.35,
    easeOut: req.easeOut ?? 0.35,
    weight: req.weight ?? 1.0,
    loop: false,
    speed: 1.0,
    enabled: true,
  };

  let timelineRelOut: string | undefined;
  if (manifest.entryTimeline) {
    const tlPath = path.resolve(projectDir, manifest.entryTimeline);
    if (tlPath.startsWith(projectDir + path.sep) && fs.existsSync(tlPath)) {
      const rawTl = JSON.parse(fs.readFileSync(tlPath, 'utf8')) as Record<string, unknown>;
      const existing = Array.isArray(rawTl.motionBricks) ? (rawTl.motionBricks as MotionBrickRecord[]) : [];
      const next = existing.filter((b) => b.id !== brick.id);
      next.push(brick);
      const parsed = TimelineSchema.safeParse({ ...rawTl, motionBricks: next });
      if (!parsed.success) {
        return {
          ok: false,
          error: `Timeline Zod validation failed after inserting MotionBrick: ${parsed.error.issues[0]?.message ?? 'unknown'}`,
        };
      }
      const tmpTl = `${tlPath}.tmp`;
      fs.writeFileSync(tmpTl, JSON.stringify(parsed.data, null, 2) + '\n', 'utf8');
      fs.renameSync(tmpTl, tlPath);
      timelineRelOut = path.relative(ROOT_DIR, tlPath);
    }
  }

  return {
    ok: true,
    brick,
    bvhPath: path.relative(ROOT_DIR, targetBvhPath),
    jointCount: parsedSource.boneCount,
    durationSec: Number(parsedSource.clip.duration.toFixed(2)),
    timelinePath: timelineRelOut,
  };
}

// CLI entrypoint: npx tsx tools/motion-bridge/motionbricks_bridge.ts --actor justice_lady --track rightArm --prompt "..." --start 124 --end 132 --id jl_point_gen
const isCli =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith('motionbricks_bridge.ts');

if (isCli) {
  const args = process.argv.slice(2);
  const getArg = (flag: string, fallback = ''): string => {
    const idx = args.indexOf(flag);
    return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
  };

  const req: GenerateMotionBrickRequest = {
    project: getArg('--project', 'public/projects/narah-justice-lady'),
    brickId: getArg('--id', `brick_${Date.now()}`),
    actorId: getArg('--actor', 'justice_lady'),
    track: getArg('--track', 'rightArm') as MotionBrickTrack,
    prompt: getArg('--prompt', ''),
    startT: Number.parseFloat(getArg('--start', '0')),
    endT: Number.parseFloat(getArg('--end', '5')),
    easeIn: Number.parseFloat(getArg('--ease-in', '0.35')),
    easeOut: Number.parseFloat(getArg('--ease-out', '0.35')),
    weight: Number.parseFloat(getArg('--weight', '1')),
    seed: Number.parseInt(getArg('--seed', '42'), 10),
    serverUrl: getArg('--server', '') || undefined,
  };

  generateMotionBrickViaSidecar(req)
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
      if (!res.ok) process.exit(1);
    })
    .catch((err) => {
      console.error(err instanceof Error ? err.message : String(err));
      process.exit(1);
    });
}
