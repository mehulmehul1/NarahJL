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
}

export type EngineEventName = keyof EngineEventMap;
export type EngineEventListener<K extends EngineEventName> = (payload: EngineEventMap[K]) => void;

export class EventBus {
  private readonly listeners = new Map<EngineEventName, Set<EngineEventListener<EngineEventName>>>();

  on<K extends EngineEventName>(event: K, listener: EngineEventListener<K>): () => void {
    let bucket = this.listeners.get(event);
    if (!bucket) {
      bucket = new Set();
      this.listeners.set(event, bucket);
    }
    bucket.add(listener as EngineEventListener<EngineEventName>);
    return () => this.off(event, listener);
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
    bucket.delete(listener as EngineEventListener<EngineEventName>);
    if (bucket.size === 0) this.listeners.delete(event);
  }

  emit<K extends EngineEventName>(event: K, payload: EngineEventMap[K]): void {
    const bucket = this.listeners.get(event);
    if (!bucket) return;
    for (const listener of bucket) {
      (listener as EngineEventListener<K>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
