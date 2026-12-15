import * as THREE from 'three/webgpu';
import {
  Fn,
  uv,
  float,
  vec2,
  vec3,
  mix,
  clamp,
  smoothstep,
  uniform,
  normalize,
  normalWorld,
  positionWorld,
  cameraPosition,
  pow,
  abs,
  dot,
} from 'three/tsl';
import type { AssetManifest } from '../assets';
import type { FilmUniforms } from '../shaders';
import {
  FLUID_WORLD_DEPTH,
  FLUID_WORLD_WIDTH,
  FLUID_WORLD_X_MIN,
  FLUID_WORLD_Z_MIN,
  type FluidImpulse,
  type HandwiredNeuralFluid,
} from '../neural/handwiredFluid';
import {
  createHybridArchitectureMaterial,
  NEURAL_THRONE_MONOLITH,
  NEURAL_WALL_CONCRETE,
} from '../neural/neuralMaterials';
import { createLiveNeuralEclipseOrbMaterial } from '../neural/pixelNetOptics';
import {
  CONFUSED_CROWD_COUNT,
  evaluateConfusedCrowd,
} from '../neural/confusedCrowd';
import type { RadianceCascades3D } from '../neural/radianceCascades3D';
import {
  createStudioPedestal,
  createStudioPlaqueStand,
  STUDIO_PICK_LAYER,
  type StudioPlaqueHandle,
} from './studioEnvironment';
import { getStationsForSpace, type MuseumControlState } from './studioRegistry';

export interface MuseumSpaceHandle {
  group: THREE.Group;
  plaques: StudioPlaqueHandle[];
  fluidHitMesh: THREE.Mesh;
  injectFluidAtBasinUV: (u: number, v: number, blood: boolean) => void;
  clearFluidBasin: () => void;
  update: (dt: number, elapsed: number, state: MuseumControlState, uniforms: FilmUniforms) => void;
  dispose: () => void;
}

const _probeDummy = new THREE.Object3D();
const _probeCol = new THREE.Color();

