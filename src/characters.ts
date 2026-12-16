import * as THREE from 'three/webgpu';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import type { AssetManifest, CustomMocapKey, FilmAnimKey, LoadedAnimSource } from './assets';
import type { FilmUniforms } from './shaders';
import {
  createHybridSkinnedCharcoalMaterial,
  createHybridSkinnedSaariMaterial,
  createNeuralForgedIronMaterial,
  createNeuralBlackPattiMaterial,
  createNeuralWetTearMaterial,
  createNeuralSplinteredWoodMaterial,
} from './neural/neuralMaterials';
import type { FloorContactKind, FluidImpulse } from './neural/handwiredFluid';
import type { RadianceCascades3D, RcActorOccluder } from './neural/radianceCascades3D';
import {
  evaluateCoupledSpineJhatka,
  evaluateCrawlerNailPlacement,
  evaluateJlRisePointCollapse,
  evaluateFinisherTwoHandGesture,
  type CoupledSpineJhatkaState,
} from './neural/neuralMotion';
import {
  CONFUSED_CROWD_COUNT,
  evaluateConfusedCrowd,
} from './neural/confusedCrowd';
import {
  HERO_SHROUD_IDS,
  type HeroShroudId,
  type NedoClothStepInput,
} from './neural/nedoCloth';
import {
  extractSkeletonBindMap,
  retargetMixamoClipToAnny,
  sampleRootMotionClipTime,
  computeGroundContactCorrectionY,
  evaluateRetargetedClipOntoBones,
  type RetargetedClipResult,
} from './retarget';
import type { CultistState, JusticeLadyState, WorldTimelineState } from './timeline';
import { resolveTaraazooAntiClip, type PhysicalSet } from './engine/physics/PhysicalSet';
import type { MotionBricksSystem } from './engine/animation/MotionBricksSystem';
import { createPhysSkinPlayer, type PhysSkinTrack } from './engine/animation/PhysSkinSecondary';
import {
  applyArkitMorphFrame,
  applyArkitWeightsToRoot,
  type ArkitMorphTrack,
} from './neural/facialRig';
import { CrowdBricksSystem } from './engine/crowds/CrowdBricksSystem';
import type { JoltWorld } from './gameplay/physics/JoltWorld';

type AnyAnimKey = FilmAnimKey | CustomMocapKey;

interface BoneRestPose {
  bone: THREE.Object3D;
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
}

export interface CharacterSocketEntry {
  name: string;
  boneName: string;
  object: THREE.Object3D;
  basePosition: [number, number, number];
  offset: [number, number, number];
}

export interface CharacterRigInspection {
  actorId: string;
  boneCount: number;
  boneNames: string[];
  clipNames: string[];
  capsuleCount: number;
  physSkinLoaded: boolean;
  availableMorphs: string[];
  sockets: Array<{
    name: string;
    boneName: string;
    basePosition: [number, number, number];
    offset: [number, number, number];
  }>;
}

interface RiggedActor {
  root: THREE.Group;
  model: THREE.Object3D;
  clips: Partial<Record<AnyAnimKey, THREE.AnimationClip>>;
  retargeted: Partial<Record<AnyAnimKey, RetargetedClipResult>>;
  bones: Record<string, THREE.Object3D>;
  restPoses: BoneRestPose[];
  soleOffset: number;
  sockets: CharacterSocketEntry[];
}

export interface FilmCharacters {
  justiceLady: RiggedActor;
  cultists: Record<CultistState['id'], RiggedActor>;
  portalSilhouettes: RiggedActor[];
  readonly crowdBricks: CrowdBricksSystem;
  clothMaterials: {
    saariMat: THREE.Material;
    pattiMat: THREE.Material;
    shroudMat: THREE.Material;
  };
  getJusticeLadyCrownWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  getJusticeLadyHeadWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  getHyperventilation: () => number;
  getCharacterRigInspection: (actorId: string) => CharacterRigInspection | null;
  setCharacterSocketOffset: (
    actorId: string,
    socketName: string,
    offset: [number, number, number],
  ) => boolean;
  setArkitPreviewWeights: (
    actorId: string,
    weights: Record<string, number>,
  ) => { appliedTargets: number; availableMorphs: string[] };
  setArkitFaceTrack: (actorId: string, track: ArkitMorphTrack | null) => void;
  setPhysSkinTrack: (actorId: string, track: PhysSkinTrack | null) => void;
  fillNedoClothInput: (
    out: NedoClothStepInput,
    jlState: JusticeLadyState,
    cultStates: Record<CultistState['id'], CultistState>,
    worldState: WorldTimelineState,
    throneVisible: boolean,
    t: number,
    dt: number,
  ) => void;
  getFloorContactImpulses: (t: number) => FluidImpulse[];
  getActiveActorOccluders: () => RcActorOccluder[];
  update: (
    jlState: JusticeLadyState,
    cultStates: Record<CultistState['id'], CultistState>,
    portalSilhouettesProgress: number,
    t: number,
    stepInsideCameraPos?: THREE.Vector3 | null,
  ) => void;
  dispose: () => void;
}

/**
 * Multi-segment hand-forged blacksmith iron nail geometry with:
 *  - 8-sided beveled hammered rose-head flange + 4-facet domed hammer-peened crown
 *  - Forged neck collar & tapered square-section shank (with optional blacksmith bend or helical twist!)
 *  - Razor-sharp chiseled diamond point
 */
export function createForgedNailGeometry(
  variant: 'straight' | 'bent' | 'twisted' = 'straight',
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const verts: number[] = [];
  const pushTri = (a: number[], b: number[], c: number[]) => {
    verts.push(...a, ...b, ...c);
  };

  // Slender hand-forged square blacksmith nail shank:
  //  - y = -0.026 .. 0.0: tapered chiseled diamond point (embedded inside scalp for crown nails)
  //  - y = 0.0 .. 0.168: slender square forged shank widening toward the hammered rose-head
  //  - y = 0.168 .. 0.184: 8-sided beveled hammered rose-head flange + 4-facet domed peen top (OUTER tip!)
  const segs = 6;
  const hTotal = 0.168;
  const rings: number[][][] = [];
  for (let s = 0; s <= segs; s++) {
    const f = s / segs;
    const y = f * hTotal;
    // Slender 4.8mm -> 7.4mm square forged iron cross-section with neck flare right below rose-head
    const r = 0.0023 + f * 0.0014 + (f > 0.82 ? ((f - 0.82) / 0.18) * 0.0008 : 0);
    const bendX = variant === 'bent' ? Math.pow(f, 1.7) * 0.015 : 0;
    const bendZ = variant === 'bent' ? Math.sin(f * Math.PI) * 0.004 : 0;
    const twist = variant === 'twisted' ? f * 1.15 : variant === 'bent' ? f * 0.22 : 0.08 * f;
    const cT = Math.cos(twist);
    const sT = Math.sin(twist);
    const baseCorners: [number, number][] = [
      [r, r],
      [-r, r],
      [-r, -r],
      [r, -r],
    ];
    rings.push(
      baseCorners.map(([cx, cz]) => [
        cx * cT - cz * sT + bendX,
        y,
        cx * sT + cz * cT + bendZ,
      ]),
    );
  }
  for (let s = 0; s < segs; s++) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      pushTri(rings[s][i], rings[s][j], rings[s + 1][j]);
      pushTri(rings[s][i], rings[s + 1][j], rings[s + 1][i]);
    }
  }

  // Chiseled diamond point at y = -0.026 (base tip)
  const botRing = rings[0];
  const botTip = [0, -0.026, 0];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pushTri(botRing[j], botRing[i], botTip);
  }

  // Hand-hammered 8-sided beveled rose-head flange + domed peen top at OUTER end (y = hTotal .. hTotal + 0.014)
  const octN = 8;
  const headR = variant === 'twisted' ? 0.0102 : variant === 'bent' ? 0.0092 : 0.0098;
  const headOffX = variant === 'bent' ? 0.0155 : 0.0;
  const octRing = (rad: number, y: number, jitterScale: number) =>
    Array.from({ length: octN }, (_, k) => {
      const a = (k / octN) * Math.PI * 2 + 0.2;
      const j = 1.0 + Math.sin(k * 3.7 + (variant === 'bent' ? 1.2 : 0)) * jitterScale;
      return [Math.cos(a) * rad * j + headOffX, y, Math.sin(a) * rad * j];
    });

  const rimUnder = octRing(headR * 0.62, hTotal - 0.002, 0.06);
  const rimMid = octRing(headR * 1.04, hTotal + 0.004, 0.11);
  const rimTop = octRing(headR * 0.78, hTotal + 0.009, 0.08);
  const underCenter = [headOffX, hTotal - 0.003, 0];
  const crownCenter = [headOffX, hTotal + 0.0135, 0];

  for (let k = 0; k < octN; k++) {
    const kn = (k + 1) % octN;
    pushTri(underCenter, rimUnder[kn], rimUnder[k]);
    pushTri(rimUnder[k], rimUnder[kn], rimMid[kn]);
    pushTri(rimUnder[k], rimMid[kn], rimMid[k]);
    pushTri(rimMid[k], rimMid[kn], rimTop[kn]);
    pushTri(rimMid[k], rimTop[kn], rimTop[k]);
    pushTri(crownCenter, rimTop[k], rimTop[kn]);
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Rename every bone on an ANNY skeleton to canonical colon-free `m_<Bone>` and snapshot
 * exact bind-pose local position & quaternion so every frame evaluates deterministically.
 */
function collectBonesAndRestPoses(root: THREE.Object3D): {
  bones: Record<string, THREE.Object3D>;
  restPoses: BoneRestPose[];
} {
  const bones: Record<string, THREE.Object3D> = {};
  const restPoses: BoneRestPose[] = [];

  root.traverse((obj) => {
    if (!obj.name) return;
    if (/^mixamorig\d*[:_]?/i.test(obj.name) || /^m_/.test(obj.name)) {
      const clean = obj.name.replace(/^mixamorig\d*[:_]?/i, '').replace(/^m_/, '');
      obj.name = `m_${clean}`;
      bones[clean] = obj;
      bones[obj.name] = obj;
      restPoses.push({
        bone: obj,
        pos: obj.position.clone(),
        quat: obj.quaternion.clone(),
      });
    } else if ((obj as THREE.Bone).isBone) {
      bones[obj.name] = obj;
      restPoses.push({
        bone: obj,
        pos: obj.position.clone(),
        quat: obj.quaternion.clone(),
      });
    }
  });

  return { bones, restPoses };
}

/**
 * ZERO-CLIPPING CLONED-WEIGHT SKINNED SAARI (Refinement #3):
 * Clones ANNY's own `SkinnedMesh` torso/pelvis/leg triangles, offsets them `+1.8cm` along
 * their bind-pose normals (with subtle pleated flare around the lower skirt), preserves
 * exact `skinIndex`, `skinWeight`, `restPosition`, and `restNormal` attributes, and binds
 * directly to ANNY's SAME `skeleton` and `bindMatrix` so ZERO clipping occurs in any pose!
 */
function buildClonedWeightSkinnedSaari(
  jlModel: THREE.Object3D,
  saariMat: THREE.Material,
  isSoftwareGl: boolean,
): THREE.SkinnedMesh | null {
  let foundMesh: THREE.SkinnedMesh | null = null;
  jlModel.traverse((obj) => {
    if (!foundMesh && (obj as THREE.SkinnedMesh).isSkinnedMesh) {
      foundMesh = obj as THREE.SkinnedMesh;
    }
  });
  const sourceMesh = foundMesh as THREE.SkinnedMesh | null;
  if (!sourceMesh || !sourceMesh.geometry) return null;

  const srcGeo = sourceMesh.geometry;
  const posAttr = srcGeo.getAttribute('position');
  const normAttr = srcGeo.getAttribute('normal');
  const idxAttr = srcGeo.getIndex();
  if (!posAttr || !normAttr) return null;

  const saariGeo = srcGeo.clone();
  const newPos = saariGeo.getAttribute('position') as THREE.BufferAttribute;

  // Offset draped cloth vertices outward along bind-pose normals (+1.8cm bodice, +3.6cm lower skirt)
  for (let i = 0; i < newPos.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const nx = normAttr.getX(i);
    const ny = normAttr.getY(i);
    const nz = normAttr.getZ(i);

    const skirtFactor = Math.max(0, Math.min(1, (0.72 - y) / 0.56));
    const offset = 0.018 + skirtFactor * 0.022;
    // Slight inward-leg bridge bias so lower skirt reads as draped fabric rather than tight leggings
    const skirtFlareX = x * skirtFactor * 0.08;
    const skirtFlareZ = z * skirtFactor * 0.10;

    newPos.setXYZ(
      i,
      x + nx * offset + skirtFlareX,
      y + ny * offset * 0.55,
      z + nz * offset + skirtFlareZ,
    );
  }
  newPos.needsUpdate = true;

  // Filter triangles to keep draped saari bodice (asymmetric pallu over left shoulder) + pleated skirt
  const isSaariVertex = (vi: number): boolean => {
    const x = posAttr.getX(vi);
    const y = posAttr.getY(vi);
    if (y < 0.09) return false; // Leave ankles/feet cleanly visible
    if (y > 1.28) return false; // Leave neck & head exposed
    // Exclude outstretched arms & hands beyond upper shoulder sleeve
    if (Math.abs(x) > 0.24 && y > 0.84) return false;
    // Smooth diagonal pallu drape across chest (higher over left shoulder x > 0, sweeping gently down to right)
    const upperLine = 1.18 + THREE.MathUtils.clamp((x + 0.18) / 0.36, 0, 1) * 0.12;
    if (y > upperLine) return false;
    return true;
  };

  if (idxAttr) {
    const filtered: number[] = [];
    for (let i = 0; i < idxAttr.count; i += 3) {
      const a = idxAttr.getX(i);
      const b = idxAttr.getX(i + 1);
      const c = idxAttr.getX(i + 2);
      if (isSaariVertex(a) && isSaariVertex(b) && isSaariVertex(c)) {
        filtered.push(a, b, c);
      }
    }
    saariGeo.setIndex(filtered);
  }

  const saariMesh = new THREE.SkinnedMesh(saariGeo, saariMat);
  saariMesh.name = 'JusticeLadySkinnedSaari';
  saariMesh.castShadow = !isSoftwareGl;
  saariMesh.receiveShadow = !isSoftwareGl;
  saariMesh.frustumCulled = false;

  // Bind directly to ANNY's exact skeleton & bindMatrix!
  saariMesh.bind((sourceMesh as THREE.SkinnedMesh).skeleton, (sourceMesh as THREE.SkinnedMesh).bindMatrix);
  (sourceMesh as THREE.SkinnedMesh).parent?.add(saariMesh);
  return saariMesh;
}

// Saari train & Black Patti cloth simulation are now driven by real WebGPU NeDO physics (`src/neural/nedoCloth.ts`).

/** Build inseparable gravity-stabilized double-pendulum Taraazoo (manual weighing scale). */
function buildGravityTaraazoo(ironMat: THREE.Material): {
  root: THREE.Group;
  pendulum: THREE.Group;
  beamGroup: THREE.Group;
  leftPan: THREE.Group;
  rightPan: THREE.Group;
} {
  const root = new THREE.Group();
  const pendulum = new THREE.Group();
  root.add(pendulum);

  // Iron ring fused to wrist/hand + vertical suspension stem
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 16), ironMat);
  pendulum.add(ring);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.20, 6), ironMat);
  stem.position.y = -0.10;
  pendulum.add(stem);

  const beamGroup = new THREE.Group();
  beamGroup.position.y = -0.20;
  pendulum.add(beamGroup);

  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.016, 0.018), ironMat);
  beamGroup.add(beam);

  const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.075, 4), ironMat);
  pointer.position.y = 0.044;
  beamGroup.add(pointer);

  const buildPan = (xPos: number): THREE.Group => {
    const panGrp = new THREE.Group();
    panGrp.position.set(xPos, 0, 0);

    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2;
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.26, 4), ironMat);
      chain.position.set(Math.cos(a) * 0.042, -0.13, Math.sin(a) * 0.042);
      chain.rotation.z = Math.cos(a) * 0.29;
      chain.rotation.x = -Math.sin(a) * 0.29;
      panGrp.add(chain);
    }

    const bowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 14, 8, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
      ironMat,
    );
    bowl.position.y = -0.235;
    panGrp.add(bowl);

    // Subtle rusted iron rim lip
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.0045, 6, 16), ironMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.25;
    panGrp.add(rim);

    return panGrp;
  };

  const leftPan = buildPan(-0.22);
  const rightPan = buildPan(0.22);
  beamGroup.add(leftPan, rightPan);

  return { root, pendulum, beamGroup, leftPan, rightPan };
}

