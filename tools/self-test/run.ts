import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { z } from 'zod';
import { validateProjectOnDisk } from '../../src/validator/validateProject';

/**
 * ============================================================================
 * NARAH STUDIO ENGINE — HEADLESS `--self-test` CLOSED-LOOP SCENARIO RUNNER
 * ============================================================================
 * Usage:
 *   npm run self-test -- --scenario public/projects/narah-justice-lady/scenarios/cinema_smoke.json
 *   npm run self-test -- --scenario <file> [--url http://127.0.0.1:3000] [--keep-artifacts]
 *
 * Pipeline:
 *   1. Validates declarative scenario JSON via Zod + runs 87-rule static project validator.
 *   2. Checks if the dev server is reachable on `--url` (default http://127.0.0.1:3000);
 *      if not, spawns a temporary Vite dev server and tears it down cleanly on exit.
 *   3. Drives headless Chromium via `playwright-cli` (`execFileSync` with arg arrays,
 *      no shell interpolation, guaranteed `playwright-cli close` in `finally`).
 *   4. Executes every step: deterministic seek, optional camera override & debug view,
 *      Physical Set `assertNoClip` telemetry, zero console-error assertions, and PNG capture.
 *   5. Emits a machine-readable JSON report and exits non-zero on any failure.
 */

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, '../..');
const PROJECTS_BASE = path.resolve(WORKSPACE_ROOT, 'public/projects');
const PLAYWRIGHT_CLI = process.env.PLAYWRIGHT_CLI_BIN ?? 'playwright-cli';

const ScenarioStepSchema = z.object({
  name: z.string().min(1),
  seek: z.number().min(0).max(600),
  debugMode: z.enum(['cinema', 'gi', 'ntc', 'colliders']).default('cinema'),
  camera: z
    .object({
      position: z.tuple([z.number(), z.number(), z.number()]),
      target: z.tuple([z.number(), z.number(), z.number()]),
      fov: z.number().min(12).max(120).optional(),
    })
    .optional(),
  assertZeroConsoleErrors: z.boolean().default(true),
  assertNoClip: z.boolean().default(true),
  assertMinFps: z.number().min(0).optional(),
  capturePng: z.string().optional(),
});

const ScenarioSchema = z.object({
  schemaVersion: z.string().default('1.0.0'),
  name: z.string().min(1),
  projectId: z.string().regex(/^[a-z0-9-]+$/),
  mode: z.enum(['film', 'gym', 'zoo', 'museum']).default('film'),
  description: z.string().optional(),
  outputDir: z.string().default('.self-test-out'),
  contactSheet: z.string().optional(),
  steps: z.array(ScenarioStepSchema).min(1),
});

interface StepResult {
  name: string;
  seek: number;
  debugMode: string;
  passed: boolean;
  fpsEstimate?: number;
  consoleErrors: string[];
  physicalSet: {
    staticColliderCount: number;
    characterHullCount: number;
    activeCapsuleCount: number;
    staticOverlaps: number;
    taraazooDeflections: number;
    taraazooMaxPushCm: number;
  } | null;
  pngPath?: string;
  pngBytes?: number;
  failureReason?: string;
}

function parseCliArgs(argv: string[]) {
  let scenario = 'public/projects/narah-justice-lady/scenarios/cinema_smoke.json';
  let url = 'http://127.0.0.1:3000';
  let keepArtifacts = false;

  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--scenario' && argv[i + 1]) {
      scenario = argv[++i];
    } else if (argv[i] === '--url' && argv[i + 1]) {
      url = argv[++i];
    } else if (argv[i] === '--keep-artifacts') {
      keepArtifacts = true;
    }
  }
  return { scenario, url, keepArtifacts };
}

function resolveConfined(base: string, rel: string): string {
  const abs = path.isAbsolute(rel) ? path.resolve(rel) : path.resolve(base, rel);
  if (!abs.startsWith(base + path.sep) && abs !== base) {
    throw new Error(`Path "${rel}" escapes workspace root.`);
  }
  return abs;
}

function checkServerReachable(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve((res.statusCode ?? 500) < 500);
    });
    req.setTimeout(1500, () => {
      req.destroy();
      resolve(false);
    });
    req.on('error', () => resolve(false));
  });
}

async function waitForServer(url: string, timeoutMs = 20000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await checkServerReachable(url)) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

