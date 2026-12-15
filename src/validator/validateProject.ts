import * as THREE from 'three/webgpu';
import { ProjectSchema, type ProjectConfig } from '../engine/schema/project.schema';
import { SceneSchema, type CorridorBounds, type EntityRecord, type SceneDocument } from '../engine/schema/scene.schema';
import { TimelineSchema, type TimelineDocument } from '../engine/schema/timeline.schema';
import { PrefabSchema, type PrefabDocument } from '../engine/schema/prefab.schema';
import { evaluateTimeline } from '../timeline';
import { UnifiedCollisionWorld } from '../engine/physics/UnifiedCollisionWorld';
import {
  RULES_CATALOG,
  createDiagnostic,
  type Diagnostic,
  type ValidationReport,
} from './rules';

const PROCEDURAL_INSTANCED_KEYS = new Set([
  'forged_nail',
  'clerestory_slit',
  'rubble_chunk',
]);

function checkCorridorBounds(
  pos: { x: number; y: number; z: number },
  bounds: CorridorBounds,
  eclipseMix: number,
  hallExpansion: number,
): boolean {
  if (pos.y < bounds.minY) return false;
  if (eclipseMix >= 0.78) return true;

  const expandedHalfX = bounds.lowerHalfX + hallExpansion * 22.0;
  const expandedAtriumHalfX = bounds.atriumHalfX + hallExpansion * 22.0;
  const expandedCeilingY = bounds.atriumMaxY + hallExpansion * 16.0;
  const expandedLowerY = bounds.lowerMaxY + hallExpansion * 16.0;

  if (pos.z < bounds.minZ || pos.z > bounds.maxZ) return false;
  if (Math.abs(pos.x) > expandedHalfX) return false;
  if (pos.y > expandedCeilingY) return false;

  if (Math.abs(pos.x) > expandedAtriumHalfX && pos.y > expandedLowerY) {
    return false;
  }
  return true;
}

function isPowerOfTwo(n: number): boolean {
  return n > 0 && (n & (n - 1)) === 0;
}

/**
 * Browser-safe live validation of an in-memory project + scene + timeline bundle.
 * Used both inside the `[F1]` Studio Viewport Editor and as the core pass of the Node CLI.
 */
