---
name: neural-shader-craft
description: Senior WebGPU TSL shader craft fusing procedural aesthetics, Pixel-Net per-pixel MLPs, and handwired symbolic-to-(W,b) weight-morphing for Narah Studio Engine.
---

# Neural Shader Craft (`Narah Studio Engine`)

Use this skill whenever writing, tuning, or debugging Three.js WebGPU **TSL (`three/tsl`)** materials, volumetric raymarchers, fluid solvers, or neural decoders under `src/neural/` or `src/shaders.ts`.

## 1. Visual Craft & Anti-Slop Principles

1. **Physical Motivation First**: Every emissive, specular glint, damp roughness drop, and patina band must trace to an in-world physical cause (e.g., plinth moisture causing green *kaayi* moss in `y = 0..0.42m`, overhead sodium tube scattering in wet concrete pores).
2. **Preserve Shadow Detail**: Never crush darks to uniform `0.0` RGB or wash out blacks with flat ambient fill (`ambientCap <= 0.18`). Let 4-bounce baked GI (`lm_tube`, `lm_clerestory`) + 3D L1 SH probes + RoomEnvironment PMREM carry sculptural shadow separation.
3. **Zero-Swim Surface Anchoring**: On skinned actors (`MeshStandardNodeMaterial`), always sample procedural noise / triplanar detail in bind-pose `restPosition` and `restNormal` attributes baked by `bakeBindPoseRestAttributes()` — never raw animated world position, which causes texture swimming.
4. **Restrained Color Palette**: Favor silver-halide neutrals with physical warm-rust vs. cold-sodium bounce separation unless a `gradeVolume` explicitly elevates Act II moss split-tone or Act III arterial crimson isolation.

## 2. `Pixel-Net` Per-Pixel TSL MLPs (`4 -> 4 -> 4` & `8 -> 8 -> 8`)

Use `src/neural/mlpNodes.ts` helpers instead of hand-unrolling ad-hoc matrix loops:
- **Latent Inputs**: Feed compact geometric/optical invariants (`N·V`, normalized height, world-space cavity, micro-fBM, `uTime` phase) into 4-wide or 8-wide vectors.
- **Activations**: `tanh` for hidden layers (smooth, bounded gradients, zero ReLU banding), `sigmoid` for `[0, 1]` PBR channels (`albedo`, `roughness`, `cavityAO`, `height`), and explicit renormalization for tangent normals.
- **NTC Latent Grids**: Always configure latent textures with `colorSpace = THREE.NoColorSpace`, `flipY = false`, `generateMipmaps = false`, `LinearFilter`. Never mipmap neural latent channels.

## 3. `handwired` Symbolic-to-`(W, b)` Weight-Morphing

When authoring smooth act transitions (e.g., damp concrete floor -> infinite mirror sea, solid walls -> cosmic void, or CFL-stable wave propagation in `handwiredFluid.ts`):
1. Express each physical regime as an explicit small MLP weight tensor `(W_A, b_A)` and `(W_B, b_B)` derived symbolically from the analytical PDE or optical law.
2. Morph seamlessly between regimes via `mix(W_A, W_B, uMorph)` / `mix(b_A, b_B, uMorph)` in TSL rather than branching (`if/else`) across shader permutations.
3. Enforce numerical stability (CFL clamping on wave velocity, `max(denom, 1e-4)`, bounded `tanh` saturation) so HDR outputs (`rgba16float`) never emit `NaN` or `Inf` fireflies into bloom mips.

## 4. WebGPU + WebGL2 Portability Checklist

- Import nodes strictly from `'three/tsl'` and core classes from `'three/webgpu'`.
- Keep register pressure low: reuse `const` TSL expressions instead of recomputing heavy noise nodes inside raymarch loops.
- Provide clean `isSoftwareGl` quality scaling (e.g., `128x128` fluid grid, fewer raymarch steps, `shadowMap.enabled = false`) so headless Chromium and software WebGL2 verify cleanly with **0 console errors**.
- Never call `tex.needsUpdate = true` inside hot loops unless CPU buffer contents actually changed.
