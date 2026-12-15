import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Save,
  Play,
  Pause,
  Move,
  RotateCw,
  Maximize,
  Eye,
  EyeOff,
  Camera,
  X,
  Search,
  Layers,
  Sliders,
  Film,
  Sparkles,
  ArrowDownToLine,
  Box,
  User,
  Palette,
  Activity,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  EditorStateSnapshot,
  FilmController,
  FilmHudSnapshot,
  TransformGizmoMode,
} from '../filmApp';
import type { AppMode } from '../studio/studioRegistry';
import type { ValidationReport } from '../validator/rules';
import type { MotionBrickRecord, MotionBrickTrack } from '../engine/schema/timeline.schema';
import { BUILTIN_MOTION_PRESETS } from '../engine/animation/MotionBricksSystem';
import { formatTimecode } from '../timeline';
import CharacterStudioPanel from './CharacterStudioPanel';

const AssetStudioPanel = lazy(() => import('./AssetStudioPanel'));

type RightPanelTab = 'inspector' | 'characters' | 'assets';
type BottomDockTab = 'shots' | 'motionbricks';

const TRACK_META: readonly { id: MotionBrickTrack; label: string; colorClass: string }[] = [
  { id: 'full', label: 'Full Body', colorClass: 'border-slate-400/50 bg-slate-800/70 text-slate-100' },
  { id: 'lowerBody', label: 'Lower Body', colorClass: 'border-cyan-400/55 bg-cyan-950/75 text-cyan-100' },
  { id: 'torsoHead', label: 'Torso / Head', colorClass: 'border-amber-400/55 bg-amber-950/75 text-amber-100' },
  { id: 'leftArm', label: 'Left Arm', colorClass: 'border-emerald-400/55 bg-emerald-950/75 text-emerald-100' },
  { id: 'rightArm', label: 'Right Arm', colorClass: 'border-rose-400/55 bg-rose-950/75 text-rose-100' },
];

interface EditorOverlayProps {
  open: boolean;
  hud: FilmHudSnapshot;
  ctrl: FilmController | null;
  onClose: () => void;
}

const LOOKDEV_MODES: readonly { id: AppMode; label: string }[] = [
  { id: 'film', label: 'Film' },
  { id: 'gym', label: 'Gym' },
  { id: 'zoo', label: 'Zoo' },
  { id: 'museum', label: 'Museum' },
];

const GIZMO_MODES: readonly { id: TransformGizmoMode; label: string; keyHint: string; icon: typeof Move }[] = [
  { id: 'translate', label: 'Move', keyHint: 'W', icon: Move },
  { id: 'rotate', label: 'Rotate', keyHint: 'E', icon: RotateCw },
  { id: 'scale', label: 'Scale', keyHint: 'R', icon: Maximize },
];

