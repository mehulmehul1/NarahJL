import * as THREE from 'three/webgpu';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import type { AssetManifest, FilmAnimKey } from '../assets';
import type { FilmUniforms } from '../shaders';
import {
  bakeBindPoseRestAttributes,
  evaluateRetargetedClipOntoBones,
  extractSkeletonBindMap,
  retargetMixamoClipToAnny,
  type RetargetedClipResult,
} from '../retarget';
import {
  evalStyleMotionMlp,
  type MotionResidual,
} from '../neural/neuralMotion';
import {
  buildBlackPattiClothGeometry,
  buildSaariTrainClothGeometry,
  computeCalibratedClothWindForce,
  computePattiRipImpulse,
  PATTI_CLOTH_SEG_U,
  PATTI_CLOTH_SEG_V,
  SAARI_SEG_X,
  SAARI_SEG_Z,
} from '../neural/nedoCloth';
import {
  createHybridSkinnedCharcoalMaterial,
  createNeuralBlackPattiMaterial,
  createNeuralForgedIronMaterial,
} from '../neural/neuralMaterials';
import type { RadianceCascades3D } from '../neural/radianceCascades3D';
import {
  createStudioPedestal,
  createStudioPlaqueStand,
  type StudioPlaqueHandle,
} from './studioEnvironment';
import {
  getStationsForSpace,
  NARAH_METRICS,
  type GymActorId,
  type GymControlState,
} from './studioRegistry';
import { JoltWorld } from '../gameplay/physics/JoltWorld';
import { YukaSystem } from '../gameplay/ai/YukaSystem';
import { VirtualMeshSystem } from '../engine/render/VirtualMeshSystem';
import { CrowdBricksSystem } from '../engine/crowds/CrowdBricksSystem';
import { EventBus } from '../engine/ecs/EventBus';

interface PreparedGymActor {
  id: GymActorId;
  root: THREE.Object3D;
  bones: Record<string, THREE.Object3D>;
  restQuats: Map<string, THREE.Quaternion>;
  restPositions: Map<string, THREE.Vector3>;
  clips: Partial<Record<FilmAnimKey, RetargetedClipResult>>;
  skeletonHelper: THREE.SkeletonHelper;
}

export interface GymSpaceHandle {
  group: THREE.Group;
  plaques: StudioPlaqueHandle[];
  triggerJhatka: () => void;
  triggerClothShockwave: () => void;
  triggerPattiRip: () => void;
  resetPatti: () => void;
  spawnSandboxBox: () => void;
  triggerSandboxJump: () => void;
  resetSandboxRagdoll: () => void;
  randomizeSandboxNavGoal: () => void;
  update: (
    dt: number,
    elapsed: number,
    state: GymControlState,
    camera?: THREE.Camera,
  ) => { clipTime: number; clipDuration: number; sandboxStats: string };
  dispose: () => void;
}

const _tmpEuler = new THREE.Euler();
const _tmpQuat = new THREE.Quaternion();
const _motionOut: MotionResidual = {
  spinePitch: 0,
  spineTwist: 0,
  spineRoll: 0,
  headTilt: 0,
  headTurn: 0,
  shoulderAsym: 0,
  armSway: 0,
  hipDrop: 0,
};

function normalizeAndCollectBones(root: THREE.Object3D): {
  bones: Record<string, THREE.Object3D>;
  restQuats: Map<string, THREE.Quaternion>;
  restPositions: Map<string, THREE.Vector3>;
} {
  const bones: Record<string, THREE.Object3D> = {};
  const restQuats = new Map<string, THREE.Quaternion>();
  const restPositions = new Map<string, THREE.Vector3>();

  root.traverse((obj) => {
    if (!obj.name) return;
    if (/^mixamorig\d*[:_]?/i.test(obj.name) || /^m_/.test(obj.name)) {
      const clean = obj.name.replace(/^mixamorig\d*[:_]?/i, '').replace(/^m_/, '');
      obj.name = `m_${clean}`;
      bones[clean] = obj;
      bones[obj.name] = obj;
      restQuats.set(obj.name, obj.quaternion.clone());
      restPositions.set(obj.name, obj.position.clone());
    } else if ((obj as THREE.Bone).isBone) {
      bones[obj.name] = obj;
      restQuats.set(obj.name, obj.quaternion.clone());
      restPositions.set(obj.name, obj.position.clone());
    }
  });
  return { bones, restQuats, restPositions };
}

