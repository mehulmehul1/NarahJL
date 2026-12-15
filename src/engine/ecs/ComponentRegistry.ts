import type { ZodTypeAny } from 'zod';
import {
  ArkitFaceComponentSchema,
  AudioSourceComponentSchema,
  CameraComponentSchema,
  ColliderComponentSchema,
  CrowdBrainComponentSchema,
  GradeVolumeComponentSchema,
  InstancedMeshComponentSchema,
  LightComponentSchema,
  MaterialComponentSchema,
  MeshComponentSchema,
  NedoClothComponentSchema,
  NedoSoftBodyComponentSchema,
  NeuralFluidComponentSchema,
  ParticlesComponentSchema,
  PixelNetOpticsComponentSchema,
  ProceduralArchitectureComponentSchema,
  RetargetRigComponentSchema,
  Splat3DComponentSchema,
  TransformComponentSchema,
  VolumetricShaftComponentSchema,
  type ComponentKey,
  type ComponentMap,
} from '../schema/scene.schema';

export interface ComponentDescriptor<K extends ComponentKey = ComponentKey> {
  readonly key: K;
  readonly label: string;
  readonly category: 'core' | 'rendering' | 'character' | 'simulation' | 'audio' | 'cinematography';
  readonly schema: ZodTypeAny;
  readonly createDefault: () => NonNullable<ComponentMap[K]>;
}

/**
 * Typed ComponentRegistry holding schemas, categories, and default factories
 * for all 19 Tier-1 Narah Studio Engine components (including splat3d).
 */
export class ComponentRegistry {
  private readonly descriptors = new Map<ComponentKey, ComponentDescriptor>();

  constructor() {
    this.registerDefaults();
  }

  register<K extends ComponentKey>(descriptor: ComponentDescriptor<K>): void {
    this.descriptors.set(descriptor.key, descriptor as unknown as ComponentDescriptor);
  }

  get<K extends ComponentKey>(key: K): ComponentDescriptor<K> | undefined {
    return this.descriptors.get(key) as ComponentDescriptor<K> | undefined;
  }

  has(key: ComponentKey): boolean {
    return this.descriptors.has(key);
  }

  list(): ComponentDescriptor[] {
    return Array.from(this.descriptors.values());
  }

  validateComponent<K extends ComponentKey>(key: K, value: unknown): NonNullable<ComponentMap[K]> {
    const desc = this.descriptors.get(key);
    if (!desc) {
      throw new Error(`Unknown component key: "${String(key)}"`);
    }
    return desc.schema.parse(value) as NonNullable<ComponentMap[K]>;
  }

  createDefault<K extends ComponentKey>(key: K): NonNullable<ComponentMap[K]> {
    const desc = this.descriptors.get(key);
    if (!desc) {
      throw new Error(`Unknown component key: "${String(key)}"`);
    }
    return desc.createDefault() as NonNullable<ComponentMap[K]>;
  }

