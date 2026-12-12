import * as THREE from 'three/webgpu';
import { HAMMER_STRIKES, type FilmFrameState, type SphereBurstKind } from './timeline';
import type { FloorContactKind, FluidImpulse } from './neural/handwiredFluid';
import { PATTI_UNPIN_TIME } from './neural/nedoCloth';

type OptionalAudioSlot = 'little_girl_vo' | 'hammer_strike';

const DROP_IN_AUDIO_URLS: Record<OptionalAudioSlot, string> = {
  little_girl_vo: '/jlassets/audio/little_girl_vo.mp3',
  hammer_strike: '/jlassets/audio/hammer_strike.mp3',
};

export interface BreathAudioEnvelope {
  rateHz: number;
  gain: number;
  formantHz: number;
  snoreFlutter: number;
}

export interface AudioLiveTelemetry {
  jlHeadPos: THREE.Vector3;
  hyperventilation: number;
  floorContacts: readonly FluidImpulse[];
  clothVelocityEnergy: number;
}

/**
 * Pure screenplay breath envelope for Justice Lady:
 *  - Baseline: heavy labored snoring breath at `0.31 Hz` with raspy `32 Hz` inhale snore flutter.
 *  - Fear lead-up (2.8s before every strike / Sphere burst): accelerates smoothly up to `1.85 Hz`
 *    rapid trembling fear panting with wider formant opening.
 *  - Death (`dead || t >= 153.2s`): cuts completely dead.
 */
export function evaluateBreathAudioEnvelope(
  t: number,
  dead: boolean,
  hyperventilation: number,
): BreathAudioEnvelope {
  if (dead || t >= 153.2) {
    return { rateHz: 0, gain: 0, formantHz: 260, snoreFlutter: 0 };
  }
  const h = Math.max(0, Math.min(1, Number.isFinite(hyperventilation) ? hyperventilation : 0));
  const rateHz = 0.31 + h * (1.85 - 0.31);
  const gain = 0.085 + h * 0.145;
  const formantHz = 270 + h * 290;
  const snoreFlutter = Math.max(0, 1 - h * 1.35);
  return { rateHz, gain, formantHz, snoreFlutter };
}

const FOOTSTEP_COOLDOWN_S: Record<Exclude<FloorContactKind, 'nail'>, number> = {
  crawl: 0.48,
  walk: 0.42,
  sprint: 0.19,
  wade: 0.46,
};

/**
 * AAA Procedural Cathedral Foley + Synced Sphere Voice Bursts + Screenplay Spatial Audio:
 * - Brutalist cathedral synthetic convolution reverb (3.4s metallic tail)
 * - 50Hz / 100Hz buzzing overhead fluorescent tube (cuts dead at Shot 07 blackout)
 * - Cosmic Eclipse low void drone swell (Shot 07+)
 * - 3D HRTF PannerNode radiating vocal formant cacophony from the Sphere of the Universe
 * - Distinct synced Sphere voice burst on every cultist strike (Refinement #6)
 * - Justice Lady 3D HRTF snoring-to-fear breathing (0.31Hz -> 1.85Hz -> dead at 153.2s)
 * - 3D positional wet crawling / walking / sprinting / wading footsteps driven by live bone contacts
 * - Live NeDO cloth wind-snap friction layer + Shot 09 Black Patti two-stage RIP-SNAP
 * - Optional drop-in audio files in `/jlassets/audio/*.mp3` automatically override procedural fallbacks when present
 */
