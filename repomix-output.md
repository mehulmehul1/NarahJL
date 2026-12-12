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
- Files matching these patterns are excluded: .aistudio/**, .playwright-cli/**, public/assets/**, repomix-output.md
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
public/
  jlassets/
    anims/
      .gitkeep
      crawl.fbx
      crawl.glb
      creepy_walk.fbx
      creepy_walk.glb
      death_collapse.fbx
      death_collapse.glb
      hammer_smash.fbx
      hammer_smash.glb
      seated_idle.fbx
      seated_idle.glb
      SOURCE.txt
      sprint.fbx
      sprint.glb
      stand_up.fbx
      stand_up.glb
    kana/
      chamber_off_matched.png
      light_meta.json
      light_overhead_lin.png
    models/
      .gitkeep
      cultist_gaunt.glb
      cultist_sprinter.glb
      cultist_weird.glb
      justice_lady.glb
    textures/
      .gitkeep
      05_wall_concrete_albedo.png
      05_wall_concrete_albedo.png.jpg
      05_wall_concrete_height.png
      05_wall_concrete_normal.png
      05_wall_concrete_roughness.png
      06_walkway_fissure_albedo.png
      06_walkway_fissure_height.png
      06_walkway_fissure_normal.png
      07_throne_stone_albedo.png
      07_throne_stone_height.png
      07_throne_stone_normal.png
      07_throne_stone_roughness.png
      08_floor_grit_albedo.png
      08_floor_grit_height.png
      08_floor_grit_normal.png
      08_floor_grit_roughness.png
      bg.png
      jlady_alpha.png
      spotlight_alpha.png
      wetfloor_alpha.png
    brutalist_pillar_4x3.glb
    brutalist_pillar_4x3.png
    chamber_base.png
    chamber_depth.png
    chamber_light_off.png
    chamber_normals.png
    chamber_wet_mask.png
    character_charcoal_sheet.png
    concept_chamber.png
    cult_hammer_4x3.glb
    cult_hammer_4x3.png
    cult_pauldron_4x3.glb
    cult_pauldron_4x3.png
    cultist_mask_4x3.glb
    cultist_mask_4x3.png
    eclipse_orb_rgba.png
    eclipse_sky_360.png
    image (6).png
    throne_monolith_4x3.glb
    throne_monolith_4x3.png
src/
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
```

# Files

## File: public/jlassets/anims/.gitkeep
```
# Drop Mixamo FBX clips here. See ../../README.md "Animations" table for exact filenames.
# seated_idle.fbx, stand_up.fbx, death_collapse.fbx, crawl.fbx, creepy_walk.fbx, sprint.fbx, hammer_smash.fbx
```

## File: public/jlassets/anims/SOURCE.txt
```
Real Mixamo FBX clips (preferred by the loader):
  Source: Hugging Face dataset tanish434/Mixamo-Animations-Characters
          (mirror of Adobe Mixamo library, 65-joint mixamorig skeleton)
  Terms:  Adobe Mixamo content is free for personal/commercial projects under
          Adobe's terms; do not redistribute standalone.
  seated_idle.fbx   <- animation/Sitting_Idle.fbx
  stand_up.fbx      <- animation/Sit_To_Stand.fbx
  death_collapse.fbx<- animation/Dying.fbx
  crawl.fbx         <- animation/Zombie_Crawl.fbx
  creepy_walk.fbx   <- animation/Zombie_Walk.fbx
  sprint.fbx        <- animation/Zombie_Run.fbx
  hammer_smash.fbx  <- animation/Standing_Melee_Attack_Downward.fbx

Generated fallback clips (same basenames, .glb):
  Authored by scripts/gen_anim_clips.py (FK on ANNY skeleton, Disney 12
  principles applied: anticipation, squash & stretch, follow-through lag,
  arcs, snap timing + hold, exaggeration/overshoot, smootherstep easing).
  Used automatically for any .fbx that is missing.
```

## File: public/jlassets/kana/light_meta.json
```json
{
  "light_overhead_max_linear": 0.7896830306777954,
  "alignment_shift_px": {
    "dx": 0.019999999552965164,
    "dy": -0.019999999552965164
  },
  "nb3_gain_rgb": [
    0.9138725996017456,
    0.9142026901245117,
    0.9142341613769531
  ],
  "reinhard_K": 0.97,
  "camera_focal_mm": 35.0,
  "camera_height_m": 1.45,
  "depth_near_m": 1.0,
  "depth_far_m": 32.0
}
```

## File: public/jlassets/models/.gitkeep
```

```

## File: public/jlassets/textures/.gitkeep
```

```

## File: src/App.tsx
```typescript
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
  letterbox: true,
  muted: false,
  exporting: false,
  exportProgress: 0,
  assetSummary: '',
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
```

## File: src/assets.ts
```typescript
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { normalizeMixamoBoneName } from './timeline';
import { bakeBindPoseRestAttributes } from './retarget';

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
  eclipse: {
    orbRgba: THREE.Texture;
    sky360: THREE.Texture;
  };
  charcoal: SlicedPbrSet;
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

function configureTexture(
  tex: THREE.Texture,
  isColor: boolean,
  repeat = false,
  anisotropy = 4,
): THREE.Texture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = anisotropy;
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

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    img.src = url;
  });
}

function loadTextureUrl(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(url, resolve, undefined, reject);
  });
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

/**
 * Slice a 2x2 single-pass PBR sheet (`character_charcoal_sheet.png`) on an offscreen Canvas:
 * Top-Left = Albedo (sRGB), Top-Right = Normal (Linear),
 * Bottom-Left = Height (Linear), Bottom-Right = Roughness (Linear).
 */
