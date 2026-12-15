import * as THREE from 'three/webgpu';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import type { AssetManifest } from '../assets';
import type { FilmUniforms } from '../shaders';
import { bakeBindPoseRestAttributes } from '../retarget';
import { createForgedNailGeometry } from '../characters';
import { buildBlackPattiClothGeometry } from '../neural/nedoCloth';
import {
  createHybridArchitectureMaterial,
  createHybridFissureWalkwayMaterial,
  createHybridSkinnedCharcoalMaterial,
  createHybridSkinnedSaariMaterial,
  createNeuralBlackPattiMaterial,
  createNeuralForgedIronMaterial,
  createNeuralSplinteredWoodMaterial,
  createNeuralWetTearMaterial,
  NEURAL_FLOOR_GRIT,
  NEURAL_THRONE_MONOLITH,
  NEURAL_WALL_CONCRETE,
} from '../neural/neuralMaterials';
import type { HandwiredNeuralFluid } from '../neural/handwiredFluid';
import type { RadianceCascades3D } from '../neural/radianceCascades3D';
import {
  createStudioPedestal,
  createStudioPlaqueStand,
  type StudioPlaqueHandle,
} from './studioEnvironment';
import { getStationsForSpace, type ZooControlState } from './studioRegistry';

export interface ZooSpaceHandle {
  group: THREE.Group;
  plaques: StudioPlaqueHandle[];
  update: (dt: number, elapsed: number, state: ZooControlState, uniforms: FilmUniforms) => void;
  dispose: () => void;
}

function makeMiniLabelPlate(text: string, sub: string, maxAniso: number): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0e1014';
  ctx.fillRect(0, 0, 384, 96);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 376, 88);
  ctx.fillStyle = '#f2efe9';
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 192, 42);
  ctx.fillStyle = '#a8b0bc';
  ctx.font = '500 18px "Courier Prime", monospace';
  ctx.fillText(sub, 192, 74);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.74, 0.185),
    new THREE.MeshBasicMaterial({ map: tex }),
  );
  mesh.rotation.x = -0.42;
  return mesh;
}

