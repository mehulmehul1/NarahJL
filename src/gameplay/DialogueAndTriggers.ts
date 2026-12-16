import type { EventBus } from '../engine/ecs/EventBus';

export interface SpatialTriggerDef {
  id: string;
  shape: 'box' | 'sphere';
  center: [number, number, number];
  size?: [number, number, number];
  radius?: number;
  onEnterEvent: string;
  onExitEvent: string;
  once?: boolean;
  targetTag?: string;
}

export interface DialogueLine {
  id: string;
  speaker: string;
  text: string;
  durationSec: number;
  cueEvent?: string;
}

/**
 * Spatial TriggerVolume + Dialogue runner emitting deterministic EventBus cues.
 */
export class DialogueAndTriggersSystem {
  private readonly triggers = new Map<string, SpatialTriggerDef>();
  private readonly insideByTrigger = new Map<string, Set<string>>();
  private readonly consumedOnce = new Set<string>();
  private readonly activeDialogueQueue: DialogueLine[] = [];
  private currentLine: DialogueLine | null = null;
  private currentRemainingSec = 0;

  constructor(private readonly eventBus: EventBus) {}

  registerTrigger(def: SpatialTriggerDef): void {
    this.triggers.set(def.id, { ...def });
    if (!this.insideByTrigger.has(def.id)) {
      this.insideByTrigger.set(def.id, new Set());
    }
  }

  removeTrigger(id: string): void {
    this.triggers.delete(id);
    this.insideByTrigger.delete(id);
    this.consumedOnce.delete(id);
  }

  enqueueDialogue(line: DialogueLine): void {
    this.activeDialogueQueue.push(line);
    if (!this.currentLine) {
      this.advanceDialogue();
    }
  }

  getCurrentDialogue(): DialogueLine | null {
    return this.currentLine;
  }

  private advanceDialogue(): void {
    this.currentLine = this.activeDialogueQueue.shift() ?? null;
    if (this.currentLine) {
      this.currentRemainingSec = Math.max(0.2, this.currentLine.durationSec);
      this.eventBus.emit('dialogue:line', {
        id: this.currentLine.id,
        speaker: this.currentLine.speaker,
        text: this.currentLine.text,
      });
      if (this.currentLine.cueEvent) {
        this.eventBus.emitCustom(this.currentLine.cueEvent, { dialogueId: this.currentLine.id });
      }
    } else {
      this.currentRemainingSec = 0;
    }
  }

  update(actors: Array<{ id: string; tags: string[]; position: [number, number, number] }>, dt: number): void {
    if (this.currentLine) {
      this.currentRemainingSec -= dt;
      if (this.currentRemainingSec <= 0) {
        this.advanceDialogue();
      }
    }

    for (const trig of this.triggers.values()) {
      if (trig.once && this.consumedOnce.has(trig.id)) continue;
      const insideSet = this.insideByTrigger.get(trig.id)!;

      for (const actor of actors) {
        if (trig.targetTag && trig.targetTag !== '*' && !actor.tags.includes(trig.targetTag)) {
          continue;
        }
        const inside = this.containsPoint(trig, actor.position);
        const wasInside = insideSet.has(actor.id);

        if (inside && !wasInside) {
          insideSet.add(actor.id);
          this.eventBus.emitCustom(trig.onEnterEvent, {
            triggerId: trig.id,
            actorId: actor.id,
            position: actor.position,
          });
          if (trig.once) {
            this.consumedOnce.add(trig.id);
            break;
          }
        } else if (!inside && wasInside) {
          insideSet.delete(actor.id);
          this.eventBus.emitCustom(trig.onExitEvent, {
            triggerId: trig.id,
            actorId: actor.id,
            position: actor.position,
          });
        }
      }
    }
  }

  private containsPoint(trig: SpatialTriggerDef, p: [number, number, number]): boolean {
    const dx = p[0] - trig.center[0];
    const dy = p[1] - trig.center[1];
    const dz = p[2] - trig.center[2];
    if (trig.shape === 'sphere') {
      const r = trig.radius ?? 2.0;
      return dx * dx + dy * dy + dz * dz <= r * r;
    }
    const sz = trig.size ?? [2.5, 2.5, 2.5];
    return Math.abs(dx) <= sz[0] * 0.5 && Math.abs(dy) <= sz[1] * 0.5 && Math.abs(dz) <= sz[2] * 0.5;
  }

  getStateSnapshot(): { consumedTriggers: string[]; queuedDialogueIds: string[] } {
    return {
      consumedTriggers: Array.from(this.consumedOnce),
      queuedDialogueIds: this.activeDialogueQueue.map((d) => d.id),
    };
  }

  restoreStateSnapshot(snapshot: { consumedTriggers?: string[] }): void {
    this.consumedOnce.clear();
    for (const id of snapshot.consumedTriggers ?? []) {
      this.consumedOnce.add(id);
    }
  }
}