/** Build Justice Lady's chaotic 88-nail forged crown (3 hand-forged archetypes + scalp entry collars), nathni & wet tears. */
function attachJusticeLadyHeadProps(
  headBone: THREE.Object3D,
  ironMat: THREE.Material,
  darkIronMat: THREE.Material,
  tearMat: THREE.Material,
  nailGeos: readonly [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry],
): {
  crownAnchor: THREE.Object3D;
} {
  const crownAnchor = new THREE.Object3D();
  crownAnchor.position.set(0, 0.14, 0.01);
  headBone.add(crownAnchor);

  // 88 hand-forged blacksmith nails distributed across 3 distinct forged archetypes (straight, bent, twisted)
  const nailCount = 88;
  const bucketCounts: [number, number, number] = [30, 29, 29];
  const crownInsts = [
    new THREE.InstancedMesh(nailGeos[0], ironMat, bucketCounts[0]),
    new THREE.InstancedMesh(nailGeos[1], ironMat, bucketCounts[1]),
    new THREE.InstancedMesh(nailGeos[2], darkIronMat, bucketCounts[2]),
  ];
  for (const inst of crownInsts) {
    inst.frustumCulled = false;
  }

  // Subtle recessed dark iron puncture craters seating each forged shank flush into the scalp!
  const collarGeo = new THREE.TorusGeometry(0.0044, 0.0014, 6, 10);
  collarGeo.rotateX(Math.PI / 2);
  const collarInst = new THREE.InstancedMesh(collarGeo, darkIronMat, nailCount);
  collarInst.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const collarDummy = new THREE.Object3D();
  const bucketIdx = [0, 0, 0];
  const upAxis = new THREE.Vector3(0, 1, 0);
  const spinQuat = new THREE.Quaternion();

  for (let i = 0; i < nailCount; i++) {
    const phi = Math.acos(1 - (i + 0.5) / nailCount) * 0.66; // Upper skull dome
    const theta = i * 2.3999632; // Golden angle spread
    const r = 0.088 + (i % 5) * 0.0022;
    const x = Math.sin(phi) * Math.cos(theta) * r;
    const y = 0.090 + Math.cos(phi) * (r * 1.10);
    const z = Math.sin(phi) * Math.sin(theta) * r * 1.04 + 0.008;

    const outDir = new THREE.Vector3(x * 1.1, Math.max(0.18, y - 0.04), z * 1.1).normalize();
    // Chaotic crooked hammered tilt
    outDir.x += Math.sin(i * 7.3) * 0.24;
    outDir.z += Math.cos(i * 5.9) * 0.24;
    outDir.normalize();

    // Embed tapered forged shank cleanly into the skull dome with hammered rose-heads standing proud!
    dummy.position.set(x, y, z).addScaledVector(outDir, -0.006);
    dummy.quaternion.setFromUnitVectors(upAxis, outDir);
    spinQuat.setFromAxisAngle(upAxis, (i * 1.618) % (Math.PI * 2));
    dummy.quaternion.multiply(spinQuat);
    const lenScale = 0.72 + ((i * 19) % 11) * 0.095;
    const thickScale = 0.85 + ((i * 13) % 7) * 0.05;
    dummy.scale.set(thickScale, lenScale, thickScale);
    dummy.updateMatrix();

    const arch = i % 3;
    crownInsts[arch].setMatrixAt(bucketIdx[arch]++, dummy.matrix);

    collarDummy.position.set(x, y, z).addScaledVector(outDir, 0.0005);
    collarDummy.quaternion.setFromUnitVectors(upAxis, outDir);
    collarDummy.scale.setScalar(0.88 + (i % 4) * 0.08);
    collarDummy.updateMatrix();
    collarInst.setMatrixAt(i, collarDummy.matrix);
  }

  for (const inst of crownInsts) {
    inst.instanceMatrix.needsUpdate = true;
    headBone.add(inst);
  }
  collarInst.instanceMatrix.needsUpdate = true;
  headBone.add(collarInst);

  // Circular forged iron Nathni (nose ring) glinting on her nostril
  const nathni = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0026, 8, 18), ironMat);
  nathni.position.set(0.019, 0.052, 0.108);
  nathni.rotation.set(0.12, 0.42, 0.18);
  headBone.add(nathni);

  // Glistening wet cheek tear streaks dripping down from beneath the black patti (Refinement #7)
  for (const side of [-1, 1]) {
    const tearCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.032, 0.072, 0.096),
      new THREE.Vector3(side * 0.036, 0.044, 0.100),
      new THREE.Vector3(side * 0.033, 0.016, 0.094),
    ]);
    const streak = new THREE.Mesh(new THREE.TubeGeometry(tearCurve, 10, 0.0022, 6, false), tearMat);
    headBone.add(streak);

    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 8), tearMat);
    drop.scale.set(0.85, 1.35, 0.85);
    drop.position.set(side * 0.033, 0.014, 0.094);
    headBone.add(drop);
  }

  return { crownAnchor };
}

/** Attach nailed iron Kadas onto Justice Lady's forearms. */
function attachNailedKadas(
  bones: Record<string, THREE.Object3D>,
  ironMat: THREE.Material,
  nailGeo: THREE.BufferGeometry,
): void {
  for (const side of ['LeftForeArm', 'RightForeArm'] as const) {
    const fore = bones[side];
    if (!fore) continue;
    const kada = new THREE.Group();
    kada.position.set(0, 0.18, 0);
    const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.008, 8, 16), ironMat);
    bangle.rotation.x = Math.PI / 2;
    kada.add(bangle);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const n = new THREE.Mesh(nailGeo, ironMat);
      n.scale.set(0.55, 0.45, 0.55);
      n.position.set(Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04);
      n.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(Math.cos(a), 0.18, Math.sin(a)).normalize(),
      );
      kada.add(n);
    }
    fore.add(kada);
  }
}

