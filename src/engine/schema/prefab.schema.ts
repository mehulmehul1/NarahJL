import { z } from 'zod';
import { ComponentMapSchema } from './scene.schema';

/**
 * Strict Zod schema for reusable `*.prefab.json` entity templates.
 */

export const PrefabChildSchema = z
  .object({
    suffix: z.string().min(1).describe('Id suffix appended to the parent entity id on instantiation.'),
    name: z.string().min(1).describe('Display name of the child entity.'),
    tags: z.array(z.string()).default([]).describe('Default tags applied to the child entity.'),
    components: ComponentMapSchema.default({}).describe('Child entity component configuration.'),
  })
  .describe('Nested child entity blueprint inside a prefab.');

export const PrefabSchema = z
  .object({
    schemaVersion: z.literal(1).describe('Prefab schema version (currently 1).'),
    id: z.string().min(1).describe('Unique prefab template identifier.'),
    name: z.string().min(1).describe('Human-readable prefab name.'),
    description: z.string().default('').describe('Purpose and usage notes for artists and AI agents.'),
    tags: z.array(z.string()).default([]).describe('Default tags merged onto instantiated entities.'),
    components: ComponentMapSchema.describe('Default Tier-1 components merged underneath scene entity overrides.'),
    children: z.array(PrefabChildSchema).default([]).describe('Optional child entities spawned alongside the root prefab entity.'),
  })
  .describe('Reusable Narah Studio Engine entity prefab (*.prefab.json).');

export type PrefabChild = z.infer<typeof PrefabChildSchema>;
export type PrefabDocument = z.infer<typeof PrefabSchema>;

export function validatePrefab(data: unknown): PrefabDocument {
  return PrefabSchema.parse(data);
}