  private registerDefaults(): void {
    this.register({
      key: 'transform',
      label: 'Transform',
      category: 'core',
      schema: TransformComponentSchema,
      createDefault: () => ({ position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }),
    });
    this.register({
      key: 'mesh',
      label: 'Mesh',
      category: 'rendering',
      schema: MeshComponentSchema,
      createDefault: () => ({ primitive: 'box', dimensions: [1, 1, 1], castShadow: true, receiveShadow: true, visible: true }),
    });
    this.register({
      key: 'proceduralArchitecture',
      label: 'Procedural Architecture',
      category: 'rendering',
      schema: ProceduralArchitectureComponentSchema,
      createDefault: () => ({ preset: 'brutalist_corridor_v2', lightmapResolution: 1024, kaayiMossHeightM: 0.42 }),
    });
    this.register({
      key: 'instancedMesh',
      label: 'Instanced Mesh',
      category: 'rendering',
      schema: InstancedMeshComponentSchema,
      createDefault: () => ({ asset: 'forged_nail', count: 16, layout: 'custom', frustumCulled: false }),
    });
    this.register({
      key: 'material',
      label: 'Material',
      category: 'rendering',
      schema: MaterialComponentSchema,
      createDefault: () => ({ preset: 'standardPbr', bakedGiMode: 'probes', dissolveWithEclipse: false }),
    });
    this.register({
      key: 'light',
      label: 'Light',
      category: 'rendering',
      schema: LightComponentSchema,
      createDefault: () => ({ kind: 'point', color: '#ffe4bc', intensity: 10, castShadow: false, giChannel: 'none' }),
    });
    this.register({
      key: 'camera',
      label: 'Camera',
      category: 'cinematography',
      schema: CameraComponentSchema,
      createDefault: () => ({ fov: 45, near: 0.1, far: 380, focusDistance: 6.5, dofBlur: 0.18, isMain: true }),
    });
    this.register({
      key: 'retargetRig',
      label: 'Retarget Rig',
      category: 'character',
      schema: RetargetRigComponentSchema,
      createDefault: () => ({
        skeletonAsset: 'models/justice_lady.glb',
        defaultClip: 'seated_idle',
        targetHeightM: 1.7,
        zeroSwimRestAttributes: true,
      }),
    });
    this.register({
      key: 'arkitFace',
      label: 'ARKit-52 Face',
      category: 'character',
      schema: ArkitFaceComponentSchema,
      createDefault: () => ({ enabled: true, blinkRateHz: 0.22, breathingCoupled: true }),
    });
    this.register({
      key: 'nedoCloth',
      label: 'NeDO Cloth',
      category: 'simulation',
      schema: NedoClothComponentSchema,
      createDefault: () => ({
        preset: 'saari_train',
        segments: [14, 28],
        massKg: 1.32,
        pinBone: 'm_Hips',
        maxWindG: 0.45,
      }),
    });
    this.register({
      key: 'nedoSoftBody',
      label: 'NeDO Soft Body',
      category: 'simulation',
      schema: NedoSoftBodyComponentSchema,
      createDefault: () => ({ stiffness: 0.45, damping: 0.18 }),
    });
    this.register({
      key: 'neuralFluid',
      label: 'Handwired Neural Fluid',
      category: 'simulation',
      schema: NeuralFluidComponentSchema,
      createDefault: () => ({
        resolution: 256,
        footprintX: [-8, 8],
        footprintZ: [-16, 16],
        maxImpulses: 16,
      }),
    });
    this.register({
      key: 'pixelNetOptics',
      label: 'Pixel-Net Optics',
      category: 'rendering',
      schema: PixelNetOpticsComponentSchema,
      createDefault: () => ({
        kind: 'volumetric_eclipse_orb',
        raymarchSteps: 16,
        baseRadiusM: 10.8,
        coronaColor: '#8ac24c',
      }),
    });
    this.register({
      key: 'crowdBrain',
      label: 'Crowd Brain MLP',
      category: 'character',
      schema: CrowdBrainComponentSchema,
      createDefault: () => ({
        agentCount: 10,
        mlpParams: 120,
        startTimeSec: 162.5,
        reactiveToStepInside: true,
      }),
    });
    this.register({
      key: 'audioSource',
      label: 'Spatial Audio Source',
      category: 'audio',
      schema: AudioSourceComponentSchema,
      createDefault: () => ({ cue: 'ambient_hum', spatial: true, gain: 1.0, loop: true }),
    });
    this.register({
      key: 'gradeVolume',
      label: 'Grade Volume',
      category: 'cinematography',
      schema: GradeVolumeComponentSchema,
      createDefault: () => ({
        act: 1,
        monochrome: 0.72,
        mossSplit: 0.0,
        crimsonBleed: 0.0,
        exposure: 1.05,
        vignette: 0.32,
      }),
    });
    this.register({
      key: 'volumetricShaft',
      label: 'Volumetric Shaft',
      category: 'rendering',
      schema: VolumetricShaftComponentSchema,
      createDefault: () => ({
        lengthM: 6.2,
        radiusTopM: 0.35,
        radiusBottomM: 2.4,
        color: '#d8e2ee',
        opacity: 0.18,
      }),
    });
    this.register({
      key: 'particles',
      label: 'Particles',
      category: 'rendering',
      schema: ParticlesComponentSchema,
      createDefault: () => ({ kind: 'dust_motes', count: 240, bounds: [10, 8, 24] }),
    });
    this.register({
      key: 'splat3d',
      label: '3D Gaussian Splat',
      category: 'rendering',
      schema: Splat3DComponentSchema,
      createDefault: () => ({
        src: 'splats/capture.spz',
        format: 'spz',
        coordinateSystem: 'y-up',
        opacity: 1.0,
        enableDepthWrite: false,
      }),
    });
    this.register({
      key: 'collider',
      label: 'Physical Set Collider',
      category: 'simulation',
      schema: ColliderComponentSchema,
      createDefault: () => ({
        shape: 'auto',
        layer: 'prop',
        offset: [0, 0, 0],
        isTrigger: false,
      }),
    });
  }
}

export const defaultComponentRegistry = new ComponentRegistry();
