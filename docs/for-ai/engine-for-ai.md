# NARAH STUDIO ENGINE — Complete AI Agent Reference (`engine-for-ai.md`)

> **Single Source of Truth**: Auto-generated directly from TypeScript Zod schemas, `ComponentRegistry`, `RULES_CATALOG`, and `STUDIO_MCP_TOOLS` via `npm run docs:ai`. Never edit this file by hand.

## 1. Coordinate System, Units & Authoring Invariants
- **Units**: Strict SI meters (`1.0 = 1m`), right-handed Y-up (`+Y` up, `-Z` forward down the brutalist corridor).
- **Human Scale**: Justice Lady & cultists stand ~`1.68m–1.76m`; floor sits at `y = 0.0m`; throne stepped dais top is `y = 0.24m`.
- **Non-Destructive Assets**: Original artist assets under `public/jlassets/` are read-only; auto-unwrapped UV2 GLBs, baked lightmaps (`lm_*.bin`, `probes_*.bin`), and NTC weights (`ntc_weights.json`, `ntc_latents.bin`) are written under `public/jlassets/baked/` and `public/jlassets/neural/`.
- **Closed-Loop Verification Rule**: After any scene, lighting, timeline, or material change, run `npm run validate` (must emit **0 `E_*` errors**) and `npm run self-test -- --scenario public/projects/narah-justice-lady/scenarios/cinema_smoke.json` (or `studio_capture_shot`) to visually verify the rendered pixels.

## 2. Project File Layout (`public/projects/<projectId>/`)
```text
public/projects/<projectId>/
  project.json                   # ProjectSchema: id, title, assetRoot, entryScene, entryTimeline, renderer
  scenes/*.scene.json            # SceneSchema: corridorBounds, lighting, entities[]
  timelines/*.timeline.json      # TimelineSchema: duration, shots[], cameraTracks[], captions[]
  prefabs/*.prefab.json          # PrefabSchema: reusable actor/prop templates
  scenarios/*.json               # Headless --self-test verification scenarios
```

## 3. Tier-1 ECS Component Registry (32 Components)
Every entity in `*.scene.json` composes typed Zod-validated components from `src/engine/schema/scene.schema.ts`:

| # | Component Key | Schema Source |
|---|---|---|
| 1 | `transform` | `SceneSchema -> EntityComponentsSchema.transform` |
| 2 | `mesh` | `SceneSchema -> EntityComponentsSchema.mesh` |
| 3 | `proceduralArchitecture` | `SceneSchema -> EntityComponentsSchema.proceduralArchitecture` |
| 4 | `instancedMesh` | `SceneSchema -> EntityComponentsSchema.instancedMesh` |
| 5 | `material` | `SceneSchema -> EntityComponentsSchema.material` |
| 6 | `light` | `SceneSchema -> EntityComponentsSchema.light` |
| 7 | `camera` | `SceneSchema -> EntityComponentsSchema.camera` |
| 8 | `retargetRig` | `SceneSchema -> EntityComponentsSchema.retargetRig` |
| 9 | `arkitFace` | `SceneSchema -> EntityComponentsSchema.arkitFace` |
| 10 | `nedoCloth` | `SceneSchema -> EntityComponentsSchema.nedoCloth` |
| 11 | `nedoSoftBody` | `SceneSchema -> EntityComponentsSchema.nedoSoftBody` |
| 12 | `neuralFluid` | `SceneSchema -> EntityComponentsSchema.neuralFluid` |
| 13 | `pixelNetOptics` | `SceneSchema -> EntityComponentsSchema.pixelNetOptics` |
| 14 | `crowdBrain` | `SceneSchema -> EntityComponentsSchema.crowdBrain` |
| 15 | `audioSource` | `SceneSchema -> EntityComponentsSchema.audioSource` |
| 16 | `gradeVolume` | `SceneSchema -> EntityComponentsSchema.gradeVolume` |
| 17 | `volumetricShaft` | `SceneSchema -> EntityComponentsSchema.volumetricShaft` |
| 18 | `particles` | `SceneSchema -> EntityComponentsSchema.particles` |
| 19 | `splat3d` | `SceneSchema -> EntityComponentsSchema.splat3d` |
| 20 | `collider` | `SceneSchema -> EntityComponentsSchema.collider` |
| 21 | `rigidbody` | `SceneSchema -> EntityComponentsSchema.rigidbody` |
| 22 | `characterController` | `SceneSchema -> EntityComponentsSchema.characterController` |
| 23 | `vehicleController` | `SceneSchema -> EntityComponentsSchema.vehicleController` |
| 24 | `ragdoll` | `SceneSchema -> EntityComponentsSchema.ragdoll` |
| 25 | `propConstraint` | `SceneSchema -> EntityComponentsSchema.propConstraint` |
| 26 | `navMesh` | `SceneSchema -> EntityComponentsSchema.navMesh` |
| 27 | `aiAgent` | `SceneSchema -> EntityComponentsSchema.aiAgent` |
| 28 | `visionSensor` | `SceneSchema -> EntityComponentsSchema.visionSensor` |
| 29 | `fuzzyBrain` | `SceneSchema -> EntityComponentsSchema.fuzzyBrain` |
| 30 | `triggerVolume` | `SceneSchema -> EntityComponentsSchema.triggerVolume` |
| 31 | `virtualMesh` | `SceneSchema -> EntityComponentsSchema.virtualMesh` |
| 32 | `crowdInstanced` | `SceneSchema -> EntityComponentsSchema.crowdInstanced` |

