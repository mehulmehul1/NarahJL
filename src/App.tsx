import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Eye,
  Film,
  Compass,
  Video,
  Download,
  ChevronDown,
  ChevronUp,
  Maximize2,
} from 'lucide-react';
import { mountJusticeLadyFilm, type FilmController, type FilmHudSnapshot } from './filmApp';
import { FILM_DURATION, SHOTS, formatTimecode } from './timeline';
import { parseProjectIdFromSearch } from '@engine/ecs';
import StudioDock from './components/StudioDock';

const EditorOverlay = lazy(() => import('./editor/EditorOverlay'));
import {
  STUDIO_LIGHT_LABELS,
  createInitialStudioHudState,
  parseModeFromSearch,
  type AppMode,
  type StudioLightPreset,
} from './studio/studioRegistry';

const APP_MODES: readonly { id: AppMode; label: string; keyHint: string }[] = [
  { id: 'film', label: 'Film', keyHint: '1' },
  { id: 'gym', label: 'Gym', keyHint: '2' },
  { id: 'zoo', label: 'Zoo', keyHint: '3' },
  { id: 'museum', label: 'Museum', keyHint: '4' },
];

const LIGHT_PRESETS: readonly StudioLightPreset[] = ['studio', 'act1', 'act2', 'act3'];