function sliceCharcoalSheet(img: HTMLImageElement, anisotropy: number): SlicedPbrSet {
  const halfW = Math.max(256, Math.min(1024, Math.floor(img.width / 2)));
  const halfH = Math.max(256, Math.min(1024, Math.floor(img.height / 2)));

  const extractQuadrant = (qx: number, qy: number, isColor: boolean): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = halfW;
    canvas.height = halfH;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(
      img,
      qx * (img.width / 2),
      qy * (img.height / 2),
      img.width / 2,
      img.height / 2,
      0,
      0,
      halfW,
      halfH,
    );
    const tex = new THREE.CanvasTexture(canvas);
    return configureTexture(tex, isColor, true, anisotropy) as THREE.CanvasTexture;
  };

  return {
    albedo: extractQuadrant(0, 0, true),
    normal: extractQuadrant(1, 0, false),
    height: extractQuadrant(0, 1, false),
    roughness: extractQuadrant(1, 1, false),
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
 * Load the entire JLassets manifest:
 * - All 4 ANNY skinned GLB characters (including `justice_lady.glb`) with pre-baked bind-pose
 *   `restPosition` & `restNormal` attributes for zero-swim local triplanar shading
 * - All 7 genuine Adobe Mixamo `.fbx` mocap clips (with automatic `.glb` fallback)
 * - Full 4-map concrete, stone, fissure, floor grit, and sliced 2x2 charcoal PBR texture sets
 * - Painting 2 eclipse orb & 360 sky textures (zero flat back-wall backdrop poster!)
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

  let loadedCount = 0;
  let fallbackCount = 0;
  let fbxLoaded = 0;
  let primarySource = ASSET_BASES[0] as string;
  const totalTasks = 36;
  let completedTasks = 0;

  const bump = (label: string) => {
    completedTasks++;
    onProgress?.(Math.min(1, completedTasks / totalTasks), label);
  };

  const loadTex = async (
    relPath: string,
    isColor: boolean,
    repeat: boolean,
    fallback: [number, number, number, number],
  ): Promise<THREE.Texture> => {
    const res = await fetchWithFallback(relPath, loadTextureUrl);
    bump(relPath);
    if (res) {
      loadedCount++;
      primarySource = res.base;
      return configureTexture(res.data, isColor, repeat, anisotropy);
    }
    fallbackCount++;
    return makeFallbackTexture(
      fallback[0],
      fallback[1],
      fallback[2],
      fallback[3],
      isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace,
    );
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
    // Primary: real Adobe Mixamo motion-captured `.fbx` (retargeted mathematically to ANNY!)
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

    // Fallback: ANNY `.glb` clip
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
  ]);

  const [
    kanaMetaRes,
    orbRgba,
    sky360,
    charcoalImgRes,
    wallAlbedo,
    wallNormal,
    wallHeight,
    wallRoughness,
    fissureAlbedo,
    fissureNormal,
    fissureHeight,
    throneAlbedo,
    throneNormal,
    throneHeight,
    throneRoughness,
    floorAlbedo,
    floorNormal,
    floorHeight,
    floorRoughness,
  ] = await Promise.all([
    fetchWithFallback('kana/light_meta.json', async (url) => {
      const r = await fetch(url);
      if (!r.ok) throw new Error(String(r.status));
      return (await r.json()) as KanaLightMeta;
    }),
    loadTex('eclipse_orb_rgba.png', true, false, [30, 50, 25, 255]),
    loadTex('eclipse_sky_360.png', true, false, [6, 10, 6, 255]),
    fetchWithFallback('character_charcoal_sheet.png', loadImage),
    loadTex('textures/05_wall_concrete_albedo.png', true, true, [75, 75, 75, 255]),
    loadTex('textures/05_wall_concrete_normal.png', false, true, [128, 128, 255, 255]),
    loadTex('textures/05_wall_concrete_height.png', false, true, [128, 128, 128, 255]),
    loadTex('textures/05_wall_concrete_roughness.png', false, true, [210, 210, 210, 255]),
    loadTex('textures/06_walkway_fissure_albedo.png', true, true, [95, 95, 95, 255]),
    loadTex('textures/06_walkway_fissure_normal.png', false, true, [128, 128, 255, 255]),
    loadTex('textures/06_walkway_fissure_height.png', false, true, [180, 180, 180, 255]),
    loadTex('textures/07_throne_stone_albedo.png', true, true, [80, 80, 80, 255]),
    loadTex('textures/07_throne_stone_normal.png', false, true, [128, 128, 255, 255]),
    loadTex('textures/07_throne_stone_height.png', false, true, [128, 128, 128, 255]),
    loadTex('textures/07_throne_stone_roughness.png', false, true, [200, 200, 200, 255]),
    loadTex('textures/08_floor_grit_albedo.png', true, true, [62, 62, 62, 255]),
    loadTex('textures/08_floor_grit_normal.png', false, true, [128, 128, 255, 255]),
    loadTex('textures/08_floor_grit_height.png', false, true, [128, 128, 128, 255]),
    loadTex('textures/08_floor_grit_roughness.png', false, true, [185, 185, 185, 255]),
  ]);

  let charcoal: SlicedPbrSet;
  if (charcoalImgRes) {
    loadedCount++;
    charcoal = sliceCharcoalSheet(charcoalImgRes.data, anisotropy);
  } else {
    fallbackCount++;
    charcoal = {
      albedo: makeFallbackTexture(32, 32, 32, 255, THREE.SRGBColorSpace),
      normal: makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace),
      height: makeFallbackTexture(128, 128, 128, 255, THREE.NoColorSpace),
      roughness: makeFallbackTexture(215, 215, 215, 255, THREE.NoColorSpace),
    };
  }

  const meta = kanaMetaRes ? kanaMetaRes.data : DEFAULT_KANA_META;
  if (kanaMetaRes) loadedCount++;

  sky360.wrapS = THREE.RepeatWrapping;
  sky360.wrapT = THREE.ClampToEdgeWrapping;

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
    eclipse: { orbRgba, sky360 },
    charcoal,
    pbr: {
      wallConcrete: {
        albedo: wallAlbedo,
        normal: wallNormal,
        height: wallHeight,
        roughness: wallRoughness,
      },
      walkwayFissure: {
        albedo: fissureAlbedo,
        normal: fissureNormal,
        height: fissureHeight,
      },
      throneStone: {
        albedo: throneAlbedo,
        normal: throneNormal,
        height: throneHeight,
        roughness: throneRoughness,
      },
      floorGrit: {
        albedo: floorAlbedo,
        normal: floorNormal,
        height: floorHeight,
        roughness: floorRoughness,
      },
    },
    summary: {
      loaded: loadedCount,
      fallbacks: fallbackCount,
      fbxLoaded,
      source: primarySource,
    },
  };

  console.info(
    `[ASSET MANIFEST] source=${primarySource} | loaded=${loadedCount} | fbxMocap=${fbxLoaded}/7 | fallbacks=${fallbackCount} | ` +
      `props=[throne:${!!throne},pillar:${!!pillar},mask:${!!mask},hammer:${!!hammer},pauldron:${!!pauldron}] | ` +
      `chars=[jl:${!!justiceLady},gaunt:${!!cultistGaunt},sprint:${!!cultistSprinter},weird:${!!cultistWeird}]`,
  );

  onProgress?.(1, 'Ready');
  return manifest;
}
```

## File: src/audio.ts
```typescript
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
```

## File: src/characters.ts
```typescript
import * as THREE from 'three/webgpu';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import type { AssetManifest, FilmAnimKey, LoadedAnimSource } from './assets';
import {
  type FilmUniforms,
  createSkinnedTriplanarCharcoalMaterial,
  createSkinnedSaariMaterial,
} from './shaders';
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

