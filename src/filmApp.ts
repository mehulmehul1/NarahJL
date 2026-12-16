import * as THREE from 'three/webgpu';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { loadAllAssets, type AssetManifest } from './assets';
import { createFilmUniforms, createCinemaPostPipeline } from './shaders';
import { createFilmWorld, type FilmWorld } from './world';
import { createFilmCharacters, type CharacterRigInspection } from './characters';
import type { ArkitMorphTrack } from './neural/facialRig';
import { SpatialFilmAudio } from './audio';
import { FILM_DURATION, SHOTS, type FilmFrameState, type ShotDefinition } from './timeline';
import {
  createHandwiredNeuralFluid,
  type HandwiredNeuralFluid,
} from './neural/handwiredFluid';
import { TOTAL_NEURAL_MATERIAL_PARAMS } from './neural/neuralMaterials';
import { PIXEL_NET_OPTICS_PARAM_COUNT } from './neural/pixelNetOptics';
import { createRadianceCascades3D } from './neural/radianceCascades3D';
import { createNedoClothSystem } from './neural/nedoCloth';
import { createStudioStage, type StudioStageController } from './studio/studioStage';
import {
  createInitialStudioHudState,
  type AppMode,
  type GymControlState,
  type MuseumControlState,
  type StudioHudState,
  type StudioLightPreset,
  type ZooControlState,
} from './studio/studioRegistry';
import {
  World,
  SplatSystem,
  PhysicalSet,
  MotionBricksSystem,
  hydrateWorldFromScene,
  loadProjectBundle,
  type CameraTrackRecord,
  type EntityRecord,
  type EventBus,
  type LoadedProjectBundle,
  type MotionBrickRecord,
  type PhysicalSetStatus,
  type ProjectConfig,
  type RaycastHit,
  type SceneDocument,
  type SceneSnapshot,
  type SplatRuntimeStats,
  type TimelineDocument,
} from '@engine/index';
import { connectStudioBridge } from './engine/mcp/StudioBridgeClient';
import {
  createCinemaSequencer,
  createStepInsideRig,
  exportMasterVideo,
  type CinemaSequencer,
} from '@cinema/index';
import { validateLiveBundle, type ValidationReport } from './validator';
import {
  JoltWorld,
  SpatialQueryApi,
  YukaSystem,
  type JoltOverlapHit,
  type JoltStatsSnapshot,
} from './gameplay';

export type TransformGizmoMode = 'translate' | 'rotate' | 'scale';

export interface EditorEntitySummary extends EntityRecord {
  visible: boolean;
  boundToScene: boolean;
}

export interface EditorStateSnapshot {
  selectedEntityId: string | null;
  transformMode: TransformGizmoMode;
  gizmoAttached: boolean;
  entities: EditorEntitySummary[];
  prefabIds: string[];
  shots: ShotDefinition[];
  cameraTracks: CameraTrackRecord[];
  motionBricks: MotionBrickRecord[];
  splats: SplatRuntimeStats[];
  surfaceLook: {
    microDetail: number;
    kaayiCoverage: number;
    wearContrast: number;
    giIntensity: number;
    dofBlur: number;
  };
  collidersDebug: boolean;
  physicalSet: PhysicalSetStatus;
}

export interface EngineDebugHandle {
  readonly world: World;
  readonly eventBus: EventBus;
  readonly query: SpatialQueryApi;
  readonly project: ProjectConfig | null;
  readonly scene: SceneDocument | null;
  readonly timeline: TimelineDocument | null;
  readonly getSceneSnapshot: () => SceneSnapshot;
}

export interface NeuralHudDiagnostics {
  surfacePngs: number;
  ntcLoaded: boolean;
  ntcCompressedKb: number;
  bakedGiLoaded: boolean;
  hdrActive: boolean;
  rcGiActive: boolean;
  fluidResolution: number;
  fluidParams: number;
  materialParams: number;
  opticsParams: number;
  activeImpulses: number;
  eclipseMorphPct: number;
}

export interface FilmHudSnapshot {
  projectId: string;
  projectTitle: string;
  projectSubtitle: string;
  duration: number;
  shots: readonly ShotDefinition[];
  loaded: boolean;
  loadProgress: number;
  loadLabel: string;
  rendererBackend: 'WebGPU' | 'WebGL2';
  time: number;
  playing: boolean;
  speed: 0.25 | 0.5 | 1;
  shotId: number;
  shotCode: string;
  shotTitle: string;
  act: 1 | 2 | 3;
  activeCaption: FilmFrameState['activeCaption'];
  captionOpacity: number;
  stepInside: boolean;
  freeFly: boolean;
  surveillance: boolean;
  neuralPbrEnabled: boolean;
  debugMode: 0 | 1 | 2;
  letterbox: boolean;
  muted: boolean;
  exporting: boolean;
  exportProgress: number;
  assetSummary: string;
  neural: NeuralHudDiagnostics;
  mode: AppMode;
  studio: StudioHudState;
}

