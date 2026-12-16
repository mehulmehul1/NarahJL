import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import WebSocket from 'ws';
import { STUDIO_MCP_TOOLS } from './toolRegistry';
import { validateProjectOnDisk } from '../../src/validator/validateProject';
import { RULES_CATALOG } from '../../src/validator/rules';
import { inspectGlbFile, inspectSplatFile, inspectBakedGiBinary } from '../../src/validator/assetInspectors';
import { unwrapGlbUv2 } from '../foil-uv/unwrap';
import { generateMotionBrickViaSidecar } from '../motion-bridge/motionbricks_bridge';
import { importExternalAsset } from '../asset-bridges/import_asset';
import { generateCityBlockout } from '../city-gen/build_city';
import type { MotionBrickTrack } from '../../src/engine/schema/timeline.schema';

const execFileAsync = promisify(execFile);

/**
 * ============================================================================
 * NARAH STUDIO ENGINE — LOCAL AI-NATIVE MCP SERVER (`tools/studio-mcp/server.ts`)
 * ============================================================================
 * Exposes all 38 precision studio tools over Model Context Protocol (stdio)
 * bridged via WebSocket (`ws://127.0.0.1:3000/__studio/ws?role=mcp`) to the
 * live running Vite viewport + safe local CLI tools (`execFile` with explicit
 * arg arrays, strict `path.resolve` + `path.sep` directory confinement).
 */

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, '../..');
const PROJECTS_BASE = path.resolve(WORKSPACE_ROOT, 'public/projects');
const WS_URL = process.env.NARAH_STUDIO_WS_URL ?? 'ws://127.0.0.1:3000/__studio/ws?role=mcp';
const PROJECT_ID_RE = /^[a-z0-9-]+$/;

function resolveConfinedProjectDir(projectId: string): string {
  if (!PROJECT_ID_RE.test(projectId)) {
    throw new Error(`Invalid projectId "${projectId}" (expected lowercase kebab-case).`);
  }
  const dir = path.resolve(PROJECTS_BASE, projectId);
  if (!dir.startsWith(PROJECTS_BASE + path.sep) || !fs.existsSync(path.join(dir, 'project.json'))) {
    throw new Error(`Project "${projectId}" not found under public/projects/.`);
  }
  return dir;
}

function resolveProjectAssetRoot(projectDir: string): { manifest: Record<string, unknown>; assetRootDir: string } {
  const manifest = JSON.parse(fs.readFileSync(path.join(projectDir, 'project.json'), 'utf8')) as Record<string, unknown>;
  const rawRoot = typeof manifest.assetRoot === 'string' ? manifest.assetRoot : '/jlassets/';
  const clean = rawRoot.replace(/^\/+|\/+$/g, '');
  const publicBase = path.resolve(WORKSPACE_ROOT, 'public');
  const assetRootDir = path.resolve(publicBase, clean);
  if (!assetRootDir.startsWith(publicBase + path.sep)) {
    throw new Error('Asset root escapes public/ directory.');
  }
  return { manifest, assetRootDir };
}

function resolveConfinedPath(baseDir: string, relPath: string): string {
  if (path.isAbsolute(relPath) || relPath.includes('..')) {
    throw new Error(`Path "${relPath}" must be relative without "..".`);
  }
  const abs = path.resolve(baseDir, relPath);
  if (!abs.startsWith(baseDir + path.sep) && abs !== baseDir) {
    throw new Error(`Path "${relPath}" escapes confined directory.`);
  }
  return abs;
}

// ============================================================================
// WEBSOCKET CLIENT BRIDGE TO LIVE VITE VIEWPORT
// ============================================================================

class ViewportWsBridge {
  private ws: WebSocket | null = null;
  private reqCounter = 1;
  private readonly pending = new Map<
    number,
    { resolve: (v: unknown) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> }
  >();