const INITIAL_HUD: FilmHudSnapshot = {
  projectId: 'narah-justice-lady',
  projectTitle: 'NARAH LORE 1',
  projectSubtitle: '(7) THE JUSTICE LADY',
  duration: FILM_DURATION,
  shots: SHOTS,
  loaded: false,
  loadProgress: 0,
  loadLabel: 'Initializing WebGPU cinema stage...',
  rendererBackend: 'WebGL2',
  mode: 'film',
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
    bakedGiLoaded: false,
    hdrActive: false,
    rcGiActive: true,
    fluidResolution: 256,
    fluidParams: 320,
    materialParams: 720,
    opticsParams: 140,
    activeImpulses: 0,
    eclipseMorphPct: 0,
  },
  studio: createInitialStudioHudState(),
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<FilmController | null>(null);
  const idleTimerRef = useRef<number>(0);
  const modeRef = useRef<AppMode>('film');

  const [hud, setHud] = useState<FilmHudSnapshot>(INITIAL_HUD);
  const [dockVisible, setDockVisible] = useState(true);
  const [dockPinnedHidden, setDockPinnedHidden] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const editorOpenRef = useRef(false);

  modeRef.current = hud.mode;
  editorOpenRef.current = editorOpen;

  // Mount Three.js WebGPURenderer once in isolated ref container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const params = new URLSearchParams(window.location.search);
    const initialMode = parseModeFromSearch(window.location.search);
    const projectId = parseProjectIdFromSearch(window.location.search, 'narah-justice-lady');
    const tParam = params.get('t');
    const initialTime = tParam !== null && !Number.isNaN(Number(tParam)) ? Number(tParam) : 0;
    const autostart =
      params.get('autostart') === '1' ? true : params.get('paused') === '1' ? false : true;

    let cancelled = false;
    mountJusticeLadyFilm(
      mountEl,
      (snap) => {
        if (!cancelled) setHud(snap);
      },
      { initialTime, autostart, initialMode, projectId },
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

  // Auto-hide cinema UI after idle in Film mode; keep Studio UI steady until hidden with [H]
  useEffect(() => {
    if (hud.mode !== 'film') {
      window.clearTimeout(idleTimerRef.current);
      if (!dockPinnedHidden) setDockVisible(true);
      return;
    }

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
  }, [dockPinnedHidden, hud.mode]);

  // Global Keyboard Shortcuts (F1 Studio Editor, 1/2/3/4 space switch, H hide dock, Film hotkeys)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ctrl = controllerRef.current;
      if (e.code === 'F1') {
        e.preventDefault();
        setEditorOpen((prev) => {
          const next = !prev;
          ctrl?.setEditorOpen(next);
          return next;
        });
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!ctrl) return;

      // Gizmo hotkeys when [F1] Studio Editor is open
      if (editorOpenRef.current) {
        if (e.code === 'KeyW') {
          ctrl.setTransformMode('translate');
          return;
        } else if (e.code === 'KeyE') {
          ctrl.setTransformMode('rotate');
          return;
        } else if (e.code === 'KeyR') {
          ctrl.setTransformMode('scale');
          return;
        } else if (e.code === 'Space') {
          e.preventDefault();
          ctrl.togglePlay();
          return;
        } else if (e.code === 'KeyN') {
          ctrl.toggleNeuralPbr();
          return;
        } else if (e.code === 'KeyI') {
          ctrl.cycleDebugMode();
          return;
        } else if (e.code === 'End') {
          e.preventDefault();
          ctrl.snapSelectedToSurface();
          return;
        }
      }

      if (e.code === 'Digit1') {
        ctrl.setMode('film');
        return;
      } else if (e.code === 'Digit2') {
        ctrl.setMode('gym');
        return;
      } else if (e.code === 'Digit3') {
        ctrl.setMode('zoo');
        return;
      } else if (e.code === 'Digit4') {
        ctrl.setMode('museum');
        return;
      } else if (e.code === 'KeyH') {
        setDockPinnedHidden((prev) => {
          const next = !prev;
          setDockVisible(!next);
          return next;
        });
        return;
      }

      if (modeRef.current !== 'film') return;

      if (e.code === 'Space') {
        e.preventDefault();
        ctrl.togglePlay();
      } else if (e.code === 'KeyE') {
        ctrl.enterStepInside();
      } else if (e.code === 'KeyC') {
        ctrl.returnToFilm();
      } else if (e.code === 'KeyV') {
        ctrl.toggleFreeFly();
      } else if (e.code === 'KeyG') {
        ctrl.toggleSurveillance();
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

  const isFilmMode = hud.mode === 'film';
  const showControls = !editorOpen && dockVisible && !dockPinnedHidden;
  const showHeader = !editorOpen && (!isFilmMode || showControls);
  const ctrl = controllerRef.current;

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-black text-neutral-100"
      data-testid="film-viewport"
      data-project={hud.projectId}
      data-space={hud.mode}
      data-state={hud.loaded ? (hud.playing ? 'playing' : 'paused') : 'loading'}
      data-shot={hud.shotCode}
      data-time={hud.time.toFixed(1)}
      data-mode={hud.stepInside ? (hud.freeFly ? 'step-inside-fly' : 'step-inside-walk') : 'directed'}
      data-grade={hud.surveillance ? 'surveillance' : `act-${hud.act}`}
      data-neural={hud.neuralPbrEnabled ? (hud.neural.ntcLoaded ? 'ntc' : 'hybrid') : 'classic'}
      data-debug={hud.debugMode}
    >
      {/* Isolated WebGPU / WebGL2 Canvas Mount (Zero React sibling churn) */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* 2.39:1 Anamorphic Cinema Letterbox Bars (Film mode only, hidden when [F1] Editor open) */}
      {isFilmMode && hud.letterbox && !hud.surveillance && !editorOpen && (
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

      {/* Surveillance Cam [G] Overlay (visible ONLY in Film Surveillance Cam mode) */}
      {isFilmMode && hud.surveillance && (
        <div className="pointer-events-none absolute inset-0 z-20 p-6 flex flex-col justify-between font-screenplay text-xs text-neutral-200/90 tracking-widest">
          <div className="flex items-center justify-between">
            <span>CAM-07 · LIMINAL CHAMBER SOUTH</span>
            <span>640x360 · 30FPS</span>
          </div>
          <div className="flex items-center justify-between">
            <span>REC {formatTimecode(hud.time)}</span>
            <span>ACT {hud.act} · SHOT {hud.shotCode}</span>
          </div>
        </div>
      )}

      {/* 3-Zone Top Bar: Wordmark | Film·Gym·Zoo·Museum Navigation | Context Action/Readout */}
      <header
        className={`fixed top-0 left-0 right-0 z-30 px-5 py-3 flex items-center justify-between gap-4 transition-opacity duration-300 ${
          !isFilmMode ? 'bg-[#09090b]/88 border-b border-white/10' : ''
        } ${showHeader ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
      >
        {/* Zone 1: Quiet Wordmark */}
        <div className="flex items-baseline gap-2.5 text-xs tracking-wider text-neutral-200/90 shrink-0">
          <span className="font-monument text-sm tracking-[0.22em] text-neutral-100 whitespace-nowrap">
            {hud.projectTitle}
          </span>
          {hud.projectSubtitle && (
            <>
              <span aria-hidden="true" className="text-neutral-600 hidden lg:inline">·</span>
              <span className="font-screenplay text-neutral-400 hidden lg:inline whitespace-nowrap">
                {hud.projectSubtitle}
              </span>
            </>
          )}
        </div>

        {/* Zone 2: Single-line Film | Gym | Zoo | Museum Mode Switcher */}
        <nav
          aria-label="Workspace mode switcher"
          className="flex items-center gap-1 border border-white/12 bg-[#0b0b0c]/90 px-1 py-0.5 shrink-0"
        >
          {APP_MODES.map((m) => {
            const active = hud.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => ctrl?.setMode(m.id)}
                aria-current={active ? 'page' : undefined}
                title={`Switch to ${m.label} [${m.keyHint}]`}
                className={`px-3 py-1 text-xs font-screenplay tracking-wider transition-colors whitespace-nowrap shrink-0 border-b ${
                  active
                    ? 'text-neutral-100 border-neutral-100 bg-white/10'
                    : 'text-neutral-400 border-transparent hover:text-neutral-200 hover:bg-white/5'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Contextual Right Readout (Shot info in Film; Lighting switcher in Gym/Zoo/Museum) */}
        {isFilmMode ? (
          <div className="flex items-center gap-2.5 text-xs font-screenplay text-neutral-300/90 shrink-0">
            <span className="whitespace-nowrap">Shot {hud.shotCode}</span>
            <span aria-hidden="true" className="text-neutral-600 hidden md:inline">/</span>
            <span className="hidden md:inline whitespace-nowrap">{hud.shotTitle}</span>
            <span aria-hidden="true" className="text-neutral-600 hidden xl:inline">·</span>
            <span
              data-testid="neural-status-badge"
              className="text-[11px] tracking-wider text-neutral-400 hidden xl:inline whitespace-nowrap"
            >
              {hud.neuralPbrEnabled
                ? `${hud.neural.bakedGiLoaded ? '4B-GI + ' : ''}${hud.neural.ntcLoaded ? 'NTC' : 'HYBRID'} + RC-GI · ${hud.neural.fluidResolution}² FLUID${hud.neural.hdrActive ? ' · HDR' : ''}`
                : 'CLASSIC PBR'}
              {hud.debugMode === 1
                ? ' · RAW BAKED + DYNAMIC GI'
                : hud.debugMode === 2
                  ? ' · NTC NORMALS'
                  : ''}
            </span>
            {hud.stepInside && (
              <>
                <span aria-hidden="true" className="text-neutral-600">·</span>
                <span className="text-lime-200/90 whitespace-nowrap">
                  {hud.freeFly ? 'Free-Fly (WASD + Q/Z)' : 'Walk (WASD + Click Look)'}
                </span>
              </>
            )}
          </div>
        ) : (
          <div
            aria-label="Studio lighting preset"
            className="flex items-center gap-1 border border-white/12 bg-[#0b0b0c]/90 px-1 py-0.5 shrink-0"
          >
            {LIGHT_PRESETS.map((preset) => {
              const active = hud.studio.lightPreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => ctrl?.setStudioLightPreset(preset)}
                  className={`px-2 py-1 text-[11px] font-screenplay transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white/15 text-neutral-100'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {STUDIO_LIGHT_LABELS[preset]}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Screenplay Titles, Whispers & Finale Cards (Film mode only) */}
      {isFilmMode && hud.loaded && hud.activeCaption && hud.captionOpacity > 0.01 && !hud.stepInside && (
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
            {hud.projectTitle}
          </p>
          <h1 className="font-screenplay text-xl md:text-2xl tracking-[0.22em] text-neutral-100 mb-6">
            {hud.projectSubtitle}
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
      {hud.loaded && dockPinnedHidden && !editorOpen && (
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

      {/* Unified Collapsible Bottom Dock (Cinema NLE in Film mode; StudioDock in Gym/Zoo/Museum) */}
      {hud.loaded && (
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(1020px,95vw)] transition-all duration-300 ${
            showControls ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-6 pointer-events-none'
          }`}
        >
          {hud.mode !== 'film' ? (
            <StudioDock
              space={hud.mode}
              studio={hud.studio}
              ctrl={ctrl}
              onHideDock={() => {
                setDockPinnedHidden(true);
                setDockVisible(false);
              }}
            />
          ) : (
          <div className="bg-[#0b0b0c]/92 border border-white/12 px-4 pt-3 pb-2.5">
            {/* Row 1: 12-Shot Clickable Chapter Markers + Precision NLE Scrubber */}
            <div className="mb-2.5">
              <div className="flex items-center justify-between gap-1 mb-1.5 overflow-x-auto">
                {hud.shots.map((s) => {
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
                  max={hud.duration}
                  step={0.05}
                  value={hud.time}
                  onChange={(e) => ctrl?.seek(Number(e.target.value))}
                  className="cinema-scrubber flex-1"
                />
                <span className="font-screenplay text-xs tabular-nums text-neutral-400 whitespace-nowrap shrink-0">
                  {formatTimecode(hud.duration)}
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

              {/* Right: Cinema Modes ([G] Surv Cam, 2.39:1, Export, Hide) */}
              <div className="flex items-center gap-1.5">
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
          )}
        </div>
      )}
      {/* Live In-Engine [F1] Studio Viewport Editor (strictly lazy-loaded — ZERO bytes in Cinema playback) */}
      {editorOpen && hud.loaded && (
        <Suspense fallback={null}>
          <EditorOverlay
            open={true}
            hud={hud}
            ctrl={ctrl}
            onClose={() => {
              setEditorOpen(false);
              ctrl?.setEditorOpen(false);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
