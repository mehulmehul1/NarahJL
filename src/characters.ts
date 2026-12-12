import * as THREE from 'three/webgpu';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import type { AssetManifest, FilmAnimKey, LoadedAnimSource } from './assets';
import type { FilmUniforms } from './shaders';
import {
  createHybridSkinnedCharcoalMaterial,
  createHybridSkinnedSaariMaterial,
  createNeuralForgedIronMaterial,
  createNeuralBlackPattiMaterial,
  createNeuralWetTearMaterial,
  createNeuralSplinteredWoodMaterial,
} from './neural/neuralMaterials';
import type { FluidImpulse } from './neural/handwiredFluid';
import type { RadianceCascades3D, RcActorOccluder } from './neural/radianceCascades3D';
import {
  evalStyleMotionMlp,
  evaluateCoupledSpineJhatka,
  evaluateCrawlerNailPlacement,
  evaluateWeirdSphereTouchPush,
  evaluateWeirdPattiRip,
  evaluateJlRisePointCollapse,
  evaluateFinisherTwoHandGesture,
  type CultistStyleId,
  type MotionResidual,
  type CoupledSpineJhatkaState,
} from './neural/neuralMotion';
import { computeJusticeLadyFacialBounds } from './neural/facialRig';
import {
  CONFUSED_CROWD_COUNT,
  evaluateConfusedCrowd,
} from './neural/confusedCrowd';
import {
  solveTwoBoneArmIK,
  evaluateCleanHammerStrikeIK,
  orientHammerWorld,
  buildDeformingPattiRibbon,
} from './neural/ikMotion';
import {
  extractSkeletonBindMap,
  retargetMixamoClipToAnny,
  sampleRootMotionClipTime,
  computeGroundContactCorrectionY,
  evaluateRetargetedClipOntoBones,
  type RetargetedClipResult,
} from './retarget';
import type { CultistState, JusticeLadyState } from './timeline';

interface BoneRestPose {
  bone: THREE.Object3D;
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
}

interface RiggedActor {
  root: THREE.Group;
  model: THREE.Object3D;
  clips: Partial<Record<FilmAnimKey, THREE.AnimationClip>>;
  retargeted: Partial<Record<FilmAnimKey, RetargetedClipResult>>;
  bones: Record<string, THREE.Object3D>;
  restPoses: BoneRestPose[];
  soleOffset: number;
  hammerNode?: THREE.Object3D;
  hammerRestQuat?: THREE.Quaternion;
}

export interface FilmCharacters {
  justiceLady: RiggedActor;
  cultists: Record<CultistState['id'], RiggedActor>;
  portalSilhouettes: RiggedActor[];
  getJusticeLadyCrownWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  getFloorContactImpulses: (t: number) => FluidImpulse[];
  getActiveActorOccluders: () => RcActorOccluder[];
  update: (
    jlState: JusticeLadyState,
    cultStates: Record<CultistState['id'], CultistState>,
    portalSilhouettesProgress: number,
    t: number,
    stepInsideCameraPos?: THREE.Vector3 | null,
  ) => void;
}

/**
 * Forged jagged square-shank iron nail geometry with faceted pyramidal head & sharp point.
 */
export function createForgedNailGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const verts: number[] = [];
  const pushTri = (a: number[], b: number[], c: number[]) => {
    verts.push(...a, ...b, ...c);
  };

  // Square tapered shank (y: 0.0 .. 0.16)
  const r0 = 0.008;
  const r1 = 0.0018;
  const h = 0.16;
  const ring = (r: number, y: number) => [
    [r, y, r],
    [-r, y, r],
    [-r, y, -r],
    [r, y, -r],
  ];
  const bot = ring(r0, 0.0);
  const top = ring(r1, h);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pushTri(bot[i], bot[j], top[j]);
    pushTri(bot[i], top[j], top[i]);
  }
  const tip = [0, h + 0.042, 0];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pushTri(top[i], top[j], tip);
  }

  // Broad irregular hammered iron head at y = -0.015..0.006
  const hr = 0.021;
  const hb = ring(hr, -0.012);
  const ht = ring(hr * 0.92, 0.006);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pushTri(hb[i], hb[j], ht[j]);
    pushTri(hb[i], ht[j], ht[i]);
  }
  pushTri(hb[0], hb[2], hb[1]);
  pushTri(hb[0], hb[3], hb[2]);
  pushTri(ht[0], ht[1], ht[2]);
  pushTri(ht[0], ht[2], ht[3]);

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

/**
 * Build the separate 4.8m dynamic sweeping Saari train matching Painting 2's triangular trailing silhouette.
 */