export function createMuseumSpace(
  assets: AssetManifest,
  uniforms: FilmUniforms,
  neuralFluid: HandwiredNeuralFluid,
  rc3d: RadianceCascades3D,
  isSoftwareGl: boolean,
  maxAnisotropy: number,
): MuseumSpaceHandle {
  const group = new THREE.Group();
  group.name = 'NarahMuseumSpace';

  const plaques: StudioPlaqueHandle[] = [];
  for (const spec of getStationsForSpace('museum')) {
    const handle = createStudioPlaqueStand(spec, maxAnisotropy);
    plaques.push(handle);
    group.add(handle.group);
  }

  // =========================================================================
  // EXHIBIT M1 (x = -6.8, z = -0.8): 4-Bounce Lightmaps & 3D L1 SH Probe Lattice
  // =========================================================================
  const m1Group = new THREE.Group();
  m1Group.position.set(-6.8, 0, -0.8);
  group.add(m1Group);

  const m1Ped = createStudioPedestal(2.6, 0.28, 2.4, 0x615544);
  m1Group.add(m1Ped);

  // Brutalist cutaway architectural diorama (soffit slab + back concrete wall + sculpted pier)
  const dioramaWallMat = new THREE.MeshStandardMaterial({
    color: 0x4b4f56,
    roughness: 0.88,
    metalness: 0.06,
  });
  const backSlab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.35, 0.14), dioramaWallMat);
  backSlab.position.set(0, 1.45, -0.98);
  const soffitSlab = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 1.9), dioramaWallMat);
  soffitSlab.position.set(0, 2.62, -0.1);
  m1Group.add(backSlab, soffitSlab);

  if (assets.props.pillar) {
    const miniPillar = assets.props.pillar.clone(true);
    miniPillar.scale.setScalar(0.36);
    miniPillar.position.set(-0.78, 0.28, -0.35);
    m1Group.add(miniPillar);
  }

  // Channel A: Crooked warm-sodium fluorescent tube emitter
  const tubeMat = new THREE.MeshBasicMaterial({ color: 0xffe4bc });
  const tubeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.35, 10), tubeMat);
  tubeMesh.position.set(0.08, 2.42, -0.15);
  tubeMesh.rotation.set(0.08, 0.25, Math.PI / 2 - 0.18);
  m1Group.add(tubeMesh);

  const m1TubeLight = new THREE.PointLight(0xffddb0, 5.2, 6.5, 1.5);
  m1TubeLight.position.set(0.08, 2.32, -0.15);
  m1Group.add(m1TubeLight);

  // Channel B: High cold slate-cyan clerestory slit emitter
  const slitMat = new THREE.MeshBasicMaterial({ color: 0x8cc8f2 });
  const slitMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 1.1), slitMat);
  slitMesh.position.set(1.16, 2.15, -0.2);
  m1Group.add(slitMesh);

  const m1ClerestoryLight = new THREE.PointLight(0x7cb8e8, 3.6, 6.5, 1.5);
  m1ClerestoryLight.position.set(1.02, 2.12, -0.2);
  m1Group.add(m1ClerestoryLight);

  // Live 5x3x5 = 75 3D L1 SH Probe Lattice Visualizer
  const probeGeo = new THREE.SphereGeometry(0.048, 10, 8);
  const probeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const probeInst = new THREE.InstancedMesh(probeGeo, probeMat, 75);
  const probeCoords: [number, number, number][] = [];
  let pIdx = 0;
  for (let iz = 0; iz < 5; iz++) {
    for (let iy = 0; iy < 3; iy++) {
      for (let ix = 0; ix < 5; ix++) {
        const px = (ix - 2) * 0.44;
        const py = 0.62 + iy * 0.66;
        const pz = (iz - 2) * 0.36;
        probeCoords.push([px, py, pz]);
        _probeDummy.position.set(px, py, pz);
        _probeDummy.scale.setScalar(1.0);
        _probeDummy.updateMatrix();
        probeInst.setMatrixAt(pIdx++, _probeDummy.matrix);
      }
    }
  }
  probeInst.instanceMatrix.needsUpdate = true;
  m1Group.add(probeInst);

  // =========================================================================
  // EXHIBIT M2 (x = -3.4, z = -2.0): Live 3D Voxel Radiance Cascades GI Sandbox
  // =========================================================================
  const m2Group = new THREE.Group();
  m2Group.position.set(-3.4, 0, -2.0);
  group.add(m2Group);

  const m2Ped = createStudioPedestal(2.5, 0.28, 2.35, 0x6b2f35);
  m2Group.add(m2Ped);

  // Alcove walls & central sculpted test bust catching live upward colored bounce
  const alcoveMat = new THREE.MeshStandardMaterial({
    color: 0x555a62,
    roughness: 0.86,
    metalness: 0.06,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });
  const alcoveBack = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 0.14), alcoveMat);
  alcoveBack.position.set(0, 1.38, -0.92);
  const alcoveLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 1.8), alcoveMat);
  alcoveLeft.position.set(-1.12, 1.38, -0.05);
  const alcoveRight = alcoveLeft.clone();
  alcoveRight.position.x = 1.12;
  m2Group.add(alcoveBack, alcoveLeft, alcoveRight);

  // Central test sculpture (throne monolith / column) inside the RC-GI alcove
  const rcSpecimen = new THREE.Group();
  rcSpecimen.position.set(0, 0.30, -0.15);
  if (assets.props.throne) {
    const tClone = assets.props.throne.clone(true);
    tClone.scale.setScalar(0.55);
    tClone.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.material = alcoveMat;
    });
    rcSpecimen.add(tClone);
  } else {
    const bust = new THREE.Mesh(new THREE.TorusKnotGeometry(0.32, 0.11, 48, 12), alcoveMat);
    bust.position.y = 0.85;
    rcSpecimen.add(bust);
  }
  m2Group.add(rcSpecimen);

  // Dynamic Emitter A: Arterial Crimson Blood Pool Disc
  const bloodPoolMat = new THREE.MeshBasicMaterial({ color: 0xe2161c });
  const bloodPoolMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.90, 0.024, 32), bloodPoolMat);
  bloodPoolMesh.position.set(0, 0.295, 0.08);
  m2Group.add(bloodPoolMesh);

  const m2CrimsonLight = new THREE.PointLight(0xe61c22, 14.0, 5.2, 1.4);
  m2CrimsonLight.position.set(0, 0.56, 0.14);
  m2Group.add(m2CrimsonLight);

  // Dynamic Emitter B: Floating Moss-Green Eclipse Orb
  const mossOrbMat = new THREE.MeshBasicMaterial({ color: 0x8cc850 });
  const mossOrbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), mossOrbMat);
  mossOrbMesh.position.set(0.45, 1.88, 0.18);
  m2Group.add(mossOrbMesh);

  const m2MossLight = new THREE.PointLight(0x88cc48, 10.0, 5.4, 1.4);
  m2MossLight.position.copy(mossOrbMesh.position);
  m2Group.add(m2MossLight);

  // =========================================================================
  // EXHIBIT M3 (x = 0.0, z = -2.5): NTC 316.7 KB Compression & Live (W, b) Morph
  // =========================================================================
  const m3Group = new THREE.Group();
  m3Group.position.set(0.0, 0, -2.5);
  group.add(m3Group);

  const m3Ped = createStudioPedestal(2.55, 0.58, 1.75, 0x456072);
  m3Group.add(m3Ped);

  const ntcMorphUniform = uniform(0.35);
  const ntcChannelUniform = uniform(0.0); // 0=lit, 1=albedo, 2=normal, 3=roughness, 4=height

  // Reuse real NTC-backed materials on twin faceted & spherical specimens
  const m3Uniforms: FilmUniforms = {
    ...uniforms,
    uEclipseMix: ntcMorphUniform,
    uDebugMode: ntcChannelUniform,
  };
  const m3ConcreteMat = createHybridArchitectureMaterial(
    assets.pbr.wallConcrete,
    NEURAL_WALL_CONCRETE,
    neuralFluid,
    m3Uniforms,
    {
      tintHex: 0xc8ced8,
      uvScale: 0.65,
      bumpScale: 0.065,
      dissolveWithEclipse: true,
      ntcMat: assets.ntc?.materials.wallConcrete,
      rc3d,
      bakedGi: assets.bakedGi,
      bakedGiMode: 'probes',
    },
  );
  const m3ThroneMat = createHybridArchitectureMaterial(
    assets.pbr.throneStone,
    NEURAL_THRONE_MONOLITH,
    neuralFluid,
    m3Uniforms,
    {
      tintHex: 0xdad7cf,
      uvScale: 0.72,
      bumpScale: 0.065,
      dissolveWithEclipse: true,
      ntcMat: assets.ntc?.materials.throneStone,
      rc3d,
      bakedGi: assets.bakedGi,
      bakedGiMode: 'probes',
    },
  );

  const m3SphereGeo = new THREE.SphereGeometry(0.46, 36, 28);
  const m3BlockGeo = new THREE.BoxGeometry(0.78, 0.88, 0.78);
  const m3LeftSpecimen = new THREE.Mesh(m3SphereGeo, m3ConcreteMat);
  m3LeftSpecimen.position.set(-0.62, 1.14, 0);
  const m3RightSpecimen = new THREE.Mesh(m3BlockGeo, m3ThroneMat);
  m3RightSpecimen.position.set(0.62, 1.12, 0);
  m3Group.add(m3LeftSpecimen, m3RightSpecimen);

  // =========================================================================
  // EXHIBIT M4 (x = 3.4, z = -2.0): Interactive 128x128 Handwired Neural Fluid Basin
  // =========================================================================
  const m4Group = new THREE.Group();
  m4Group.position.set(3.4, 0, -2.0);
  group.add(m4Group);

  const m4Ped = createStudioPedestal(2.45, 0.76, 2.25, 0x3b6375);
  m4Group.add(m4Ped);

  // Elevated dark anodized glass-rimmed basin frame
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x20252c,
    roughness: 0.30,
    metalness: 0.84,
  });
  const wallT = 0.08;
  const basinW = 2.08;
  const basinD = 1.88;
  const rimN = new THREE.Mesh(new THREE.BoxGeometry(basinW + wallT * 2, 0.20, wallT), rimMat);
  rimN.position.set(0, 0.86, -basinD * 0.5);
  const rimS = rimN.clone();
  rimS.position.z = basinD * 0.5;
  const rimW = new THREE.Mesh(new THREE.BoxGeometry(wallT, 0.20, basinD), rimMat);
  rimW.position.set(-basinW * 0.5, 0.86, 0);
  const rimE = rimW.clone();
  rimE.position.x = basinW * 0.5;
  m4Group.add(rimN, rimS, rimW, rimE);

  // Live TSL fluid visualization surface directly sampling `neuralFluid.textureNode`!
  const fluidSurfMat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.09,
    metalness: 0.28,
  });
  const fluidFloodU = uniform(0.62);
  const fluidColorFn = Fn(() => {
    const fUv = uv().clamp(vec2(0.01), vec2(0.99));
    const st = neuralFluid.textureNode.sample(fUv);
    const h = st.x;
    const blood = clamp(st.z, 0.0, 1.0);
    const wet = clamp(st.w.mul(0.65).add(fluidFloodU.mul(0.55)), 0.0, 1.0);

    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const fres = pow(float(1.0).sub(clamp(abs(dot(normalize(normalWorld), viewDir)), 0.0, 1.0)), 2.6);

    const baseWater = mix(vec3(0.018, 0.028, 0.042), vec3(0.036, 0.062, 0.088), wet);
    const rippleCrest = vec3(0.54, 0.78, 0.94).mul(smoothstep(0.012, 0.22, abs(h)).mul(1.15));
    const bloodTint = vec3(0.46, 0.014, 0.022).mul(smoothstep(0.02, 0.36, blood));
    return mix(baseWater.add(rippleCrest), bloodTint.add(rippleCrest.mul(0.32)), smoothstep(0.03, 0.48, blood))
      .add(vec3(0.14, 0.22, 0.28).mul(fres.mul(0.42)));
  });
  fluidSurfMat.colorNode = fluidColorFn();
  fluidSurfMat.emissiveNode = Fn(() => {
    const st = neuralFluid.textureNode.sample(uv().clamp(vec2(0.01), vec2(0.99)));
    const crest = smoothstep(0.014, 0.20, abs(st.x));
    const blood = smoothstep(0.03, 0.45, st.z);
    return vec3(0.10, 0.22, 0.34).mul(crest).add(vec3(0.36, 0.012, 0.018).mul(blood));
  })();

  const fluidPlaneGeo = new THREE.PlaneGeometry(basinW, basinD, 1, 1);
  const fluidSurfMesh = new THREE.Mesh(fluidPlaneGeo, fluidSurfMat);
  fluidSurfMesh.rotation.x = -Math.PI / 2;
  fluidSurfMesh.position.set(0, 0.91, 0);
  m4Group.add(fluidSurfMesh);

  // Layer-1 interactive water click proxy directly over the fluid tank
  const fluidHitMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(basinW, basinD),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  fluidHitMesh.rotation.x = -Math.PI / 2;
  fluidHitMesh.position.set(0, 0.92, 0);
  fluidHitMesh.layers.set(STUDIO_PICK_LAYER);
  fluidHitMesh.userData.fluidBasin = true;
  m4Group.add(fluidHitMesh);

  const pendingImpulses: FluidImpulse[] = [];
  let basinBloodOriginX = 0.0;
  let basinBloodOriginZ = -4.0;
  let basinBloodRadius = 1.6;
  let basinSimTime = 12.0;

  // =========================================================================
  // EXHIBIT M5 (x = 6.8, z = -0.8): 16-Step Volumetric Eclipse & 120-Param Crowd
  // =========================================================================
  const m5Group = new THREE.Group();
  m5Group.position.set(6.8, 0, -0.8);
  group.add(m5Group);

  const m5Ped = createStudioPedestal(2.6, 0.62, 2.6, 0x56693d);
  m5Group.add(m5Ped);

  // Tabletop circular Confused Crowd Arena (diameter 2.3m)
  const arenaRing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.14, 1.18, 0.05, 36),
    new THREE.MeshStandardMaterial({ color: 0x191d21, roughness: 0.78, metalness: 0.14 }),
  );
  arenaRing.position.set(0, 0.645, 0);
  m5Group.add(arenaRing);

  // 10 Miniature Sculpted Cultist Tokens driven live by `evaluateConfusedCrowd` (120-param MLP!)
  const tokenGeo = new THREE.CapsuleGeometry(0.038, 0.14, 6, 10);
  const headGeo = new THREE.SphereGeometry(0.032, 8, 8);
  const tokenBodyMat = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, roughness: 0.65, metalness: 0.12 });
  const tokenGazeMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 });
  const crowdTokens: THREE.Group[] = [];
  for (let i = 0; i < CONFUSED_CROWD_COUNT; i++) {
    const tok = new THREE.Group();
    const body = new THREE.Mesh(tokenGeo, tokenBodyMat);
    body.position.y = 0.11;
    const head = new THREE.Mesh(headGeo, tokenBodyMat);
    head.position.y = 0.22;
    // Tiny directional gaze cone showing which target each agent is looking at
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.065), tokenGazeMat);
    nose.position.set(0, 0.22, 0.045);
    tok.add(body, head, nose);
    m5Group.add(tok);
    crowdTokens.push(tok);
  }

  // Orbiting lime attractor marker representing the Step-Inside player cursor
  const attractorBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.065),
    new THREE.MeshBasicMaterial({ color: 0xa3e635 }),
  );
  attractorBeacon.position.set(0, 0.85, 0.65);
  m5Group.add(attractorBeacon);

  // Floating 1.55m real 16-Step Volumetric Raymarched Cosmic Eclipse Orb above the arena!
  const eclipseUniforms: FilmUniforms = {
    ...uniforms,
    uEclipseMix: uniform(1.0),
    uOrbGlow: uniform(1.0),
  };
  const eclipseMat = createLiveNeuralEclipseOrbMaterial(eclipseUniforms, isSoftwareGl);
  const eclipseSphereGeo = new THREE.SphereGeometry(0.76, 36, 28);
  const eclipseMesh = new THREE.Mesh(eclipseSphereGeo, eclipseMat);
  eclipseMesh.position.set(0, 2.28, -0.15);
  m5Group.add(eclipseMesh);

  const injectFluidAtBasinUV = (u: number, v: number, blood: boolean) => {
    const wx = FLUID_WORLD_X_MIN + THREE.MathUtils.clamp(u, 0.05, 0.95) * FLUID_WORLD_WIDTH;
    const wz = FLUID_WORLD_Z_MIN + THREE.MathUtils.clamp(v, 0.05, 0.95) * FLUID_WORLD_DEPTH;
    pendingImpulses.push({
      worldX: wx,
      worldZ: wz,
      strength: blood ? 0.58 : 0.48,
      radius: blood ? 2.4 : 1.85,
      bloodSwirl: blood ? 1.0 : 0.0,
    });
    if (blood) {
      basinBloodOriginX = wx;
      basinBloodOriginZ = wz;
      basinBloodRadius = 4.2;
    }
  };

  const clearFluidBasin = () => {
    basinBloodRadius = 0.0;
    pendingImpulses.length = 0;
    // Jump time backwards to trigger deterministic scrub reset inside handwiredFluid
    basinSimTime = 0.0;
    neuralFluid.step(0.0, 1 / 60, {
      mirrorFlood: 0.4,
      eclipseMix: 0.0,
      screamIntensity: 0.0,
      bloodOriginX: 0,
      bloodOriginZ: 0,
      bloodRadius: 0.0,
      impulses: [],
    });
  };

  const update = (dt: number, elapsed: number, state: MuseumControlState, u: FilmUniforms) => {
    // M1: Update dual-emitter diorama + live 75-probe L1 SH lattice colors
    m1TubeLight.intensity = 5.4 * state.tubeGiGain;
    tubeMat.color.setRGB(
      0.18 + 0.82 * state.tubeGiGain,
      0.16 + 0.72 * state.tubeGiGain,
      0.14 + 0.58 * state.tubeGiGain,
    );
    m1ClerestoryLight.intensity = 3.8 * state.clerestoryGiGain;
    slitMat.color.setRGB(
      0.10 + 0.45 * state.clerestoryGiGain,
      0.16 + 0.65 * state.clerestoryGiGain,
      0.22 + 0.78 * state.clerestoryGiGain,
    );
    probeInst.visible = state.showShProbes;
    if (state.showShProbes) {
      for (let i = 0; i < probeCoords.length; i++) {
        const [px, py, pz] = probeCoords[i];
        const dTube = Math.hypot(px - 0.08, py - 2.32, pz + 0.15);
        const dSlit = Math.hypot(px - 1.02, py - 2.12, pz + 0.2);
        const wTube = (1.0 / (1.0 + dTube * dTube * 1.15)) * state.tubeGiGain;
        const wSlit = (1.0 / (1.0 + dSlit * dSlit * 1.2)) * state.clerestoryGiGain;
        const r = THREE.MathUtils.clamp(0.10 + wTube * 1.15 + wSlit * 0.22, 0.04, 1.0);
        const g = THREE.MathUtils.clamp(0.10 + wTube * 0.88 + wSlit * 0.62, 0.04, 1.0);
        const b = THREE.MathUtils.clamp(0.11 + wTube * 0.58 + wSlit * 1.05, 0.04, 1.0);
        _probeCol.setRGB(r, g, b);
        probeInst.setColorAt(i, _probeCol);
      }
      if (probeInst.instanceColor) probeInst.instanceColor.needsUpdate = true;
    }

    // M2: Update 3D RC-GI Dynamic Sandbox Emitters & bounce wrap
    const showCrimson = state.rcEmitterMode === 'crimson' || state.rcEmitterMode === 'dual';
    const showMoss = state.rcEmitterMode === 'moss' || state.rcEmitterMode === 'dual';
    bloodPoolMesh.visible = showCrimson;
    mossOrbMesh.visible = showMoss;
    mossOrbMesh.position.x = Math.sin(elapsed * 0.9) * 0.52;
    m2MossLight.position.copy(mossOrbMesh.position);
    m2CrimsonLight.intensity = showCrimson ? 16.0 * (0.4 + state.rcBounceGain * 1.6) : 0.0;
    m2MossLight.intensity = showMoss ? 12.0 * (0.4 + state.rcBounceGain * 1.6) : 0.0;
    if (state.rcRawOnly) {
      alcoveMat.color.setHex(0x141618);
      alcoveMat.emissive.setRGB(
        showCrimson ? 0.52 * state.rcBounceGain : 0.04,
        showMoss ? 0.44 * state.rcBounceGain : 0.03,
        showMoss ? 0.14 * state.rcBounceGain : 0.03,
      );
      alcoveMat.emissiveIntensity = 1.1;
    } else {
      alcoveMat.color.setHex(0x868c94);
      alcoveMat.emissive.setRGB(
        showCrimson ? 0.24 * state.rcBounceGain : 0.0,
        showMoss ? 0.18 * state.rcBounceGain : 0.0,
        0.0,
      );
      alcoveMat.emissiveIntensity = 0.65;
    }

    // M3: Update NTC (W, b) live weight morph & channel inspector
    ntcMorphUniform.value = state.ntcMorph;
    ntcChannelUniform.value =
      state.ntcChannel === 'normal' || state.ntcChannel === 'height'
        ? 2.0
        : state.ntcChannel === 'albedo' || state.ntcChannel === 'roughness'
          ? 1.0
          : 0.0;
    m3LeftSpecimen.rotation.y = elapsed * 0.35;
    m3RightSpecimen.rotation.y = -elapsed * 0.25;

    // M4: Step live 128x128 Handwired Neural Fluid simulation
    fluidFloodU.value = state.fluidFlood;
    basinSimTime += dt;
    // Gentle periodic raindrop if user hasn't splashed recently so the tank stays alive
    const stepImpulses: FluidImpulse[] = pendingImpulses.splice(0, 8);
    if (stepImpulses.length === 0 && Math.floor((elapsed - dt) * 0.65) !== Math.floor(elapsed * 0.65)) {
      stepImpulses.push({
        worldX: Math.sin(elapsed * 1.7) * 7.5,
        worldZ: -4.0 + Math.cos(elapsed * 1.3) * 9.5,
        strength: 0.34,
        radius: 1.9,
        bloodSwirl: 0.0,
      });
    }
    neuralFluid.step(basinSimTime, dt, {
      mirrorFlood: state.fluidFlood,
      eclipseMix: 0.0,
      screamIntensity: 0.0,
      bloodOriginX: basinBloodOriginX,
      bloodOriginZ: basinBloodOriginZ,
      bloodRadius: basinBloodRadius,
      impulses: stepImpulses,
    });
    basinBloodRadius = Math.max(0.0, basinBloodRadius - dt * 0.15);

    // M5: Update 16-step Volumetric Eclipse + 120-Param Confused Crowd Arena
    eclipseUniforms.uOrbGlow.value = state.eclipseDensity;
    eclipseUniforms.uTime.value = u.uTime.value;
    eclipseMesh.rotation.y = elapsed * 0.18;

    const attrAng = state.crowdAttractOrbit ? elapsed * 0.72 : 0.4;
    const attrWorldX = Math.cos(attrAng) * 5.2;
    const attrWorldZ = Math.sin(attrAng) * 5.2;
    attractorBeacon.position.set(
      (attrWorldX / 7.2) * 0.96,
      0.86 + Math.sin(elapsed * 2.4) * 0.04,
      (attrWorldZ / 7.2) * 0.96,
    );

    const crowdT = 165.0 + (elapsed % 13.5);
    const agents = evaluateConfusedCrowd(
      crowdT,
      { x: 0, z: 0 },
      { x: 0, z: -4.2 },
      { x: 2.2, z: -2.0 },
      { x: attrWorldX, z: attrWorldZ },
    );
    for (let i = 0; i < Math.min(agents.length, crowdTokens.length); i++) {
      const a = agents[i];
      const tok = crowdTokens[i];
      // Map corridor coordinates cleanly onto the 1.05m radius tabletop arena
      const ax = THREE.MathUtils.clamp((a.x / 7.5) * 0.96, -0.98, 0.98);
      const az = THREE.MathUtils.clamp(((a.z + 5.0) / 14.0) * 0.96, -0.98, 0.98);
      tok.position.set(ax, 0.67, az);
      tok.rotation.y = a.headingYaw + a.headYaw * 0.5;
      tok.scale.setScalar(a.scale);
    }
  };

  const dispose = () => {
    probeGeo.dispose();
    m3SphereGeo.dispose();
    m3BlockGeo.dispose();
    fluidPlaneGeo.dispose();
    tokenGeo.dispose();
    headGeo.dispose();
    eclipseSphereGeo.dispose();
  };

  return {
    group,
    plaques,
    fluidHitMesh,
    injectFluidAtBasinUV,
    clearFluidBasin,
    update,
    dispose,
  };
}
