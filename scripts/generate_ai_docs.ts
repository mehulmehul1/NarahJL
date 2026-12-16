import fs from 'node:fs';
import path from 'node:path';
import { defaultComponentRegistry } from '../src/engine/ecs/ComponentRegistry';
import { RULES_CATALOG } from '../src/validator/rules';
import { STUDIO_MCP_TOOLS, type McpToolFamily } from '../tools/studio-mcp/toolRegistry';

/**
 * ============================================================================
 * NARAH STUDIO ENGINE — AUTO-GENERATED AI AGENT DOCUMENTATION GENERATOR
 * ============================================================================
 * Introspects live engine registries as the single source of truth:
 *   - `defaultComponentRegistry` (32 Tier-1 Zod-validated ECS components)
 *   - `RULES_CATALOG` (87 machine-readable `E_*`/`W_*` static validator rules)
 *   - `STUDIO_MCP_TOOLS` (50 live Studio MCP tools across 8 families)
 *   - `skills/` (installed Studio AI Agent Skills)
 *
 * Emits:
 *   - `docs/for-ai/llms.txt`        (concise AI onboarding index)
 *   - `docs/for-ai/engine-for-ai.md` (complete reference manual for coding agents)
 */

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, '..');
const OUT_DIR = path.resolve(WORKSPACE_ROOT, 'docs/for-ai');
const SKILLS_DIR = path.resolve(WORKSPACE_ROOT, 'skills');

const FAMILY_LABELS: Record<McpToolFamily, string> = {
  project_asset: '1. Project & Asset Tools',
  scene_ecs: '2. Scene & ECS Graph Tools',
  cinema_timeline: '3. Cinema & NLE Timeline Tools',
  lighting_gi: '4. Lighting & 4-Bounce GI Tools',
  physics_neural: '5. Physical Set & Neural Simulation Tools',
  spatial_vision: '6. Spatial Query & Vision Capture Tools',
  validation_selftest: '7. Static Validator & Headless Self-Test Tools',
  docs_discovery: '8. Documentation & Rule Discovery Tools',
};