/** Splintered broken wooden stick fused to the Weird One's right hand. */
function buildBrokenWoodenStick(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x3a2d22,
    roughness: 0.92,
    metalness: 0.04,
  });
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
  isSoftwareGl: boolean,
): FilmCharacters {
  const nailGeo = createForgedNailGeometry();

  // Zero-swim bind-pose local triplanar materials (Refinement #1)
  const jlSkinMat = createSkinnedTriplanarCharcoalMaterial(assets, uniforms, {
    tintHex: 0x262629,
    tileScale: 2.9,
    rimStrength: 0.36,
    sheenRoughness: 0.80,
  });
  const jlSaariMat = createSkinnedSaariMaterial(assets, uniforms);
  const cultCharcoalMat = createSkinnedTriplanarCharcoalMaterial(assets, uniforms, {
    tintHex: 0x222326,
    tileScale: 2.6,
    rimStrength: 0.32,
    sheenRoughness: 0.86,
  });
  const silhouetteMat = createSkinnedTriplanarCharcoalMaterial(assets, uniforms, {
    tintHex: 0x0c0d0f,
    tileScale: 2.4,
    rimStrength: 0.22,
    sheenRoughness: 0.94,
  });

  const forgedIronMat = new THREE.MeshStandardMaterial({
    color: 0x4a423d,
    roughness: 0.38,
    metalness: 0.88,
  });

  const pattiMat = new THREE.MeshStandardMaterial({
    color: 0x070709,
    roughness: 0.92,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const tearMat = new THREE.MeshStandardMaterial({
    color: 0xe6f0f8,
    roughness: 0.03,
    metalness: 0.22,
    transparent: true,
    opacity: 0.92,
  });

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

  const attachCultistGear = (actor: RiggedActor, brokenHammer: boolean) => {
    const headBone = actor.bones['Head'];
    if (headBone) {
      if (assets.props.mask) {
        const m = assets.props.mask.clone(true);
        m.scale.setScalar(0.25);
        m.position.set(0, -0.04, 0.045);
        headBone.add(m);
      } else {
        const m = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 8), cultCharcoalMat);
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
        const stick = buildBrokenWoodenStick();
        stick.rotation.set(Math.PI * 0.45, 0, 0);
        stick.position.set(0, 0.07, -0.06);
        rHand.add(stick);
      } else if (assets.props.hammer) {
        const h = assets.props.hammer.clone(true);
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

  return {
    justiceLady,
    cultists,
    portalSilhouettes,
    getJusticeLadyCrownWorldPos,
    update,
  };
}
```

## File: src/filmApp.ts
```typescript
import * as THREE from 'three/webgpu';
import { loadAllAssets, type AssetManifest } from './assets';
import { createFilmUniforms, createCinemaPostPipeline } from './shaders';
import { createFilmWorld, type FilmWorld } from './world';
import { createFilmCharacters } from './characters';
import { createFilmSequencer, type FilmSequencer } from './sequencer';
import { SpatialFilmAudio } from './audio';
import { FILM_DURATION, type FilmFrameState } from './timeline';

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
  letterbox: boolean;
  muted: boolean;
  exporting: boolean;
  exportProgress: number;
  assetSummary: string;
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
    letterbox: true,
    muted: false,
    exporting: false,
    exportProgress: 0,
    assetSummary: '',
    disposed: false,
  };

  const emitHud = (frame?: FilmFrameState) => {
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
      letterbox: state.letterbox,
      muted: state.muted,
      exporting: state.exporting,
      exportProgress: state.exportProgress,
      assetSummary: state.assetSummary,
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

  state.assetSummary = `${assets.summary.loaded} assets (${assets.summary.source})`;

  // Build shaders, world, characters, sequencer, post-processing pipeline, and 3D spatial audio
  const uniforms = createFilmUniforms();
  const world: FilmWorld = createFilmWorld(scene, renderer, assets, uniforms, isSoftwareGl);
  const characters = createFilmCharacters(scene, assets, uniforms, isSoftwareGl);
  const sequencer: FilmSequencer = createFilmSequencer(uniforms, world, characters);
  const renderPipeline = createCinemaPostPipeline(renderer, scene, camera, uniforms, isSoftwareGl);
  const audio = new SpatialFilmAudio();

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

      const frame = sequencer.evaluateFilmAt(
        state.time,
        camera,
        {
          whiteLiminal: state.whiteLiminal,
          surveillance: state.surveillance,
          stepInside: state.stepInside,
        },
        returnBlend,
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
        const frame = sequencer.evaluateFilmAt(sampleT, camera, {
          whiteLiminal: state.whiteLiminal,
          surveillance: state.surveillance,
          stepInside: false,
        });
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
    toggleLetterbox: () => {},
    toggleMute: () => {},
    startVideoExport: async () => {},
    dispose: () => {},
  };
}
```

## File: src/index.css
```css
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
```

## File: src/main.tsx
```typescript
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
```

## File: src/retarget.test.ts
```typescript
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
```

## File: src/retarget.ts
```typescript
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
```

## File: src/sequencer.ts
```typescript
import * as THREE from 'three/webgpu';
import { evaluateTimeline, type FilmFrameState } from './timeline';
import type { FilmUniforms } from './shaders';
import type { FilmWorld } from './world';
import type { FilmCharacters } from './characters';

export interface SequencerVisualFlags {
  whiteLiminal: boolean;
  surveillance: boolean;
  stepInside: boolean;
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
  ) => FilmFrameState;
}

/**
 * Master deterministic sequencer connecting `timeline.ts` -> `shaders.ts`, `characters.ts`,
 * `world.ts`, and optical camera choreography (including dynamic Bokeh `uFocusDistance`
 * and live crown coordinates for oxidized iron-rust spark bursts).
 */
export function createFilmSequencer(
  uniforms: FilmUniforms,
  world: FilmWorld,
  characters: FilmCharacters,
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
  ): FilmFrameState => {
    const frame = evaluateTimeline(t);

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

    // 3. Update Characters FIRST so World spawns impact rust/sparks at exact live JL crown coordinates!
    characters.update(
      frame.justiceLady,
      frame.cultists,
      frame.world.portalSilhouettesProgress,
      frame.t,
    );
    characters.getJusticeLadyCrownWorldPos(_crownWorldPos);
    world.update(frame.world, frame.t, camera, flags.whiteLiminal, _crownWorldPos);

    return frame;
  };

  return { evaluateFilmAt };
}
```

## File: src/shaders.ts
```typescript
import * as THREE from 'three/webgpu';
import {
  Fn,
  uniform,
  texture,
  uv,
  attribute,
  vertexColor,
  positionLocal,
  positionWorld,
  normalLocal,
  normalWorld,
  normalView,
  cameraPosition,
  screenUV,
  float,
  vec2,
  vec3,
  vec4,
  color,
  mix,
  smoothstep,
  clamp,
  abs,
  sin,
  cos,
  atan,
  pow,
  sqrt,
  length,
  dot,
  normalize,
  max,
  fract,
  floor,
  step,
  exp,
  normalMap,
  bumpMap,
  pass,
  mrt,
  output,
  reflector,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import type { AssetManifest, SlicedPbrSet } from './assets';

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
  };
}

/**
 * Helper: Sample a texture via 3-axis Triplanar Projection using any position & normal node
 * (zero UV attribute required, zero UV seams!).
 */
type Vec3Node = typeof positionWorld;

function sampleTriplanarRGB(tex: THREE.Texture, pos: Vec3Node, norm: Vec3Node, scale: number) {
  const nAbs = abs(norm);
  const wRaw = pow(max(nAbs, vec3(0.001)), vec3(4.0));
  const w = wRaw.div(wRaw.x.add(wRaw.y).add(wRaw.z));
  const sx = texture(tex, pos.zy.mul(scale)).rgb;
  const sy = texture(tex, pos.xz.mul(scale)).rgb;
  const sz = texture(tex, pos.xy.mul(scale)).rgb;
  return sx.mul(w.x).add(sy.mul(w.y)).add(sz.mul(w.z));
}

function sampleTriplanarR(tex: THREE.Texture, pos: Vec3Node, norm: Vec3Node, scale: number) {
  const nAbs = abs(norm);
  const wRaw = pow(max(nAbs, vec3(0.001)), vec3(4.0));
  const w = wRaw.div(wRaw.x.add(wRaw.y).add(wRaw.z));
  const sx = texture(tex, pos.zy.mul(scale)).r;
  const sy = texture(tex, pos.xz.mul(scale)).r;
  const sz = texture(tex, pos.xy.mul(scale)).r;
  return sx.mul(w.x).add(sy.mul(w.y)).add(sz.mul(w.z));
}

/**
 * 1. STATIC ARCHITECTURE WORLD-SPACE TRIPLANAR MULTI-MAP PBR (Refinement #1 & #2):
 *    Projects full 4-map concrete/stone Albedo + Roughness + Height micro-bump seamlessly
 *    across UV-less 30k-vertex sculpted pillars, dais steps, low 5.8m bunker soffits,
 *    and the 15.5m recessed central atrium — multiplied by sculpted vertex-color cavity grime
 *    and damp rising-moisture darkening near y = 0.
 */
