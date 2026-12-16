import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { User, Box, Sparkles, Upload, RotateCcw, Dumbbell, Search } from 'lucide-react';
import type { FilmController } from '../filmApp';
import type { CharacterRigInspection } from '../characters';
import {
  ARKIT_52_BLENDSHAPES,
  ARKIT_FACIAL_PRESETS,
  type ArkitMorphTrack,
} from '../neural/facialRig';

interface CharacterStudioPanelProps {
  ctrl: FilmController | null;
  collidersDebug: boolean;
  onRefreshEditor: () => void;
  onStatus: (msg: string) => void;
}

const STUDIO_ACTORS: readonly { id: string; label: string }[] = [
  { id: 'justice_lady', label: 'Justice Lady (Hero)' },
  { id: 'cultist_crawler', label: 'Cultist — Crawler' },
  { id: 'cultist_walker', label: 'Cultist — Walker' },
  { id: 'cultist_sprinter', label: 'Cultist — Sprinter' },
  { id: 'cultist_weird', label: 'Cultist — Weird' },
  { id: 'cultist_finisher', label: 'Cultist — Finisher' },
  { id: 'cultist_relentless_a', label: 'Cultist — Relentless A' },
  { id: 'cultist_relentless_b', label: 'Cultist — Relentless B' },
  { id: 'cultist_witness', label: 'Cultist — Witness' },
];

const FACIAL_PRESET_BUTTONS: readonly { id: string; label: string }[] = [
  { id: 'neutral', label: 'Neutral' },
  { id: 'shot02_unfinished_smile', label: 'Shot 02 Smile' },
  { id: 'shot02_fear', label: 'Shot 02 Fear' },
  { id: 'shot09_38hz_scream', label: 'Shot 09 Scream' },
];

