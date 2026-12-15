import { useEffect, useState, type ChangeEvent } from 'react';
import { Sparkles, Upload, Layers, Cpu, CheckCircle2, AlertTriangle, Package } from 'lucide-react';
import type { FilmController } from '../filmApp';
import {
  extractSeamlessPbrFromSource,
  generateStarterBrutalistPlate,
  generateTextureWithLocalDiffusers,
  probeWebGpuAuthoring,
  type ExtractedPbrMaps,
  type LocalWebGpuSupport,
} from './tools/diffusersLocal';

interface AssetStudioPanelProps {
  projectId: string;
  selectedEntityId: string | null;
  ctrl: FilmController | null;
  onStatus: (msg: string) => void;
}

const DEFAULT_PROMPT = 'weathered brutalist concrete wall with damp kaayi moss and hairline fractures';

export default function AssetStudioPanel({
  projectId,
  selectedEntityId,
  ctrl,
  onStatus,
}: AssetStudioPanelProps) {
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [materialKey, setMaterialKey] = useState('studio_kaayi_stone');
  const [normalStrength, setNormalStrength] = useState(2.4);
  const [seamlessBlend, setSeamlessBlend] = useState(0.16);
  const [sourceCanvas, setSourceCanvas] = useState<HTMLCanvasElement | HTMLImageElement | null>(null);
  const [maps, setMaps] = useState<ExtractedPbrMaps | null>(null);
  const [gpuInfo, setGpuInfo] = useState<LocalWebGpuSupport | null>(null);
  const [diffusersModel, setDiffusersModel] = useState('aislamov/sd-turbo-onnx-web');
  const [generating, setGenerating] = useState(false);
  const [baking, setBaking] = useState(false);
  const [bakeResult, setBakeResult] = useState<string>('');

  // Generate an immediate starter brutalist 4-map PBR preview on first open (editor-only!)
  useEffect(() => {
    void probeWebGpuAuthoring().then(setGpuInfo);
    const starter = generateStarterBrutalistPlate(DEFAULT_PROMPT, 512);
    setSourceCanvas(starter);
    setMaps(extractSeamlessPbrFromSource(starter, { size: 512, normalStrength, seamlessBlend }));
  }, []);

  const reExtract = (
    src: HTMLCanvasElement | HTMLImageElement | null,
    nextNormal = normalStrength,
    nextSeamless = seamlessBlend,
  ) => {
    if (!src) return;
    setMaps(
      extractSeamlessPbrFromSource(src, {
        size: 512,
        normalStrength: nextNormal,
        seamlessBlend: nextSeamless,
      }),
    );
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setSourceCanvas(img);
        reExtract(img);
        const baseName = file.name
          .replace(/\.[^.]+$/, '')
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, '_')
          .slice(0, 32);
        if (baseName.length >= 2) setMaterialKey(baseName);
        onStatus(`Extracted 4-map PBR from ${file.name}`);
      };
      img.src = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  };

  const handleGeneratePlate = async (useWebGpuDiffusers: boolean) => {
    setGenerating(true);
    setBakeResult('');
    try {
      const canvas = useWebGpuDiffusers
        ? await generateTextureWithLocalDiffusers(prompt, diffusersModel, (m) => onStatus(m))
        : generateStarterBrutalistPlate(prompt, 512);
      setSourceCanvas(canvas);
      reExtract(canvas);
      if (!useWebGpuDiffusers) {
        onStatus('Generated 512² seamless brutalist surface + 4 PBR maps.');
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleBakeNtcAndApply = async () => {
    if (!maps || baking) return;
    const cleanKey = materialKey.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
    if (cleanKey.length < 2) {
      setBakeResult('Material key must be at least 2 characters.');
      return;
    }

    setBaking(true);
    setBakeResult('Distilling 256² Hi + 64² Lo NTC latent pyramid...');
    try {
      const res = await fetch('/__studio/bake-pbr-ntc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          materialKey: cleanKey,
          albedoPng: maps.albedoDataUrl,
          normalPng: maps.normalDataUrl,
          heightPng: maps.heightDataUrl,
          roughnessPng: maps.roughnessDataUrl,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        psnrDb?: number;
        compressedKb?: number;
        elapsedSec?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setBakeResult(`Bake error: ${data.error ?? `HTTP ${res.status}`}`);
        return;
      }

      const targetId = selectedEntityId ?? 'throne_monolith';
      const applyRes = await ctrl?.applyCustomPbrMaterial(targetId, {
        materialKey: cleanKey,
        albedoDataUrl: maps.albedoDataUrl,
        normalDataUrl: maps.normalDataUrl,
        roughnessDataUrl: maps.roughnessDataUrl,
      });

      const summary = `Baked "${cleanKey}" (${data.psnrDb ?? '?'} dB · ${data.compressedKb ?? '?'} KB in ${data.elapsedSec ?? '?'}s)${
        applyRes?.ok ? ` -> applied to #${targetId}` : ''
      }`;
      setBakeResult(summary);
      onStatus(summary);
    } catch (err) {
      setBakeResult(err instanceof Error ? err.message : String(err));
    } finally {
      setBaking(false);
    }
  };

  return (
    <div data-testid="asset-studio-panel" className="p-3 space-y-3">
      {/* Header */}
      <div className="space-y-1 border-b border-white/10 pb-2">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-screenplay uppercase tracking-wider text-neutral-200">
            <Sparkles className="w-3.5 h-3.5 text-neutral-400" />
            <span>Free Local Asset Studio</span>
          </span>
          <span className="text-[10px] font-screenplay text-emerald-300">Editor-Only Lazy</span>
        </div>
        <div className="text-[10px] font-screenplay text-neutral-500">
          Drop any reference image or synthesize a plate → 4 PBR maps → 1-click 256² NTC distillation.
        </div>
      </div>

      {/* Reference Image Drop + Prompt Plate Synthesizer */}
      <div className="space-y-2 border-b border-white/10 pb-2.5">
        <label className="flex items-center justify-center gap-1.5 w-full py-2 border border-dashed border-white/25 bg-black/50 hover:bg-white/8 text-[11px] font-screenplay text-neutral-200 cursor-pointer transition-colors">
          <Upload className="w-3.5 h-3.5 text-neutral-400" />
          <span>Drop / Upload Any Texture Image</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleImageUpload}
            className="hidden"
          />
        </label>

        <textarea
          rows={2}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Surface prompt (e.g. damp kaayi concrete, tarnished brass, charred stone)..."
          className="w-full bg-black/65 border border-white/15 px-2 py-1 text-[11px] font-screenplay text-neutral-200 focus:border-white/40 focus:outline-none resize-none"
        />

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={generating}
            data-testid="asset-studio-synth-btn"
            onClick={() => void handleGeneratePlate(false)}
            className="px-2 py-1 border border-white/20 bg-white/10 hover:bg-white/18 text-[10px] font-screenplay text-neutral-100 disabled:opacity-50"
          >
            {generating ? 'Working...' : 'Procedural 512² Plate'}
          </button>
          <button
            type="button"
            disabled={generating}
            data-testid="asset-studio-webgpu-btn"
            onClick={() => void handleGeneratePlate(true)}
            title="Opt-in local WebGPU diffusers.js (SD-Turbo ONNX ~1.2GB VRAM)"
            className="flex items-center justify-center gap-1 px-2 py-1 border border-amber-500/40 bg-amber-950/35 hover:bg-amber-950/65 text-[10px] font-screenplay text-amber-200 disabled:opacity-50"
          >
            <Cpu className="w-3 h-3" />
            <span>WebGPU Diffusers</span>
          </button>
        </div>

        <div className="flex items-center justify-between text-[10px] font-screenplay text-neutral-500">
          <span className="truncate">{gpuInfo?.adapterLabel ?? 'Probing WebGPU...'}</span>
          <select
            value={diffusersModel}
            onChange={(e) => setDiffusersModel(e.target.value)}
            aria-label="Local WebGPU diffusion model"
            className="bg-black/70 border border-white/10 px-1 py-0.5 text-[10px] text-neutral-300"
          >
            <option value="aislamov/sd-turbo-onnx-web">SD-Turbo (~1.2GB VRAM)</option>
            <option value="aislamov/sd-2-1-base-onnx-web">SD 2.1 Base (~2.4GB VRAM)</option>
          </select>
        </div>
      </div>

      {/* 4-Map PBR Preview Grid */}
      {maps && (
        <div className="space-y-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center justify-between text-[10px] font-screenplay uppercase tracking-wider text-neutral-400">
            <span className="flex items-center gap-1">
              <Layers className="w-3 h-3" />
              <span>Extracted 4-Map PBR (512²)</span>
            </span>
            <span>Seamless</span>
          </div>

          <div data-testid="asset-studio-pbr-grid" className="grid grid-cols-2 gap-1.5">
            {(
              [
                ['Albedo', maps.albedoDataUrl],
                ['Tangent Normal', maps.normalDataUrl],
                ['Height', maps.heightDataUrl],
                ['Roughness', maps.roughnessDataUrl],
              ] as const
            ).map(([label, src]) => (
              <div key={label} className="bg-black/70 border border-white/12 p-1">
                <img
                  src={src}
                  alt={label}
                  className="w-full aspect-square object-cover block"
                />
                <div className="text-[10px] font-screenplay text-neutral-400 mt-1 text-center">
                  {label}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <div>
              <div className="flex justify-between text-[10px] font-screenplay text-neutral-400">
                <span>Normal Relief Strength</span>
                <span className="tabular-nums text-neutral-200">{normalStrength.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={6}
                step={0.1}
                value={normalStrength}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setNormalStrength(v);
                  reExtract(sourceCanvas, v, seamlessBlend);
                }}
                className="cinema-scrubber w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-screenplay text-neutral-400">
                <span>Toroidal Seamless Blend</span>
                <span className="tabular-nums text-neutral-200">{Math.round(seamlessBlend * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.4}
                step={0.02}
                value={seamlessBlend}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSeamlessBlend(v);
                  reExtract(sourceCanvas, normalStrength, v);
                }}
                className="cinema-scrubber w-full"
              />
            </div>
          </div>

          {/* 1-Click Bake 256² NTC & Apply */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-screenplay text-neutral-500 uppercase">Key</span>
              <input
                type="text"
                value={materialKey}
                onChange={(e) => setMaterialKey(e.target.value)}
                className="flex-1 bg-black/70 border border-white/15 px-1.5 py-0.5 text-[11px] font-screenplay text-neutral-100"
              />
            </div>

            <button
              type="button"
              disabled={baking}
              data-testid="asset-studio-bake-ntc-btn"
              onClick={() => void handleBakeNtcAndApply()}
              className="w-full py-1.5 border border-emerald-500/50 bg-emerald-950/45 hover:bg-emerald-950/75 text-[11px] font-screenplay text-emerald-100 disabled:opacity-50 transition-colors"
            >
              {baking
                ? 'Baking 256² NTC...'
                : `Bake 256² NTC & Apply -> #${selectedEntityId ?? 'throne_monolith'}`}
            </button>

            {bakeResult && (
              <div className="flex items-start gap-1.5 text-[10px] font-screenplay text-neutral-300 bg-black/60 border border-white/10 p-1.5">
                {bakeResult.startsWith('Bake error') ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                )}
                <span>{bakeResult}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* External 3D Bridges: Sand3D / Image-to-Sculpt / 3DGRUT */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-[10px] font-screenplay uppercase tracking-wider text-neutral-400">
          <Package className="w-3 h-3" />
          <span>Sand3D / Image-to-Sculpt / 3DGRUT Bridge</span>
        </div>
        <div className="text-[10px] font-screenplay text-neutral-500 leading-relaxed">
          Import `.glb`, `.spz`, or `.ply` assets with automatic Pre-Check, `foil` UV2 unwrap, and SurfaceSnap via MCP (`studio_import_external_asset`) or CLI:
        </div>
        <div className="bg-black/75 border border-white/10 p-2 text-[10px] font-mono text-neutral-300 break-all select-text">
          npx tsx tools/asset-bridges/import_asset.ts --input ./sculpt.glb --id hero_prop --source image-to-sculpt
        </div>
      </div>
    </div>
  );
}