export function createWorldTriplanarPbrMaterial(
  pbr: SlicedPbrSet,
  u: FilmUniforms,
  options: {
    tileScale?: number;
    tintHex?: number;
    useVertexColor?: boolean;
    bumpScale?: number;
    moistureHeight?: number;
    dissolveWithEclipse?: boolean;
  } = {},
): THREE.MeshStandardNodeMaterial {
  const tileScale = options.tileScale ?? 0.36;
  const tintHex = options.tintHex ?? 0x9c9fa4;
  const useVC = options.useVertexColor ?? false;
  const bumpScale = options.bumpScale ?? 0.045;
  const moistureH = options.moistureHeight ?? 1.45;
  const dissolve = options.dissolveWithEclipse ?? false;

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.9,
    metalness: 0.04,
    transparent: dissolve,
  });

  const wp = positionWorld;
  const wn = normalize(normalWorld);

  const albTri = sampleTriplanarRGB(pbr.albedo, wp, wn, tileScale);
  const roughTri = sampleTriplanarR(pbr.roughness, wp, wn, tileScale);
  const heightTri = sampleTriplanarR(pbr.height, wp, wn, tileScale);

  const surfaceColor = Fn(() => {
    // Rising damp concrete darkening near the wet mirror floor
    const dampBand = float(1.0).sub(smoothstep(0.0, moistureH, wp.y));
    const macroGrime = sin(wp.x.mul(0.55).add(wp.z.mul(0.42))).mul(cos(wp.y.mul(0.75))).mul(0.14).add(0.88);
    // Micro-cavity AO from height map
    const microAO = mix(float(0.52), float(1.05), smoothstep(0.12, 0.88, heightTri));

    const col = albTri.mul(color(tintHex)).mul(macroGrime).mul(microAO).toVar();

    // Preserve sculpted cavity vertex colors on brutalist_pillar_4x3.glb
    if (useVC) {
      const vc = vertexColor().rgb;
      col.mulAssign(mix(vec3(0.45), vc.mul(1.25), 0.72));
    }

    // Damp lower concrete turns deep wet charcoal-slate
    col.mulAssign(mix(float(1.0), float(0.46), dampBand));

    // Faint cold rim from central atrium light-well on top-facing crevices
    const topCatch = smoothstep(0.35, 0.92, wn.y).mul(0.08).mul(u.uFluorescentK);
    col.addAssign(vec3(topCatch));

    return col;
  });

  const dampRough = float(1.0).sub(smoothstep(0.0, moistureH, wp.y));
  mat.colorNode = surfaceColor();
  mat.roughnessNode = clamp(mix(roughTri.mul(0.55).add(0.42), float(0.16), dampRough.mul(0.78)), 0.14, 0.97);
  mat.normalNode = bumpMap(heightTri, float(bumpScale));

  if (dissolve) {
    // Shot 07: Physically dissolve brutalist piers & walls smoothly into ink fog as eclipse awakens
    const dissolveNoise = fract(sin(dot(floor(wp.xz.mul(6.0)), vec2(12.9898, 78.233))).mul(43758.5453));
    const fadeEdge = smoothstep(0.12, 0.86, u.uEclipseMix.add(dissolveNoise.mul(0.14)));
    mat.opacityNode = float(1.0).sub(fadeEdge);
  }

  return mat;
}

/**
 * 2. ZERO-SWIM BIND-POSE LOCAL TRIPLANAR CHARACTER MATERIAL (Refinement #1 & #7):
 *    Reads pre-baked `restPosition` & `restNormal` attributes captured BEFORE skinning so the
 *    sliced 2x2 `character_charcoal_sheet.png` soot/charcoal PBR grain stays 100% locked
 *    to moving ANNY bodies (`justice_lady.glb`, `cultist_*.glb`) with ZERO texture swimming
 *    and ZERO missing-UV console warnings!
 */
export function createSkinnedTriplanarCharcoalMaterial(
  assets: AssetManifest,
  u: FilmUniforms,
  options: {
    tintHex?: number;
    tileScale?: number;
    rimStrength?: number;
    sheenRoughness?: number;
  } = {},
): THREE.MeshStandardNodeMaterial {
  const tintHex = options.tintHex ?? 0x262628;
  const tileScale = options.tileScale ?? 2.8;
  const rimStrength = options.rimStrength ?? 0.34;

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: options.sheenRoughness ?? 0.84,
    metalness: 0.08,
  });

  const restPos = attribute('restPosition', 'vec3');
  const restNorm = normalize(attribute('restNormal', 'vec3'));

  const alb = sampleTriplanarRGB(assets.charcoal.albedo, restPos, restNorm, tileScale);
  const rough = sampleTriplanarR(assets.charcoal.roughness, restPos, restNorm, tileScale);
  const height = sampleTriplanarR(assets.charcoal.height, restPos, restNorm, tileScale);

  const charColor = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const fresnel = pow(float(1.0).sub(clamp(abs(dot(N, viewDir)), 0.0, 1.0)), 3.5);

    // Stark top-lit chiaroscuro mask so close-up faces stay half-drowned in velvet shadow (Refinement #7)
    const topRimMask = smoothstep(-0.25, 0.72, N.y).mul(0.65).add(0.35);

    const rimChamber = vec3(0.56, 0.60, 0.66).mul(u.uFluorescentK.mul(0.75).add(0.08));
    const rimEclipse = vec3(0.46, 0.68, 0.28).mul(u.uOrbGlow.mul(0.9).add(0.22));
    const rimCol = mix(rimChamber, rimEclipse, u.uEclipseMix);

    // Subtle bind-pose-locked micro-soot stipple (never swims!)
    const microCavity = mix(float(0.62), float(1.08), smoothstep(0.15, 0.85, height));
    const baseSoot = alb.mul(color(tintHex)).mul(microCavity);

    return baseSoot.add(rimCol.mul(fresnel).mul(topRimMask).mul(rimStrength));
  });

  mat.colorNode = charColor();
  mat.roughnessNode = clamp(rough.mul(0.55).add(0.38), 0.34, 0.96);
  mat.normalNode = bumpMap(height, float(0.022));
  return mat;
}

/**
 * 3. ZERO-CLIPPING CLONED-WEIGHT SKINNED SAARI FABRIC MATERIAL (Refinement #3):
 *    Applied to ANNY's cloned torso/hip/leg skinned shell (`+1.8cm` normal offset, shared JOINTS_0/WEIGHTS_0).
 *    Uses bind-pose `restPosition` / `restNormal` for diagonal *pallu* drape pleat folds & handloom micro-weave!
 */
export function createSkinnedSaariMaterial(
  assets: AssetManifest,
  u: FilmUniforms,
): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.9,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const restPos = attribute('restPosition', 'vec3');
  const restNorm = normalize(attribute('restNormal', 'vec3'));

  // Subtle diagonal pallu drape fold & lower skirt pleating evaluated in bind-pose space (zero swimming!)
  const diagCoord = restPos.x.mul(16.0).add(restPos.y.mul(13.0)).add(restPos.z.mul(5.0));
  const pleatCoord = atan(restPos.x, restPos.z).mul(14.0);
  const isSkirt = float(1.0).sub(smoothstep(0.75, 1.02, restPos.y));
  const foldWave = mix(sin(diagCoord).mul(0.5).add(0.5), sin(pleatCoord).mul(0.5).add(0.5), isSkirt);

  const weave = sampleTriplanarR(assets.charcoal.height, restPos, restNorm, 7.5);
  const fineWeave = sin(restPos.x.mul(190.0)).mul(sin(restPos.y.mul(190.0))).mul(0.05).add(0.95);

  const saariColor = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const grazing = pow(float(1.0).sub(clamp(abs(dot(N, viewDir)), 0.0, 1.0)), 2.8);

    // Subtle woven zari border accent diagonally across chest pallu & lower hem
    const palluEdge = exp(abs(restPos.x.mul(1.8).sub(restPos.y.sub(1.12)).mul(5.5)).mul(-3.2));
    const hemBorder = exp(abs(restPos.y.sub(0.12)).mul(-14.0));
    const borderMask = clamp(palluEdge.mul(0.75).add(hemBorder), 0.0, 1.0);

    const foldShade = mix(float(0.62), float(1.12), foldWave);
    const baseCloth = vec3(0.014, 0.015, 0.017).mul(foldShade).mul(fineWeave);
    const borderTint = vec3(0.038, 0.040, 0.044);

    const rimChamber = vec3(0.36, 0.39, 0.44).mul(u.uFluorescentK.mul(0.65).add(0.08));
    const rimEclipse = vec3(0.32, 0.48, 0.20).mul(u.uOrbGlow.mul(0.75).add(0.18));
    const sheen = mix(rimChamber, rimEclipse, u.uEclipseMix).mul(grazing).mul(0.24);

    return mix(baseCloth, borderTint, borderMask.mul(0.55)).add(sheen);
  });

  mat.colorNode = saariColor();
  mat.roughnessNode = clamp(mix(float(0.92), float(0.64), weave.mul(0.5)), 0.55, 0.96);
  mat.normalNode = bumpMap(foldWave.mul(0.65).add(weave.mul(0.35)), float(0.018));
  return mat;
}