## 4. Physical Set Pillar (`src/engine/physics/`)
- **`AutoCharacterHull`** (Unreal PHAT equivalent): Automatically derives 14 bone-weighted world-space collision capsules per `retargetRig` actor from actual skinned mesh vertices at load time and updates them every frame.
- **`UnifiedCollisionWorld`**: Single source of truth for static architectural/furniture colliders + live character hulls, powering `resolveSphereAgainstSet`, analytic `raycast`, `queryGroundHeight`, `snapObjectToSurface` (`[End]` hotkey in `[F1]` Editor / `studio_snap_to_surface`), and `auditStaticOverlaps`.
- **`PhysicalSet`**: Runs damped angular/chain collision push-out (`resolveTaraazooAntiClip`) on Justice Lady’s hanging iron Taraazoo pans every frame and drives the live `Colliders & Hulls` wireframe overlay (`studio_set_debug_view("colliders")`).

## 5. `foil` Auto-UV2 & C++17 4-Bounce GI Pipeline
- **`tools/foil-uv/unwrap.ts`**: Unwraps UV-less sculpted `.glb` assets (e.g. `throne_monolith_4x3.glb`) into a `0.00%`-overlap `TEXCOORD_1` (`uv1`) lightmap atlas (`public/jlassets/baked/throne_monolith_uv2.glb`), using local `foil_wasm.wasm` when compiled or the deterministic chart-projection gutter packer fallback.
- **`scripts/bake_narah_gi.ts` + `tools/gi-baker/gi_baker.cpp`**: Compiles the native C++17 SAH-BVH path tracer (`-O3 -fopenmp`) and executes Pass 1 (corridor 1024px `lm_tube.bin`/`lm_clerestory.bin` + 32×20×64 L1 SH probes) and Pass 2 (dedicated 512px 4-bounce UV2 lightmap `lm_throne_tube.bin`/`lm_throne_clerestory.bin` for the monolith throne).

## 6. Studio MCP Control Plane (50 Tools)
Configure `.mcp.json` (already included at repo root) or run `npm run mcp`. Tools tagged `viewport-ws` bridge live over `ws://127.0.0.1:3000/__studio/ws`; `local-cli` tools execute directly on disk with strict path confinement and `execFile` arg arrays.

### 1. Project & Asset Tools (8)
| Tool | Mode | Parameters | Description |
|---|---|---|---|
| `studio_get_project` | `local-cli` | `projectId` | Read and validate project.json manifest, entry scene, entry timeline, and assetRoot for a studio project. |
| `studio_list_assets` | `local-cli` | `projectId`, `filterExt` | List all 3D models (.glb), mocap clips (.fbx), textures (.png), baked GI (.bin), NTC atlases, and Gaussian Splats under project assetRoot. |
| `studio_inspect_asset` | `local-cli` | `projectId`, `assetPath` | Run binary pre-write asset inspection on a .glb, .spz/.sog/.ply/.splat Gaussian Splat, or baked GI .bin (UV/UV2, bone count, VRAM budget, handedness, NaN check). |
| `studio_unwrap_uv2` | `local-cli` | `projectId`, `inputAsset`, `outputAsset`, `resolution`, `marginPx`, `sdLimit` | Run the foil Auto-UV2 pipeline on a sculpted/UV-less .glb to emit a 0.00%-overlap TEXCOORD_1 (uv1) lightmap atlas. |
| `studio_bake_ntc` | `local-cli` | `projectId`, `hiRes`, `loRes`, `steps` | Re-bake 256x256 Hi / 64x64 Lo Neural Texture Compression (NTC) latent pyramids and MLP weights for a studio project. |
| `studio_bake_single_ntc_material` | `local-cli` | `projectId`, `materialKey`, `inputDir`, `steps` | Distill a single custom 4-map PBR directory (albedo/normal/height/roughness PNGs) into a 256x256 Hi / 64x64 Lo NTC latent pyramid merged into ntc_weights.json. |
| `studio_import_external_asset` | `local-cli` | `projectId`, `inputPath`, `entityId`, `name`, `sourceKind`, `position`, `snapToSurface`, `autoUnwrapUv2` | Import an external Sand3D, Image-to-Sculpt, 3DGRUT, or SuperSplat asset (.glb/.spz/.ply/.splat) with Pre-Check, foil UV2 auto-unwrap, and SurfaceSnap registration. |
| `studio_generate_city_blockout` | `local-cli` | `lat`, `lon`, `radiusM`, `outDir`, `name`, `geojsonPath`, `uv2` | Generate a multi-material city blockout .glb + Zod-validated *.scene.json from (lat, lon, radiusM) or GeoJSON with optional foil UV2 unwrap. |

