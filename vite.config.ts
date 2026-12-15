import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { execFile } from 'node:child_process';
import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';
import os from 'node:os';
import path from 'path';
import { promisify } from 'node:util';
import { defineConfig, type Plugin } from 'vite';
import { WebSocketServer, type WebSocket } from 'ws';
import { SceneSchema } from './src/engine/schema/scene.schema';
import { TimelineSchema } from './src/engine/schema/timeline.schema';

const execFileAsync = promisify(execFile);
const MAX_SAVE_BODY_BYTES = 2 * 1024 * 1024;
const MAX_BAKE_BODY_BYTES = 16 * 1024 * 1024;
const MAX_WS_PAYLOAD_BYTES = 16 * 1024 * 1024;
const PROJECT_ID_RE = /^[a-z0-9-]+$/;
const MATERIAL_KEY_RE = /^[a-zA-Z0-9_-]{2,48}$/;
const PNG_MAGIC = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function decodePngDataUrl(dataUrl: unknown): Buffer | null {
  if (typeof dataUrl !== 'string') return null;
  const prefix = 'data:image/png;base64,';
  if (!dataUrl.startsWith(prefix)) return null;
  const buf = Buffer.from(dataUrl.slice(prefix.length), 'base64');
  if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_MAGIC)) return null;
  return buf;
}