export interface FilmController {
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seek: (t: number) => void;
  setSpeed: (s: 0.25 | 0.5 | 1) => void;
  enterStepInside: () => void;
  returnToFilm: () => void;
  toggleFreeFly: () => void;
  toggleSurveillance: () => void;
  toggleNeuralPbr: () => void;
  cycleDebugMode: () => void;
  toggleLetterbox: () => void;
  toggleMute: () => void;
  startVideoExport: () => Promise<void>;
  setMode: (mode: AppMode) => void;
  setStudioLightPreset: (preset: StudioLightPreset) => void;
  focusStudioStation: (stationId: string) => void;
  resetStudioCamera: () => void;
  updateGymState: (patch: Partial<GymControlState>) => void;
  updateZooState: (patch: Partial<ZooControlState>) => void;
  updateMuseumState: (patch: Partial<MuseumControlState>) => void;
  triggerGymJhatka: () => void;
  triggerGymClothShockwave: () => void;
  triggerGymPattiRip: () => void;
  resetGymPatti: () => void;
  spawnGymSandboxBox: () => void;
  triggerGymSandboxJump: () => void;
  resetGymSandboxRagdoll: () => void;
  randomizeGymNavGoal: () => void;
  triggerMuseumFluidDrop: (blood: boolean) => void;
  clearMuseumFluid: () => void;
  // [F1] Live Studio Viewport Editor API
  setEditorOpen: (open: boolean) => void;
  selectEditorEntity: (entityId: string | null) => void;
  setTransformMode: (mode: TransformGizmoMode) => void;
  toggleEntityVisible: (entityId: string) => void;
  patchEntityTransform: (
    entityId: string,
    transform: {
      position: [number, number, number];
      rotation: [number, number, number];
      scale: [number, number, number];
    },
  ) => void;
  patchEntityLight: (entityId: string, patch: { color?: string; intensity?: number }) => void;
  patchEntityGrade: (
    entityId: string,
    patch: {
      monochrome?: number;
      mossSplit?: number;
      crimsonBleed?: number;
      exposure?: number;
      vignette?: number;
    },
  ) => void;
  patchEntitySplat: (
    entityId: string,
    patch: {
      opacity?: number;
      tint?: string;
      coordinateSystem?: 'y-up' | 'z-up';
      enableDepthWrite?: boolean;
    },
  ) => void;
  setSurfaceLookUniforms: (patch: {
    microDetail?: number;
    kaayiCoverage?: number;
    wearContrast?: number;
    giIntensity?: number;
    exposure?: number;
  }) => void;
  updateTimelineShot: (
    shotCode: string,
    patch: { title?: string; start?: number; end?: number; fov?: number; dofBlur?: number },
  ) => void;
  captureCameraToShot: (shotCode: string) => void;
  getMotionBricks: () => MotionBrickRecord[];
  upsertMotionBrick: (brick: MotionBrickRecord) => MotionBrickRecord[];
  deleteMotionBrick: (brickId: string) => MotionBrickRecord[];
  getCharacterRigInspection: (actorId: string) => CharacterRigInspection | null;
  setCharacterSocketOffset: (
    actorId: string,
    socketName: string,
    offset: [number, number, number],
  ) => boolean;
  setArkitPreviewWeights: (actorId: string, weights: Record<string, number> | null) => void;
  setArkitFaceTrack: (actorId: string, track: ArkitMorphTrack | null) => void;
  applyCustomPbrMaterial: (
    entityId: string,
    maps: {
      materialKey: string;
      albedoDataUrl: string;
      normalDataUrl?: string;
      roughnessDataUrl?: string;
      repeat?: number;
    },
  ) => Promise<{ ok: boolean; meshesUpdated: number }>;
  getEditorState: () => EditorStateSnapshot;
  runLiveValidation: () => ValidationReport;
  saveProjectJson: () => Promise<{ ok: boolean; message: string; savedFiles: string[] }>;
  // Physical Set + Studio MCP Live Control Plane API
  setCollidersDebug: (visible: boolean) => void;
  setDebugView: (mode: 'cinema' | 'gi' | 'ntc' | 'colliders') => void;
  setNeuralPbrEnabled: (enabled: boolean) => void;
  snapEntityToSurface: (entityId: string) => { snapped: boolean; y: number; surfaceLabel?: string };
  snapSelectedToSurface: () => { snapped: boolean; y: number; surfaceLabel?: string };
  getPhysicalSetStatus: () => PhysicalSetStatus;
  queryRaycast: (
    origin: [number, number, number],
    direction: [number, number, number],
    maxDist?: number,
    excludeEntityId?: string,
  ) => RaycastHit | null;
  queryGroundHeight: (
    x: number,
    z: number,
    fromY?: number,
    excludeEntityId?: string,
  ) => { hit: boolean; y: number; surfaceLabel?: string };
  queryEntityBounds: (entityId: string) => {
    found: boolean;
    min?: [number, number, number];
    max?: [number, number, number];
    center?: [number, number, number];
    size?: [number, number, number];
  };
  queryNavPath: (
    from: [number, number, number],
    to: [number, number, number],
  ) => [number, number, number][];
  queryLineOfSight: (a: [number, number, number], b: [number, number, number]) => boolean;
  querySphereOverlap: (center: [number, number, number], radiusM?: number) => JoltOverlapHit[];
  getJoltPhysicsStats: () => JoltStatsSnapshot;
  createSceneEntity: (spec: {
    id: string;
    name: string;
    parent?: string;
    tags?: string[];
    components?: Record<string, unknown>;
  }) => { ok: boolean; entityId: string };
  deleteSceneEntity: (entityId: string) => { ok: boolean; deleted: boolean };
  patchEntityComponent: (
    entityId: string,
    componentKey: string,
    patch: Record<string, unknown>,
  ) => { ok: boolean; entityId: string; componentKey: string };
  instantiateScenePrefab: (spec: {
    prefabPath: string;
    entityId: string;
    name?: string;
    position?: [number, number, number];
  }) => { ok: boolean; entityId: string };
  setCameraOverride: (
    position: [number, number, number],
    target: [number, number, number],
    fov?: number,
  ) => void;
  injectFluidImpulse: (impulse: {
    x: number;
    z: number;
    strength?: number;
    radiusM?: number;
  }) => void;
  configureNedo: (resetAtTime?: number) => {
    backend: string;
    activeBodies: number;
    totalSimVertices: number;
    pattiPinned: boolean;
  };
  captureCanvasPng: () => { dataUrl: string; width: number; height: number; timeSec: number };
  captureContactSheet: (
    timestamps: number[],
    columns?: number,
  ) => { dataUrl: string; timestamps: number[] };
  getConsoleErrors: () => string[];
  getPerfStats: () => {
    rendererBackend: 'WebGPU' | 'WebGL2';
    drawCalls: number;
    triangles: number;
    fpsEstimate: number;
    ntcLoaded: boolean;
    bakedGiLoaded: boolean;
    physicalSet: PhysicalSetStatus;
  };
  reloadBakedGi: () => Promise<boolean>;
  dispose: () => void;
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export async function mountJusticeLadyFilm(
  container: HTMLDivElement,
  onHudUpdate: (snap: FilmHudSnapshot) => void,
  options?: {
    initialTime?: number;
    autostart?: boolean;
    initialMode?: AppMode;
    projectId?: string;
  },
): Promise<FilmController> {
  const isSoftwareGl = detectSoftwareGl();
  const initialMode: AppMode = options?.initialMode ?? 'film';
  const requestedProjectId = options?.projectId ?? 'narah-justice-lady';

  const ecsWorld = new World();
  let projectBundle: LoadedProjectBundle | null = null;
  const runtimeConsoleErrors: string[] = [];
  const onWindowError = (ev: ErrorEvent) => {
    runtimeConsoleErrors.push(ev.message || String(ev.error ?? 'Unknown error'));
    if (runtimeConsoleErrors.length > 64) runtimeConsoleErrors.shift();
  };
  const onUnhandledRejection = (ev: PromiseRejectionEvent) => {
    const reason = ev.reason instanceof Error ? ev.reason.message : String(ev.reason);
    runtimeConsoleErrors.push(`UnhandledRejection: ${reason}`);
    if (runtimeConsoleErrors.length > 64) runtimeConsoleErrors.shift();
  };
  window.addEventListener('error', onWindowError);
  window.addEventListener('unhandledrejection', onUnhandledRejection);

  const state = {
    projectId: requestedProjectId,
    projectTitle: 'NARAH LORE 1',
    projectSubtitle: '(7) THE JUSTICE LADY',
    duration: FILM_DURATION,
    shots: SHOTS as readonly ShotDefinition[],
    loaded: false,
    loadProgress: 0,
    loadLabel: `Loading project "${requestedProjectId}"...`,
    rendererBackend: 'WebGL2' as 'WebGPU' | 'WebGL2',
    mode: initialMode as AppMode,
    time: options?.initialTime ?? 0,
    playing: initialMode === 'film' ? (options?.autostart ?? true) : false,
    speed: 1 as 0.25 | 0.5 | 1,
    stepInside: false,
    freeFly: false,
    surveillance: false,
    neuralPbrEnabled: true,
    neuralMix: 1.0,
    debugMode: 0 as 0 | 1 | 2,
    letterbox: true,
    muted: false,
    exporting: false,
    exportProgress: 0,
    assetSummary: '',
    surfacePngs: 0,
    ntcLoaded: false,
    ntcCompressedKb: 0,
    bakedGiLoaded: false,
    hdrActive: false,
    disposed: false,
  };

  let neuralFluidRef: HandwiredNeuralFluid | null = null;
  let studioStageRef: StudioStageController | null = null;
  const fallbackStudioState = createInitialStudioHudState();

  const emitHud = (frame?: FilmFrameState) => {
    const fluidDiag = neuralFluidRef?.getDiagnostics();
    onHudUpdate({
      projectId: state.projectId,
      projectTitle: state.projectTitle,
      projectSubtitle: state.projectSubtitle,
      duration: state.duration,
      shots: state.shots,
      loaded: state.loaded,
      loadProgress: state.loadProgress,
      loadLabel: state.loadLabel,
      rendererBackend: state.rendererBackend,
      mode: state.mode,
      time: state.time,
      playing: state.playing,
      speed: state.speed,
      shotId: frame?.shot.id ?? state.shots[0]?.id ?? 1,
      shotCode: frame?.shot.code ?? state.shots[0]?.code ?? '01',
      shotTitle: frame?.shot.title ?? state.shots[0]?.title ?? 'The Liminal Chamber',
      act: frame?.shot.act ?? state.shots[0]?.act ?? 1,
      activeCaption: frame?.activeCaption ?? null,
      captionOpacity: frame?.captionOpacity ?? 0,
      stepInside: state.stepInside,
      freeFly: state.freeFly,
      surveillance: state.surveillance,
      neuralPbrEnabled: state.neuralPbrEnabled,
      debugMode: state.debugMode,
      letterbox: state.letterbox,
      muted: state.muted,
      exporting: state.exporting,
      exportProgress: state.exportProgress,
      assetSummary: state.assetSummary,
      neural: {
        surfacePngs: state.surfacePngs,
        ntcLoaded: state.ntcLoaded,
        ntcCompressedKb: state.ntcCompressedKb,
        bakedGiLoaded: state.bakedGiLoaded,
        hdrActive: state.hdrActive,
        rcGiActive: state.neuralPbrEnabled,
        fluidResolution: fluidDiag?.resolution ?? (isSoftwareGl ? 128 : 256),
        fluidParams: fluidDiag?.paramCount ?? 320,
        materialParams: TOTAL_NEURAL_MATERIAL_PARAMS,
        opticsParams: PIXEL_NET_OPTICS_PARAM_COUNT,
        activeImpulses: fluidDiag?.activeImpulses ?? 0,
        eclipseMorphPct: Math.round((frame?.world.eclipseMix ?? 0) * 100),
      },
      studio: studioStageRef ? studioStageRef.getHudState() : fallbackStudioState,
    });
  };

  emitHud();

  // 1. Fetch & strictly Zod-validate declarative project manifest, scene, prefabs, and timeline
  try {
    projectBundle = await loadProjectBundle(requestedProjectId);
  } catch (err) {
    console.warn(
      `[NARAH ENGINE] Could not load project "${requestedProjectId}", falling back to "narah-justice-lady":`,
      err,
    );
    if (requestedProjectId !== 'narah-justice-lady') {
      try {
        projectBundle = await loadProjectBundle('narah-justice-lady');
      } catch {
        projectBundle = null;
      }
    }
  }

  if (projectBundle) {
    state.projectId = projectBundle.project.id;
    state.projectTitle = projectBundle.project.title;
    state.projectSubtitle = projectBundle.project.subtitle;
    if (projectBundle.timeline) {
      state.duration = projectBundle.timeline.duration;
      state.shots = projectBundle.timeline.shots;
    }
    hydrateWorldFromScene(ecsWorld, projectBundle.scene, projectBundle.prefabs);
    ecsWorld.eventBus.emit('projectLoaded', {
      projectId: projectBundle.project.id,
      sceneId: projectBundle.scene.id,
      timelineId: projectBundle.timeline?.id,
    });
    state.loadLabel = `Hydrated ${ecsWorld.listEntities().length} scene entities...`;
    emitHud();
  }

  const MIN_RENDER_DIM = 64;
  const getContainerSize = () => ({
    w: Math.floor(container.clientWidth || window.innerWidth || 0),
    h: Math.floor(container.clientHeight || window.innerHeight || 0),
  });

  const initialMeasured = getContainerSize();
  let lastWidth = Math.max(MIN_RENDER_DIM, initialMeasured.w || 1280);
  let lastHeight = Math.max(MIN_RENDER_DIM, initialMeasured.h || 720);
  let canRender = initialMeasured.w >= MIN_RENDER_DIM && initialMeasured.h >= MIN_RENDER_DIM;

  // 2. Initialize Three.js WebGPURenderer (automatic WebGL2 fallback when software or WebGPU unavailable)
  const renderer = new THREE.WebGPURenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    forceWebGL: isSoftwareGl,
  });
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.max(1, Math.min(window.devicePixelRatio || 1, 2)));
  renderer.setSize(lastWidth, lastHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = projectBundle?.project.renderer.toneMappingExposure ?? 1.05;
  if (!isSoftwareGl) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  await renderer.init();
  if (state.disposed) {
    ecsWorld.dispose();
    renderer.dispose();
    return createNoopController();
  }

  const backend = renderer.backend as unknown as {
    isWebGPUBackend?: boolean;
    device?: { label?: string };
    context?: { configure?: (cfg: Record<string, unknown>) => void };
  };
  state.rendererBackend = backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL2';

  // Detect Extended-Range WebGPU HDR Display capability cleanly (zero console warnings on SDR/headless!)
  const allowHdr = projectBundle?.project.renderer.hdr ?? true;
  let hdrHeadroom = 1.0;
  try {
    const hdrCapableDisplay =
      allowHdr &&
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(dynamic-range: high)').matches;
    if (backend?.isWebGPUBackend && !isSoftwareGl && hdrCapableDisplay && backend.device && backend.context?.configure) {
      backend.context.configure({
        device: backend.device,
        format: 'rgba16float',
        toneMapping: { mode: 'extended' },
        alphaMode: 'opaque',
      });
      state.hdrActive = true;
      hdrHeadroom = 2.4;
      console.info('[WEBGPU HDR] Extended-range rgba16float HDR output active (headroom=2.4x)');
    }
  } catch {
    state.hdrActive = false;
    hdrHeadroom = 1.0;
  }

  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, lastWidth / Math.max(1, lastHeight), 0.1, 380);
  camera.position.set(0, 1.48, 7.4);

  // 3. Load project assets from project.json `assetRoot` (defaults cleanly to `/jlassets/`)
  const assetRoot = projectBundle?.project.assetRoot ?? '/jlassets/';
  const assets: AssetManifest = await loadAllAssets(
    (progress, label) => {
      state.loadProgress = progress;
      state.loadLabel = label;
      emitHud();
    },
    isSoftwareGl ? 1 : 8,
    assetRoot,
  );
  ecsWorld.eventBus.emit('assetLoaded', {
    projectId: state.projectId,
    loaded: assets.summary.loaded,
    ntcLoaded: assets.summary.ntcLoaded,
    bakedGiLoaded: assets.summary.bakedGiLoaded,
  });

  if (state.disposed) {
    assets.bakedGi?.dispose();
    ecsWorld.dispose();
    renderer.dispose();
    return createNoopController();
  }

  state.surfacePngs = assets.summary.surfacePngs;
  state.ntcLoaded = assets.summary.ntcLoaded;
  state.ntcCompressedKb = assets.summary.ntcCompressedKb;
  state.bakedGiLoaded = assets.summary.bakedGiLoaded;
  state.assetSummary = assets.summary.ntcLoaded
    ? `${assets.summary.loaded} assets · ${assets.summary.bakedGiLoaded ? '4-Bounce GI · ' : ''}NTC ${assets.summary.ntcCompressedKb}KB (${assets.summary.source})`
    : `${assets.summary.loaded} assets · ${assets.summary.surfacePngs} PBR PNGs (${assets.summary.source})`;

  // 4. Build shaders, handwired neural fluid, 3D Voxel RC-GI, world, characters, NeDO cloth, audio, and CinemaSequencer
  const uniforms = createFilmUniforms();
  uniforms.uHdrHeadroom.value = hdrHeadroom;
  const neuralFluid = createHandwiredNeuralFluid(renderer, isSoftwareGl);
  neuralFluidRef = neuralFluid;
  const rc3d = createRadianceCascades3D(renderer, isSoftwareGl);
  const physicalSet = new PhysicalSet(scene);
  physicalSet.registerNarahChamberDefaults();
  const motionBricks = new MotionBricksSystem(projectBundle?.timeline?.motionBricks ?? []);

  const joltWorld = await JoltWorld.create({ maxBodies: 1024 }).catch((err) => {
    console.warn('[NARAH ENGINE] Jolt WASM unavailable, using analytic SpatialQuery fallback:', err);
    return null;
  });
  if (state.disposed) {
    window.removeEventListener('error', onWindowError);
    window.removeEventListener('unhandledrejection', onUnhandledRejection);
    assets.bakedGi?.dispose();
    neuralFluid.dispose();
    rc3d.dispose();
    physicalSet.dispose();
    joltWorld?.dispose();
    ecsWorld.dispose();
    renderer.dispose();
    return createNoopController();
  }

  const yukaSystem = new YukaSystem({ eventBus: ecsWorld.eventBus, collisionWorld: physicalSet.world });

  const world: FilmWorld = createFilmWorld(
    scene,
    renderer,
    assets,
    uniforms,
    neuralFluid,
    rc3d,
    isSoftwareGl,
  );
  const characters = createFilmCharacters(
    scene,
    assets,
    uniforms,
    rc3d,
    isSoftwareGl,
    physicalSet,
    motionBricks,
    joltWorld,
  );
  const nedoCloth = await createNedoClothSystem(
    scene,
    renderer,
    characters.clothMaterials,
    isSoftwareGl,
  );
  if (state.disposed) {
    window.removeEventListener('error', onWindowError);
    window.removeEventListener('unhandledrejection', onUnhandledRejection);
    assets.bakedGi?.dispose();
    nedoCloth.dispose();
    neuralFluid.dispose();
    rc3d.dispose();
    characters.dispose();
    yukaSystem.dispose();
    joltWorld?.dispose();
    physicalSet.dispose();
    world.dispose();
    ecsWorld.dispose();
    renderer.dispose();
    return createNoopController();
  }

  const _tmpBonePos = new THREE.Vector3();
  const spatialQuery = new SpatialQueryApi({
    world: ecsWorld,
    jolt: joltWorld,
    collisionWorld: physicalSet.world,
    yuka: yukaSystem,
    fluid: neuralFluid,
    bakedGi: assets.bakedGi,
    getBoneWorldPos: (actorId, boneName) => {
      const obj = ecsWorld.getObject3D(actorId);
      if (!obj) return null;
      const bone = obj.getObjectByName(boneName);
      if (!bone) return null;
      bone.getWorldPosition(_tmpBonePos);
      return [_tmpBonePos.x, _tmpBonePos.y, _tmpBonePos.z];
    },
  });

  // Bind live Three.js Object3Ds to their declarative ECS entities so inspection & live patching work cleanly
  ecsWorld.bindObject3D('main_camera', camera);
  ecsWorld.bindObject3D('brutalist_corridor', world.chamberGroup);
  ecsWorld.bindObject3D('central_walkway', world.fissureWalkway);
  ecsWorld.bindObject3D('mirror_floor', world.mirrorFloor);
  ecsWorld.bindObject3D('throne_monolith', world.throneGroup);
  ecsWorld.bindObject3D('dark_portal_reveal', world.darkPortalGroup);
  ecsWorld.bindObject3D('hero_tube', world.heroTubeMesh);
  ecsWorld.bindObject3D('hero_tube_spot_key', world.lights.tubeSpot);
  ecsWorld.bindObject3D('unseen_sphere', world.invisibleSphere);
  ecsWorld.bindObject3D('volumetric_eclipse', world.eclipseGroup);
  ecsWorld.bindObject3D('justice_lady', characters.justiceLady.root);
  ecsWorld.bindObject3D('cultist_crawler', characters.cultists.crawler.root);
  ecsWorld.bindObject3D('cultist_walker', characters.cultists.walker.root);
  ecsWorld.bindObject3D('cultist_sprinter', characters.cultists.sprinter.root);
  ecsWorld.bindObject3D('cultist_weird', characters.cultists.weird.root);
  ecsWorld.bindObject3D('cultist_relentless_a', characters.cultists.relentlessA.root);
  ecsWorld.bindObject3D('cultist_relentless_b', characters.cultists.relentlessB.root);
  ecsWorld.bindObject3D('cultist_finisher', characters.cultists.finisher.root);
  ecsWorld.bindObject3D('cultist_witness', characters.cultists.witness.root);

  // Register explicit declarative ECS `collider` components & honor `transform.snapToSurface`
  for (const ent of ecsWorld.queryByComponent('collider')) {
    const col = ent.components.collider;
    const tr = ent.components.transform;
    if (!col || !tr) continue;
    const cx = tr.position[0] + col.offset[0];
    const cy = tr.position[1] + col.offset[1];
    const cz = tr.position[2] + col.offset[2];
    if (col.shape === 'box') {
      const sz = col.size ?? [1, 1, 1];
      const hx = (sz[0] * Math.abs(tr.scale[0])) * 0.5;
      const hy = (sz[1] * Math.abs(tr.scale[1])) * 0.5;
      const hz = (sz[2] * Math.abs(tr.scale[2])) * 0.5;
      physicalSet.world.registerStatic({
        id: `ecs_${ent.id}`,
        entityId: ent.id,
        label: ent.name,
        layer: col.layer,
        shape: { kind: 'box', min: [cx - hx, cy - hy, cz - hz], max: [cx + hx, cy + hy, cz + hz] },
        enabled: ent.enabled,
      });
    } else if (col.shape === 'sphere') {
      physicalSet.world.registerStatic({
        id: `ecs_${ent.id}`,
        entityId: ent.id,
        label: ent.name,
        layer: col.layer,
        shape: { kind: 'sphere', center: [cx, cy, cz], radius: col.radius ?? 0.5 },
        enabled: ent.enabled,
      });
    } else if (col.shape === 'plane') {
      physicalSet.world.registerStatic({
        id: `ecs_${ent.id}`,
        entityId: ent.id,
        label: ent.name,
        layer: col.layer,
        shape: { kind: 'plane', y: cy },
        enabled: ent.enabled,
      });
    } else if (col.shape === 'capsule') {
      const hh = (col.height ?? 1.0) * 0.5;
      physicalSet.world.registerStatic({
        id: `ecs_${ent.id}`,
        entityId: ent.id,
        label: ent.name,
        layer: col.layer,
        shape: { kind: 'capsule', a: [cx, cy - hh, cz], b: [cx, cy + hh, cz], radius: col.radius ?? 0.35 },
        enabled: ent.enabled,
      });
    }
  }
  for (const ent of ecsWorld.listEntities()) {
    if (ent.components.transform?.snapToSurface) {
      const obj = ecsWorld.getObject3D(ent.id);
      if (obj) {
        const res = physicalSet.world.snapObjectToSurface(ent.id, obj);
        if (res.snapped) {
          ent.components.transform.position[1] = Number(obj.position.y.toFixed(3));
        }
      }
    }
  }

  joltWorld?.syncFromUnifiedCollisionWorld(physicalSet.world);
  yukaSystem.attachCollisionWorld(physicalSet.world);
  yukaSystem.buildNavMesh({
    boundsMin: [-6.5, 0, -24.5],
    boundsMax: [6.5, 0, 20.5],
    cellSizeM: 1.5,
  });

  // First-class Gaussian Splatting runtime (explicitly WebGPU-safe!)
  const splatSystem = new SplatSystem(
    scene,
    renderer,
    projectBundle?.project.assetRoot ?? '/jlassets/',
  );
  for (const ent of ecsWorld.queryByComponent('splat3d')) {
    if (ent.components.splat3d) {
      const splatGroup = splatSystem.mountEntity(ent.id, ent.components.splat3d, ent.components.transform);
      ecsWorld.bindObject3D(ent.id, splatGroup);
    }
  }

  // Interactive Three.js TransformControls gizmo for [F1] Studio Editor
  const transformControls = new TransformControls(camera, renderer.domElement);
  transformControls.enabled = false;
  const transformGizmoHelper = transformControls.getHelper();
  transformGizmoHelper.visible = false;
  scene.add(transformGizmoHelper);

  let editorOpen = false;
  let selectedEntityId: string | null = null;
  let transformMode: TransformGizmoMode = 'translate';
  let isDraggingGizmo = false;
  let surfaceDofOverride: number | null = null;

  const syncSelectedObjectToEcs = () => {
    if (!selectedEntityId) return;
    const obj = ecsWorld.getObject3D(selectedEntityId);
    if (!obj) return;
    const pos: [number, number, number] = [
      Number(obj.position.x.toFixed(3)),
      Number(obj.position.y.toFixed(3)),
      Number(obj.position.z.toFixed(3)),
    ];
    const rot: [number, number, number] = [
      Number(obj.rotation.x.toFixed(3)),
      Number(obj.rotation.y.toFixed(3)),
      Number(obj.rotation.z.toFixed(3)),
    ];
    const scl: [number, number, number] = [
      Number(obj.scale.x.toFixed(3)),
      Number(obj.scale.y.toFixed(3)),
      Number(obj.scale.z.toFixed(3)),
    ];
    ecsWorld.patchComponent(selectedEntityId, 'transform', {
      position: pos,
      rotation: rot,
      scale: scl,
    });
  };

  transformControls.addEventListener('dragging-changed', (event: { value: unknown }) => {
    isDraggingGizmo = Boolean(event.value);
    if (isDraggingGizmo && state.playing) {
      state.playing = false;
      emitHud();
    }
  });
  transformControls.addEventListener('objectChange', () => {
    if (!editorOpen || !selectedEntityId) return;
    syncSelectedObjectToEcs();
    safeRender();
  });

  const attachGizmoForSelection = () => {
    if (!editorOpen || state.mode !== 'film' || !selectedEntityId || selectedEntityId === 'main_camera') {
      transformControls.detach();
      transformControls.enabled = false;
      transformGizmoHelper.visible = false;
      return;
    }
    const obj = ecsWorld.getObject3D(selectedEntityId);
    if (obj) {
      transformControls.setMode(transformMode);
      transformControls.attach(obj);
      transformControls.enabled = true;
      transformGizmoHelper.visible = true;
    } else {
      transformControls.detach();
      transformControls.enabled = false;
      transformGizmoHelper.visible = false;
    }
  };

  const audio = new SpatialFilmAudio();
  const sequencer: CinemaSequencer = createCinemaSequencer({
    uniforms,
    world,
    characters,
    neuralFluid,
    rc3d,
    audio,
    nedoCloth,
    act1BakedActive: Boolean(assets.bakedGi),
    timelineDoc: projectBundle?.timeline ?? null,
    eventBus: ecsWorld.eventBus,
  });

  // Expose engine inspection handle on window.__engine alongside window.__film
  const engineHandle: EngineDebugHandle = {
    world: ecsWorld,
    eventBus: ecsWorld.eventBus,
    query: spatialQuery,
    project: projectBundle?.project ?? null,
    scene: projectBundle?.scene ?? null,
    timeline: projectBundle?.timeline ?? null,
    getSceneSnapshot: () => ecsWorld.getSceneSnapshot(),
  };
  (window as unknown as { __engine?: EngineDebugHandle }).__engine = engineHandle;

  const forcePost = new URLSearchParams(window.location.search).get('forcePost') === '1';
  const renderPipeline = createCinemaPostPipeline(
    renderer,
    scene,
    camera,
    uniforms,
    isSoftwareGl && !forcePost,
  );

  // Build in-engine Gym, Zoo, and Museum Studio Stage sharing renderer + assets
  const studioStage = createStudioStage(
    renderer,
    assets,
    neuralFluid,
    rc3d,
    isSoftwareGl,
    nedoCloth.getDiagnostics().backend === 'webgpu-nedo',
    () => emitHud(),
  );
  studioStageRef = studioStage;
  studioStage.resize(lastWidth, lastHeight);
  if (state.mode !== 'film') {
    studioStage.setActiveSpace(state.mode);
    studioStage.setEnabled(true);
  }

  // Reusable Step-Inside camera rig honoring declarative `scene.corridorBounds`
  const stepInsideRig = createStepInsideRig(
    renderer.domElement,
    projectBundle?.scene.corridorBounds,
    () => audio.unlock(),
  );

  const syncRendererSize = () => {
    if (state.disposed) return false;
    const { w, h } = getContainerSize();
    if (w < MIN_RENDER_DIM || h < MIN_RENDER_DIM) {
      canRender = false;
      return false;
    }
    const wasBlocked = !canRender;
    canRender = true;
    const pr = isSoftwareGl ? 1 : Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
    if (w !== lastWidth || h !== lastHeight || renderer.getPixelRatio() !== pr) {
      lastWidth = w;
      lastHeight = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      studioStage.resize(w, h);
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
    }
    return wasBlocked;
  };

  const safeRender = () => {
    if (state.disposed) return;
    syncRendererSize();
    if (!canRender || document.visibilityState === 'hidden') return;
    const canvas = renderer.domElement;
    if (canvas.width < MIN_RENDER_DIM || canvas.height < MIN_RENDER_DIM) return;
    if (state.mode === 'film') {
      renderPipeline.render();
    } else {
      renderer.render(studioStage.scene, studioStage.camera);
    }
  };

  const onResize = () => {
    const recovered = syncRendererSize();
    if (recovered && state.loaded) safeRender();
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      syncRendererSize();
      if (state.loaded) safeRender();
    }
  };

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          onResize();
        })
      : null;
  resizeObserver?.observe(container);

  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibilityChange);
  syncRendererSize();

  let lastEclipseMix = 0;
  let lastFrame: FilmFrameState | undefined;

  // Register deterministic Cinema Pipeline system inside the ECS World
  ecsWorld.registerSystem({
    id: 'cinema_sequencer_pipeline',
    phase: 'timeline',
    update: (_world, ctx) => {
      stepInsideRig.update(camera, ctx.dt, lastEclipseMix);
      state.stepInside = stepInsideRig.isActive();
      state.freeFly = stepInsideRig.isFreeFly();

      const targetNeuralMix = state.neuralPbrEnabled ? 1.0 : 0.0;
      if (state.playing) {
        state.neuralMix = THREE.MathUtils.damp(state.neuralMix, targetNeuralMix, 10.0, ctx.dt);
        if (Math.abs(state.neuralMix - targetNeuralMix) < 0.002) {
          state.neuralMix = targetNeuralMix;
        }
      } else {
        state.neuralMix = targetNeuralMix;
      }

      const frame = sequencer.evaluateFilmAt(
        ctx.time,
        camera,
        {
          surveillance: state.surveillance,
          stepInside: state.stepInside || isDraggingGizmo || cameraOverrideActive,
          neuralMix: state.neuralMix,
          debugMode: state.debugMode,
        },
        stepInsideRig.returnBlend,
        ctx.dt,
      );
      if (surfaceDofOverride !== null) {
        uniforms.uDofBlur.value = surfaceDofOverride;
      }
      lastEclipseMix = frame.world.eclipseMix;
      lastFrame = frame;
    },
  });

  ecsWorld.registerSystem({
    id: 'jolt_yuka_gameplay_sync',
    phase: 'animation',
    update: (_world, ctx) => {
      if (state.mode === 'film') {
        joltWorld?.step(ctx.dt);
        yukaSystem.update(ctx.dt, { x: 6.2, z: 22.0 });
      }
    },
  });

  ecsWorld.registerSystem({
    id: 'cinema_render_stage',
    phase: 'render',
    update: () => {
      safeRender();
    },
  });

  ecsWorld.registerSystem({
    id: 'cinema_spatial_audio',
    phase: 'audio',
    update: (_world, ctx) => {
      if (lastFrame) {
        audio.update(lastFrame, camera, ctx.playing, sequencer.getLatestAudioContext());
      }
    },
  });

  let frameId = 0;
  let lastWallTime = performance.now();
  let lastHudEmit = 0;
  let smoothedFps = 60;
  let cameraOverrideActive = false;

  const afterDraw = (cb: () => void) => {
    const gl = renderer.domElement.getContext('webgl2');
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (state.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    } else {
      frameId = window.setTimeout(cb, 90);
    }
  };

  // Evaluate initial frame, warm up WebGPU cloth vertex GPUBuffers, & mark loaded
  state.loaded = true;
  nedoCloth.warmupBuffers(() => {
    if (state.mode === 'film') safeRender();
  });
  const firstFrame = sequencer.evaluateFilmAt(state.time, camera, {
    surveillance: state.surveillance,
    stepInside: state.stepInside,
    neuralMix: state.neuralMix,
    debugMode: state.debugMode,
  });
  lastFrame = firstFrame;
  if (state.mode !== 'film') {
    studioStage.update(1 / 60);
  }
  emitHud(firstFrame);

  const tick = () => {
    if (state.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0.001, (now - lastWallTime) / 1000));
    lastWallTime = now;
    smoothedFps = smoothedFps * 0.9 + (1 / dt) * 0.1;

    if (!state.exporting) {
      if (state.mode === 'film') {
        if (state.playing) {
          state.time += dt * state.speed;
          if (state.time >= state.duration) {
            state.time = state.duration;
            state.playing = false;
          }
        }

        ecsWorld.tick({ time: state.time, dt, playing: state.playing });

        // Throttle React HUD updates to <= 10Hz
        if (now - lastHudEmit > 100) {
          lastHudEmit = now;
          emitHud(lastFrame);
        }
      } else {
        studioStage.update(dt);
        safeRender();
        if (now - lastHudEmit > 120) {
          lastHudEmit = now;
          emitHud();
        }
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  };

  // Start render loop
  safeRender();
  if (isSoftwareGl) {
    afterDraw(tick);
  } else {
    frameId = requestAnimationFrame(tick);
  }

  // Deterministic Fixed-Timestep 30fps WebM Exporter via @cinema/MasterVideoExporter
  const startVideoExport = async () => {
    if (state.exporting) return;
    state.exporting = true;
    state.exportProgress = 0;
    const wasPlaying = state.playing;
    state.playing = false;
    emitHud();

    try {
      await exportMasterVideo({
        projectId: state.projectId,
        canvas: renderer.domElement,
        camera,
        sequencer,
        duration: state.duration,
        startTime: state.time,
        fps: 30,
        surveillance: state.surveillance,
        neuralPbrEnabled: state.neuralPbrEnabled,
        isDisposed: () => state.disposed,
        renderFrame: safeRender,
        onProgress: (progress, sampleT, frame) => {
          state.time = sampleT;
          state.exportProgress = progress;
          emitHud(frame);
        },
      });
    } finally {
      state.exporting = false;
      state.exportProgress = 0;
      state.playing = wasPlaying;
      emitHud();
    }
  };

  const controller: FilmController = {
    play: () => {
      audio.unlock();
      if (state.time >= state.duration - 0.05) state.time = 0;
      state.playing = true;
      emitHud();
    },
    pause: () => {
      state.playing = false;
      emitHud();
    },
    togglePlay: () => {
      audio.unlock();
      if (state.playing) {
        state.playing = false;
      } else {
        if (state.time >= state.duration - 0.05) state.time = 0;
        state.playing = true;
      }
      emitHud();
    },
    seek: (t: number) => {
      cameraOverrideActive = false;
      state.time = Math.max(0, Math.min(state.duration, t));
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        surveillance: state.surveillance,
        stepInside: state.stepInside,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      lastFrame = frame;
      safeRender();
      emitHud(frame);
    },
    setSpeed: (s) => {
      state.speed = s;
      emitHud();
    },
    enterStepInside: () => {
      stepInsideRig.enter(camera);
      state.stepInside = stepInsideRig.isActive();
      emitHud();
    },
    returnToFilm: () => {
      stepInsideRig.returnToFilm(camera);
      state.stepInside = stepInsideRig.isActive();
      emitHud();
    },
    toggleFreeFly: () => {
      state.freeFly = stepInsideRig.toggleFreeFly();
      emitHud();
    },
    toggleSurveillance: () => {
      state.surveillance = !state.surveillance;
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        surveillance: state.surveillance,
        stepInside: state.stepInside,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      lastFrame = frame;
      safeRender();
      emitHud(frame);
    },
    toggleNeuralPbr: () => {
      state.neuralPbrEnabled = !state.neuralPbrEnabled;
      if (!state.playing) {
        state.neuralMix = state.neuralPbrEnabled ? 1.0 : 0.0;
        const frame = sequencer.evaluateFilmAt(state.time, camera, {
          surveillance: state.surveillance,
          stepInside: state.stepInside,
          neuralMix: state.neuralMix,
          debugMode: state.debugMode,
        });
        lastFrame = frame;
        safeRender();
        emitHud(frame);
      } else {
        emitHud();
      }
    },
    cycleDebugMode: () => {
      state.debugMode = ((state.debugMode + 1) % 3) as 0 | 1 | 2;
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        surveillance: state.surveillance,
        stepInside: state.stepInside,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      lastFrame = frame;
      safeRender();
      emitHud(frame);
    },
    toggleLetterbox: () => {
      state.letterbox = !state.letterbox;
      emitHud();
    },
    toggleMute: () => {
      audio.unlock();
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      emitHud();
    },
    startVideoExport,
    setMode: (nextMode: AppMode) => {
      if (state.mode === nextMode) return;
      stepInsideRig.forceExit();
      state.stepInside = false;
      state.mode = nextMode;
      if (nextMode !== 'film') {
        state.playing = false;
        audio.setMuted(true);
        studioStage.setActiveSpace(nextMode);
        studioStage.setEnabled(true);
        studioStage.update(1 / 60);
      } else {
        studioStage.setEnabled(false);
        audio.setMuted(state.muted);
        const frame = sequencer.evaluateFilmAt(state.time, camera, {
          surveillance: state.surveillance,
          stepInside: state.stepInside,
          neuralMix: state.neuralMix,
          debugMode: state.debugMode,
        });
        lastFrame = frame;
      }
      try {
        const url = new URL(window.location.href);
        if (nextMode === 'film') {
          url.searchParams.delete('mode');
        } else {
          url.searchParams.set('mode', nextMode);
        }
        window.history.replaceState({}, '', url.toString());
      } catch {
        // Ignore history restrictions in sandboxed iframes
      }
      attachGizmoForSelection();
      safeRender();
      emitHud(lastFrame);
    },
    setStudioLightPreset: (preset) => {
      studioStage.setLightPreset(preset);
      if (state.mode !== 'film') {
        studioStage.update(1 / 60);
        safeRender();
      }
    },
    focusStudioStation: (stationId) => {
      studioStage.focusStation(stationId);
      if (state.mode !== 'film') {
        studioStage.update(1 / 60);
        safeRender();
      }
    },
    resetStudioCamera: () => {
      studioStage.resetOverview();
      if (state.mode !== 'film') {
        studioStage.update(1 / 60);
        safeRender();
      }
    },
    updateGymState: (patch) => {
      studioStage.updateGymState(patch);
      if (state.mode === 'gym') {
        studioStage.update(1 / 60);
        safeRender();
      }
    },
    updateZooState: (patch) => {
      studioStage.updateZooState(patch);
      if (state.mode === 'zoo') {
        studioStage.update(1 / 60);
        safeRender();
      }
    },
    updateMuseumState: (patch) => {
      studioStage.updateMuseumState(patch);
      if (state.mode === 'museum') {
        studioStage.update(1 / 60);
        safeRender();
      }
    },
    triggerGymJhatka: () => {
      studioStage.triggerGymJhatka();
    },
    triggerGymClothShockwave: () => {
      studioStage.triggerGymClothShockwave();
    },
    triggerGymPattiRip: () => {
      studioStage.triggerGymPattiRip();
      if (state.mode === 'gym') {
        studioStage.update(1 / 60);
        safeRender();
      }
    },
    resetGymPatti: () => {
      studioStage.resetGymPatti();
      if (state.mode === 'gym') {
        studioStage.update(1 / 60);
        safeRender();
      }
    },
    spawnGymSandboxBox: () => {
      studioStage.spawnGymSandboxBox();
      if (state.mode === 'gym') {
        studioStage.update(1 / 60);
        safeRender();
      }
    },
    triggerGymSandboxJump: () => {
      studioStage.triggerGymSandboxJump();
    },
    resetGymSandboxRagdoll: () => {
      studioStage.resetGymSandboxRagdoll();
      if (state.mode === 'gym') {
        studioStage.update(1 / 60);
        safeRender();
      }
    },
    randomizeGymNavGoal: () => {
      studioStage.randomizeGymNavGoal();
      if (state.mode === 'gym') {
        studioStage.update(1 / 60);
        safeRender();
      }
    },
    triggerMuseumFluidDrop: (blood) => {
      studioStage.triggerMuseumFluidDrop(blood);
      if (state.mode === 'museum') {
        studioStage.update(1 / 60);
        safeRender();
      }
    },
    clearMuseumFluid: () => {
      studioStage.clearMuseumFluid();
      if (state.mode === 'museum') {
        studioStage.update(1 / 60);
        safeRender();
      }
    },
    setEditorOpen: (open: boolean) => {
      editorOpen = open;
      if (!open) {
        transformControls.detach();
        transformControls.enabled = false;
        transformGizmoHelper.visible = false;
      } else {
        if (!selectedEntityId) {
          selectedEntityId = 'throne_monolith';
        }
        attachGizmoForSelection();
      }
      safeRender();
    },
    selectEditorEntity: (entityId: string | null) => {
      selectedEntityId = entityId;
      attachGizmoForSelection();
      safeRender();
    },
    setTransformMode: (mode: TransformGizmoMode) => {
      transformMode = mode;
      transformControls.setMode(mode);
      safeRender();
    },
    toggleEntityVisible: (entityId: string) => {
      const ent = ecsWorld.getEntity(entityId);
      if (!ent) return;
      ent.enabled = !ent.enabled;
      const obj = ecsWorld.getObject3D(entityId);
      if (obj) obj.visible = ent.enabled;
      safeRender();
    },
    patchEntityTransform: (entityId, transform) => {
      ecsWorld.patchComponent(entityId, 'transform', transform);
      safeRender();
    },
    patchEntityLight: (entityId, patch) => {
      const updated = ecsWorld.patchComponent(entityId, 'light', patch);
      const obj = ecsWorld.getObject3D(entityId);
      if (obj && 'intensity' in obj && 'color' in obj) {
        const lightObj = obj as THREE.Light;
        if (patch.intensity !== undefined) lightObj.intensity = updated.intensity;
        if (patch.color !== undefined) lightObj.color.set(updated.color);
      }
      safeRender();
    },
    patchEntityGrade: (entityId, patch) => {
      const updated = ecsWorld.patchComponent(entityId, 'gradeVolume', patch);
      if (patch.monochrome !== undefined) uniforms.uMonochrome.value = updated.monochrome;
      if (patch.mossSplit !== undefined) uniforms.uMossSplit.value = updated.mossSplit;
      if (patch.crimsonBleed !== undefined) uniforms.uCrimsonBleed.value = updated.crimsonBleed;
      if (patch.exposure !== undefined) uniforms.uExposure.value = updated.exposure;
      if (patch.vignette !== undefined) uniforms.uVignette.value = updated.vignette;
      safeRender();
    },
    patchEntitySplat: (entityId, patch) => {
      ecsWorld.patchComponent(entityId, 'splat3d', patch);
      splatSystem.patchEntity(entityId, patch);
      safeRender();
    },
    setSurfaceLookUniforms: (patch) => {
      if (patch.microDetail !== undefined) uniforms.uMicroDetailStrength.value = patch.microDetail;
      if (patch.kaayiCoverage !== undefined) uniforms.uKaayiCoverage.value = patch.kaayiCoverage;
      if (patch.wearContrast !== undefined) uniforms.uWearContrast.value = patch.wearContrast;
      if (patch.giIntensity !== undefined) uniforms.uGiIntensity.value = patch.giIntensity;
      if (patch.exposure !== undefined) {
        uniforms.uExposure.value = patch.exposure;
        renderer.toneMappingExposure = patch.exposure;
      }
      safeRender();
    },
    updateTimelineShot: (shotCode, patch) => {
      const tl = projectBundle?.timeline;
      if (!tl) return;
      const idx = tl.shots.findIndex((s) => s.code === shotCode);
      if (idx < 0) return;
      const shot = tl.shots[idx];
      if (patch.title !== undefined && patch.title.trim()) shot.title = patch.title.trim();
      if (patch.start !== undefined && Number.isFinite(patch.start) && patch.start >= 0 && patch.start < shot.end) {
        shot.start = patch.start;
        if (idx > 0) tl.shots[idx - 1].end = patch.start;
      }
      if (patch.end !== undefined && Number.isFinite(patch.end) && patch.end > shot.start && patch.end <= tl.duration) {
        shot.end = patch.end;
        if (idx + 1 < tl.shots.length) tl.shots[idx + 1].start = patch.end;
      }
      if (patch.fov !== undefined && Number.isFinite(patch.fov)) {
        const clampedFov = Math.max(12, Math.min(110, patch.fov));
        camera.fov = clampedFov;
        camera.updateProjectionMatrix();
        let track = tl.cameraTracks.find((tr) => tr.shotCode === shotCode);
        if (!track) {
          track = {
            shotCode,
            interpolation: 'smoothstep',
            keyframes: [
              {
                time: shot.start,
                position: [camera.position.x, camera.position.y, camera.position.z],
                target: [0, 1.5, -5.0],
                fov: clampedFov,
                roll: 0,
              },
            ],
          };
          tl.cameraTracks.push(track);
        } else {
          for (const kf of track.keyframes) kf.fov = clampedFov;
        }
      }
      if (patch.dofBlur !== undefined && Number.isFinite(patch.dofBlur)) {
        const clampedDof = Math.max(0, Math.min(1, patch.dofBlur));
        surfaceDofOverride = clampedDof;
        uniforms.uDofBlur.value = clampedDof;
      }
      state.shots = tl.shots.map((s) => ({ ...s }));
      safeRender();
      emitHud(lastFrame);
    },
    captureCameraToShot: (shotCode) => {
      const tl = projectBundle?.timeline;
      if (!tl) return;
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      const tgt = camera.position.clone().addScaledVector(forward, 6.0);
      const posArr: [number, number, number] = [
        Number(camera.position.x.toFixed(3)),
        Number(camera.position.y.toFixed(3)),
        Number(camera.position.z.toFixed(3)),
      ];
      const tgtArr: [number, number, number] = [
        Number(tgt.x.toFixed(3)),
        Number(tgt.y.toFixed(3)),
        Number(tgt.z.toFixed(3)),
      ];
      let track = tl.cameraTracks.find((tr) => tr.shotCode === shotCode);
      if (!track) {
        track = { shotCode, interpolation: 'smoothstep', keyframes: [] };
        tl.cameraTracks.push(track);
      }
      const kf = {
        time: Number(state.time.toFixed(2)),
        position: posArr,
        target: tgtArr,
        fov: Number(camera.fov.toFixed(1)),
        roll: 0,
      };
      const existingIdx = track.keyframes.findIndex((k) => Math.abs(k.time - kf.time) < 0.2);
      if (existingIdx >= 0) {
        track.keyframes[existingIdx] = kf;
      } else {
        track.keyframes.push(kf);
        track.keyframes.sort((a, b) => a.time - b.time);
      }
    },
    getEditorState: () => {
      const entities: EditorEntitySummary[] = ecsWorld.listEntities().map((ent) => {
        const obj = ecsWorld.getObject3D(ent.id);
        return {
          ...structuredClone(ent),
          visible: obj ? obj.visible : ent.enabled,
          boundToScene: Boolean(obj),
        };
      });
      return {
        selectedEntityId,
        transformMode,
        gizmoAttached: Boolean(transformControls.object),
        entities,
        prefabIds: projectBundle ? Object.keys(projectBundle.prefabs) : [],
        shots: projectBundle?.timeline?.shots.map((s) => ({ ...s })) ?? [...SHOTS],
        cameraTracks: projectBundle?.timeline?.cameraTracks.map((tr) => structuredClone(tr)) ?? [],
        motionBricks: motionBricks.getBricks(),
        splats: splatSystem.getStats(),
        surfaceLook: {
          microDetail: Number(uniforms.uMicroDetailStrength.value),
          kaayiCoverage: Number(uniforms.uKaayiCoverage.value),
          wearContrast: Number(uniforms.uWearContrast.value),
          giIntensity: Number(uniforms.uGiIntensity.value),
          dofBlur: Number(uniforms.uDofBlur.value),
        },
        collidersDebug: physicalSet.isDebugVisible(),
        physicalSet: physicalSet.getStatus(),
      };
    },
    getMotionBricks: () => motionBricks.getBricks(),
    upsertMotionBrick: (brick) => {
      motionBricks.upsertBrick(brick);
      if (projectBundle?.timeline) {
        projectBundle.timeline.motionBricks = motionBricks.getBricks();
      }
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        surveillance: state.surveillance,
        stepInside: state.stepInside || cameraOverrideActive,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      lastFrame = frame;
      safeRender();
      return motionBricks.getBricks();
    },
    deleteMotionBrick: (brickId) => {
      motionBricks.deleteBrick(brickId);
      if (projectBundle?.timeline) {
        projectBundle.timeline.motionBricks = motionBricks.getBricks();
      }
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        surveillance: state.surveillance,
        stepInside: state.stepInside || cameraOverrideActive,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      lastFrame = frame;
      safeRender();
      return motionBricks.getBricks();
    },
    getCharacterRigInspection: (actorId) => characters.getCharacterRigInspection(actorId),
    setCharacterSocketOffset: (actorId, socketName, offset) => {
      const ok = characters.setCharacterSocketOffset(actorId, socketName, offset);
      if (ok) {
        const frame = sequencer.evaluateFilmAt(state.time, camera, {
          surveillance: state.surveillance,
          stepInside: state.stepInside || cameraOverrideActive,
          neuralMix: state.neuralMix,
          debugMode: state.debugMode,
        });
        lastFrame = frame;
        safeRender();
      }
      return ok;
    },
    setArkitPreviewWeights: (actorId, weights) => {
      characters.setArkitPreviewWeights(actorId, weights ?? {});
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        surveillance: state.surveillance,
        stepInside: state.stepInside || cameraOverrideActive,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      lastFrame = frame;
      safeRender();
    },
    setArkitFaceTrack: (actorId, track) => {
      characters.setArkitFaceTrack(actorId, track);
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        surveillance: state.surveillance,
        stepInside: state.stepInside || cameraOverrideActive,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      lastFrame = frame;
      safeRender();
    },
    applyCustomPbrMaterial: async (entityId, maps) => {
      const targetObj = ecsWorld.getObject3D(entityId);
      if (!targetObj) return { ok: false, meshesUpdated: 0 };

      const loadDataTex = (dataUrl: string, srgb: boolean): Promise<THREE.Texture> =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const tex = new THREE.Texture(img);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            const rep = maps.repeat ?? 2;
            tex.repeat.set(rep, rep);
            tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
            tex.needsUpdate = true;
            resolve(tex);
          };
          img.onerror = () => reject(new Error('Failed to decode generated PBR map'));
          img.src = dataUrl;
        });

      const albedoTex = await loadDataTex(maps.albedoDataUrl, true);
      const normalTex = maps.normalDataUrl ? await loadDataTex(maps.normalDataUrl, false) : null;
      const roughTex = maps.roughnessDataUrl ? await loadDataTex(maps.roughnessDataUrl, false) : null;

      const mat = new THREE.MeshStandardMaterial({
        name: `ntc_studio_${maps.materialKey}`,
        map: albedoTex,
        normalMap: normalTex,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: roughTex,
        roughness: 0.92,
        metalness: 0.04,
      });

      let meshesUpdated = 0;
      targetObj.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          node.material = mat;
          meshesUpdated++;
        }
      });

      const ent = ecsWorld.getEntity(entityId);
      const validNtcKeys = ['wallConcrete', 'throneStone', 'walkwayFissure', 'floorGrit', 'charcoal'] as const;
      if (ent?.components.material && (validNtcKeys as readonly string[]).includes(maps.materialKey)) {
        ecsWorld.patchComponent(entityId, 'material', {
          ntcKey: maps.materialKey as (typeof validNtcKeys)[number],
        });
      }
      safeRender();
      return { ok: meshesUpdated > 0, meshesUpdated };
    },
    runLiveValidation: () => {
      const sceneToCheck = buildSavableSceneDoc();
      if (projectBundle?.timeline) {
        projectBundle.timeline.motionBricks = motionBricks.getBricks();
      }
      return validateLiveBundle({
        projectDir: `public/projects/${state.projectId}`,
        project: projectBundle?.project ?? {},
        scene: sceneToCheck ?? {},
        timeline: projectBundle?.timeline,
        prefabs: projectBundle?.prefabs,
        sceneFile: projectBundle?.project.entryScene,
        timelineFile: projectBundle?.project.entryTimeline,
      });
    },
    saveProjectJson: async () => {
      if (!projectBundle) {
        return { ok: false, message: 'No declarative project bundle loaded.', savedFiles: [] };
      }
      if (projectBundle.timeline) {
        projectBundle.timeline.motionBricks = motionBricks.getBricks();
      }
      const sceneDoc = buildSavableSceneDoc();
      if (!sceneDoc) {
        return { ok: false, message: 'Scene document unavailable.', savedFiles: [] };
      }
      const report = validateLiveBundle({
        projectDir: `public/projects/${state.projectId}`,
        project: projectBundle.project,
        scene: sceneDoc,
        timeline: projectBundle.timeline,
        prefabs: projectBundle.prefabs,
        sceneFile: projectBundle.project.entryScene,
        timelineFile: projectBundle.project.entryTimeline,
      });
      if (!report.passed) {
        return {
          ok: false,
          message: `Blocked save: ${report.errorCount} validation error(s).`,
          savedFiles: [],
        };
      }

      const savedFiles: string[] = [];
      const sceneRes = await fetch('/__studio/save-scene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: projectBundle.project.id,
          relativePath: projectBundle.project.entryScene,
          scene: sceneDoc,
        }),
      });
      const sceneJson = (await sceneRes.json()) as { ok?: boolean; savedPath?: string; error?: string };
      if (!sceneRes.ok || !sceneJson.ok) {
        return { ok: false, message: sceneJson.error ?? `HTTP ${sceneRes.status}`, savedFiles };
      }
      if (sceneJson.savedPath) savedFiles.push(sceneJson.savedPath);

      if (projectBundle.timeline && projectBundle.project.entryTimeline) {
        const tlRes = await fetch('/__studio/save-timeline', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId: projectBundle.project.id,
            relativePath: projectBundle.project.entryTimeline,
            timeline: projectBundle.timeline,
          }),
        });
        const tlJson = (await tlRes.json()) as { ok?: boolean; savedPath?: string; error?: string };
        if (!tlRes.ok || !tlJson.ok) {
          return { ok: false, message: tlJson.error ?? `HTTP ${tlRes.status}`, savedFiles };
        }
        if (tlJson.savedPath) savedFiles.push(tlJson.savedPath);
      }

      projectBundle = { ...projectBundle, scene: sceneDoc };
      return { ok: true, message: 'Saved cleanly.', savedFiles };
    },
    setCollidersDebug: (visible: boolean) => {
      physicalSet.setDebugVisible(visible);
      safeRender();
    },
    setDebugView: (mode: 'cinema' | 'gi' | 'ntc' | 'colliders') => {
      if (mode === 'colliders') {
        state.debugMode = 0;
        physicalSet.setDebugVisible(true);
      } else {
        physicalSet.setDebugVisible(false);
        state.debugMode = mode === 'gi' ? 1 : mode === 'ntc' ? 2 : 0;
      }
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        surveillance: state.surveillance,
        stepInside: state.stepInside || cameraOverrideActive,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      lastFrame = frame;
      safeRender();
      emitHud(frame);
    },
    setNeuralPbrEnabled: (enabled: boolean) => {
      state.neuralPbrEnabled = enabled;
      state.neuralMix = enabled ? 1.0 : 0.0;
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        surveillance: state.surveillance,
        stepInside: state.stepInside || cameraOverrideActive,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      lastFrame = frame;
      safeRender();
      emitHud(frame);
    },
    snapEntityToSurface: (entityId: string) => {
      const ent = ecsWorld.getEntity(entityId);
      if (!ent) return { snapped: false, y: 0 };
      const obj = ecsWorld.getObject3D(entityId);
      if (obj) {
        const res = physicalSet.world.snapObjectToSurface(entityId, obj);
        if (res.snapped && ent.components.transform) {
          ecsWorld.patchComponent(entityId, 'transform', {
            position: [
              Number(obj.position.x.toFixed(3)),
              Number(obj.position.y.toFixed(3)),
              Number(obj.position.z.toFixed(3)),
            ],
          });
          safeRender();
        }
        return { snapped: res.snapped, y: res.targetY, surfaceLabel: res.supportEntityId || undefined };
      }
      if (ent.components.transform) {
        const [x, y, z] = ent.components.transform.position;
        const ground = physicalSet.world.queryGroundHeight(x, z, y + 6, entityId);
        if (ground.hit) {
          ecsWorld.patchComponent(entityId, 'transform', {
            position: [x, Number(ground.y.toFixed(3)), z],
          });
          safeRender();
          return { snapped: true, y: ground.y, surfaceLabel: ground.colliderId || ground.entityId || undefined };
        }
      }
      return { snapped: false, y: 0 };
    },
    snapSelectedToSurface: () => {
      if (!selectedEntityId) return { snapped: false, y: 0 };
      return controller.snapEntityToSurface(selectedEntityId);
    },
    getPhysicalSetStatus: () => physicalSet.getStatus(),
    queryRaycast: (origin, direction, maxDist = 100, excludeEntityId) => {
      return physicalSet.world.raycast(origin, direction, maxDist, excludeEntityId);
    },
    queryGroundHeight: (x, z, fromY = 20, excludeEntityId) => {
      const hit = physicalSet.world.queryGroundHeight(x, z, fromY, excludeEntityId);
      return { hit: hit.hit, y: hit.y, surfaceLabel: hit.colliderId || hit.entityId || undefined };
    },
    queryEntityBounds: (entityId: string) => {
      const obj = ecsWorld.getObject3D(entityId);
      if (!obj) return { found: false };
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      if (box.isEmpty()) return { found: false };
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      return {
        found: true,
        min: [Number(box.min.x.toFixed(3)), Number(box.min.y.toFixed(3)), Number(box.min.z.toFixed(3))],
        max: [Number(box.max.x.toFixed(3)), Number(box.max.y.toFixed(3)), Number(box.max.z.toFixed(3))],
        center: [Number(center.x.toFixed(3)), Number(center.y.toFixed(3)), Number(center.z.toFixed(3))],
        size: [Number(size.x.toFixed(3)), Number(size.y.toFixed(3)), Number(size.z.toFixed(3))],
      };
    },
    queryNavPath: (from, to) => spatialQuery.findNavPath(from, to),
    queryLineOfSight: (a, b) => spatialQuery.hasLineOfSight(a, b),
    querySphereOverlap: (center, radiusM = 0.5) => spatialQuery.sphereOverlap(center, radiusM),
    getJoltPhysicsStats: () => spatialQuery.getPhysicsStats(),
    createSceneEntity: (spec) => {
      const created = ecsWorld.upsertEntity({
        id: spec.id,
        name: spec.name,
        parent: spec.parent,
        tags: spec.tags ?? [],
        enabled: true,
        components: (spec.components ?? {}) as EntityRecord['components'],
      });
      if (projectBundle) {
        projectBundle.scene.entities.push(structuredClone(created));
      }
      return { ok: true, entityId: created.id };
    },
    deleteSceneEntity: (entityId: string) => {
      const existed = Boolean(ecsWorld.getEntity(entityId));
      if (!existed) return { ok: true, deleted: false };
      if (selectedEntityId === entityId) {
        selectedEntityId = null;
        attachGizmoForSelection();
      }
      ecsWorld.removeEntity(entityId);
      if (projectBundle) {
        projectBundle.scene.entities = projectBundle.scene.entities.filter((e) => e.id !== entityId);
      }
      safeRender();
      return { ok: true, deleted: true };
    },
    patchEntityComponent: (entityId, componentKey, patch) => {
      if (componentKey === 'light') {
        controller.patchEntityLight(entityId, patch as { color?: string; intensity?: number });
      } else if (componentKey === 'gradeVolume') {
        controller.patchEntityGrade(
          entityId,
          patch as {
            monochrome?: number;
            mossSplit?: number;
            crimsonBleed?: number;
            exposure?: number;
            vignette?: number;
          },
        );
      } else if (componentKey === 'splat3d') {
        controller.patchEntitySplat(
          entityId,
          patch as {
            opacity?: number;
            tint?: string;
            coordinateSystem?: 'y-up' | 'z-up';
            enableDepthWrite?: boolean;
          },
        );
      } else {
        ecsWorld.patchComponent(
          entityId,
          componentKey as keyof EntityRecord['components'],
          patch as never,
        );
        safeRender();
      }
      return { ok: true, entityId, componentKey };
    },
    instantiateScenePrefab: (spec) => {
      const prefab = projectBundle?.prefabs[spec.prefabPath];
      const baseComponents = prefab
        ? structuredClone(prefab.components)
        : ({ transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } } as EntityRecord['components']);
      if (spec.position) {
        baseComponents.transform = {
          position: spec.position,
          rotation: baseComponents.transform?.rotation ?? [0, 0, 0],
          scale: baseComponents.transform?.scale ?? [1, 1, 1],
        };
      }
      const created = ecsWorld.upsertEntity({
        id: spec.entityId,
        name: spec.name ?? prefab?.name ?? spec.entityId,
        tags: prefab?.tags ? [...prefab.tags] : ['prefab-instance'],
        enabled: true,
        components: baseComponents,
      });
      if (projectBundle) {
        projectBundle.scene.entities.push(structuredClone(created));
      }
      return { ok: true, entityId: created.id };
    },
    setCameraOverride: (position, target, fov) => {
      cameraOverrideActive = true;
      state.playing = false;
      camera.position.set(position[0], position[1], position[2]);
      camera.lookAt(target[0], target[1], target[2]);
      if (typeof fov === 'number' && Number.isFinite(fov)) {
        camera.fov = Math.max(12, Math.min(120, fov));
        camera.updateProjectionMatrix();
      }
      safeRender();
      emitHud(lastFrame);
    },
    injectFluidImpulse: (impulse) => {
      neuralFluid.step(state.time, 1 / 60, {
        mirrorFlood: lastFrame?.world.mirrorFlood ?? 0.5,
        eclipseMix: lastFrame?.world.eclipseMix ?? 0,
        screamIntensity: 0.4,
        bloodOriginX: impulse.x,
        bloodOriginZ: impulse.z,
        bloodRadius: Math.max(0.2, impulse.radiusM ?? 0.45),
        impulses: [
          {
            worldX: impulse.x,
            worldZ: impulse.z,
            strength: impulse.strength ?? 1.0,
            radius: impulse.radiusM ?? 0.45,
            bloodSwirl: 0.65,
          },
        ],
      });
      safeRender();
    },
    configureNedo: (resetAtTime) => {
      if (typeof resetAtTime === 'number') {
        controller.seek(resetAtTime);
      }
      const diag = nedoCloth.getDiagnostics();
      return {
        backend: diag.backend,
        activeBodies: diag.activeBodies,
        totalSimVertices: diag.totalSimVertices,
        pattiPinned: diag.pattiPinned,
      };
    },
    captureCanvasPng: () => {
      safeRender();
      const canvas = renderer.domElement;
      return {
        dataUrl: canvas.toDataURL('image/png'),
        width: canvas.width,
        height: canvas.height,
        timeSec: Number(state.time.toFixed(2)),
      };
    },
    captureContactSheet: (timestamps, columns = 3) => {
      const safeTs = timestamps.length > 0 ? timestamps : [4, 22, 55.2, 128, 160];
      const cols = Math.max(1, Math.min(4, Math.floor(columns)));
      const rows = Math.ceil(safeTs.length / cols);
      const tileW = 480;
      const tileH = 270;
      const sheet = document.createElement('canvas');
      sheet.width = cols * tileW;
      sheet.height = rows * tileH;
      const ctx = sheet.getContext('2d');
      const prevTime = state.time;
      const prevPlaying = state.playing;
      state.playing = false;

      if (ctx) {
        ctx.fillStyle = '#050507';
        ctx.fillRect(0, 0, sheet.width, sheet.height);
        for (let i = 0; i < safeTs.length; i++) {
          const ts = safeTs[i];
          controller.seek(ts);
          const col = i % cols;
          const row = Math.floor(i / cols);
          ctx.drawImage(renderer.domElement, col * tileW, row * tileH, tileW, tileH);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
          ctx.fillRect(col * tileW + 8, row * tileH + 8, 120, 22);
          ctx.fillStyle = '#f4f4f5';
          ctx.font = '12px monospace';
          ctx.fillText(`t = ${ts.toFixed(1)}s`, col * tileW + 14, row * tileH + 23);
        }
      }
      controller.seek(prevTime);
      state.playing = prevPlaying;
      return { dataUrl: sheet.toDataURL('image/png'), timestamps: safeTs };
    },
    getConsoleErrors: () => [...runtimeConsoleErrors],
    getPerfStats: () => ({
      rendererBackend: state.rendererBackend,
      drawCalls: renderer.info?.render?.calls ?? 0,
      triangles: renderer.info?.render?.triangles ?? 0,
      fpsEstimate: Number(smoothedFps.toFixed(1)),
      ntcLoaded: state.ntcLoaded,
      bakedGiLoaded: state.bakedGiLoaded,
      physicalSet: physicalSet.getStatus(),
    }),
    reloadBakedGi: async () => {
      if (!assets.bakedGi) return false;
      const ok = await assets.bakedGi.reload();
      if (ok) safeRender();
      return ok;
    },
    dispose: () => {
      state.disposed = true;
      studioBridge.dispose();
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      transformControls.detach();
      transformControls.dispose();
      scene.remove(transformGizmoHelper);
      splatSystem.dispose();
      stepInsideRig.dispose();
      delete (window as unknown as { __engine?: EngineDebugHandle }).__engine;
      ecsWorld.dispose();
      studioStage.dispose();
      audio.dispose();
      assets.bakedGi?.dispose();
      nedoCloth.dispose();
      neuralFluid.dispose();
      rc3d.dispose();
      characters.dispose();
      yukaSystem.dispose();
      joltWorld?.dispose();
      physicalSet.dispose();
      world.dispose();
      renderPipeline.dispose();
      renderer.dispose();
    },
  };

  const studioBridge = connectStudioBridge(controller);

  function buildSavableSceneDoc(): SceneDocument | null {
    if (!projectBundle) return null;
    const base = structuredClone(projectBundle.scene);
    // Sync live ECS edits onto declared scene entities without duplicating expanded prefab children
    for (let i = 0; i < base.entities.length; i++) {
      const live = ecsWorld.getEntity(base.entities[i].id);
      if (!live) continue;
      base.entities[i].enabled = live.enabled;
      if (live.components.transform) {
        base.entities[i].components.transform = structuredClone(live.components.transform);
      }
      if (base.entities[i].components.light && live.components.light) {
        base.entities[i].components.light = structuredClone(live.components.light);
      }
      if (base.entities[i].components.gradeVolume && live.components.gradeVolume) {
        base.entities[i].components.gradeVolume = structuredClone(live.components.gradeVolume);
      }
      if (base.entities[i].components.splat3d && live.components.splat3d) {
        base.entities[i].components.splat3d = structuredClone(live.components.splat3d);
      }
    }
    return base;
  }

  return controller;
}

