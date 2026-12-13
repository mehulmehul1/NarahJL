import * as THREE from 'three/webgpu';
import { evaluateTimeline, HAMMER_STRIKES, type FilmFrameState } from './timeline';
import type { FilmUniforms } from './shaders';
import type { FilmWorld } from './world';
import type { FilmCharacters } from './characters';
import type { AudioLiveTelemetry, SpatialFilmAudio } from './audio';
import type { FluidImpulse, HandwiredNeuralFluid } from './neural/handwiredFluid';
import type { RadianceCascades3D } from './neural/radianceCascades3D';
import {
  HERO_SHROUD_IDS,
  type HeroShroudId,
  type NedoClothStepInput,
  type NedoClothSystem,
  type ShroudAnchorInput,
} from './neural/nedoCloth';

export interface SequencerVisualFlags {
  surveillance: boolean;
  stepInside: boolean;
  neuralMix: number;
  debugMode: 0 | 1 | 2;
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
    dt?: number,
  ) => FilmFrameState;
  getLatestAudioContext: () => AudioLiveTelemetry;
}

/**
 * Master deterministic sequencer connecting `timeline.ts` -> `shaders.ts`, `characters.ts`,
 * `world.ts`, `nedoCloth.ts`, `audio.ts` telemetry, `handwiredFluid.ts`, and optical camera choreography.
 */
