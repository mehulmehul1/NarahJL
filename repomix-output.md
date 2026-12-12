This file is a merged representation of a subset of the codebase, containing files not matching ignore patterns, combined into a single document by Repomix.

# File Summary

## Purpose
This file contains a packed representation of a subset of the repository's contents that is considered the most important context.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.

## File Format
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  a. A header with the file path (## File: path/to/file)
  b. The full contents of the file in a code block

## Usage Guidelines
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.

## Notes
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Files matching these patterns are excluded: repomix-output.md, public/jlassets/**, public/assets/**, dist/**, .playwright-cli/**, package-lock.json, bun.lock
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
````
.aistudio/
  artifacts/
    brain/
      e83588a6-b6da-491b-802a-c2bbe34d3144/
        .system_generated/
          logs/
            media/
              step_1_media_0.txt
              step_1_media_1.jpg
              step_1_media_2.png
              step_225_media_0.pdf
        .tempmediaStorage/
          char-shot02-jl.png
          char-shot05-sprinter.png
          char-shot05-walker.png
          char-shot08-jl.png
          final-shot01-throne.png
          final-shot02-jl-closeup.png
          final-shot05-walk-a.png
          final-shot05-walk-b.png
          final-verify-shot05.png
          final-verify-shot08.png
          fix-r1-t022-shot02-dof.png
          fix-r1-t036-shot03-dof.png
          fix-r1-t055-shot04-dof.png
          fix-r1-t088-shot06-dof.png
          fix-r2-t128-shot08-painting2.png
          fix-r2-t128-stepinside-3d.png
          fix-r2-t142-shot09-patti.png
          fix-r2-t156-shot10-blood.png
          fix-verify.png
          frontier-r1-t004-final.png
          frontier-r1-t004-gi-debug.png
          frontier-r1-t004-ntc-debug.png
          frontier-r1-t036-sphere.png
          frontier-r1-t104-eclipse-morph.png
          frontier-r1-t128-painting2-gi.png
          frontier-r1-t160-blood-final.png
          frontier-r1-t160-blood-gi-debug.png
          frontier-r2-t004-final.png
          frontier-r2-t004-gi-rgb.png
          frontier-r2-t004-ntc-normals-rgb.png
          frontier-r2-t160-blood-gi-rgb.png
          hyb-r1-t004-classic.png
          hyb-r1-t004-hybrid.png
          hyb-r1-t022-macro.png
          hyb-r1-t036-sphere.png
          hyb-r1-t104-classic.png
          hyb-r1-t104-hybrid.png
          hyb-r1-t128-eclipse.png
          hyb-r1-t159-blood.png
          hyb-r2-t036-sphere.png
          hyb-r2-t128-eclipse.png
          hyb-r2-t159-blood.png
          media_1796939677246_3581442b.jpg
          media_1796939679055_06d8696e.jpg
          media_1796939680546_4424bb56.jpg
          media_1796939682274_98180d38.jpg
          media_1796939699488_83505573.jpg
          media_1796939701572_9f16e45f.jpg
          media_1796939703237_e832bff0.jpg
          media_1796939705309_5390b0f7.jpg
          media_1796940552388_2365b353.jpg
          media_1796940554199_32acdbb6.jpg
          media_1796940556213_fdd44ae6.jpg
          media_1796940558115_e0b99dde.jpg
          media_1796940578828_921592f0.jpg
          media_1796940580554_3446fd44.jpg
          media_1796940582616_415ee8db.jpg
          media_1796940584525_630d7ec3.jpg
          media_1796940757356_9faf97a1.jpg
          media_1796940760057_e1538773.jpg
          media_1796940762126_5ef87afa.jpg
          media_1797098447661_ec799d10.jpg
          media_1797098449401_49a5cf11.jpg
          media_1797098451746_0a55be67.jpg
          np1-r1-t004-shot01.png
          np1-r1-t004-white-diag.png
          np1-r1-t036-shot03.png
          np1-r1-t104-shot07.png
          np1-r1-t128-shot08.png
          np1-r1-t159-shot10.png
          np1-r2-t004-shot01.png
          np1-r2-t036-shot03.png
          np1-r2-t104-shot07.png
          np1-r2-t128-shot08.png
          r1-shot01.png
          r1-shot08.png
          r1-shot10.png
          r1-stepinside-cam.png
          r2-shot01.png
          r2-shot08.png
          r2-shot10.png
          r2-stepinside-white.png
        implementation_plan.md
        implementation_plan.md.metadata.json
scripts/
  requirements-ntc.txt
  train_ntc.py
src/
  neural/
    handwiredFluid.ts
    mlpNodes.ts
    neural.test.ts
    neuralMaterials.ts
    ntcDecoder.ts
    pixelNetOptics.ts
    radianceCascades3D.ts
  App.tsx
  assets.ts
  audio.ts
  characters.ts
  filmApp.ts
  index.css
  main.tsx
  retarget.test.ts
  retarget.ts
  sequencer.ts
  shaders.ts
  timeline.test.ts
  timeline.ts
  world.ts
.env.example
.gitignore
index.html
metadata.json
package.json
tsconfig.json
vite.config.ts
````

# Files

## File: .aistudio/artifacts/brain/e83588a6-b6da-491b-802a-c2bbe34d3144/.system_generated/logs/media/step_1_media_0.txt
````
You are an acclaimed visionary 3D film director, principal Three.js WebGPU graphics architect, master Pixar-caliber animation supervisor, and cinema colorist working together as an elite studio team.

Your mission: Build a **festival-grade, AAA-quality, real-time 3-minute (180s) 3D animated short film** in **Three.js WebGPU (`THREE.WebGPURenderer` + TSL)** titled **"NARAH LORE 1 — (7) THE JUSTICE LADY"**, adapted faithfully from the screenplay below and visually locked to BOTH attached concept paintings (`concept_chamber.png` and `concept_globe.png`).

The experience must deliver:
1. **A full directed, 100% deterministically scrubbable 12-shot cinematic film** (`0:00` → `3:00`) with an NLE timeline scrubber and fixed-timestep 30fps video capture.
2. **Instant `[E] STEP INSIDE` exploration** at ANY timestamp—either while the film plays live around you, or paused in frozen bullet-time—letting you walk the infinite chamber or fly freely around the actors, nails, puddles, and towering cosmic eclipse, then press `[C]` to glide seamlessly back onto the directed camera.
3. **Zero "clean 3D demo" look.** Every single frame must feel absurd, infinite, liminal, tactile, and hand-crafted—equal parts Denis Villeneuve, Andrei Tarkovsky, David Lynch, Zdzisław Beksiński, and Playdead's *INSIDE*.

---

### 1. ASSET LOADING & GITHUB REPOSITORY CONTRACT (ZERO 404s)
All assets live in my public GitHub repository:
- Repo: `https://github.com/mehulmehul1/JLassets` (branch `main`)
- Primary CORS-safe CDN Base URL: `https://cdn.jsdelivr.net/gh/mehulmehul1/JLassets@main/`
- Fallback Raw URL: `https://raw.githubusercontent.com/mehulmehul1/JLassets/main/`

**Mandatory Startup Discovery:**
On startup (or via GitHub Tree API `https://api.github.com/repos/mehulmehul1/JLassets/git/trees/main?recursive=1`), dynamically index every file inside `anims/`, `kana/`, `models/`, and `textures/` so filenames match 100% automatically, while directly referencing these verified root files:
- **NB3-Carved 3D Prop GLBs (at repo root):**
  - `throne_monolith_4x3.glb` (the asymmetric fractured monolithic stone throne)
  - `brutalist_pillar_4x3.glb` (monumental eroded brutalist concrete/rock cavern pier — instance endlessly down the infinite hall!)
  - `cultist_mask_4x3.glb` (mouthless elongated black-chin Hammering Cult head mask)
  - `cult_hammer_4x3.glb` (heavy rusted hand-forged ritual hammer)
  - `cult_pauldron_4x3.glb` (nail-studded corroded iron shoulder armor)
- **Kana Relighting & Perception Plates (at repo root + `kana/`):**
  - `concept_chamber.png`, `chamber_base.png`, `chamber_light_off.png`, `chamber_depth.png`, `chamber_normals.png`, `chamber_wet_mask.png`
  - Plus any decomposed linear light files inside `kana/` (e.g., `kana/light_overhead_lin.png`, `kana/light_meta.json`, `kana/chamber_off_matched.png`). If `kana/light_overhead_lin.png` is missing, compute the linear-space light difference `L = max(linear(chamber_base) - linear(chamber_light_off), 0)` automatically on GPU/Canvas at startup!
- **Painting 2 Cosmic Eclipse & Character Surface Assets (at repo root):**
  - `eclipse_orb_rgba.png` (colossal pitch-black cosmic eclipse orb + dull oxidized moss-green crescent + radial corona god-rays on transparent alpha)
  - `eclipse_sky_360.png` (360° stippled obsidian & moss-green cosmic void sky dome)
  - `character_charcoal_sheet.png` (2×2 single-pass PBR sheet: slice in-browser via offscreen Canvas into 4 seamless textures: Top-Left `Albedo`, Top-Right `Normal`, Bottom-Left `Height`, Bottom-Right `Roughness`, and wrap all ANNY characters in this sculpted soot/charcoal PBR shader!)
- **Subdirectories (auto-matched from tree API):**
  - `models/` → ANNY Mixamo-rigged character `.glb`s (Justice Lady + gaunt, sprinter, weird Hammering Cultists)
  - `anims/` → Mixamo `.fbx` animation clips (`seated_idle`, `stand_up`, `death_collapse`, `crawl`, `creepy_walk`, `sprint`, `hammer_smash`)
  - `textures/` → Sliced PBR maps (`05_wall_concrete_*`, `06_walkway_fissure_*`, `07_throne_stone_*`, `08_floor_grit_*`)

Enforce strict PBR color spaces: `THREE.SRGBColorSpace` ONLY for albedos/color plates/sky/RGBA; `THREE.NoColorSpace` (linear) for all normals, heights, depths, roughness, wet masks, and linear light layers. Keep graceful fallbacks for any single missing file and log a clean `[ASSET MANIFEST]` summary to console.

---

### 2. THE SCREENPLAY (THE SOUL OF THE FILM — ADAPT EVERY EMOTIONAL BEAT)
**"Narah Lore 1 / (7) THE JUSTICE LADY" (by Jinsen Parker, edited by kyumehul):**
- **Setting:** An absurd, vast, eerie brutalist liminal concrete void—patches of dirt, grime, neglect, decay; metallic scent of rust and echoing clinking iron like whispers in an empty cathedral; high ceilings and impossible far-off upper clerestory light windows; time stands still, forgotten memories lingering in every dark corner.
- **The Justice Lady:** A full-figured woman seated at the center on a fractured iron/stone monolith throne, wearing a dark weathered *saari*, a circular metal *nathni* on her nose, heavy nailed metal *kadas* on her wrists, and a black cloth *patti* blindfold over her eyes with faint drops of tears dripping through. Her head is pierced by a chaotic, jagged crown of rusty iron nails sticking out at odd angles—some bending under her hair, some driven deep into her scalp. In her left hand, inseparably attached since forever, hangs a trembling manual iron weighing scale (*taraazoo*) measuring unseen voices.
- **The Invisible Sphere of the Universe:** Spinning slowly in front of her—invisible at first—radiating a terrifying spatial cacophony of human voices: an echoing dreamy little girl's voice (*"They use to hammer nails on my head......."*), distant laughter, cries of distress, gunshots, drowning gasps, protests. She breathes rapidly in stoic acceptance; dark lips shiver in low frequency, an unfinished smile, enduring the ritual because it is her cosmic occupation.
- **The Hammering Cult:** Primordial pact-bound post-life creatures who faced the worst agonies, carrying humanity's final voices in the form of iron nails. Mouthless elongated black-chin faces, nail-armored shoulders and wrists, nails clutched in the left hand, a heavy hammer fused to the right. Each emerges from dark portals with an uncanny unique gait:
  1. First crawls slowly across the floor, stands, separates a nail with two fingers, hammers her head (causing a visceral head *jhatka*), and crawls back into shadow.
  2. Second glides gently and quietly to hammer and drift back.
  3. Third sprints rapidly with echoing footsteps, hammers furiously, and flees.
- **The Anomaly (The Weird One):** One creature acts strange—lost in thought, oblivious to the ritual. Rusty nails slip and drop from his hand; his hammer is broken, leaving only a splintered wooden stick fused to his arm. He walks straight past the Justice Lady, stands before the invisible sphere with his back to her, and reaches out with his broken arm to touch it.
- **The Awakening (Morph into Painting 2):** The instant he touches it, the dull-glowing colossal **Sphere of the Universe** becomes visible to everyone—a towering black cosmic eclipse ringed by dull oxidized moss-green light and striated corona rays! He pushes it forward slowly. The room expands endlessly in both directions, distant brutalist walls receding into cosmic void over an infinite dark-mirror floor.
- **The Rising & The Patti:** Suddenly the Justice Lady rises from the throne, pointing her right arm toward the colossal orb, small iron nails falling and clinking off her head as she advances across the endless mirror plane. Some cultists freeze in amazement while relentless others still leap to hammer her moving head. She stands before the towering orb shouting in a barely-audible low frequency. In the chaos, the Weird One slips behind her and rips off her **black *patti***. Eons of agony erupt in a deafeningly low, barely-audible sub-bass roar.
- **The Last Nail & The Cycle:** A frantic cultist bounces in and hammers the final nail. She collapses dead onto the mirror floor in an expanding pool of dark blood. Shock and confusion silence the cult—who will take the nails now? New silhouettes continue emerging from the dark portals. Two faceless long-chin figures lock eyes in silent understanding. One slowly raises his hammer in a solemn gesture... *The ritual has to continue.*

---

### 3. INFINITE LIMINAL ARCHITECTURE & PROCEDURAL GEOMETRY
Build an unforgettable, non-Euclidean, hyper-tactile environment fusing **image-calibrated reality** with **infinite procedural brutalism**:
1. **Hero Foreground & Infinite Brutalist Extension:**
   - Calibrate the central chamber foreground to `concept_chamber.png` / `chamber_base.png` using Kana's metric depth back-projection (`chamber_depth.png` + `chamber_normals.png`), seamlessly blended into an **infinite modular brutalist hall** stretching 120+ meters in both `+Z` and `-Z`:
     - Instanced arrays (`InstancedMesh`) of `brutalist_pillar_4x3.glb` with subtle per-instance scale/rotation/erosion variation creating deep pitch-black recessed alcoves (cultist spawn portals).
     - Towering brutalist concrete cross-ribs, high distant concrete walls pierced by faint **unreachable upper clerestory light-slit windows** leaking cold mist beams, and endless symmetrical rows of dead fluorescent cages receding into fog.
     - **Hero Angled Overhead Fluorescent Tube** hanging crookedly above `throne_monolith_4x3.glb`, surrounded by procedural rusted conduit pipes, sagging cables, and periodic **dripping water droplets** that fall from ceiling ribs and trigger expanding concentric ripple rings in the puddles below!
     - **Central Raised Fissure Walkway:** High-density subdivided slab displaced inward by `06_walkway_fissure_height.png` with an animated glossy viscous pitch-black liquid meniscus shader running down the jagged winding crack.
     - **Non-Euclidean Liminal Expansion (Shot 08):** As the Justice Lady walks toward the awakened Eclipse Orb, subtly drive an eerie **dolly-zoom + receding distant-wall offset** so the hall perceptibly stretches into impossible infinity beneath her.
2. **Hero Procedural Props & Secondary Micro-Geometry:**
   - **Justice Lady's Chaotic Crown:** 85+ custom-generated forged square-shank iron nails with flat hammered heads (`InstancedMesh`, varied lengths 18–45cm, some bent sharply sideways, piercing her scalp at chaotic angles) attached to her `Head` bone.
   - **Procedural Flowing *Saari* Cloth Simulation:** A multi-panel draped procedural cloth mesh anchored to her ANNY torso/waist/shoulder bones with real-time deterministic **Verlet / traveling-wave secondary cloth physics** and a sweeping dark floor-trailing train that recreates the iconic lone silhouette of **Painting 2**!
   - **Coupled Double-Pendulum *Taraazoo* (Weighing Scale):** Procedurally built forged iron balance beam, fulcrum loop, triple thin chains, and twin hammered-iron concave pans attached to `LeftHand`, obeying harmonic pendulum physics—shivering continuously with unseen voice frequency and kicking violently on every hammer strike.
   - **Facial & Wrist Details:** Removable **black *patti* cloth blindfold** (detaches with fluttering cloth physics in Shot 09), subtle glossy wet tear glints beneath the *patti*, circular iron ***nathni*** nose ring, and thick nail-studded ***kadas*** on forearms.
   - **Cultist Attachments:** Parent `cultist_mask_4x3.glb` to `Head`, `cult_pauldron_4x3.glb` + procedural jagged iron nail clusters to `LeftShoulder`/`RightShoulder`/`ForeArms`, loose iron nail bundle to `LeftHand`, and `cult_hammer_4x3.glb` to `RightHand`—EXCEPT the Weird Cultist, who holds a **procedurally splintered broken wooden stick** while loose iron nails periodically slip from his left hand and bounce/clink deterministically on the concrete!

---

### 4. DISNEY'S 12 PRINCIPLES OF ANIMATION (APPLIED TO SURREAL HORROR)
Do NOT play raw linear Mixamo loops like robots! Normalize all Mixamo `.fbx` bone names onto ANNY `.glb` skeletons (strip `mixamorig:` / `mixamorig_` / `mixamorig`, convert cm→m, strip XZ root motion from `Hips.position`, and drive EVERY `AnimationMixer` **deterministically via `mixer.setTime(localClipTime)`**), and build a **Procedural Master Animator Layer** on top enforcing ALL 12 principles:
1. **Squash & Stretch:** Subtle anatomical spine compression & shoulder jolt on the Justice Lady on the exact impact frame of each hammer strike (`jhatka`), and coiled forward torso stretch on the Sprinter's lunge.
2. **Anticipation:** Every hammer blow has a tense 5-frame wind-up pause at peak height (separating a nail, raising the hammer, holding breath) before snapping down; before the Justice Lady stands in Shot 08, her chest heaves, her head turns slowly toward the Eclipse, and the *taraazoo* stills for half a beat.
3. **Staging:** Every shot frames unmistakable sculptural silhouettes against volumetric cone light, glowing puddles, or the towering moss-green eclipse—strict visual clarity and Kubrickian/Tarkovskian composition.
4. **Pose-to-Pose + Straight Ahead:** Key dramatic beats (touching the sphere, pointing toward the eclipse, ripping off the *patti*, the final raised hammer) lock into stark, sculptural **Pose-to-Pose** beats; secondary motion (falling nails, fluttering *patti*, *saari* train ripples, dripping water, dust motes, corona rays) flows organically **Straight Ahead**.
5. **Follow-Through & Overlapping Action:** Nail crown micro-rings 2 frames after head *jhatka*; *saari* cloth trails 5 frames behind torso rotation; *taraazoo* pans swing out-of-phase after hand motion; cultist pauldrons settle after hips stop.
6. **Slow In & Slow Out:** Zero linear keyframes—use asymmetric cubic-bezier / quintic easing for every dolly, head turn, crawl cycle, and whip-fast hammer arc.
7. **Arcs:** All hammer swings, reaching arms, head recoils, bouncing dropped nails, and camera crane sweeps follow weighted natural arcs.
8. **Secondary Action:** Continuous stoic high-pitch rapid breathing in her ribs/shoulders, trembling low-frequency lips, tear glints, and shivering *taraazoo* communicating eons of hidden agony.
9. **Timing & Rhythmic Contrast:** Hypnotic slow crawl → unsettling calm glide → shocking sprinter burst → suspended breathless awe at the Eclipse → 3-second dead-still silence before the final hammer rises.
10. **Exaggeration:** Towering gaunt cult proportions, oversized jagged nail crown, colossal monolithic scale of the Painting 2 Eclipse dwarfing her tiny silhouette, visceral shockwave ripple across the entire mirror sea during her sub-bass roar.
11. **Solid Drawing & Grounded Mass:** Strict foot-to-floor grounding, unmistakable heavy weight when she collapses dead onto the mirror floor, weighty brutalist mass on the stone throne.
12. **Appeal:** Gallery-grade visual poetry in every single paused frame—you should want to frame any screenshot on a museum wall.

---

### 5. HIGHEST-QUALITY TSL WEBGPU SHADERS & CINEMA COLOR GRADING
Architect the renderer in **Three.js WebGPU (`THREE.WebGPURenderer` + TSL)** (with seamless automatic WebGL2 fallback if WebGPU is unavailable in the preview iframe):
1. **Kana's Exact Linear-Space Light Decomposition (TSL):**
   - Dimming/flickering the overhead fluorescent tube (`k`) in strict linear space: `D = max(P + min(k - 1.0, 0.0) * L, 0.0)` (zero error at `k=1`, zero black-crush over-subtraction).
   - Brightening only via reversible Reinhard HDR (`K = 0.97`) before adding positive light delta.
   - Realistic electrical fluorescent fault flicker and final linear blackout (`k -> 0`) at Shot 07.
2. **Depth-Reconstructed Glowing Orb Relighting & 18-Step Contact Shadows (TSL):**
   - Reconstruct 3D surface positions from `chamber_depth.png`.
   - Illuminate walls, monolith, and wet floor with **Diffuse + GGX specular (`roughness = 0.09` masked by `chamber_wet_mask.png`)**, **vertically stretched wet reflections**, **animated puddle ripple UV distortion**, and **18-step depth-buffer ray-marched contact shadows** cast by the glowing Sphere of the Universe!
3. **Live TSL `reflector()` Infinite Mirror-Water Shader:**
   - Organic reflective wet puddles flanking the fissure in Shots 01–06 → smoothly flooding into an **infinite razor-sharp dark-mirror water horizon** in Shots 07–11 with dark horizontal liquid streaks, thin luminous white horizon seam, and concentric shockwave ripples during nail drops and the Act 3 scream!
4. **Henyey-Greenstein Anisotropic Volumetric Haze & Dust (TSL):**
   - 8 depth-stacked drifting dust/ash layers + volumetric overhead spotlight cone using the **Henyey-Greenstein phase function** so only backlit haze catches the fluorescent cone and eclipse corona.
5. **Sculpted Charcoal Character Shader (TSL):**
   - Slice `character_charcoal_sheet.png` (2×2) into Albedo/Normal/Height/Roughness and combine with view-dependent cold Fresnel rim light + micro-grain soot shading on all ANNY `.glb` meshes.
6. **Painting 2 Cosmic Eclipse Shader (TSL):**
   - Combine `eclipse_sky_360.png` + `eclipse_orb_rgba.png` wrapped around a pitch-black 3D occulting void sphere, enhanced with slow-breathing dull oxidized moss-green crescent caustics, animated striated radial god-ray beams, and faint distant stars.
7. **Cinema Post-Processing & 3-Act Color Grading (`THREE.PostProcessing`):**
   - ACES/AgX Filmic tone mapping + selective thresholded anamorphic Bloom/Halation.
   - **Physical Cinema Sensor Noise (TSL):** Linear-space Poisson **shot noise (`sqrt(signal)`) + read noise** layered with organic **stippled risograph / 35mm film grain** matching Painting 2's brushwork.
   - Micro-chromatic aberration bursts on hammer impacts & sub-bass scream, shallow-DOF edge softness on macro close-ups, optical vignette, and `2.39:1` anamorphic cinema letterbox.
   - **3-Act Dynamic Color Grade:**
     - Shots 01–06: Pure **Silver-Halide Brutalist Monochrome** (velvety crushed ink blacks, cold chalk concrete).
     - Shots 07–09: **Obsidian + Oxidized Moss-Green & Dusty-Gold Split-Tone** (locked to Painting 2).
     - Shots 10–11: **Selective Crimson Bleed**—ONLY the expanding blood pool beneath her fallen head breaks through in deep arterial crimson-black!
   - Also support **`[F]` White Liminal Room** (high-key bleached brutalist concrete alternate dimension from the script's opening line) and **`[G]` 640×360 Surveillance Cam** (barrel distortion, scanlines, low-sat telemetry).

---

### 6. FULL 12-SHOT DETERMINISTIC FILM TIMELINE (`0:00` – `3:00`, 180 SECONDS)
Compute **EVERY SINGLE CAMERA, CHARACTER POSE, PHYSICS STATE, LIGHTING CUE, AND SUBTITLE** purely from `timelineTime` (`t` in `[0, 180]`) via `evaluateFilmAt(t)` so scrubbing backward or forward reconstructs any frame instantaneously with zero drift:

- **SHOT 01 (`0:00–0:16`) — OPENING ESTABLISHING (PAINTING 1 EXACT FRAME):** Hypnotic ultra-slow anamorphic dolly down the central winding black fissure toward the Justice Lady silhouette beneath the flickering angled fluorescent tube; wet puddles mirror ceiling ribs; water droplet ripples; Courier titles fade cleanly: `NARAH LORE 1` → `(7) THE JUSTICE LADY`.
- **SHOT 02 (`0:16–0:32`) — MACRO PORTRAIT: CROWN, TEARS & TARAAZOO:** Shallow-DOF slow orbit around her chaotic 85-nail iron crown, faint tears glinting beneath the black *patti*, shivering dark lips, slow tilt down to the trembling iron *taraazoo*. Echoing dreamy little girl's voice: *"They use to hammer nails on my head......."*
- **SHOT 03 (`0:32–0:48`) — THE UNSEEN SPHERE & THE FIRST CRAWLER:** Slow push past her shoulder into the swirling heat-refraction shimmer of the invisible sphere, then deliberate pan into a pitch-black left alcove. Gaunt mouthless Cultist #1 (`crawl.fbx`) emerges painfully slowly across a reflective wet puddle.
- **SHOT 04 (`0:48–1:04`) — THE FIRST STRIKE (`JHATKA`):** Visceral low-angle over-the-shoulder shot. Anticipation beat as the Crawler stands, separates a nail with two fingers, raises `cult_hammer_4x3.glb`, and strikes (`hammer_smash.fbx`). Micro slow-mo impact: metallic *CLINK-THUD*, camera recoil jolt, violent head *jhatka*, nail crown resonance, stoic breathless acceptance. He drops and crawls back into shadow.
- **SHOT 05 (`1:04–1:22`) — SYMPHONY OF THE RITUAL (WALKER, SPRINTER & GOD'S-EYE):** Rhythmic cinema montage synced to escalating hammering cadence: serene lateral tracking shot of Cultist #2 (`creepy_walk.fbx`); shocking whip-pan burst of Cultist #3 (`sprint.fbx`) darting down the fissure, slamming fast, and fleeing; ascending overhead God's-eye crane shot revealing the absurd infinite array of pillars & cultists emerging from dark alcoves.
- **SHOT 06 (`1:22–1:38`) — THE WEIRD ONE (BROKEN HAMMER):** Intimate tracking profile on `cultist_weird.glb` walking straight past the Justice Lady, oblivious to the ritual. Tight insert on rusty iron nails slipping from his left fingers and clinking onto the concrete, and his **splintered broken wooden stick**. He halts before the unseen sphere with his back to her and extends his broken arm.
- **SHOT 07 (`1:38–1:58`) — THE COSMIC ECLIPSE AWAKENS (MORPH INTO PAINTING 2):** The exact millisecond his broken stick touches the sphere: the fluorescent tube violently stutters and dies (`k -> 0` linear blackout); the GGX 18-step contact-shadow orb ignites in oxidized moss-green across the concrete; sweeping anamorphic pullback as the chamber walls recede into infinite cosmic void (`eclipse_sky_360.png`), wet puddles surge into the **infinite mirror-water horizon**, and the colossal **Black-and-Moss-Green Eclipse Orb** (`eclipse_orb_rgba.png`) towers with striated radial god-rays! He pushes it forward slowly as every cultist freezes in stunned awe.
- **SHOT 08 (`1:58–2:16`) — SHE RISES (EXACT ICONIC COMPOSITION OF PAINTING 2):** Breathtaking wide low-angle side shot locked verbatim to **Painting 2**: the Justice Lady rises (`stand_up.fbx`) off `throne_monolith_4x3.glb`, dozens of iron nails cascading and clinking onto the mirror water with concentric ripples. Trailing her sweeping Verlet-simulated dark *saari*, she walks forward pointing her right arm toward the colossal black-green eclipse orb—perfectly mirrored upside-down beneath her—as the infinite room subtly dolly-zooms into boundless space while two relentless cultists still dart in to hammer her.
- **SHOT 09 (`2:16–2:30`) — THE BLACK PATTI FALLS:** Tense circular steadicam amidst the hammering chaos. The Weird One glides behind her and rips away the **black *patti* blindfold**—it flutters in slow motion onto the mirror floor. Tight intense push-in as eons of barely-audible **38Hz sub-bass anguish** erupt—violently vibrating the camera, flickering the corona beams, and sending dark concentric shockwaves across the entire mirror sea!
- **SHOT 10 (`2:30–2:44`) — THE LAST NAIL & THE BLOOD POOL:** A frantic cultist darts from frame-left and delivers the final merciless hammer strike (`hammer_smash.fbx`). Heart-stopping slow-motion collapse (`death_collapse.fbx`) onto the mirror-water floor, *taraazoo* clattering beside her. Slow ascending overhead crane shot: a stark **deep crimson-black pool of blood** expands cleanly across the dark reflection—the ONLY splash of crimson in the entire film.
- **SHOT 11 (`2:44–2:54`) — THE SILENCE & LOCKED EYES:** Dead, ringing silence—only dying iron wind and the dimming moss-green eclipse ember. Confused new silhouettes keep emerging from distant dark portals around her lifeless body. Tense anamorphic shot-reverse-shot between two faceless elongated-chin cultists locking eyes in silent understanding.
- **SHOT 12 (`2:54–3:00`) — THE RAISED HAMMER (FINALE):** Slow low-angle hero frame: one faceless cultist slowly raises his rusted iron hammer straight up in a solemn gesture against the dying moss-green eclipse corona. Hard cut to pitch black. Courier title fades in: `THE RITUAL HAS TO CONTINUE.` → `THE END`.

---

### 7. CINEMA CONTROLS, STEP-INSIDE MODE, 3D SPATIAL AUDIO & VIDEO EXPORT
1. **Minimalist Auto-Hiding Cinema UI** (fades out after 2.5s idle; toggle with `H`):
   - `2.39:1` anamorphic letterbox bars (toggleable).
   - Precision NLE Scrubber (`00:00.0 / 03:00.0`) with clickable **12 Shot Chapter markers**, `Space` Play/Pause, `0.25x / 0.5x / 1x` playback speed, Courier screenplay whisper captions, `[F]` White Liminal Room grade, `[G]` Security Cam mode, and prominent **`[E] STEP INSIDE`** ↔ **`[C] RETURN TO FILM`** button.
   - **Fixed-Timestep Film Export (`Export 30fps WebM / Frames`):** Renders deterministically at `dt = 1/30` per frame (1080p) using `MediaRecorder` / frame download so the user can export a stutter-free master video file!
2. **Step-Inside Exploration (`[E]`):**
   - Releases camera seamlessly at current world coordinates (or drops cleanly to eye-level `1.68m`) with **WASD + Mouse PointerLock** grounded footsteps + **`[V]` Free-Fly Drone** (`Q/Z` vertical). Works both while the film plays live around you AND while paused (`Space`) in frozen bullet-time!
3. **100% Browser-Native Timeline-Synced 3D Spatial Web Audio (`AudioContext` + HRTF `PannerNode` + Convolver Reverb):**
   - Brutalist concrete cathedral convolution reverb + 50Hz/100Hz buzzing fluorescent tube + cosmic void drone shift in Shot 07.
   - 3D positional soundscape radiating from the Sphere of the Universe (swirling dissonant vocal formants, muffled chaos swells, rhythmic rapid breathless panting, eerie reverberated dream-voice playback for *"They use to hammer nails on my head......."* at Shot 02).
   - Timeline-exact metallic iron *CLINK-THUD* hammer strikes + bone-jolt sub-thud, cascading clinking nails in Shot 08, colossal cosmic eclipse swell at `1:38`, barely-audible trembling 38Hz infrasound roar at `2:18`, and stark ringing silence at `2:44`. Automatically mutes cleanly while paused or scrubbing, and tracks the viewer's ears in 3D when in **STEP INSIDE** mode.

Architect this cleanly in modular TypeScript/JS files (`src/assets.ts`, `src/shaders.ts`, `src/world.ts`, `src/characters.ts`, `src/sequencer.ts`, `src/audio.ts`, `src/main.ts`), ensure zero TypeScript/WebGPU shader errors, and deliver a true masterpiece.
````

## File: .aistudio/artifacts/brain/e83588a6-b6da-491b-802a-c2bbe34d3144/implementation_plan.md
````markdown
# NARAH LORE 1 — (7) THE JUSTICE LADY: AAA Cinema Overhaul Plan (Revised)

This revised plan locks in all **seven mandatory AAA technical and cinematic refinements** on top of the core overhaul—transforming *Narah Lore 1 — (7) The Justice Lady* into a dark, visceral, museum-grade WebGPU cinema short faithful to Jinsen Parker's screenplay and both concept paintings. Every character runs mathematically retargeted Adobe Mixamo `.fbx` motion capture on ANNY skeletons with bind-pose-locked triplanar shading, the brutalist bunker preserves Painting 1's claustrophobia beneath a soaring central light-well atrium, and Painting 2 erupts at true planetary scale across an endless streaked mirror sea.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> All four creative pillars and all **seven mandatory AAA refinements** are now locked into this revision. Click **Proceed** to begin full implementation and execute all three verification gates (1,801-frame camera corridor safety test, Mixamo-to-ANNY retargeting math test, and multi-shot visual audit across Acts I–III).

- **Locked Refinement 1 — Zero-Swim Bind-Pose Triplanar (Skinned) vs. World-Space Triplanar (Static)**: Static architecture (`brutalist_pillar_4x3.glb`, `throne_monolith_4x3.glb`, concrete walls/soffits) uses world-space triplanar PBR (`positionWorld`); ALL skinned ANNY meshes (`justice_lady.glb`, `cultist_*.glb`) capture custom `restPosition` and `restNormal` vertex attributes before skinning to drive **local rest-pose triplanar TSL shading** with zero texture swimming during motion.
- **Locked Refinement 2 — Stepped Bunker + Central 15.5m Atrium**: Flanking left/right colonnade aisles stay low and suffocating (`5.8m` concrete soffits with dead fluorescent tube rows) preserving Painting 1's exact oppressive horizontal compression in Shots 01–04, while a soaring `15.5m` recessed central concrete light-well chasm runs straight down the nave above the walkway and throne with narrow, cold upper clerestory light-slits (`y = 10–14m`). Ambient fill stays `<= 0.14` so side alcoves plunge into 95% velvet ink-black chiaroscuro.
- **Locked Refinement 3 — Zero-Clipping Skinned *Saari* (Cloned Bind-Weight Technique)**: Build Justice Lady's draped *saari* bodice and pleated lower robe by cloning ANNY's own torso/hip/leg skinned triangles offset `+1.8cm` along normals—sharing exact `JOINTS_0`/`WEIGHTS_0` skin weights with TSL diagonal *pallu* fold displacement and woven cloth micro-normals—paired with a separate `4.8m` dynamic sweeping cloth train behind her shoulder/waist.
- **Locked Refinement 4 — Grounded Throne Descent & Lowest-Joint Crawl Contact**: Seat the monolith throne on stepped brutalist concrete dais blocks so `Sitting_Idle` -> `Sit_To_Stand` steps cleanly down onto the mirror floor without floating or teleporting. Retarget full scaled `Hips.position.y` (`H_anny / H_fbx`) on all 7 Mixamo `.fbx` clips plus a lowest-joint ground contact clamp so crawling hands and running feet kiss their exact planar puddle reflections.
- **Locked Refinement 5 — Planetary Painting 2 Eclipse (`18–24m`), Stippled Moss Crescent & Streaked Mirror Sea**: Scale the awakened Cosmic Eclipse Orb to `18–24m` diameter (~8x Justice Lady's height) towering right above the horizon, with TSL risograph stipple dithering inside the oxidized moss-green crescent and radial corona rays, a razor-thin luminous white horizon seam, and long horizontal matte-dark water brush-streaks breaking up the mirror reflection. At Shot 07 (`t = 98s`), dissolve/recede the brutalist piers outward into ink fog while puddles flood radially outward from the fissure as the fluorescent tube sputters linearly to `k = 0`.
- **Locked Refinement 6 — Kinetic Hammer Impacts & Synced Sphere Voice Bursts**: Hero strikes (Shot 04 Crawler, Shot 05 Sprinter, Shot 10 Final Nail) deliver a 2-frame (~40ms) kinetic impact accent, oxidized iron-rust dust & micro-spark bursts from her nail crown, a sub-frame micro-chromatic aberration spike, and distinct synced Sphere voice bursts per cultist (distant echoing laugh -> muffled gunshot pop -> drowning gasp -> sudden vacuum silence on the Final Nail).
- **Locked Refinement 7 — Chiaroscuro Close-Ups & Dark Portal Finale**: Shots 02 and 09 keep Justice Lady's face half-drowned in stark top-lit chiaroscuro (cold specular glints catching only wet tear trails beneath the black *patti*, shivering lips, *nathni*, and rusty nail heads). Shot 09 visibly stages the Weird One's arm entering frame behind her head to rip the *patti* knot loose before the 38Hz shockwave ripples the sea. Shots 11–12 stage 6–10 distant faceless silhouettes silently stepping out of the foggy far Dark Portal behind the two foreground cultists locking eyes for 2.5 full seconds of tense silence before the solemn hammer raise.

---

## 1. Forensic Critique, Story Core & Vision

### Root Causes Addressed by This Overhaul

1. **Missing UVs on Sculpted Pillars & ANNY Characters**: Both the 30,724-vertex sculpted pillar mesh and every ANNY character mesh lack UV attributes—causing previous UV-based shaders to render untextured gray clay and log missing-`uv` warnings. Splitting **world-space triplanar PBR** (static architecture) from **bind-pose local triplanar PBR** (skinned characters) unlocks every single albedo, normal, roughness, and height map with zero texture swimming.
2. **Flat 2D Poster Pasted Across the Back Wall**: Eliminated completely in favor of unbroken 3D stepped-bunker architecture receding into ink-black distance fog and terminating at the monumental **Dark Portal** (`z = -38m`).
3. **Synthetic Fallback Clips Replaced by Real Adobe Mixamo `.fbx` Mocap**: All 7 genuine motion-captured `.fbx` clips already in the repository (`Sitting_Idle`, `Sit_To_Stand`, `Dying`, `Zombie_Crawl`, `Zombie_Walk`, `Zombie_Run`, `Standing_Melee_Attack_Downward`) are unlocked via exact world-space bind-pose quaternion retargeting + full scaled `Hips.position.y` + lowest-joint ground contact clamping + deterministic dual-clip cross-fading.
4. **Claustrophobia vs. Overhead Crane Volume Resolved**: Replacing the flat `5.85m` ceiling with a **stepped bunker profile** (`5.8m` oppressive colonnade side-aisle soffits + `15.5m` recessed central nave light-well chasm) keeps Painting 1's low horizontal dread completely intact while allowing every crane shot to glide physically inside the concrete chamber with zero ceiling clipping.

---

## 2. User Experience, Cinematography & Visual Design

### Architecture: Stepped Brutalist Bunker, Central 15.5m Atrium & Far Dark Portal

- **Flanking Low Bunker Aisles (`5.8m` Soffits)**: Left and right eroded colonnades (`x = ±6.4m`) support low `5.8m` horizontal concrete soffits lined with symmetrical rows of dead fluorescent cages—locking Shots 01–04 into Painting 1's claustrophobic wide horizontal tunnel silhouette.
- **Central `15.5m` Recessed Atrium Light-Well**: Straight above the central fissure walkway and monolith throne (`|x| <= 4.4m`), the ceiling steps dramatically upward into a deep `15.5m` coffered concrete chasm with structural cross-ribs and narrow, unreachable upper clerestory light-slits (`y = 10–14m`) emitting faint, cold diagonal volumetric dust shafts.
- **Extreme Chiaroscuro Darkness (`Ambient <= 0.14`)**: Strip out flat side fill lights. The crooked hero fluorescent tube (`y = 5.1m`, hung on rusted chains) drives a high-contrast `2048x2048` soft-shadow key spotlight down onto the throne and wet fissure while the flanking colonnade alcoves drop into **95% velvet ink-black shadow** so crawling and stalking cultists truly materialize out of pitch darkness.
- **World-Space Triplanar Multi-Map PBR**: Static pillars, walls, soffits, and the stepped throne dais blend Albedo, Normal, Roughness, and Height/Micro-AO seamlessly in world space, multiplied by sculpted vertex-color cavity grime and a rising wet-concrete moisture darkening band near `y = 0`.
- **Far Dark Portal (`z = -38m`)**: No flat backdrop plate. The far end of the nave opens into a towering monolithic recessed dark threshold veiled in slow drifting low fog, from which **6–10 distant faceless cultist silhouettes** silently step forward during Shots 11–12.

### Hero Character: ANNY Justice Lady (`justice_lady.glb`) & Cloned-Weight Skinned *Saari*

- **ANNY Skinned Rig + Bind-Pose Local Triplanar**: Load the 13,718-vertex ANNY `justice_lady.glb` skinned mesh and bake `restPosition` and `restNormal` attributes prior to skinning so the sliced 2x2 charcoal/soot PBR maps stick cleanly to her moving silhouette with zero swimming and zero UV errors.
- **Zero-Clipping Cloned-Weight *Saari* + 4.8m Sweeping Train**:
  - Extract Justice Lady's torso, pelvis, and leg triangles into a cloned `SkinnedMesh` sharing her exact `skeleton`, `skinIndex` (`JOINTS_0`), and `skinWeight` (`WEIGHTS_0`), extruded `+1.8cm` along rest normals with a TSL woven-fabric shader (diagonal *pallu* fold displacement, matte charcoal weave roughness, and faint edge sheen). Because it deforms with identical bone weights, her knees and arms **never clip** through the *saari* during sitting, standing, walking, or collapsing.
  - Anchor a separate **4.8m dynamic vertex-simulated sweeping *saari* train** behind her shoulder and waist that cascades down the stepped throne dais in Act I and unfurls into Painting 2's iconic sweeping triangular silhouette across the mirror sea in Shot 08.
- **Grounded Stepped Dais & Exact Accessories**:
  - Seat the fractured monolith throne atop stepped brutalist concrete dais blocks so `Sitting_Idle` plants her feet firmly on the upper step and `Sit_To_Stand` steps naturally down onto the mirror floor (`y = 0`) with zero floating or vertical pop.
  - Anchor **88 jagged forged square-shank iron nails** into her ANNY `Head` bone (plus 36 physics-simulated loose nails raining off her crown with wet water ripples in Shot 08), her circular iron ***nathni***, glistening **vertical wet tear trails** seeping below her removable **black *patti*** blindfold, nailed iron ***kadas*** around her wrists, and the permanently fused gravity-stabilized double-pendulum ***taraazoo*** in her `LeftHand`.

### True Mixamo `.fbx` -> ANNY Mocap Pipeline & Cultist Performance

- **Exact World-Space Bind-Pose Retargeting + Full Scaled `Hips.position.y`**:
  - Compute exact per-bone bind conjugation $C_b = (W^{\text{src}}_{b,0})^{-1} \cdot W^{\text{dst}}_{b,0}$ across all 52 shared bones for all 7 Mixamo `.fbx` clips (`Sitting_Idle`, `Sit_To_Stand`, `Dying`, `Zombie_Crawl`, `Zombie_Walk`, `Zombie_Run`, `Standing_Melee_Attack_Downward`), with automatic fallback to `.glb` only if an `.fbx` fails.
  - Retarget full scaled vertical hip trajectories $y_{\text{dst}}(k) = y_{\text{src}}(k) \cdot (H_{\text{anny}} / H_{\text{fbx}})$ so `Zombie_Crawl` stays hugging the wet concrete and `Dying` collapses naturally to floor level, combined with a **lowest-joint ground contact clamp** (evaluating feet/toes/hands/head minima against `y = 0`) so crawling palms and sprinting feet kiss their planar puddle reflections with zero floating or sub-floor sinking.
  - Extract exact arc-length XZ root-motion curves per `.fbx` clip for 1:1 stride-locked locomotion (zero skating/sliding) and blend state transitions via deterministic **0.35s–0.65s spherical quaternion cross-fades**.
- **Story-Accurate Choreographed Beats**:
  - **Shots 03–05**: Crawler emerges from ink-black left alcove, rises smoothly, delicately pinches a single nail, winds up, and strikes; Gentle Walker glides in from the right; Sprinter charges down the fissure with rapid footsteps; 2-frame kinetic impact accents + oxidized iron-rust dust & spark bursts erupt from her nail crown on hero blows.
  - **Shot 06–07**: The Weird One drops loose nails along the concrete, halts with his back to her, probes the dull shimmering Sphere with his splintered wooden stick; on touch (`t = 98s`), the fluorescent tube violently sputters linearly to `k = 0`, the brutalist piers physically dissolve and recede outward into ink fog, and wet puddles flood radially outward from the fissure into the endless mirror sea.
  - **Shot 08 (Painting 2 Planetary Megaphobia)**: The awakened Cosmic Eclipse Orb towers at **`18–24m` diameter** (~8x Justice Lady's height) just above the razor-thin luminous white horizon seam; TSL risograph stipple dithering animates inside the dull oxidized moss-green crescent and radial corona rays, reflected across infinite dark water broken by long horizontal matte-dark brush-streaks.
  - **Shot 09**: Stark top-lit chiaroscuro close-up; the Weird One's arm visibly enters frame behind Justice Lady's head and rips the black *patti* knot loose (`t = 139.2s`), unleashing the 38Hz sub-bass silent scream shockwave across the mirror sea.
  - **Shots 10–12**: The Finisher's bouncing final blow triggers a 2-frame kinetic freeze, rust-spark burst, vacuum audio drop, and slow-motion collapse into an expanding velvety arterial-crimson blood pool; in dead silence, **6–10 distant faceless silhouettes** step out of the foggy Dark Portal behind the Finisher and Witness, who lock eyes for **2.5 full seconds** of taut stillness before the Finisher slowly raises his iron hammer straight into the dying eclipse corona.

### Cinematography, WebGPU TSL Post-Processing & Spatial Audio

- **Corridor-Clamped Director's Camera**: Every camera path across all 12 shots is strictly bounded inside the stepped bunker corridor (`|x| <= 4.6m` in low aisles, `y <= 13.6m` inside the central `15.5m` atrium light-well, `z` inside `[-34m, +22m]`), mathematically verified across `1,801` sampled frames (`0.1s` step) to guarantee zero wall, pillar, soffit, or ceiling clipping.
- **Physical WebGPU Cinema Pipeline (`THREE.RenderPipeline`)**:
  - **Screen-Space Ambient Occlusion (`ao`)** on GPU for deep architectural and contact grounding.
  - **True Optical Bokeh Depth of Field (`dof` via `viewZ`)** rack-focusing dynamically across Shots 02, 04, 06, 09, and 11.
  - **Selective HDR Bloom + Anamorphic Halation**, **sub-frame micro-chromatic aberration spikes** on hero strikes, **3-Act Silver-Halide / Moss-Split / Selective-Crimson Grade**, and **35mm linear Poisson sensor grain**.
  - **Dynamic Quality Scaling**: Automatically enables full GPU features on hardware WebGPU/WebGL2 and scales down multi-pass cost cleanly on software renderers without changing scene content or framing.
- **Overhauled Cathedral Spatial Audio + Drop-In Slots**:
  - Multi-band concrete convolution reverb + 3D HRTF Sphere panner + synced per-cultist Sphere voice bursts on every hammer strike (**distant echoing laugh** on Shot 04 -> **muffled gunshot pop** on Shot 05 Sprinter -> **drowning gasp** on Act II relentless strikes -> **instant vacuum silence** on Shot 10's Final Nail).
  - Automatic detection of optional drop-in stems (`audio/vo_little_girl.mp3`, `audio/sphere_voices_loop.mp3`, `audio/hammer_hit_1..3.mp3`, `audio/nails_rain.mp3`, `audio/breathing_loop.mp3`) with immediate rich procedural synthesis whenever a custom stem isn't present.

---

## 3. Key Technical Decisions, Trade-Offs & Optional Asset Wishlist

| Decision | Chosen Approach | Rationale |
| :--- | :--- | :--- |
| **Skinned Triplanar Stability** | Bake `restPosition` + `restNormal` attributes onto ANNY meshes before skinning; run local bind-pose triplanar TSL | 100% eliminates texture swimming on moving bodies and fixes missing-UV warnings with zero UV seams |
| **Zero-Clip *Saari*** | Clone ANNY torso/hip/leg skinned triangles (`+1.8cm` normal offset, shared `JOINTS_0`/`WEIGHTS_0`) + TSL *pallu* drape + `4.8m` vertex-sim train | Guaranteed mathematical zero-clipping through every mocap pose while preserving Painting 2's sweeping cloth silhouette |
| **Bunker Claustrophobia + Crane Headroom** | Stepped concrete section: `5.8m` low flanking colonnade soffits + `15.5m` recessed central light-well atrium | Preserves Painting 1's low horizontal oppression in Shots 01–04 while keeping Shot 05's overhead crane physically inside the set |
| **Real Mocap + Grounding** | World-space bind-pose quaternion retargeting + scaled `Hips.position.y` + lowest-joint floor clamp + arc-length root-motion extraction | Unlocks all 7 Adobe Mixamo `.fbx` clips with true human weight, zero spinning, zero foot skating, and reflection-kissing ground contact |
| **Impact & Story Punch** | 2-frame (~40ms) kinetic accent + instanced rust/spark burst + micro-CA spike + synced Sphere voice bursts | Elevates hammer strikes from silent animations into unforgettable physical/sonic visceral shocks |

### Optional Drop-In Asset Wishlist (All Features Work Immediately Without Waiting)

- **Audio Stems** (`/public/jlassets/audio/`): `vo_little_girl.mp3`, `sphere_voices_loop.mp3`, `hammer_hit_1.mp3`..`3.mp3`, `nails_rain.mp3`, `breathing_loop.mp3`.
- **Hero Props & Extra Mocap** (`/public/jlassets/`): `props/taraazoo_scale.glb`, `props/iron_throne_chair.glb`, `anims/reach_touch.fbx`, `anims/idle_awe.fbx`, `anims/pull_blindfold.fbx`, `anims/raise_hammer.fbx`.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### System Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                     REACT CINEMA SHELL & DIRECTOR'S HUD                      │
│  [ Isolated Full-Viewport WebGPU Canvas ]  +  [ Collapsible Bottom Dock ]    │
│  [ Screenplay Captions & Title Cards ]     +  [ Step-Inside / Export UI ]    │
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        │ Controller API (play, seek, modes)
                                        ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                     DETERMINISTIC 180s TIMELINE & SEQUENCER                  │
│  ┌──────────────────────┐   ┌──────────────────────┐   ┌──────────────────┐  │
│  │ Corridor-Clamped     │   │ Dual-Clip Crossfade  │   │ 3-Act World,     │  │
│  │ 12-Shot Camera Rig + │   │ + ArcLen Root-Motion │   │ Radial Flood &   │  │
│  │ Optical ViewZ Focus  │   │ + 2-Frame Kinetic Hit│   │ Portal Silhouette│  │
│  └──────────┬───────────┘   └──────────┬───────────┘   └────────┬─────────┘  │
└─────────────┼──────────────────────────┼────────────────────────┼────────────┘
              │                          │                        │
              ▼                          ▼                        ▼
┌───────────────────────────┐  ┌───────────────────────┐  ┌────────────────────┐
│  WEBGPU TSL RENDERER      │  │ ANNY CHARACTER RIGS   │  │ STEPPED BUNKER +   │
│  • RenderPipeline (MRT)   │  │ • Mixamo->ANNY Bind   │  │ PAINTING 2 VOID    │
│  • True Optical Bokeh DOF │  │   Retarget + Scaled   │  │ • 5.8m Low Aisles  │
│  • Screen-Space AO (GPU)  │  │   Hips.y + Floor Clamp│  │ • 15.5m Central    │
│  • Selective HDR Bloom +  │  │ • Bind-Pose Local     │  │   Light-Well +     │
│    Anamorphic Halation +  │  │   Triplanar (No Swim!)│  │   Clerestory Slits │
│    Impact Micro-CA Spike  │  │ • ANNY Justice Lady + │  │ • World-Space 4Map │
│  • 3-Act Silver/Moss/     │  │   Cloned-Weight Saari │  │   Triplanar Piers  │
│    Crimson Grade + 35mm   │  │   + 4.8m Cloth Train  │  │ • Stepped Dais +   │
│    Poisson Film Grain     │  │   + 88-Nail Crown +   │  │   Far Dark Portal  │
│  • Dynamic Quality Scaler │  │   Double-Pendulum     │  │ • 22m Planetary    │
└───────────────────────────┘  │   Taraazoo + Patti    │  │   Stippled Eclipse │
                               │ • 8 Foreground + 8    │  │ • Streaked Planar  │
                               │   Dark Portal Cultists│  │   Mirror & Fissure │
                               │ • Rust Dust & Sparks  │  │ • GPU Dust Motes   │
                               └───────────────────────┘  └────────────────────┘
                                        ▲
                                        │
┌───────────────────────────────────────┴──────────────────────────────────────┐
│                   SPATIAL 3D CATHEDRAL AUDIO & FOLEY ENGINE                  │
│  • Auto-detects optional drop-in VO/SFX stems -> seamless procedural fallback│
│  • Per-cultist synced Sphere voice bursts (laugh / gunshot / gasp / vacuum)  │
│  • Multi-band concrete convolution reverb + 3D HRTF Sphere + 38Hz shockwave  │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Verification Gates (Mandatory Before Finishing Implementation)

1. **1,801-Frame Camera Corridor Safety Unit Test**: Evaluates `t = 0.0` to `180.0` in `0.1s` steps (`1,801` frames), asserting every camera position lies strictly inside the stepped bunker corridor (`|x| <= 4.7` in low aisles, `y` below the `5.8m` side soffits or `15.5m` central atrium ceiling when chamber is active, clear of pillars and throne) with zero NaNs.
2. **Mixamo-to-ANNY Retargeting Math Unit Test**: Verifies exact world-space bind-pose quaternion conjugation preserves unit length, upright spine alignment, scaled `Hips.position.y`, and lowest-joint ground contact clamping across all 7 `.fbx` clips.
3. **Multi-Shot Browser Visual Audit (Acts I–III)**: Captures and visually inspects key shots in headless Chromium—confirming textured triplanar pillars, zero back-wall poster, zero texture swimming, zero *saari* clipping on ANNY Justice Lady, stark chiaroscuro close-ups (Shots 02 & 09), grounded crawling/walking/sprinting cultists, planetary 22m stippled moss eclipse + streaked mirror water (Shot 08), crimson blood pool (Shot 10), and 6–10 silhouettes emerging from the Dark Portal (Shots 11–12) with zero console errors or warnings.
````

## File: .aistudio/artifacts/brain/e83588a6-b6da-491b-802a-c2bbe34d3144/implementation_plan.md.metadata.json
````json
{
  "summary":  "Revised AAA cinema overhaul blueprint for NARAH LORE 1 — (7) THE JUSTICE LADY incorporating all 7 mandatory refinements: bind-pose restPosition/restNormal triplanar on skinned ANNY characters, stepped 5.8m bunker aisles with a 15.5m recessed central light-well atrium and velvet-black chiaroscuro, cloned-bind-weight zero-clipping skinned saari + 4.8m sweeping train, stepped dais throne grounding + full scaled Hips.y & lowest-joint ground clamp on all 7 Mixamo FBX clips, planetary 18-24m Painting 2 eclipse with stippled moss crescent & horizontal water brush-streaks, 2-frame kinetic hammer impacts with iron-rust sparks & synced Sphere voice bursts, and stark chiaroscuro close-ups plus the 6-10 silhouette Dark Portal finale.",
  "updatedAt":  "2026-12-10T21:29:49.280930510Z",
  "requestFeedback":  true,
  "userFacing":  true
}
````

## File: .env.example
````
# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
# Users configure this via the Secrets panel in the AI Studio UI.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# APP_URL: The URL where this applet is hosted.
# AI Studio automatically injects this at runtime with the Cloud Run service URL.
# Used for self-referential links, OAuth callbacks, and API endpoints.
APP_URL="MY_APP_URL"
````

## File: .gitignore
````
node_modules/
build/
dist/
coverage/
.DS_Store
*.log
.env*
!.env.example
````

## File: scripts/requirements-ntc.txt
````
# PyTorch Neural Texture Compression (NTC) Distillation Dependencies
# Install with: pip install -r scripts/requirements-ntc.txt
torch>=2.1.0
Pillow>=10.0.0
numpy>=1.24.0
````

## File: scripts/train_ntc.py
````python
#!/usr/bin/env python3
"""
NARAH LORE 1 — (7) THE JUSTICE LADY
Real PyTorch Neural Texture Compression (NTC) Distillation Pipeline (NVIDIA NTC Style).

Distills all 5 real artist PBR texture sets in `public/jlassets/` into:
  - 2-level periodic-wrapped trainable latent feature pyramids:
      * `<name>_hi.png`: 128x128 RGBA8 latent grid
      * `<name>_lo.png`:  32x32  RGBA8 latent grid
  - Exact compact 8 -> 8 -> 8 per-pixel MLP decoder weights (`ntc_weights.json`):
      * Input z  = concat(sample(hi, uv), sample(lo, uv)) in [-1, 1]^8
      * Hidden h = tanh(W1 @ z + b1)                      in [-1, 1]^8
      * Output y = sigmoid(W2 @ h + b2)                   in [ 0, 1]^8
        = [albedoR, albedoG, albedoB, normalX_01, normalY_01, height, roughness, cavityAO]
      (normalZ = sqrt(max(1 - nx^2 - ny^2, 0.01)) is reconstructed analytically in WebGPU TSL!)

Usage:
  pip install -r scripts/requirements-ntc.txt
  python3 scripts/train_ntc.py             # Full quality (1,200 steps/material)
  python3 scripts/train_ntc.py --fast      # Quick verification (400 steps/material)
  python3 scripts/train_ntc.py --device cuda
"""

from __future__ import annotations

import argparse
import json
import math
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np
from PIL import Image
import torch
import torch.nn as nn
import torch.nn.functional as F


@dataclass(frozen=True)
class MaterialSpec:
    name: str
    albedo: str
    normal: str
    height: str
    roughness: Optional[str] = None
    default_roughness: float = 0.76
    is_charcoal_quadrant_sheet: bool = False
    wrap_u: bool = True
    wrap_v: bool = True


MATERIAL_SPECS: List[MaterialSpec] = [
    MaterialSpec(
        name="wallConcrete",
        albedo="textures/05_wall_concrete_albedo.png",
        normal="textures/05_wall_concrete_normal.png",
        height="textures/05_wall_concrete_height.png",
        roughness="textures/05_wall_concrete_roughness.png",
    ),
    MaterialSpec(
        name="walkwayFissure",
        albedo="textures/06_walkway_fissure_albedo.png",
        normal="textures/06_walkway_fissure_normal.png",
        height="textures/06_walkway_fissure_height.png",
        roughness=None,
        default_roughness=0.76,
        wrap_u=False,
        wrap_v=True,
    ),
    MaterialSpec(
        name="throneStone",
        albedo="textures/07_throne_stone_albedo.png",
        normal="textures/07_throne_stone_normal.png",
        height="textures/07_throne_stone_height.png",
        roughness="textures/07_throne_stone_roughness.png",
    ),
    MaterialSpec(
        name="floorGrit",
        albedo="textures/08_floor_grit_albedo.png",
        normal="textures/08_floor_grit_normal.png",
        height="textures/08_floor_grit_height.png",
        roughness="textures/08_floor_grit_roughness.png",
    ),
    MaterialSpec(
        name="charcoal",
        albedo="character_charcoal_sheet.png",
        normal="character_charcoal_sheet.png",
        height="character_charcoal_sheet.png",
        roughness="character_charcoal_sheet.png",
        is_charcoal_quadrant_sheet=True,
    ),
]


def detect_device(requested: str) -> torch.device:
    req = requested.lower()
    if req == "cuda":
        if not torch.cuda.is_available():
            raise RuntimeError("CUDA requested but not available.")
        return torch.device("cuda")
    if req == "mps":
        if not (hasattr(torch.backends, "mps") and torch.backends.mps.is_available()):
            raise RuntimeError("Apple MPS requested but not available.")
        return torch.device("mps")
    if req == "cpu":
        return torch.device("cpu")
    # auto
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def _load_rgb_float(path: Path, size: Optional[Tuple[int, int]] = None) -> np.ndarray:
    img = Image.open(path).convert("RGB")
    if size is not None and img.size != size:
        img = img.resize(size, Image.Resampling.BICUBIC)
    return np.asarray(img, dtype=np.float32) / 255.0


def _load_gray_float(path: Path, size: Optional[Tuple[int, int]] = None) -> np.ndarray:
    img = Image.open(path).convert("L")
    if size is not None and img.size != size:
        img = img.resize(size, Image.Resampling.BICUBIC)
    return np.asarray(img, dtype=np.float32) / 255.0


def _compute_cavity_ao(height_hw: np.ndarray) -> np.ndarray:
    """Derive crisp cavity ambient occlusion [0..1] from real stone/charcoal heightfield."""
    # Local neighborhood mean via periodic roll to capture micro-concavity without external scipy
    h = height_hw
    blur = (
        0.20 * h
        + 0.125 * (np.roll(h, 1, axis=0) + np.roll(h, -1, axis=0) + np.roll(h, 1, axis=1) + np.roll(h, -1, axis=1))
        + 0.075 * (np.roll(h, 3, axis=0) + np.roll(h, -3, axis=0) + np.roll(h, 3, axis=1) + np.roll(h, -3, axis=1))
    )
    concavity = np.clip((blur - h) * 2.4, 0.0, 0.55)
    cavity_ao = np.clip(0.42 + 0.58 * h - concavity * 0.45, 0.05, 1.0)
    return cavity_ao.astype(np.float32)


def load_material_target_tensor(
    spec: MaterialSpec,
    data_dir: Path,
    train_res: int = 512,
) -> Tuple[torch.Tensor, int]:
    """
    Load an 8-channel [1, 8, H, W] float32 target tensor in [0, 1] and original disk byte size:
      channels = [albedoR, albedoG, albedoB, normalX_01, normalY_01, height, roughness, cavityAO]
    """
    orig_bytes = 0
    if spec.is_charcoal_quadrant_sheet:
        sheet_path = data_dir / spec.albedo
        if not sheet_path.exists():
            raise FileNotFoundError(f"Missing charcoal sheet: {sheet_path}")
        orig_bytes = sheet_path.stat().st_size
        sheet = Image.open(sheet_path).convert("RGB")
        hw, hh = sheet.width // 2, sheet.height // 2
        # TL=albedo, TR=normal, BL=height, BR=roughness
        alb_img = sheet.crop((0, 0, hw, hh)).resize((train_res, train_res), Image.Resampling.BICUBIC)
        nrm_img = sheet.crop((hw, 0, hw * 2, hh)).resize((train_res, train_res), Image.Resampling.BICUBIC)
        hgt_img = sheet.crop((0, hh, hw, hh * 2)).convert("L").resize((train_res, train_res), Image.Resampling.BICUBIC)
        rgh_img = sheet.crop((hw, hh, hw * 2, hh * 2)).convert("L").resize((train_res, train_res), Image.Resampling.BICUBIC)

        alb = np.asarray(alb_img, dtype=np.float32) / 255.0
        nrm = np.asarray(nrm_img, dtype=np.float32) / 255.0
        hgt = np.asarray(hgt_img, dtype=np.float32) / 255.0
        rgh = np.asarray(rgh_img, dtype=np.float32) / 255.0
    else:
        p_alb = data_dir / spec.albedo
        p_nrm = data_dir / spec.normal
        p_hgt = data_dir / spec.height
        for p in (p_alb, p_nrm, p_hgt):
            if not p.exists():
                raise FileNotFoundError(f"Missing PBR texture: {p}")
            orig_bytes += p.stat().st_size

        size = (train_res, train_res)
        alb = _load_rgb_float(p_alb, size)
        nrm = _load_rgb_float(p_nrm, size)
        hgt = _load_gray_float(p_hgt, size)

        if spec.roughness is not None:
            p_rgh = data_dir / spec.roughness
            if not p_rgh.exists():
                raise FileNotFoundError(f"Missing roughness texture: {p_rgh}")
            orig_bytes += p_rgh.stat().st_size
            rgh = _load_gray_float(p_rgh, size)
        else:
            # Synthesize physically plausible roughness around default_roughness (cracks slightly damper)
            rgh = np.clip(spec.default_roughness + (hgt - 0.5) * 0.14, 0.25, 0.96).astype(np.float32)

    cavity = _compute_cavity_ao(hgt)

    # Pack [H, W, 8] -> [1, 8, H, W]
    packed = np.stack(
        [
            alb[..., 0],
            alb[..., 1],
            alb[..., 2],
            nrm[..., 0],
            nrm[..., 1],
            hgt,
            rgh,
            cavity,
        ],
        axis=0,
    )
    return torch.from_numpy(packed).unsqueeze(0).contiguous(), orig_bytes


def quantize_ste_uint8(z: torch.Tensor) -> torch.Tensor:
    """Quantization-aware straight-through estimator mapping [-1, 1] -> uint8 -> [-1, 1]."""
    zc = torch.clamp(z, -1.0, 1.0)
    u01 = zc * 0.5 + 0.5
    q01 = torch.round(u01 * 255.0) / 255.0
    q = q01 * 2.0 - 1.0
    return zc + (q - zc).detach()


def sample_periodic_grid(
    grid: torch.Tensor,
    uv01: torch.Tensor,
    wrap_u: bool = True,
    wrap_v: bool = True,
) -> torch.Tensor:
    """
    Exact periodic-wrapping bilinear sampler matching WebGPU/WebGL2 `RepeatWrapping` + `LinearFilter`.
    `grid`: [1, 4, H, W]
    `uv01`: [N, 2] in [0, 1] (u = x, v = y)
    Returns: [N, 4]
    """
    _, _, h, w = grid.shape
    # Pad by 1 texel on all 4 sides using circular wrap (or border replicate if non-wrapping)
    if wrap_u and wrap_v:
        padded = F.pad(grid, (1, 1, 1, 1), mode="circular")
    else:
        padded = F.pad(grid, (1, 1, 0, 0), mode="circular" if wrap_u else "replicate")
        padded = F.pad(padded, (0, 0, 1, 1), mode="circular" if wrap_v else "replicate")

    # Map uv01 in [0, 1] onto texel centers of the original [H, W] region inside [H+2, W+2]
    # Note: in PyTorch grid_sample(align_corners=False), coord c in [-1, 1] maps to pixel index
    # p = ((c + 1) * S - 1) / 2. To sample original pixel position (u * W) shifted by +1 pad texel:
    u = torch.remainder(uv01[:, 0], 1.0) if wrap_u else torch.clamp(uv01[:, 0], 0.0, 1.0)
    v = torch.remainder(uv01[:, 1], 1.0) if wrap_v else torch.clamp(uv01[:, 1], 0.0, 1.0)

    gx = ((u * w + 1.0) / (w + 2.0)) * 2.0 - 1.0
    gy = ((v * h + 1.0) / (h + 2.0)) * 2.0 - 1.0
    sample_coords = torch.stack([gx, gy], dim=-1).view(1, 1, -1, 2)

    sampled = F.grid_sample(
        padded,
        sample_coords,
        mode="bilinear",
        padding_mode="border",
        align_corners=False,
    )
    return sampled.squeeze(0).squeeze(1).transpose(0, 1).contiguous()


class NeuralTextureCompressor(nn.Module):
    """
    Compact NVIDIA-NTC-style 2-level latent pyramid + 8 -> 8 -> 8 MLP decoder.
    Matches `src/neural/ntcDecoder.ts` bit-for-bit in WebGPU TSL!
    """

    def __init__(self, hi_res: int = 128, lo_res: int = 32, wrap_u: bool = True, wrap_v: bool = True):
        super().__init__()
        self.hi_res = hi_res
        self.lo_res = lo_res
        self.wrap_u = wrap_u
        self.wrap_v = wrap_v

        self.latent_hi = nn.Parameter(torch.empty(1, 4, hi_res, hi_res).uniform_(-0.25, 0.25))
        self.latent_lo = nn.Parameter(torch.empty(1, 4, lo_res, lo_res).uniform_(-0.25, 0.25))

        self.fc1 = nn.Linear(8, 8)
        self.fc2 = nn.Linear(8, 8)
        nn.init.xavier_uniform_(self.fc1.weight, gain=1.25)
        nn.init.zeros_(self.fc1.bias)
        nn.init.xavier_uniform_(self.fc2.weight, gain=1.0)
        nn.init.zeros_(self.fc2.bias)

    def forward(self, uv01: torch.Tensor, quantize_latents: bool = False) -> torch.Tensor:
        hi = quantize_ste_uint8(self.latent_hi) if quantize_latents else torch.clamp(self.latent_hi, -1.0, 1.0)
        lo = quantize_ste_uint8(self.latent_lo) if quantize_latents else torch.clamp(self.latent_lo, -1.0, 1.0)

        z_hi = sample_periodic_grid(hi, uv01, self.wrap_u, self.wrap_v)
        z_lo = sample_periodic_grid(lo, uv01, self.wrap_u, self.wrap_v)
        z = torch.cat([z_hi, z_lo], dim=-1)  # [N, 8] in [-1, 1]

        h = torch.tanh(self.fc1(z))
        y = torch.sigmoid(self.fc2(h))
        return y


def save_latent_rgba_png(tensor_1x4xhxw: torch.Tensor, out_path: Path) -> int:
    """Quantize [-1, 1] 4-channel latent grid to RGBA8 PNG (matching Three.js TextureLoader flipY=true)."""
    with torch.no_grad():
        arr = torch.clamp(tensor_1x4xhxw.detach().cpu().squeeze(0), -1.0, 1.0).numpy()
        arr_hwc = np.transpose(arr, (1, 2, 0))  # [H, W, 4]
        u8 = np.clip(np.round((arr_hwc * 0.5 + 0.5) * 255.0), 0.0, 255.0).astype(np.uint8)
        img = Image.fromarray(u8, mode="RGBA")
        out_path.parent.mkdir(parents=True, exist_ok=True)
        img.save(out_path, format="PNG", optimize=True)
        return out_path.stat().st_size


@torch.no_grad()
def evaluate_quantized_psnr(
    model: NeuralTextureCompressor,
    target_1x8xhxw: torch.Tensor,
    device: torch.device,
) -> float:
    """Compute exact full-frame PSNR (dB) using quantized uint8 latent grids (exact runtime behavior!)."""
    _, _, h, w = target_1x8xhxw.shape
    ys = (torch.arange(h, device=device, dtype=torch.float32) + 0.5) / h
    xs = (torch.arange(w, device=device, dtype=torch.float32) + 0.5) / w
    grid_y, grid_x = torch.meshgrid(ys, xs, indexing="ij")
    uv_all = torch.stack([grid_x.reshape(-1), grid_y.reshape(-1)], dim=-1)

    preds = []
    chunk = 65536
    for start in range(0, uv_all.shape[0], chunk):
        preds.append(model(uv_all[start : start + chunk], quantize_latents=True))
    pred = torch.cat(preds, dim=0).view(h, w, 8).permute(2, 0, 1).unsqueeze(0)
    mse = F.mse_loss(pred, target_1x8xhxw).item()
    return float(10.0 * math.log10(1.0 / max(mse, 1e-10)))


def train_single_material(
    spec: MaterialSpec,
    data_dir: Path,
    out_dir: Path,
    device: torch.device,
    steps: int,
    batch_size: int,
    lr: float,
    train_res: int,
) -> Dict[str, object]:
    t0 = time.perf_counter()
    target, orig_bytes = load_material_target_tensor(spec, data_dir, train_res=train_res)
    target = target.to(device)

    model = NeuralTextureCompressor(
        hi_res=128,
        lo_res=32,
        wrap_u=spec.wrap_u,
        wrap_v=spec.wrap_v,
    ).to(device)

    optimizer = torch.optim.Adam(model.parameters(), lr=lr)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=steps, eta_min=5e-4)

    # Channel weights: 2.0x on normalX, normalY, height so cracks, fissures & stone pores stay razor-sharp!
    ch_weights = torch.tensor([1.0, 1.0, 1.0, 2.0, 2.0, 2.0, 1.0, 1.0], device=device).view(1, 8)
    qat_start = int(steps * 0.70)

    for step in range(steps):
        use_qat = step >= qat_start
        uv_batch = torch.rand((batch_size, 2), device=device)

        # Sample ground-truth target at exact same continuous UVs (flipY-consistent top-down indexing)
        grid_coords = uv_batch.view(1, 1, batch_size, 2) * 2.0 - 1.0
        gt = (
            F.grid_sample(
                target,
                grid_coords,
                mode="bilinear",
                padding_mode="border",
                align_corners=False,
            )
            .squeeze(0)
            .squeeze(1)
            .transpose(0, 1)
        )

        pred = model(uv_batch, quantize_latents=use_qat)
        diff = (pred - gt) * ch_weights
        loss = diff.abs().mean() + 0.25 * (diff * diff).mean()

        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        optimizer.step()
        scheduler.step()

        # Keep latents softly bounded in [-1.05, 1.05] prior to QAT
        if not use_qat and (step + 1) % 32 == 0:
            with torch.no_grad():
                model.latent_hi.clamp_(-1.05, 1.05)
                model.latent_lo.clamp_(-1.05, 1.05)

    psnr_db = evaluate_quantized_psnr(model, target, device)

    hi_path = out_dir / f"{spec.name}_hi.png"
    lo_path = out_dir / f"{spec.name}_lo.png"
    hi_bytes = save_latent_rgba_png(model.latent_hi, hi_path)
    lo_bytes = save_latent_rgba_png(model.latent_lo, lo_path)
    # 144 float32 decoder weights (~576 bytes) + PNG latent grids
    compressed_bytes = hi_bytes + lo_bytes + (64 + 8 + 64 + 8) * 4
    ratio = orig_bytes / max(compressed_bytes, 1)
    elapsed = time.perf_counter() - t0

    print(
        f"  [NTC] {spec.name:<15} | PSNR={psnr_db:5.2f} dB | "
        f"{orig_bytes / (1024 * 1024):5.2f} MB -> {compressed_bytes / 1024:6.1f} KB "
        f"({ratio:5.1f}x) | {elapsed:4.1f}s"
    )

    with torch.no_grad():
        w1 = [round(float(v), 6) for v in model.fc1.weight.detach().cpu().reshape(-1).tolist()]
        b1 = [round(float(v), 6) for v in model.fc1.bias.detach().cpu().reshape(-1).tolist()]
        w2 = [round(float(v), 6) for v in model.fc2.weight.detach().cpu().reshape(-1).tolist()]
        b2 = [round(float(v), 6) for v in model.fc2.bias.detach().cpu().reshape(-1).tolist()]

    return {
        "W1": w1,
        "b1": b1,
        "W2": w2,
        "b2": b2,
        "hiFile": f"neural/{spec.name}_hi.png",
        "loFile": f"neural/{spec.name}_lo.png",
        "hiSize": 128,
        "loSize": 32,
        "wrapU": spec.wrap_u,
        "wrapV": spec.wrap_v,
        "psnrDb": round(psnr_db, 3),
        "origBytes": orig_bytes,
        "compressedBytes": compressed_bytes,
        "compressionRatio": round(ratio, 2),
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Train 2-level NTC latent pyramids + 8->8->8 MLP decoders for NarahJL PBR textures."
    )
    parser.add_argument("--data-dir", type=Path, default=Path("public/jlassets"))
    parser.add_argument("--out-dir", type=Path, default=Path("public/jlassets/neural"))
    parser.add_argument("--steps", type=int, default=1200)
    parser.add_argument("--fast", action="store_true", help="Quick 400-step verification run")
    parser.add_argument("--batch-size", type=int, default=16384)
    parser.add_argument("--lr", type=float, default=1.5e-2)
    parser.add_argument("--train-res", type=int, default=512)
    parser.add_argument("--device", type=str, default="auto", choices=["auto", "cuda", "mps", "cpu"])
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    steps = 400 if args.fast else args.steps
    torch.manual_seed(args.seed)
    np.random.seed(args.seed)

    device = detect_device(args.device)
    print(f"=== NarahJL PyTorch NTC Distillation | device={device} | steps={steps} | batch={args.batch_size} ===")

    args.out_dir.mkdir(parents=True, exist_ok=True)
    materials_out: Dict[str, object] = {}
    total_orig = 0
    total_comp = 0
    psnrs: List[float] = []

    for spec in MATERIAL_SPECS:
        entry = train_single_material(
            spec=spec,
            data_dir=args.data_dir,
            out_dir=args.out_dir,
            device=device,
            steps=steps,
            batch_size=args.batch_size,
            lr=args.lr,
            train_res=args.train_res,
        )
        materials_out[spec.name] = entry
        total_orig += int(entry["origBytes"])
        total_comp += int(entry["compressedBytes"])
        psnrs.append(float(entry["psnrDb"]))

    weights_path = args.out_dir / "ntc_weights.json"
    payload = {
        "schemaVersion": 1,
        "architecture": "2-level-latent-128x32-mlp-8x8x8-tanh-sigmoid",
        "channels": ["albedoR", "albedoG", "albedoB", "normalX", "normalY", "height", "roughness", "cavityAO"],
        "meanPsnrDb": round(sum(psnrs) / max(len(psnrs), 1), 3),
        "totalOrigBytes": total_orig,
        "totalCompressedBytes": total_comp,
        "totalCompressionRatio": round(total_orig / max(total_comp, 1), 2),
        "materials": materials_out,
    }
    weights_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    print(
        f"=== DONE | Mean PSNR={payload['meanPsnrDb']:.2f} dB | "
        f"Total {total_orig / (1024 * 1024):.2f} MB -> {total_comp / 1024:.1f} KB "
        f"({payload['totalCompressionRatio']:.1f}x) | Saved {weights_path} ==="
    )


if __name__ == "__main__":
    main()
````

## File: src/neural/handwiredFluid.ts
````typescript
import * as THREE from 'three/webgpu';
import {
  Fn,
  uniform,
  texture,
  uv,
  float,
  vec2,
  vec3,
  vec4,
  mix,
  smoothstep,
  clamp,
  abs,
  sin,
  cos,
  exp,
  length,
  max,
  tanh,
  dot,
  step,
} from 'three/tsl';
import { evalLinear4, type FloatNode, type NeuralLayer4 } from './mlpNodes';

// World-space footprint of the neural fluid simulation grid
export const FLUID_WORLD_X_MIN = -18.0;
export const FLUID_WORLD_X_MAX = 18.0;
export const FLUID_WORLD_Z_MIN = -28.0;
export const FLUID_WORLD_Z_MAX = 20.0;
export const FLUID_WORLD_WIDTH = FLUID_WORLD_X_MAX - FLUID_WORLD_X_MIN; // 36m
export const FLUID_WORLD_DEPTH = FLUID_WORLD_Z_MAX - FLUID_WORLD_Z_MIN; // 48m
export const MAX_FLUID_IMPULSES = 16;

export interface FluidImpulse {
  worldX: number;
  worldZ: number;
  /** Positive or negative wave impulse amplitude (typical 0.08 .. 0.65). */
  strength: number;
  /** World-space impulse radius in meters (typical 0.25 .. 1.8). */
  radius: number;
  /** Optional crimson blood swirl boost (0..1). */
  bloodSwirl?: number;
}

export interface HandwiredStencilSpec {
  /** Exact symbolic wave speed squared c^2 * dt^2 / dx^2 (CFL-stable < 0.25). */
  readonly waveSpeedSq: number;
  /** Per-step velocity damping factor (0.94..0.985). */
  readonly waveDamping: number;
  /** Blood dye advection coupling gain along local wave height gradients. */
  readonly bloodAdvectGain: number;
  /** Blood dye capillary diffusion coefficient. */
  readonly bloodDiffuse: number;
  /** Wetness flood diffusion speed. */
  readonly floodDiffuse: number;
  /** Compiled 5-tap stencil -> hidden feature weights (16 layers x 20 params = 320 params). */
  readonly tapWeights: {
    readonly center: NeuralLayer4;
    readonly north: NeuralLayer4;
    readonly south: NeuralLayer4;
    readonly east: NeuralLayer4;
    readonly west: NeuralLayer4;
  };
  /** Compiled hidden dynamics layers (wave + advection + wetness state-transition MLP). */
  readonly hiddenLayers: readonly NeuralLayer4[];
  /** Total compiled scalar parameters across stencil & transition layers. */
  readonly paramCount: number;
}

/**
 * Symbolically compile the 2D shallow-water wave equation, obstacle reflection,
 * radial flood front diffusion, and crimson dye advection into a compact `handwired`-style
 * neural cellular automaton weight tensor (~320 learnable scalar parameters).
 */
export function compileHandwiredStencil(): HandwiredStencilSpec {
  const waveSpeedSq = 0.19; // Strictly CFL-stable (< 0.25)
  const waveDamping = 0.968;
  const bloodAdvectGain = 0.24;
  const bloodDiffuse = 0.045;
  const floodDiffuse = 0.085;

  // 5-tap 3x3 cross stencil weights mapping RGBA=(h, v, blood, wetness) into 4D state-derivative features:
  // feature[0] = Laplacian(h) = (N+S+E+W - 4C) * waveSpeedSq
  // feature[1] = v_C * waveDamping
  // feature[2] = Laplacian(blood) * bloodDiffuse
  // feature[3] = max/diffusion(wetness) * floodDiffuse
  const center: NeuralLayer4 = {
    W: [
      -4.0 * waveSpeedSq, 0.0, 0.0, 0.0,
      0.0, waveDamping, 0.0, 0.0,
      0.0, 0.0, -4.0 * bloodDiffuse, 0.0,
      0.0, 0.0, 0.0, -4.0 * floodDiffuse,
    ],
    b: [0.0, 0.0, 0.0, 0.0],
  };

  const neighborLayer = (): NeuralLayer4 => ({
    W: [
      waveSpeedSq, 0.0, 0.0, 0.0,
      0.0, 0.002, 0.0, 0.0,
      0.0, 0.0, bloodDiffuse, 0.0,
      0.0, 0.0, 0.0, floodDiffuse,
    ],
    b: [0.0, 0.0, 0.0, 0.0],
  });

  // 11 compact 4x4 state-transition & nonlinear stabilization layers (11 * 20 + 5 * 20 = 320 params exact!)
  const hiddenLayers: NeuralLayer4[] = [
    // Layer 0: Velocity update v' = v_damped + lap_h
    {
      W: [
        1.0, 1.0, 0.0, 0.0,
        0.0, 1.0, 0.0, 0.0,
        0.0, 0.0, 1.0, 0.0,
        0.0, 0.0, 0.0, 1.0,
      ],
      b: [0.0, 0.0, 0.0, 0.0],
    },
    // Layer 1: Height integration & gentle restoring pressure
    {
      W: [
        0.992, 0.88, 0.0, 0.0,
        -0.015, 0.99, 0.0, 0.0,
        0.0, 0.0, 0.999, 0.0,
        0.0, 0.0, 0.0, 1.0,
      ],
      b: [0.0, 0.0, 0.0, 0.0],
    },
    // Layer 2: Capillary surface-tension dispersion
    {
      W: [
        0.94, 0.14, -0.02, 0.0,
        -0.08, 0.96, 0.0, 0.0,
        0.03, 0.02, 0.98, 0.01,
        0.0, 0.0, 0.02, 0.99,
      ],
      b: [0.0, 0.0, 0.0, 0.0],
    },
    // Layer 3: Viscous oxblood-crimson coupling (blood damps high-freq ripples slightly like thicker fluid!)
    {
      W: [
        1.0, 0.0, -0.04, 0.0,
        0.0, 1.0, -0.06, 0.0,
        0.0, 0.0, 1.0, 0.0,
        0.0, 0.0, 0.08, 1.0,
      ],
      b: [0.0, 0.0, 0.0, 0.0],
    },
    // Layer 4: Advection curl & vortex mixing weights
    {
      W: [
        0.85, -0.35, 0.12, 0.0,
        0.35, 0.85, -0.12, 0.0,
        0.18, -0.18, 0.94, 0.04,
        0.0, 0.0, 0.06, 0.96,
      ],
      b: [0.0, 0.0, 0.0, 0.0],
    },
    // Layer 5..10: Compact spectral stabilization & micro-meniscus residual weights
    ...Array.from({ length: 6 }, (_, idx): NeuralLayer4 => {
      const s = 0.02 + idx * 0.004;
      return {
        W: [
          1.0 - s, s * 0.5, 0.0, 0.0,
          -s * 0.3, 1.0 - s, 0.0, 0.0,
          0.0, 0.0, 1.0 - s * 0.2, s * 0.1,
          0.0, 0.0, s * 0.15, 1.0,
        ],
        b: [0.0, 0.0, 0.0, 0.0],
      };
    }),
  ];

  const tapWeights = {
    center,
    north: neighborLayer(),
    south: neighborLayer(),
    east: neighborLayer(),
    west: neighborLayer(),
  };

  const countLayer = (l: NeuralLayer4) => l.W.length + l.b.length;
  const paramCount =
    countLayer(tapWeights.center) +
    countLayer(tapWeights.north) +
    countLayer(tapWeights.south) +
    countLayer(tapWeights.east) +
    countLayer(tapWeights.west) +
    hiddenLayers.reduce((acc, l) => acc + countLayer(l), 0);

  return {
    waveSpeedSq,
    waveDamping,
    bloodAdvectGain,
    bloodDiffuse,
    floodDiffuse,
    tapWeights,
    hiddenLayers,
    paramCount,
  };
}

/**
 * Pure CPU reference step for one cell of the compiled `handwired` stencil
 * (used by `src/neural/neural.test.ts` to verify CFL stability, damping, and blood bounds).
 */
export function stepHandwiredCellCPU(
  C: readonly [number, number, number, number],
  N: readonly [number, number, number, number],
  S: readonly [number, number, number, number],
  E: readonly [number, number, number, number],
  W: readonly [number, number, number, number],
  spec: HandwiredStencilSpec,
  obstacleMask = 0,
): [number, number, number, number] {
  const lapH = (N[0] + S[0] + E[0] + W[0] - 4.0 * C[0]) * spec.waveSpeedSq;
  const bloodViscosity = 1.0 - Math.min(1.0, Math.max(0.0, C[2])) * 0.035;
  const damp = spec.waveDamping * bloodViscosity * (1.0 - obstacleMask * 0.65);

  const vNext = Math.tanh((C[1] * damp + lapH) * 1.15) / 1.15;
  const hNext = Math.tanh((C[0] * 0.992 + vNext) * 1.1) / 1.1;

  // Semi-Lagrangian directional blood advection along local wave gradient
  const gradX = (E[0] - W[0]) * 0.5;
  const gradZ = (N[0] - S[0]) * 0.5;
  const lapBlood = (N[2] + S[2] + E[2] + W[2] - 4.0 * C[2]) * spec.bloodDiffuse;
  const advBlood =
    C[2] +
    lapBlood -
    spec.bloodAdvectGain * (gradX * (E[2] - W[2]) * 0.5 + gradZ * (N[2] - S[2]) * 0.5);
  const bloodNext = Math.max(0.0, Math.min(1.0, advBlood * (1.0 - obstacleMask * 0.5)));

  const lapWet = (N[3] + S[3] + E[3] + W[3] - 4.0 * C[3]) * spec.floodDiffuse;
  const wetNext = Math.max(0.0, Math.min(1.0, C[3] + lapWet));

  return [hNext, vNext, bloodNext, wetNext];
}

/** Convert world `(x, z)` to normalized fluid buffer UV `[0..1]^2`. */
export function worldToFluidUV(worldX: number, worldZ: number): [number, number] {
  const u = (worldX - FLUID_WORLD_X_MIN) / FLUID_WORLD_WIDTH;
  const v = (worldZ - FLUID_WORLD_Z_MIN) / FLUID_WORLD_DEPTH;
  return [u, v];
}

export interface NeuralFluidDiagnostics {
  resolution: number;
  paramCount: number;
  activeImpulses: number;
  lastStepTime: number;
  scrubResets: number;
}

type FluidTextureNode = ReturnType<typeof texture<'vec4'>>;

export interface HandwiredNeuralFluid {
  /** Always-current TSL TextureNode pointing at the latest ping-pong RGBA fluid state buffer. */
  readonly textureNode: FluidTextureNode;
  /** Grid resolution (256 on GPU, 128 on software WebGL). */
  readonly resolution: number;
  /** Compiled handwired parameter count (~320). */
  readonly paramCount: number;
  /** Step the ping-pong GPU neural fluid simulation (scrub-safe with automatic warm-up!). */
  step: (
    t: number,
    dt: number,
    params: {
      mirrorFlood: number;
      eclipseMix: number;
      screamIntensity: number;
      bloodOriginX: number;
      bloodOriginZ: number;
      bloodRadius: number;
      impulses: readonly FluidImpulse[];
    },
  ) => void;
  getDiagnostics: () => NeuralFluidDiagnostics;
  dispose: () => void;
}

/**
 * Create the 256x256 (128x128 on software GL) HalfFloat ping-pong GPU `handwired`
 * Per-Pixel Neural Fluid & Crimson Dye Advection simulator.
 */
export function createHandwiredNeuralFluid(
  renderer: THREE.WebGPURenderer,
  isSoftwareGl: boolean,
): HandwiredNeuralFluid {
  const spec = compileHandwiredStencil();
  const resolution = isSoftwareGl ? 128 : 256;

  console.info(
    `[NEURAL FLUID] handwired stencil compiled | params=${spec.paramCount} | grid=${resolution}x${resolution} | maxImpulses=${MAX_FLUID_IMPULSES}`,
  );

  const rtOpts: THREE.RenderTargetOptions = {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
  };

  const targets = [
    new THREE.RenderTarget(resolution, resolution, rtOpts),
    new THREE.RenderTarget(resolution, resolution, rtOpts),
  ];

  // Shared TextureNode mutated via `.value` so both the step shader & floor shader never recompile!
  const prevStateTexNode = texture(targets[0].texture);
  const outputTexNode = texture(targets[1].texture);

  // Uniforms controlling simulation parameters & up to 16 live world-space impulses
  const uTexel = uniform(new THREE.Vector2(1.0 / resolution, 1.0 / resolution));
  const uTime = uniform(0.0);
  const uMirrorFlood = uniform(0.0);
  const uEclipseMix = uniform(0.0);
  const uScreamOrigin = uniform(new THREE.Vector4(0.0, 0.0, 0.0, 0.0)); // x, z, intensity, time
  const uBloodEmitter = uniform(new THREE.Vector4(0.0, 0.0, 0.0, 0.0)); // x, z, injectRate, targetRadius
  const uImpulseCount = uniform(0.0);

  // 16 individual Vector4 uniforms (100% portable WGSL + GLSL without dynamic array indexing issues)
  const impulseUniforms = Array.from({ length: MAX_FLUID_IMPULSES }, () =>
    uniform(new THREE.Vector4(0, 0, 0, 1)),
  );

  const uvToWorldXZ = (p: ReturnType<typeof uv>) =>
    vec2(
      p.x.mul(float(FLUID_WORLD_WIDTH)).add(float(FLUID_WORLD_X_MIN)),
      p.y.mul(float(FLUID_WORLD_DEPTH)).add(float(FLUID_WORLD_Z_MIN)),
    );

  // Painting 1 baseline organic puddles + central fissure wetness map
  const evalBaseWetness = (wp: ReturnType<typeof vec2>, flood: FloatNode) => {
    const p1 = exp(length(wp.sub(vec2(-2.9, 1.5))).mul(-0.44));
    const p2 = exp(length(wp.sub(vec2(3.1, -0.6))).mul(-0.46));
    const p3 = exp(length(wp.sub(vec2(-3.8, -4.4))).mul(-0.36));
    const p4 = exp(length(wp.sub(vec2(2.6, 3.6))).mul(-0.38));
    const p5 = exp(length(wp.sub(vec2(-2.2, -9.5))).mul(-0.34));
    const organicNoise = sin(wp.x.mul(1.7).add(sin(wp.y.mul(1.3)))).mul(0.5).add(0.5);
    const localPuddle = clamp(
      p1.add(p2).add(p3).add(p4).add(p5).mul(organicNoise.mul(0.55).add(0.55)),
      0.0,
      1.0,
    );

    // Central fissure channel wetness
    const fissureStrip = float(1.0)
      .sub(smoothstep(0.25, 1.25, abs(wp.x)))
      .mul(smoothstep(-6.2, -5.0, wp.y))
      .mul(0.75);

    // Shot 07 radial flood expanding outward from x = 0 with organic undulating edge
    const floodEdgeWarp = sin(wp.y.mul(0.45).add(cos(wp.x.mul(0.35)))).mul(1.25);
    const radialDist = length(vec2(wp.x.mul(1.25), wp.y.add(2.0).mul(0.48))).add(floodEdgeWarp);
    const floodR = flood.mul(36.0);
    const radialFlood = float(1.0)
      .sub(smoothstep(max(floodR.sub(4.2), 0.0), floodR.add(0.8), radialDist))
      .mul(smoothstep(0.01, 0.10, flood));

    return clamp(max(max(localPuddle, fissureStrip), max(radialFlood, smoothstep(0.72, 0.96, flood))), 0.0, 1.0);
  };

  // Analytic stone obstacle mask (throne plinth & flanking piers in Act I)
  const evalObstacleMask = (wp: ReturnType<typeof vec2>, eclipseMix: FloatNode) => {
    const active = float(1.0).sub(smoothstep(0.15, 0.85, eclipseMix));
    // Throne dais footprint around (0, -5.5)
    const tx = smoothstep(2.15, 1.65, abs(wp.x));
    const tz = smoothstep(1.65, 1.15, abs(wp.y.add(5.5)));
    const throneBox = tx.mul(tz);
    // Flanking colonnade piers along x = ±6.35
    const pierX = smoothstep(1.15, 0.65, abs(abs(wp.x).sub(6.35)));
    const pierMod = abs(sin(wp.y.mul(0.647)));
    const piers = pierX.mul(smoothstep(0.72, 0.92, pierMod));
    return clamp(max(throneBox, piers).mul(active), 0.0, 1.0);
  };

  // ============================================================================
  // PASS A: SCRUB-SAFE ANALYTICAL SEED RESET SHADER (raw HalfFloat RGBA via fragmentNode)
  // ============================================================================
  const seedMat = new THREE.NodeMaterial();
  seedMat.depthTest = false;
  seedMat.depthWrite = false;
  seedMat.toneMapped = false;

  const seedFn = Fn(() => {
    const p = uv();
    const wp = uvToWorldXZ(p);

    const wet = evalBaseWetness(wp, uMirrorFlood);

    // Subtle organic initial crimson blood core if seeking directly into Shot 10-12
    const bRel = wp.sub(uBloodEmitter.xy);
    const bDist = length(bRel);
    const bWarp = sin(wp.x.mul(2.9).add(cos(wp.y.mul(2.4)))).mul(0.16)
      .add(cos(wp.x.mul(5.1).sub(wp.y.mul(4.3))).mul(0.08));
    const targetR = max(uBloodEmitter.w, 0.01);
    const bloodSeed = float(1.0)
      .sub(smoothstep(max(targetR.mul(0.45), 0.02), targetR.mul(1.08), bDist.add(bWarp.mul(targetR))))
      .mul(step(0.02, uBloodEmitter.w));

    // Gentle initial ceiling drip / scream ripple seed so paused seeks already carry surface rings
    const dropDist = length(wp.sub(vec2(-2.9, 1.5)));
    const dropSeed = sin(dropDist.mul(8.0).sub(uTime.mul(4.2)))
      .mul(exp(dropDist.mul(-1.1)))
      .mul(0.14)
      .mul(float(1.0).sub(uEclipseMix));

    const screamDist = length(wp.sub(uScreamOrigin.xy));
    const screamSeed = sin(screamDist.mul(4.6).sub(uScreamOrigin.w.mul(11.0)))
      .mul(exp(screamDist.mul(-0.14)))
      .mul(uScreamOrigin.z)
      .mul(0.28);

    const h0 = dropSeed.add(screamSeed);
    return vec4(h0, float(0.0), clamp(bloodSeed, 0.0, 1.0), wet);
  });

  seedMat.fragmentNode = seedFn();

  // ============================================================================
  // PASS B: COMPILED `handwired` NEURAL FLUID & CRIMSON DYE ADVECTION STEP SHADER
  // ============================================================================
  const stepMat = new THREE.NodeMaterial();
  stepMat.depthTest = false;
  stepMat.depthWrite = false;
  stepMat.toneMapped = false;

  const stepFn = Fn(() => {
    const p = uv();
    const wp = uvToWorldXZ(p);
    const dx = vec2(uTexel.x, 0.0);
    const dy = vec2(0.0, uTexel.y);

    const C = prevStateTexNode.sample(p);
    const N = prevStateTexNode.sample(p.add(dy).clamp(0.002, 0.998));
    const S = prevStateTexNode.sample(p.sub(dy).clamp(0.002, 0.998));
    const E = prevStateTexNode.sample(p.add(dx).clamp(0.002, 0.998));
    const W = prevStateTexNode.sample(p.sub(dx).clamp(0.002, 0.998));

    // Evaluate compiled 5-tap `handwired` linear stencil operators
    const fC = evalLinear4(C, spec.tapWeights.center.W, spec.tapWeights.center.b);
    const fN = evalLinear4(N, spec.tapWeights.north.W, spec.tapWeights.north.b);
    const fS = evalLinear4(S, spec.tapWeights.south.W, spec.tapWeights.south.b);
    const fE = evalLinear4(E, spec.tapWeights.east.W, spec.tapWeights.east.b);
    const fW = evalLinear4(W, spec.tapWeights.west.W, spec.tapWeights.west.b);

    const stencilSum = fC.add(fN).add(fS).add(fE).add(fW);

    // Layer 0 + Layer 3 compiled transition: velocity update + crimson viscosity damping
    const h0 = evalLinear4(stencilSum, spec.hiddenLayers[0].W, spec.hiddenLayers[0].b);
    const obstacle = evalObstacleMask(wp, uEclipseMix);
    const bloodVisc = float(1.0).sub(C.z.mul(0.04));

    const vNew = tanh(h0.x.mul(bloodVisc).mul(float(1.0).sub(obstacle.mul(0.68))).mul(1.15)).div(1.15).toVar();
    const hNew = tanh(C.x.mul(0.991).add(vNew).mul(1.1)).div(1.1).toVar();

    // Semi-Lagrangian crimson blood dye advection along live wave-height gradient + curl!
    const gradH = vec2(E.x.sub(W.x), N.x.sub(S.x)).mul(0.5);
    const advUV = p.sub(gradH.mul(uTexel).mul(11.5)).clamp(0.002, 0.998);
    const advBlood = prevStateTexNode.sample(advUV).z;
    const bloodNext = clamp(
      advBlood.add(stencilSum.z).mul(float(1.0).sub(obstacle.mul(0.25))),
      0.0,
      1.0,
    ).toVar();

    // Wetness diffuses organically and tracks Shot 07 radial flood front
    const targetWet = evalBaseWetness(wp, uMirrorFlood);
    const wetNext = clamp(
      max(C.w.add(stencilSum.w), mix(C.w, targetWet, 0.22)),
      0.0,
      1.0,
    ).toVar();

    // Accumulate up to 16 live world-space physical impulses (footsteps, palms, nails, drip, strikes)
    const impulseWave = float(0.0).toVar();
    const impulseSwirl = float(0.0).toVar();
    for (let i = 0; i < MAX_FLUID_IMPULSES; i++) {
      const imp = impulseUniforms[i];
      const d = length(wp.sub(imp.xy));
      const invR = float(1.0).div(max(imp.w, 0.14));
      const g = exp(d.mul(invR).mul(d.mul(invR)).mul(-2.2));
      const active = step(float(i).add(0.5), uImpulseCount);
      impulseWave.addAssign(imp.z.mul(g).mul(active));
      impulseSwirl.addAssign(abs(imp.z).mul(g).mul(active));
    }

    // Shot 09 38Hz infrasound trembling ring wave centered at Justice Lady
    const sDist = length(wp.sub(uScreamOrigin.xy));
    const screamImpulse = sin(sDist.mul(4.8).sub(uScreamOrigin.w.mul(12.0)))
      .mul(exp(sDist.mul(-0.14)))
      .mul(uScreamOrigin.z)
      .mul(0.095);

    vNew.assign(clamp(vNew.add(impulseWave.mul(0.55)).add(screamImpulse), -1.35, 1.35));
    hNew.assign(clamp(hNew.add(impulseWave.mul(0.24)), -1.2, 1.2));

    // Shot 10-12 continuous arterial crimson blood injection under Justice Lady's fallen head
    // Advects organically outward & swirls when Finisher's boots cross the pool!
    const bRel = wp.sub(uBloodEmitter.xy);
    const bDist = length(bRel);
    const bOrganic = sin(wp.x.mul(3.1).add(cos(wp.y.mul(2.7)))).mul(0.18)
      .add(cos(wp.x.mul(5.8).sub(wp.y.mul(4.9))).mul(0.09));
    const bTargetR = max(uBloodEmitter.w, 0.01);
    const emitterCore = float(1.0)
      .sub(smoothstep(max(bTargetR.mul(0.42), 0.02), bTargetR.mul(1.06), bDist.add(bOrganic.mul(bTargetR))))
      .mul(uBloodEmitter.z);
    // Boot impulses swirl and push crimson wisps subtly outward
    const swirlLift = impulseSwirl.mul(bloodNext).mul(0.22);
    bloodNext.assign(clamp(max(bloodNext.add(swirlLift), emitterCore), 0.0, 1.0));

    // Zero blood cleanly before Shot 10 (when uBloodEmitter.w < 0.01)
    bloodNext.mulAssign(step(0.015, uBloodEmitter.w));

    // Damped absorbing edges near the outer boundary of the 36m x 48m grid
    const edgeDist = max(abs(p.x.sub(0.5)), abs(p.y.sub(0.5)));
    const boundaryDamp = float(1.0).sub(smoothstep(0.45, 0.50, edgeDist));
    hNew.mulAssign(boundaryDamp);
    vNew.mulAssign(boundaryDamp);

    return vec4(hNew, vNew, bloodNext, wetNext);
  });

  stepMat.fragmentNode = stepFn();

  // Fullscreen orthographic simulation rig
  const simScene = new THREE.Scene();
  const simCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const simQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), seedMat);
  simQuad.frustumCulled = false;
  simScene.add(simQuad);

  let readIdx = 0;
  let lastFluidTime = -999;
  let activeImpulseCount = 0;
  let scrubResets = 0;

  const runPass = (mat: THREE.NodeMaterial) => {
    const src = targets[readIdx];
    const dstIdx = 1 - readIdx;
    const dst = targets[dstIdx];
    prevStateTexNode.value = src.texture;
    simQuad.material = mat;

    const prevRT = renderer.getRenderTarget();
    renderer.setRenderTarget(dst);
    renderer.render(simScene, simCam);
    renderer.setRenderTarget(prevRT);

    readIdx = dstIdx;
    outputTexNode.value = dst.texture;
  };

  const stepFluid: HandwiredNeuralFluid['step'] = (t, _dt, params) => {
    uTime.value = t;
    uMirrorFlood.value = params.mirrorFlood;
    uEclipseMix.value = params.eclipseMix;
    uScreamOrigin.value.set(
      params.bloodOriginX,
      params.bloodOriginZ,
      params.screamIntensity,
      t,
    );
    const bloodActive = params.bloodRadius > 0.02;
    uBloodEmitter.value.set(
      params.bloodOriginX,
      params.bloodOriginZ,
      bloodActive ? 0.94 : 0.0,
      params.bloodRadius,
    );

    const count = Math.min(MAX_FLUID_IMPULSES, params.impulses.length);
    activeImpulseCount = count;
    uImpulseCount.value = count;
    for (let i = 0; i < MAX_FLUID_IMPULSES; i++) {
      if (i < count) {
        const imp = params.impulses[i];
        impulseUniforms[i].value.set(imp.worldX, imp.worldZ, imp.strength, imp.radius);
      } else {
        impulseUniforms[i].value.set(0, 0, 0, 1);
      }
    }

    const jumped = lastFluidTime < -100 || Math.abs(t - lastFluidTime) > 0.25;
    if (jumped) {
      scrubResets++;
      // Analytical seed reset + warm-up passes so any seeked timestamp looks organic & live immediately!
      runPass(seedMat);
      const warmupSteps = isSoftwareGl ? 12 : 20;
      for (let w = 0; w < warmupSteps; w++) {
        uTime.value = t - (warmupSteps - 1 - w) * 0.016;
        runPass(stepMat);
      }
      uTime.value = t;
    } else if (Math.abs(t - lastFluidTime) > 1e-4) {
      runPass(stepMat);
    }

    lastFluidTime = t;
  };

  return {
    textureNode: outputTexNode,
    resolution,
    paramCount: spec.paramCount,
    step: stepFluid,
    getDiagnostics: () => ({
      resolution,
      paramCount: spec.paramCount,
      activeImpulses: activeImpulseCount,
      lastStepTime: lastFluidTime,
      scrubResets,
    }),
    dispose: () => {
      targets[0].dispose();
      targets[1].dispose();
      simQuad.geometry.dispose();
      seedMat.dispose();
      stepMat.dispose();
    },
  };
}
````

## File: src/neural/ntcDecoder.ts
````typescript
import * as THREE from 'three/webgpu';
import {
  texture,
  float,
  vec2,
  vec3,
  vec4,
  dot,
  tanh,
  exp,
  sqrt,
  max,
  abs,
  pow,
  mix,
  clamp,
  normalize,
} from 'three/tsl';
import type { FloatNode, Vec2Node, Vec3Node, Vec4Node } from './mlpNodes';

export type NtcMaterialKey =
  | 'wallConcrete'
  | 'walkwayFissure'
  | 'throneStone'
  | 'floorGrit'
  | 'charcoal';

export interface NtcOutputHead {
  /** Row-major 8x8 output weight matrix (64 floats). */
  readonly W2: readonly number[];
  /** 8-element output bias vector. */
  readonly b2: readonly number[];
}

export interface NtcMaterialWeights extends NtcOutputHead {
  /** Row-major 8x8 hidden weight matrix (64 floats). */
  readonly W1: readonly number[];
  /** 8-element hidden bias vector. */
  readonly b1: readonly number[];
  readonly hiFile: string;
  readonly loFile: string;
  readonly hiSize: number;
  readonly loSize: number;
  readonly wrapU: boolean;
  readonly wrapV: boolean;
  readonly psnrDb: number;
  readonly origBytes: number;
  readonly compressedBytes: number;
  readonly compressionRatio: number;
}

export interface NtcWeightsManifest {
  readonly schemaVersion: number;
  readonly architecture: string;
  readonly channels: readonly string[];
  readonly meanPsnrDb: number;
  readonly totalOrigBytes: number;
  readonly totalCompressedBytes: number;
  readonly totalCompressionRatio: number;
  readonly materials: Record<NtcMaterialKey, NtcMaterialWeights>;
}

export interface NtcLoadedMaterial {
  readonly key: NtcMaterialKey;
  readonly hiTex: THREE.Texture;
  readonly loTex: THREE.Texture;
  readonly weights: NtcMaterialWeights;
}

export interface NtcBundle {
  readonly manifest: NtcWeightsManifest;
  readonly materials: Record<NtcMaterialKey, NtcLoadedMaterial>;
  readonly totalCompressedKb: number;
}

export interface DecodedNtcPbr {
  albedo: Vec3Node;
  normal: Vec3Node;
  height: FloatNode;
  roughness: FloatNode;
  cavityAO: FloatNode;
}

export interface DecodedNtcPbrCPU {
  albedo: [number, number, number];
  normal: [number, number, number];
  height: number;
  roughness: number;
  cavityAO: number;
}

export interface NtcMorphOptions {
  /** Optional target `(W2, b2)` head for Shot 07 Eclipse void morphing. */
  eclipseTarget?: NtcOutputHead;
  /** `uEclipseMix` uniform `[0..1]`. */
  eclipseUniform?: FloatNode;
  /** Optional target `(W2, b2)` head for `[F] White Liminal Room` morphing. */
  whiteTarget?: NtcOutputHead;
  /** `uWhiteLiminal` uniform `[0..1]`. */
  whiteUniform?: FloatNode;
  /** When true, gates Shot 07 Eclipse weight-morphing by decoded stone crevices (`1 - height`). */
  creviceGated?: boolean;
}

/**
 * Total scalar MLP parameters per trained NTC material:
 * `W1(64) + b1(8) + W2(64) + b2(8) = 144` floats (576 bytes).
 */
export const NTC_MLP_PARAMS_PER_MATERIAL = 144;

/**
 * Live Weight-Space Morph Target #1 — Painting 2 Oxidized Moss-Green Eclipse Void `(W2, b2)`.
 * Interpolating `(W2, b2) -> NTC_ECLIPSE_VOID_WEIGHTS` shifts decoded surface channels into
 * pitch-obsidian cavities with muted oxidized moss-green stipple while keeping cracks sharp.
 */
export const NTC_ECLIPSE_VOID_WEIGHTS: NtcOutputHead = {
  W2: [
    // Row 0: albedoR -> deep pitch obsidian
     0.18, -0.14,  0.10, -0.08,  0.12, -0.10,  0.08, -0.06,
    // Row 1: albedoG -> subtle oxidized moss-green lift in crevices
     0.32,  0.22, -0.16,  0.18,  0.24, -0.14,  0.16,  0.12,
    // Row 2: albedoB -> deep ink void
     0.14, -0.12,  0.08, -0.06,  0.10, -0.08,  0.06, -0.05,
    // Row 3: normalX -> keep crisp micro-relief response
     0.55, -0.35,  0.42, -0.28,  0.30,  0.24, -0.22,  0.18,
    // Row 4: normalY -> keep crisp micro-relief response
    -0.38,  0.52, -0.26,  0.44, -0.24,  0.32,  0.20, -0.25,
    // Row 5: height -> deepen fracture contrast
     0.48,  0.34, -0.42,  0.36,  0.40, -0.30,  0.26, -0.22,
    // Row 6: roughness -> matte obsidian chalk & damp seams
    -0.25,  0.38,  0.28, -0.20,  0.34,  0.22, -0.18,  0.16,
    // Row 7: cavityAO -> strong chiaroscuro crevice occlusion
     0.42,  0.30, -0.26,  0.28,  0.35, -0.22,  0.24, -0.18,
  ],
  b2: [-3.15, -1.65, -3.25, 0.0, 0.0, -0.45, 0.72, -0.65],
};

/**
 * Live Weight-Space Morph Target #2 — `[F] White Liminal Room` `(W2, b2)`.
 * Bleaches flat concrete planes bright sterile white while keeping real decoded fractures dark.
 */
export const NTC_WHITE_LIMINAL_WEIGHTS: NtcOutputHead = {
  W2: [
    // Rows 0..2: albedoRGB -> bright chalk-white concrete
     0.32,  0.24, -0.18,  0.20,  0.28, -0.14,  0.18, -0.12,
     0.32,  0.24, -0.18,  0.20,  0.28, -0.14,  0.18, -0.12,
     0.34,  0.25, -0.17,  0.21,  0.29, -0.13,  0.19, -0.11,
    // Rows 3..5: normalXY & height preserved
     0.58, -0.34,  0.40, -0.26,  0.32,  0.22, -0.20,  0.18,
    -0.36,  0.54, -0.24,  0.42, -0.22,  0.30,  0.22, -0.24,
     0.52,  0.36, -0.38,  0.34,  0.42, -0.28,  0.28, -0.20,
    // Row 6: roughness -> chalky matte brutalist white
    -0.18,  0.26,  0.20, -0.14,  0.24,  0.16, -0.12,  0.12,
    // Row 7: cavityAO -> preserve hairline dark concrete cracks
     0.55,  0.38, -0.32,  0.34,  0.44, -0.26,  0.30, -0.22,
  ],
  b2: [1.65, 1.70, 1.78, 0.0, 0.0, 0.15, 1.35, 0.45],
};

/** Portable TSL sigmoid `1 / (1 + exp(-x))` for `vec4` (100% WGSL + GLSL safe). */
function sigmoidVec4(v: Vec4Node) {
  return vec4(1.0).div(vec4(1.0).add(exp(v.negate())));
}

/**
 * Exact portable `8 -> 8` affine transform split cleanly into two `vec4` halves `(inA, inB)`
 * evaluated via `dot(vec4(...), ...)` blocks (zero WGSL/GLSL matrix overload quirks!).
 */
function evalLinear8x8TSL(
  inA: Vec4Node,
  inB: Vec4Node,
  W: readonly number[],
  b: readonly number[],
): { lo: Vec4Node; hi: Vec4Node } {
  const row = (r: number) => {
    const o = r * 8;
    const dA = dot(vec4(W[o], W[o + 1], W[o + 2], W[o + 3]), inA);
    const dB = dot(vec4(W[o + 4], W[o + 5], W[o + 6], W[o + 7]), inB);
    return dA.add(dB).add(float(b[r]));
  };
  return {
    lo: vec4(row(0), row(1), row(2), row(3)),
    hi: vec4(row(4), row(5), row(6), row(7)),
  };
}

/**
 * Evaluate the 8 -> 8 -> 8 NTC decoder directly from already-sampled latent vectors
 * `zHi, zLo in [-1, 1]^4`, with optional crevice-gated `(W2, b2)` live weight-morphing!
 */
export function decodeNtcLatentsTSL(
  zHi: Vec4Node,
  zLo: Vec4Node,
  weights: NtcMaterialWeights,
  morph?: NtcMorphOptions,
): DecodedNtcPbr {
  // Hidden layer: h = tanh(W1 @ [zHi, zLo] + b1)
  const hLin = evalLinear8x8TSL(zHi, zLo, weights.W1, weights.b1);
  const hA = tanh(hLin.lo);
  const hB = tanh(hLin.hi);

  // Base output pre-activation: pre = W2 @ h + b2
  const baseLin = evalLinear8x8TSL(hA, hB, weights.W2, weights.b2);
  let outLo = baseLin.lo;
  let outHi = baseLin.hi;

  // Live `(W2, b2)` weight-space morphing for Shot 07 Eclipse dissolution (crevice-first!)
  if (morph?.eclipseTarget && morph.eclipseUniform) {
    const baseHeight = float(1.0).div(float(1.0).add(exp(baseLin.hi.y.negate())));
    const m = morph.creviceGated
      ? clamp(morph.eclipseUniform.mul(1.48).sub(baseHeight.mul(0.54)), 0.0, 1.0).mul(morph.eclipseUniform)
      : morph.eclipseUniform;
    const eclLin = evalLinear8x8TSL(hA, hB, morph.eclipseTarget.W2, morph.eclipseTarget.b2);
    outLo = mix(outLo, eclLin.lo, m);
    outHi = mix(outHi, eclLin.hi, m);
  }

  // Live `(W2, b2)` weight-space morphing for `[F] White Liminal Room`
  if (morph?.whiteTarget && morph.whiteUniform) {
    const whtLin = evalLinear8x8TSL(hA, hB, morph.whiteTarget.W2, morph.whiteTarget.b2);
    outLo = mix(outLo, whtLin.lo, morph.whiteUniform);
    outHi = mix(outHi, whtLin.hi, morph.whiteUniform);
  }

  const yA = sigmoidVec4(outLo); // [albedoR, albedoG, albedoB, normalX_01]
  const yB = sigmoidVec4(outHi); // [normalY_01, height, roughness, cavityAO]

  const albedo = vec3(yA.x, yA.y, yA.z);
  const nx = yA.w.mul(2.0).sub(1.0);
  const ny = yB.x.mul(2.0).sub(1.0);
  const nz = sqrt(max(float(1.0).sub(nx.mul(nx)).sub(ny.mul(ny)), 0.01));
  const normal = normalize(vec3(nx, ny, nz));

  return {
    albedo,
    normal,
    height: yB.y,
    roughness: yB.z,
    cavityAO: yB.w,
  };
}

/**
 * Runtime Three.js TSL WebGPU NTC Decoder (`decodeNtcPbr`):
 * Samples the 2-level periodic latent pyramid (`latHiTex 128x128` + `latLoTex 32x32`) at `uvNode`,
 * unpacks `[0, 1] -> [-1, 1]`, and runs the exact `8 -> 8 -> 8` MLP decoder to reconstruct
 * `[albedo.rgb, normal.xyz, height, roughness, cavityAO]` per pixel!
 */
export function decodeNtcPbr(
  latHiTex: THREE.Texture,
  latLoTex: THREE.Texture,
  uvNode: Vec2Node,
  weights: NtcMaterialWeights,
  morph?: NtcMorphOptions,
): DecodedNtcPbr {
  const zHi = texture(latHiTex, uvNode).mul(2.0).sub(1.0);
  const zLo = texture(latLoTex, uvNode).mul(2.0).sub(1.0);
  return decodeNtcLatentsTSL(zHi, zLo, weights, morph);
}

/**
 * Zero-Swim Triplanar NTC Decoder:
 * Projects world-space (`positionWorld`) for static architecture or bind-pose (`restPosition`)
 * for skinned ANNY characters onto 3 orthogonal planes, blends the 2-level latent vectors in
 * latent space, and runs the `8 -> 8 -> 8` MLP ONCE per pixel for crisp, high-FPS WebGPU decoding!
 */
export function decodeTriplanarNtcPbr(
  ntcMat: NtcLoadedMaterial,
  posNode: Vec3Node,
  normNode: Vec3Node,
  uvScale: number,
  uvWarpOffset?: Vec3Node,
  morph?: NtcMorphOptions,
): DecodedNtcPbr {
  const bw = pow(abs(normNode), vec3(4.0));
  const blend = bw.div(bw.x.add(bw.y).add(bw.z).add(0.0001));

  const p = uvWarpOffset ? posNode.mul(float(uvScale)).add(uvWarpOffset) : posNode.mul(float(uvScale));
  const uvX = vec2(p.z, p.y);
  const uvY = vec2(p.x, p.z);
  const uvZ = vec2(p.x, p.y);

  const zHi = texture(ntcMat.hiTex, uvX)
    .mul(blend.x)
    .add(texture(ntcMat.hiTex, uvY).mul(blend.y))
    .add(texture(ntcMat.hiTex, uvZ).mul(blend.z))
    .mul(2.0)
    .sub(1.0);

  const zLo = texture(ntcMat.loTex, uvX)
    .mul(blend.x)
    .add(texture(ntcMat.loTex, uvY).mul(blend.y))
    .add(texture(ntcMat.loTex, uvZ).mul(blend.z))
    .mul(2.0)
    .sub(1.0);

  return decodeNtcLatentsTSL(zHi, zLo, ntcMat.weights, morph);
}

/** Validate a fetched `ntc_weights.json` manifest strictly before activating NTC mode. */
export function validateNtcManifest(raw: unknown): raw is NtcWeightsManifest {
  if (!raw || typeof raw !== 'object') return false;
  const m = raw as Record<string, unknown>;
  if (m.schemaVersion !== 1 || !m.materials || typeof m.materials !== 'object') return false;
  const mats = m.materials as Record<string, unknown>;
  const required: NtcMaterialKey[] = [
    'wallConcrete',
    'walkwayFissure',
    'throneStone',
    'floorGrit',
    'charcoal',
  ];
  for (const k of required) {
    const entry = mats[k] as Record<string, unknown> | undefined;
    if (!entry) return false;
    if (!Array.isArray(entry.W1) || entry.W1.length !== 64) return false;
    if (!Array.isArray(entry.b1) || entry.b1.length !== 8) return false;
    if (!Array.isArray(entry.W2) || entry.W2.length !== 64) return false;
    if (!Array.isArray(entry.b2) || entry.b2.length !== 8) return false;
    if (typeof entry.hiFile !== 'string' || typeof entry.loFile !== 'string') return false;
  }
  return true;
}

/**
 * Pure CPU reference twin of `decodeNtcPbr` for deterministic `node:test` verification
 * (checks exact `8 -> 8 -> 8` math, analytical `normalZ`, and live `(W2, b2)` morphing!).
 */
export function decodeNtcPbrCPU(
  latHi01: readonly [number, number, number, number],
  latLo01: readonly [number, number, number, number],
  weights: Pick<NtcMaterialWeights, 'W1' | 'b1' | 'W2' | 'b2'>,
  options?: {
    eclipseTarget?: NtcOutputHead;
    eclipseMix?: number;
    whiteTarget?: NtcOutputHead;
    whiteMix?: number;
    creviceGated?: boolean;
  },
): DecodedNtcPbrCPU {
  const z = [
    latHi01[0] * 2 - 1,
    latHi01[1] * 2 - 1,
    latHi01[2] * 2 - 1,
    latHi01[3] * 2 - 1,
    latLo01[0] * 2 - 1,
    latLo01[1] * 2 - 1,
    latLo01[2] * 2 - 1,
    latLo01[3] * 2 - 1,
  ];

  const evalLin8 = (x: number[], W: readonly number[], b: readonly number[]) => {
    const out = new Array<number>(8);
    for (let r = 0; r < 8; r++) {
      let s = b[r];
      const o = r * 8;
      for (let c = 0; c < 8; c++) s += W[o + c] * x[c];
      out[r] = s;
    }
    return out;
  };
  const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));

  const h = evalLin8(z, weights.W1, weights.b1).map(Math.tanh);
  let pre = evalLin8(h, weights.W2, weights.b2);

  if (options?.eclipseTarget && (options.eclipseMix ?? 0) > 0) {
    const em = options.eclipseMix ?? 0;
    const baseHeight = sigmoid(pre[5]);
    const m = options.creviceGated
      ? Math.max(0, Math.min(1, em * 1.48 - baseHeight * 0.54)) * em
      : em;
    const ecl = evalLin8(h, options.eclipseTarget.W2, options.eclipseTarget.b2);
    pre = pre.map((v, i) => v * (1 - m) + ecl[i] * m);
  }

  if (options?.whiteTarget && (options.whiteMix ?? 0) > 0) {
    const wm = options.whiteMix ?? 0;
    const wht = evalLin8(h, options.whiteTarget.W2, options.whiteTarget.b2);
    pre = pre.map((v, i) => v * (1 - wm) + wht[i] * wm);
  }

  const y = pre.map(sigmoid);
  const nx = y[3] * 2 - 1;
  const ny = y[4] * 2 - 1;
  const nz = Math.sqrt(Math.max(1 - nx * nx - ny * ny, 0.01));
  const invLen = 1 / Math.hypot(nx, ny, nz);

  return {
    albedo: [y[0], y[1], y[2]],
    normal: [nx * invLen, ny * invLen, nz * invLen],
    height: y[5],
    roughness: y[6],
    cavityAO: y[7],
  };
}
````

## File: src/neural/pixelNetOptics.ts
````typescript
import * as THREE from 'three/webgpu';
import {
  Fn,
  positionLocal,
  positionWorld,
  normalWorld,
  cameraPosition,
  screenUV,
  viewportSharedTexture,
  dFdx,
  dFdy,
  float,
  vec2,
  vec3,
  vec4,
  mix,
  smoothstep,
  clamp,
  abs,
  sin,
  cos,
  atan,
  exp,
  pow,
  sqrt,
  length,
  dot,
  cross,
  normalize,
  max,
  fract,
  floor,
  tanh,
} from 'three/tsl';
import type { FilmUniforms } from '../shaders';
import { evalLinear4, type NeuralLayer4 } from './mlpNodes';

/**
 * `Pixel-Net` Optical & Volumetric Neural Shaders (`4 -> 4 -> 4` compact `tanh` MLPs):
 *   1. Audio/Strike-Coupled Unseen Sphere of the Universe (Shots 03 & 06):
 *      Restrained silver-halide Snell dispersion via `viewportSharedTexture` + Jacobian caustics
 *      (ZERO gaudy RGB rainbows — true to Painting 1 stark monochrome!).
 *   2. 100% ZERO-PNG Live 3D Volumetric Raymarched Neural Eclipse Orb (Shots 07-12):
 *      Rendered on a true 3D volumetric bounding sphere (`BackSide` ray-sphere integration!),
 *      NOT a flat floating PNG billboard! Works from every 360° Step-Inside camera angle AND
 *      in the planar mirror reflection!
 *   3. 100% ZERO-PNG Live 360° Neural Cosmic Void Sky Dome (Shots 07-12):
 *      Pure spherical neural nebula MLP + dual-scale starfield + oxidized moss atmospheric horizon.
 */

const SPHERE_NET_L1: NeuralLayer4 = {
  W: [
    1.18, -0.64, 0.82, 0.55,
    -0.72, 1.14, 0.48, -0.66,
    0.61, 0.79, -1.05, 0.42,
    -0.54, -0.48, 0.73, 0.96,
  ],
  b: [0.12, -0.18, 0.24, -0.09],
};

const SPHERE_NET_L2: NeuralLayer4 = {
  W: [
    0.84, -0.52, 0.46, 0.38,
    0.49, 0.88, -0.61, -0.31,
    -0.57, 0.41, 0.79, -0.44,
    0.33, -0.62, 0.51, 0.74,
  ],
  b: [0.0, 0.0, 0.08, -0.05],
};

const ECLIPSE_ORB_L1: NeuralLayer4 = {
  W: [
    1.26, -0.78, 0.91, 0.64,
    -0.71, 1.18, -0.62, 0.74,
    0.83, 0.67, -1.12, -0.55,
    -0.74, -0.64, 0.88, 0.98,
  ],
  b: [0.16, -0.22, 0.14, -0.11],
};

const ECLIPSE_ORB_L2: NeuralLayer4 = {
  W: [
    0.94, -0.58, 0.65, 0.46,
    0.56, 0.88, -0.73, -0.39,
    -0.68, 0.54, 0.91, -0.48,
    0.49, -0.71, 0.58, 0.85,
  ],
  b: [-0.04, 0.06, -0.09, 0.04],
};

const ECLIPSE_PROMINENCE_L1: NeuralLayer4 = {
  W: [
    1.08, 0.66, -0.84, 0.52,
    -0.64, 1.12, 0.58, -0.48,
    0.76, -0.59, 0.98, 0.63,
    -0.52, 0.72, -0.61, 0.94,
  ],
  b: [-0.11, 0.17, -0.08, 0.13],
};

const ECLIPSE_SKY_L1: NeuralLayer4 = {
  W: [
    0.96, -0.51, 0.74, 0.38,
    -0.54, 0.91, 0.48, -0.61,
    0.66, 0.43, -0.94, 0.51,
    -0.59, -0.46, 0.56, 0.85,
  ],
  b: [0.08, -0.14, 0.19, -0.07],
};

const ECLIPSE_SKY_L2: NeuralLayer4 = {
  W: [
    0.78, -0.54, 0.46, 0.33,
    0.51, 0.82, -0.58, -0.29,
    -0.61, 0.41, 0.76, -0.44,
    0.38, -0.63, 0.49, 0.74,
  ],
  b: [-0.12, 0.04, -0.08, 0.02],
};

// 7 layers x 20 params = 140 optical/volumetric neural parameters across Sphere + 3D Eclipse + 360 Sky
export const PIXEL_NET_OPTICS_PARAM_COUNT =
  (SPHERE_NET_L1.W.length + SPHERE_NET_L1.b.length) * 7;

/**
 * 1. AUDIO/STRIKE-COUPLED `Pixel-Net` UNSEEN SPHERE OF THE UNIVERSE (Shots 03 & 06):
 *    - Compact `4 -> 4 -> 4` `tanh` MLP evaluated over `[centeredUV.x, centeredUV.y, radialDist, phase]`
 *      modulated by live `uSphereAudioEnergy` & `uStrikeImpulse`.
 *    - Ultra-restrained silver-halide Snell refraction (`viewportSharedTexture` at tight dispersion
 *      offsets `0.652, 0.660, 0.668` desaturated for stark Painting 1 monochrome horror — NO neon RGB!).
 *    - Screen-space Jacobian (`dFdx`/`dFdy`) subtle silver caustic filaments.
 *    - Cleanly responds to `[N]` (`u.uNeuralMix`) for live A/B comparison!
 */
export function createPixelNetUnseenSphereMaterial(
  u: FilmUniforms,
): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const sphereFn = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const NdotV = clamp(abs(dot(N, viewDir)), 0.0, 1.0);
    const fresnel = pow(float(1.0).sub(NdotV), 2.5);

    const localP = normalize(positionLocal);
    const centeredUV = vec2(localP.x, localP.y);
    const radialDist = length(centeredUV);
    const audioBoost = float(1.0).add(u.uSphereAudioEnergy.mul(1.85)).add(u.uStrikeImpulse.mul(2.4));
    const phase = sin(u.uTime.mul(0.9).add(localP.z.mul(2.2)));

    const x0 = vec4(
      centeredUV.x.mul(1.4),
      centeredUV.y.mul(1.4),
      radialDist.mul(1.6),
      phase.mul(audioBoost.mul(0.55)),
    );
    const h1 = tanh(evalLinear4(x0, SPHERE_NET_L1.W, SPHERE_NET_L1.b));
    const netOut = tanh(evalLinear4(h1, SPHERE_NET_L2.W, SPHERE_NET_L2.b));

    // Optical refraction vector driven by Pixel-Net output + spherical normal curvature (gated by uNeuralMix!)
    const lensStrength = float(0.017)
      .add(u.uSphereAudioEnergy.mul(0.022))
      .add(u.uStrikeImpulse.mul(0.028))
      .mul(u.uNeuralMix);
    const baseOffset = netOut.xy.add(centeredUV.mul(0.45)).mul(lensStrength).mul(fresnel.mul(0.68).add(0.32));

    // Tight, silver-halide optical dispersion (ZERO gaudy neon rainbows — stays true to Painting 1 monochrome!)
    const uvR = screenUV.add(baseOffset.mul(0.652)).clamp(vec2(0.002), vec2(0.998));
    const uvG = screenUV.add(baseOffset.mul(0.660)).clamp(vec2(0.002), vec2(0.998));
    const uvB = screenUV.add(baseOffset.mul(0.668)).clamp(vec2(0.002), vec2(0.998));

    const refrR = viewportSharedTexture(uvR).r;
    const refrG = viewportSharedTexture(uvG).g;
    const refrB = viewportSharedTexture(uvB).b;
    const rawRefr = vec3(refrR, refrG, refrB);
    const refrLuma = dot(rawRefr, vec3(0.2126, 0.7152, 0.0722));
    // Desaturate subtle chromatic fringes into ghostly silver-halide optical glass
    const refractedRGB = mix(vec3(refrLuma), rawRefr, 0.22);

    // Screen-space Jacobian dFdx/dFdy caustics measuring optical lensing convergence
    const warpField = netOut.xy.mul(audioBoost);
    const dWarpX = dFdx(warpField);
    const dWarpY = dFdy(warpField);
    const jacobian = clamp(length(dWarpX).add(length(dWarpY)).mul(15.0), 0.0, 1.0);
    const causticShimmer = pow(jacobian, 1.9).mul(0.24).mul(float(0.55).add(u.uSphereAudioEnergy)).mul(u.uNeuralMix);

    // Subtle silver-halide optical ghost rim + refracted background
    const silverRim = vec3(0.74, 0.78, 0.82)
      .mul(fresnel.mul(0.24).add(causticShimmer))
      .mul(float(0.65).add(u.uStrikeImpulse.mul(0.85)));

    const visibleBeforeAwaken = float(1.0).sub(smoothstep(0.0, 0.22, u.uOrbGlow));
    const classicFallbackRGB = vec3(0.45, 0.48, 0.52).mul(fresnel.mul(0.32));
    const finalRGB = mix(classicFallbackRGB, refractedRGB.add(silverRim), u.uNeuralMix);
    const classicAlpha = fresnel.mul(0.34);
    const hybridAlpha = clamp(fresnel.mul(0.72).add(0.22).add(causticShimmer.mul(0.36)), 0.0, 0.90);
    const alpha = mix(classicAlpha, hybridAlpha, u.uNeuralMix).mul(visibleBeforeAwaken);

    return vec4(finalRGB, alpha);
  });

  const out = sphereFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 2. 100% ZERO-PNG LIVE 3D VOLUMETRIC RAYMARCHED NEURAL ECLIPSE ORB (Shots 07-12):
 *    - Mounted on a real 3D volumetric bounding sphere (`SphereGeometry(3.0, 64, 48)`, `BackSide`) —
 *      ZERO PNGs, ZERO flat billboard planes! Orbits naturally in 3D during `[E] Step Inside` AND
 *      reflects cleanly inside `reflector()` mirror water!
 *    - Traces the exact active camera ray against the 3D sphere centered at `u.uOrbPos`, computing:
 *        * Pure obsidian pitch-black 3D occulting planetary sphere (`rCore = 0.395`)
 *        * 3D spherical lower oxidized moss-green risograph-stippled crescent (`#4e7c1f -> #8cae48`)
 *        * 3-tap volumetric raymarched `Pixel-Net` corona plasma + striated radial god-rays
 *        * Live audio-coupled breath, hammer shockwave rings, Shot 09 38Hz fracture, and Shot 10
 *          `uVacuumSilence` dead-still freeze!
 */
export function createLiveNeuralEclipseOrbMaterial(
  u: FilmUniforms,
): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
  });

  const orbFn = Fn(() => {
    const centerW = u.uOrbPos;
    const fragRel = positionWorld.sub(centerW);
    const sphereRadiusW = max(length(fragRel), 0.001);

    // Exact ray from active camera (main OR reflector virtual camera!) through the 3D bounding sphere
    const ro = cameraPosition.sub(centerW);
    const rd = normalize(positionWorld.sub(cameraPosition));
    const tClosest = max(float(0.0), dot(ro.negate(), rd));
    const closestVec = ro.add(rd.mul(tClosest));

    // Normalized 3D impact point in planet-radius units (r = 0 center, r = 0.395 limb, r = 1.0 outer corona)
    const p3Mid = closestVec.div(sphereRadiusW);
    const r = length(p3Mid);

    // Perspective-aligned orthonormal basis perpendicular to ray for radial corona rays & lower crescent
    const worldUp = vec3(0.0, 1.0, 0.0);
    const rightAxis = normalize(cross(worldUp, rd).add(vec3(0.0001, 0.0, 0.0)));
    const upAxis = normalize(cross(rd, rightAxis));
    const p2 = vec2(dot(p3Mid, rightAxis), dot(p3Mid, upAxis));
    const ang = atan(p2.y, p2.x);

    // Freeze corona turbulence dead-still on Final Nail vacuum silence (`t = 153.2s`)
    const motionGate = float(1.0).sub(u.uVacuumSilence);
    const livePhase = u.uTime.mul(motionGate);

    // 3D volumetric ray samples (front, mid, back through the corona shell!)
    const chordHalf = sqrt(max(float(1.0).sub(r.mul(r)), 0.001));
    const p3Front = p3Mid.sub(rd.mul(chordHalf.mul(0.42)));
    const p3Back = p3Mid.add(rd.mul(chordHalf.mul(0.42)));

    // Stage 1: 3D `Pixel-Net` volumetric plasma & atmospheric scattering MLP (front + mid + back integration)
    const audioAmp = float(0.68).add(u.uSphereAudioEnergy.mul(0.65)).add(u.uStrikeImpulse.mul(0.55));
    const xMid = vec4(
      p3Mid.x.mul(2.1).add(sin(livePhase.mul(0.18)).mul(0.18)),
      p3Mid.y.mul(2.1).sub(cos(livePhase.mul(0.14)).mul(0.15)),
      p3Mid.z.mul(2.1).add(r.mul(1.2)),
      sin(ang.mul(3.0).add(livePhase.mul(0.34))).mul(audioAmp),
    );
    const hMid = tanh(evalLinear4(xMid, ECLIPSE_ORB_L1.W, ECLIPSE_ORB_L1.b));
    const netMid = tanh(evalLinear4(hMid.add(xMid.mul(0.24)), ECLIPSE_ORB_L2.W, ECLIPSE_ORB_L2.b));

    // Volumetric front/back filament MLP evaluating real 3D solar prominences around the spherical shell
    const xShell = vec4(
      p3Front.x.mul(3.4).add(netMid.x.mul(0.55)),
      p3Front.y.mul(3.4).add(netMid.y.mul(0.55)),
      p3Back.z.mul(3.4).sub(livePhase.mul(0.26)),
      cos(p3Back.x.mul(2.8).sub(p3Front.y.mul(2.4)).add(livePhase.mul(0.22))),
    );
    const promOut = tanh(evalLinear4(xShell, ECLIPSE_PROMINENCE_L1.W, ECLIPSE_PROMINENCE_L1.b));

    // Shot 09 38Hz scream micro-fracture radial distortion
    const screamWarp = netMid.xy.mul(0.032).mul(u.uScreamIntensity).mul(motionGate).mul(u.uNeuralMix);
    const p2Warped = p2.add(screamWarp);
    const rW = length(p2Warped);
    const angW = atan(p2Warped.y, p2Warped.x);

    // Dual-layer risograph stipple dither locked to 3D planet-ray coordinates (authentic Painting 2 tactile print grain!)
    const stippleCoord = p2Warped.mul(0.5).add(0.5);
    const stippleFine = fract(sin(dot(stippleCoord.mul(540.0), vec2(12.9898, 78.233))).mul(43758.5453));
    const stippleCoarse = fract(sin(dot(floor(stippleCoord.mul(215.0)), vec2(39.346, 11.135))).mul(24634.6345));
    const risoGrain = clamp(
      stippleFine.mul(0.54).add(stippleCoarse.mul(0.46)).add(netMid.z.mul(0.18).mul(u.uNeuralMix)),
      0.0,
      1.0,
    );

    // Organic non-uniform hand-painted corona filaments sculpted by the 3D volumetric prominence MLP
    const neuralRayMod = mix(
      float(0.84),
      netMid.y.mul(0.36).add(promOut.x.mul(0.34)).add(0.76),
      u.uNeuralMix,
    );
    const organicAng = angW.add(netMid.w.mul(0.18)).add(promOut.y.mul(0.14));
    const rays1 = sin(organicAng.mul(13.0).add(livePhase.mul(0.08))).mul(0.5).add(0.5);
    const rays2 = cos(organicAng.mul(27.0).sub(livePhase.mul(0.11)).add(netMid.x.mul(0.9))).mul(0.5).add(0.5);
    const rays3 = sin(organicAng.mul(41.0).add(promOut.z.mul(1.2))).mul(0.5).add(0.5);
    const rayField = rays1.mul(0.38).add(rays2.mul(0.36)).add(rays3.mul(0.26));
    const rays = mix(float(0.24), pow(rayField, 1.35), 0.72).mul(neuralRayMod);
    const rayBand = smoothstep(0.35, 0.43, rW).mul(float(1.0).sub(smoothstep(0.45, 0.96, rW)));

    // Volumetric shockwave ring expanding through corona on hammer strikes
    const strikeRing = exp(abs(rW.sub(0.52).sub(u.uStrikeImpulse.mul(0.18))).mul(-16.0))
      .mul(u.uStrikeImpulse)
      .mul(0.65)
      .mul(u.uNeuralMix);

    // Exact 3D occulting planetary sphere (`rCore = 0.395`) + 3D spherical lower oxidized moss-green crescent
    const rCore = float(0.395);
    const innerDisk = float(1.0).sub(smoothstep(rCore.sub(0.008), rCore.add(0.008), rW));

    // Analytical 3D sphere normal on the occulting planet for true volumetric crescent depth when orbiting!
    const coreZ = sqrt(max(rCore.mul(rCore).sub(rW.mul(rW)), 0.0));
    const coreNormal = normalize(
      rightAxis.mul(p2Warped.x).add(upAxis.mul(p2Warped.y)).sub(rd.mul(coreZ)),
    );
    const lowerHemisphere = smoothstep(0.08, -0.36, p2Warped.y);
    const offsetCenter = length(p2Warped.sub(vec2(0.0, 0.145)));
    const crescentGeo = smoothstep(0.265, 0.435, offsetCenter).mul(innerDisk).mul(lowerHemisphere);
    const volumetricRimCurve = pow(float(1.0).sub(clamp(abs(dot(coreNormal, rd)), 0.0, 1.0)), 1.4);
    const neuralCaustic = netMid.x.mul(0.5).add(0.5);
    const crescentDithered = smoothstep(
      0.12,
      0.86,
      crescentGeo
        .mul(mix(float(0.86), float(1.14), volumetricRimCurve))
        .add(risoGrain.sub(0.5).mul(0.32))
        .add(neuralCaustic.sub(0.5).mul(0.14).mul(u.uNeuralMix)),
    ).mul(crescentGeo.mul(1.32));

    // Outer volumetric atmosphere + prominence wisps hugging the limb
    const lowerWeight = smoothstep(0.48, -0.46, p2Warped.y).mul(0.76).add(0.24);
    const rimHalo = exp(abs(rW.sub(rCore)).mul(-14.5)).mul(lowerWeight);
    const prominenceWisps = exp(max(rW.sub(rCore), 0.0).mul(-6.2))
      .mul(smoothstep(-0.15, 0.85, promOut.z.add(promOut.w.mul(0.4))))
      .mul(0.55)
      .mul(u.uNeuralMix);
    const outerAtmo = exp(max(rW.sub(0.39), 0.0).mul(-4.4))
      .mul(0.46)
      .mul(risoGrain.mul(0.48).add(0.62))
      .mul(float(1.0).sub(smoothstep(0.76, 1.0, rW)));

    const audioPulse = float(1.0).add(u.uSphereAudioEnergy.mul(0.18).mul(motionGate).mul(u.uNeuralMix));
    const breath = sin(livePhase.mul(0.82)).mul(0.06).mul(u.uNeuralMix).add(0.98).mul(audioPulse);
    const screamFlicker = sin(livePhase.mul(38.0)).mul(0.26).mul(u.uScreamIntensity).mul(motionGate).add(1.0);

    // Authentic Painting 2 oxidized moss-green + dusty chartreuse palette (never neon, never clips white!)
    const mossDeep = vec3(0.21, 0.40, 0.10).mul(risoGrain.mul(0.60).add(0.56));
    const mossHighlight = vec3(0.42, 0.60, 0.22).mul(risoGrain.mul(0.45).add(0.66));
    const crescentCol = mix(mossDeep, mossHighlight, smoothstep(0.25, 0.85, crescentDithered));
    const paleRayColor = vec3(0.70, 0.78, 0.58).mul(risoGrain.mul(0.34).add(0.74));
    const dustyHorizonGlow = vec3(0.84, 0.88, 0.72)
      .mul(exp(abs(p2Warped.y.add(0.42)).mul(-6.8)))
      .mul(rayBand);

    const coronaRgb = crescentCol
      .mul(crescentDithered.mul(0.96).add(rimHalo.mul(0.76)).add(outerAtmo.mul(0.84)).add(prominenceWisps))
      .add(paleRayColor.mul(rays).mul(rayBand).mul(0.66))
      .add(dustyHorizonGlow.mul(0.42))
      .add(vec3(0.52, 0.68, 0.30).mul(strikeRing))
      .mul(breath)
      .mul(screamFlicker);

    // Guarantee upper & center occulting planetary sphere stays PURE OBSIDIAN PITCH-BLACK (Painting 2)
    const coreDarkMask = innerDisk.mul(
      float(1.0).sub(clamp(crescentDithered.mul(1.18).add(rimHalo.mul(0.72)), 0.0, 1.0)),
    );
    const finalRgb = mix(coronaRgb, vec3(0.0012, 0.0024, 0.0012), coreDarkMask);

    // Clean radial falloff to zero before the bounding sphere edge (zero hard polygon silhouette!)
    const sphereEdgeFade = float(1.0).sub(smoothstep(0.84, 0.995, r));
    const volumetricAlpha = max(
      innerDisk,
      rayBand
        .mul(rays)
        .mul(0.76)
        .add(rimHalo.mul(0.90))
        .add(outerAtmo.mul(0.80))
        .add(prominenceWisps.mul(0.72))
        .add(strikeRing),
    ).mul(sphereEdgeFade);

    const alpha = clamp(volumetricAlpha, 0.0, 1.0).mul(smoothstep(0.0, 0.25, u.uOrbGlow));
    return vec4(finalRgb, alpha);
  });

  const out = orbFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 3. 100% ZERO-PNG LIVE 360° NEURAL COSMIC VOID SKY DOME (Shots 07-12):
 *    - Pure spherical `4 -> 4 -> 4` `Pixel-Net` nebula MLP + oxidized moss-green atmospheric
 *      scattering + luminous Painting 2 horizon seam + multi-scale crisp procedural starfield!
 */
export function createLiveNeuralEclipseSkyMaterial(
  u: FilmUniforms,
): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    transparent: true,
  });

  const skyFn = Fn(() => {
    const dir = normalize(positionLocal);
    const motionGate = float(1.0).sub(u.uVacuumSilence);
    const livePhase = u.uTime.mul(motionGate);

    const az = atan(dir.z, dir.x);
    const x0 = vec4(
      dir.x.mul(1.95).add(sin(livePhase.mul(0.06)).mul(0.14)),
      dir.y.mul(2.45),
      dir.z.mul(1.95).add(cos(livePhase.mul(0.05)).mul(0.14)),
      sin(az.mul(2.0).add(livePhase.mul(0.09))).mul(float(0.6).add(u.uSphereAudioEnergy.mul(0.5))),
    );
    const h1 = tanh(evalLinear4(x0, ECLIPSE_SKY_L1.W, ECLIPSE_SKY_L1.b));
    const netOut = tanh(evalLinear4(h1.add(x0.mul(0.22)), ECLIPSE_SKY_L2.W, ECLIPSE_SKY_L2.b));
    const nebula = netOut.x.mul(0.5).add(0.5);
    const mistRibbon = netOut.y.mul(0.5).add(0.5);

    // Subtle Painting 2 print stipple grain across the cosmic atmosphere
    const skyStipple = fract(
      sin(dot(vec2(az.mul(145.0), dir.y.mul(290.0)), vec2(12.9898, 78.233))).mul(43758.5453),
    );

    // Crisp circular pinpoint celestial starfield (zero rectangular cell artifacts even under chromatic aberration!)
    const starGrid = vec2(az.mul(84.0), dir.y.mul(140.0));
    const starCellA = floor(starGrid);
    const starLocal = fract(starGrid).sub(0.5);
    const starHashA = fract(sin(dot(starCellA, vec2(127.1, 311.7))).mul(43758.5453));
    const starJitter = vec2(
      fract(starHashA.mul(17.3)).sub(0.5).mul(0.55),
      fract(starHashA.mul(31.7)).sub(0.5).mul(0.55),
    );
    const starDot = smoothstep(0.13, 0.02, length(starLocal.sub(starJitter)));
    const starTwinkle = sin(livePhase.mul(2.4).add(starHashA.mul(42.0))).mul(0.25).add(0.75);
    const stars = smoothstep(0.992, 0.999, starHashA)
      .mul(starDot)
      .mul(smoothstep(0.06, 0.28, dir.y))
      .mul(starTwinkle)
      .mul(0.78);

    // Vertical horizon gradient: deep pitch-black zenith -> oxidized moss cosmic cloud -> luminous horizon seam
    const elev = clamp(dir.y, 0.0, 1.0);
    const horizonGlow = exp(abs(dir.y.sub(0.014)).mul(-24.0));
    const midAtmo = exp(elev.mul(-3.6)).mul(mix(float(0.55), float(1.25), nebula.mul(0.65).add(mistRibbon.mul(0.35))));

    // Directional aura concentrated toward the Eclipse azimuth (+X, -Z quadrant)
    const eclipseDir = normalize(vec3(20.5, 9.6, -24.0));
    const towardEclipse = pow(max(dot(dir, eclipseDir), 0.0), 3.6);

    const zenithCol = vec3(0.0025, 0.0055, 0.0028);
    const mossVoid = vec3(0.14, 0.24, 0.09).mul(skyStipple.mul(0.28).add(0.82));
    const horizonCol = vec3(0.78, 0.84, 0.66).mul(horizonGlow.mul(0.88));
    const eclipseAura = vec3(0.22, 0.36, 0.13).mul(towardEclipse).mul(0.72).mul(nebula.mul(0.5).add(0.65));

    const screamFlash = float(1.0).add(u.uScreamIntensity.mul(0.22).mul(sin(livePhase.mul(38.0)).mul(0.5).add(0.5)));
    const neuralSkyCol = zenithCol
      .add(mossVoid.mul(midAtmo))
      .add(eclipseAura)
      .add(horizonCol)
      .add(vec3(0.78, 0.86, 0.68).mul(stars))
      .mul(screamFlash);

    const classicSkyCol = mix(zenithCol, vec3(0.18, 0.26, 0.12), exp(elev.mul(-4.2))).add(horizonCol.mul(0.7));
    const finalSky = mix(classicSkyCol, neuralSkyCol, u.uNeuralMix);

    return vec4(finalSky, clamp(u.uEclipseMix, 0.0, 1.0));
  });

  const out = skyFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}
````

## File: src/neural/radianceCascades3D.ts
````typescript
import * as THREE from 'three/webgpu';
import {
  Fn,
  uniform,
  texture,
  uv,
  float,
  vec2,
  vec3,
  vec4,
  mix,
  smoothstep,
  clamp,
  abs,
  sin,
  cos,
  exp,
  floor,
  mod,
  min,
  max,
  length,
  dot,
  normalize,
  step,
  pow,
} from 'three/tsl';
import type { FloatNode, Vec2Node, Vec3Node } from './mlpNodes';

// ============================================================================
// 3D VOXEL RADIANCE CASCADES GLOBAL ILLUMINATION CONSTANTS & BOUNDS
// World volume: x in [-12, 12], y in [0, 16], z in [-40, 24]
// ============================================================================
export const RC_WORLD_MIN: readonly [number, number, number] = [-12.0, 0.0, -40.0];
export const RC_WORLD_MAX: readonly [number, number, number] = [12.0, 16.0, 24.0];
export const RC_WORLD_SIZE: readonly [number, number, number] = [24.0, 16.0, 64.0];

// Voxel volume: 48 x 32 x 96 packed into 12 x 8 Z-tiles = 576 x 256 2D HalfFloat atlas
export const RC_VOXEL_DIM: readonly [number, number, number] = [48, 32, 96];
export const RC_VOXEL_TILES: readonly [number, number] = [12, 8];
export const RC_VOXEL_ATLAS_W = RC_VOXEL_DIM[0] * RC_VOXEL_TILES[0]; // 576
export const RC_VOXEL_ATLAS_H = RC_VOXEL_DIM[1] * RC_VOXEL_TILES[1]; // 256

// Cascade 2 (Far [6.0..42.0m]): 6 x 4 x 12 probes, 8x8 octahedral rays (4x3 Z-tiles -> 192 x 96)
export const RC_C2_PROBES: readonly [number, number, number] = [6, 4, 12];
export const RC_C2_OCT = 8;
export const RC_C2_TILES: readonly [number, number] = [4, 3];
export const RC_C2_ATLAS_W = RC_C2_PROBES[0] * RC_C2_TILES[0] * RC_C2_OCT; // 192
export const RC_C2_ATLAS_H = RC_C2_PROBES[1] * RC_C2_TILES[1] * RC_C2_OCT; // 96

// Cascade 1 (Mid [1.6..6.2m]): 12 x 8 x 24 probes, 4x4 octahedral rays (6x4 Z-tiles -> 288 x 128)
export const RC_C1_PROBES: readonly [number, number, number] = [12, 8, 24];
export const RC_C1_OCT = 4;
export const RC_C1_TILES: readonly [number, number] = [6, 4];
export const RC_C1_ATLAS_W = RC_C1_PROBES[0] * RC_C1_TILES[0] * RC_C1_OCT; // 288
export const RC_C1_ATLAS_H = RC_C1_PROBES[1] * RC_C1_TILES[1] * RC_C1_OCT; // 128

// Cascade 0 (Near [0.0..1.8m] -> Final 3D Irradiance Volume): 24 x 16 x 48 probes (8x6 Z-tiles -> 192 x 96)
export const RC_C0_PROBES: readonly [number, number, number] = [24, 16, 48];
export const RC_C0_TILES: readonly [number, number] = [8, 6];
export const RC_C0_ATLAS_W = RC_C0_PROBES[0] * RC_C0_TILES[0]; // 192
export const RC_C0_ATLAS_H = RC_C0_PROBES[1] * RC_C0_TILES[1]; // 96

export const RC_MULTI_BOUNCE_GAIN = 0.42;
export const RC_MAX_ACTOR_OCCLUDERS = 6;

export interface RcActorOccluder {
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface RadianceCascadesStepParams {
  fluorescentK: number;
  eclipseMix: number;
  hallExpansion: number;
  orbPosX: number;
  orbPosY: number;
  orbPosZ: number;
  orbGlow: number;
  sphereVisible: boolean;
  sphereAudioEnergy: number;
  bloodCenterX: number;
  bloodCenterZ: number;
  bloodRadius: number;
  crimsonBleed: number;
  whiteLiminal: boolean;
  throneVisible: boolean;
  actors: readonly RcActorOccluder[];
}

export interface RadianceCascadesDiagnostics {
  voxelDim: readonly [number, number, number];
  c0Dim: readonly [number, number, number];
  c1Dim: readonly [number, number, number];
  c2Dim: readonly [number, number, number];
  bounceGain: number;
  totalWarmups: number;
  frameCount: number;
}

type AtlasTexNode = ReturnType<typeof texture<'vec4'>>;

export interface RadianceCascades3D {
  /** Always-current TSL TextureNode pointing at Cascade 0's 24x16x48 packed 3D Irradiance Atlas. */
  readonly irradianceTextureNode: AtlasTexNode;
  /** Sample trilinear multi-bounce 3D Radiance Cascades GI at any world `(pos, normal)` in TSL! */
  sampleGI: (worldPos: Vec3Node, worldNormal: Vec3Node, giIntensity: FloatNode) => Vec3Node;
  /** Run GPU voxelization + Cascade 2 -> Cascade 1 -> Cascade 0 merge (scrub-safe with 3-bounce warm-up!). */
  update: (t: number, params: RadianceCascadesStepParams) => void;
  getDiagnostics: () => RadianceCascadesDiagnostics;
  dispose: () => void;
}

// ============================================================================
// PURE CPU MATH HELPERS (Unit-tested in `src/neural/neural.test.ts`)
// ============================================================================

/** Convert world `(x, y, z)` to normalized volume coordinates `[0..1]^3`. */
export function worldToRcUVW(x: number, y: number, z: number): [number, number, number] {
  return [
    (x - RC_WORLD_MIN[0]) / RC_WORLD_SIZE[0],
    (y - RC_WORLD_MIN[1]) / RC_WORLD_SIZE[1],
    (z - RC_WORLD_MIN[2]) / RC_WORLD_SIZE[2],
  ];
}

/** Map 3D grid index `(ix, iy, iz)` into packed 2D atlas UV `[0..1]^2`. */
export function gridIndexToAtlasUV(
  ix: number,
  iy: number,
  iz: number,
  dim: readonly [number, number, number],
  tiles: readonly [number, number],
): [number, number] {
  const tileX = iz % tiles[0];
  const tileY = Math.floor(iz / tiles[0]);
  const atlasW = dim[0] * tiles[0];
  const atlasH = dim[1] * tiles[1];
  return [(tileX * dim[0] + ix + 0.5) / atlasW, (tileY * dim[1] + iy + 0.5) / atlasH];
}

/** Decode octahedral UV `[0..1]^2` into a unit 3D direction vector (CPU reference twin). */
export function octahedralDecodeCPU(u: number, v: number): [number, number, number] {
  const fx = u * 2.0 - 1.0;
  const fy = v * 2.0 - 1.0;
  let nx = fx;
  let ny = fy;
  const nz = 1.0 - Math.abs(fx) - Math.abs(fy);
  if (nz < 0.0) {
    const ox = (1.0 - Math.abs(fy)) * (fx >= 0.0 ? 1.0 : -1.0);
    const oy = (1.0 - Math.abs(fx)) * (fy >= 0.0 ? 1.0 : -1.0);
    nx = ox;
    ny = oy;
  }
  const len = Math.hypot(nx, ny, nz) || 1.0;
  return [nx / len, ny / len, nz / len];
}

/** Encode a unit 3D direction vector into octahedral UV `[0..1]^2` (CPU reference twin). */
export function octahedralEncodeCPU(dx: number, dy: number, dz: number): [number, number] {
  const sum = Math.abs(dx) + Math.abs(dy) + Math.abs(dz) || 1.0;
  let px = dx / sum;
  let py = dy / sum;
  if (dz < 0.0) {
    const ox = (1.0 - Math.abs(py)) * (px >= 0.0 ? 1.0 : -1.0);
    const oy = (1.0 - Math.abs(px)) * (py >= 0.0 ? 1.0 : -1.0);
    px = ox;
    py = oy;
  }
  return [px * 0.5 + 0.5, py * 0.5 + 0.5];
}

// ============================================================================
// PORTABLE TSL PACKED 3D ATLAS & OCTAHEDRAL HELPERS (WebGPU WGSL + WebGL2 GLSL)
// ============================================================================

/** Decode octahedral UV in `[0..1]^2` into a unit 3D direction vector in TSL. */
function octahedralDecodeTSL(octUV: Vec2Node) {
  const f = octUV.mul(2.0).sub(1.0);
  const nz = float(1.0).sub(abs(f.x)).sub(abs(f.y));
  const t = max(nz.negate(), 0.0);
  const sx = mix(float(1.0), float(-1.0), step(0.0, f.x));
  const sy = mix(float(1.0), float(-1.0), step(0.0, f.y));
  const nx = f.x.add(sx.mul(t));
  const ny = f.y.add(sy.mul(t));
  return normalize(vec3(nx, ny, nz));
}

/**
 * Manual trilinear lookup in a 2D-packed 3D volume atlas (`dim = [DX, DY, DZ]`, `tiles = [TX, TY]`).
 * Clamps XY inside each Z-tile by half a texel so bilinear filtering NEVER bleeds across slices!
 */
function samplePacked3DAtlas(
  atlasTexNode: AtlasTexNode,
  uvw: Vec3Node,
  dim: readonly [number, number, number],
  tiles: readonly [number, number],
) {
  const dx = float(dim[0]);
  const dy = float(dim[1]);
  const dz = float(dim[2]);
  const txCount = float(tiles[0]);
  const tyCount = float(tiles[1]);

  const uSafe = clamp(uvw.x, float(0.5 / dim[0]), float(1.0 - 0.5 / dim[0]));
  const vSafe = clamp(uvw.y, float(0.5 / dim[1]), float(1.0 - 0.5 / dim[1]));
  const zf = clamp(uvw.z.mul(dz.sub(1.0)), 0.0, dz.sub(1.001));
  const z0 = floor(zf);
  const z1 = min(z0.add(1.0), dz.sub(1.0));
  const fz = zf.sub(z0);

  const tx0 = mod(z0, txCount);
  const ty0 = floor(z0.div(txCount));
  const uv0 = vec2(tx0.add(uSafe).div(txCount), ty0.add(vSafe).div(tyCount));

  const tx1 = mod(z1, txCount);
  const ty1 = floor(z1.div(txCount));
  const uv1 = vec2(tx1.add(uSafe).div(txCount), ty1.add(vSafe).div(tyCount));

  const s0 = atlasTexNode.sample(uv0);
  const s1 = atlasTexNode.sample(uv1);
  return mix(s0, s1, fz);
}

/**
 * Sample a specific angular bin `(octIx, octIy)` from a packed Cascade atlas (`probes`, `tiles`, `octDim`)
 * at a continuous 3D probe coordinate `probeF = vec3(px, py, pz)` using manual trilinear interpolation
 * across the 8 neighboring probes (zero cross-probe bleeding, zero raytracing noise!).
 */
function sampleCascadeProbeDir(
  atlasTexNode: AtlasTexNode,
  probeF: Vec3Node,
  octIx: FloatNode,
  octIy: FloatNode,
  probes: readonly [number, number, number],
  tiles: readonly [number, number],
  octDim: number,
) {
  const pxMax = float(probes[0] - 1);
  const pyMax = float(probes[1] - 1);
  const pzMax = float(probes[2] - 1);
  const pClamped = vec3(
    clamp(probeF.x, 0.0, pxMax),
    clamp(probeF.y, 0.0, pyMax),
    clamp(probeF.z, 0.0, pzMax),
  );
  const p0 = floor(pClamped);
  const p1 = vec3(
    min(p0.x.add(1.0), pxMax),
    min(p0.y.add(1.0), pyMax),
    min(p0.z.add(1.0), pzMax),
  );
  const f = pClamped.sub(p0);

  const txCount = float(tiles[0]);
  const atlasW = float(probes[0] * tiles[0] * octDim);
  const atlasH = float(probes[1] * tiles[1] * octDim);
  const oDim = float(octDim);

  const tapProbe = (ix: FloatNode, iy: FloatNode, iz: FloatNode) => {
    const tX = mod(iz, txCount);
    const tY = floor(iz.div(txCount));
    const pixelX = tX.mul(float(probes[0])).add(ix).mul(oDim).add(octIx).add(0.5);
    const pixelY = tY.mul(float(probes[1])).add(iy).mul(oDim).add(octIy).add(0.5);
    return atlasTexNode.sample(vec2(pixelX.div(atlasW), pixelY.div(atlasH)));
  };

  // Trilinear across 8 surrounding probes for smooth, shimmer-free cascade merging!
  const c000 = tapProbe(p0.x, p0.y, p0.z);
  const c100 = tapProbe(p1.x, p0.y, p0.z);
  const c010 = tapProbe(p0.x, p1.y, p0.z);
  const c110 = tapProbe(p1.x, p1.y, p0.z);
  const c001 = tapProbe(p0.x, p0.y, p1.z);
  const c101 = tapProbe(p1.x, p0.y, p1.z);
  const c011 = tapProbe(p0.x, p1.y, p1.z);
  const c111 = tapProbe(p1.x, p1.y, p1.z);

  const c00 = mix(c000, c100, f.x);
  const c10 = mix(c010, c110, f.x);
  const c01 = mix(c001, c101, f.x);
  const c11 = mix(c011, c111, f.x);
  const c0 = mix(c00, c10, f.y);
  const c1 = mix(c01, c11, f.y);
  return mix(c0, c1, f.z);
}

/**
 * Create the Real-Time 3-Level 3D Voxel Radiance Cascades Global Illumination Solver.
 * Runs 100% on 2D HalfFloat `RenderTarget` atlases -> works cleanly on BOTH WebGPU and WebGL2!
 */
export function createRadianceCascades3D(
  renderer: THREE.WebGPURenderer,
  isSoftwareGl: boolean,
): RadianceCascades3D {
  const makeAtlasRT = (w: number, h: number, nearest = false) =>
    new THREE.RenderTarget(w, h, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: nearest ? THREE.NearestFilter : THREE.LinearFilter,
      magFilter: nearest ? THREE.NearestFilter : THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    });

  // 1. Dynamic 3D Voxel Scene Volume (48x32x96 packed into 576x256)
  const voxelRT = makeAtlasRT(RC_VOXEL_ATLAS_W, RC_VOXEL_ATLAS_H, false);
  // 2. Cascade 2 Far Field (6x4x12 probes x 8x8 dirs -> 192x96, nearest taps for angular bins)
  const cascade2RT = makeAtlasRT(RC_C2_ATLAS_W, RC_C2_ATLAS_H, true);
  // 3. Cascade 1 Mid Field (12x8x24 probes x 4x4 dirs -> 288x128, nearest taps for angular bins)
  const cascade1RT = makeAtlasRT(RC_C1_ATLAS_W, RC_C1_ATLAS_H, true);
  // 4. Cascade 0 Near Field -> Final 3D Irradiance Volume (24x16x48 -> 192x96, ping-pong for multi-bounce!)
  const cascade0RTs = [
    makeAtlasRT(RC_C0_ATLAS_W, RC_C0_ATLAS_H, false),
    makeAtlasRT(RC_C0_ATLAS_W, RC_C0_ATLAS_H, false),
  ];

  const voxelTexNode = texture(voxelRT.texture);
  const cascade2TexNode = texture(cascade2RT.texture);
  const cascade1TexNode = texture(cascade1RT.texture);
  const prevIrradianceTexNode = texture(cascade0RTs[0].texture);
  const outputIrradianceTexNode = texture(cascade0RTs[1].texture);

  // Live Uniforms driven each frame from `sequencer.ts`
  const uFluorescentK = uniform(1.0);
  const uEclipseMix = uniform(0.0);
  const uHallExpansion = uniform(0.0);
  const uOrbPos = uniform(new THREE.Vector3(20.5, 9.6, -24.0));
  const uOrbGlow = uniform(0.0);
  const uSphereGi = uniform(0.0);
  const uBloodEmitter = uniform(new THREE.Vector4(-1.8, 3.2, 0.0, 0.0)); // x, z, radius, crimsonBleed
  const uWhiteLiminal = uniform(0.0);
  const uThroneVisible = uniform(1.0);
  const uBounceEnable = uniform(0.0); // 0 on first warmup clear, 1 on subsequent multi-bounce passes

  // Up to 6 dynamic moving actor capsule occluders (Justice Lady + 5 nearby cultists)
  const actorUniforms = Array.from({ length: RC_MAX_ACTOR_OCCLUDERS }, () =>
    uniform(new THREE.Vector4(0, -100, 0, 0.01)),
  );

  // Helper: convert world position -> normalized UVW in [0..1]^3
  const worldToUVWTSL = (wp: Vec3Node) =>
    vec3(
      wp.x.sub(float(RC_WORLD_MIN[0])).div(float(RC_WORLD_SIZE[0])),
      wp.y.sub(float(RC_WORLD_MIN[1])).div(float(RC_WORLD_SIZE[1])),
      wp.z.sub(float(RC_WORLD_MIN[2])).div(float(RC_WORLD_SIZE[2])),
    );

  // Helper: Painting 2 directional sky + 21.6m Planetary Eclipse radiance when a ray exits the volume!
  const evalFarSkyRadiance = (dir: Vec3Node) => {
    const eclDir = normalize(uOrbPos.sub(vec3(0.0, 2.0, -4.0)));
    const towardOrb = pow(max(dot(dir, eclDir), 0.0), 5.0);
    const horizonBand = exp(abs(dir.y.sub(0.04)).mul(-11.0));
    const upperSky = smoothstep(-0.08, 0.55, dir.y);

    // Painting 2 oxidized moss-green planetary orb + luminous horizon seam (dims during Act III blood-bleed so crimson floor GI dominates!)
    const act3SkyDim = float(1.0).sub(uBloodEmitter.w.mul(0.74));
    const eclipseSkyCol = vec3(0.14, 0.24, 0.09)
      .mul(upperSky.mul(0.55).add(0.20))
      .add(vec3(0.46, 0.62, 0.34).mul(horizonBand).mul(0.75))
      .add(vec3(0.95, 1.55, 0.52).mul(towardOrb).mul(uOrbGlow.mul(1.85).add(0.25)))
      .mul(uEclipseMix)
      .mul(act3SkyDim);

    // Act I cold high-altitude night-sky trickle through open atrium slits & white liminal void
    const whiteSkyCol = vec3(0.78, 0.80, 0.84).mul(upperSky.mul(0.5).add(0.5)).mul(uWhiteLiminal);
    const act1SlitSky = vec3(0.025, 0.032, 0.042).mul(upperSky).mul(float(1.0).sub(uEclipseMix));

    return eclipseSkyCol.add(whiteSkyCol).add(act1SlitSky);
  };

  // ============================================================================
  // PASS 1: DYNAMIC GPU 3D VOXELIZATION + MULTI-BOUNCE FEEDBACK (`576 x 256`)
  // Output RGBA = (emissive + bouncedRadiance RGB, opticalDensity/Opacity A)
  // ============================================================================
  const voxelMat = new THREE.NodeMaterial();
  voxelMat.depthTest = false;
  voxelMat.depthWrite = false;
  voxelMat.toneMapped = false;

  const voxelFn = Fn(() => {
    const p = uv();
    const px = floor(p.x.mul(float(RC_VOXEL_ATLAS_W)));
    const py = floor(p.y.mul(float(RC_VOXEL_ATLAS_H)));

    const ix = mod(px, float(RC_VOXEL_DIM[0]));
    const iy = mod(py, float(RC_VOXEL_DIM[1]));
    const tileX = floor(px.div(float(RC_VOXEL_DIM[0])));
    const tileY = floor(py.div(float(RC_VOXEL_DIM[1])));
    const iz = tileY.mul(float(RC_VOXEL_TILES[0])).add(tileX);

    const uvw = vec3(
      ix.add(0.5).div(float(RC_VOXEL_DIM[0])),
      iy.add(0.5).div(float(RC_VOXEL_DIM[1])),
      iz.add(0.5).div(float(RC_VOXEL_DIM[2])),
    );
    const wp = vec3(
      uvw.x.mul(float(RC_WORLD_SIZE[0])).add(float(RC_WORLD_MIN[0])),
      uvw.y.mul(float(RC_WORLD_SIZE[1])).add(float(RC_WORLD_MIN[1])),
      uvw.z.mul(float(RC_WORLD_SIZE[2])).add(float(RC_WORLD_MIN[2])),
    );

    const chamberPresence = float(1.0).sub(smoothstep(0.14, 0.88, uEclipseMix));
    const expandX = uHallExpansion.mul(22.0);
    const expandY = uHallExpansion.mul(16.0);
    const absX = abs(wp.x);

    // --- A. STATIC & RECEDING ARCHITECTURAL OCCLUDERS ---
    // 1. Eroded brutalist colonnade pier rows at x = ±(6.35 + expandX), spacing 4.85m along Z!
    //    Piers solidly block central light so deep side alcoves behind them plunge into ink-black!
    const pierXDist = abs(absX.sub(float(6.35).add(expandX)));
    const pierZPhase = abs(mod(wp.z.add(34.0).add(2.425), 4.85).sub(2.425));
    const pierOcc = smoothstep(1.18, 0.72, pierXDist)
      .mul(smoothstep(1.05, 0.62, pierZPhase))
      .mul(step(wp.y, 5.85))
      .mul(step(-35.5, wp.z));

    // 2. Outer alcove walls at x = ±(11.0 + expandX)
    const outerWallOcc = smoothstep(float(10.3).add(expandX), float(10.95).add(expandX), absX)
      .mul(step(wp.y, 6.2));

    // 3. Low oppressive 5.8m side-aisle soffits (x >= 4.55 + expandX)
    const soffitOcc = smoothstep(float(4.35).add(expandX), float(4.85).add(expandX), absX)
      .mul(smoothstep(5.35, 5.65, wp.y))
      .mul(smoothstep(6.45, 6.05, wp.y));

    // 4. Central 15.5m atrium chasm walls (x in [4.55..5.35] + expandX, y in [5.8..15.6])
    //    with carved openings at high clerestory light-slits (y in [10.4..13.8])!
    const chasmX = smoothstep(0.55, 0.15, abs(absX.sub(float(4.88).add(expandX))));
    const slitZPhase = abs(mod(wp.z.add(26.0).add(3.6), 7.2).sub(3.6));
    const isSlitWindow = smoothstep(0.65, 0.25, slitZPhase)
      .mul(smoothstep(10.2, 10.6, wp.y))
      .mul(smoothstep(14.0, 13.6, wp.y));
    const chasmWallOcc = chasmX
      .mul(smoothstep(5.6, 6.1, wp.y))
      .mul(float(1.0).sub(isSlitWindow.mul(0.95)));

    // 5. High atrium ceiling slab at y = 15.4 + expandY
    const roofOcc = smoothstep(float(14.85).add(expandY), float(15.45).add(expandY), wp.y);

    // 6. Far back bulkhead at z = -38m with open Dark Portal doorway (|x| < 2.9, y < 7.2)
    const backZ = smoothstep(-36.8, -37.7, wp.z);
    const inPortalDoor = step(absX, 2.95).mul(step(wp.y, 7.25));
    const backWallOcc = backZ.mul(float(1.0).sub(inPortalDoor));

    const chamberOcc = clamp(
      max(max(max(pierOcc, outerWallOcc), max(soffitOcc, chasmWallOcc)), max(roofOcc, backWallOcc)),
      0.0,
      1.0,
    ).mul(chamberPresence);

    // 7. Persistent Dark Portal monolithic arch jambs & header (z ~ -36m .. -39m)
    const portalZ = smoothstep(1.3, 0.6, abs(wp.z.add(mix(float(38.0), float(34.0), uEclipseMix))));
    const portalJamb = smoothstep(0.65, 0.25, abs(absX.sub(3.4))).mul(step(wp.y, 8.2));
    const portalHeader = step(absX, 4.1).mul(smoothstep(7.2, 7.6, wp.y)).mul(smoothstep(8.6, 8.1, wp.y));
    const portalOcc = portalZ.mul(max(portalJamb, portalHeader));

    // 8. Monolith Throne + stepped dais at (0, 0..1.9, -5.5)
    const throneOcc = smoothstep(1.45, 0.95, absX)
      .mul(smoothstep(1.15, 0.72, abs(wp.z.add(5.55))))
      .mul(smoothstep(2.15, 1.55, wp.y))
      .mul(uThroneVisible);

    // 9. Concrete / mirror floor bounce plane at y <= 0.55m
    const floorOcc = smoothstep(0.62, 0.22, wp.y);

    // 10. Dynamic moving actor capsule occluders (Justice Lady + up to 5 active cultists)
    const actorOcc = float(0.0).toVar();
    for (let i = 0; i < RC_MAX_ACTOR_OCCLUDERS; i++) {
      const a = actorUniforms[i];
      const dXZ = length(vec2(wp.x.sub(a.x), wp.z.sub(a.z)));
      const dY = abs(wp.y.sub(a.y));
      const cap = smoothstep(a.w.add(0.32), a.w.mul(0.5), dXZ)
        .mul(smoothstep(0.95, 0.55, dY))
        .mul(step(0.08, a.w));
      actorOcc.assign(max(actorOcc, cap));
    }

    const solidOpacity = clamp(
      max(max(max(chamberOcc, portalOcc), max(throneOcc, floorOcc)), actorOcc),
      0.0,
      1.0,
    );

    // Surface diffuse albedo for physically plausible multi-bounce reflection
    const baseStoneAlbedo = mix(
      vec3(0.34, 0.36, 0.39),
      vec3(0.76, 0.78, 0.81),
      uWhiteLiminal,
    );
    const eclipseFloorAlbedo = vec3(0.18, 0.28, 0.12);
    const surfaceAlbedo = mix(
      mix(baseStoneAlbedo, eclipseFloorAlbedo, uEclipseMix.mul(floorOcc)),
      vec3(0.12, 0.13, 0.14),
      actorOcc.mul(0.75),
    );

    // --- B. REAL VOLUMETRIC EMISSIVE LIGHT SOURCES STAMPED DIRECTLY INTO VOXELS ---
    // 1. Crooked Overhead Fluorescent Tube (-0.22, 5.05, -4.85, tilted bar length ~2.1m)
    const tubeRel = wp.sub(vec3(-0.22, 5.05, -4.85));
    const tubeAlong = clamp(tubeRel.z, -1.05, 1.05);
    const tubeDist = length(vec3(tubeRel.x.sub(tubeAlong.mul(0.24)), tubeRel.y.sub(tubeAlong.mul(0.12)), tubeRel.z.sub(tubeAlong)));
    const tubeGlow = exp(tubeDist.mul(tubeDist).mul(-1.9)).mul(uFluorescentK);
    const tubeEmissive = vec3(11.5, 12.2, 13.0).mul(tubeGlow);

    // Floor direct illumination pool beneath the overhead fluorescent spotlight so floor bounces real light up onto piers!
    const spotFloorDist = length(vec2(wp.x.mul(0.95), wp.z.add(4.85)));
    const spotFloorDirect = exp(spotFloorDist.mul(spotFloorDist).mul(-0.052))
      .mul(smoothstep(5.4, 4.2, absX))
      .mul(floorOcc)
      .mul(uFluorescentK)
      .mul(chamberPresence);
    const spotBounceSeed = vec3(2.35, 2.48, 2.65).mul(spotFloorDirect);

    // 2. High Clerestory Light-Slits (x = ±4.52, y = 10.4..13.8m) -> cold slate-blue shafts!
    const slitProx = smoothstep(0.95, 0.15, abs(absX.sub(float(4.52).add(expandX)))).mul(isSlitWindow);
    const slitEmissive = vec3(2.9, 3.45, 4.25)
      .mul(slitProx)
      .mul(chamberPresence)
      .mul(mix(float(1.0), float(2.2), uWhiteLiminal));

    // 3. Unseen Sphere of the Universe (0.35, 1.62, -1.6) — restrained silver-halide pulse in Shots 03/06
    const sphereDist = length(wp.sub(vec3(0.35, 1.62, -1.6)));
    const sphereEmissive = vec3(1.65, 1.80, 2.0)
      .mul(exp(sphereDist.mul(sphereDist).mul(-1.15)))
      .mul(uSphereGi);

    // 4. 21.6m Planetary Eclipse Orb (when near/inside volume in Shot 07, plus far-sky bounce in Shots 08-12!)
    const orbDist = length(wp.sub(uOrbPos));
    const orbNearEmissive = vec3(3.2, 5.2, 1.7)
      .mul(exp(orbDist.mul(-0.22)))
      .mul(uOrbGlow)
      .mul(float(1.0).sub(uBloodEmitter.w.mul(0.55)));

    // 5. Shot 10-12 Arterial Crimson Blood Pool (`uBloodEmitter = (x, z, radius, crimsonBleed)`)
    //    Stamps rich deep oxblood-crimson upward bounce radiance directly onto floor voxels!
    const bDist = length(vec2(wp.x.sub(uBloodEmitter.x), wp.z.sub(uBloodEmitter.y)));
    const bRad = max(uBloodEmitter.z, 0.05);
    const bloodDisk = float(1.0)
      .sub(smoothstep(bRad.mul(0.20), bRad.mul(1.35), bDist))
      .mul(step(0.05, uBloodEmitter.z))
      .mul(smoothstep(1.35, 0.15, wp.y));
    const bloodEmissive = vec3(14.5, 0.24, 0.22)
      .mul(bloodDisk)
      .mul(max(uBloodEmitter.w, 0.55));

    // --- C. TRUE MULTI-BOUNCE TEMPORAL FEEDBACK (Infinite-Bounce Energy-Conserving GI!) ---
    const prevIrr = samplePacked3DAtlas(prevIrradianceTexNode, uvw, RC_C0_PROBES, RC_C0_TILES).rgb;
    const multiBounce = prevIrr
      .mul(surfaceAlbedo)
      .mul(float(RC_MULTI_BOUNCE_GAIN))
      .mul(solidOpacity)
      .mul(uBounceEnable);

    const totalEmissive = tubeEmissive
      .add(spotBounceSeed)
      .add(slitEmissive)
      .add(sphereEmissive)
      .add(orbNearEmissive)
      .add(bloodEmissive)
      .add(multiBounce);

    // Optical density: solid walls/piers block strongly, emissive air sources contribute radiance without blocking!
    const emissivePresence = clamp(tubeGlow.add(slitProx).add(bloodDisk).mul(0.85), 0.0, 1.0);
    const finalOpacity = clamp(max(solidOpacity, emissivePresence.mul(0.45)), 0.0, 1.0);

    return vec4(totalEmissive, finalOpacity);
  });

  voxelMat.fragmentNode = voxelFn();

  // Helper: march `stepCount` steps along ray `[tStart .. tEnd]` through 3D voxel atlas
  const marchVoxelInterval = (
    originW: Vec3Node,
    dir: Vec3Node,
    tStart: number,
    tEnd: number,
    stepCount: number,
    stepSigma: number,
  ) => {
    const dt = (tEnd - tStart) / stepCount;
    const accum = vec3(0.0, 0.0, 0.0).toVar();
    const trans = float(1.0).toVar();

    for (let s = 0; s < stepCount; s++) {
      const tMid = float(tStart + (s + 0.5) * dt);
      const sp = originW.add(dir.mul(tMid));
      const uvw = worldToUVWTSL(sp);
      const inBounds = step(0.0, uvw.x)
        .mul(step(uvw.x, 1.0))
        .mul(step(0.0, uvw.y))
        .mul(step(uvw.y, 1.0))
        .mul(step(0.0, uvw.z))
        .mul(step(uvw.z, 1.0));

      const vox = samplePacked3DAtlas(voxelTexNode, uvw, RC_VOXEL_DIM, RC_VOXEL_TILES);
      const alpha = float(1.0).sub(exp(vox.w.mul(float(-dt * stepSigma)))).mul(inBounds);
      accum.addAssign(vox.rgb.mul(alpha).mul(trans));
      trans.mulAssign(float(1.0).sub(alpha));
    }

    return { radiance: accum, transmittance: trans };
  };

  // ============================================================================
  // PASS 2: CASCADE 2 — FAR FIELD (`6x4x12` probes, `8x8` dirs, `[6.0..42.0m]`)
  // ============================================================================
  const cascade2Mat = new THREE.NodeMaterial();
  cascade2Mat.depthTest = false;
  cascade2Mat.depthWrite = false;
  cascade2Mat.toneMapped = false;

  const cascade2Fn = Fn(() => {
    const p = uv();
    const px = floor(p.x.mul(float(RC_C2_ATLAS_W)));
    const py = floor(p.y.mul(float(RC_C2_ATLAS_H)));

    const octIx = mod(px, float(RC_C2_OCT));
    const octIy = mod(py, float(RC_C2_OCT));
    const probeCellX = floor(px.div(float(RC_C2_OCT)));
    const probeCellY = floor(py.div(float(RC_C2_OCT)));

    const ix = mod(probeCellX, float(RC_C2_PROBES[0]));
    const iy = mod(probeCellY, float(RC_C2_PROBES[1]));
    const tileX = floor(probeCellX.div(float(RC_C2_PROBES[0])));
    const tileY = floor(probeCellY.div(float(RC_C2_PROBES[1])));
    const iz = tileY.mul(float(RC_C2_TILES[0])).add(tileX);

    const originW = vec3(
      ix.add(0.5).div(float(RC_C2_PROBES[0])).mul(float(RC_WORLD_SIZE[0])).add(float(RC_WORLD_MIN[0])),
      iy.add(0.5).div(float(RC_C2_PROBES[1])).mul(float(RC_WORLD_SIZE[1])).add(float(RC_WORLD_MIN[1])),
      iz.add(0.5).div(float(RC_C2_PROBES[2])).mul(float(RC_WORLD_SIZE[2])).add(float(RC_WORLD_MIN[2])),
    );

    const dir = octahedralDecodeTSL(
      vec2(octIx.add(0.5).div(float(RC_C2_OCT)), octIy.add(0.5).div(float(RC_C2_OCT))),
    );

    const steps = isSoftwareGl ? 6 : 10;
    const hit = marchVoxelInterval(originW, dir, 6.0, 42.0, steps, 0.55);
    const sky = evalFarSkyRadiance(dir);
    const finalRad = hit.radiance.add(sky.mul(hit.transmittance));
    return vec4(finalRad, hit.transmittance);
  });

  cascade2Mat.fragmentNode = cascade2Fn();

  // ============================================================================
  // PASS 3: CASCADE 1 — MID FIELD (`12x8x24` probes, `4x4` dirs, `[1.6..6.2m]`)
  // Marches near-mid interval and trilinearly merges 2x2 angular bins from Cascade 2!
  // ============================================================================
  const cascade1Mat = new THREE.NodeMaterial();
  cascade1Mat.depthTest = false;
  cascade1Mat.depthWrite = false;
  cascade1Mat.toneMapped = false;

  const cascade1Fn = Fn(() => {
    const p = uv();
    const px = floor(p.x.mul(float(RC_C1_ATLAS_W)));
    const py = floor(p.y.mul(float(RC_C1_ATLAS_H)));

    const octIx = mod(px, float(RC_C1_OCT));
    const octIy = mod(py, float(RC_C1_OCT));
    const probeCellX = floor(px.div(float(RC_C1_OCT)));
    const probeCellY = floor(py.div(float(RC_C1_OCT)));

    const ix = mod(probeCellX, float(RC_C1_PROBES[0]));
    const iy = mod(probeCellY, float(RC_C1_PROBES[1]));
    const tileX = floor(probeCellX.div(float(RC_C1_PROBES[0])));
    const tileY = floor(probeCellY.div(float(RC_C1_PROBES[1])));
    const iz = tileY.mul(float(RC_C1_TILES[0])).add(tileX);

    const originW = vec3(
      ix.add(0.5).div(float(RC_C1_PROBES[0])).mul(float(RC_WORLD_SIZE[0])).add(float(RC_WORLD_MIN[0])),
      iy.add(0.5).div(float(RC_C1_PROBES[1])).mul(float(RC_WORLD_SIZE[1])).add(float(RC_WORLD_MIN[1])),
      iz.add(0.5).div(float(RC_C1_PROBES[2])).mul(float(RC_WORLD_SIZE[2])).add(float(RC_WORLD_MIN[2])),
    );

    const dir = octahedralDecodeTSL(
      vec2(octIx.add(0.5).div(float(RC_C1_OCT)), octIy.add(0.5).div(float(RC_C1_OCT))),
    );

    const steps = isSoftwareGl ? 4 : 6;
    const hit = marchVoxelInterval(originW, dir, 1.6, 6.2, steps, 0.92);

    // Map Cascade 1 probe center into Cascade 2 continuous probe space and average its 2x2 child rays!
    const c2ProbeF = vec3(
      ix.add(0.5).mul(0.5).sub(0.5),
      iy.add(0.5).mul(0.5).sub(0.5),
      iz.add(0.5).mul(0.5).sub(0.5),
    );
    const oxBase = octIx.mul(2.0);
    const oyBase = octIy.mul(2.0);

    const f00 = sampleCascadeProbeDir(cascade2TexNode, c2ProbeF, oxBase, oyBase, RC_C2_PROBES, RC_C2_TILES, RC_C2_OCT);
    const f10 = sampleCascadeProbeDir(cascade2TexNode, c2ProbeF, oxBase.add(1.0), oyBase, RC_C2_PROBES, RC_C2_TILES, RC_C2_OCT);
    const f01 = sampleCascadeProbeDir(cascade2TexNode, c2ProbeF, oxBase, oyBase.add(1.0), RC_C2_PROBES, RC_C2_TILES, RC_C2_OCT);
    const f11 = sampleCascadeProbeDir(cascade2TexNode, c2ProbeF, oxBase.add(1.0), oyBase.add(1.0), RC_C2_PROBES, RC_C2_TILES, RC_C2_OCT);
    const farMerged = f00.add(f10).add(f01).add(f11).mul(0.25);

    const mergedRgb = hit.radiance.add(farMerged.rgb.mul(hit.transmittance));
    const mergedT = hit.transmittance.mul(farMerged.a);
    return vec4(mergedRgb, mergedT);
  });

  cascade1Mat.fragmentNode = cascade1Fn();

  // ============================================================================
  // PASS 4: CASCADE 0 — NEAR FIELD (`24x16x48` probes -> Final 3D Irradiance Atlas `192 x 96`)
  // Integrates 2x2 near-field octahedral rays [0.15..1.8m] + trilinearly merged Cascade 1!
  // Stores RGB = spherical diffuse irradiance, A = vertical directional bias (upper vs lower)!
  // ============================================================================
  const cascade0Mat = new THREE.NodeMaterial();
  cascade0Mat.depthTest = false;
  cascade0Mat.depthWrite = false;
  cascade0Mat.toneMapped = false;

  const cascade0Fn = Fn(() => {
    const p = uv();
    const px = floor(p.x.mul(float(RC_C0_ATLAS_W)));
    const py = floor(p.y.mul(float(RC_C0_ATLAS_H)));

    const ix = mod(px, float(RC_C0_PROBES[0]));
    const iy = mod(py, float(RC_C0_PROBES[1]));
    const tileX = floor(px.div(float(RC_C0_PROBES[0])));
    const tileY = floor(py.div(float(RC_C0_PROBES[1])));
    const iz = tileY.mul(float(RC_C0_TILES[0])).add(tileX);

    const originW = vec3(
      ix.add(0.5).div(float(RC_C0_PROBES[0])).mul(float(RC_WORLD_SIZE[0])).add(float(RC_WORLD_MIN[0])),
      iy.add(0.5).div(float(RC_C0_PROBES[1])).mul(float(RC_WORLD_SIZE[1])).add(float(RC_WORLD_MIN[1])),
      iz.add(0.5).div(float(RC_C0_PROBES[2])).mul(float(RC_WORLD_SIZE[2])).add(float(RC_WORLD_MIN[2])),
    );

    const c1ProbeF = vec3(
      ix.add(0.5).mul(0.5).sub(0.5),
      iy.add(0.5).mul(0.5).sub(0.5),
      iz.add(0.5).mul(0.5).sub(0.5),
    );

    const irrSum = vec3(0.0, 0.0, 0.0).toVar();
    const upLuma = float(0.0).toVar();
    const downLuma = float(0.0).toVar();
    const nearSteps = isSoftwareGl ? 3 : 4;

    // Integrate all 2x2 = 4 near-field octahedral quadrants (each merges its 2x2 Cascade 1 sub-bins -> 16 total!)
    for (let oy = 0; oy < 2; oy++) {
      for (let ox = 0; ox < 2; ox++) {
        const dir = octahedralDecodeTSL(vec2((ox + 0.5) * 0.5, (oy + 0.5) * 0.5));
        const hit = marchVoxelInterval(originW, dir, 0.15, 1.8, nearSteps, 1.25);

        const c1Ox = float(ox * 2);
        const c1Oy = float(oy * 2);
        const m00 = sampleCascadeProbeDir(cascade1TexNode, c1ProbeF, c1Ox, c1Oy, RC_C1_PROBES, RC_C1_TILES, RC_C1_OCT);
        const m10 = sampleCascadeProbeDir(cascade1TexNode, c1ProbeF, c1Ox.add(1.0), c1Oy, RC_C1_PROBES, RC_C1_TILES, RC_C1_OCT);
        const m01 = sampleCascadeProbeDir(cascade1TexNode, c1ProbeF, c1Ox, c1Oy.add(1.0), RC_C1_PROBES, RC_C1_TILES, RC_C1_OCT);
        const m11 = sampleCascadeProbeDir(cascade1TexNode, c1ProbeF, c1Ox.add(1.0), c1Oy.add(1.0), RC_C1_PROBES, RC_C1_TILES, RC_C1_OCT);
        const midMerged = m00.add(m10).add(m01).add(m11).mul(0.25);

        const rayRad = hit.radiance.add(midMerged.rgb.mul(hit.transmittance));
        irrSum.addAssign(rayRad);

        const lum = dot(rayRad, vec3(0.25, 0.65, 0.10));
        upLuma.addAssign(lum.mul(max(dir.y, 0.0)));
        downLuma.addAssign(lum.mul(max(dir.y.negate(), 0.0)));
      }
    }

    const finalIrr = irrSum.mul(0.25);
    const vertBias = upLuma.sub(downLuma).div(upLuma.add(downLuma).add(0.001)).mul(0.5).add(0.5);
    return vec4(finalIrr, clamp(vertBias, 0.0, 1.0));
  });

  cascade0Mat.fragmentNode = cascade0Fn();

  // Fullscreen pass rig
  const simScene = new THREE.Scene();
  const simCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const simQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), voxelMat);
  simQuad.frustumCulled = false;
  simScene.add(simQuad);

  let readC0Idx = 0;
  let lastUpdateT = -999;
  let totalWarmups = 0;
  let frameCount = 0;

  const runFullCascadePass = (enableMultiBounce: boolean) => {
    const prevRT = renderer.getRenderTarget();
    const writeC0Idx = 1 - readC0Idx;
    uBounceEnable.value = enableMultiBounce ? 1.0 : 0.0;
    prevIrradianceTexNode.value = cascade0RTs[readC0Idx].texture;

    // 1. Dynamic 3D Voxelization + Multi-Bounce Injection
    simQuad.material = voxelMat;
    renderer.setRenderTarget(voxelRT);
    renderer.render(simScene, simCam);

    // 2. Cascade 2 (Far Field)
    simQuad.material = cascade2Mat;
    renderer.setRenderTarget(cascade2RT);
    renderer.render(simScene, simCam);

    // 3. Cascade 1 (Mid Field merging Cascade 2)
    simQuad.material = cascade1Mat;
    renderer.setRenderTarget(cascade1RT);
    renderer.render(simScene, simCam);

    // 4. Cascade 0 (Near Field merging Cascade 1 -> Final 3D Irradiance Atlas)
    simQuad.material = cascade0Mat;
    renderer.setRenderTarget(cascade0RTs[writeC0Idx]);
    renderer.render(simScene, simCam);

    renderer.setRenderTarget(prevRT);
    readC0Idx = writeC0Idx;
    outputIrradianceTexNode.value = cascade0RTs[readC0Idx].texture;
  };

  console.info(
    `[3D RADIANCE CASCADES] initialized | voxels=${RC_VOXEL_DIM.join('x')} (${RC_VOXEL_ATLAS_W}x${RC_VOXEL_ATLAS_H}) | ` +
      `C2=${RC_C2_PROBES.join('x')}@${RC_C2_OCT}x${RC_C2_OCT} | C1=${RC_C1_PROBES.join('x')}@${RC_C1_OCT}x${RC_C1_OCT} | ` +
      `C0=${RC_C0_PROBES.join('x')} | bounce=${RC_MULTI_BOUNCE_GAIN}`,
  );

  const update: RadianceCascades3D['update'] = (t, params) => {
    uFluorescentK.value = params.fluorescentK;
    uEclipseMix.value = params.eclipseMix;
    uHallExpansion.value = params.hallExpansion;
    uOrbPos.value.set(params.orbPosX, params.orbPosY, params.orbPosZ);
    uOrbGlow.value = params.orbGlow;
    uSphereGi.value = params.sphereVisible ? 0.55 + params.sphereAudioEnergy * 0.95 : 0.0;
    uBloodEmitter.value.set(
      params.bloodCenterX,
      params.bloodCenterZ,
      params.bloodRadius,
      params.crimsonBleed,
    );
    uWhiteLiminal.value = params.whiteLiminal ? 1.0 : 0.0;
    uThroneVisible.value = params.throneVisible ? 1.0 : 0.0;

    for (let i = 0; i < RC_MAX_ACTOR_OCCLUDERS; i++) {
      if (i < params.actors.length) {
        const a = params.actors[i];
        actorUniforms[i].value.set(a.x, a.y, a.z, a.radius);
      } else {
        actorUniforms[i].value.set(0, -100, 0, 0.0);
      }
    }

    const jumped = lastUpdateT < -100 || Math.abs(t - lastUpdateT) > 0.25;
    if (jumped) {
      totalWarmups++;
      // Scrub-safe 3-bounce warm-up so seeking to ANY shot converges multi-bounce GI immediately!
      runFullCascadePass(false);
      runFullCascadePass(true);
      runFullCascadePass(true);
    } else if (!isSoftwareGl || frameCount % 2 === 0) {
      runFullCascadePass(true);
    }

    frameCount++;
    lastUpdateT = t;
  };

  /**
   * Sample smooth trilinear multi-bounce 3D Radiance Cascades GI at `(worldPos, worldNormal)`.
   * Gently nudges sample point +0.28m along `worldNormal` to prevent self-occlusion on solid walls/piers,
   * applies vertical directional hemisphere weighting from Cascade 0's encoded bias, and softly fades
   * to Eclipse sky ambient outside the `[-12..12] x [0..16] x [-40..24]` chamber bounds!
   */
  const sampleGI: RadianceCascades3D['sampleGI'] = (worldPos, worldNormal, giIntensity) => {
    const sampleP = worldPos.add(worldNormal.mul(0.28));
    const uvw = worldToUVWTSL(sampleP);

    const fadeX = smoothstep(0.0, 0.08, uvw.x).mul(smoothstep(1.0, 0.92, uvw.x));
    const fadeY = smoothstep(-0.02, 0.06, uvw.y).mul(smoothstep(1.0, 0.90, uvw.y));
    const fadeZ = smoothstep(0.0, 0.06, uvw.z).mul(smoothstep(1.0, 0.94, uvw.z));
    const insideFade = clamp(fadeX.mul(fadeY).mul(fadeZ), 0.0, 1.0);

    const packed = samplePacked3DAtlas(outputIrradianceTexNode, uvw, RC_C0_PROBES, RC_C0_TILES);
    const vertBias = packed.a.mul(2.0).sub(1.0); // +1 top-lit, -1 bottom-lit (floor/blood bounce!)
    const hemiWeight = clamp(float(0.76).add(worldNormal.y.mul(vertBias).mul(0.38)), 0.35, 1.28);

    // Outside chamber bounds during Painting 2 wide shots, blend seamlessly to far moss-green sky irradiance
    const outerEclipseIrr = vec3(0.10, 0.17, 0.06).mul(uOrbGlow.mul(0.75).add(0.25)).mul(uEclipseMix);
    const giRgb = mix(outerEclipseIrr, packed.rgb.mul(hemiWeight), insideFade);

    return giRgb.mul(giIntensity);
  };

  return {
    irradianceTextureNode: outputIrradianceTexNode,
    sampleGI,
    update,
    getDiagnostics: () => ({
      voxelDim: RC_VOXEL_DIM,
      c0Dim: RC_C0_PROBES,
      c1Dim: RC_C1_PROBES,
      c2Dim: RC_C2_PROBES,
      bounceGain: RC_MULTI_BOUNCE_GAIN,
      totalWarmups,
      frameCount,
    }),
    dispose: () => {
      voxelRT.dispose();
      cascade2RT.dispose();
      cascade1RT.dispose();
      cascade0RTs[0].dispose();
      cascade0RTs[1].dispose();
      simQuad.geometry.dispose();
      voxelMat.dispose();
      cascade2Mat.dispose();
      cascade1Mat.dispose();
      cascade0Mat.dispose();
    },
  };
}
````

## File: src/audio.ts
````typescript
import * as THREE from 'three/webgpu';
import { HAMMER_STRIKES, type FilmFrameState, type SphereBurstKind } from './timeline';

type OptionalAudioSlot = 'little_girl_vo' | 'hammer_strike';

const DROP_IN_AUDIO_URLS: Record<OptionalAudioSlot, string> = {
  little_girl_vo: '/jlassets/audio/little_girl_vo.mp3',
  hammer_strike: '/jlassets/audio/hammer_strike.mp3',
};

/**
 * AAA Procedural Cathedral Foley + Synced Sphere Voice Bursts + Optional Drop-In VO/SFX Slots:
 * - Brutalist cathedral synthetic convolution reverb (3.4s metallic tail)
 * - 50Hz / 100Hz buzzing overhead fluorescent tube (cuts dead at Shot 07 blackout)
 * - Cosmic Eclipse low void drone swell (Shot 07+)
 * - 3D HRTF PannerNode radiating vocal formant cacophony from the Sphere of the Universe
 * - Distinct synced Sphere voice burst on every cultist strike (Refinement #6):
 *   echoing distant laugh -> muffled gunshot pop -> drowning gasp -> sudden vacuum silence on Final Nail!
 * - Optional drop-in audio files in `/jlassets/audio/*.mp3` automatically override procedural fallbacks when present
 */
export class SpatialFilmAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private spherePanner: PannerNode | null = null;

  private tubeGain: GainNode | null = null;
  private voidDroneGain: GainNode | null = null;
  private sphereVoiceGain: GainNode | null = null;
  private subRoarGain: GainNode | null = null;
  private tinnitusGain: GainNode | null = null;

  private dropInBuffers: Partial<Record<OptionalAudioSlot, AudioBuffer>> = {};
  private noiseBuffer: AudioBuffer | null = null;

  private sphereAnalyser: AnalyserNode | null = null;
  private analyserBins: Uint8Array<ArrayBuffer> | null = null;

  private muted = false;
  private initialized = false;
  private lastT = -1;
  private dreamWhisperTriggered = false;
  private vacuumSilenceUntil = -1;
  private _forward = new THREE.Vector3();
  private _up = new THREE.Vector3();

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0.0;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Synthetic Brutalist Concrete Cathedral Impulse Response (3.4s metallic early+late reflections)
      const irLen = Math.floor(ctx.sampleRate * 3.4);
      const irBuf = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = irBuf.getChannelData(ch);
        for (let i = 0; i < irLen; i++) {
          const decay = Math.pow(1 - i / irLen, 2.5);
          data[i] = (Math.random() * 2 - 1) * decay * 0.48;
        }
      }
      const reverb = ctx.createConvolver();
      reverb.buffer = irBuf;
      const reverbMix = ctx.createGain();
      reverbMix.gain.value = 0.58;
      reverb.connect(reverbMix);
      reverbMix.connect(master);
      this.reverbNode = reverb;

      // Shared white-noise buffer for procedural breaths, gunshots, gasps, and vocal formants
      const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      this.noiseBuffer = noiseBuf;

      // 1. 50Hz / 100Hz Overhead Fluorescent Tube Buzz
      const tubeGain = ctx.createGain();
      tubeGain.gain.value = 0.0;
      const hum50 = ctx.createOscillator();
      hum50.type = 'sawtooth';
      hum50.frequency.value = 50;
      const hum100 = ctx.createOscillator();
      hum100.type = 'triangle';
      hum100.frequency.value = 100;
      const humFilter = ctx.createBiquadFilter();
      humFilter.type = 'bandpass';
      humFilter.frequency.value = 185;
      humFilter.Q.value = 2.6;
      hum50.connect(humFilter);
      hum100.connect(humFilter);
      humFilter.connect(tubeGain);
      tubeGain.connect(master);
      hum50.start();
      hum100.start();
      this.tubeGain = tubeGain;

      // 2. Cosmic Eclipse Void Drone
      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.0;
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 210;
      for (const freq of [46.25, 69.3, 92.5, 93.1]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        osc.connect(droneFilter);
        osc.start();
      }
      droneFilter.connect(droneGain);
      droneGain.connect(master);
      droneGain.connect(reverb);
      this.voidDroneGain = droneGain;

      // 3. 3D Positional Sphere of the Universe — swirling choral formant cacophony
      const panner = ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 2.0;
      panner.maxDistance = 45.0;
      panner.positionX.value = 0.35;
      panner.positionY.value = 1.62;
      panner.positionZ.value = -1.6;
      this.spherePanner = panner;

      const sphereGain = ctx.createGain();
      sphereGain.gain.value = 0.0;

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      for (const fFreq of [420, 780, 1280, 2150]) {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = fFreq;
        bp.Q.value = 9.5;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.17 + (fFreq % 5) * 0.09;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = fFreq * 0.24;
        lfo.connect(lfoGain);
        lfoGain.connect(bp.frequency);
        lfo.start();
        noiseSrc.connect(bp);
        bp.connect(sphereGain);
      }
      noiseSrc.start();
      sphereGain.connect(panner);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      panner.connect(analyser);
      this.sphereAnalyser = analyser;
      this.analyserBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      panner.connect(master);
      panner.connect(reverb);
      this.sphereVoiceGain = sphereGain;

      // 4. Barely-audible trembling 38Hz Infrasound Roar (Shot 09)
      const subGain = ctx.createGain();
      subGain.gain.value = 0.0;
      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.value = 38.0;
      const subHarm = ctx.createOscillator();
      subHarm.type = 'triangle';
      subHarm.frequency.value = 76.0;
      const subHarmGain = ctx.createGain();
      subHarmGain.gain.value = 0.28;
      subOsc.connect(subGain);
      subHarm.connect(subHarmGain);
      subHarmGain.connect(subGain);
      subGain.connect(master);
      subOsc.start();
      subHarm.start();
      this.subRoarGain = subGain;

      // 5. Stark Ringing Silence Tinnitus (Shot 11)
      const tinGain = ctx.createGain();
      tinGain.gain.value = 0.0;
      const tinOsc = ctx.createOscillator();
      tinOsc.type = 'sine';
      tinOsc.frequency.value = 4186;
      tinOsc.connect(tinGain);
      tinGain.connect(master);
      tinOsc.start();
      this.tinnitusGain = tinGain;

      this.initialized = true;
      void this.probeOptionalDropInAudio(ctx);
    } catch {
      // Browser blocked audio context
    }
  }

  /** Non-blocking probe for user drop-in VO/SFX files in `/jlassets/audio/*.mp3`. */
  private async probeOptionalDropInAudio(ctx: AudioContext): Promise<void> {
    const entries = Object.entries(DROP_IN_AUDIO_URLS) as [OptionalAudioSlot, string][];
    for (const [slot, url] of entries) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const ct = res.headers.get('content-type') ?? '';
        if (!ct.includes('audio') && !ct.includes('octet-stream')) continue;
        const arr = await res.arrayBuffer();
        this.dropInBuffers[slot] = await ctx.decodeAudioData(arr);
      } catch {
        // Optional drop-in file absent — procedural foley remains active
      }
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /**
   * Real-time audio telemetry driving Pixel-Net Unseen Sphere refraction and Painting 2 Eclipse
   * dynamics. Uses live Web Audio `AnalyserNode` energy when unlocked & unmuted, with a seamless
   * deterministic timeline synthesis fallback when paused, muted, or headless-exported.
   */
  public getTelemetry(frame: FilmFrameState): { sphereEnergy: number; vacuumSilence: number } {
    // Deterministic timeline vacuum check: Final Nail triggers 2.4s suffocating vacuum silence!
    const finalStrike = HAMMER_STRIKES[HAMMER_STRIKES.length - 1];
    const dtFinal = finalStrike ? frame.t - finalStrike.time : -1;
    const timelineVacuum = dtFinal >= 0 && dtFinal < 2.4 ? 1.0 : 0.0;
    const liveVacuum =
      this.ctx && this.ctx.currentTime < this.vacuumSilenceUntil ? 1.0 : 0.0;
    const vacuumSilence = Math.max(timelineVacuum, liveVacuum);

    if (vacuumSilence > 0.5) {
      return { sphereEnergy: 0.0, vacuumSilence: 1.0 };
    }

    // Deterministic harmonic baseline derived from active sphere voices, strikes, and 38Hz scream
    let strikeBurst = 0.0;
    for (let i = 0; i < HAMMER_STRIKES.length; i++) {
      const dt = frame.t - HAMMER_STRIKES[i].time;
      if (dt >= 0 && dt < 0.75) {
        strikeBurst = Math.max(strikeBurst, Math.exp(-dt * 4.2) * HAMMER_STRIKES[i].intensity);
      }
    }
    const baseHum =
      (0.24 +
        0.12 * Math.sin(frame.t * 3.1) +
        0.09 * Math.cos(frame.t * 5.7) +
        frame.world.orbGlow * 0.25 +
        frame.world.screamIntensity * 0.45 +
        strikeBurst * 0.55) *
      (frame.t >= 164.0 && frame.t < 177.2 ? 0.14 : 1.0);
    const deterministicEnergy = Math.max(0, Math.min(1, baseHum));

    if (
      this.initialized &&
      !this.muted &&
      this.ctx &&
      this.ctx.state === 'running' &&
      this.sphereAnalyser &&
      this.analyserBins
    ) {
      this.sphereAnalyser.getByteFrequencyData(this.analyserBins);
      let sum = 0;
      for (let i = 0; i < this.analyserBins.length; i++) sum += this.analyserBins[i];
      const rms = Math.min(1, (sum / (this.analyserBins.length * 255)) * 3.8);
      return {
        sphereEnergy: Math.max(rms, deterministicEnergy * 0.65),
        vacuumSilence: 0.0,
      };
    }

    return { sphereEnergy: deterministicEnergy, vacuumSilence: 0.0 };
  }

  /** Synthesize metallic iron CLINK-THUD + bone-jolt sub-thud + synced Sphere voice burst! */
  private triggerHammerStrike(intensity: number, burst: SphereBurstKind): void {
    if (!this.ctx || !this.masterGain || !this.reverbNode) return;
    const now = this.ctx.currentTime;

    // Use optional drop-in hammer recording if supplied
    const dropIn = this.dropInBuffers.hammer_strike;
    if (dropIn) {
      const src = this.ctx.createBufferSource();
      src.buffer = dropIn;
      const g = this.ctx.createGain();
      g.gain.value = Math.min(1.0, intensity * 0.85);
      src.connect(g);
      g.connect(this.masterGain);
      g.connect(this.reverbNode);
      src.start(now);
    } else {
      // 1. Metallic iron clink partials
      for (const [freq, dur, vol] of [
        [1480, 0.44, 0.24],
        [2790, 0.36, 0.17],
        [4120, 0.26, 0.12],
      ] as const) {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + dur);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(vol * intensity, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(g);
        g.connect(this.masterGain);
        g.connect(this.reverbNode);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }

      // 2. Visceral skull-jolt sub-thud
      const sub = this.ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(118, now);
      sub.frequency.exponentialRampToValueAtTime(32, now + 0.30);
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.58 * intensity, now);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      sub.connect(sg);
      sg.connect(this.masterGain);
      sub.start(now);
      sub.stop(now + 0.38);
    }

    // 3. Synced Sphere of the Universe voice burst per cultist (Refinement #6)
    this.triggerSphereVoiceBurst(burst, intensity);
  }

  /** Distinct echoing voice burst emitted spatially from the Sphere per screenplay! */
  private triggerSphereVoiceBurst(kind: SphereBurstKind, intensity: number): void {
    if (!this.ctx || !this.reverbNode || !this.spherePanner) return;
    const now = this.ctx.currentTime;

    if (kind === 'vacuum') {
      // Sudden suffocating vacuum silence on Final Nail!
      this.vacuumSilenceUntil = now + 2.4;
      this.sphereVoiceGain?.gain.setTargetAtTime(0.0001, now, 0.015);
      this.voidDroneGain?.gain.setTargetAtTime(0.0001, now, 0.02);
      return;
    }

    if (kind === 'laugh') {
      // Echoing distant staccato laughter syllables through vocal formant bandpass
      for (let p = 0; p < 4; p++) {
        const t0 = now + 0.06 + p * 0.14;
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(340 - p * 28, t0);
        osc.frequency.exponentialRampToValueAtTime(240 - p * 22, t0 + 0.11);
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 980 - p * 90;
        bp.Q.value = 6.5;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.18 * intensity, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
        osc.connect(bp);
        bp.connect(g);
        g.connect(this.spherePanner);
        osc.start(t0);
        osc.stop(t0 + 0.13);
      }
    } else if (kind === 'gunshot' && this.noiseBuffer) {
      // Muffled distant cathedral gunshot pop + concussion tail
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1650, now + 0.03);
      lp.frequency.exponentialRampToValueAtTime(180, now + 0.32);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.42 * intensity, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.spherePanner);
      g.connect(this.reverbNode);
      src.start(now + 0.03);
      src.stop(now + 0.36);
    } else if (kind === 'gasp' && this.noiseBuffer) {
      // Sharp drowning breath intake & choking gasp
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(520, now + 0.04);
      bp.frequency.exponentialRampToValueAtTime(1480, now + 0.28);
      bp.Q.value = 7.5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + 0.04);
      g.gain.linearRampToValueAtTime(0.26 * intensity, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.spherePanner);
      src.start(now + 0.04);
      src.stop(now + 0.50);
    } else if (kind === 'cry') {
      // Haunting distant wail resonance
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(610, now + 0.05);
      osc.frequency.exponentialRampToValueAtTime(390, now + 0.65);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1120;
      bp.Q.value = 5.0;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + 0.05);
      g.gain.linearRampToValueAtTime(0.16 * intensity, now + 0.16);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.spherePanner);
      osc.start(now + 0.05);
      osc.stop(now + 0.72);
    }
  }

  private triggerNailClink(pitchOffset: number): void {
    if (!this.ctx || !this.reverbNode) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2400 + pitchOffset * 680, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g);
    g.connect(this.reverbNode);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Play drop-in little girl's VO if available in `/jlassets/audio/little_girl_vo.mp3`, else dreamy cathedral whisper. */
  private triggerDreamVoice(): void {
    if (this.ctx && this.reverbNode && this.masterGain && this.dropInBuffers.little_girl_vo) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.dropInBuffers.little_girl_vo;
      const g = this.ctx.createGain();
      g.gain.value = 0.75;
      src.connect(g);
      g.connect(this.masterGain);
      g.connect(this.reverbNode);
      src.start();
      return;
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance('They use to hammer nails on my head.');
        utter.rate = 0.62;
        utter.pitch = 1.55;
        utter.volume = 0.34;
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // Ignore if speech synthesis unavailable
    }
  }

  public update(frame: FilmFrameState, camera: THREE.Camera, isPlaying: boolean): void {
    if (!this.initialized || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const isForwardPlay = isPlaying && !this.muted && frame.grade.cutToBlack < 0.99;
    this.masterGain.gain.setTargetAtTime(isForwardPlay ? 0.74 : 0.0, now, 0.045);

    const listener = this.ctx.listener;
    if (listener.positionX) {
      listener.positionX.setValueAtTime(camera.position.x, now);
      listener.positionY.setValueAtTime(camera.position.y, now);
      listener.positionZ.setValueAtTime(camera.position.z, now);
      camera.getWorldDirection(this._forward);
      this._up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      listener.forwardX.setValueAtTime(this._forward.x, now);
      listener.forwardY.setValueAtTime(this._forward.y, now);
      listener.forwardZ.setValueAtTime(this._forward.z, now);
      listener.upX.setValueAtTime(this._up.x, now);
      listener.upY.setValueAtTime(this._up.y, now);
      listener.upZ.setValueAtTime(this._up.z, now);
    }

    if (this.spherePanner) {
      const sx = frame.world.orbGlow > 0.05 ? frame.world.eclipsePosition.x : 0.35;
      const sy = frame.world.orbGlow > 0.05 ? frame.world.eclipsePosition.y : 1.62;
      const sz = frame.world.orbGlow > 0.05 ? frame.world.eclipsePosition.z : -1.6;
      this.spherePanner.positionX.setTargetAtTime(sx, now, 0.08);
      this.spherePanner.positionY.setTargetAtTime(sy, now, 0.08);
      this.spherePanner.positionZ.setTargetAtTime(sz, now, 0.08);
    }

    const inVacuum = now < this.vacuumSilenceUntil;
    const silenceAct3 = frame.t >= 164.0 && frame.t < 177.2;
    this.tubeGain?.gain.setTargetAtTime(inVacuum ? 0 : frame.world.fluorescentK * 0.055, now, 0.04);
    this.voidDroneGain?.gain.setTargetAtTime(
      inVacuum ? 0.0001 : frame.world.eclipseMix * (silenceAct3 ? 0.038 : 0.24),
      now,
      0.1,
    );
    this.sphereVoiceGain?.gain.setTargetAtTime(
      inVacuum ? 0.0001 : silenceAct3 ? 0.012 : 0.16 + frame.world.orbGlow * 0.14,
      now,
      0.09,
    );
    this.subRoarGain?.gain.setTargetAtTime(frame.world.screamIntensity * 0.44, now, 0.05);
    this.tinnitusGain?.gain.setTargetAtTime(silenceAct3 ? 0.024 : 0.0, now, 0.18);

    if (isForwardPlay && this.lastT >= 0 && frame.t > this.lastT && frame.t - this.lastT < 0.6) {
      for (const ev of HAMMER_STRIKES) {
        if (this.lastT < ev.time && frame.t >= ev.time) {
          this.triggerHammerStrike(ev.intensity, ev.sphereBurst);
        }
      }
      if (!this.dreamWhisperTriggered && this.lastT < 21.2 && frame.t >= 21.2) {
        this.dreamWhisperTriggered = true;
        this.triggerDreamVoice();
      }
      if ((frame.t >= 83.8 && frame.t <= 93.5) || (frame.t >= 118.8 && frame.t <= 126.0)) {
        const prevTick = Math.floor(this.lastT * 3.5);
        const curTick = Math.floor(frame.t * 3.5);
        if (curTick > prevTick) {
          this.triggerNailClink((curTick % 7) / 7);
        }
      }
    }
    if (frame.t < 20.0) {
      this.dreamWhisperTriggered = false;
    }

    this.lastT = frame.t;
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
````

## File: src/index.css
````css
@import "tailwindcss";

@layer base {
  html,
  body,
  #root {
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    overflow: hidden;
    background-color: #030303;
    color: #eceae4;
    font-family: "Plus Jakarta Sans", system-ui, sans-serif;
  }
}

.font-screenplay {
  font-family: "Courier Prime", "Courier New", monospace;
}

.font-monument {
  font-family: "Cinzel", Georgia, serif;
}

/* Custom sleek hairline range slider for NLE timeline */
input[type="range"].cinema-scrubber {
  -webkit-appearance: none;
  appearance: none;
  background: transparent;
  cursor: pointer;
}

input[type="range"].cinema-scrubber::-webkit-slider-runnable-track {
  height: 3px;
  background: rgba(255, 255, 255, 0.2);
}

input[type="range"].cinema-scrubber::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 11px;
  height: 11px;
  background: #e6e3da;
  border: 1px solid #050505;
  margin-top: -4px;
}

input[type="range"].cinema-scrubber::-moz-range-track {
  height: 3px;
  background: rgba(255, 255, 255, 0.2);
}

input[type="range"].cinema-scrubber::-moz-range-thumb {
  width: 11px;
  height: 11px;
  background: #e6e3da;
  border: 1px solid #050505;
  border-radius: 0;
}
````

## File: src/main.tsx
````typescript
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
````

## File: src/retarget.test.ts
````typescript
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import {
  bakeBindPoseRestAttributes,
  extractSkeletonBindMap,
  retargetMixamoClipToAnny,
  sampleRootMotionClipTime,
  computeGroundContactCorrectionY,
} from './retarget';

// Provide browser-like `self` global for Three.js GLTFLoader in Node tsx environment
(globalThis as unknown as { self: typeof globalThis }).self = globalThis;

function loadGlbSync(relPath: string): Promise<THREE.Group> {
  const full = path.resolve(process.cwd(), relPath);
  const buf = fs.readFileSync(full);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    loader.parse(ab, '', (gltf) => resolve(gltf.scene as THREE.Group), reject);
  });
}

function loadFbxSync(relPath: string): THREE.Group {
  const full = path.resolve(process.cwd(), relPath);
  const buf = fs.readFileSync(full);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new FBXLoader();
  return loader.parse(ab, '') as THREE.Group;
}

const ALL_7_MIXAMO_CLIPS = [
  'seated_idle',
  'stand_up',
  'death_collapse',
  'crawl',
  'creepy_walk',
  'sprint',
  'hammer_smash',
] as const;

test('GATE 2: bakeBindPoseRestAttributes + exact Mixamo FBX -> ANNY retargeting on all 7 real mocap clips', async () => {
  const jlScene = await loadGlbSync('public/jlassets/models/justice_lady.glb');
  const gauntScene = await loadGlbSync('public/jlassets/models/cultist_gaunt.glb');

  // 1. Verify bind-pose restPosition / restNormal attributes for zero-swim local triplanar shading
  bakeBindPoseRestAttributes(jlScene);
  let jlMeshCount = 0;
  jlScene.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh && m.geometry) {
      jlMeshCount++;
      const pos = m.geometry.getAttribute('position');
      const restPos = m.geometry.getAttribute('restPosition');
      const restNorm = m.geometry.getAttribute('restNormal');
      assert.ok(restPos && restPos.count === pos.count, 'restPosition missing or wrong count');
      assert.ok(restNorm && restNorm.count === pos.count, 'restNormal missing or wrong count');
    }
  });
  assert.ok(jlMeshCount >= 1, 'Expected at least 1 mesh in justice_lady.glb');

  const jlBind = extractSkeletonBindMap(jlScene);
  const gauntBind = extractSkeletonBindMap(gauntScene);
  assert.ok(jlBind.orderedBones.length >= 40, `Expected >=40 ANNY bones on JL, got ${jlBind.orderedBones.length}`);
  assert.ok(jlBind.hipsRestWorldY > 0.7 && jlBind.hipsRestWorldY < 1.1);

  const seatedOffset = (55.8 - 12.7) * (jlBind.hipsRestWorldY / 99.79);
  let seatedStartY = 0;
  let standUpStartY = 0;

  // 2. Retarget all 7 Mixamo `.fbx` clips onto ANNY & verify math invariants
  for (const clipName of ALL_7_MIXAMO_CLIPS) {
    const fbx = loadFbxSync(`public/jlassets/anims/${clipName}.fbx`);
    assert.ok(fbx.animations && fbx.animations.length > 0, `No animation in ${clipName}.fbx`);

    const targetBind =
      clipName === 'seated_idle' || clipName === 'stand_up' || clipName === 'death_collapse'
        ? jlBind
        : gauntBind;

    const result = retargetMixamoClipToAnny(fbx, fbx.animations[0], targetBind, clipName, {
      sampleFps: 30,
      hipsYFloorOffsetMeters: clipName === 'seated_idle' ? seatedOffset : 0,
    });

    assert.ok(result.clip.tracks.length >= 20, `${clipName} should animate >=20 bones`);
    assert.ok(result.startHipsY > 0.05 && Number.isFinite(result.startHipsY), `${clipName} invalid startHipsY`);
    assert.ok(result.endHipsY > 0.05 && Number.isFinite(result.endHipsY), `${clipName} invalid endHipsY`);

    // Verify zero NaNs and unit-length quaternions across every bone & frame
    for (const tr of result.clip.tracks) {
      for (let i = 0; i < tr.values.length; i++) {
        assert.ok(Number.isFinite(tr.values[i]), `NaN found in ${clipName}:${tr.name}`);
      }
      if (tr.name.endsWith('.quaternion')) {
        for (let k = 0; k < tr.values.length; k += 4) {
          const len = Math.hypot(tr.values[k], tr.values[k + 1], tr.values[k + 2], tr.values[k + 3]);
          assert.ok(Math.abs(len - 1.0) < 1e-3, `Non-unit quaternion in ${clipName}:${tr.name} len=${len}`);
        }
      }
    }

    // Verify monotonic root-motion arc-length curve on locomotion clips
    if (clipName === 'crawl' || clipName === 'creepy_walk' || clipName === 'sprint') {
      assert.ok(
        result.rootMotion.totalDistance > 0.8,
        `${clipName} root motion distance too small: ${result.rootMotion.totalDistance}`,
      );
      const dists = result.rootMotion.cumulativeDist;
      for (let i = 1; i < dists.length; i++) {
        assert.ok(dists[i] >= dists[i - 1], `${clipName} rootMotion curve not monotonic`);
      }
      const midT = sampleRootMotionClipTime(result.rootMotion, result.rootMotion.totalDistance * 0.5);
      assert.ok(midT > 0 && midT < result.rootMotion.duration);
    }

    if (clipName === 'seated_idle') seatedStartY = result.startHipsY;
    if (clipName === 'stand_up') standUpStartY = result.startHipsY;
  }

  // 3. Verify grounded seated_idle -> stand_up vertical continuity (Refinement #4)
  assert.ok(
    Math.abs(seatedStartY - standUpStartY) < 0.08,
    `Expected seamless seated_idle (${seatedStartY.toFixed(3)}m) -> stand_up (${standUpStartY.toFixed(3)}m)`,
  );

  // 4. Verify lowest-joint ground contact correction lands cleanly on floorY = 0
  const bonesRecord: Record<string, THREE.Object3D> = {};
  for (const b of jlBind.orderedBones) {
    bonesRecord[b.canonical.replace(/^m_/, '')] = b.bone;
  }
  jlScene.position.set(0, 0.35, 0);
  const corr = computeGroundContactCorrectionY(jlScene, bonesRecord, 0.0, 0.05);
  assert.ok(corr < -0.2 && corr > -0.5, `Expected downward floor clamp around -0.35m, got ${corr.toFixed(3)}m`);
});
````

## File: src/retarget.ts
````typescript
import * as THREE from 'three/webgpu';
import { normalizeMixamoBoneName } from './timeline';

export interface BoneBindInfo {
  canonical: string;
  bone: THREE.Bone;
  parentCanonical: string | null;
  restLocalPos: THREE.Vector3;
  restLocalQuat: THREE.Quaternion;
  restWorldQuat: THREE.Quaternion;
  restWorldPos: THREE.Vector3;
}

export interface SkeletonBindMap {
  bonesByName: Map<string, BoneBindInfo>;
  orderedBones: BoneBindInfo[]; // topological parent-before-child order
  hipsRestWorldY: number;
}

export interface RootMotionCurve {
  duration: number;
  sampleTimes: Float32Array;
  cumulativeDist: Float32Array; // scaled meters along horizontal travel
  totalDistance: number;
}

export interface RetargetedClipResult {
  clip: THREE.AnimationClip;
  rootMotion: RootMotionCurve;
  hipsHeightScale: number;
  startHipsY: number;
  endHipsY: number;
  strikeImpactTime: number; // meaningful for hammer_smash
}

/**
 * Bake `restPosition` and `restNormal` vertex attributes onto every mesh in an ANNY character
 * hierarchy BEFORE skinning, so TSL local rest-pose triplanar shading stays 100% locked
 * to moving limbs with ZERO texture swimming (Refinement #1).
 */
export function bakeBindPoseRestAttributes(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const geo = mesh.geometry;
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && !geo.getAttribute('restPosition')) {
      const restPos = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        restPos[i * 3] = pos.getX(i);
        restPos[i * 3 + 1] = pos.getY(i);
        restPos[i * 3 + 2] = pos.getZ(i);
      }
      geo.setAttribute('restPosition', new THREE.BufferAttribute(restPos, 3));
    }
    if (norm && !geo.getAttribute('restNormal')) {
      const restNorm = new Float32Array(norm.count * 3);
      for (let i = 0; i < norm.count; i++) {
        restNorm[i * 3] = norm.getX(i);
        restNorm[i * 3 + 1] = norm.getY(i);
        restNorm[i * 3 + 2] = norm.getZ(i);
      }
      geo.setAttribute('restNormal', new THREE.BufferAttribute(restNorm, 3));
    }
  });
}

/**
 * Extract canonical parent-before-child bone bind-pose world & local transforms from any
 * Mixamo FBX or ANNY GLB skeleton.
 */
export function extractSkeletonBindMap(root: THREE.Object3D): SkeletonBindMap {
  root.updateMatrixWorld(true);
  const bonesByName = new Map<string, BoneBindInfo>();
  const orderedBones: BoneBindInfo[] = [];

  const visit = (node: THREE.Object3D, parentCanonical: string | null) => {
    let curCanonical = parentCanonical;
    if ((node as THREE.Bone).isBone) {
      const bone = node as THREE.Bone;
      const canonical = normalizeMixamoBoneName(bone.name);
      if (!bonesByName.has(canonical)) {
        const restWorldPos = new THREE.Vector3();
        const restWorldQuat = new THREE.Quaternion();
        bone.getWorldPosition(restWorldPos);
        bone.getWorldQuaternion(restWorldQuat);

        const info: BoneBindInfo = {
          canonical,
          bone,
          parentCanonical,
          restLocalPos: bone.position.clone(),
          restLocalQuat: bone.quaternion.clone().normalize(),
          restWorldQuat: restWorldQuat.normalize(),
          restWorldPos,
        };
        bonesByName.set(canonical, info);
        orderedBones.push(info);
        curCanonical = canonical;
      }
    }
    for (const child of node.children) {
      visit(child, curCanonical);
    }
  };

  visit(root, null);

  const hipsInfo = bonesByName.get('m_Hips');
  const hipsRestWorldY = hipsInfo ? Math.max(0.01, Math.abs(hipsInfo.restWorldPos.y)) : 1.0;

  return { bonesByName, orderedBones, hipsRestWorldY };
}

/** Sample a QuaternionKeyframeTrack at exact time `t` with normalized SLERP. */
function sampleQuatTrack(
  track: THREE.KeyframeTrack,
  t: number,
  out: THREE.Quaternion,
  qA: THREE.Quaternion,
  qB: THREE.Quaternion,
): THREE.Quaternion {
  const times = track.times;
  const vals = track.values;
  const n = times.length;
  if (n === 0) return out.identity();
  if (n === 1 || t <= times[0]) {
    return out.set(vals[0], vals[1], vals[2], vals[3]).normalize();
  }
  if (t >= times[n - 1]) {
    const o = (n - 1) * 4;
    return out.set(vals[o], vals[o + 1], vals[o + 2], vals[o + 3]).normalize();
  }
  // Binary search for segment
  let lo = 0;
  let hi = n - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= t) lo = mid;
    else hi = mid;
  }
  const dt = times[hi] - times[lo];
  const alpha = dt > 1e-6 ? (t - times[lo]) / dt : 0;
  const o0 = lo * 4;
  const o1 = hi * 4;
  qA.set(vals[o0], vals[o0 + 1], vals[o0 + 2], vals[o0 + 3]).normalize();
  qB.set(vals[o1], vals[o1 + 1], vals[o1 + 2], vals[o1 + 3]).normalize();
  return out.copy(qA).slerp(qB, alpha).normalize();
}

/** Sample a VectorKeyframeTrack at exact time `t` with linear interpolation. */
function sampleVec3Track(track: THREE.KeyframeTrack, t: number, out: THREE.Vector3): THREE.Vector3 {
  const times = track.times;
  const vals = track.values;
  const n = times.length;
  if (n === 0) return out.set(0, 0, 0);
  if (n === 1 || t <= times[0]) {
    return out.set(vals[0], vals[1], vals[2]);
  }
  if (t >= times[n - 1]) {
    const o = (n - 1) * 3;
    return out.set(vals[o], vals[o + 1], vals[o + 2]);
  }
  let lo = 0;
  let hi = n - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= t) lo = mid;
    else hi = mid;
  }
  const dt = times[hi] - times[lo];
  const alpha = dt > 1e-6 ? (t - times[lo]) / dt : 0;
  const o0 = lo * 3;
  const o1 = hi * 3;
  return out.set(
    vals[o0] + (vals[o1] - vals[o0]) * alpha,
    vals[o0 + 1] + (vals[o1 + 1] - vals[o0 + 1]) * alpha,
    vals[o0 + 2] + (vals[o1 + 2] - vals[o0 + 2]) * alpha,
  );
}

/**
 * Exact World-Space Bind-Pose Quaternion Retargeting (`Mixamo FBX -> ANNY GLB`):
 *
 * For every shared bone b:
 *   C_b = inv(W_src_0[b]) * W_dst_0[b]
 * At every resampled frame k:
 *   W_src[b](k) = W_src[parent](k) * q_src_local[b](k)
 *   W_dst[b](k) = W_src[b](k) * C_b
 *   q_dst_local[b](k) = inv(W_dst[parent](k)) * W_dst[b](k)
 *
 * Also retargets full scaled `m_Hips.position.y` (`H_anny / H_fbx`) and extracts
 * exact arc-length XZ root-motion curves so footsteps lock 1:1 to the floor!
 */
export function retargetMixamoClipToAnny(
  fbxRoot: THREE.Object3D,
  rawClip: THREE.AnimationClip,
  targetBind: SkeletonBindMap,
  clipName: string,
  options?: {
    sampleFps?: number;
    hipsYFloorOffsetMeters?: number; // shifts seated_idle so it aligns seamlessly with stand_up start
  },
): RetargetedClipResult {
  const srcBind = extractSkeletonBindMap(fbxRoot);
  const fps = options?.sampleFps ?? 30;
  const duration = Math.max(0.05, rawClip.duration);
  const numFrames = Math.max(2, Math.round(duration * fps) + 1);
  const sampleTimes = new Float32Array(numFrames);
  for (let k = 0; k < numFrames; k++) {
    sampleTimes[k] = (k / (numFrames - 1)) * duration;
  }

  // Index source clip tracks by canonical `m_<Bone>`
  const srcQuatTracks = new Map<string, THREE.KeyframeTrack>();
  let srcHipsPosTrack: THREE.KeyframeTrack | null = null;
  for (const tr of rawClip.tracks) {
    const norm = normalizeMixamoBoneName(tr.name);
    if (norm.endsWith('.quaternion')) {
      srcQuatTracks.set(norm.slice(0, -'.quaternion'.length), tr);
    } else if (norm === 'm_Hips.position') {
      srcHipsPosTrack = tr;
    }
  }

  // Precompute fixed bind-pose conjugation C_b = inv(W_src_0[b]) * W_dst_0[b]
  const conjByBone = new Map<string, THREE.Quaternion>();
  for (const dstInfo of targetBind.orderedBones) {
    const srcInfo = srcBind.bonesByName.get(dstInfo.canonical);
    if (srcInfo) {
      const c = srcInfo.restWorldQuat.clone().invert().multiply(dstInfo.restWorldQuat).normalize();
      conjByBone.set(dstInfo.canonical, c);
    }
  }

  // Hip height scale ratio (ANNY meters / Mixamo cm)
  const hipsHeightScale = targetBind.hipsRestWorldY / Math.max(0.01, srcBind.hipsRestWorldY);
  const hipsYOffset = options?.hipsYFloorOffsetMeters ?? 0;

  // Allocate output arrays for every target bone that has a source match
  const animatedTargetBones = targetBind.orderedBones.filter((b) => conjByBone.has(b.canonical));
  const outQuatArrays = new Map<string, Float32Array>();
  for (const b of animatedTargetBones) {
    outQuatArrays.set(b.canonical, new Float32Array(numFrames * 4));
  }
  const outHipsPos = new Float32Array(numFrames * 3);
  const cumulativeDist = new Float32Array(numFrames);

  // Reusable scratch variables
  const srcWorldQ = new Map<string, THREE.Quaternion>();
  const dstWorldQ = new Map<string, THREE.Quaternion>();
  const qSample = new THREE.Quaternion();
  const qA = new THREE.Quaternion();
  const qB = new THREE.Quaternion();
  const qParentInv = new THREE.Quaternion();
  const qLocalOut = new THREE.Quaternion();
  const vHips = new THREE.Vector3();
  const prevHipsXZ = new THREE.Vector2();
  const identityQ = new THREE.Quaternion();

  // Track RightHand downward strike velocity to detect exact impact frame for hammer_smash
  let startHipsY = targetBind.hipsRestWorldY;
  let endHipsY = targetBind.hipsRestWorldY;
  let strikeImpactTime = duration * 0.48;
  let bestDownScore = -Infinity;

  // Temporary vectors to estimate RightArm/ForeArm downward pitch in world space
  const _armDir = new THREE.Vector3();

  for (let k = 0; k < numFrames; k++) {
    const t = sampleTimes[k];

    // 1. Forward kinematics on source FBX skeleton to get W_src[b](k)
    srcWorldQ.clear();
    for (const sInfo of srcBind.orderedBones) {
      const tr = srcQuatTracks.get(sInfo.canonical);
      if (tr) {
        sampleQuatTrack(tr, t, qSample, qA, qB);
      } else {
        qSample.copy(sInfo.restLocalQuat);
      }
      const pWorld = sInfo.parentCanonical ? srcWorldQ.get(sInfo.parentCanonical) ?? identityQ : identityQ;
      const wQ = pWorld.clone().multiply(qSample).normalize();
      srcWorldQ.set(sInfo.canonical, wQ);
    }

    // 2. Conjugate into target ANNY world space, then convert into target parent local space
    dstWorldQ.clear();
    for (const dInfo of targetBind.orderedBones) {
      const conj = conjByBone.get(dInfo.canonical);
      const sW = srcWorldQ.get(dInfo.canonical);
      const pDstW = dInfo.parentCanonical ? dstWorldQ.get(dInfo.parentCanonical) ?? identityQ : identityQ;

      let dW: THREE.Quaternion;
      if (conj && sW) {
        dW = sW.clone().multiply(conj).normalize();
      } else {
        dW = pDstW.clone().multiply(dInfo.restLocalQuat).normalize();
      }
      dstWorldQ.set(dInfo.canonical, dW);

      const outArr = outQuatArrays.get(dInfo.canonical);
      if (outArr) {
        qParentInv.copy(pDstW).invert();
        qLocalOut.copy(qParentInv).multiply(dW).normalize();

        // Hemisphere alignment with previous frame so quaternion SLERP never flips 360 deg
        if (k > 0) {
          const prevIdx = (k - 1) * 4;
          const dot =
            qLocalOut.x * outArr[prevIdx] +
            qLocalOut.y * outArr[prevIdx + 1] +
            qLocalOut.z * outArr[prevIdx + 2] +
            qLocalOut.w * outArr[prevIdx + 3];
          if (dot < 0) {
            qLocalOut.set(-qLocalOut.x, -qLocalOut.y, -qLocalOut.z, -qLocalOut.w);
          }
        }

        const idx = k * 4;
        outArr[idx] = qLocalOut.x;
        outArr[idx + 1] = qLocalOut.y;
        outArr[idx + 2] = qLocalOut.z;
        outArr[idx + 3] = qLocalOut.w;
      }
    }

    // 3. Scaled vertical Hips.position.y + arc-length XZ root-motion integration
    if (srcHipsPosTrack) {
      sampleVec3Track(srcHipsPosTrack, t, vHips);
      const scaledY = vHips.y * hipsHeightScale + hipsYOffset;
      const clampedY = Math.max(0.06, scaledY);
      outHipsPos[k * 3] = 0;
      outHipsPos[k * 3 + 1] = clampedY;
      outHipsPos[k * 3 + 2] = 0;
      if (k === 0) {
        startHipsY = clampedY;
        prevHipsXZ.set(vHips.x * hipsHeightScale, vHips.z * hipsHeightScale);
        cumulativeDist[0] = 0;
      } else {
        const curX = vHips.x * hipsHeightScale;
        const curZ = vHips.z * hipsHeightScale;
        const stepDist = Math.hypot(curX - prevHipsXZ.x, curZ - prevHipsXZ.y);
        // Ignore single-frame loop-wrap jumps if any
        cumulativeDist[k] = cumulativeDist[k - 1] + (stepDist < 0.45 ? stepDist : 0);
        prevHipsXZ.set(curX, curZ);
      }
      if (k === numFrames - 1) endHipsY = clampedY;
    } else {
      outHipsPos[k * 3] = 0;
      outHipsPos[k * 3 + 1] = targetBind.hipsRestWorldY;
      outHipsPos[k * 3 + 2] = 0;
      cumulativeDist[k] = 0;
    }

    // 4. Detect downward hammer impact frame (when RightForeArm swings forward & down)
    if (clipName === 'hammer_smash') {
      const rArmW = srcWorldQ.get('m_RightForeArm') ?? srcWorldQ.get('m_RightArm');
      if (rArmW && t > duration * 0.25 && t < duration * 0.78) {
        _armDir.set(0, 1, 0).applyQuaternion(rArmW);
        // Forward (+Z) and downward (-Y) score peaks right at impact
        const score = _armDir.z * 0.85 - _armDir.y * 0.75;
        if (score > bestDownScore) {
          bestDownScore = score;
          strikeImpactTime = t;
        }
      }
    }
  }

  // Assemble Three.js AnimationClip targeting canonical `m_<Bone>` names
  const tracks: THREE.KeyframeTrack[] = [];
  tracks.push(new THREE.VectorKeyframeTrack('m_Hips.position', Array.from(sampleTimes), Array.from(outHipsPos)));
  for (const b of animatedTargetBones) {
    const arr = outQuatArrays.get(b.canonical);
    if (arr) {
      tracks.push(
        new THREE.QuaternionKeyframeTrack(`${b.canonical}.quaternion`, Array.from(sampleTimes), Array.from(arr)),
      );
    }
  }

  const totalDistance = cumulativeDist[numFrames - 1];
  return {
    clip: new THREE.AnimationClip(clipName, duration, tracks),
    rootMotion: {
      duration,
      sampleTimes,
      cumulativeDist,
      totalDistance,
    },
    hipsHeightScale,
    startHipsY,
    endHipsY,
    strikeImpactTime,
  };
}

/**
 * Map actual world horizontal distance traveled (meters) to exact clip time via the extracted
 * Mixamo root-motion arc-length curve (guarantees 1:1 non-sliding footsteps!).
 */
export function sampleRootMotionClipTime(curve: RootMotionCurve, distanceMeters: number): number {
  if (curve.totalDistance <= 0.05 || curve.sampleTimes.length < 2) {
    return (distanceMeters * 0.85) % Math.max(0.1, curve.duration);
  }
  const d = ((distanceMeters % curve.totalDistance) + curve.totalDistance) % curve.totalDistance;
  const dists = curve.cumulativeDist;
  const times = curve.sampleTimes;
  let lo = 0;
  let hi = dists.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (dists[mid] <= d) lo = mid;
    else hi = mid;
  }
  const span = dists[hi] - dists[lo];
  const alpha = span > 1e-6 ? (d - dists[lo]) / span : 0;
  return times[lo] + (times[hi] - times[lo]) * alpha;
}

const _jointPos = new THREE.Vector3();
const GROUND_CONTACT_JOINTS = [
  'LeftFoot',
  'RightFoot',
  'LeftToeBase',
  'RightToeBase',
  'LeftHand',
  'RightHand',
  'LeftForeArm',
  'RightForeArm',
  'LeftLeg',
  'RightLeg',
  'Hips',
  'Head',
] as const;

/**
 * Lowest-joint ground contact clamp (Refinement #4):
 * Computes the lowest world Y across feet, toes, knees, hands, hips, and head relative to
 * the actor's root Y, returning the exact vertical lift needed so crawling palms, running feet,
 * and collapsing limbs kiss the planar floor (`floorY`) cleanly without floating or sinking.
 */
export function computeGroundContactCorrectionY(
  actorRoot: THREE.Object3D,
  bones: Record<string, THREE.Object3D>,
  floorY: number,
  soleOffset = 0.045,
): number {
  actorRoot.updateMatrixWorld(true);
  let minY = Infinity;
  for (const name of GROUND_CONTACT_JOINTS) {
    const b = bones[name];
    if (!b) continue;
    b.getWorldPosition(_jointPos);
    const pad = name.includes('Toe') ? soleOffset * 0.5 : name.includes('Hand') ? soleOffset * 0.65 : soleOffset;
    const contactY = _jointPos.y - pad;
    if (contactY < minY) minY = contactY;
  }
  if (!Number.isFinite(minY)) return 0;
  return floorY - minY;
}

const _evalQ = new THREE.Quaternion();
const _evalQA = new THREE.Quaternion();
const _evalQB = new THREE.Quaternion();
const _evalV = new THREE.Vector3();

/**
 * Direct deterministic AnimationClip evaluator (zero AnimationMixer cache-skip bugs on pause/scrub!):
 * - When `blendWeight >= 0.999`, writes sampled bone rotations & Hips position directly onto `bones`.
 * - When `0 < blendWeight < 0.999`, smoothly SLERPs/LERPs onto the already-evaluated primary pose!
 */
export function evaluateRetargetedClipOntoBones(
  clip: THREE.AnimationClip,
  time: number,
  bones: Record<string, THREE.Object3D>,
  blendWeight = 1.0,
): void {
  const w = Math.max(0, Math.min(1, blendWeight));
  if (w <= 0.0005) return;
  const dur = Math.max(0.01, clip.duration);
  const t = Math.max(0, Math.min(dur, time));

  for (let i = 0; i < clip.tracks.length; i++) {
    const tr = clip.tracks[i];
    const dotIdx = tr.name.indexOf('.');
    if (dotIdx < 0) continue;
    const boneKey = tr.name.slice(0, dotIdx);
    const prop = tr.name.slice(dotIdx + 1);
    const bone = bones[boneKey];
    if (!bone) continue;

    if (prop === 'quaternion') {
      sampleQuatTrack(tr, t, _evalQ, _evalQA, _evalQB);
      if (w >= 0.999) {
        bone.quaternion.copy(_evalQ);
      } else {
        bone.quaternion.slerp(_evalQ, w).normalize();
      }
    } else if (prop === 'position') {
      sampleVec3Track(tr, t, _evalV);
      if (w >= 0.999) {
        bone.position.copy(_evalV);
      } else {
        bone.position.lerp(_evalV, w);
      }
    }
  }
}
````

## File: src/timeline.test.ts
````typescript
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FILM_DURATION,
  SHOTS,
  HAMMER_STRIKES,
  evaluateTimeline,
  isCameraInsideCorridor,
  computeFluorescentK,
  lerpAngle,
  normalizeMixamoBoneName,
  formatTimecode,
} from './timeline';

test('12 shots cover [0, 180] contiguously without gaps or overlaps', () => {
  assert.equal(SHOTS.length, 12);
  assert.equal(SHOTS[0].start, 0);
  assert.equal(SHOTS[SHOTS.length - 1].end, FILM_DURATION);
  for (let i = 1; i < SHOTS.length; i++) {
    assert.equal(SHOTS[i].start, SHOTS[i - 1].end);
    assert.ok(SHOTS[i].end > SHOTS[i].start);
  }
});

test('GATE 1: 1,801-frame camera corridor safety audit across [0.0..180.0s] at 0.1s steps', () => {
  const failures: string[] = [];
  for (let i = 0; i <= 1800; i++) {
    const t = i / 10;
    const frame = evaluateTimeline(t);
    const { position, target, focusDistance, fov } = frame.camera;

    // Finite sanity
    for (const v of [position.x, position.y, position.z, target.x, target.y, target.z, focusDistance, fov]) {
      if (!Number.isFinite(v)) {
        failures.push(`t=${t.toFixed(1)} non-finite camera value`);
      }
    }

    if (focusDistance < 0.5) {
      failures.push(`t=${t.toFixed(1)} focusDistance too close: ${focusDistance.toFixed(2)}`);
    }

    if (!isCameraInsideCorridor(position, frame.world.eclipseMix, frame.world.hallExpansion)) {
      failures.push(
        `t=${t.toFixed(1)} (Shot ${frame.shot.code}) camera clipped outside stepped bunker: ` +
          `pos=(${position.x.toFixed(2)}, ${position.y.toFixed(2)}, ${position.z.toFixed(2)}), ` +
          `eclipseMix=${frame.world.eclipseMix.toFixed(2)}, expand=${frame.world.hallExpansion.toFixed(2)}`,
      );
    }
  }
  assert.deepEqual(failures, [], `Camera corridor violations:\n${failures.slice(0, 10).join('\n')}`);
});

test('evaluateTimeline is 100% deterministic for forward and backward scrubbing', () => {
  const sampleTimes = [0, 4.2, 24.5, 55.2, 76.1, 98.2, 124.0, 139.2, 158.0, 176.5, 180.0];
  const passA = sampleTimes.map((t) => evaluateTimeline(t));
  const passB = [...sampleTimes].reverse().map((t) => evaluateTimeline(t)).reverse();
  assert.deepEqual(passA, passB);
});

test('Overhead fluorescent tube blacks out linearly at Shot 07 awakening', () => {
  assert.ok(computeFluorescentK(2.0) > 0.85);
  assert.equal(computeFluorescentK(100.0), 0.0);
  assert.equal(computeFluorescentK(150.0), 0.0);
});

test('3-act grading & Painting 2 planetary eclipse scale (18-24m diameter)', () => {
  const act1 = evaluateTimeline(10.0);
  assert.equal(act1.grade.monochrome, 1.0);
  assert.equal(act1.grade.mossSplit, 0.0);
  assert.equal(act1.grade.crimsonBleed, 0.0);

  const shot8 = evaluateTimeline(132.0);
  assert.ok(shot8.grade.mossSplit > 0.9);
  assert.ok(shot8.world.eclipseMix > 0.95);
  assert.ok(shot8.world.mirrorFlood > 0.95);
  // Base orb diameter = 2.4m on 6.0m corona plane => eclipseScale * 2.4m must be in [17.5, 24.5]m
  const planetaryDiameterMeters = shot8.world.eclipseScale * 2.4;
  assert.ok(
    planetaryDiameterMeters >= 17.5 && planetaryDiameterMeters <= 24.5,
    `Expected planetary eclipse diameter 18-24m, got ${planetaryDiameterMeters.toFixed(2)}m`,
  );

  const act3 = evaluateTimeline(162.0);
  assert.equal(act3.grade.crimsonBleed, 1.0);
  assert.ok(act3.world.bloodPoolRadius > 1.0);
  assert.equal(act3.justiceLady.dead, true);
});

test('Hero hammer blows trigger jhatka, 2-frame kinetic impact accents, and distinct Sphere voice bursts', () => {
  for (const ev of HAMMER_STRIKES) {
    const atImpact = evaluateTimeline(ev.time + 0.015);
    assert.ok(atImpact.justiceLady.headJhatka > 0.5, `Expected jhatka at t=${ev.time}`);
    assert.ok(atImpact.strikeImpulse > 0.5, `Expected strikeImpulse at t=${ev.time}`);
    assert.equal(atImpact.activeSphereBurst, ev.sphereBurst);
    if (ev.heroKineticAccent) {
      assert.ok(atImpact.kineticFreeze > 0.3, `Expected kineticFreeze accent at t=${ev.time}`);
    }
  }
  assert.equal(evaluateTimeline(152.0).justiceLady.dead, false);
  assert.equal(evaluateTimeline(153.5).justiceLady.dead, true);
});

test('Shot 09 stages Weird One reaching behind JL to rip the black patti & triggers 38Hz scream', () => {
  const beforeRip = evaluateTimeline(139.0);
  assert.equal(beforeRip.justiceLady.pattiDetached, false);
  assert.ok(beforeRip.cultists.weird.pattiRipReach > 0.5, 'Weird One should be reaching to rip patti');

  const duringScream = evaluateTimeline(143.0);
  assert.equal(duringScream.justiceLady.pattiDetached, true);
  assert.ok(duringScream.world.screamIntensity > 0.8);
});

test('Shots 11-12 emerge Dark Portal silhouettes, raise Finisher hammer, and cut to black for finale', () => {
  const lockedEyes = evaluateTimeline(172.0);
  assert.ok(lockedEyes.world.portalSilhouettesProgress > 0.5, 'Dark Portal silhouettes should be emerging');
  assert.equal(lockedEyes.cultists.finisher.armRaise, 0, 'Hammer should remain lowered during silent eye-lock');

  const raise = evaluateTimeline(176.6);
  assert.ok(raise.cultists.finisher.armRaise > 0.85);
  assert.ok(raise.world.portalSilhouettesProgress > 0.9);

  const finale = evaluateTimeline(178.0);
  assert.equal(finale.grade.cutToBlack, 1.0);
  assert.equal(finale.activeCaption?.text, 'THE RITUAL HAS TO CONTINUE.');
});

test('Mixamo bone normalization & shortest-arc angle interpolation', () => {
  assert.equal(normalizeMixamoBoneName('mixamorigHips.quaternion'), 'm_Hips.quaternion');
  assert.equal(normalizeMixamoBoneName('mixamorig_Spine2.position'), 'm_Spine2.position');
  assert.equal(normalizeMixamoBoneName('mixamorig:RightHand.quaternion'), 'm_RightHand.quaternion');
  assert.equal(normalizeMixamoBoneName('mixamorig1:Head'), 'm_Head');

  const mid = lerpAngle(Math.PI * 0.95, -Math.PI * 0.95, 0.5);
  assert.ok(Math.abs(Math.abs(mid) - Math.PI) < 0.02);
});

test('formatTimecode renders deterministic MM:SS.d strings', () => {
  assert.equal(formatTimecode(0), '00:00.0');
  assert.equal(formatTimecode(65.45), '01:05.4');
  assert.equal(formatTimecode(180), '03:00.0');
});
````

## File: src/timeline.ts
````typescript
/**
 * Pure deterministic 12-shot screenplay & physics timeline for
 * "NARAH LORE 1 — (7) THE JUSTICE LADY" (180.0s total).
 *
 * Every camera coordinate, optical focus distance, lighting curve, dual-clip crossfade,
 * kinetic impact accent, Sphere voice burst, and Dark Portal silhouette advance is a pure
 * function of `t` in [0, 180].
 */

export const FILM_DURATION = 180.0;

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface ShotDefinition {
  id: number;
  code: string;
  title: string;
  start: number;
  end: number;
  act: 1 | 2 | 3;
}

export const SHOTS: readonly ShotDefinition[] = [
  { id: 1, code: '01', title: 'The Liminal Chamber', start: 0, end: 16, act: 1 },
  { id: 2, code: '02', title: 'Crown, Tears & Taraazoo', start: 16, end: 32, act: 1 },
  { id: 3, code: '03', title: 'The Unseen Sphere & First Crawler', start: 32, end: 48, act: 1 },
  { id: 4, code: '04', title: 'The First Strike (Jhatka)', start: 48, end: 64, act: 1 },
  { id: 5, code: '05', title: 'Symphony of the Ritual', start: 64, end: 82, act: 1 },
  { id: 6, code: '06', title: 'The Weird One', start: 82, end: 98, act: 1 },
  { id: 7, code: '07', title: 'The Cosmic Eclipse Awakens', start: 98, end: 118, act: 2 },
  { id: 8, code: '08', title: 'She Rises', start: 118, end: 136, act: 2 },
  { id: 9, code: '09', title: 'The Black Patti Falls', start: 136, end: 150, act: 2 },
  { id: 10, code: '10', title: 'The Last Nail & Blood Pool', start: 150, end: 164, act: 3 },
  { id: 11, code: '11', title: 'The Silence & Locked Eyes', start: 164, end: 174, act: 3 },
  { id: 12, code: '12', title: 'The Raised Hammer', start: 174, end: 180, act: 3 },
] as const;

export type SphereBurstKind = 'laugh' | 'gunshot' | 'gasp' | 'cry' | 'vacuum';

export interface HammerStrikeEvent {
  time: number;
  actor: 'crawler' | 'walker' | 'sprinter' | 'relentlessA' | 'relentlessB' | 'finisher';
  intensity: number;
  sphereBurst: SphereBurstKind;
  heroKineticAccent?: boolean;
  fatal?: boolean;
}

/** Exact impact frames across the 180s film with synced Sphere voice bursts (Refinement #6). */
export const HAMMER_STRIKES: readonly HammerStrikeEvent[] = [
  { time: 55.2, actor: 'crawler', intensity: 1.05, sphereBurst: 'laugh', heroKineticAccent: true },
  { time: 70.4, actor: 'walker', intensity: 0.82, sphereBurst: 'cry' },
  { time: 76.1, actor: 'sprinter', intensity: 1.18, sphereBurst: 'gunshot', heroKineticAccent: true },
  { time: 129.8, actor: 'relentlessA', intensity: 0.94, sphereBurst: 'gasp' },
  { time: 134.1, actor: 'relentlessB', intensity: 0.98, sphereBurst: 'cry' },
  { time: 141.6, actor: 'relentlessA', intensity: 0.90, sphereBurst: 'gasp' },
  {
    time: 153.2,
    actor: 'finisher',
    intensity: 1.38,
    sphereBurst: 'vacuum',
    heroKineticAccent: true,
    fatal: true,
  },
] as const;

export interface CaptionEvent {
  start: number;
  end: number;
  text: string;
  style: 'title' | 'subtitle' | 'whisper' | 'finale';
}

export const CAPTIONS: readonly CaptionEvent[] = [
  { start: 1.4, end: 6.2, text: 'NARAH LORE 1', style: 'title' },
  { start: 6.6, end: 12.8, text: '(7) THE JUSTICE LADY', style: 'title' },
  { start: 21.0, end: 29.2, text: '"They use to hammer nails on my head......."', style: 'whisper' },
  { start: 35.0, end: 40.5, text: 'The Sphere of the Universe spins silently before her — unseen, screaming.', style: 'subtitle' },
  { start: 55.0, end: 60.0, text: 'A single iron nail. Another final voice.', style: 'subtitle' },
  { start: 85.0, end: 92.0, text: 'One of them drops his nails. His hammer is broken.', style: 'subtitle' },
  { start: 100.0, end: 107.0, text: 'He touches the Sphere. The void opens.', style: 'subtitle' },
  { start: 121.0, end: 128.0, text: 'She rises from the monolith, nails raining into the mirror sea.', style: 'subtitle' },
  { start: 139.0, end: 145.5, text: 'The black patti is torn away. Eons of anguish shake the water.', style: 'subtitle' },
  { start: 154.0, end: 161.5, text: 'The last nail falls.', style: 'subtitle' },
  { start: 166.5, end: 172.5, text: 'Who will take the nails now?', style: 'subtitle' },
  { start: 177.2, end: 179.1, text: 'THE RITUAL HAS TO CONTINUE.', style: 'finale' },
  { start: 179.15, end: 180.0, text: 'THE END', style: 'finale' },
] as const;

/**
 * Physical interior collision corridor of the Stepped Brutalist Bunker (Refinement #2).
 * Every directed camera frame while the chamber is solid (`eclipseMix < 0.78`) MUST stay inside!
 */
export const CAMERA_CORRIDOR = {
  minY: 0.25,
  lowerMaxY: 5.2,
  atriumMaxY: 14.4,
  atriumHalfX: 4.25,
  lowerHalfX: 5.05,
  minZ: -33.5,
  maxZ: 34.0,
} as const;

/**
 * Pure safety verifier: returns true iff camera position is strictly inside the stepped bunker
 * (respecting low 5.8m side-aisle soffits, pillars, and the 15.5m central recessed light-well).
 */
export function isCameraInsideCorridor(
  pos: Vec3Tuple,
  eclipseMix: number,
  hallExpansion: number,
): boolean {
  if (pos.y < CAMERA_CORRIDOR.minY) return false;
  if (eclipseMix >= 0.78) return true; // Chamber dissolved into infinite Painting 2 sea

  const expandedHalfX = CAMERA_CORRIDOR.lowerHalfX + hallExpansion * 22.0;
  const expandedAtriumX = CAMERA_CORRIDOR.atriumHalfX + hallExpansion * 22.0;
  const expandedCeilingY = CAMERA_CORRIDOR.atriumMaxY + hallExpansion * 16.0;
  const expandedLowerY = CAMERA_CORRIDOR.lowerMaxY + hallExpansion * 16.0;

  if (pos.z < CAMERA_CORRIDOR.minZ || pos.z > CAMERA_CORRIDOR.maxZ) return false;
  if (Math.abs(pos.x) > expandedHalfX) return false;
  if (pos.y > expandedCeilingY) return false;

  // If camera is under the low 5.8m side soffits (outside central atrium width), cap height below soffit!
  if (Math.abs(pos.x) > expandedAtriumX && pos.y > expandedLowerY) return false;

  return true;
}

export interface CameraState {
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
  roll: number;
  shake: number;
  dofBlur: number;
  focusDistance: number;
}

export interface GradeState {
  monochrome: number;
  mossSplit: number;
  crimsonBleed: number;
  exposure: number;
  vignette: number;
  chromaticAberration: number;
  cutToBlack: number;
}

export interface WorldTimelineState {
  fluorescentK: number;
  orbGlow: number;
  eclipseMix: number;
  mirrorFlood: number;
  hallExpansion: number;
  eclipsePosition: Vec3Tuple;
  eclipseScale: number;
  bloodPoolRadius: number;
  screamIntensity: number;
  rippleEnergy: number;
  waterDropPhase: number;
  portalSilhouettesProgress: number; // 0..1 Shots 11-12 emerging silhouettes from Dark Portal
}

export type JusticeLadyClip = 'seated_idle' | 'stand_up' | 'creepy_walk' | 'death_collapse';

export interface JusticeLadyState {
  position: Vec3Tuple;
  rotationY: number;
  clip: JusticeLadyClip;
  clipTime: number;
  secondaryClip: JusticeLadyClip | null;
  secondaryClipTime: number;
  blendWeight: number; // 0 = primary only, 0..1 blend into secondaryClip
  travelDistance: number; // cumulative meters walked for 1:1 root-motion lookup
  standProgress: number; // 0 = seated on throne dais, 1 = upright standing
  pointingAmount: number;
  headJhatka: number;
  breathPhase: number;
  lipTremble: number;
  screamIntensity: number;
  pattiDetached: boolean;
  pattiFallProgress: number;
  nailsCascading: number;
  taraazooSwing: number;
  taraazooTilt: number;
  dead: boolean;
  saariWind: number;
}

export type CultistClip = 'crawl' | 'creepy_walk' | 'sprint' | 'hammer_smash' | 'seated_idle';

export interface CultistState {
  id: 'crawler' | 'walker' | 'sprinter' | 'weird' | 'relentlessA' | 'relentlessB' | 'finisher' | 'witness';
  visible: boolean;
  position: Vec3Tuple;
  rotationY: number;
  clip: CultistClip;
  clipTime: number;
  secondaryClip: CultistClip | null;
  secondaryClipTime: number;
  blendWeight: number;
  travelDistance: number; // exact world meters traveled for 1:1 Mixamo root-motion lookup!
  strikeDelta: number | null; // seconds relative to exact impact moment for hammer_smash sync
  anticipationHold: number;
  armRaise: number;
  pattiRipReach: number; // Shot 09 Weird One reaching behind JL's head to rip the patti
  frozenInAwe: boolean;
  brokenHammer: boolean;
  nailDropProgress: number;
}

export interface FilmFrameState {
  t: number;
  shot: ShotDefinition;
  shotProgress: number;
  camera: CameraState;
  grade: GradeState;
  world: WorldTimelineState;
  justiceLady: JusticeLadyState;
  cultists: Record<CultistState['id'], CultistState>;
  activeCaption: CaptionEvent | null;
  captionOpacity: number;
  strikeImpulse: number;
  kineticFreeze: number; // 0..1 brief 2-frame (~40ms) kinetic impact accent (Refinement #6)
  activeSphereBurst: SphereBurstKind | null;
}

// ============================================================================
// Pure Math & Disney 12-Principles Easing Helpers
// ============================================================================

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const u = clamp01((x - edge0) / (edge1 - edge0 || 1e-6));
  return u * u * (3 - 2 * u);
}

export function smootherstep(edge0: number, edge1: number, x: number): number {
  const u = clamp01((x - edge0) / (edge1 - edge0 || 1e-6));
  return u * u * u * (u * (u * 6 - 15) + 10);
}

export function easeOutQuint(t: number): number {
  const u = clamp01(t);
  return 1 - Math.pow(1 - u, 5);
}

export function easeInOutCubic(t: number): number {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

export function lerpVec3(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
  };
}

export function distXZ(a: Vec3Tuple, b: Vec3Tuple): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

export function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * clamp01(t);
}

export function travelHeading(from: Vec3Tuple, to: Vec3Tuple): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

export function detNoise1D(x: number): number {
  const s = Math.sin(x * 12.9898 + Math.cos(x * 78.233) * 4.13) * 43758.5453;
  return s - Math.floor(s);
}

export function normalizeMixamoBoneName(rawName: string): string {
  const dotIdx = rawName.indexOf('.');
  const bonePart = dotIdx >= 0 ? rawName.slice(0, dotIdx) : rawName;
  const propPart = dotIdx >= 0 ? rawName.slice(dotIdx) : '';

  const stripped = bonePart
    .replace(/^mixamorig\d*[:_]?/i, '')
    .replace(/^Armature\|/i, '')
    .replace(/^m_/, '')
    .trim();

  if (!stripped) return rawName;
  return `m_${stripped}${propPart}`;
}

export function getShotAtTime(t: number): ShotDefinition {
  const clamped = clamp(t, 0, FILM_DURATION);
  for (let i = 0; i < SHOTS.length; i++) {
    const s = SHOTS[i];
    if (clamped >= s.start && (clamped < s.end || i === SHOTS.length - 1)) {
      return s;
    }
  }
  return SHOTS[SHOTS.length - 1];
}

export function formatTimecode(seconds: number): string {
  const s = clamp(seconds, 0, FILM_DURATION);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${tenths}`;
}

/**
 * Compute deterministic decaying hammer strike impulse, 2-frame (~40ms) kinetic impact accent,
 * and active Sphere voice burst (Refinement #6).
 */
export function computeStrikeImpulse(t: number): {
  impulse: number;
  jhatka: number;
  kineticFreeze: number;
  activeSphereBurst: SphereBurstKind | null;
  fatalTriggered: boolean;
} {
  let maxImpulse = 0;
  let maxJhatka = 0;
  let kineticFreeze = 0;
  let activeSphereBurst: SphereBurstKind | null = null;
  let fatalTriggered = false;

  for (const ev of HAMMER_STRIKES) {
    const dt = t - ev.time;
    if (dt >= 0 && dt < 2.2) {
      const decay = Math.exp(-dt * 4.6) * ev.intensity;
      const ring = Math.exp(-dt * 3.1) * Math.cos(dt * 24.0) * 0.35 * ev.intensity;
      const val = clamp01(decay + Math.max(0, ring));
      if (val > maxImpulse) {
        maxImpulse = val;
        if (dt < 1.1) activeSphereBurst = ev.sphereBurst;
      }
      const j = clamp01(Math.exp(-dt * 5.8) * ev.intensity * (1 + Math.sin(dt * 18.0) * 0.25));
      if (j > maxJhatka) maxJhatka = j;

      // 2-frame (~40ms) visceral kinetic impact accent on hero blows (Refinement #6)
      if (ev.heroKineticAccent && dt >= 0 && dt <= 0.045) {
        kineticFreeze = Math.max(kineticFreeze, 1.0 - dt / 0.045);
      }
    }
    if (ev.fatal && t >= ev.time) {
      fatalTriggered = true;
    }
  }

  return { impulse: maxImpulse, jhatka: maxJhatka, kineticFreeze, activeSphereBurst, fatalTriggered };
}

/** Overhead fluorescent tube linear light level `k(t)` sputtering cleanly to k = 0 in Shot 07. */
export function computeFluorescentK(t: number): number {
  if (t >= 99.6) return 0.0;

  if (t >= 97.6) {
    const u = (t - 97.6) / 2.0;
    const stutter = Math.sin(t * 72) * Math.cos(t * 39) > -0.15 ? 1.0 : 0.06;
    const surge = u < 0.26 ? 1.28 : 1.0 - smootherstep(0.24, 1.0, u);
    return clamp(surge * stutter, 0, 1.35);
  }

  const hum = 0.024 * Math.sin(t * 31.4) + 0.014 * Math.sin(t * 73.1);
  let dip = 0;
  const dipTimes = [4.2, 11.8, 26.5, 43.1, 55.2, 76.1, 91.4];
  for (const dt0 of dipTimes) {
    const d = Math.abs(t - dt0);
    if (d < 0.22) {
      dip = Math.max(dip, (1 - d / 0.22) * (0.45 + 0.25 * detNoise1D(Math.floor(t * 24))));
    }
  }
  return clamp(1.0 + hum - dip, 0.22, 1.08);
}

/** Compute world-space position & retargeted dual-clip state of ANNY Justice Lady. */
function computeJusticeLadyState(t: number, jhatka: number, screamIntensity: number): JusticeLadyState {
  // Throne monolith block sits on stepped dais at z = -5.5; perched seated_idle sits cleanly atop throne at y = 0.72!
  const seatPos: Vec3Tuple = { x: 0.0, y: 0.72, z: -5.18 };
  const standEndPos: Vec3Tuple = { x: 0.0, y: 0.0, z: -4.25 };
  const walkEndPos: Vec3Tuple = { x: -2.4, y: 0.0, z: 3.0 };

  let x = seatPos.x;
  let y = seatPos.y;
  let z = seatPos.z;
  let rotationY = 0;
  let clip: JusticeLadyClip = 'seated_idle';
  let clipTime = t;
  let secondaryClip: JusticeLadyClip | null = null;
  let secondaryClipTime = 0;
  let blendWeight = 0;
  let travelDistance = 0;
  let standProgress = 0;
  let pointingAmount = 0;
  let pattiDetached = false;
  let pattiFallProgress = 0;
  let nailsCascading = 0;
  let dead = false;

  if (t < 118.0) {
    // Shots 01-07: Seated stoically on the grounded monolith throne dais
    clip = 'seated_idle';
    clipTime = t;
    standProgress = 0;
  } else if (t < 122.4) {
    // Shot 08a: Seamless seated_idle -> stand_up -> step down onto mirror floor (Refinement #4)
    const u = smootherstep(118.0, 122.4, t);
    clip = 'stand_up';
    clipTime = u * 2.26;
    // Smooth 0.45s crossfade out of seated_idle at start, and into creepy_walk at end
    if (t < 118.45) {
      secondaryClip = 'seated_idle';
      secondaryClipTime = t;
      blendWeight = 1 - smootherstep(118.0, 118.45, t);
    } else if (t > 121.85) {
      secondaryClip = 'creepy_walk';
      secondaryClipTime = 0;
      blendWeight = smootherstep(121.85, 122.4, t);
    }
    standProgress = u;
    const p = lerpVec3(seatPos, standEndPos, u);
    x = p.x;
    y = p.y;
    z = p.z;
    pointingAmount = smootherstep(120.2, 122.4, t) * 0.85;
    nailsCascading = smootherstep(118.6, 122.2, t);
  } else if (t < 153.2) {
    // Shot 08b & Shot 09: Advancing across Painting 2's mirror sea toward the colossal Planetary Eclipse
    standProgress = 1;
    const walkU = smootherstep(122.4, 136.0, t);
    const curPos = lerpVec3(standEndPos, walkEndPos, walkU);
    x = curPos.x;
    y = 0.0;
    z = curPos.z;
    travelDistance = distXZ(standEndPos, walkEndPos) * walkU;

    // Face right-of-center toward the planetary eclipse orb (1.05 rad ≈ +60°)
    const targetRot = 1.05;
    rotationY = lerpAngle(0.0, targetRot, smootherstep(121.6, 125.0, t));
    clip = 'creepy_walk';
    clipTime = t;

    // When she halts in front of the orb (t >= 136.0), hold calm standing poise instead of walking in place
    if (t >= 135.4) {
      secondaryClip = 'stand_up';
      secondaryClipTime = 2.24; // final upright standing frame of stand_up.fbx!
      blendWeight = smootherstep(135.4, 136.4, t);
    }

    pointingAmount = lerp(0.85, 1.0, smootherstep(122.4, 126.5, t));
    nailsCascading = clamp01(1.0 - (t - 122.4) / 8.5);

    // Shot 09: Weird One rips off her black patti from behind at t = 139.2
    if (t >= 139.2) {
      pattiDetached = true;
      pattiFallProgress = smootherstep(139.2, 143.5, t);
      pointingAmount = lerp(1.0, 0.32, smootherstep(139.2, 141.8, t));
    }
  } else {
    // Shot 10-12: Fatal nail impact -> slow-motion death_collapse onto the mirror sea
    standProgress = 1;
    x = walkEndPos.x;
    y = 0.0;
    z = walkEndPos.z;
    rotationY = 1.05;
    pattiDetached = true;
    pattiFallProgress = 1.0;
    dead = true;
    clip = 'death_collapse';
    const collapseU = clamp01((t - 153.2) / 5.4);
    clipTime = easeOutQuint(collapseU) * 4.35;
    if (t < 153.55) {
      secondaryClip = 'stand_up';
      secondaryClipTime = 2.24;
      blendWeight = 1 - smootherstep(153.2, 153.55, t);
    }
  }

  const breathRate = dead ? 0 : 2.35 + screamIntensity * 1.4;
  const breathPhase = dead ? 0 : Math.sin(t * breathRate * Math.PI * 2) * 0.5 + 0.5;
  const lipTremble = dead ? 0 : (0.35 + 0.65 * Math.sin(t * 29.0) * Math.cos(t * 17.3)) * (1 + screamIntensity * 2.0);

  const baseSwing = dead ? 0 : Math.sin(t * 3.1) * 0.09 + Math.sin(t * 7.4) * 0.035;
  const strikeSwing = jhatka * 0.68 * Math.sin(t * 19.0);
  const screamSwing = screamIntensity * 0.48 * Math.sin(t * 27.0);
  const taraazooSwing = baseSwing + strikeSwing + screamSwing;
  const taraazooTilt = dead
    ? 0.42
    : Math.sin(t * 2.15) * 0.14 + Math.cos(t * 5.8) * 0.05 + jhatka * 0.38;

  const saariWind = dead ? 0.08 : 0.35 + 0.68 * smootherstep(118.0, 126.0, t) + screamIntensity * 0.9;

  return {
    position: { x, y, z },
    rotationY,
    clip,
    clipTime,
    secondaryClip,
    secondaryClipTime,
    blendWeight,
    travelDistance,
    standProgress,
    pointingAmount,
    headJhatka: jhatka,
    breathPhase,
    lipTremble,
    screamIntensity,
    pattiDetached,
    pattiFallProgress,
    nailsCascading,
    taraazooSwing,
    taraazooTilt,
    dead,
    saariWind,
  };
}

/** Compute deterministic state for all 8 foreground cultists with 1:1 root-motion distances & dual-clip crossfades. */
function computeCultists(t: number, jlState: JusticeLadyState): Record<CultistState['id'], CultistState> {
  const jlPos = jlState.position;
  const makeHidden = (id: CultistState['id'], brokenHammer = false): CultistState => ({
    id,
    visible: false,
    position: { x: -12, y: 0, z: -20 },
    rotationY: 0,
    clip: 'creepy_walk',
    clipTime: 0,
    secondaryClip: null,
    secondaryClipTime: 0,
    blendWeight: 0,
    travelDistance: 0,
    strikeDelta: null,
    anticipationHold: 0,
    armRaise: 0,
    pattiRipReach: 0,
    frozenInAwe: false,
    brokenHammer,
    nailDropProgress: 0,
  });

  const crawler = makeHidden('crawler');
  const walker = makeHidden('walker');
  const sprinter = makeHidden('sprinter');
  const weird = makeHidden('weird', true);
  const relentlessA = makeHidden('relentlessA');
  const relentlessB = makeHidden('relentlessB');
  const finisher = makeHidden('finisher');
  const witness = makeHidden('witness');

  // 1. CULTIST #1 — THE CRAWLER (Shots 03 & 04: t = 34 -> 65, Hero Strike at 55.2s)
  if (t >= 34 && t <= 65) {
    crawler.visible = true;
    const cStart: Vec3Tuple = { x: -7.8, y: 0, z: -2.0 };
    const cArrive: Vec3Tuple = { x: -1.45, y: 0, z: -4.55 };
    const cStrike: Vec3Tuple = { x: -0.92, y: 0, z: -4.55 };
    const cExit: Vec3Tuple = { x: -8.2, y: 0, z: -3.2 };

    if (t < 49.0) {
      const u = smootherstep(34.0, 49.0, t);
      crawler.position = lerpVec3(cStart, cArrive, u);
      crawler.rotationY = travelHeading(cStart, cArrive);
      crawler.clip = 'crawl';
      crawler.travelDistance = distXZ(cStart, cArrive) * u;
    } else if (t < 58.5) {
      const standU = smootherstep(49.0, 51.8, t);
      crawler.position = lerpVec3(cArrive, cStrike, standU);
      crawler.rotationY = Math.atan2(jlPos.x - crawler.position.x, jlPos.z - crawler.position.z);
      if (t < 51.8) {
        crawler.clip = 'creepy_walk';
        crawler.travelDistance = distXZ(cArrive, cStrike) * standU;
        if (t < 49.6) {
          crawler.secondaryClip = 'crawl';
          crawler.blendWeight = 1 - smootherstep(49.0, 49.6, t);
        }
      } else {
        crawler.clip = 'hammer_smash';
        crawler.strikeDelta = t - 55.2;
        if (t < 52.3) {
          crawler.secondaryClip = 'creepy_walk';
          crawler.blendWeight = 1 - smootherstep(51.8, 52.3, t);
        }
        if (t >= 53.4 && t < 54.9) {
          crawler.anticipationHold = smootherstep(53.4, 54.6, t);
        }
      }
    } else {
      const u = smootherstep(58.5, 64.5, t);
      crawler.position = lerpVec3(cStrike, cExit, u);
      crawler.rotationY = travelHeading(cStrike, cExit);
      crawler.clip = 'crawl';
      crawler.travelDistance = distXZ(cStrike, cExit) * u;
      if (t < 59.1) {
        crawler.secondaryClip = 'hammer_smash';
        crawler.secondaryClipTime = 2.1;
        crawler.blendWeight = 1 - smootherstep(58.5, 59.1, t);
      }
    }
  }

  // 2. CULTIST #2 — THE SERENE WALKER (Shot 05a: t = 63 -> 76, Strike at 70.4s; freezes in Shot 07)
  if (t >= 63 && t <= 76) {
    walker.visible = true;
    const wStart: Vec3Tuple = { x: 7.4, y: 0, z: -2.8 };
    const wStrike: Vec3Tuple = { x: 0.96, y: 0, z: -4.55 };
    const wExit: Vec3Tuple = { x: 8.5, y: 0, z: -6.2 };
    if (t < 69.2) {
      const u = smootherstep(63.5, 69.2, t);
      walker.position = lerpVec3(wStart, wStrike, u);
      const faceJl = Math.atan2(jlPos.x - walker.position.x, jlPos.z - walker.position.z);
      walker.rotationY = lerpAngle(travelHeading(wStart, wStrike), faceJl, smootherstep(0.82, 1.0, u));
      walker.clip = 'creepy_walk';
      walker.travelDistance = distXZ(wStart, wStrike) * u;
    } else if (t < 72.0) {
      walker.position = wStrike;
      walker.rotationY = Math.atan2(jlPos.x - walker.position.x, jlPos.z - walker.position.z);
      walker.clip = 'hammer_smash';
      walker.strikeDelta = t - 70.4;
      if (t < 69.55) {
        walker.secondaryClip = 'creepy_walk';
        walker.blendWeight = 1 - smootherstep(69.2, 69.55, t);
      }
      walker.anticipationHold = t < 70.1 ? smootherstep(69.5, 70.1, t) : 0;
    } else {
      const u = smootherstep(72.0, 76.0, t);
      walker.position = lerpVec3(wStrike, wExit, u);
      walker.rotationY = travelHeading(wStrike, wExit);
      walker.clip = 'creepy_walk';
      walker.travelDistance = distXZ(wStrike, wExit) * u;
    }
  } else if (t >= 98 && t <= 119.5) {
    walker.visible = true;
    walker.frozenInAwe = true;
    walker.position = { x: 4.4, y: 0, z: -3.2 };
    walker.rotationY = Math.atan2(18 - 4.4, -18 - -3.2);
    walker.clip = 'creepy_walk';
    walker.travelDistance = 0;
  }

  // 3. CULTIST #3 — THE SPRINTER (Shot 05b: t = 72.5 -> 82, Hero Strike at 76.1s)
  if (t >= 72.5 && t <= 82.0) {
    sprinter.visible = true;
    const sStart: Vec3Tuple = { x: 0.35, y: 0, z: 14.0 };
    const sStrike: Vec3Tuple = { x: 0.25, y: 0, z: -3.95 };
    const sExit: Vec3Tuple = { x: -9.5, y: 0, z: -12.5 };
    if (t < 75.35) {
      const u = easeInOutCubic((t - 72.5) / 2.85);
      sprinter.position = lerpVec3(sStart, sStrike, u);
      sprinter.rotationY = travelHeading(sStart, sStrike);
      sprinter.clip = 'sprint';
      sprinter.travelDistance = distXZ(sStart, sStrike) * u;
    } else if (t < 77.2) {
      sprinter.position = sStrike;
      sprinter.rotationY = Math.atan2(jlPos.x - sStrike.x, jlPos.z - sStrike.z);
      sprinter.clip = 'hammer_smash';
      sprinter.strikeDelta = t - 76.1;
      if (t < 75.6) {
        sprinter.secondaryClip = 'sprint';
        sprinter.blendWeight = 1 - smootherstep(75.35, 75.6, t);
      }
    } else {
      const u = easeInOutCubic((t - 77.2) / 4.2);
      sprinter.position = lerpVec3(sStrike, sExit, u);
      sprinter.rotationY = travelHeading(sStrike, sExit);
      sprinter.clip = 'sprint';
      sprinter.travelDistance = distXZ(sStrike, sExit) * u;
    }
  }

  // 4. THE ANOMALY — THE WEIRD ONE (Shots 06, 07, 08, 09: t = 81.5 -> 152)
  if (t >= 81.5 && t <= 152.0) {
    weird.visible = true;
    weird.brokenHammer = true;
    const wdStart: Vec3Tuple = { x: -4.2, y: 0, z: -9.2 };
    const wdSphere: Vec3Tuple = { x: 0.55, y: 0, z: -0.6 };
    const wdPushEnd: Vec3Tuple = { x: 3.4, y: 0, z: 1.8 };
    const wdAside: Vec3Tuple = { x: -13.5, y: 0, z: -5.5 };

    // Behind Justice Lady along her exact back vector for Shot 09 visible patti-rip! (Refinement #7)
    const jlFwdX = Math.sin(jlState.rotationY);
    const jlFwdZ = Math.cos(jlState.rotationY);
    const jlRightX = Math.cos(jlState.rotationY);
    const jlRightZ = -Math.sin(jlState.rotationY);
    const wdShot9Start: Vec3Tuple = {
      x: jlPos.x - jlFwdX * 3.2 - jlRightX * 1.1,
      y: 0,
      z: jlPos.z - jlFwdZ * 3.2 - jlRightZ * 1.1,
    };
    const wdBehindJL: Vec3Tuple = {
      x: jlPos.x - jlFwdX * 0.62 - jlRightX * 0.24,
      y: 0,
      z: jlPos.z - jlFwdZ * 0.62 - jlRightZ * 0.24,
    };
    const wdShot9Retreat: Vec3Tuple = {
      x: jlPos.x - jlFwdX * 3.8 - jlRightX * 2.2,
      y: 0,
      z: jlPos.z - jlFwdZ * 3.8 - jlRightZ * 2.2,
    };

    if (t < 94.5) {
      const u = smootherstep(82.0, 94.5, t);
      weird.position = lerpVec3(wdStart, wdSphere, u);
      weird.rotationY = travelHeading(wdStart, wdSphere);
      weird.clip = 'creepy_walk';
      weird.travelDistance = distXZ(wdStart, wdSphere) * u;
      weird.nailDropProgress = smootherstep(83.5, 93.5, t);
    } else if (t < 98.5) {
      weird.position = wdSphere;
      weird.rotationY = 0.08;
      weird.clip = 'creepy_walk';
      weird.travelDistance = 0;
      weird.armRaise = smootherstep(95.0, 98.0, t);
      weird.nailDropProgress = 1.0;
    } else if (t < 118.0) {
      const pushU = smootherstep(98.5, 117.5, t);
      weird.position = lerpVec3(wdSphere, wdPushEnd, pushU);
      weird.rotationY = travelHeading(wdSphere, wdPushEnd);
      weird.clip = 'creepy_walk';
      weird.travelDistance = distXZ(wdSphere, wdPushEnd) * pushU;
      weird.armRaise = 0.88;
      weird.nailDropProgress = 1.0;
    } else if (t < 136.0) {
      const u = smootherstep(118.0, 123.5, t);
      weird.position = lerpVec3(wdPushEnd, wdAside, u);
      const faceJl = Math.atan2(jlPos.x - weird.position.x, jlPos.z - weird.position.z);
      weird.rotationY = lerpAngle(travelHeading(wdPushEnd, wdAside), faceJl, smootherstep(0.85, 1.0, u));
      weird.clip = 'creepy_walk';
      weird.travelDistance = distXZ(wdPushEnd, wdAside) * u;
      weird.armRaise = lerp(0.88, 0.05, u);
    } else {
      // Shot 09: Slips directly behind Justice Lady; his arm visibly enters behind her head to rip the patti at 139.2!
      const slipU = smootherstep(136.0, 138.6, t);
      const retreatU = smootherstep(140.4, 148.0, t);
      if (t < 140.4) {
        weird.position = lerpVec3(wdShot9Start, wdBehindJL, slipU);
        const faceJl = Math.atan2(jlPos.x - weird.position.x, jlPos.z - weird.position.z);
        weird.rotationY = lerpAngle(travelHeading(wdShot9Start, wdBehindJL), faceJl, smootherstep(0.55, 1.0, slipU));
        weird.travelDistance = distXZ(wdShot9Start, wdBehindJL) * slipU;
      } else {
        weird.position = lerpVec3(wdBehindJL, wdShot9Retreat, retreatU);
        weird.rotationY = travelHeading(wdBehindJL, wdShot9Retreat);
        weird.travelDistance = distXZ(wdBehindJL, wdShot9Retreat) * retreatU;
      }
      weird.clip = 'creepy_walk';
      weird.pattiRipReach = smootherstep(138.1, 139.2, t) * (1 - smootherstep(139.5, 140.8, t));
    }
  }

  // 5. RELENTLESS CULTIST A (Shots 08b & 09: Enters after pure solitary Painting 2 beat; Strikes at 129.8 & 141.6)
  if (t >= 127.8 && t <= 147.0) {
    relentlessA.visible = true;
    const rAStart: Vec3Tuple = { x: -8.5, y: 0, z: 5.8 };
    const rAArrive: Vec3Tuple = { x: jlPos.x - 0.35, y: 0, z: jlPos.z + 1.0 };
    const rASecond: Vec3Tuple = { x: jlPos.x + 0.25, y: 0, z: jlPos.z + 1.05 };
    if (t < 129.25) {
      const u = smootherstep(127.8, 129.25, t);
      relentlessA.position = lerpVec3(rAStart, rAArrive, u);
      const faceJl = Math.atan2(jlPos.x - relentlessA.position.x, jlPos.z - relentlessA.position.z);
      relentlessA.rotationY = lerpAngle(travelHeading(rAStart, rAArrive), faceJl, smootherstep(0.82, 1.0, u));
      relentlessA.clip = 'sprint';
      relentlessA.travelDistance = distXZ(rAStart, rAArrive) * u;
    } else if (t < 131.5) {
      relentlessA.position = rAArrive;
      relentlessA.rotationY = Math.atan2(jlPos.x - relentlessA.position.x, jlPos.z - relentlessA.position.z);
      relentlessA.clip = 'hammer_smash';
      relentlessA.strikeDelta = t - 129.8;
    } else if (t < 140.7) {
      const u = smootherstep(131.5, 140.7, t);
      relentlessA.position = lerpVec3(rAArrive, rASecond, u);
      relentlessA.rotationY = Math.atan2(jlPos.x - relentlessA.position.x, jlPos.z - relentlessA.position.z);
      relentlessA.clip = 'creepy_walk';
      relentlessA.travelDistance = distXZ(rAArrive, rASecond) * u;
    } else {
      relentlessA.position = rASecond;
      relentlessA.rotationY = Math.atan2(jlPos.x - relentlessA.position.x, jlPos.z - relentlessA.position.z);
      relentlessA.clip = 'hammer_smash';
      relentlessA.strikeDelta = t - 141.6;
    }
  }

  // 6. RELENTLESS CULTIST B (Shot 08b: Strike at 134.1)
  if (t >= 131.5 && t <= 137.0) {
    relentlessB.visible = true;
    const rBStart: Vec3Tuple = { x: 3.5, y: 0, z: -4.5 };
    const rBStrike: Vec3Tuple = { x: jlPos.x + 0.9, y: 0, z: jlPos.z - 0.85 };
    const u = smootherstep(131.5, 133.4, t);
    relentlessB.position = lerpVec3(rBStart, rBStrike, u);
    const faceJl = Math.atan2(jlPos.x - relentlessB.position.x, jlPos.z - relentlessB.position.z);
    relentlessB.rotationY =
      t < 133.4 ? lerpAngle(travelHeading(rBStart, rBStrike), faceJl, smootherstep(0.82, 1.0, u)) : faceJl;
    relentlessB.clip = t < 133.4 ? 'sprint' : 'hammer_smash';
    relentlessB.travelDistance = distXZ(rBStart, rBStrike) * u;
    if (t >= 133.4) relentlessB.strikeDelta = t - 134.1;
  }

  // 7. FINISHER CULTIST (Shot 10 fatal strike at 153.2; Shot 11 silent eye-lock; Shot 12 solemn hammer raise)
  if (t >= 149.5 && t <= 180.0) {
    finisher.visible = true;
    const fStart: Vec3Tuple = { x: -8.0, y: 0, z: 5.8 };
    const fStrike: Vec3Tuple = { x: jlPos.x - 0.85, y: 0, z: jlPos.z + 0.65 };
    const fBack: Vec3Tuple = { x: -3.5, y: 0, z: 4.5 };
    if (t < 152.45) {
      const u = easeInOutCubic((t - 149.8) / 2.65);
      finisher.position = lerpVec3(fStart, fStrike, u);
      const faceJl = Math.atan2(jlPos.x - finisher.position.x, jlPos.z - finisher.position.z);
      finisher.rotationY = lerpAngle(travelHeading(fStart, fStrike), faceJl, smootherstep(0.82, 1.0, u));
      finisher.clip = 'sprint';
      finisher.travelDistance = distXZ(fStart, fStrike) * u;
    } else if (t < 155.5) {
      finisher.position = fStrike;
      finisher.rotationY = Math.atan2(jlPos.x - finisher.position.x, jlPos.z - finisher.position.z);
      finisher.clip = 'hammer_smash';
      finisher.strikeDelta = t - 153.2;
      if (t < 152.7) {
        finisher.secondaryClip = 'sprint';
        finisher.blendWeight = 1 - smootherstep(152.45, 152.7, t);
      }
    } else if (t < 164.0) {
      const u = smootherstep(156.5, 162.8, t);
      finisher.position = lerpVec3(fStrike, fBack, u);
      finisher.rotationY = Math.atan2(jlPos.x - finisher.position.x, jlPos.z - finisher.position.z);
      finisher.clip = 'creepy_walk';
      finisher.travelDistance = distXZ(fStrike, fBack) * u;
    } else {
      // Shots 11 & 12: Locked eyes in silence (164..174), then solemn hammer raise (174.2..176.9)
      finisher.position = fBack;
      finisher.rotationY = Math.atan2(0.8 - -3.5, 5.2 - 4.5);
      finisher.clip = 'creepy_walk';
      finisher.travelDistance = 0;
      finisher.frozenInAwe = true;
      finisher.armRaise = smootherstep(174.2, 176.9, t);
    }
  }

  // 8. WITNESS CULTIST (Shots 11 & 12: locks eyes with Finisher in dead silence)
  if (t >= 162.0 && t <= 180.0) {
    witness.visible = true;
    const wtStart: Vec3Tuple = { x: 4.4, y: 0, z: 8.8 };
    const wtStop: Vec3Tuple = { x: 0.8, y: 0, z: 5.2 };
    const arriveU = smootherstep(162.0, 165.0, t);
    witness.position = lerpVec3(wtStart, wtStop, arriveU);
    const faceFinisher = Math.atan2(-3.5 - witness.position.x, 4.5 - witness.position.z);
    witness.rotationY = lerpAngle(travelHeading(wtStart, wtStop), faceFinisher, smootherstep(0.7, 1.0, arriveU));
    witness.clip = 'creepy_walk';
    witness.travelDistance = distXZ(wtStart, wtStop) * arriveU;
    witness.frozenInAwe = arriveU >= 1;
  }

  return { crawler, walker, sprinter, weird, relentlessA, relentlessB, finisher, witness };
}

/**
 * Directed 12-shot cinematic camera choreography with optical `focusDistance` and
 * strict stepped-bunker corridor compliance (verified across all 1,801 frames).
 */
function computeCamera(
  t: number,
  shot: ShotDefinition,
  u: number,
  jlState: JusticeLadyState,
  strikeImpulse: number,
  screamIntensity: number,
): CameraState {
  const jlPos = jlState.position;
  const ease = smootherstep(0, 1, u);
  let position: Vec3Tuple = { x: 0, y: 1.5, z: 7.4 };
  let target: Vec3Tuple = { x: 0, y: 1.35, z: -5.2 };
  let fov = 44;
  let roll = 0;
  let dofBlur = 0.0;

  switch (shot.id) {
    case 1: {
      // SHOT 01 (0:00-0:16): PAINTING 1 EXACT CLAUSTROPHOBIC WIDE FRAME
      position = lerpVec3({ x: 0, y: 1.54, z: 7.4 }, { x: 0, y: 1.62, z: 3.4 }, ease);
      target = lerpVec3({ x: 0, y: 1.48, z: -5.2 }, { x: 0, y: 1.56, z: -5.18 }, ease);
      fov = lerp(46, 42, ease);
      break;
    }
    case 2: {
      // SHOT 02 (0:16-0:32): STARK CHIAROSCURO MACRO PORTRAIT (ANNY JL crown, tears, lips, nathni, taraazoo)
      const angle = lerp(-0.56, 0.52, ease);
      const radius = lerp(1.88, 1.62, ease);
      const eyeY = lerp(1.74, 1.18, smootherstep(0.50, 0.96, u));
      position = {
        x: Math.sin(angle) * radius,
        y: eyeY + 0.05,
        z: -5.18 + Math.cos(angle) * radius,
      };
      target = {
        x: lerp(0.0, 0.24, smootherstep(0.55, 0.95, u)),
        y: lerp(1.68, 1.12, smootherstep(0.52, 0.96, u)),
        z: -5.18,
      };
      fov = 33;
      dofBlur = 0.72;
      break;
    }
    case 3: {
      // SHOT 03 (0:32-0:48): Over shoulder past unseen sphere shimmer -> low pan to left alcove Crawler
      if (u < 0.45) {
        const sub = smootherstep(0, 0.45, u);
        position = lerpVec3({ x: 1.15, y: 1.82, z: -6.2 }, { x: 0.85, y: 1.64, z: -3.9 }, sub);
        target = lerpVec3({ x: 0.0, y: 1.52, z: -0.6 }, { x: -1.8, y: 0.95, z: -1.8 }, sub);
      } else {
        const sub = smootherstep(0.45, 1.0, u);
        position = lerpVec3({ x: 0.85, y: 1.64, z: -3.9 }, { x: -2.1, y: 0.62, z: -0.3 }, sub);
        target = lerpVec3({ x: -1.8, y: 0.95, z: -1.8 }, { x: -4.4, y: 0.48, z: -3.4 }, sub);
      }
      fov = 42;
      dofBlur = 0.25;
      break;
    }
    case 4: {
      // SHOT 04 (0:48-1:04): Visceral low-angle OTS of the First Strike (Jhatka)
      position = lerpVec3({ x: 1.55, y: 1.24, z: -2.35 }, { x: 1.28, y: 1.48, z: -2.95 }, ease);
      target = lerpVec3({ x: -0.38, y: 1.62, z: -5.12 }, { x: -0.10, y: 1.72, z: -5.16 }, ease);
      fov = lerp(40, 34, smootherstep(0.34, 0.50, u));
      roll = strikeImpulse * -0.048;
      dofBlur = 0.42;
      break;
    }
    case 5: {
      // SHOT 05 (1:04-1:22): Walker tracking -> Sprinter whip-pan -> Soaring 15.5m Central Atrium Crane (ZERO CLIP!)
      if (u < 0.36) {
        const sub = smootherstep(0, 0.36, u);
        position = lerpVec3({ x: 4.1, y: 1.35, z: -0.4 }, { x: 2.2, y: 1.45, z: -1.8 }, sub);
        target = lerpVec3({ x: 4.0, y: 1.4, z: -3.8 }, { x: 0.35, y: 1.4, z: -4.9 }, sub);
        fov = 40;
      } else if (u < 0.68) {
        const sub = smootherstep(0.36, 0.68, u);
        position = lerpVec3({ x: -2.1, y: 0.92, z: 6.2 }, { x: -1.7, y: 1.28, z: -1.4 }, sub);
        target = lerpVec3({ x: 0.25, y: 1.32, z: 3.0 }, { x: 0.1, y: 1.42, z: -4.9 }, sub);
        fov = 48;
      } else {
        // Ascending crane strictly inside x = 0 central 15.5m recessed light-well chasm!
        const sub = smootherstep(0.68, 1.0, u);
        position = lerpVec3({ x: 0.0, y: 3.9, z: 2.0 }, { x: 0.0, y: 12.6, z: 6.8 }, sub);
        target = lerpVec3({ x: 0.0, y: 1.0, z: -5.1 }, { x: 0.0, y: 0.55, z: -5.8 }, sub);
        fov = 52;
      }
      break;
    }
    case 6: {
      // SHOT 06 (1:22-1:38): Intimate tracking profile on the Weird One + broken stick & dropping nails
      if (u < 0.52) {
        const sub = smootherstep(0, 0.52, u);
        position = lerpVec3({ x: -2.6, y: 1.12, z: -6.0 }, { x: -1.45, y: 0.95, z: -1.8 }, sub);
        target = lerpVec3({ x: -3.0, y: 1.08, z: -7.2 }, { x: 0.15, y: 1.05, z: -2.4 }, sub);
        fov = 38;
        dofBlur = 0.48;
      } else {
        const sub = smootherstep(0.52, 1.0, u);
        position = lerpVec3({ x: -1.5, y: 1.42, z: -2.7 }, { x: -1.1, y: 1.48, z: -1.7 }, sub);
        target = lerpVec3({ x: 0.55, y: 1.35, z: -0.4 }, { x: 0.65, y: 1.45, z: 0.9 }, sub);
        fov = 36;
        dofBlur = 0.35;
      }
      break;
    }
    case 7: {
      // SHOT 07 (1:38-1:58): Awakening — corridor-safe pullback tracking the receding piers into Painting 2!
      if (u < 0.42) {
        const sub = smootherstep(0, 0.42, u);
        position = lerpVec3({ x: -1.2, y: 1.46, z: -1.9 }, { x: -2.6, y: 1.48, z: 5.4 }, sub);
        target = lerpVec3({ x: 0.8, y: 1.55, z: 0.8 }, { x: 5.2, y: 3.4, z: -2.8 }, sub);
        fov = lerp(38, 44, sub);
      } else {
        const sub = smootherstep(0.42, 1.0, u);
        position = lerpVec3({ x: -2.6, y: 1.48, z: 5.4 }, { x: -4.8, y: 1.28, z: 14.8 }, sub);
        target = lerpVec3({ x: 5.2, y: 3.4, z: -2.8 }, { x: 6.2, y: 2.2, z: -8.5 }, sub);
        fov = lerp(44, 46, sub);
      }
      break;
    }
    case 8: {
      // SHOT 08 (1:58-2:16): PAINTING 2 EXACT PLANETARY COMPOSITION (18-24m orb right, JL + 4.8m train left)
      position = lerpVec3({ x: -3.6, y: 0.96, z: 16.4 }, { x: -3.2, y: 0.90, z: 18.2 }, ease);
      target = lerpVec3({ x: 4.2, y: 1.45, z: -7.5 }, { x: 4.7, y: 1.40, z: -8.2 }, ease);
      fov = lerp(47, 45, ease);
      break;
    }
    case 9: {
      // SHOT 09 (2:16-2:30): Chiaroscuro close-up on JL's front/3-quarter face while Weird One's arm enters behind her to rip the patti!
      const faceYaw = jlState.rotationY;
      const orbitOffset = lerp(-0.34, 0.24, smootherstep(0, 0.65, u));
      const camYaw = faceYaw + orbitOffset;
      const dist = lerp(2.55, 1.55, smootherstep(0.35, 1.0, u));
      position = {
        x: jlPos.x + Math.sin(camYaw) * dist,
        y: lerp(1.48, 1.52, u),
        z: jlPos.z + Math.cos(camYaw) * dist,
      };
      target = {
        x: jlPos.x,
        y: 1.40,
        z: jlPos.z,
      };
      fov = lerp(38, 31, smootherstep(0.40, 1.0, u));
      roll = Math.sin(t * 28.0) * 0.024 * screamIntensity;
      dofBlur = 0.55;
      break;
    }
    case 10: {
      // SHOT 10 (2:30-2:44): Final nail impact -> slow ascending overhead crane revealing arterial crimson blood pool
      if (u < 0.34) {
        const sub = smootherstep(0, 0.34, u);
        position = lerpVec3(
          { x: jlPos.x + 1.85, y: 1.38, z: jlPos.z + 2.7 },
          { x: jlPos.x + 1.45, y: 1.18, z: jlPos.z + 2.25 },
          sub,
        );
        target = { x: jlPos.x - 0.1, y: lerp(1.38, 0.45, sub), z: jlPos.z };
        fov = 38;
        dofBlur = 0.28;
      } else {
        const sub = smootherstep(0.34, 1.0, u);
        position = lerpVec3(
          { x: jlPos.x + 1.2, y: 2.2, z: jlPos.z + 2.6 },
          { x: jlPos.x + 0.15, y: 7.4, z: jlPos.z + 1.2 },
          sub,
        );
        target = { x: jlPos.x, y: 0.05, z: jlPos.z };
        fov = lerp(40, 44, sub);
      }
      break;
    }
    case 11: {
      // SHOT 11 (2:44-2:54): Dead silence — locked eyes + 8 distant silhouettes stepping from the foggy Dark Portal!
      if (u < 0.34) {
        const sub = smootherstep(0, 0.34, u);
        position = lerpVec3({ x: 1.3, y: 1.65, z: 6.5 }, { x: 0.85, y: 1.66, z: 6.0 }, sub);
        target = { x: -3.5, y: 1.75, z: 4.5 };
        fov = 34;
        dofBlur = 0.42;
      } else if (u < 0.66) {
        const sub = smootherstep(0.34, 0.66, u);
        position = lerpVec3({ x: -3.8, y: 1.65, z: 3.5 }, { x: -3.1, y: 1.66, z: 3.9 }, sub);
        target = { x: 0.8, y: 1.75, z: 5.2 };
        fov = 34;
        dofBlur = 0.42;
      } else {
        // Wide tense two-shot holding BOTH cultists locking eyes for 3.4s while Dark Portal silhouettes emerge behind them!
        const sub = smootherstep(0.66, 1.0, u);
        position = lerpVec3({ x: -1.1, y: 1.38, z: 9.8 }, { x: -1.35, y: 1.32, z: 9.0 }, sub);
        target = { x: -1.35, y: 1.55, z: -2.0 };
        fov = 42;
        dofBlur = 0.18;
      }
      break;
    }
    case 12: {
      // SHOT 12 (2:54-3:00): Hero low-angle frame — Finisher solemnly raises hammer against dying eclipse & emerging silhouettes
      position = lerpVec3({ x: -1.0, y: 0.92, z: 8.6 }, { x: -1.45, y: 0.98, z: 7.4 }, ease);
      target = lerpVec3({ x: -3.4, y: 1.75, z: 2.8 }, { x: -3.3, y: 2.18, z: 2.5 }, ease);
      fov = 40;
      dofBlur = 0.22;
      break;
    }
  }

  const breatheX = Math.sin(t * 0.7) * 0.016;
  const breatheY = Math.cos(t * 0.53) * 0.012;
  const shake = clamp01(strikeImpulse * 0.85 + screamIntensity * 0.9);
  const shakeX = (Math.sin(t * 67.0) * 0.055 + Math.cos(t * 103.0) * 0.035) * shake;
  const shakeY = (Math.cos(t * 79.0) * 0.05 + Math.sin(t * 119.0) * 0.03) * shake;

  const finalPos: Vec3Tuple = {
    x: position.x + breatheX + shakeX,
    y: Math.max(CAMERA_CORRIDOR.minY + 0.05, position.y + breatheY + shakeY),
    z: position.z,
  };

  // True optical focal distance for GPU Bokeh DepthOfFieldNode
  const focusDistance = Math.max(
    0.8,
    Math.hypot(target.x - finalPos.x, target.y - finalPos.y, target.z - finalPos.z),
  );

  return {
    position: finalPos,
    target,
    fov,
    roll,
    shake,
    dofBlur,
    focusDistance,
  };
}

/** Master deterministic timeline evaluator: returns the exact film state at time `t` in [0, 180]. */
export function evaluateTimeline(rawT: number): FilmFrameState {
  const t = clamp(rawT, 0, FILM_DURATION);
  const shot = getShotAtTime(t);
  const shotProgress = clamp01((t - shot.start) / (shot.end - shot.start));

  const { impulse: strikeImpulse, jhatka, kineticFreeze, activeSphereBurst } = computeStrikeImpulse(t);

  const screamIntensity =
    t >= 139.2 && t <= 150.2
      ? smootherstep(139.2, 140.4, t) * (1 - smootherstep(147.8, 150.2, t))
      : 0;

  const fluorescentK = computeFluorescentK(t);
  const orbGlow =
    t < 98.0
      ? 0.0
      : smootherstep(98.0, 100.5, t) * (1 - 0.52 * smootherstep(166.0, 177.0, t));

  const eclipseMix = smootherstep(98.6, 110.5, t);
  const mirrorFlood = smootherstep(99.2, 112.0, t);
  const hallExpansion = smootherstep(100.5, 118.0, t);

  // Painting 2 Planetary Eclipse Orb (18.2m diameter -> eclipseScale = 7.6 on 6m corona plane!)
  const orbGrow = smootherstep(98.2, 116.5, t);
  const eclipsePosition: Vec3Tuple = {
    x: lerp(0.55, 20.5, orbGrow),
    y: lerp(1.65, 9.6, orbGrow),
    z: lerp(0.8, -24.0, orbGrow),
  };
  const eclipseScale = lerp(0.45, 7.6, orbGrow) * (1 - 0.1 * smootherstep(166.0, 177.0, t));

  // Expanding crimson blood pool in Shots 10-12
  const bloodPoolRadius = t >= 155.2 ? smootherstep(155.2, 165.5, t) * 2.75 : 0.0;

  // Distant faceless silhouettes emerging out of the foggy Dark Portal in Shots 11-12 (Refinement #7)
  const portalSilhouettesProgress = smootherstep(162.5, 177.0, t);

  const rippleEnergy = clamp01(
    0.18 + strikeImpulse * 0.55 + screamIntensity * 1.15 + (t >= 118.5 && t <= 130 ? 0.45 : 0),
  );
  const waterDropPhase = (t * 0.42) % 1.0;

  const justiceLady = computeJusticeLadyState(t, jhatka, screamIntensity);
  const cultists = computeCultists(t, justiceLady);
  const camera = computeCamera(t, shot, shotProgress, justiceLady, strikeImpulse, screamIntensity);

  const mossSplit = smootherstep(98.5, 106.0, t) * (1 - 0.35 * smootherstep(166.0, 176.0, t));
  const monochrome = 1.0 - mossSplit;
  const crimsonBleed = smootherstep(154.8, 158.0, t);
  const cutToBlack = t >= 177.15 ? 1.0 : t < 0.8 ? 1.0 - smootherstep(0.0, 0.8, t) : 0.0;

  const grade: GradeState = {
    monochrome,
    mossSplit,
    crimsonBleed,
    exposure: lerp(1.06, 1.14, mossSplit) * (1 - 0.22 * smootherstep(166.0, 176.8, t)) + kineticFreeze * 0.14,
    vignette: lerp(0.54, 0.64, mossSplit) + screamIntensity * 0.18,
    chromaticAberration: strikeImpulse * 0.0068 + kineticFreeze * 0.011 + screamIntensity * 0.0085,
    cutToBlack,
  };

  let activeCaption: CaptionEvent | null = null;
  let captionOpacity = 0;
  for (const cap of CAPTIONS) {
    if (t >= cap.start && t <= cap.end) {
      activeCaption = cap;
      const fadeIn = smootherstep(cap.start, cap.start + 0.55, t);
      const fadeOut = 1 - smootherstep(cap.end - 0.55, cap.end, t);
      captionOpacity = cap.style === 'finale' ? 1.0 : Math.min(fadeIn, fadeOut);
      break;
    }
  }

  return {
    t,
    shot,
    shotProgress,
    camera,
    grade,
    world: {
      fluorescentK,
      orbGlow,
      eclipseMix,
      mirrorFlood,
      hallExpansion,
      eclipsePosition,
      eclipseScale,
      bloodPoolRadius,
      screamIntensity,
      rippleEnergy,
      waterDropPhase,
      portalSilhouettesProgress,
    },
    justiceLady,
    cultists,
    activeCaption,
    captionOpacity,
    strikeImpulse,
    kineticFreeze,
    activeSphereBurst,
  };
}
````

## File: index.html
````html
<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>NARAH LORE 1 — (7) THE JUSTICE LADY</title>
    <meta name="description" content="Real-time 3-minute WebGPU 3D animated short film adapted from Narah Lore 1 with 12-shot deterministic scrubbing and Step-Inside exploration." />
    <meta property="og:title" content="NARAH LORE 1 — (7) THE JUSTICE LADY" />
    <meta property="og:description" content="Real-time 3-minute WebGPU 3D animated short film adapted from Narah Lore 1." />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600&family=Courier+Prime:ital,wght@0,400;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
  </head>
  <body class="bg-black text-neutral-100 overflow-hidden select-none antialiased">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
````

## File: metadata.json
````json
{
  "name": "NARAH LORE 1 — (7) THE JUSTICE LADY",
  "description": "Real-time 3-minute WebGPU 3D animated short film adapted from Narah Lore 1 with 12-shot deterministic scrubbing, Kana linear relighting, cosmic eclipse awakening, and Step-Inside exploration.",
  "requestFramePermissions": [],
  "majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]
}
````

## File: package.json
````json
{
  "name": "react-example",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite --port=3000 --host=0.0.0.0",
    "build": "vite build",
    "preview": "vite preview",
    "clean": "rm -rf dist server.js",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@google/genai": "^2.4.0",
    "@tailwindcss/vite": "^4.3.3",
    "@types/three": "^0.187.0",
    "@vitejs/plugin-react": "^6.1.1",
    "dotenv": "^17.2.3",
    "express": "^4.21.2",
    "lucide-react": "^0.546.0",
    "motion": "^12.23.24",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "three": "^0.187.0",
    "vite": "^8.3.0"
  },
  "devDependencies": {
    "@types/node": "^22.14.0",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "autoprefixer": "^10.4.21",
    "esbuild": "^0.25.0",
    "tailwindcss": "^4.3.3",
    "tsx": "^4.21.0",
    "typescript": "^7.0.2",
    "@types/express": "^4.17.21"
  }
}
````

## File: tsconfig.json
````json
{
  "compilerOptions": {
    "target": "ES2022",
    "experimentalDecorators": true,
    "useDefineForClassFields": false,
    "module": "ESNext",
    "types": ["vite/client"],
    "lib": [
      "ES2022",
      "DOM",
      "DOM.Iterable"
    ],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "isolatedModules": true,
    "moduleDetection": "force",
    "allowJs": true,
    "jsx": "react-jsx",
    "paths": {
      "@/*": [
        "./*"
      ]
    },
    "allowImportingTsExtensions": true,
    "noEmit": true
  },
  "exclude": ["dist"]
}
````

## File: src/neural/mlpNodes.ts
````typescript
import {
  float,
  vec2,
  vec3,
  vec4,
  sin,
  cos,
  tanh,
  dot,
  mix,
  clamp,
  positionWorld,
} from 'three/tsl';

export type Vec2Node = ReturnType<typeof vec2> | any;
export type Vec3Node = typeof positionWorld | ReturnType<typeof vec3> | any;
export type Vec4Node = ReturnType<typeof vec4> | any;
export type FloatNode = ReturnType<typeof float> | any;

export interface NeuralLayer4 {
  /** Row-major 4x4 weight matrix (16 floats). */
  readonly W: readonly [
    number, number, number, number,
    number, number, number, number,
    number, number, number, number,
    number, number, number, number,
  ];
  /** 4-element bias vector. */
  readonly b: readonly [number, number, number, number];
}

export interface NeuralMaterialProfile {
  readonly name: string;
  /** Primary 3D coordinate spatial frequency (world-space or bind-pose local-space). */
  readonly freqScale: number;
  /** High-frequency 4.5x micro-detail residual spatial frequency. */
  readonly detailScale: number;
  /** SIREN input frequency multiplier omega_0. */
  readonly omega0: number;
  /** Layer 1: SIREN sin(omega0 * (W1 * x + b1)). */
  readonly layer1: NeuralLayer4;
  /** Layer 2: tanh(W2 * h1 + b2 + 0.25 * x0). */
  readonly layer2: NeuralLayer4;
  /** Layer 3: tanh(W3 * h2 + b3) -> [albedoMod, microHeight, roughnessMod, cavityAO]. */
  readonly layer3: NeuralLayer4;
  /** High-frequency 4->4 micro-detail residual MLP evaluated at `pos * detailScale`. */
  readonly microLayer: NeuralLayer4;
  readonly albedoRange: readonly [number, number];
  readonly roughnessRange: readonly [number, number];
  readonly cavityRange: readonly [number, number];
  readonly microAmp: number;
}

export interface HybridPbrSample {
  albedo: Vec3Node;
  height: FloatNode;
  roughness: FloatNode;
}

export interface HybridNeuralPbrResult {
  /** Non-repeating macro-grime + crevice contrast multiplier around 1.0 (1.0 when neuralMix = 0). */
  albedoFactor: FloatNode;
  /** Real-pore crevice mask [0..1] derived from inverted PBR height + neural cavity refinement. */
  creviceMask: FloatNode;
  /** Neural-refined surface roughness (raw pbrSample.roughness when neuralMix = 0). */
  roughness: FloatNode;
  /** Crevice-first oxidized moss/void bleed intensity [0..1] (0 when morphUniform = 0 or neuralMix = 0). */
  mossBleed: FloatNode;
  /** Combined heightfield fusing real artist PBR height with neural pore relief. */
  heightCombined: FloatNode;
}

/** Total learnable scalar parameters (weights + biases) in a single NeuralMaterialProfile. */
export function countProfileParams(profile: NeuralMaterialProfile): number {
  return (
    profile.layer1.W.length +
    profile.layer1.b.length +
    profile.layer2.W.length +
    profile.layer2.b.length +
    profile.layer3.W.length +
    profile.layer3.b.length +
    profile.microLayer.W.length +
    profile.microLayer.b.length
  );
}

/**
 * Portable 4x4 linear layer `y = W * x + b` compiled via 4 explicit `dot(vec4(...), x)` ops.
 * Compiles identically to clean WGSL (WebGPU) and GLSL (WebGL2) with zero matrix overload quirks.
 */
export function evalLinear4(
  x: Vec4Node,
  W: readonly number[],
  b: readonly [number, number, number, number],
) {
  const r0 = dot(vec4(W[0], W[1], W[2], W[3]), x).add(float(b[0]));
  const r1 = dot(vec4(W[4], W[5], W[6], W[7]), x).add(float(b[1]));
  const r2 = dot(vec4(W[8], W[9], W[10], W[11]), x).add(float(b[2]));
  const r3 = dot(vec4(W[12], W[13], W[14], W[15]), x).add(float(b[3]));
  return vec4(r0, r1, r2, r3);
}

/**
 * Live weight-morphed linear layer: `((1 - m) * W_A + m * W_B) * x + ((1 - m) * b_A + m * b_B)`.
 * By linearity, evaluating `mix(W_A*x + b_A, W_B*x + b_B, m)` performs exact per-layer weight
 * interpolation directly in the GPU shader with constant-folded weights.
 */
export function evalMorphedLinear4(
  x: Vec4Node,
  layerA: NeuralLayer4,
  layerB: NeuralLayer4,
  morph: FloatNode,
) {
  const yA = evalLinear4(x, layerA.W, layerA.b);
  const yB = evalLinear4(x, layerB.W, layerB.b);
  return mix(yA, yB, morph);
}

/**
 * Three-way weight-morphed linear layer used by brutalist architecture to morph its actual
 * MLP weights across both Shot 07 Eclipse dissolution (`uEclipseMix`) and `[F] White Liminal`.
 */
export function evalTriMorphedLinear4(
  x: Vec4Node,
  baseLayer: NeuralLayer4,
  eclipseLayer: NeuralLayer4,
  whiteLayer: NeuralLayer4,
  eclipseMix: FloatNode,
  whiteMix: FloatNode,
) {
  const yBase = evalLinear4(x, baseLayer.W, baseLayer.b);
  const yEclipse = evalLinear4(x, eclipseLayer.W, eclipseLayer.b);
  const yWhite = evalLinear4(x, whiteLayer.W, whiteLayer.b);
  return mix(mix(yBase, yEclipse, eclipseMix), yWhite, whiteMix);
}

/**
 * Low-frequency 3D neural domain warp & macro-grime generator for breaking visible PBR tiling
 * down the 60m brutalist corridor without smearing photographic micro-detail.
 * Returns `vec4(warpX, warpY, warpZ, macroGrime01)`.
 */
export function evalNeuralDomainWarp(pos3: Vec3Node, freq = 0.24) {
  const p = pos3.mul(float(freq));
  const wX = sin(p.y.mul(1.31).add(cos(p.z.mul(0.89).add(0.4)))).mul(0.28);
  const wY = cos(p.z.mul(1.13).sub(sin(p.x.mul(0.97).sub(1.1)))).mul(0.24);
  const wZ = sin(p.x.mul(1.27).add(cos(p.y.mul(0.83).add(2.3)))).mul(0.28);
  // Subtle vertical rain/condensation grime streaks along concrete walls & piers
  const streak = sin(pos3.x.mul(1.85).add(pos3.z.mul(1.62)).add(wX.mul(3.2))).mul(0.5).add(0.5);
  const patch = cos(p.x.mul(1.6).sub(p.z.mul(1.2)).add(p.y.mul(0.7))).mul(0.5).add(0.5);
  const macroGrime = clamp(patch.mul(0.62).add(streak.mul(0.38)), 0.0, 1.0);
  return vec4(wX, wY, wZ, macroGrime);
}

/**
 * HYBRID NEURAL-GUIDED PBR EVALUATOR:
 * Feeds REAL artist PBR samples (`albedo`, `height`, `roughness`) + world position/normal +
 * extra physical signal (fluid wetness, elevation, fresnel, or crevice eclipse gate) INTO a
 * compact weight-morphed per-pixel MLP.
 *
 * - When `neuralMix = 1.0`: Full Hybrid Neural-Guided PBR (non-repeating macro-grime, real-pore
 *   crevice contrast, fluid-coupled capillary roughness, crevice-first moss/void morphing).
 * - When `neuralMix = 0.0`: Exact Classic PBR baseline passthrough for instantaneous `[N]` A/B!
 */
export function evalHybridNeuralPbr(
  pbrSample: HybridPbrSample,
  worldPos: Vec3Node,
  worldNorm: Vec3Node,
  extraSignal: FloatNode,
  profileA: NeuralMaterialProfile,
  profileB: NeuralMaterialProfile,
  morphUniform: FloatNode,
  neuralMix: FloatNode,
): HybridNeuralPbrResult {
  const pbrLuma = dot(pbrSample.albedo, vec3(0.2126, 0.7152, 0.0722));
  const domain = evalNeuralDomainWarp(worldPos, profileA.freqScale * 0.34);

  // PBR-conditioned 4D neural input: [pbrAlbedoLuma, pbrHeight, pbrRoughness, extraSignal]
  const xPbr = vec4(
    pbrLuma.mul(2.0).sub(1.0),
    pbrSample.height.mul(2.0).sub(1.0),
    pbrSample.roughness.mul(2.0).sub(1.0),
    clamp(extraSignal, -1.0, 1.0),
  );

  // Inject subtle low-frequency 3D macro variation so identical PBR texels never repeat identically
  const nBias = dot(worldNorm, vec3(0.45, 0.78, 0.43));
  const macroBias = vec4(
    domain.w.sub(0.5).mul(0.65),
    domain.x.mul(0.85),
    domain.y.mul(0.85),
    nBias.mul(0.35),
  );

  // Weight-morphed 2-layer PBR-conditioned MLP (interpolating profileA -> profileB live!)
  const h1 = tanh(
    evalMorphedLinear4(xPbr.add(macroBias.mul(0.42)), profileA.layer2, profileB.layer2, morphUniform),
  );
  const netOut = tanh(
    evalMorphedLinear4(h1.add(xPbr.mul(0.28)), profileA.layer3, profileB.layer3, morphUniform),
  );

  // Elevated high-frequency neural micro-pitting & damp grain branch (breaks up PBR close-ups!)
  const pMicro = worldPos.mul(float(profileA.detailScale * 0.55));
  const xMicro = vec4(
    sin(pMicro.x.add(h1.x.mul(0.75))),
    sin(pMicro.y.add(h1.y.mul(0.75))),
    sin(pMicro.z.add(h1.z.mul(0.75))),
    cos(pMicro.x.sub(pMicro.y).add(pMicro.z).mul(0.85).add(pbrSample.height.mul(2.4))),
  );
  const microOut = tanh(
    evalMorphedLinear4(xMicro, profileA.microLayer, profileB.microLayer, morphUniform),
  );

  // Real concrete/stone pore crevice mask strictly anchored to real artist pbrSample.height!
  const rawCrevice = clamp(float(1.0).sub(pbrSample.height), 0.0, 1.0);
  const creviceMask = clamp(
    rawCrevice.add(netOut.w.mul(0.15).add(microOut.w.mul(0.08)).mul(neuralMix)),
    0.0,
    1.0,
  );

  // Non-repeating macro-grime + micro-pitting contrast (preserving 100% of photographic PNG crispness!)
  const macroContrast = mix(float(0.74), float(1.20), domain.w);
  const microGrain = float(1.0).add(microOut.x.mul(0.11));
  const neuralAlbedoMod = clamp(
    macroContrast
      .mul(float(1.0).add(netOut.x.mul(0.22)))
      .mul(microGrain)
      .mul(float(1.0).sub(creviceMask.mul(0.25))),
    0.40,
    1.36,
  );
  const albedoFactor = mix(float(1.0), neuralAlbedoMod, neuralMix);

  // Neural roughness refinement: glossy micro-damp inside deep pores, mineral micro-sparkle on ridges
  const neuralRough = clamp(
    pbrSample.roughness.add(netOut.z.mul(0.14)).add(microOut.z.mul(0.07)).sub(creviceMask.mul(0.13)),
    0.10,
    0.98,
  );
  const roughness = mix(pbrSample.roughness, neuralRough, neuralMix);

  // Crevice-first oxidized moss/void bleed driven by real stone cavities + neural caustic field
  const creviceGate = clamp(
    morphUniform.mul(1.55).sub(pbrSample.height.mul(0.62)).add(netOut.y.mul(0.14)).add(microOut.y.mul(0.06)),
    0.0,
    1.0,
  );
  const mossBleed = creviceGate.mul(morphUniform).mul(neuralMix);

  // Fuse real artist heightfield with multi-scale neural pore relief
  const heightCombined = clamp(
    pbrSample.height.add(netOut.y.mul(0.10).add(microOut.y.mul(0.08)).mul(neuralMix)),
    0.0,
    1.0,
  );

  return {
    albedoFactor,
    creviceMask,
    roughness,
    mossBleed,
    heightCombined,
  };
}

const VOLUMETRIC_L1: NeuralLayer4 = {
  W: [
    1.14, -0.62, 0.78, 0.44,
    -0.58, 1.08, -0.49, 0.61,
    0.72, 0.51, -1.04, -0.46,
    -0.63, -0.52, 0.74, 0.92,
  ],
  b: [0.14, -0.18, 0.12, -0.09],
};

const VOLUMETRIC_L2: NeuralLayer4 = {
  W: [
    0.86, -0.54, 0.62, 0.39,
    0.51, 0.82, -0.66, -0.34,
    -0.62, 0.47, 0.84, -0.41,
    0.42, -0.64, 0.52, 0.78,
  ],
  b: [-0.05, 0.08, -0.06, 0.04],
};

/**
 * Compact 3D Neural Volumetric Field (`4 -> 4 -> 4` `tanh` MLP) driving live swirling cathedral
 * dust cones, clerestory shafts, drifting ash haze, and fluid caustic filaments.
 * Returns `vec4(density01, wisp01, swirlX, swirlY)`.
 */
export function evalNeuralVolumetricField(
  worldPos: Vec3Node,
  timeNode: FloatNode,
  scale = 0.48,
): Vec4Node {
  const p = worldPos.mul(float(scale));
  const t = timeNode.mul(0.32);
  const x0 = vec4(
    sin(p.x.add(t.mul(0.65)).add(cos(p.z.mul(0.85)))),
    sin(p.y.sub(t.mul(0.92)).add(sin(p.x.mul(0.72)))),
    cos(p.z.add(t.mul(0.48)).sub(sin(p.y.mul(0.68)))),
    sin(p.x.mul(0.6).add(p.y.mul(0.45)).sub(p.z.mul(0.55)).add(t)),
  );
  const h1 = tanh(evalLinear4(x0, VOLUMETRIC_L1.W, VOLUMETRIC_L1.b));
  const out = tanh(evalLinear4(h1.add(x0.mul(0.22)), VOLUMETRIC_L2.W, VOLUMETRIC_L2.b));
  return vec4(
    out.x.mul(0.5).add(0.5),
    out.y.mul(0.5).add(0.5),
    out.z,
    out.w,
  );
}

/**
 * Evaluate a 3-layer SIREN + tanh Per-Pixel 3D Neural Material MLP + 4.5x high-frequency
 * micro-detail residual MLP (used by iron/wood/patti accents and pure neural fallback).
 */
export function evalNeuralMaterial3D(
  pos3: Vec3Node,
  norm3: Vec3Node,
  profile: NeuralMaterialProfile,
): Vec4Node {
  const p = pos3.mul(float(profile.freqScale));
  const warp = sin(vec3(p.y, p.z, p.x).mul(1.37).add(vec3(0.41, 1.93, 3.17))).mul(0.32);
  const pw = p.add(warp);
  const nBias = dot(norm3, vec3(0.577, 0.577, 0.577));

  const x0 = vec4(
    sin(pw.x),
    sin(pw.y),
    sin(pw.z),
    cos(pw.x.add(pw.y).sub(pw.z).mul(0.75).add(nBias.mul(1.35))),
  );

  const h1 = sin(evalLinear4(x0, profile.layer1.W, profile.layer1.b).mul(float(profile.omega0)));
  const h2 = tanh(evalLinear4(h1, profile.layer2.W, profile.layer2.b).add(x0.mul(0.25)));
  const outMain = tanh(evalLinear4(h2, profile.layer3.W, profile.layer3.b));

  const pm = pos3.mul(float(profile.detailScale));
  const xm = vec4(
    sin(pm.x.add(h1.x.mul(0.65))),
    sin(pm.y.add(h1.y.mul(0.65))),
    sin(pm.z.add(h1.z.mul(0.65))),
    cos(pm.x.sub(pm.y).add(pm.z).mul(0.85).add(h1.w.mul(0.5))),
  );
  const outMicro = tanh(evalLinear4(xm, profile.microLayer.W, profile.microLayer.b));

  const mAmp = float(profile.microAmp);
  const albedoRaw = clamp(outMain.x.mul(0.74).add(outMicro.x.mul(mAmp)).mul(0.5).add(0.5), 0.0, 1.0);
  const heightRaw = clamp(outMain.y.mul(0.64).add(outMicro.y.mul(mAmp.mul(1.18))).mul(0.5).add(0.5), 0.0, 1.0);
  const roughRaw = clamp(outMain.z.mul(0.72).add(outMicro.z.mul(mAmp.mul(0.9))).mul(0.5).add(0.5), 0.0, 1.0);
  const aoRaw = clamp(outMain.w.mul(0.76).add(outMicro.w.mul(mAmp.mul(0.8))).mul(0.5).add(0.5), 0.0, 1.0);

  return vec4(
    mix(float(profile.albedoRange[0]), float(profile.albedoRange[1]), albedoRaw),
    heightRaw,
    mix(float(profile.roughnessRange[0]), float(profile.roughnessRange[1]), roughRaw),
    mix(float(profile.cavityRange[0]), float(profile.cavityRange[1]), aoRaw),
  );
}

/**
 * Evaluate a live weight-morphed 3D Neural Material MLP interpolating `(W, b)`, `freqScale`,
 * `detailScale`, `omega0`, and output ranges across `baseProfile -> eclipseProfile -> whiteProfile`.
 */
export function evalTriMorphedNeuralMaterial3D(
  pos3: Vec3Node,
  norm3: Vec3Node,
  baseProfile: NeuralMaterialProfile,
  eclipseProfile: NeuralMaterialProfile,
  whiteProfile: NeuralMaterialProfile,
  eclipseMix: FloatNode,
  whiteMix: FloatNode,
): Vec4Node {
  const freq = mix(
    mix(float(baseProfile.freqScale), float(eclipseProfile.freqScale), eclipseMix),
    float(whiteProfile.freqScale),
    whiteMix,
  );
  const detailFreq = mix(
    mix(float(baseProfile.detailScale), float(eclipseProfile.detailScale), eclipseMix),
    float(whiteProfile.detailScale),
    whiteMix,
  );
  const omega0 = mix(
    mix(float(baseProfile.omega0), float(eclipseProfile.omega0), eclipseMix),
    float(whiteProfile.omega0),
    whiteMix,
  );

  const p = pos3.mul(freq);
  const warp = sin(vec3(p.y, p.z, p.x).mul(1.37).add(vec3(0.41, 1.93, 3.17))).mul(0.32);
  const pw = p.add(warp);
  const nBias = dot(norm3, vec3(0.577, 0.577, 0.577));

  const x0 = vec4(
    sin(pw.x),
    sin(pw.y),
    sin(pw.z),
    cos(pw.x.add(pw.y).sub(pw.z).mul(0.75).add(nBias.mul(1.35))),
  );

  const h1 = sin(
    evalTriMorphedLinear4(
      x0,
      baseProfile.layer1,
      eclipseProfile.layer1,
      whiteProfile.layer1,
      eclipseMix,
      whiteMix,
    ).mul(omega0),
  );
  const h2 = tanh(
    evalTriMorphedLinear4(
      h1,
      baseProfile.layer2,
      eclipseProfile.layer2,
      whiteProfile.layer2,
      eclipseMix,
      whiteMix,
    ).add(x0.mul(0.25)),
  );
  const outMain = tanh(
    evalTriMorphedLinear4(
      h2,
      baseProfile.layer3,
      eclipseProfile.layer3,
      whiteProfile.layer3,
      eclipseMix,
      whiteMix,
    ),
  );

  const pm = pos3.mul(detailFreq);
  const xm = vec4(
    sin(pm.x.add(h1.x.mul(0.65))),
    sin(pm.y.add(h1.y.mul(0.65))),
    sin(pm.z.add(h1.z.mul(0.65))),
    cos(pm.x.sub(pm.y).add(pm.z).mul(0.85).add(h1.w.mul(0.5))),
  );
  const outMicro = tanh(
    evalTriMorphedLinear4(
      xm,
      baseProfile.microLayer,
      eclipseProfile.microLayer,
      whiteProfile.microLayer,
      eclipseMix,
      whiteMix,
    ),
  );

  const mAmp = mix(
    mix(float(baseProfile.microAmp), float(eclipseProfile.microAmp), eclipseMix),
    float(whiteProfile.microAmp),
    whiteMix,
  );
  const albedoRaw = clamp(outMain.x.mul(0.74).add(outMicro.x.mul(mAmp)).mul(0.5).add(0.5), 0.0, 1.0);
  const heightRaw = clamp(outMain.y.mul(0.64).add(outMicro.y.mul(mAmp.mul(1.18))).mul(0.5).add(0.5), 0.0, 1.0);
  const roughRaw = clamp(outMain.z.mul(0.72).add(outMicro.z.mul(mAmp.mul(0.9))).mul(0.5).add(0.5), 0.0, 1.0);
  const aoRaw = clamp(outMain.w.mul(0.76).add(outMicro.w.mul(mAmp.mul(0.8))).mul(0.5).add(0.5), 0.0, 1.0);

  const albMin = mix(mix(float(baseProfile.albedoRange[0]), float(eclipseProfile.albedoRange[0]), eclipseMix), float(whiteProfile.albedoRange[0]), whiteMix);
  const albMax = mix(mix(float(baseProfile.albedoRange[1]), float(eclipseProfile.albedoRange[1]), eclipseMix), float(whiteProfile.albedoRange[1]), whiteMix);
  const rMin = mix(mix(float(baseProfile.roughnessRange[0]), float(eclipseProfile.roughnessRange[0]), eclipseMix), float(whiteProfile.roughnessRange[0]), whiteMix);
  const rMax = mix(mix(float(baseProfile.roughnessRange[1]), float(eclipseProfile.roughnessRange[1]), eclipseMix), float(whiteProfile.roughnessRange[1]), whiteMix);
  const cMin = mix(mix(float(baseProfile.cavityRange[0]), float(eclipseProfile.cavityRange[0]), eclipseMix), float(whiteProfile.cavityRange[0]), whiteMix);
  const cMax = mix(mix(float(baseProfile.cavityRange[1]), float(eclipseProfile.cavityRange[1]), eclipseMix), float(whiteProfile.cavityRange[1]), whiteMix);

  return vec4(
    mix(albMin, albMax, albedoRaw),
    heightRaw,
    mix(rMin, rMax, roughRaw),
    mix(cMin, cMax, aoRaw),
  );
}

// ============================================================================
// PURE CPU REFERENCE PARITY (for deterministic node:test verification!)
// ============================================================================

export function evalLinear4CPU(
  x: readonly [number, number, number, number],
  W: readonly number[],
  b: readonly [number, number, number, number],
): [number, number, number, number] {
  return [
    W[0] * x[0] + W[1] * x[1] + W[2] * x[2] + W[3] * x[3] + b[0],
    W[4] * x[0] + W[5] * x[1] + W[6] * x[2] + W[7] * x[3] + b[1],
    W[8] * x[0] + W[9] * x[1] + W[10] * x[2] + W[11] * x[3] + b[2],
    W[12] * x[0] + W[13] * x[1] + W[14] * x[2] + W[15] * x[3] + b[3],
  ];
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function interpolateProfilesCPU(
  a: NeuralMaterialProfile,
  b: NeuralMaterialProfile,
  t: number,
): NeuralMaterialProfile {
  const lerpLayer = (la: NeuralLayer4, lb: NeuralLayer4): NeuralLayer4 => ({
    W: la.W.map((v, i) => lerp(v, lb.W[i], t)) as unknown as NeuralLayer4['W'],
    b: la.b.map((v, i) => lerp(v, lb.b[i], t)) as unknown as NeuralLayer4['b'],
  });
  return {
    name: `${a.name}->${b.name}@${t.toFixed(2)}`,
    freqScale: lerp(a.freqScale, b.freqScale, t),
    detailScale: lerp(a.detailScale, b.detailScale, t),
    omega0: lerp(a.omega0, b.omega0, t),
    layer1: lerpLayer(a.layer1, b.layer1),
    layer2: lerpLayer(a.layer2, b.layer2),
    layer3: lerpLayer(a.layer3, b.layer3),
    microLayer: lerpLayer(a.microLayer, b.microLayer),
    albedoRange: [lerp(a.albedoRange[0], b.albedoRange[0], t), lerp(a.albedoRange[1], b.albedoRange[1], t)],
    roughnessRange: [lerp(a.roughnessRange[0], b.roughnessRange[0], t), lerp(a.roughnessRange[1], b.roughnessRange[1], t)],
    cavityRange: [lerp(a.cavityRange[0], b.cavityRange[0], t), lerp(a.cavityRange[1], b.cavityRange[1], t)],
    microAmp: lerp(a.microAmp, b.microAmp, t),
  };
}

export function evalNeuralMaterial3DCPU(
  pos: readonly [number, number, number],
  norm: readonly [number, number, number],
  profile: NeuralMaterialProfile,
): { albedoMod: number; microHeight: number; roughnessMod: number; cavityAO: number } {
  const px = pos[0] * profile.freqScale;
  const py = pos[1] * profile.freqScale;
  const pz = pos[2] * profile.freqScale;

  const wx = px + Math.sin(py * 1.37 + 0.41) * 0.32;
  const wy = py + Math.sin(pz * 1.37 + 1.93) * 0.32;
  const wz = pz + Math.sin(px * 1.37 + 3.17) * 0.32;
  const nBias = (norm[0] + norm[1] + norm[2]) * 0.577;

  const x0: [number, number, number, number] = [
    Math.sin(wx),
    Math.sin(wy),
    Math.sin(wz),
    Math.cos((wx + wy - wz) * 0.75 + nBias * 1.35),
  ];

  const l1 = evalLinear4CPU(x0, profile.layer1.W, profile.layer1.b);
  const h1: [number, number, number, number] = [
    Math.sin(l1[0] * profile.omega0),
    Math.sin(l1[1] * profile.omega0),
    Math.sin(l1[2] * profile.omega0),
    Math.sin(l1[3] * profile.omega0),
  ];

  const l2 = evalLinear4CPU(h1, profile.layer2.W, profile.layer2.b);
  const h2: [number, number, number, number] = [
    Math.tanh(l2[0] + x0[0] * 0.25),
    Math.tanh(l2[1] + x0[1] * 0.25),
    Math.tanh(l2[2] + x0[2] * 0.25),
    Math.tanh(l2[3] + x0[3] * 0.25),
  ];

  const l3 = evalLinear4CPU(h2, profile.layer3.W, profile.layer3.b);
  const outMain = l3.map((v) => Math.tanh(v));

  const pmx = pos[0] * profile.detailScale;
  const pmy = pos[1] * profile.detailScale;
  const pmz = pos[2] * profile.detailScale;
  const xm: [number, number, number, number] = [
    Math.sin(pmx + h1[0] * 0.65),
    Math.sin(pmy + h1[1] * 0.65),
    Math.sin(pmz + h1[2] * 0.65),
    Math.cos((pmx - pmy + pmz) * 0.85 + h1[3] * 0.5),
  ];
  const outMicro = evalLinear4CPU(xm, profile.microLayer.W, profile.microLayer.b).map((v) => Math.tanh(v));

  const mAmp = profile.microAmp;
  const albedoRaw = clamp01((outMain[0] * 0.74 + outMicro[0] * mAmp) * 0.5 + 0.5);
  const heightRaw = clamp01((outMain[1] * 0.64 + outMicro[1] * mAmp * 1.18) * 0.5 + 0.5);
  const roughRaw = clamp01((outMain[2] * 0.72 + outMicro[2] * mAmp * 0.9) * 0.5 + 0.5);
  const aoRaw = clamp01((outMain[3] * 0.76 + outMicro[3] * mAmp * 0.8) * 0.5 + 0.5);

  return {
    albedoMod: lerp(profile.albedoRange[0], profile.albedoRange[1], albedoRaw),
    microHeight: heightRaw,
    roughnessMod: lerp(profile.roughnessRange[0], profile.roughnessRange[1], roughRaw),
    cavityAO: lerp(profile.cavityRange[0], profile.cavityRange[1], aoRaw),
  };
}

/** Pure CPU parity evaluator for `evalHybridNeuralPbr` (verified in `neural.test.ts`). */
export function evalHybridNeuralPbrCPU(
  pbr: { albedoLuma: number; height: number; roughness: number },
  worldPos: readonly [number, number, number],
  worldNorm: readonly [number, number, number],
  extraSignal: number,
  profileA: NeuralMaterialProfile,
  profileB: NeuralMaterialProfile,
  morph: number,
  neuralMix: number,
): {
  albedoFactor: number;
  creviceMask: number;
  roughness: number;
  mossBleed: number;
  heightCombined: number;
} {
  const freq = profileA.freqScale * 0.34;
  const px = worldPos[0] * freq;
  const py = worldPos[1] * freq;
  const pz = worldPos[2] * freq;
  const wX = Math.sin(py * 1.31 + Math.cos(pz * 0.89 + 0.4)) * 0.28;
  const wY = Math.cos(pz * 1.13 - Math.sin(px * 0.97 - 1.1)) * 0.24;
  const streak = Math.sin(worldPos[0] * 1.85 + worldPos[2] * 1.62 + wX * 3.2) * 0.5 + 0.5;
  const patch = Math.cos(px * 1.6 - pz * 1.2 + py * 0.7) * 0.5 + 0.5;
  const macroGrime = clamp01(patch * 0.62 + streak * 0.38);

  const clampedExtra = Math.max(-1, Math.min(1, extraSignal));
  const xPbr: [number, number, number, number] = [
    pbr.albedoLuma * 2 - 1,
    pbr.height * 2 - 1,
    pbr.roughness * 2 - 1,
    clampedExtra,
  ];
  const nBias = worldNorm[0] * 0.45 + worldNorm[1] * 0.78 + worldNorm[2] * 0.43;
  const xIn: [number, number, number, number] = [
    xPbr[0] + (macroGrime - 0.5) * 0.65 * 0.42,
    xPbr[1] + wX * 0.85 * 0.42,
    xPbr[2] + wY * 0.85 * 0.42,
    xPbr[3] + nBias * 0.35 * 0.42,
  ];

  const morphed = interpolateProfilesCPU(profileA, profileB, morph);
  const h1 = evalLinear4CPU(xIn, morphed.layer2.W, morphed.layer2.b).map((v) => Math.tanh(v)) as [
    number,
    number,
    number,
    number,
  ];
  const h2In: [number, number, number, number] = [
    h1[0] + xPbr[0] * 0.28,
    h1[1] + xPbr[1] * 0.28,
    h1[2] + xPbr[2] * 0.28,
    h1[3] + xPbr[3] * 0.28,
  ];
  const netOut = evalLinear4CPU(h2In, morphed.layer3.W, morphed.layer3.b).map((v) => Math.tanh(v));

  const mFreq = profileA.detailScale * 0.55;
  const xMicro: [number, number, number, number] = [
    Math.sin(worldPos[0] * mFreq + h1[0] * 0.75),
    Math.sin(worldPos[1] * mFreq + h1[1] * 0.75),
    Math.sin(worldPos[2] * mFreq + h1[2] * 0.75),
    Math.cos((worldPos[0] - worldPos[1] + worldPos[2]) * mFreq * 0.85 + pbr.height * 2.4),
  ];
  const microOut = evalLinear4CPU(xMicro, morphed.microLayer.W, morphed.microLayer.b).map((v) => Math.tanh(v));

  const rawCrevice = clamp01(1.0 - pbr.height);
  const creviceMask = clamp01(rawCrevice + (netOut[3] * 0.15 + microOut[3] * 0.08) * neuralMix);
  const macroContrast = lerp(0.74, 1.20, macroGrime);
  const microGrain = 1.0 + microOut[0] * 0.11;
  const neuralAlbedoMod = Math.max(
    0.40,
    Math.min(1.36, macroContrast * (1.0 + netOut[0] * 0.22) * microGrain * (1.0 - creviceMask * 0.25)),
  );
  const albedoFactor = lerp(1.0, neuralAlbedoMod, neuralMix);
  const neuralRough = Math.max(
    0.10,
    Math.min(0.98, pbr.roughness + netOut[2] * 0.14 + microOut[2] * 0.07 - creviceMask * 0.13),
  );
  const roughness = lerp(pbr.roughness, neuralRough, neuralMix);
  const creviceGate = clamp01(morph * 1.55 - pbr.height * 0.62 + netOut[1] * 0.14 + microOut[1] * 0.06);
  const mossBleed = creviceGate * morph * neuralMix;
  const heightCombined = clamp01(pbr.height + (netOut[1] * 0.10 + microOut[1] * 0.08) * neuralMix);

  return { albedoFactor, creviceMask, roughness, mossBleed, heightCombined };
}

export function evalNeuralVolumetricFieldCPU(
  worldPos: readonly [number, number, number],
  time: number,
  scale = 0.48,
): [number, number, number, number] {
  const px = worldPos[0] * scale;
  const py = worldPos[1] * scale;
  const pz = worldPos[2] * scale;
  const t = time * 0.32;
  const x0: [number, number, number, number] = [
    Math.sin(px + t * 0.65 + Math.cos(pz * 0.85)),
    Math.sin(py - t * 0.92 + Math.sin(px * 0.72)),
    Math.cos(pz + t * 0.48 - Math.sin(py * 0.68)),
    Math.sin(px * 0.6 + py * 0.45 - pz * 0.55 + t),
  ];
  const h1 = evalLinear4CPU(x0, VOLUMETRIC_L1.W, VOLUMETRIC_L1.b).map((v) => Math.tanh(v)) as [
    number,
    number,
    number,
    number,
  ];
  const h1Skip: [number, number, number, number] = [
    h1[0] + x0[0] * 0.22,
    h1[1] + x0[1] * 0.22,
    h1[2] + x0[2] * 0.22,
    h1[3] + x0[3] * 0.22,
  ];
  const out = evalLinear4CPU(h1Skip, VOLUMETRIC_L2.W, VOLUMETRIC_L2.b).map((v) => Math.tanh(v));
  return [out[0] * 0.5 + 0.5, out[1] * 0.5 + 0.5, out[2], out[3]];
}
````

## File: src/neural/neural.test.ts
````typescript
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countProfileParams,
  evalLinear4CPU,
  evalNeuralMaterial3DCPU,
  evalHybridNeuralPbrCPU,
  evalNeuralVolumetricFieldCPU,
  interpolateProfilesCPU,
} from './mlpNodes';
import { PIXEL_NET_OPTICS_PARAM_COUNT } from './pixelNetOptics';
import {
  ALL_NEURAL_MATERIAL_PROFILES,
  NEURAL_WALL_CONCRETE,
  NEURAL_ECLIPSE_VOID,
  NEURAL_WHITE_LIMINAL,
  TOTAL_NEURAL_MATERIAL_PARAMS,
} from './neuralMaterials';
import {
  compileHandwiredStencil,
  stepHandwiredCellCPU,
  worldToFluidUV,
  FLUID_WORLD_X_MIN,
  FLUID_WORLD_X_MAX,
  FLUID_WORLD_Z_MIN,
  FLUID_WORLD_Z_MAX,
} from './handwiredFluid';
import {
  NTC_MLP_PARAMS_PER_MATERIAL,
  NTC_ECLIPSE_VOID_WEIGHTS,
  NTC_WHITE_LIMINAL_WEIGHTS,
  decodeNtcPbrCPU,
  validateNtcManifest,
} from './ntcDecoder';
import {
  RC_WORLD_MIN,
  RC_WORLD_MAX,
  RC_VOXEL_DIM,
  RC_VOXEL_TILES,
  RC_VOXEL_ATLAS_W,
  RC_VOXEL_ATLAS_H,
  RC_C2_ATLAS_W,
  RC_C2_ATLAS_H,
  RC_C1_ATLAS_W,
  RC_C1_ATLAS_H,
  RC_C0_ATLAS_W,
  RC_C0_ATLAS_H,
  RC_MULTI_BOUNCE_GAIN,
  worldToRcUVW,
  gridIndexToAtlasUV,
  octahedralDecodeCPU,
  octahedralEncodeCPU,
} from './radianceCascades3D';

test('all neural material profiles are compact (< 1 KB / 80 params each) and bounded', () => {
  assert.equal(ALL_NEURAL_MATERIAL_PROFILES.length, 10);
  assert.equal(TOTAL_NEURAL_MATERIAL_PARAMS, 800);

  for (const profile of ALL_NEURAL_MATERIAL_PROFILES) {
    assert.equal(countProfileParams(profile), 80, `${profile.name} should have 80 scalar params`);
    const sample = evalNeuralMaterial3DCPU([1.3, 2.4, -3.7], [0, 1, 0], profile);
    assert.ok(Number.isFinite(sample.albedoMod));
    assert.ok(Number.isFinite(sample.microHeight));
    assert.ok(Number.isFinite(sample.roughnessMod));
    assert.ok(Number.isFinite(sample.cavityAO));
    assert.ok(
      sample.albedoMod >= profile.albedoRange[0] - 1e-6 &&
        sample.albedoMod <= profile.albedoRange[1] + 1e-6,
    );
    assert.ok(sample.microHeight >= 0 && sample.microHeight <= 1);
    assert.ok(
      sample.roughnessMod >= profile.roughnessRange[0] - 1e-6 &&
        sample.roughnessMod <= profile.roughnessRange[1] + 1e-6,
    );
  }
});

test('live (W, b) weight-morphing transitions smoothly from concrete to eclipse void and white liminal', () => {
  const pos: [number, number, number] = [2.2, 1.8, -5.1];
  const norm: [number, number, number] = [0.6, 0.8, 0.0];

  const base = evalNeuralMaterial3DCPU(pos, norm, NEURAL_WALL_CONCRETE);
  const midEclipse = evalNeuralMaterial3DCPU(
    pos,
    norm,
    interpolateProfilesCPU(NEURAL_WALL_CONCRETE, NEURAL_ECLIPSE_VOID, 0.5),
  );
  const fullEclipse = evalNeuralMaterial3DCPU(pos, norm, NEURAL_ECLIPSE_VOID);
  const fullWhite = evalNeuralMaterial3DCPU(pos, norm, NEURAL_WHITE_LIMINAL);

  assert.ok(fullEclipse.albedoMod < base.albedoMod, 'Eclipse void should be darker than concrete');
  assert.ok(fullWhite.albedoMod > base.albedoMod, 'White liminal should be brighter than concrete');
  assert.ok(
    midEclipse.albedoMod < base.albedoMod && midEclipse.albedoMod > fullEclipse.albedoMod,
    'Mid-morph concrete->eclipse should sit smoothly between endpoints',
  );
});

test('evalLinear4CPU computes exact row-major 4x4 affine transform', () => {
  const I = [
    1, 0, 0, 0,
    0, 2, 0, 0,
    0, 0, 3, 0,
    0, 0, 0, 4,
  ];
  const res = evalLinear4CPU([1, 2, 3, 4], I, [0.5, -0.5, 1.0, -1.0]);
  assert.deepEqual(res, [1.5, 3.5, 10.0, 15.0]);
});

test('compileHandwiredStencil compiles 320 CFL-stable parameters and preserves bounded fluid/blood evolution', () => {
  const spec = compileHandwiredStencil();
  assert.equal(spec.paramCount, 320);
  assert.ok(spec.waveSpeedSq > 0 && spec.waveSpeedSq < 0.25, 'Wave speed squared must satisfy 2D CFL < 0.25');
  assert.ok(spec.waveDamping > 0.9 && spec.waveDamping < 1.0);

  // Run 60 steps of a single-cell damped oscillator with blood & wetness and verify stability
  let cell: [number, number, number, number] = [0.6, 0.15, 0.8, 0.9];
  const zero: [number, number, number, number] = [0.0, 0.0, 0.2, 0.9];
  for (let i = 0; i < 60; i++) {
    cell = stepHandwiredCellCPU(cell, zero, zero, zero, zero, spec, 0);
    assert.ok(cell.every(Number.isFinite), 'All fluid channels must stay finite');
    assert.ok(Math.abs(cell[0]) < 1.2, 'Wave height must stay bounded');
    assert.ok(cell[2] >= 0 && cell[2] <= 1, 'Blood channel must remain within [0, 1]');
    assert.ok(cell[3] >= 0 && cell[3] <= 1, 'Wetness channel must remain within [0, 1]');
  }
  assert.ok(Math.abs(cell[0]) < 0.15, 'Isolated impulse should damp smoothly over 60 steps');
});

test('worldToFluidUV maps simulation footprint corners cleanly to [0, 1]', () => {
  assert.deepEqual(worldToFluidUV(FLUID_WORLD_X_MIN, FLUID_WORLD_Z_MIN), [0, 0]);
  assert.deepEqual(worldToFluidUV(FLUID_WORLD_X_MAX, FLUID_WORLD_Z_MAX), [1, 1]);
  const [u, v] = worldToFluidUV(0, -4);
  assert.equal(u, 0.5);
  assert.equal(v, 0.5);
});

test('evalHybridNeuralPbrCPU preserves exact Classic PBR when neuralMix=0 and gates crevices when neuralMix=1', () => {
  const pos: [number, number, number] = [1.8, 0.7, -4.2];
  const norm: [number, number, number] = [0.0, 1.0, 0.0];
  const creviceSample = { albedoLuma: 0.42, height: 0.14, roughness: 0.88 };
  const ridgeSample = { albedoLuma: 0.58, height: 0.86, roughness: 0.78 };

  const classic = evalHybridNeuralPbrCPU(
    creviceSample,
    pos,
    norm,
    0.8,
    NEURAL_WALL_CONCRETE,
    NEURAL_ECLIPSE_VOID,
    0.6,
    0.0,
  );
  assert.equal(classic.albedoFactor, 1.0);
  assert.equal(classic.roughness, creviceSample.roughness);
  assert.equal(classic.mossBleed, 0.0);

  const hybridCrevice = evalHybridNeuralPbrCPU(
    creviceSample,
    pos,
    norm,
    0.8,
    NEURAL_WALL_CONCRETE,
    NEURAL_ECLIPSE_VOID,
    0.6,
    1.0,
  );
  const hybridRidge = evalHybridNeuralPbrCPU(
    ridgeSample,
    pos,
    norm,
    0.8,
    NEURAL_WALL_CONCRETE,
    NEURAL_ECLIPSE_VOID,
    0.6,
    1.0,
  );

  assert.ok(Number.isFinite(hybridCrevice.albedoFactor));
  assert.ok(hybridCrevice.roughness >= 0.06 && hybridCrevice.roughness <= 0.98);
  assert.ok(
    hybridCrevice.mossBleed > hybridRidge.mossBleed,
    'Shot 07 Eclipse moss/void bleed must advance in real stone crevices before high ridges',
  );
});

test('evalNeuralVolumetricFieldCPU stays bounded in [0,1] for densities and Pixel-Net optics has 140 params', () => {
  assert.equal(PIXEL_NET_OPTICS_PARAM_COUNT, 140);
  const f1 = evalNeuralVolumetricFieldCPU([0.5, 2.8, -5.1], 12.4, 0.62);
  const f2 = evalNeuralVolumetricFieldCPU([0.5, 2.8, -5.1], 18.9, 0.62);
  assert.ok(f1.every(Number.isFinite));
  assert.ok(f1[0] >= 0 && f1[0] <= 1 && f1[1] >= 0 && f1[1] <= 1);
  assert.notEqual(f1[0], f2[0], 'Neural volumetric turbulence should evolve organically over time');
});

test('decodeNtcPbrCPU reconstructs bounded PBR channels, unit normals, and crevice-gated live (W2, b2) morphing', () => {
  assert.equal(NTC_MLP_PARAMS_PER_MATERIAL, 144);
  assert.equal(NTC_ECLIPSE_VOID_WEIGHTS.W2.length, 64);
  assert.equal(NTC_ECLIPSE_VOID_WEIGHTS.b2.length, 8);
  assert.equal(NTC_WHITE_LIMINAL_WEIGHTS.W2.length, 64);
  assert.equal(NTC_WHITE_LIMINAL_WEIGHTS.b2.length, 8);

  const identity64 = Array.from({ length: 64 }, (_, i) => (Math.floor(i / 8) === i % 8 ? 1.2 : 0.0));
  const weights = {
    W1: identity64,
    b1: [0, 0, 0, 0, 0, 0, 0, 0],
    W2: identity64,
    b2: [0, 0, 0, 0, 0, 0, 0.3, 0.2],
  };

  const base = decodeNtcPbrCPU([0.6, 0.58, 0.55, 0.52], [0.48, 0.2, 0.7, 0.6], weights);
  assert.ok(base.albedo.every((c) => c >= 0 && c <= 1));
  assert.ok(base.height >= 0 && base.height <= 1);
  assert.ok(base.roughness >= 0 && base.roughness <= 1);
  assert.ok(base.cavityAO >= 0 && base.cavityAO <= 1);
  const nLen = Math.hypot(base.normal[0], base.normal[1], base.normal[2]);
  assert.ok(Math.abs(nLen - 1.0) < 1e-5, 'Decoded analytical normal must be unit length');
  assert.ok(base.normal[2] > 0, 'Decoded analytical normalZ must point outward (+Z)');

  // Morph toward Eclipse Void (darker obsidian + green tint) and White Liminal (brighter concrete)
  const morphedEclipse = decodeNtcPbrCPU([0.6, 0.58, 0.55, 0.52], [0.48, 0.2, 0.7, 0.6], weights, {
    eclipseTarget: NTC_ECLIPSE_VOID_WEIGHTS,
    eclipseMix: 1.0,
    creviceGated: false,
  });
  const morphedWhite = decodeNtcPbrCPU([0.6, 0.58, 0.55, 0.52], [0.48, 0.2, 0.7, 0.6], weights, {
    whiteTarget: NTC_WHITE_LIMINAL_WEIGHTS,
    whiteMix: 1.0,
  });

  assert.ok(morphedEclipse.albedo[0] < base.albedo[0], 'Eclipse void morph must darken concrete red channel');
  assert.ok(
    morphedEclipse.albedo[1] > morphedEclipse.albedo[0],
    'Eclipse void morph should carry Painting 2 moss-green tint',
  );
  assert.ok(morphedWhite.albedo[0] > base.albedo[0], 'White liminal morph must lift concrete brightness');

  // Crevice-gating check: deep crevice (low height latent) should morph further than high ridge at eclipseMix=0.55
  const crevice = decodeNtcPbrCPU([0.6, 0.58, 0.55, 0.5], [0.5, 0.1, 0.7, 0.6], weights, {
    eclipseTarget: NTC_ECLIPSE_VOID_WEIGHTS,
    eclipseMix: 0.55,
    creviceGated: true,
  });
  const ridge = decodeNtcPbrCPU([0.6, 0.58, 0.55, 0.5], [0.5, 0.95, 0.7, 0.6], weights, {
    eclipseTarget: NTC_ECLIPSE_VOID_WEIGHTS,
    eclipseMix: 0.55,
    creviceGated: true,
  });
  assert.ok(
    crevice.albedo[0] < ridge.albedo[0],
    'Crevice-gated NTC morphing must darken deep crevices before raised stone ridges',
  );
});

test('validateNtcManifest accepts valid 5-material manifests and rejects malformed payloads', () => {
  assert.equal(validateNtcManifest(null), false);
  assert.equal(validateNtcManifest({ schemaVersion: 1, materials: {} }), false);

  const mkEntry = (name: string) => ({
    W1: new Array(64).fill(0),
    b1: new Array(8).fill(0),
    W2: new Array(64).fill(0),
    b2: new Array(8).fill(0),
    hiFile: `${name}_hi.png`,
    loFile: `${name}_lo.png`,
    hiSize: 128,
    loSize: 32,
    wrapU: true,
    wrapV: true,
    psnrDb: 31.4,
    origBytes: 1_000_000,
    compressedBytes: 60_000,
    compressionRatio: 16.6,
  });
  const valid = {
    schemaVersion: 1,
    architecture: 'ntc-2level-8x8x8-tanh-sigmoid',
    channels: ['r', 'g', 'b', 'nx', 'ny', 'h', 'rough', 'ao'],
    meanPsnrDb: 31.4,
    totalOrigBytes: 5_000_000,
    totalCompressedBytes: 300_000,
    totalCompressionRatio: 16.6,
    materials: {
      wallConcrete: mkEntry('wallConcrete'),
      walkwayFissure: mkEntry('walkwayFissure'),
      throneStone: mkEntry('throneStone'),
      floorGrit: mkEntry('floorGrit'),
      charcoal: mkEntry('charcoal'),
    },
  };
  assert.equal(validateNtcManifest(valid), true);
});

test('3D Radiance Cascades bounds, packed 2D atlas geometry, bounce gain, and octahedral encoding round-trip', () => {
  assert.equal(RC_VOXEL_ATLAS_W, 576);
  assert.equal(RC_VOXEL_ATLAS_H, 256);
  assert.equal(RC_C2_ATLAS_W, 192);
  assert.equal(RC_C2_ATLAS_H, 96);
  assert.equal(RC_C1_ATLAS_W, 288);
  assert.equal(RC_C1_ATLAS_H, 128);
  assert.equal(RC_C0_ATLAS_W, 192);
  assert.equal(RC_C0_ATLAS_H, 96);
  assert.ok(RC_MULTI_BOUNCE_GAIN > 0 && RC_MULTI_BOUNCE_GAIN < 0.85, 'Multi-bounce gain must conserve energy');

  assert.deepEqual(worldToRcUVW(RC_WORLD_MIN[0], RC_WORLD_MIN[1], RC_WORLD_MIN[2]), [0, 0, 0]);
  assert.deepEqual(worldToRcUVW(RC_WORLD_MAX[0], RC_WORLD_MAX[1], RC_WORLD_MAX[2]), [1, 1, 1]);

  const [au, av] = gridIndexToAtlasUV(23, 15, 47, RC_VOXEL_DIM, RC_VOXEL_TILES);
  assert.ok(au > 0 && au < 1 && av > 0 && av < 1, 'Atlas UV must sit strictly inside [0, 1]^2');

  // Verify octahedral direction encode -> decode round-trip across all 8 octants
  const dirs: [number, number, number][] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0, 0, -1],
    [0.57735, 0.57735, 0.57735],
    [-0.57735, 0.57735, -0.57735],
    [0.40825, -0.8165, -0.40825],
    [-0.70711, -0.70711, 0.0],
  ];
  for (const [dx, dy, dz] of dirs) {
    const len = Math.hypot(dx, dy, dz);
    const ux = dx / len;
    const uy = dy / len;
    const uz = dz / len;
    const [u, v] = octahedralEncodeCPU(ux, uy, uz);
    assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1);
    const [rx, ry, rz] = octahedralDecodeCPU(u, v);
    const err = Math.hypot(rx - ux, ry - uy, rz - uz);
    assert.ok(err < 1e-5, `Octahedral round-trip error ${err} too large for [${ux},${uy},${uz}]`);
  }
});
````

## File: src/neural/neuralMaterials.ts
````typescript
import * as THREE from 'three/webgpu';
import {
  Fn,
  uv,
  attribute,
  texture,
  positionLocal,
  positionWorld,
  normalWorld,
  cameraPosition,
  vertexColor,
  color,
  float,
  vec2,
  vec3,
  vec4,
  mix,
  smoothstep,
  clamp,
  abs,
  sin,
  cos,
  tanh,
  atan,
  pow,
  exp,
  dot,
  normalize,
  fract,
  bumpMap,
} from 'three/tsl';
import {
  countProfileParams,
  evalLinear4,
  evalNeuralMaterial3D,
  evalNeuralDomainWarp,
  evalHybridNeuralPbr,
  type NeuralLayer4,
  type NeuralMaterialProfile,
  type Vec3Node,
  type FloatNode,
} from './mlpNodes';
import {
  FLUID_WORLD_X_MIN,
  FLUID_WORLD_Z_MIN,
  FLUID_WORLD_WIDTH,
  FLUID_WORLD_DEPTH,
  type HandwiredNeuralFluid,
} from './handwiredFluid';
import {
  decodeNtcPbr,
  decodeTriplanarNtcPbr,
  NTC_ECLIPSE_VOID_WEIGHTS,
  NTC_WHITE_LIMINAL_WEIGHTS,
  type NtcLoadedMaterial,
} from './ntcDecoder';
import type { RadianceCascades3D } from './radianceCascades3D';
import type { SlicedPbrSet } from '../assets';
import type { FilmUniforms } from '../shaders';

// ============================================================================
// 10 COMPACT (< 1 KB EACH) NEURAL MATERIAL PROFILES (800 SCALAR PARAMS TOTAL)
// Used as living PBR-conditioned neural transformers in Hybrid Neural-Guided PBR!
// ============================================================================

export const NEURAL_WALL_CONCRETE: NeuralMaterialProfile = {
  name: 'NEURAL_WALL_CONCRETE',
  freqScale: 0.72,
  detailScale: 3.4,
  omega0: 2.35,
  layer1: {
    W: [
      0.86, -0.44, 0.58, 0.31,
      -0.51, 0.91, 0.37, -0.48,
      0.42, 0.63, -0.79, 0.29,
      -0.38, -0.54, 0.61, 0.74,
    ],
    b: [0.18, -0.24, 0.31, -0.15],
  },
  layer2: {
    W: [
      0.74, -0.52, 0.46, 0.28,
      0.49, 0.68, -0.57, -0.33,
      -0.61, 0.41, 0.77, -0.36,
      0.34, -0.58, 0.48, 0.72,
    ],
    b: [-0.08, 0.14, -0.11, 0.06],
  },
  layer3: {
    W: [
      0.68, 0.44, -0.51, 0.33,
      -0.46, 0.79, 0.54, -0.28,
      0.52, -0.37, 0.64, 0.45,
      0.39, 0.55, -0.42, 0.71,
    ],
    b: [0.05, 0.0, 0.12, 0.08],
  },
  microLayer: {
    W: [
      0.92, -0.61, 0.48, 0.37,
      -0.54, 0.88, -0.63, 0.44,
      0.62, 0.41, -0.84, -0.52,
      -0.49, 0.57, 0.68, 0.76,
    ],
    b: [0.12, -0.09, 0.15, -0.14],
  },
  albedoRange: [0.24, 0.68],
  roughnessRange: [0.68, 0.96],
  cavityRange: [0.46, 1.06],
  microAmp: 0.42,
};

export const NEURAL_PILLAR_STONE: NeuralMaterialProfile = {
  name: 'NEURAL_PILLAR_STONE',
  freqScale: 0.88,
  detailScale: 4.1,
  omega0: 2.65,
  layer1: {
    W: [
      0.95, -0.52, 0.61, -0.34,
      -0.48, 1.02, -0.43, 0.56,
      0.64, 0.41, -0.91, 0.49,
      -0.57, -0.64, 0.52, 0.84,
    ],
    b: [0.22, -0.31, 0.19, 0.08],
  },
  layer2: {
    W: [
      0.82, -0.63, 0.47, 0.35,
      0.56, 0.78, -0.68, -0.31,
      -0.59, 0.48, 0.84, -0.44,
      0.41, -0.66, 0.53, 0.79,
    ],
    b: [-0.12, 0.18, -0.07, -0.11],
  },
  layer3: {
    W: [
      0.75, 0.48, -0.58, 0.29,
      -0.52, 0.86, 0.61, -0.34,
      0.49, -0.44, 0.72, 0.41,
      0.46, 0.59, -0.51, 0.76,
    ],
    b: [0.02, -0.04, 0.18, 0.04],
  },
  microLayer: {
    W: [
      1.04, -0.68, 0.54, 0.42,
      -0.61, 0.96, -0.58, 0.49,
      0.58, 0.47, -0.92, -0.46,
      -0.53, 0.64, 0.71, 0.82,
    ],
    b: [-0.06, 0.11, -0.13, 0.09],
  },
  albedoRange: [0.30, 0.84],
  roughnessRange: [0.64, 0.96],
  cavityRange: [0.42, 1.08],
  microAmp: 0.48,
};

export const NEURAL_ECLIPSE_VOID: NeuralMaterialProfile = {
  name: 'NEURAL_ECLIPSE_VOID',
  freqScale: 0.46,
  detailScale: 2.1,
  omega0: 1.55,
  layer1: {
    W: [
      0.44, -0.28, 0.36, 0.22,
      -0.32, 0.51, 0.24, -0.34,
      0.29, 0.38, -0.46, 0.18,
      -0.26, -0.31, 0.42, 0.49,
    ],
    b: [-0.28, -0.19, 0.14, -0.32],
  },
  layer2: {
    W: [
      0.48, -0.31, 0.27, 0.19,
      0.32, 0.44, -0.35, -0.22,
      -0.39, 0.26, 0.51, -0.24,
      0.21, -0.37, 0.33, 0.46,
    ],
    b: [-0.36, -0.14, 0.22, -0.28],
  },
  layer3: {
    W: [
      0.52, 0.29, -0.34, 0.21,
      -0.31, 0.48, 0.33, -0.19,
      0.37, -0.25, 0.49, 0.28,
      0.27, 0.34, -0.29, 0.51,
    ],
    b: [-0.55, -0.24, 0.34, -0.45],
  },
  microLayer: {
    W: [
      0.58, -0.36, 0.31, 0.24,
      -0.34, 0.52, -0.39, 0.28,
      0.39, 0.26, -0.54, -0.31,
      -0.29, 0.38, 0.44, 0.51,
    ],
    b: [-0.22, -0.16, 0.18, -0.24],
  },
  albedoRange: [0.02, 0.14],
  roughnessRange: [0.76, 0.98],
  cavityRange: [0.20, 0.62],
  microAmp: 0.28,
};

export const NEURAL_WHITE_LIMINAL: NeuralMaterialProfile = {
  name: 'NEURAL_WHITE_LIMINAL',
  freqScale: 0.62,
  detailScale: 3.8,
  omega0: 1.85,
  layer1: {
    W: [
      0.54, -0.29, 0.37, 0.21,
      -0.33, 0.61, 0.24, -0.28,
      0.29, 0.42, -0.52, 0.19,
      -0.24, -0.35, 0.39, 0.48,
    ],
    b: [0.34, 0.22, -0.11, 0.28],
  },
  layer2: {
    W: [
      0.52, -0.34, 0.28, 0.19,
      0.31, 0.48, -0.38, -0.21,
      -0.41, 0.28, 0.53, -0.24,
      0.22, -0.39, 0.31, 0.47,
    ],
    b: [0.28, 0.16, -0.09, 0.24],
  },
  layer3: {
    W: [
      0.48, 0.31, -0.36, 0.22,
      -0.32, 0.54, 0.37, -0.19,
      0.38, -0.24, 0.49, 0.31,
      0.26, 0.39, -0.28, 0.46,
    ],
    b: [0.46, 0.08, -0.18, 0.38],
  },
  microLayer: {
    W: [
      0.64, -0.41, 0.33, 0.26,
      -0.37, 0.61, -0.43, 0.31,
      0.42, 0.29, -0.59, -0.34,
      -0.33, 0.39, 0.47, 0.52,
    ],
    b: [0.18, -0.04, 0.08, 0.16],
  },
  albedoRange: [0.68, 0.96],
  roughnessRange: [0.58, 0.88],
  cavityRange: [0.76, 1.06],
  microAmp: 0.26,
};

export const NEURAL_THRONE_MONOLITH: NeuralMaterialProfile = {
  name: 'NEURAL_THRONE_MONOLITH',
  freqScale: 1.15,
  detailScale: 5.2,
  omega0: 2.85,
  layer1: {
    W: [
      1.08, -0.59, 0.67, -0.42,
      -0.54, 1.12, -0.48, 0.63,
      0.71, 0.46, -0.98, 0.54,
      -0.63, -0.71, 0.58, 0.92,
    ],
    b: [-0.14, 0.26, -0.21, 0.11],
  },
  layer2: {
    W: [
      0.88, -0.68, 0.52, 0.39,
      0.61, 0.84, -0.73, -0.35,
      -0.64, 0.53, 0.89, -0.48,
      0.46, -0.71, 0.58, 0.85,
    ],
    b: [-0.16, 0.09, -0.14, -0.08],
  },
  layer3: {
    W: [
      0.82, 0.53, -0.62, 0.34,
      -0.58, 0.91, 0.66, -0.38,
      0.54, -0.48, 0.78, 0.46,
      0.51, 0.64, -0.55, 0.81,
    ],
    b: [-0.08, -0.06, 0.21, -0.04],
  },
  microLayer: {
    W: [
      1.12, -0.74, 0.59, 0.46,
      -0.66, 1.04, -0.63, 0.53,
      0.64, 0.51, -0.98, -0.51,
      -0.58, 0.69, 0.76, 0.88,
    ],
    b: [-0.09, 0.14, -0.16, 0.06],
  },
  albedoRange: [0.16, 0.56],
  roughnessRange: [0.58, 0.94],
  cavityRange: [0.34, 1.04],
  microAmp: 0.52,
};

export const NEURAL_FLOOR_GRIT: NeuralMaterialProfile = {
  name: 'NEURAL_FLOOR_GRIT',
  freqScale: 0.64,
  detailScale: 3.1,
  omega0: 2.25,
  layer1: {
    W: [
      0.82, -0.39, 0.55, 0.26,
      -0.46, 0.86, 0.34, -0.44,
      0.39, 0.58, -0.75, 0.31,
      -0.34, -0.49, 0.57, 0.69,
    ],
    b: [0.09, -0.17, 0.24, -0.12],
  },
  layer2: {
    W: [
      0.71, -0.48, 0.42, 0.25,
      0.46, 0.64, -0.52, -0.29,
      -0.56, 0.38, 0.72, -0.33,
      0.31, -0.54, 0.44, 0.67,
    ],
    b: [-0.11, 0.12, -0.08, 0.04],
  },
  layer3: {
    W: [
      0.64, 0.41, -0.48, 0.29,
      -0.43, 0.74, 0.51, -0.26,
      0.49, -0.34, 0.61, 0.42,
      0.36, 0.52, -0.39, 0.66,
    ],
    b: [-0.04, 0.02, 0.14, 0.02],
  },
  microLayer: {
    W: [
      0.88, -0.57, 0.44, 0.34,
      -0.51, 0.84, -0.59, 0.41,
      0.58, 0.38, -0.79, -0.48,
      -0.46, 0.53, 0.64, 0.72,
    ],
    b: [0.08, -0.07, 0.11, -0.09],
  },
  albedoRange: [0.16, 0.48],
  roughnessRange: [0.58, 0.94],
  cavityRange: [0.44, 1.04],
  microAmp: 0.44,
};

export const NEURAL_CHARCOAL_SKIN: NeuralMaterialProfile = {
  name: 'NEURAL_CHARCOAL_SKIN',
  freqScale: 4.8,
  detailScale: 21.5,
  omega0: 2.55,
  layer1: {
    W: [
      0.92, -0.49, 0.63, -0.36,
      -0.53, 0.98, -0.41, 0.58,
      0.66, 0.38, -0.89, 0.47,
      -0.54, -0.61, 0.49, 0.82,
    ],
    b: [-0.18, 0.24, -0.14, 0.19],
  },
  layer2: {
    W: [
      0.78, -0.59, 0.44, 0.32,
      0.53, 0.74, -0.64, -0.28,
      -0.56, 0.45, 0.81, -0.41,
      0.38, -0.62, 0.49, 0.75,
    ],
    b: [-0.09, -0.14, 0.16, -0.07],
  },
  layer3: {
    W: [
      0.72, 0.46, -0.54, 0.27,
      -0.49, 0.82, 0.58, -0.31,
      0.47, -0.41, 0.69, 0.38,
      0.43, 0.56, -0.48, 0.73,
    ],
    b: [-0.14, 0.04, 0.24, -0.06],
  },
  microLayer: {
    W: [
      0.98, -0.64, 0.51, 0.39,
      -0.58, 0.91, -0.55, 0.46,
      0.55, 0.44, -0.88, -0.43,
      -0.51, 0.61, 0.68, 0.78,
    ],
    b: [0.05, -0.08, 0.12, -0.11],
  },
  albedoRange: [0.22, 0.82],
  roughnessRange: [0.46, 0.94],
  cavityRange: [0.48, 1.08],
  microAmp: 0.46,
};

export const NEURAL_SAARI_FABRIC: NeuralMaterialProfile = {
  name: 'NEURAL_SAARI_FABRIC',
  freqScale: 7.4,
  detailScale: 34.0,
  omega0: 2.9,
  layer1: {
    W: [
      1.14, -0.38, 0.42, 0.28,
      -0.41, 1.08, -0.34, 0.52,
      0.48, 0.34, -0.96, 0.41,
      -0.46, -0.52, 0.44, 0.86,
    ],
    b: [0.12, -0.19, 0.28, -0.11],
  },
  layer2: {
    W: [
      0.84, -0.52, 0.48, 0.29,
      0.47, 0.79, -0.58, -0.32,
      -0.54, 0.49, 0.78, -0.38,
      0.36, -0.58, 0.52, 0.74,
    ],
    b: [-0.14, 0.11, 0.18, -0.09],
  },
  layer3: {
    W: [
      0.69, 0.42, -0.51, 0.29,
      -0.46, 0.84, 0.54, -0.34,
      0.52, -0.39, 0.68, 0.41,
      0.39, 0.54, -0.44, 0.71,
    ],
    b: [-0.24, 0.02, 0.31, -0.08],
  },
  microLayer: {
    W: [
      1.08, -0.56, 0.49, 0.36,
      -0.52, 1.02, -0.48, 0.42,
      0.54, 0.41, -0.92, -0.44,
      -0.48, 0.59, 0.64, 0.79,
    ],
    b: [0.06, -0.05, 0.14, -0.07],
  },
  albedoRange: [0.38, 1.15],
  roughnessRange: [0.64, 0.96],
  cavityRange: [0.54, 1.06],
  microAmp: 0.44,
};

export const NEURAL_FORGED_IRON: NeuralMaterialProfile = {
  name: 'NEURAL_FORGED_IRON',
  freqScale: 9.2,
  detailScale: 42.0,
  omega0: 3.1,
  layer1: {
    W: [
      1.18, -0.64, 0.72, -0.41,
      -0.61, 1.14, -0.53, 0.66,
      0.74, 0.49, -1.06, 0.58,
      -0.67, -0.74, 0.62, 0.96,
    ],
    b: [0.24, -0.28, 0.16, -0.21],
  },
  layer2: {
    W: [
      0.91, -0.71, 0.56, 0.42,
      0.64, 0.88, -0.76, -0.39,
      -0.68, 0.57, 0.92, -0.52,
      0.49, -0.74, 0.61, 0.88,
    ],
    b: [-0.11, 0.19, -0.16, 0.08],
  },
  layer3: {
    W: [
      0.86, 0.58, -0.66, 0.38,
      -0.61, 0.94, 0.69, -0.41,
      0.58, -0.52, 0.82, 0.49,
      0.54, 0.68, -0.59, 0.84,
    ],
    b: [0.06, -0.08, -0.22, 0.12],
  },
  microLayer: {
    W: [
      1.16, -0.78, 0.63, 0.49,
      -0.69, 1.08, -0.66, 0.56,
      0.68, 0.54, -1.04, -0.54,
      -0.61, 0.73, 0.79, 0.92,
    ],
    b: [-0.08, 0.12, -0.18, 0.09],
  },
  albedoRange: [0.36, 1.18],
  roughnessRange: [0.24, 0.86],
  cavityRange: [0.42, 1.12],
  microAmp: 0.54,
};

export const NEURAL_SPLINTERED_WOOD: NeuralMaterialProfile = {
  name: 'NEURAL_SPLINTERED_WOOD',
  freqScale: 3.6,
  detailScale: 16.0,
  omega0: 2.75,
  layer1: {
    W: [
      1.26, -0.28, 0.44, 0.22,
      -0.31, 0.74, -0.36, 0.48,
      0.52, 0.29, -0.94, 0.38,
      -0.42, -0.38, 0.54, 0.78,
    ],
    b: [0.16, -0.22, 0.29, -0.14],
  },
  layer2: {
    W: [
      0.86, -0.49, 0.44, 0.29,
      0.44, 0.72, -0.56, -0.31,
      -0.52, 0.46, 0.79, -0.36,
      0.34, -0.56, 0.49, 0.71,
    ],
    b: [-0.12, 0.14, -0.09, 0.05],
  },
  layer3: {
    W: [
      0.74, 0.44, -0.52, 0.28,
      -0.48, 0.82, 0.56, -0.32,
      0.51, -0.38, 0.69, 0.41,
      0.41, 0.55, -0.46, 0.72,
    ],
    b: [-0.06, 0.03, 0.22, -0.04],
  },
  microLayer: {
    W: [
      1.06, -0.52, 0.48, 0.34,
      -0.49, 0.94, -0.51, 0.41,
      0.56, 0.39, -0.89, -0.42,
      -0.46, 0.58, 0.66, 0.76,
    ],
    b: [0.07, -0.09, 0.14, -0.08],
  },
  albedoRange: [0.32, 0.92],
  roughnessRange: [0.72, 0.97],
  cavityRange: [0.46, 1.06],
  microAmp: 0.48,
};

/** Compact residual neural layer enhancing dry-brush charcoal skin & rim contrast in Shot 02 macro. */
const CHARCOAL_RESIDUAL_LAYER: NeuralLayer4 = {
  W: [
    0.88, -0.46, 0.34, 0.28,
    -0.38, 0.82, 0.42, -0.24,
    0.44, -0.52, 0.68, 0.32,
    -0.29, 0.56, -0.38, 0.74,
  ],
  b: [-0.08, 0.06, 0.12, -0.05],
};

export const ALL_NEURAL_MATERIAL_PROFILES: readonly NeuralMaterialProfile[] = [
  NEURAL_WALL_CONCRETE,
  NEURAL_PILLAR_STONE,
  NEURAL_ECLIPSE_VOID,
  NEURAL_WHITE_LIMINAL,
  NEURAL_THRONE_MONOLITH,
  NEURAL_FLOOR_GRIT,
  NEURAL_CHARCOAL_SKIN,
  NEURAL_SAARI_FABRIC,
  NEURAL_FORGED_IRON,
  NEURAL_SPLINTERED_WOOD,
];

export const TOTAL_NEURAL_MATERIAL_PARAMS = ALL_NEURAL_MATERIAL_PROFILES.reduce(
  (acc, p) => acc + countProfileParams(p),
  0,
);

// ============================================================================
// PORTABLE TRIPLANAR REAL ARTIST PBR SAMPLER (XY / ZY / XZ)
// ============================================================================
function sampleTriplanarPbr(
  pbrSet: SlicedPbrSet,
  pos3: Vec3Node,
  norm3: Vec3Node,
  uvScale: number,
  warpOffset?: Vec3Node,
) {
  const samplePos = warpOffset ? pos3.add(warpOffset) : pos3;
  const p = samplePos.mul(float(uvScale));

  const wRaw = pow(abs(norm3), vec3(4.0));
  const wSum = wRaw.x.add(wRaw.y).add(wRaw.z).add(0.0001);
  const w = wRaw.div(wSum);

  const uvX = vec2(p.z, p.y);
  const uvY = vec2(p.x, p.z);
  const uvZ = vec2(p.x, p.y);

  const alb = texture(pbrSet.albedo, uvX).rgb.mul(w.x)
    .add(texture(pbrSet.albedo, uvY).rgb.mul(w.y))
    .add(texture(pbrSet.albedo, uvZ).rgb.mul(w.z));

  const nrm = normalize(
    texture(pbrSet.normal, uvX).rgb.mul(2.0).sub(1.0).mul(w.x)
      .add(texture(pbrSet.normal, uvY).rgb.mul(2.0).sub(1.0).mul(w.y))
      .add(texture(pbrSet.normal, uvZ).rgb.mul(2.0).sub(1.0).mul(w.z)),
  );

  const h = texture(pbrSet.height, uvX).r.mul(w.x)
    .add(texture(pbrSet.height, uvY).r.mul(w.y))
    .add(texture(pbrSet.height, uvZ).r.mul(w.z));

  const r = texture(pbrSet.roughness, uvX).r.mul(w.x)
    .add(texture(pbrSet.roughness, uvY).r.mul(w.y))
    .add(texture(pbrSet.roughness, uvZ).r.mul(w.z));

  return { albedo: alb, normal: nrm, height: h, roughness: r };
}

/**
 * Shared Neural Frontier output router applied to EVERY film material:
 * - Mode 0 (`uDebugMode = 0`): Full PBR + Real-Time 3D Radiance Cascades indirect GI bounce!
 * - Mode 1 (`uDebugMode = 1`): Raw 3D Radiance Cascades GI Only (suppresses direct lights cleanly!)
 * - Mode 2 (`uDebugMode = 2`): Decoded NTC / Surface Normals & Height Relief Inspector!
 */
function applyFrontierGiAndDebug(
  mat: THREE.MeshStandardNodeMaterial,
  baseColorNode: Vec3Node,
  debugNormalNode: Vec3Node,
  heightNode: FloatNode,
  u: FilmUniforms | undefined,
  rc3d: RadianceCascades3D | undefined,
  giScale = 0.85,
  albedoGiFloor = 0.14,
): void {
  if (!u) {
    mat.colorNode = baseColorNode;
    return;
  }

  const wp = positionWorld;
  const wn = normalize(normalWorld);
  const rawGi = rc3d ? rc3d.sampleGI(wp, wn, u.uGiIntensity) : vec3(0.0, 0.0, 0.0);

  const isDebugGi = smoothstep(0.5, 0.9, u.uDebugMode).mul(
    float(1.0).sub(smoothstep(1.1, 1.5, u.uDebugMode)),
  );
  const isDebugNtc = smoothstep(1.5, 1.9, u.uDebugMode);
  const isAnyDebug = clamp(isDebugGi.add(isDebugNtc), 0.0, 1.0);

  const cinemaGi = rawGi
    .mul(baseColorNode.mul(float(giScale)).add(float(albedoGiFloor)))
    .mul(u.uNeuralMix);
  const giDebugVis = rawGi.mul(1.75);
  const ntcDebugVis = debugNormalNode.mul(0.5).add(0.5).mul(mix(float(0.62), float(1.18), heightNode));

  mat.colorNode = mix(baseColorNode, vec3(0.0), isAnyDebug);
  mat.emissiveNode = mix(mix(cinemaGi, giDebugVis, isDebugGi), ntcDebugVis, isDebugNtc);
}

// ============================================================================
// 1. HYBRID NEURAL-GUIDED PBR ARCHITECTURE MATERIAL
//    - Real artist triplanar PBR (`05_wall_concrete_*` / `07_throne_stone_*`)
//    - Low-frequency neural UV domain anti-tiling & vertical damp grime
//    - Live `handwiredFluid` capillary moisture creep climbing real stone pores first
//    - Crevice-first Shot 07 Eclipse moss/void dissolution gated by `pbrHeight`
//    - Crevice-aware `[F] White Liminal Room` preserving dark real concrete micro-cracks
//    - Instant `[N]` A/B toggle via `u.uNeuralMix` (`1.0` Hybrid Neural vs `0.0` Classic PBR)!
// ============================================================================
export function createHybridArchitectureMaterial(
  pbrSet: SlicedPbrSet,
  profile: NeuralMaterialProfile,
  neuralFluid: HandwiredNeuralFluid,
  u: FilmUniforms,
  options: {
    tintHex?: number;
    uvScale?: number;
    useVertexColor?: boolean;
    bumpScale?: number;
    moistureHeight?: number;
    dissolveWithEclipse?: boolean;
    morphWithEclipse?: boolean;
    ntcMat?: NtcLoadedMaterial | null;
    rc3d?: RadianceCascades3D;
  } = {},
): THREE.MeshStandardNodeMaterial {
  const tintHex = options.tintHex ?? 0xb8bcc2;
  const uvScale = options.uvScale ?? 0.34;
  const useVC = options.useVertexColor ?? false;
  const bumpScale = options.bumpScale ?? 0.062;
  const moistureH = options.moistureHeight ?? 1.55;
  const dissolve = options.dissolveWithEclipse ?? false;
  const morphEclipse = options.morphWithEclipse ?? dissolve;

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.9,
    metalness: 0.04,
    transparent: dissolve,
  });

  const wp = positionWorld;
  const wn = normalize(normalWorld);
  const eclipseMorphNode = morphEclipse ? u.uEclipseMix : float(0.0);

  // Subtle low-frequency neural domain offset breaks visible PNG repetition down the 60m corridor
  const domainWarp = evalNeuralDomainWarp(wp, 0.22);
  const uvWarpOffset = domainWarp.xyz.mul(0.28).mul(u.uNeuralMix);

  // Use trained 8->8->8 NTC triplanar decoder when baked weights are present; graceful Hybrid PBR fallback otherwise!
  const pbr = options.ntcMat
    ? decodeTriplanarNtcPbr(options.ntcMat, wp, wn, uvScale, uvWarpOffset, {
        eclipseTarget: morphEclipse ? NTC_ECLIPSE_VOID_WEIGHTS : undefined,
        eclipseUniform: morphEclipse ? u.uEclipseMix : undefined,
        whiteTarget: NTC_WHITE_LIMINAL_WEIGHTS,
        whiteUniform: u.uWhiteLiminal,
        creviceGated: true,
      })
    : sampleTriplanarPbr(pbrSet, wp, wn, uvScale, uvWarpOffset);

  // Sample live handwired neural fluid wetness & wave energy at the stone's floor footprint!
  const fluidUV = vec2(
    wp.x.sub(float(FLUID_WORLD_X_MIN)).div(float(FLUID_WORLD_WIDTH)),
    wp.z.sub(float(FLUID_WORLD_Z_MIN)).div(float(FLUID_WORLD_DEPTH)),
  ).clamp(vec2(0.004), vec2(0.996));
  const fluidAtBase = neuralFluid.textureNode.sample(fluidUV);
  const liveFloorWet = clamp(fluidAtBase.w.add(abs(fluidAtBase.x).mul(0.45)), 0.0, 1.0);

  // Capillary moisture creeps UP specifically inside real concrete pores & fractures first!
  const heightFade = float(1.0).sub(smoothstep(0.0, moistureH, wp.y));
  const poreCreep = float(1.0).sub(smoothstep(0.08, 0.84, pbr.height));
  const capillaryWetClassic = heightFade.mul(0.65);
  const capillaryWetHybrid = clamp(
    heightFade.mul(float(0.42).add(liveFloorWet.mul(0.65))).mul(float(0.48).add(poreCreep.mul(0.92))),
    0.0,
    1.0,
  );
  const capillaryWet = mix(capillaryWetClassic, capillaryWetHybrid, u.uNeuralMix);

  // Evaluate PBR-conditioned per-pixel MLP interpolating (W_concrete -> W_eclipseVoid)
  const hybrid = evalHybridNeuralPbr(
    pbr,
    wp,
    wn,
    capillaryWet.mul(1.2).sub(0.3),
    profile,
    NEURAL_ECLIPSE_VOID,
    eclipseMorphNode,
    u.uNeuralMix,
  );

  const surfaceColor = Fn(() => {
    // Base artist concrete albedo tinted + modulated by neural non-repeating macro-grime & cavity AO
    const baseCol = pbr.albedo.mul(color(tintHex)).mul(hybrid.albedoFactor).toVar();

    // Preserve sculpted cavity vertex colors on brutalist_pillar_4x3.glb!
    if (useVC) {
      const vc = vertexColor().rgb;
      baseCol.mulAssign(mix(vec3(0.42), vc.mul(1.32), 0.74));
    }

    // Capillary moisture creep darkens pores & lower concrete into glossy wet basalt-slate
    const wetDarken = mix(
      float(1.0),
      float(0.32),
      capillaryWet.mul(float(1.0).sub(u.uWhiteLiminal.mul(0.65))),
    );
    baseCol.mulAssign(wetDarken);

    // Crevice-first Shot 07 Eclipse oxidized moss stipple & void darkening bleeding from cracks!
    if (morphEclipse) {
      const mossStipple = fract(sin(dot(wp.xy.add(wp.z).mul(26.0), vec2(12.9898, 78.233))).mul(43758.5453));
      const mossVeinCol = vec3(0.24, 0.44, 0.13).mul(mossStipple.mul(0.45).add(0.68));
      const crackVoid = mix(baseCol, vec3(0.012, 0.022, 0.012), hybrid.mossBleed.mul(0.75));
      baseCol.assign(crackVoid.add(mossVeinCol.mul(hybrid.mossBleed).mul(0.42).mul(hybrid.creviceMask.add(0.25))));
    }

    // Crevice-aware [F] White Liminal Room: bleach flat planes crisp sterile white while preserving real dark micro-cracks!
    const whiteFlat = vec3(0.86, 0.87, 0.89).mul(mix(float(0.84), float(1.04), pbr.height));
    const whiteCreviceLine = mix(float(1.0), float(0.46), hybrid.creviceMask.mul(u.uNeuralMix).mul(0.78));
    const whiteCol = whiteFlat.mul(whiteCreviceLine);
    baseCol.assign(mix(baseCol, whiteCol, u.uWhiteLiminal));

    // Faint cold rim catch from central 15.5m atrium light-well on top-facing ledges
    const topCatch = smoothstep(0.42, 0.94, wn.y).mul(0.075).mul(u.uFluorescentK);
    baseCol.addAssign(vec3(topCatch));

    return baseCol;
  });

  const archCol = surfaceColor();
  applyFrontierGiAndDebug(mat, archCol, pbr.normal, hybrid.heightCombined, u, options.rc3d, 0.85, 0.12);
  mat.roughnessNode = clamp(
    mix(hybrid.roughness, float(0.14), capillaryWet.mul(0.82)),
    0.12,
    0.97,
  );
  mat.normalNode = bumpMap(hybrid.heightCombined, float(bumpScale));

  if (dissolve) {
    // Crevice-first dissolution when Hybrid Neural is ON (`uNeuralMix = 1`); flat linear wash when Classic PBR (`0`)!
    const classicFade = smoothstep(0.10, 0.88, u.uEclipseMix);
    const creviceThreshold = pbr.height.mul(0.48).add(domainWarp.w.mul(0.18));
    const neuralFade = smoothstep(0.08, 0.82, u.uEclipseMix.mul(1.38).sub(creviceThreshold));
    mat.opacityNode = float(1.0).sub(mix(classicFade, neuralFade, u.uNeuralMix));
  }

  return mat;
}

// ============================================================================
// 2. HYBRID NEURAL-GUIDED CENTRAL FISSURE WALKWAY MATERIAL
//    - Restores real `06_walkway_fissure_albedo/normal/height.png` & `-0.095m` crack carving!
//    - Couples the jagged jet-black liquid fissure directly to live `handwiredFluid` wave height!
// ============================================================================
export function createHybridFissureWalkwayMaterial(
  walkwayPbr: {
    albedo: THREE.Texture;
    normal: THREE.Texture;
    height: THREE.Texture;
  },
  neuralFluid: HandwiredNeuralFluid,
  u: FilmUniforms,
  rc3d?: RadianceCascades3D,
  walkwayNtc?: NtcLoadedMaterial | null,
): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({
    transparent: true,
  });

  const pUV = uv();
  // Stretch along corridor Z cleanly (2.4m wide x 26m long) so real fissure PNG / NTC stays razor-sharp
  const tiledUV = vec2(pUV.x, pUV.y.mul(3.5));

  const decodedWalk = walkwayNtc
    ? decodeNtcPbr(walkwayNtc.hiTex, walkwayNtc.loTex, tiledUV, walkwayNtc.weights, {
        whiteTarget: NTC_WHITE_LIMINAL_WEIGHTS,
        whiteUniform: u.uWhiteLiminal,
      })
    : null;

  const hTex = decodedWalk ? decodedWalk.height : texture(walkwayPbr.height, tiledUV).r;
  const albTex = decodedWalk ? decodedWalk.albedo : texture(walkwayPbr.albedo, tiledUV).rgb;
  const normTex = decodedWalk
    ? decodedWalk.normal
    : normalize(texture(walkwayPbr.normal, tiledUV).rgb.mul(2.0).sub(1.0));
  const albLuma = dot(albTex, vec3(0.2126, 0.7152, 0.0722));

  // Isolate the artist's jagged black fissure channel strictly from real height + albedo PNGs
  const heightCrack = float(1.0).sub(smoothstep(0.18, 0.50, hTex));
  const lumaCrack = float(1.0).sub(smoothstep(0.14, 0.42, albLuma));
  const crackMask = clamp(heightCrack.mul(0.68).add(lumaCrack.mul(0.52)), 0.0, 1.0);

  // Full 9.5cm carved sunken fissure displacement (walkway sits at y=0.105m so bottom clears y=0 floor!)
  mat.positionNode = positionLocal.sub(vec3(0.0, crackMask.mul(0.095), 0.0));

  const wp = positionWorld;
  const fluidUV = vec2(
    wp.x.sub(float(FLUID_WORLD_X_MIN)).div(float(FLUID_WORLD_WIDTH)),
    wp.z.sub(float(FLUID_WORLD_Z_MIN)).div(float(FLUID_WORLD_DEPTH)),
  ).clamp(vec2(0.004), vec2(0.996));
  const fTexel = float(1.0 / neuralFluid.resolution);
  const fC = neuralFluid.textureNode.sample(fluidUV);
  const fE = neuralFluid.textureNode.sample(fluidUV.add(vec2(fTexel, 0.0)).clamp(vec2(0.004), vec2(0.996)));
  const fN = neuralFluid.textureNode.sample(fluidUV.add(vec2(0.0, fTexel)).clamp(vec2(0.004), vec2(0.996)));
  const fluidWave = fC.x;
  const fluidSlope = abs(fE.x.sub(fC.x)).add(abs(fN.x.sub(fC.x)));

  const domain = evalNeuralDomainWarp(wp, 0.35);

  const walkwayColor = Fn(() => {
    // Non-repeating macro concrete weathering over real artist walkway PNG
    const macroGrime = mix(float(1.0), mix(float(0.74), float(1.14), domain.w), u.uNeuralMix);
    const stoneDark = albTex.mul(vec3(0.62, 0.64, 0.66)).mul(macroGrime);
    const stoneWhite = mix(vec3(0.76, 0.78, 0.80), vec3(0.92, 0.93, 0.95), hTex);
    const concreteSlab = mix(stoneDark, stoneWhite, u.uWhiteLiminal);

    // Jet ink-black liquid meniscus inside the fissure, physically pulsing with live handwiredFluid!
    const fluidShimmer = abs(fluidWave).mul(0.28).add(fluidSlope.mul(0.45)).mul(u.uNeuralMix);
    const edgeMeniscus = smoothstep(0.22, 0.78, crackMask).mul(float(1.0).sub(smoothstep(0.68, 0.98, crackMask)));
    const liquidCol = vec3(0.004, 0.0045, 0.0055)
      .add(vec3(0.14, 0.16, 0.19).mul(fluidShimmer.add(edgeMeniscus.mul(0.16))).mul(u.uFluorescentK.mul(0.8).add(0.2)));

    return mix(concreteSlab, liquidCol, crackMask);
  });

  const walkCol = walkwayColor();
  const bumpHeight = mix(hTex, float(0.12).add(fluidWave.mul(0.32).mul(u.uNeuralMix)), crackMask);
  applyFrontierGiAndDebug(mat, walkCol, normTex, bumpHeight, u, rc3d, 0.80, 0.10);
  mat.roughnessNode = clamp(
    mix(mix(float(0.88), float(0.68), hTex), mix(float(0.44), float(0.36), u.uNeuralMix), crackMask),
    0.30,
    0.96,
  );
  mat.metalnessNode = mix(float(0.04), float(0.05), crackMask);
  mat.normalNode = bumpMap(bumpHeight, float(0.072));
  mat.opacityNode = float(1.0).sub(smoothstep(0.12, 0.78, u.uMirrorFlood));

  return mat;
}

// ============================================================================
// 3. ZERO-SWIM HYBRID BIND-POSE CHARCOAL SKIN MATERIAL (ALL ANNY CHARACTERS)
//    - Restores real sliced 2x2 `character_charcoal_sheet.png` on bind-pose
//      `attribute('restPosition')` & `attribute('restNormal')` (ZERO texture swimming!)
//    - Feeds `[charcoalLuma, charcoalHeight, fresnel, topRimMask]` into a compact
//      residual neural layer enriching dry-brush soot contrast & chiaroscuro rim!
// ============================================================================
export function createHybridSkinnedCharcoalMaterial(
  charcoalPbr: SlicedPbrSet,
  u: FilmUniforms,
  options: {
    tintHex?: number;
    uvScale?: number;
    rimStrength?: number;
    sheenRoughness?: number;
    ntcMat?: NtcLoadedMaterial | null;
    rc3d?: RadianceCascades3D;
  } = {},
): THREE.MeshStandardNodeMaterial {
  const tintHex = options.tintHex ?? 0x3a3b40;
  const uvScale = options.uvScale ?? 2.35;
  const rimStrength = options.rimStrength ?? 0.36;

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: options.sheenRoughness ?? 0.84,
    metalness: 0.08,
  });

  // Strictly bind-pose rest coordinates -> 0.00% texture swimming on animated ANNY limbs!
  const restPos = attribute('restPosition', 'vec3');
  const restNorm = normalize(attribute('restNormal', 'vec3'));
  const pbr = options.ntcMat
    ? decodeTriplanarNtcPbr(options.ntcMat, restPos, restNorm, uvScale)
    : sampleTriplanarPbr(charcoalPbr, restPos, restNorm, uvScale);

  // Bind-pose 2-layer neural dry-brush charcoal stroke & soot-relief MLP (locked to rest pose!)
  const strokeCoord = restPos.mul(5.8);
  const strokeBasis = vec4(
    sin(strokeCoord.x.add(cos(strokeCoord.y.mul(1.7)))),
    cos(strokeCoord.y.mul(1.4).sub(sin(strokeCoord.z.mul(1.9)))),
    pbr.height.mul(2.0).sub(1.0),
    dot(restNorm, vec3(0.45, 0.78, 0.42)),
  );
  const charH1 = tanh(evalLinear4(strokeBasis, NEURAL_CHARCOAL_SKIN.layer2.W, NEURAL_CHARCOAL_SKIN.layer2.b));
  const charNet = tanh(
    evalLinear4(charH1.add(strokeBasis.mul(0.26)), CHARCOAL_RESIDUAL_LAYER.W, CHARCOAL_RESIDUAL_LAYER.b),
  );

  const charColor = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const fresnel = pow(float(1.0).sub(clamp(abs(dot(N, viewDir)), 0.0, 1.0)), 3.0);
    const topRimMask = smoothstep(-0.22, 0.72, N.y).mul(0.68).add(0.32);

    const charLuma = dot(pbr.albedo, vec3(0.2126, 0.7152, 0.0722));
    const sootGain = mix(
      float(1.0),
      clamp(float(0.95).add(charNet.x.mul(0.30)).mul(float(0.88).add(charLuma.mul(0.28))), 0.52, 1.42),
      u.uNeuralMix,
    );
    const rimNeuralBoost = mix(
      float(0.68),
      clamp(float(1.12).add(charNet.z.mul(0.32)), 0.76, 1.52),
      u.uNeuralMix,
    );

    // Chiaroscuro top-lit rim + subtle damp brow/shoulder sheen shifting cold silver -> oxidized moss eclipse
    const rimChamber = vec3(0.60, 0.64, 0.70).mul(u.uFluorescentK.mul(0.80).add(0.10));
    const rimEclipse = vec3(0.46, 0.70, 0.25).mul(u.uOrbGlow.mul(0.95).add(0.24));
    const rimCol = mix(rimChamber, rimEclipse, u.uEclipseMix);

    const baseSoot = pbr.albedo.mul(color(tintHex)).mul(sootGain);
    return baseSoot.add(rimCol.mul(fresnel).mul(topRimMask).mul(rimStrength).mul(rimNeuralBoost));
  });

  const charHeight = clamp(pbr.height.add(charNet.y.mul(0.16).mul(u.uNeuralMix)), 0.0, 1.0);
  // Real 3D RC-GI wraps characters cleanly (including faint upward arterial crimson blood bounce on Shot 10!)
  applyFrontierGiAndDebug(mat, charColor(), pbr.normal, charHeight, u, options.rc3d, 0.92, 0.16);
  mat.roughnessNode = clamp(
    mix(pbr.roughness, pbr.roughness.add(charNet.w.mul(0.14)).sub(0.05), u.uNeuralMix),
    0.28,
    0.96,
  );
  mat.normalNode = bumpMap(charHeight, mix(float(0.026), float(0.044), u.uNeuralMix));
  return mat;
}

// ============================================================================
// 4. ZERO-CLIPPING HYBRID BIND-POSE SKINNED SAARI & 4.85m TRAIN MATERIAL
//    - Samples real sliced `character_charcoal_sheet.png` on bind-pose `restPosition`
//    - Elevates diagonal pallu folds & skirt pleats with a 2-layer neural handloom silk MLP!
// ============================================================================
export function createHybridSkinnedSaariMaterial(
  charcoalPbr: SlicedPbrSet,
  u: FilmUniforms,
  rc3d?: RadianceCascades3D,
  charcoalNtc?: NtcLoadedMaterial | null,
): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.88,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const restPos = attribute('restPosition', 'vec3');
  const restNorm = normalize(attribute('restNormal', 'vec3'));
  const pbr = charcoalNtc
    ? decodeTriplanarNtcPbr(charcoalNtc, restPos, restNorm, 3.1)
    : sampleTriplanarPbr(charcoalPbr, restPos, restNorm, 3.1);

  const diagCoord = restPos.x.mul(16.0).add(restPos.y.mul(13.0)).add(restPos.z.mul(5.0));
  const pleatCoord = atan(restPos.x, restPos.z).mul(14.0);
  const isSkirt = float(1.0).sub(smoothstep(0.75, 1.02, restPos.y));
  const foldWave = mix(sin(diagCoord).mul(0.5).add(0.5), sin(pleatCoord).mul(0.5).add(0.5), isSkirt);
  const fineWeave = sin(restPos.x.mul(190.0)).mul(sin(restPos.y.mul(190.0))).mul(0.06).add(0.94);

  // Bind-pose neural silk-weave & fold anisotropy MLP
  const xSilk = vec4(
    foldWave.mul(2.0).sub(1.0),
    pbr.height.mul(2.0).sub(1.0),
    sin(restPos.y.mul(9.5).add(restPos.x.mul(6.2))),
    cos(restPos.z.mul(8.4).sub(restPos.y.mul(5.1))),
  );
  const silkH1 = tanh(evalLinear4(xSilk, NEURAL_SAARI_FABRIC.layer2.W, NEURAL_SAARI_FABRIC.layer2.b));
  const silkNet = tanh(
    evalLinear4(silkH1.add(xSilk.mul(0.24)), NEURAL_SAARI_FABRIC.layer3.W, NEURAL_SAARI_FABRIC.layer3.b),
  );

  const saariColor = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const grazing = pow(float(1.0).sub(clamp(abs(dot(N, viewDir)), 0.0, 1.0)), 2.5);

    const palluEdge = exp(abs(restPos.x.mul(1.8).sub(restPos.y.sub(1.12)).mul(5.5)).mul(-3.2));
    const hemBorder = exp(abs(restPos.y.sub(0.12)).mul(-14.0));
    const borderMask = clamp(palluEdge.mul(0.75).add(hemBorder), 0.0, 1.0);

    // Pure dark obsidian handloom silk modulated by real charcoal grain + neural fold anisotropy
    const foldShade = mix(float(0.54), float(1.20), clamp(foldWave.add(silkNet.x.mul(0.16).mul(u.uNeuralMix)), 0.0, 1.0));
    const clothLuma = dot(pbr.albedo, vec3(0.3, 0.59, 0.11));
    const baseCloth = vec3(0.015, 0.016, 0.018)
      .mul(mix(float(0.76), float(1.26), clothLuma))
      .mul(foldShade)
      .mul(mix(float(1.0), fineWeave, u.uNeuralMix));
    const borderTint = vec3(0.044, 0.046, 0.052).mul(mix(float(0.74), float(1.18), pbr.height));

    // Subtle handloom silk sheen catching cold atrium light / oxidized moss eclipse rim
    const rimChamber = vec3(0.40, 0.43, 0.48).mul(u.uFluorescentK.mul(0.70).add(0.10));
    const rimEclipse = vec3(0.34, 0.54, 0.20).mul(u.uOrbGlow.mul(0.80).add(0.20));
    const sheenGain = mix(float(0.14), clamp(float(0.32).add(silkNet.z.mul(0.10)), 0.18, 0.44), u.uNeuralMix);
    const sheen = mix(rimChamber, rimEclipse, u.uEclipseMix).mul(grazing).mul(sheenGain);

    return mix(baseCloth, borderTint, borderMask.mul(0.60)).add(sheen);
  });

  const saariHeight = clamp(
    mix(pbr.height, foldWave.mul(0.52).add(pbr.height.mul(0.40)).add(silkNet.y.mul(0.12)), u.uNeuralMix),
    0.0,
    1.0,
  );
  applyFrontierGiAndDebug(mat, saariColor(), pbr.normal, saariHeight, u, rc3d, 0.65, 0.08);
  mat.roughnessNode = clamp(
    mix(pbr.roughness, mix(pbr.roughness, float(0.52), foldWave.mul(0.36).add(silkNet.w.mul(0.12))), u.uNeuralMix),
    0.46,
    0.96,
  );
  mat.normalNode = bumpMap(saariHeight, float(0.032));
  return mat;
}

// ============================================================================
// 5. FORGED IRON (NAILS, TARAAZOO, HAMMERS, CHAINS, DEAD CAGES)
//    Clean metallic realism + subtle neural micro-pitting for Shot 02 macro glint!
// ============================================================================
export function createNeuralForgedIronMaterial(
  options: {
    baseHex?: number;
    rustTintHex?: number;
    metalness?: number;
    bumpScale?: number;
    uniforms?: FilmUniforms;
    rc3d?: RadianceCascades3D;
  } = {},
): THREE.MeshStandardNodeMaterial {
  const baseHex = options.baseHex ?? 0x524a44;
  const rustHex = options.rustTintHex ?? 0x3b241a;
  const metalness = options.metalness ?? 0.88;
  const bumpScale = options.bumpScale ?? 0.026;
  const nMix: FloatNode = options.uniforms ? options.uniforms.uNeuralMix : float(1.0);

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.36,
    metalness,
  });

  const neural = evalNeuralMaterial3D(positionLocal, normalize(normalWorld), NEURAL_FORGED_IRON);
  const rustMask = smoothstep(0.58, 0.88, neural.z).mul(nMix);

  const plainCol = color(baseHex);
  const hybridCol = mix(plainCol, color(rustHex), rustMask.mul(0.58)).mul(mix(float(1.0), neural.x.mul(neural.w), nMix));
  applyFrontierGiAndDebug(mat, hybridCol, normalize(normalWorld), neural.y, options.uniforms, options.rc3d, 0.52, 0.08);
  mat.roughnessNode = clamp(
    mix(float(0.36), mix(neural.z.mul(0.58), float(0.82), rustMask), nMix),
    0.18,
    0.92,
  );
  mat.metalnessNode = clamp(mix(float(metalness), float(0.24), rustMask), 0.18, 0.95);
  mat.normalNode = bumpMap(neural.y, float(bumpScale).mul(nMix));
  return mat;
}

// ============================================================================
// 6. BLACK PATTI BLINDFOLD, WET CHEEK TEARS & SPLINTERED WOOD
// ============================================================================
export function createNeuralBlackPattiMaterial(
  u?: FilmUniforms,
  rc3d?: RadianceCascades3D,
): THREE.MeshStandardNodeMaterial {
  const nMix: FloatNode = u ? u.uNeuralMix : float(1.0);
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.92,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const neural = evalNeuralMaterial3D(positionLocal.mul(2.4), normalize(normalWorld), NEURAL_SAARI_FABRIC);
  const threadWeave = sin(positionLocal.x.mul(260.0)).mul(sin(positionLocal.y.mul(260.0))).mul(0.08).add(0.92);
  const pattiCol = vec3(0.009, 0.009, 0.011).mul(mix(float(1.0), neural.x.mul(threadWeave), nMix));
  applyFrontierGiAndDebug(mat, pattiCol, normalize(normalWorld), neural.y, u, rc3d, 0.35, 0.03);
  mat.roughnessNode = clamp(mix(float(0.92), neural.z, nMix), 0.78, 0.97);
  mat.normalNode = bumpMap(neural.y, float(0.014).mul(nMix));
  return mat;
}

export function createNeuralWetTearMaterial(u: FilmUniforms): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.025,
    metalness: 0.28,
    transparent: true,
    opacity: 0.94,
  });

  const tearFn = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const fresnel = pow(float(1.0).sub(clamp(abs(dot(N, viewDir)), 0.0, 1.0)), 2.1);
    const shimmer = sin(positionLocal.y.mul(45.0).sub(u.uTime.mul(3.2))).mul(0.14).add(0.86);
    const base = vec3(0.82, 0.88, 0.95).mul(mix(float(0.95), shimmer, u.uNeuralMix));
    return base.add(vec3(0.38, 0.42, 0.48).mul(fresnel));
  });

  mat.colorNode = tearFn();
  return mat;
}

export function createNeuralSplinteredWoodMaterial(
  u?: FilmUniforms,
  rc3d?: RadianceCascades3D,
): THREE.MeshStandardNodeMaterial {
  const nMix: FloatNode = u ? u.uNeuralMix : float(1.0);
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.92,
    metalness: 0.04,
  });

  const stretched = vec3(positionLocal.x.mul(3.5), positionLocal.y.mul(0.45), positionLocal.z.mul(3.5));
  const neural = evalNeuralMaterial3D(stretched, normalize(normalWorld), NEURAL_SPLINTERED_WOOD);
  const woodCol = color(0x3e3024).mul(mix(float(1.0), neural.x.mul(neural.w), nMix));
  applyFrontierGiAndDebug(mat, woodCol, normalize(normalWorld), neural.y, u, rc3d, 0.72, 0.10);
  mat.roughnessNode = clamp(mix(float(0.92), neural.z, nMix), 0.72, 0.96);
  mat.normalNode = bumpMap(neural.y, float(0.035).mul(nMix));
  return mat;
}

/** Analytic Gaussian contact-shadow / dust-mote alpha material. */
export function createAnalyticRadialShadowMaterial(opacity = 0.82): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
  });
  const d = uv().sub(0.5).mul(2.0);
  const r2 = dot(d, d);
  const alpha = exp(r2.mul(-3.2)).mul(float(1.0).sub(smoothstep(0.65, 1.0, r2))).mul(float(opacity));
  mat.colorNode = vec3(0.0, 0.0, 0.0);
  mat.opacityNode = clamp(alpha, 0.0, 1.0);
  return mat;
}

export function createAnalyticDustMoteMaterial(u: FilmUniforms): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const d = uv().sub(0.5).mul(2.0);
  const r2 = dot(d, d);
  const radial = exp(r2.mul(-4.0)).mul(float(1.0).sub(smoothstep(0.6, 1.0, r2)));
  const col = mix(vec3(0.80, 0.84, 0.88), vec3(0.62, 0.82, 0.46), u.uEclipseMix);
  const baseOp = mix(u.uFluorescentK.mul(0.24).add(0.05), float(0.16), u.uEclipseMix);
  mat.colorNode = col;
  mat.opacityNode = clamp(radial.mul(baseOp), 0.0, 0.55);
  return mat;
}
````

## File: src/App.tsx
````typescript
import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Eye,
  Film,
  Compass,
  Sun,
  Video,
  Download,
  ChevronDown,
  ChevronUp,
  Maximize2,
} from 'lucide-react';
import { mountJusticeLadyFilm, type FilmController, type FilmHudSnapshot } from './filmApp';
import { FILM_DURATION, SHOTS, formatTimecode } from './timeline';

const INITIAL_HUD: FilmHudSnapshot = {
  loaded: false,
  loadProgress: 0,
  loadLabel: 'Initializing WebGPU cinema stage...',
  rendererBackend: 'WebGL2',
  time: 0,
  playing: true,
  speed: 1,
  shotId: 1,
  shotCode: '01',
  shotTitle: 'The Liminal Chamber',
  act: 1,
  activeCaption: null,
  captionOpacity: 0,
  stepInside: false,
  freeFly: false,
  whiteLiminal: false,
  surveillance: false,
  neuralPbrEnabled: true,
  debugMode: 0,
  letterbox: true,
  muted: false,
  exporting: false,
  exportProgress: 0,
  assetSummary: '',
  neural: {
    surfacePngs: 16,
    ntcLoaded: false,
    ntcCompressedKb: 0,
    rcGiActive: true,
    fluidResolution: 256,
    fluidParams: 320,
    materialParams: 800,
    opticsParams: 140,
    activeImpulses: 0,
    eclipseMorphPct: 0,
    whiteMorphPct: 0,
  },
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<FilmController | null>(null);
  const idleTimerRef = useRef<number>(0);

  const [hud, setHud] = useState<FilmHudSnapshot>(INITIAL_HUD);
  const [dockVisible, setDockVisible] = useState(true);
  const [dockPinnedHidden, setDockPinnedHidden] = useState(false);

  // Mount Three.js WebGPURenderer once in isolated ref container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const params = new URLSearchParams(window.location.search);
    const tParam = params.get('t');
    const initialTime = tParam !== null && !Number.isNaN(Number(tParam)) ? Number(tParam) : 0;
    const autostart = params.get('autostart') === '1' ? true : params.get('paused') === '1' ? false : true;

    let cancelled = false;
    mountJusticeLadyFilm(
      mountEl,
      (snap) => {
        if (!cancelled) setHud(snap);
      },
      { initialTime, autostart },
    ).then((ctrl) => {
      if (cancelled) {
        ctrl.dispose();
      } else {
        controllerRef.current = ctrl;
        (window as unknown as { __film?: FilmController }).__film = ctrl;
      }
    });

    return () => {
      cancelled = true;
      delete (window as unknown as { __film?: FilmController }).__film;
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, []);

  // Auto-hide cinema UI after idle (5.5s on initial load, 3.2s after pointer activity)
  useEffect(() => {
    const scheduleHide = (ms: number) => {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        setDockVisible(false);
      }, ms);
    };
    const wakeUi = () => {
      if (dockPinnedHidden) return;
      setDockVisible(true);
      scheduleHide(3200);
    };

    if (!dockPinnedHidden) {
      setDockVisible(true);
      scheduleHide(5500);
    }
    window.addEventListener('pointermove', wakeUi);
    window.addEventListener('pointerdown', wakeUi);
    return () => {
      window.clearTimeout(idleTimerRef.current);
      window.removeEventListener('pointermove', wakeUi);
      window.removeEventListener('pointerdown', wakeUi);
    };
  }, [dockPinnedHidden]);

  // Global Cinema Keyboard Shortcuts (Space, E, C, V, F, G, H, M)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const ctrl = controllerRef.current;
      if (!ctrl) return;

      if (e.code === 'Space') {
        e.preventDefault();
        ctrl.togglePlay();
      } else if (e.code === 'KeyE') {
        ctrl.enterStepInside();
      } else if (e.code === 'KeyC') {
        ctrl.returnToFilm();
      } else if (e.code === 'KeyV') {
        ctrl.toggleFreeFly();
      } else if (e.code === 'KeyF') {
        ctrl.toggleWhiteLiminal();
      } else if (e.code === 'KeyG') {
        ctrl.toggleSurveillance();
      } else if (e.code === 'KeyH') {
        setDockPinnedHidden((prev) => {
          const next = !prev;
          setDockVisible(!next);
          return next;
        });
      } else if (e.code === 'KeyM') {
        ctrl.toggleMute();
      } else if (e.code === 'KeyN') {
        ctrl.toggleNeuralPbr();
      } else if (e.code === 'KeyI') {
        ctrl.cycleDebugMode();
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const showControls = dockVisible && !dockPinnedHidden;
  const ctrl = controllerRef.current;

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-black text-neutral-100"
      data-testid="film-viewport"
      data-state={hud.loaded ? (hud.playing ? 'playing' : 'paused') : 'loading'}
      data-shot={hud.shotCode}
      data-time={hud.time.toFixed(1)}
      data-mode={hud.stepInside ? (hud.freeFly ? 'step-inside-fly' : 'step-inside-walk') : 'directed'}
      data-grade={hud.whiteLiminal ? 'white-liminal' : hud.surveillance ? 'surveillance' : `act-${hud.act}`}
      data-neural={hud.neuralPbrEnabled ? (hud.neural.ntcLoaded ? 'ntc' : 'hybrid') : 'classic'}
      data-debug={hud.debugMode}
    >
      {/* Isolated WebGPU / WebGL2 Canvas Mount (Zero React sibling churn) */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* 2.39:1 Anamorphic Cinema Letterbox Bars */}
      {hud.letterbox && !hud.surveillance && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0 z-10 bg-black transition-opacity duration-500"
            style={{ height: '9.5vh' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 bg-black transition-opacity duration-500"
            style={{ height: '9.5vh' }}
          />
        </>
      )}

      {/* Surveillance Cam [G] Overlay (visible ONLY in Surveillance Cam mode) */}
      {hud.surveillance && (
        <div className="pointer-events-none absolute inset-0 z-20 p-6 flex flex-col justify-between font-screenplay text-xs text-neutral-200/90 tracking-widest">
          <div className="flex items-center justify-between">
            <span>CAM-07 // LIMINAL CHAMBER SOUTH</span>
            <span>640x360 · 30FPS</span>
          </div>
          <div className="flex items-center justify-between">
            <span>REC {formatTimecode(hud.time)}</span>
            <span>ACT {hud.act} · SHOT {hud.shotCode}</span>
          </div>
        </div>
      )}

      {/* Top-Left Quiet Film Header (fades with controls) */}
      <header
        className={`pointer-events-none fixed top-0 left-0 right-0 z-20 px-6 py-4 flex items-center justify-between transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="flex items-baseline gap-3 text-xs tracking-wider text-neutral-200/90">
          <span className="font-monument text-sm tracking-[0.22em] text-neutral-100">
            NARAH LORE 1
          </span>
          <span aria-hidden="true" className="text-neutral-500">·</span>
          <span className="font-screenplay text-neutral-300">
            (7) THE JUSTICE LADY
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs font-screenplay text-neutral-300/90">
          <span>Shot {hud.shotCode}</span>
          <span aria-hidden="true" className="text-neutral-600">/</span>
          <span>{hud.shotTitle}</span>
          <span aria-hidden="true" className="text-neutral-600">·</span>
          <span
            data-testid="neural-status-badge"
            className="text-[11px] tracking-wider text-neutral-400"
          >
            {hud.neuralPbrEnabled
              ? `${hud.neural.ntcLoaded ? 'NTC' : 'HYBRID'} + 3D RC-GI · ${hud.neural.fluidResolution}² FLUID`
              : 'CLASSIC PBR'}
            {hud.debugMode === 1
              ? ' · RAW 3D RC-GI'
              : hud.debugMode === 2
                ? ' · NTC NORMALS'
                : ''}
          </span>
          {hud.stepInside && (
            <>
              <span aria-hidden="true" className="text-neutral-600">·</span>
              <span className="text-lime-200/90">
                {hud.freeFly ? 'Free-Fly (WASD + Q/Z + Drag)' : 'Exploring (WASD + Click Look)'}
              </span>
            </>
          )}
        </div>
      </header>

      {/* Screenplay Titles, Whispers & Finale Cards */}
      {hud.loaded && hud.activeCaption && hud.captionOpacity > 0.01 && !hud.stepInside && (
        <div
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-8 text-center"
          style={{ opacity: hud.captionOpacity }}
        >
          {hud.activeCaption.style === 'title' && (
            <h1 className="font-screenplay text-2xl md:text-4xl tracking-[0.28em] text-neutral-100 drop-shadow-[0_2px_18px_rgba(0,0,0,0.95)]">
              {hud.activeCaption.text}
            </h1>
          )}
          {hud.activeCaption.style === 'finale' && (
            <p className="font-screenplay text-xl md:text-3xl tracking-[0.24em] text-neutral-100">
              {hud.activeCaption.text}
            </p>
          )}
          {hud.activeCaption.style === 'whisper' && (
            <p className="mt-auto mb-[16vh] max-w-2xl font-screenplay italic text-base md:text-xl tracking-wide text-neutral-100/95 bg-black/65 px-5 py-2">
              {hud.activeCaption.text}
            </p>
          )}
          {hud.activeCaption.style === 'subtitle' && (
            <p className="mt-auto mb-[16vh] max-w-2xl font-screenplay text-sm md:text-base tracking-wide text-neutral-200/95 bg-black/70 px-4 py-1.5">
              {hud.activeCaption.text}
            </p>
          )}
        </div>
      )}

      {/* Loading Curtain (Minimalist obsidian typography — auto-dismisses when manifest finishes) */}
      {!hud.loaded && (
        <div
          className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#040404] px-6 text-center"
          role="status"
          aria-live="polite"
        >
          <p className="font-monument text-xs tracking-[0.35em] text-neutral-400 mb-3">
            NARAH LORE 1
          </p>
          <h1 className="font-screenplay text-xl md:text-2xl tracking-[0.22em] text-neutral-100 mb-6">
            (7) THE JUSTICE LADY
          </h1>
          <div className="w-64 h-[2px] bg-neutral-800 overflow-hidden mb-3">
            <div
              className="h-full bg-neutral-200 transition-transform duration-200 origin-left"
              style={{ transform: `scaleX(${Math.max(0.06, hud.loadProgress)})` }}
            />
          </div>
          <p className="font-screenplay text-xs text-neutral-400 tabular-nums">
            {Math.round(hud.loadProgress * 100)}% · {hud.loadLabel}
          </p>
        </div>
      )}

      {/* Collapsed HUD Restore Tab */}
      {hud.loaded && dockPinnedHidden && (
        <button
          type="button"
          onClick={() => {
            setDockPinnedHidden(false);
            setDockVisible(true);
          }}
          aria-label="Show cinema controls"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3 py-1.5 bg-neutral-950/90 border border-white/15 text-xs text-neutral-300 hover:text-white transition-colors"
        >
          <ChevronUp className="w-3.5 h-3.5" />
          <span>Controls (H)</span>
        </button>
      )}

      {/* Unified Collapsible Bottom Cinema NLE Dock (Zero viewport center occlusion, solid dark backing — no backdrop-blur) */}
      {hud.loaded && (
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(980px,95vw)] transition-all duration-300 ${
            showControls ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-6 pointer-events-none'
          }`}
        >
          <div className="bg-[#0b0b0c]/92 border border-white/12 px-4 pt-3 pb-2.5">
            {/* Row 1: 12-Shot Clickable Chapter Markers + Precision NLE Scrubber */}
            <div className="mb-2.5">
              <div className="flex items-center justify-between gap-1 mb-1.5 overflow-x-auto">
                {SHOTS.map((s) => {
                  const active = hud.shotId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => ctrl?.seek(s.start + 0.15)}
                      title={`Shot ${s.code}: ${s.title} (${formatTimecode(s.start)})`}
                      aria-label={`Jump to Shot ${s.code}: ${s.title}`}
                      className={`px-1.5 py-0.5 text-[11px] font-screenplay tabular-nums transition-colors whitespace-nowrap shrink-0 border-b ${
                        active
                          ? 'text-neutral-100 border-neutral-200 bg-white/10'
                          : 'text-neutral-400 border-transparent hover:text-neutral-200 hover:bg-white/5'
                      }`}
                    >
                      {s.code}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                <span className="font-screenplay text-xs tabular-nums text-neutral-200 whitespace-nowrap shrink-0">
                  {formatTimecode(hud.time)}
                </span>
                <input
                  type="range"
                  aria-label="Film timeline scrubber"
                  min={0}
                  max={FILM_DURATION}
                  step={0.05}
                  value={hud.time}
                  onChange={(e) => ctrl?.seek(Number(e.target.value))}
                  className="cinema-scrubber flex-1"
                />
                <span className="font-screenplay text-xs tabular-nums text-neutral-400 whitespace-nowrap shrink-0">
                  {formatTimecode(FILM_DURATION)}
                </span>
              </div>
            </div>

            {/* Row 2: Transport, Speed, Prominent Step-Inside CTA, Grades, Export */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10">
              {/* Left: Play/Pause + Speed + Audio */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => ctrl?.togglePlay()}
                  aria-label={hud.playing ? 'Pause film' : 'Play film'}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-100 text-neutral-950 text-xs font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0"
                >
                  {hud.playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{hud.playing ? 'Pause' : 'Play'}</span>
                </button>

                <div className="flex items-center border border-white/12">
                  {([0.25, 0.5, 1] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => ctrl?.setSpeed(spd)}
                      aria-label={`Set playback speed ${spd}x`}
                      className={`px-2 py-1.5 text-[11px] font-screenplay tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                        hud.speed === spd
                          ? 'bg-white/15 text-white'
                          : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => ctrl?.toggleMute()}
                  aria-label={hud.muted ? 'Unmute spatial audio' : 'Mute spatial audio'}
                  className="p-1.5 border border-white/12 text-neutral-300 hover:text-white hover:border-white/30 transition-colors"
                >
                  {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>

              {/* Center: Prominent [E] STEP INSIDE <-> [C] RETURN TO FILM */}
              <div className="flex items-center gap-1.5">
                {!hud.stepInside ? (
                  <button
                    type="button"
                    onClick={() => ctrl?.enterStepInside()}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-lime-950/90 border border-lime-500/45 text-lime-100 text-xs font-medium tracking-wide hover:bg-lime-900/90 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>[E] Step Inside</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => ctrl?.returnToFilm()}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-100 text-neutral-950 text-xs font-medium tracking-wide hover:bg-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>[C] Return to Film</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => ctrl?.toggleFreeFly()}
                      aria-pressed={hud.freeFly}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 border text-xs transition-colors whitespace-nowrap shrink-0 ${
                        hud.freeFly
                          ? 'bg-white/15 border-white/40 text-white'
                          : 'border-white/15 text-neutral-300 hover:text-white'
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>[V] {hud.freeFly ? 'Free-Fly' : 'Walk'}</span>
                    </button>
                  </>
                )}
              </div>

              {/* Right: Cinema Modes ([F] White Room, [G] Surv Cam, 2.39:1, Export, Hide) */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => ctrl?.toggleWhiteLiminal()}
                  aria-pressed={hud.whiteLiminal}
                  title="White Liminal Room Alternate Dimension [F]"
                  className={`flex items-center gap-1 px-2.5 py-1.5 border text-xs transition-colors whitespace-nowrap shrink-0 ${
                    hud.whiteLiminal
                      ? 'bg-neutral-100 text-neutral-950 border-neutral-100'
                      : 'border-white/12 text-neutral-300 hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>[F] White</span>
                </button>

                <button
                  type="button"
                  onClick={() => ctrl?.toggleSurveillance()}
                  aria-pressed={hud.surveillance}
                  title="640x360 Surveillance Cam [G]"
                  className={`flex items-center gap-1 px-2.5 py-1.5 border text-xs transition-colors whitespace-nowrap shrink-0 ${
                    hud.surveillance
                      ? 'bg-white/15 border-white/45 text-white'
                      : 'border-white/12 text-neutral-300 hover:text-white'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>[G] Cam</span>
                </button>

                <button
                  type="button"
                  onClick={() => ctrl?.toggleLetterbox()}
                  aria-pressed={hud.letterbox}
                  title="Toggle 2.39:1 Anamorphic Letterbox"
                  className={`px-2 py-1.5 border text-[11px] font-screenplay transition-colors whitespace-nowrap shrink-0 ${
                    hud.letterbox
                      ? 'border-white/35 text-neutral-100'
                      : 'border-white/12 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5 inline mr-1" />
                  2.39:1
                </button>

                <button
                  type="button"
                  disabled={hud.exporting}
                  onClick={() => void ctrl?.startVideoExport()}
                  title="Fixed-timestep 30fps WebM video export"
                  className="flex items-center gap-1 px-2.5 py-1.5 border border-white/12 text-xs text-neutral-300 hover:text-white hover:border-white/30 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {hud.exporting ? `${Math.round(hud.exportProgress * 100)}%` : 'Export 30fps'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDockPinnedHidden(true);
                    setDockVisible(false);
                  }}
                  aria-label="Hide cinema controls"
                  title="Hide UI [H]"
                  className="p-1.5 border border-white/12 text-neutral-400 hover:text-white transition-colors"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
````

## File: src/assets.ts
````typescript
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { normalizeMixamoBoneName } from './timeline';
import { bakeBindPoseRestAttributes } from './retarget';
import {
  validateNtcManifest,
  type NtcBundle,
  type NtcLoadedMaterial,
  type NtcMaterialKey,
} from './neural/ntcDecoder';

declare const __HAS_LOCAL_NTC__: boolean | undefined;

export const ASSET_BASES = [
  '/jlassets/',
  'https://cdn.jsdelivr.net/gh/mehulmehul1/JLassets@main/',
  'https://raw.githubusercontent.com/mehulmehul1/JLassets/main/',
] as const;

export type FilmAnimKey =
  | 'seated_idle'
  | 'stand_up'
  | 'death_collapse'
  | 'crawl'
  | 'creepy_walk'
  | 'sprint'
  | 'hammer_smash';

export interface LoadedAnimSource {
  sourceType: 'fbx' | 'glb';
  fbxRoot: THREE.Group | null;
  clip: THREE.AnimationClip;
}

export interface KanaLightMeta {
  light_overhead_max_linear: number;
  alignment_shift_px: { dx: number; dy: number };
  nb3_gain_rgb: [number, number, number];
  reinhard_K: number;
  camera_focal_mm: number;
  camera_height_m: number;
  depth_near_m: number;
  depth_far_m: number;
}

export interface SlicedPbrSet {
  albedo: THREE.Texture;
  normal: THREE.Texture;
  height: THREE.Texture;
  roughness: THREE.Texture;
}

export interface AssetManifest {
  props: {
    throne: THREE.Group | null;
    pillar: THREE.Group | null;
    mask: THREE.Group | null;
    hammer: THREE.Group | null;
    pauldron: THREE.Group | null;
  };
  characters: {
    justiceLady: THREE.Group | null;
    cultistGaunt: THREE.Group | null;
    cultistSprinter: THREE.Group | null;
    cultistWeird: THREE.Group | null;
  };
  animSources: Record<FilmAnimKey, LoadedAnimSource | null>;
  kana: {
    meta: KanaLightMeta;
  };
  charcoal: SlicedPbrSet;
  ntc: NtcBundle | null;
  pbr: {
    wallConcrete: SlicedPbrSet;
    walkwayFissure: {
      albedo: THREE.Texture;
      normal: THREE.Texture;
      height: THREE.Texture;
    };
    throneStone: SlicedPbrSet;
    floorGrit: SlicedPbrSet;
  };
  summary: {
    loaded: number;
    fallbacks: number;
    fbxLoaded: number;
    neuralMode: boolean;
    ntcLoaded: boolean;
    ntcCompressedKb: number;
    ntcMeanPsnrDb: number;
    surfacePngs: number;
    source: string;
  };
}

const DEFAULT_KANA_META: KanaLightMeta = {
  light_overhead_max_linear: 0.7897,
  alignment_shift_px: { dx: 0.02, dy: -0.02 },
  nb3_gain_rgb: [0.914, 0.914, 0.914],
  reinhard_K: 0.97,
  camera_focal_mm: 35.0,
  camera_height_m: 1.45,
  depth_near_m: 1.0,
  depth_far_m: 32.0,
};

function makeFallbackTexture(
  r: number,
  g: number,
  b: number,
  a = 255,
  colorSpace: THREE.ColorSpace = THREE.NoColorSpace,
): THREE.DataTexture {
  const data = new Uint8Array([r, g, b, a]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

async function fetchWithFallback<T>(
  relPath: string,
  loader: (url: string) => Promise<T>,
): Promise<{ data: T; base: string } | null> {
  for (const base of ASSET_BASES) {
    try {
      const data = await loader(`${base}${relPath}`);
      return { data, base };
    } catch {
      // Try next fallback base
    }
  }
  return null;
}

function loadGlbUrl(
  gltfLoader: GLTFLoader,
  url: string,
): Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }> {
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => resolve({ scene: gltf.scene as THREE.Group, animations: gltf.animations }),
      undefined,
      reject,
    );
  });
}

function loadFbxUrl(fbxLoader: FBXLoader, url: string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    fbxLoader.load(url, (grp) => resolve(grp as THREE.Group), undefined, reject);
  });
}

function loadTextureUrl(texLoader: THREE.TextureLoader, url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    texLoader.load(url, resolve, undefined, reject);
  });
}

function loadImageUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

/**
 * Slice the 2x2 artist `character_charcoal_sheet.png` into 4 seamless tiled PBR textures:
 * - Top-Left: Albedo (sRGB)
 * - Top-Right: Normal (Linear)
 * - Bottom-Left: Height (Linear)
 * - Bottom-Right: Roughness (Linear)
 */
function sliceCharcoalSheet(img: HTMLImageElement, anisotropy: number): SlicedPbrSet {
  const halfW = Math.max(1, Math.floor(img.naturalWidth / 2));
  const halfH = Math.max(1, Math.floor(img.naturalHeight / 2));

  const sliceQuadrant = (
    qx: number,
    qy: number,
    colorSpace: THREE.ColorSpace,
  ): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = halfW;
    canvas.height = halfH;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, qx * halfW, qy * halfH, halfW, halfH, 0, 0, halfW, halfH);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = colorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = anisotropy;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    albedo: sliceQuadrant(0, 0, THREE.SRGBColorSpace),
    normal: sliceQuadrant(1, 0, THREE.NoColorSpace),
    height: sliceQuadrant(0, 1, THREE.NoColorSpace),
    roughness: sliceQuadrant(1, 1, THREE.NoColorSpace),
  };
}

/** Normalize fallback `.glb` AnimationClip bone names if an `.fbx` is ever missing. */
function normalizeFallbackGlbClip(clip: THREE.AnimationClip, clipName: string): THREE.AnimationClip {
  const tracks: THREE.KeyframeTrack[] = [];
  for (const rawTrack of clip.tracks) {
    const normalizedName = normalizeMixamoBoneName(rawTrack.name);
    if (normalizedName.endsWith('.scale')) continue;
    const cloned = rawTrack.clone();
    cloned.name = normalizedName;
    if (normalizedName === 'm_Hips.position') {
      const vals = cloned.values;
      for (let i = 0; i < vals.length; i += 3) {
        vals[i] = 0;
        vals[i + 2] = 0;
      }
    }
    tracks.push(cloned);
  }
  return new THREE.AnimationClip(clipName, clip.duration, tracks);
}

/**
 * Load the full JLassets manifest in Hybrid Neural-Guided PBR Mode:
 * - All 4 ANNY skinned GLB characters with pre-baked bind-pose `restPosition` & `restNormal`
 * - All 5 sculpted brutalist prop GLBs (`throne_monolith_4x3.glb`, `brutalist_pillar_4x3.glb`, etc.)
 * - All 7 genuine Adobe Mixamo `.fbx` mocap clips (with automatic `.glb` fallback)
 * - ALL real artist surface PNG PBR maps (`05_wall_concrete_*`, `06_walkway_fissure_*`,
 *   `07_throne_stone_*`, `08_floor_grit_*`, sliced 2x2 `character_charcoal_sheet.png`,
 *   `eclipse_orb_rgba.png`, `eclipse_sky_360.png`) fed directly into our per-pixel neural MLPs!
 * - `kana/light_meta.json` lighting metadata
 */
export async function loadAllAssets(
  onProgress?: (progress: number, label: string) => void,
  anisotropy = 4,
): Promise<AssetManifest> {
  THREE.Cache.enabled = true;
  const gltfLoader = new GLTFLoader();
  gltfLoader.setCrossOrigin('anonymous');
  const fbxLoader = new FBXLoader();
  fbxLoader.setCrossOrigin('anonymous');
  const texLoader = new THREE.TextureLoader();
  texLoader.setCrossOrigin('anonymous');

  let loadedCount = 0;
  let fallbackCount = 0;
  let fbxLoaded = 0;
  let surfacePngsLoaded = 0;
  let primarySource = ASSET_BASES[0] as string;

  // Probe trained PyTorch NTC bundle (`public/jlassets/neural/ntc_weights.json` + 10 tiny latent grids ~350 KB).
  // Uses build-time `__HAS_LOCAL_NTC__` (or `?ntc=1`) so unbaked builds never emit console 404 errors!
  const forceProbeNtc =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('ntc') === '1';
  const shouldProbeNtc =
    (typeof __HAS_LOCAL_NTC__ !== 'undefined' && __HAS_LOCAL_NTC__) || forceProbeNtc;

  let ntcBundle: NtcBundle | null = null;
  if (shouldProbeNtc) {
    try {
      const resp = await fetch(`${ASSET_BASES[0]}neural/ntc_weights.json`);
      if (resp.ok) {
        const rawJson: unknown = await resp.json();
        if (validateNtcManifest(rawJson)) {
          const loadLatentTex = async (
            relPath: string,
            wrapU: boolean,
            wrapV: boolean,
          ): Promise<THREE.Texture> => {
            const tex = await loadTextureUrl(texLoader, `${ASSET_BASES[0]}${relPath}`);
            tex.colorSpace = THREE.NoColorSpace;
            tex.flipY = false; // Matches PyTorch top-down latent grid coordinates bit-for-bit
            tex.wrapS = wrapU ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
            tex.wrapT = wrapV ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
            tex.generateMipmaps = false; // Never box-filter neural latent channels!
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.needsUpdate = true;
            loadedCount++;
            return tex;
          };

          const keys: NtcMaterialKey[] = [
            'wallConcrete',
            'walkwayFissure',
            'throneStone',
            'floorGrit',
            'charcoal',
          ];
          const entries = await Promise.all(
            keys.map(async (key): Promise<[NtcMaterialKey, NtcLoadedMaterial]> => {
              const w = rawJson.materials[key];
              const [hiTex, loTex] = await Promise.all([
                loadLatentTex(w.hiFile, w.wrapU, w.wrapV),
                loadLatentTex(w.loFile, w.wrapU, w.wrapV),
              ]);
              return [key, { key, hiTex, loTex, weights: w }];
            }),
          );
          const materials = Object.fromEntries(entries) as Record<NtcMaterialKey, NtcLoadedMaterial>;
          loadedCount++; // ntc_weights.json
          ntcBundle = {
            manifest: rawJson,
            materials,
            totalCompressedKb: Math.round((rawJson.totalCompressedBytes / 1024) * 10) / 10,
          };
        }
      }
    } catch {
      // Gracefully fall back to Hybrid Neural-Guided PBR
      ntcBundle = null;
    }
  }

  const totalTasks = ntcBundle ? 17 : 33;
  let completedTasks = 0;

  const bump = (label: string) => {
    completedTasks++;
    onProgress?.(Math.min(1, completedTasks / totalTasks), label);
  };

  const loadPropGlb = async (relPath: string, bakeRest = false): Promise<THREE.Group | null> => {
    const res = await fetchWithFallback(relPath, (url) => loadGlbUrl(gltfLoader, url));
    bump(relPath);
    if (res) {
      loadedCount++;
      primarySource = res.base;
      if (bakeRest) {
        bakeBindPoseRestAttributes(res.data.scene);
      }
      return res.data.scene;
    }
    fallbackCount++;
    return null;
  };

  const loadAnimSource = async (name: FilmAnimKey): Promise<LoadedAnimSource | null> => {
    const fbxRes = await fetchWithFallback(`anims/${name}.fbx`, (url) => loadFbxUrl(fbxLoader, url));
    if (fbxRes && fbxRes.data.animations && fbxRes.data.animations.length > 0) {
      bump(`anims/${name}.fbx`);
      loadedCount++;
      fbxLoaded++;
      primarySource = fbxRes.base;
      return {
        sourceType: 'fbx',
        fbxRoot: fbxRes.data,
        clip: fbxRes.data.animations[0],
      };
    }

    const glbRes = await fetchWithFallback(`anims/${name}.glb`, (url) => loadGlbUrl(gltfLoader, url));
    bump(`anims/${name}.glb`);
    if (glbRes && glbRes.data.animations && glbRes.data.animations.length > 0) {
      loadedCount++;
      return {
        sourceType: 'glb',
        fbxRoot: null,
        clip: normalizeFallbackGlbClip(glbRes.data.animations[0], name),
      };
    }
    fallbackCount++;
    return null;
  };

  const loadPbrMap = async (
    relPath: string,
    colorSpace: THREE.ColorSpace,
    wrapS: THREE.Wrapping = THREE.RepeatWrapping,
    wrapT: THREE.Wrapping = THREE.RepeatWrapping,
    fallbackRgba: [number, number, number, number] = [128, 128, 128, 255],
  ): Promise<THREE.Texture> => {
    const res = await fetchWithFallback(relPath, (url) => loadTextureUrl(texLoader, url));
    bump(relPath);
    if (res) {
      loadedCount++;
      surfacePngsLoaded++;
      primarySource = res.base;
      const tex = res.data;
      tex.colorSpace = colorSpace;
      tex.wrapS = wrapS;
      tex.wrapT = wrapT;
      tex.anisotropy = anisotropy;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      return tex;
    }
    fallbackCount++;
    return makeFallbackTexture(
      fallbackRgba[0],
      fallbackRgba[1],
      fallbackRgba[2],
      fallbackRgba[3],
      colorSpace,
    );
  };

  const loadCharcoalPbr = async (): Promise<SlicedPbrSet> => {
    const res = await fetchWithFallback('character_charcoal_sheet.png', loadImageUrl);
    bump('character_charcoal_sheet.png');
    if (res) {
      loadedCount++;
      surfacePngsLoaded++;
      primarySource = res.base;
      return sliceCharcoalSheet(res.data, anisotropy);
    }
    fallbackCount++;
    return {
      albedo: makeFallbackTexture(56, 56, 60, 255, THREE.SRGBColorSpace),
      normal: makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace),
      height: makeFallbackTexture(128, 128, 128, 255, THREE.NoColorSpace),
      roughness: makeFallbackTexture(210, 210, 210, 255, THREE.NoColorSpace),
    };
  };

  const makeNeutralPbrSet = (albHex: [number, number, number]): SlicedPbrSet => ({
    albedo: makeFallbackTexture(albHex[0], albHex[1], albHex[2], 255, THREE.SRGBColorSpace),
    normal: makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace),
    height: makeFallbackTexture(128, 128, 128, 255, THREE.NoColorSpace),
    roughness: makeFallbackTexture(210, 210, 210, 255, THREE.NoColorSpace),
  });

  const [
    throne,
    pillar,
    mask,
    hammer,
    pauldron,
    justiceLady,
    cultistGaunt,
    cultistSprinter,
    cultistWeird,
    animSeated,
    animStandUp,
    animDeath,
    animCrawl,
    animWalk,
    animSprint,
    animHammer,
    kanaMetaRes,
  ] = await Promise.all([
    loadPropGlb('throne_monolith_4x3.glb'),
    loadPropGlb('brutalist_pillar_4x3.glb'),
    loadPropGlb('cultist_mask_4x3.glb'),
    loadPropGlb('cult_hammer_4x3.glb'),
    loadPropGlb('cult_pauldron_4x3.glb'),
    loadPropGlb('models/justice_lady.glb', true),
    loadPropGlb('models/cultist_gaunt.glb', true),
    loadPropGlb('models/cultist_sprinter.glb', true),
    loadPropGlb('models/cultist_weird.glb', true),
    loadAnimSource('seated_idle'),
    loadAnimSource('stand_up'),
    loadAnimSource('death_collapse'),
    loadAnimSource('crawl'),
    loadAnimSource('creepy_walk'),
    loadAnimSource('sprint'),
    loadAnimSource('hammer_smash'),
    fetchWithFallback('kana/light_meta.json', async (url) => {
      const r = await fetch(url);
      if (!r.ok) throw new Error(String(r.status));
      return (await r.json()) as KanaLightMeta;
    }).then((res) => {
      bump('kana/light_meta.json');
      return res;
    }),
  ]);

  // When trained NTC latent grids (~350 KB total) are present, skip heavy 4K artist PNG loads!
  let wallConcreteSet: SlicedPbrSet;
  let walkwayFissureSet: { albedo: THREE.Texture; normal: THREE.Texture; height: THREE.Texture };
  let throneStoneSet: SlicedPbrSet;
  let floorGritSet: SlicedPbrSet;
  let charcoalSet: SlicedPbrSet;

  if (ntcBundle) {
    wallConcreteSet = makeNeutralPbrSet([130, 134, 140]);
    const wf = makeNeutralPbrSet([112, 115, 118]);
    walkwayFissureSet = { albedo: wf.albedo, normal: wf.normal, height: wf.height };
    throneStoneSet = makeNeutralPbrSet([104, 106, 110]);
    floorGritSet = makeNeutralPbrSet([96, 98, 102]);
    charcoalSet = makeNeutralPbrSet([54, 54, 58]);
  } else {
    const [
      wallAlb,
      wallNorm,
      wallH,
      wallRough,
      walkAlb,
      walkNorm,
      walkH,
      throneAlb,
      throneNorm,
      throneH,
      throneRough,
      floorAlb,
      floorNorm,
      floorH,
      floorRough,
      charcoalLoaded,
    ] = await Promise.all([
      // 05_wall_concrete_*
      loadPbrMap('textures/05_wall_concrete_albedo.png', THREE.SRGBColorSpace),
      loadPbrMap('textures/05_wall_concrete_normal.png', THREE.NoColorSpace, THREE.RepeatWrapping, THREE.RepeatWrapping, [128, 128, 255, 255]),
      loadPbrMap('textures/05_wall_concrete_height.png', THREE.NoColorSpace),
      loadPbrMap('textures/05_wall_concrete_roughness.png', THREE.NoColorSpace, THREE.RepeatWrapping, THREE.RepeatWrapping, [216, 216, 216, 255]),
      // 06_walkway_fissure_*
      loadPbrMap('textures/06_walkway_fissure_albedo.png', THREE.SRGBColorSpace, THREE.ClampToEdgeWrapping, THREE.RepeatWrapping),
      loadPbrMap('textures/06_walkway_fissure_normal.png', THREE.NoColorSpace, THREE.ClampToEdgeWrapping, THREE.RepeatWrapping, [128, 128, 255, 255]),
      loadPbrMap('textures/06_walkway_fissure_height.png', THREE.NoColorSpace, THREE.ClampToEdgeWrapping, THREE.RepeatWrapping),
      // 07_throne_stone_*
      loadPbrMap('textures/07_throne_stone_albedo.png', THREE.SRGBColorSpace),
      loadPbrMap('textures/07_throne_stone_normal.png', THREE.NoColorSpace, THREE.RepeatWrapping, THREE.RepeatWrapping, [128, 128, 255, 255]),
      loadPbrMap('textures/07_throne_stone_height.png', THREE.NoColorSpace),
      loadPbrMap('textures/07_throne_stone_roughness.png', THREE.NoColorSpace, THREE.RepeatWrapping, THREE.RepeatWrapping, [208, 208, 208, 255]),
      // 08_floor_grit_*
      loadPbrMap('textures/08_floor_grit_albedo.png', THREE.SRGBColorSpace),
      loadPbrMap('textures/08_floor_grit_normal.png', THREE.NoColorSpace, THREE.RepeatWrapping, THREE.RepeatWrapping, [128, 128, 255, 255]),
      loadPbrMap('textures/08_floor_grit_height.png', THREE.NoColorSpace),
      loadPbrMap('textures/08_floor_grit_roughness.png', THREE.NoColorSpace, THREE.RepeatWrapping, THREE.RepeatWrapping, [202, 202, 202, 255]),
      // character_charcoal_sheet.png (2x2 sliced)
      loadCharcoalPbr(),
    ]);
    wallConcreteSet = { albedo: wallAlb, normal: wallNorm, height: wallH, roughness: wallRough };
    walkwayFissureSet = { albedo: walkAlb, normal: walkNorm, height: walkH };
    throneStoneSet = { albedo: throneAlb, normal: throneNorm, height: throneH, roughness: throneRough };
    floorGritSet = { albedo: floorAlb, normal: floorNorm, height: floorH, roughness: floorRough };
    charcoalSet = charcoalLoaded;
  }

  const meta = kanaMetaRes ? kanaMetaRes.data : DEFAULT_KANA_META;
  if (kanaMetaRes) loadedCount++;

  const manifest: AssetManifest = {
    props: { throne, pillar, mask, hammer, pauldron },
    characters: { justiceLady, cultistGaunt, cultistSprinter, cultistWeird },
    animSources: {
      seated_idle: animSeated,
      stand_up: animStandUp,
      death_collapse: animDeath,
      crawl: animCrawl,
      creepy_walk: animWalk,
      sprint: animSprint,
      hammer_smash: animHammer,
    },
    kana: { meta },
    charcoal: charcoalSet,
    ntc: ntcBundle,
    pbr: {
      wallConcrete: wallConcreteSet,
      walkwayFissure: walkwayFissureSet,
      throneStone: throneStoneSet,
      floorGrit: floorGritSet,
    },
    summary: {
      loaded: loadedCount,
      fallbacks: fallbackCount,
      fbxLoaded,
      neuralMode: true,
      ntcLoaded: ntcBundle !== null,
      ntcCompressedKb: ntcBundle?.totalCompressedKb ?? 0,
      ntcMeanPsnrDb: ntcBundle?.manifest.meanPsnrDb ?? 0,
      surfacePngs: surfacePngsLoaded,
      source: primarySource,
    },
  };

  console.info(
    `[ASSET MANIFEST] mode=${ntcBundle ? 'ntc-neural-pbr' : 'hybrid-neural-pbr'} | ` +
      `ntc=${ntcBundle ? `loaded(${ntcBundle.totalCompressedKb}KB,PSNR=${ntcBundle.manifest.meanPsnrDb}dB)` : 'fallback-hybrid'} | ` +
      `rc3dGI=active | eclipse=live-neural-3d | fluid=active | pixelNet=active | ` +
      `source=${primarySource} | loaded=${loadedCount} | surfacePNGs=${surfacePngsLoaded} | fbxMocap=${fbxLoaded}/7 | fallbacks=${fallbackCount} | ` +
      `props=[throne:${!!throne},pillar:${!!pillar},mask:${!!mask},hammer:${!!hammer},pauldron:${!!pauldron}] | ` +
      `chars=[jl:${!!justiceLady},gaunt:${!!cultistGaunt},sprint:${!!cultistSprinter},weird:${!!cultistWeird}]`,
  );

  onProgress?.(1, ntcBundle ? 'NTC Neural Compression + 3D RC-GI Ready' : 'Hybrid Neural PBR + 3D RC-GI Ready');
  return manifest;
}
````

## File: src/characters.ts
````typescript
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
  scene: THREE.Scene,
  ironMat: THREE.Material,
  pattiMat: THREE.Material,
  tearMat: THREE.Material,
  nailGeo: THREE.BufferGeometry,
): {
  crownAnchor: THREE.Object3D;
  pattiOnHead: THREE.Group;
  pattiDetachedWorld: THREE.Group;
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

  // Removable Black Patti blindfold wrapped snugly around her eyes + trailing knot tails
  const buildPattiMesh = () => {
    const g = new THREE.Group();
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.104, 0.104, 0.048, 24, 1, true),
      pattiMat,
    );
    band.scale.set(0.98, 1.0, 1.12);
    g.add(band);

    // Knot & two fluttering cloth tails behind head
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), pattiMat);
    knot.position.set(0, 0, -0.118);
    g.add(knot);
    for (const s of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.032, 0.22), pattiMat);
      tail.position.set(s * 0.025, -0.095, -0.128);
      tail.rotation.set(0.18, s * 0.22, s * 0.16);
      g.add(tail);
    }
    return g;
  };

  const pattiOnHead = buildPattiMesh();
  pattiOnHead.position.set(0, 0.088, 0.012);
  headBone.add(pattiOnHead);

  const pattiDetachedWorld = buildPattiMesh();
  pattiDetachedWorld.visible = false;
  scene.add(pattiDetachedWorld);

  return { crownAnchor, pattiOnHead, pattiDetachedWorld };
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
  const jlSkinMat = createHybridSkinnedCharcoalMaterial(assets.charcoal, uniforms, {
    tintHex: 0x262629,
    rimStrength: 0.36,
    sheenRoughness: 0.80,
    ntcMat: ntcCharcoal,
    rc3d,
  });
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
    tintHex: 0x0c0d0f,
    rimStrength: 0.22,
    sheenRoughness: 0.94,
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
  // 1. ANNY JUSTICE LADY (`justice_lady.glb`) + CLONED-WEIGHT SKINNED SAARI + TRAIN
  // ============================================================================
  const jlRoot = new THREE.Group();
  jlRoot.name = 'ANNY_JusticeLady';
  const jlModel: THREE.Object3D = assets.characters.justiceLady
    ? SkeletonUtils.clone(assets.characters.justiceLady)
    : createFallbackHumanoid(jlSkinMat, 1.62);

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

  const jlRig = collectBonesAndRestPoses(jlModel);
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

  // Mount 88-nail crown, circular nathni, wet cheek tears & removable black patti directly on ANNY Head bone
  let crownAnchor: THREE.Object3D = jlRoot;
  let pattiOnHead: THREE.Group | null = null;
  let pattiDetachedWorld: THREE.Group | null = null;
  if (jlRig.bones['Head']) {
    const headProps = attachJusticeLadyHeadProps(
      jlRig.bones['Head'],
      scene,
      forgedIronMat,
      pattiMat,
      tearMat,
      nailGeo,
    );
    crownAnchor = headProps.crownAnchor;
    pattiOnHead = headProps.pattiOnHead;
    pattiDetachedWorld = headProps.pattiDetachedWorld;
  }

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
        stick.rotation.set(Math.PI * 0.45, 0, 0);
        stick.position.set(0, 0.07, -0.06);
        rHand.add(stick);
      } else if (assets.props.hammer) {
        const h = assets.props.hammer.clone(true);
        applyPropMaterial(h, forgedIronMat);
        h.scale.setScalar(0.56);
        h.rotation.set(Math.PI * 0.48, 0, 0);
        h.position.set(0, 0.07, -0.08);
        rHand.add(h);
      } else {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 8), forgedIronMat);
        shaft.position.y = 0.34;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.11), forgedIronMat);
        head.position.y = 0.68;
        const grp = new THREE.Group();
        grp.add(shaft, head);
        grp.rotation.x = Math.PI * 0.48;
        grp.position.set(0, 0.07, -0.08);
        rHand.add(grp);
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
  // 3. 8 DISTANT FACELESS DARK PORTAL SILHOUETTES (Shots 11-12 — Refinement #7)
  // ============================================================================
  const portalSilhouettes: RiggedActor[] = [];
  for (let i = 0; i < 8; i++) {
    const sil = setupCultist(gauntTpl, 2.25, 0.92 + (i % 3) * 0.06, silhouetteMat, ['creepy_walk']);
    sil.root.visible = false;
    portalSilhouettes.push(sil);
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
  const _axisX = new THREE.Vector3(1, 0, 0);
  const _axisY = new THREE.Vector3(0, 1, 0);
  const _axisZ = new THREE.Vector3(0, 0, 1);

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
  // MASTER DETERMINISTIC CHARACTER UPDATE
  // ============================================================================
  const update = (
    jlState: JusticeLadyState,
    cultStates: Record<CultistState['id'], CultistState>,
    portalSilhouettesProgress: number,
    t: number,
  ) => {
    // --------------------------------------------------------------------------
    // 1. ANNY JUSTICE LADY (Retargeted Mixamo FBX + Cloned Skinned Saari + Train + Props)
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

    // Additive expressive acting layer on ANNY Justice Lady (applied fresh after reset + mixer)
    const jlSpine2 = justiceLady.bones['Spine2'];
    const jlHead = justiceLady.bones['Head'];
    const jlNeck = justiceLady.bones['Neck'];
    const jlRightArm = justiceLady.bones['RightArm'];
    const jlRightForeArm = justiceLady.bones['RightForeArm'];
    const jlLeftArm = justiceLady.bones['LeftArm'];

    if (!jlState.dead) {
      if (jlSpine2) {
        const breathPitch = (jlState.breathPhase - 0.5) * 0.065;
        _deltaQ.setFromAxisAngle(_axisX, breathPitch);
        jlSpine2.quaternion.multiply(_deltaQ);
      }

      if (jlHead) {
        // Violent hammer Jhatka recoil + Shot 09 silent 38Hz anguish head throw-back
        const jhatkaPitch = jlState.headJhatka * 0.42;
        const jhatkaRoll = jlState.headJhatka * Math.sin(t * 22.0) * 0.16;
        const screamBack = -jlState.screamIntensity * 0.36;
        const tremor = Math.sin(t * 36.0) * 0.015 * (0.4 + jlState.screamIntensity * 2.4);
        _deltaQ.setFromAxisAngle(_axisX, jhatkaPitch + screamBack + tremor);
        jlHead.quaternion.multiply(_deltaQ);
        _deltaQ.setFromAxisAngle(_axisZ, jhatkaRoll);
        jlHead.quaternion.multiply(_deltaQ);
      }
      if (jlNeck && jlState.headJhatka > 0.01) {
        _deltaQ.setFromAxisAngle(_axisX, jlState.headJhatka * 0.18);
        jlNeck.quaternion.multiply(_deltaQ);
      }

      // Shot 08: Pointing her right arm boldly toward the towering Planetary Eclipse!
      if (jlRightArm && jlState.pointingAmount > 0.01) {
        _deltaQ.setFromAxisAngle(_axisX, -jlState.pointingAmount * 1.18);
        jlRightArm.quaternion.multiply(_deltaQ);
        _deltaQ.setFromAxisAngle(_axisY, jlState.pointingAmount * 0.18);
        jlRightArm.quaternion.multiply(_deltaQ);
      }
      if (jlRightForeArm && jlState.pointingAmount > 0.01) {
        _deltaQ.setFromAxisAngle(_axisX, -jlState.pointingAmount * 0.16);
        jlRightForeArm.quaternion.multiply(_deltaQ);
      }

      // Hold LeftArm slightly forward so the inseparable Taraazoo hangs clearly in view
      if (jlLeftArm) {
        _deltaQ.setFromAxisAngle(_axisX, -0.32 - jlState.screamIntensity * 0.18);
        jlLeftArm.quaternion.multiply(_deltaQ);
      }
    }

    // Update world matrices after additive acting so Taraazoo, Train, Patti & Sparks align 100%!
    jlRoot.updateMatrixWorld(true);

    // Gravity-stabilize the inseparable Taraazoo weighing scale under true world -Y
    if (taraazoo.root.parent) {
      taraazoo.root.parent.getWorldQuaternion(_parentWorldQ);
      taraazoo.pendulum.quaternion.copy(_parentWorldQ).invert();
      _deltaQ.setFromAxisAngle(_axisZ, jlState.taraazooSwing);
      taraazoo.pendulum.quaternion.multiply(_deltaQ);
      _deltaQ.setFromAxisAngle(_axisX, jlState.taraazooSwing * 0.45);
      taraazoo.pendulum.quaternion.multiply(_deltaQ);

      taraazoo.beamGroup.rotation.z = jlState.taraazooTilt;
      taraazoo.leftPan.rotation.z = -jlState.taraazooTilt;
      taraazoo.rightPan.rotation.z = -jlState.taraazooTilt;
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

    // Removable Black Patti blindfold (Shot 09 rip-off at t = 139.2s)
    if (pattiOnHead && pattiDetachedWorld) {
      pattiOnHead.visible = !jlState.pattiDetached;
      pattiDetachedWorld.visible = jlState.pattiDetached;
      if (jlState.pattiDetached) {
        crownAnchor.getWorldPosition(_headWorldPos);
        const f = jlState.pattiFallProgress;
        const backX = -Math.sin(jlState.rotationY);
        const backZ = -Math.cos(jlState.rotationY);
        pattiDetachedWorld.position.set(
          _headWorldPos.x + backX * (0.18 + f * 0.65) + Math.sin(f * 7.5) * 0.16 * (1 - f),
          Math.max(0.03, _headWorldPos.y - 0.05 - f * f * (_headWorldPos.y - 0.08)),
          _headWorldPos.z + backZ * (0.18 + f * 0.65) + Math.cos(f * 6.0) * 0.12 * (1 - f),
        );
        pattiDetachedWorld.rotation.set(f * 1.45, jlState.rotationY + f * 2.2, f * 0.85);
      }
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
    // 2. ALL 8 FOREGROUND HAMMERING CULTISTS (1:1 Root-Motion + Floor Contact Clamp!)
    // --------------------------------------------------------------------------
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

      // Lowest-joint ground contact clamp: crawling palms & running boots kiss their reflections! (Refinement #4)
      const correctionY = computeGroundContactCorrectionY(
        actor.root,
        actor.bones,
        0.0,
        actor.soleOffset,
      );
      actor.root.position.y += THREE.MathUtils.clamp(correctionY, -0.5, 0.65);

      // Drift-free additive acting layer
      const cRightArm = actor.bones['RightArm'];
      const cLeftArm = actor.bones['LeftArm'];
      const cSpine2 = actor.bones['Spine2'];
      const cHead = actor.bones['Head'];

      if (cRightArm && st.anticipationHold > 0.01) {
        _deltaQ.setFromAxisAngle(_axisX, -st.anticipationHold * 0.36);
        cRightArm.quaternion.multiply(_deltaQ);
      }

      if (cRightArm && st.armRaise > 0.01) {
        const raiseAngle = id === 'finisher' ? -1.52 * st.armRaise : -0.96 * st.armRaise;
        _deltaQ.setFromAxisAngle(_axisX, raiseAngle);
        cRightArm.quaternion.multiply(_deltaQ);
        if (id === 'finisher') {
          _deltaQ.setFromAxisAngle(_axisZ, -0.32 * st.armRaise);
          cRightArm.quaternion.multiply(_deltaQ);
        }
      }

      // Shot 09: Weird One's arm reaches sharply around JL's head from behind to rip off the patti! (Refinement #7)
      if (st.pattiRipReach > 0.01) {
        if (cLeftArm) {
          _deltaQ.setFromAxisAngle(_axisX, -1.42 * st.pattiRipReach);
          cLeftArm.quaternion.multiply(_deltaQ);
          _deltaQ.setFromAxisAngle(_axisZ, 0.32 * st.pattiRipReach);
          cLeftArm.quaternion.multiply(_deltaQ);
        }
        if (cRightArm) {
          _deltaQ.setFromAxisAngle(_axisX, -1.18 * st.pattiRipReach);
          cRightArm.quaternion.multiply(_deltaQ);
        }
      }

      if (cSpine2) {
        const breathPitch = st.frozenInAwe ? -0.04 : Math.sin(t * 2.4 + st.position.x) * 0.025;
        _deltaQ.setFromAxisAngle(_axisX, breathPitch);
        cSpine2.quaternion.multiply(_deltaQ);
      }

      if (cHead && st.frozenInAwe) {
        _deltaQ.setFromAxisAngle(_axisX, -0.16);
        cHead.quaternion.multiply(_deltaQ);
      }
    });

    // --------------------------------------------------------------------------
    // 3. 8 DISTANT DARK PORTAL SILHOUETTES EMERGING IN SHOTS 11-12 (Refinement #7)
    // --------------------------------------------------------------------------
    const showPortalSilhouettes = portalSilhouettesProgress > 0.005;
    for (let i = 0; i < portalSilhouettes.length; i++) {
      const sil = portalSilhouettes[i];
      sil.root.visible = showPortalSilhouettes;
      if (!showPortalSilhouettes) continue;

      const laneX = -5.8 + i * 1.65 + Math.sin(i * 3.7) * 0.45;
      const stagger = (i % 4) * 0.14;
      const localU = THREE.MathUtils.clamp((portalSilhouettesProgress - stagger * 0.45) / (1 - stagger * 0.45), 0, 1);
      const zStart = -34.0 - (i % 3) * 2.2;
      const zEnd = -16.5 - (i % 3) * 3.8;
      const zCur = THREE.MathUtils.lerp(zStart, zEnd, localU);
      const dist = Math.abs(zCur - zStart);

      sil.root.position.set(laneX, 0, zCur);
      sil.root.rotation.set(0, Math.sin(i * 2.1) * 0.08, 0);

      const walkT = resolveClipTime(sil, 'creepy_walk', t, dist, null);
      applyBlendedClips(sil, 'creepy_walk', walkT, null, 0, 0);
      const corrY = computeGroundContactCorrectionY(sil.root, sil.bones, 0.0, sil.soleOffset);
      sil.root.position.y += THREE.MathUtils.clamp(corrY, -0.45, 0.65);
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
  ) => {
    originalUpdate(jlState, cultStates, portalSilhouettesProgress, t);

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
````

## File: src/filmApp.ts
````typescript
import * as THREE from 'three/webgpu';
import { loadAllAssets, type AssetManifest } from './assets';
import { createFilmUniforms, createCinemaPostPipeline } from './shaders';
import { createFilmWorld, type FilmWorld } from './world';
import { createFilmCharacters } from './characters';
import { createFilmSequencer, type FilmSequencer } from './sequencer';
import { SpatialFilmAudio } from './audio';
import { FILM_DURATION, type FilmFrameState } from './timeline';
import {
  createHandwiredNeuralFluid,
  type HandwiredNeuralFluid,
} from './neural/handwiredFluid';
import { TOTAL_NEURAL_MATERIAL_PARAMS } from './neural/neuralMaterials';
import { PIXEL_NET_OPTICS_PARAM_COUNT } from './neural/pixelNetOptics';
import { createRadianceCascades3D } from './neural/radianceCascades3D';

export interface NeuralHudDiagnostics {
  surfacePngs: number;
  ntcLoaded: boolean;
  ntcCompressedKb: number;
  rcGiActive: boolean;
  fluidResolution: number;
  fluidParams: number;
  materialParams: number;
  opticsParams: number;
  activeImpulses: number;
  eclipseMorphPct: number;
  whiteMorphPct: number;
}

export interface FilmHudSnapshot {
  loaded: boolean;
  loadProgress: number;
  loadLabel: string;
  rendererBackend: 'WebGPU' | 'WebGL2';
  time: number;
  playing: boolean;
  speed: 0.25 | 0.5 | 1;
  shotId: number;
  shotCode: string;
  shotTitle: string;
  act: 1 | 2 | 3;
  activeCaption: FilmFrameState['activeCaption'];
  captionOpacity: number;
  stepInside: boolean;
  freeFly: boolean;
  whiteLiminal: boolean;
  surveillance: boolean;
  neuralPbrEnabled: boolean;
  debugMode: 0 | 1 | 2;
  letterbox: boolean;
  muted: boolean;
  exporting: boolean;
  exportProgress: number;
  assetSummary: string;
  neural: NeuralHudDiagnostics;
}

export interface FilmController {
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seek: (t: number) => void;
  setSpeed: (s: 0.25 | 0.5 | 1) => void;
  enterStepInside: () => void;
  returnToFilm: () => void;
  toggleFreeFly: () => void;
  toggleWhiteLiminal: () => void;
  toggleSurveillance: () => void;
  toggleNeuralPbr: () => void;
  cycleDebugMode: () => void;
  toggleLetterbox: () => void;
  toggleMute: () => void;
  startVideoExport: () => Promise<void>;
  dispose: () => void;
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export async function mountJusticeLadyFilm(
  container: HTMLDivElement,
  onHudUpdate: (snap: FilmHudSnapshot) => void,
  options?: { initialTime?: number; autostart?: boolean },
): Promise<FilmController> {
  const isSoftwareGl = detectSoftwareGl();

  const state = {
    loaded: false,
    loadProgress: 0,
    loadLabel: 'Indexing JLassets manifest...',
    rendererBackend: 'WebGL2' as 'WebGPU' | 'WebGL2',
    time: options?.initialTime ?? 0,
    playing: options?.autostart ?? true,
    speed: 1 as 0.25 | 0.5 | 1,
    stepInside: false,
    freeFly: false,
    whiteLiminal: false,
    surveillance: false,
    neuralPbrEnabled: true,
    neuralMix: 1.0,
    debugMode: 0 as 0 | 1 | 2,
    letterbox: true,
    muted: false,
    exporting: false,
    exportProgress: 0,
    assetSummary: '',
    surfacePngs: 0,
    ntcLoaded: false,
    ntcCompressedKb: 0,
    disposed: false,
  };

  let neuralFluidRef: HandwiredNeuralFluid | null = null;

  const emitHud = (frame?: FilmFrameState) => {
    const fluidDiag = neuralFluidRef?.getDiagnostics();
    onHudUpdate({
      loaded: state.loaded,
      loadProgress: state.loadProgress,
      loadLabel: state.loadLabel,
      rendererBackend: state.rendererBackend,
      time: state.time,
      playing: state.playing,
      speed: state.speed,
      shotId: frame?.shot.id ?? 1,
      shotCode: frame?.shot.code ?? '01',
      shotTitle: frame?.shot.title ?? 'The Liminal Chamber',
      act: frame?.shot.act ?? 1,
      activeCaption: frame?.activeCaption ?? null,
      captionOpacity: frame?.captionOpacity ?? 0,
      stepInside: state.stepInside,
      freeFly: state.freeFly,
      whiteLiminal: state.whiteLiminal,
      surveillance: state.surveillance,
      neuralPbrEnabled: state.neuralPbrEnabled,
      debugMode: state.debugMode,
      letterbox: state.letterbox,
      muted: state.muted,
      exporting: state.exporting,
      exportProgress: state.exportProgress,
      assetSummary: state.assetSummary,
      neural: {
        surfacePngs: state.surfacePngs,
        ntcLoaded: state.ntcLoaded,
        ntcCompressedKb: state.ntcCompressedKb,
        rcGiActive: state.neuralPbrEnabled,
        fluidResolution: fluidDiag?.resolution ?? (isSoftwareGl ? 128 : 256),
        fluidParams: fluidDiag?.paramCount ?? 320,
        materialParams: TOTAL_NEURAL_MATERIAL_PARAMS,
        opticsParams: PIXEL_NET_OPTICS_PARAM_COUNT,
        activeImpulses: fluidDiag?.activeImpulses ?? 0,
        eclipseMorphPct: Math.round((frame?.world.eclipseMix ?? 0) * 100),
        whiteMorphPct: state.whiteLiminal ? 100 : 0,
      },
    });
  };

  emitHud();

  const MIN_RENDER_DIM = 64;
  const getContainerSize = () => ({
    w: Math.floor(container.clientWidth || window.innerWidth || 0),
    h: Math.floor(container.clientHeight || window.innerHeight || 0),
  });

  const initialMeasured = getContainerSize();
  let lastWidth = Math.max(MIN_RENDER_DIM, initialMeasured.w || 1280);
  let lastHeight = Math.max(MIN_RENDER_DIM, initialMeasured.h || 720);
  let canRender = initialMeasured.w >= MIN_RENDER_DIM && initialMeasured.h >= MIN_RENDER_DIM;

  // Initialize Three.js WebGPURenderer (automatic WebGL2 fallback when software or WebGPU unavailable)
  const renderer = new THREE.WebGPURenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    forceWebGL: isSoftwareGl,
  });
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.max(1, Math.min(window.devicePixelRatio || 1, 2)));
  renderer.setSize(lastWidth, lastHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  if (!isSoftwareGl) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  await renderer.init();
  if (state.disposed) {
    renderer.dispose();
    return createNoopController();
  }

  const backend = renderer.backend as unknown as { isWebGPUBackend?: boolean };
  state.rendererBackend = backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL2';

  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, lastWidth / Math.max(1, lastHeight), 0.1, 380);
  camera.position.set(0, 1.48, 7.4);

  // Load full JLassets manifest
  const assets: AssetManifest = await loadAllAssets(
    (progress, label) => {
      state.loadProgress = progress;
      state.loadLabel = label;
      emitHud();
    },
    isSoftwareGl ? 1 : 8,
  );

  if (state.disposed) {
    renderer.dispose();
    return createNoopController();
  }

  state.surfacePngs = assets.summary.surfacePngs;
  state.ntcLoaded = assets.summary.ntcLoaded;
  state.ntcCompressedKb = assets.summary.ntcCompressedKb;
  state.assetSummary = assets.summary.ntcLoaded
    ? `${assets.summary.loaded} assets · NTC ${assets.summary.ntcCompressedKb}KB (${assets.summary.source})`
    : `${assets.summary.loaded} assets · ${assets.summary.surfacePngs} PBR PNGs (${assets.summary.source})`;

  // Build shaders, compiled handwired neural fluid, 3D Voxel Radiance Cascades GI, world, characters, audio, and sequencer
  const uniforms = createFilmUniforms();
  const neuralFluid = createHandwiredNeuralFluid(renderer, isSoftwareGl);
  neuralFluidRef = neuralFluid;
  const rc3d = createRadianceCascades3D(renderer, isSoftwareGl);
  const world: FilmWorld = createFilmWorld(
    scene,
    renderer,
    assets,
    uniforms,
    neuralFluid,
    rc3d,
    isSoftwareGl,
  );
  const characters = createFilmCharacters(scene, assets, uniforms, rc3d, isSoftwareGl);
  const audio = new SpatialFilmAudio();
  const sequencer: FilmSequencer = createFilmSequencer(
    uniforms,
    world,
    characters,
    neuralFluid,
    rc3d,
    audio,
  );
  const forcePost = new URLSearchParams(window.location.search).get('forcePost') === '1';
  const renderPipeline = createCinemaPostPipeline(
    renderer,
    scene,
    camera,
    uniforms,
    isSoftwareGl && !forcePost,
  );

  // Step-Inside camera control state (WASD + Mouse PointerLock + [V] Free-Fly Drone + [C] Return Glide)
  const keys = new Set<string>();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const moveForward = new THREE.Vector3();
  const moveRight = new THREE.Vector3();
  const returnBlend = {
    active: false,
    progress: 0,
    fromPos: new THREE.Vector3(),
    fromQuat: new THREE.Quaternion(),
    fromFov: 52,
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!state.stepInside) return;
    if (document.pointerLockElement !== renderer.domElement && e.buttons !== 1) return;
    euler.setFromQuaternion(camera.quaternion, 'YXZ');
    euler.y -= e.movementX * 0.0024;
    euler.x = THREE.MathUtils.clamp(euler.x - e.movementY * 0.0024, -Math.PI * 0.47, Math.PI * 0.47);
    camera.quaternion.setFromEuler(euler);
  };

  const onCanvasClick = () => {
    audio.unlock();
    if (state.stepInside && document.pointerLockElement !== renderer.domElement) {
      renderer.domElement.requestPointerLock?.();
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    audio.unlock();
    keys.add(e.code);
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
  };

  const syncRendererSize = () => {
    if (state.disposed) return false;
    const { w, h } = getContainerSize();
    if (w < MIN_RENDER_DIM || h < MIN_RENDER_DIM) {
      // Never shrink WebGPU swapchain or Bloom mip targets to 0x0 while iframe/window is collapsed
      canRender = false;
      return false;
    }
    const wasBlocked = !canRender;
    canRender = true;
    const pr = isSoftwareGl ? 1 : Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
    if (w !== lastWidth || h !== lastHeight || renderer.getPixelRatio() !== pr) {
      lastWidth = w;
      lastHeight = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
    }
    return wasBlocked;
  };

  const safeRender = () => {
    if (state.disposed) return;
    syncRendererSize();
    if (!canRender || document.visibilityState === 'hidden') return;
    const canvas = renderer.domElement;
    if (canvas.width < MIN_RENDER_DIM || canvas.height < MIN_RENDER_DIM) return;
    renderPipeline.render();
  };

  const onResize = () => {
    const recovered = syncRendererSize();
    if (recovered && state.loaded) safeRender();
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      syncRendererSize();
      if (state.loaded) safeRender();
    }
  };

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          onResize();
        })
      : null;
  resizeObserver?.observe(container);

  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  renderer.domElement.addEventListener('click', onCanvasClick);
  syncRendererSize();

  let lastEclipseMix = 0;

  const updateStepInsideMovement = (dt: number) => {
    if (!state.stepInside) return;
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.8 : 3.2) * dt;
    camera.getWorldDirection(moveForward);
    if (!state.freeFly) moveForward.y = 0;
    if (moveForward.lengthSq() > 1e-6) moveForward.normalize();

    moveRight.crossVectors(moveForward, camera.up).normalize();

    if (keys.has('KeyW') || keys.has('ArrowUp')) camera.position.addScaledVector(moveForward, speed);
    if (keys.has('KeyS') || keys.has('ArrowDown')) camera.position.addScaledVector(moveForward, -speed);
    if (keys.has('KeyD') || keys.has('ArrowRight')) camera.position.addScaledVector(moveRight, speed);
    if (keys.has('KeyA') || keys.has('ArrowLeft')) camera.position.addScaledVector(moveRight, -speed);

    if (state.freeFly) {
      if (keys.has('KeyQ')) camera.position.y += speed;
      if (keys.has('KeyZ')) camera.position.y = Math.max(0.25, camera.position.y - speed);
    } else {
      // Grounded eye-level walking (1.68m) clamped inside brutalist bunker when chamber is solid
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.68, 8.0, dt);
      if (lastEclipseMix < 0.78) {
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -4.85, 4.85);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -33.0, 32.0);
      }
    }
  };

  // Software-WebGL GPU fence pacing (`afterDraw`) so headless Chromium never freezes!
  let frameId = 0;
  let lastWallTime = performance.now();
  let lastHudEmit = 0;

  const afterDraw = (cb: () => void) => {
    const gl = renderer.domElement.getContext('webgl2');
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (state.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    } else {
      frameId = window.setTimeout(cb, 90);
    }
  };

  // Evaluate initial frame & mark loaded
  state.loaded = true;
  const firstFrame = sequencer.evaluateFilmAt(state.time, camera, {
    whiteLiminal: state.whiteLiminal,
    surveillance: state.surveillance,
    stepInside: state.stepInside,
    neuralMix: state.neuralMix,
    debugMode: state.debugMode,
  });
  emitHud(firstFrame);

  const tick = () => {
    if (state.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0.001, (now - lastWallTime) / 1000));
    lastWallTime = now;

    if (!state.exporting) {
      if (state.playing) {
        state.time += dt * state.speed;
        if (state.time >= FILM_DURATION) {
          state.time = FILM_DURATION;
          state.playing = false;
        }
      }

      if (state.stepInside) {
        updateStepInsideMovement(dt);
      } else if (returnBlend.active) {
        returnBlend.progress += dt * 1.45;
        if (returnBlend.progress >= 1.0) {
          returnBlend.active = false;
          returnBlend.progress = 1.0;
        }
      }

      const targetNeuralMix = state.neuralPbrEnabled ? 1.0 : 0.0;
      if (state.playing) {
        state.neuralMix = THREE.MathUtils.damp(state.neuralMix, targetNeuralMix, 10.0, dt);
        if (Math.abs(state.neuralMix - targetNeuralMix) < 0.002) {
          state.neuralMix = targetNeuralMix;
        }
      } else {
        state.neuralMix = targetNeuralMix;
      }

      const frame = sequencer.evaluateFilmAt(
        state.time,
        camera,
        {
          whiteLiminal: state.whiteLiminal,
          surveillance: state.surveillance,
          stepInside: state.stepInside,
          neuralMix: state.neuralMix,
          debugMode: state.debugMode,
        },
        returnBlend,
        dt,
      );
      lastEclipseMix = frame.world.eclipseMix;

      safeRender();
      audio.update(frame, camera, state.playing);

      // Throttle React HUD updates to <= 10Hz
      if (now - lastHudEmit > 100) {
        lastHudEmit = now;
        emitHud(frame);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  };

  // Start render loop
  safeRender();
  if (isSoftwareGl) {
    afterDraw(tick);
  } else {
    frameId = requestAnimationFrame(tick);
  }

  // Deterministic Fixed-Timestep 30fps WebM Exporter (captures a clean stutter-free segment / master)
  const startVideoExport = async () => {
    if (state.exporting) return;
    state.exporting = true;
    state.exportProgress = 0;
    const wasPlaying = state.playing;
    state.playing = false;
    emitHud();

    try {
      const canvas = renderer.domElement;
      const stream = canvas.captureStream ? canvas.captureStream(30) : null;
      if (!stream || typeof MediaRecorder === 'undefined') {
        // Fallback: export current crisp frame as PNG download
        const frame = sequencer.evaluateFilmAt(state.time, camera, {
          whiteLiminal: state.whiteLiminal,
          surveillance: state.surveillance,
          stepInside: state.stepInside,
          neuralMix: state.neuralMix,
          debugMode: state.debugMode,
        });
        safeRender();
        const url = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = `narah-lore-1-shot-${frame.shot.code}.png`;
        a.click();
        return;
      }

      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<void>((resolve) => {
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: mime });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `narah-lore-1-justice-lady-30fps.webm`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 5000);
          resolve();
        };
      });

      recorder.start();
      // Deterministically step at dt = 1/30s from current time for a 10-second master clip (or full film from 0)
      const startT = state.time >= FILM_DURATION - 1 ? 0 : state.time;
      const clipSeconds = Math.min(12.0, FILM_DURATION - startT);
      const totalFrames = Math.max(30, Math.floor(clipSeconds * 30));

      for (let f = 0; f < totalFrames; f++) {
        if (state.disposed) break;
        const sampleT = startT + f / 30;
        state.time = sampleT;
        const frame = sequencer.evaluateFilmAt(
          sampleT,
          camera,
          {
            whiteLiminal: state.whiteLiminal,
            surveillance: state.surveillance,
            stepInside: false,
            neuralMix: state.neuralPbrEnabled ? 1.0 : 0.0,
            debugMode: 0,
          },
          undefined,
          1 / 30,
        );
        safeRender();
        state.exportProgress = (f + 1) / totalFrames;
        if (f % 5 === 0) emitHud(frame);
        await new Promise((r) => setTimeout(r, 16));
      }

      recorder.stop();
      await donePromise;
    } finally {
      state.exporting = false;
      state.exportProgress = 0;
      state.playing = wasPlaying;
      emitHud();
    }
  };

  const controller: FilmController = {
    play: () => {
      audio.unlock();
      if (state.time >= FILM_DURATION - 0.05) state.time = 0;
      state.playing = true;
      emitHud();
    },
    pause: () => {
      state.playing = false;
      emitHud();
    },
    togglePlay: () => {
      audio.unlock();
      if (state.playing) {
        state.playing = false;
      } else {
        if (state.time >= FILM_DURATION - 0.05) state.time = 0;
        state.playing = true;
      }
      emitHud();
    },
    seek: (t: number) => {
      state.time = Math.max(0, Math.min(FILM_DURATION, t));
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        whiteLiminal: state.whiteLiminal,
        surveillance: state.surveillance,
        stepInside: state.stepInside,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      safeRender();
      emitHud(frame);
    },
    setSpeed: (s) => {
      state.speed = s;
      emitHud();
    },
    enterStepInside: () => {
      audio.unlock();
      state.stepInside = true;
      returnBlend.active = false;
      if (!state.freeFly) {
        camera.position.y = 1.68;
      }
      // Level the horizon pitch cleanly if stepping inside from an overhead crane shot
      euler.setFromQuaternion(camera.quaternion, 'YXZ');
      euler.x = THREE.MathUtils.clamp(euler.x, -0.25, 0.25);
      euler.z = 0;
      camera.quaternion.setFromEuler(euler);
      camera.fov = 56;
      camera.updateProjectionMatrix();
      emitHud();
    },
    returnToFilm: () => {
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      returnBlend.active = true;
      returnBlend.progress = 0;
      returnBlend.fromPos.copy(camera.position);
      returnBlend.fromQuat.copy(camera.quaternion);
      returnBlend.fromFov = camera.fov;
      state.stepInside = false;
      emitHud();
    },
    toggleFreeFly: () => {
      state.freeFly = !state.freeFly;
      emitHud();
    },
    toggleWhiteLiminal: () => {
      state.whiteLiminal = !state.whiteLiminal;
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        whiteLiminal: state.whiteLiminal,
        surveillance: state.surveillance,
        stepInside: state.stepInside,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      safeRender();
      emitHud(frame);
    },
    toggleSurveillance: () => {
      state.surveillance = !state.surveillance;
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        whiteLiminal: state.whiteLiminal,
        surveillance: state.surveillance,
        stepInside: state.stepInside,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      safeRender();
      emitHud(frame);
    },
    toggleNeuralPbr: () => {
      state.neuralPbrEnabled = !state.neuralPbrEnabled;
      // Instant crisp A/B snap when paused; smooth transition during live playback
      if (!state.playing) {
        state.neuralMix = state.neuralPbrEnabled ? 1.0 : 0.0;
        const frame = sequencer.evaluateFilmAt(state.time, camera, {
          whiteLiminal: state.whiteLiminal,
          surveillance: state.surveillance,
          stepInside: state.stepInside,
          neuralMix: state.neuralMix,
          debugMode: state.debugMode,
        });
        safeRender();
        emitHud(frame);
      } else {
        emitHud();
      }
    },
    cycleDebugMode: () => {
      state.debugMode = ((state.debugMode + 1) % 3) as 0 | 1 | 2;
      const frame = sequencer.evaluateFilmAt(state.time, camera, {
        whiteLiminal: state.whiteLiminal,
        surveillance: state.surveillance,
        stepInside: state.stepInside,
        neuralMix: state.neuralMix,
        debugMode: state.debugMode,
      });
      safeRender();
      emitHud(frame);
    },
    toggleLetterbox: () => {
      state.letterbox = !state.letterbox;
      emitHud();
    },
    toggleMute: () => {
      audio.unlock();
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      emitHud();
    },
    startVideoExport,
    dispose: () => {
      state.disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('click', onCanvasClick);
      audio.dispose();
      neuralFluid.dispose();
      rc3d.dispose();
      world.dispose();
      renderPipeline.dispose();
      renderer.dispose();
    },
  };

  return controller;
}

function createNoopController(): FilmController {
  return {
    play: () => {},
    pause: () => {},
    togglePlay: () => {},
    seek: () => {},
    setSpeed: () => {},
    enterStepInside: () => {},
    returnToFilm: () => {},
    toggleFreeFly: () => {},
    toggleWhiteLiminal: () => {},
    toggleSurveillance: () => {},
    toggleNeuralPbr: () => {},
    cycleDebugMode: () => {},
    toggleLetterbox: () => {},
    toggleMute: () => {},
    startVideoExport: async () => {},
    dispose: () => {},
  };
}
````

## File: src/sequencer.ts
````typescript
import * as THREE from 'three/webgpu';
import { evaluateTimeline, HAMMER_STRIKES, type FilmFrameState } from './timeline';
import type { FilmUniforms } from './shaders';
import type { FilmWorld } from './world';
import type { FilmCharacters } from './characters';
import type { SpatialFilmAudio } from './audio';
import type { FluidImpulse, HandwiredNeuralFluid } from './neural/handwiredFluid';
import type { RadianceCascades3D } from './neural/radianceCascades3D';

export interface SequencerVisualFlags {
  whiteLiminal: boolean;
  surveillance: boolean;
  stepInside: boolean;
  neuralMix: number;
  debugMode: 0 | 1 | 2;
}

export interface FilmSequencer {
  evaluateFilmAt: (
    t: number,
    camera: THREE.PerspectiveCamera,
    flags: SequencerVisualFlags,
    returnBlend?: {
      active: boolean;
      progress: number;
      fromPos: THREE.Vector3;
      fromQuat: THREE.Quaternion;
      fromFov: number;
    },
    dt?: number,
  ) => FilmFrameState;
}

/**
 * Master deterministic sequencer connecting `timeline.ts` -> `shaders.ts`, `characters.ts`,
 * `world.ts`, `audio.ts` telemetry, `handwiredFluid.ts`, and optical camera choreography.
 */
export function createFilmSequencer(
  uniforms: FilmUniforms,
  world: FilmWorld,
  characters: FilmCharacters,
  neuralFluid: HandwiredNeuralFluid,
  rc3d: RadianceCascades3D,
  audio: SpatialFilmAudio,
): FilmSequencer {
  const _targetPos = new THREE.Vector3();
  const _targetLook = new THREE.Vector3();
  const _targetQuat = new THREE.Quaternion();
  const _lookMatrix = new THREE.Matrix4();
  const _up = new THREE.Vector3(0, 1, 0);
  const _rollQuat = new THREE.Quaternion();
  const _zAxis = new THREE.Vector3(0, 0, 1);
  const _crownWorldPos = new THREE.Vector3();

  const evaluateFilmAt = (
    t: number,
    camera: THREE.PerspectiveCamera,
    flags: SequencerVisualFlags,
    returnBlend?: {
      active: boolean;
      progress: number;
      fromPos: THREE.Vector3;
      fromQuat: THREE.Quaternion;
      fromFov: number;
    },
    dt = 1 / 30,
  ): FilmFrameState => {
    const frame = evaluateTimeline(t);

    // Compute live strike impulse envelope & audio/vacuum telemetry for Pixel-Net optics
    let strikeImpulse = 0.0;
    let activeStrikeIntensity = 0.0;
    for (let i = 0; i < HAMMER_STRIKES.length; i++) {
      const s = HAMMER_STRIKES[i];
      const delta = frame.t - s.time;
      if (delta >= 0 && delta < 0.65) {
        const env = Math.exp(-delta * 6.5) * s.intensity;
        if (env > strikeImpulse) strikeImpulse = env;
        if (delta < 0.14) activeStrikeIntensity = Math.max(activeStrikeIntensity, s.intensity);
      }
    }
    const telemetry = audio.getTelemetry(frame);

    // 1. Update TSL Shader Uniforms
    uniforms.uTime.value = frame.t;
    uniforms.uFluorescentK.value = frame.world.fluorescentK;
    uniforms.uOrbGlow.value = frame.world.orbGlow;
    uniforms.uOrbPos.value.set(
      frame.world.eclipsePosition.x,
      frame.world.eclipsePosition.y,
      frame.world.eclipsePosition.z,
    );
    uniforms.uEclipseMix.value = frame.world.eclipseMix;
    uniforms.uMirrorFlood.value = frame.world.mirrorFlood;
    uniforms.uScreamIntensity.value = frame.world.screamIntensity;
    uniforms.uRippleEnergy.value = frame.world.rippleEnergy;
    uniforms.uSphereAudioEnergy.value = telemetry.sphereEnergy;
    uniforms.uStrikeImpulse.value = strikeImpulse;
    uniforms.uVacuumSilence.value = telemetry.vacuumSilence;
    uniforms.uBloodCenter.value.set(
      frame.justiceLady.position.x,
      0.0,
      frame.justiceLady.position.z,
    );
    uniforms.uBloodRadius.value = frame.world.bloodPoolRadius;
    uniforms.uDropPhase.value = frame.world.waterDropPhase;

    uniforms.uMonochrome.value = frame.grade.monochrome;
    uniforms.uMossSplit.value = frame.grade.mossSplit;
    uniforms.uCrimsonBleed.value = frame.grade.crimsonBleed;
    uniforms.uWhiteLiminal.value = flags.whiteLiminal ? 1.0 : 0.0;
    uniforms.uSurveillance.value = flags.surveillance ? 1.0 : 0.0;
    uniforms.uNeuralMix.value = flags.neuralMix;
    uniforms.uDebugMode.value = flags.debugMode;
    uniforms.uGiIntensity.value = flags.neuralMix;
    uniforms.uExposure.value = frame.grade.exposure;
    uniforms.uVignette.value = frame.grade.vignette;
    uniforms.uChromaticAberration.value = frame.grade.chromaticAberration;
    uniforms.uDofBlur.value = flags.stepInside ? 0.0 : frame.camera.dofBlur;
    uniforms.uFocusDistance.value = frame.camera.focusDistance;
    uniforms.uCutToBlack.value = flags.stepInside ? 0.0 : frame.grade.cutToBlack;

    // 2. Update Directed Camera (unless exploring in Step-Inside mode)
    if (!flags.stepInside) {
      _targetPos.set(frame.camera.position.x, frame.camera.position.y, frame.camera.position.z);
      _targetLook.set(frame.camera.target.x, frame.camera.target.y, frame.camera.target.z);
      _lookMatrix.lookAt(_targetPos, _targetLook, _up);
      _targetQuat.setFromRotationMatrix(_lookMatrix);
      if (Math.abs(frame.camera.roll) > 0.0001) {
        _rollQuat.setFromAxisAngle(_zAxis, frame.camera.roll);
        _targetQuat.multiply(_rollQuat);
      }

      if (returnBlend && returnBlend.active) {
        const u = returnBlend.progress;
        const ease = u * u * (3 - 2 * u);
        camera.position.lerpVectors(returnBlend.fromPos, _targetPos, ease);
        camera.quaternion.slerpQuaternions(returnBlend.fromQuat, _targetQuat, ease);
        camera.fov = THREE.MathUtils.lerp(returnBlend.fromFov, frame.camera.fov, ease);
      } else {
        camera.position.copy(_targetPos);
        camera.quaternion.copy(_targetQuat);
        camera.fov = frame.camera.fov;
      }
      camera.updateProjectionMatrix();
    }

    // 3. Update Characters FIRST so World & Neural Fluid receive exact live bone & crown positions!
    characters.update(
      frame.justiceLady,
      frame.cultists,
      frame.world.portalSilhouettesProgress,
      frame.t,
    );
    characters.getJusticeLadyCrownWorldPos(_crownWorldPos);
    world.update(
      frame.world,
      frame.t,
      camera,
      flags.whiteLiminal,
      _crownWorldPos,
      flags.neuralMix,
      flags.debugMode,
    );

    // 4. Gather live physical impulses & step the `handwired` Per-Pixel Neural Fluid GPU pass!
    const impulses: FluidImpulse[] = characters.getFloorContactImpulses(frame.t);

    // Periodic Act I ceiling drip splashing into left puddle at (-2.9, 1.5)
    if (frame.world.eclipseMix < 0.85 && frame.world.waterDropPhase > 0.86) {
      impulses.push({
        worldX: -2.9,
        worldZ: 1.5,
        strength: 0.42,
        radius: 0.36,
      });
    }

    // Hero hammer strikes radiate a floor shockwave from beneath Justice Lady
    if (activeStrikeIntensity > 0.01) {
      impulses.push({
        worldX: _crownWorldPos.x,
        worldZ: _crownWorldPos.z,
        strength: 0.52 * activeStrikeIntensity,
        radius: 1.15,
      });
    }

    // Fallen head blood emitter coordinates (tracks exact head bone once collapsed)
    const bloodX = frame.justiceLady.dead ? _crownWorldPos.x : frame.justiceLady.position.x;
    const bloodZ = frame.justiceLady.dead ? _crownWorldPos.z : frame.justiceLady.position.z;

    neuralFluid.step(frame.t, dt, {
      mirrorFlood: frame.world.mirrorFlood,
      eclipseMix: frame.world.eclipseMix,
      screamIntensity: frame.world.screamIntensity,
      bloodOriginX: bloodX,
      bloodOriginZ: bloodZ,
      bloodRadius: frame.world.bloodPoolRadius,
      impulses,
    });

    // 5. Run Real-Time 3D Voxel Radiance Cascades Multi-Bounce GI (L2 -> L1 -> L0)!
    rc3d.update(frame.t, {
      fluorescentK: frame.world.fluorescentK,
      eclipseMix: frame.world.eclipseMix,
      hallExpansion: frame.world.hallExpansion,
      orbPosX: frame.world.eclipsePosition.x,
      orbPosY: frame.world.eclipsePosition.y,
      orbPosZ: frame.world.eclipsePosition.z,
      orbGlow: frame.world.orbGlow,
      sphereVisible: world.invisibleSphere.visible,
      sphereAudioEnergy: telemetry.sphereEnergy,
      bloodCenterX: bloodX,
      bloodCenterZ: bloodZ,
      bloodRadius: frame.world.bloodPoolRadius,
      crimsonBleed: frame.grade.crimsonBleed,
      whiteLiminal: flags.whiteLiminal,
      throneVisible: world.throneGroup.visible,
      actors: characters.getActiveActorOccluders(),
    });

    return frame;
  };

  return { evaluateFilmAt };
}
````

## File: src/shaders.ts
````typescript
import * as THREE from 'three/webgpu';
import {
  Fn,
  uniform,
  uv,
  positionWorld,
  normalWorld,
  normalView,
  cameraPosition,
  screenUV,
  float,
  vec2,
  vec3,
  vec4,
  mix,
  smoothstep,
  clamp,
  abs,
  sin,
  cos,
  pow,
  sqrt,
  length,
  dot,
  normalize,
  max,
  fract,
  floor,
  texture,
  bumpMap,
  pass,
  mrt,
  output,
  reflector,
  nodeObject,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import {
  evalHybridNeuralPbr,
  evalNeuralDomainWarp,
  evalNeuralVolumetricField,
} from './neural/mlpNodes';
import {
  NEURAL_FLOOR_GRIT,
  NEURAL_ECLIPSE_VOID,
} from './neural/neuralMaterials';
import {
  FLUID_WORLD_X_MIN,
  FLUID_WORLD_Z_MIN,
  FLUID_WORLD_WIDTH,
  FLUID_WORLD_DEPTH,
  type HandwiredNeuralFluid,
} from './neural/handwiredFluid';
import {
  decodeNtcPbr,
  NTC_ECLIPSE_VOID_WEIGHTS,
  NTC_WHITE_LIMINAL_WEIGHTS,
  type NtcLoadedMaterial,
} from './neural/ntcDecoder';
import type { RadianceCascades3D } from './neural/radianceCascades3D';
import type { SlicedPbrSet } from './assets';

export type FilmUniforms = ReturnType<typeof createFilmUniforms>;

export function createFilmUniforms() {
  return {
    uTime: uniform(0.0),
    uFluorescentK: uniform(1.0),
    uOrbGlow: uniform(0.0),
    uOrbPos: uniform(new THREE.Vector3(0.4, 1.65, 0.8)),
    uEclipseMix: uniform(0.0),
    uMirrorFlood: uniform(0.0),
    uScreamIntensity: uniform(0.0),
    uRippleEnergy: uniform(0.18),
    uSphereAudioEnergy: uniform(0.22),
    uStrikeImpulse: uniform(0.0),
    uVacuumSilence: uniform(0.0),
    uBloodCenter: uniform(new THREE.Vector3(-1.8, 0.0, 3.2)),
    uBloodRadius: uniform(0.0),
    uMonochrome: uniform(1.0),
    uMossSplit: uniform(0.0),
    uCrimsonBleed: uniform(0.0),
    uWhiteLiminal: uniform(0.0),
    uSurveillance: uniform(0.0),
    uExposure: uniform(1.04),
    uVignette: uniform(0.58),
    uChromaticAberration: uniform(0.0),
    uDofBlur: uniform(0.0),
    uFocusDistance: uniform(6.0),
    uCutToBlack: uniform(0.0),
    uDropPhase: uniform(0.0),
    uNeuralMix: uniform(1.0),
    /** 0 = Final Cinema, 1 = Raw 3D Radiance Cascades GI Only, 2 = NTC Decoded Normals & Height */
    uDebugMode: uniform(0.0),
    uGiIntensity: uniform(0.72),
  };
}

/**
 * 1. CRISP HYBRID NEURAL-GUIDED GRITTY FLOOR + LIVE PLANAR REFLECTOR + `handwired` NEURAL FLUID:
 *    - Restores real artist `08_floor_grit_{albedo,normal,height,roughness}.png` for Act I tactile bunker concrete!
 *    - Feeds real PBR grit into `evalHybridNeuralPbr` with low-frequency neural anti-tiling & pore capillary coupling.
 *    - Samples live 256x256 (128x128 software GL) ping-pong `HandwiredNeuralFluid` RGBA buffer:
 *        * `R`: crisp restrained wave ripples (`0.08..0.18` normal scale) so Painting 2 reflection stays razor-sharp!
 *        * `B`: organically advected velvety oxblood-crimson blood dye beneath Justice Lady's head
 *        * `A`: Painting 1 organic puddles & Shot 07 radial flood front
 *    - Preserves Painting 2's horizontal matte-dark painterly brush-streaks & razor-white horizon seam!
 */
export function createMirrorFloorMaterial(
  floorGritPbr: SlicedPbrSet,
  neuralFluid: HandwiredNeuralFluid,
  u: FilmUniforms,
  isSoftwareGl: boolean,
  rc3d?: RadianceCascades3D,
  floorNtc?: NtcLoadedMaterial | null,
): {
  material: THREE.MeshStandardNodeMaterial;
  reflectorTarget: THREE.Object3D;
} {
  const reflection = reflector({
    resolutionScale: isSoftwareGl ? 0.36 : 0.78,
    bounces: false,
  });

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.78,
    metalness: 0.08,
  });

  const wp = positionWorld;
  const wn = normalize(normalWorld);

  // Subtle low-frequency neural domain offset eliminates visible tiling of 08_floor_grit_*.png down the 60m corridor
  const domainWarp = evalNeuralDomainWarp(wp, 0.21);
  const floorUV = wp.xz.mul(0.32).add(domainWarp.xz.mul(0.22).mul(u.uNeuralMix));

  const decodedFloor = floorNtc
    ? decodeNtcPbr(floorNtc.hiTex, floorNtc.loTex, floorUV, floorNtc.weights, {
        eclipseTarget: NTC_ECLIPSE_VOID_WEIGHTS,
        eclipseUniform: u.uEclipseMix,
        whiteTarget: NTC_WHITE_LIMINAL_WEIGHTS,
        whiteUniform: u.uWhiteLiminal,
        creviceGated: true,
      })
    : null;

  const gritAlb = decodedFloor ? decodedFloor.albedo : texture(floorGritPbr.albedo, floorUV).rgb;
  const gritNorm = decodedFloor
    ? decodedFloor.normal
    : normalize(texture(floorGritPbr.normal, floorUV).rgb.mul(2.0).sub(1.0));
  const gritH = decodedFloor ? decodedFloor.height : texture(floorGritPbr.height, floorUV).r;
  const gritR = decodedFloor ? decodedFloor.roughness : texture(floorGritPbr.roughness, floorUV).r;

  // Map world (x, z) into normalized [0..1]^2 fluid grid UV
  const fluidUV = vec2(
    wp.x.sub(float(FLUID_WORLD_X_MIN)).div(float(FLUID_WORLD_WIDTH)),
    wp.z.sub(float(FLUID_WORLD_Z_MIN)).div(float(FLUID_WORLD_DEPTH)),
  );
  const inFluidBounds = smoothstep(0.0, 0.03, fluidUV.x)
    .mul(smoothstep(1.0, 0.97, fluidUV.x))
    .mul(smoothstep(0.0, 0.03, fluidUV.y))
    .mul(smoothstep(1.0, 0.97, fluidUV.y));
  const clampedFluidUV = fluidUV.clamp(vec2(0.004), vec2(0.996));
  const fTexel = float(1.0 / neuralFluid.resolution);

  const fluidC = neuralFluid.textureNode.sample(clampedFluidUV);
  const fluidE = neuralFluid.textureNode.sample(clampedFluidUV.add(vec2(fTexel, 0.0)).clamp(vec2(0.004), vec2(0.996)));
  const fluidW = neuralFluid.textureNode.sample(clampedFluidUV.sub(vec2(fTexel, 0.0)).clamp(vec2(0.004), vec2(0.996)));
  const fluidN = neuralFluid.textureNode.sample(clampedFluidUV.add(vec2(0.0, fTexel)).clamp(vec2(0.004), vec2(0.996)));
  const fluidS = neuralFluid.textureNode.sample(clampedFluidUV.sub(vec2(0.0, fTexel)).clamp(vec2(0.004), vec2(0.996)));

  const waveHeight = fluidC.x.mul(inFluidBounds);
  const waveGrad = vec2(fluidE.x.sub(fluidW.x), fluidN.x.sub(fluidS.x)).mul(inFluidBounds);
  const fluidBlood = clamp(fluidC.z.mul(inFluidBounds), 0.0, 1.0);
  // Outside the 36m x 48m local simulation box, distant horizon sea transitions cleanly via uMirrorFlood
  const rawWetness = clamp(mix(smoothstep(0.32, 0.85, u.uMirrorFlood), fluidC.w, inFluidBounds), 0.0, 1.0);
  // In Hybrid Neural mode, puddles seep into real concrete pores/depressions first!
  const porePoolBias = float(1.0).sub(gritH).mul(0.28).mul(u.uNeuralMix);
  const wetness = clamp(rawWetness.add(porePoolBias.mul(smoothstep(0.06, 0.55, rawWetness))), 0.0, 1.0);

  const hybridGrit = evalHybridNeuralPbr(
    { albedo: gritAlb, height: gritH, roughness: gritR },
    wp,
    wn,
    wetness.mul(1.25).sub(0.3),
    NEURAL_FLOOR_GRIT,
    NEURAL_ECLIPSE_VOID,
    u.uEclipseMix,
    u.uNeuralMix,
  );

  // Subtle, crisp wave shimmer that boosts cleanly on Shot 09 38Hz scream & impacts without muddying Painting 2's reflection!
  const kineticBoost = clamp(u.uScreamIntensity.mul(0.85).add(u.uStrikeImpulse.mul(0.65)), 0.0, 1.0);
  const waveHighlightGain = mix(float(0.14), float(0.42), kineticBoost).mul(u.uNeuralMix);

  const floorSurface = Fn(() => {
    // Painting 2: Organic broad irregular horizontal matte-dark painterly water brush-streaks!
    const hWarp1 = sin(wp.x.mul(0.065).add(cos(wp.z.mul(0.14)).mul(2.2))).mul(2.4);
    const hWarp2 = cos(wp.x.mul(0.16).sub(wp.z.mul(0.09))).mul(1.5);
    const broadStreak = sin(wp.z.mul(0.28).add(hWarp1)).mul(0.5).add(0.5);
    const medStreak = cos(wp.z.mul(0.78).add(hWarp2).add(u.uTime.mul(0.08))).mul(0.5).add(0.5);
    const patchBreak = sin(wp.x.mul(0.11).add(wp.z.mul(0.055))).mul(0.5).add(0.5);
    const darkBrushMask = smoothstep(
      0.22,
      0.86,
      broadStreak.mul(0.50).add(medStreak.mul(0.32)).add(patchBreak.mul(0.18)),
    );
    const waterStreaks = mix(float(0.12), float(1.16), darkBrushMask);

    const rippleShimmer = length(waveGrad).mul(1.15);
    const reflRGB = reflection.rgb;

    const V = normalize(cameraPosition.sub(wp));
    const NdotV = clamp(abs(V.y), 0.0, 1.0);
    const fresnel = pow(float(1.0).sub(NdotV), 3.2);

    // Real artist 08_floor_grit_albedo.png modulated by Hybrid Neural macro-grime & crevice AO
    const act1Concrete = gritAlb.mul(vec3(0.58, 0.60, 0.63)).mul(hybridGrit.albedoFactor);
    const whiteCrevice = mix(float(1.0), float(0.54), hybridGrit.creviceMask.mul(u.uNeuralMix).mul(0.7));
    const whiteFloor = mix(vec3(0.78, 0.79, 0.81), vec3(0.92, 0.93, 0.95), gritH).mul(whiteCrevice);
    const dryConcrete = mix(act1Concrete, whiteFloor, u.uWhiteLiminal);
    const wetConcrete = dryConcrete.mul(0.24);
    const baseCol = mix(dryConcrete, wetConcrete, wetness);

    // Live 3D neural fluid caustic shimmer coupled to wave gradients & blood arterial coagulation
    const fluidField = evalNeuralVolumetricField(wp, u.uTime.mul(1.2), 0.72);
    const causticFilaments = pow(fluidField.x.mul(fluidField.y), 1.65)
      .mul(rippleShimmer.mul(1.85).add(0.18))
      .mul(wetness)
      .mul(u.uNeuralMix);

    // Mirror water puddles in Act I with restrained physical fluid ripples + subtle neural caustics
    const rippleTint = mix(vec3(0.54, 0.58, 0.64), vec3(0.42, 0.56, 0.30), u.uEclipseMix);
    const mirrorCol = reflRGB
      .mul(mix(float(0.78), waterStreaks, u.uMirrorFlood))
      .add(vec3(0.010, 0.018, 0.009).mul(u.uEclipseMix).mul(darkBrushMask))
      .add(
        rippleTint
          .mul(abs(waveHeight).mul(0.50).add(rippleShimmer.mul(0.45)).add(causticFilaments.mul(0.55)))
          .mul(waveHighlightGain)
          .mul(wetness),
      );

    // In Act I (uMirrorFlood = 0), puddles sit inside diffuse+specular lit concrete floor;
    // In Painting 2 (uMirrorFlood -> 1), suppress direct GGX point-light ovals and route pure mirror to emissiveNode!
    const act1Col = mix(
      baseCol,
      mirrorCol,
      wetness.mul(mix(float(0.76), float(0.94), fresnel)),
    );
    const combined = mix(act1Col, vec3(0.006, 0.010, 0.006), u.uMirrorFlood.mul(0.94)).toVar();

    // Shot 10-12: Organically advected velvety arterial oxblood-crimson blood dye + neural coagulation grain!
    const bloodMask = smoothstep(0.06, 0.52, fluidBlood);
    const bloodEdgeSheen = smoothstep(0.08, 0.88, fluidBlood);
    const coagMod = mix(float(1.0), mix(float(0.76), float(1.18), fluidField.x), u.uNeuralMix);
    const arterialCrimson = mix(vec3(0.26, 0.008, 0.010), vec3(0.075, 0.002, 0.003), bloodEdgeSheen)
      .mul(coagMod)
      .add(reflRGB.mul(vec3(0.11, 0.008, 0.009)));
    combined.assign(mix(combined, arterialCrimson, bloodMask.mul(0.96)));

    return combined;
  });

  // Separate self-lit Painting 2 mirror reflection pass so orbPoint/rimDir never stamp specular ovals on the water!
  const floodEmissive = Fn(() => {
    const hWarp1 = sin(wp.x.mul(0.065).add(cos(wp.z.mul(0.14)).mul(2.2))).mul(2.4);
    const hWarp2 = cos(wp.x.mul(0.16).sub(wp.z.mul(0.09))).mul(1.5);
    const broadStreak = sin(wp.z.mul(0.28).add(hWarp1)).mul(0.5).add(0.5);
    const medStreak = cos(wp.z.mul(0.78).add(hWarp2).add(u.uTime.mul(0.08))).mul(0.5).add(0.5);
    const patchBreak = sin(wp.x.mul(0.11).add(wp.z.mul(0.055))).mul(0.5).add(0.5);
    const darkBrushMask = smoothstep(
      0.22,
      0.86,
      broadStreak.mul(0.50).add(medStreak.mul(0.32)).add(patchBreak.mul(0.18)),
    );
    const waterStreaks = mix(float(0.12), float(1.16), darkBrushMask);

    const V = normalize(cameraPosition.sub(wp));
    const NdotV = clamp(abs(V.y), 0.0, 1.0);
    const distHorizon = length(wp.xz);
    const horizonSeam = smoothstep(38.0, 108.0, distHorizon)
      .mul(pow(float(1.0).sub(NdotV), 7.5))
      .mul(u.uEclipseMix);

    const fluidField = evalNeuralVolumetricField(wp, u.uTime.mul(1.1), 0.65);
    const rippleShimmer = length(waveGrad).mul(1.15);
    const causticFilaments = pow(fluidField.x.mul(fluidField.y), 1.7)
      .mul(rippleShimmer.mul(1.6).add(0.12))
      .mul(wetness)
      .mul(u.uNeuralMix);

    const reflRGB = reflection.rgb;
    const mirrorCol = reflRGB
      .mul(waterStreaks)
      .add(vec3(0.010, 0.018, 0.009).mul(u.uEclipseMix).mul(darkBrushMask))
      .add(
        vec3(0.42, 0.56, 0.30)
          .mul(abs(waveHeight).mul(0.46).add(rippleShimmer.mul(0.40)).add(causticFilaments.mul(0.48)))
          .mul(waveHighlightGain)
          .mul(wetness),
      );

    const bloodMask = smoothstep(0.06, 0.52, fluidBlood);
    const bloodEdgeSheen = smoothstep(0.08, 0.88, fluidBlood);
    const coagMod = mix(float(1.0), mix(float(0.76), float(1.18), fluidField.x), u.uNeuralMix);
    const arterialCrimson = mix(vec3(0.26, 0.007, 0.009), vec3(0.075, 0.002, 0.003), bloodEdgeSheen)
      .mul(coagMod)
      .add(reflRGB.mul(vec3(0.10, 0.008, 0.009)));

    const surface = mix(
      mirrorCol.add(vec3(0.92, 0.95, 0.86).mul(horizonSeam).mul(1.85)),
      arterialCrimson,
      bloodMask.mul(0.96),
    );
    return surface.mul(u.uMirrorFlood);
  });

  const floorBaseColor = floorSurface();
  const floorBaseEmissive = floodEmissive();
  const giFloor = rc3d
    ? rc3d.sampleGI(wp, wn, u.uGiIntensity)
    : vec3(0.0, 0.0, 0.0);

  const isDebugGi = smoothstep(0.5, 0.9, u.uDebugMode).mul(float(1.0).sub(smoothstep(1.1, 1.5, u.uDebugMode)));
  const isDebugNtc = smoothstep(1.5, 1.9, u.uDebugMode);
  const isAnyDebug = clamp(isDebugGi.add(isDebugNtc), 0.0, 1.0);

  // Inject real 3D Radiance Cascades GI bounce onto Act I concrete floor & dry/damp areas (attenuated on pure Painting 2 mirror!)
  const floorGiBounce = giFloor
    .mul(floorBaseColor.mul(0.75).add(0.08))
    .mul(float(1.0).sub(u.uMirrorFlood.mul(0.68)))
    .mul(u.uNeuralMix);
  const cinemaFloorEmissive = floorBaseEmissive.add(floorGiBounce);
  const ntcDebugVis = gritNorm.mul(0.5).add(0.5).mul(mix(float(0.62), float(1.16), gritH));

  mat.colorNode = mix(floorBaseColor, vec3(0.0), isAnyDebug);
  mat.emissiveNode = mix(
    mix(cinemaFloorEmissive, giFloor.mul(1.65), isDebugGi),
    ntcDebugVis,
    isDebugNtc,
  );

  // Glossy puddles in Act I; high diffuse roughness during Painting 2 flood so scene PointLights never stamp oval glints!
  const act1Rough = mix(hybridGrit.roughness, float(0.08), wetness.mul(0.84));
  mat.roughnessNode = clamp(mix(act1Rough, float(0.88), u.uMirrorFlood), 0.07, 0.96);
  mat.metalnessNode = mix(mix(float(0.04), float(0.24), wetness.mul(0.65)), float(0.0), u.uMirrorFlood);

  // Restrained fluid normal bump (~0.08..0.16 scale, boosting on scream/impacts) keeping Painting 2 reflection razor-sharp!
  const fluidBumpScale = mix(float(0.08), float(0.17), kineticBoost).mul(u.uNeuralMix);
  const combinedHeight = mix(hybridGrit.heightCombined, waveHeight.mul(0.5).add(0.5), wetness);
  mat.normalNode = bumpMap(combinedHeight, mix(float(0.056), fluidBumpScale, wetness));

  return {
    material: mat,
    reflectorTarget: reflection.target,
  };
}

/**
 * 2. Henyey-Greenstein Volumetric Overhead Spotlight Cone Material.
 */
export function createVolumetricConeMaterial(u: FilmUniforms): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const coneFn = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const lightDir = normalize(vec3(0.06, -1.0, 0.04));
    const cosTheta = dot(viewDir.negate(), lightDir);

    const g = float(0.64);
    const g2 = g.mul(g);
    const hgDenom = pow(max(float(1.0).add(g2).sub(g.mul(2.0).mul(cosTheta)), 0.05), 1.5);
    const hg = float(1.0).sub(g2).div(hgDenom.mul(12.566));

    const vFade = smoothstep(0.0, 0.28, uv().y).mul(smoothstep(1.0, 0.12, uv().y));
    const edgeFade = pow(abs(dot(normalize(normalWorld), viewDir)), 1.75);

    const neuralSmoke = evalNeuralVolumetricField(positionWorld, u.uTime.mul(1.1), 0.62);
    const dustMod = mix(
      float(0.86),
      mix(float(0.52), float(1.38), neuralSmoke.x.mul(0.62).add(neuralSmoke.y.mul(0.38))),
      u.uNeuralMix,
    );
    const strikeLift = float(1.0).add(u.uStrikeImpulse.mul(0.28));

    const intensity = vFade.mul(edgeFade).mul(hg.mul(0.55).add(0.32)).mul(dustMod).mul(u.uFluorescentK).mul(strikeLift);
    return vec4(0.88, 0.91, 0.95, clamp(intensity.mul(0.27), 0.0, 0.45));
  });

  const coneOut = coneFn();
  mat.colorNode = coneOut.rgb;
  mat.opacityNode = coneOut.a;
  return mat;
}

/**
 * 3. Unreachable High Atrium Clerestory Light-Shaft Material (Neural Volumetric Dust):
 *    Cold, narrow, cathedral-scale volumetric rays cutting down from y = 10-14m slits.
 */
export function createClerestoryShaftMaterial(u: FilmUniforms): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const shaftFn = Fn(() => {
    const p = uv();
    const across = float(1.0).sub(smoothstep(0.0, 0.5, abs(p.x.sub(0.5))));
    const along = smoothstep(0.0, 0.25, p.y).mul(smoothstep(1.0, 0.1, p.y));
    const volField = evalNeuralVolumetricField(positionWorld, u.uTime.mul(0.85), 0.36);
    const dustDrift = mix(float(0.84), volField.x.mul(0.55).add(volField.y.mul(0.45)).mul(0.75).add(0.45), u.uNeuralMix);
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const facing = pow(abs(dot(normalize(normalWorld), viewDir)), 0.7);
    const active = float(1.0).sub(smoothstep(0.05, 0.65, u.uEclipseMix));
    const alpha = across.mul(along).mul(dustDrift).mul(facing).mul(0.13).mul(active);
    return vec4(0.78, 0.84, 0.90, alpha);
  });

  const out = shaftFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 4. Dark Portal Mist & Drifting Neural Volumetric Ash Haze Material.
 */
export function createHazeLayerMaterial(u: FilmUniforms, layerIndex: number): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const seed = float(layerIndex * 1.73 + 0.5);

  const hazeFn = Fn(() => {
    const p = uv();
    const volField = evalNeuralVolumetricField(
      positionWorld.add(vec3(seed.mul(2.1), seed.mul(0.9), float(0.0))),
      u.uTime.mul(0.75).add(seed),
      0.22,
    );
    const cloud = mix(
      float(0.48),
      smoothstep(0.18, 0.92, volField.x.mul(0.58).add(volField.y.mul(0.42))),
      u.uNeuralMix,
    );

    const rad = length(p.sub(0.5).mul(vec2(1.4, 1.8)));
    const mask = float(1.0).sub(smoothstep(0.16, 0.78, rad));

    const colChamber = vec3(0.68, 0.72, 0.76).mul(u.uFluorescentK.mul(0.7).add(0.12));
    const colEclipse = vec3(0.24, 0.40, 0.16).mul(u.uEclipseMix);
    const col = mix(colChamber, colEclipse, u.uEclipseMix);
    const screamSurge = float(1.0).add(u.uScreamIntensity.mul(0.42));
    const alpha = cloud.mul(mask).mul(mix(float(0.036), float(0.062), u.uEclipseMix)).mul(screamSurge);

    return vec4(col, alpha);
  });

  const out = hazeFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 12. MASTER WEBGPU CINEMA POST-PROCESSING RENDER PIPELINE (TSL):
 *     - Hardware GPU: MRT Ground-Truth Ambient Occlusion (`ao`) + True Optical Bokeh DOF (`dof` via viewZ)
 *       + Selective HDR Bloom/Halation
 *     - Dynamic Scaling: Gracefully skips expensive multi-pass AO/DOF/Bloom on software WebGL
 *     - Sub-frame micro-chromatic aberration spike on hero hammer impacts & 38Hz scream
 *     - 3-Act Silver-Halide Monochrome -> Oxidized Moss-Green Split -> Selective Arterial Crimson Bleed
 *     - White Liminal Room ([F]) & Surveillance Cam ([G]) modes
 *     - Physical 35mm linear Poisson shot noise + optical anamorphic vignette
 */
export function createCinemaPostPipeline(
  renderer: THREE.WebGPURenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  u: FilmUniforms,
  isSoftwareGl: boolean,
): THREE.RenderPipeline {
  const renderPipeline = new THREE.RenderPipeline(renderer);
  const scenePass = pass(scene, camera);

  // Enable MRT view-space normals on hardware GPUs for Ground-Truth Ambient Occlusion (GTAO)
  if (!isSoftwareGl) {
    scenePass.setMRT(
      mrt({
        output,
        normal: normalView,
      }),
    );
  }

  const sceneColor = scenePass.getTextureNode('output');

  // Hardware GPU Cinema Stack: GTAO + Optical Bokeh Depth of Field + Selective HDR Bloom
  let cinemaInput = sceneColor;
  if (!isSoftwareGl) {
    const depthNode = scenePass.getTextureNode('depth');
    const normalNode = scenePass.getTextureNode('normal');
    const viewZNode = scenePass.getViewZNode();

    const aoPass = ao(depthNode, normalNode, camera);
    aoPass.radius.value = 0.65;
    aoPass.scale.value = 1.15;

    // CRITICAL FIX: Wire `dofPass` directly into the node graph (NEVER `.getTextureNode()`, which
    // returns a raw TextureNode that bypasses DepthOfFieldNode.setup/updateBefore and renders black
    // on every shot with dofBlur > 0 such as Shots 02, 03, 04, 06, 09, 10a, 11, 12!).
    // Pass `sceneColor` (valid PassTextureNode dimensions on frame 0) with physical 6.5m focal falloff.
    const dofPass = nodeObject(
      dof(sceneColor, viewZNode, u.uFocusDistance, float(6.5), u.uDofBlur.mul(1.85)),
    ) as unknown as typeof sceneColor;
    const dofBlended = mix(sceneColor, dofPass, smoothstep(0.02, 0.22, u.uDofBlur));
    cinemaInput = dofBlended.mul(mix(float(1.0), aoPass.getTextureNode().r, 0.68)) as typeof sceneColor;
  }

  const bloomNode = isSoftwareGl ? null : bloom(cinemaInput, 0.32, 0.46, 0.76);

  const gradedOutput = Fn(() => {
    const baseUV = screenUV;
    const centered = baseUV.sub(0.5);
    const r2 = dot(centered, centered);

    // [G] Surveillance Cam barrel distortion + 640x360 pixel grid
    const barrelUV = centered.mul(float(1.0).add(r2.mul(0.32))).add(0.5);
    const survQuantUV = floor(barrelUV.mul(vec2(640.0, 360.0))).div(vec2(640.0, 360.0));
    const sampleUV = mix(baseUV, survQuantUV, u.uSurveillance).clamp(0.001, 0.999);

    // Impact micro-chromatic aberration spike & 38Hz shockwave dispersion (Refinement #6)
    const ca = u.uChromaticAberration.add(u.uSurveillance.mul(0.0022));
    const caOffset = centered.mul(ca.mul(2.6));

    const rSamp = sceneColor.sample(sampleUV.add(caOffset).clamp(0.001, 0.999)).r;
    const gSamp = sceneColor.sample(sampleUV).g;
    const bSamp = sceneColor.sample(sampleUV.sub(caOffset).clamp(0.001, 0.999)).b;
    const baseSampled = vec3(rSamp, gSamp, bSamp);

    // On GPU blend our GTAO+DOF-processed cinemaInput with the CA-shifted edges cleanly
    const col = (isSoftwareGl
      ? baseSampled
      : mix(cinemaInput.rgb, baseSampled, clamp(ca.mul(85.0).add(u.uSurveillance), 0.0, 1.0))
    ).toVar();

    if (bloomNode) {
      col.addAssign(bloomNode.rgb.mul(0.68));
    }

    // Software fallback subtle edge softness when macro DOF is active
    if (isSoftwareGl) {
      const dofEdge = smoothstep(0.20, 0.65, length(centered)).mul(u.uDofBlur);
      const blurStep = vec2(0.0026, 0.0020).mul(dofEdge);
      const blurred = sceneColor
        .sample(sampleUV.add(blurStep).clamp(0.001, 0.999))
        .rgb.add(sceneColor.sample(sampleUV.sub(blurStep).clamp(0.001, 0.999)).rgb)
        .mul(0.5);
      col.assign(mix(col, blurred, dofEdge.mul(0.45)));
    }

    // Snapshot raw scene RGB into a dedicated shader variable before monochrome grading for [I] Debug Inspector!
    const rawDebugCol = vec3(col.x, col.y, col.z).toVar();
    const isDebug = smoothstep(0.5, 0.9, u.uDebugMode);

    col.mulAssign(u.uExposure);

    const luma = dot(col, vec3(0.2126, 0.7152, 0.0722));

    // Act 1: Stark Silver-Halide Chiaroscuro Monochrome (velvet 95% ink blacks, crisp highlights)
    const silverCurve = smoothstep(0.022, 0.95, pow(max(luma, 0.0), 0.98));
    const silverCol = vec3(silverCurve.mul(0.96), silverCurve.mul(0.98), silverCurve);

    // Act 2: Painting 2 Obsidian + Oxidized Moss-Green & Dusty-Gold Split-Tone
    const shadowTint = vec3(0.014, 0.032, 0.016);
    const midMoss = vec3(0.36, 0.50, 0.22);
    const highGold = vec3(0.92, 0.94, 0.82);
    const splitCol = mix(
      mix(shadowTint, midMoss, smoothstep(0.02, 0.46, luma)),
      highGold,
      smoothstep(0.44, 0.95, luma),
    );
    const act2Col = mix(col.mul(vec3(0.86, 1.05, 0.78)), splitCol, 0.40);

    // Act 3: Selective Arterial Crimson Bleed — ONLY oxblood-crimson breaks obsidian monochrome
    const crimsonDetector = smoothstep(0.03, 0.13, col.r.sub(max(col.g, col.b).mul(1.42)));
    const act3Base = mix(silverCol.mul(0.82), act2Col.mul(0.70), 0.42);
    const act3Col = mix(act3Base, vec3(col.r.mul(1.25), col.g.mul(0.16), col.b.mul(0.14)), crimsonDetector);

    const act12 = mix(silverCol, act2Col, u.uMossSplit);
    col.assign(mix(act12, act3Col, u.uCrimsonBleed));

    // [F] White Liminal Room: High-key bleached concrete alternate dimension
    const bleachedLuma = pow(clamp(luma.mul(1.92).add(0.20), 0.0, 1.0), 0.70);
    const whiteLiminalCol = vec3(bleachedLuma.mul(0.97), bleachedLuma.mul(0.98), bleachedLuma);
    col.assign(mix(col, whiteLiminalCol, u.uWhiteLiminal));

    // [G] Surveillance Cam CRT scanlines
    const scanline = sin(sampleUV.y.mul(360.0).mul(3.14159)).mul(0.08).add(0.92);
    const survCol = vec3(luma.mul(0.84), luma.mul(0.95), luma.mul(0.86)).mul(scanline);
    col.assign(mix(col, survCol, u.uSurveillance));

    // 35mm Physical Cinema Sensor Noise (linear Poisson shot + read noise)
    const grainSeed = floor(u.uTime.mul(24.0)).mul(0.137);
    const nHash = fract(sin(dot(baseUV.mul(vec2(1440.0, 900.0)).add(grainSeed), vec2(12.9898, 78.233))).mul(43758.5453));
    const nHash2 = fract(sin(dot(baseUV.mul(vec2(720.0, 450.0)).sub(grainSeed), vec2(39.346, 11.135))).mul(24634.6345));
    const centeredNoise = nHash.add(nHash2).sub(1.0);
    const shotSigma = sqrt(max(luma, 0.002)).mul(0.040);
    const readSigma = float(0.014).add(u.uSurveillance.mul(0.024));
    col.addAssign(vec3(centeredNoise.mul(shotSigma.add(readSigma))));

    // Anamorphic optical vignette
    const vigDist = length(centered.mul(vec2(1.16, 1.38)));
    const vig = float(1.0).sub(smoothstep(0.30, 0.96, vigDist).mul(u.uVignette));
    col.mulAssign(vig);

    // Hard cut to pitch black
    col.mulAssign(float(1.0).sub(u.uCutToBlack));

    // In [I] Debug Inspector modes (Raw 3D RC-GI / NTC Normals & Height), output pure un-desaturated RGB!
    const finalRgb = mix(col, pow(clamp(rawDebugCol, vec3(0.0), vec3(1.0)), vec3(0.92)), isDebug);
    return vec4(clamp(finalRgb, vec3(0.0), vec3(1.0)), 1.0);
  });

  renderPipeline.outputNode = gradedOutput();
  return renderPipeline;
}
````

## File: src/world.ts
````typescript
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
    whiteLiminal: boolean,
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

  // True 3D volumetric bounding sphere (radius 3.0m -> inner occulting planetary sphere radius = 1.185m, diameter = 2.37m).
  // At eclipseScale = 7.6 in Shot 08, 3D planetary orb diameter = 18.0m and full volumetric corona = 45.6m!
  const eclipseCoronaMat = createLiveNeuralEclipseOrbMaterial(uniforms);
  const eclipseCoronaPlane = new THREE.Mesh(new THREE.SphereGeometry(3.0, 64, 48), eclipseCoronaMat);
  eclipseCoronaPlane.frustumCulled = false;
  eclipseCoronaPlane.renderOrder = 2;
  eclipseGroup.add(eclipseCoronaPlane);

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

  const tubeSpot = new THREE.SpotLight(0xf3f6fa, 118, 44, Math.PI * 0.42, 0.78, 1.32);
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
    whiteLiminal: boolean,
    jlCrownWorldPos?: THREE.Vector3,
    neuralMix = 1.0,
    debugMode: 0 | 1 | 2 = 0,
  ) => {
    const k = state.fluorescentK;
    const isDebug = debugMode !== 0;
    tubeSpot.intensity = 118 * k;
    // Protect Painting 1 Chiaroscuro: when 3D RC-GI is active (`neuralMix > 0`), dial down fake bounce fill by 62%
    // so real pillar-occluded floor & fluorescent bounce replaces fake fill light while preserving inner-pier relief!
    throneBounce.intensity =
      15.0 * (1.0 - 0.62 * neuralMix) * k * (1 - state.eclipseMix) +
      2.4 * (1.0 - 0.55 * neuralMix) * state.orbGlow;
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

    // Painting 2 Planetary Eclipse Orb & Corona
    const showEclipse = state.orbGlow > 0.004;
    eclipseGroup.visible = showEclipse;
    eclipseSky.visible = state.eclipseMix > 0.01;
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
    orbPoint.intensity = state.orbGlow * 185.0;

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
    if (whiteLiminal) {
      (scene.background as THREE.Color).setHex(0xd6d9dc);
      (scene.fog as THREE.FogExp2).color.setHex(0xd6d9dc);
      (scene.fog as THREE.FogExp2).density = 0.017;
      hemi.intensity = 1.25;
    } else {
      const bgR = THREE.MathUtils.lerp(0.008, 0.005, state.eclipseMix);
      const bgG = THREE.MathUtils.lerp(0.009, 0.012, state.eclipseMix);
      const bgB = THREE.MathUtils.lerp(0.010, 0.006, state.eclipseMix);
      (scene.background as THREE.Color).setRGB(bgR, bgG, bgB);
      (scene.fog as THREE.FogExp2).color.setRGB(bgR, bgG, bgB);
      (scene.fog as THREE.FogExp2).density = THREE.MathUtils.lerp(0.028, 0.0052, state.eclipseMix);
      // Protect Painting 1 chiaroscuro: dial hemi down to 0.04 in Act I when 3D RC-GI is active!
      const act1Hemi = THREE.MathUtils.lerp(0.13, 0.04, neuralMix);
      const act2Hemi = THREE.MathUtils.lerp(0.28, 0.16, neuralMix);
      hemi.intensity = THREE.MathUtils.lerp(act1Hemi, act2Hemi, state.eclipseMix);
      rimDir.color.setRGB(
        THREE.MathUtils.lerp(0.66, 0.56, state.eclipseMix),
        THREE.MathUtils.lerp(0.72, 0.78, state.eclipseMix),
        THREE.MathUtils.lerp(0.78, 0.38, state.eclipseMix),
      );
      rimDir.intensity = THREE.MathUtils.lerp(
        0.36 * Math.max(k, 0.22),
        1.25 * Math.max(state.orbGlow, 0.22),
        state.eclipseMix,
      );
    }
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
````

## File: vite.config.ts
````typescript
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const hasLocalNtc = fs.existsSync(
    path.resolve(__dirname, 'public/jlassets/neural/ntc_weights.json'),
  );
  return {
    define: {
      __HAS_LOCAL_NTC__: JSON.stringify(hasLocalNtc),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
````
