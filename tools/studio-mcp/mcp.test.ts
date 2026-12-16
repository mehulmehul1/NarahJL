import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { STUDIO_MCP_TOOLS, type McpToolFamily } from './toolRegistry';
import { createNarahStudioMcpServer } from './server';

const EXPECTED_FAMILIES: readonly McpToolFamily[] = [
  'project_asset',
  'scene_ecs',
  'cinema_timeline',
  'lighting_gi',
  'physics_neural',
  'spatial_vision',
  'validation_selftest',
  'docs_discovery',
];

test('STUDIO_MCP_TOOLS registers 50 unique Zod-validated tools spanning all 8 studio families', () => {
  assert.ok(
    STUDIO_MCP_TOOLS.length >= 50,
    `Expected >= 50 MCP tools, got ${STUDIO_MCP_TOOLS.length}`,
  );

  const seenNames = new Set<string>();
  const seenFamilies = new Set<McpToolFamily>();

  for (const tool of STUDIO_MCP_TOOLS) {
    assert.ok(tool.name.startsWith('studio_'), `Tool "${tool.name}" must use studio_ prefix`);
    assert.ok(!seenNames.has(tool.name), `Duplicate MCP tool name: ${tool.name}`);
    seenNames.add(tool.name);
    seenFamilies.add(tool.family);

    assert.ok(tool.description.length >= 20, `Tool "${tool.name}" description too short`);
    const schema = z.object(tool.inputShape);
    assert.ok(schema, `Failed to compile Zod schema for ${tool.name}`);
  }

  for (const fam of EXPECTED_FAMILIES) {
    assert.ok(seenFamilies.has(fam), `Missing MCP tool family: ${fam}`);
  }
});

test('MCP tool Zod schemas accept valid arguments and reject malformed inputs', () => {
  const unwrapTool = STUDIO_MCP_TOOLS.find((t) => t.name === 'studio_unwrap_uv2');
  assert.ok(unwrapTool);
  const unwrapSchema = z.object(unwrapTool.inputShape);
  const parsed = unwrapSchema.parse({
    inputAsset: 'throne_monolith_4x3.glb',
    outputAsset: 'baked/throne_monolith_uv2.glb',
  });
  assert.equal(parsed.projectId, 'narah-justice-lady');
  assert.equal(parsed.resolution, 1024);

  const badProject = unwrapSchema.safeParse({
    projectId: '../escape',
    inputAsset: 'a.glb',
    outputAsset: 'b.glb',
  });
  assert.equal(badProject.success, false, 'Path-traversal projectId must be rejected by Zod');

  const debugTool = STUDIO_MCP_TOOLS.find((t) => t.name === 'studio_set_debug_view');
  assert.ok(debugTool);
  const debugSchema = z.object(debugTool.inputShape);
  assert.equal(debugSchema.safeParse({ mode: 'colliders' }).success, true);
  assert.equal(debugSchema.safeParse({ mode: 'invalid_view' }).success, false);

  const brickTool = STUDIO_MCP_TOOLS.find((t) => t.name === 'studio_upsert_motion_brick');
  assert.ok(brickTool);
  const brickSchema = z.object(brickTool.inputShape);
  assert.equal(
    brickSchema.safeParse({
      id: 'jl_test_arm',
      actorId: 'justice_lady',
      track: 'rightArm',
      source: 'point_eclipse',
      startT: 120,
      endT: 132,
    }).success,
    true,
  );
  assert.equal(
    brickSchema.safeParse({
      id: 'jl_bad',
      actorId: 'justice_lady',
      track: 'invalidLane',
      source: 'point_eclipse',
      startT: 0,
      endT: 5,
    }).success,
    false,
  );

  const arkitTool = STUDIO_MCP_TOOLS.find((t) => t.name === 'studio_set_arkit_preview');
  assert.ok(arkitTool);
  const arkitSchema = z.object(arkitTool.inputShape);
  assert.equal(arkitSchema.safeParse({ preset: 'shot02_unfinished_smile' }).success, true);
  assert.equal(arkitSchema.safeParse({ preset: 'not_a_preset' }).success, false);

  const cityTool = STUDIO_MCP_TOOLS.find((t) => t.name === 'studio_generate_city_blockout');
  assert.ok(cityTool);
  const citySchema = z.object(cityTool.inputShape);
  assert.equal(citySchema.safeParse({ lat: 12.97, lon: 77.59, radiusM: 120 }).success, true);
  assert.equal(citySchema.safeParse({ radiusM: 5 }).success, false);

  const navTool = STUDIO_MCP_TOOLS.find((t) => t.name === 'studio_query_navpath');
  assert.ok(navTool);
  assert.equal(z.object(navTool.inputShape).safeParse({ from: [0, 0, 0], to: [1, 0, -5] }).success, true);

  const losTool = STUDIO_MCP_TOOLS.find((t) => t.name === 'studio_query_los');
  assert.ok(losTool);
  assert.equal(z.object(losTool.inputShape).safeParse({ a: [0, 1, 0], b: [0, 1, -4] }).success, true);

  const overlapTool = STUDIO_MCP_TOOLS.find((t) => t.name === 'studio_query_overlap');
  assert.ok(overlapTool);
  assert.equal(z.object(overlapTool.inputShape).safeParse({ center: [0, 1, 0], radiusM: 1.5 }).success, true);

  const physStatsTool = STUDIO_MCP_TOOLS.find((t) => t.name === 'studio_get_physics_stats');
  assert.ok(physStatsTool);
  assert.equal(z.object(physStatsTool.inputShape).safeParse({}).success, true);
});

test('createNarahStudioMcpServer instantiates cleanly with all registered tools', () => {
  const server = createNarahStudioMcpServer();
  assert.ok(server, 'Expected McpServer instance');
});