export function createFilmSequencer(
  uniforms: FilmUniforms,
  world: FilmWorld,
  characters: FilmCharacters,
  neuralFluid: HandwiredNeuralFluid,
  rc3d: RadianceCascades3D,
  audio: SpatialFilmAudio,
  nedoCloth: NedoClothSystem,
  act1BakedActive = false,
): FilmSequencer {
  const _targetPos = new THREE.Vector3();
  const _targetLook = new THREE.Vector3();
  const _targetQuat = new THREE.Quaternion();
  const _lookMatrix = new THREE.Matrix4();
  const _up = new THREE.Vector3(0, 1, 0);
  const _rollQuat = new THREE.Quaternion();
  const _zAxis = new THREE.Vector3(0, 0, 1);
  const _crownWorldPos = new THREE.Vector3();
  const _jlHeadPos = new THREE.Vector3();

  const _shroudInputs = {} as Record<HeroShroudId, ShroudAnchorInput>;
  for (const id of HERO_SHROUD_IDS) {
    _shroudInputs[id] = {
      visible: false,
      leftShoulder: new THREE.Vector3(),
      rightShoulder: new THREE.Vector3(),
      spineTop: new THREE.Vector3(),
      hipsPos: new THREE.Vector3(),
      facingYaw: 0,
      speedBoost: 0,
    };
  }
  const _clothInput: NedoClothStepInput = {
    t: 0,
    dt: 1 / 60,
    jlWaistPos: new THREE.Vector3(),
    jlFacingYaw: 0,
    jlStandProgress: 0,
    jlDead: false,
    jlSaariWind: 0,
    jlHeadPos: new THREE.Vector3(),
    jlHeadQuat: new THREE.Quaternion(),
    jlTorsoA: new THREE.Vector3(),
    jlTorsoB: new THREE.Vector3(),
    jlLeftLegA: new THREE.Vector3(),
    jlLeftLegB: new THREE.Vector3(),
    jlRightLegA: new THREE.Vector3(),
    jlRightLegB: new THREE.Vector3(),
    weirdPullHandPos: new THREE.Vector3(),
    throneVisible: true,
    screamIntensity: 0,
    eclipseMix: 0,
    shrouds: _shroudInputs,
  };

  const _audioContext: AudioLiveTelemetry = {
    jlHeadPos: _jlHeadPos,
    hyperventilation: 0,
    floorContacts: [],
    clothVelocityEnergy: 0,
  };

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
    dt = 1 / 30,
  ): FilmFrameState => {
    const frame = evaluateTimeline(t);

    // Compute live strike impulse envelope & audio/vacuum telemetry for Pixel-Net optics
    let strikeImpulse = 0.0;
    let activeStrikeIntensity = 0.0;
    for (let i = 0; i < HAMMER_STRIKES.length; i++) {
      const s = HAMMER_STRIKES[i];
      const delta = frame.t - s.time;
      if (delta >= 0 && delta < 0.65) {
        const env = Math.exp(-delta * 6.5) * s.intensity;
        if (env > strikeImpulse) strikeImpulse = env;
        if (delta < 0.14) activeStrikeIntensity = Math.max(activeStrikeIntensity, s.intensity);
      }
    }
    const telemetry = audio.getTelemetry(frame);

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
    uniforms.uSphereAudioEnergy.value = telemetry.sphereEnergy;
    uniforms.uStrikeImpulse.value = strikeImpulse;
    uniforms.uVacuumSilence.value = telemetry.vacuumSilence;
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
    uniforms.uSurveillance.value = flags.surveillance ? 1.0 : 0.0;
    uniforms.uNeuralMix.value = flags.neuralMix;
    uniforms.uDebugMode.value = flags.debugMode;
    uniforms.uGiIntensity.value = flags.neuralMix;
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

    // 3. Update Characters FIRST so World, NeDO Cloth & Neural Fluid receive exact live bone positions!
    characters.update(
      frame.justiceLady,
      frame.cultists,
      frame.world.portalSilhouettesProgress,
      frame.t,
      flags.stepInside ? camera.position : null,
    );
    characters.getJusticeLadyCrownWorldPos(_crownWorldPos);
    world.update(
      frame.world,
      frame.t,
      camera,
      _crownWorldPos,
      flags.neuralMix,
      flags.debugMode,
    );

    // 4. Step real WebGPU `NeDO` Cloth Physics (4.85m Saari train, Black Patti rip, 4 Hero Cultist shrouds)
    characters.fillNedoClothInput(
      _clothInput,
      frame.justiceLady,
      frame.cultists,
      frame.world,
      world.throneGroup.visible,
      frame.t,
      dt,
    );
    nedoCloth.step(_clothInput);

    // 5. Gather live physical impulses & step the `handwired` Per-Pixel Neural Fluid GPU pass!
    const impulses: FluidImpulse[] = characters.getFloorContactImpulses(frame.t);

    // Periodic Act I ceiling drip splashing into left puddle at (-2.9, 1.5)
    if (frame.world.eclipseMix < 0.85 && frame.world.waterDropPhase > 0.86) {
      impulses.push({
        worldX: -2.9,
        worldZ: 1.5,
        strength: 0.42,
        radius: 0.36,
      });
    }

    // Hero hammer strikes radiate a floor shockwave from beneath Justice Lady
    if (activeStrikeIntensity > 0.01) {
      impulses.push({
        worldX: _crownWorldPos.x,
        worldZ: _crownWorldPos.z,
        strength: 0.52 * activeStrikeIntensity,
        radius: 1.15,
      });
    }

    // Fallen head blood emitter coordinates (tracks exact head bone once collapsed)
    const bloodX = frame.justiceLady.dead ? _crownWorldPos.x : frame.justiceLady.position.x;
    const bloodZ = frame.justiceLady.dead ? _crownWorldPos.z : frame.justiceLady.position.z;

    neuralFluid.step(frame.t, dt, {
      mirrorFlood: frame.world.mirrorFlood,
      eclipseMix: frame.world.eclipseMix,
      screamIntensity: frame.world.screamIntensity,
      bloodOriginX: bloodX,
      bloodOriginZ: bloodZ,
      bloodRadius: frame.world.bloodPoolRadius,
      impulses,
    });

    // 6. Run Real-Time 3D Voxel Radiance Cascades Multi-Bounce GI (L2 -> L1 -> L0)!
    rc3d.update(frame.t, {
      fluorescentK: frame.world.fluorescentK,
      eclipseMix: frame.world.eclipseMix,
      hallExpansion: frame.world.hallExpansion,
      orbPosX: frame.world.eclipsePosition.x,
      orbPosY: frame.world.eclipsePosition.y,
      orbPosZ: frame.world.eclipsePosition.z,
      orbGlow: frame.world.orbGlow,
      sphereVisible: world.invisibleSphere.visible,
      sphereAudioEnergy: telemetry.sphereEnergy,
      bloodCenterX: bloodX,
      bloodCenterZ: bloodZ,
      bloodRadius: frame.world.bloodPoolRadius,
      crimsonBleed: frame.grade.crimsonBleed,
      throneVisible: world.throneGroup.visible,
      act1BakedActive,
      actors: characters.getActiveActorOccluders(),
    });

    // 7. Snapshot live audio telemetry (bone head position, hyperventilation, footsteps, cloth velocity)
    characters.getJusticeLadyHeadWorldPos(_jlHeadPos);
    _audioContext.hyperventilation = characters.getHyperventilation();
    _audioContext.floorContacts = impulses;
    _audioContext.clothVelocityEnergy = nedoCloth.getClothVelocityEnergy();

    return frame;
  };

  return {
    evaluateFilmAt,
    getLatestAudioContext: () => _audioContext,
  };
}
