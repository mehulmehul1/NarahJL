import {
  Play,
  Pause,
  RotateCcw,
  ChevronDown,
  Wind,
  Zap,
  Scissors,
  Droplets,
  Sparkles,
  Grid,
  Bone,
  Layers,
  Trash2,
  Box,
  Navigation,
} from 'lucide-react';
import type { FilmController } from '../filmApp';
import type { FilmAnimKey } from '../assets';
import type { CultistStyleId } from '../neural/neuralMotion';
import {
  FILM_ANIM_LABELS,
  GYM_ACTOR_LABELS,
  NARAH_METRICS,
  getStationById,
  getStationsForSpace,
  type GymActorId,
  type NtcChannelMode,
  type RcEmitterMode,
  type StudioHudState,
  type StudioSpace,
  type SurfaceInspectorMode,
} from '../studio/studioRegistry';

interface StudioDockProps {
  space: StudioSpace;
  studio: StudioHudState;
  ctrl: FilmController | null;
  onHideDock: () => void;
}

const ANIM_KEYS: FilmAnimKey[] = [
  'seated_idle',
  'stand_up',
  'death_collapse',
  'crawl',
  'creepy_walk',
  'sprint',
  'hammer_smash',
];

const ACTOR_IDS: GymActorId[] = [
  'justiceLady',
  'cultistGaunt',
  'cultistSprinter',
  'cultistWeird',
];

const STYLE_IDS: { id: CultistStyleId; label: string }[] = [
  { id: 'crawler', label: 'Crawler' },
  { id: 'walker', label: 'Walker' },
  { id: 'sprinter', label: 'Sprinter' },
  { id: 'weird', label: 'Weird One' },
  { id: 'relentless', label: 'Relentless' },
  { id: 'confused', label: 'Confused' },
];

const SHORT_TAB_TITLES: Record<string, string> = {
  G1: 'Mocap Rig',
  G2: 'Cloth & Grip',
  G3: 'Scale Metrics',
  G4: 'Physics & AI',
  Z1: 'Characters & Props',
  Z2: 'Shader Balls',
  Z3: 'Lookdev Lighting',
  M1: '4-Bounce GI',
  M2: 'Voxel RC-GI',
  M3: 'NTC Morph',
  M4: 'Neural Fluid',
  M5: 'Eclipse & Crowd',
};