export default function EditorOverlay({ open, hud, ctrl, onClose }: EditorOverlayProps) {
  const [snapshot, setSnapshot] = useState<EditorStateSnapshot | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [validationReport, setValidationReport] = useState<ValidationReport | null>(null);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [selectedShotCode, setSelectedShotCode] = useState<string>(hud.shotCode || '01');
  const [rightTab, setRightTab] = useState<RightPanelTab>('inspector');
  const [bottomTab, setBottomTab] = useState<BottomDockTab>('shots');
  const [brickActorFilter, setBrickActorFilter] = useState<string>('justice_lady');
  const [selectedBrickId, setSelectedBrickId] = useState<string | null>(null);

  const refreshEditorState = () => {
    if (!ctrl) return;
    setSnapshot(ctrl.getEditorState());
  };

  useEffect(() => {
    if (!open || !ctrl) return;
    refreshEditorState();
    setValidationReport(ctrl.runLiveValidation());
  }, [open, ctrl, hud.mode, hud.shotCode]);

  useEffect(() => {
    if (!open || !ctrl || !hud.playing) return;
    const interval = window.setInterval(refreshEditorState, 500);
    return () => window.clearInterval(interval);
  }, [open, ctrl, hud.playing]);

  useEffect(() => {
    if (open && hud.shotCode) {
      setSelectedShotCode(hud.shotCode);
    }
  }, [open, hud.shotCode]);

  const filteredEntities = useMemo(() => {
    if (!snapshot) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return snapshot.entities;
    return snapshot.entities.filter(
      (e) =>
        e.id.toLowerCase().includes(q) ||
        e.name.toLowerCase().includes(q) ||
        e.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [snapshot, searchQuery]);

  if (!open) return null;

  const selectedEntity = snapshot?.entities.find((e) => e.id === snapshot.selectedEntityId) ?? null;
  const activeShot = snapshot?.shots.find((s) => s.code === selectedShotCode) ?? snapshot?.shots[0] ?? null;
  const activeShotTrack = snapshot?.cameraTracks.find((t) => t.shotCode === activeShot?.code) ?? null;
  const activeShotFov = activeShotTrack?.keyframes[0]?.fov ?? 45;
  const activeShotDof = snapshot?.surfaceLook.dofBlur ?? 0;

  const handleValidate = () => {
    if (!ctrl) return;
    const report = ctrl.runLiveValidation();
    setValidationReport(report);
    setDiagnosticsOpen(true);
  };

  const handleSave = async () => {
    if (!ctrl || saving) return;
    setSaving(true);
    setSaveStatus('Saving...');
    try {
      const res = await ctrl.saveProjectJson();
      setSaveStatus(res.ok ? `Saved (${res.savedFiles.length} files)` : `Failed: ${res.message}`);
      setValidationReport(ctrl.runLiveValidation());
    } finally {
      setSaving(false);
    }
  };

  const updateTransformField = (
    axis: 0 | 1 | 2,
    field: 'position' | 'rotation' | 'scale',
    rawVal: string,
  ) => {
    if (!ctrl || !selectedEntity) return;
    const num = Number.parseFloat(rawVal);
    if (!Number.isFinite(num)) return;
    const cur = selectedEntity.components.transform ?? {
      position: [0, 0, 0] as [number, number, number],
      rotation: [0, 0, 0] as [number, number, number],
      scale: [1, 1, 1] as [number, number, number],
    };
    const next = {
      position: [...cur.position] as [number, number, number],
      rotation: [...cur.rotation] as [number, number, number],
      scale: [...cur.scale] as [number, number, number],
    };
    next[field][axis] = num;
    ctrl.patchEntityTransform(selectedEntity.id, next);
    refreshEditorState();
  };

  return (
    <div
      data-testid="studio-editor-overlay"
      className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between text-neutral-100 select-none"
    >
      {/* ── TOP STUDIO TOOLBAR ────────────────────────────────────────────── */}
      <div className="pointer-events-auto flex items-center justify-between gap-3 bg-[#09090b]/94 border-b border-white/12 px-3 py-2">
        {/* Left: Engine Title + Project ID + Validate + Save */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-monument text-xs tracking-[0.2em] text-neutral-100 whitespace-nowrap">
            NARAH STUDIO
          </span>
          <span className="text-neutral-600 text-xs">·</span>
          <span className="font-screenplay text-[11px] text-neutral-400 whitespace-nowrap">
            {hud.projectId}
          </span>

          <button
            type="button"
            data-testid="editor-validate-btn"
            onClick={handleValidate}
            className={`ml-2 flex items-center gap-1.5 px-2.5 py-1 border text-xs font-screenplay transition-colors whitespace-nowrap shrink-0 ${
              validationReport && validationReport.errorCount > 0
                ? 'border-red-500/60 bg-red-950/50 text-red-200 hover:bg-red-950/80'
                : 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200 hover:bg-emerald-950/60'
            }`}
          >
            {validationReport && validationReport.errorCount > 0 ? (
              <AlertTriangle className="w-3.5 h-3.5" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span className="tabular-nums">
              Validate ({validationReport?.errorCount ?? 0} Errors
              {validationReport && validationReport.warningCount > 0
                ? ` · ${validationReport.warningCount} Warn`
                : ''}
              )
            </span>
          </button>

          <button
            type="button"
            data-testid="editor-save-btn"
            disabled={saving}
            onClick={() => void handleSave()}
            className="flex items-center gap-1.5 px-2.5 py-1 border border-white/20 bg-white/10 hover:bg-white/18 text-xs font-screenplay text-neutral-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save JSON</span>
          </button>

          {saveStatus && (
            <span
              data-testid="editor-save-status"
              className="text-[11px] font-screenplay text-neutral-300 whitespace-nowrap"
            >
              {saveStatus}
            </span>
          )}
        </div>

        {/* Center: Play/Pause + Transform Gizmo Modes (W/E/R) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => ctrl?.togglePlay()}
            className="flex items-center gap-1 px-2.5 py-1 bg-neutral-100 text-neutral-950 text-xs font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0"
          >
            {hud.playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{hud.playing ? 'Pause' : 'Play'}</span>
          </button>

          <div className="flex items-center border border-white/12 bg-black/50">
            {GIZMO_MODES.map((g) => {
              const Icon = g.icon;
              const active = (snapshot?.transformMode ?? 'translate') === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  data-testid={`gizmo-mode-${g.id}`}
                  onClick={() => {
                    ctrl?.setTransformMode(g.id);
                    refreshEditorState();
                  }}
                  title={`${g.label} Gizmo [${g.keyHint}]`}
                  className={`flex items-center gap-1 px-2 py-1 text-[11px] font-screenplay transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white/18 text-white'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{g.label}</span>
                  <span className="text-[10px] text-neutral-500">[{g.keyHint}]</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Lookdev Mode Switcher (Film | Gym | Zoo | Museum) + Close */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center border border-white/12 bg-black/50">
            {LOOKDEV_MODES.map((m) => {
              const active = hud.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`editor-mode-${m.id}`}
                  onClick={() => ctrl?.setMode(m.id)}
                  className={`px-2.5 py-1 text-[11px] font-screenplay transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white/18 text-neutral-100'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/5'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="editor-close-btn"
            onClick={onClose}
            title="Close Studio Editor [F1]"
            className="flex items-center gap-1 px-2 py-1 border border-white/15 text-xs text-neutral-300 hover:text-white hover:border-white/35 transition-colors whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>[F1]</span>
          </button>
        </div>
      </div>

      {/* ── MIDDLE WORKSPACE: LEFT HIERARCHY | TRANSPARENT VIEWPORT | RIGHT INSPECTOR ── */}
      <div className="flex-1 min-h-0 flex items-stretch justify-between overflow-hidden">
        {/* LEFT PANEL: Scene Hierarchy & Prefabs */}
        <aside className="pointer-events-auto w-[264px] bg-[#09090b]/90 border-r border-white/12 flex flex-col min-h-0">
          <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-screenplay tracking-wider text-neutral-200 uppercase">
              <Layers className="w-3.5 h-3.5 text-neutral-400" />
              <span>Hierarchy</span>
            </div>
            <span className="text-[11px] font-screenplay tabular-nums text-neutral-500">
              {snapshot?.entities.length ?? 0} entities
            </span>
          </div>

          <div className="px-2.5 py-2 border-b border-white/10">
            <div className="flex items-center gap-1.5 bg-black/60 border border-white/12 px-2 py-1">
              <Search className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter entities or tags..."
                className="w-full bg-transparent text-xs text-neutral-200 placeholder:text-neutral-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/5">
            {filteredEntities.map((ent) => {
              const selected = snapshot?.selectedEntityId === ent.id;
              return (
                <div
                  key={ent.id}
                  data-testid={`hierarchy-item-${ent.id}`}
                  className={`flex items-center justify-between gap-1 px-2.5 py-1.5 cursor-pointer transition-colors ${
                    selected ? 'bg-white/14 text-white' : 'text-neutral-300 hover:bg-white/6'
                  }`}
                  onClick={() => {
                    ctrl?.selectEditorEntity(ent.id);
                    refreshEditorState();
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs truncate font-medium">{ent.name}</div>
                    <div className="text-[10px] font-screenplay text-neutral-500 truncate">
                      {ent.id}
                      {ent.boundToScene ? ' · 3D' : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Toggle visibility for ${ent.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      ctrl?.toggleEntityVisible(ent.id);
                      refreshEditorState();
                    }}
                    className="p-1 text-neutral-400 hover:text-white shrink-0"
                  >
                    {ent.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-neutral-600" />}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Prefabs Drawer */}
          {snapshot && snapshot.prefabIds.length > 0 && (
            <div className="border-t border-white/12 px-3 py-2 bg-black/40">
              <div className="text-[10px] font-screenplay uppercase tracking-wider text-neutral-500 mb-1">
                Prefabs ({snapshot.prefabIds.length})
              </div>
              <div className="space-y-0.5">
                {snapshot.prefabIds.map((pid) => (
                  <div key={pid} className="text-[11px] font-screenplay text-neutral-400 truncate">
                    {pid}
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* CENTER VIEWPORT PASS-THROUGH (Canvas & TransformControls Gizmo stay 100% interactive!) */}
        <div className="flex-1 relative pointer-events-none">
          {diagnosticsOpen && validationReport && (
            <div
              data-testid="editor-diagnostics-panel"
              className="pointer-events-auto absolute top-3 left-3 right-3 max-h-[220px] overflow-y-auto bg-[#0b0b0d]/96 border border-white/18 p-3"
            >
              <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-white/10">
                <div className="text-xs font-screenplay text-neutral-200 tabular-nums">
                  Static Validator ({validationReport.rulesCatalogCount} rules · {validationReport.corridorFramesAudited} corridor frames audited)
                </div>
                <button
                  type="button"
                  onClick={() => setDiagnosticsOpen(false)}
                  className="text-neutral-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {validationReport.diagnostics.length === 0 ? (
                <div className="text-xs font-screenplay text-emerald-300">
                  All checks passed — 0 errors, 0 warnings.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {validationReport.diagnostics.map((d, idx) => (
                    <div key={`${d.code}-${idx}`} className="text-[11px] font-screenplay border-l-2 pl-2 border-white/20">
                      <div className={d.severity === 'error' ? 'text-red-300' : 'text-amber-300'}>
                        {d.code} · {d.file}
                        {d.entityId ? ` · #${d.entityId}` : ''} — {d.message}
                      </div>
                      <div className="text-neutral-500">{d.fixHint}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT PANEL: Live Inspector | Characters (CharBaby) | Lazy Asset Studio */}
        <aside className="pointer-events-auto w-[324px] bg-[#09090b]/94 border-l border-white/12 flex flex-col min-h-0 overflow-y-auto">
          <div className="grid grid-cols-3 border-b border-white/12 bg-black/60 shrink-0">
            <button
              type="button"
              data-testid="editor-tab-inspector"
              onClick={() => setRightTab('inspector')}
              className={`flex items-center justify-center gap-1 py-2 text-[11px] font-screenplay border-b-2 transition-colors whitespace-nowrap ${
                rightTab === 'inspector'
                  ? 'border-white text-white bg-white/10'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Sliders className="w-3 h-3" />
              <span>Inspector</span>
            </button>
            <button
              type="button"
              data-testid="editor-tab-characters"
              onClick={() => setRightTab('characters')}
              className={`flex items-center justify-center gap-1 py-2 text-[11px] font-screenplay border-b-2 transition-colors whitespace-nowrap ${
                rightTab === 'characters'
                  ? 'border-white text-white bg-white/10'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <User className="w-3 h-3" />
              <span>Characters</span>
            </button>
            <button
              type="button"
              data-testid="editor-tab-assets"
              onClick={() => setRightTab('assets')}
              className={`flex items-center justify-center gap-1 py-2 text-[11px] font-screenplay border-b-2 transition-colors whitespace-nowrap ${
                rightTab === 'assets'
                  ? 'border-white text-white bg-white/10'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Palette className="w-3 h-3" />
              <span>Asset Studio</span>
            </button>
          </div>

          {rightTab === 'characters' && (
            <CharacterStudioPanel
              ctrl={ctrl}
              collidersDebug={snapshot?.collidersDebug ?? false}
              onRefreshEditor={refreshEditorState}
              onStatus={setSaveStatus}
            />
          )}

          {rightTab === 'assets' && (
            <Suspense
              fallback={
                <div className="p-3 text-xs font-screenplay text-neutral-500">
                  Loading lazy Asset Studio...
                </div>
              }
            >
              <AssetStudioPanel
                projectId={hud.projectId}
                selectedEntityId={snapshot?.selectedEntityId ?? null}
                ctrl={ctrl}
                onStatus={setSaveStatus}
              />
            </Suspense>
          )}

          {rightTab === 'inspector' && (
            <>

          {/* Section 1: Global Surface Relief, Kaayi & GI Controls */}
          <div className="p-3 border-b border-white/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-screenplay uppercase tracking-wider text-neutral-300">
                Material & GI Lookdev
              </span>
              <span className="text-[10px] font-screenplay text-neutral-500">
                256² NTC · 4B-GI
              </span>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-screenplay text-neutral-400 mb-0.5">
                <span>Micro-Detail Relief</span>
                <span className="tabular-nums text-neutral-200">
                  {(snapshot?.surfaceLook.microDetail ?? 1).toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                data-testid="slider-micro-detail"
                min={0}
                max={2.4}
                step={0.05}
                value={snapshot?.surfaceLook.microDetail ?? 1}
                onChange={(e) => {
                  ctrl?.setSurfaceLookUniforms({ microDetail: Number(e.target.value) });
                  refreshEditorState();
                }}
                className="cinema-scrubber w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-screenplay text-neutral-400 mb-0.5">
                <span>Kaayi Moss Coverage</span>
                <span className="tabular-nums text-neutral-200">
                  {(snapshot?.surfaceLook.kaayiCoverage ?? 1).toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                data-testid="slider-kaayi-coverage"
                min={0}
                max={2.5}
                step={0.05}
                value={snapshot?.surfaceLook.kaayiCoverage ?? 1}
                onChange={(e) => {
                  ctrl?.setSurfaceLookUniforms({ kaayiCoverage: Number(e.target.value) });
                  refreshEditorState();
                }}
                className="cinema-scrubber w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-screenplay text-neutral-400 mb-0.5">
                <span>Wear & Roughness Contrast</span>
                <span className="tabular-nums text-neutral-200">
                  {(snapshot?.surfaceLook.wearContrast ?? 1).toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                data-testid="slider-wear-contrast"
                min={0}
                max={2.2}
                step={0.05}
                value={snapshot?.surfaceLook.wearContrast ?? 1}
                onChange={(e) => {
                  ctrl?.setSurfaceLookUniforms({ wearContrast: Number(e.target.value) });
                  refreshEditorState();
                }}
                className="cinema-scrubber w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-screenplay text-neutral-400 mb-0.5">
                <span>GI Bounce Intensity</span>
                <span className="tabular-nums text-neutral-200">
                  {(snapshot?.surfaceLook.giIntensity ?? 1).toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                data-testid="slider-gi-intensity"
                min={0}
                max={2.4}
                step={0.05}
                value={snapshot?.surfaceLook.giIntensity ?? 1}
                onChange={(e) => {
                  ctrl?.setSurfaceLookUniforms({ giIntensity: Number(e.target.value) });
                  refreshEditorState();
                }}
                className="cinema-scrubber w-full"
              />
            </div>

            <div className="flex items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => ctrl?.toggleNeuralPbr()}
                className={`flex-1 px-2 py-1 border text-[11px] font-screenplay transition-colors whitespace-nowrap ${
                  hud.neuralPbrEnabled
                    ? 'border-white/35 bg-white/12 text-white'
                    : 'border-white/12 text-neutral-400 hover:text-neutral-200'
                }`}
              >
                [N] {hud.neuralPbrEnabled ? 'NTC + Neural' : 'Classic PBR'}
              </button>
              <button
                type="button"
                onClick={() => ctrl?.cycleDebugMode()}
                className="flex-1 px-2 py-1 border border-white/15 text-[11px] font-screenplay text-neutral-200 hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                [I] {hud.debugMode === 0 ? 'Cinema' : hud.debugMode === 1 ? 'Raw GI' : 'NTC Normals'}
              </button>
            </div>

            <button
              type="button"
              data-testid="editor-colliders-btn"
              onClick={() => {
                const next = !(snapshot?.collidersDebug ?? false);
                ctrl?.setCollidersDebug(next);
                refreshEditorState();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1 border text-[11px] font-screenplay transition-colors whitespace-nowrap ${
                snapshot?.collidersDebug
                  ? 'border-emerald-400/60 bg-emerald-950/50 text-emerald-200'
                  : 'border-white/15 text-neutral-300 hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5" />
                <span>Colliders &amp; Hulls</span>
              </span>
              <span className="text-[10px] tabular-nums">
                {snapshot?.collidersDebug ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Section 2: Selected Entity Inspector */}
          {selectedEntity ? (
            <div className="p-3 space-y-3">
              <div className="border-b border-white/10 pb-2">
                <div className="text-xs font-medium text-neutral-100">{selectedEntity.name}</div>
                <div className="text-[10px] font-screenplay text-neutral-500">
                  #{selectedEntity.id} · {selectedEntity.boundToScene ? 'Gizmo Bound' : 'Data Entity'}
                </div>
              </div>

              {/* Transform Editor */}
              {selectedEntity.components.transform && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-screenplay uppercase tracking-wider text-neutral-400">
                      Transform (SI Meters / Rad)
                    </span>
                    <button
                      type="button"
                      data-testid="editor-snap-surface-btn"
                      title="Drop flush onto physical set surface beneath [End]"
                      onClick={() => {
                        const snapRes = ctrl?.snapSelectedToSurface();
                        if (snapRes?.snapped) {
                          setSaveStatus(`Snapped to ${snapRes.surfaceLabel ?? 'surface'} (y=${snapRes.y.toFixed(2)}m)`);
                        } else {
                          setSaveStatus('No surface beneath entity');
                        }
                        refreshEditorState();
                      }}
                      className="flex items-center gap-1 px-1.5 py-0.5 border border-cyan-500/40 bg-cyan-950/35 text-[10px] font-screenplay text-cyan-200 hover:bg-cyan-950/70 transition-colors whitespace-nowrap"
                    >
                      <ArrowDownToLine className="w-3 h-3" />
                      <span>Snap [End]</span>
                    </button>
                  </div>
                  {(['position', 'rotation', 'scale'] as const).map((field) => {
                    const vec = selectedEntity.components.transform![field];
                    return (
                      <div key={field} className="grid grid-cols-[54px_1fr_1fr_1fr] items-center gap-1">
                        <span className="text-[10px] font-screenplay text-neutral-500 uppercase">
                          {field.slice(0, 3)}
                        </span>
                        {([0, 1, 2] as const).map((axis) => (
                          <input
                            key={axis}
                            type="number"
                            step={field === 'position' ? 0.1 : 0.05}
                            value={Number(vec[axis].toFixed(2))}
                            onChange={(e) => updateTransformField(axis, field, e.target.value)}
                            className="w-full bg-black/60 border border-white/12 px-1.5 py-0.5 text-[11px] font-screenplay tabular-nums text-neutral-100 focus:border-white/40 focus:outline-none"
                          />
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Light Component Editor */}
              {selectedEntity.components.light && (
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <div className="text-[10px] font-screenplay uppercase tracking-wider text-neutral-400">
                    Light ({selectedEntity.components.light.kind})
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-neutral-400">Color</span>
                    <input
                      type="color"
                      value={selectedEntity.components.light.color}
                      onChange={(e) => {
                        ctrl?.patchEntityLight(selectedEntity.id, { color: e.target.value });
                        refreshEditorState();
                      }}
                      className="w-12 h-6 bg-transparent border border-white/20 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] font-screenplay text-neutral-400 mb-0.5">
                      <span>Intensity</span>
                      <span className="tabular-nums text-neutral-200">
                        {selectedEntity.components.light.intensity.toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={200}
                      step={0.5}
                      value={selectedEntity.components.light.intensity}
                      onChange={(e) => {
                        ctrl?.patchEntityLight(selectedEntity.id, { intensity: Number(e.target.value) });
                        refreshEditorState();
                      }}
                      className="cinema-scrubber w-full"
                    />
                  </div>
                </div>
              )}

              {/* Grade Volume Component Editor */}
              {selectedEntity.components.gradeVolume && (
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <div className="text-[10px] font-screenplay uppercase tracking-wider text-neutral-400">
                    Grade Volume (Act {selectedEntity.components.gradeVolume.act})
                  </div>
                  {(
                    [
                      ['monochrome', 0, 1],
                      ['mossSplit', 0, 1],
                      ['crimsonBleed', 0, 1],
                      ['exposure', 0.4, 2.2],
                      ['vignette', 0, 1],
                    ] as const
                  ).map(([key, min, max]) => {
                    const val = selectedEntity.components.gradeVolume![key];
                    return (
                      <div key={key}>
                        <div className="flex justify-between text-[11px] font-screenplay text-neutral-400 mb-0.5">
                          <span>{key}</span>
                          <span className="tabular-nums text-neutral-200">{val.toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min={min}
                          max={max}
                          step={0.02}
                          value={val}
                          onChange={(e) => {
                            ctrl?.patchEntityGrade(selectedEntity.id, { [key]: Number(e.target.value) });
                            refreshEditorState();
                          }}
                          className="cinema-scrubber w-full"
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Splat3D Component Editor */}
              {selectedEntity.components.splat3d && (
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-1.5 text-[10px] font-screenplay uppercase tracking-wider text-neutral-400">
                    <Sparkles className="w-3 h-3" />
                    <span>3D Gaussian Splat ({selectedEntity.components.splat3d.format})</span>
                  </div>
                  <div className="text-[11px] font-screenplay text-neutral-400 truncate">
                    {selectedEntity.components.splat3d.src}
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] font-screenplay text-neutral-400 mb-0.5">
                      <span>Opacity</span>
                      <span className="tabular-nums text-neutral-200">
                        {selectedEntity.components.splat3d.opacity.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={selectedEntity.components.splat3d.opacity}
                      onChange={(e) => {
                        ctrl?.patchEntitySplat(selectedEntity.id, { opacity: Number(e.target.value) });
                        refreshEditorState();
                      }}
                      className="cinema-scrubber w-full"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-screenplay text-neutral-400">
                    <span>Up-Axis</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next =
                          selectedEntity.components.splat3d!.coordinateSystem === 'y-up' ? 'z-up' : 'y-up';
                        ctrl?.patchEntitySplat(selectedEntity.id, { coordinateSystem: next });
                        refreshEditorState();
                      }}
                      className="px-2 py-0.5 border border-white/15 text-neutral-200 hover:bg-white/10"
                    >
                      {selectedEntity.components.splat3d.coordinateSystem}
                    </button>
                  </div>
                </div>
              )}

              {/* Attached Components Summary */}
              <div className="pt-2 border-t border-white/10">
                <div className="text-[10px] font-screenplay uppercase tracking-wider text-neutral-500 mb-1">
                  Attached Components
                </div>
                <div className="text-[11px] font-screenplay text-neutral-400 leading-relaxed">
                  {Object.keys(selectedEntity.components).join(' · ')}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 text-xs font-screenplay text-neutral-500">
              Select any entity in the Scene Hierarchy to inspect components and attach the 3D Transform gizmo.
            </div>
          )}
            </>
          )}
        </aside>
      </div>

      {/* ── BOTTOM PANEL: NLE SHOTS TIMELINE & COMPOSABLE MOTIONBRICKS DOCK ── */}
      <div className="pointer-events-auto bg-[#09090b]/95 border-t border-white/12 px-3 py-2">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2">
            <div className="flex items-center border border-white/12 bg-black/60">
              <button
                type="button"
                data-testid="bottom-tab-shots"
                onClick={() => setBottomTab('shots')}
                className={`flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-screenplay transition-colors ${
                  bottomTab === 'shots'
                    ? 'bg-white/18 text-white'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Film className="w-3 h-3" />
                <span>Shots ({snapshot?.shots.length ?? hud.shots.length})</span>
              </button>
              <button
                type="button"
                data-testid="bottom-tab-motionbricks"
                onClick={() => setBottomTab('motionbricks')}
                className={`flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-screenplay transition-colors ${
                  bottomTab === 'motionbricks'
                    ? 'bg-white/18 text-white'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Activity className="w-3 h-3" />
                <span>MotionBricks ({snapshot?.motionBricks.length ?? 0})</span>
              </button>
            </div>

            <span className="text-[11px] font-screenplay tabular-nums text-neutral-400">
              {formatTimecode(hud.time)} / {formatTimecode(hud.duration)}
            </span>
          </div>

          {bottomTab === 'shots' && activeShot && (
            <div className="flex items-center gap-2 text-[11px] font-screenplay">
              <span className="text-neutral-300">
                Shot {activeShot.code}: {activeShot.title}
              </span>
              <label className="flex items-center gap-1 text-neutral-500">
                <span>Start</span>
                <input
                  type="number"
                  step={0.5}
                  value={activeShot.start}
                  onChange={(e) => {
                    ctrl?.updateTimelineShot(activeShot.code, { start: Number(e.target.value) });
                    refreshEditorState();
                  }}
                  className="w-14 bg-black/60 border border-white/12 px-1 py-0.5 text-neutral-100 tabular-nums"
                />
              </label>
              <label className="flex items-center gap-1 text-neutral-500">
                <span>End</span>
                <input
                  type="number"
                  step={0.5}
                  value={activeShot.end}
                  onChange={(e) => {
                    ctrl?.updateTimelineShot(activeShot.code, { end: Number(e.target.value) });
                    refreshEditorState();
                  }}
                  className="w-14 bg-black/60 border border-white/12 px-1 py-0.5 text-neutral-100 tabular-nums"
                />
              </label>
              <label className="flex items-center gap-1 text-neutral-500">
                <span>FOV</span>
                <input
                  type="number"
                  min={15}
                  max={105}
                  step={1}
                  value={Math.round(activeShotFov)}
                  onChange={(e) => {
                    ctrl?.updateTimelineShot(activeShot.code, { fov: Number(e.target.value) });
                    refreshEditorState();
                  }}
                  className="w-12 bg-black/60 border border-white/12 px-1 py-0.5 text-neutral-100 tabular-nums"
                />
              </label>
              <label className="flex items-center gap-1 text-neutral-500">
                <span>DOF</span>
                <input
                  type="number"
                  min={0}
                  max={1}
                  step={0.05}
                  value={Number(activeShotDof.toFixed(2))}
                  onChange={(e) => {
                    ctrl?.updateTimelineShot(activeShot.code, { dofBlur: Number(e.target.value) });
                    refreshEditorState();
                  }}
                  className="w-12 bg-black/60 border border-white/12 px-1 py-0.5 text-neutral-100 tabular-nums"
                />
              </label>
              <button
                type="button"
                data-testid="capture-camera-shot-btn"
                onClick={() => {
                  ctrl?.captureCameraToShot(activeShot.code);
                  setSaveStatus(`Captured camera -> Shot ${activeShot.code}`);
                  refreshEditorState();
                }}
                className="flex items-center gap-1 px-2 py-0.5 border border-white/20 bg-white/10 hover:bg-white/20 text-neutral-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Camera className="w-3 h-3" />
                <span>Capture Camera to Shot</span>
              </button>
            </div>
          )}

          {bottomTab === 'motionbricks' && (() => {
            const allBricks = snapshot?.motionBricks ?? [];
            const actors = Array.from(
              new Set(['justice_lady', ...allBricks.map((b) => b.actorId)]),
            );
            const selectedBrick =
              allBricks.find((b) => b.id === selectedBrickId) ??
              allBricks.find((b) => b.actorId === brickActorFilter) ??
              null;

            const patchSelected = (patch: Partial<MotionBrickRecord>) => {
              if (!ctrl || !selectedBrick) return;
              ctrl.upsertMotionBrick({ ...selectedBrick, ...patch });
              refreshEditorState();
            };

            return (
              <div className="flex items-center gap-2 text-[11px] font-screenplay overflow-x-auto">
                <select
                  data-testid="motionbricks-actor-select"
                  value={brickActorFilter}
                  onChange={(e) => {
                    setBrickActorFilter(e.target.value);
                    setSelectedBrickId(null);
                  }}
                  className="bg-black/75 border border-white/15 px-1.5 py-0.5 text-[11px] text-neutral-100"
                >
                  {actors.map((a) => (
                    <option key={a} value={a} className="bg-[#0b0b0e]">
                      {a}
                    </option>
                  ))}
                </select>

                {selectedBrick && (
                  <>
                    <span className="text-neutral-300 truncate max-w-[140px]" title={selectedBrick.id}>
                      {selectedBrick.id}
                    </span>
                    <label className="flex items-center gap-1 text-neutral-500">
                      <span>Src</span>
                      <select
                        value={selectedBrick.source}
                        onChange={(e) => patchSelected({ source: e.target.value })}
                        className="bg-black/70 border border-white/12 px-1 py-0.5 text-neutral-100"
                      >
                        {!BUILTIN_MOTION_PRESETS.has(selectedBrick.source) && (
                          <option value={selectedBrick.source} className="bg-[#0b0b0e]">
                            {selectedBrick.source}
                          </option>
                        )}
                        {Array.from(BUILTIN_MOTION_PRESETS).map((p) => (
                          <option key={p} value={p} className="bg-[#0b0b0e]">
                            {p}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center gap-1 text-neutral-500">
                      <span>In</span>
                      <input
                        type="number"
                        step={0.5}
                        value={selectedBrick.startT}
                        onChange={(e) => patchSelected({ startT: Math.max(0, Number(e.target.value)) })}
                        className="w-12 bg-black/60 border border-white/12 px-1 py-0.5 text-neutral-100 tabular-nums"
                      />
                    </label>
                    <label className="flex items-center gap-1 text-neutral-500">
                      <span>Out</span>
                      <input
                        type="number"
                        step={0.5}
                        value={selectedBrick.endT}
                        onChange={(e) =>
                          patchSelected({
                            endT: Math.min(hud.duration, Math.max(selectedBrick.startT + 0.5, Number(e.target.value))),
                          })
                        }
                        className="w-12 bg-black/60 border border-white/12 px-1 py-0.5 text-neutral-100 tabular-nums"
                      />
                    </label>
                    <label className="flex items-center gap-1 text-neutral-500">
                      <span>Wt</span>
                      <input
                        type="number"
                        min={0}
                        max={1}
                        step={0.05}
                        value={selectedBrick.weight}
                        onChange={(e) =>
                          patchSelected({ weight: Math.max(0, Math.min(1, Number(e.target.value))) })
                        }
                        className="w-12 bg-black/60 border border-white/12 px-1 py-0.5 text-neutral-100 tabular-nums"
                      />
                    </label>
                    <button
                      type="button"
                      data-testid="motionbrick-toggle-enabled"
                      onClick={() => patchSelected({ enabled: !selectedBrick.enabled })}
                      className={`px-2 py-0.5 border text-[10px] ${
                        selectedBrick.enabled
                          ? 'border-emerald-400/50 bg-emerald-950/50 text-emerald-200'
                          : 'border-white/15 bg-black/60 text-neutral-500'
                      }`}
                    >
                      {selectedBrick.enabled ? 'ON' : 'MUTED'}
                    </button>
                    <button
                      type="button"
                      title="Delete selected MotionBrick"
                      onClick={() => {
                        ctrl?.deleteMotionBrick(selectedBrick.id);
                        setSelectedBrickId(null);
                        refreshEditorState();
                      }}
                      className="p-1 border border-white/12 text-neutral-400 hover:text-red-300"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  data-testid="motionbrick-add-btn"
                  onClick={() => {
                    if (!ctrl) return;
                    const startT = Number(Math.max(0, hud.time).toFixed(1));
                    const endT = Number(Math.min(hud.duration, startT + 8).toFixed(1));
                    const id = `${brickActorFilter}_brick_${Date.now().toString().slice(-4)}`;
                    ctrl.upsertMotionBrick({
                      id,
                      actorId: brickActorFilter,
                      track: 'rightArm',
                      source: 'point_eclipse',
                      prompt: 'Director layered gesture brick',
                      startT,
                      endT: Math.max(startT + 1, endT),
                      easeIn: 0.4,
                      easeOut: 0.4,
                      weight: 1,
                      loop: false,
                      speed: 1,
                      enabled: true,
                    });
                    setSelectedBrickId(id);
                    setSaveStatus(`Added MotionBrick ${id}`);
                    refreshEditorState();
                  }}
                  className="flex items-center gap-1 px-2 py-0.5 border border-white/20 bg-white/10 hover:bg-white/20 text-neutral-100 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Brick</span>
                </button>
              </div>
            );
          })()}
        </div>

        {/* Shot Track Strip OR Multi-Track Composable MotionBricks Lanes */}
        {bottomTab === 'shots' ? (
          <div className="flex items-stretch gap-0.5 h-8 mb-1.5">
            {(snapshot?.shots ?? hud.shots).map((shot) => {
              const widthPct = ((shot.end - shot.start) / Math.max(hud.duration, 1)) * 100;
              const isActive = hud.shotCode === shot.code;
              const isSelected = activeShot?.code === shot.code;
              return (
                <button
                  key={shot.code}
                  type="button"
                  style={{ width: `${widthPct}%` }}
                  onClick={() => {
                    setSelectedShotCode(shot.code);
                    ctrl?.seek(shot.start + 0.15);
                  }}
                  title={`Shot ${shot.code}: ${shot.title} (${shot.start}s–${shot.end}s)`}
                  className={`px-1.5 text-left border transition-colors overflow-hidden ${
                    isSelected
                      ? 'border-white/50 bg-white/18 text-white'
                      : isActive
                        ? 'border-white/25 bg-white/10 text-neutral-200'
                        : 'border-white/10 bg-black/55 text-neutral-400 hover:bg-white/8 hover:text-neutral-200'
                  }`}
                >
                  <div className="text-[10px] font-screenplay tabular-nums truncate">
                    {shot.code} · {shot.title}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div data-testid="motionbricks-lanes" className="space-y-1 mb-1.5">
            {TRACK_META.map((lane) => {
              const laneBricks = (snapshot?.motionBricks ?? []).filter(
                (b) => b.actorId === brickActorFilter && b.track === lane.id,
              );
              return (
                <div key={lane.id} className="grid grid-cols-[92px_1fr] items-center gap-1.5">
                  <span className="text-[10px] font-screenplay text-neutral-400 truncate">
                    {lane.label}
                  </span>
                  <div className="relative h-5 bg-black/60 border border-white/10 overflow-hidden">
                    {/* Playhead indicator */}
                    <div
                      style={{ left: `${(hud.time / Math.max(hud.duration, 1)) * 100}%` }}
                      className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/70 z-10"
                    />
                    {laneBricks.map((brick) => {
                      const leftPct = (brick.startT / Math.max(hud.duration, 1)) * 100;
                      const widthPct = Math.max(
                        1.5,
                        ((brick.endT - brick.startT) / Math.max(hud.duration, 1)) * 100,
                      );
                      const isSel = selectedBrickId === brick.id;
                      return (
                        <button
                          key={brick.id}
                          type="button"
                          data-testid={`motionbrick-pill-${brick.id}`}
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                          onClick={() => {
                            setSelectedBrickId(brick.id);
                            ctrl?.seek((brick.startT + brick.endT) * 0.5);
                          }}
                          title={`${brick.id} (${brick.source}) ${brick.startT}s–${brick.endT}s`}
                          className={`absolute top-0.5 bottom-0.5 px-1 text-[9px] font-screenplay truncate border text-left transition-opacity ${
                            lane.colorClass
                          } ${!brick.enabled ? 'opacity-35 line-through' : ''} ${
                            isSel ? 'ring-1 ring-white z-20' : ''
                          }`}
                        >
                          {brick.source}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Precision Playhead Scrubber */}
        <input
          type="range"
          aria-label="Editor timeline scrubber"
          min={0}
          max={hud.duration}
          step={0.05}
          value={hud.time}
          onChange={(e) => ctrl?.seek(Number(e.target.value))}
          className="cinema-scrubber w-full"
        />
      </div>
    </div>
  );
}