### 2. Scene & ECS Graph Tools (8)
| Tool | Mode | Parameters | Description |
|---|---|---|---|
| `studio_get_scene_graph` | `hybrid` | `projectId` | Return the complete live ECS entity hierarchy (IDs, names, tags, parents, transforms, attached component keys). |
| `studio_get_entity` | `hybrid` | `projectId`, `entityId` | Fetch full JSON component data and live world-space bounding box for a single entity by ID. |
| `studio_create_entity` | `hybrid` | `projectId`, `id`, `name`, `parent`, `tags`, `components` | Create a new declarative entity in the live ECS world (and scene JSON) with strict Zod component validation. |
| `studio_delete_entity` | `hybrid` | `projectId`, `entityId` | Remove an entity by ID from the live ECS scene graph. |
| `studio_patch_component` | `hybrid` | `projectId`, `entityId`, `componentKey`, `patch` | Patch a single typed component (transform, light, material, gradeVolume, splat3d, collider, etc.) on an entity live. |
| `studio_instantiate_prefab` | `hybrid` | `projectId`, `prefabPath`, `entityId`, `name`, `position` | Instantiate a reusable *.prefab.json under the project into the live ECS scene with optional transform override. |
| `studio_snap_to_surface` | `viewport-ws` | `entityId` | Drop an entity flush onto the exact UnifiedCollisionWorld physical surface beneath it (equivalent to [End] in [F1] Editor). |
| `studio_save_scene` | `viewport-ws` | `projectId` | Validate the live ECS scene against Zod SceneSchema and persist it cleanly to public/projects/<id>/scenes/*.scene.json. |

### 3. Cinema & NLE Timeline Tools (10)
| Tool | Mode | Parameters | Description |
|---|---|---|---|
| `studio_list_shots` | `hybrid` | `projectId` | List all screenplay shots (code, name, act, start, end) and camera tracks from the active timeline. |
| `studio_upsert_shot` | `viewport-ws` | `code`, `name`, `start`, `end`, `fov`, `dofBlur` | Update or insert a shot entry (timing, name, FOV, or Bokeh DOF) on the live NLE timeline. |
| `studio_set_camera` | `viewport-ws` | `position`, `target`, `fov` | Position and aim the live cinema viewport camera directly in SI meters with optional FOV. |
| `studio_seek_time` | `viewport-ws` | `timeSec` | Deterministically scrub the live Cinema sequencer to an exact timestamp t (in seconds). |
| `studio_set_playback` | `viewport-ws` | `playing`, `speed` | Control live Cinema playback state (play/pause) and playback speed multiplier. |
| `studio_set_grade` | `viewport-ws` | `microDetailStrength`, `kaayiCoverage`, `wearContrast`, `giIntensity`, `exposure` | Live-adjust filmic color grade and surface lookdev uniforms (exposure, micro-detail relief, kaayi moss, wear contrast, GI bounce). |
| `studio_save_timeline` | `viewport-ws` | `projectId` | Validate and save the live NLE timeline back to public/projects/<id>/timelines/*.timeline.json. |
| `studio_list_motion_bricks` | `hybrid` | `projectId`, `actorId` | List all composable body-part MotionBricks (full, lowerBody, torsoHead, leftArm, rightArm) on the active timeline. |
| `studio_upsert_motion_brick` | `viewport-ws` | `id`, `actorId`, `track`, `source`, `prompt`, `startT`, `endT`, `easeIn`, `easeOut`, `weight`, `loop`, `speed`, `enabled` | Create or update a composable MotionBrick track clip live on an actor with PoseInertializer zero-pop easing. |
| `studio_generate_motion_brick` | `local-cli` | `projectId`, `brickId`, `actorId`, `track`, `prompt`, `startT`, `endT`, `seed` | Call the optional NVlabs/motionbricks PyTorch sidecar (MOTIONBRICKS_SERVER_URL) to synthesize a new .bvh brick, verify ANNY retargeting, and upsert it into the timeline. |

### 4. Lighting & 4-Bounce GI Tools (3)
| Tool | Mode | Parameters | Description |
|---|---|---|---|
| `studio_bake_cpp_gi` | `local-cli` | `projectId`, `spp`, `probeSpp` | Run the C++17 SAH-BVH 4-bounce GI baker (corridor 1024px + L1 SH probes + UV2 monolith throne 512px) for a project. |
| `studio_set_debug_view` | `viewport-ws` | `mode` | Switch the live viewport shader/debug visualization mode ("cinema" | "gi" | "ntc" | "colliders"). |
| `studio_toggle_neural_pbr` | `viewport-ws` | `enabled` | Toggle NTC Neural PBR decoding vs baseline PBR material lookdev in the live viewport. |

### 5. Physical Set & Neural Simulation Tools (7)
| Tool | Mode | Parameters | Description |
|---|---|---|---|
| `studio_get_physical_set_status` | `viewport-ws` | _none_ | Query live Physical Set status (static collider count, AutoCharacterHull count, active capsules, Taraazoo deflections, static overlaps). |
| `studio_inject_fluid_impulse` | `viewport-ws` | `x`, `z`, `strength`, `radiusM` | Inject a localized wave or crimson blood ripple impulse into the 320-parameter handwired neural fluid grid. |
| `studio_configure_nedo` | `viewport-ws` | `resetAtTime` | Inspect or adjust live NeDO real-time cloth diagnostics & wind/drape parameters. |
| `studio_set_lookdev_mode` | `viewport-ws` | `mode` | Switch the live viewport workspace between Film, Gym, Zoo, and Museum. |
| `studio_inspect_character_rig` | `viewport-ws` | `actorId` | Inspect a rigged character (CharBaby lookdev): ANNY bone count/names, held prop sockets, AutoCharacterHull capsules, PhysSkin cache status, and available ARKit morph targets. |
| `studio_set_arkit_preview` | `viewport-ws` | `actorId`, `preset`, `weights` | Apply live 52-ARKit facial blendshape weights or a named screenplay preset ("neutral" | "shot02_unfinished_smile" | "shot02_fear" | "shot09_38hz_scream") onto an actor. |
| `studio_get_physics_stats` | `viewport-ws` | _none_ | Inspect live JoltPhysics WASM heap usage, active rigid bodies, vehicles, ragdolls, characters, and SixDOF constraints. |

### 6. Spatial Query & Vision Capture Tools (8)
| Tool | Mode | Parameters | Description |
|---|---|---|---|
| `studio_query_raycast` | `viewport-ws` | `origin`, `direction`, `maxDist`, `excludeEntityId` | Cast an analytic ray against the UnifiedCollisionWorld (static set colliders + live AutoCharacterHull capsules). |
| `studio_query_ground_height` | `viewport-ws` | `x`, `z`, `fromY`, `excludeEntityId` | Query exact physical surface height Y directly beneath world (x, z) inside UnifiedCollisionWorld. |
| `studio_query_bounds` | `viewport-ws` | `entityId` | Return exact live world-space AABB min, max, center, and size (meters) of an entity. |
| `studio_query_navpath` | `viewport-ws` | `from`, `to` | Compute a walkable Yuka NavMesh path (array of [x, y, z] waypoints) between two world points. |
| `studio_query_los` | `viewport-ws` | `a`, `b` | Test unobstructed line-of-sight between two world points across Jolt colliders and UnifiedCollisionWorld. |
| `studio_query_overlap` | `viewport-ws` | `center`, `radiusM` | Query all Jolt rigid bodies and AutoCharacterHull capsules overlapping a world-space sphere. |
| `studio_capture_shot` | `viewport-ws` | `timeSec`, `debugMode`, `outputPath` | Seek to an optional timestamp/camera pose, render the live viewport, and return a PNG screenshot for visual critique. |
| `studio_capture_contact_sheet` | `viewport-ws` | `timestamps`, `columns` | Capture a multi-timestamp labeled contact sheet PNG across key film shots for automated Afterlight visual critique. |

### 7. Static Validator & Headless Self-Test Tools (4)
| Tool | Mode | Parameters | Description |
|---|---|---|---|
| `studio_validate_project` | `local-cli` | `projectId` | Run the full 87-rule static validator (schema, binary GLB/splat/GI assets, 1,801-frame corridor audit, and E_CLIP physical clipping checks). |
| `studio_run_self_test` | `local-cli` | `scenarioPath` | Execute a declarative headless Playwright Chromium --self-test scenario JSON and return structured pass/fail metrics. |
| `studio_get_console_errors` | `viewport-ws` | _none_ | Return any captured runtime console errors or unhandled rejections from the live viewport. |
| `studio_get_perf_stats` | `viewport-ws` | _none_ | Return live renderer backend, draw calls, triangles, FPS estimate, NTC & Baked GI status, and Physical Set telemetry. |

### 8. Documentation & Rule Discovery Tools (2)
| Tool | Mode | Parameters | Description |
|---|---|---|---|
| `studio_get_engine_docs` | `local-cli` | `doc` | Read auto-generated docs/for-ai/llms.txt or docs/for-ai/engine-for-ai.md for instant AI agent onboarding. |
| `studio_list_rules` | `local-cli` | `category` | List all 87 machine-readable E_*/W_* static validator rule codes, severities, and default fix hints. |

