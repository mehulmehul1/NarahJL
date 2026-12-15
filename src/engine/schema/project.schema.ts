import { z } from 'zod';

/**
 * Strict Zod schema for `public/projects/<id>/project.json`.
 * Every field carries `.describe(...)` metadata so studio tooling and AI doc generators
 * can emit self-documenting references directly from the live runtime contract.
 */

export const RendererConfigSchema = z
  .object({
    hdr: z
      .boolean()
      .default(true)
      .describe('Enable Extended-Range WebGPU rgba16float HDR output when supported by display.'),
    letterboxAspect: z
      .number()
      .min(1.0)
      .max(3.5)
      .default(2.39)
      .describe('Anamorphic cinema letterbox aspect ratio (e.g. 2.39 for Scope, 1.78 for 16:9).'),
    shadowMapSize: z
      .number()
      .int()
      .min(256)
      .max(4096)
      .default(2048)
      .describe('Hardware shadow map resolution in pixels (skipped automatically on software WebGL2).'),
    giMode: z
      .enum(['baked+rc3d', 'rc3d', 'classic'])
      .default('baked+rc3d')
      .describe('Global illumination pipeline mode: C++17 4-bounce lightmaps/SH + 3D Voxel RC-GI, dynamic RC-GI only, or classic direct lighting.'),
    toneMappingExposure: z
      .number()
      .min(0.1)
      .max(4.0)
      .default(1.05)
      .describe('ACES Filmic base exposure multiplier.'),
  })
  .describe('WebGPU/TSL renderer and global illumination configuration.');

export const AudioConfigSchema = z
  .object({
    reverbSeconds: z
      .number()
      .min(0.2)
      .max(12.0)
      .default(4.2)
      .describe('Synthetic brutalist impulse-response convolution reverb decay length in seconds.'),
    masterGain: z
      .number()
      .min(0.0)
      .max(2.0)
      .default(0.88)
      .describe('Master output gain scaling prior to dynamics limiter.'),
  })
  .describe('3D HRTF spatial audio and convolution reverb settings.');

export const ProjectSchema = z
  .object({
    schemaVersion: z
      .literal(1)
      .describe('Manifest schema version (currently 1).'),
    id: z
      .string()
      .min(1)
      .regex(/^[a-z0-9-]+$/, 'Project id must be lowercase kebab-case')
      .describe('Unique project directory identifier under public/projects/<id>/.'),
    title: z
      .string()
      .min(1)
      .describe('Primary display title shown in the studio header and loading curtain.'),
    subtitle: z
      .string()
      .default('')
      .describe('Secondary chapter or episode subtitle.'),
    type: z
      .enum(['film', 'game', 'sandbox'])
      .describe('Runtime archetype: deterministic cinema film, interactive 3D game, or lookdev sandbox.'),
    assetRoot: z
      .string()
      .min(1)
      .describe('Root URL or public-relative path containing GLBs, FBX clips, NTC weights, and baked GI bundles (e.g. "/jlassets/").'),
    entryScene: z
      .string()
      .min(1)
      .describe('Project-relative path to the default declarative *.scene.json file.'),
    entryTimeline: z
      .string()
      .min(1)
      .optional()
      .describe('Optional project-relative path to the deterministic *.timeline.json screenplay file.'),
    renderer: RendererConfigSchema.default({
      hdr: true,
      letterboxAspect: 2.39,
      shadowMapSize: 2048,
      giMode: 'baked+rc3d',
      toneMappingExposure: 1.05,
    }),
    audio: AudioConfigSchema.default({
      reverbSeconds: 4.2,
      masterGain: 0.88,
    }),
  })
  .describe('Root Narah Studio Engine project manifest.');

export type RendererConfig = z.infer<typeof RendererConfigSchema>;
export type AudioConfig = z.infer<typeof AudioConfigSchema>;
export type ProjectConfig = z.infer<typeof ProjectSchema>;

export function validateProject(data: unknown): ProjectConfig {
  return ProjectSchema.parse(data);
}