function readJsonBody(req: IncomingMessage, maxBytes = MAX_SAVE_BODY_BYTES): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.byteLength;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function createStudioSaveMiddlewarePlugin(rootDir: string): Plugin {
  const projectsBase = path.resolve(rootDir, 'public/projects');

  return {
    name: 'narah-studio-dev-save-middleware',
    apply: 'serve',
    configureServer(server) {
      // ── 1. Dev-only WebSocket RPC relay (`/__studio/ws?role=viewport|mcp`) ──
      const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_WS_PAYLOAD_BYTES });
      let activeViewport: WebSocket | null = null;
      const pendingById = new Map<number, WebSocket>();

      wss.on('connection', (sock, req) => {
        const parsed = new URL(req.url ?? '/__studio/ws', 'http://localhost');
        const role = parsed.searchParams.get('role') === 'viewport' ? 'viewport' : 'mcp';

        if (role === 'viewport') {
          activeViewport = sock;
          sock.on('message', (raw) => {
            try {
              const msg = JSON.parse(raw.toString('utf8')) as { id?: number };
              if (typeof msg.id === 'number') {
                const caller = pendingById.get(msg.id);
                pendingById.delete(msg.id);
                if (caller && caller.readyState === caller.OPEN) {
                  caller.send(raw.toString('utf8'));
                }
              }
            } catch {
              // ignore malformed frames
            }
          });
          sock.on('close', () => {
            if (activeViewport === sock) activeViewport = null;
            for (const [id, caller] of pendingById.entries()) {
              if (caller.readyState === caller.OPEN) {
                caller.send(JSON.stringify({ id, error: 'Live viewport disconnected.' }));
              }
              pendingById.delete(id);
            }
          });
        } else {
          sock.on('message', (raw) => {
            try {
              const msg = JSON.parse(raw.toString('utf8')) as {
                id?: number;
                method?: string;
                params?: Record<string, unknown>;
              };
              if (typeof msg.id !== 'number' || typeof msg.method !== 'string') {
                return;
              }
              if (!activeViewport || activeViewport.readyState !== activeViewport.OPEN) {
                sock.send(
                  JSON.stringify({
                    id: msg.id,
                    error: 'No live browser viewport connected to /__studio/ws. Open http://localhost:3000 first.',
                  }),
                );
                return;
              }
              pendingById.set(msg.id, sock);
              activeViewport.send(JSON.stringify({ id: msg.id, method: msg.method, params: msg.params ?? {} }));
            } catch {
              // ignore malformed JSON
            }
          });
          sock.on('close', () => {
            for (const [id, caller] of pendingById.entries()) {
              if (caller === sock) pendingById.delete(id);
            }
          });
        }
      });

      server.httpServer?.on('upgrade', (req, socket, head) => {
        try {
          const url = new URL(req.url ?? '/', 'http://localhost');
          if (url.pathname !== '/__studio/ws') return;
          wss.handleUpgrade(req, socket, head, (ws) => {
            wss.emit('connection', ws, req);
          });
        } catch {
          // ignore non-studio upgrade frames
        }
      });

      server.httpServer?.once('close', () => {
        wss.close();
      });

      // ── 2. Dev-only Zod-validated JSON Save endpoints ──────────────────────
      server.middlewares.use(async (req, res, next) => {
        if (
          req.method !== 'POST' ||
          (req.url !== '/__studio/save-scene' && req.url !== '/__studio/save-timeline')
        ) {
          next();
          return;
        }

        const isScene = req.url === '/__studio/save-scene';
        try {
          const payload = (await readJsonBody(req)) as Record<string, unknown>;
          const projectId = typeof payload?.projectId === 'string' ? payload.projectId : '';
          if (!PROJECT_ID_RE.test(projectId)) {
            sendJson(res, 400, { ok: false, error: 'Invalid projectId (must be lowercase kebab-case).' });
            return;
          }

          const projectDir = path.resolve(projectsBase, projectId);
          if (!projectDir.startsWith(projectsBase + path.sep) || !fs.existsSync(path.join(projectDir, 'project.json'))) {
            sendJson(res, 404, { ok: false, error: `Project "${projectId}" not found under public/projects/.` });
            return;
          }

          const manifest = JSON.parse(fs.readFileSync(path.join(projectDir, 'project.json'), 'utf8')) as {
            entryScene?: string;
            entryTimeline?: string;
          };
          const relRaw =
            typeof payload.relativePath === 'string' && payload.relativePath.trim()
              ? payload.relativePath.trim()
              : isScene
                ? manifest.entryScene ?? 'scenes/main.scene.json'
                : manifest.entryTimeline ?? 'timelines/main.timeline.json';

          const expectedPrefix = isScene ? 'scenes/' : 'timelines/';
          const expectedSuffix = isScene ? '.scene.json' : '.timeline.json';
          if (
            !relRaw.startsWith(expectedPrefix) ||
            !relRaw.endsWith(expectedSuffix) ||
            relRaw.includes('..') ||
            path.isAbsolute(relRaw)
          ) {
            sendJson(res, 400, {
              ok: false,
              error: `Relative path must stay inside ${expectedPrefix}*${expectedSuffix}.`,
            });
            return;
          }

          const allowedSubdir = path.resolve(projectDir, isScene ? 'scenes' : 'timelines');
          const targetPath = path.resolve(projectDir, relRaw);
          if (!targetPath.startsWith(allowedSubdir + path.sep)) {
            sendJson(res, 403, { ok: false, error: 'Path confinement check rejected write target.' });
            return;
          }

          const validated = isScene
            ? SceneSchema.safeParse(payload.scene)
            : TimelineSchema.safeParse(payload.timeline);

          if (!validated.success) {
            sendJson(res, 422, {
              ok: false,
              error: 'Zod schema validation failed before disk write.',
              issues: validated.error.issues,
            });
            return;
          }

          fs.mkdirSync(path.dirname(targetPath), { recursive: true });
          const tmpPath = `${targetPath}.tmp`;
          fs.writeFileSync(tmpPath, JSON.stringify(validated.data, null, 2) + '\n', 'utf8');
          fs.renameSync(tmpPath, targetPath);

          sendJson(res, 200, {
            ok: true,
            savedPath: path.relative(rootDir, targetPath),
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          const status = msg === 'PAYLOAD_TOO_LARGE' ? 413 : msg === 'INVALID_JSON' ? 400 : 500;
          sendJson(res, status, { ok: false, error: msg });
        }
      });

      // ── 3. Dev-only Single-Material 256² NTC Bake endpoint (`/__studio/bake-pbr-ntc`) ──
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'POST' || req.url !== '/__studio/bake-pbr-ntc') {
          next();
          return;
        }
        let tmpDir: string | null = null;
        try {
          const payload = (await readJsonBody(req, MAX_BAKE_BODY_BYTES)) as Record<string, unknown>;
          const projectId = typeof payload?.projectId === 'string' ? payload.projectId : '';
          const materialKey = typeof payload?.materialKey === 'string' ? payload.materialKey : '';
          if (!PROJECT_ID_RE.test(projectId)) {
            sendJson(res, 400, { ok: false, error: 'Invalid projectId (must be lowercase kebab-case).' });
            return;
          }
          if (!MATERIAL_KEY_RE.test(materialKey)) {
            sendJson(res, 400, { ok: false, error: 'Invalid materialKey (2–48 alphanumeric/_/- chars).' });
            return;
          }

          const projectDir = path.resolve(projectsBase, projectId);
          if (!projectDir.startsWith(projectsBase + path.sep) || !fs.existsSync(path.join(projectDir, 'project.json'))) {
            sendJson(res, 404, { ok: false, error: `Project "${projectId}" not found under public/projects/.` });
            return;
          }

          const albedoBuf = decodePngDataUrl(payload.albedoPng);
          const normalBuf = decodePngDataUrl(payload.normalPng);
          const heightBuf = decodePngDataUrl(payload.heightPng);
          const roughBuf = payload.roughnessPng ? decodePngDataUrl(payload.roughnessPng) : null;
          if (!albedoBuf || !normalBuf || !heightBuf) {
            sendJson(res, 400, {
              ok: false,
              error: 'albedoPng, normalPng, and heightPng must be valid PNG data URLs.',
            });
            return;
          }

          tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'narah-ntc-'));
          fs.writeFileSync(path.join(tmpDir, 'albedo.png'), albedoBuf);
          fs.writeFileSync(path.join(tmpDir, 'normal.png'), normalBuf);
          fs.writeFileSync(path.join(tmpDir, 'height.png'), heightBuf);
          if (roughBuf) fs.writeFileSync(path.join(tmpDir, 'roughness.png'), roughBuf);

          const scriptPath = path.resolve(rootDir, 'scripts/train_ntc_node.ts');
          const { stdout } = await execFileAsync(
            'npx',
            [
              'tsx',
              scriptPath,
              '--project',
              projectDir,
              '--single',
              materialKey,
              '--input-dir',
              tmpDir,
              '--steps',
              '240',
              '--hi-res',
              '256',
              '--lo-res',
              '64',
            ],
            { cwd: rootDir, timeout: 120_000, maxBuffer: 4 * 1024 * 1024 },
          );
          const parsed = JSON.parse(stdout.trim().split('\n').pop() ?? '{}') as Record<string, unknown>;
          sendJson(res, 200, { ok: true, ...parsed });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          const status = msg === 'PAYLOAD_TOO_LARGE' ? 413 : msg === 'INVALID_JSON' ? 400 : 500;
          sendJson(res, status, { ok: false, error: msg });
        } finally {
          if (tmpDir) {
            fs.rmSync(tmpDir, { recursive: true, force: true });
          }
        }
      });
    },
  };
}

export default defineConfig(() => {
  const hasLocalNtc = fs.existsSync(
    path.resolve(__dirname, 'public/jlassets/neural/ntc_weights.json'),
  );
  const hasLocalBakedGi = fs.existsSync(
    path.resolve(__dirname, 'public/jlassets/baked/baked_gi_meta.json'),
  );
  const customMocapSlots = [
    'crawler_ritual',
    'weird_touch_push',
    'weird_patti_rip',
    'finisher_gesture',
  ];
  const customMocapFiles = customMocapSlots.filter((name) =>
    fs.existsSync(path.resolve(__dirname, `public/jlassets/anims/${name}.fbx`)),
  );
  return {
    define: {
      __HAS_LOCAL_NTC__: JSON.stringify(hasLocalNtc),
      __HAS_LOCAL_BAKED_GI__: JSON.stringify(hasLocalBakedGi),
      __CUSTOM_MOCAP_FILES__: JSON.stringify(customMocapFiles),
    },
    plugins: [
      react(),
      tailwindcss(),
      createStudioSaveMiddlewarePlugin(__dirname),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
        '@engine': path.resolve(__dirname, 'src/engine'),
        '@cinema': path.resolve(__dirname, 'src/cinema'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
