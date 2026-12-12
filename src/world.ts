import * as THREE from 'three/webgpu';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { AssetManifest } from './assets';
import {
  type FilmUniforms,
  createMirrorFloorMaterial,
  createVolumetricConeMaterial,
  createClerestoryShaftMaterial,
  createHazeLayerMaterial,
} from './shaders';
import {
  NEURAL_WALL_CONCRETE,
  NEURAL_PILLAR_STONE,
  NEURAL_THRONE_MONOLITH,
  createHybridArchitectureMaterial,
  createHybridFissureWalkwayMaterial,
  createNeuralForgedIronMaterial,
  createNeuralWetTearMaterial,
  createAnalyticRadialShadowMaterial,
  createAnalyticDustMoteMaterial,
} from './neural/neuralMaterials';
import {
  createPixelNetUnseenSphereMaterial,
  createLiveNeuralEclipseOrbMaterial,
  createLiveNeuralEclipseSkyMaterial,
} from './neural/pixelNetOptics';
import type { HandwiredNeuralFluid } from './neural/handwiredFluid';
import type { RadianceCascades3D } from './neural/radianceCascades3D';
import { HAMMER_STRIKES, type WorldTimelineState } from './timeline';

export interface FilmWorld {
  chamberGroup: THREE.Group;
  leftHallWing: THREE.Group;
  rightHallWing: THREE.Group;
  ceilingGroup: THREE.Group;
  darkPortalGroup: THREE.Group;
  throneGroup: THREE.Group;
  fissureWalkway: THREE.Mesh;
  mirrorFloor: THREE.Mesh;
  eclipseSky: THREE.Mesh;
  eclipseGroup: THREE.Group;
  eclipseCoronaPlane: THREE.Mesh;
  invisibleSphere: THREE.Mesh;
  heroTubeMesh: THREE.Mesh;
  volumetricCone: THREE.Mesh;
  waterDropMesh: THREE.Mesh;
  lights: {
    hemi: THREE.HemisphereLight;
    tubeSpot: THREE.SpotLight;
    rimDir: THREE.DirectionalLight;
    orbPoint: THREE.PointLight;
    throneBounce: THREE.PointLight;
  };
  update: (
    state: WorldTimelineState,
    t: number,
    camera: THREE.Camera,
    jlCrownWorldPos?: THREE.Vector3,
    neuralMix?: number,
    debugMode?: 0 | 1 | 2,
  ) => void;
  dispose: () => void;
}

function extractFirstMeshGeometry(group: THREE.Group | null): THREE.BufferGeometry | null {
  if (!group) return null;
  let found: THREE.BufferGeometry | null = null;
  group.traverse((obj) => {
    if (!found && (obj as THREE.Mesh).isMesh) {
      found = (obj as THREE.Mesh).geometry;
    }
  });
  return found;
}

function buildFallbackPillarGeometry(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.42, 0.56, 1.2, 7, 4);
  geo.translate(0, 0.6, 0);
  return geo;
}

function buildFallbackThroneGroup(mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const centerBlock = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.48, 0.84), mat);
  centerBlock.position.set(0, 0.74, 0);
  g.add(centerBlock);

  const rightBlock = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.68), mat);
  rightBlock.position.set(0.58, 1.02, -0.05);
  g.add(rightBlock);

  const leftBlock = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.64), mat);
  leftBlock.position.set(-0.56, 0.34, 0.08);
  g.add(leftBlock);
  return g;
}

/**
 * Deterministic pseudo-random helper for dust motes & iron spark bursts (100% scrub-safe).
 */