  private ensureConnected(): Promise<WebSocket> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve(this.ws);
    }
    return new Promise((resolve, reject) => {
      const sock = new WebSocket(WS_URL);
      const connectTimer = setTimeout(() => {
        sock.terminate();
        reject(new Error(`Timed out connecting to live Vite viewport WebSocket at ${WS_URL}. Is "npm run dev" open in a browser?`));
      }, 4000);

      sock.once('open', () => {
        clearTimeout(connectTimer);
        this.ws = sock;
        resolve(sock);
      });

      sock.on('message', (data) => {
        try {
          const msg = JSON.parse(data.toString('utf8')) as { id?: number; result?: unknown; error?: string };
          if (typeof msg.id === 'number' && this.pending.has(msg.id)) {
            const p = this.pending.get(msg.id)!;
            clearTimeout(p.timer);
            this.pending.delete(msg.id);
            if (msg.error) p.reject(new Error(msg.error));
            else p.resolve(msg.result);
          }
        } catch {
          // ignore malformed messages
        }
      });

      sock.on('close', () => {
        if (this.ws === sock) this.ws = null;
        for (const [id, p] of this.pending.entries()) {
          clearTimeout(p.timer);
          p.reject(new Error('Viewport WebSocket closed before response.'));
          this.pending.delete(id);
        }
      });

      sock.once('error', (err) => {
        clearTimeout(connectTimer);
        reject(new Error(`Cannot reach live viewport WS (${WS_URL}): ${err.message}`));
      });
    });
  }

  async call(method: string, params: Record<string, unknown> = {}, timeoutMs = 15000): Promise<unknown> {
    const sock = await this.ensureConnected();
    const id = this.reqCounter++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Viewport RPC "${method}" timed out after ${timeoutMs}ms (is a browser tab open at http://localhost:3000?).`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      sock.send(JSON.stringify({ id, method, params }));
    });
  }
}

const bridge = new ViewportWsBridge();

function okText(data: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: typeof data === 'string' ? data : JSON.stringify(data, null, 2),
      },
    ],
  };
}

function listFilesRecursive(dir: string, base: string, extFilter?: string): Array<{ path: string; bytes: number }> {
  const out: Array<{ path: string; bytes: number }> = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      out.push(...listFilesRecursive(abs, base, extFilter));
    } else if (ent.isFile()) {
      if (extFilter && !ent.name.toLowerCase().endsWith(extFilter.toLowerCase())) continue;
      out.push({
        path: path.relative(base, abs).split(path.sep).join('/'),
        bytes: fs.statSync(abs).size,
      });
    }
  }
  return out;
}

// ============================================================================
// TOOL DISPATCHER
// ============================================================================