function buildDynamicSaariTrain(mat: THREE.Material, isSoftwareGl: boolean): {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  updateTrain: (
    anchorWorld: THREE.Vector3,
    facingYaw: number,
    standProgress: number,
    saariWind: number,
    dead: boolean,
    t: number,
  ) => void;
} {
  const segX = 12;
  const segZ = 28;
  const geo = new THREE.PlaneGeometry(1.0, 1.0, segX, segZ);
  // Populate restPosition / restNormal so bind-pose saari TSL shader renders cleanly on the train too
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const basePositions = new Float32Array(posAttr.count * 3);
  const restPos = new Float32Array(posAttr.count * 3);
  const restNorm = new Float32Array(posAttr.count * 3);

  for (let i = 0; i < posAttr.count; i++) {
    const u = posAttr.getX(i) + 0.5; // 0..1 across width
    const v = 0.5 - posAttr.getY(i); // 0 = waist/shoulder anchor -> 1 = far hem tip
    basePositions[i * 3] = u;
    basePositions[i * 3 + 1] = v;
    basePositions[i * 3 + 2] = 0;
    restPos[i * 3] = (u - 0.5) * 1.1;
    restPos[i * 3 + 1] = (1 - v) * 1.15;
    restPos[i * 3 + 2] = -v * 1.8;
    restNorm[i * 3] = 0;
    restNorm[i * 3 + 1] = 1;
    restNorm[i * 3 + 2] = 0;
  }
  geo.setAttribute('restPosition', new THREE.BufferAttribute(restPos, 3));
  geo.setAttribute('restNormal', new THREE.BufferAttribute(restNorm, 3));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = !isSoftwareGl;
  mesh.receiveShadow = !isSoftwareGl;
  mesh.frustumCulled = false;

  const updateTrain = (
    anchorWorld: THREE.Vector3,
    facingYaw: number,
    standProgress: number,
    saariWind: number,
    dead: boolean,
    t: number,
  ) => {
    // Back direction is opposite to facingYaw
    const backX = -Math.sin(facingYaw);
    const backZ = -Math.cos(facingYaw);
    const rightX = Math.cos(facingYaw);
    const rightZ = -Math.sin(facingYaw);

    // Seated on dais: pools modestly behind throne (~1.55m); Standing in Painting 2: full 4.85m sweeping train; Dead: curled pool beside body!
    const trainLen = dead ? 1.95 : THREE.MathUtils.lerp(1.55, 4.85, standProgress);
    const anchorY = dead ? 0.055 : Math.max(0.28, anchorWorld.y);

    for (let i = 0; i < posAttr.count; i++) {
      const u = basePositions[i * 3]; // 0..1
      const v = basePositions[i * 3 + 1]; // 0..1 along train length

      // Painting 2 triangular widening flare: narrow at shoulder/waist (0.46m), broad sweeping hem (1.95m)
      const endWidth = dead ? 1.32 : THREE.MathUtils.lerp(1.05, 1.95, standProgress);
      const width = THREE.MathUtils.lerp(dead ? 0.56 : 0.46, endWidth, Math.pow(v, 0.85));
      const sideOffset = (u - 0.5) * width;

      // Smooth parabolic drape curve from waist down to the mirror sea surface (y = 0.025m)
      const droop = Math.pow(v, dead ? 0.45 : 0.72);
      let y = THREE.MathUtils.lerp(anchorY, 0.026, droop);

      // Gentle cloth wind billow & pleated ridges along trailing fabric
      const wave =
        Math.sin(v * 9.5 - t * 2.8 + u * 4.0) * 0.045 * saariWind * v * (1 - v * 0.25) +
        Math.cos(u * Math.PI * 5.0) * 0.018 * v;
      y = Math.max(0.022, y + (dead ? Math.cos(u * Math.PI * 4.0) * 0.008 * v : wave));

      const distBack = v * trainLen;
      const deadCurl = dead ? Math.sin(v * Math.PI * 0.75) * 0.62 : 0;
      const sway = dead ? deadCurl : Math.sin(t * 1.45 - v * 3.2) * 0.14 * saariWind * v * v;

      const wx = anchorWorld.x + backX * distBack + rightX * (sideOffset + sway);
      const wz = anchorWorld.z + backZ * distBack + rightZ * (sideOffset + sway);
      posAttr.setXYZ(i, wx, y, wz);
    }
    posAttr.needsUpdate = true;
    geo.computeVertexNormals();
  };

  return { mesh, basePositions, updateTrain };
}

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

/** Build Justice Lady's chaotic 88-nail crown, nathni, wet tear trails, and removable black patti on ANNY Head bone. */
function attachJusticeLadyHeadProps(
  headBone: THREE.Object3D,
  ironMat: THREE.Material,
  tearMat: THREE.Material,
  nailGeo: THREE.BufferGeometry,
): {
  crownAnchor: THREE.Object3D;
} {
  const crownAnchor = new THREE.Object3D();
  crownAnchor.position.set(0, 0.14, 0.01);
  headBone.add(crownAnchor);

  // 88 forged square-shank nails hammered radially at jagged chaotic angles through scalp & hair!
  const nailCount = 88;
  const crownInst = new THREE.InstancedMesh(nailGeo, ironMat, nailCount);
  crownInst.frustumCulled = false;
  const dummy = new THREE.Object3D();

  for (let i = 0; i < nailCount; i++) {
    const phi = Math.acos(1 - (i + 0.5) / nailCount) * 0.68; // Upper skull dome
    const theta = i * 2.3999632; // Golden angle spread
    const r = 0.095 + (i % 5) * 0.004;
    const x = Math.sin(phi) * Math.cos(theta) * r;
    const y = 0.092 + Math.cos(phi) * (r * 1.12);
    const z = Math.sin(phi) * Math.sin(theta) * r * 1.06 + 0.008;

    dummy.position.set(x, y, z);
    const outDir = new THREE.Vector3(x * 1.1, Math.max(0.18, y - 0.04), z * 1.1).normalize();
    // Chaotic crooked tilt
    outDir.x += Math.sin(i * 7.3) * 0.24;
    outDir.z += Math.cos(i * 5.9) * 0.24;
    outDir.normalize();
    dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), outDir);
    const lenScale = 0.72 + ((i * 19) % 11) * 0.11;
    dummy.scale.set(0.85, lenScale, 0.85);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);
  }
  crownInst.instanceMatrix.needsUpdate = true;
  headBone.add(crownInst);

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
  keys: FilmAnimKey[],
  isJusticeLady: boolean,
): {
  clips: Partial<Record<FilmAnimKey, THREE.AnimationClip>>;
  retargeted: Partial<Record<FilmAnimKey, RetargetedClipResult>>;
} {
  const targetBind = extractSkeletonBindMap(model);
  const clips: Partial<Record<FilmAnimKey, THREE.AnimationClip>> = {};
  const retargeted: Partial<Record<FilmAnimKey, RetargetedClipResult>> = {};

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

  return { clips, retargeted };
}