function hash01(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function createFilmWorld(
  scene: THREE.Scene,
  renderer: THREE.WebGPURenderer,
  assets: AssetManifest,
  uniforms: FilmUniforms,
  neuralFluid: HandwiredNeuralFluid,
  rc3d: RadianceCascades3D,
  isSoftwareGl: boolean,
): FilmWorld {
  // Subtle dark studio environment so forged iron nails, wet tears, and taraazoo glint cleanly
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.14;
    pmrem.dispose();
  } catch {
    // Graceful skip if PMREM unsupported on backend
  }

  scene.background = new THREE.Color(0x020203);
  scene.fog = new THREE.FogExp2(0x030304, 0.028);

  const chamberGroup = new THREE.Group();
  chamberGroup.name = 'SteppedBrutalistCathedral';
  scene.add(chamberGroup);

  const leftHallWing = new THREE.Group();
  const rightHallWing = new THREE.Group();
  const ceilingGroup = new THREE.Group();
  chamberGroup.add(leftHallWing, rightHallWing, ceilingGroup);

  // ============================================================================
  // HYBRID NEURAL-GUIDED PBR ARCHITECTURE MATERIALS
  // Real artist PNG PBR maps fed INTO per-pixel MLPs + live handwiredFluid capillary coupling!
  // ============================================================================
  const ntcWall = assets.ntc?.materials.wallConcrete;
  const ntcThrone = assets.ntc?.materials.throneStone;
  const ntcWalkway = assets.ntc?.materials.walkwayFissure;
  const ntcFloor = assets.ntc?.materials.floorGrit;

  const pillarTriplanarMat = createHybridArchitectureMaterial(
    assets.pbr.wallConcrete,
    NEURAL_PILLAR_STONE,
    neuralFluid,
    uniforms,
    {
      tintHex: 0xd8dce2,
      uvScale: 0.42,
      useVertexColor: true,
      bumpScale: 0.068,
      moistureHeight: 1.65,
      dissolveWithEclipse: true,
      ntcMat: ntcWall,
      rc3d,
    },
  );

  const wallConcreteTriplanarMat = createHybridArchitectureMaterial(
    assets.pbr.wallConcrete,
    NEURAL_WALL_CONCRETE,
    neuralFluid,
    uniforms,
    {
      tintHex: 0xa4aab2,
      uvScale: 0.30,
      useVertexColor: false,
      bumpScale: 0.056,
      moistureHeight: 1.50,
      dissolveWithEclipse: true,
      ntcMat: ntcWall,
      rc3d,
    },
  );

  const atriumWallTriplanarMat = createHybridArchitectureMaterial(
    assets.pbr.wallConcrete,
    NEURAL_WALL_CONCRETE,
    neuralFluid,
    uniforms,
    {
      tintHex: 0xb0b6be,
      uvScale: 0.28,
      useVertexColor: false,
      bumpScale: 0.052,
      moistureHeight: 0.65,
      dissolveWithEclipse: true,
      ntcMat: ntcWall,
      rc3d,
    },
  );

  const throneStoneTriplanarMat = createHybridArchitectureMaterial(
    assets.pbr.throneStone,
    NEURAL_THRONE_MONOLITH,
    neuralFluid,
    uniforms,
    {
      tintHex: 0xa0a4aa,
      uvScale: 0.65,
      useVertexColor: false,
      bumpScale: 0.064,
      moistureHeight: 0.78,
      dissolveWithEclipse: false,
      morphWithEclipse: true,
      ntcMat: ntcThrone,
      rc3d,
    },
  );

  const daisStoneTriplanarMat = createHybridArchitectureMaterial(
    assets.pbr.throneStone,
    NEURAL_THRONE_MONOLITH,
    neuralFluid,
    uniforms,
    {
      tintHex: 0x72767c,
      uvScale: 0.48,
      useVertexColor: false,
      bumpScale: 0.050,
      moistureHeight: 0.45,
      dissolveWithEclipse: true,
      ntcMat: ntcThrone,
      rc3d,
    },
  );

  const portalConcreteMat = createHybridArchitectureMaterial(
    assets.pbr.wallConcrete,
    NEURAL_WALL_CONCRETE,
    neuralFluid,
    uniforms,
    {
      tintHex: 0x484b50,
      uvScale: 0.26,
      useVertexColor: false,
      bumpScale: 0.048,
      moistureHeight: 1.35,
      dissolveWithEclipse: false,
      morphWithEclipse: true,
      ntcMat: ntcWall,
      rc3d,
    },
  );

  const perimeterPierMat = createHybridArchitectureMaterial(
    assets.pbr.wallConcrete,
    NEURAL_PILLAR_STONE,
    neuralFluid,
    uniforms,
    {
      tintHex: 0x525c54,
      uvScale: 0.32,
      useVertexColor: true,
      bumpScale: 0.060,
      moistureHeight: 2.2,
      dissolveWithEclipse: false,
      morphWithEclipse: true,
      ntcMat: ntcWall,
      rc3d,
    },
  );

  const rustedIronMat = createNeuralForgedIronMaterial({
    baseHex: 0x26201c,
    rustTintHex: 0x2e1a12,
    metalness: 0.78,
    bumpScale: 0.025,
    uniforms,
    rc3d,
  });

  // ============================================================================
  // 1. LIVE TSL PLANAR REFLECTOR + `handwired` NEURAL FLUID + NTC/HYBRID GRIT + 3D RC-GI FLOOR
  // ============================================================================
  const { material: mirrorFloorMat, reflectorTarget } = createMirrorFloorMaterial(
    assets.pbr.floorGrit,
    neuralFluid,
    uniforms,
    isSoftwareGl,
    rc3d,
    ntcFloor,
  );
  const mirrorFloor = new THREE.Mesh(new THREE.PlaneGeometry(340, 340, 1, 1), mirrorFloorMat);
  mirrorFloor.rotation.x = -Math.PI / 2;
  mirrorFloor.position.y = 0.0;
  mirrorFloor.receiveShadow = !isSoftwareGl;
  scene.add(mirrorFloor);

  reflectorTarget.rotation.x = -Math.PI / 2;
  reflectorTarget.position.y = 0.0;
  scene.add(reflectorTarget);

  // ============================================================================
  // 2. CENTRAL RAISED FISSURE WALKWAY (NTC/Real 06_walkway_fissure_* + Live Fluid + 3D RC-GI!)
  // ============================================================================
  const walkwayGeo = new THREE.PlaneGeometry(2.38, 26.0, 48, 140);
  walkwayGeo.rotateX(-Math.PI / 2);
  const walkwayMat = createHybridFissureWalkwayMaterial(
    assets.pbr.walkwayFissure,
    neuralFluid,
    uniforms,
    rc3d,
    ntcWalkway,
  );
  const fissureWalkway = new THREE.Mesh(walkwayGeo, walkwayMat);
  // Placed at y = 0.105m so full -0.095m crack displacement stays cleanly at y = +0.010m above y = 0 mirror floor!
  fissureWalkway.position.set(0, 0.105, 7.0);
  fissureWalkway.receiveShadow = !isSoftwareGl;
  scene.add(fissureWalkway);

  const curbGeo = new THREE.BoxGeometry(0.14, 0.115, 26.0);
  const leftCurb = new THREE.Mesh(curbGeo, wallConcreteTriplanarMat);
  leftCurb.position.set(-1.24, 0.058, 7.0);
  const rightCurb = new THREE.Mesh(curbGeo, wallConcreteTriplanarMat);
  rightCurb.position.set(1.24, 0.058, 7.0);
  chamberGroup.add(leftCurb, rightCurb);

  // ============================================================================
  // 3. STEPPED BRUTALIST DAIS & MONOLITH STONE THRONE (Refinement #4)
  // ============================================================================
  const throneGroup = new THREE.Group();
  throneGroup.position.set(0, 0, -5.5);

  // Low stepped concrete plinth so Justice Lady sits solidly & descends cleanly to y = 0
  const daisLower = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 3.2), daisStoneTriplanarMat);
  daisLower.position.set(0, 0.03, 0.12);
  daisLower.receiveShadow = !isSoftwareGl;
  const daisUpper = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 2.1), daisStoneTriplanarMat);
  daisUpper.position.set(0, 0.10, -0.22);
  daisUpper.receiveShadow = !isSoftwareGl;
  throneGroup.add(daisLower, daisUpper);

  if (assets.props.throne) {
    const throneClone = assets.props.throne.clone(true);
    // Original GLB is 1.2m tall; positioned slightly behind Justice Lady's seated hips at z = -5.12m
    throneClone.scale.set(1.52, 1.38, 1.42);
    throneClone.position.set(0, 0.14, -0.22);
    throneClone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = !isSoftwareGl;
        m.receiveShadow = !isSoftwareGl;
        m.material = throneStoneTriplanarMat;
      }
    });
    throneGroup.add(throneClone);
  } else {
    const fallbackThrone = buildFallbackThroneGroup(throneStoneTriplanarMat);
    fallbackThrone.position.set(0, 0.14, -0.22);
    throneGroup.add(fallbackThrone);
  }

  // Soft analytic radial contact shadow under the dais (zero CanvasTexture!)
  const throneShadowMat = createAnalyticRadialShadowMaterial(0.82);
  const throneShadow = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.6), throneShadowMat);
  throneShadow.rotation.x = -Math.PI / 2;
  throneShadow.position.set(0, 0.01, -0.05);
  throneGroup.add(throneShadow);
  scene.add(throneGroup);

  // ============================================================================
  // 4. STEPPED BRUTALIST BUNKER (5.8m SIDE AISLES) + 15.5m CENTRAL ATRIUM CHASM
  //    (Refinement #2: Preserves Painting 1 claustrophobia & zero crane clipping!)
  // ============================================================================
  const pillarGeo = extractFirstMeshGeometry(assets.props.pillar) ?? buildFallbackPillarGeometry();
  const rowsAlongZ = 20; // z = -34m to +58m (cleanly terminating before the Dark Portal at z = -38m)
  const leftPillars = new THREE.InstancedMesh(pillarGeo, pillarTriplanarMat, rowsAlongZ);
  const rightPillars = new THREE.InstancedMesh(pillarGeo, pillarTriplanarMat, rowsAlongZ);
  leftPillars.castShadow = !isSoftwareGl;
  leftPillars.receiveShadow = !isSoftwareGl;
  rightPillars.castShadow = !isSoftwareGl;
  rightPillars.receiveShadow = !isSoftwareGl;

  const dummy = new THREE.Object3D();

  for (let i = 0; i < rowsAlongZ; i++) {
    const zPos = -34 + i * 4.85;
    const jitterL = Math.sin(i * 4.7) * 0.14;
    const jitterR = Math.cos(i * 5.3) * 0.14;

    // Left eroded brutalist pier (height ~5.75m meeting the 5.8m low side-aisle soffit)
    dummy.position.set(-6.35 + jitterL * 1.1, 0, zPos);
    dummy.rotation.set(0, (i % 4) * (Math.PI / 2) + jitterL * 0.22, 0);
    dummy.scale.set(2.45 + jitterL * 0.3, 4.82 + Math.abs(jitterL) * 0.18, 2.35 + jitterR * 0.25);
    dummy.updateMatrix();
    leftPillars.setMatrixAt(i, dummy.matrix);

    // Right eroded brutalist pier
    dummy.position.set(6.35 + jitterR * 1.1, 0, zPos);
    dummy.rotation.set(0, ((i + 2) % 4) * (Math.PI / 2) + jitterR * 0.22, 0);
    dummy.scale.set(2.45 + jitterR * 0.3, 4.82 + Math.abs(jitterR) * 0.18, 2.35 + jitterL * 0.25);
    dummy.updateMatrix();
    rightPillars.setMatrixAt(i, dummy.matrix);
  }
  leftPillars.instanceMatrix.needsUpdate = true;
  rightPillars.instanceMatrix.needsUpdate = true;
  leftPillars.computeBoundingSphere();
  rightPillars.computeBoundingSphere();
  leftHallWing.add(leftPillars);
  rightHallWing.add(rightPillars);

  // Outer perimeter brutalist alcove walls (velvet black chiaroscuro alcoves behind piers)
  const outerWallGeo = new THREE.BoxGeometry(0.9, 6.2, 108.0);
  const leftOuterWall = new THREE.Mesh(outerWallGeo, wallConcreteTriplanarMat);
  leftOuterWall.position.set(-11.2, 3.1, 14.0);
  const rightOuterWall = new THREE.Mesh(outerWallGeo, wallConcreteTriplanarMat);
  rightOuterWall.position.set(11.2, 3.1, 14.0);
  leftHallWing.add(leftOuterWall);
  rightHallWing.add(rightOuterWall);

  // LOW OPPRESSIVE 5.8m SIDE-AISLE SOFFITS (x = ±4.55m .. ±11.5m)
  // Preserves Painting 1's low suffocating horizontal bunker ceiling on both sides of the frame!
  const soffitGeo = new THREE.BoxGeometry(7.2, 0.55, 108.0);
  const leftSoffit = new THREE.Mesh(soffitGeo, wallConcreteTriplanarMat);
  leftSoffit.position.set(-8.15, 5.82, 14.0);
  const rightSoffit = new THREE.Mesh(soffitGeo, wallConcreteTriplanarMat);
  rightSoffit.position.set(8.15, 5.82, 14.0);
  leftHallWing.add(leftSoffit);
  rightHallWing.add(rightSoffit);

  // Symmetrical rows of dead fluorescent cages & concrete drop-beams underneath the low 5.8m soffits
  const sideRibGeo = new THREE.BoxGeometry(6.8, 0.42, 0.48);
  const leftSideRibs = new THREE.InstancedMesh(sideRibGeo, wallConcreteTriplanarMat, rowsAlongZ);
  const rightSideRibs = new THREE.InstancedMesh(sideRibGeo, wallConcreteTriplanarMat, rowsAlongZ);
  const cageGeo = new THREE.BoxGeometry(0.18, 0.09, 1.85);
  const deadCageMat = createNeuralForgedIronMaterial({
    baseHex: 0x242628,
    rustTintHex: 0x201815,
    metalness: 0.68,
    bumpScale: 0.018,
    uniforms,
    rc3d,
  });
  const leftCages = new THREE.InstancedMesh(cageGeo, deadCageMat, rowsAlongZ);
  const rightCages = new THREE.InstancedMesh(cageGeo, deadCageMat, rowsAlongZ);

  for (let i = 0; i < rowsAlongZ; i++) {
    const z = -34 + i * 4.85;
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);

    dummy.position.set(-7.95, 5.42, z);
    dummy.updateMatrix();
    leftSideRibs.setMatrixAt(i, dummy.matrix);

    dummy.position.set(7.95, 5.42, z);
    dummy.updateMatrix();
    rightSideRibs.setMatrixAt(i, dummy.matrix);

    dummy.position.set(-5.05, 5.46, z + 1.4);
    dummy.updateMatrix();
    leftCages.setMatrixAt(i, dummy.matrix);

    dummy.position.set(5.05, 5.46, z + 1.4);
    dummy.updateMatrix();
    rightCages.setMatrixAt(i, dummy.matrix);
  }
  leftSideRibs.instanceMatrix.needsUpdate = true;
  rightSideRibs.instanceMatrix.needsUpdate = true;
  leftCages.instanceMatrix.needsUpdate = true;
  rightCages.instanceMatrix.needsUpdate = true;
  leftSideRibs.computeBoundingSphere();
  rightSideRibs.computeBoundingSphere();
  leftCages.computeBoundingSphere();
  rightCages.computeBoundingSphere();
  leftHallWing.add(leftSideRibs, leftCages);
  rightHallWing.add(rightSideRibs, rightCages);

  // SOARING 15.5m CENTRAL RECESSED CONCRETE LIGHT-WELL CHASM (x = -4.55m .. +4.55m)
  const chasmWallGeo = new THREE.BoxGeometry(0.65, 9.8, 108.0);
  const leftChasmWall = new THREE.Mesh(chasmWallGeo, atriumWallTriplanarMat);
  leftChasmWall.position.set(-4.88, 10.75, 14.0);
  const rightChasmWall = new THREE.Mesh(chasmWallGeo, atriumWallTriplanarMat);
  rightChasmWall.position.set(4.88, 10.75, 14.0);
  leftHallWing.add(leftChasmWall);
  rightHallWing.add(rightChasmWall);

  // High atrium roof slab at y = 15.6m + monumental concrete transverse ribs at y = 15.0m
  const atriumCeilingSlab = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 0.65, 108.0),
    atriumWallTriplanarMat,
  );
  atriumCeilingSlab.position.set(0, 15.65, 14.0);
  ceilingGroup.add(atriumCeilingSlab);

  const atriumRibGeo = new THREE.BoxGeometry(9.4, 0.56, 0.52);
  const atriumRibs = new THREE.InstancedMesh(atriumRibGeo, atriumWallTriplanarMat, rowsAlongZ);
  for (let i = 0; i < rowsAlongZ; i++) {
    const z = -34 + i * 4.85;
    dummy.position.set(0, 15.05, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    atriumRibs.setMatrixAt(i, dummy.matrix);
  }
  atriumRibs.instanceMatrix.needsUpdate = true;
  atriumRibs.computeBoundingSphere();
  ceilingGroup.add(atriumRibs);

  // UNREACHABLE HIGH CLERESTORY LIGHT-SLITS (y = 10.4 .. 13.8m) + DIAGONAL VOLUMETRIC SHAFTS
  const slitMat = new THREE.MeshBasicMaterial({
    color: 0xa4b4c0,
    transparent: true,
    opacity: 0.34,
  });
  const slitGeo = new THREE.PlaneGeometry(0.36, 3.4);
  const shaftMat = createClerestoryShaftMaterial(uniforms);
  const shaftGeo = new THREE.PlaneGeometry(1.15, 13.5);
  const slitCount = 10;
  const leftSlits = new THREE.InstancedMesh(slitGeo, slitMat, slitCount);
  const rightSlits = new THREE.InstancedMesh(slitGeo, slitMat, slitCount);

  const debugOverlayMeshes: THREE.Object3D[] = [];

  for (let i = 0; i < slitCount; i++) {
    const z = -26 + i * 7.2;
    dummy.scale.set(1, 1, 1);

    dummy.position.set(-4.52, 12.1, z);
    dummy.rotation.set(0, Math.PI / 2, 0);
    dummy.updateMatrix();
    leftSlits.setMatrixAt(i, dummy.matrix);

    dummy.position.set(4.52, 12.1, z);
    dummy.rotation.set(0, -Math.PI / 2, 0);
    dummy.updateMatrix();
    rightSlits.setMatrixAt(i, dummy.matrix);

    // Subtle angled volumetric mist shaft descending from every other clerestory slit
    if (i % 2 === 0) {
      const shaftL = new THREE.Mesh(shaftGeo, shaftMat);
      shaftL.position.set(-2.35, 7.6, z);
      shaftL.rotation.set(0, 0, -0.34);
      shaftL.renderOrder = 4;
      leftHallWing.add(shaftL);
      debugOverlayMeshes.push(shaftL);

      const shaftR = new THREE.Mesh(shaftGeo, shaftMat);
      shaftR.position.set(2.35, 7.6, z + 3.2);
      shaftR.rotation.set(0, 0, 0.34);
      shaftR.renderOrder = 4;
      rightHallWing.add(shaftR);
      debugOverlayMeshes.push(shaftR);
    }
  }
  leftSlits.instanceMatrix.needsUpdate = true;
  rightSlits.instanceMatrix.needsUpdate = true;
  leftSlits.computeBoundingSphere();
  rightSlits.computeBoundingSphere();
  leftHallWing.add(leftSlits);
  rightHallWing.add(rightSlits);

  // ============================================================================
  // 5. MONUMENTAL FAR DARK PORTAL (z = -38m) — NO BACK-WALL POSTER! (Refinement #7)
  //    Remains as a looming dark threshold in Act III mist where new cultists emerge!
  // ============================================================================
  const darkPortalGroup = new THREE.Group();
  darkPortalGroup.position.set(0, 0, -38.0);
  scene.add(darkPortalGroup);

  // Flanking brutalist concrete back bulkhead walls (dissolve with chamber)
  const backLeftBulkhead = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 16.0, 1.4),
    wallConcreteTriplanarMat,
  );
  backLeftBulkhead.position.set(-7.6, 8.0, -38.0);
  const backRightBulkhead = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 16.0, 1.4),
    wallConcreteTriplanarMat,
  );
  backRightBulkhead.position.set(7.6, 8.0, -38.0);
  const backUpperLintel = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 8.4, 1.4),
    wallConcreteTriplanarMat,
  );
  backUpperLintel.position.set(0, 11.8, -38.0);
  chamberGroup.add(backLeftBulkhead, backRightBulkhead, backUpperLintel);

  // Persistent Dark Portal monolithic arch frame (open foggy threshold in Act III!)
  const portalLeftJamb = new THREE.Mesh(new THREE.BoxGeometry(1.05, 7.6, 1.8), portalConcreteMat);
  portalLeftJamb.position.set(-3.4, 3.8, 0);
  const portalRightJamb = new THREE.Mesh(new THREE.BoxGeometry(1.05, 7.6, 1.8), portalConcreteMat);
  portalRightJamb.position.set(3.4, 3.8, 0);
  const portalHeader = new THREE.Mesh(new THREE.BoxGeometry(8.0, 1.05, 2.0), portalConcreteMat);
  portalHeader.position.set(0, 7.8, 0);
  darkPortalGroup.add(portalLeftJamb, portalRightJamb, portalHeader);

  // Pitch-black interior void recess dissolves cleanly with Act I chamber so Act III portal stays open & misty
  const portalVoidMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const portalVoid = new THREE.Mesh(new THREE.BoxGeometry(5.6, 7.4, 3.6), portalVoidMat);
  portalVoid.position.set(0, 3.7, -40.2);
  chamberGroup.add(portalVoid);

  // Slow billowing portal threshold mist right inside the Dark Portal doorway
  const portalMistA = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 7.8), createHazeLayerMaterial(uniforms, 9));
  portalMistA.position.set(0, 3.6, 1.2);
  portalMistA.renderOrder = 5;
  const portalMistB = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 8.6), createHazeLayerMaterial(uniforms, 11));
  portalMistB.position.set(0, 3.9, 3.4);
  portalMistB.renderOrder = 5;
  darkPortalGroup.add(portalMistA, portalMistB);
  debugOverlayMeshes.push(portalMistA, portalMistB);

  // ============================================================================
  // 6. CROOKED HERO OVERHEAD FLUORESCENT TUBE + SUSPENSION CHAINS + VOLUMETRIC CONE
  // ============================================================================
  const heroFixture = new THREE.Group();
  heroFixture.position.set(-0.22, 5.05, -4.85);
  heroFixture.rotation.set(0.08, 0.34, -0.22); // Painting 1 crooked tilt

  const tubeHousing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 2.25), rustedIronMat);
  tubeHousing.position.y = 0.08;
  heroFixture.add(tubeHousing);

  const heroTubeMat = new THREE.MeshBasicMaterial({ color: 0xf4f7fa });
  const heroTubeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.1, 10), heroTubeMat);
  heroTubeMesh.rotation.x = Math.PI / 2;
  heroFixture.add(heroTubeMesh);

  // Long suspension rods/chains descending from the 15.0m atrium ribs down to the crooked fixture
  const suspRodGeo = new THREE.CylinderGeometry(0.014, 0.014, 10.0, 6);
  const suspRodFront = new THREE.Mesh(suspRodGeo, rustedIronMat);
  suspRodFront.position.set(-0.35, 10.05, -3.95);
  const suspRodBack = new THREE.Mesh(suspRodGeo, rustedIronMat);
  suspRodBack.position.set(-0.08, 10.05, -5.75);

  const cableCurveA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.5, 5.6, -5.0),
    new THREE.Vector3(-2.1, 4.78, -4.92),
    new THREE.Vector3(-0.32, 5.15, -4.85),
  ]);
  const cableCurveB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(4.5, 5.6, -4.6),
    new THREE.Vector3(2.2, 4.92, -4.72),
    new THREE.Vector3(0.08, 5.15, -4.85),
  ]);
  const cableA = new THREE.Mesh(new THREE.TubeGeometry(cableCurveA, 16, 0.02, 6, false), rustedIronMat);
  const cableB = new THREE.Mesh(new THREE.TubeGeometry(cableCurveB, 16, 0.018, 6, false), rustedIronMat);
  ceilingGroup.add(heroFixture, suspRodFront, suspRodBack, cableA, cableB);

  // Henyey-Greenstein Anisotropic Volumetric Spotlight Cone
  const coneGeo = new THREE.ConeGeometry(4.6, 5.8, 28, 1, true);
  coneGeo.translate(0, -2.9, 0);
  const volumetricCone = new THREE.Mesh(coneGeo, createVolumetricConeMaterial(uniforms));
  volumetricCone.position.set(0.0, 5.45, -5.15);
  volumetricCone.renderOrder = 4;
  ceilingGroup.add(volumetricCone);

  // Periodic dripping water droplet falling into left puddle (zero-PNG neural wet tear material)
  const waterDropMat = createNeuralWetTearMaterial(uniforms);
  const waterDropMesh = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), waterDropMat);
  waterDropMesh.scale.set(0.75, 1.85, 0.75);
  waterDropMesh.position.set(-2.9, 5.2, 1.5);
  chamberGroup.add(waterDropMesh);

  // ============================================================================
  // 7. 100% LIVE 3D VOLUMETRIC NEURAL `Pixel-Net` ECLIPSE SKY + 21.6m ORB + SPHERE
  //    (ZERO floating PNGs — true 3D raymarched volumetric celestial sphere!)
  // ============================================================================
  const eclipseSky = new THREE.Mesh(
    new THREE.SphereGeometry(185, 48, 28),
    createLiveNeuralEclipseSkyMaterial(uniforms),
  );
  eclipseSky.position.y = 0.0;
  eclipseSky.renderOrder = -2;
  scene.add(eclipseSky);

  const eclipseGroup = new THREE.Group();
  eclipseGroup.position.set(0.4, 1.65, 0.8);
  scene.add(eclipseGroup);

  // True 16-step 3D volumetric raymarched bounding sphere (radius 3.0m -> inner obsidian planet radius = 1.185m).
  // At eclipseScale = 7.6 in Shot 08, 3D planetary orb diameter = 18.0m and full volumetric corona = 45.6m!
  const eclipseCoronaMat = createLiveNeuralEclipseOrbMaterial(uniforms, isSoftwareGl);
  const eclipseCoronaPlane = new THREE.Mesh(new THREE.SphereGeometry(3.0, 64, 48), eclipseCoronaMat);
  eclipseCoronaPlane.frustumCulled = false;
  eclipseCoronaPlane.renderOrder = 2;
  eclipseGroup.add(eclipseCoronaPlane);

  // 6 ghostly distant weathered monolith perimeter piers flanking Act 2's mirror sea (central horizon stays wide open!)
  const eclipsePerimeterGroup = new THREE.Group();
  eclipsePerimeterGroup.name = 'Act2PerimeterMonoliths';
  eclipsePerimeterGroup.visible = false;
  const perimeterCoords: readonly [number, number, number, number][] = [
    [-14.5, -15.0, 6.2, 0.35],
    [14.8, -16.5, 5.8, -0.45],
    [-16.5, -23.0, 7.6, 1.15],
    [17.2, -24.5, 7.1, 2.05],
    [-14.0, -31.5, 6.8, -1.2],
    [15.2, -32.0, 6.4, 0.78],
  ];
  const perimeterPiers = new THREE.InstancedMesh(pillarGeo, perimeterPierMat, perimeterCoords.length);
  for (let i = 0; i < perimeterCoords.length; i++) {
    const [px, pz, pyScale, rotY] = perimeterCoords[i];
    dummy.position.set(px, 0, pz);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(2.35, pyScale, 2.25);
    dummy.updateMatrix();
    perimeterPiers.setMatrixAt(i, dummy.matrix);
  }
  perimeterPiers.instanceMatrix.needsUpdate = true;
  perimeterPiers.computeBoundingSphere();
  eclipsePerimeterGroup.add(perimeterPiers);
  scene.add(eclipsePerimeterGroup);

  // Audio/Strike-Coupled Pixel-Net Unseen Sphere of the Universe (Snell refraction + Jacobian caustics)
  const invisibleSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 64, 48),
    createPixelNetUnseenSphereMaterial(uniforms),
  );
  invisibleSphere.position.set(0.35, 1.62, -1.6);
  invisibleSphere.renderOrder = 3;
  scene.add(invisibleSphere);

  // ============================================================================
  // 8. 6 DEPTH-STACKED VOLUMETRIC HAZE PLANES + ANALYTIC DUST MOTES + IRON SPARK BURST
  // ============================================================================
  const hazePlaneGeo = new THREE.PlaneGeometry(30, 13);
  for (let i = 0; i < 6; i++) {
    const haze = new THREE.Mesh(hazePlaneGeo, createHazeLayerMaterial(uniforms, i));
    haze.position.set((i % 2 === 0 ? -1 : 1) * 0.8, 3.6, -24 + i * 7.2);
    haze.renderOrder = 5;
    scene.add(haze);
    debugOverlayMeshes.push(haze);
  }

  // GPU-instanced drifting cathedral dust motes (pure TSL analytic radial falloff — zero CanvasTexture!)
  const DUST_COUNT = isSoftwareGl ? 50 : 140;
  const dustGeo = new THREE.PlaneGeometry(0.055, 0.055);
  const dustMat = createAnalyticDustMoteMaterial(uniforms);
  const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, DUST_COUNT);
  dustMesh.frustumCulled = false;
  dustMesh.renderOrder = 6;
  scene.add(dustMesh);

  // Deterministic fine iron-rust & micro-spark needles on HAMMER_STRIKES
  const SPARK_COUNT = 44;
  const sparkGeo = new THREE.BoxGeometry(0.005, 0.032, 0.005);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xe6984c,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
  sparkMesh.frustumCulled = false;
  sparkMesh.visible = false;
  sparkMesh.renderOrder = 7;
  scene.add(sparkMesh);

  // ============================================================================
  // 9. STARK CHIAROSCURO LIGHTING RIG (Refinement #2 & #7: Ambient <= 0.14!)
  //    Grazing nave light carves sculpted concrete piers while deep alcoves stay ink-black!
  // ============================================================================
  const hemi = new THREE.HemisphereLight(0x8894a0, 0x0b0c0e, 0.14);
  scene.add(hemi);

  const tubeSpot = new THREE.SpotLight(0xf3f6fa, 96, 44, Math.PI * 0.34, 0.62, 1.32);
  tubeSpot.position.set(0.0, 5.25, -4.85);
  tubeSpot.target.position.set(0.0, 0.45, -5.15);
  if (!isSoftwareGl) {
    tubeSpot.castShadow = true;
    tubeSpot.shadow.mapSize.set(2048, 2048);
    tubeSpot.shadow.bias = -0.00045;
    tubeSpot.shadow.normalBias = 0.018;
    tubeSpot.shadow.camera.near = 1.0;
    tubeSpot.shadow.camera.far = 24.0;
  }
  scene.add(tubeSpot, tubeSpot.target);

  // Cold top clerestory / cosmic rim directional light
  const rimDir = new THREE.DirectionalLight(0xa6b4c2, 0.42);
  rimDir.position.set(2.5, 13.5, -9.0);
  scene.add(rimDir);

  // Oxidized moss-green Planetary Eclipse PointLight
  const orbPoint = new THREE.PointLight(0x88b856, 0, 145, 1.05);
  orbPoint.position.set(0.4, 1.65, 0.8);
  scene.add(orbPoint);

  // Grazing central nave bounce raking sculpted inner faces of the flanking piers (alcoves behind piers stay ink-black!)
  const throneBounce = new THREE.PointLight(0xa4acb6, 15.0, 19.5, 1.55);
  throneBounce.position.set(0.0, 3.2, 1.2);
  scene.add(throneBounce);

  const sparkOrigin = new THREE.Vector3(0, 1.48, -5.12);
  const particleDummy = new THREE.Object3D();

  const update = (
    state: WorldTimelineState,
    t: number,
    camera: THREE.Camera,
    jlCrownWorldPos?: THREE.Vector3,
    neuralMix = 1.0,
    debugMode: 0 | 1 | 2 = 0,
  ) => {
    const k = state.fluorescentK;
    const isDebug = debugMode !== 0;
    tubeSpot.intensity = 96 * k;
    // Slash fake throneBounce fill by 88% when 3D RC-GI is active (`neuralMix = 1`) so real pillar-occluded bounce dominates!
    throneBounce.intensity =
      15.0 * (1.0 - 0.88 * neuralMix) * k * (1 - state.eclipseMix) +
      2.4 * (1.0 - 0.85 * neuralMix) * state.orbGlow;
    heroTubeMat.color.setRGB(
      Math.min(1, 0.08 + 0.92 * k),
      Math.min(1, 0.08 + 0.94 * k),
      Math.min(1, 0.10 + 0.96 * k),
    );
    volumetricCone.visible = !isDebug && k > 0.02 && state.eclipseMix < 0.82;
    dustMesh.visible = !isDebug;
    for (let i = 0; i < debugOverlayMeshes.length; i++) {
      debugOverlayMeshes[i].visible = !isDebug;
    }

    // Physical Shot 07 brutalist pier & wall recession outward into ink fog (Refinement #5)
    const expand = state.hallExpansion;
    const hideChamber = state.eclipseMix > 0.92;
    leftHallWing.position.x = -expand * 22.0;
    rightHallWing.position.x = expand * 22.0;
    ceilingGroup.position.y = expand * 16.0;
    chamberGroup.visible = !hideChamber;
    fissureWalkway.visible = state.mirrorFlood < 0.88;
    // Dissolve throne cleanly after Justice Lady walks away so Painting 2's horizon stays pure & infinite!
    throneGroup.visible = t < 123.5;

    // Dark Portal stays quietly silhouetted in Act III fog as the source of the new cultists!
    darkPortalGroup.visible = !hideChamber || t >= 152.0;
    darkPortalGroup.position.z = THREE.MathUtils.lerp(-38.0, -34.0, state.eclipseMix);

    // Deterministic dripping water droplet
    const dropU = state.waterDropPhase;
    waterDropMesh.position.y = Math.max(0.02, 5.2 * (1 - dropU * dropU));
    waterDropMesh.visible = !hideChamber && dropU < 0.95;

    // Invisible Sphere subtle heat shimmer in Shots 03 & 06
    invisibleSphere.visible =
      state.orbGlow < 0.22 && ((t >= 32.0 && t <= 42.0) || (t >= 89.5 && t <= 98.2));
    invisibleSphere.rotation.y = t * 0.45;
    invisibleSphere.rotation.x = Math.sin(t * 0.35) * 0.25;

    // Painting 2 Planetary Eclipse Orb, Corona, & Ghostly Distant Perimeter Monoliths
    const showEclipse = state.orbGlow > 0.004;
    eclipseGroup.visible = showEclipse;
    eclipseSky.visible = state.eclipseMix > 0.01;
    eclipsePerimeterGroup.visible = state.eclipseMix > 0.72;
    eclipseGroup.position.set(
      state.eclipsePosition.x,
      state.eclipsePosition.y,
      state.eclipsePosition.z,
    );
    eclipseGroup.scale.setScalar(state.eclipseScale);

    orbPoint.position.set(
      state.eclipsePosition.x,
      state.eclipsePosition.y,
      state.eclipsePosition.z,
    );
    // Dial direct orbPoint down from 185 -> 68 when 3D RC-GI is active so real moss-green sky/orb GI wraps actors!
    orbPoint.intensity = state.orbGlow * THREE.MathUtils.lerp(185.0, 68.0, neuralMix);

    // Drifting cathedral dust motes in central shaft (color & opacity driven live via TSL uniforms!)
    for (let i = 0; i < DUST_COUNT; i++) {
      const rx = (hash01(i * 3.1 + 1) - 0.5) * 8.4;
      const rz = -14.0 + hash01(i * 5.7 + 2) * 24.0;
      const baseY = hash01(i * 7.3 + 3) * 12.5;
      const speedY = 0.12 + hash01(i * 2.9 + 4) * 0.18;
      const y = ((baseY - t * speedY) % 12.5 + 12.5) % 12.5 + 0.35;
      const swayX = Math.sin(t * 0.45 + i) * 0.18;
      const swayZ = Math.cos(t * 0.38 + i * 1.3) * 0.18;
      particleDummy.position.set(rx + swayX, y, rz + swayZ);
      particleDummy.quaternion.copy(camera.quaternion);
      const s = 0.55 + hash01(i * 9.1) * 1.1;
      particleDummy.scale.setScalar(s);
      particleDummy.updateMatrix();
      dustMesh.setMatrixAt(i, particleDummy.matrix);
    }
    dustMesh.instanceMatrix.needsUpdate = true;

    // Deterministic Oxidized Iron-Rust & Micro-Spark Burst on Hero Hammer Strikes (Refinement #6)
    let activeStrike: { dt: number; intensity: number; seed: number } | null = null;
    for (let i = 0; i < HAMMER_STRIKES.length; i++) {
      const s = HAMMER_STRIKES[i];
      const dt = t - s.time;
      if (dt >= 0 && dt <= 0.48) {
        activeStrike = { dt, intensity: s.intensity, seed: i * 17.3 + 3.1 };
        break;
      }
    }

    if (activeStrike) {
      sparkMesh.visible = true;
      if (jlCrownWorldPos) {
        sparkOrigin.copy(jlCrownWorldPos);
      } else {
        sparkOrigin.set(0, 1.48, -5.12);
      }
      const { dt, intensity, seed } = activeStrike;
      const fade = Math.max(0, 1 - dt / 0.48);
      sparkMat.opacity = fade * Math.min(1, intensity);
      for (let i = 0; i < SPARK_COUNT; i++) {
        const ang = hash01(seed + i * 2.13) * Math.PI * 2;
        const elev = 0.25 + hash01(seed + i * 4.71) * 1.25;
        const speed = (1.1 + hash01(seed + i * 6.37) * 2.8) * intensity;
        const vx = Math.cos(ang) * Math.cos(elev) * speed;
        const vy = Math.sin(elev) * speed;
        const vz = Math.sin(ang) * Math.cos(elev) * speed;
        const x = sparkOrigin.x + vx * dt;
        const y = Math.max(0.03, sparkOrigin.y + vy * dt - 4.9 * dt * dt);
        const z = sparkOrigin.z + vz * dt;
        particleDummy.position.set(x, y, z);
        particleDummy.rotation.set(ang + dt * 9.0, elev + dt * 7.0, i);
        const sc = fade * (0.65 + hash01(seed + i * 8.11) * 1.15);
        particleDummy.scale.set(sc, sc * 1.8, sc);
        particleDummy.updateMatrix();
        sparkMesh.setMatrixAt(i, particleDummy.matrix);
      }
      sparkMesh.instanceMatrix.needsUpdate = true;
    } else {
      sparkMesh.visible = false;
    }

    // Atmosphere & Chiaroscuro Lighting Envelope
    const bgR = THREE.MathUtils.lerp(0.008, 0.005, state.eclipseMix);
    const bgG = THREE.MathUtils.lerp(0.009, 0.012, state.eclipseMix);
    const bgB = THREE.MathUtils.lerp(0.010, 0.006, state.eclipseMix);
    (scene.background as THREE.Color).setRGB(bgR, bgG, bgB);
    (scene.fog as THREE.FogExp2).color.setRGB(bgR, bgG, bgB);
    (scene.fog as THREE.FogExp2).density = THREE.MathUtils.lerp(0.028, 0.0052, state.eclipseMix);
    // Protect Painting 1 chiaroscuro: dial Act 1 hemi down to 0.025 when 3D RC-GI is active so real bounce shines!
    const act1Hemi = THREE.MathUtils.lerp(0.13, 0.025, neuralMix);
    const act2Hemi = THREE.MathUtils.lerp(0.28, 0.10, neuralMix);
    hemi.intensity = THREE.MathUtils.lerp(act1Hemi, act2Hemi, state.eclipseMix);
    rimDir.color.setRGB(
      THREE.MathUtils.lerp(0.66, 0.56, state.eclipseMix),
      THREE.MathUtils.lerp(0.72, 0.78, state.eclipseMix),
      THREE.MathUtils.lerp(0.78, 0.38, state.eclipseMix),
    );
    const act2Rim = THREE.MathUtils.lerp(1.25, 0.52, neuralMix);
    rimDir.intensity = THREE.MathUtils.lerp(
      0.32 * Math.max(k, 0.22),
      act2Rim * Math.max(state.orbGlow, 0.22),
      state.eclipseMix,
    );
  };

  const dispose = () => {
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
      }
    });
  };

  return {
    chamberGroup,
    leftHallWing,
    rightHallWing,
    ceilingGroup,
    darkPortalGroup,
    throneGroup,
    fissureWalkway,
    mirrorFloor,
    eclipseSky,
    eclipseGroup,
    eclipseCoronaPlane,
    invisibleSphere,
    heroTubeMesh,
    volumetricCone,
    waterDropMesh,
    lights: { hemi, tubeSpot, rimDir, orbPoint, throneBounce },
    update,
    dispose,
  };
}