export function createZooSpace(
  assets: AssetManifest,
  uniforms: FilmUniforms,
  neuralFluid: HandwiredNeuralFluid,
  rc3d: RadianceCascades3D,
  isSoftwareGl: boolean,
  maxAnisotropy: number,
): ZooSpaceHandle {
  const group = new THREE.Group();
  group.name = 'NarahZooSpace';

  const plaques: StudioPlaqueHandle[] = [];
  for (const spec of getStationsForSpace('zoo')) {
    const handle = createStudioPlaqueStand(spec, maxAnisotropy);
    plaques.push(handle);
    group.add(handle.group);
  }

  const spinTargets: THREE.Object3D[] = [];
  const ntc = assets.ntc?.materials;

  // Build all 10 production materials so every Zoo specimen & shader ball is 100% live!
  const wallConcreteMat = createHybridArchitectureMaterial(
    assets.pbr.wallConcrete,
    NEURAL_WALL_CONCRETE,
    neuralFluid,
    uniforms,
    {
      tintHex: 0xc2c8d2,
      uvScale: 0.48,
      bumpScale: 0.055,
      ntcMat: ntc?.wallConcrete,
      rc3d,
      bakedGi: assets.bakedGi,
      bakedGiMode: 'probes',
    },
  );
  const throneStoneMat = createHybridArchitectureMaterial(
    assets.pbr.throneStone,
    NEURAL_THRONE_MONOLITH,
    neuralFluid,
    uniforms,
    {
      tintHex: 0xdedbd4,
      uvScale: 0.56,
      bumpScale: 0.058,
      ntcMat: ntc?.throneStone,
      rc3d,
      bakedGi: assets.bakedGi,
      bakedGiMode: 'probes',
    },
  );
  const walkwayFissureMat = createHybridFissureWalkwayMaterial(
    assets.pbr.walkwayFissure,
    neuralFluid,
    uniforms,
    rc3d,
    ntc?.walkwayFissure,
    assets.bakedGi,
  );
  const floorGritMat = createHybridArchitectureMaterial(
    assets.pbr.floorGrit,
    NEURAL_FLOOR_GRIT,
    neuralFluid,
    uniforms,
    {
      tintHex: 0xb6bcc4,
      uvScale: 0.62,
      bumpScale: 0.052,
      ntcMat: ntc?.floorGrit,
      rc3d,
      bakedGi: assets.bakedGi,
      bakedGiMode: 'probes',
    },
  );
  const charcoalSkinMat = createHybridSkinnedCharcoalMaterial(assets.charcoal, uniforms, {
    tintHex: 0x62666e,
    rimStrength: 0.42,
    ntcMat: ntc?.charcoal,
    rc3d,
    bakedGi: assets.bakedGi,
  });
  const forgedIronMat = createNeuralForgedIronMaterial({
    baseHex: 0x524a44,
    rustTintHex: 0x42261a,
    metalness: 0.88,
    bumpScale: 0.030,
    uniforms,
    rc3d,
    bakedGi: assets.bakedGi,
  });
  const saariMat = createHybridSkinnedSaariMaterial(
    assets.charcoal,
    uniforms,
    rc3d,
    ntc?.charcoal,
    assets.bakedGi,
  );
  const pattiMat = createNeuralBlackPattiMaterial(uniforms, rc3d, assets.bakedGi);
  const woodMat = createNeuralSplinteredWoodMaterial(uniforms, rc3d, assets.bakedGi);
  const tearMat = createNeuralWetTearMaterial(uniforms);

  // =========================================================================
  // AISLE Z1 (z = -2.0): 4 ANNY Characters + 5 Hero Props + 4x Macro Nails
  // =========================================================================
  const z1Group = new THREE.Group();
  z1Group.position.set(0, 0, -2.0);
  group.add(z1Group);

  const actorLineup: readonly [string, string, THREE.Group | null, number, number][] = [
    ['Justice Lady', 'ANNY · 1.70m', assets.characters.justiceLady, -6.2, 1.70],
    ['Gaunt Cultist', 'ANNY · 1.78m', assets.characters.cultistGaunt, -4.7, 1.78],
    ['Sprinter', 'ANNY · 1.66m', assets.characters.cultistSprinter, -3.2, 1.66],
    ['Weird One', 'ANNY · 1.72m', assets.characters.cultistWeird, -1.7, 1.72],
  ];

  const _tmpBox = new THREE.Box3();
  const _tmpSize = new THREE.Vector3();

  for (const [label, sub, tmpl, xPos, targetH] of actorLineup) {
    const ped = createStudioPedestal(1.2, 0.14, 1.2, 0x4b515c);
    ped.position.set(xPos, 0, 0);
    z1Group.add(ped);

    if (tmpl) {
      const clone = cloneSkeleton(tmpl);
      bakeBindPoseRestAttributes(clone);
      clone.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh) {
          m.material = charcoalSkinMat;
          m.castShadow = !isSoftwareGl;
          m.receiveShadow = !isSoftwareGl;
          m.frustumCulled = false;
        }
      });
      clone.updateMatrixWorld(true);
      _tmpBox.setFromObject(clone);
      _tmpBox.getSize(_tmpSize);
      const scaleNorm = _tmpSize.y > 0.2 ? targetH / _tmpSize.y : 1.0;
      clone.scale.multiplyScalar(scaleNorm);
      clone.updateMatrixWorld(true);
      _tmpBox.setFromObject(clone);
      clone.position.set(xPos, 0.14 - _tmpBox.min.y, 0);

      // Mount signature folded cotton patti + 28 forged crown nails on Zoo Justice Lady
      if (label === 'Justice Lady') {
        const crownGrp = new THREE.Group();
        crownGrp.position.set(xPos, 0.14 + targetH - 0.11, 0.01);
        const nailGeo = createForgedNailGeometry('straight');
        const nailInst = new THREE.InstancedMesh(nailGeo, forgedIronMat, 28);
        const dummy = new THREE.Object3D();
        const up = new THREE.Vector3(0, 1, 0);
        for (let i = 0; i < 28; i++) {
          const phi = Math.acos(1 - (i + 0.5) / 28) * 0.62;
          const th = i * 2.3999;
          const r = 0.085;
          const nx = Math.sin(phi) * Math.cos(th) * r;
          const ny = Math.cos(phi) * r * 1.1;
          const nz = Math.sin(phi) * Math.sin(th) * r;
          const dir = new THREE.Vector3(nx, Math.max(0.2, ny), nz).normalize();
          dummy.position.set(nx, ny, nz);
          dummy.quaternion.setFromUnitVectors(up, dir);
          dummy.scale.setScalar(0.85);
          dummy.updateMatrix();
          nailInst.setMatrixAt(i, dummy.matrix);
        }
        nailInst.instanceMatrix.needsUpdate = true;
        crownGrp.add(nailInst);
        const pattiGeo = buildBlackPattiClothGeometry().geometry;
        const pattiMesh = new THREE.Mesh(pattiGeo, pattiMat);
        pattiMesh.position.set(xPos, 0.14 + targetH - 0.17, 0.0);
        z1Group.add(crownGrp, pattiMesh);
      }
      z1Group.add(clone);
    }

    const plate = makeMiniLabelPlate(label, sub, maxAnisotropy);
    plate.position.set(xPos, 0.16, 0.78);
    z1Group.add(plate);
  }

  // 4x Macro Forged Blacksmith Nail Showcase Pedestal (cleanly slotted beside Weird One — zero overlap!)
  const nailPed = createStudioPedestal(1.25, 0.76, 1.05, 0x6e4e35);
  nailPed.position.set(-0.2, 0, 0);
  z1Group.add(nailPed);

  const nailShowcase = new THREE.Group();
  nailShowcase.position.set(-0.2, 0.94, 0);
  const variants: readonly ['straight' | 'bent' | 'twisted', number][] = [
    ['straight', -0.32],
    ['bent', 0.0],
    ['twisted', 0.32],
  ];
  for (const [v, ox] of variants) {
    const mesh = new THREE.Mesh(createForgedNailGeometry(v), forgedIronMat);
    mesh.position.set(ox, 0, 0);
    mesh.scale.setScalar(4.0);
    nailShowcase.add(mesh);
  }
  z1Group.add(nailShowcase);
  spinTargets.push(nailShowcase);

  const nailPlate = makeMiniLabelPlate('Forged Nails (4x)', 'Straight · Bent · Twisted', maxAnisotropy);
  nailPlate.position.set(-0.2, 0.14, 0.76);
  z1Group.add(nailPlate);

  // Sculpted Hero GLB Props on beveled studio pedestals
  const propSpecs: readonly [string, string, THREE.Group | null, number, number, THREE.Material | null][] = [
    ['Monolith Throne', 'throne_monolith.glb', assets.props.throne, 1.25, 0.62, throneStoneMat],
    ['Brutalist Pillar', 'brutalist_pillar.glb', assets.props.pillar, 2.65, 0.44, wallConcreteMat],
    ['Cultist Mask', 'cultist_mask.glb', assets.props.mask, 3.95, 0.70, null],
    ['Cult Hammer', 'cult_hammer.glb', assets.props.hammer, 5.15, 0.64, null],
    ['Spiked Pauldron', 'cult_pauldron.glb', assets.props.pauldron, 6.35, 0.66, null],
  ];

  for (const [label, sub, tmpl, xPos, scale, matOverride] of propSpecs) {
    const pedH = label === 'Monolith Throne' || label === 'Brutalist Pillar' ? 0.24 : 0.78;
    const ped = createStudioPedestal(1.12, pedH, 1.12, 0x574c3e);
    ped.position.set(xPos, 0, 0);
    z1Group.add(ped);

    const holder = new THREE.Group();
    holder.position.set(xPos, pedH + (pedH > 0.5 ? 0.36 : 0.02), 0);
    if (tmpl) {
      const c = tmpl.clone(true);
      c.scale.setScalar(scale);
      if (matOverride) {
        c.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) m.material = matOverride;
        });
      }
      holder.add(c);
    } else {
      holder.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.28), forgedIronMat));
    }
    z1Group.add(holder);
    spinTargets.push(holder);

    const plate = makeMiniLabelPlate(label, sub, maxAnisotropy);
    plate.position.set(xPos, 0.14, 0.76);
    z1Group.add(plate);
  }

  // =========================================================================
  // AISLE Z2 (z = 3.2): 10 Production PBR & NTC Neural Material Shader Balls
  // =========================================================================
  const z2Group = new THREE.Group();
  z2Group.position.set(0, 0, 3.2);
  group.add(z2Group);

  const sphereGeo = new THREE.SphereGeometry(0.32, 32, 24);
  // Bake restPosition & restNormal onto calibration sphere so skinned charcoal/saari shaders render cleanly
  const posAttr = sphereGeo.getAttribute('position');
  const normAttr = sphereGeo.getAttribute('normal');
  sphereGeo.setAttribute('restPosition', posAttr.clone());
  sphereGeo.setAttribute('restNormal', normAttr.clone());

  const materialSwatches: readonly [string, string, THREE.Material][] = [
    ['Wall Concrete', 'NTC Neural', wallConcreteMat],
    ['Throne Stone', 'NTC Neural', throneStoneMat],
    ['Walkway Fissure', 'NTC Neural', walkwayFissureMat],
    ['Floor Grit', 'NTC Neural', floorGritMat],
    ['Charcoal Skin', 'NTC + Coat', charcoalSkinMat],
    ['Forged Iron', 'Rust + Bevel', forgedIronMat],
    ['Black Saari', 'Woven Silk', saariMat],
    ['Black Patti', 'Matte Cotton', pattiMat],
    ['Splintered Wood', 'Grain TSL', woodMat],
    ['Wet Tears', 'Fresnel Gloss', tearMat],
  ];

  for (let i = 0; i < materialSwatches.length; i++) {
    const [label, sub, mat] = materialSwatches[i];
    const row = i < 5 ? 0 : 1;
    const col = i % 5;
    const xPos = (col - 2) * 1.55;
    const zPos = row * 1.65 - 0.55;

    const ped = createStudioPedestal(0.76, 0.68, 0.76, row === 0 ? 0x526478 : 0x62574a);
    ped.position.set(xPos, 0, zPos);
    z2Group.add(ped);

    const ball = new THREE.Mesh(sphereGeo, mat);
    ball.position.set(xPos, 1.04, zPos);
    ball.castShadow = !isSoftwareGl;
    ball.receiveShadow = !isSoftwareGl;
    z2Group.add(ball);
    spinTargets.push(ball);

    const plate = makeMiniLabelPlate(label, sub, maxAnisotropy);
    plate.position.set(xPos, 0.12, zPos + 0.52);
    z2Group.add(plate);
  }

  // =========================================================================
  // AISLE Z3 (x = 5.6, z = 1.2): Macbeth Chrome, 18% Gray & Roughness Ramp
  // =========================================================================
  const z3Group = new THREE.Group();
  z3Group.position.set(5.6, 0, 1.2);
  group.add(z3Group);

  const calPed = createStudioPedestal(2.2, 0.68, 1.3, 0x706652);
  z3Group.add(calPed);

  const chromeBall = new THREE.Mesh(
    sphereGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1.0, roughness: 0.03 }),
  );
  chromeBall.position.set(-0.55, 1.05, -0.15);
  const grayBall = new THREE.Mesh(
    sphereGeo,
    new THREE.MeshStandardMaterial({ color: 0x767676, metalness: 0.0, roughness: 0.92 }),
  );
  grayBall.position.set(0.55, 1.05, -0.15);
  z3Group.add(chromeBall, grayBall);

  // 5-step Roughness Ramp (0.10 -> 0.94)
  const rampGeo = new THREE.SphereGeometry(0.14, 20, 16);
  const rampSteps = [0.10, 0.30, 0.50, 0.72, 0.94];
  for (let i = 0; i < rampSteps.length; i++) {
    const rb = new THREE.Mesh(
      rampGeo,
      new THREE.MeshStandardMaterial({
        color: 0xc8ccd4,
        metalness: 0.55,
        roughness: rampSteps[i],
      }),
    );
    rb.position.set((i - 2) * 0.38, 0.84, 0.38);
    z3Group.add(rb);
  }

  const update = (dt: number, _elapsed: number, state: ZooControlState, u: FilmUniforms) => {
    u.uNeuralMix.value = state.neuralPbrEnabled ? 1.0 : 0.0;
    u.uDebugMode.value =
      state.inspectorMode === 'gi' ? 1.0 : state.inspectorMode === 'normals' ? 2.0 : 0.0;
    // Allow scrubbing Eclipse (W, b) morph right on the Zoo material balls
    if (state.eclipseMorph > 0.005) {
      u.uEclipseMix.value = state.eclipseMorph;
    }

    if (state.turntableSpin) {
      for (const target of spinTargets) {
        target.rotation.y += dt * 0.48;
      }
    }
  };

  const dispose = () => {
    sphereGeo.dispose();
    rampGeo.dispose();
  };

  return { group, plaques, update, dispose };
}