## 7. Static Validator Rules Catalog (87 Codes)
Run via `npm run validate` or MCP `studio_validate_project`. Every `E_*` blocks saving and CI; `W_*` flags lookdev or physical placement advisories.

### Category: `schema` (15 rules)
| Code | Severity | Summary | Default Fix Hint |
|---|---|---|---|
| `E_SCHEMA_01` | **ERROR** | project.json missing or unreadable | Ensure public/projects/<id>/project.json exists and contains valid UTF-8 JSON. |
| `E_SCHEMA_02` | **ERROR** | project.json failed Zod schema validation | Fix the invalid field reported in jsonPointer against ProjectSchema. |
| `E_SCHEMA_03` | **ERROR** | entryScene file missing or unreadable | Verify project.json entryScene points to an existing *.scene.json file. |
| `E_SCHEMA_04` | **ERROR** | Scene JSON failed Zod schema validation | Correct the scene field to match SceneSchema in src/engine/schema/scene.schema.ts. |
| `E_SCHEMA_05` | **ERROR** | entryTimeline file missing or unreadable | Verify project.json entryTimeline points to an existing *.timeline.json file. |
| `E_SCHEMA_06` | **ERROR** | Timeline JSON failed Zod schema validation | Correct the timeline field to match TimelineSchema in src/engine/schema/timeline.schema.ts. |
| `E_SCHEMA_07` | **ERROR** | Referenced prefab JSON missing or unreadable | Ensure the entity prefab path resolves inside the project directory. |
| `E_SCHEMA_08` | **ERROR** | Prefab JSON failed Zod schema validation | Fix the prefab file to conform to PrefabSchema. |
| `E_SCHEMA_09` | **ERROR** | Duplicate entity ID detected in scene | Assign a unique stable string id to every entity in scene.entities. |
| `E_SCHEMA_10` | **ERROR** | Entity parent references a non-existent entity ID | Set entity.parent to an existing entity id or remove the parent property. |
| `E_SCHEMA_11` | **ERROR** | Cyclic parent-child hierarchy detected | Break the parent reference cycle so the scene graph forms a DAG. |
| `E_SCHEMA_12` | **ERROR** | Scene defines no main camera entity | Add an entity with components.camera.isMain = true. |
| `E_SCHEMA_13` | **ERROR** | Scene entity list is empty | Author at least one camera and stage entity in scene.entities. |
| `E_SCHEMA_14` | **ERROR** | Transform contains non-finite coordinates (NaN or Infinity) | Replace NaN/Infinity values in transform.position, rotation, or scale with finite numbers. |
| `E_SCHEMA_15` | **ERROR** | Transform scale contains zero or negative axis | Use strictly positive scale multipliers (> 0) to preserve surface normal winding. |