/** Splintered broken wooden stick fused to the Weird One's right hand (zero-PNG neural wood). */
function buildBrokenWoodenStick(woodMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.48, 7), woodMat);
  shaft.position.y = 0.2;
  g.add(shaft);

  for (let i = 0; i < 5; i++) {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.14 + (i % 3) * 0.05, 4), woodMat);
    const a = (i / 5) * Math.PI * 2;
    shard.position.set(Math.cos(a) * 0.012, 0.46 + (i % 2) * 0.03, Math.sin(a) * 0.012);
    shard.rotation.set(Math.sin(a) * 0.18, a, Math.cos(a) * 0.18);
    g.add(shard);
  }
  return g;
}

/** Bundle of loose forged iron nails clutched in a cultist's left hand. */
function buildLeftHandNailBundle(ironMat: THREE.Material, nailGeo: THREE.BufferGeometry): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const nail = new THREE.Mesh(nailGeo, ironMat);
    nail.scale.set(0.68, 0.72, 0.68);
    nail.position.set((i - 3) * 0.009, -0.06, Math.sin(i * 2.1) * 0.012);
    nail.rotation.set(0.25 + Math.cos(i) * 0.18, 0, (i - 3) * 0.09);
    g.add(nail);
  }
  return g;
}

/** Fallback procedural humanoid ONLY if an ANNY `.glb` failed to load. */
function createFallbackHumanoid(mat: THREE.Material, height = 1.9): THREE.Group {
  const root = new THREE.Group();
  const s = height / 1.85;
  const hips = new THREE.Bone();
  hips.name = 'm_Hips';
  hips.position.set(0, 0.96 * s, 0);
  root.add(hips);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.14 * s, 0.65 * s, 10), mat);
  torso.position.y = 0.34 * s;
  hips.add(torso);
  const head = new THREE.Bone();
  head.name = 'm_Head';
  head.position.set(0, 0.76 * s, 0);
  hips.add(head);
  const headM = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 10, 8), mat);
  headM.position.y = 0.08 * s;
  head.add(headM);
  return root;
}

/**
 * Retarget all requested Mixamo `.fbx` clips (with `.glb` fallback) onto an actor's ANNY skeleton.
 */
function buildRetargetedActionLibrary(
  model: THREE.Object3D,
  animSources: Record<FilmAnimKey, LoadedAnimSource | null>,
  customAnimSources: Partial<Record<CustomMocapKey, LoadedAnimSource>>,
  keys: FilmAnimKey[],
  customKeys: CustomMocapKey[],
  isJusticeLady: boolean,
): {
  clips: Partial<Record<AnyAnimKey, THREE.AnimationClip>>;
  retargeted: Partial<Record<AnyAnimKey, RetargetedClipResult>>;
} {
  const targetBind = extractSkeletonBindMap(model);
  const clips: Partial<Record<AnyAnimKey, THREE.AnimationClip>> = {};
  const retargeted: Partial<Record<AnyAnimKey, RetargetedClipResult>> = {};

  // Align seated_idle.fbx (seat-originated y = 12.7cm) seamlessly with stand_up.fbx frame 0 (y = 55.8cm)
  const seatedOffsetMeters = isJusticeLady
    ? (55.8 - 12.7) * (targetBind.hipsRestWorldY / 99.79)
    : 0;

  for (const key of keys) {
    const src = animSources[key];
    if (!src) continue;
    if (src.sourceType === 'fbx' && src.fbxRoot) {
      const res = retargetMixamoClipToAnny(src.fbxRoot, src.clip, targetBind, key, {
        sampleFps: 30,
        hipsYFloorOffsetMeters: key === 'seated_idle' ? seatedOffsetMeters : 0,
      });
      retargeted[key] = res;
      clips[key] = res.clip;
    } else {
      clips[key] = src.clip;
    }
  }

  for (const cKey of customKeys) {
    const src = customAnimSources[cKey];
    if (!src) continue;
    if (src.sourceType === 'fbx' && src.fbxRoot) {
      const res = retargetMixamoClipToAnny(src.fbxRoot, src.clip, targetBind, cKey, {
        sampleFps: 30,
      });
      retargeted[cKey] = res;
      clips[cKey] = res.clip;
    } else {
      clips[cKey] = src.clip;
    }
  }

  return { clips, retargeted };
}