export default function StudioDock({ space, studio, ctrl, onHideDock }: StudioDockProps) {
  const stations = getStationsForSpace(space);
  const activeStation = getStationById(studio.activeStationId) ?? stations[0];
  const stationId = activeStation?.id ?? 'G1';

  return (
    <div className="bg-[#0b0b0c]/92 border border-white/12 px-4 pt-2.5 pb-2.5">
      {/* Row 1: Clickable Exhibit/Station Jump Tabs + Reset View */}
      <div className="flex items-center justify-between gap-3 pb-2 border-b border-white/10">
        <div className="flex items-center gap-1 overflow-x-auto">
          {stations.map((st) => {
            const active = st.id === stationId;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => ctrl?.focusStudioStation(st.id)}
                title={`${st.code}: ${st.title}`}
                aria-label={`Focus station ${st.code}: ${st.title}`}
                className={`px-2 py-1 text-xs font-screenplay tabular-nums transition-colors whitespace-nowrap shrink-0 border-b ${
                  active
                    ? 'text-neutral-100 border-neutral-200 bg-white/10'
                    : 'text-neutral-400 border-transparent hover:text-neutral-200 hover:bg-white/5'
                }`}
              >
                <span className="font-semibold mr-1.5">{st.code}</span>
                <span className="hidden md:inline">{SHORT_TAB_TITLES[st.id] ?? st.title}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => ctrl?.resetStudioCamera()}
            title="Reset overview camera [R]"
            className="flex items-center gap-1 px-2.5 py-1 border border-white/12 text-xs text-neutral-300 hover:text-white hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Overview [R]</span>
          </button>

          <button
            type="button"
            onClick={onHideDock}
            aria-label="Hide studio controls"
            title="Hide UI [H]"
            className="p-1.5 border border-white/12 text-neutral-400 hover:text-white transition-colors"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Row 2: Live Interactive Controls for Focused Exhibit */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        {/* G1: Mixamo -> ANNY Mocap & Style MLP */}
        {stationId === 'G1' && (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => ctrl?.updateGymState({ clipPlaying: !studio.gym.clipPlaying })}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-neutral-100 text-neutral-950 font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0"
              >
                {studio.gym.clipPlaying ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>{studio.gym.clipPlaying ? 'Pause' : 'Play'}</span>
              </button>

              <select
                aria-label="Select ANNY actor"
                value={studio.gym.actorId}
                onChange={(e) => ctrl?.updateGymState({ actorId: e.target.value as GymActorId })}
                className="bg-neutral-900 border border-white/15 px-2 py-1 text-xs text-neutral-200 focus:outline-none focus:border-white/40"
              >
                {ACTOR_IDS.map((id) => (
                  <option key={id} value={id}>
                    {GYM_ACTOR_LABELS[id]}
                  </option>
                ))}
              </select>

              <select
                aria-label="Select Mixamo FBX clip"
                value={studio.gym.clipKey}
                onChange={(e) => ctrl?.updateGymState({ clipKey: e.target.value as FilmAnimKey })}
                className="bg-neutral-900 border border-white/15 px-2 py-1 text-xs text-neutral-200 focus:outline-none focus:border-white/40"
              >
                {ANIM_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {FILM_ANIM_LABELS[key]}
                  </option>
                ))}
              </select>

              <select
                aria-label="Select neural style personality"
                value={studio.gym.styleId}
                onChange={(e) =>
                  ctrl?.updateGymState({ styleId: e.target.value as CultistStyleId })
                }
                className="bg-neutral-900 border border-white/15 px-2 py-1 text-xs text-neutral-200 focus:outline-none focus:border-white/40"
              >
                {STYLE_IDS.map((st) => (
                  <option key={st.id} value={st.id}>
                    Style: {st.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex items-center border border-white/12">
                {([0.25, 0.5, 1] as const).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => ctrl?.updateGymState({ clipSpeed: spd })}
                    className={`px-2 py-1 text-[11px] font-screenplay tabular-nums whitespace-nowrap shrink-0 ${
                      studio.gym.clipSpeed === spd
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
                onClick={() => ctrl?.triggerGymJhatka()}
                className="flex items-center gap-1 px-2.5 py-1 border border-lime-500/40 bg-lime-950/80 text-lime-100 hover:bg-lime-900/80 transition-colors whitespace-nowrap shrink-0"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Jhatka</span>
              </button>

              <button
                type="button"
                onClick={() => ctrl?.updateGymState({ showSkeleton: !studio.gym.showSkeleton })}
                aria-pressed={studio.gym.showSkeleton}
                className={`flex items-center gap-1 px-2.5 py-1 border transition-colors whitespace-nowrap shrink-0 ${
                  studio.gym.showSkeleton
                    ? 'bg-white/15 border-white/40 text-white'
                    : 'border-white/12 text-neutral-300 hover:text-white'
                }`}
              >
                <Bone className="w-3.5 h-3.5" />
                <span>Skeleton</span>
              </button>

              <span className="font-screenplay text-[11px] text-neutral-400 tabular-nums whitespace-nowrap shrink-0 pl-1">
                {studio.gym.clipTime.toFixed(2)}s / {studio.gym.clipDuration.toFixed(2)}s
              </span>
            </div>
          </>
        )}

        {/* G2: NeDO Cloth & Grip Stress Rig */}
        {stationId === 'G2' && (
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-2 text-neutral-300 whitespace-nowrap shrink-0">
                <Wind className="w-3.5 h-3.5 text-neutral-400" />
                <span>Wind</span>
                <input
                  type="range"
                  aria-label="Cloth wind force in g"
                  min={0}
                  max={0.45}
                  step={0.01}
                  value={studio.gym.clothWindG}
                  onChange={(e) => ctrl?.updateGymState({ clothWindG: Number(e.target.value) })}
                  className="cinema-scrubber w-28"
                />
                <span className="font-screenplay text-[11px] tabular-nums text-neutral-200 w-10">
                  {studio.gym.clothWindG.toFixed(2)}g
                </span>
              </label>

              <button
                type="button"
                onClick={() => ctrl?.triggerGymClothShockwave()}
                className="flex items-center gap-1 px-2.5 py-1 border border-white/15 text-neutral-200 hover:text-white hover:border-white/35 transition-colors whitespace-nowrap shrink-0"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>38Hz Shockwave</span>
              </button>

              {!studio.gym.pattiRipped ? (
                <button
                  type="button"
                  onClick={() => ctrl?.triggerGymPattiRip()}
                  className="flex items-center gap-1 px-2.5 py-1 border border-rose-500/45 bg-rose-950/75 text-rose-100 hover:bg-rose-900/80 transition-colors whitespace-nowrap shrink-0"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Rip Patti</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => ctrl?.resetGymPatti()}
                  className="flex items-center gap-1 px-2.5 py-1 bg-neutral-100 text-neutral-950 font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Re-Pin Patti</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  ctrl?.updateGymState({ clothWireframe: !studio.gym.clothWireframe })
                }
                aria-pressed={studio.gym.clothWireframe}
                className={`flex items-center gap-1 px-2.5 py-1 border transition-colors whitespace-nowrap shrink-0 ${
                  studio.gym.clothWireframe
                    ? 'bg-white/15 border-white/40 text-white'
                    : 'border-white/12 text-neutral-300 hover:text-white'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Wireframe</span>
              </button>
              <span className="font-screenplay text-[11px] text-neutral-400 whitespace-nowrap shrink-0">
                {studio.clothBackend}
              </span>
            </div>
          </>
        )}

        {/* G3: Spatial Scale & Corridor Clearance Metrics */}
        {stationId === 'G3' && (
          <>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  ctrl?.updateGymState({
                    showClearanceBounds: !studio.gym.showClearanceBounds,
                  })
                }
                aria-pressed={studio.gym.showClearanceBounds}
                className={`flex items-center gap-1.5 px-2.5 py-1 border transition-colors whitespace-nowrap shrink-0 ${
                  studio.gym.showClearanceBounds
                    ? 'bg-lime-950/85 border-lime-500/45 text-lime-100'
                    : 'border-white/12 text-neutral-300 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Safe Corridor Envelope (±{NARAH_METRICS.safeCorridorHalfWidthM.toFixed(2)}m)</span>
              </button>
            </div>
            <div className="font-screenplay text-[11px] text-neutral-300 tabular-nums flex flex-wrap items-center gap-2">
              <span>ANNY {NARAH_METRICS.actorHeightM.toFixed(2)}m</span>
              <span className="text-neutral-600">·</span>
              <span>Dais {NARAH_METRICS.throneDaisHeightM.toFixed(2)}m</span>
              <span className="text-neutral-600">·</span>
              <span>Walkway {NARAH_METRICS.walkwayWidthM.toFixed(2)}m</span>
              <span className="text-neutral-600">·</span>
              <span>Soffit {NARAH_METRICS.sideAisleSoffitY.toFixed(2)}m</span>
            </div>
          </>
        )}

        {/* G4: Jolt Physics & Yuka AI Sandbox */}
        {stationId === 'G4' && (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => ctrl?.spawnGymSandboxBox()}
                className="flex items-center gap-1 px-2.5 py-1 bg-neutral-100 text-neutral-950 font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0"
              >
                <Box className="w-3.5 h-3.5" />
                <span>Spawn Box</span>
              </button>

              <button
                type="button"
                onClick={() => ctrl?.triggerGymSandboxJump()}
                className="flex items-center gap-1 px-2.5 py-1 border border-lime-500/40 bg-lime-950/80 text-lime-100 hover:bg-lime-900/80 transition-colors whitespace-nowrap shrink-0"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Jump Capsule</span>
              </button>

              <button
                type="button"
                onClick={() => ctrl?.resetGymSandboxRagdoll()}
                className="flex items-center gap-1 px-2.5 py-1 border border-rose-500/45 bg-rose-950/75 text-rose-100 hover:bg-rose-900/80 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Drop Ragdoll</span>
              </button>

              <button
                type="button"
                onClick={() => ctrl?.randomizeGymNavGoal()}
                className="flex items-center gap-1 px-2.5 py-1 border border-white/15 text-neutral-200 hover:text-white hover:border-white/35 transition-colors whitespace-nowrap shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Cycle NavPath</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  ctrl?.updateGymState({
                    sandboxShowMeshletBounds: !studio.gym.sandboxShowMeshletBounds,
                  })
                }
                aria-pressed={studio.gym.sandboxShowMeshletBounds}
                className={`flex items-center gap-1 px-2.5 py-1 border transition-colors whitespace-nowrap shrink-0 ${
                  studio.gym.sandboxShowMeshletBounds
                    ? 'bg-white/15 border-white/40 text-white'
                    : 'border-white/12 text-neutral-300 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Meshlet Bounds</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1.5 text-neutral-300 whitespace-nowrap shrink-0">
                <span>Throttle</span>
                <input
                  type="range"
                  aria-label="Vehicle sandbox throttle"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={studio.gym.sandboxVehicleThrottle}
                  onChange={(e) =>
                    ctrl?.updateGymState({ sandboxVehicleThrottle: Number(e.target.value) })
                  }
                  className="cinema-scrubber w-20"
                />
              </label>

              <label className="flex items-center gap-1.5 text-neutral-300 whitespace-nowrap shrink-0">
                <span>Steer</span>
                <input
                  type="range"
                  aria-label="Vehicle sandbox steer"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={studio.gym.sandboxVehicleSteer}
                  onChange={(e) =>
                    ctrl?.updateGymState({ sandboxVehicleSteer: Number(e.target.value) })
                  }
                  className="cinema-scrubber w-20"
                />
              </label>

              <span className="font-screenplay text-[11px] text-neutral-300 tabular-nums whitespace-nowrap shrink-0">
                {studio.gym.sandboxStats}
              </span>
            </div>
          </>
        )}

        {/* Z1 / Z2 / Z3: The Asset & Material Zoo */}
        {space === 'zoo' && (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  ctrl?.updateZooState({ turntableSpin: !studio.zoo.turntableSpin })
                }
                aria-pressed={studio.zoo.turntableSpin}
                className={`px-2.5 py-1 border transition-colors whitespace-nowrap shrink-0 ${
                  studio.zoo.turntableSpin
                    ? 'bg-white/15 border-white/40 text-white'
                    : 'border-white/12 text-neutral-300 hover:text-white'
                }`}
              >
                Turntable Spin
              </button>

              <button
                type="button"
                onClick={() =>
                  ctrl?.updateZooState({ neuralPbrEnabled: !studio.zoo.neuralPbrEnabled })
                }
                aria-pressed={studio.zoo.neuralPbrEnabled}
                className={`px-2.5 py-1 border transition-colors whitespace-nowrap shrink-0 ${
                  studio.zoo.neuralPbrEnabled
                    ? 'bg-lime-950/80 border-lime-500/45 text-lime-100'
                    : 'border-white/12 text-neutral-300 hover:text-white'
                }`}
              >
                {studio.zoo.neuralPbrEnabled ? 'NTC Neural PBR' : 'Classic PBR'}
              </button>

              <div className="flex items-center border border-white/12">
                {(
                  [
                    { id: 'final', label: 'Final' },
                    { id: 'gi', label: 'Raw GI' },
                    { id: 'normals', label: 'Normals' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      ctrl?.updateZooState({ inspectorMode: item.id as SurfaceInspectorMode })
                    }
                    className={`px-2 py-1 text-[11px] font-screenplay whitespace-nowrap shrink-0 ${
                      studio.zoo.inspectorMode === item.id
                        ? 'bg-white/15 text-white'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-neutral-300 whitespace-nowrap shrink-0">
              <span>Eclipse Morph</span>
              <input
                type="range"
                aria-label="Zoo Eclipse Morph percentage"
                min={0}
                max={1}
                step={0.01}
                value={studio.zoo.eclipseMorph}
                onChange={(e) => ctrl?.updateZooState({ eclipseMorph: Number(e.target.value) })}
                className="cinema-scrubber w-28"
              />
              <span className="font-screenplay text-[11px] tabular-nums text-neutral-200 w-9">
                {Math.round(studio.zoo.eclipseMorph * 100)}%
              </span>
            </label>
          </>
        )}

        {/* M1: 4-Bounce Lightmaps & L1 SH Probes */}
        {stationId === 'M1' && (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-neutral-300 whitespace-nowrap shrink-0">
                <span>Tube GI</span>
                <input
                  type="range"
                  aria-label="Fluorescent tube 4-bounce GI gain"
                  min={0}
                  max={1.5}
                  step={0.02}
                  value={studio.museum.tubeGiGain}
                  onChange={(e) =>
                    ctrl?.updateMuseumState({ tubeGiGain: Number(e.target.value) })
                  }
                  className="cinema-scrubber w-28"
                />
                <span className="font-screenplay text-[11px] tabular-nums text-neutral-200 w-8">
                  {studio.museum.tubeGiGain.toFixed(2)}
                </span>
              </label>

              <label className="flex items-center gap-2 text-neutral-300 whitespace-nowrap shrink-0">
                <span>Clerestory GI</span>
                <input
                  type="range"
                  aria-label="Clerestory 4-bounce GI gain"
                  min={0}
                  max={1.5}
                  step={0.02}
                  value={studio.museum.clerestoryGiGain}
                  onChange={(e) =>
                    ctrl?.updateMuseumState({ clerestoryGiGain: Number(e.target.value) })
                  }
                  className="cinema-scrubber w-28"
                />
                <span className="font-screenplay text-[11px] tabular-nums text-neutral-200 w-8">
                  {studio.museum.clerestoryGiGain.toFixed(2)}
                </span>
              </label>
            </div>

            <button
              type="button"
              onClick={() =>
                ctrl?.updateMuseumState({ showShProbes: !studio.museum.showShProbes })
              }
              aria-pressed={studio.museum.showShProbes}
              className={`px-2.5 py-1 border transition-colors whitespace-nowrap shrink-0 ${
                studio.museum.showShProbes
                  ? 'bg-white/15 border-white/40 text-white'
                  : 'border-white/12 text-neutral-300 hover:text-white'
              }`}
            >
              L1 SH Probe Lattice (75)
            </button>
          </>
        )}

        {/* M2: 3D Voxel Radiance Cascades GI */}
        {stationId === 'M2' && (
          <>
            <div className="flex items-center gap-2">
              <div className="flex items-center border border-white/12">
                {(
                  [
                    { id: 'crimson', label: 'Crimson Blood' },
                    { id: 'moss', label: 'Moss Eclipse' },
                    { id: 'dual', label: 'Dual Bounce' },
                  ] as const
                ).map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() =>
                      ctrl?.updateMuseumState({ rcEmitterMode: em.id as RcEmitterMode })
                    }
                    className={`px-2.5 py-1 text-[11px] font-screenplay whitespace-nowrap shrink-0 ${
                      studio.museum.rcEmitterMode === em.id
                        ? 'bg-white/15 text-white'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {em.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => ctrl?.updateMuseumState({ rcRawOnly: !studio.museum.rcRawOnly })}
                aria-pressed={studio.museum.rcRawOnly}
                className={`px-2.5 py-1 border transition-colors whitespace-nowrap shrink-0 ${
                  studio.museum.rcRawOnly
                    ? 'bg-white/15 border-white/40 text-white'
                    : 'border-white/12 text-neutral-300 hover:text-white'
                }`}
              >
                Raw RC-GI
              </button>
            </div>

            <label className="flex items-center gap-2 text-neutral-300 whitespace-nowrap shrink-0">
              <span>Bounce Gain</span>
              <input
                type="range"
                aria-label="Radiance cascades multi-bounce gain"
                min={0}
                max={0.85}
                step={0.01}
                value={studio.museum.rcBounceGain}
                onChange={(e) =>
                  ctrl?.updateMuseumState({ rcBounceGain: Number(e.target.value) })
                }
                className="cinema-scrubber w-28"
              />
              <span className="font-screenplay text-[11px] tabular-nums text-neutral-200 w-9">
                {studio.museum.rcBounceGain.toFixed(2)}
              </span>
            </label>
          </>
        )}

        {/* M3: NTC Compression & Live (W, b) Morph */}
        {stationId === 'M3' && (
          <>
            <label className="flex items-center gap-2 text-neutral-300 whitespace-nowrap shrink-0">
              <span>Eclipse (W, b) Morph</span>
              <input
                type="range"
                aria-label="NTC weight morph percentage"
                min={0}
                max={1}
                step={0.01}
                value={studio.museum.ntcMorph}
                onChange={(e) => ctrl?.updateMuseumState({ ntcMorph: Number(e.target.value) })}
                className="cinema-scrubber w-36"
              />
              <span className="font-screenplay text-[11px] tabular-nums text-neutral-200 w-9">
                {Math.round(studio.museum.ntcMorph * 100)}%
              </span>
            </label>

            <div className="flex items-center border border-white/12">
              {(
                [
                  { id: 'lit', label: 'Lit NTC' },
                  { id: 'albedo', label: 'Albedo / GI' },
                  { id: 'normal', label: 'Normals' },
                ] as const
              ).map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() =>
                    ctrl?.updateMuseumState({ ntcChannel: ch.id as NtcChannelMode })
                  }
                  className={`px-2.5 py-1 text-[11px] font-screenplay whitespace-nowrap shrink-0 ${
                    studio.museum.ntcChannel === ch.id
                      ? 'bg-white/15 text-white'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {ch.label}
                </button>
              ))}
            </div>
          </>
        )}

        {/* M4: 128x128 Handwired Neural Fluid Tank */}
        {stationId === 'M4' && (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => ctrl?.triggerMuseumFluidDrop(false)}
                className="flex items-center gap-1 px-2.5 py-1 bg-neutral-100 text-neutral-950 font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0"
              >
                <Droplets className="w-3.5 h-3.5" />
                <span>Drop Water</span>
              </button>

              <button
                type="button"
                onClick={() => ctrl?.triggerMuseumFluidDrop(true)}
                className="flex items-center gap-1 px-2.5 py-1 border border-rose-500/45 bg-rose-950/75 text-rose-100 hover:bg-rose-900/80 transition-colors whitespace-nowrap shrink-0"
              >
                <Droplets className="w-3.5 h-3.5" />
                <span>Blood Pulse</span>
              </button>

              <button
                type="button"
                onClick={() => ctrl?.clearMuseumFluid()}
                className="flex items-center gap-1 px-2.5 py-1 border border-white/12 text-neutral-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-neutral-300 whitespace-nowrap shrink-0">
                <span>Flood</span>
                <input
                  type="range"
                  aria-label="Fluid tank flood level"
                  min={0.1}
                  max={1.0}
                  step={0.02}
                  value={studio.museum.fluidFlood}
                  onChange={(e) =>
                    ctrl?.updateMuseumState({ fluidFlood: Number(e.target.value) })
                  }
                  className="cinema-scrubber w-24"
                />
              </label>
              <span className="font-screenplay text-[11px] text-neutral-400 hidden sm:inline whitespace-nowrap shrink-0">
                Click 3D tank to splash (Shift+Click for blood)
              </span>
            </div>
          </>
        )}

        {/* M5: Volumetric Eclipse Orb & Confused Crowd */}
        {stationId === 'M5' && (
          <>
            <label className="flex items-center gap-2 text-neutral-300 whitespace-nowrap shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-lime-300/80" />
              <span>Corona Density</span>
              <input
                type="range"
                aria-label="Eclipse corona density"
                min={0.2}
                max={1.6}
                step={0.02}
                value={studio.museum.eclipseDensity}
                onChange={(e) =>
                  ctrl?.updateMuseumState({ eclipseDensity: Number(e.target.value) })
                }
                className="cinema-scrubber w-32"
              />
              <span className="font-screenplay text-[11px] tabular-nums text-neutral-200 w-9">
                {studio.museum.eclipseDensity.toFixed(2)}
              </span>
            </label>

            <button
              type="button"
              onClick={() =>
                ctrl?.updateMuseumState({
                  crowdAttractOrbit: !studio.museum.crowdAttractOrbit,
                })
              }
              aria-pressed={studio.museum.crowdAttractOrbit}
              className={`px-2.5 py-1 border transition-colors whitespace-nowrap shrink-0 ${
                studio.museum.crowdAttractOrbit
                  ? 'bg-lime-950/80 border-lime-500/45 text-lime-100'
                  : 'border-white/12 text-neutral-300 hover:text-white'
              }`}
            >
              Orbit Attractor (10 Agents)
            </button>
          </>
        )}
      </div>
    </div>
  );
}