### Category: `asset` (18 rules)
| Code | Severity | Summary | Default Fix Hint |
|---|---|---|---|
| `E_ASSET_01` | **ERROR** | Referenced mesh GLB asset missing on disk | Place the missing .glb file under project.assetRoot or update components.mesh.asset. |
| `E_ASSET_02` | **ERROR** | Referenced instancedMesh GLB asset missing on disk | Place the missing instanced .glb file under project.assetRoot or use a procedural layout key. |
| `E_ASSET_03` | **ERROR** | Referenced retargetRig skeleton GLB missing on disk | Ensure components.retargetRig.skeletonAsset exists under project.assetRoot. |
| `E_ASSET_04` | **ERROR** | Referenced baked GI meta JSON missing on disk | Run tools/gi-baker --project <dir> or fix scene.gi.bakedMetaPath. |
| `E_ASSET_05` | **ERROR** | Baked GI binary lightmap or probe file missing on disk | Re-run tools/gi-baker so all .bin files referenced in baked_gi_meta.json exist. |
| `E_ASSET_06` | **ERROR** | NTC neural material manifest or latent PNG pair missing on disk | Run scripts/train_ntc_node.ts --project <dir> to generate neural/ntc_weights.json and *_hi/_lo.png. |
| `E_ASSET_07` | **ERROR** | Referenced animation clip (.fbx/.glb) missing under anims/ | Export the missing Mixamo clip into <assetRoot>/anims/<clip>.fbx or .glb. |
| `E_ASSET_08` | **ERROR** | Referenced Gaussian Splat (.spz/.sog/.ply/.splat) missing on disk | Export the 3DGRUT / SuperSplat capture into project.assetRoot and match splat3d.src. |
| `E_ASSET_09` | **ERROR** | GLB binary header invalid or corrupt JSON chunk | Re-export the corrupted .glb file using glTF 2.0 binary format. |
| `E_ASSET_10` | **ERROR** | GLB file contains zero renderable meshes | Ensure at least one mesh primitive is exported inside the .glb asset. |
| `E_ASSET_11` | **ERROR** | Mesh with bakedGiMode="uv1" lacks TEXCOORD_1 (UV2) attribute | Unwrap non-overlapping UV2 lightmap coordinates or switch material.bakedGiMode to "probes". |
| `E_ASSET_12` | **ERROR** | RetargetRig character GLB lacks skinned mesh joints/weights | Export the character GLB with an armature skin (JOINTS_0 & WEIGHTS_0) for canonical retargeting. |
| `W_ASSET_01` | **WARNING** | W_ASSET_SPLAT_BUDGET: Gaussian Splat exceeds web budget (>1.5M splats or >250 MB VRAM) | Decimate or compress the splat in SuperSplat (.spz/.sog) or set splat3d.maxSplats <= 1500000. |
| `W_ASSET_02` | **WARNING** | W_ASSET_SPLAT_ZUP: Gaussian Splat authored in Z-up coordinate space | SplatSystem will apply -90° X rotation at runtime; re-export as Y-up for zero transform overhead. |
| `W_ASSET_03` | **WARNING** | Material channel color-space mismatch risk (sRGB vs Linear) | Verify albedo textures use sRGB and normal/roughness/NTC latent maps bind as Linear/NoColorSpace. |
| `W_ASSET_04` | **WARNING** | GLB asset exceeds 25 MB web streaming budget | Apply meshopt / Draco compression or texture resizing before shipping. |
| `W_ASSET_05` | **WARNING** | NTC neural material PSNR below 26 dB crispness threshold | Re-bake with scripts/train_ntc_node.ts --hi-res 256 --lo-res 64 for sharper high-frequency detail. |
| `W_ASSET_06` | **WARNING** | GLB mesh missing primary UV0 coordinates for PBR/NTC sampling | Generate UV0 texture coordinates in Blender before re-exporting. |

