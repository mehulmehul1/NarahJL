import * as THREE from 'three/webgpu';
import { evaluateTimeline, type FilmFrameState } from './timeline';
import type { FilmUniforms } from './shaders';
import type { FilmWorld } from './world';
import type { FilmCharacters } from './characters';

export interface SequencerVisualFlags {
  whiteLiminal: boolean;
  surveillance: boolean;
  stepInside: boolean;
}

export interface FilmSequencer {
  evaluateFilmAt: (
    t: number,
    camera: THREE.PerspectiveCamera,
    flags: SequencerVisualFlags,
    returnBlend?: {
      active: boolean;
      progress: number;
      fromPos: THREE.Vector3;
      fromQuat: THREE.Quaternion;
      fromFov: number;
    },
  ) => FilmFrameState;
}

/**
 * Master deterministic sequencer connecting `timeline.ts` -> `shaders.ts`, `characters.ts`,
 * `world.ts`, and optical camera choreography (including dynamic Bokeh `uFocusDistance`
 * and live crown coordinates for oxidized iron-rust spark bursts).
 */
export function createFilmSequencer(
  uniforms: FilmUniforms,
  world: FilmWorld,
  characters: FilmCharacters,
): FilmSequencer {
  const _targetPos = new THREE.Vector3();
  const _targetLook = new THREE.Vector3();
  const _targetQuat = new THREE.Quaternion();
  const _lookMatrix = new THREE.Matrix4();
  const _up = new THREE.Vector3(0, 1, 0);
  const _rollQuat = new THREE.Quaternion();
  const _zAxis = new THREE.Vector3(0, 0, 1);
  const _crownWorldPos = new THREE.Vector3();

  const evaluateFilmAt = (
    t: number,
    camera: THREE.PerspectiveCamera,
    flags: SequencerVisualFlags,
    returnBlend?: {
      active: boolean;
      progress: number;
      fromPos: THREE.Vector3;
      fromQuat: THREE.Quaternion;
      fromFov: number;
    },
  ): FilmFrameState => {
    const frame = evaluateTimeline(t);

    // 1. Update TSL Shader Uniforms
    uniforms.uTime.value = frame.t;
    uniforms.uFluorescentK.value = frame.world.fluorescentK;
    uniforms.uOrbGlow.value = frame.world.orbGlow;
    uniforms.uOrbPos.value.set(
      frame.world.eclipsePosition.x,
      frame.world.eclipsePosition.y,
      frame.world.eclipsePosition.z,
    );
    uniforms.uEclipseMix.value = frame.world.eclipseMix;
    uniforms.uMirrorFlood.value = frame.world.mirrorFlood;
    uniforms.uScreamIntensity.value = frame.world.screamIntensity;
    uniforms.uRippleEnergy.value = frame.world.rippleEnergy;
    uniforms.uBloodCenter.value.set(
      frame.justiceLady.position.x,
      0.0,
      frame.justiceLady.position.z,
    );
    uniforms.uBloodRadius.value = frame.world.bloodPoolRadius;
    uniforms.uDropPhase.value = frame.world.waterDropPhase;

    uniforms.uMonochrome.value = frame.grade.monochrome;
    uniforms.uMossSplit.value = frame.grade.mossSplit;
    uniforms.uCrimsonBleed.value = frame.grade.crimsonBleed;
    uniforms.uWhiteLiminal.value = flags.whiteLiminal ? 1.0 : 0.0;
    uniforms.uSurveillance.value = flags.surveillance ? 1.0 : 0.0;
    uniforms.uExposure.value = frame.grade.exposure;
    uniforms.uVignette.value = frame.grade.vignette;
    uniforms.uChromaticAberration.value = frame.grade.chromaticAberration;
    uniforms.uDofBlur.value = flags.stepInside ? 0.0 : frame.camera.dofBlur;
    uniforms.uFocusDistance.value = frame.camera.focusDistance;
    uniforms.uCutToBlack.value = flags.stepInside ? 0.0 : frame.grade.cutToBlack;

    // 2. Update Directed Camera (unless exploring in Step-Inside mode)
    if (!flags.stepInside) {
      _targetPos.set(frame.camera.position.x, frame.camera.position.y, frame.camera.position.z);
      _targetLook.set(frame.camera.target.x, frame.camera.target.y, frame.camera.target.z);
      _lookMatrix.lookAt(_targetPos, _targetLook, _up);
      _targetQuat.setFromRotationMatrix(_lookMatrix);
      if (Math.abs(frame.camera.roll) > 0.0001) {
        _rollQuat.setFromAxisAngle(_zAxis, frame.camera.roll);
        _targetQuat.multiply(_rollQuat);
      }

      if (returnBlend && returnBlend.active) {
        const u = returnBlend.progress;
        const ease = u * u * (3 - 2 * u);
        camera.position.lerpVectors(returnBlend.fromPos, _targetPos, ease);
        camera.quaternion.slerpQuaternions(returnBlend.fromQuat, _targetQuat, ease);
        camera.fov = THREE.MathUtils.lerp(returnBlend.fromFov, frame.camera.fov, ease);
      } else {
        camera.position.copy(_targetPos);
        camera.quaternion.copy(_targetQuat);
        camera.fov = frame.camera.fov;
      }
      camera.updateProjectionMatrix();
    }

    // 3. Update Characters FIRST so World spawns impact rust/sparks at exact live JL crown coordinates!
    characters.update(
      frame.justiceLady,
      frame.cultists,
      frame.world.portalSilhouettesProgress,
      frame.t,
    );
    characters.getJusticeLadyCrownWorldPos(_crownWorldPos);
    world.update(frame.world, frame.t, camera, flags.whiteLiminal, _crownWorldPos);

    return frame;
  };

  return { evaluateFilmAt };
}