export default function CharacterStudioPanel({
  ctrl,
  collidersDebug,
  onRefreshEditor,
  onStatus,
}: CharacterStudioPanelProps) {
  const [actorId, setActorId] = useState<string>('justice_lady');
  const [inspection, setInspection] = useState<CharacterRigInspection | null>(null);
  const [arkitWeights, setArkitWeights] = useState<Record<string, number>>({});
  const [arkitFilter, setArkitFilter] = useState<string>('');
  const [uploadedTrackName, setUploadedTrackName] = useState<string>('');

  const refreshInspection = (targetActor = actorId) => {
    if (!ctrl) return;
    setInspection(ctrl.getCharacterRigInspection(targetActor));
  };

  useEffect(() => {
    refreshInspection(actorId);
  }, [ctrl, actorId]);

  const filteredArkit = useMemo(() => {
    const q = arkitFilter.trim().toLowerCase();
    if (!q) return ARKIT_52_BLENDSHAPES;
    return ARKIT_52_BLENDSHAPES.filter((name) => name.toLowerCase().includes(q));
  }, [arkitFilter]);

  const applyPreset = (presetId: string) => {
    const preset = ARKIT_FACIAL_PRESETS[presetId] ?? {};
    setArkitWeights({ ...preset });
    ctrl?.setArkitPreviewWeights(actorId, presetId === 'neutral' ? null : { ...preset });
    onStatus(`ARKit preset "${presetId}" -> ${actorId}`);
  };

  const updateBlendshape = (name: string, val: number) => {
    const next = { ...arkitWeights, [name]: val };
    setArkitWeights(next);
    ctrl?.setArkitPreviewWeights(actorId, next);
  };

  const handleFaceJsonUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !ctrl) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        fps?: number;
        channels?: string[];
        frames?: Array<{ time?: number; weights?: Record<string, number> } | number[]>;
      };
      if (typeof parsed.fps !== 'number' || !Array.isArray(parsed.frames)) {
        onStatus('Invalid face JSON: expected { fps, frames[] }');
        return;
      }
      const fps = Math.max(1, parsed.fps);
      const frames: ArkitMorphTrack['frames'][number][] = [];
      if (Array.isArray(parsed.channels)) {
        const channels = parsed.channels;
        for (let fi = 0; fi < parsed.frames.length; fi++) {
          const row = parsed.frames[fi];
          if (!Array.isArray(row)) continue;
          const weights: Record<string, number> = {};
          for (let ci = 0; ci < channels.length; ci++) {
            const v = row[ci];
            if (typeof v === 'number' && v !== 0) weights[channels[ci]] = v;
          }
          frames.push({ time: fi / fps, weights });
        }
      } else {
        for (let fi = 0; fi < parsed.frames.length; fi++) {
          const item = parsed.frames[fi];
          if (!item || Array.isArray(item)) continue;
          frames.push({
            time: typeof item.time === 'number' ? item.time : fi / fps,
            weights: item.weights ?? {},
          });
        }
      }
      const track: ArkitMorphTrack = { fps, frames };
      ctrl.setArkitFaceTrack(actorId, track);
      setUploadedTrackName(`${file.name} (${track.frames.length}f @ ${track.fps}fps)`);
      onStatus(`Loaded ARKit track ${file.name} onto ${actorId}`);
    } catch {
      onStatus('Failed to parse ARKit JSON file.');
    }
  };

  const updateSocketAxis = (
    socketName: string,
    currentOffset: [number, number, number],
    axis: 0 | 1 | 2,
    rawVal: string,
  ) => {
    const num = Number.parseFloat(rawVal);
    if (!Number.isFinite(num) || !ctrl) return;
    const next: [number, number, number] = [currentOffset[0], currentOffset[1], currentOffset[2]];
    next[axis] = num;
    ctrl.setCharacterSocketOffset(actorId, socketName, next);
    refreshInspection(actorId);
  };

  return (
    <div data-testid="charbaby-panel" className="p-3 space-y-3">
      {/* Header + Actor Selector */}
      <div className="space-y-2 border-b border-white/10 pb-2.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-screenplay uppercase tracking-wider text-neutral-200">
            <User className="w-3.5 h-3.5 text-neutral-400" />
            <span>CharBaby Director</span>
          </span>
          <button
            type="button"
            data-testid="charbaby-gym-btn"
            onClick={() => {
              ctrl?.setMode('gym');
              onStatus('Switched to Calibration Gym for turnaround QA');
            }}
            className="flex items-center gap-1 px-2 py-0.5 border border-white/20 bg-white/10 hover:bg-white/20 text-[10px] font-screenplay text-neutral-100 whitespace-nowrap"
          >
            <Dumbbell className="w-3 h-3" />
            <span>Preview in Gym</span>
          </button>
        </div>

        <select
          data-testid="charbaby-actor-select"
          value={actorId}
          onChange={(e) => setActorId(e.target.value)}
          className="w-full bg-black/75 border border-white/15 px-2 py-1 text-xs font-screenplay text-neutral-100 focus:border-white/40 focus:outline-none"
        >
          {STUDIO_ACTORS.map((a) => (
            <option key={a.id} value={a.id} className="bg-[#0b0b0e]">
              {a.label}
            </option>
          ))}
        </select>
      </div>

      {/* Rig & AutoCharacterHull Telemetry */}
      {inspection ? (
        <div className="space-y-2 border-b border-white/10 pb-2.5">
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="bg-black/50 border border-white/10 px-1.5 py-1.5">
              <div className="text-xs font-screenplay tabular-nums text-neutral-100">
                {inspection.boneCount}
              </div>
              <div className="text-[10px] font-screenplay text-neutral-500">ANNY Bones</div>
            </div>
            <div className="bg-black/50 border border-white/10 px-1.5 py-1.5">
              <div className="text-xs font-screenplay tabular-nums text-neutral-100">
                {inspection.capsuleCount}
              </div>
              <div className="text-[10px] font-screenplay text-neutral-500">Hull Caps</div>
            </div>
            <div className="bg-black/50 border border-white/10 px-1.5 py-1.5">
              <div className="text-xs font-screenplay tabular-nums text-neutral-100">
                {inspection.clipNames.length}
              </div>
              <div className="text-[10px] font-screenplay text-neutral-500">Clips</div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-screenplay text-neutral-400">
            <span>PhysSkin Cache</span>
            <span className={inspection.physSkinLoaded ? 'text-emerald-300' : 'text-neutral-500'}>
              {inspection.physSkinLoaded ? 'Loaded' : 'No-Op (Offline Ready)'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              ctrl?.setCollidersDebug(!collidersDebug);
              onRefreshEditor();
            }}
            className={`w-full flex items-center justify-between px-2.5 py-1 border text-[11px] font-screenplay transition-colors ${
              collidersDebug
                ? 'border-emerald-400/60 bg-emerald-950/50 text-emerald-200'
                : 'border-white/15 text-neutral-300 hover:bg-white/10'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5" />
              <span>Visualize AutoCharacterHull</span>
            </span>
            <span className="text-[10px]">{collidersDebug ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      ) : (
        <div className="text-xs font-screenplay text-neutral-500">
          Inspecting actor rig...
        </div>
      )}

      {/* Prop Socket Offsets */}
      {inspection && inspection.sockets.length > 0 && (
        <div className="space-y-2 border-b border-white/10 pb-2.5">
          <div className="text-[10px] font-screenplay uppercase tracking-wider text-neutral-400">
            Held Prop Sockets ({inspection.sockets.length})
          </div>
          {inspection.sockets.map((sock) => (
            <div key={sock.name} className="space-y-1 bg-black/45 border border-white/10 p-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-screenplay text-neutral-200">{sock.name}</span>
                <span className="text-[10px] font-screenplay text-neutral-500">{sock.boneName}</span>
              </div>
              <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-1 items-center">
                {([0, 1, 2] as const).map((axis) => (
                  <input
                    key={axis}
                    type="number"
                    step={0.01}
                    aria-label={`${sock.name} offset axis ${axis}`}
                    value={Number(sock.offset[axis].toFixed(3))}
                    onChange={(e) => updateSocketAxis(sock.name, sock.offset, axis, e.target.value)}
                    className="w-full bg-black/70 border border-white/12 px-1 py-0.5 text-[11px] font-screenplay tabular-nums text-neutral-100"
                  />
                ))}
                <button
                  type="button"
                  title="Reset socket offset"
                  onClick={() => {
                    ctrl?.setCharacterSocketOffset(actorId, sock.name, [0, 0, 0]);
                    refreshInspection(actorId);
                  }}
                  className="p-1 border border-white/12 text-neutral-400 hover:text-white"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 52-ARKit Facial Performance Controls */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1 text-[10px] font-screenplay uppercase tracking-wider text-neutral-300">
            <Sparkles className="w-3 h-3 text-neutral-400" />
            <span>ARKit-52 Facial Rig</span>
          </span>
          <label className="flex items-center gap-1 px-1.5 py-0.5 border border-white/15 bg-white/6 hover:bg-white/14 text-[10px] font-screenplay text-neutral-200 cursor-pointer">
            <Upload className="w-3 h-3" />
            <span>Face JSON</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleFaceJsonUpload(e)}
              className="hidden"
            />
          </label>
        </div>

        {uploadedTrackName && (
          <div className="text-[10px] font-screenplay text-emerald-300 truncate">
            Track: {uploadedTrackName}
          </div>
        )}

        <div className="grid grid-cols-2 gap-1">
          {FACIAL_PRESET_BUTTONS.map((p) => (
            <button
              key={p.id}
              type="button"
              data-testid={`arkit-preset-${p.id}`}
              onClick={() => applyPreset(p.id)}
              className="px-2 py-1 border border-white/15 bg-black/50 hover:bg-white/12 text-[10px] font-screenplay text-neutral-200 text-left truncate"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 bg-black/60 border border-white/12 px-2 py-1">
          <Search className="w-3 h-3 text-neutral-500 shrink-0" />
          <input
            type="text"
            value={arkitFilter}
            onChange={(e) => setArkitFilter(e.target.value)}
            placeholder="Filter 52 ARKit shapes..."
            className="w-full bg-transparent text-[11px] text-neutral-200 placeholder:text-neutral-600 focus:outline-none"
          />
        </div>

        <div className="max-h-[210px] overflow-y-auto space-y-1.5 pr-1">
          {filteredArkit.map((shape) => {
            const val = arkitWeights[shape] ?? 0;
            return (
              <div key={shape}>
                <div className="flex justify-between text-[10px] font-screenplay text-neutral-400">
                  <span className="truncate">{shape}</span>
                  <span className="tabular-nums text-neutral-200">{val.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={val}
                  onChange={(e) => updateBlendshape(shape, Number(e.target.value))}
                  className="cinema-scrubber w-full"
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