/**
 * 4. LIVE TSL PLANAR REFLECTOR INFINITE MIRROR-WATER & GRITTY CONCRETE FLOOR (Refinement #5):
 *    - Shots 01-06: Damp gritty concrete (`08_floor_grit_*`) + organic mirror puddles flanking the fissure
 *    - Shot 07: Wet puddles flood radially outward from the central fissure (`x = 0`) into Painting 2's sea!
 *    - Shots 08-12: Infinite dark mirror-water broken by Painting 2's long horizontal matte-dark
 *      brush-streaks, razor-thin luminous white horizon seam, 38Hz shockwave ripples, and
 *      expanding velvety oxblood-crimson blood pool beneath Justice Lady's fallen head.
 */
export function createMirrorFloorMaterial(
  assets: AssetManifest,
  u: FilmUniforms,
  isSoftwareGl: boolean,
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

  const tiledUV = positionWorld.xz.mul(0.19);
  const floorTex = texture(assets.pbr.floorGrit.albedo, tiledUV).rgb;
  const floorRough = texture(assets.pbr.floorGrit.roughness, tiledUV).r;

  const floorSurface = Fn(() => {
    const wp = positionWorld;

    // Organic wet puddles flanking the central fissure in Act I (matching Painting 1)
    const p1 = exp(length(wp.xz.sub(vec2(-2.9, 1.5))).mul(-0.44));
    const p2 = exp(length(wp.xz.sub(vec2(3.1, -0.6))).mul(-0.46));
    const p3 = exp(length(wp.xz.sub(vec2(-3.8, -4.4))).mul(-0.36));
    const p4 = exp(length(wp.xz.sub(vec2(2.6, 3.6))).mul(-0.38));
    const p5 = exp(length(wp.xz.sub(vec2(-2.2, -9.5))).mul(-0.34));
    const organicNoise = sin(wp.x.mul(1.7).add(sin(wp.z.mul(1.3)))).mul(0.5).add(0.5);
    const localPuddle = clamp(
      p1.add(p2).add(p3).add(p4).add(p5).mul(organicNoise.mul(0.55).add(0.55)),
      0.0,
      1.0,
    );

    // Shot 07 Radial Flood Wave expanding outward from the central fissure (Refinement #5)
    const radialDist = length(vec2(wp.x.mul(1.35), wp.z.add(2.0).mul(0.45)));
    const floodFrontRadius = u.uMirrorFlood.mul(58.0);
    const radialFloodMask = float(1.0).sub(
      smoothstep(max(floodFrontRadius.sub(4.5), 0.0), floodFrontRadius.add(0.5), radialDist),
    ).mul(smoothstep(0.01, 0.12, u.uMirrorFlood));

    const wetness = clamp(max(localPuddle, max(radialFloodMask, smoothstep(0.72, 0.98, u.uMirrorFlood))), 0.0, 1.0);

    // Expanding concentric 38Hz shockwave ripples (Shot 09) & ceiling water-drop rings (Act I)
    const distFromJL = length(wp.xz.sub(u.uBloodCenter.xz));
    const screamWave = sin(distFromJL.mul(4.8).sub(u.uTime.mul(11.5)))
      .mul(exp(distFromJL.mul(-0.085)))
      .mul(u.uScreamIntensity);

    const dropDist = length(wp.xz.sub(vec2(-2.9, 1.5)));
    const dropRing = sin(dropDist.mul(14.5).sub(u.uDropPhase.mul(18.0)))
      .mul(exp(abs(dropDist.sub(u.uDropPhase.mul(2.5))).mul(-4.5)))
      .mul(float(1.0).sub(u.uDropPhase))
      .mul(float(1.0).sub(u.uEclipseMix));

    // Painting 2: Organic irregular horizontal matte-dark painterly water brush-streaks!
    const hWarp1 = sin(wp.x.mul(0.08).add(cos(wp.z.mul(0.19)).mul(1.8))).mul(2.1);
    const hWarp2 = cos(wp.x.mul(0.21).sub(wp.z.mul(0.13))).mul(1.3);
    const broadStreak = sin(wp.z.mul(0.42).add(hWarp1)).mul(0.5).add(0.5);
    const medStreak = cos(wp.z.mul(1.18).add(hWarp2).add(u.uTime.mul(0.10))).mul(0.5).add(0.5);
    const patchBreak = sin(wp.x.mul(0.14).add(wp.z.mul(0.07))).mul(0.5).add(0.5);
    const darkBrushMask = smoothstep(
      0.18,
      0.86,
      broadStreak.mul(0.48).add(medStreak.mul(0.34)).add(patchBreak.mul(0.18)),
    );
    const waterStreaks = mix(float(0.18), float(1.18), darkBrushMask);

    const reflRGB = reflection.rgb;

    const V = normalize(cameraPosition.sub(wp));
    const NdotV = clamp(abs(V.y), 0.0, 1.0);
    const fresnel = pow(float(1.0).sub(NdotV), 3.2);

    // Painting 2 razor-thin luminous pale-white/moss horizon seam right where water meets sky
    const distHorizon = length(wp.xz);
    const horizonSeam = smoothstep(38.0, 108.0, distHorizon)
      .mul(pow(float(1.0).sub(NdotV), 7.5))
      .mul(u.uEclipseMix);

    // Damp gritty concrete base (velvet dark in Act I shadows)
    const dryConcrete = floorTex.mul(vec3(0.36, 0.365, 0.38));
    const wetConcrete = dryConcrete.mul(0.26);
    const baseCol = mix(dryConcrete, wetConcrete, wetness);

    // Mirror water surface with horizontal dark brush-streaks + crisp planar reflection
    const mirrorCol = reflRGB
      .mul(mix(float(0.76), waterStreaks, u.uMirrorFlood))
      .add(vec3(0.015, 0.026, 0.014).mul(u.uEclipseMix).mul(darkBrushMask))
      .add(vec3(0.42, 0.50, 0.34).mul(abs(screamWave).mul(0.45).add(abs(dropRing).mul(0.28))));

    const combined = mix(
      baseCol,
      mirrorCol,
      wetness.mul(mix(float(0.78), float(0.95), clamp(fresnel.add(u.uMirrorFlood.mul(0.58)), 0.0, 1.0))),
    ).toVar();

    // Add razor-thin luminous white-moss Painting 2 horizon seam
    combined.addAssign(vec3(0.92, 0.95, 0.86).mul(horizonSeam).mul(1.85));

    // Shot 10-12: Velvety arterial oxblood-crimson blood pool beneath Justice Lady's fallen head
    const rel = wp.xz.sub(u.uBloodCenter.xz);
    const ang = atan(rel.y, rel.x);
    const bloodDist = length(rel);
    const poolHarmonics = sin(ang.mul(2.0).add(0.4))
      .mul(0.065)
      .add(cos(ang.mul(3.0).sub(1.1)).mul(0.045))
      .add(sin(ang.mul(5.0).add(0.7)).mul(0.022));
    const effectiveR = max(u.uBloodRadius, 0.01);
    const bloodMask = float(1.0)
      .sub(smoothstep(max(effectiveR.sub(0.35), 0.0), effectiveR, bloodDist.add(poolHarmonics.mul(effectiveR))))
      .mul(step(0.02, u.uBloodRadius));

    const coreDark = smoothstep(0.0, effectiveR.mul(0.88), bloodDist);
    const arterialCrimson = mix(vec3(0.14, 0.004, 0.005), vec3(0.34, 0.012, 0.014), coreDark).add(
      reflRGB.mul(vec3(0.18, 0.014, 0.014)),
    );
    combined.assign(mix(combined, arterialCrimson, bloodMask.mul(0.96)));

    return combined;
  });

  mat.colorNode = floorSurface();
  mat.roughnessNode = mix(floorRough.mul(0.82).add(0.16), float(0.05), u.uMirrorFlood);
  mat.metalnessNode = mix(float(0.04), float(0.32), u.uMirrorFlood);
  mat.normalNode = normalMap(
    texture(assets.pbr.floorGrit.normal, tiledUV),
    vec2(float(0.72).mul(float(1.0).sub(u.uMirrorFlood.mul(0.88)))),
  );

  return {
    material: mat,
    reflectorTarget: reflection.target,
  };
}