export function createFilmCharacters(
  scene: THREE.Scene,
  assets: AssetManifest,
  uniforms: FilmUniforms,
  rc3d: RadianceCascades3D,
  isSoftwareGl: boolean,
): FilmCharacters {
  const nailGeo = createForgedNailGeometry();
  const ntcCharcoal = assets.ntc?.materials.charcoal;

  // NTC / Hybrid Neural-Guided Bind-Pose PBR + 3D RC-GI Materials (zero texture swim!)
  const jlSaariMat = createHybridSkinnedSaariMaterial(
    assets.charcoal,
    uniforms,
    rc3d,
    ntcCharcoal,
  );
  const cultCharcoalMat = createHybridSkinnedCharcoalMaterial(assets.charcoal, uniforms, {
    tintHex: 0x222326,
    rimStrength: 0.32,
    sheenRoughness: 0.86,
    ntcMat: ntcCharcoal,
    rc3d,
  });
  const silhouetteMat = createHybridSkinnedCharcoalMaterial(assets.charcoal, uniforms, {
    tintHex: 0x0e0f12,
    rimStrength: 0.24,
    sheenRoughness: 0.93,
    ntcMat: ntcCharcoal,
    rc3d,
  });

  const forgedIronMat = createNeuralForgedIronMaterial({
    baseHex: 0x4c443e,
    rustTintHex: 0x3b241a,
    metalness: 0.86,
    bumpScale: 0.028,
    uniforms,
    rc3d,
  });
  const propDarkIronMat = createNeuralForgedIronMaterial({
    baseHex: 0x2c2928,
    rustTintHex: 0x281b15,
    metalness: 0.68,
    bumpScale: 0.032,
    uniforms,
    rc3d,
  });
  const pattiMat = createNeuralBlackPattiMaterial(uniforms, rc3d);
  const tearMat = createNeuralWetTearMaterial(uniforms);
  const woodMat = createNeuralSplinteredWoodMaterial(uniforms, rc3d);

  // ============================================================================
  // 1. ANNY JUSTICE LADY (`justice_lady.glb`) + AUTO-ANCHORED FACIAL RIG + CLONED SAARI
  // ============================================================================
  const jlRoot = new THREE.Group();
  jlRoot.name = 'ANNY_JusticeLady';
  const jlModel: THREE.Object3D = assets.characters.justiceLady
    ? SkeletonUtils.clone(assets.characters.justiceLady)
    : createFallbackHumanoid(cultCharcoalMat, 1.62);

  // Collect bones FIRST so Module 2 auto-anchors facial region Gaussians directly from `justice_lady.glb`!
  const jlRig = collectBonesAndRestPoses(jlModel);
  const jlFacialAnchors = computeJusticeLadyFacialBounds(jlModel, jlRig.bones['Head']);

  // Build Justice Lady's skin material with TSL bind-pose micro-facial displacement (ONLY on JL's skin!)
  const jlSkinMat = createHybridSkinnedCharcoalMaterial(assets.charcoal, uniforms, {
    tintHex: 0x262629,
    rimStrength: 0.36,
    sheenRoughness: 0.80,
    ntcMat: ntcCharcoal,
    rc3d,
    facialAnchors: jlFacialAnchors,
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
    ['seated_idle', 'stand_up', 'creepy_walk', 'death_collapse'],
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
  };

  // Mount 88-nail crown, circular nathni & wet cheek tears directly on ANNY Head bone
  let crownAnchor: THREE.Object3D = jlRoot;
  if (jlRig.bones['Head']) {
    const headProps = attachJusticeLadyHeadProps(
      jlRig.bones['Head'],
      forgedIronMat,
      tearMat,
      nailGeo,
    );
    crownAnchor = headProps.crownAnchor;
  }

  // Single continuous deforming cloth-ribbon Black Patti (never blinks/pops a rigid cylinder!)
  const pattiRibbon = buildDeformingPattiRibbon(pattiMat, isSoftwareGl);
  scene.add(pattiRibbon.mesh);

  // Mount nailed iron Kadas on forearms
  attachNailedKadas(jlRig.bones, forgedIronMat, nailGeo);

  // Mount inseparable gravity-stabilized double-pendulum Taraazoo to LeftHand
  const taraazoo = buildGravityTaraazoo(forgedIronMat);
  if (jlRig.bones['LeftHand']) {
    taraazoo.root.position.set(0, 0.06, 0.01);
    jlRig.bones['LeftHand'].add(taraazoo.root);
  } else {
    jlRoot.add(taraazoo.root);
  }

  // Separate 4.8m dynamic sweeping Saari train for Painting 2 silhouette
  const saariTrain = buildDynamicSaariTrain(jlSaariMat, isSoftwareGl);
  scene.add(saariTrain.mesh);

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
    const lib = buildRetargetedActionLibrary(model, assets.animSources, animKeys, false);
    scene.add(root);

    return {
      root,
      model,
      clips: lib.clips,
      retargeted: lib.retargeted,
      bones,
      restPoses,
      soleOffset: 0.055 * scaleMultiplier,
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
      } else if (assets.props.hammer) {
        // Real blacksmith hammer proportions: cult_hammer_4x3.glb is 1.20m tall & 0.83m wide at scale=1!
        // Scaling to (0.22, 0.34, 0.22) yields a realistic ~41cm handle & ~18cm forged iron head gripped cleanly in hand!
        const h = assets.props.hammer.clone(true);
        applyPropMaterial(h, forgedIronMat);
        h.scale.set(0.22, 0.34, 0.22);
        h.rotation.set(Math.PI * 0.46, Math.PI * 0.5, 0);
        h.position.set(0.01, 0.055, 0.025);
        rHand.add(h);
        actor.hammerNode = h;
        actor.hammerRestQuat = h.quaternion.clone();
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
        actor.hammerNode = grp;
        actor.hammerRestQuat = grp.quaternion.clone();
      }
    }
  };

  const gauntTpl = assets.characters.cultistGaunt;
  const sprintTpl = assets.characters.cultistSprinter ?? gauntTpl;
  const weirdTpl = assets.characters.cultistWeird ?? gauntTpl;

  const cultists: Record<CultistState['id'], RiggedActor> = {
    crawler: setupCultist(gauntTpl, 2.25, 0.92, cultCharcoalMat, CULT_ANIM_KEYS),
    walker: setupCultist(gauntTpl, 2.25, 0.98, cultCharcoalMat, CULT_ANIM_KEYS),
    sprinter: setupCultist(sprintTpl, 2.05, 1.08, cultCharcoalMat, CULT_ANIM_KEYS),
    weird: setupCultist(weirdTpl, 2.1, 1.02, cultCharcoalMat, CULT_ANIM_KEYS),
    relentlessA: setupCultist(sprintTpl, 2.05, 1.08, cultCharcoalMat, CULT_ANIM_KEYS),
    relentlessB: setupCultist(gauntTpl, 2.25, 0.96, cultCharcoalMat, CULT_ANIM_KEYS),
    finisher: setupCultist(gauntTpl, 2.28, 1.0, cultCharcoalMat, CULT_ANIM_KEYS),
    witness: setupCultist(gauntTpl, 2.24, 0.98, cultCharcoalMat, CULT_ANIM_KEYS),
  };

  (Object.keys(cultists) as CultistState['id'][]).forEach((id) => {
    attachCultistGear(cultists[id], id === 'weird');
  });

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
  const _modelWorldQ = new THREE.Quaternion();
  const _headWorldQ = new THREE.Quaternion();
  const _headLocalQ = new THREE.Quaternion();
  const _hipsWorldPos = new THREE.Vector3();
  const _headWorldPos = new THREE.Vector3();
  const _liveCrownPos = new THREE.Vector3();
  const _liveHeadPos = new THREE.Vector3();
  const _liveHeadQuat = new THREE.Quaternion();
  const _knotWorldPos = new THREE.Vector3();
  const _weirdPullHandPos = new THREE.Vector3();
  const _crawlerHandPos = new THREE.Vector3();
  const _nailTargetPos = new THREE.Vector3();
  const _ikTarget = new THREE.Vector3();
  const _ikPole = new THREE.Vector3();
  const _jlChestPos = new THREE.Vector3();
  const _jlLeftDir = new THREE.Vector3();
  const _jlFwdDir = new THREE.Vector3();
  const _jlRightShoulderPos = new THREE.Vector3();
  const _jlLeftShoulderPos = new THREE.Vector3();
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
  const _motionRes: MotionResidual = {
    spinePitch: 0,
    spineTwist: 0,
    spineRoll: 0,
    headTilt: 0,
    headTurn: 0,
    shoulderAsym: 0,
    armSway: 0,
    hipDrop: 0,
  };

  const CULTIST_STYLE_MAP: Record<CultistState['id'], { style: CultistStyleId; seed: number }> = {
    crawler: { style: 'crawler', seed: 1.1 },
    walker: { style: 'walker', seed: 2.4 },
    sprinter: { style: 'sprinter', seed: 3.7 },
    weird: { style: 'weird', seed: 5.2 },
    relentlessA: { style: 'relentless', seed: 6.8 },
    relentlessB: { style: 'relentless', seed: 8.3 },
    finisher: { style: 'relentless', seed: 9.7 },
    witness: { style: 'walker', seed: 11.2 },
  };

  /** Resolve exact clip time using extracted Mixamo root-motion curve or impact sync! */
  const resolveClipTime = (
    actor: RiggedActor,
    clipKey: FilmAnimKey,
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
    if (clipKey === 'stand_up' || clipKey === 'death_collapse') {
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
    primaryKey: FilmAnimKey,
    primaryTime: number,
    secondaryKey: FilmAnimKey | null,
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
    const jlRightShoulder = justiceLady.bones['RightShoulder'];
    const jlRightArm = justiceLady.bones['RightArm'];
    const jlRightForeArm = justiceLady.bones['RightForeArm'];
    const jlRightHand = justiceLady.bones['RightHand'];
    const jlLeftShoulder = justiceLady.bones['LeftShoulder'];
    const jlLeftArm = justiceLady.bones['LeftArm'];
    const jlLeftForeArm = justiceLady.bones['LeftForeArm'];
    const jlLeftHand = justiceLady.bones['LeftHand'];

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

      // Head: coupled damped jhatka whip + Shot 09 38Hz anguish head throw-back & tremor
      if (jlHead) {
        const screamBack = -jlState.screamIntensity * 0.36;
        const tremor =
          Math.sin(t * 38.0) * 0.016 * (0.35 + _spineState.hyperventilation * 1.4 + jlState.screamIntensity * 2.5);
        _deltaQ.setFromAxisAngle(_axisX, _spineState.headPitch + screamBack + tremor);
        jlHead.quaternion.multiply(_deltaQ);
        _deltaQ.setFromAxisAngle(_axisZ, _spineState.headRoll);
        jlHead.quaternion.multiply(_deltaQ);
      }

      // Shot 08 (Beat 4): Pointing right arm boldly toward the towering 21.6m Planetary Eclipse!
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

      // Perpetual heavy iron Taraazoo weight drag on LeftShoulder
      if (jlLeftShoulder) {
        _deltaQ.setFromAxisAngle(_axisZ, _spineState.leftShoulderDrop);
        jlLeftShoulder.quaternion.multiply(_deltaQ);
      }

      // ------------------------------------------------------------------------
      // WORLD-SPACE 2-BONE ARM IK FOR JUSTICE LADY:
      //  - Seated (Shots 01-07): RIGHT hand cleanly tucked BEHIND her back,
      //    LEFT arm raised clearly IN FRONT holding the inseparable iron Taraazoo!
      //  - Standing (Shots 08-09): Left arm holds Taraazoo clearly out to her front-left
      //    while Right arm points toward the 21.6m Planetary Eclipse!
      // ------------------------------------------------------------------------
      jlRoot.updateMatrixWorld(true);
      if (jlSpine2) {
        jlSpine2.getWorldPosition(_jlChestPos);
      } else {
        _jlChestPos.set(jlRoot.position.x, jlRoot.position.y + 1.15, jlRoot.position.z);
      }
      _jlFwdDir.set(Math.sin(jlState.rotationY), 0, Math.cos(jlState.rotationY)).normalize();
      if (jlLeftShoulder && jlRightShoulder) {
        jlLeftShoulder.getWorldPosition(_jlLeftShoulderPos);
        jlRightShoulder.getWorldPosition(_jlRightShoulderPos);
        _jlLeftDir.subVectors(_jlLeftShoulderPos, _jlRightShoulderPos);
        _jlLeftDir.y = 0;
        if (_jlLeftDir.lengthSq() > 1e-5) {
          _jlLeftDir.normalize();
        } else {
          _jlLeftDir.set(Math.cos(jlState.rotationY), 0, -Math.sin(jlState.rotationY));
        }
      } else {
        _jlLeftDir.set(Math.cos(jlState.rotationY), 0, -Math.sin(jlState.rotationY));
      }

      const seatedWeight = 1.0 - THREE.MathUtils.smoothstep(jlState.standProgress, 0.02, 0.48);

      // 1. LEFT ARM RAISED IN FRONT holding the Taraazoo clearly clear of her torso & knees!
      const taraazooRecoilY = _spineState.leftArmRecoil * 0.18 - _spineState.taraazooArmDrag * 0.25;
      const taraazooFwd = THREE.MathUtils.lerp(0.36, 0.44, seatedWeight);
      const taraazooSide = THREE.MathUtils.lerp(0.35, 0.36, seatedWeight);
      const taraazooHeight = THREE.MathUtils.lerp(-0.02, 0.22, seatedWeight) + taraazooRecoilY;
      _ikTarget
        .copy(_jlChestPos)
        .addScaledVector(_jlLeftDir, taraazooSide)
        .addScaledVector(_jlFwdDir, taraazooFwd);
      _ikTarget.y += taraazooHeight;
      _ikPole
        .copy(_jlChestPos)
        .addScaledVector(_jlLeftDir, 0.72)
        .addScaledVector(_jlFwdDir, 0.10);
      _ikPole.y -= 0.28;
      solveTwoBoneArmIK(
        jlRoot,
        jlLeftArm,
        jlLeftForeArm,
        jlLeftHand,
        _ikTarget,
        _ikPole,
        THREE.MathUtils.lerp(0.75, 1.0, seatedWeight),
      );

      // 2. RIGHT ARM CLEANLY BEHIND HER BACK while seated (releases smoothly when she rises in Shot 08!)
      if (seatedWeight > 0.01) {
        _ikTarget
          .copy(_jlChestPos)
          .addScaledVector(_jlLeftDir, -0.10)
          .addScaledVector(_jlFwdDir, -0.22);
        _ikTarget.y -= 0.24;
        _ikPole
          .copy(_jlChestPos)
          .addScaledVector(_jlLeftDir, -0.62)
          .addScaledVector(_jlFwdDir, -0.32);
        _ikPole.y -= 0.16;
        solveTwoBoneArmIK(
          jlRoot,
          jlRightArm,
          jlRightForeArm,
          jlRightHand,
          _ikTarget,
          _ikPole,
          seatedWeight,
        );
      }
    }

    // Update world matrices after IK & additive acting so Taraazoo, Train, Patti, Facial Basis & Sparks align 100%!
    jlRoot.updateMatrixWorld(true);

    // Snapshot Justice Lady's exact live crown, head, and rear patti-knot world coordinates for cultist IK!
    crownAnchor.getWorldPosition(_liveCrownPos);
    if (jlHead) {
      jlHead.getWorldPosition(_liveHeadPos);
      jlHead.getWorldQuaternion(_liveHeadQuat);
      jlModel.getWorldQuaternion(_modelWorldQ);
      _headLocalQ.copy(_modelWorldQ).invert().multiply(_liveHeadQuat);
      uniforms.uJlHeadRight.value.set(1, 0, 0).applyQuaternion(_headLocalQ).normalize();
      uniforms.uJlHeadUp.value.set(0, 1, 0).applyQuaternion(_headLocalQ).normalize();
      uniforms.uJlHeadForward.value.set(0, 0, 1).applyQuaternion(_headLocalQ).normalize();

      // Exact world position of the black patti knot behind her skull
      _knotWorldPos
        .set(0, 0.088, -0.118)
        .applyQuaternion(_liveHeadQuat)
        .add(_liveHeadPos);
    } else {
      _liveHeadPos.copy(_liveCrownPos);
      _liveHeadQuat.identity();
      _knotWorldPos.copy(_liveCrownPos).add(new THREE.Vector3(0, -0.05, -0.12));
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

      taraazoo.beamGroup.rotation.z = jlState.taraazooTilt + _spineState.taraazooWave * 0.45;
      taraazoo.leftPan.rotation.z = -(jlState.taraazooTilt + _spineState.taraazooWave * 0.45);
      taraazoo.rightPan.rotation.z = -(jlState.taraazooTilt + _spineState.taraazooWave * 0.45);
    }

    // Update 4.8m dynamic sweeping Saari train anchored to her real world waist/hips
    if (justiceLady.bones['Spine']) {
      justiceLady.bones['Spine'].getWorldPosition(_hipsWorldPos);
    } else {
      _hipsWorldPos.set(jlRoot.position.x, jlRoot.position.y + 0.92, jlRoot.position.z);
    }
    saariTrain.updateTrain(
      _hipsWorldPos,
      jlState.rotationY,
      jlState.standProgress,
      jlState.saariWind,
      jlState.dead,
      t,
    );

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
    // 2. ALL 8 FOREGROUND HAMMERING CULTISTS (Neural Style MLP + 5 Bespoke Screenplay Beats!)
    // --------------------------------------------------------------------------
    const beat1Crawler = evaluateCrawlerNailPlacement(t);
    const beat2Weird = evaluateWeirdSphereTouchPush(t);
    const beat3WeirdPatti = evaluateWeirdPattiRip(t);
    const beat5Finisher = evaluateFinisherTwoHandGesture(t);

    (Object.keys(cultists) as CultistState['id'][]).forEach((id) => {
      const actor = cultists[id];
      const st = cultStates[id];
      actor.root.visible = st.visible;
      if (!st.visible) return;

      actor.root.position.set(st.position.x, st.position.y, st.position.z);
      actor.root.rotation.set(0, st.rotationY, 0);

      const primaryT = resolveClipTime(
        actor,
        st.clip,
        st.clipTime,
        st.travelDistance,
        st.strikeDelta,
      );
      const secondaryT = st.secondaryClip
        ? resolveClipTime(actor, st.secondaryClip, st.secondaryClipTime, st.travelDistance, null)
        : 0;

      applyBlendedClips(
        actor,
        st.clip,
        primaryT,
        st.secondaryClip,
        secondaryT,
        st.blendWeight,
      );

      // Lowest-joint ground contact clamp: crawling palms & running boots kiss their reflections!
      const correctionY = computeGroundContactCorrectionY(
        actor.root,
        actor.bones,
        0.0,
        actor.soleOffset,
      );
      actor.root.position.y += THREE.MathUtils.clamp(correctionY, -0.5, 0.65);

      // Module 1: Style-Conditioned Neural Gait & Personality MLP residuals (8 -> 8 -> 8 tanh)
      const styleMeta = CULTIST_STYLE_MAP[id];
      const cycleAngle = st.travelDistance * 2.4 + t * (st.frozenInAwe ? 0.55 : 1.35);
      const speedNorm =
        st.clip === 'sprint' ? 1.0 : st.clip === 'creepy_walk' ? 0.52 : st.clip === 'crawl' ? 0.36 : 0.08;
      const tension = st.frozenInAwe
        ? 0.25
        : st.strikeDelta !== null
          ? 0.95
          : st.anticipationHold > 0.01
            ? 0.85
            : 0.45;
      evalStyleMotionMlp(
        Math.sin(cycleAngle),
        Math.cos(cycleAngle),
        speedNorm,
        styleMeta.style,
        tension,
        styleMeta.seed,
        _motionRes,
      );

      const cSpine1 = actor.bones['Spine1'];
      const cSpine2 = actor.bones['Spine2'];
      const cHead = actor.bones['Head'];
      const cRightShoulder = actor.bones['RightShoulder'];
      const cRightArm = actor.bones['RightArm'];
      const cRightForeArm = actor.bones['RightForeArm'];
      const cRightHand = actor.bones['RightHand'];
      const cLeftShoulder = actor.bones['LeftShoulder'];
      const cLeftArm = actor.bones['LeftArm'];
      const cLeftForeArm = actor.bones['LeftForeArm'];
      const cLeftHand = actor.bones['LeftHand'];

      // Blend style residuals smoothly (damped during active IK strikes & frozen awe so swings stay crisp)
      const isActiveStrike =
        st.strikeDelta !== null && st.strikeDelta >= -1.35 && st.strikeDelta <= 0.72;
      const styleGain = st.frozenInAwe || isActiveStrike ? 0.25 : 0.85;
      if (cSpine2) {
        _deltaQ.setFromAxisAngle(_axisX, _motionRes.spinePitch * styleGain);
        cSpine2.quaternion.multiply(_deltaQ);
        _deltaQ.setFromAxisAngle(_axisY, _motionRes.spineTwist * styleGain);
        cSpine2.quaternion.multiply(_deltaQ);
        _deltaQ.setFromAxisAngle(_axisZ, _motionRes.spineRoll * styleGain);
        cSpine2.quaternion.multiply(_deltaQ);
      }
      if (cHead) {
        _deltaQ.setFromAxisAngle(_axisZ, _motionRes.headTilt * styleGain);
        cHead.quaternion.multiply(_deltaQ);
        _deltaQ.setFromAxisAngle(_axisY, _motionRes.headTurn * styleGain);
        cHead.quaternion.multiply(_deltaQ);
      }
      if (cLeftShoulder) {
        _deltaQ.setFromAxisAngle(_axisZ, _motionRes.shoulderAsym * styleGain);
        cLeftShoulder.quaternion.multiply(_deltaQ);
      }
      if (cRightShoulder) {
        _deltaQ.setFromAxisAngle(_axisZ, -_motionRes.shoulderAsym * 0.65 * styleGain);
        cRightShoulder.quaternion.multiply(_deltaQ);
      }
      if (cLeftArm && !st.frozenInAwe && !isActiveStrike) {
        _deltaQ.setFromAxisAngle(_axisX, _motionRes.armSway * 0.65 * styleGain);
        cLeftArm.quaternion.multiply(_deltaQ);
      }
      actor.root.position.y += _motionRes.hipDrop * styleGain;

      // Reset hammer node to default hand-carry orientation every frame before world-space strike alignment
      if (actor.hammerNode && actor.hammerRestQuat) {
        actor.hammerNode.quaternion.copy(actor.hammerRestQuat);
      }

      // ------------------------------------------------------------------------
      // CLEAN WORLD-SPACE 2-BONE IK OVERHEAD HAMMER STRIKE (ALL HAMMERING CULTISTS!)
      // ------------------------------------------------------------------------
      if (isActiveStrike && st.strikeDelta !== null) {
        const strikeIK = evaluateCleanHammerStrikeIK(
          [actor.root.position.x, actor.root.position.y, actor.root.position.z],
          st.rotationY,
          [_liveCrownPos.x, _liveCrownPos.y, _liveCrownPos.z],
          st.strikeDelta,
          st.anticipationHold,
        );
        if (strikeIK.weight > 0.005) {
          if (cSpine2) {
            _deltaQ.setFromAxisAngle(_axisX, strikeIK.torsoPitch * strikeIK.weight);
            cSpine2.quaternion.multiply(_deltaQ);
          }
          _ikTarget.set(strikeIK.handTarget[0], strikeIK.handTarget[1], strikeIK.handTarget[2]);
          _ikPole.set(strikeIK.elbowPole[0], strikeIK.elbowPole[1], strikeIK.elbowPole[2]);
          solveTwoBoneArmIK(
            actor.root,
            cRightArm,
            cRightForeArm,
            cRightHand,
            _ikTarget,
            _ikPole,
            strikeIK.weight,
          );
          if (cRightHand) {
            _deltaQ.setFromAxisAngle(_axisX, strikeIK.wristSnap * strikeIK.weight);
            cRightHand.quaternion.multiply(_deltaQ);
          }
          // Align the forged iron hammer cleanly in the exact vertical strike plane (zero sideways twist!)
          orientHammerWorld(
            actor.hammerNode,
            strikeIK.handleDirWorld,
            strikeIK.headStrikeDirWorld,
            strikeIK.weight,
          );
        }
      }

      // ------------------------------------------------------------------------
      // BESPOKE SCREENPLAY ACTING BEATS 1, 2, 3 & 5 (REAL WORLD-SPACE 2-BONE IK!)
      // ------------------------------------------------------------------------
      // BEAT 1 (Shot 04 — Crawler): Left Hand IK physically carries & holds ONE nail right onto JL's scalp,
      // then retracts cleanly down to his left side before the hammer slams that exact nail at t = 55.2s!
      if (id === 'crawler' && beat1Crawler.nailVisible) {
        const carryIn = THREE.MathUtils.smoothstep(t, 51.6, 53.2);
        const retractU = THREE.MathUtils.smoothstep(t, 54.45, 54.96);
        const ikWeight = carryIn * (1.0 - THREE.MathUtils.smoothstep(t, 55.05, 55.35));
        if (ikWeight > 0.005) {
          const fwdX = Math.sin(st.rotationY);
          const fwdZ = Math.cos(st.rotationY);
          const leftX = Math.cos(st.rotationY);
          const leftZ = -Math.sin(st.rotationY);

          // Scalp target: right at Justice Lady's crown dome (NOT floating 20cm above her head!)
          const placeX = _liveCrownPos.x - 0.04;
          const placeY = _liveCrownPos.y + 0.075;
          const placeZ = _liveCrownPos.z + 0.025;
          // Retract target: down beside Crawler's left waist clear of the incoming hammer swing!
          const retX = actor.root.position.x + leftX * 0.34 + fwdX * 0.16;
          const retY = actor.root.position.y + 1.06;
          const retZ = actor.root.position.z + leftZ * 0.34 + fwdZ * 0.16;

          _ikTarget.set(
            THREE.MathUtils.lerp(placeX, retX, retractU),
            THREE.MathUtils.lerp(placeY, retY, retractU),
            THREE.MathUtils.lerp(placeZ, retZ, retractU),
          );
          _ikPole.set(
            actor.root.position.x + leftX * 0.72 + fwdX * 0.18,
            actor.root.position.y + 1.18,
            actor.root.position.z + leftZ * 0.72 + fwdZ * 0.18,
          );
          solveTwoBoneArmIK(
            actor.root,
            cLeftArm,
            cLeftForeArm,
            cLeftHand,
            _ikTarget,
            _ikPole,
            ikWeight,
          );
          const lIndex = actor.bones['LeftHandIndex1'];
          const lThumb = actor.bones['LeftHandThumb1'];
          if (lIndex) {
            _deltaQ.setFromAxisAngle(_axisZ, 0.55 * beat1Crawler.pinchAmount * (1 - retractU));
            lIndex.quaternion.multiply(_deltaQ);
          }
          if (lThumb) {
            _deltaQ.setFromAxisAngle(_axisX, 0.48 * beat1Crawler.pinchAmount * (1 - retractU));
            lThumb.quaternion.multiply(_deltaQ);
          }
        }
      }

      // BEAT 2 (Shot 06-07 — Weird One): Hesitant trembling stick touch -> torso lean pushing awakened Eclipse orb
      if (id === 'weird' && (beat2Weird.touchReach > 0.005 || beat2Weird.pushWeight > 0.005)) {
        if (cRightArm) {
          _deltaQ.setFromAxisAngle(
            _axisX,
            -(beat2Weird.touchReach * 1.15 + beat2Weird.pushWeight * 1.32) + beat2Weird.tremble,
          );
          cRightArm.quaternion.multiply(_deltaQ);
        }
        if (cRightForeArm) {
          _deltaQ.setFromAxisAngle(_axisX, -beat2Weird.touchReach * 0.22 + beat2Weird.tremble * 1.5);
          cRightForeArm.quaternion.multiply(_deltaQ);
        }
        if (cLeftArm && beat2Weird.pushWeight > 0.01) {
          _deltaQ.setFromAxisAngle(_axisX, -beat2Weird.pushWeight * 1.05);
          cLeftArm.quaternion.multiply(_deltaQ);
        }
        if (cSpine1 && beat2Weird.forwardLean > 0.01) {
          _deltaQ.setFromAxisAngle(_axisX, beat2Weird.forwardLean * 0.36);
          cSpine1.quaternion.multiply(_deltaQ);
        }
      }

      // BEAT 3 (Shot 09 — Weird One): Stealth crouch behind JL + TRUE 2-BONE IK grabbing exact rear knot
      // and yanking it visibly OUTWARD TO SCREEN-LEFT & UP so the billowing black cloth streams across the bright green sky!
      if (id === 'weird' && t >= 136.5 && t <= 142.2) {
        actor.root.position.y -= beat3WeirdPatti.crouchAmount * 0.14;
        if (cSpine1) {
          _deltaQ.setFromAxisAngle(
            _axisX,
            beat3WeirdPatti.crouchAmount * 0.24 - beat3WeirdPatti.recoilBack * 0.38,
          );
          cSpine1.quaternion.multiply(_deltaQ);
        }
        const grabIn = THREE.MathUtils.smoothstep(t, 137.3, 138.85);
        const pullPhase = THREE.MathUtils.smoothstep(t, 139.12, 140.25);
        const releaseOut = 1.0 - THREE.MathUtils.smoothstep(t, 140.45, 141.6);
        const handIKWeight = grabIn * releaseOut;

        if (handIKWeight > 0.005) {
          const backX = -Math.sin(jlState.rotationY);
          const backZ = -Math.cos(jlState.rotationY);
          // Character's right side = viewer's screen-left when JL faces +Z toward camera!
          const screenLeftX = -Math.cos(jlState.rotationY);
          const screenLeftZ = Math.sin(jlState.rotationY);

          // Left hand grabs rear knot, then yanks sharply OUTWARD TO SCREEN-LEFT & UP into clear sky silhouette!
          _ikTarget.set(
            _knotWorldPos.x + screenLeftX * (0.04 + pullPhase * 0.62) + backX * (pullPhase * 0.22),
            _knotWorldPos.y + pullPhase * 0.16,
            _knotWorldPos.z + screenLeftZ * (0.04 + pullPhase * 0.62) + backZ * (pullPhase * 0.22),
          );
          _ikPole.set(
            actor.root.position.x + screenLeftX * 0.72 + backX * 0.18,
            actor.root.position.y + 1.38,
            actor.root.position.z + screenLeftZ * 0.72 + backZ * 0.18,
          );
          solveTwoBoneArmIK(
            actor.root,
            cLeftArm,
            cLeftForeArm,
            cLeftHand,
            _ikTarget,
            _ikPole,
            handIKWeight,
          );

          // Right hand steadies the knot, then releases on recoil
          const rightGrabWeight = grabIn * (1.0 - THREE.MathUtils.smoothstep(t, 139.35, 140.1));
          if (rightGrabWeight > 0.005) {
            _ikTarget.set(
              _knotWorldPos.x - screenLeftX * 0.03 + backX * (pullPhase * 0.16),
              _knotWorldPos.y - 0.01,
              _knotWorldPos.z - screenLeftZ * 0.03 + backZ * (pullPhase * 0.16),
            );
            _ikPole.set(
              actor.root.position.x - screenLeftX * 0.65 + backX * 0.2,
              actor.root.position.y + 1.28,
              actor.root.position.z - screenLeftZ * 0.65 + backZ * 0.2,
            );
            solveTwoBoneArmIK(
              actor.root,
              cRightArm,
              cRightForeArm,
              cRightHand,
              _ikTarget,
              _ikPole,
              rightGrabWeight,
            );
          }
        }
        if (cHead && beat3WeirdPatti.recoilBack > 0.01) {
          _deltaQ.setFromAxisAngle(_axisX, -beat3WeirdPatti.recoilBack * 0.34);
          cHead.quaternion.multiply(_deltaQ);
        }
      }

      // BEAT 5 (Shot 12 — Finisher): Crisp world-space 2-bone IK two-hand hammering pantomime toward Witness!
      if (id === 'finisher' && !isActiveStrike) {
        const gestureWeight = Math.max(beat5Finisher.leftNailRaise, beat5Finisher.rightHammerRaise);
        finisherPinchedNail.visible = beat5Finisher.leftNailRaise > 0.08;
        if (gestureWeight > 0.005) {
          const fwdX = Math.sin(st.rotationY);
          const fwdZ = Math.cos(st.rotationY);
          const leftX = Math.cos(st.rotationY);
          const leftZ = -Math.sin(st.rotationY);
          const rightX = -leftX;
          const rightZ = -leftZ;

          // Left hand presents the pinched iron nail cleanly forward toward Witness at chest/shoulder height
          const nailPtX = actor.root.position.x + fwdX * 0.56 + leftX * 0.10;
          const nailPtY = actor.root.position.y + 1.40;
          const nailPtZ = actor.root.position.z + fwdZ * 0.56 + leftZ * 0.10;

          _ikTarget.set(nailPtX, nailPtY, nailPtZ);
          _ikPole.set(
            actor.root.position.x + leftX * 0.65 + fwdX * 0.15,
            actor.root.position.y + 1.15,
            actor.root.position.z + leftZ * 0.65 + fwdZ * 0.15,
          );
          solveTwoBoneArmIK(
            actor.root,
            cLeftArm,
            cLeftForeArm,
            cLeftHand,
            _ikTarget,
            _ikPole,
            beat5Finisher.leftNailRaise,
          );

          // Right hand holds the properly-proportioned iron hammer cleanly ABOVE the nail in silhouette,
          // tapping down twice onto the nail head!
          const tapDrop = beat5Finisher.phantomTapOffset * 0.24;
          const hammerW = Math.max(st.armRaise, beat5Finisher.rightHammerRaise);
          _ikTarget.set(
            actor.root.position.x + fwdX * 0.34 + rightX * 0.12,
            nailPtY + 0.36 - tapDrop,
            actor.root.position.z + fwdZ * 0.34 + rightZ * 0.12,
          );
          _ikPole.set(
            actor.root.position.x + rightX * 0.72 + fwdX * 0.15,
            actor.root.position.y + 1.44,
            actor.root.position.z + rightZ * 0.72 + fwdZ * 0.15,
          );
          solveTwoBoneArmIK(
            actor.root,
            cRightArm,
            cRightForeArm,
            cRightHand,
            _ikTarget,
            _ikPole,
            hammerW,
          );
          // Orient the forged iron hammer cleanly forward toward the pinched nail in crisp profile silhouette!
          const tiltAngle = 0.85 - beat5Finisher.phantomTapOffset * 0.92; // Raised +49deg -> taps down to -4deg!
          const cT = Math.cos(tiltAngle);
          const sT = Math.sin(tiltAngle);
          orientHammerWorld(
            actor.hammerNode,
            [fwdX * cT, sT, fwdZ * cT],
            [fwdX * sT, -cT, fwdZ * sT],
            hammerW,
          );
        }
      } else if (cRightArm && st.armRaise > 0.01 && !isActiveStrike && id !== 'weird') {
        _deltaQ.setFromAxisAngle(_axisX, -0.96 * st.armRaise);
        cRightArm.quaternion.multiply(_deltaQ);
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
    });

    // --------------------------------------------------------------------------
    // PHYSICAL SINGLE NAIL PLACEMENT (Shot 04 — NO FAKE MID-AIR TELEPORTING!):
    //  - t = 51.6..54.45s: Nail is PHYSICALLY HELD inside Crawler's IK-positioned LeftHand!
    //  - t >= 54.45s: Nail stays pinned upright on her live crown dome (sharp tip touching scalp)
    //    and drives 7.5cm deeper into her skull at exact hammer impact (55.2s)!
    // --------------------------------------------------------------------------
    if (beat1Crawler.nailVisible && cultists.crawler.root.visible) {
      crawlerPlacedNail.visible = true;
      cultists.crawler.root.updateMatrixWorld(true);
      const cLHand = cultists.crawler.bones['LeftHand'];
      if (t < 54.45 && cLHand) {
        // Physically clutched between Crawler's left fingers as his hand sets its tip onto her scalp!
        cLHand.getWorldPosition(_crawlerHandPos);
        crawlerPlacedNail.position.set(
          _crawlerHandPos.x + 0.02,
          _crawlerHandPos.y + 0.11,
          _crawlerHandPos.z - 0.01,
        );
        const alignU = THREE.MathUtils.smoothstep(t, 52.4, 53.35);
        crawlerPlacedNail.rotation.set(
          THREE.MathUtils.lerp(Math.PI * 0.78, Math.PI, alignU),
          0.22,
          THREE.MathUtils.lerp(-0.22, 0.05, alignU),
        );
      } else {
        // Seated physically upright on Justice Lady's scalp dome; hammer drives it 7.5cm down at t = 55.2s!
        // Note: nail HEAD is at local y=0 and sharp TIP is at local y=+0.202 (inverted by rotX=PI -> tip at y-0.25)
        _nailTargetPos.set(
          _liveCrownPos.x - 0.02,
          _liveCrownPos.y + 0.19 - beat1Crawler.hammeredDepth * 0.075,
          _liveCrownPos.z + 0.015,
        );
        crawlerPlacedNail.position.copy(_nailTargetPos);
        crawlerPlacedNail.rotation.set(Math.PI, 0.22, 0.05);
      }
    } else {
      crawlerPlacedNail.visible = false;
    }

    // --------------------------------------------------------------------------
    // CONTINUOUS DEFORMING CLOTH-RIBBON PATTI UPDATE (Shot 09 — REAL PHYSICAL RIP!)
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
    const pattiPullProgress = THREE.MathUtils.smoothstep(t, 139.12, 140.28);
    const pattiDropProgress = THREE.MathUtils.smoothstep(t, 140.35, 143.4);
    pattiRibbon.updateRibbon(
      _liveHeadPos,
      _liveHeadQuat,
      _weirdPullHandPos,
      pattiPullProgress,
      pattiDropProgress,
      t,
    );

    // --------------------------------------------------------------------------
    // 3. 10 CONFUSED ROAMING DARK PORTAL CULTISTS (Module 3 — Compiled `handwired` Crowd Brain!)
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

        // Layer `confused` personality gait MLP residuals + bewildered gaze + Step-Inside player stalking!
        const cPhase = ag.travelDistance * 2.1 + t * 0.9 + ag.seed;
        evalStyleMotionMlp(
          Math.sin(cPhase),
          Math.cos(cPhase),
          THREE.MathUtils.clamp(ag.speed / 2.0, 0, 1),
          'confused',
          0.55 + ag.dreadFreeze * 0.35,
          ag.seed,
          _motionRes,
        );

        const sSpine2 = sil.bones['Spine2'];
        const sHead = sil.bones['Head'];
        const sNeck = sil.bones['Neck'];
        const sRightArm = sil.bones['RightArm'];
        const moveFactor = 1.0 - ag.dreadFreeze * 0.65;

        if (sSpine2) {
          _deltaQ.setFromAxisAngle(_axisX, _motionRes.spinePitch * moveFactor);
          sSpine2.quaternion.multiply(_deltaQ);
          _deltaQ.setFromAxisAngle(_axisY, _motionRes.spineTwist * moveFactor + ag.torsoPlayerTurn);
          sSpine2.quaternion.multiply(_deltaQ);
          _deltaQ.setFromAxisAngle(_axisZ, _motionRes.spineRoll * moveFactor);
          sSpine2.quaternion.multiply(_deltaQ);
        }
        if (sNeck) {
          _deltaQ.setFromAxisAngle(_axisY, ag.headYaw * 0.38);
          sNeck.quaternion.multiply(_deltaQ);
        }
        if (sHead) {
          _deltaQ.setFromAxisAngle(_axisY, ag.headYaw * 0.62 + _motionRes.headTurn * 0.45);
          sHead.quaternion.multiply(_deltaQ);
          _deltaQ.setFromAxisAngle(_axisX, ag.headPitch);
          sHead.quaternion.multiply(_deltaQ);
          _deltaQ.setFromAxisAngle(_axisZ, _motionRes.headTilt * 0.6);
          sHead.quaternion.multiply(_deltaQ);
        }
        // When glancing down at their own hammer, lift hammer slightly in bewildered inspection
        if (sRightArm && ag.gazeMode === 'own_hammer') {
          _deltaQ.setFromAxisAngle(_axisX, -0.48);
          sRightArm.quaternion.multiply(_deltaQ);
        }
      }
    } else {
      for (let i = 0; i < portalSilhouettes.length; i++) {
        portalSilhouettes[i].root.visible = false;
      }
    }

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

    const sampleActorContacts = (keyPrefix: string, actor: RiggedActor, strengthScale: number) => {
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
      sampleActorContacts('jl', justiceLady, 1.0);
    }

    // Sample all visible cultists (crawling palms, walking boots, sprinting boots, Finisher's boots)
    (Object.keys(cultists) as CultistState['id'][]).forEach((id) => {
      sampleActorContacts(id, cultists[id], id === 'sprinter' || id === 'finisher' ? 1.2 : 0.9);
    });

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

  return {
    justiceLady,
    cultists,
    portalSilhouettes,
    getJusticeLadyCrownWorldPos,
    getFloorContactImpulses,
    getActiveActorOccluders,
    update: wrappedUpdate,
  };
}