function discoverStudioSkills(): Array<{ id: string; relPath: string; summary: string }> {
  if (!fs.existsSync(SKILLS_DIR)) return [];
  const results: Array<{ id: string; relPath: string; summary: string }> = [];
  for (const ent of fs.readdirSync(SKILLS_DIR, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const skillMd = path.join(SKILLS_DIR, ent.name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) continue;
    const text = fs.readFileSync(skillMd, 'utf8');
    const descMatch = text.match(/^description:\s*(.+)$/m);
    results.push({
      id: ent.name,
      relPath: `skills/${ent.name}/SKILL.md`,
      summary: descMatch ? descMatch[1].trim() : 'NARAH Studio domain skill.',
    });
  }
  return results.sort((a, b) => a.id.localeCompare(b.id));
}

function generateLlmsTxt(
  components: readonly string[],
  skills: Array<{ id: string; relPath: string; summary: string }>,
): string {
  const families = Object.keys(FAMILY_LABELS) as McpToolFamily[];
  const lines: string[] = [
    '# NARAH STUDIO ENGINE — llms.txt',
    '',
    '> AI-Native 3D Cinema & Story-Driven Game Engine (WebGPU / WebGL2 + TSL + C++17 4-Bounce GI + 256px NTC + NeDO Cloth + Physical Set + Studio MCP).',
    '> Auto-generated from live Zod schemas, Validator Rules Catalog, and Studio MCP Tool Registry via `npm run docs:ai`.',
    '',
    '## Quickstart Commands',
    '- Dev Server (port 3000 + live `/__studio/ws` relay + JSON save): `npm run dev`',
    '- Static Project Validator (87 rules, E_CLIP + 1,801-frame corridor audit): `npm run validate`',
    '- Headless Chromium `--self-test` Scenario Runner: `npm run self-test -- --scenario public/projects/narah-justice-lady/scenarios/cinema_smoke.json`',
    '- Local AI-Native MCP Server (stdio -> live viewport WS, 50 tools): `npm run mcp`',
    '- Regenerate AI Docs from Code: `npm run docs:ai`',
    '- Procedural City Blockout Generator: `npx tsx tools/city-gen/build_city.ts --lat 12.9716 --lon 77.5946 --radius 140 --out-dir .city-gen-out/default`',
    '- Native Desktop Packaging (Tauri v2): `npm run desktop:dev` / `npm run desktop:build`',
    '- Re-bake C++17 4-Bounce GI + `foil` Auto-UV2 Throne: `npx tsx scripts/bake_narah_gi.ts --project public/projects/narah-justice-lady`',
    '- Re-bake 256x256 Hi / 64x64 Lo NTC Neural Textures: `npx tsx scripts/train_ntc_node.ts --project public/projects/narah-justice-lady`',
    '- Standalone `foil` Auto-UV2 Unwrapper: `npx tsx tools/foil-uv/unwrap.ts --in <src.glb> --out <uv2.glb>`',
    '',
    '## Active Projects',
    '- `public/projects/narah-justice-lady/` — NARAH LORE 1 — (7) THE JUSTICE LADY (Default boot: `?project=narah-justice-lady`)',
    '  - Manifest: `public/projects/narah-justice-lady/project.json`',
    '  - Entry Scene: `public/projects/narah-justice-lady/scenes/liminal_chamber.scene.json`',
    '  - Entry Timeline: `public/projects/narah-justice-lady/timelines/justice_lady_180s.timeline.json`',
    '  - Smoke Scenario: `public/projects/narah-justice-lady/scenarios/cinema_smoke.json`',
    '',
    '## Architecture & Reference Files',
    '- Full AI Manual: `docs/for-ai/engine-for-ai.md`',
    '- Engine ECS & Schemas: `src/engine/schema/` (`project.schema.ts`, `scene.schema.ts`, `timeline.schema.ts`, `prefab.schema.ts`)',
    '- Gameplay Physics, AI & Spatial Queries: `src/gameplay/` (`physics/JoltWorld.ts`, `ai/YukaSystem.ts`, `SpatialQueryApi.ts`, `InputActionMap.ts`, `DialogueAndTriggers.ts`, `SaveState.ts`)',
    '- Physical Set Engine: `src/engine/physics/` (`AutoCharacterHull.ts`, `UnifiedCollisionWorld.ts`, `PhysicalSet.ts`)',
    '- Virtual Mesh & Crowd Instancing: `src/engine/render/VirtualMeshSystem.ts`, `src/engine/crowds/CrowdBricksSystem.ts`',
    '- Gaussian Splats (WebGPU-safe): `src/engine/splats/SplatSystem.ts`',
    '- Static Rule Validator: `src/validator/` (`rules.ts`, `assetInspectors.ts`, `validateProject.ts`)',
    '- Live `[F1]` Studio Viewport Editor: `src/editor/EditorOverlay.tsx`',
    '- Studio MCP Server & Tool Registry: `tools/studio-mcp/server.ts`, `tools/studio-mcp/toolRegistry.ts`, `.mcp.json`',
    '- `foil` Auto-UV2 & City Gen: `tools/foil-uv/unwrap.ts`, `tools/city-gen/build_city.ts`',
    '',
    `## Tier-1 ECS Components (${components.length})`,
    `- ${components.join(', ')}`,
    '',
    `## Studio MCP Tools (${STUDIO_MCP_TOOLS.length} across ${families.length} families)`,
    ...families.map((fam) => {
      const names = STUDIO_MCP_TOOLS.filter((t) => t.family === fam).map((t) => t.name);
      return `- ${FAMILY_LABELS[fam]}: ${names.join(', ')}`;
    }),
    '',
    `## Static Validator Rules (${RULES_CATALOG.length} machine-readable codes)`,
    `- Errors: ${RULES_CATALOG.filter((r) => r.severity === 'error').length} | Warnings: ${RULES_CATALOG.filter((r) => r.severity === 'warning').length}`,
    '- Categories: schema, asset, cinema, rig, gi, physics, perf, splat',
    '',
    `## Installed Studio AI Agent Skills (${skills.length})`,
    ...skills.map((s) => `- \`${s.relPath}\` — ${s.summary}`),
    '',
  ];
  return lines.join('\n');
}

function generateEngineForAiMd(
  components: readonly string[],
  skills: Array<{ id: string; relPath: string; summary: string }>,
): string {
  const families = Object.keys(FAMILY_LABELS) as McpToolFamily[];
  const categories = Array.from(new Set(RULES_CATALOG.map((r) => r.category)));

  const lines: string[] = [
    '# NARAH STUDIO ENGINE — Complete AI Agent Reference (`engine-for-ai.md`)',
    '',
    '> **Single Source of Truth**: Auto-generated directly from TypeScript Zod schemas, `ComponentRegistry`, `RULES_CATALOG`, and `STUDIO_MCP_TOOLS` via `npm run docs:ai`. Never edit this file by hand.',
    '',
    '## 1. Coordinate System, Units & Authoring Invariants',
    '- **Units**: Strict SI meters (`1.0 = 1m`), right-handed Y-up (`+Y` up, `-Z` forward down the brutalist corridor).',
    '- **Human Scale**: Justice Lady & cultists stand ~`1.68m–1.76m`; floor sits at `y = 0.0m`; throne stepped dais top is `y = 0.24m`.',
    '- **Non-Destructive Assets**: Original artist assets under `public/jlassets/` are read-only; auto-unwrapped UV2 GLBs, baked lightmaps (`lm_*.bin`, `probes_*.bin`), and NTC weights (`ntc_weights.json`, `ntc_latents.bin`) are written under `public/jlassets/baked/` and `public/jlassets/neural/`.',
    '- **Closed-Loop Verification Rule**: After any scene, lighting, timeline, or material change, run `npm run validate` (must emit **0 `E_*` errors**) and `npm run self-test -- --scenario public/projects/narah-justice-lady/scenarios/cinema_smoke.json` (or `studio_capture_shot`) to visually verify the rendered pixels.',
    '',
    '## 2. Project File Layout (`public/projects/<projectId>/`)',
    '```text',
    'public/projects/<projectId>/',
    '  project.json                   # ProjectSchema: id, title, assetRoot, entryScene, entryTimeline, renderer',
    '  scenes/*.scene.json            # SceneSchema: corridorBounds, lighting, entities[]',
    '  timelines/*.timeline.json      # TimelineSchema: duration, shots[], cameraTracks[], captions[]',
    '  prefabs/*.prefab.json          # PrefabSchema: reusable actor/prop templates',
    '  scenarios/*.json               # Headless --self-test verification scenarios',
    '```',
    '',
    `## 3. Tier-1 ECS Component Registry (${components.length} Components)`,
    'Every entity in `*.scene.json` composes typed Zod-validated components from `src/engine/schema/scene.schema.ts`:',
    '',
    '| # | Component Key | Schema Source |',
    '|---|---|---|',
    ...components.map((key, idx) => `| ${idx + 1} | \`${key}\` | \`SceneSchema -> EntityComponentsSchema.${key}\` |`),
    '',
    '## 4. Physical Set Pillar (`src/engine/physics/`)',
    '- **`AutoCharacterHull`** (Unreal PHAT equivalent): Automatically derives 14 bone-weighted world-space collision capsules per `retargetRig` actor from actual skinned mesh vertices at load time and updates them every frame.',
    '- **`UnifiedCollisionWorld`**: Single source of truth for static architectural/furniture colliders + live character hulls, powering `resolveSphereAgainstSet`, analytic `raycast`, `queryGroundHeight`, `snapObjectToSurface` (`[End]` hotkey in `[F1]` Editor / `studio_snap_to_surface`), and `auditStaticOverlaps`.',
    '- **`PhysicalSet`**: Runs damped angular/chain collision push-out (`resolveTaraazooAntiClip`) on Justice Lady’s hanging iron Taraazoo pans every frame and drives the live `Colliders & Hulls` wireframe overlay (`studio_set_debug_view("colliders")`).',
    '',
    '## 5. `foil` Auto-UV2 & C++17 4-Bounce GI Pipeline',
    '- **`tools/foil-uv/unwrap.ts`**: Unwraps UV-less sculpted `.glb` assets (e.g. `throne_monolith_4x3.glb`) into a `0.00%`-overlap `TEXCOORD_1` (`uv1`) lightmap atlas (`public/jlassets/baked/throne_monolith_uv2.glb`), using local `foil_wasm.wasm` when compiled or the deterministic chart-projection gutter packer fallback.',
    '- **`scripts/bake_narah_gi.ts` + `tools/gi-baker/gi_baker.cpp`**: Compiles the native C++17 SAH-BVH path tracer (`-O3 -fopenmp`) and executes Pass 1 (corridor 1024px `lm_tube.bin`/`lm_clerestory.bin` + 32×20×64 L1 SH probes) and Pass 2 (dedicated 512px 4-bounce UV2 lightmap `lm_throne_tube.bin`/`lm_throne_clerestory.bin` for the monolith throne).',
    '',
    `## 6. Studio MCP Control Plane (${STUDIO_MCP_TOOLS.length} Tools)`,
    'Configure `.mcp.json` (already included at repo root) or run `npm run mcp`. Tools tagged `viewport-ws` bridge live over `ws://127.0.0.1:3000/__studio/ws`; `local-cli` tools execute directly on disk with strict path confinement and `execFile` arg arrays.',
    '',
  ];

  for (const fam of families) {
    const tools = STUDIO_MCP_TOOLS.filter((t) => t.family === fam);
    lines.push(`### ${FAMILY_LABELS[fam]} (${tools.length})`);
    lines.push('| Tool | Mode | Parameters | Description |');
    lines.push('|---|---|---|---|');
    for (const tool of tools) {
      const paramNames = Object.keys(tool.inputShape);
      const paramList = paramNames.length > 0 ? paramNames.map((p) => `\`${p}\``).join(', ') : '_none_';
      lines.push(`| \`${tool.name}\` | \`${tool.execution}\` | ${paramList} | ${tool.description} |`);
    }
    lines.push('');
  }

  lines.push(`## 7. Static Validator Rules Catalog (${RULES_CATALOG.length} Codes)`);
  lines.push('Run via `npm run validate` or MCP `studio_validate_project`. Every `E_*` blocks saving and CI; `W_*` flags lookdev or physical placement advisories.');
  lines.push('');

  for (const cat of categories) {
    const rules = RULES_CATALOG.filter((r) => r.category === cat);
    lines.push(`### Category: \`${cat}\` (${rules.length} rules)`);
    lines.push('| Code | Severity | Summary | Default Fix Hint |');
    lines.push('|---|---|---|---|');
    for (const r of rules) {
      lines.push(`| \`${r.code}\` | **${r.severity.toUpperCase()}** | ${r.summary} | ${r.defaultFixHint} |`);
    }
    lines.push('');
  }

  lines.push(`## 8. Installed Studio AI Agent Skills (${skills.length})`);
  for (const s of skills) {
    lines.push(`- **\`${s.id}\`** (\`${s.relPath}\`): ${s.summary}`);
  }
  lines.push('');

  return lines.join('\n');
}

function main() {
  const components = defaultComponentRegistry.list().map((d) => d.key);
  const skills = discoverStudioSkills();

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const llmsPath = path.join(OUT_DIR, 'llms.txt');
  const manualPath = path.join(OUT_DIR, 'engine-for-ai.md');

  const llmsContent = generateLlmsTxt(components, skills);
  const manualContent = generateEngineForAiMd(components, skills);

  fs.writeFileSync(llmsPath, llmsContent, 'utf8');
  fs.writeFileSync(manualPath, manualContent, 'utf8');

  console.log(
    `[DOCS:AI] Generated ${path.relative(WORKSPACE_ROOT, llmsPath)} (${(llmsContent.length / 1024).toFixed(1)} KB) and ${path.relative(WORKSPACE_ROOT, manualPath)} (${(manualContent.length / 1024).toFixed(1)} KB) — ${components.length} components, ${RULES_CATALOG.length} validator rules, ${STUDIO_MCP_TOOLS.length} MCP tools, ${skills.length} skills.`,
  );
}

main();
