import type * as THREE from 'three/webgpu';
import type { FilmFrameState } from '../timeline';
import type { FilmSequencer } from '../sequencer';

export interface MasterExportOptions {
  projectId: string;
  canvas: HTMLCanvasElement;
  camera: THREE.PerspectiveCamera;
  sequencer: FilmSequencer;
  duration: number;
  startTime: number;
  fps?: 30 | 60;
  clipMaxSeconds?: number;
  surveillance: boolean;
  neuralPbrEnabled: boolean;
  isDisposed: () => boolean;
  renderFrame: () => void;
  onProgress: (progress: number, time: number, frame?: FilmFrameState) => void;
}

/**
 * Deterministic fixed-timestep 30fps/60fps WebM master video exporter (with clean PNG still fallback).
 */
export async function exportMasterVideo(opts: MasterExportOptions): Promise<void> {
  const {
    projectId,
    canvas,
    camera,
    sequencer,
    duration,
    startTime,
    fps = 30,
    clipMaxSeconds = 12.0,
    surveillance,
    neuralPbrEnabled,
    isDisposed,
    renderFrame,
    onProgress,
  } = opts;

  const stream = canvas.captureStream ? canvas.captureStream(fps) : null;
  if (!stream || typeof MediaRecorder === 'undefined') {
    const frame = sequencer.evaluateFilmAt(startTime, camera, {
      surveillance,
      stepInside: false,
      neuralMix: neuralPbrEnabled ? 1.0 : 0.0,
      debugMode: 0,
    });
    renderFrame();
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectId}-shot-${frame.shot.code}.png`;
    a.click();
    return;
  }

  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, {
    mimeType: mime,
    videoBitsPerSecond: fps === 60 ? 20_000_000 : 12_000_000,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const donePromise = new Promise<void>((resolve) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectId}-${fps}fps.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      resolve();
    };
  });

  recorder.start();
  const startT = startTime >= duration - 1 ? 0 : startTime;
  const clipSeconds = Math.min(clipMaxSeconds, duration - startT);
  const totalFrames = Math.max(fps, Math.floor(clipSeconds * fps));
  const stepDt = 1 / fps;

  for (let f = 0; f < totalFrames; f++) {
    if (isDisposed()) break;
    const sampleT = startT + f * stepDt;
    const frame = sequencer.evaluateFilmAt(
      sampleT,
      camera,
      {
        surveillance,
        stepInside: false,
        neuralMix: neuralPbrEnabled ? 1.0 : 0.0,
        debugMode: 0,
      },
      undefined,
      stepDt,
    );
    renderFrame();
    if (f % 5 === 0 || f === totalFrames - 1) {
      onProgress((f + 1) / totalFrames, sampleT, frame);
    }
    await new Promise((r) => setTimeout(r, 16));
  }

  recorder.stop();
  await donePromise;
}