### Category: `cinema` (15 rules)
| Code | Severity | Summary | Default Fix Hint |
|---|---|---|---|
| `E_CINEMA_01` | **ERROR** | Timeline contains zero shots | Define at least one shot spanning [0, duration] in timeline.shots. |
| `E_CINEMA_02` | **ERROR** | Shot end timestamp is not strictly greater than start timestamp | Ensure shot.end > shot.start for every shot. |
| `E_CINEMA_03` | **ERROR** | Non-contiguous shots detected (gap or overlap between adjacent shots) | Align each shot.start to equal the previous shot.end with zero gaps or overlaps. |
| `E_CINEMA_04` | **ERROR** | First shot does not start at t = 0.0s | Set timeline.shots[0].start = 0. |
| `E_CINEMA_05` | **ERROR** | Last shot does not end at timeline.duration | Align the final shot.end with timeline.duration. |
| `E_CINEMA_06` | **ERROR** | Duplicate shot code detected in timeline.shots | Use unique two-digit codes (01, 02, ...) for each shot. |
| `E_CINEMA_07` | **ERROR** | Camera clipped outside scene.corridorBounds during 1,801-frame audit | Pull camera keyframes inside corridorBounds while chamber is solid (eclipseMix < 0.78). |
| `E_CINEMA_08` | **ERROR** | Evaluated or keyframed camera position/target is non-finite | Ensure all camera coordinates and look-at targets are finite numbers. |
| `E_CINEMA_09` | **ERROR** | Camera FOV outside safe optical range [12°, 110°] | Clamp camera FOV between 12 and 110 degrees. |
| `E_CINEMA_10` | **ERROR** | Camera focusDistance must be strictly positive | Set camera.focusDistance >= 0.2 meters. |
| `E_CINEMA_11` | **ERROR** | Caption interval invalid or outside [0, duration] | Ensure 0 <= caption.start < caption.end <= timeline.duration. |
| `E_CINEMA_12` | **ERROR** | Strike event timestamp falls outside [0, duration] | Place strikeEvent.time strictly inside [0, timeline.duration]. |
| `E_CINEMA_13` | **ERROR** | Actor track references unknown entityId | Match actorTrack.entityId to an existing entity id in scene.entities. |
| `E_CINEMA_14` | **ERROR** | World curve points are not monotonically increasing in time | Sort worldCurve.points by ascending time with no duplicate timestamps. |
| `E_CINEMA_15` | **ERROR** | Camera track references unknown shotCode | Set cameraTrack.shotCode to match a shot.code defined in timeline.shots. |

