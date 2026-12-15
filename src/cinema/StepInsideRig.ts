import * as THREE from 'three/webgpu';
import type { CorridorBounds } from '../engine/schema/scene.schema';

export interface ReturnBlendState {
  active: boolean;
  progress: number;
  fromPos: THREE.Vector3;
  fromQuat: THREE.Quaternion;
  fromFov: number;
}

export interface StepInsideRig {
  readonly returnBlend: ReturnBlendState;
  readonly isActive: () => boolean;
  readonly isFreeFly: () => boolean;
  enter: (camera: THREE.PerspectiveCamera) => void;
  returnToFilm: (camera: THREE.PerspectiveCamera) => void;
  toggleFreeFly: () => boolean;
  forceExit: () => void;
  update: (camera: THREE.PerspectiveCamera, dt: number, eclipseMix: number) => void;
  handleCanvasClick: () => void;
  dispose: () => void;
}

const DEFAULT_CORRIDOR: CorridorBounds = {
  minY: 0.25,
  lowerMaxY: 5.2,
  atriumMaxY: 14.4,
  atriumHalfX: 4.25,
  lowerHalfX: 5.05,
  minZ: -33.5,
  maxZ: 34.0,
};

/**
 * Reusable [E] Walk / [V] Free-Fly / [C] Return-to-Film exploration camera rig
 * honoring declarative `corridorBounds` from `*.scene.json`.
 */
export function createStepInsideRig(
  domElement: HTMLCanvasElement,
  corridorBounds?: CorridorBounds,
  onUserInteraction?: () => void,
): StepInsideRig {
  const bounds = corridorBounds ?? DEFAULT_CORRIDOR;
  const keys = new Set<string>();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const moveForward = new THREE.Vector3();
  const moveRight = new THREE.Vector3();

  let active = false;
  let freeFly = false;
  let boundCamera: THREE.PerspectiveCamera | null = null;

  const returnBlend: ReturnBlendState = {
    active: false,
    progress: 0,
    fromPos: new THREE.Vector3(),
    fromQuat: new THREE.Quaternion(),
    fromFov: 52,
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!active || !boundCamera) return;
    if (document.pointerLockElement !== domElement && e.buttons !== 1) return;
    euler.setFromQuaternion(boundCamera.quaternion, 'YXZ');
    euler.y -= e.movementX * 0.0024;
    euler.x = THREE.MathUtils.clamp(euler.x - e.movementY * 0.0024, -Math.PI * 0.47, Math.PI * 0.47);
    boundCamera.quaternion.setFromEuler(euler);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    onUserInteraction?.();
    keys.add(e.code);
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);

  const handleCanvasClick = () => {
    onUserInteraction?.();
    if (active && document.pointerLockElement !== domElement) {
      domElement.requestPointerLock?.();
    }
  };
  domElement.addEventListener('click', handleCanvasClick);

  return {
    returnBlend,
    isActive: () => active,
    isFreeFly: () => freeFly,
    enter: (camera) => {
      boundCamera = camera;
      onUserInteraction?.();
      active = true;
      returnBlend.active = false;
      if (!freeFly) {
        camera.position.y = 1.68;
      }
      euler.setFromQuaternion(camera.quaternion, 'YXZ');
      euler.x = THREE.MathUtils.clamp(euler.x, -0.25, 0.25);
      euler.z = 0;
      camera.quaternion.setFromEuler(euler);
      camera.fov = 56;
      camera.updateProjectionMatrix();
    },
    returnToFilm: (camera) => {
      if (document.pointerLockElement === domElement) {
        document.exitPointerLock?.();
      }
      returnBlend.active = true;
      returnBlend.progress = 0;
      returnBlend.fromPos.copy(camera.position);
      returnBlend.fromQuat.copy(camera.quaternion);
      returnBlend.fromFov = camera.fov;
      active = false;
    },
    toggleFreeFly: () => {
      freeFly = !freeFly;
      return freeFly;
    },
    forceExit: () => {
      if (document.pointerLockElement === domElement) {
        document.exitPointerLock?.();
      }
      active = false;
      returnBlend.active = false;
    },
    update: (camera, dt, eclipseMix) => {
      boundCamera = camera;
      if (active) {
        const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.8 : 3.2) * dt;
        camera.getWorldDirection(moveForward);
        if (!freeFly) moveForward.y = 0;
        if (moveForward.lengthSq() > 1e-6) moveForward.normalize();

        moveRight.crossVectors(moveForward, camera.up).normalize();

        if (keys.has('KeyW') || keys.has('ArrowUp')) camera.position.addScaledVector(moveForward, speed);
        if (keys.has('KeyS') || keys.has('ArrowDown')) camera.position.addScaledVector(moveForward, -speed);
        if (keys.has('KeyD') || keys.has('ArrowRight')) camera.position.addScaledVector(moveRight, speed);
        if (keys.has('KeyA') || keys.has('ArrowLeft')) camera.position.addScaledVector(moveRight, -speed);

        if (freeFly) {
          if (keys.has('KeyQ')) camera.position.y += speed;
          if (keys.has('KeyZ')) camera.position.y = Math.max(bounds.minY, camera.position.y - speed);
        } else {
          camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.68, 8.0, dt);
          if (eclipseMix < 0.78) {
            const safeX = Math.max(1.0, bounds.lowerHalfX - 0.2);
            camera.position.x = THREE.MathUtils.clamp(camera.position.x, -safeX, safeX);
            camera.position.z = THREE.MathUtils.clamp(camera.position.z, bounds.minZ + 0.5, bounds.maxZ - 2.0);
          }
        }
      } else if (returnBlend.active) {
        returnBlend.progress += dt * 1.45;
        if (returnBlend.progress >= 1.0) {
          returnBlend.active = false;
          returnBlend.progress = 1.0;
        }
      }
    },
    handleCanvasClick,
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      domElement.removeEventListener('click', handleCanvasClick);
    },
  };
}