export function createFilmCharacters(
  scene: THREE.Scene,
  assets: AssetManifest,
  uniforms: FilmUniforms,
  rc3d: RadianceCascades3D,
  isSoftwareGl: boolean,
  physicalSet?: PhysicalSet,
  motionBricks?: MotionBricksSystem,
  joltWorld?: JoltWorld | null,
): FilmCharacters {
  const nailGeo = createForgedNailGeometry('straight');
  const nailGeoBent = createForgedNailGeometry('bent');
  const nailGeoTwisted = createForgedNailGeometry('twisted');
  const ntcCharcoal = assets.ntc?.materials.charcoal;
  const bakedGi = assets.bakedGi;

  // NTC / Hybrid Neural-Guided Bind-Pose PBR + 4-Bounce L1 SH Probes + 3D RC-GI Materials (zero texture swim!)
  const jlSaariMat = createHybridSkinnedSaariMaterial(
    assets.charcoal,
    uniforms,
    rc3d,
    ntcCharcoal,
    bakedGi,
  );
  const cultCharcoalMat = createHybridSkinnedCharcoalMaterial(assets.charcoal, uniforms, {
    tintHex: 0x3a3d44,
    rimStrength: 0.44,
    sheenRoughness: 0.82,
    ntcMat: ntcCharcoal,
    rc3d,
    bakedGi,
  });
  const silhouetteMat = createHybridSkinnedCharcoalMaterial(assets.charcoal, uniforms, {
    tintHex: 0x0e0f12,
    rimStrength: 0.24,
    sheenRoughness: 0.93,
    ntcMat: ntcCharcoal,
    rc3d,
    bakedGi,
  });

  const forgedIronMat = createNeuralForgedIronMaterial({
    baseHex: 0x4c443e,
    rustTintHex: 0x3b241a,
    metalness: 0.86,
    bumpScale: 0.028,
    uniforms,
    rc3d,
    bakedGi,
  });
  const propDarkIronMat = createNeuralForgedIronMaterial({
    baseHex: 0x2c2928,
    rustTintHex: 0x281b15,
    metalness: 0.68,
    bumpScale: 0.032,
    uniforms,
    rc3d,
    bakedGi,
  });
  const pattiMat = createNeuralBlackPattiMaterial(uniforms, rc3d, bakedGi);
  const tearMat = createNeuralWetTearMaterial(uniforms);
  const woodMat = createNeuralSplinteredWoodMaterial(uniforms, rc3d, bakedGi);

  // ============================================================================
  // 1. ANNY JUSTICE LADY (`justice_lady.glb`) + CLONED SAARI (Zero rubber facial wobble!)
  // ============================================================================
  const jlRoot = new THREE.Group();
  jlRoot.name = 'ANNY_JusticeLady';
  const jlModel: THREE.Object3D = assets.characters.justiceLady
    ? SkeletonUtils.clone(assets.characters.justiceLady)
    : createFallbackHumanoid(cultCharcoalMat, 1.62);

  const jlRig = collectBonesAndRestPoses(jlModel);

  const jlSkinMat = createHybridSkinnedCharcoalMaterial(assets.charcoal, uniforms, {
    tintHex: 0x42454c,
    rimStrength: 0.48,
    sheenRoughness: 0.76,
    ntcMat: ntcCharcoal,
    rc3d,
    bakedGi,
  });

  jlModel.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.material = jlSkinMat;
      m.castShadow = !isSoftwareGl;
      m.receiveShadow = !isSoftwareGl;
      m.frustumCulled = false;
    }
  });
  jlRoot.add(jlModel);

  // Clone ANNY's exact torso/pelvis/leg triangles & bind weights for zero-clipping saari! (Refinement #3)
  buildClonedWeightSkinnedSaari(jlModel, jlSaariMat, isSoftwareGl);

  const jlLib = buildRetargetedActionLibrary(
    jlModel,
    assets.animSources,
    assets.customAnimSources,
    ['seated_idle', 'stand_up', 'creepy_walk', 'death_collapse'],
    [],
    true,
  );
  scene.add(jlRoot);

  const justiceLady: RiggedActor = {
    root: jlRoot,
    model: jlModel,
    clips: jlLib.clips,
    retargeted: jlLib.retargeted,
    bones: jlRig.bones,
    restPoses: jlRig.restPoses,
    soleOffset: 0.052,
    sockets: [],
  };

  // Mount 3-archetype hand-forged 88-nail crown, scalp collars, circular nathni & wet cheek tears on ANNY Head bone
  let crownAnchor: THREE.Object3D = jlRoot;
  if (jlRig.bones['Head']) {
    const headProps = attachJusticeLadyHeadProps(
      jlRig.bones['Head'],
      forgedIronMat,
      propDarkIronMat,
      tearMat,
      [nailGeo, nailGeoBent, nailGeoTwisted],
    );
    crownAnchor = headProps.crownAnchor;
    justiceLady.sockets.push({
      name: 'Head_Crown',
      boneName: 'Head',
      object: crownAnchor,
      basePosition: [crownAnchor.position.x, crownAnchor.position.y, crownAnchor.position.z],
      offset: [0, 0, 0],
    });
  }

  // Mount nailed iron Kadas on forearms
  attachNailedKadas(jlRig.bones, forgedIronMat, nailGeo);

  // Mount inseparable gravity-stabilized double-pendulum Taraazoo to LeftHand
  const taraazoo = buildGravityTaraazoo(forgedIronMat);
  if (jlRig.bones['LeftHand']) {
    taraazoo.root.position.set(0, 0.06, 0.01);
    jlRig.bones['LeftHand'].add(taraazoo.root);
    justiceLady.sockets.push({
      name: 'LeftHand_Taraazoo',
      boneName: 'LeftHand',
      object: taraazoo.root,
      basePosition: [0, 0.06, 0.01],
      offset: [0, 0, 0],
    });
  } else {
    jlRoot.add(taraazoo.root);
  }

  // 36 Physics-simulated cascading loose nails raining off her head in Shot 08
  const cascadeCount = 36;
  const cascadingNails = new THREE.InstancedMesh(nailGeo, forgedIronMat, cascadeCount);
  cascadingNails.frustumCulled = false;
  cascadingNails.visible = false;
  scene.add(cascadingNails);

  // ============================================================================
  // 2. THE 8 FOREGROUND HAMMERING CULTISTS (ANNY GLBs + RETARGETED MIXAMO FBX!)
  // ============================================================================
  const CULT_ANIM_KEYS: FilmAnimKey[] = ['crawl', 'creepy_walk', 'sprint', 'hammer_smash', 'seated_idle'];

  const setupCultist = (
    template: THREE.Group | null,
    fallbackHeight: number,
    scaleMultiplier: number,
    mat: THREE.Material,
    animKeys: FilmAnimKey[],
    customKeys: CustomMocapKey[] = [],
  ): RiggedActor => {
    const root = new THREE.Group();
    const model: THREE.Object3D = template
      ? SkeletonUtils.clone(template)
      : createFallbackHumanoid(mat, fallbackHeight);

    model.scale.setScalar(scaleMultiplier);
    model.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.material = mat;
        m.castShadow = !isSoftwareGl;
        m.receiveShadow = !isSoftwareGl;
        m.frustumCulled = false;
      }
    });
    root.add(model);

    const { bones, restPoses } = collectBonesAndRestPoses(model);
    const lib = buildRetargetedActionLibrary(
      model,
      assets.animSources,
      assets.customAnimSources,
      animKeys,
      customKeys,
      false,
    );
    scene.add(root);

    return {
      root,
      model,
      clips: lib.clips,
      retargeted: lib.retargeted,
      bones,
      restPoses,
      soleOffset: 0.055 * scaleMultiplier,
      sockets: [],
    };
  };

  const applyPropMaterial = (obj: THREE.Object3D, mat: THREE.Material) => {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        (child as THREE.Mesh).material = mat;
      }
    });
  };

  const attachCultistGear = (actor: RiggedActor, brokenHammer: boolean) => {
    const headBone = actor.bones['Head'];
    if (headBone) {
      if (assets.props.mask) {
        const m = assets.props.mask.clone(true);
        applyPropMaterial(m, propDarkIronMat);
        m.scale.setScalar(0.25);
        m.position.set(0, -0.04, 0.045);
        headBone.add(m);
      } else {
        const m = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 8), propDarkIronMat);
        m.rotation.x = Math.PI;
        m.position.set(0, 0.05, 0.05);
        headBone.add(m);
      }
    }

    for (const side of ['LeftShoulder', 'RightShoulder'] as const) {
      const b = actor.bones[side];
      if (!b) continue;
      if (assets.props.pauldron) {
        const p = assets.props.pauldron.clone(true);
        applyPropMaterial(p, propDarkIronMat);
        p.scale.setScalar(0.21);
        p.position.set(side === 'LeftShoulder' ? 0.04 : -0.04, 0.08, -0.06);
        b.add(p);
      }
      for (let s = 0; s < 5; s++) {
        const sp = new THREE.Mesh(nailGeo, forgedIronMat);
        sp.scale.set(0.7, 0.52, 0.7);
        sp.position.set((s - 2) * 0.028, 0.06, (s % 2 === 0 ? 1 : -1) * 0.025);
        sp.rotation.set(0.3 * (s - 2), 0, (side === 'LeftShoulder' ? 1 : -1) * 0.55);
        b.add(sp);
      }
    }

    // Wrist nails on forearms per screenplay
    for (const side of ['LeftForeArm', 'RightForeArm'] as const) {
      const fore = actor.bones[side];
      if (!fore) continue;
      for (let w = 0; w < 4; w++) {
        const a = (w / 4) * Math.PI * 2;
        const n = new THREE.Mesh(nailGeo, forgedIronMat);
        n.scale.set(0.55, 0.48, 0.55);
        n.position.set(Math.cos(a) * 0.042, 0.22, Math.sin(a) * 0.042);
        n.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(Math.cos(a), 0.15, Math.sin(a)).normalize(),
        );
        fore.add(n);
      }
    }

    const lHand = actor.bones['LeftHand'];
    if (lHand) {
      lHand.add(buildLeftHandNailBundle(forgedIronMat, nailGeo));
    }

    const rHand = actor.bones['RightHand'];
    if (rHand) {
      if (brokenHammer) {
        const stick = buildBrokenWoodenStick(woodMat);
        stick.scale.setScalar(0.88);
        stick.rotation.set(Math.PI * 0.45, 0, 0);
        stick.position.set(0.01, 0.05, -0.02);
        rHand.add(stick);
        actor.sockets.push({
          name: 'RightHand_BrokenStick',
          boneName: 'RightHand',
          object: stick,
          basePosition: [0.01, 0.05, -0.02],
          offset: [0, 0, 0],
        });
      } else if (assets.props.hammer) {
        // RIGID ANATOMICAL PALM GRIP (mounted ONCE, never rotated per-frame!):
        // cult_hammer_4x3.glb is 1.20m tall & 0.83m wide at scale=1 -> (0.22, 0.34, 0.22) = ~41cm handle & ~18cm head.
        // Handle aligns cleanly through the closed palm/fingers with iron head facing forward along the knuckles!
        const h = assets.props.hammer.clone(true);
        applyPropMaterial(h, forgedIronMat);
        h.scale.set(0.22, 0.34, 0.22);
        h.rotation.set(Math.PI * 0.46, Math.PI * 0.5, 0);
        h.position.set(0.01, 0.055, 0.025);
        rHand.add(h);
        actor.sockets.push({
          name: 'RightHand_Hammer',
          boneName: 'RightHand',
          object: h,
          basePosition: [0.01, 0.055, 0.025],
          offset: [0, 0, 0],
        });
      } else {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.40, 8), forgedIronMat);
        shaft.position.y = 0.20;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.072, 0.072), forgedIronMat);
        head.position.y = 0.38;
        const grp = new THREE.Group();
        grp.add(shaft, head);
        grp.rotation.set(Math.PI * 0.46, Math.PI * 0.5, 0);
        grp.position.set(0.01, 0.055, 0.025);
        rHand.add(grp);
        actor.sockets.push({
          name: 'RightHand_Hammer',
          boneName: 'RightHand',
          object: grp,
          basePosition: [0.01, 0.055, 0.025],
          offset: [0, 0, 0],
        });
      }
    }
  };

  const gauntTpl = assets.characters.cultistGaunt;
  const sprintTpl = assets.characters.cultistSprinter ?? gauntTpl;
  const weirdTpl = assets.characters.cultistWeird ?? gauntTpl;

  const cultists: Record<CultistState['id'], RiggedActor> = {
    crawler: setupCultist(gauntTpl, 2.25, 0.92, cultCharcoalMat, CULT_ANIM_KEYS, ['crawler_ritual']),
    walker: setupCultist(gauntTpl, 2.25, 0.98, cultCharcoalMat, CULT_ANIM_KEYS),
    sprinter: setupCultist(sprintTpl, 2.05, 1.08, cultCharcoalMat, CULT_ANIM_KEYS),
    weird: setupCultist(weirdTpl, 2.1, 1.02, cultCharcoalMat, CULT_ANIM_KEYS, [
      'weird_touch_push',
      'weird_patti_rip',
    ]),
    relentlessA: setupCultist(sprintTpl, 2.05, 1.08, cultCharcoalMat, CULT_ANIM_KEYS),
    relentlessB: setupCultist(gauntTpl, 2.25, 0.96, cultCharcoalMat, CULT_ANIM_KEYS),
    finisher: setupCultist(gauntTpl, 2.28, 1.0, cultCharcoalMat, CULT_ANIM_KEYS, [
      'finisher_gesture',
    ]),
    witness: setupCultist(gauntTpl, 2.24, 0.98, cultCharcoalMat, CULT_ANIM_KEYS),
  };

  (Object.keys(cultists) as CultistState['id'][]).forEach((id) => {
    attachCultistGear(cultists[id], id === 'weird');
  });

  // Register tight PHAT-equivalent AutoCharacterHulls into PhysicalSet (zero manual clipping hacks!)
  if (physicalSet) {
    physicalSet.registerCharacterRig('justice_lady', jlRoot, jlRig.bones);
    (Object.keys(cultists) as CultistState['id'][]).forEach((id) => {
      physicalSet.registerCharacterRig(`cultist_${id}`, cultists[id].root, cultists[id].bones);
    });
  }

  // ============================================================================
  // 3. 10 CONFUSED ROAMING DARK PORTAL CULTISTS (Module 3 — Shots 11-12 + Step Inside)
  // ============================================================================
  const crowdTemplates = [gauntTpl, sprintTpl, weirdTpl];
  const portalSilhouettes: RiggedActor[] = [];
  for (let i = 0; i < CONFUSED_CROWD_COUNT; i++) {
    const tpl = crowdTemplates[i % crowdTemplates.length];
    const sil = setupCultist(
      tpl,
      2.22,
      0.91 + (i % 4) * 0.045,
      silhouetteMat,
      ['creepy_walk'],
    );
    attachCultistGear(sil, false);
    sil.root.visible = false;
    portalSilhouettes.push(sil);
  }

  // CrowdBricks GPU-instanced 36 eerie silhouettes (4 draw calls) for Shots 11-12 Dark Portal emergence
  const crowdBricks = new CrowdBricksSystem({
    agentCount: 36,
    ringRadiusMinM: 4.6,
    ringRadiusMaxM: 13.5,
    silhouetteHeightM: 1.74,
    fogTint: '#161f18',
    portalCenter: [0, 0, -24.5],
    arenaBounds: { halfX: 11.5, minZ: -32.0, maxZ: 22.0 },
  });
  crowdBricks.group.visible = false;
  scene.add(crowdBricks.group);
  let lastCrowdEvalT = -1;

  // Register Jolt SixDOFConstraint pendulum mirror for Justice Lady's inseparable Taraazoo
  if (joltWorld) {
    joltWorld.createPropConstraint({
      entityId: 'jl_taraazoo',
      anchorPosition: [0, 1.32, -5.0],
      armLengthM: 0.42,
      propMassKg: 1.15,
      collisionRadiusM: 0.11,
      swingDamping: 1.8,
    });
  }
  const _taraazooAnchorPos = new THREE.Vector3();

  // Beat 1 (Shot 04): Detached single iron "placed nail" pinched in Crawler's left fingers -> transferred to JL's scalp!
  const crawlerPlacedNail = new THREE.Mesh(nailGeo, forgedIronMat);
  crawlerPlacedNail.name = 'CrawlerPlacedNail';
  crawlerPlacedNail.scale.set(1.18, 1.28, 1.18);
  crawlerPlacedNail.visible = false;
  scene.add(crawlerPlacedNail);

  // Beat 5 (Shot 12): Prominent pinched iron nail held up in Finisher's left fingers during two-hand pantomime
  const finisherPinchedNail = new THREE.Mesh(nailGeo, forgedIronMat);
  finisherPinchedNail.name = 'FinisherPinchedNail';
  finisherPinchedNail.scale.set(1.22, 1.32, 1.22);
  finisherPinchedNail.rotation.set(Math.PI * 0.52, 0.0, 0.14);
  finisherPinchedNail.position.set(0.02, 0.09, 0.04);
  finisherPinchedNail.visible = false;
  if (cultists.finisher.bones['LeftHand']) {
    cultists.finisher.bones['LeftHand'].add(finisherPinchedNail);
  }

  // 18 Rusty iron nails slipping deterministically from the Weird One's left hand in Shot 06
  const weirdDropCount = 18;
  const weirdDroppedNails = new THREE.InstancedMesh(nailGeo, forgedIronMat, weirdDropCount);
  weirdDroppedNails.frustumCulled = false;
  weirdDroppedNails.visible = false;
  scene.add(weirdDroppedNails);

  // Reusable scratch objects (zero per-frame GC allocations)
  const _dummy = new THREE.Object3D();
  const _deltaQ = new THREE.Quaternion();
  const _parentWorldQ = new THREE.Quaternion();
  const _hipsWorldPos = new THREE.Vector3();
  const _headWorldPos = new THREE.Vector3();
  const _liveCrownPos = new THREE.Vector3();
  const _liveHeadPos = new THREE.Vector3();
  const _liveHeadQuat = new THREE.Quaternion();
  const _knotWorldPos = new THREE.Vector3();
  const _weirdPullHandPos = new THREE.Vector3();
  const _nailTargetPos = new THREE.Vector3();
  const _axisX = new THREE.Vector3(1, 0, 0);
  const _axisY = new THREE.Vector3(0, 1, 0);
  const _axisZ = new THREE.Vector3(0, 0, 1);

  const _spineState: CoupledSpineJhatkaState = {
    headPitch: 0,
    headRoll: 0,
    neckPitch: 0,
    spine2Pitch: 0,
    spine1Pitch: 0,
    leftShoulderDrop: 0,
    leftArmRecoil: 0,
    taraazooWave: 0,
    hyperventilation: 0,
    breathHeave: 0,
    taraazooArmDrag: 0,
  };

  /** Resolve exact clip time using extracted Mixamo root-motion curve or impact sync! */
  const resolveClipTime = (
    actor: RiggedActor,
    clipKey: AnyAnimKey,
    fallbackTime: number,
    travelDist: number,
    strikeDelta: number | null,
  ): number => {
    const clip = actor.clips[clipKey];
    if (!clip) return 0;
    const dur = Math.max(0.05, clip.duration);
    const meta = actor.retargeted[clipKey];

    if (clipKey === 'hammer_smash' && strikeDelta !== null) {
      const impactT = meta ? meta.strikeImpactTime : dur * 0.48;
      return THREE.MathUtils.clamp(impactT + strikeDelta, 0, dur - 0.01);
    }
    if ((clipKey === 'crawl' || clipKey === 'creepy_walk' || clipKey === 'sprint') && meta) {
      return sampleRootMotionClipTime(meta.rootMotion, travelDist);
    }
    if (
      clipKey === 'stand_up' ||
      clipKey === 'death_collapse' ||
      clipKey === 'crawler_ritual' ||
      clipKey === 'weird_touch_push' ||
      clipKey === 'weird_patti_rip' ||
      clipKey === 'finisher_gesture'
    ) {
      return THREE.MathUtils.clamp(fallbackTime, 0, dur - 0.01);
    }
    return ((fallbackTime % dur) + dur) % dur;
  };

  /**
   * Deterministically evaluate primary + optional secondary clip blend directly onto bones
   * (zero AnimationMixer cache-skip bugs on paused/scrubbed frames!).
   */
  const applyBlendedClips = (
    actor: RiggedActor,
    primaryKey: AnyAnimKey,
    primaryTime: number,
    secondaryKey: AnyAnimKey | null,
    secondaryTime: number,
    blendWeight: number,
  ) => {
    for (let i = 0; i < actor.restPoses.length; i++) {
      const rp = actor.restPoses[i];
      rp.bone.position.copy(rp.pos);
      rp.bone.quaternion.copy(rp.quat);
    }

    const primaryClip = actor.clips[primaryKey];
    if (primaryClip) {
      evaluateRetargetedClipOntoBones(primaryClip, primaryTime, actor.bones, 1.0);
    }

    const w2 = secondaryKey && secondaryKey !== primaryKey ? THREE.MathUtils.clamp(blendWeight, 0, 1) : 0;
    if (w2 > 0.001 && secondaryKey) {
      const secondaryClip = actor.clips[secondaryKey];
      if (secondaryClip) {
        evaluateRetargetedClipOntoBones(secondaryClip, secondaryTime, actor.bones, w2);
      }
    }
  };

  const getJusticeLadyCrownWorldPos = (out: THREE.Vector3): THREE.Vector3 => {
    jlRoot.updateMatrixWorld(true);
    return crownAnchor.getWorldPosition(out);
  };

  // ============================================================================
  // MASTER DETERMINISTIC CHARACTER UPDATE (MODULES 1, 2 & 3 INTEGRATED)
  // ============================================================================
  const update = (
    jlState: JusticeLadyState,
    cultStates: Record<CultistState['id'], CultistState>,
    portalSilhouettesProgress: number,
    t: number,
    stepInsideCameraPos?: THREE.Vector3 | null,
  ) => {
    // --------------------------------------------------------------------------
    // 1. ANNY JUSTICE LADY (Retargeted Mixamo + Coupled Cervical-Spine Jhatka + Beat 4 + Facial Basis)
    // --------------------------------------------------------------------------
    jlRoot.position.set(jlState.position.x, jlState.position.y, jlState.position.z);
    jlRoot.rotation.set(0, jlState.rotationY, 0);

    const jlPrimaryT = resolveClipTime(
      justiceLady,
      jlState.clip,
      jlState.clipTime,
      jlState.travelDistance,
      null,
    );
    const jlSecondaryT = jlState.secondaryClip
      ? resolveClipTime(
          justiceLady,
          jlState.secondaryClip,
          jlState.secondaryClipTime,
          jlState.travelDistance,
          null,
        )
      : 0;

    applyBlendedClips(
      justiceLady,
      jlState.clip,
      jlPrimaryT,
      jlState.secondaryClip,
      jlSecondaryT,
      jlState.blendWeight,
    );

    // While seated on the monolith throne (standProgress < 0.65), keep her perched squarely atop the throne block;
    // once rising/walking/collapsing, clamp lowest joint smoothly onto y = 0.0 so feet & fallen body kiss their reflection!
    const standClampWeight = THREE.MathUtils.smoothstep(jlState.standProgress, 0.65, 1.0);
    if (standClampWeight > 0.001) {
      const jlCorrectionY = computeGroundContactCorrectionY(
        jlRoot,
        justiceLady.bones,
        0.0,
        justiceLady.soleOffset,
      );
      jlRoot.position.y += THREE.MathUtils.clamp(jlCorrectionY, -0.45, 0.65) * standClampWeight;
    }

    // Module 1: Coupled Damped Cervical-Spine Jhatka + Heavy Snoring-to-Fear Breath + Beat 4
    evaluateCoupledSpineJhatka(t, jlState.dead, jlState.screamIntensity, _spineState);
    const jlBeat4 = evaluateJlRisePointCollapse(
      t,
      jlState.standProgress,
      jlState.pointingAmount,
      jlState.dead,
    );

    const jlSpine1 = justiceLady.bones['Spine1'];
    const jlSpine2 = justiceLady.bones['Spine2'];
    const jlHead = justiceLady.bones['Head'];
    const jlNeck = justiceLady.bones['Neck'];
    const jlRightArm = justiceLady.bones['RightArm'];
    const jlRightForeArm = justiceLady.bones['RightForeArm'];
    const jlLeftShoulder = justiceLady.bones['LeftShoulder'];

    if (!jlState.dead) {
      // Mid-spine compression wave + Beat 4 forward torso weight-shift rising off monolith throne
      if (jlSpine1) {
        _deltaQ.setFromAxisAngle(_axisX, _spineState.spine1Pitch + jlBeat4.torsoForwardShift);
        jlSpine1.quaternion.multiply(_deltaQ);
      }

      // Upper thoracic heavy snoring / anticipatory hyperventilation + coupled jhatka recoil
      if (jlSpine2) {
        const chestPitch = _spineState.breathHeave + _spineState.spine2Pitch;
        _deltaQ.setFromAxisAngle(_axisX, chestPitch);
        jlSpine2.quaternion.multiply(_deltaQ);
      }

      // Cervical Neck lag wave (32ms behind Head)
      if (jlNeck) {
        _deltaQ.setFromAxisAngle(_axisX, _spineState.neckPitch - jlState.screamIntensity * 0.14);
        jlNeck.quaternion.multiply(_deltaQ);
      }

      // Head: coupled damped jhatka whip + Shot 09 anguish head throw-back & tremor
      if (jlHead) {
        const screamBack = -jlState.screamIntensity * 0.36;
        const tremor =
          Math.sin(t * 38.0) * 0.016 * (0.35 + _spineState.hyperventilation * 1.4 + jlState.screamIntensity * 2.5);
        _deltaQ.setFromAxisAngle(_axisX, _spineState.headPitch + screamBack + tremor);
        jlHead.quaternion.multiply(_deltaQ);
        _deltaQ.setFromAxisAngle(_axisZ, _spineState.headRoll);
        jlHead.quaternion.multiply(_deltaQ);
      }

      // Shot 08 (Beat 4): Pointing right arm cleanly toward the towering 21.6m Planetary Eclipse
      // When composable MotionBricks are loaded, let `jl_right_point_eclipse` brick own the right-arm track!
      const hasRightArmBrick =
        Boolean(motionBricks?.getBricksForActor('justice_lady').some((b) => b.track === 'rightArm'));
      if (!hasRightArmBrick) {
        if (jlRightArm && jlBeat4.rightArmPoint > 0.01) {
          _deltaQ.setFromAxisAngle(_axisX, -jlBeat4.rightArmPoint * 1.22);
          jlRightArm.quaternion.multiply(_deltaQ);
          _deltaQ.setFromAxisAngle(_axisY, jlBeat4.rightArmPoint * 0.18);
          jlRightArm.quaternion.multiply(_deltaQ);
        }
        if (jlRightForeArm && jlBeat4.rightArmPoint > 0.01) {
          _deltaQ.setFromAxisAngle(_axisX, -jlBeat4.rightArmPoint * 0.16);
          jlRightForeArm.quaternion.multiply(_deltaQ);
        }
      }

      // Perpetual heavy iron Taraazoo weight drag on LeftShoulder
      if (jlLeftShoulder) {
        _deltaQ.setFromAxisAngle(_axisZ, _spineState.leftShoulderDrop);
        jlLeftShoulder.quaternion.multiply(_deltaQ);
      }

      // Layer composable MotionBricks tracks (`torsoHead`, `leftArm`, `rightArm`, + custom `.bvh` bricks)
      if (motionBricks) {
        motionBricks.evaluateActor('justice_lady', t, justiceLady.bones, justiceLady.clips, {
          onlyOverlayTracks: true,
          useInertializer: true,
        });
      }
    }

    // Optional offline-baked PhysSkin secondary soft-tissue inertia (0-cost no-op when absent)
    jlPhysSkin.applyAtTime(justiceLady.model, t, 1.0 + _spineState.hyperventilation * 0.45);
    // Optional ARKit-52 face track or live CharBaby facial preview
    if (arkitTracks.has('justice_lady')) {
      const faceTrack = arkitTracks.get('justice_lady')!;
      justiceLady.model.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh && m.morphTargetDictionary) {
          applyArkitMorphFrame(m, faceTrack, t);
        }
      });
    } else if (arkitPreviewWeights.has('justice_lady')) {
      applyArkitWeightsToRoot(justiceLady.model, arkitPreviewWeights.get('justice_lady')!);
    }

    // Update world matrices after spine jhatka so Taraazoo, Train, Patti & Sparks align 100%!
    jlRoot.updateMatrixWorld(true);

    // Snapshot Justice Lady's exact live crown, head, and rear patti-knot world coordinates
    crownAnchor.getWorldPosition(_liveCrownPos);
    if (jlHead) {
      jlHead.getWorldPosition(_liveHeadPos);
      jlHead.getWorldQuaternion(_liveHeadQuat);
      _knotWorldPos
        .set(0, 0.088, -0.118)
        .applyQuaternion(_liveHeadQuat)
        .add(_liveHeadPos);
    } else {
      _liveHeadPos.copy(_liveCrownPos);
      _liveHeadQuat.identity();
      _knotWorldPos.copy(_liveCrownPos).add(new THREE.Vector3(0, -0.05, -0.12));
    }

    // Refresh live AutoCharacterHull capsules & solid throne state before prop/cloth collision
    if (physicalSet) {
      physicalSet.setThroneActive(t < 123.5);
      physicalSet.world.updateAllCharacterHulls();
      if (joltWorld) {
        const jlHull = physicalSet.world.getCharacterHull('justice_lady');
        if (jlHull) joltWorld.syncCharacterHullCapsules('justice_lady', jlHull);
      }
    }

    // Gravity-stabilize the inseparable Taraazoo weighing scale under true world -Y + coupled spine wave!
    if (taraazoo.root.parent) {
      taraazoo.root.parent.getWorldQuaternion(_parentWorldQ);
      taraazoo.pendulum.quaternion.copy(_parentWorldQ).invert();
      const totalSwing = jlState.taraazooSwing + _spineState.taraazooWave;
      _deltaQ.setFromAxisAngle(_axisZ, totalSwing);
      taraazoo.pendulum.quaternion.multiply(_deltaQ);
      _deltaQ.setFromAxisAngle(_axisX, totalSwing * 0.45);
      taraazoo.pendulum.quaternion.multiply(_deltaQ);

      if (joltWorld) {
        taraazoo.pendulum.getWorldPosition(_taraazooAnchorPos);
        const joltPendulum = joltWorld.updatePropConstraintAnchor('jl_taraazoo', [
          _taraazooAnchorPos.x,
          _taraazooAnchorPos.y,
          _taraazooAnchorPos.z,
        ]);
        if (joltPendulum && Math.abs(t - lastCrowdEvalT) > 0.0005 && Math.abs(t - lastCrowdEvalT) < 0.1) {
          taraazoo.pendulum.rotateZ(THREE.MathUtils.clamp(joltPendulum.tiltZ * 0.14, -0.18, 0.18));
          taraazoo.pendulum.rotateX(THREE.MathUtils.clamp(joltPendulum.tiltX * 0.14, -0.18, 0.18));
        }
      }

      taraazoo.beamGroup.rotation.z = jlState.taraazooTilt + _spineState.taraazooWave * 0.45;
      taraazoo.leftPan.rotation.z = -(jlState.taraazooTilt + _spineState.taraazooWave * 0.45);
      taraazoo.rightPan.rotation.z = -(jlState.taraazooTilt + _spineState.taraazooWave * 0.45);

      // Physical anti-clip guard: deflect iron pans smoothly off JL's live AutoCharacterHull thighs/torso & monolith throne!
      if (physicalSet) {
        resolveTaraazooAntiClip(
          physicalSet.world,
          taraazoo,
          'justice_lady',
          physicalSet.taraazooState,
          1 / 60,
        );
      }
    }

    // Snapshot waist anchor for NeDO 4.85m sweeping Saari train
    if (justiceLady.bones['Spine']) {
      justiceLady.bones['Spine'].getWorldPosition(_hipsWorldPos);
    } else {
      _hipsWorldPos.set(jlRoot.position.x, jlRoot.position.y + 0.92, jlRoot.position.z);
    }

    // 36 Cascading loose nails raining off her crown onto the mirror sea in Shot 08
    if (jlState.nailsCascading > 0.01) {
      cascadingNails.visible = true;
      crownAnchor.getWorldPosition(_headWorldPos);
      for (let i = 0; i < cascadeCount; i++) {
        const dropStart = 118.4 + (i / cascadeCount) * 7.5;
        const dt = t - dropStart;
        if (dt < 0) {
          _dummy.scale.setScalar(0.0001);
        } else {
          const ang = i * 2.3999;
          const rad = 0.24 + (i % 7) * 0.12;
          const yFall = Math.max(0.02, _headWorldPos.y - 4.9 * dt * dt);
          const bounce =
            dt > 0.56 && dt < 0.92
              ? Math.abs(Math.sin((dt - 0.56) * 18.0)) * 0.08 * (1 - (dt - 0.56) / 0.36)
              : 0;
          _dummy.position.set(
            _headWorldPos.x + Math.cos(ang) * rad * Math.min(1.6, dt * 1.1),
            yFall + bounce,
            _headWorldPos.z + Math.sin(ang) * rad * Math.min(1.6, dt * 1.1),
          );
          _dummy.rotation.set(yFall <= 0.025 ? Math.PI / 2 : dt * 6.5, ang, 0.35);
          _dummy.scale.setScalar(0.82);
        }
        _dummy.updateMatrix();
        cascadingNails.setMatrixAt(i, _dummy.matrix);
      }
      cascadingNails.instanceMatrix.needsUpdate = true;
    } else {
      cascadingNails.visible = false;
    }

    // --------------------------------------------------------------------------
    // 2. ALL 8 FOREGROUND HAMMERING CULTISTS (Clean Retargeted Mixamo + Optional Custom Mocap Slots!)
    //    NO broken arm IK, NO propeller hammer rotation, NO fake W1_STYLE puppet twitching!
    // --------------------------------------------------------------------------
    const beat1Crawler = evaluateCrawlerNailPlacement(t);
    const beat5Finisher = evaluateFinisherTwoHandGesture(t);

    (Object.keys(cultists) as CultistState['id'][]).forEach((id) => {
      const actor = cultists[id];
      const st = cultStates[id];
      actor.root.visible = st.visible;
      if (!st.visible) return;

      actor.root.position.set(st.position.x, st.position.y, st.position.z);
      actor.root.rotation.set(0, st.rotationY, 0);

      // Optional drop-in custom acting mocap override when dropped into public/jlassets/anims/
      let primaryKey: AnyAnimKey = st.clip;
      let primaryFallbackTime = st.clipTime;
      let secondaryKey: AnyAnimKey | null = st.secondaryClip;
      let secondaryFallbackTime = st.secondaryClipTime;
      let blendW = st.blendWeight;

      if (id === 'crawler' && actor.clips.crawler_ritual && t >= 51.6 && t <= 56.4) {
        primaryKey = 'crawler_ritual';
        primaryFallbackTime = t - 51.6;
        secondaryKey = null;
        blendW = 0;
      } else if (id === 'weird' && actor.clips.weird_touch_push && t >= 94.5 && t <= 117.5) {
        primaryKey = 'weird_touch_push';
        primaryFallbackTime = t - 94.5;
        secondaryKey = null;
        blendW = 0;
      } else if (id === 'weird' && actor.clips.weird_patti_rip && t >= 136.5 && t <= 142.2) {
        primaryKey = 'weird_patti_rip';
        primaryFallbackTime = t - 136.5;
        secondaryKey = null;
        blendW = 0;
      } else if (id === 'finisher' && actor.clips.finisher_gesture && t >= 173.8) {
        primaryKey = 'finisher_gesture';
        primaryFallbackTime = t - 173.8;
        secondaryKey = null;
        blendW = 0;
      }

      const primaryT = resolveClipTime(
        actor,
        primaryKey,
        primaryFallbackTime,
        st.travelDistance,
        primaryKey === 'hammer_smash' ? st.strikeDelta : null,
      );
      const secondaryT = secondaryKey
        ? resolveClipTime(actor, secondaryKey, secondaryFallbackTime, st.travelDistance, null)
        : 0;

      applyBlendedClips(actor, primaryKey, primaryT, secondaryKey, secondaryT, blendW);

      // Lowest-joint ground contact clamp: crawling palms & running boots kiss their reflections!
      const correctionY = computeGroundContactCorrectionY(
        actor.root,
        actor.bones,
        0.0,
        actor.soleOffset,
      );
      actor.root.position.y += THREE.MathUtils.clamp(correctionY, -0.5, 0.65);

      const cSpine2 = actor.bones['Spine2'];
      const cHead = actor.bones['Head'];

      if (id === 'finisher') {
        finisherPinchedNail.visible = beat5Finisher.leftNailRaise > 0.08;
      }

      if (cSpine2) {
        const breathPitch = st.frozenInAwe ? -0.04 : Math.sin(t * 2.4 + st.position.x) * 0.025;
        _deltaQ.setFromAxisAngle(_axisX, breathPitch);
        cSpine2.quaternion.multiply(_deltaQ);
      }

      if (cHead && st.frozenInAwe) {
        _deltaQ.setFromAxisAngle(_axisX, -0.14);
        cHead.quaternion.multiply(_deltaQ);
      }

      // Layer composable MotionBricks tracks (`torsoHead`, `leftArm`, `rightArm`, custom `.bvh`) onto cultists
      if (motionBricks) {
        motionBricks.evaluateActor(`cultist_${id}`, t, actor.bones, actor.clips, {
          onlyOverlayTracks: true,
          useInertializer: true,
        });
      }
    });

    // --------------------------------------------------------------------------
    // CROWN-SEATED SINGLE NAIL (Shot 04 — t = 54.4..57.5s):
    // Seated cleanly upright on Justice Lady's crown dome and driven 7.5cm down at t = 55.2s!
    // --------------------------------------------------------------------------
    if (t >= 54.4 && t <= 57.5 && cultists.crawler.root.visible) {
      crawlerPlacedNail.visible = true;
      _nailTargetPos.set(
        _liveCrownPos.x - 0.02,
        _liveCrownPos.y + 0.19 - beat1Crawler.hammeredDepth * 0.075,
        _liveCrownPos.z + 0.015,
      );
      crawlerPlacedNail.position.copy(_nailTargetPos);
      crawlerPlacedNail.rotation.set(Math.PI, 0.22, 0.05);
    } else {
      crawlerPlacedNail.visible = false;
    }

    // --------------------------------------------------------------------------
    // SNAPSHOT WEIRD ONE'S ANIMATED LEFT HAND FOR NeDO BLACK PATTI RIP (Shot 09)
    // --------------------------------------------------------------------------
    const weirdLHand = cultists.weird.bones['LeftHand'];
    if (cultists.weird.root.visible && weirdLHand && t >= 137.0 && t <= 145.0) {
      cultists.weird.root.updateMatrixWorld(true);
      weirdLHand.getWorldPosition(_weirdPullHandPos);
    } else {
      const backX = -Math.sin(jlState.rotationY);
      const backZ = -Math.cos(jlState.rotationY);
      _weirdPullHandPos.set(
        _knotWorldPos.x + backX * 0.65,
        _knotWorldPos.y,
        _knotWorldPos.z + backZ * 0.65,
      );
    }

    // --------------------------------------------------------------------------
    // 3. 10 CONFUSED ROAMING DARK PORTAL CULTISTS (Shots 11-12 + [E] Step Inside Tracking!)
    // --------------------------------------------------------------------------
    const showPortalCrowd = portalSilhouettesProgress > 0.005;
    if (showPortalCrowd) {
      const crowdStates = evaluateConfusedCrowd(
        t,
        { x: jlState.position.x, z: jlState.position.z },
        { x: cultStates.finisher.position.x, z: cultStates.finisher.position.z },
        { x: cultStates.witness.position.x, z: cultStates.witness.position.z },
        stepInsideCameraPos ? { x: stepInsideCameraPos.x, z: stepInsideCameraPos.z } : null,
      );

      for (let i = 0; i < portalSilhouettes.length; i++) {
        const sil = portalSilhouettes[i];
        const ag = crowdStates[i];
        sil.root.visible = ag.visible;
        if (!ag.visible) continue;

        sil.root.position.set(ag.x, 0, ag.z);
        sil.root.rotation.set(0, ag.headingYaw, 0);

        const walkT = resolveClipTime(sil, 'creepy_walk', t, ag.travelDistance, null);
        applyBlendedClips(sil, 'creepy_walk', walkT, null, 0, 0);
        const corrY = computeGroundContactCorrectionY(sil.root, sil.bones, 0.0, sil.soleOffset);
        sil.root.position.y += THREE.MathUtils.clamp(corrY, -0.45, 0.65);

        const sSpine2 = sil.bones['Spine2'];
        const sHead = sil.bones['Head'];
        const sNeck = sil.bones['Neck'];

        if (sSpine2 && Math.abs(ag.torsoPlayerTurn) > 0.001) {
          _deltaQ.setFromAxisAngle(_axisY, ag.torsoPlayerTurn);
          sSpine2.quaternion.multiply(_deltaQ);
        }
        if (sNeck) {
          _deltaQ.setFromAxisAngle(_axisY, ag.headYaw * 0.38);
          sNeck.quaternion.multiply(_deltaQ);
        }
        if (sHead) {
          _deltaQ.setFromAxisAngle(_axisY, ag.headYaw * 0.62);
          sHead.quaternion.multiply(_deltaQ);
          _deltaQ.setFromAxisAngle(_axisX, ag.headPitch);
          sHead.quaternion.multiply(_deltaQ);
        }
      }
    } else {
      for (let i = 0; i < portalSilhouettes.length; i++) {
        portalSilhouettes[i].root.visible = false;
      }
    }

    // Update 36-agent CrowdBricks GPU-instanced Dark Portal silhouettes across Shots 11-12
    const crowdBricksEnvelope = Math.max(
      portalSilhouettesProgress,
      t >= 146.0 ? Math.min(1, (t - 146.0) / 4.0) : 0,
    );
    const crowdDt =
      lastCrowdEvalT >= 0 && Math.abs(t - lastCrowdEvalT) > 0.0005 && Math.abs(t - lastCrowdEvalT) < 0.2
        ? Math.abs(t - lastCrowdEvalT)
        : 1 / 60;
    lastCrowdEvalT = t;
    const focusPt: [number, number, number] = stepInsideCameraPos
      ? [stepInsideCameraPos.x, 0, stepInsideCameraPos.z]
      : [cultStates.finisher.position.x, 0, cultStates.finisher.position.z];
    crowdBricks.update(t, crowdDt, crowdBricksEnvelope, focusPt);

    // --------------------------------------------------------------------------
    // 4. Weird One's slipping rusty iron nails in Shot 06
    // --------------------------------------------------------------------------
    const weirdSt = cultStates.weird;
    if (t >= 83.0 && t <= 104.0 && weirdSt.visible) {
      weirdDroppedNails.visible = true;
      for (let i = 0; i < weirdDropCount; i++) {
        const dropT = 83.5 + (i / weirdDropCount) * 9.5;
        const dt = t - dropT;
        if (dt < 0) {
          _dummy.scale.setScalar(0.0001);
        } else {
          const frac = i / weirdDropCount;
          const dropX = THREE.MathUtils.lerp(-4.0, 0.25, frac) + Math.sin(i * 5.2) * 0.22;
          const dropZ = THREE.MathUtils.lerp(-8.4, -1.1, frac) + Math.cos(i * 4.3) * 0.22;
          const yFall = Math.max(0.02, 1.05 - 4.9 * dt * dt);
          const bounce =
            dt > 0.46 && dt < 0.8
              ? Math.abs(Math.sin((dt - 0.46) * 16.0)) * 0.09 * (1 - (dt - 0.46) / 0.34)
              : 0;
          _dummy.position.set(dropX, yFall + bounce, dropZ);
          _dummy.rotation.set(yFall <= 0.025 ? Math.PI / 2 : dt * 5.0, i * 1.4, 0.3);
          _dummy.scale.setScalar(0.8);
        }
        _dummy.updateMatrix();
        weirdDroppedNails.setMatrixAt(i, _dummy.matrix);
      }
      weirdDroppedNails.instanceMatrix.needsUpdate = true;
    } else {
      weirdDroppedNails.visible = false;
    }
  };

  // Track previous-frame foot/hand world positions & collect live neural fluid impulses
  const prevJointPos = new Map<string, THREE.Vector3>();
  const _jointPos = new THREE.Vector3();
  const activeNailImpulses: FluidImpulse[] = [];

  const getFloorContactImpulses = (t: number): FluidImpulse[] => {
    const out: FluidImpulse[] = [];
    const inMirrorSea = t >= 114.0;

    const sampleActorContacts = (
      keyPrefix: string,
      actor: RiggedActor,
      strengthScale: number,
      contactKind: FloorContactKind,
    ) => {
      if (!actor.root.visible) return;
      actor.root.updateMatrixWorld(true);
      for (const boneName of ['LeftFoot', 'RightFoot', 'LeftHand', 'RightHand'] as const) {
        const b = actor.bones[boneName];
        if (!b) continue;
        b.getWorldPosition(_jointPos);
        const key = `${keyPrefix}:${boneName}`;
        const prev = prevJointPos.get(key);
        if (_jointPos.y < 0.24) {
          let speed = 0.25;
          if (prev) {
            const dx = _jointPos.x - prev.x;
            const dz = _jointPos.z - prev.z;
            speed = Math.min(1.0, Math.hypot(dx, dz) * 14.0);
          }
          if (speed > 0.04 || boneName.endsWith('Foot')) {
            out.push({
              worldX: _jointPos.x,
              worldZ: _jointPos.z,
              strength: (0.14 + speed * 0.26) * strengthScale,
              radius: boneName.endsWith('Hand') ? 0.32 : 0.42,
              bloodSwirl: keyPrefix === 'finisher' ? 0.85 : 0.35,
              actorId: keyPrefix,
              contactKind,
            });
          }
        }
        if (!prev) {
          prevJointPos.set(key, _jointPos.clone());
        } else {
          prev.copy(_jointPos);
        }
      }
    };

    // Sample Justice Lady footsteps while walking/collapsing
    if (t >= 115.0) {
      sampleActorContacts('jl', justiceLady, 1.0, inMirrorSea ? 'wade' : 'walk');
    }

    // Sample all visible cultists with screenplay-accurate gait acoustic kinds
    (Object.keys(cultists) as CultistState['id'][]).forEach((id) => {
      let kind: FloorContactKind = inMirrorSea ? 'wade' : 'walk';
      if (id === 'crawler') kind = 'crawl';
      else if (id === 'sprinter') kind = 'sprint';
      else if (id === 'finisher') kind = 'wade';
      sampleActorContacts(id, cultists[id], id === 'sprinter' || id === 'finisher' ? 1.25 : 0.9, kind);
    });

    // Sample active Confused Portal Crowd silhouettes wading through mirror sea in Shots 11-12
    for (let i = 0; i < portalSilhouettes.length; i += 2) {
      if (portalSilhouettes[i].root.visible) {
        sampleActorContacts(`crowd_${i}`, portalSilhouettes[i], 0.65, 'wade');
      }
    }

    // Include falling nail bounce splashes (Shot 06 Weird One + Shot 08 Justice Lady crown nails)
    for (let i = 0; i < activeNailImpulses.length; i++) {
      out.push(activeNailImpulses[i]);
    }

    return out;
  };

  const originalUpdate = update;
  const wrappedUpdate: FilmCharacters['update'] = (
    jlState,
    cultStates,
    portalSilhouettesProgress,
    t,
    stepInsideCameraPos,
  ) => {
    originalUpdate(jlState, cultStates, portalSilhouettesProgress, t, stepInsideCameraPos);

    // Record exact falling-nail water splash impacts for this timestamp
    activeNailImpulses.length = 0;
    if (jlState.nailsCascading > 0.01) {
      crownAnchor.getWorldPosition(_headWorldPos);
      for (let i = 0; i < cascadeCount; i++) {
        const dropStart = 118.4 + (i / cascadeCount) * 7.5;
        const dt = t - dropStart;
        if (dt >= 0.48 && dt <= 0.68) {
          const ang = i * 2.3999;
          const rad = 0.24 + (i % 7) * 0.12;
          activeNailImpulses.push({
            worldX: _headWorldPos.x + Math.cos(ang) * rad * Math.min(1.6, dt * 1.1),
            worldZ: _headWorldPos.z + Math.sin(ang) * rad * Math.min(1.6, dt * 1.1),
            strength: 0.24,
            radius: 0.26,
            actorId: 'jl_nails',
            contactKind: 'nail',
          });
        }
      }
    }
    if (t >= 83.0 && t <= 104.0 && cultStates.weird.visible) {
      for (let i = 0; i < weirdDropCount; i++) {
        const dropT = 83.5 + (i / weirdDropCount) * 9.5;
        const dt = t - dropT;
        if (dt >= 0.42 && dt <= 0.62) {
          const frac = i / weirdDropCount;
          activeNailImpulses.push({
            worldX: THREE.MathUtils.lerp(-4.0, 0.25, frac) + Math.sin(i * 5.2) * 0.22,
            worldZ: THREE.MathUtils.lerp(-8.4, -1.1, frac) + Math.cos(i * 4.3) * 0.22,
            strength: 0.22,
            radius: 0.24,
            actorId: 'weird_nails',
            contactKind: 'nail',
          });
        }
      }
    }
  };

  const _occluderPos = new THREE.Vector3();
  const occluderOrder: CultistState['id'][] = [
    'finisher',
    'weird',
    'crawler',
    'walker',
    'sprinter',
    'relentlessA',
    'relentlessB',
    'witness',
  ];

  const getActiveActorOccluders = (): RcActorOccluder[] => {
    const out: RcActorOccluder[] = [];
    // Slot 0: Justice Lady torso/hips occluder
    const jlCenterBone = justiceLady.bones['Spine'] ?? justiceLady.bones['Hips'];
    if (jlCenterBone) {
      jlCenterBone.getWorldPosition(_occluderPos);
      out.push({ x: _occluderPos.x, y: Math.max(0.45, _occluderPos.y), z: _occluderPos.z, radius: 0.62 });
    } else {
      out.push({
        x: justiceLady.root.position.x,
        y: Math.max(0.45, justiceLady.root.position.y + 0.9),
        z: justiceLady.root.position.z,
        radius: 0.62,
      });
    }

    // Up to 5 active foreground hammering cultist occluders
    for (let i = 0; i < occluderOrder.length && out.length < 6; i++) {
      const actor = cultists[occluderOrder[i]];
      if (!actor.root.visible) continue;
      const b = actor.bones['Spine'] ?? actor.bones['Hips'];
      if (b) {
        b.getWorldPosition(_occluderPos);
        out.push({ x: _occluderPos.x, y: Math.max(0.4, _occluderPos.y), z: _occluderPos.z, radius: 0.54 });
      } else {
        out.push({
          x: actor.root.position.x,
          y: Math.max(0.4, actor.root.position.y + 1.0),
          z: actor.root.position.z,
          radius: 0.54,
        });
      }
    }
    return out;
  };

  const getJusticeLadyHeadWorldPos = (out: THREE.Vector3): THREE.Vector3 => {
    return out.copy(_liveHeadPos);
  };

  const getHyperventilation = (): number => _spineState.hyperventilation;

  const fillNedoClothInput: FilmCharacters['fillNedoClothInput'] = (
    out,
    jlState,
    cultStates,
    worldState,
    throneVisible,
    t,
    dt,
  ) => {
    out.t = t;
    out.dt = dt;
    out.jlWaistPos.copy(_hipsWorldPos);
    out.jlFacingYaw = jlState.rotationY;
    out.jlStandProgress = jlState.standProgress;
    out.jlDead = jlState.dead;
    out.jlSaariWind = jlState.saariWind;
    out.jlHeadPos.copy(_liveHeadPos);
    out.jlHeadQuat.copy(_liveHeadQuat);
    out.weirdPullHandPos.copy(_weirdPullHandPos);
    out.throneVisible = throneVisible;
    out.screamIntensity = worldState.screamIntensity;
    out.eclipseMix = worldState.eclipseMix;

    // Feed live AutoCharacterHull capsules directly into NeDO cloth solver!
    const jlHull = physicalSet?.world.getCharacterHull('justice_lady');
    const torsoCap = jlHull?.getCapsule('pelvis_torso');
    const leftThighCap = jlHull?.getCapsule('left_thigh');
    const leftShinCap = jlHull?.getCapsule('left_shin');
    const rightThighCap = jlHull?.getCapsule('right_thigh');
    const rightShinCap = jlHull?.getCapsule('right_shin');

    if (torsoCap?.active) {
      out.jlTorsoA.copy(torsoCap.a);
      out.jlTorsoB.copy(torsoCap.b);
    } else if (justiceLady.bones['Hips'] && justiceLady.bones['Spine2']) {
      justiceLady.bones['Hips'].getWorldPosition(out.jlTorsoA);
      justiceLady.bones['Spine2'].getWorldPosition(out.jlTorsoB);
    } else {
      out.jlTorsoA.set(jlRoot.position.x, jlRoot.position.y + 0.85, jlRoot.position.z);
      out.jlTorsoB.set(jlRoot.position.x, jlRoot.position.y + 1.40, jlRoot.position.z);
    }
    if (leftThighCap?.active && leftShinCap?.active) {
      out.jlLeftLegA.copy(leftThighCap.a);
      out.jlLeftLegB.copy(leftShinCap.b);
    } else if (justiceLady.bones['LeftUpLeg'] && justiceLady.bones['LeftFoot']) {
      justiceLady.bones['LeftUpLeg'].getWorldPosition(out.jlLeftLegA);
      justiceLady.bones['LeftFoot'].getWorldPosition(out.jlLeftLegB);
    } else {
      out.jlLeftLegA.set(jlRoot.position.x - 0.11, jlRoot.position.y + 0.82, jlRoot.position.z);
      out.jlLeftLegB.set(jlRoot.position.x - 0.11, jlRoot.position.y + 0.12, jlRoot.position.z);
    }
    if (rightThighCap?.active && rightShinCap?.active) {
      out.jlRightLegA.copy(rightThighCap.a);
      out.jlRightLegB.copy(rightShinCap.b);
    } else if (justiceLady.bones['RightUpLeg'] && justiceLady.bones['RightFoot']) {
      justiceLady.bones['RightUpLeg'].getWorldPosition(out.jlRightLegA);
      justiceLady.bones['RightFoot'].getWorldPosition(out.jlRightLegB);
    } else {
      out.jlRightLegA.set(jlRoot.position.x + 0.11, jlRoot.position.y + 0.82, jlRoot.position.z);
      out.jlRightLegB.set(jlRoot.position.x + 0.11, jlRoot.position.y + 0.12, jlRoot.position.z);
    }
    if (physicalSet) {
      physicalSet.syncDebugOverlay();
    }

    // Live hero cultist shoulder shroud anchor poses (only active when visible!)
    for (let i = 0; i < HERO_SHROUD_IDS.length; i++) {
      const id: HeroShroudId = HERO_SHROUD_IDS[i];
      const actor = cultists[id];
      const st = cultStates[id];
      const dst = out.shrouds[id];
      dst.visible = st.visible;
      if (!st.visible) continue;

      actor.root.updateMatrixWorld(true);
      const bLS = actor.bones['LeftShoulder'] ?? actor.bones['LeftArm'];
      const bRS = actor.bones['RightShoulder'] ?? actor.bones['RightArm'];
      const bSp = actor.bones['Spine2'] ?? actor.bones['Spine'];
      const bHp = actor.bones['Hips'];

      if (bLS && bRS) {
        bLS.getWorldPosition(dst.leftShoulder);
        bRS.getWorldPosition(dst.rightShoulder);
      } else {
        const rx = Math.cos(st.rotationY) * 0.22;
        const rz = -Math.sin(st.rotationY) * 0.22;
        dst.leftShoulder.set(actor.root.position.x - rx, actor.root.position.y + 1.52, actor.root.position.z - rz);
        dst.rightShoulder.set(actor.root.position.x + rx, actor.root.position.y + 1.52, actor.root.position.z + rz);
      }
      if (bSp) {
        bSp.getWorldPosition(dst.spineTop);
      } else {
        dst.spineTop.set(actor.root.position.x, actor.root.position.y + 1.45, actor.root.position.z);
      }
      if (bHp) {
        bHp.getWorldPosition(dst.hipsPos);
      } else {
        dst.hipsPos.set(actor.root.position.x, actor.root.position.y + 0.88, actor.root.position.z);
      }
      dst.facingYaw = st.rotationY;
      dst.speedBoost =
        st.clip === 'sprint'
          ? 1.0
          : st.clip === 'hammer_smash'
            ? 0.45
            : st.clip === 'crawl'
              ? 0.0
              : 0.25;
    }
  };

  // PhysSkin & ARKit-52 registries for CharBaby Character Studio & MCP
  const jlPhysSkin = createPhysSkinPlayer('justice_lady');
  const physSkinByActor = new Map<string, ReturnType<typeof createPhysSkinPlayer>>([
    ['justice_lady', jlPhysSkin],
  ]);
  const arkitPreviewWeights = new Map<string, Record<string, number>>();
  const arkitTracks = new Map<string, ArkitMorphTrack>();

  const resolveActorById = (actorId: string): RiggedActor | null => {
    if (actorId === 'justice_lady' || actorId === 'justiceLady') return justiceLady;
    const stripped = actorId.replace(/^cultist_/, '') as CultistState['id'];
    if (stripped in cultists) return cultists[stripped];
    return null;
  };

  const getCharacterRigInspection: FilmCharacters['getCharacterRigInspection'] = (actorId) => {
    const actor = resolveActorById(actorId);
    if (!actor) return null;
    const canonId = actorId === 'justiceLady' ? 'justice_lady' : actorId.startsWith('cultist_') || actorId === 'justice_lady' ? actorId : `cultist_${actorId}`;
    const boneNames = Object.keys(actor.bones).filter((k) => !k.startsWith('m_'));
    const clipNames = Object.keys(actor.clips);
    const hull = physicalSet?.world.getCharacterHull(canonId);
    const morphSet = new Set<string>();
    actor.model.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.morphTargetDictionary) {
        for (const k of Object.keys(m.morphTargetDictionary)) morphSet.add(k);
      }
    });
    return {
      actorId: canonId,
      boneCount: boneNames.length,
      boneNames,
      clipNames,
      capsuleCount: hull?.capsules.length ?? 0,
      physSkinLoaded: physSkinByActor.get(canonId)?.loaded ?? false,
      availableMorphs: Array.from(morphSet),
      sockets: actor.sockets.map((s) => ({
        name: s.name,
        boneName: s.boneName,
        basePosition: [...s.basePosition] as [number, number, number],
        offset: [...s.offset] as [number, number, number],
      })),
    };
  };

  const setCharacterSocketOffset: FilmCharacters['setCharacterSocketOffset'] = (
    actorId,
    socketName,
    offset,
  ) => {
    const actor = resolveActorById(actorId);
    if (!actor) return false;
    const sock = actor.sockets.find((s) => s.name === socketName || s.boneName === socketName);
    if (!sock) return false;
    sock.offset = [offset[0], offset[1], offset[2]];
    sock.object.position.set(
      sock.basePosition[0] + offset[0],
      sock.basePosition[1] + offset[1],
      sock.basePosition[2] + offset[2],
    );
    return true;
  };

  const setArkitPreviewWeights: FilmCharacters['setArkitPreviewWeights'] = (actorId, weights) => {
    const actor = resolveActorById(actorId);
    const canonId = actorId === 'justiceLady' ? 'justice_lady' : actorId;
    arkitPreviewWeights.set(canonId, { ...weights });
    return applyArkitWeightsToRoot(actor?.model, weights);
  };

  const setArkitFaceTrack: FilmCharacters['setArkitFaceTrack'] = (actorId, track) => {
    const canonId = actorId === 'justiceLady' ? 'justice_lady' : actorId;
    if (track) arkitTracks.set(canonId, track);
    else arkitTracks.delete(canonId);
  };

  const setPhysSkinTrack: FilmCharacters['setPhysSkinTrack'] = (actorId, track) => {
    const canonId = actorId === 'justiceLady' ? 'justice_lady' : actorId;
    let player = physSkinByActor.get(canonId);
    if (!player) {
      player = createPhysSkinPlayer(canonId, track);
      physSkinByActor.set(canonId, player);
    } else {
      player.setTrack(track);
    }
  };

  return {
    justiceLady,
    cultists,
    portalSilhouettes,
    crowdBricks,
    clothMaterials: {
      saariMat: jlSaariMat,
      pattiMat,
      shroudMat: jlSaariMat,
    },
    getJusticeLadyCrownWorldPos,
    getJusticeLadyHeadWorldPos,
    getHyperventilation,
    getCharacterRigInspection,
    setCharacterSocketOffset,
    setArkitPreviewWeights,
    setArkitFaceTrack,
    setPhysSkinTrack,
    fillNedoClothInput,
    getFloorContactImpulses,
    getActiveActorOccluders,
    update: wrappedUpdate,
    dispose: () => {
      crowdBricks.dispose();
    },
  };
}
