# NVlabs/motionbricks & zju3dv/PhysSkin Sidecar Setup

`NARAH STUDIO ENGINE` stays **100% pure TypeScript + WebGPU in the browser** with zero Python runtime required for playback or editing. When your animation director wants to generate **brand-new composable `.bvh` MotionBricks** via PyTorch diffusion (`NVlabs/motionbricks`) or bake **offline soft-tissue secondary motion** (`zju3dv/PhysSkin`), connect a local GPU machine or Google Colab sidecar using this guide.

---

## 1. NVlabs/motionbricks Sidecar Server

1. On a CUDA workstation or Google Colab (T4/L4/A100), clone `NVlabs/motionbricks` and install its PyTorch environment.
2. Expose a thin FastAPI wrapper on port `8188`:

```python
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()

class BrickRequest(BaseModel):
    prompt: str
    body_part: str = "full"      # full | lowerBody | torsoHead | leftArm | rightArm
    duration_sec: float = 4.0
    fps: int = 30
    seed: int = 42

@app.post("/generate_bvh")
def generate_bvh(req: BrickRequest):
    # Invoke your NVlabs/motionbricks diffusion sampler here and export SMPL/HumanML3D BVH text
    bvh_text = run_motionbricks_sampler(
        prompt=req.prompt,
        body_part=req.body_part,
        frames=int(req.duration_sec * req.fps),
        seed=req.seed,
    )
    return {"bvh": bvh_text}
```

3. Set `MOTIONBRICKS_SERVER_URL` in your local `.env`:

```bash
MOTIONBRICKS_SERVER_URL="http://127.0.0.1:8188"
```

4. Generate & splice a brick directly into any project timeline from CLI or MCP (`studio_generate_motion_brick`):

```bash
npx tsx tools/motion-bridge/motionbricks_bridge.ts \
  --project public/projects/narah-justice-lady \
  --id jl_right_eclipse_raise \
  --actor justice_lady \
  --track rightArm \
  --prompt "slowly raises right arm to point at the dark eclipse overhead" \
  --start 124 \
  --end 134
```

The bridge automatically:
- Verifies the returned `.bvh` parses into canonical `m_<Bone>` ANNY tracks via `src/engine/animation/bvhRetarget.ts`.
- Saves it atomically to `public/<assetRoot>/anims/bricks/<id>.bvh`.
- Upserts the brick into `timelines/*.timeline.json` after Zod validation.

---

## 2. zju3dv/PhysSkin Offline Soft-Tissue Bake

`PhysSkin` runs **strictly offline** (never in the WebGPU playback loop). Bake secondary skin/shoulder/cheek jiggle deltas for hero close-up shots (`Shot 02`, `Shot 09`) into a lightweight JSON cache:

```json
{
  "schemaVersion": 1,
  "actorId": "justice_lady",
  "fps": 30,
  "channels": ["cheek_jiggle_l", "cheek_jiggle_r", "clavicle_soft_l", "clavicle_soft_r"],
  "frames": [
    [0.0, 0.0, 0.02, 0.02]
  ]
}
```

Save the file to:
```
public/jlassets/anims/<actorId>_physskin.json
```

At runtime, `src/engine/animation/PhysSkinSecondary.ts` applies the cached morph-target weights with zero GPU overhead when present, and falls back to a **zero-cost no-op** when absent.
