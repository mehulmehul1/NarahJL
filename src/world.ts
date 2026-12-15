import * as THREE from 'three/webgpu';
import type { AssetManifest } from './assets';
import {
  type FilmUniforms,
  createMirrorFloorMaterial,
  createVolumetricConeMaterial,
  createTubeHalationMaterial,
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
import { buildBrutalistCorridorGeometry } from './baking/corridorGeometry';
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

/**
 * Build a bespoke procedural Brutalist Chamber reflection scene matching the real cathedral:
 * - Crooked warm aged sodium-ivory overhead tube strip (`y = +5.2m`)
 * - Flanking high cold slate-cyan clerestory light-slits (`x = ±6.8m, y = +5.4m`)
 * - Dark wet slate floor bounce & oxidized rust-iron side accents
 * Pre-filtered via `PMREMGenerator` so every wet concrete ridge, hammered nail head,
 * kada, rebar rod, and cheek tear reflects the true chamber instead of generic white softboxes!
 */
function createBrutalistChamberEnvScene(): THREE.Scene {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x050608);

  // Dark matte brutalist enclosure shell
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(16, 14, 28),
    new THREE.MeshBasicMaterial({ color: 0x0a0d11, side: THREE.BackSide }),
  );
  envScene.add(shell);

  // Wet floor mirror reflection strip directly below the crooked sodium tube
  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 16.0),
    new THREE.MeshBasicMaterial({ color: 0x3b2d1f }),
  );
  floorBounce.rotation.x = -Math.PI / 2;
  floorBounce.position.set(0, -6.9, 0);
  envScene.add(floorBounce);

  // Crooked warm aged sodium-ivory overhead fluorescent tube strip (HDR > 1.0!)
  const warmTubeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  warmTubeMat.color.setRGB(5.8, 4.6, 3.3);
  const warmTube = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 6.2), warmTubeMat);
  warmTube.position.set(-0.25, 5.2, -1.5);
  warmTube.rotation.set(0.08, 0.34, -0.22);
  envScene.add(warmTube);

  // Soft warm halation ceiling bounce panel directly above the tube
  const warmBounceMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  warmBounceMat.color.setRGB(1.45, 1.12, 0.82);
  const warmBounce = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 8.5), warmBounceMat);
  warmBounce.rotation.x = Math.PI / 2;
  warmBounce.position.set(0, 6.85, -1.5);
  envScene.add(warmBounce);

  // High cold slate-cyan clerestory slits along both upper side walls
  const coldSlitMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  coldSlitMat.color.setRGB(1.45, 2.25, 3.35);
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 4; i++) {
      const z = -9.0 + i * 6.0;
      const slit = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.2), coldSlitMat);
      slit.position.set(side * 7.85, 3.6, z);
      slit.rotation.y = -side * (Math.PI / 2);
      envScene.add(slit);
    }
    // Restrained warm oxidized rust grazing accent on lower flanking piers
    const rustStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(18.0, 2.2),
      new THREE.MeshBasicMaterial({ color: 0x261812 }),
    );
    rustStrip.position.set(side * 7.8, -3.8, 0);
    rustStrip.rotation.y = -side * (Math.PI / 2);
    envScene.add(rustStrip);
  }

  return envScene;
}

/**
 * Chiseled multi-part brutalist stone & forged iron architectural details mounted around
 * the monolith throne so Shots 01, 02 & 04 read with crisp chiseled stone strata,
 * chamfered fracture bevels, mortar grooves, and rusted iron tie-rings!
 */