function prepareActorFromTemplate(
  id: GymActorId,
  template: THREE.Group | null,
  assets: AssetManifest,
  skinMat: THREE.Material,
  isSoftwareGl: boolean,
): PreparedGymActor {
  let root: THREE.Object3D;
  if (template) {
    root = cloneSkeleton(template);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.setScalar(1);
    bakeBindPoseRestAttributes(root);
    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.material = skinMat;
        m.castShadow = !isSoftwareGl;
        m.receiveShadow = !isSoftwareGl;
        m.frustumCulled = false;
      }
    });
  } else {
    // Graceful articulated mannequin fallback if GLB unavailable
    const fallback = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.72, 6, 12), skinMat);
    torso.position.y = 1.05;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), skinMat);
    head.position.y = 1.60;
    fallback.add(torso, head);
    root = fallback;
  }

  const { bones, restQuats, restPositions } = normalizeAndCollectBones(root);
  const targetBind = extractSkeletonBindMap(root);

  const clips: Partial<Record<FilmAnimKey, RetargetedClipResult>> = {};
  const animKeys: FilmAnimKey[] = [
    'seated_idle',
    'stand_up',
    'death_collapse',
    'crawl',
    'creepy_walk',
    'sprint',
    'hammer_smash',
  ];
  for (const key of animKeys) {
    const src = assets.animSources[key];
    if (src && src.fbxRoot && targetBind.orderedBones.length > 0) {
      clips[key] = retargetMixamoClipToAnny(src.fbxRoot, src.clip, targetBind, `gym_${id}_${key}`);
    }
  }

  const skeletonHelper = new THREE.SkeletonHelper(root);
  skeletonHelper.visible = false;

  return { id, root, bones, restQuats, restPositions, clips, skeletonHelper };
}