/**
 * 5. Central Raised Fissure Walkway Material (displaced inward along `06_walkway_fissure_height.png`).
 */
export function createFissureWalkwayMaterial(
  assets: AssetManifest,
  u: FilmUniforms,
): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({
    transparent: true,
  });

  const walkUV = uv().mul(vec2(1.0, 3.2));
  const hSample = texture(assets.pbr.walkwayFissure.height, walkUV).r;

  const crackMask = float(1.0).sub(smoothstep(0.18, 0.52, hSample));
  mat.positionNode = positionLocal.sub(vec3(0.0, crackMask.mul(0.095), 0.0));

  const meniscusFlow = Fn(() => {
    const baseAlb = texture(assets.pbr.walkwayFissure.albedo, walkUV).rgb;
    const wave = sin(walkUV.y.mul(22.0).sub(u.uTime.mul(1.8)).add(sin(walkUV.x.mul(14.0)))).mul(0.5).add(0.5);
    const liquidCol = vec3(0.01, 0.011, 0.012).add(vec3(0.08, 0.085, 0.09).mul(pow(wave, 4.0)));
    return mix(baseAlb.mul(0.62), liquidCol, crackMask);
  });

  mat.colorNode = meniscusFlow();
  mat.roughnessNode = mix(float(0.76), float(0.04), crackMask);
  mat.metalnessNode = mix(float(0.05), float(0.48), crackMask);
  mat.normalNode = normalMap(texture(assets.pbr.walkwayFissure.normal, walkUV), vec2(1.3));
  mat.opacityNode = float(1.0).sub(smoothstep(0.12, 0.78, u.uMirrorFlood));

  return mat;
}

/**
 * 6. Henyey-Greenstein Volumetric Overhead Spotlight Cone Material.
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

    const dust1 = sin(positionWorld.y.mul(2.5).sub(u.uTime.mul(0.42)).add(positionWorld.x.mul(1.7))).mul(0.5).add(0.5);
    const dust2 = cos(positionWorld.z.mul(3.2).add(u.uTime.mul(0.30))).mul(0.5).add(0.5);
    const dustMod = mix(float(0.58), float(1.28), dust1.mul(dust2));

    const intensity = vFade.mul(edgeFade).mul(hg.mul(0.55).add(0.32)).mul(dustMod).mul(u.uFluorescentK);
    return vec4(0.88, 0.91, 0.95, clamp(intensity.mul(0.26), 0.0, 0.44));
  });

  const coneOut = coneFn();
  mat.colorNode = coneOut.rgb;
  mat.opacityNode = coneOut.a;
  return mat;
}

/**
 * 7. Unreachable High Atrium Clerestory Light-Shaft Material (Refinement #2):
 *    Cold, narrow, cathedral-scale volumetric rays cutting down from y = 10–14m slits.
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
    const dustDrift = sin(p.y.mul(11.0).sub(u.uTime.mul(0.35)).add(positionWorld.z.mul(0.45))).mul(0.28).add(0.72);
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const facing = pow(abs(dot(normalize(normalWorld), viewDir)), 0.7);
    const active = float(1.0).sub(smoothstep(0.05, 0.65, u.uEclipseMix));
    const alpha = across.mul(along).mul(dustDrift).mul(facing).mul(0.125).mul(active);
    return vec4(0.78, 0.84, 0.90, alpha);
  });

  const out = shaftFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 8. Dark Portal Mist & Drifting Volumetric Ash Haze Material (Refinement #7).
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
    const drift = vec2(u.uTime.mul(0.011).mul(seed.mod(2.0).add(0.4)), u.uTime.mul(-0.007));
    const q = p.mul(vec2(3.4, 2.1)).add(drift).add(seed);
    const n1 = sin(q.x.mul(2.1).add(cos(q.y.mul(1.9)))).mul(0.5).add(0.5);
    const n2 = cos(q.x.mul(4.7).sub(sin(q.y.mul(3.8).add(u.uTime.mul(0.18))))).mul(0.5).add(0.5);
    const cloud = smoothstep(0.26, 0.88, n1.mul(n2));

    const rad = length(p.sub(0.5).mul(vec2(1.4, 1.8)));
    const mask = float(1.0).sub(smoothstep(0.16, 0.78, rad));

    const colChamber = vec3(0.68, 0.72, 0.76).mul(u.uFluorescentK.mul(0.7).add(0.12));
    const colEclipse = vec3(0.26, 0.42, 0.18).mul(u.uEclipseMix);
    const col = mix(colChamber, colEclipse, u.uEclipseMix);
    const alpha = cloud.mul(mask).mul(mix(float(0.036), float(0.062), u.uEclipseMix));

    return vec4(col, alpha);
  });

  const out = hazeFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 9. Painting 2 Cosmic Eclipse 360 Sky Dome Material:
 *    Pitch-black obsidian zenith, pinpoint stars, oxidized moss-green stippled atmospheric haze,
 *    and razor-sharp luminous pale-white horizon seam.
 */
export function createEclipseSkyMaterial(
  assets: AssetManifest,
  u: FilmUniforms,
): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    transparent: true,
  });

  const skyFn = Fn(() => {
    const p = uv();
    const skySample = texture(assets.eclipse.sky360, p).rgb;

    const cell = floor(p.mul(vec2(280.0, 140.0)));
    const rnd = fract(sin(dot(cell, vec2(127.1, 311.7))).mul(43758.5453));
    const twinkle = sin(u.uTime.mul(1.8).add(rnd.mul(40.0))).mul(0.35).add(0.65);
    const star = step(0.9968, rnd).mul(twinkle).mul(smoothstep(0.49, 0.56, p.y));

    // Stippled risograph atmosphere grain near the lower moss horizon
    const stipple = fract(sin(dot(p.mul(vec2(640.0, 320.0)), vec2(12.9898, 78.233))).mul(43758.5453));

    const horizonDist = abs(p.y.sub(0.5));
    const zenithDark = exp(horizonDist.mul(-5.8));
    const horizonGlow = exp(horizonDist.mul(-52.0)).mul(1.18);
    const mossAtmosphere = exp(horizonDist.mul(-9.0)).mul(0.28).mul(stipple.mul(0.38).add(0.75));

    const col = skySample
      .mul(zenithDark.mul(0.52).add(0.03))
      .add(vec3(0.19, 0.30, 0.11).mul(mossAtmosphere))
      .add(vec3(0.92, 0.96, 0.86).mul(horizonGlow))
      .add(vec3(0.95, 0.98, 0.88).mul(star).mul(0.95));

    return col;
  });

  mat.colorNode = skyFn();
  mat.opacityNode = smoothstep(0.02, 0.45, u.uEclipseMix);
  return mat;
}

/**
 * 10. Painting 2 Planetary Cosmic Eclipse Orb & Stippled Radial Corona Rays (Refinement #5):
 *     Colossal pitch-black void orb with TSL risograph stipple dithering directly inside
 *     the dull oxidized moss-green lower crescent and hand-painted striated radial god-rays!
 */
