import * as THREE from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { AssetManifest } from '../assets';
import { createFilmUniforms, type FilmUniforms } from '../shaders';
import type { HandwiredNeuralFluid } from '../neural/handwiredFluid';
import type { RadianceCascades3D } from '../neural/radianceCascades3D';
import {
  createCalibratedStudioEnvironment,
  STUDIO_PICK_LAYER,
  type StudioPlaqueHandle,
} from './studioEnvironment';
import { createGymSpace } from './gymSpace';
import { createZooSpace } from './zooSpace';
import { createMuseumSpace } from './museumSpace';
import {
  createInitialStudioHudState,
  getStationById,
  getStationsForSpace,
  STUDIO_OVERVIEW_CAMERAS,
  type GymControlState,
  type MuseumControlState,
  type StudioHudState,
  type StudioLightPreset,
  type StudioSpace,
  type ZooControlState,
} from './studioRegistry';

export interface StudioStageController {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  getHudState: () => StudioHudState;
  setActiveSpace: (space: StudioSpace) => void;
  setEnabled: (enabled: boolean) => void;
  setLightPreset: (preset: StudioLightPreset) => void;
  focusStation: (stationId: string) => void;
  resetOverview: () => void;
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
  resize: (width: number, height: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();

export function createStudioStage(
  renderer: THREE.WebGPURenderer,
  assets: AssetManifest,
  neuralFluid: HandwiredNeuralFluid,
  rc3d: RadianceCascades3D,
  isSoftwareGl: boolean,
  isWebGpuCloth: boolean,
  onStateChange: () => void,
): StudioStageController {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 180);
  const initCam = STUDIO_OVERVIEW_CAMERAS.gym;
  camera.position.set(initCam.pos[0], initCam.pos[1], initCam.pos[2]);

  const uniforms: FilmUniforms = createFilmUniforms();
  uniforms.uNeuralMix.value = 1.0;

  const maxAniso = isSoftwareGl ? 2 : Math.min(8, renderer.getMaxAnisotropy?.() ?? 4);
  const env = createCalibratedStudioEnvironment(scene, renderer, isSoftwareGl);

  const gym = createGymSpace(assets, uniforms, rc3d, isSoftwareGl, maxAniso);
  const zoo = createZooSpace(assets, uniforms, neuralFluid, rc3d, isSoftwareGl, maxAniso);
  const museum = createMuseumSpace(assets, uniforms, neuralFluid, rc3d, isSoftwareGl, maxAniso);

  scene.add(gym.group, zoo.group, museum.group);
  gym.group.visible = true;
  zoo.group.visible = false;
  museum.group.visible = false;

  const allPlaques: StudioPlaqueHandle[] = [...gym.plaques, ...zoo.plaques, ...museum.plaques];
  const plaqueById = new Map<string, StudioPlaqueHandle>();
  for (const p of allPlaques) plaqueById.set(p.stationId, p);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.08;
  controls.minDistance = 1.3;
  controls.maxDistance = 26.0;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.target.set(initCam.target[0], initCam.target[1], initCam.target[2]);
  controls.enabled = false;

  const hudState: StudioHudState = createInitialStudioHudState();
  hudState.clothBackend = isWebGpuCloth ? 'WebGPU NeDO' : 'Calibrated WebGL2';
  env.applyLightingPreset(hudState.lightPreset, uniforms);

  let activeSpace: StudioSpace = 'gym';
  let enabled = false;
  let elapsed = 0;

  // Smooth exponential camera focus glide (cancels immediately when user interacts!)
  let glideActive = false;
  controls.addEventListener('start', () => {
    glideActive = false;
  });

  const keys = new Set<string>();
  let lastHoverMs = 0;
  let pointerDownX = 0;
  let pointerDownY = 0;

  const syncPlaqueHighlights = () => {
    for (const p of allPlaques) {
      p.setActive(p.stationId === hudState.activeStationId);
      p.setHovered(p.stationId === hudState.hoveredStationId);
    }
  };
  syncPlaqueHighlights();

  const getActivePickTargets = (): THREE.Object3D[] => {
    if (activeSpace === 'gym') return gym.plaques.map((p) => p.hitMesh);
    if (activeSpace === 'zoo') return zoo.plaques.map((p) => p.hitMesh);
    return [...museum.plaques.map((p) => p.hitMesh), museum.fluidHitMesh];
  };

  const updatePointerNdc = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    _pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!enabled) return;
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!enabled) return;
    const now = performance.now();
    if (now - lastHoverMs < 48) return;
    lastHoverMs = now;

    updatePointerNdc(e);
    _raycaster.layers.set(STUDIO_PICK_LAYER);
    _raycaster.setFromCamera(_pointerNdc, camera);
    const hits = _raycaster.intersectObjects(getActivePickTargets(), false);

    let nextHover: string | null = null;
    let overFluid = false;
    if (hits.length > 0) {
      const hitObj = hits[0].object;
      if (hitObj.userData.stationId) {
        nextHover = String(hitObj.userData.stationId);
      } else if (hitObj.userData.fluidBasin) {
        overFluid = true;
      }
    }

    renderer.domElement.style.cursor = nextHover || overFluid ? 'pointer' : 'grab';
    if (nextHover !== hudState.hoveredStationId) {
      hudState.hoveredStationId = nextHover;
      syncPlaqueHighlights();
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!enabled) return;
    // Distinguish crisp clicks from orbit drags
    if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 7) return;

    updatePointerNdc(e);
    _raycaster.layers.set(STUDIO_PICK_LAYER);
    _raycaster.setFromCamera(_pointerNdc, camera);
    const hits = _raycaster.intersectObjects(getActivePickTargets(), false);
    if (hits.length === 0) return;

    const hit = hits[0];
    if (hit.object.userData.fluidBasin && hit.uv) {
      museum.injectFluidAtBasinUV(hit.uv.x, hit.uv.y, e.shiftKey);
      focusStation('M4');
      return;
    }
    if (hit.object.userData.stationId) {
      focusStation(String(hit.object.userData.stationId));
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!enabled) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    keys.add(e.code);
    if (e.code === 'KeyR') resetOverview();
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const focusStation = (stationId: string) => {
    const spec = getStationById(stationId);
    if (!spec) return;
    hudState.activeStationId = spec.id;
    syncPlaqueHighlights();
    _camGoalPos.set(spec.cameraPos[0], spec.cameraPos[1], spec.cameraPos[2]);
    _camGoalTarget.set(spec.cameraTarget[0], spec.cameraTarget[1], spec.cameraTarget[2]);
    if (isSoftwareGl) {
      camera.position.copy(_camGoalPos);
      controls.target.copy(_camGoalTarget);
      controls.update();
      glideActive = false;
    } else {
      glideActive = true;
    }
    onStateChange();
  };

  const resetOverview = () => {
    const ov = STUDIO_OVERVIEW_CAMERAS[activeSpace];
    _camGoalPos.set(ov.pos[0], ov.pos[1], ov.pos[2]);
    _camGoalTarget.set(ov.target[0], ov.target[1], ov.target[2]);
    if (isSoftwareGl) {
      camera.position.copy(_camGoalPos);
      controls.target.copy(_camGoalTarget);
      controls.update();
      glideActive = false;
    } else {
      glideActive = true;
    }
  };

  const setActiveSpace = (space: StudioSpace) => {
    activeSpace = space;
    gym.group.visible = space === 'gym';
    zoo.group.visible = space === 'zoo';
    museum.group.visible = space === 'museum';

    const stations = getStationsForSpace(space);
    if (stations.length > 0) {
      hudState.activeStationId = stations[0].id;
    }
    hudState.hoveredStationId = null;
    syncPlaqueHighlights();

    // Snap cleanly to the new space's establishing overview framing
    const ov = STUDIO_OVERVIEW_CAMERAS[space];
    camera.position.set(ov.pos[0], ov.pos[1], ov.pos[2]);
    controls.target.set(ov.target[0], ov.target[1], ov.target[2]);
    controls.update();
    glideActive = false;
    env.applyLightingPreset(hudState.lightPreset, uniforms);
    onStateChange();
  };

  const setEnabled = (next: boolean) => {
    enabled = next;
    controls.enabled = next;
    if (!next) {
      keys.clear();
      renderer.domElement.style.cursor = 'default';
    }
  };

  const setLightPreset = (preset: StudioLightPreset) => {
    hudState.lightPreset = preset;
    env.applyLightingPreset(preset, uniforms);
    onStateChange();
  };

  const update = (dt: number) => {
    if (!enabled) return;
    elapsed += dt;
    uniforms.uTime.value = elapsed;

    // Optional WASD camera translation inside studio spaces
    if (keys.size > 0) {
      const moveSpeed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 7.5 : 3.8) * dt;
      camera.getWorldDirection(_fwd);
      _fwd.y = 0;
      if (_fwd.lengthSq() > 1e-6) _fwd.normalize();
      _right.crossVectors(_fwd, camera.up).normalize();

      let moved = false;
      if (keys.has('KeyW') || keys.has('ArrowUp')) {
        camera.position.addScaledVector(_fwd, moveSpeed);
        controls.target.addScaledVector(_fwd, moveSpeed);
        moved = true;
      }
      if (keys.has('KeyS') || keys.has('ArrowDown')) {
        camera.position.addScaledVector(_fwd, -moveSpeed);
        controls.target.addScaledVector(_fwd, -moveSpeed);
        moved = true;
      }
      if (keys.has('KeyD') || keys.has('ArrowRight')) {
        camera.position.addScaledVector(_right, moveSpeed);
        controls.target.addScaledVector(_right, moveSpeed);
        moved = true;
      }
      if (keys.has('KeyA') || keys.has('ArrowLeft')) {
        camera.position.addScaledVector(_right, -moveSpeed);
        controls.target.addScaledVector(_right, -moveSpeed);
        moved = true;
      }
      if (moved) glideActive = false;
    }

    // Smooth exponential camera focus glide
    if (glideActive) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 6.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 6.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 6.5, dt);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 6.5, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 6.5, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 6.5, dt);
      if (
        camera.position.distanceTo(_camGoalPos) < 0.025 &&
        controls.target.distanceTo(_camGoalTarget) < 0.025
      ) {
        glideActive = false;
      }
    }

    controls.update();

    if (activeSpace === 'gym') {
      const clipInfo = gym.update(dt, elapsed, hudState.gym, camera);
      hudState.gym.clipTime = clipInfo.clipTime;
      hudState.gym.clipDuration = clipInfo.clipDuration;
      hudState.gym.sandboxStats = clipInfo.sandboxStats;
    } else if (activeSpace === 'zoo') {
      zoo.update(dt, elapsed, hudState.zoo, uniforms);
    } else {
      museum.update(dt, elapsed, hudState.museum, uniforms);
    }
  };

  const resize = (width: number, height: number) => {
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  };

  const dispose = () => {
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointermove', onPointerMove);
    renderer.domElement.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    controls.dispose();
    gym.dispose();
    zoo.dispose();
    museum.dispose();
    env.dispose();
  };

  return {
    scene,
    camera,
    getHudState: () => ({
      ...hudState,
      gym: { ...hudState.gym },
      zoo: { ...hudState.zoo },
      museum: { ...hudState.museum },
    }),
    setActiveSpace,
    setEnabled,
    setLightPreset,
    focusStation,
    resetOverview,
    updateGymState: (patch) => {
      Object.assign(hudState.gym, patch);
      onStateChange();
    },
    updateZooState: (patch) => {
      Object.assign(hudState.zoo, patch);
      if (patch.eclipseMorph !== undefined && patch.eclipseMorph <= 0.005) {
        env.applyLightingPreset(hudState.lightPreset, uniforms);
      }
      onStateChange();
    },
    updateMuseumState: (patch) => {
      Object.assign(hudState.museum, patch);
      onStateChange();
    },
    triggerGymJhatka: () => {
      gym.triggerJhatka();
    },
    triggerGymClothShockwave: () => {
      gym.triggerClothShockwave();
    },
    triggerGymPattiRip: () => {
      hudState.gym.pattiRipped = true;
      gym.triggerPattiRip();
      onStateChange();
    },
    resetGymPatti: () => {
      hudState.gym.pattiRipped = false;
      gym.resetPatti();
      onStateChange();
    },
    spawnGymSandboxBox: () => {
      gym.spawnSandboxBox();
      onStateChange();
    },
    triggerGymSandboxJump: () => {
      gym.triggerSandboxJump();
    },
    resetGymSandboxRagdoll: () => {
      gym.resetSandboxRagdoll();
      onStateChange();
    },
    randomizeGymNavGoal: () => {
      gym.randomizeSandboxNavGoal();
      onStateChange();
    },
    triggerMuseumFluidDrop: (blood) => {
      museum.injectFluidAtBasinUV(
        0.35 + Math.random() * 0.30,
        0.35 + Math.random() * 0.30,
        blood,
      );
    },
    clearMuseumFluid: () => {
      museum.clearFluidBasin();
    },
    resize,
    update,
    dispose,
  };
}