function buildChiseledStoneSlab(w: number, h: number, d: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, 3, 2, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Subtle chiseled chamfer & hand-hewn stone spall perturbation so edges never read as raw primitives
    const n1 = Math.sin(x * 13.7 + y * 9.3 + z * 11.1 + seed) * 0.012;
    const n2 = Math.cos(x * 7.9 - y * 15.1 + z * 8.4 + seed * 1.7) * 0.009;
    const edgePull = (Math.abs(x) / Math.max(w * 0.5, 0.01) > 0.85 && Math.abs(y) / Math.max(h * 0.5, 0.01) > 0.85) ? 0.94 : 1.0;
    pos.setXYZ(i, x * edgePull + n1, y * edgePull + n2 * 0.7, z * edgePull + n2);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildChiseledThroneDetails(
  stoneMat: THREE.Material,
  ironMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'ChiseledThroneDetails';

  // 1. Hand-hewn fractured plinth spalls & stepped base slabs tightly hugging the lower dais (`y = 0.14..0.44`)
  //    using the SAME probe-lit `throneStoneTriplanarMat` (zero uv1 mismatch, blends organically with throne_monolith.glb!)
  const baseSpalls: readonly [number, number, number, number, number, number, number][] = [
    [-0.68, 0.22, 0.36, 0.42, 0.18, 0.34, 0.14],
    [0.66, 0.24, 0.32, 0.40, 0.22, 0.36, -0.11],
    [0.0, 0.18, 0.58, 1.18, 0.11, 0.24, 0.02],
    [-0.84, 0.34, -0.06, 0.26, 0.40, 0.56, -0.06],
    [0.84, 0.36, -0.08, 0.28, 0.44, 0.54, 0.07],
  ];
  for (let i = 0; i < baseSpalls.length; i++) {
    const [x, y, z, w, h, d, ry] = baseSpalls[i];
    const slab = new THREE.Mesh(buildChiseledStoneSlab(w, h, d, i * 3.1 + 1.0), stoneMat);
    slab.position.set(x, y, z);
    slab.rotation.y = ry;
    g.add(slab);
  }

  // 2. Recessed forged rusted iron tie-rings & heavy bolted anchor brackets embedded into the monolith flanks
  const ringMounts: readonly [number, number, number, number][] = [
    [-0.64, 0.46, 0.46, 0.0],
    [0.64, 0.48, 0.44, 0.0],
    [-0.82, 0.64, -0.10, -Math.PI / 2],
    [0.82, 0.66, -0.12, Math.PI / 2],
  ];
  const plateGeo = new THREE.BoxGeometry(0.13, 0.15, 0.032);
  const boltGeo = new THREE.BoxGeometry(0.022, 0.022, 0.044);
  const ringGeo = new THREE.TorusGeometry(0.064, 0.012, 8, 18);
  for (const [x, y, z, rotY] of ringMounts) {
    const mount = new THREE.Group();
    mount.position.set(x, y, z);
    mount.rotation.y = rotY;
    mount.add(new THREE.Mesh(plateGeo, ironMat));
    for (const bx of [-0.042, 0.042]) {
      for (const by of [-0.048, 0.048]) {
        const bolt = new THREE.Mesh(boltGeo, ironMat);
        bolt.position.set(bx, by, 0.011);
        mount.add(bolt);
      }
    }
    const ring = new THREE.Mesh(ringGeo, ironMat);
    ring.position.set(0, -0.052, 0.038);
    ring.rotation.x = 0.24;
    mount.add(ring);
    g.add(mount);
  }

  return g;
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
  // Bespoke Brutalist Chamber PMREM reflection probe matching crooked sodium tube & cold clerestory slits!
  let chamberEnvTex: THREE.Texture | null = null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = createBrutalistChamberEnvScene();
    chamberEnvTex = pmrem.fromScene(envScene, 0.035).texture;
    scene.environment = chamberEnvTex;
    scene.environmentIntensity = 0.56;
    pmrem.dispose();
  } catch {
    // Graceful skip if PMREM unsupported on backend
  }

  scene.background = new THREE.Color(0x030406);
  scene.fog = new THREE.FogExp2(0x050709, 0.022);

  const chamberGroup = new THREE.Group();
  chamberGroup.name = 'SteppedBrutalistCathedral';
  scene.add(chamberGroup);

  const leftHallWing = new THREE.Group();
  const rightHallWing = new THREE.Group();
  const ceilingGroup = new THREE.Group();
  chamberGroup.add(leftHallWing, rightHallWing, ceilingGroup);

  // ============================================================================
  // HYBRID NEURAL-GUIDED PBR + 4-BOUNCE PATH-TRACED BAKED GI MATERIALS
  // Static UV1-packed concrete samples `lm_tube` & `lm_clerestory`; sculpted piers,
  // throne monolith, iron hardware & actors sample the 32x20x64 3D L1 SH probe volume!
  // ============================================================================
  const ntcWall = assets.ntc?.materials.wallConcrete;
  const ntcThrone = assets.ntc?.materials.throneStone;
  const ntcWalkway = assets.ntc?.materials.walkwayFissure;
  const ntcFloor = assets.ntc?.materials.floorGrit;
  const bakedGi = assets.bakedGi;
  const hasBakedGi = Boolean(bakedGi);

  // Build shared dense brutalist micro-architecture matching the C++17 baker bit-for-bit!
  const corridor = buildBrutalistCorridorGeometry();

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
      bakedGi,
      bakedGiMode: 'probes',
    },
  );

  const wallConcreteTriplanarMat = createHybridArchitectureMaterial(
    assets.pbr.wallConcrete,
    NEURAL_WALL_CONCRETE,
    neuralFluid,
    uniforms,
    {
      tintHex: 0xa8aeb6,
      uvScale: 0.30,
      useVertexColor: false,
      bumpScale: 0.056,
      moistureHeight: 1.50,
      dissolveWithEclipse: true,
      ntcMat: ntcWall,
      rc3d,
      bakedGi,
      bakedGiMode: 'lightmap',
    },
  );

  const atriumWallTriplanarMat = createHybridArchitectureMaterial(
    assets.pbr.wallConcrete,
    NEURAL_WALL_CONCRETE,
    neuralFluid,
    uniforms,
    {
      tintHex: 0xb2b8c0,
      uvScale: 0.28,
      useVertexColor: false,
      bumpScale: 0.052,
      moistureHeight: 0.65,
      dissolveWithEclipse: true,
      ntcMat: ntcWall,
      rc3d,
      bakedGi,
      bakedGiMode: 'lightmap',
    },
  );

  const throneStoneTriplanarMat = createHybridArchitectureMaterial(
    assets.pbr.throneStone,
    NEURAL_THRONE_MONOLITH,
    neuralFluid,
    uniforms,
    {
      tintHex: 0xa4a8ae,
      uvScale: 0.65,
      useVertexColor: false,
      bumpScale: 0.064,
      moistureHeight: 0.78,
      dissolveWithEclipse: false,
      morphWithEclipse: true,
      ntcMat: ntcThrone,
      rc3d,
      bakedGi,
      bakedGiMode: 'probes',
    },
  );

  // Dedicated UV2-lightmapped throne material (`foil` Auto-UV2 + 512px C++17 4-bounce GI in every carved fracture!)
  const throneStoneBakedMat = bakedGi?.hasThroneLightmap
    ? createHybridArchitectureMaterial(
        assets.pbr.throneStone,
        NEURAL_THRONE_MONOLITH,
        neuralFluid,
        uniforms,
        {
          tintHex: 0xa4a8ae,
          uvScale: 0.65,
          useVertexColor: false,
          bumpScale: 0.064,
          moistureHeight: 0.78,
          dissolveWithEclipse: false,
          morphWithEclipse: true,
          ntcMat: ntcThrone,
          rc3d,
          bakedGi,
          bakedGiMode: 'throne_lightmap',
        },
      )
    : throneStoneTriplanarMat;

  const daisStoneTriplanarMat = createHybridArchitectureMaterial(
    assets.pbr.throneStone,
    NEURAL_THRONE_MONOLITH,
    neuralFluid,
    uniforms,
    {
      tintHex: 0x7a7e84,
      uvScale: 0.48,
      useVertexColor: false,
      bumpScale: 0.050,
      moistureHeight: 0.45,
      dissolveWithEclipse: true,
      ntcMat: ntcThrone,
      rc3d,
      bakedGi,
      bakedGiMode: 'lightmap',
    },
  );

  const portalConcreteMat = createHybridArchitectureMaterial(
    assets.pbr.wallConcrete,
    NEURAL_WALL_CONCRETE,
    neuralFluid,
    uniforms,
    {
      tintHex: 0x52565c,
      uvScale: 0.26,
      useVertexColor: false,
      bumpScale: 0.048,
      moistureHeight: 1.35,
      dissolveWithEclipse: false,
      morphWithEclipse: true,
      ntcMat: ntcWall,
      rc3d,
      bakedGi,
      bakedGiMode: 'lightmap',
    },
  );

  const perimeterPierMat = createHybridArchitectureMaterial(
    assets.pbr.wallConcrete,
    NEURAL_PILLAR_STONE,
    neuralFluid,
    uniforms,
    {
      tintHex: 0x1a221b,
      uvScale: 0.32,
      useVertexColor: true,
      bumpScale: 0.060,
      moistureHeight: 2.2,
      dissolveWithEclipse: false,
      morphWithEclipse: true,
      ntcMat: ntcWall,
      rc3d,
      bakedGi,
      bakedGiMode: 'probes',
      giScale: 0.55,
      giAlbedoFloor: 0.025,
    },
  );

  const rustedIronMat = createNeuralForgedIronMaterial({
    baseHex: 0x2c2520,
    rustTintHex: 0x361e14,
    metalness: 0.80,
    bumpScale: 0.025,
    uniforms,
    rc3d,
    bakedGi,
  });

  // ============================================================================
  // 1. LIVE TSL PLANAR REFLECTOR + `handwired` NEURAL FLUID + BAKED LIGHTMAP FLOOR
  // ============================================================================
  const { material: mirrorFloorMat, reflectorTarget } = createMirrorFloorMaterial(
    assets.pbr.floorGrit,
    neuralFluid,
    uniforms,
    isSoftwareGl,
    rc3d,
    ntcFloor,
    bakedGi,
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
  // 2. CENTRAL RAISED FISSURE WALKWAY + SEGMENTED CURBS, GRATES & RUBBLE
  // ============================================================================
  const walkwayGeo = new THREE.PlaneGeometry(2.38, 26.0, 48, 140);
  walkwayGeo.rotateX(-Math.PI / 2);
  const walkwayMat = createHybridFissureWalkwayMaterial(
    assets.pbr.walkwayFissure,
    neuralFluid,
    uniforms,
    rc3d,
    ntcWalkway,
    bakedGi,
  );
  const fissureWalkway = new THREE.Mesh(walkwayGeo, walkwayMat);
  fissureWalkway.position.set(0, 0.105, 7.0);
  fissureWalkway.receiveShadow = !isSoftwareGl;
  scene.add(fissureWalkway);

  // Dense UV1-baked chamber floor details (2-step chamfered curbs, back bulkheads, broken rubble) + iron drainage grates & stray nails
  const chamberStaticMesh = new THREE.Mesh(
    corridor.geometries.chamberStaticConcrete,
    wallConcreteTriplanarMat,
  );
  chamberStaticMesh.receiveShadow = !isSoftwareGl;
  const chamberIronMesh = new THREE.Mesh(corridor.geometries.chamberIron, rustedIronMat);
  chamberIronMesh.castShadow = !isSoftwareGl;
  chamberIronMesh.receiveShadow = !isSoftwareGl;
  chamberGroup.add(chamberStaticMesh, chamberIronMesh);

  // ============================================================================
  // 3. STEPPED CHAMFERED BRUTALIST DAIS & MONOLITH STONE THRONE
  // ============================================================================
  const throneGroup = new THREE.Group();
  throneGroup.position.set(0, 0, -5.5);

  const daisMesh = new THREE.Mesh(corridor.geometries.daisConcrete, daisStoneTriplanarMat);
  daisMesh.receiveShadow = !isSoftwareGl;
  throneGroup.add(daisMesh);

  if (assets.props.throne) {
    const throneClone = assets.props.throne.clone(true);
    throneClone.scale.set(1.52, 1.38, 1.42);
    throneClone.position.set(0, 0.14, -0.22);
    throneClone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = !isSoftwareGl;
        m.receiveShadow = !isSoftwareGl;
        const hasUv1 = Boolean(m.geometry?.getAttribute('uv1'));
        m.material = hasUv1 && bakedGi?.hasThroneLightmap ? throneStoneBakedMat : throneStoneTriplanarMat;
      }
    });
    throneGroup.add(throneClone);
  } else {
    const fallbackThrone = buildFallbackThroneGroup(throneStoneTriplanarMat);
    fallbackThrone.position.set(0, 0.14, -0.22);
    throneGroup.add(fallbackThrone);
  }

  // Augment monolith throne with chiseled stepped stone strata, fractured bevels & bolted iron tie-rings
  const chiseledThroneDetails = buildChiseledThroneDetails(
    throneStoneTriplanarMat,
    rustedIronMat,
  );
  chiseledThroneDetails.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = !isSoftwareGl;
      child.receiveShadow = !isSoftwareGl;
    }
  });
  throneGroup.add(chiseledThroneDetails);

  // Soft analytic radial contact shadow under the dais (zero CanvasTexture!)
  const throneShadowMat = createAnalyticRadialShadowMaterial(0.76);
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

  // Dense UV1-baked left/right brutalist micro-architecture (board-formed walls, damp plinths,
  // haunched pier corbels, coffered 5.8m soffits, atrium ledges, bolted cages, conduits & rebar!)
  const leftWingConcreteMesh = new THREE.Mesh(
    corridor.geometries.leftWingConcrete,
    wallConcreteTriplanarMat,
  );
  leftWingConcreteMesh.receiveShadow = !isSoftwareGl;
  const rightWingConcreteMesh = new THREE.Mesh(
    corridor.geometries.rightWingConcrete,
    wallConcreteTriplanarMat,
  );
  rightWingConcreteMesh.receiveShadow = !isSoftwareGl;

  const leftWingIronMesh = new THREE.Mesh(corridor.geometries.leftWingIron, rustedIronMat);
  const rightWingIronMesh = new THREE.Mesh(corridor.geometries.rightWingIron, rustedIronMat);
  leftHallWing.add(leftWingConcreteMesh, leftWingIronMesh);
  rightHallWing.add(rightWingConcreteMesh, rightWingIronMesh);

  // High 15.6m atrium roof slab + stepped monumental concrete transverse ceiling ribs (UV1-baked!)
  const atriumCeilingMesh = new THREE.Mesh(
    corridor.geometries.ceilingConcrete,
    atriumWallTriplanarMat,
  );
  ceilingGroup.add(atriumCeilingMesh);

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
  // 5. MONUMENTAL TRIPLE-STEPPED DARK PORTAL REVEAL (z = -38m)
  //    Remains as a looming dark threshold in Act III mist where new cultists emerge!
  // ============================================================================
  const darkPortalGroup = new THREE.Group();
  darkPortalGroup.position.set(0, 0, -38.0);
  scene.add(darkPortalGroup);

  const portalArchMesh = new THREE.Mesh(corridor.geometries.darkPortalConcrete, portalConcreteMat);
  const portalIronMesh = new THREE.Mesh(corridor.geometries.portalIron, rustedIronMat);
  darkPortalGroup.add(portalArchMesh, portalIronMesh);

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
  // 6. CROOKED HERO OVERHEAD FLUORESCENT TUBE (HDR LINEAR EMISSIVE) + SUSPENSION CHAINS
  // ============================================================================
  const heroFixture = new THREE.Group();
  heroFixture.position.set(-0.22, 5.05, -4.85);
  heroFixture.rotation.set(0.08, 0.34, -0.22); // Painting 1 crooked tilt

  const tubeHousing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 2.25), rustedIronMat);
  tubeHousing.position.y = 0.08;
  heroFixture.add(tubeHousing);

  // Unclamped linear HDR emissive tube (> 3.0 linear) so bloom & HDR display headroom glow genuinely!
  const heroTubeMat = new THREE.MeshBasicMaterial({ color: 0xf4f7fa, toneMapped: false });
  const heroTubeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.1, 12), heroTubeMat);
  heroTubeMesh.rotation.x = Math.PI / 2;
  heroFixture.add(heroTubeMesh);

  // Soft misty photographic fluorescent halation halo around the crooked tube (matches Painting 1 on both GPU & WebGL2!)
  const tubeHaloMat = createTubeHalationMaterial(uniforms);
  const tubeHaloPlaneA = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 3.65), tubeHaloMat);
  tubeHaloPlaneA.rotation.x = Math.PI / 2;
  tubeHaloPlaneA.position.y = -0.02;
  tubeHaloPlaneA.renderOrder = 5;
  const tubeHaloPlaneB = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 3.45), tubeHaloMat);
  tubeHaloPlaneB.rotation.set(0, Math.PI / 2, Math.PI / 2);
  tubeHaloPlaneB.position.y = -0.02;
  tubeHaloPlaneB.renderOrder = 5;
  heroFixture.add(tubeHaloPlaneA, tubeHaloPlaneB);
  debugOverlayMeshes.push(tubeHaloPlaneA, tubeHaloPlaneB);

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

  const tubeSpot = new THREE.SpotLight(0xffe4c2, 24, 44, Math.PI * 0.42, 0.90, 1.45);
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

  // Cold top clerestory / cosmic rim directional light matching the cold cyan clerestory GI bake
  const rimDir = new THREE.DirectionalLight(0x7ea8cc, 0.36);
  rimDir.position.set(2.5, 13.5, -9.0);
  scene.add(rimDir);

  // Oxidized moss-green Planetary Eclipse PointLight
  const orbPoint = new THREE.PointLight(0x88b856, 0, 145, 1.05);
  orbPoint.position.set(0.4, 1.65, 0.8);
  scene.add(orbPoint);

  // Grazing central nave bounce raking sculpted inner faces of the flanking piers (zeroed when baked GI is active)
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
    // Dial overhead SpotLight WAY down so re-baked colored 4-bounce GI (~75% of luminance) & micro-architecture
    // visibly lead the frame while tubeSpot provides crisp soft actor shadows & wet specular catchlights!
    tubeSpot.intensity = (hasBakedGi ? 24 : 96) * k;
    throneBounce.intensity = hasBakedGi
      ? 0.0
      : 15.0 * (1.0 - 0.88 * neuralMix) * k * (1 - state.eclipseMix) +
        2.4 * (1.0 - 0.85 * neuralMix) * state.orbGlow;
    // Modulate bespoke chamber PMREM intensity live with overhead tube flicker & Act II dissolve!
    if (chamberEnvTex) {
      scene.environmentIntensity = isDebug
        ? 0.0
        : (0.22 + 0.42 * k) * (1.0 - 0.62 * state.eclipseMix);
    }
    const hdrTubePeak = 3.25;
    heroTubeMat.color.setRGB(
      0.06 + hdrTubePeak * 1.05 * k,
      0.05 + hdrTubePeak * 0.90 * k,
      0.04 + hdrTubePeak * 0.72 * k,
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
    (scene.fog as THREE.FogExp2).density = THREE.MathUtils.lerp(0.022, 0.0052, state.eclipseMix);
    // Keep hemi ultra-low so directional colored 4-bounce GI + chamber PMREM lead the shadows
    const act1Hemi = hasBakedGi ? 0.012 : THREE.MathUtils.lerp(0.13, 0.025, neuralMix);
    const act2Hemi = THREE.MathUtils.lerp(0.28, 0.10, neuralMix);
    hemi.intensity = THREE.MathUtils.lerp(act1Hemi, act2Hemi, state.eclipseMix);
    rimDir.color.setRGB(
      THREE.MathUtils.lerp(0.48, 0.56, state.eclipseMix),
      THREE.MathUtils.lerp(0.68, 0.78, state.eclipseMix),
      THREE.MathUtils.lerp(0.88, 0.38, state.eclipseMix),
    );
    const act1Rim = (hasBakedGi ? 0.26 : 0.36) * Math.max(k, 0.26);
    const act2Rim = THREE.MathUtils.lerp(1.25, 0.52, neuralMix);
    rimDir.intensity = THREE.MathUtils.lerp(
      act1Rim,
      act2Rim * Math.max(state.orbGlow, 0.22),
      state.eclipseMix,
    );
  };

  const dispose = () => {
    chamberEnvTex?.dispose();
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