export function createEclipseOrbMaterial(
  assets: AssetManifest,
  u: FilmUniforms,
): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const orbFn = Fn(() => {
    const p = uv();
    const centered = p.sub(0.5).mul(2.0);
    const r = length(centered);
    const ang = atan(centered.y, centered.x);

    const sprite = texture(assets.eclipse.orbRgba, p);

    // Dual-layer risograph stipple dither (fine grain + coarser dot screen matching Painting 2!)
    const stippleFine = fract(sin(dot(p.mul(520.0), vec2(12.9898, 78.233))).mul(43758.5453));
    const stippleCoarse = fract(sin(dot(floor(p.mul(220.0)), vec2(39.346, 11.135))).mul(24634.6345));
    const risoGrain = stippleFine.mul(0.58).add(stippleCoarse.mul(0.42));

    // Striated radial corona beams sweeping all around the planetary disk
    const rays1 = sin(ang.mul(32.0).add(u.uTime.mul(0.12))).mul(0.5).add(0.5);
    const rays2 = cos(ang.mul(54.0).sub(u.uTime.mul(0.18))).mul(0.5).add(0.5);
    const rays3 = sin(ang.mul(18.0).add(0.9)).mul(0.5).add(0.5);
    const rays = pow(rays1.mul(0.45).add(rays2.mul(0.35)).add(rays3.mul(0.20)), 1.6);
    const rayBand = smoothstep(0.34, 0.44, r).mul(float(1.0).sub(smoothstep(0.45, 0.98, r)));

    // Lower oxidized moss-green crescent caustic curving inside the bottom of the pitch-black orb
    const innerDisk = float(1.0).sub(smoothstep(0.388, 0.402, r));
    const offsetCenter = length(centered.sub(vec2(0.0, 0.145)));
    const crescentRaw = smoothstep(0.28, 0.44, offsetCenter).mul(innerDisk).mul(smoothstep(0.08, -0.36, centered.y));
    // Stippled dithered falloff edge inside the crescent!
    const crescentDithered = smoothstep(0.12, 0.88, crescentRaw.add(risoGrain.sub(0.5).mul(0.26))).mul(crescentRaw.mul(1.25));

    const rimHalo = exp(abs(r.sub(0.398)).mul(-14.0)).mul(smoothstep(0.32, -0.35, centered.y));
    const breath = sin(u.uTime.mul(0.85)).mul(0.09).add(0.96);
    const screamFlicker = sin(u.uTime.mul(38.0)).mul(0.28).mul(u.uScreamIntensity).add(1.0);

    const mossColor = vec3(0.30, 0.52, 0.15).mul(risoGrain.mul(0.52).add(0.64));
    const paleRayColor = vec3(0.76, 0.84, 0.66).mul(risoGrain.mul(0.28).add(0.80));

    const proceduralGlow = mossColor
      .mul(crescentDithered.mul(0.88).add(rimHalo.mul(0.72)))
      .add(paleRayColor.mul(rays).mul(rayBand).mul(0.48));

    const baseRgb = sprite.rgb.mul(0.78).add(proceduralGlow).mul(breath).mul(screamFlicker);
    // Keep the upper & center occulting planetary void pure obsidian pitch-black
    const coreDarkMask = innerDisk.mul(float(1.0).sub(clamp(crescentDithered.mul(1.18).add(rimHalo.mul(0.72)), 0.0, 1.0)));
    const finalRgb = mix(baseRgb, vec3(0.002, 0.004, 0.002), coreDarkMask);

    const alpha = clamp(
      max(sprite.a.mul(0.92), max(innerDisk, rayBand.mul(rays).mul(0.62).add(rimHalo.mul(0.82)))),
      0.0,
      1.0,
    ).mul(smoothstep(0.0, 0.25, u.uOrbGlow));

    return vec4(finalRgb, alpha);
  });

  const out = orbFn();
  mat.colorNode = out.rgb;
  mat.opacityNode = out.a;
  return mat;
}

/**
 * 11. Invisible Sphere of the Universe Heat-Refraction Shimmer (Shots 03 & 06).
 */