export class SpatialFilmAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private spherePanner: PannerNode | null = null;
  private jlBreathPanner: PannerNode | null = null;

  private tubeGain: GainNode | null = null;
  private voidDroneGain: GainNode | null = null;
  private sphereVoiceGain: GainNode | null = null;
  private subRoarGain: GainNode | null = null;
  private tinnitusGain: GainNode | null = null;

  private breathCycleGain: GainNode | null = null;
  private breathNasalFilter: BiquadFilterNode | null = null;
  private breathSnoreGain: GainNode | null = null;
  private breathTremorGain: GainNode | null = null;

  private clothFoleyGain: GainNode | null = null;
  private clothFilter: BiquadFilterNode | null = null;

  private dropInBuffers: Partial<Record<OptionalAudioSlot, AudioBuffer>> = {};
  private noiseBuffer: AudioBuffer | null = null;

  private sphereAnalyser: AnalyserNode | null = null;
  private analyserBins: Uint8Array<ArrayBuffer> | null = null;

  private muted = false;
  private initialized = false;
  private lastT = -1;
  private breathPhase = 0;
  private dreamWhisperTriggered = false;
  private vacuumSilenceUntil = -1;
  private actorStepCooldowns = new Map<string, number>();
  private _forward = new THREE.Vector3();
  private _up = new THREE.Vector3();
  private _fallbackHeadPos = new THREE.Vector3();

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

      // Shared white-noise buffer for procedural breaths, footsteps, cloth foley, gunshots, gasps, and vocal formants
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
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      panner.connect(analyser);
      this.sphereAnalyser = analyser;
      this.analyserBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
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

      // 6. Justice Lady 3D HRTF Snoring-to-Fear Breathing (0.31Hz baseline -> 1.85Hz panic -> dead at 153.2s)
      const breathPanner = ctx.createPanner();
      breathPanner.panningModel = 'HRTF';
      breathPanner.distanceModel = 'inverse';
      breathPanner.refDistance = 1.6;
      breathPanner.maxDistance = 32.0;
      breathPanner.positionX.value = 0;
      breathPanner.positionY.value = 1.45;
      breathPanner.positionZ.value = -5.4;
      breathPanner.connect(master);
      breathPanner.connect(reverb);
      this.jlBreathPanner = breathPanner;

      const breathCycle = ctx.createGain();
      breathCycle.gain.value = 0.0;
      breathCycle.connect(breathPanner);
      this.breathCycleGain = breathCycle;

      const breathNoise = ctx.createBufferSource();
      breathNoise.buffer = noiseBuf;
      breathNoise.loop = true;

      const nasalFilter = ctx.createBiquadFilter();
      nasalFilter.type = 'lowpass';
      nasalFilter.frequency.value = 280;
      nasalFilter.Q.value = 2.2;
      breathNoise.connect(nasalFilter);
      nasalFilter.connect(breathCycle);
      this.breathNasalFilter = nasalFilter;

      // Raspy 32Hz inhale snoring rattle channel
      const snoreBp = ctx.createBiquadFilter();
      snoreBp.type = 'bandpass';
      snoreBp.frequency.value = 620;
      snoreBp.Q.value = 5.2;
      const snoreMod = ctx.createGain();
      snoreMod.gain.value = 0.0;
      const snoreLfo = ctx.createOscillator();
      snoreLfo.type = 'triangle';
      snoreLfo.frequency.value = 32.0;
      const snoreLfoAmp = ctx.createGain();
      snoreLfoAmp.gain.value = 0.45;
      snoreLfo.connect(snoreLfoAmp);
      snoreLfoAmp.connect(snoreMod.gain);
      breathNoise.connect(snoreBp);
      snoreBp.connect(snoreMod);
      snoreMod.connect(breathCycle);
      snoreLfo.start();
      this.breathSnoreGain = snoreMod;

      // Subtle trembling vocal-cord fear shiver during rapid panting
      const tremorOsc = ctx.createOscillator();
      tremorOsc.type = 'triangle';
      tremorOsc.frequency.value = 148;
      const tremorBp = ctx.createBiquadFilter();
      tremorBp.type = 'bandpass';
      tremorBp.frequency.value = 460;
      tremorBp.Q.value = 4.0;
      const tremorGain = ctx.createGain();
      tremorGain.gain.value = 0.0;
      tremorOsc.connect(tremorBp);
      tremorBp.connect(tremorGain);
      tremorGain.connect(breathCycle);
      tremorOsc.start();
      this.breathTremorGain = tremorGain;

      breathNoise.start();

      // 7. Live NeDO Cloth Wind-Snap Friction Foley Layer (modulated by `clothVelocityEnergy`)
      const clothNoise = ctx.createBufferSource();
      clothNoise.buffer = noiseBuf;
      clothNoise.loop = true;
      const clothBp = ctx.createBiquadFilter();
      clothBp.type = 'bandpass';
      clothBp.frequency.value = 420;
      clothBp.Q.value = 1.9;
      const clothGain = ctx.createGain();
      clothGain.gain.value = 0.0;
      clothNoise.connect(clothBp);
      clothBp.connect(clothGain);
      clothGain.connect(master);
      clothGain.connect(reverb);
      clothNoise.start();
      this.clothFilter = clothBp;
      this.clothFoleyGain = clothGain;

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

  /**
   * Real-time audio telemetry driving Pixel-Net Unseen Sphere refraction and Painting 2 Eclipse
   * dynamics. Uses live Web Audio `AnalyserNode` energy when unlocked & unmuted, with a seamless
   * deterministic timeline synthesis fallback when paused, muted, or headless-exported.
   */
  public getTelemetry(frame: FilmFrameState): { sphereEnergy: number; vacuumSilence: number } {
    // Deterministic timeline vacuum check: Final Nail triggers 2.4s suffocating vacuum silence!
    const finalStrike = HAMMER_STRIKES[HAMMER_STRIKES.length - 1];
    const dtFinal = finalStrike ? frame.t - finalStrike.time : -1;
    const timelineVacuum = dtFinal >= 0 && dtFinal < 2.4 ? 1.0 : 0.0;
    const liveVacuum =
      this.ctx && this.ctx.currentTime < this.vacuumSilenceUntil ? 1.0 : 0.0;
    const vacuumSilence = Math.max(timelineVacuum, liveVacuum);

    if (vacuumSilence > 0.5) {
      return { sphereEnergy: 0.0, vacuumSilence: 1.0 };
    }

    // Deterministic harmonic baseline derived from active sphere voices, strikes, and 38Hz scream
    let strikeBurst = 0.0;
    for (let i = 0; i < HAMMER_STRIKES.length; i++) {
      const dt = frame.t - HAMMER_STRIKES[i].time;
      if (dt >= 0 && dt < 0.75) {
        strikeBurst = Math.max(strikeBurst, Math.exp(-dt * 4.2) * HAMMER_STRIKES[i].intensity);
      }
    }
    const baseHum =
      (0.24 +
        0.12 * Math.sin(frame.t * 3.1) +
        0.09 * Math.cos(frame.t * 5.7) +
        frame.world.orbGlow * 0.25 +
        frame.world.screamIntensity * 0.45 +
        strikeBurst * 0.55) *
      (frame.t >= 164.0 && frame.t < 177.2 ? 0.14 : 1.0);
    const deterministicEnergy = Math.max(0, Math.min(1, baseHum));

    if (
      this.initialized &&
      !this.muted &&
      this.ctx &&
      this.ctx.state === 'running' &&
      this.sphereAnalyser &&
      this.analyserBins
    ) {
      this.sphereAnalyser.getByteFrequencyData(this.analyserBins);
      let sum = 0;
      for (let i = 0; i < this.analyserBins.length; i++) sum += this.analyserBins[i];
      const rms = Math.min(1, (sum / (this.analyserBins.length * 255)) * 3.8);
      return {
        sphereEnergy: Math.max(rms, deterministicEnergy * 0.65),
        vacuumSilence: 0.0,
      };
    }

    return { sphereEnergy: deterministicEnergy, vacuumSilence: 0.0 };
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
      this.breathCycleGain?.gain.setTargetAtTime(0.0001, now, 0.015);
      this.clothFoleyGain?.gain.setTargetAtTime(0.0001, now, 0.02);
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

  /**
   * 3D HRTF positional wet crawling / walking / sprinting / wading cultist footsteps
   * driven directly by live ANNY bone floor contacts (`getFloorContactImpulses`).
   */
  public triggerFloorFootstep(
    worldX: number,
    worldZ: number,
    kind: Exclude<FloorContactKind, 'nail'>,
    intensity: number,
  ): void {
    if (!this.ctx || !this.masterGain || !this.reverbNode || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const clampedInt = Math.max(0.15, Math.min(1.0, intensity));

    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = kind === 'sprint' ? 3.2 : 2.0;
    panner.maxDistance = 48.0;
    panner.positionX.value = worldX;
    panner.positionY.value = 0.05;
    panner.positionZ.value = worldZ;
    panner.connect(this.masterGain);
    panner.connect(this.reverbNode);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const g = this.ctx.createGain();

    let dur = 0.18;
    if (kind === 'crawl') {
      // Gritty wet concrete scrape / palm drag (Shots 03-04)
      dur = 0.28;
      filter.frequency.setValueAtTime(260, now);
      filter.frequency.linearRampToValueAtTime(510, now + 0.12);
      filter.frequency.exponentialRampToValueAtTime(220, now + dur);
      filter.Q.value = 2.4;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14 * clampedInt, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    } else if (kind === 'sprint') {
      // Loud echoing frantic wet running slap reverberating down the 60m corridor (Shot 05)
      dur = 0.16;
      filter.frequency.setValueAtTime(1950, now);
      filter.frequency.exponentialRampToValueAtTime(720, now + dur);
      filter.Q.value = 1.4;
      g.gain.setValueAtTime(0.32 * clampedInt, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      // Wet heel slap thump into cathedral reverb
      const thump = this.ctx.createOscillator();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(145, now);
      thump.frequency.exponentialRampToValueAtTime(52, now + 0.09);
      const tg = this.ctx.createGain();
      tg.gain.setValueAtTime(0.24 * clampedInt, now);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      thump.connect(tg);
      tg.connect(panner);
      thump.start(now);
      thump.stop(now + 0.12);
    } else if (kind === 'wade') {
      // Soft shallow-water slosh wading through Painting 2's mirror sea & crimson pool (Shots 10-12)
      dur = 0.24;
      filter.frequency.setValueAtTime(580, now);
      filter.frequency.exponentialRampToValueAtTime(1420, now + 0.11);
      filter.frequency.exponentialRampToValueAtTime(480, now + dur);
      filter.Q.value = 2.8;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.13 * clampedInt, now + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    } else {
      // Soft eerie damp walk footstep (Shot 05 Gentle Walker)
      dur = 0.14;
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + dur);
      filter.Q.value = 2.0;
      g.gain.setValueAtTime(0.11 * clampedInt, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    }

    src.connect(filter);
    filter.connect(g);
    g.connect(panner);
    src.onended = () => {
      panner.disconnect();
    };
    src.start(now);
    src.stop(now + dur + 0.03);
  }

  /**
   * Crisp two-stage tearing fabric RIP-SNAP when the Black Patti physically unpins at t = 139.2s!
   */
  public triggerPattiRipSnap(headWorldPos: THREE.Vector3): void {
    if (!this.ctx || !this.masterGain || !this.reverbNode || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1.8;
    panner.maxDistance = 40.0;
    panner.positionX.value = headWorldPos.x;
    panner.positionY.value = headWorldPos.y;
    panner.positionZ.value = headWorldPos.z;
    panner.connect(this.masterGain);
    panner.connect(this.reverbNode);

    // Stage 1: woven cloth rip shear (0.00 -> 0.16s)
    const ripSrc = this.ctx.createBufferSource();
    ripSrc.buffer = this.noiseBuffer;
    const ripBp = this.ctx.createBiquadFilter();
    ripBp.type = 'bandpass';
    ripBp.frequency.setValueAtTime(1450, now);
    ripBp.frequency.exponentialRampToValueAtTime(3400, now + 0.14);
    ripBp.Q.value = 3.2;
    const ripGain = this.ctx.createGain();
    ripGain.gain.setValueAtTime(0.001, now);
    ripGain.gain.linearRampToValueAtTime(0.36, now + 0.03);
    ripGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    ripSrc.connect(ripBp);
    ripBp.connect(ripGain);
    ripGain.connect(panner);
    ripSrc.start(now);
    ripSrc.stop(now + 0.20);

    // Stage 2: taut cloth whip-snap crack (0.11 -> 0.28s)
    const snapT = now + 0.11;
    const snapSrc = this.ctx.createBufferSource();
    snapSrc.buffer = this.noiseBuffer;
    const snapHp = this.ctx.createBiquadFilter();
    snapHp.type = 'highpass';
    snapHp.frequency.value = 1850;
    const snapGain = this.ctx.createGain();
    snapGain.gain.setValueAtTime(0.46, snapT);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, snapT + 0.14);
    snapSrc.connect(snapHp);
    snapHp.connect(snapGain);
    snapGain.connect(panner);
    snapSrc.onended = () => {
      panner.disconnect();
    };
    snapSrc.start(snapT);
    snapSrc.stop(snapT + 0.17);

    const punch = this.ctx.createOscillator();
    punch.type = 'triangle';
    punch.frequency.setValueAtTime(620, snapT);
    punch.frequency.exponentialRampToValueAtTime(175, snapT + 0.08);
    const pg = this.ctx.createGain();
    pg.gain.setValueAtTime(0.28, snapT);
    pg.gain.exponentialRampToValueAtTime(0.0001, snapT + 0.10);
    punch.connect(pg);
    pg.connect(panner);
    punch.start(snapT);
    punch.stop(snapT + 0.12);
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

  public update(
    frame: FilmFrameState,
    camera: THREE.Camera,
    isPlaying: boolean,
    live?: AudioLiveTelemetry,
  ): void {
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

    const headPos = live?.jlHeadPos ?? this._fallbackHeadPos.set(
      frame.justiceLady.position.x,
      frame.justiceLady.dead ? 0.22 : 1.45,
      frame.justiceLady.position.z,
    );
    if (this.jlBreathPanner) {
      this.jlBreathPanner.positionX.setTargetAtTime(headPos.x, now, 0.06);
      this.jlBreathPanner.positionY.setTargetAtTime(headPos.y, now, 0.06);
      this.jlBreathPanner.positionZ.setTargetAtTime(headPos.z, now, 0.06);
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

    // Justice Lady 3D HRTF snoring-to-fear breathing channel
    const dtStep =
      this.lastT >= 0 && frame.t > this.lastT && frame.t - this.lastT < 0.5
        ? frame.t - this.lastT
        : 1 / 60;
    const breathEnv = evaluateBreathAudioEnvelope(
      frame.t,
      frame.justiceLady.dead,
      live?.hyperventilation ?? 0,
    );
    if (breathEnv.rateHz > 0 && !inVacuum && isForwardPlay) {
      this.breathPhase = (this.breathPhase + dtStep * breathEnv.rateHz) % 1.0;
      // Asymmetric inhale (0..0.44) vs slower exhale (0.44..1.0)
      const isInhale = this.breathPhase < 0.44;
      const cycleAmp = isInhale
        ? Math.sin((this.breathPhase / 0.44) * Math.PI)
        : 0.72 * Math.sin(((this.breathPhase - 0.44) / 0.56) * Math.PI);
      this.breathCycleGain?.gain.setTargetAtTime(breathEnv.gain * cycleAmp, now, 0.03);
      this.breathNasalFilter?.frequency.setTargetAtTime(
        breathEnv.formantHz * (isInhale ? 1.12 : 0.88),
        now,
        0.04,
      );
      this.breathSnoreGain?.gain.setTargetAtTime(
        isInhale ? breathEnv.snoreFlutter * 0.42 * cycleAmp : 0.0,
        now,
        0.03,
      );
      this.breathTremorGain?.gain.setTargetAtTime(
        (live?.hyperventilation ?? 0) * 0.085 * cycleAmp,
        now,
        0.03,
      );
    } else {
      this.breathCycleGain?.gain.setTargetAtTime(0.0, now, 0.04);
      this.breathSnoreGain?.gain.setTargetAtTime(0.0, now, 0.04);
      this.breathTremorGain?.gain.setTargetAtTime(0.0, now, 0.04);
    }

    // Live NeDO cloth wind-snap friction layer modulated by `clothVelocityEnergy`
    const clothEnergy = live?.clothVelocityEnergy ?? 0;
    if (this.clothFoleyGain && this.clothFilter) {
      const clothTargetGain =
        !isForwardPlay || inVacuum || silenceAct3 ? 0.0 : Math.min(0.18, clothEnergy * 0.16);
      this.clothFoleyGain.gain.setTargetAtTime(clothTargetGain, now, 0.05);
      this.clothFilter.frequency.setTargetAtTime(340 + clothEnergy * 840, now, 0.05);
    }

    if (isForwardPlay && this.lastT >= 0 && frame.t > this.lastT && frame.t - this.lastT < 0.6) {
      for (const ev of HAMMER_STRIKES) {
        if (this.lastT < ev.time && frame.t >= ev.time) {
          this.triggerHammerStrike(ev.intensity, ev.sphereBurst);
        }
      }
      if (this.lastT < PATTI_UNPIN_TIME && frame.t >= PATTI_UNPIN_TIME) {
        this.triggerPattiRipSnap(headPos);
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

      // 3D positional wet cultist footsteps & crawling scrapes driven by live bone floor contacts!
      if (!inVacuum && live && live.floorContacts.length > 0) {
        for (let i = 0; i < live.floorContacts.length; i++) {
          const contact = live.floorContacts[i];
          const kind = contact.contactKind;
          if (!kind || kind === 'nail') continue;
          const actorKey = contact.actorId ?? kind;
          const cooldown = FOOTSTEP_COOLDOWN_S[kind];
          const nextAllowed = this.actorStepCooldowns.get(actorKey) ?? -1;
          if (now >= nextAllowed) {
            this.actorStepCooldowns.set(actorKey, now + cooldown);
            this.triggerFloorFootstep(contact.worldX, contact.worldZ, kind, contact.strength * 2.4);
          }
        }
      }
    }
    if (frame.t < 20.0) {
      this.dreamWhisperTriggered = false;
    }

    this.lastT = frame.t;
  }

  public dispose(): void {
    this.actorStepCooldowns.clear();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