function runPw(args: string[], timeoutMs = 45000): string {
  return execFileSync(PLAYWRIGHT_CLI, args, {
    cwd: WORKSPACE_ROOT,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 16 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function parseEvalJson<T>(rawStdout: string): T {
  const lines = rawStdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  // playwright-cli eval prints "### Result" followed by JSON string/literal on the next line
  const resultIdx = lines.findIndex((l) => l === '### Result');
  const candidate = resultIdx >= 0 && lines[resultIdx + 1] ? lines[resultIdx + 1] : lines[lines.length - 1];
  if (!candidate) {
    throw new Error(`Empty eval result from playwright-cli:\n${rawStdout}`);
  }
  const firstPass = JSON.parse(candidate);
  return typeof firstPass === 'string' ? (JSON.parse(firstPass) as T) : (firstPass as T);
}

async function main() {
  const { scenario: scenarioArg, url: baseUrl, keepArtifacts } = parseCliArgs(process.argv.slice(2));
  const scenarioPath = resolveConfined(WORKSPACE_ROOT, scenarioArg);
  if (!fs.existsSync(scenarioPath)) {
    throw new Error(`Scenario file not found: ${scenarioPath}`);
  }

  const rawScenario = JSON.parse(fs.readFileSync(scenarioPath, 'utf8'));
  const scenario = ScenarioSchema.parse(rawScenario);
  const projectDir = resolveConfined(PROJECTS_BASE, scenario.projectId);

  // 1. Pre-flight static validator gate (87 rules)
  const validation = await validateProjectOnDisk(projectDir);
  if (!validation.passed) {
    const out = {
      passed: false,
      scenario: scenario.name,
      stage: 'static_validation',
      errorCount: validation.errorCount,
      diagnostics: validation.diagnostics.filter((d) => d.severity === 'error'),
    };
    console.log(JSON.stringify(out, null, 2));
    process.exit(1);
  }

  // 2. Ensure dev server is reachable (or spawn ephemeral Vite server)
  let spawnedVite: ChildProcess | null = null;
  const alreadyUp = await checkServerReachable(baseUrl);
  if (!alreadyUp) {
    const parsed = new URL(baseUrl);
    const port = parsed.port || '3000';
    spawnedVite = spawn('npx', ['vite', `--port=${port}`, '--host=127.0.0.1'], {
      cwd: WORKSPACE_ROOT,
      stdio: 'ignore',
      detached: false,
    });
    const ok = await waitForServer(baseUrl, 25000);
    if (!ok) {
      spawnedVite.kill('SIGTERM');
      throw new Error(`Failed to start temporary Vite server at ${baseUrl}`);
    }
  }

  const outDir = resolveConfined(WORKSPACE_ROOT, scenario.outputDir);
  fs.mkdirSync(outDir, { recursive: true });

  const targetUrl = `${baseUrl.replace(/\/$/, '')}/?project=${encodeURIComponent(scenario.projectId)}&mode=${encodeURIComponent(scenario.mode)}&paused=1`;
  const stepResults: StepResult[] = [];
  let browserOpened = false;

  try {
    // Clean any stale playwright-cli session quietly
    try {
      runPw(['close'], 5000);
    } catch {
      // ignore if none open
    }

    runPw(['open', targetUrl], 45000);
    browserOpened = true;
    runPw(['resize', '1280', '720'], 15000);

    // Wait for WebGPU/WebGL2 stage & assets to reach loaded state
    const waitStart = Date.now();
    let loaded = false;
    while (Date.now() - waitStart < 65000) {
      const checkRaw = runPw(
        [
          'eval',
          `() => JSON.stringify({
            loaded: document.querySelector('[data-testid="film-viewport"]')?.getAttribute('data-state') !== 'loading',
            hasFilm: Boolean(window.__film),
            hasEngine: Boolean(window.__engine)
          })`,
        ],
        15000,
      );
      const status = parseEvalJson<{ loaded: boolean; hasFilm: boolean; hasEngine: boolean }>(checkRaw);
      if (status.loaded && status.hasFilm && status.hasEngine) {
        loaded = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 500));
    }

    if (!loaded) {
      throw new Error(`Timed out waiting for NARAH viewport to finish loading at ${targetUrl}`);
    }

    // Hide cinema dock for clean full-frame captures
    runPw(['press', 'h'], 10000);

    for (const step of scenario.steps) {
      const evalExpr = `() => {
        const ctrl = window.__film;
        ctrl.pause();
        ctrl.setDebugView(${JSON.stringify(step.debugMode)});
        ctrl.seek(${JSON.stringify(step.seek)});
        ${
          step.camera
            ? `ctrl.setCameraOverride(${JSON.stringify(step.camera.position)}, ${JSON.stringify(step.camera.target)}, ${JSON.stringify(step.camera.fov ?? null)});`
            : ''
        }
        const phys = ctrl.getPhysicalSetStatus();
        const errs = ctrl.getConsoleErrors();
        const perf = ctrl.getPerfStats();
        return JSON.stringify({ phys, errs, fps: perf.fpsEstimate, backend: perf.rendererBackend, bakedGi: perf.bakedGiLoaded, ntc: perf.ntcLoaded });
      }`;

      const rawEval = runPw(['eval', evalExpr], 25000);
      const res = parseEvalJson<{
        phys: StepResult['physicalSet'];
        errs: string[];
        fps: number;
        backend: string;
        bakedGi: boolean;
        ntc: boolean;
      }>(rawEval);

      // Give software GL one brief settle beat before capturing frame
      await new Promise((r) => setTimeout(r, 150));

      let pngPath: string | undefined;
      let pngBytes: number | undefined;
      if (step.capturePng) {
        const safeName = path.basename(step.capturePng);
        const destAbs = path.join(outDir, safeName);
        runPw(['screenshot', '--filename', destAbs], 30000);
        if (fs.existsSync(destAbs)) {
          pngPath = path.relative(WORKSPACE_ROOT, destAbs);
          pngBytes = fs.statSync(destAbs).size;
        }
      }

      let passed = true;
      let failureReason: string | undefined;

      if (step.assertZeroConsoleErrors && res.errs.length > 0) {
        passed = false;
        failureReason = `Runtime console errors detected: ${res.errs.join('; ')}`;
      }
      if (passed && typeof step.assertMinFps === 'number' && res.fps < step.assertMinFps) {
        passed = false;
        failureReason = `FPS ${res.fps} fell below assertMinFps=${step.assertMinFps}`;
      }
      if (passed && step.assertNoClip && res.phys) {
        if (res.phys.characterHullCount < 1 || res.phys.activeCapsuleCount < 10) {
          passed = false;
          failureReason = `Physical Set AutoCharacterHull inactive (hulls=${res.phys.characterHullCount}, capsules=${res.phys.activeCapsuleCount})`;
        } else if (res.phys.staticOverlaps > 0) {
          passed = false;
          failureReason = `Static collider overlap count = ${res.phys.staticOverlaps}`;
        }
      }
      if (passed && step.capturePng && (!pngBytes || pngBytes < 1024)) {
        passed = false;
        failureReason = `Captured screenshot "${step.capturePng}" is missing or empty (${pngBytes ?? 0} bytes)`;
      }

      stepResults.push({
        name: step.name,
        seek: step.seek,
        debugMode: step.debugMode,
        passed,
        fpsEstimate: res.fps,
        consoleErrors: res.errs,
        physicalSet: res.phys,
        pngPath,
        pngBytes,
        failureReason,
      });
    }

    // Optional multi-timestamp contact-sheet PNG for automated Afterlight visual critique
    let contactSheetPath: string | undefined;
    let contactSheetBytes: number | undefined;
    if (scenario.contactSheet) {
      const sheetTs = Array.from(
        new Set(scenario.steps.filter((s) => s.debugMode === 'cinema').map((s) => s.seek)),
      );
      const sheetRaw = runPw(
        [
          'eval',
          `() => {
            const ctrl = window.__film;
            ctrl.setDebugView('cinema');
            const out = ctrl.captureContactSheet(${JSON.stringify(sheetTs)}, 3);
            return JSON.stringify({ dataUrl: out.dataUrl, count: out.timestamps.length });
          }`,
        ],
        45000,
      );
      const sheetRes = parseEvalJson<{ dataUrl: string; count: number }>(sheetRaw);
      if (sheetRes.dataUrl && sheetRes.dataUrl.startsWith('data:image/png;base64,')) {
        const destAbs = path.join(outDir, path.basename(scenario.contactSheet));
        const b64 = sheetRes.dataUrl.replace(/^data:image\/png;base64,/, '');
        fs.writeFileSync(destAbs, Buffer.from(b64, 'base64'));
        contactSheetPath = path.relative(WORKSPACE_ROOT, destAbs);
        contactSheetBytes = fs.statSync(destAbs).size;
      }
    }

    const allPassed = stepResults.every((s) => s.passed);
    const report = {
      passed: allPassed,
      scenario: scenario.name,
      projectId: scenario.projectId,
      staticValidator: {
        passed: validation.passed,
        rulesCatalogCount: validation.rulesCatalogCount,
        errorCount: validation.errorCount,
        warningCount: validation.warningCount,
        corridorFramesAudited: validation.corridorFramesAudited,
      },
      stepsPassed: stepResults.filter((s) => s.passed).length,
      stepsTotal: stepResults.length,
      outputDir: keepArtifacts ? path.relative(WORKSPACE_ROOT, outDir) : '(cleaned)',
      contactSheetPath: keepArtifacts ? contactSheetPath : undefined,
      contactSheetBytes,
      steps: stepResults,
    };

    console.log(JSON.stringify(report, null, 2));

    if (!keepArtifacts) {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
    if (!allPassed) {
      process.exitCode = 1;
    }
  } finally {
    if (browserOpened) {
      try {
        runPw(['close'], 8000);
      } catch {
        // ignore close error
      }
    }
    if (spawnedVite) {
      spawnedVite.kill('SIGTERM');
    }
  }
}

main().catch((err) => {
  console.error(
    JSON.stringify(
      {
        passed: false,
        error: err instanceof Error ? err.message : String(err),
      },
      null,
      2,
    ),
  );
  process.exit(1);
});
