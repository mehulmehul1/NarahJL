import type { YukaSnapshot, YukaSystem } from './ai/YukaSystem';
import type { DialogueAndTriggersSystem } from './DialogueAndTriggers';

export interface GameSaveDocument {
  schemaVersion: 1;
  projectId: string;
  savedAtIso: string;
  flags: Record<string, boolean | number | string>;
  player?: {
    position: [number, number, number];
    yawRad: number;
  };
  yuka?: YukaSnapshot;
  triggers?: { consumedTriggers: string[] };
}

/**
 * Deterministic JSON SaveState serializer for gameplay progression, Yuka AI state, and triggers.
 */
export class SaveStateManager {
  static capture(opts: {
    projectId: string;
    flags?: Record<string, boolean | number | string>;
    player?: { position: [number, number, number]; yawRad: number };
    yuka?: YukaSystem | null;
    dialogue?: DialogueAndTriggersSystem | null;
  }): GameSaveDocument {
    return {
      schemaVersion: 1,
      projectId: opts.projectId,
      savedAtIso: new Date().toISOString(),
      flags: { ...(opts.flags ?? {}) },
      player: opts.player ? { position: [...opts.player.position], yawRad: opts.player.yawRad } : undefined,
      yuka: opts.yuka ? opts.yuka.toJSON() : undefined,
      triggers: opts.dialogue ? opts.dialogue.getStateSnapshot() : undefined,
    };
  }

  static restore(
    doc: GameSaveDocument,
    targets: {
      flags?: Record<string, boolean | number | string>;
      yuka?: YukaSystem | null;
      dialogue?: DialogueAndTriggersSystem | null;
    },
  ): void {
    if (targets.flags && doc.flags) {
      for (const k of Object.keys(targets.flags)) delete targets.flags[k];
      Object.assign(targets.flags, doc.flags);
    }
    if (targets.yuka && doc.yuka) {
      targets.yuka.fromJSON(doc.yuka);
    }
    if (targets.dialogue && doc.triggers) {
      targets.dialogue.restoreStateSnapshot(doc.triggers);
    }
  }

  static saveToLocalStorage(key: string, doc: GameSaveDocument): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(doc));
  }

  static loadFromLocalStorage(key: string): GameSaveDocument | null {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as GameSaveDocument;
    } catch {
      return null;
    }
  }
}
