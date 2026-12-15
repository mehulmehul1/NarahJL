import * as THREE from 'three/webgpu';
import { loadAllAssets, type AssetManifest } from './assets';
import { createFilmUniforms, createCinemaPostPipeline } from './shaders';
import { createFilmWorld, type FilmWorld } from './world';
import { createFilmCharacters } from './characters';
import { createFilmSequencer, type FilmSequencer } from './sequencer';
import { SpatialFilmAudio } from './audio';
import { FILM_DURATION, type FilmFrameState } from './timeline';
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
  triggerMuseumFluidDrop: (blood: boolean) => void;
  clearMuseumFluid: () => void;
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
  options?: { initialTime?: number; autostart?: boolean; initialMode?: AppMode },
): Promise<FilmController> {
  const isSoftwareGl = detectSoftwareGl();
  const initialMode: AppMode = options?.initialMode ?? 'film';

  const state = {
    loaded: false,
    loadProgress: 0,
    loadLabel: 'Indexing JLassets manifest...',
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
      loaded: state.loaded,
      loadProgress: state.loadProgress,
      loadLabel: state.loadLabel,
      rendererBackend: state.rendererBackend,
      mode: state.mode,
      time: state.time,
      playing: state.playing,
      speed: state.speed,
      shotId: frame?.shot.id ?? 1,
      shotCode: frame?.shot.code ?? '01',
      shotTitle: frame?.shot.title ?? 'The Liminal Chamber',
      act: frame?.shot.act ?? 1,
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

  const MIN_RENDER_DIM = 64;
  const getContainerSize = () => ({
    w: Math.floor(container.clientWidth || window.innerWidth || 0),
    h: Math.floor(container.clientHeight || window.innerHeight || 0),
  });

  const initialMeasured = getContainerSize();
  let lastWidth = Math.max(MIN_RENDER_DIM, initialMeasured.w || 1280);
  let lastHeight = Math.max(MIN_RENDER_DIM, initialMeasured.h || 720);
  let canRender = initialMeasured.w >= MIN_RENDER_DIM && initialMeasured.h >= MIN_RENDER_DIM;

  // Initialize Three.js WebGPURenderer (automatic WebGL2 fallback when software or WebGPU unavailable)
  const renderer = new THREE.WebGPURenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    forceWebGL: isSoftwareGl,
  });
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.max(1, Math.min(window.devicePixelRatio || 1, 2)));
  renderer.setSize(lastWidth, lastHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  if (!isSoftwareGl) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  await renderer.init();
  if (state.disposed) {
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
  let hdrHeadroom = 1.0;
  try {
    const hdrCapableDisplay =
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

  // Load full JLassets manifest
  const assets: AssetManifest = await loadAllAssets(
    (progress, label) => {
      state.loadProgress = progress;
      state.loadLabel = label;
      emitHud();
    },
    isSoftwareGl ? 1 : 8,
  );

  if (state.disposed) {
    assets.bakedGi?.dispose();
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

  // Build shaders, compiled handwired neural fluid, 3D Voxel Radiance Cascades GI, world, characters, audio, and sequencer
  const uniforms = createFilmUniforms();
  uniforms.uHdrHeadroom.value = hdrHeadroom;
  const neuralFluid = createHandwiredNeuralFluid(renderer, isSoftwareGl);
  neuralFluidRef = neuralFluid;
  const rc3d = createRadianceCascades3D(renderer, isSoftwareGl);
  const world: FilmWorld = createFilmWorld(
    scene,
    renderer,
    assets,
    uniforms,
    neuralFluid,
    rc3d,
    isSoftwareGl,
  );
  const characters = createFilmCharacters(scene, assets, uniforms, rc3d, isSoftwareGl);
  const nedoCloth = await createNedoClothSystem(
    scene,
    renderer,
    characters.clothMaterials,
    isSoftwareGl,
  );
  if (state.disposed) {
    assets.bakedGi?.dispose();
    nedoCloth.dispose();
    neuralFluid.dispose();
    rc3d.dispose();
    world.dispose();
    renderer.dispose();
    return createNoopController();
  }
  const audio = new SpatialFilmAudio();
  const sequencer: FilmSequencer = createFilmSequencer(
    uniforms,
    world,
    characters,
    neuralFluid,
    rc3d,
    audio,
    nedoCloth,
    Boolean(assets.bakedGi),
  );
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

  // Step-Inside camera control state (WASD + Mouse PointerLock + [V] Free-Fly Drone + [C] Return Glide)
  const keys = new Set<string>();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const moveForward = new THREE.Vector3();
  const moveRight = new THREE.Vector3();
  const returnBlend = {
    active: false,
    progress: 0,
    fromPos: new THREE.Vector3(),
    fromQuat: new THREE.Quaternion(),
    fromFov: 52,
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!state.stepInside) return;
    if (document.pointerLockElement !== renderer.domElement && e.buttons !== 1) return;
    euler.setFromQuaternion(camera.quaternion, 'YXZ');
    euler.y -= e.movementX * 0.0024;
    euler.x = THREE.MathUtils.clamp(euler.x - e.movementY * 0.0024, -Math.PI * 0.47, Math.PI * 0.47);
    camera.quaternion.setFromEuler(euler);
  };

  const onCanvasClick = () => {
    audio.unlock();
    if (state.stepInside && document.pointerLockElement !== renderer.domElement) {
      renderer.domElement.requestPointerLock?.();
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    audio.unlock();
    keys.add(e.code);
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
  };

  const syncRendererSize = () => {
    if (state.disposed) return false;
    const { w, h } = getContainerSize();
    if (w < MIN_RENDER_DIM || h < MIN_RENDER_DIM) {
      // Never shrink WebGPU swapchain or Bloom mip targets to 0x0 while iframe/window is collapsed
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
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  renderer.domElement.addEventListener('click', onCanvasClick);
  syncRendererSize();

  let lastEclipseMix = 0;

  const updateStepInsideMovement = (dt: number) => {
    if (!state.stepInside) return;
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.8 : 3.2) * dt;
    camera.getWorldDirection(moveForward);
    if (!state.freeFly) moveForward.y = 0;
    if (moveForward.lengthSq() > 1e-6) moveForward.normalize();

    moveRight.crossVectors(moveForward, camera.up).normalize();

    if (keys.has('KeyW') || keys.has('ArrowUp')) camera.position.addScaledVector(moveForward, speed);
    if (keys.has('KeyS') || keys.has('ArrowDown')) camera.position.addScaledVector(moveForward, -speed);
    if (keys.has('KeyD') || keys.has('ArrowRight')) camera.position.addScaledVector(moveRight, speed);
    if (keys.has('KeyA') || keys.has('ArrowLeft')) camera.position.addScaledVector(moveRight, -speed);

    if (state.freeFly) {
      if (keys.has('KeyQ')) camera.position.y += speed;
      if (keys.has('KeyZ')) camera.position.y = Math.max(0.25, camera.position.y - speed);
    } else {
      // Grounded eye-level walking (1.68m) clamped inside brutalist bunker when chamber is solid
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.68, 8.0, dt);
      if (lastEclipseMix < 0.78) {
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -4.85, 4.85);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -33.0, 32.0);
      }
    }
  };

  // Software-WebGL GPU fence pacing (`afterDraw`) so headless Chromium never freezes!
  let frameId = 0;
  let lastWallTime = performance.now();
  let lastHudEmit = 0;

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
  if (state.mode !== 'film') {
    studioStage.update(1 / 60);
  }
  emitHud(firstFrame);

  const tick = () => {
    if (state.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0.001, (now - lastWallTime) / 1000));
    lastWallTime = now;

    if (!state.exporting) {
      if (state.mode === 'film') {
        if (state.playing) {
          state.time += dt * state.speed;
          if (state.time >= FILM_DURATION) {
            state.time = FILM_DURATION;
            state.playing = false;
          }
        }

        if (state.stepInside) {
          updateStepInsideMovement(dt);
        } else if (returnBlend.active) {
          returnBlend.progress += dt * 1.45;
          if (returnBlend.progress >= 1.0) {
            returnBlend.active = false;
            returnBlend.progress = 1.0;
          }
        }

        const targetNeuralMix = state.neuralPbrEnabled ? 1.0 : 0.0;
        if (state.playing) {
          state.neuralMix = THREE.MathUtils.damp(state.neuralMix, targetNeuralMix, 10.0, dt);
          if (Math.abs(state.neuralMix - targetNeuralMix) < 0.002) {
            state.neuralMix = targetNeuralMix;
          }
        } else {
          state.neuralMix = targetNeuralMix;
        }

        const frame = sequencer.evaluateFilmAt(
          state.time,
          camera,
          {
            surveillance: state.surveillance,
            stepInside: state.stepInside,
            neuralMix: state.neuralMix,
            debugMode: state.debugMode,
          },
          returnBlend,
          dt,
        );
        lastEclipseMix = frame.world.eclipseMix;

        safeRender();
        audio.update(frame, camera, state.playing, sequencer.getLatestAudioContext());

        // Throttle React HUD updates to <= 10Hz
        if (now - lastHudEmit > 100) {
          lastHudEmit = now;
          emitHud(frame);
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

  // Deterministic Fixed-Timestep 30fps WebM Exporter (captures a clean stutter-free segment / master)
  const startVideoExport = async () => {
    if (state.exporting) return;
    state.exporting = true;
    state.exportProgress = 0;
    const wasPlaying = state.playing;
    state.playing = false;
    emitHud();

    try {
      const canvas = renderer.domElement;
      const stream = canvas.captureStream ? canvas.captureStream(30) : null;
      if (!stream || typeof MediaRecorder === 'undefined') {
        // Fallback: export current crisp frame as PNG download
        const frame = sequencer.evaluateFilmAt(state.time, camera, {
          surveillance: state.surveillance,
          stepInside: state.stepInside,
          neuralMix: state.neuralMix,
          debugMode: state.debugMode,
        });
        safeRender();
        const url = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = `narah-lore-1-shot-${frame.shot.code}.png`;
        a.click();
        return;
      }

      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<void>((resolve) => {
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: mime });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `narah-lore-1-justice-lady-30fps.webm`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 5000);
          resolve();
        };
      });

      recorder.start();
      // Deterministically step at dt = 1/30s from current time for a 10-second master clip (or full film from 0)
      const startT = state.time >= FILM_DURATION - 1 ? 0 : state.time;
      const clipSeconds = Math.min(12.0, FILM_DURATION - startT);
      const totalFrames = Math.max(30, Math.floor(clipSeconds * 30));

      for (let f = 0; f < totalFrames; f++) {
        if (state.disposed) break;
        const sampleT = startT + f / 30;
        state.time = sampleT;
        const frame = sequencer.evaluateFilmAt(
          sampleT,
          camera,
          {
            surveillance: state.surveillance,
            stepInside: false,
            neuralMix: state.neuralPbrEnabled ? 1.0 : 0.0,
            debugMode: 0,
          },
          undefined,
          1 / 30,
        );
        safeRender();
        state.exportProgress = (f + 1) / totalFrames;
        if (f % 5 === 0) emitHud(frame);
        await new Promise((r) => setTimeout(r, 16));
      }

      recorder.stop();
      await donePromise;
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
      if (state.time >= FILM_DURATION - 0.05) state.time = 0;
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
        if (state.time >= FILM_DURATION - 0.05) state.time = 0;
        state.playing = true;
      }
      emitHud();
    },
    seek: (t: number) => {
      state.time = Math.max(0, Math.min(FILM_DURATION, t));
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        surveillance: state.surveillance,
        stepInside: state.stepInside,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      safeRender();
      emitHud(frame);
    },
    setSpeed: (s) => {
      state.speed = s;
      emitHud();
    },
    enterStepInside: () => {
      audio.unlock();
      state.stepInside = true;
      returnBlend.active = false;
      if (!state.freeFly) {
        camera.position.y = 1.68;
      }
      // Level the horizon pitch cleanly if stepping inside from an overhead crane shot
      euler.setFromQuaternion(camera.quaternion, 'YXZ');
      euler.x = THREE.MathUtils.clamp(euler.x, -0.25, 0.25);
      euler.z = 0;
      camera.quaternion.setFromEuler(euler);
      camera.fov = 56;
      camera.updateProjectionMatrix();
      emitHud();
    },
    returnToFilm: () => {
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      returnBlend.active = true;
      returnBlend.progress = 0;
      returnBlend.fromPos.copy(camera.position);
      returnBlend.fromQuat.copy(camera.quaternion);
      returnBlend.fromFov = camera.fov;
      state.stepInside = false;
      emitHud();
    },
    toggleFreeFly: () => {
      state.freeFly = !state.freeFly;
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
      safeRender();
      emitHud(frame);
    },
    toggleNeuralPbr: () => {
      state.neuralPbrEnabled = !state.neuralPbrEnabled;
      // Instant crisp A/B snap when paused; smooth transition during live playback
      if (!state.playing) {
        state.neuralMix = state.neuralPbrEnabled ? 1.0 : 0.0;
        const frame = sequencer.evaluateFilmAt(state.time, camera, {
          surveillance: state.surveillance,
          stepInside: state.stepInside,
          neuralMix: state.neuralMix,
          debugMode: state.debugMode,
        });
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
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      state.mode = nextMode;
      if (nextMode !== 'film') {
        state.playing = false;
        state.stepInside = false;
        audio.setMuted(true);
        studioStage.setActiveSpace(nextMode);
        studioStage.setEnabled(true);
        studioStage.update(1 / 60);
      } else {
        studioStage.setEnabled(false);
        audio.setMuted(state.muted);
        sequencer.evaluateFilmAt(state.time, camera, {
          surveillance: state.surveillance,
          stepInside: state.stepInside,
          neuralMix: state.neuralMix,
          debugMode: state.debugMode,
        });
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
      safeRender();
      emitHud();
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
    dispose: () => {
      state.disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('click', onCanvasClick);
      studioStage.dispose();
      audio.dispose();
      assets.bakedGi?.dispose();
      nedoCloth.dispose();
      neuralFluid.dispose();
      rc3d.dispose();
      world.dispose();
      renderPipeline.dispose();
      renderer.dispose();
    },
  };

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
    triggerMuseumFluidDrop: () => {},
    clearMuseumFluid: () => {},
    dispose: () => {},
  };
}