export function createGymSpace(
  assets: AssetManifest,
  uniforms: FilmUniforms,
  rc3d: RadianceCascades3D,
  isSoftwareGl: boolean,
  maxAnisotropy: number,
): GymSpaceHandle {
  const group = new THREE.Group();
  group.name = 'NarahGymSpace';

  const plaques: StudioPlaqueHandle[] = [];
  for (const spec of getStationsForSpace('gym')) {
    const handle = createStudioPlaqueStand(spec, maxAnisotropy);
    plaques.push(handle);
    group.add(handle.group);
  }

  const ntcCharcoal = assets.ntc?.materials.charcoal;
  const jlSkinMat = createHybridSkinnedCharcoalMaterial(assets.charcoal, uniforms, {
    tintHex: 0x62666e,
    rimStrength: 0.42,
    ntcMat: ntcCharcoal,
    rc3d,
    bakedGi: assets.bakedGi,
  });
  const cultSkinMat = createHybridSkinnedCharcoalMaterial(assets.charcoal, uniforms, {
    tintHex: 0x454952,
    rimStrength: 0.38,
    ntcMat: ntcCharcoal,
    rc3d,
    bakedGi: assets.bakedGi,
  });
  const ironMat = createNeuralForgedIronMaterial({
    baseHex: 0x524a44,
    rustTintHex: 0x42281c,
    metalness: 0.86,
    uniforms,
    rc3d,
    bakedGi: assets.bakedGi,
  });

  // =========================================================================
  // STATION G1 (x = -5.6, z = -0.4): Mixamo -> ANNY Mocap & Neural Style Rig
  // =========================================================================
  const g1Group = new THREE.Group();
  g1Group.position.set(-5.6, 0, -0.4);
  group.add(g1Group);

  const g1Plinth = createStudioPedestal(2.5, 0.14, 2.5, 0x4d5c3a);
  g1Group.add(g1Plinth);

  // Calibrated 1.70m height ruler arch directly behind the mocap actor
  const rulerBarMat = new THREE.MeshStandardMaterial({
    color: 0xa3e635,
    roughness: 0.45,
    metalness: 0.2,
    emissive: new THREE.Color(0x4a6b14),
    emissiveIntensity: 0.45,
  });
  const heightPostL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 2.0, 0.028), rulerBarMat);
  heightPostL.position.set(-1.12, 1.14, -1.05);
  const heightPostR = heightPostL.clone();
  heightPostR.position.x = 1.12;
  const bar170 = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.022, 0.022), rulerBarMat);
  bar170.position.set(0, 0.14 + NARAH_METRICS.actorHeightM, -1.05);
  g1Group.add(heightPostL, heightPostR, bar170);

  const actorStage = new THREE.Group();
  actorStage.position.set(0, 0.14, 0);
  g1Group.add(actorStage);

  const actors: Record<GymActorId, PreparedGymActor> = {
    justiceLady: prepareActorFromTemplate(
      'justiceLady',
      assets.characters.justiceLady,
      assets,
      jlSkinMat,
      isSoftwareGl,
    ),
    cultistGaunt: prepareActorFromTemplate(
      'cultistGaunt',
      assets.characters.cultistGaunt,
      assets,
      cultSkinMat,
      isSoftwareGl,
    ),
    cultistSprinter: prepareActorFromTemplate(
      'cultistSprinter',
      assets.characters.cultistSprinter,
      assets,
      cultSkinMat,
      isSoftwareGl,
    ),
    cultistWeird: prepareActorFromTemplate(
      'cultistWeird',
      assets.characters.cultistWeird,
      assets,
      cultSkinMat,
      isSoftwareGl,
    ),
  };

  for (const actor of Object.values(actors)) {
    actor.root.visible = actor.id === 'justiceLady';
    actorStage.add(actor.root);
    actorStage.add(actor.skeletonHelper);
  }

  // Crisp X-ray lime bone-joint visualizer for G1 Skeleton toggle (guaranteed visible on WebGPU + WebGL2)
  const jointSphereGeo = new THREE.SphereGeometry(0.024, 8, 6);
  const jointMat = new THREE.MeshBasicMaterial({
    color: 0xa3e635,
    depthTest: false,
    transparent: true,
    opacity: 0.92,
  });
  const MAX_JOINTS = 48;
  const jointOverlay = new THREE.InstancedMesh(jointSphereGeo, jointMat, MAX_JOINTS);
  jointOverlay.visible = false;
  jointOverlay.renderOrder = 12;
  jointOverlay.frustumCulled = false;
  g1Group.add(jointOverlay);
  const _jointPos = new THREE.Vector3();
  const _jointMat4 = new THREE.Matrix4();

  let jhatkaTimer = 99.0;

  // =========================================================================
  // STATION G2 (x = 0.0, z = -0.4): NeDO Cloth & Rigid Hammer Grip Stress Rig
  // =========================================================================
  const g2Group = new THREE.Group();
  g2Group.position.set(0.0, 0, -0.4);
  group.add(g2Group);

  const g2Plinth = createStudioPedestal(2.6, 0.14, 2.8, 0x5c5346);
  g2Group.add(g2Plinth);

  const clothRigPivot = new THREE.Group();
  clothRigPivot.position.set(-0.22, 0, 0.05);
  clothRigPivot.rotation.y = 0.48;
  g2Group.add(clothRigPivot);

  // Calibrated cloth test mannequin stand (bust + head + waist rail)
  const standMat = new THREE.MeshStandardMaterial({
    color: 0x333842,
    roughness: 0.56,
    metalness: 0.45,
  });
  const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 1.56, 12), standMat);
  standPole.position.set(0, 0.92, 0.25);
  const standTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.52, 16), standMat);
  standTorso.position.set(0, 1.24, 0.25);
  const standHead = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 14), standMat);
  standHead.position.set(0, 1.66, 0.25);
  clothRigPivot.add(standPole, standTorso, standHead);

  // Real 4.72m Saari train cloth mesh (14x28 welded) anchored at waist (y=1.02, z=0.12)
  const saariData = buildSaariTrainClothGeometry(SAARI_SEG_X, SAARI_SEG_Z);
  const saariBasePos = new Float32Array(
    (saariData.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array,
  );
  const saariMat = new THREE.MeshStandardMaterial({
    color: 0x16171a,
    roughness: 0.72,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const saariMesh = new THREE.Mesh(saariData.geometry, saariMat);
  saariMesh.position.set(0, 1.02, 0.12);
  saariMesh.scale.set(0.76, 0.76, 0.62); // Fitted neatly to studio bay while showing full train drape
  clothRigPivot.add(saariMesh);

  // Real 36x10 folded matte cotton Black Patti blindfold wrapped around the mannequin head
  const pattiData = buildBlackPattiClothGeometry(PATTI_CLOTH_SEG_U, PATTI_CLOTH_SEG_V);
  const pattiBasePos = new Float32Array(
    (pattiData.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array,
  );
  const pattiMat = createNeuralBlackPattiMaterial(uniforms, rc3d, assets.bakedGi);
  const pattiMesh = new THREE.Mesh(pattiData.geometry, pattiMat);
  pattiMesh.position.set(0, 1.572, 0.236);
  clothRigPivot.add(pattiMesh);

  // Rigid anatomical Hammer Grip reference mounted beside the mannequin
  const hammerStand = createStudioPedestal(0.62, 0.72, 0.62, 0x5c4738);
  hammerStand.position.set(0.95, 0.14, 0.35);
  g2Group.add(hammerStand);

  const hammerPivot = new THREE.Group();
  hammerPivot.position.set(0.95, 1.24, 0.35);
  if (assets.props.hammer) {
    const hClone = assets.props.hammer.clone(true);
    hClone.scale.setScalar(0.54);
    hClone.rotation.set(0.25, 0.5, -0.35);
    hammerPivot.add(hClone);
  } else {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.55, 8), standMat);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), ironMat);
    head.position.y = 0.26;
    hammerPivot.add(handle, head);
  }
  g2Group.add(hammerPivot);

  let clothShockTimer = 99.0;
  let pattiRipProgress = 0.0;
  let pattiRipActive = false;

  // =========================================================================
  // STATION G3 (x = 5.6, z = -0.4): Spatial Scale & Corridor Clearance Wall
  // =========================================================================
  const g3Group = new THREE.Group();
  g3Group.position.set(5.6, 0, -0.4);
  group.add(g3Group);

  const g3Base = createStudioPedestal(3.4, 0.08, 2.8, 0x4b5563);
  g3Group.add(g3Base);

  // 1.70m ANNY human scale frame
  const scaleFrameMat = new THREE.MeshStandardMaterial({
    color: 0xa3e635,
    roughness: 0.4,
    metalness: 0.3,
    emissive: new THREE.Color(0x3a5410),
    emissiveIntensity: 0.4,
  });
  const humanOutline = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, NARAH_METRICS.actorHeightM, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0x3b444f,
      roughness: 0.72,
      metalness: 0.15,
    }),
  );
  humanOutline.position.set(-1.12, 0.08 + NARAH_METRICS.actorHeightM * 0.5, -0.2);
  g3Group.add(humanOutline);

  // 0.48m Throne Dais + 1.65m Monolith Backrest metric block
  const daisBlock = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, NARAH_METRICS.throneDaisHeightM, 0.95),
    new THREE.MeshStandardMaterial({ color: 0x575d66, roughness: 0.82, metalness: 0.08 }),
  );
  daisBlock.position.set(0.05, 0.08 + NARAH_METRICS.throneDaisHeightM * 0.5, -0.2);
  const throneBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, NARAH_METRICS.throneBackHeightM - NARAH_METRICS.throneDaisHeightM, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x767d87, roughness: 0.78, metalness: 0.10 }),
  );
  throneBlock.position.set(
    0.05,
    0.08 + NARAH_METRICS.throneDaisHeightM + (NARAH_METRICS.throneBackHeightM - NARAH_METRICS.throneDaisHeightM) * 0.5,
    -0.46,
  );
  g3Group.add(daisBlock, throneBlock);

  // 2.60m Walkway width strip across the plinth floor
  const walkwayStrip = new THREE.Mesh(
    new THREE.BoxGeometry(NARAH_METRICS.walkwayWidthM, 0.02, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x9aa3b2, roughness: 0.65, metalness: 0.15 }),
  );
  walkwayStrip.position.set(0, 0.09, 0.15);
  g3Group.add(walkwayStrip);

  // Overhead 5.80m Brutalist Side-Aisle Soffit Metric Beam + Vertical Scale Columns
  for (const sx of [-1.62, 1.62]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.09, NARAH_METRICS.sideAisleSoffitY, 0.09), ironMat);
    col.position.set(sx, NARAH_METRICS.sideAisleSoffitY * 0.5, -0.95);
    g3Group.add(col);
  }
  const soffitBar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 0.22), scaleFrameMat);
  soffitBar.position.set(0, NARAH_METRICS.sideAisleSoffitY, -0.95);
  g3Group.add(soffitBar);

  // Meter tick notches (1m, 2m, 3m, 4m, 5m)
  for (let m = 1; m <= 5; m++) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.04), scaleFrameMat);
    tick.position.set(-1.50, m, -0.92);
    g3Group.add(tick);
  }

  // Toggleable Gate-1 Camera Safe Corridor Envelope wireframe (`2.6m` inner / `3.8m` outer)
  const clearanceEnvelopeGroup = new THREE.Group();
  const safeBoxGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.9, 3.2, 2.4));
  const safeBoxLines = new THREE.LineSegments(
    safeBoxGeo,
    new THREE.LineBasicMaterial({ color: 0xa3e635 }),
  );
  safeBoxLines.position.set(0, 1.68, 0.0);
  clearanceEnvelopeGroup.add(safeBoxLines);
  g3Group.add(clearanceEnvelopeGroup);

  // =========================================================================
  // STATION G4 (x = 0.0, z = -6.4): Jolt Physics, Yuka AI, VirtualMesh & CrowdBricks Sandbox
  // =========================================================================
  const g4Group = new THREE.Group();
  g4Group.position.set(0.0, 0, -6.4);
  group.add(g4Group);

  const g4Floor = createStudioPedestal(11.4, 0.08, 5.4, 0x3b4252);
  g4Group.add(g4Floor);

  // Two carved static obstacle blocks inside the G4 arena (shared between Jolt & Yuka NavMesh!)
  const obsMat = new THREE.MeshStandardMaterial({ color: 0x4c566a, roughness: 0.75, metalness: 0.12 });
  const obsGeoA = new THREE.BoxGeometry(1.1, 0.9, 1.1);
  const obsMeshA = new THREE.Mesh(obsGeoA, obsMat);
  obsMeshA.position.set(-1.6, 0.49, 0.2);
  const obsMeshB = new THREE.Mesh(obsGeoA, obsMat);
  obsMeshB.position.set(1.6, 0.49, -0.3);
  g4Group.add(obsMeshA, obsMeshB);

  // CharacterVirtual visual capsule hero
  const charMat = new THREE.MeshStandardMaterial({ color: 0xa3e635, roughness: 0.4, metalness: 0.2 });
  const charGeo = new THREE.CapsuleGeometry(0.28, 1.05, 4, 10);
  const charMesh = new THREE.Mesh(charGeo, charMat);
  charMesh.position.set(-2.8, 0.9, 1.1);
  g4Group.add(charMesh);

  // WheeledVehicleController 4-wheel chassis visual
  const vehGroup = new THREE.Group();
  vehGroup.position.set(2.4, 0.65, 1.1);
  const vehBodyMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45, metalness: 0.35 });
  const vehWheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85, metalness: 0.1 });
  const vehChassisGeo = new THREE.BoxGeometry(1.15, 0.42, 2.1);
  const vehChassis = new THREE.Mesh(vehChassisGeo, vehBodyMat);
  vehGroup.add(vehChassis);
  const vehWheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12);
  vehWheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.58, 0.68],
    [0.58, 0.68],
    [-0.58, -0.68],
    [0.58, -0.68],
  ]) {
    const wh = new THREE.Mesh(vehWheelGeo, vehWheelMat);
    wh.position.set(wx, -0.18, wz);
    vehGroup.add(wh);
  }
  g4Group.add(vehGroup);

  // Jolt SixDOFConstraint pendulum pylon visual
  const pendPivotMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 2.1, 8),
    ironMat,
  );
  pendPivotMesh.position.set(-0.2, 1.09, -1.5);
  const pendBobMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.6 });
  const pendBobGeo = new THREE.SphereGeometry(0.16, 12, 10);
  const pendBobMesh = new THREE.Mesh(pendBobGeo, pendBobMat);
  pendBobMesh.position.set(-0.2, 1.45, -1.5);
  g4Group.add(pendPivotMesh, pendBobMesh);

  // Active Jolt Ragdoll cluster visual (5 capsules synced dynamically)
  const ragMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5, metalness: 0.2 });
  const ragMeshes: THREE.Mesh[] = [];
  const ragGeo = new THREE.SphereGeometry(0.14, 10, 8);
  for (let i = 0; i < 5; i++) {
    const rm = new THREE.Mesh(ragGeo, ragMat);
    rm.position.set(0.35, 1.4 + i * 0.16, 0.4);
    g4Group.add(rm);
    ragMeshes.push(rm);
  }

  // Spawned dynamic physics boxes list
  const dynBoxGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
  const dynBoxMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.52, metalness: 0.18 });
  const dynBoxes: Array<{ id: string; mesh: THREE.Mesh }> = [];
  let dynBoxCounter = 0;

  // VirtualMeshSystem clusterized TorusKnot pedestal on left bay
  const vmSourceGeo = new THREE.TorusKnotGeometry(0.55, 0.17, 72, 12);
  const virtualMeshSys = new VirtualMeshSystem(vmSourceGeo, {
    maxTrisPerCluster: 84,
    lodErrorPx: 2.0,
    frustumCulling: true,
    material: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.38, metalness: 0.55 }),
    drawBoundsDebug: true,
  });
  virtualMeshSys.group.position.set(-4.35, 1.05, -0.9);
  g4Group.add(virtualMeshSys.group);

  // CrowdBricks mini 12-agent GPU-instanced patrol ring in background
  const g4Crowd = new CrowdBricksSystem({
    agentCount: 12,
    ringRadiusMinM: 1.6,
    ringRadiusMaxM: 3.4,
    silhouetteHeightM: 1.38,
    fogTint: '#253229',
    portalCenter: [4.1, 0, -1.2],
    arenaBounds: { halfX: 5.2, minZ: -2.4, maxZ: 2.2 },
  });
  g4Group.add(g4Crowd.group);

  // Yuka AI System (NavMesh + 4 steering & vision agents + NavPath line visualizer)
  const g4EventBus = new EventBus();
  const yukaSys = new YukaSystem({ eventBus: g4EventBus });
  yukaSys.buildNavMesh({
    boundsMin: [-5.2, 0, -2.3],
    boundsMax: [5.2, 1, 2.3],
    cellSizeM: 1.05,
    obstacles: [
      { minX: -2.2, maxX: -1.0, minZ: -0.4, maxZ: 0.8 },
      { minX: 1.0, maxX: 2.2, minZ: -0.9, maxZ: 0.3 },
    ],
  });

  const yukaAgentGeo = new THREE.ConeGeometry(0.14, 0.55, 8);
  yukaAgentGeo.rotateX(Math.PI * 0.5);
  const yukaAgentMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: new THREE.Color(0x064e3b),
    emissiveIntensity: 0.65,
    roughness: 0.4,
  });
  const yukaAgentPositions: [number, number, number][] = [
    [-3.4, 0.32, -1.6],
    [0.0, 0.32, -1.8],
    [3.2, 0.32, -1.4],
    [-0.6, 0.32, 1.4],
  ];
  for (let i = 0; i < yukaAgentPositions.length; i++) {
    const agentMesh = new THREE.Mesh(yukaAgentGeo, yukaAgentMat);
    g4Group.add(agentMesh);
    yukaSys.createAgent({
      id: `g4_agent_${i}`,
      position: yukaAgentPositions[i],
      maxSpeedMps: 1.85,
      behaviors: i === 0 ? ['followPath', 'obstacleAvoidance'] : ['wander', 'obstacleAvoidance', 'flocking'],
      patrolWaypoints: [
        [-3.4, 0.32, -1.6],
        [0.0, 0.32, 1.5],
        [3.4, 0.32, -1.4],
        [0.0, 0.32, -1.6],
      ],
      object3D: agentMesh,
      vision: { fovDeg: 110, rangeM: 6.5, memorySpanSec: 4.0, eyeHeightM: 0.32 },
      fuzzyProfile: 'sentinel',
    });
  }

  let navPathLine: THREE.Line | null = null;
  let navGoalIdx = 0;
  const navGoals: [number, number, number][] = [
    [3.8, 0.2, 1.5],
    [-3.8, 0.2, -1.6],
    [3.6, 0.2, -1.6],
    [-3.6, 0.2, 1.5],
  ];
  const rebuildNavPathLine = () => {
    if (navPathLine) {
      g4Group.remove(navPathLine);
      navPathLine.geometry.dispose();
    }
    const pts = yukaSys.findNavPath([-3.8, 0.2, 1.5], navGoals[navGoalIdx]);
    const vecs = pts.map((p) => new THREE.Vector3(p[0], 0.16, p[2]));
    const geo = new THREE.BufferGeometry().setFromPoints(vecs);
    navPathLine = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({ color: 0xa3e635 }),
    );
    g4Group.add(navPathLine);
  };
  rebuildNavPathLine();

  // Initialize isolated Jolt WASM world for G4 Sandbox cleanly without blocking render mount
  let g4Jolt: JoltWorld | null = null;
  let g4Disposed = false;
  let jumpCooldown = 0;
  let pendSweepPhase = 0;
  void JoltWorld.create({ maxBodies: 512 }).then((jw) => {
    if (g4Disposed) {
      jw.dispose();
      return;
    }
    g4Jolt = jw;
    jw.createRigidBody({
      entityId: 'g4_floor',
      shape: 'box',
      motionType: 'static',
      size: [11.4, 0.2, 5.4],
      position: [0, -0.02, 0],
    });
    jw.createRigidBody({
      entityId: 'g4_obs_a',
      shape: 'box',
      motionType: 'static',
      size: [1.1, 0.9, 1.1],
      position: [-1.6, 0.49, 0.2],
    });
    jw.createRigidBody({
      entityId: 'g4_obs_b',
      shape: 'box',
      motionType: 'static',
      size: [1.1, 0.9, 1.1],
      position: [1.6, 0.49, -0.3],
    });
    jw.createCharacterController({
      entityId: 'g4_hero_capsule',
      position: [-2.8, 0.2, 1.1],
      radiusM: 0.28,
      heightM: 1.45,
      object3D: charMesh,
    });
    jw.createVehicleController({
      entityId: 'g4_buggy',
      kind: 'wheeled',
      position: [2.4, 0.65, 1.1],
      chassisSize: [1.15, 0.42, 2.1],
      wheelRadiusM: 0.24,
      wheelWidthM: 0.18,
      maxTorqueNm: 420,
      object3D: vehGroup,
    });
    jw.createPropConstraint({
      entityId: 'g4_pendulum',
      anchorPosition: [-0.2, 2.05, -1.5],
      armLengthM: 0.62,
      propMassKg: 1.4,
      collisionRadiusM: 0.16,
      swingDamping: 0.65,
    });
    jw.createRagdoll({
      entityId: 'g4_ragdoll',
      position: [0.35, 1.45, 0.4],
      motorDriven: true,
      totalMassKg: 64,
    });
  });

  const spawnSandboxBox = () => {
    if (!g4Jolt) return;
    if (dynBoxes.length >= 16) {
      const oldest = dynBoxes.shift()!;
      g4Jolt.removeRigidBody(oldest.id);
      g4Group.remove(oldest.mesh);
    }
    const id = `g4_box_${dynBoxCounter++}`;
    const px = -1.2 + (dynBoxCounter % 5) * 0.6;
    const pz = -0.8 + ((dynBoxCounter * 3) % 5) * 0.35;
    const m = new THREE.Mesh(dynBoxGeo, dynBoxMat);
    m.position.set(px, 3.2, pz);
    g4Group.add(m);
    g4Jolt.createRigidBody({
      entityId: id,
      shape: 'box',
      motionType: 'dynamic',
      size: [0.42, 0.42, 0.42],
      massKg: 8.5,
      restitution: 0.35,
      position: [px, 3.2, pz],
      object3D: m,
    });
    dynBoxes.push({ id, mesh: m });
  };

  let internalClipTime = 0;

  const update = (dt: number, elapsed: number, state: GymControlState, camera?: THREE.Camera) => {
    // 1. Update Station G1: active actor + retargeted Mixamo clip + Style MLP + Jhatka
    for (const actor of Object.values(actors)) {
      const active = actor.id === state.actorId;
      actor.root.visible = active;
      actor.skeletonHelper.visible = active && state.showSkeleton;
    }

    const activeActor = actors[state.actorId];
    const clipRes = activeActor.clips[state.clipKey];
    const clipDuration = clipRes ? clipRes.clip.duration : 4.0;

    if (state.clipPlaying) {
      internalClipTime = (internalClipTime + dt * state.clipSpeed) % Math.max(0.05, clipDuration);
    } else {
      internalClipTime = Math.max(0, Math.min(clipDuration, state.clipTime));
    }

    // Reset bind pose before sampling clip + neural residual
    for (const [bName, q] of activeActor.restQuats.entries()) {
      const b = activeActor.bones[bName];
      if (b) b.quaternion.copy(q);
    }
    for (const [bName, p] of activeActor.restPositions.entries()) {
      const b = activeActor.bones[bName];
      if (b) b.position.copy(p);
    }

    if (clipRes) {
      evaluateRetargetedClipOntoBones(clipRes.clip, internalClipTime, activeActor.bones, 1.0);
    }

    // Apply live 8->8->8 Style-Conditioned Neural Motion Residual
    const phase = (internalClipTime / Math.max(0.1, clipDuration)) * Math.PI * 2;
    const res = evalStyleMotionMlp(
      Math.sin(phase),
      Math.cos(phase),
      state.clipKey === 'sprint' ? 1.0 : state.clipKey === 'seated_idle' ? 0.08 : 0.55,
      state.styleId,
      0.65,
      1.37,
      _motionOut,
    );
    const spine = activeActor.bones.m_Spine1 ?? activeActor.bones.m_Spine;
    if (spine) {
      _tmpEuler.set(res.spinePitch * 0.45, res.spineTwist * 0.45, res.spineRoll * 0.45);
      _tmpQuat.setFromEuler(_tmpEuler);
      spine.quaternion.multiply(_tmpQuat).normalize();
    }

    // Apply Jhatka cervical recoil impulse if recently triggered
    jhatkaTimer += dt;
    const head = activeActor.bones.m_Head;
    if (head) {
      const recoil =
        jhatkaTimer < 0.75
          ? Math.exp(-jhatkaTimer * 6.5) * Math.sin(jhatkaTimer * 28.0) * 0.48
          : 0.0;
      _tmpEuler.set(res.headTilt * 0.4 + recoil, res.headTurn * 0.45, recoil * 0.25);
      _tmpQuat.setFromEuler(_tmpEuler);
      head.quaternion.multiply(_tmpQuat).normalize();
    }

    // Update crisp X-ray lime bone-joint overlay when Skeleton mode is active
    jointOverlay.visible = state.showSkeleton;
    if (state.showSkeleton) {
      activeActor.root.updateMatrixWorld(true);
      const boneList = Object.values(activeActor.bones);
      const count = Math.min(MAX_JOINTS, boneList.length);
      jointOverlay.count = count;
      for (let i = 0; i < count; i++) {
        boneList[i].getWorldPosition(_jointPos);
        g1Group.worldToLocal(_jointPos);
        _jointMat4.makeTranslation(_jointPos.x, _jointPos.y, _jointPos.z);
        jointOverlay.setMatrixAt(i, _jointMat4);
      }
      jointOverlay.instanceMatrix.needsUpdate = true;
    }

    // 2. Update Station G2: Calibrated SI wind / shockwave on Saari train + Patti rip impulse
    clothShockTimer += dt;
    const shockStrength = clothShockTimer < 1.2 ? Math.exp(-clothShockTimer * 3.2) : 0.0;
    const windForce = computeCalibratedClothWindForce(
      1.32,
      0.0,
      elapsed,
      Math.min(1, state.clothWindG / 0.14),
      1.0,
      Math.min(1, shockStrength + Math.max(0, state.clothWindG - 0.14) / 0.25),
      false,
    );
    const windRatio = Math.min(0.45, Math.hypot(windForce[0], windForce[2]) / (1.32 * 9.81));

    const saariPosAttr = saariData.geometry.getAttribute('position') as THREE.BufferAttribute;
    const colsS = SAARI_SEG_X + 1;
    const rowsS = SAARI_SEG_Z + 1;
    for (let r = 0; r < rowsS; r++) {
      const v = r / SAARI_SEG_Z;
      const freeWeight = v * v;
      for (let c = 0; c < colsS; c++) {
        const idx = r * colsS + c;
        const bx = saariBasePos[idx * 3];
        const by = saariBasePos[idx * 3 + 1];
        const bz = saariBasePos[idx * 3 + 2];
        const waveY =
          Math.sin(elapsed * 2.6 - v * 5.2 + bx * 2.4) * (0.04 + windRatio * 0.45) * freeWeight;
        const swayX =
          Math.cos(elapsed * 1.9 - v * 3.8) * (0.03 + windRatio * 0.55) * freeWeight;
        const liftZ = -windRatio * 0.92 * freeWeight;
        saariPosAttr.setXYZ(idx, bx + swayX, Math.max(-0.84, by + waveY), bz + liftZ);
      }
    }
    saariPosAttr.needsUpdate = true;
    saariData.geometry.computeVertexNormals();

    if (pattiRipActive) {
      pattiRipProgress = Math.min(1.0, pattiRipProgress + dt * 1.35);
    }
    const ripImp = computePattiRipImpulse(0.45, 0.32, -0.84);
    const pattiPosAttr = pattiData.geometry.getAttribute('position') as THREE.BufferAttribute;
    const colsP = PATTI_CLOTH_SEG_U + 1;
    const rowsP = PATTI_CLOTH_SEG_V + 1;
    for (let r = 0; r < rowsP; r++) {
      for (let c = 0; c < colsP; c++) {
        const idx = r * colsP + c;
        const u = c / PATTI_CLOTH_SEG_U;
        const isTail = u < 0.16 || u > 0.84;
        const bx = pattiBasePos[idx * 3];
        const by = pattiBasePos[idx * 3 + 1];
        const bz = pattiBasePos[idx * 3 + 2];
        const tailWave = isTail
          ? Math.sin(elapsed * 3.4 + u * 12.0) * (0.012 + windRatio * 0.08)
          : 0.0;
        const ripT = pattiRipProgress;
        const ripArcX = ripImp[0] * 18.0 * ripT;
        const ripArcY = (ripImp[1] * 12.0 * ripT) - 0.58 * ripT * ripT;
        const ripArcZ = ripImp[2] * 22.0 * ripT - ripT * 0.35;
        pattiPosAttr.setXYZ(
          idx,
          bx + tailWave + ripArcX,
          by + ripArcY,
          bz - Math.abs(tailWave) * 0.6 + ripArcZ,
        );
      }
    }
    pattiPosAttr.needsUpdate = true;
    pattiData.geometry.computeVertexNormals();

    saariMat.wireframe = state.clothWireframe;
    pattiMat.wireframe = state.clothWireframe;
    hammerPivot.rotation.y = elapsed * 0.55;

    // 3. Station G3: Toggle Gate-1 Corridor Clearance Wireframe
    clearanceEnvelopeGroup.visible = state.showClearanceBounds;

    // 4. Station G4: Update Jolt Physics, Yuka AI, VirtualMeshSystem & CrowdBricksSystem
    let sandboxStats = 'Jolt loading...';
    pendSweepPhase += dt;
    if (g4Jolt) {
      const heroVx = Math.cos(elapsed * 0.9) * 1.1;
      const heroVz = Math.sin(elapsed * 0.9) * 0.7;
      const jSpd = jumpCooldown > 0 ? 4.8 : 0;
      jumpCooldown = 0;
      g4Jolt.updateCharacterController('g4_hero_capsule', [heroVx, 0, heroVz], dt, jSpd);

      // Keep vehicle constrained comfortably on G4 plinth
      const vPos = g4Jolt.getBodyPosition('g4_buggy');
      const autoThrottle =
        Math.abs(state.sandboxVehicleThrottle) > 0.01
          ? state.sandboxVehicleThrottle
          : vPos && Math.abs(vPos[2]) > 1.75
            ? -Math.sign(vPos[2]) * 0.45
            : 0;
      g4Jolt.setVehicleInput('g4_buggy', autoThrottle, state.sandboxVehicleSteer);

      const pend = g4Jolt.updatePropConstraintAnchor('g4_pendulum', [
        -0.2 + Math.sin(pendSweepPhase * 1.8) * 0.28,
        2.05,
        -1.5,
      ]);
      if (pend) {
        pendBobMesh.position.set(pend.propPos[0], pend.propPos[1], pend.propPos[2]);
      }

      g4Jolt.step(dt);

      const js = g4Jolt.getStats();
      const vmStats = virtualMeshSys.update(camera ?? new THREE.PerspectiveCamera(), 900);
      virtualMeshSys.setBoundsDebugVisible(state.sandboxShowMeshletBounds);
      g4Crowd.update(elapsed, dt, 1.0, [charMesh.position.x, 0, charMesh.position.z]);
      yukaSys.update(dt);
      const yukaSnap = yukaSys.toJSON();
      sandboxStats = `Jolt ${js.numBodies}b (${(js.usedMemoryBytes / 1024).toFixed(0)}KB) · Yuka ${yukaSnap.agentCount}ai · VM ${vmStats.visibleClusters}/${vmStats.clusterCount} · Crowd 12 (4 DC)`;
    } else {
      yukaSys.update(dt);
      g4Crowd.update(elapsed, dt, 1.0, [0, 0, 0]);
    }

    return { clipTime: internalClipTime, clipDuration, sandboxStats };
  };

  const dispose = () => {
    g4Disposed = true;
    g4Jolt?.dispose();
    g4Jolt = null;
    yukaSys.dispose();
    virtualMeshSys.dispose();
    g4Crowd.dispose();
    vmSourceGeo.dispose();
    obsGeoA.dispose();
    obsMat.dispose();
    charGeo.dispose();
    charMat.dispose();
    vehChassisGeo.dispose();
    vehWheelGeo.dispose();
    vehBodyMat.dispose();
    vehWheelMat.dispose();
    pendBobGeo.dispose();
    pendBobMat.dispose();
    ragGeo.dispose();
    ragMat.dispose();
    dynBoxGeo.dispose();
    dynBoxMat.dispose();
    yukaAgentGeo.dispose();
    yukaAgentMat.dispose();
    navPathLine?.geometry.dispose();
    jointSphereGeo.dispose();
    jointMat.dispose();
    saariData.geometry.dispose();
    pattiData.geometry.dispose();
    safeBoxGeo.dispose();
  };

  return {
    group,
    plaques,
    triggerJhatka: () => {
      jhatkaTimer = 0.0;
    },
    triggerClothShockwave: () => {
      clothShockTimer = 0.0;
    },
    triggerPattiRip: () => {
      pattiRipActive = true;
      pattiRipProgress = 0.0;
    },
    resetPatti: () => {
      pattiRipActive = false;
      pattiRipProgress = 0.0;
    },
    spawnSandboxBox,
    triggerSandboxJump: () => {
      jumpCooldown = 0.1;
    },
    resetSandboxRagdoll: () => {
      if (!g4Jolt) return;
      g4Jolt.createRagdoll({
        entityId: 'g4_ragdoll',
        position: [0.35, 1.95, 0.4],
        motorDriven: false,
        totalMassKg: 64,
      });
    },
    randomizeSandboxNavGoal: () => {
      navGoalIdx = (navGoalIdx + 1) % navGoals.length;
      rebuildNavPathLine();
    },
    update,
    dispose,
  };
}