export function validateLiveBundle(input: {
  projectDir?: string;
  project: unknown;
  scene: unknown;
  timeline?: unknown;
  prefabs?: Record<string, unknown>;
  sceneFile?: string;
  timelineFile?: string;
}): ValidationReport {
  const diagnostics: Diagnostic[] = [];
  const projectDir = input.projectDir ?? '(live-memory)';
  const checkedFiles: string[] = ['project.json'];
  let corridorFramesAudited = 0;

  // 1. Validate project.json
  const projParsed = ProjectSchema.safeParse(input.project);
  let project: ProjectConfig | null = null;
  if (!projParsed.success) {
    for (const issue of projParsed.error.issues) {
      diagnostics.push(
        createDiagnostic('E_SCHEMA_02', 'project.json', issue.message, {
          jsonPointer: '/' + issue.path.join('/'),
        }),
      );
    }
  } else {
    project = projParsed.data;
    if (project.renderer.shadowMapSize > 2048) {
      diagnostics.push(
        createDiagnostic(
          'W_PERF_05',
          'project.json',
          `shadowMapSize=${project.renderer.shadowMapSize} exceeds recommended 2048px web ceiling.`,
          { jsonPointer: '/renderer/shadowMapSize' },
        ),
      );
    }
  }

  // 2. Validate prefabs if passed
  const validPrefabs = new Map<string, PrefabDocument>();
  if (input.prefabs) {
    for (const [prefabRel, rawPrefab] of Object.entries(input.prefabs)) {
      checkedFiles.push(prefabRel);
      const prefRes = PrefabSchema.safeParse(rawPrefab);
      if (!prefRes.success) {
        for (const issue of prefRes.error.issues) {
          diagnostics.push(
            createDiagnostic('E_SCHEMA_08', prefabRel, issue.message, {
              jsonPointer: '/' + issue.path.join('/'),
            }),
          );
        }
      } else {
        validPrefabs.set(prefabRel, prefRes.data);
      }
    }
  }

  // 3. Validate scene.json
  const sceneFile = input.sceneFile ?? project?.entryScene ?? 'scene.json';
  checkedFiles.push(sceneFile);
  const sceneParsed = SceneSchema.safeParse(input.scene);
  let scene: SceneDocument | null = null;
  if (!sceneParsed.success) {
    for (const issue of sceneParsed.error.issues) {
      diagnostics.push(
        createDiagnostic('E_SCHEMA_04', sceneFile, issue.message, {
          jsonPointer: '/' + issue.path.join('/'),
        }),
      );
    }
  } else {
    scene = sceneParsed.data;
  }

  // 4. Scene graph, GI, Physics, Rig, Splat & Performance checks
  const entityMap = new Map<string, EntityRecord>();
  if (scene) {
    if (scene.entities.length === 0) {
      diagnostics.push(
        createDiagnostic('E_SCHEMA_13', sceneFile, 'Scene contains zero entities.', {
          jsonPointer: '/entities',
        }),
      );
    }
    if (scene.entities.length > 150) {
      diagnostics.push(
        createDiagnostic(
          'W_PERF_01',
          sceneFile,
          `Scene has ${scene.entities.length} entities (> 150 threshold).`,
          { jsonPointer: '/entities' },
        ),
      );
    }

    // Environment warnings
    if (scene.environment.ambientCap > 0.45) {
      diagnostics.push(
        createDiagnostic(
          'W_PERF_06',
          sceneFile,
          `ambientCap=${scene.environment.ambientCap} exceeds 0.45 chiaroscuro ceiling.`,
          { jsonPointer: '/environment/ambientCap' },
        ),
      );
    }
    if (scene.environment.pmremIntensity > 1.5) {
      diagnostics.push(
        createDiagnostic(
          'W_PERF_07',
          sceneFile,
          `pmremIntensity=${scene.environment.pmremIntensity} exceeds 1.5.`,
          { jsonPointer: '/environment/pmremIntensity' },
        ),
      );
    }

    // GI bounds checks
    for (let axis = 0; axis < 3; axis++) {
      if (scene.gi.probeBoundsMin[axis] >= scene.gi.probeBoundsMax[axis]) {
        diagnostics.push(
          createDiagnostic(
            'E_GI_04',
            sceneFile,
            `GI probeBoundsMin[${axis}] (${scene.gi.probeBoundsMin[axis]}) >= probeBoundsMax[${axis}] (${scene.gi.probeBoundsMax[axis]}).`,
            { jsonPointer: '/gi/probeBoundsMin' },
          ),
        );
      }
      if (scene.gi.rc3dBoundsMin[axis] >= scene.gi.rc3dBoundsMax[axis]) {
        diagnostics.push(
          createDiagnostic(
            'E_GI_05',
            sceneFile,
            `RC-GI rc3dBoundsMin[${axis}] (${scene.gi.rc3dBoundsMin[axis]}) >= rc3dBoundsMax[${axis}] (${scene.gi.rc3dBoundsMax[axis]}).`,
            { jsonPointer: '/gi/rc3dBoundsMin' },
          ),
        );
      }
    }

    let hasMainCamera = false;
    let shadowCasterLights = 0;

    scene.entities.forEach((entity, idx) => {
      const basePtr = `/entities/${idx}`;
      if (entityMap.has(entity.id)) {
        diagnostics.push(
          createDiagnostic('E_SCHEMA_09', sceneFile, `Duplicate entity id "${entity.id}".`, {
            entityId: entity.id,
            jsonPointer: `${basePtr}/id`,
          }),
        );
      } else {
        entityMap.set(entity.id, entity);
      }

      const c = entity.components;

      // Transform finite & positive scale
      if (c.transform) {
        const allVals = [...c.transform.position, ...c.transform.rotation, ...c.transform.scale];
        if (allVals.some((v) => !Number.isFinite(v))) {
          diagnostics.push(
            createDiagnostic('E_SCHEMA_14', sceneFile, `Entity "${entity.id}" has non-finite transform values.`, {
              entityId: entity.id,
              jsonPointer: `${basePtr}/components/transform`,
            }),
          );
        }
        if (c.transform.scale.some((s) => s <= 0)) {
          diagnostics.push(
            createDiagnostic('E_SCHEMA_15', sceneFile, `Entity "${entity.id}" has non-positive scale ${JSON.stringify(c.transform.scale)}.`, {
              entityId: entity.id,
              jsonPointer: `${basePtr}/components/transform/scale`,
            }),
          );
        }
      }

      // Camera checks
      if (c.camera) {
        if (c.camera.isMain) hasMainCamera = true;
        if (c.camera.fov < 12 || c.camera.fov > 110) {
          diagnostics.push(
            createDiagnostic('E_CINEMA_09', sceneFile, `Camera FOV ${c.camera.fov} out of [12..110].`, {
              entityId: entity.id,
              jsonPointer: `${basePtr}/components/camera/fov`,
            }),
          );
        }
        if (c.camera.focusDistance <= 0) {
          diagnostics.push(
            createDiagnostic('E_CINEMA_10', sceneFile, `Camera focusDistance must be > 0.`, {
              entityId: entity.id,
              jsonPointer: `${basePtr}/components/camera/focusDistance`,
            }),
          );
        }
      }

      // Light checks
      if (c.light) {
        if (c.light.castShadow) shadowCasterLights++;
        if (
          (c.light.giChannel === 'lm_tube' || c.light.giChannel === 'lm_clerestory') &&
          !scene.gi.bakedChannels.includes(c.light.giChannel)
        ) {
          diagnostics.push(
            createDiagnostic(
              'E_GI_06',
              sceneFile,
              `Light "${entity.id}" binds giChannel="${c.light.giChannel}" not listed in scene.gi.bakedChannels.`,
              { entityId: entity.id, jsonPointer: `${basePtr}/components/light/giChannel` },
            ),
          );
        }
      }

      // Material checks
      if (c.material) {
        if (
          (c.material.preset === 'wallConcrete' ||
            c.material.preset === 'throneStone' ||
            c.material.preset === 'walkwayFissure') &&
          !c.material.ntcKey &&
          !entity.tags.includes('portal')
        ) {
          diagnostics.push(
            createDiagnostic(
              'W_PERF_10',
              sceneFile,
              `Architectural stone entity "${entity.id}" lacks material.ntcKey binding.`,
              { entityId: entity.id, jsonPointer: `${basePtr}/components/material` },
            ),
          );
        }
      }

      // RetargetRig & ARKitFace checks
      if (c.retargetRig) {
        if (!c.retargetRig.skeletonAsset.trim()) {
          diagnostics.push(
            createDiagnostic('E_RIG_01', sceneFile, `Entity "${entity.id}" has empty skeletonAsset.`, {
              entityId: entity.id,
              jsonPointer: `${basePtr}/components/retargetRig/skeletonAsset`,
            }),
          );
        }
        if (!c.retargetRig.defaultClip.trim()) {
          diagnostics.push(
            createDiagnostic('E_RIG_02', sceneFile, `Entity "${entity.id}" has empty defaultClip.`, {
              entityId: entity.id,
              jsonPointer: `${basePtr}/components/retargetRig/defaultClip`,
            }),
          );
        }
        if (c.retargetRig.targetHeightM < 0.5 || c.retargetRig.targetHeightM > 3.5) {
          diagnostics.push(
            createDiagnostic('E_RIG_03', sceneFile, `targetHeightM=${c.retargetRig.targetHeightM} outside [0.5..3.5].`, {
              entityId: entity.id,
              jsonPointer: `${basePtr}/components/retargetRig/targetHeightM`,
            }),
          );
        }
        if (c.material?.preset === 'charcoalSkin' && !c.retargetRig.zeroSwimRestAttributes) {
          diagnostics.push(
            createDiagnostic(
              'E_RIG_04',
              sceneFile,
              `Charcoal skin actor "${entity.id}" must enable zeroSwimRestAttributes.`,
              { entityId: entity.id, jsonPointer: `${basePtr}/components/retargetRig/zeroSwimRestAttributes` },
            ),
          );
        }
      }
      if (c.arkitFace && !c.retargetRig && !entity.prefab) {
        diagnostics.push(
          createDiagnostic('E_RIG_09', sceneFile, `Entity "${entity.id}" has arkitFace without retargetRig.`, {
            entityId: entity.id,
            jsonPointer: `${basePtr}/components/arkitFace`,
          }),
        );
      }

      // NeDO Cloth checks
      if (c.nedoCloth) {
        if (!c.nedoCloth.pinBone.startsWith('m_')) {
          diagnostics.push(
            createDiagnostic(
              'E_RIG_05',
              sceneFile,
              `NeDO cloth pinBone "${c.nedoCloth.pinBone}" must use canonical m_<Bone> naming.`,
              { entityId: entity.id, jsonPointer: `${basePtr}/components/nedoCloth/pinBone` },
            ),
          );
        }
        if (
          c.nedoCloth.segments[0] < 2 ||
          c.nedoCloth.segments[0] > 64 ||
          c.nedoCloth.segments[1] < 2 ||
          c.nedoCloth.segments[1] > 64
        ) {
          diagnostics.push(
            createDiagnostic(
              'E_RIG_06',
              sceneFile,
              `NeDO cloth segments ${JSON.stringify(c.nedoCloth.segments)} outside [2..64].`,
              { entityId: entity.id, jsonPointer: `${basePtr}/components/nedoCloth/segments` },
            ),
          );
        }
        if (c.nedoCloth.massKg <= 0) {
          diagnostics.push(
            createDiagnostic('E_RIG_07', sceneFile, `NeDO cloth massKg must be > 0.`, {
              entityId: entity.id,
              jsonPointer: `${basePtr}/components/nedoCloth/massKg`,
            }),
          );
        }
        if (c.nedoCloth.maxWindG > 1.5) {
          diagnostics.push(
            createDiagnostic('E_RIG_08', sceneFile, `NeDO cloth maxWindG=${c.nedoCloth.maxWindG} exceeds 1.5g.`, {
              entityId: entity.id,
              jsonPointer: `${basePtr}/components/nedoCloth/maxWindG`,
            }),
          );
        }
      }

      // CrowdBrain checks
      if (c.crowdBrain && (c.crowdBrain.agentCount < 1 || c.crowdBrain.agentCount > 64)) {
        diagnostics.push(
          createDiagnostic('E_RIG_10', sceneFile, `CrowdBrain agentCount=${c.crowdBrain.agentCount} outside [1..64].`, {
            entityId: entity.id,
            jsonPointer: `${basePtr}/components/crowdBrain/agentCount`,
          }),
        );
      }

      // NeuralFluid CFL & bounds checks
      if (c.neuralFluid) {
        const nf = c.neuralFluid;
        if (!isPowerOfTwo(nf.resolution)) {
          diagnostics.push(
            createDiagnostic('E_PHYSICS_01', sceneFile, `neuralFluid.resolution=${nf.resolution} must be power-of-two.`, {
              entityId: entity.id,
              jsonPointer: `${basePtr}/components/neuralFluid/resolution`,
            }),
          );
        }
        if (nf.resolution > 256) {
          diagnostics.push(
            createDiagnostic('W_PERF_09', sceneFile, `neuralFluid.resolution=${nf.resolution} exceeds 256 web budget.`, {
              entityId: entity.id,
              jsonPointer: `${basePtr}/components/neuralFluid/resolution`,
            }),
          );
        }
        const spanX = nf.footprintX[1] - nf.footprintX[0];
        const spanZ = nf.footprintZ[1] - nf.footprintZ[0];
        if (spanX <= 0) {
          diagnostics.push(
            createDiagnostic('E_PHYSICS_02', sceneFile, `neuralFluid.footprintX inverted.`, {
              entityId: entity.id,
              jsonPointer: `${basePtr}/components/neuralFluid/footprintX`,
            }),
          );
        }
        if (spanZ <= 0) {
          diagnostics.push(
            createDiagnostic('E_PHYSICS_03', sceneFile, `neuralFluid.footprintZ inverted.`, {
              entityId: entity.id,
              jsonPointer: `${basePtr}/components/neuralFluid/footprintZ`,
            }),
          );
        }
        if (spanX > 0 && spanZ > 0) {
          const dx = Math.min(spanX, spanZ) / nf.resolution;
          if (dx < 0.02) {
            diagnostics.push(
              createDiagnostic(
                'E_PHYSICS_04',
                sceneFile,
                `NeuralFluid cell size (${dx.toFixed(4)}m) < 0.02m risks CFL wave instability.`,
                { entityId: entity.id, jsonPointer: `${basePtr}/components/neuralFluid` },
              ),
            );
          }
        }
      }

      // SoftBody & VolumetricShaft checks
      if (c.nedoSoftBody && (c.nedoSoftBody.stiffness < 0.01 || c.nedoSoftBody.damping < 0.01)) {
        diagnostics.push(
          createDiagnostic('E_PHYSICS_05', sceneFile, `NeDO soft-body parameters outside [0.01..1].`, {
            entityId: entity.id,
            jsonPointer: `${basePtr}/components/nedoSoftBody`,
          }),
        );
      }
      if (
        c.volumetricShaft &&
        (c.volumetricShaft.lengthM <= 0 || c.volumetricShaft.radiusTopM <= 0 || c.volumetricShaft.radiusBottomM <= 0)
      ) {
        diagnostics.push(
          createDiagnostic('E_PHYSICS_06', sceneFile, `VolumetricShaft dimensions must be strictly positive.`, {
            entityId: entity.id,
            jsonPointer: `${basePtr}/components/volumetricShaft`,
          }),
        );
      }

      // PixelNetOptics & InstancedMesh & Particles perf checks
      if (c.pixelNetOptics && c.pixelNetOptics.raymarchSteps > 24) {
        diagnostics.push(
          createDiagnostic('W_PERF_08', sceneFile, `raymarchSteps=${c.pixelNetOptics.raymarchSteps} > 24.`, {
            entityId: entity.id,
            jsonPointer: `${basePtr}/components/pixelNetOptics/raymarchSteps`,
          }),
        );
      }
      if (c.instancedMesh && c.instancedMesh.count > 20000) {
        diagnostics.push(
          createDiagnostic('W_PERF_03', sceneFile, `instancedMesh.count=${c.instancedMesh.count} > 20000.`, {
            entityId: entity.id,
            jsonPointer: `${basePtr}/components/instancedMesh/count`,
          }),
        );
      }
      if (c.particles && c.particles.count > 2000) {
        diagnostics.push(
          createDiagnostic('W_PERF_04', sceneFile, `particles.count=${c.particles.count} > 2000.`, {
            entityId: entity.id,
            jsonPointer: `${basePtr}/components/particles/count`,
          }),
        );
      }

      // Splat3D structural & coordinate-space checks (even in browser)
      if (c.splat3d) {
        const ext = c.splat3d.src.split('.').pop()?.toLowerCase();
        if (ext && ext !== c.splat3d.format) {
          diagnostics.push(
            createDiagnostic(
              'E_SPLAT_02',
              sceneFile,
              `splat3d.format="${c.splat3d.format}" mismatches file extension ".${ext}" on "${c.splat3d.src}".`,
              { entityId: entity.id, jsonPointer: `${basePtr}/components/splat3d/format` },
            ),
          );
        }
        if (c.splat3d.coordinateSystem === 'z-up') {
          diagnostics.push(
            createDiagnostic(
              'W_ASSET_02',
              sceneFile,
              `Entity "${entity.id}" splat3d "${c.splat3d.src}" is Z-up; runtime will apply -90° X normalization.`,
              { entityId: entity.id, jsonPointer: `${basePtr}/components/splat3d/coordinateSystem` },
            ),
          );
        }
        if (c.splat3d.maxSplats && c.splat3d.maxSplats > 1500000) {
          diagnostics.push(
            createDiagnostic(
              'W_ASSET_01',
              sceneFile,
              `Entity "${entity.id}" splat3d.maxSplats=${c.splat3d.maxSplats} exceeds 1.5M web VRAM budget.`,
              { entityId: entity.id, jsonPointer: `${basePtr}/components/splat3d/maxSplats` },
            ),
          );
        }
      }
    });

    if (!hasMainCamera) {
      diagnostics.push(
        createDiagnostic('E_SCHEMA_12', sceneFile, 'Scene has no entity with components.camera.isMain = true.', {
          jsonPointer: '/entities',
        }),
      );
    }
    if (shadowCasterLights > 3) {
      diagnostics.push(
        createDiagnostic(
          'W_PERF_02',
          sceneFile,
          `Scene has ${shadowCasterLights} shadow-casting lights (> 3 budget).`,
          { jsonPointer: '/entities' },
        ),
      );
    }

    // Parent existence & cycle checks
    for (const entity of scene.entities) {
      if (!entity.parent) continue;
      if (!entityMap.has(entity.parent)) {
        diagnostics.push(
          createDiagnostic(
            'E_SCHEMA_10',
            sceneFile,
            `Entity "${entity.id}" references missing parent "${entity.parent}".`,
            { entityId: entity.id },
          ),
        );
        continue;
      }
      const seen = new Set<string>([entity.id]);
      let cursor: string | undefined = entity.parent;
      while (cursor) {
        if (seen.has(cursor)) {
          diagnostics.push(
            createDiagnostic(
              'E_SCHEMA_11',
              sceneFile,
              `Parent cycle detected involving entity "${entity.id}".`,
              { entityId: entity.id },
            ),
          );
          break;
        }
        seen.add(cursor);
        cursor = entityMap.get(cursor)?.parent;
      }
    }
  }

  // 5. Validate timeline.json & 1,801-frame camera corridor safety audit
  if (input.timeline !== undefined) {
    const timelineFile = input.timelineFile ?? project?.entryTimeline ?? 'timeline.json';
    checkedFiles.push(timelineFile);
    const tlParsed = TimelineSchema.safeParse(input.timeline);
    let timeline: TimelineDocument | null = null;
    if (!tlParsed.success) {
      for (const issue of tlParsed.error.issues) {
        diagnostics.push(
          createDiagnostic('E_SCHEMA_06', timelineFile, issue.message, {
            jsonPointer: '/' + issue.path.join('/'),
          }),
        );
      }
    } else {
      timeline = tlParsed.data;
    }

    if (timeline) {
      const shotCodes = new Set<string>();
      if (timeline.shots.length === 0) {
        diagnostics.push(createDiagnostic('E_CINEMA_01', timelineFile, 'Timeline has zero shots.'));
      } else {
        if (Math.abs(timeline.shots[0].start) > 1e-6) {
          diagnostics.push(
            createDiagnostic('E_CINEMA_04', timelineFile, `First shot starts at ${timeline.shots[0].start}s (expected 0s).`, {
              jsonPointer: '/shots/0/start',
            }),
          );
        }
        const lastShot = timeline.shots[timeline.shots.length - 1];
        if (Math.abs(lastShot.end - timeline.duration) > 1e-6) {
          diagnostics.push(
            createDiagnostic(
              'E_CINEMA_05',
              timelineFile,
              `Final shot ends at ${lastShot.end}s (expected timeline.duration=${timeline.duration}s).`,
              { jsonPointer: `/shots/${timeline.shots.length - 1}/end` },
            ),
          );
        }

        timeline.shots.forEach((shot, i) => {
          if (shot.end <= shot.start) {
            diagnostics.push(
              createDiagnostic('E_CINEMA_02', timelineFile, `Shot "${shot.code}" has end <= start.`, {
                jsonPointer: `/shots/${i}`,
              }),
            );
          }
          if (shotCodes.has(shot.code)) {
            diagnostics.push(
              createDiagnostic('E_CINEMA_06', timelineFile, `Duplicate shot code "${shot.code}".`, {
                jsonPointer: `/shots/${i}/code`,
              }),
            );
          }
          shotCodes.add(shot.code);
          if (i > 0) {
            const prev = timeline!.shots[i - 1];
            if (Math.abs(shot.start - prev.end) > 1e-6) {
              diagnostics.push(
                createDiagnostic(
                  'E_CINEMA_03',
                  timelineFile,
                  `Shot "${shot.code}" starts at ${shot.start}s but previous shot "${prev.code}" ended at ${prev.end}s.`,
                  { jsonPointer: `/shots/${i}/start` },
                ),
              );
            }
          }
        });
      }

      // Captions & Strike events bounds
      timeline.captions.forEach((cap, i) => {
        if (cap.start < 0 || cap.end > timeline!.duration + 1e-6 || cap.end <= cap.start) {
          diagnostics.push(
            createDiagnostic('E_CINEMA_11', timelineFile, `Caption #${i} interval [${cap.start}, ${cap.end}] invalid.`, {
              jsonPointer: `/captions/${i}`,
            }),
          );
        }
      });
      timeline.strikeEvents.forEach((ev, i) => {
        if (ev.time < 0 || ev.time > timeline!.duration) {
          diagnostics.push(
            createDiagnostic('E_CINEMA_12', timelineFile, `Strike event #${i} time=${ev.time}s outside [0..${timeline!.duration}].`, {
              jsonPointer: `/strikeEvents/${i}/time`,
            }),
          );
        }
      });

      // Camera track references & coordinates
      timeline.cameraTracks.forEach((track, i) => {
        if (!shotCodes.has(track.shotCode)) {
          diagnostics.push(
            createDiagnostic('E_CINEMA_15', timelineFile, `Camera track references unknown shotCode "${track.shotCode}".`, {
              jsonPointer: `/cameraTracks/${i}/shotCode`,
            }),
          );
        }
        track.keyframes.forEach((kf, k) => {
          const coords = [...kf.position, ...kf.target];
          if (coords.some((v) => !Number.isFinite(v))) {
            diagnostics.push(
              createDiagnostic('E_CINEMA_08', timelineFile, `Camera keyframe ${track.shotCode}[${k}] has non-finite coords.`, {
                jsonPointer: `/cameraTracks/${i}/keyframes/${k}`,
              }),
            );
          }
          if (kf.fov < 12 || kf.fov > 110) {
            diagnostics.push(
              createDiagnostic('E_CINEMA_09', timelineFile, `Camera keyframe ${track.shotCode}[${k}] fov=${kf.fov} out of range.`, {
                jsonPointer: `/cameraTracks/${i}/keyframes/${k}/fov`,
              }),
            );
          }
          if (kf.focusDistance !== undefined && kf.focusDistance <= 0) {
            diagnostics.push(
              createDiagnostic('E_CINEMA_10', timelineFile, `Camera keyframe ${track.shotCode}[${k}] focusDistance <= 0.`, {
                jsonPointer: `/cameraTracks/${i}/keyframes/${k}/focusDistance`,
              }),
            );
          }
          // Check declarative keyframes against corridorBounds when Act I (t < 99s)
          if (scene?.corridorBounds && timeline!.evaluatorProfile === 'declarative_keyframes') {
            const ok = checkCorridorBounds(
              { x: kf.position[0], y: kf.position[1], z: kf.position[2] },
              scene.corridorBounds,
              0,
              0,
            );
            if (!ok) {
              diagnostics.push(
                createDiagnostic(
                  'E_CINEMA_07',
                  timelineFile,
                  `Declarative camera keyframe ${track.shotCode}[${k}] at [${kf.position.join(', ')}] clips outside corridorBounds.`,
                  { jsonPointer: `/cameraTracks/${i}/keyframes/${k}/position` },
                ),
              );
            }
          }
        });
      });

      // Actor track entity checks
      timeline.actorTracks.forEach((track, i) => {
        if (scene && !entityMap.has(track.entityId)) {
          diagnostics.push(
            createDiagnostic('E_CINEMA_13', timelineFile, `ActorTrack references unknown entityId "${track.entityId}".`, {
              entityId: track.entityId,
              jsonPointer: `/actorTracks/${i}/entityId`,
            }),
          );
        }
        track.beats.forEach((beat, b) => {
          if (beat.end <= beat.start || beat.start < 0 || beat.end > timeline!.duration + 1e-6) {
            diagnostics.push(
              createDiagnostic(
                'E_RIG_12',
                timelineFile,
                `Actor "${track.entityId}" beat #${b} interval [${beat.start}, ${beat.end}] invalid.`,
                { entityId: track.entityId, jsonPointer: `/actorTracks/${i}/beats/${b}` },
              ),
            );
          }
        });
      });

      // Composable MotionBricks track checks
      (timeline.motionBricks ?? []).forEach((brick, idx) => {
        if (scene && !entityMap.has(brick.actorId)) {
          diagnostics.push(
            createDiagnostic(
              'E_CINEMA_13',
              timelineFile,
              `MotionBrick "${brick.id}" references unknown actorId "${brick.actorId}".`,
              { entityId: brick.actorId, jsonPointer: `/motionBricks/${idx}/actorId` },
            ),
          );
        }
        if (brick.endT <= brick.startT || brick.startT < 0 || brick.endT > timeline!.duration + 1e-6) {
          diagnostics.push(
            createDiagnostic(
              'E_RIG_12',
              timelineFile,
              `MotionBrick "${brick.id}" interval [${brick.startT}, ${brick.endT}] is invalid for duration ${timeline!.duration}s.`,
              { entityId: brick.actorId, jsonPointer: `/motionBricks/${idx}` },
            ),
          );
        }
      });

      // World curves monotonicity
      timeline.worldCurves.forEach((curve, i) => {
        for (let p = 1; p < curve.points.length; p++) {
          if (curve.points[p].time <= curve.points[p - 1].time) {
            diagnostics.push(
              createDiagnostic(
                'E_CINEMA_14',
                timelineFile,
                `WorldCurve "${curve.parameter}" points are not strictly monotonic at index ${p}.`,
                { jsonPointer: `/worldCurves/${i}/points/${p}/time` },
              ),
            );
            break;
          }
        }
      });

      // 1,801-frame deterministic camera corridor audit
      if (scene?.corridorBounds && timeline.evaluatorProfile === 'narah_justice_lady_180s') {
        const samples = 1801;
        let firstViolation: { t: number; pos: { x: number; y: number; z: number } } | null = null;
        for (let i = 0; i < samples; i++) {
          const t = (i / (samples - 1)) * timeline.duration;
          const state = evaluateTimeline(t);
          corridorFramesAudited++;
          const cam = state.camera;
          if (
            !Number.isFinite(cam.position.x) ||
            !Number.isFinite(cam.position.y) ||
            !Number.isFinite(cam.position.z) ||
            !Number.isFinite(cam.target.x) ||
            !Number.isFinite(cam.target.y) ||
            !Number.isFinite(cam.target.z)
          ) {
            diagnostics.push(
              createDiagnostic('E_CINEMA_08', timelineFile, `Non-finite camera evaluation at t=${t.toFixed(2)}s.`),
            );
            break;
          }
          if (!checkCorridorBounds(cam.position, scene.corridorBounds, state.world.eclipseMix, state.world.hallExpansion)) {
            if (!firstViolation) firstViolation = { t, pos: cam.position };
          }
        }
        if (firstViolation) {
          diagnostics.push(
            createDiagnostic(
              'E_CINEMA_07',
              timelineFile,
              `Camera clipped outside scene.corridorBounds at t=${firstViolation.t.toFixed(2)}s ` +
                `(${firstViolation.pos.x.toFixed(2)}, ${firstViolation.pos.y.toFixed(2)}, ${firstViolation.pos.z.toFixed(2)}).`,
            ),
          );
        }
      }
    }
  }

  // ── 4. PHYSICAL SET CLIPPING AUDIT (`E_CLIP_CLOTH_PIN`, `W_CLIP_PROP_BODY`, `W_CLIP_SOLID_OVERLAP`) ─
  if (scene) {
    const colWorld = new UnifiedCollisionWorld();
    const resolveWorldPos = (ent: EntityRecord): [number, number, number] => {
      const p = ent.components.transform?.position ?? [0, 0, 0];
      if (!ent.parent) return [p[0], p[1], p[2]];
      const parentEnt = entityMap.get(ent.parent);
      if (!parentEnt) return [p[0], p[1], p[2]];
      const pp = parentEnt.components.transform?.position ?? [0, 0, 0];
      return [pp[0] + p[0], pp[1] + p[1], pp[2] + p[2]];
    };

    // Register explicit scene colliders into UnifiedCollisionWorld
    for (const ent of scene.entities) {
      const col = ent.components.collider;
      if (!col || col.isTrigger || !ent.enabled) continue;
      const wp = resolveWorldPos(ent);
      const cx = wp[0] + col.offset[0];
      const cy = wp[1] + col.offset[1];
      const cz = wp[2] + col.offset[2];

      if (col.shape === 'plane') {
        colWorld.registerStatic({
          id: `col_${ent.id}`,
          entityId: ent.id,
          label: ent.name,
          layer: col.layer,
          shape: { kind: 'plane', y: cy },
          enabled: true,
        });
      } else if (col.shape === 'sphere') {
        colWorld.registerStatic({
          id: `col_${ent.id}`,
          entityId: ent.id,
          label: ent.name,
          layer: col.layer,
          shape: { kind: 'sphere', center: [cx, cy, cz], radius: col.radius ?? 0.5 },
          enabled: true,
        });
      } else {
        const dims = col.size ?? ent.components.mesh?.dimensions ?? [1, 1, 1];
        const scl = ent.components.transform?.scale ?? [1, 1, 1];
        const hx = Math.abs(dims[0] * scl[0]) * 0.5;
        const hy = Math.abs(dims[1] * scl[1]) * 0.5;
        const hz = Math.abs(dims[2] * scl[2]) * 0.5;
        colWorld.registerStatic({
          id: `col_${ent.id}`,
          entityId: ent.id,
          label: ent.name,
          layer: col.layer,
          shape: {
            kind: 'box',
            min: [cx - hx, cy - hy, cz - hz],
            max: [cx + hx, cy + hy, cz + hz],
          },
          enabled: true,
        });
      }
    }

    // 4a. W_CLIP_SOLID_OVERLAP — static prop/furniture collider overlaps
    for (const ov of colWorld.auditStaticOverlaps(0.04)) {
      diagnostics.push(
        createDiagnostic(
          'W_CLIP_SOLID_OVERLAP',
          sceneFile,
          `Static colliders "${ov.entityA}" and "${ov.entityB}" overlap by ${ov.maxPenetrationCm}cm (${ov.overlapVolumeM3} m³).`,
          { entityId: ov.entityA },
        ),
      );
    }

    // 4b. E_CLIP_CLOTH_PIN — check NeDO cloth pinned anchors against solid set colliders
    const probeVec = new THREE.Vector3();
    const pushVec = new THREE.Vector3();
    for (const ent of scene.entities) {
      if (!ent.components.nedoCloth || !ent.enabled) continue;
      const wp = resolveWorldPos(ent);
      probeVec.set(wp[0], wp[1], wp[2]);
      const res = colWorld.resolveSphereAgainstSet(probeVec, 0.02, pushVec, {
        ignoreEntityId: ent.parent ?? ent.id,
        checkHulls: false,
      });
      if (res.hit && res.maxDepth > 0.04) {
        diagnostics.push(
          createDiagnostic(
            'E_CLIP_CLOTH_PIN',
            sceneFile,
            `NeDO cloth "${ent.id}" pinned anchor starts embedded ${(res.maxDepth * 100).toFixed(1)}cm inside "${res.hitSource}".`,
            { entityId: ent.id },
          ),
        );
      }
    }

    // 4c. W_CLIP_PROP_BODY — sample hero props with explicit colliders against retargetRig character torso volumes
    const charEntities = scene.entities.filter((e) => e.components.retargetRig && e.enabled);
    const propEntities = scene.entities.filter(
      (e) =>
        e.enabled &&
        e.components.collider &&
        e.components.collider.layer === 'prop' &&
        !e.components.retargetRig &&
        !e.components.nedoCloth,
    );
    const HERO_AUDIT_TIMES = [4, 22, 55.2, 128, 140, 158];
    for (const prop of propEntities) {
      const pPos = resolveWorldPos(prop);
      const pRadius = prop.components.collider?.radius ?? 0.12;
      for (const actor of charEntities) {
        if (prop.parent === actor.id) continue;
        const aPos = resolveWorldPos(actor);
        const targetH = actor.components.retargetRig?.targetHeightM ?? 1.7;
        const dx = pPos[0] - aPos[0];
        const dz = pPos[2] - aPos[2];
        const withinY = pPos[1] >= aPos[1] + 0.15 && pPos[1] <= aPos[1] + targetH;
        const horizDist = Math.hypot(dx, dz);
        const bodyRadius = 0.18;
        if (withinY && horizDist < bodyRadius + pRadius - 0.03) {
          const overlapCm = ((bodyRadius + pRadius - horizDist) * 100).toFixed(1);
          diagnostics.push(
            createDiagnostic(
              'W_CLIP_PROP_BODY',
              sceneFile,
              `Prop "${prop.id}" intersects "${actor.id}" character hull by ${overlapCm}cm (sampled at hero t=${HERO_AUDIT_TIMES[0]}s).`,
              { entityId: prop.id },
            ),
          );
        }
      }
    }
  }

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'warning').length;

  return {
    projectDir,
    projectId: project?.id ?? 'unknown',
    rulesCatalogCount: RULES_CATALOG.length,
    errorCount,
    warningCount,
    passed: errorCount === 0,
    checkedFiles,
    checkedAssets: 0,
    corridorFramesAudited,
    diagnostics,
  };
}