async function executeStudioTool(name: string, args: Record<string, unknown>) {
  switch (name) {
    // ── 1. PROJECT & ASSET ───────────────────────────────────────────────────
    case 'studio_get_project': {
      const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
      const { manifest } = resolveProjectAssetRoot(projectDir);
      return okText({ projectDir: path.relative(WORKSPACE_ROOT, projectDir), manifest });
    }

    case 'studio_list_assets': {
      const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
      const { assetRootDir } = resolveProjectAssetRoot(projectDir);
      const ext = typeof args.filterExt === 'string' ? args.filterExt : undefined;
      const files = listFilesRecursive(assetRootDir, assetRootDir, ext);
      return okText({ assetRoot: path.relative(WORKSPACE_ROOT, assetRootDir), count: files.length, files });
    }

    case 'studio_inspect_asset': {
      const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
      const { assetRootDir } = resolveProjectAssetRoot(projectDir);
      const absAsset = resolveConfinedPath(assetRootDir, String(args.assetPath));
      if (!fs.existsSync(absAsset)) {
        return okText({ ok: false, error: `Asset not found: ${args.assetPath}` });
      }
      const lower = absAsset.toLowerCase();
      if (lower.endsWith('.glb')) return okText(inspectGlbFile(absAsset));
      if (lower.endsWith('.spz') || lower.endsWith('.sog') || lower.endsWith('.ply') || lower.endsWith('.splat')) {
        const fmt = lower.endsWith('.spz')
          ? 'spz'
          : lower.endsWith('.sog')
            ? 'sog'
            : lower.endsWith('.splat')
              ? 'splat'
              : 'ply';
        return okText(inspectSplatFile(absAsset, fmt));
      }
      if (lower.endsWith('.bin')) {
        return okText(inspectBakedGiBinary(absAsset));
      }
      const stat = fs.statSync(absAsset);
      return okText({ ok: true, path: args.assetPath, bytes: stat.size });
    }

    case 'studio_unwrap_uv2': {
      const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
      const { assetRootDir } = resolveProjectAssetRoot(projectDir);
      const inAbs = resolveConfinedPath(assetRootDir, String(args.inputAsset));
      const outAbs = resolveConfinedPath(assetRootDir, String(args.outputAsset));
      const summary = await unwrapGlbUv2(inAbs, outAbs, {
        resolution: Number(args.resolution ?? 1024),
        marginPx: Number(args.marginPx ?? 6),
        sdLimit: Number(args.sdLimit ?? 4.2),
      });
      return okText(summary);
    }

    case 'studio_bake_ntc': {
      const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
      const { stdout, stderr } = await execFileAsync(
        'npx',
        [
          'tsx',
          'scripts/train_ntc_node.ts',
          '--project',
          projectDir,
          '--hi-res',
          String(args.hiRes ?? 256),
          '--lo-res',
          String(args.loRes ?? 64),
          '--steps',
          String(args.steps ?? 540),
        ],
        { cwd: WORKSPACE_ROOT, maxBuffer: 8 * 1024 * 1024 },
      );
      return okText({ ok: true, stdout: stdout.slice(-4000), stderr: stderr.slice(-2000) });
    }

    case 'studio_bake_single_ntc_material': {
      const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
      const inputAbs = resolveConfinedPath(WORKSPACE_ROOT, String(args.inputDir));
      const { stdout, stderr } = await execFileAsync(
        'npx',
        [
          'tsx',
          'scripts/train_ntc_node.ts',
          '--project',
          projectDir,
          '--single',
          String(args.materialKey),
          '--input-dir',
          inputAbs,
          '--steps',
          String(args.steps ?? 240),
          '--hi-res',
          '256',
          '--lo-res',
          '64',
        ],
        { cwd: WORKSPACE_ROOT, maxBuffer: 8 * 1024 * 1024 },
      );
      return okText({ ok: true, stdout: stdout.slice(-4000), stderr: stderr.slice(-2000) });
    }

    case 'studio_import_external_asset': {
      const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
      const inputAbs = resolveConfinedPath(WORKSPACE_ROOT, String(args.inputPath));
      const res = await importExternalAsset({
        project: projectDir,
        inputPath: inputAbs,
        entityId: String(args.entityId),
        name: typeof args.name === 'string' ? args.name : undefined,
        sourceKind: (args.sourceKind as 'sand3d' | 'image-to-sculpt' | '3dgrut' | 'supersplat' | 'generic') ?? 'generic',
        position: Array.isArray(args.position) ? (args.position as [number, number, number]) : undefined,
        snapToSurface: args.snapToSurface !== false,
        autoUnwrapUv2: args.autoUnwrapUv2 !== false,
      });
      return okText(res);
    }

    case 'studio_generate_city_blockout': {
      const relOut = String(args.outDir ?? '.city-gen-out/default-city');
      const outAbs = resolveConfinedPath(WORKSPACE_ROOT, relOut);
      if (outAbs.startsWith(PROJECTS_BASE + path.sep) || outAbs === PROJECTS_BASE) {
        throw new Error('outDir cannot write directly into public/projects/.');
      }
      const geojsonAbs =
        typeof args.geojsonPath === 'string' && args.geojsonPath.trim()
          ? resolveConfinedPath(WORKSPACE_ROOT, args.geojsonPath.trim())
          : undefined;
      const res = await generateCityBlockout({
        lat: Number(args.lat ?? 12.9716),
        lon: Number(args.lon ?? 77.5946),
        radiusM: Number(args.radiusM ?? 120),
        outDir: outAbs,
        name: typeof args.name === 'string' ? args.name : 'city_blockout',
        geojsonPath: geojsonAbs,
        uv2: Boolean(args.uv2),
      });
      return okText({
        ...res,
        glbPath: path.relative(WORKSPACE_ROOT, res.glbPath),
        sceneJsonPath: path.relative(WORKSPACE_ROOT, res.sceneJsonPath),
      });
    }

    // ── 2. SCENE & ECS ───────────────────────────────────────────────────────
    case 'studio_get_scene_graph': {
      try {
        return okText(await bridge.call('get_scene_graph', args));
      } catch {
        // Offline disk fallback when browser viewport isn't open
        const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
        const manifest = JSON.parse(fs.readFileSync(path.join(projectDir, 'project.json'), 'utf8')) as {
          entryScene: string;
        };
        const scenePath = resolveConfinedPath(projectDir, manifest.entryScene);
        const scene = JSON.parse(fs.readFileSync(scenePath, 'utf8'));
        return okText({ source: 'disk-fallback', entityCount: scene.entities?.length ?? 0, entities: scene.entities });
      }
    }

    case 'studio_get_entity': {
      try {
        return okText(await bridge.call('get_entity', args));
      } catch {
        const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
        const manifest = JSON.parse(fs.readFileSync(path.join(projectDir, 'project.json'), 'utf8')) as {
          entryScene: string;
        };
        const scene = JSON.parse(fs.readFileSync(resolveConfinedPath(projectDir, manifest.entryScene), 'utf8')) as {
          entities: Array<{ id: string }>;
        };
        const ent = scene.entities.find((e) => e.id === args.entityId) ?? null;
        return okText({ source: 'disk-fallback', entity: ent });
      }
    }

    case 'studio_create_entity':
      return okText(await bridge.call('create_entity', args));
    case 'studio_delete_entity':
      return okText(await bridge.call('delete_entity', args));
    case 'studio_patch_component':
      return okText(await bridge.call('patch_component', args));
    case 'studio_instantiate_prefab':
      return okText(await bridge.call('instantiate_prefab', args));
    case 'studio_snap_to_surface':
      return okText(await bridge.call('snap_to_surface', args));
    case 'studio_save_scene':
      return okText(await bridge.call('save_scene', args));

    // ── 3. CINEMA & NLE TIMELINE ─────────────────────────────────────────────
    case 'studio_list_shots': {
      try {
        return okText(await bridge.call('list_shots', args));
      } catch {
        const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
        const manifest = JSON.parse(fs.readFileSync(path.join(projectDir, 'project.json'), 'utf8')) as {
          entryTimeline?: string;
        };
        if (!manifest.entryTimeline) return okText({ shots: [] });
        const tl = JSON.parse(fs.readFileSync(resolveConfinedPath(projectDir, manifest.entryTimeline), 'utf8'));
        return okText({ source: 'disk-fallback', duration: tl.duration, shots: tl.shots });
      }
    }

    case 'studio_upsert_shot':
      return okText(await bridge.call('upsert_shot', args));
    case 'studio_set_camera':
      return okText(await bridge.call('set_camera', args));
    case 'studio_seek_time':
      return okText(await bridge.call('seek_time', args));
    case 'studio_set_playback':
      return okText(await bridge.call('set_playback', args));
    case 'studio_set_grade':
      return okText(await bridge.call('set_grade', args));
    case 'studio_save_timeline':
      return okText(await bridge.call('save_timeline', args));

    case 'studio_list_motion_bricks': {
      try {
        return okText(await bridge.call('list_motion_bricks', args));
      } catch {
        const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
        const manifest = JSON.parse(fs.readFileSync(path.join(projectDir, 'project.json'), 'utf8')) as {
          entryTimeline?: string;
        };
        if (!manifest.entryTimeline) return okText({ count: 0, motionBricks: [] });
        const tl = JSON.parse(
          fs.readFileSync(resolveConfinedPath(projectDir, manifest.entryTimeline), 'utf8'),
        ) as { motionBricks?: Array<{ actorId?: string }> };
        const bricks = Array.isArray(tl.motionBricks) ? tl.motionBricks : [];
        const actorId = typeof args.actorId === 'string' ? args.actorId : undefined;
        const filtered = actorId ? bricks.filter((b) => b.actorId === actorId) : bricks;
        return okText({ source: 'disk-fallback', count: filtered.length, motionBricks: filtered });
      }
    }

    case 'studio_upsert_motion_brick':
      return okText(await bridge.call('upsert_motion_brick', args));

    case 'studio_generate_motion_brick': {
      const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
      const res = await generateMotionBrickViaSidecar({
        project: projectDir,
        brickId: String(args.brickId),
        actorId: String(args.actorId),
        track: String(args.track) as MotionBrickTrack,
        prompt: String(args.prompt),
        startT: Number(args.startT),
        endT: Number(args.endT),
        seed: typeof args.seed === 'number' ? args.seed : 42,
      });
      return okText(res);
    }

    // ── 4. LIGHTING & GI ─────────────────────────────────────────────────────
    case 'studio_bake_cpp_gi': {
      const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
      const { stdout, stderr } = await execFileAsync(
        'npx',
        ['tsx', 'scripts/bake_narah_gi.ts', '--project', projectDir],
        {
          cwd: WORKSPACE_ROOT,
          env: {
            ...process.env,
            NARAH_GI_SPP: String(args.spp ?? 128),
            NARAH_PROBE_SPP: String(args.probeSpp ?? 80),
          },
          maxBuffer: 8 * 1024 * 1024,
        },
      );
      let hotReloaded = false;
      try {
        const reloadRes = (await bridge.call('reload_baked_gi', {}, 8000)) as { reloaded?: boolean };
        hotReloaded = Boolean(reloadRes?.reloaded);
      } catch {
        hotReloaded = false;
      }
      return okText({ ok: true, hotReloaded, stdout: stdout.slice(-4000), stderr: stderr.slice(-2000) });
    }

    case 'studio_set_debug_view':
      return okText(await bridge.call('set_debug_view', args));
    case 'studio_toggle_neural_pbr':
      return okText(await bridge.call('toggle_neural_pbr', args));

    // ── 5. PHYSICS & NEURAL SIM ──────────────────────────────────────────────
    case 'studio_get_physical_set_status':
      return okText(await bridge.call('get_physical_set_status', args));
    case 'studio_inject_fluid_impulse':
      return okText(await bridge.call('inject_fluid_impulse', args));
    case 'studio_configure_nedo':
      return okText(await bridge.call('configure_nedo', args));
    case 'studio_set_lookdev_mode':
      return okText(await bridge.call('set_lookdev_mode', args));
    case 'studio_inspect_character_rig':
      return okText(await bridge.call('inspect_character_rig', args));
    case 'studio_set_arkit_preview':
      return okText(await bridge.call('set_arkit_preview', args));
    case 'studio_get_physics_stats':
      return okText(await bridge.call('get_physics_stats', args));

    // ── 6. SPATIAL QUERY & VISION ────────────────────────────────────────────
    case 'studio_query_raycast':
      return okText(await bridge.call('query_raycast', args));
    case 'studio_query_ground_height':
      return okText(await bridge.call('query_ground_height', args));
    case 'studio_query_bounds':
      return okText(await bridge.call('query_bounds', args));
    case 'studio_query_navpath':
      return okText(await bridge.call('query_navpath', args));
    case 'studio_query_los':
      return okText(await bridge.call('query_los', args));
    case 'studio_query_overlap':
      return okText(await bridge.call('query_overlap', args));

    case 'studio_capture_shot': {
      const res = (await bridge.call('capture_shot', args, 25000)) as {
        dataUrl?: string;
        width?: number;
        height?: number;
        timeSec?: number;
      };
      if (res.dataUrl && typeof args.outputPath === 'string' && args.outputPath.trim()) {
        const capBase = path.resolve(WORKSPACE_ROOT, '.studio-captures');
        fs.mkdirSync(capBase, { recursive: true });
        const target = resolveConfinedPath(capBase, args.outputPath.trim());
        const b64 = res.dataUrl.replace(/^data:image\/png;base64,/, '');
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, Buffer.from(b64, 'base64'));
        return okText({ ok: true, savedPath: path.relative(WORKSPACE_ROOT, target), width: res.width, height: res.height, timeSec: res.timeSec });
      }
      if (res.dataUrl) {
        const b64 = res.dataUrl.replace(/^data:image\/png;base64,/, '');
        return {
          content: [
            { type: 'image' as const, data: b64, mimeType: 'image/png' },
            { type: 'text' as const, text: JSON.stringify({ width: res.width, height: res.height, timeSec: res.timeSec }) },
          ],
        };
      }
      return okText(res);
    }

    case 'studio_capture_contact_sheet': {
      const res = (await bridge.call('capture_contact_sheet', args, 40000)) as {
        dataUrl?: string;
        timestamps?: number[];
      };
      if (res.dataUrl) {
        const b64 = res.dataUrl.replace(/^data:image\/png;base64,/, '');
        return {
          content: [
            { type: 'image' as const, data: b64, mimeType: 'image/png' },
            { type: 'text' as const, text: JSON.stringify({ timestamps: res.timestamps }) },
          ],
        };
      }
      return okText(res);
    }

    // ── 7. VALIDATION & SELF-TEST ────────────────────────────────────────────
    case 'studio_validate_project': {
      const projectDir = resolveConfinedProjectDir(String(args.projectId ?? 'narah-justice-lady'));
      const report = await validateProjectOnDisk(projectDir);
      return okText(report);
    }

    case 'studio_run_self_test': {
      const scenarioAbs = resolveConfinedPath(WORKSPACE_ROOT, String(args.scenarioPath));
      const { stdout, stderr } = await execFileAsync(
        'npx',
        ['tsx', 'tools/self-test/run.ts', '--scenario', scenarioAbs],
        { cwd: WORKSPACE_ROOT, maxBuffer: 8 * 1024 * 1024 },
      );
      return okText({ ok: true, stdout: stdout.slice(-4000), stderr: stderr.slice(-2000) });
    }

    case 'studio_get_console_errors':
      return okText(await bridge.call('get_console_errors', args));
    case 'studio_get_perf_stats':
      return okText(await bridge.call('get_perf_stats', args));

    // ── 8. DOCUMENTATION & DISCOVERY ─────────────────────────────────────────
    case 'studio_get_engine_docs': {
      const docName = args.doc === 'engine-for-ai.md' ? 'engine-for-ai.md' : 'llms.txt';
      const docPath = path.resolve(WORKSPACE_ROOT, 'docs/for-ai', docName);
      if (!fs.existsSync(docPath)) {
        return okText({ ok: false, error: `Missing ${docName}. Run "npm run docs:ai" first.` });
      }
      return okText(fs.readFileSync(docPath, 'utf8'));
    }

    case 'studio_list_rules': {
      const cat = typeof args.category === 'string' ? args.category : undefined;
      const filtered = cat ? RULES_CATALOG.filter((r) => r.category === cat) : RULES_CATALOG;
      return okText({ count: filtered.length, rules: filtered });
    }

    default:
      throw new Error(`Unknown MCP tool "${name}".`);
  }
}

export function createNarahStudioMcpServer(): McpServer {
  const server = new McpServer({
    name: 'narah-studio-engine',
    version: '1.0.0',
  });

  for (const tool of STUDIO_MCP_TOOLS) {
    server.tool(
      tool.name,
      tool.description,
      tool.inputShape,
      async (args: Record<string, unknown>) => {
        try {
          return await executeStudioTool(tool.name, args);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          return {
            isError: true,
            content: [{ type: 'text' as const, text: `Error in ${tool.name}: ${msg}` }],
          };
        }
      },
    );
  }
  return server;
}

const isDirectExec =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(import.meta.filename);

if (isDirectExec) {
  const server = createNarahStudioMcpServer();
  const transport = new StdioServerTransport();
  server.connect(transport).catch((err) => {
    console.error('[NARAH-STUDIO-MCP] Fatal startup error:', err);
    process.exit(1);
  });
}
