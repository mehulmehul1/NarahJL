import type { FilmController } from '../../filmApp';
import type { AppMode } from '../../studio/studioRegistry';
import type { MotionBrickRecord } from '../schema/timeline.schema';
import { ARKIT_FACIAL_PRESETS } from '../../neural/facialRig';

/**
 * ============================================================================
 * NARAH STUDIO ENGINE — DEV VIEWPORT WEBSOCKET BRIDGE CLIENT
 * ============================================================================
 * Connects quietly to the Vite dev server relay (`/__studio/ws?role=viewport`)
 * so `tools/studio-mcp/server.ts` can inspect, manipulate, query physics,
 * seek shots, and capture screenshots from the live WebGPU/WebGL2 viewport.
 *
 * Strictly dev-only (`import.meta.env.DEV`) and produces zero console errors
 * if the relay is unavailable or the page runs in a static production build.
 */

export interface StudioBridgeHandle {
  dispose: () => void;
}

export function connectStudioBridge(controller: FilmController): StudioBridgeHandle {
  if (!import.meta.env.DEV || typeof window === 'undefined' || typeof WebSocket === 'undefined') {
    return { dispose: () => {} };
  }

  let ws: WebSocket | null = null;
  let disposed = false;
  let reconnectTimer: number | null = null;
  let backoffMs = 800;

  const dispatch = async (method: string, params: Record<string, unknown>): Promise<unknown> => {
    switch (method) {
      case 'get_scene_graph': {
        const snap = controller.getEditorState();
        return {
          entityCount: snap.entities.length,
          selectedEntityId: snap.selectedEntityId,
          entities: snap.entities.map((e) => ({
            id: e.id,
            name: e.name,
            parent: e.parent ?? null,
            enabled: e.enabled,
            visible: e.visible,
            boundToScene: e.boundToScene,
            tags: e.tags,
            components: Object.keys(e.components),
          })),
        };
      }

      case 'get_entity': {
        const entityId = String(params.entityId ?? '');
        const snap = controller.getEditorState();
        const entity = snap.entities.find((e) => e.id === entityId) ?? null;
        const bounds = entity ? controller.queryEntityBounds(entityId) : null;
        return { entity, bounds };
      }

      case 'create_entity': {
        const id = String(params.id ?? '');
        const name = String(params.name ?? id);
        const parent = typeof params.parent === 'string' ? params.parent : undefined;
        const tags = Array.isArray(params.tags) ? params.tags.map(String) : [];
        const components =
          params.components && typeof params.components === 'object'
            ? (params.components as Record<string, unknown>)
            : {};
        return controller.createSceneEntity({ id, name, parent, tags, components });
      }

      case 'delete_entity': {
        return controller.deleteSceneEntity(String(params.entityId ?? ''));
      }

      case 'patch_component': {
        const entityId = String(params.entityId ?? '');
        const componentKey = String(params.componentKey ?? '');
        const patch =
          params.patch && typeof params.patch === 'object'
            ? (params.patch as Record<string, unknown>)
            : {};
        return controller.patchEntityComponent(entityId, componentKey, patch);
      }

      case 'instantiate_prefab': {
        return controller.instantiateScenePrefab({
          prefabPath: String(params.prefabPath ?? ''),
          entityId: String(params.entityId ?? ''),
          name: typeof params.name === 'string' ? params.name : undefined,
          position: Array.isArray(params.position)
            ? (params.position as [number, number, number])
            : undefined,
        });
      }

      case 'snap_to_surface': {
        return controller.snapEntityToSurface(String(params.entityId ?? ''));
      }

      case 'save_scene':
      case 'save_timeline': {
        return controller.saveProjectJson();
      }

      case 'list_shots': {
        const snap = controller.getEditorState();
        return { shots: snap.shots, cameraTracks: snap.cameraTracks };
      }

      case 'upsert_shot': {
        const code = String(params.code ?? '01');
        controller.updateTimelineShot(code, {
          title: typeof params.name === 'string' ? params.name : undefined,
          start: typeof params.start === 'number' ? params.start : undefined,
          end: typeof params.end === 'number' ? params.end : undefined,
          fov: typeof params.fov === 'number' ? params.fov : undefined,
          dofBlur: typeof params.dofBlur === 'number' ? params.dofBlur : undefined,
        });
        return { ok: true, code };
      }

      case 'list_motion_bricks': {
        const actorId = typeof params.actorId === 'string' ? params.actorId : undefined;
        const all = controller.getMotionBricks();
        return {
          count: actorId ? all.filter((b) => b.actorId === actorId).length : all.length,
          motionBricks: actorId ? all.filter((b) => b.actorId === actorId) : all,
        };
      }

      case 'upsert_motion_brick': {
        const brick: MotionBrickRecord = {
          id: String(params.id ?? `brick_${Date.now()}`),
          actorId: String(params.actorId ?? 'justice_lady'),
          track: (params.track as MotionBrickRecord['track']) ?? 'rightArm',
          source: String(params.source ?? 'point_eclipse'),
          prompt: typeof params.prompt === 'string' ? params.prompt : undefined,
          startT: Number(params.startT ?? 0),
          endT: Number(params.endT ?? 5),
          easeIn: Number(params.easeIn ?? 0.35),
          easeOut: Number(params.easeOut ?? 0.35),
          weight: Number(params.weight ?? 1.0),
          loop: Boolean(params.loop ?? false),
          speed: Number(params.speed ?? 1.0),
          enabled: params.enabled !== false,
        };
        const updated = controller.upsertMotionBrick(brick);
        return { ok: true, brick, totalBricks: updated.length };
      }

      case 'set_camera': {
        const pos = params.position as [number, number, number];
        const target = params.target as [number, number, number];
        const fov = typeof params.fov === 'number' ? params.fov : undefined;
        controller.setCameraOverride(pos, target, fov);
        return { ok: true, position: pos, target, fov };
      }

      case 'seek_time': {
        const timeSec = Number(params.timeSec ?? 0);
        controller.seek(timeSec);
        return { ok: true, timeSec };
      }

      case 'set_playback': {
        if (params.playing) controller.play();
        else controller.pause();
        if (typeof params.speed === 'number') {
          const s = params.speed <= 0.35 ? 0.25 : params.speed <= 0.75 ? 0.5 : 1;
          controller.setSpeed(s);
        }
        return { ok: true, playing: Boolean(params.playing) };
      }

      case 'set_grade': {
        controller.setSurfaceLookUniforms({
          microDetail:
            typeof params.microDetailStrength === 'number' ? params.microDetailStrength : undefined,
          kaayiCoverage:
            typeof params.kaayiCoverage === 'number' ? params.kaayiCoverage : undefined,
          wearContrast:
            typeof params.wearContrast === 'number' ? params.wearContrast : undefined,
          giIntensity: typeof params.giIntensity === 'number' ? params.giIntensity : undefined,
          exposure: typeof params.exposure === 'number' ? params.exposure : undefined,
        });
        return { ok: true };
      }

      case 'set_debug_view': {
        const mode = String(params.mode ?? 'cinema') as 'cinema' | 'gi' | 'ntc' | 'colliders';
        controller.setDebugView(mode);
        return { ok: true, mode };
      }

      case 'toggle_neural_pbr': {
        controller.setNeuralPbrEnabled(Boolean(params.enabled));
        return { ok: true, enabled: Boolean(params.enabled) };
      }

      case 'reload_baked_gi': {
        const reloaded = await controller.reloadBakedGi();
        return { ok: reloaded, reloaded };
      }

      case 'get_physical_set_status': {
        return controller.getPhysicalSetStatus();
      }

      case 'inject_fluid_impulse': {
        controller.injectFluidImpulse({
          x: Number(params.x ?? 0),
          z: Number(params.z ?? 0),
          strength: Number(params.strength ?? 1.0),
          radiusM: Number(params.radiusM ?? 0.45),
        });
        return { ok: true };
      }

      case 'configure_nedo': {
        return controller.configureNedo(
          typeof params.resetAtTime === 'number' ? params.resetAtTime : undefined,
        );
      }

      case 'set_lookdev_mode': {
        const mode = String(params.mode ?? 'film') as AppMode;
        controller.setMode(mode);
        return { ok: true, mode };
      }

      case 'inspect_character_rig': {
        const actorId = String(params.actorId ?? 'justice_lady');
        const rig = controller.getCharacterRigInspection(actorId);
        return { ok: Boolean(rig), actorId, rig };
      }

      case 'set_arkit_preview': {
        const actorId = String(params.actorId ?? 'justice_lady');
        const preset = typeof params.preset === 'string' ? params.preset : undefined;
        const explicit =
          params.weights && typeof params.weights === 'object'
            ? (params.weights as Record<string, number>)
            : undefined;
        if (preset === 'neutral' && !explicit) {
          controller.setArkitPreviewWeights(actorId, null);
          return { ok: true, actorId, preset: 'neutral', weights: {} };
        }
        const merged: Record<string, number> = {
          ...(preset ? ARKIT_FACIAL_PRESETS[preset] ?? {} : {}),
          ...(explicit ?? {}),
        };
        controller.setArkitPreviewWeights(actorId, merged);
        return { ok: true, actorId, preset: preset ?? null, activeWeights: Object.keys(merged).length };
      }

      case 'query_raycast': {
        return controller.queryRaycast(
          params.origin as [number, number, number],
          params.direction as [number, number, number],
          typeof params.maxDist === 'number' ? params.maxDist : 100,
          typeof params.excludeEntityId === 'string' ? params.excludeEntityId : undefined,
        );
      }

      case 'query_ground_height': {
        return controller.queryGroundHeight(
          Number(params.x ?? 0),
          Number(params.z ?? 0),
          typeof params.fromY === 'number' ? params.fromY : 20,
          typeof params.excludeEntityId === 'string' ? params.excludeEntityId : undefined,
        );
      }

      case 'query_bounds': {
        return controller.queryEntityBounds(String(params.entityId ?? ''));
      }

      case 'query_navpath': {
        const from = (params.from as [number, number, number]) ?? [0, 0, 0];
        const to = (params.to as [number, number, number]) ?? [0, 0, -5];
        const waypoints = controller.queryNavPath(from, to);
        return { waypoints, waypointCount: waypoints.length };
      }

      case 'query_los': {
        const a = (params.a as [number, number, number]) ?? [0, 1.5, 0];
        const b = (params.b as [number, number, number]) ?? [0, 1.5, -5];
        return { clear: controller.queryLineOfSight(a, b), a, b };
      }

      case 'query_overlap': {
        const center = (params.center as [number, number, number]) ?? [0, 1.0, 0];
        const radiusM = typeof params.radiusM === 'number' ? params.radiusM : 0.6;
        const hits = controller.querySphereOverlap(center, radiusM);
        return { hitCount: hits.length, hits };
      }

      case 'get_physics_stats': {
        return controller.getJoltPhysicsStats();
      }

      case 'capture_shot': {
        if (typeof params.debugMode === 'string') {
          controller.setDebugView(params.debugMode as 'cinema' | 'gi' | 'ntc' | 'colliders');
        }
        if (typeof params.timeSec === 'number') {
          controller.pause();
          controller.seek(params.timeSec);
        }
        return controller.captureCanvasPng();
      }

      case 'capture_contact_sheet': {
        const timestamps = Array.isArray(params.timestamps)
          ? params.timestamps.map(Number)
          : [4, 22, 55.2, 128, 160];
        const columns = typeof params.columns === 'number' ? params.columns : 3;
        return controller.captureContactSheet(timestamps, columns);
      }

      case 'get_console_errors': {
        return { errors: controller.getConsoleErrors() };
      }

      case 'get_perf_stats': {
        return controller.getPerfStats();
      }

      default:
        throw new Error(`Unsupported viewport RPC "${method}".`);
    }
  };

  const connect = () => {
    if (disposed) return;
    try {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/__studio/ws?role=viewport`;
      const sock = new WebSocket(url);
      ws = sock;

      sock.onopen = () => {
        backoffMs = 800;
      };

      sock.onmessage = (ev) => {
        void (async () => {
          let reqId: number | undefined;
          try {
            const msg = JSON.parse(String(ev.data)) as {
              id?: number;
              method?: string;
              params?: Record<string, unknown>;
            };
            reqId = msg.id;
            if (typeof msg.id !== 'number' || typeof msg.method !== 'string') return;
            const result = await dispatch(msg.method, msg.params ?? {});
            if (sock.readyState === WebSocket.OPEN) {
              sock.send(JSON.stringify({ id: msg.id, result }));
            }
          } catch (err) {
            if (typeof reqId === 'number' && sock.readyState === WebSocket.OPEN) {
              const message = err instanceof Error ? err.message : String(err);
              sock.send(JSON.stringify({ id: reqId, error: message }));
            }
          }
        })();
      };

      sock.onclose = () => {
        if (ws === sock) ws = null;
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, backoffMs);
          backoffMs = Math.min(8000, Math.round(backoffMs * 1.5));
        }
      };

      sock.onerror = () => {
        // Quietly close & retry without polluting console errors
        try {
          sock.close();
        } catch {
          // ignore
        }
      };
    } catch {
      // Ignore in restricted contexts
    }
  };

  connect();

  return {
    dispose: () => {
      disposed = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (ws) {
        try {
          ws.close();
        } catch {
          // ignore
        }
        ws = null;
      }
    },
  };
}
