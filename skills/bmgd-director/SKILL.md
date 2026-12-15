---
name: bmgd-director
description: Direct deterministic multi-act cinema films and story-driven 3D game sequences via *.timeline.json, Disney 12-Principles blocking, EventBus sync, and Gate-1 camera safety.
---

# BMGD Director (`Narah Studio Engine`)

Use this skill when blocking shots, pacing multi-act narratives, choreographing cameras, or wiring audio/physics accents in `public/projects/<id>/timelines/*.timeline.json`.

## 1. Story & Beat Architecture

1. **Contiguous Shots**: Partition `[0, duration]` into clean contiguous `shots` with explicit `act` (`1 | 2 | 3`), `code`, `title`, `start`, and `end`. Every shot must have one unmistakable dramatic objective.
2. **Disney 12 Principles in Blocking**:
   - **Anticipation & Hold**: Preceding every hero impact (`strikeEvents`), build a readable wind-up (`anticipationHold`) and slow-in camera tightening before impact.
   - **Kinetic Accent**: Trigger `heroKineticAccent: true` on climactic blows to drive a 2-frame (~40ms) micro-freeze, cervical jhatka follow-through, fluid shockwave, and synchronous `EventBus` `strike` event.
   - **Secondary Action**: Couple breath cadence, cloth inertia (`NeDO`), hanging props (e.g., Taraazoo sway), and facial tremble to the primary emotional beat.

## 2. Gate-1 Camera Safety & Optical Craft

1. **Corridor Compliance**: Every directed camera position while architectural walls are solid (`eclipseMix < 0.78`) MUST stay strictly inside `scene.corridorBounds` (respecting low side soffits and central atrium bounds). Verify across 100% of timeline samples via unit tests.
2. **Optical Focus & Lenses**: Match lens FOV to narrative distance (`27–34°` for intimate macro/portrait DOF with `dofBlur: 0.5–0.8`; `42–52°` for brutalist wide architecture and planetary vistas). Always set `focusDistance` to the exact subject distance.
3. **Clean Transitions**: Use `smootherstep` for dolly/crane moves and crossfade skeletal clips over `0.35–0.60s` so actors never pop between poses.

## 3. Audio, Captions & Export Discipline

1. Anchor subtitles, titles, and whispers in `captions` with breathing room (`>= 0.55s` fade margins) so they never obscure hero facial expressions.
2. Emit `shotChange` and `strike` events onto `World.eventBus` so spatial HRTF audio, fluid impulses, and future game triggers stay frame-accurate without tight coupling.
3. Capture masters via `exportMasterVideo()` (deterministic `1/30s` or `1/60s` fixed timestep) so renders are 100% stutter-free and reproducible.