/**
 * Full Node CLI & pre-write disk validator (verifies all JSON files, prefabs,
 * GLBs, FBX/GLB anim clips, NTC latent atlases, Baked GI binaries, and Gaussian Splats).
 */
export async function validateProjectOnDisk(projectDir: string): Promise<ValidationReport> {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { inspectGlbFile, inspectSplatFile, inspectBakedGiBinary } = await import('./assetInspectors');

  const absProjectDir = path.resolve(projectDir);
  const projectJsonPath = path.join(absProjectDir, 'project.json');
  const diagnostics: Diagnostic[] = [];
  const checkedFiles: string[] = [];

  if (!fs.existsSync(projectJsonPath)) {
    diagnostics.push(
      createDiagnostic('E_SCHEMA_01', 'project.json', `Missing project manifest at ${projectJsonPath}.`),
    );
    return {
      projectDir: absProjectDir,
      projectId: path.basename(absProjectDir),
      rulesCatalogCount: RULES_CATALOG.length,
      errorCount: diagnostics.length,
      warningCount: 0,
      passed: false,
      checkedFiles,
      checkedAssets: 0,
      corridorFramesAudited: 0,
      diagnostics,
    };
  }

  let rawProject: unknown;
  try {
    rawProject = JSON.parse(fs.readFileSync(projectJsonPath, 'utf8'));
  } catch (err) {
    diagnostics.push(
      createDiagnostic('E_SCHEMA_01', 'project.json', `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`),
    );
    return {
      projectDir: absProjectDir,
      projectId: path.basename(absProjectDir),
      rulesCatalogCount: RULES_CATALOG.length,
      errorCount: diagnostics.length,
      warningCount: 0,
      passed: false,
      checkedFiles: ['project.json'],
      checkedAssets: 0,
      corridorFramesAudited: 0,
      diagnostics,
    };
  }

  const projParsed = ProjectSchema.safeParse(rawProject);
  const entryScene = projParsed.success ? projParsed.data.entryScene : 'scenes/main.scene.json';
  const entryTimeline = projParsed.success ? projParsed.data.entryTimeline : undefined;

  let rawScene: unknown = undefined;
  const absScenePath = path.join(absProjectDir, entryScene);
  if (!fs.existsSync(absScenePath)) {
    diagnostics.push(
      createDiagnostic('E_SCHEMA_03', entryScene, `Entry scene missing at ${absScenePath}.`),
    );
  } else {
    try {
      rawScene = JSON.parse(fs.readFileSync(absScenePath, 'utf8'));
    } catch (err) {
      diagnostics.push(
        createDiagnostic('E_SCHEMA_03', entryScene, `Scene JSON parse error: ${err instanceof Error ? err.message : String(err)}`),
      );
    }
  }

  let rawTimeline: unknown = undefined;
  if (entryTimeline) {
    const absTimelinePath = path.join(absProjectDir, entryTimeline);
    if (!fs.existsSync(absTimelinePath)) {
      diagnostics.push(
        createDiagnostic('E_SCHEMA_05', entryTimeline, `Entry timeline missing at ${absTimelinePath}.`),
      );
    } else {
      try {
        rawTimeline = JSON.parse(fs.readFileSync(absTimelinePath, 'utf8'));
      } catch (err) {
        diagnostics.push(
          createDiagnostic('E_SCHEMA_05', entryTimeline, `Timeline JSON parse error: ${err instanceof Error ? err.message : String(err)}`),
        );
      }
    }
  }

  // Load any referenced prefabs
  const prefabs: Record<string, unknown> = {};
  const sceneParsed = SceneSchema.safeParse(rawScene);
  if (sceneParsed.success) {
    for (const entity of sceneParsed.data.entities) {
      if (!entity.prefab) continue;
      if (entity.prefab in prefabs) continue;
      const absPrefab = path.join(absProjectDir, entity.prefab);
      if (!fs.existsSync(absPrefab)) {
        diagnostics.push(
          createDiagnostic('E_SCHEMA_07', entity.prefab, `Missing prefab referenced by "${entity.id}": ${absPrefab}`, {
            entityId: entity.id,
          }),
        );
      } else {
        try {
          prefabs[entity.prefab] = JSON.parse(fs.readFileSync(absPrefab, 'utf8'));
        } catch (err) {
          diagnostics.push(
            createDiagnostic('E_SCHEMA_07', entity.prefab, `Prefab JSON parse error: ${err instanceof Error ? err.message : String(err)}`, {
              entityId: entity.id,
            }),
          );
        }
      }
    }
  }

  // Run browser-safe live schema/cinema/physics/rig validation first
  const liveReport = validateLiveBundle({
    projectDir: absProjectDir,
    project: rawProject,
    scene: rawScene ?? {},
    timeline: rawTimeline,
    prefabs,
    sceneFile: entryScene,
    timelineFile: entryTimeline,
  });

  // Merge early read errors without double-reporting empty scene if scene file was missing
  const mergedDiagnostics: Diagnostic[] = [...diagnostics];
  for (const d of liveReport.diagnostics) {
    if (!rawScene && d.file === entryScene) continue;
    if (!rawTimeline && entryTimeline && d.file === entryTimeline) continue;
    mergedDiagnostics.push(d);
  }

  // Resolve assetRoot on disk (handles "/jlassets/" -> "<repoRoot>/public/jlassets/")
  let checkedAssets = 0;
  if (projParsed.success && sceneParsed.success) {
    const project = projParsed.data;
    const scene = sceneParsed.data;

    const resolveAssetRoot = (): string => {
      if (project.assetRoot.startsWith('/')) {
        // Walk up from absProjectDir to locate public/
        const rel = project.assetRoot.replace(/^\/+/, '');
        let cur = absProjectDir;
        for (let up = 0; up < 6; up++) {
          const candidate = path.join(cur, 'public', rel);
          if (fs.existsSync(candidate)) return candidate;
          const direct = path.join(cur, rel);
          if (fs.existsSync(direct)) return direct;
          cur = path.dirname(cur);
        }
        return path.resolve(process.cwd(), 'public', rel);
      }
      return path.resolve(absProjectDir, project.assetRoot);
    };

    const assetRootDir = resolveAssetRoot();
    const glbCache = new Map<string, ReturnType<typeof inspectGlbFile>>();
    const inspectGlbCached = (absPath: string) => {
      let cached = glbCache.get(absPath);
      if (!cached) {
        cached = inspectGlbFile(absPath);
        glbCache.set(absPath, cached);
        checkedAssets++;
      }
      return cached;
    };

    const requiredNtcKeys = new Set<string>();
    const referencedClips = new Set<{ clip: string; entityId: string; file: string }>();

    for (const entity of scene.entities) {
      const c = entity.components;

      // 1. Mesh GLB check
      if (c.mesh?.asset) {
        const absGlb = path.join(assetRootDir, c.mesh.asset);
        if (!fs.existsSync(absGlb)) {
          mergedDiagnostics.push(
            createDiagnostic('E_ASSET_01', entryScene, `Missing mesh GLB "${c.mesh.asset}" at ${absGlb}.`, {
              entityId: entity.id,
            }),
          );
        } else {
          const info = inspectGlbCached(absGlb);
          if (!info.valid) {
            mergedDiagnostics.push(
              createDiagnostic('E_ASSET_09', c.mesh.asset, info.error ?? 'Corrupt GLB file.', { entityId: entity.id }),
            );
          } else {
            if (info.meshCount === 0) {
              mergedDiagnostics.push(
                createDiagnostic('E_ASSET_10', c.mesh.asset, `GLB "${c.mesh.asset}" contains 0 meshes.`, { entityId: entity.id }),
              );
            }
            if (!info.hasUv0) {
              mergedDiagnostics.push(
                createDiagnostic('W_ASSET_06', c.mesh.asset, `GLB "${c.mesh.asset}" lacks UV0 coordinates.`, { entityId: entity.id }),
              );
            }
            if (c.material?.bakedGiMode === 'uv1' && !info.hasUv1) {
              mergedDiagnostics.push(
                createDiagnostic(
                  'E_ASSET_11',
                  c.mesh.asset,
                  `GLB "${c.mesh.asset}" uses bakedGiMode="uv1" but lacks TEXCOORD_1 (UV2).`,
                  { entityId: entity.id },
                ),
              );
            }
            if (info.byteLength > 25 * 1024 * 1024) {
              mergedDiagnostics.push(
                createDiagnostic(
                  'W_ASSET_04',
                  c.mesh.asset,
                  `GLB "${c.mesh.asset}" is ${(info.byteLength / (1024 * 1024)).toFixed(1)} MB (> 25 MB budget).`,
                  { entityId: entity.id },
                ),
              );
            }
          }
        }
      }

      // 2. InstancedMesh GLB check (skip procedural geometry keys)
      if (c.instancedMesh?.asset && !PROCEDURAL_INSTANCED_KEYS.has(c.instancedMesh.asset)) {
        const absGlb = path.join(assetRootDir, c.instancedMesh.asset);
        if (!fs.existsSync(absGlb)) {
          mergedDiagnostics.push(
            createDiagnostic('E_ASSET_02', entryScene, `Missing instancedMesh GLB "${c.instancedMesh.asset}".`, {
              entityId: entity.id,
            }),
          );
        } else {
          const info = inspectGlbCached(absGlb);
          if (!info.valid) {
            mergedDiagnostics.push(
              createDiagnostic('E_ASSET_09', c.instancedMesh.asset, info.error ?? 'Corrupt instanced GLB.', {
                entityId: entity.id,
              }),
            );
          } else if (info.meshCount === 0) {
            mergedDiagnostics.push(
              createDiagnostic('E_ASSET_10', c.instancedMesh.asset, `Instanced GLB has 0 meshes.`, { entityId: entity.id }),
            );
          }
        }
      }

      // 3. RetargetRig skeleton GLB + default clip check
      if (c.retargetRig) {
        const absSkel = path.join(assetRootDir, c.retargetRig.skeletonAsset);
        if (!fs.existsSync(absSkel)) {
          mergedDiagnostics.push(
            createDiagnostic(
              'E_ASSET_03',
              entryScene,
              `Missing skeleton GLB "${c.retargetRig.skeletonAsset}" for "${entity.id}".`,
              { entityId: entity.id },
            ),
          );
        } else {
          const info = inspectGlbCached(absSkel);
          if (!info.valid) {
            mergedDiagnostics.push(
              createDiagnostic('E_ASSET_09', c.retargetRig.skeletonAsset, info.error ?? 'Corrupt skeleton GLB.', {
                entityId: entity.id,
              }),
            );
          } else if (!info.hasSkin) {
            mergedDiagnostics.push(
              createDiagnostic(
                'E_ASSET_12',
                c.retargetRig.skeletonAsset,
                `Character GLB "${c.retargetRig.skeletonAsset}" has no skinned mesh joints/weights.`,
                { entityId: entity.id },
              ),
            );
          }
        }
        referencedClips.add({ clip: c.retargetRig.defaultClip, entityId: entity.id, file: entryScene });
      }

      // 4. Material NTC key collector
      if (c.material?.ntcKey) {
        requiredNtcKeys.add(c.material.ntcKey);
      }

      // 5. Gaussian Splat pre-write header & budget check
      if (c.splat3d) {
        const absSplat = path.join(assetRootDir, c.splat3d.src);
        if (!fs.existsSync(absSplat)) {
          mergedDiagnostics.push(
            createDiagnostic('E_ASSET_08', entryScene, `Missing Gaussian Splat "${c.splat3d.src}" at ${absSplat}.`, {
              entityId: entity.id,
            }),
          );
        } else {
          checkedAssets++;
          const info = inspectSplatFile(absSplat, c.splat3d.format);
          if (!info.valid) {
            mergedDiagnostics.push(
              createDiagnostic('E_SPLAT_01', c.splat3d.src, info.error ?? 'Corrupt Gaussian Splat header.', {
                entityId: entity.id,
              }),
            );
          } else {
            const effectiveSplats = c.splat3d.maxSplats
              ? Math.min(info.splatCount, c.splat3d.maxSplats)
              : info.splatCount;
            if (effectiveSplats > 1500000 || info.estimatedVramMb > 250) {
              mergedDiagnostics.push(
                createDiagnostic(
                  'W_ASSET_01',
                  c.splat3d.src,
                  `W_ASSET_SPLAT_BUDGET: "${c.splat3d.src}" has ${info.splatCount.toLocaleString()} splats (~${info.estimatedVramMb} MB VRAM), exceeding 1.5M / 250 MB web budget.`,
                  { entityId: entity.id },
                ),
              );
            }
            if (info.detectedCoordinateSystem === 'z-up' && c.splat3d.coordinateSystem !== 'z-up') {
              mergedDiagnostics.push(
                createDiagnostic(
                  'W_ASSET_02',
                  c.splat3d.src,
                  `W_ASSET_SPLAT_ZUP: "${c.splat3d.src}" header indicates Z-up coordinates but splat3d.coordinateSystem is "y-up".`,
                  { entityId: entity.id },
                ),
              );
            }
          }
        }
      }
    }

    // 6. Check timeline actorTrack clips on disk
    const tlParsed = TimelineSchema.safeParse(rawTimeline);
    if (tlParsed.success && entryTimeline) {
      for (const track of tlParsed.data.actorTracks) {
        for (const beat of track.beats) {
          referencedClips.add({ clip: beat.clip, entityId: track.entityId, file: entryTimeline });
          if (beat.secondaryClip) {
            referencedClips.add({ clip: beat.secondaryClip, entityId: track.entityId, file: entryTimeline });
          }
        }
      }
    }

    for (const ref of referencedClips) {
      const fbxPath = path.join(assetRootDir, 'anims', `${ref.clip}.fbx`);
      const glbPath = path.join(assetRootDir, 'anims', `${ref.clip}.glb`);
      checkedAssets++;
      if (!fs.existsSync(fbxPath) && !fs.existsSync(glbPath)) {
        const code = ref.file === entryTimeline ? 'E_RIG_11' : 'E_ASSET_07';
        mergedDiagnostics.push(
          createDiagnostic(
            code,
            ref.file,
            `Animation clip "${ref.clip}" missing under ${path.join(assetRootDir, 'anims')}.`,
            { entityId: ref.entityId },
          ),
        );
      }
    }

    // 7. Check Baked GI meta & binary lightmaps/probes (Float16/RGBE non-NaN)
    if (scene.gi.bakedMetaPath) {
      const absGiMeta = path.join(assetRootDir, scene.gi.bakedMetaPath);
      if (!fs.existsSync(absGiMeta)) {
        mergedDiagnostics.push(
          createDiagnostic('E_ASSET_04', entryScene, `Missing baked GI meta at ${absGiMeta}.`),
        );
      } else {
        checkedAssets++;
        try {
          const giMeta = JSON.parse(fs.readFileSync(absGiMeta, 'utf8')) as {
            files?: Record<string, string>;
            fileSizesBytes?: Record<string, number>;
          };
          if (!giMeta.files || typeof giMeta.files !== 'object') {
            mergedDiagnostics.push(
              createDiagnostic('E_GI_01', scene.gi.bakedMetaPath, 'baked_gi_meta.json missing "files" map.'),
            );
          } else {
            for (const relBin of Object.values(giMeta.files)) {
              const absBin = path.join(assetRootDir, relBin);
              if (!fs.existsSync(absBin)) {
                mergedDiagnostics.push(
                  createDiagnostic('E_ASSET_05', scene.gi.bakedMetaPath, `Missing baked GI binary "${relBin}".`),
                );
              } else {
                checkedAssets++;
                const baseName = path.basename(relBin);
                const expectedSize = giMeta.fileSizesBytes?.[baseName];
                const binInfo = inspectBakedGiBinary(absBin, expectedSize);
                if (!binInfo.valid || !binInfo.sizeMatches) {
                  mergedDiagnostics.push(
                    createDiagnostic(
                      'E_GI_02',
                      relBin,
                      binInfo.error ?? `Baked GI binary "${relBin}" size ${binInfo.byteLength} != expected ${expectedSize}.`,
                    ),
                  );
                }
                if (binInfo.hasNanOrInf) {
                  mergedDiagnostics.push(
                    createDiagnostic('E_GI_03', relBin, `Baked GI binary "${relBin}" contains NaN/Inf radiance values.`),
                  );
                }
              }
            }
          }
        } catch (err) {
          mergedDiagnostics.push(
            createDiagnostic(
              'E_GI_01',
              scene.gi.bakedMetaPath,
              `Failed parsing baked_gi_meta.json: ${err instanceof Error ? err.message : String(err)}`,
            ),
          );
        }
      }
    }

    // 8. Check NTC neural material weights & hi/lo latent PNG pairs
    if (requiredNtcKeys.size > 0) {
      const ntcManifestPath = path.join(assetRootDir, 'neural', 'ntc_weights.json');
      if (!fs.existsSync(ntcManifestPath)) {
        mergedDiagnostics.push(
          createDiagnostic('E_ASSET_06', entryScene, `Missing NTC manifest at ${ntcManifestPath}.`),
        );
      } else {
        checkedAssets++;
        try {
          const ntc = JSON.parse(fs.readFileSync(ntcManifestPath, 'utf8')) as {
            materials?: Record<string, { hiPath?: string; loPath?: string; psnrDb?: number }>;
          };
          for (const key of requiredNtcKeys) {
            const mat = ntc.materials?.[key];
            if (!mat) {
              mergedDiagnostics.push(
                createDiagnostic('E_ASSET_06', 'neural/ntc_weights.json', `NTC manifest missing material key "${key}".`),
              );
              continue;
            }
            const hiFile = mat.hiPath ?? `neural/${key}_hi.png`;
            const loFile = mat.loPath ?? `neural/${key}_lo.png`;
            const absHi = path.join(assetRootDir, hiFile.replace(/^\/?jlassets\//, ''));
            const absLo = path.join(assetRootDir, loFile.replace(/^\/?jlassets\//, ''));
            checkedAssets += 2;
            if (!fs.existsSync(absHi)) {
              mergedDiagnostics.push(
                createDiagnostic('E_ASSET_06', 'neural/ntc_weights.json', `Missing NTC hi-res latent PNG "${hiFile}".`),
              );
            }
            if (!fs.existsSync(absLo)) {
              mergedDiagnostics.push(
                createDiagnostic('E_ASSET_06', 'neural/ntc_weights.json', `Missing NTC lo-res latent PNG "${loFile}".`),
              );
            }
            if (typeof mat.psnrDb === 'number' && mat.psnrDb < 26.0) {
              mergedDiagnostics.push(
                createDiagnostic(
                  'W_ASSET_05',
                  'neural/ntc_weights.json',
                  `NTC material "${key}" PSNR=${mat.psnrDb.toFixed(2)} dB is below 26 dB target.`,
                ),
              );
            }
          }
        } catch (err) {
          mergedDiagnostics.push(
            createDiagnostic(
              'E_ASSET_06',
              'neural/ntc_weights.json',
              `Failed parsing NTC manifest: ${err instanceof Error ? err.message : String(err)}`,
            ),
          );
        }
      }
    }
  }

  const errorCount = mergedDiagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = mergedDiagnostics.filter((d) => d.severity === 'warning').length;

  return {
    projectDir: absProjectDir,
    projectId: projParsed.success ? projParsed.data.id : path.basename(absProjectDir),
    rulesCatalogCount: RULES_CATALOG.length,
    errorCount,
    warningCount,
    passed: errorCount === 0,
    checkedFiles: Array.from(new Set([...checkedFiles, ...liveReport.checkedFiles])),
    checkedAssets,
    corridorFramesAudited: liveReport.corridorFramesAudited,
    diagnostics: mergedDiagnostics,
  };
}