### Category: `rig` (12 rules)
| Code | Severity | Summary | Default Fix Hint |
|---|---|---|---|
| `E_RIG_01` | **ERROR** | RetargetRig missing skeletonAsset path | Specify a valid character GLB under components.retargetRig.skeletonAsset. |
| `E_RIG_02` | **ERROR** | RetargetRig defaultClip is empty | Assign a valid Mixamo clip key such as seated_idle or creepy_walk. |
| `E_RIG_03` | **ERROR** | RetargetRig targetHeightM out of anatomical bounds [0.5m, 3.5m] | Use SI human anatomical height in meters (e.g. 1.68m). |
| `E_RIG_04` | **ERROR** | Charcoal NTC skinned character missing zeroSwimRestAttributes | Set retargetRig.zeroSwimRestAttributes = true so neural surface detail never swims. |
| `E_RIG_05` | **ERROR** | NeDO cloth pinBone does not follow canonical m_<Bone> naming | Prefix canonical skeleton pinBone with "m_" (e.g. m_Hips, m_Head). |
| `E_RIG_06` | **ERROR** | NeDO cloth mesh subdivision segments out of stable solver bounds | Keep segments within [2..64] per axis for deterministic WebGPU/CPU cloth simulation. |
| `E_RIG_07` | **ERROR** | NeDO cloth massKg must be strictly positive | Provide realistic SI cloth mass in kg (e.g. 0.14 kg patti, 1.65 kg saari). |
| `E_RIG_08` | **ERROR** | NeDO cloth maxWindG exceeds physical stability limit (1.5g) | Clamp nedoCloth.maxWindG <= 1.5 to prevent wild cloth instability. |
| `E_RIG_09` | **ERROR** | ARKitFace component attached to entity without a RetargetRig | Attach components.retargetRig alongside arkitFace so facial blendshapes bind to the head rig. |
| `E_RIG_10` | **ERROR** | CrowdBrain agentCount outside valid range [1..64] | Configure crowdBrain.agentCount between 1 and 64. |
| `E_RIG_11` | **ERROR** | Actor track beat references animation clip missing on disk | Ensure <assetRoot>/anims/<clip>.fbx or .glb exists for every beat clip. |
| `E_RIG_12` | **ERROR** | Actor track beat interval invalid (end <= start or out of timeline duration) | Ensure 0 <= beat.start < beat.end <= timeline.duration. |

### Category: `gi` (6 rules)
| Code | Severity | Summary | Default Fix Hint |
|---|---|---|---|
| `E_GI_01` | **ERROR** | baked_gi_meta.json failed structural parsing | Re-run tools/gi-baker to emit a clean baked_gi_meta.json manifest. |
| `E_GI_02` | **ERROR** | Baked GI binary file size mismatches header / expected byte count | Re-bake lightmaps and L1 SH probes so binary payloads are complete and uncorrupted. |
| `E_GI_03` | **ERROR** | Baked GI Float16/RGBE binary contains NaN or Infinite radiance texels | Clamp fireflies and re-run tools/gi-baker to eliminate NaN/Inf radiance values. |
| `E_GI_04` | **ERROR** | GI probeBoundsMin is not strictly less than probeBoundsMax on all axes | Ensure scene.gi.probeBoundsMin[i] < scene.gi.probeBoundsMax[i] for X, Y, Z. |
| `E_GI_05` | **ERROR** | RC-GI 3D bounds are inverted (rc3dBoundsMin >= rc3dBoundsMax) | Ensure scene.gi.rc3dBoundsMin[i] < scene.gi.rc3dBoundsMax[i] for X, Y, Z. |
| `E_GI_06` | **ERROR** | Light giChannel references a baked channel not declared in scene.gi.bakedChannels | Add the channel to scene.gi.bakedChannels or set light.giChannel to "none" / "rc3d_dynamic". |

### Category: `physics` (9 rules)
| Code | Severity | Summary | Default Fix Hint |
|---|---|---|---|
| `E_PHYSICS_01` | **ERROR** | NeuralFluid grid resolution must be power-of-two in [64..512] | Use 64, 128, 256, or 512 for components.neuralFluid.resolution. |
| `E_PHYSICS_02` | **ERROR** | NeuralFluid footprintX is inverted (minX >= maxX) | Ensure neuralFluid.footprintX[0] < neuralFluid.footprintX[1]. |
| `E_PHYSICS_03` | **ERROR** | NeuralFluid footprintZ is inverted (minZ >= maxZ) | Ensure neuralFluid.footprintZ[0] < neuralFluid.footprintZ[1]. |
| `E_PHYSICS_04` | **ERROR** | NeuralFluid spatial cell size violates handwired CFL wave stability | Keep cell size (extent / resolution) >= 0.02m so wave advection stays CFL-stable at 60Hz. |
| `E_PHYSICS_05` | **ERROR** | NeDO soft-body stiffness/damping values outside stable range | Keep stiffness in [0.01..1] and damping in [0.01..1]. |
| `E_PHYSICS_06` | **ERROR** | VolumetricShaft cone dimensions invalid | Ensure lengthM > 0 and radii are strictly positive. |
| `E_CLIP_CLOTH_PIN` | **ERROR** | NeDO cloth pinned anchor starts spawned inside a solid Physical Set collider | Offset the cloth anchor or parent entity transform outside solid throne/wall/floor colliders. |
| `W_CLIP_PROP_BODY` | **WARNING** | Hanging or held prop intersects character AutoCharacterHull capsule at hero timestamp | Enable PhysicalSet Taraazoo anti-clip deflection or adjust hand/prop offset to clear thighs/torso. |
| `W_CLIP_SOLID_OVERLAP` | **WARNING** | Two static scene prop/furniture colliders unintentionally overlap | Separate overlapping static props or run SurfaceSnap ([End] in [F1] Editor / studio_snap_to_surface). |