function createNoopController(): FilmController {
  return {
    play: () => {},
    pause: () => {},
    togglePlay: () => {},
    seek: () => {},
    setSpeed: () => {},
    enterStepInside: () => {},
    returnToFilm: () => {},
    toggleFreeFly: () => {},
    toggleSurveillance: () => {},
    toggleNeuralPbr: () => {},
    cycleDebugMode: () => {},
    toggleLetterbox: () => {},
    toggleMute: () => {},
    startVideoExport: async () => {},
    setMode: () => {},
    setStudioLightPreset: () => {},
    focusStudioStation: () => {},
    resetStudioCamera: () => {},
    updateGymState: () => {},
    updateZooState: () => {},
    updateMuseumState: () => {},
    triggerGymJhatka: () => {},
    triggerGymClothShockwave: () => {},
    triggerGymPattiRip: () => {},
    resetGymPatti: () => {},
    spawnGymSandboxBox: () => {},
    triggerGymSandboxJump: () => {},
    resetGymSandboxRagdoll: () => {},
    randomizeGymNavGoal: () => {},
    triggerMuseumFluidDrop: () => {},
    clearMuseumFluid: () => {},
    setEditorOpen: () => {},
    selectEditorEntity: () => {},
    setTransformMode: () => {},
    toggleEntityVisible: () => {},
    patchEntityTransform: () => {},
    patchEntityLight: () => {},
    patchEntityGrade: () => {},
    patchEntitySplat: () => {},
    setSurfaceLookUniforms: () => {},
    updateTimelineShot: () => {},
    captureCameraToShot: () => {},
    getMotionBricks: () => [],
    upsertMotionBrick: () => [],
    deleteMotionBrick: () => [],
    getCharacterRigInspection: () => null,
    setCharacterSocketOffset: () => false,
    setArkitPreviewWeights: () => {},
    setArkitFaceTrack: () => {},
    applyCustomPbrMaterial: async () => ({ ok: false, meshesUpdated: 0 }),
    getEditorState: () => ({
      selectedEntityId: null,
      transformMode: 'translate',
      gizmoAttached: false,
      entities: [],
      prefabIds: [],
      shots: [...SHOTS],
      cameraTracks: [],
      motionBricks: [],
      splats: [],
      surfaceLook: { microDetail: 1, kaayiCoverage: 1, wearContrast: 1, giIntensity: 1, dofBlur: 0 },
      collidersDebug: false,
      physicalSet: {
        staticColliderCount: 0,
        characterHullCount: 0,
        activeCapsuleCount: 0,
        debugVisible: false,
        taraazooDeflections: 0,
        taraazooMaxPushCm: 0,
        taraazooLastHit: null,
        staticOverlaps: 0,
      },
    }),
    runLiveValidation: () => ({
      projectDir: '',
      projectId: 'unknown',
      rulesCatalogCount: 0,
      errorCount: 0,
      warningCount: 0,
      passed: true,
      checkedFiles: [],
      checkedAssets: 0,
      corridorFramesAudited: 0,
      diagnostics: [],
    }),
    saveProjectJson: async () => ({ ok: false, message: 'Noop controller', savedFiles: [] }),
    setCollidersDebug: () => {},
    setDebugView: () => {},
    setNeuralPbrEnabled: () => {},
    snapEntityToSurface: () => ({ snapped: false, y: 0 }),
    snapSelectedToSurface: () => ({ snapped: false, y: 0 }),
    getPhysicalSetStatus: () => ({
      staticColliderCount: 0,
      characterHullCount: 0,
      activeCapsuleCount: 0,
      debugVisible: false,
      taraazooDeflections: 0,
      taraazooMaxPushCm: 0,
      taraazooLastHit: null,
      staticOverlaps: 0,
    }),
    queryRaycast: () => null,
    queryGroundHeight: () => ({ hit: false, y: 0 }),
    queryEntityBounds: () => ({ found: false }),
    queryNavPath: (from, to) => [from, to],
    queryLineOfSight: () => true,
    querySphereOverlap: () => [],
    getJoltPhysicsStats: () => ({
      initialized: false,
      freeMemoryBytes: 0,
      totalMemoryBytes: 0,
      usedMemoryBytes: 0,
      numBodies: 0,
      activeRigidBodies: 0,
      constraintsCount: 0,
      charactersCount: 0,
      vehiclesCount: 0,
      ragdollsCount: 0,
      propConstraintsCount: 0,
      stepCount: 0,
    }),
    createSceneEntity: (spec) => ({ ok: false, entityId: spec.id }),
    deleteSceneEntity: () => ({ ok: false, deleted: false }),
    patchEntityComponent: (entityId, componentKey) => ({ ok: false, entityId, componentKey }),
    instantiateScenePrefab: (spec) => ({ ok: false, entityId: spec.entityId }),
    setCameraOverride: () => {},
    injectFluidImpulse: () => {},
    configureNedo: () => ({
      backend: 'webgl2-fallback',
      activeBodies: 0,
      totalSimVertices: 0,
      pattiPinned: true,
    }),
    captureCanvasPng: () => ({ dataUrl: '', width: 0, height: 0, timeSec: 0 }),
    captureContactSheet: (timestamps) => ({ dataUrl: '', timestamps }),
    getConsoleErrors: () => [],
    getPerfStats: () => ({
      rendererBackend: 'WebGL2',
      drawCalls: 0,
      triangles: 0,
      fpsEstimate: 0,
      ntcLoaded: false,
      bakedGiLoaded: false,
      physicalSet: {
        staticColliderCount: 0,
        characterHullCount: 0,
        activeCapsuleCount: 0,
        debugVisible: false,
        taraazooDeflections: 0,
        taraazooMaxPushCm: 0,
        taraazooLastHit: null,
        staticOverlaps: 0,
      },
    }),
    reloadBakedGi: async () => false,
    dispose: () => {},
  };
}