export function createInvisibleSphereMaterial(u: FilmUniforms): THREE.MeshBasicNodeMaterial {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const shimmerFn = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const N = normalize(normalWorld);
    const rim = pow(float(1.0).sub(clamp(abs(dot(N, viewDir)), 0.0, 1.0)), 3.6);
    const swirl = sin(positionLocal.y.mul(12.0).add(u.uTime.mul(2.4)).add(sin(positionLocal.x.mul(10.0)))).mul(0.5).add(0.5);
    const visibleBeforeAwaken = float(1.0).sub(smoothstep(0.0, 0.2, u.uOrbGlow));
    const alpha = rim.mul(swirl.mul(0.6).add(0.4)).mul(0.22).mul(visibleBeforeAwaken);
    return vec4(vec3(0.72, 0.76, 0.80), alpha);
  });

  const out = shimmerFn();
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

    const aoComposite = sceneColor.mul(mix(float(1.0), aoPass.getTextureNode().r, 0.72));

    // Real physical Bokeh Depth of Field rack-focusing dynamically to uFocusDistance!
    const dofPass = dof(aoComposite, viewZNode, u.uFocusDistance, float(45.0), u.uDofBlur.mul(2.4));
    const dofTex = (dofPass as unknown as { getTextureNode: () => typeof sceneColor }).getTextureNode();
    cinemaInput = mix(aoComposite, dofTex, smoothstep(0.02, 0.2, u.uDofBlur)) as typeof sceneColor;
  }

  const bloomNode = isSoftwareGl ? null : bloom(cinemaInput, 0.34, 0.48, 0.74);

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

    return vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
  });

  renderPipeline.outputNode = gradedOutput();
  return renderPipeline;
}
```

## File: src/timeline.test.ts
```typescript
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
```

## File: src/timeline.ts
```typescript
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
```

## File: src/world.ts
```typescript
import * as THREE from 'three/webgpu';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { AssetManifest } from './assets';
import {
  type FilmUniforms,
  createWorldTriplanarPbrMaterial,
  createMirrorFloorMaterial,
  createFissureWalkwayMaterial,
  createVolumetricConeMaterial,
  createClerestoryShaftMaterial,
  createHazeLayerMaterial,
  createEclipseSkyMaterial,
  createEclipseOrbMaterial,
  createInvisibleSphereMaterial,
} from './shaders';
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
  // SHARED WORLD-SPACE TRIPLANAR MULTI-MAP PBR MATERIALS (Refinement #1 & #2)
  // ============================================================================
  const pillarTriplanarMat = createWorldTriplanarPbrMaterial(assets.pbr.wallConcrete, uniforms, {
    tileScale: 0.42,
    tintHex: 0xd8dce2,
    useVertexColor: true,
    bumpScale: 0.055,
    moistureHeight: 1.55,
    dissolveWithEclipse: true,
  });

  const wallConcreteTriplanarMat = createWorldTriplanarPbrMaterial(assets.pbr.wallConcrete, uniforms, {
    tileScale: 0.34,
    tintHex: 0xa2a8b0,
    useVertexColor: false,
    bumpScale: 0.048,
    moistureHeight: 1.4,
    dissolveWithEclipse: true,
  });

  const atriumWallTriplanarMat = createWorldTriplanarPbrMaterial(assets.pbr.wallConcrete, uniforms, {
    tileScale: 0.30,
    tintHex: 0xb0b6be,
    useVertexColor: false,
    bumpScale: 0.045,
    moistureHeight: 0.6,
    dissolveWithEclipse: true,
  });

  const throneStoneTriplanarMat = createWorldTriplanarPbrMaterial(assets.pbr.throneStone, uniforms, {
    tileScale: 0.62,
    tintHex: 0x969aa0,
    useVertexColor: false,
    bumpScale: 0.052,
    moistureHeight: 0.72,
    dissolveWithEclipse: false,
  });

  const daisStoneTriplanarMat = createWorldTriplanarPbrMaterial(assets.pbr.throneStone, uniforms, {
    tileScale: 0.48,
    tintHex: 0x686c72,
    useVertexColor: false,
    bumpScale: 0.04,
    moistureHeight: 0.4,
    dissolveWithEclipse: true,
  });

  const portalConcreteMat = createWorldTriplanarPbrMaterial(assets.pbr.wallConcrete, uniforms, {
    tileScale: 0.36,
    tintHex: 0x45484d,
    useVertexColor: false,
    bumpScale: 0.042,
    moistureHeight: 1.2,
    dissolveWithEclipse: false,
  });

  const rustedIronMat = new THREE.MeshStandardMaterial({
    color: 0x26201c,
    roughness: 0.66,
    metalness: 0.78,
  });

  // ============================================================================
  // 1. LIVE TSL PLANAR REFLECTOR INFINITE MIRROR-WATER & GRITTY CONCRETE FLOOR
  // ============================================================================
  const { material: mirrorFloorMat, reflectorTarget } = createMirrorFloorMaterial(
    assets,
    uniforms,
    isSoftwareGl,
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
  // 2. CENTRAL RAISED FISSURE WALKWAY (Painting 1 Centerpiece)
  // ============================================================================
  const walkwayGeo = new THREE.PlaneGeometry(2.38, 26.0, 36, 110);
  walkwayGeo.rotateX(-Math.PI / 2);
  const walkwayMat = createFissureWalkwayMaterial(assets, uniforms);
  const fissureWalkway = new THREE.Mesh(walkwayGeo, walkwayMat);
  fissureWalkway.position.set(0, 0.042, 7.0);
  fissureWalkway.receiveShadow = !isSoftwareGl;
  scene.add(fissureWalkway);

  const curbGeo = new THREE.BoxGeometry(0.14, 0.055, 26.0);
  const leftCurb = new THREE.Mesh(curbGeo, wallConcreteTriplanarMat);
  leftCurb.position.set(-1.24, 0.028, 7.0);
  const rightCurb = new THREE.Mesh(curbGeo, wallConcreteTriplanarMat);
  rightCurb.position.set(1.24, 0.028, 7.0);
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

  // Soft radial contact shadow under the dais
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(64, 64, 16, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.82)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.38)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const throneShadowMat = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(shadowCanvas),
    transparent: true,
    depthWrite: false,
  });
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
  const deadCageMat = new THREE.MeshStandardMaterial({
    color: 0x242628,
    roughness: 0.45,
    metalness: 0.68,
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

      const shaftR = new THREE.Mesh(shaftGeo, shaftMat);
      shaftR.position.set(2.35, 7.6, z + 3.2);
      shaftR.rotation.set(0, 0, 0.34);
      shaftR.renderOrder = 4;
      rightHallWing.add(shaftR);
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

  // Periodic dripping water droplet falling into left puddle
  const waterDropMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ea,
    roughness: 0.05,
    metalness: 0.2,
    transparent: true,
    opacity: 0.85,
  });
  const waterDropMesh = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), waterDropMat);
  waterDropMesh.scale.set(0.75, 1.85, 0.75);
  waterDropMesh.position.set(-2.9, 5.2, 1.5);
  chamberGroup.add(waterDropMesh);

  // ============================================================================
  // 7. PAINTING 2 PLANETARY COSMIC ECLIPSE SKY DOME + 18-24m ORB + CORONA RAYS
  //    (Refinement #5)
  // ============================================================================
  const eclipseSky = new THREE.Mesh(
    new THREE.SphereGeometry(185, 48, 28),
    createEclipseSkyMaterial(assets, uniforms),
  );
  eclipseSky.position.y = 0.0;
  eclipseSky.renderOrder = -2;
  scene.add(eclipseSky);

  const eclipseGroup = new THREE.Group();
  eclipseGroup.position.set(0.4, 1.65, 0.8);
  scene.add(eclipseGroup);

  // Base 6.0m corona plane => inner occulting planetary orb base diameter = 2.4m.
  // At eclipseScale = 9.0 in Shot 08, planetary orb diameter = 21.6m (~13x JL's height, matching Painting 2!)
  const eclipseCoronaMat = createEclipseOrbMaterial(assets, uniforms);
  const eclipseCoronaPlane = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 6.0), eclipseCoronaMat);
  eclipseCoronaPlane.renderOrder = 2;
  eclipseGroup.add(eclipseCoronaPlane);

  // Invisible Sphere of the Universe heat-refraction shimmer (Shots 03 & 06)
  const invisibleSphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.92, 3),
    createInvisibleSphereMaterial(uniforms),
  );
  invisibleSphere.position.set(0.35, 1.62, -1.6);
  invisibleSphere.renderOrder = 3;
  scene.add(invisibleSphere);

  // ============================================================================
  // 8. 6 DEPTH-STACKED VOLUMETRIC HAZE PLANES + GPU DUST MOTES + IRON SPARK BURST
  //    (Refinement #6: Deterministic iron-rust dust & micro-sparks on every strike!)
  // ============================================================================
  const hazePlaneGeo = new THREE.PlaneGeometry(30, 13);
  for (let i = 0; i < 6; i++) {
    const haze = new THREE.Mesh(hazePlaneGeo, createHazeLayerMaterial(uniforms, i));
    haze.position.set((i % 2 === 0 ? -1 : 1) * 0.8, 3.6, -24 + i * 7.2);
    haze.renderOrder = 5;
    scene.add(haze);
  }

  // Soft circular Gaussian dust-mote alpha texture (no square pixels!)
  const dustCanvas = document.createElement('canvas');
  dustCanvas.width = 64;
  dustCanvas.height = 64;
  const dCtx = dustCanvas.getContext('2d')!;
  const dGrad = dCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  dGrad.addColorStop(0, 'rgba(255,255,255,0.95)');
  dGrad.addColorStop(0.45, 'rgba(220,230,240,0.45)');
  dGrad.addColorStop(1, 'rgba(0,0,0,0)');
  dCtx.fillStyle = dGrad;
  dCtx.fillRect(0, 0, 64, 64);
  const dustTex = new THREE.CanvasTexture(dustCanvas);

  // GPU-instanced drifting cathedral dust motes inside the central light-well
  const DUST_COUNT = isSoftwareGl ? 50 : 140;
  const dustGeo = new THREE.PlaneGeometry(0.055, 0.055);
  const dustMat = new THREE.MeshBasicMaterial({
    color: 0xcbd4dc,
    map: dustTex,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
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
  ) => {
    const k = state.fluorescentK;
    tubeSpot.intensity = 118 * k;
    throneBounce.intensity = 15.0 * k * (1 - state.eclipseMix) + 2.4 * state.orbGlow;
    heroTubeMat.color.setRGB(
      Math.min(1, 0.08 + 0.92 * k),
      Math.min(1, 0.08 + 0.94 * k),
      Math.min(1, 0.10 + 0.96 * k),
    );
    volumetricCone.visible = k > 0.02 && state.eclipseMix < 0.82;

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
    eclipseCoronaPlane.quaternion.copy(camera.quaternion);

    orbPoint.position.set(
      state.eclipsePosition.x,
      state.eclipsePosition.y,
      state.eclipsePosition.z,
    );
    orbPoint.intensity = state.orbGlow * 185.0;

    // Drifting cathedral dust motes in central shaft
    dustMat.opacity = THREE.MathUtils.lerp(0.28 * Math.max(k, 0.2), 0.16, state.eclipseMix);
    dustMat.color.setRGB(
      THREE.MathUtils.lerp(0.80, 0.62, state.eclipseMix),
      THREE.MathUtils.lerp(0.84, 0.82, state.eclipseMix),
      THREE.MathUtils.lerp(0.88, 0.46, state.eclipseMix),
    );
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
      // Refinement #2 strict cap: Ambient fill <= 0.14 in Act I so side alcoves stay velvet ink-black!
      hemi.intensity = THREE.MathUtils.lerp(0.13, 0.28, state.eclipseMix);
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
```

## File: .env.example
```
# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
# Users configure this via the Secrets panel in the AI Studio UI.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# APP_URL: The URL where this applet is hosted.
# AI Studio automatically injects this at runtime with the Cloud Run service URL.
# Used for self-referential links, OAuth callbacks, and API endpoints.
APP_URL="MY_APP_URL"
```

## File: .gitignore
```
node_modules/
build/
dist/
coverage/
.DS_Store
*.log
.env*
!.env.example
```

## File: index.html
```html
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
```

## File: metadata.json
```json
{
  "name": "NARAH LORE 1 — (7) THE JUSTICE LADY",
  "description": "Real-time 3-minute WebGPU 3D animated short film adapted from Narah Lore 1 with 12-shot deterministic scrubbing, Kana linear relighting, cosmic eclipse awakening, and Step-Inside exploration.",
  "requestFramePermissions": [],
  "majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]
}
```

## File: package.json
```json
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
```

## File: tsconfig.json
```json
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
```

## File: vite.config.ts
```typescript
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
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
```