### Category: `perf` (10 rules)
| Code | Severity | Summary | Default Fix Hint |
|---|---|---|---|
| `W_PERF_01` | **WARNING** | High scene entity count (> 150 entities) | Batch repeated static props into InstancedMesh components. |
| `W_PERF_02` | **WARNING** | More than 3 real-time shadow-casting lights active in scene | Disable castShadow on secondary fill lights and rely on baked 4-bounce GI + RC-GI. |
| `W_PERF_03` | **WARNING** | InstancedMesh batch exceeds 20,000 instances | Consider LOD clustering or frustum culling for massive instance batches. |
| `W_PERF_04` | **WARNING** | Particle emitter count exceeds 2,000 particles | Reduce particles.count to preserve smooth 60 FPS on integrated GPUs. |
| `W_PERF_05` | **WARNING** | Shadow map resolution exceeds 2048px | Keep renderer.shadowMapSize <= 2048 for balanced VRAM and crisp shadows. |
| `W_PERF_06` | **WARNING** | Environment ambientCap > 0.45 risks washing out chiaroscuro shadows | Keep environment.ambientCap <= 0.35 so 4-bounce GI shadows retain depth. |
| `W_PERF_07` | **WARNING** | Environment pmremIntensity > 1.5 may over-brighten damp stone reflections | Tune environment.pmremIntensity around 0.45–0.85 for subtle metallic/wet speculars. |
| `W_PERF_08` | **WARNING** | PixelNetOptics raymarchSteps > 24 increases fragment shader cost | 12–16 volumetric raymarch steps with jittered dithering hits the best quality/perf ratio. |
| `W_PERF_09` | **WARNING** | NeuralFluid resolution > 256 increases per-frame PDE bandwidth | Use 256 (auto-clamped to 128 on software WebGL2) for optimal real-time fluid performance. |
| `W_PERF_10` | **WARNING** | Hero stone/concrete material missing NTC neural compression binding | Assign material.ntcKey for crisp compressed high-frequency PBR shading. |

### Category: `splat` (2 rules)
| Code | Severity | Summary | Default Fix Hint |
|---|---|---|---|
| `E_SPLAT_01` | **ERROR** | Gaussian Splat binary header corrupt or unparseable | Verify the .ply, .splat, .spz, or .sog file was exported cleanly by 3DGRUT or SuperSplat. |
| `E_SPLAT_02` | **ERROR** | splat3d.format does not match splat3d.src file extension | Align splat3d.format ("spz" | "sog" | "ply" | "splat") with the file extension of splat3d.src. |

## 8. Installed Studio AI Agent Skills (5)
- **`bmgd-director`** (`skills/bmgd-director/SKILL.md`): Direct deterministic multi-act cinema films and story-driven 3D game sequences via *.timeline.json, Disney 12-Principles blocking, EventBus sync, and Gate-1 camera safety.
- **`charbaby-director`** (`skills/charbaby-director/SKILL.md`): Directed-Games CharBaby 6-stage character art direction, rigging, ARKit-52 facial performance, and MotionBricks QA workflow for NARAH STUDIO ENGINE.
- **`image-to-sculpt`** (`skills/image-to-sculpt/SKILL.md`): Convert character and prop concept art into grounded GLBs, canonical m_<Bone> Mixamo/ANNY retarget rigs, zero-swim rest attributes, and NeDO cloth garments.
- **`neural-shader-craft`** (`skills/neural-shader-craft/SKILL.md`): Senior WebGPU TSL shader craft fusing procedural aesthetics, Pixel-Net per-pixel MLPs, and handwired symbolic-to-(W,b) weight-morphing for Narah Studio Engine.
- **`reference-to-scene`** (`skills/reference-to-scene/SKILL.md`): Convert concept paintings or architectural references into validated *.scene.json manifests, C++17 4-bounce GI bakes, and visually verified lighting setups.
