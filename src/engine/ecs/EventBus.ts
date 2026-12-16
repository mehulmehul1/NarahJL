/**
 * Typed engine EventBus decoupling timeline beats, strikes, audio cues,
 * asset loading, and live entity/component mutations (ready for Editor & MCP).
 */

export interface EngineEventMap {
  strike: {
    time: number;
    actor: string;
    intensity: number;
    sphereBurst: string;
    fatal: boolean;
  };
  shotChange: {
    shotId: number;
    shotCode: string;
    shotTitle: string;
    act: 1 | 2 | 3;
    time: number;
  };
  assetLoaded: {
    projectId: string;
    loaded: number;
    ntcLoaded: boolean;
    bakedGiLoaded: boolean;
  };
  audioCue: {
    cue: string;
    entityId?: string;
    gain?: number;
  };
  entityMutated: {
    entityId: string;
    action: 'upsert' | 'patch' | 'remove';
    componentKey?: string;
  };
  projectLoaded: {
    projectId: string;
    sceneId: string;
    timelineId?: string;
  };
  'dialogue:line': {
    id: string;
    speaker: string;
    text: string;
  };
  'ai:stateChanged': {
    agentId: string;
    state: string;
    alertScore: number;
  };
}

export type EngineEventName = keyof EngineEventMap;
export type EngineEventListener<K extends EngineEventName> = (payload: EngineEventMap[K]) => void;

export class EventBus {
  private readonly listeners = new Map<string, Set<(payload: unknown) => void>>();

  on<K extends EngineEventName>(event: K, listener: EngineEventListener<K>): () => void {
    return this.onCustom(event, listener as (payload: unknown) => void);
  }

  onCustom<T = Record<string, unknown>>(event: string, listener: (payload: T) => void): () => void {
    let bucket = this.listeners.get(event);
    if (!bucket) {
      bucket = new Set();
      this.listeners.set(event, bucket);
    }
    const fn = listener as (payload: unknown) => void;
    bucket.add(fn);
    return () => {
      const b = this.listeners.get(event);
      if (!b) return;
      b.delete(fn);
      if (b.size === 0) this.listeners.delete(event);
    };
  }

  once<K extends EngineEventName>(event: K, listener: EngineEventListener<K>): () => void {
    const wrapped: EngineEventListener<K> = (payload) => {
      this.off(event, wrapped);
      listener(payload);
    };
    return this.on(event, wrapped);
  }

  off<K extends EngineEventName>(event: K, listener: EngineEventListener<K>): void {
    const bucket = this.listeners.get(event);
    if (!bucket) return;
    bucket.delete(listener as (payload: unknown) => void);
    if (bucket.size === 0) this.listeners.delete(event);
  }

  emit<K extends EngineEventName>(event: K, payload: EngineEventMap[K]): void {
    this.emitCustom(event, payload as unknown as Record<string, unknown>);
  }

  emitCustom(event: string, payload: Record<string, unknown>): void {
    const bucket = this.listeners.get(event);
    if (!bucket) return;
    for (const listener of bucket) {
      listener(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
