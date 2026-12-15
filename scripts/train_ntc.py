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
    hi_res: int = 256,
    lo_res: int = 64,
) -> Dict[str, object]:
    t0 = time.perf_counter()
    target, orig_bytes = load_material_target_tensor(spec, data_dir, train_res=train_res)
    target = target.to(device)

    model = NeuralTextureCompressor(
        hi_res=hi_res,
        lo_res=lo_res,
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
        "hiSize": hi_res,
        "loSize": lo_res,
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
    parser.add_argument("--project", type=Path, default=None, help="Optional project directory containing project.json")
    parser.add_argument("--data-dir", type=Path, default=Path("public/jlassets"))
    parser.add_argument("--out-dir", type=Path, default=Path("public/jlassets/neural"))
    parser.add_argument("--hi-res", type=int, default=256)
    parser.add_argument("--lo-res", type=int, default=64)
    parser.add_argument("--steps", type=int, default=1200)
    parser.add_argument("--fast", action="store_true", help="Quick 400-step verification run")
    parser.add_argument("--batch-size", type=int, default=16384)
    parser.add_argument("--lr", type=float, default=1.5e-2)
    parser.add_argument("--train-res", type=int, default=512)
    parser.add_argument("--device", type=str, default="auto", choices=["auto", "cuda", "mps", "cpu"])
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    if args.project is not None:
        manifest_file = args.project / "project.json"
        if manifest_file.exists():
            proj = json.loads(manifest_file.read_text(encoding="utf-8"))
            clean_root = str(proj.get("assetRoot", "/jlassets/")).strip("/")
            args.data_dir = Path("public") / clean_root
            args.out_dir = args.data_dir / "neural"

    steps = 400 if args.fast else args.steps
    torch.manual_seed(args.seed)
    np.random.seed(args.seed)

    device = detect_device(args.device)
    print(
        f"=== NarahJL PyTorch NTC Distillation | device={device} | {args.hi_res}x{args.lo_res} | "
        f"steps={steps} | batch={args.batch_size} ==="
    )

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
            hi_res=args.hi_res,
            lo_res=args.lo_res,
        )
        materials_out[spec.name] = entry
        total_orig += int(entry["origBytes"])
        total_comp += int(entry["compressedBytes"])
        psnrs.append(float(entry["psnrDb"]))

    weights_path = args.out_dir / "ntc_weights.json"
    payload = {
        "schemaVersion": 1,
        "architecture": f"2-level-latent-{args.hi_res}x{args.lo_res}-mlp-8x8x8-tanh-sigmoid",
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
