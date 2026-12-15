import * as THREE from 'three/webgpu';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { FilmUniforms } from '../shaders';
import type { StudioLightPreset, StudioStationSpec } from './studioRegistry';

export const STUDIO_PICK_LAYER = 1;

export interface StudioPlaqueHandle {
  stationId: string;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  frameMat: THREE.MeshStandardMaterial;
  setActive: (active: boolean) => void;
  setHovered: (hovered: boolean) => void;
}

export interface CalibratedStudioEnvironment {
  root: THREE.Group;
  applyLightingPreset: (preset: StudioLightPreset, uniforms: FilmUniforms) => void;
  dispose: () => void;
}

/** Generate a crisp calibrated 1.0m major / 0.25m minor metric studio floor texture. */
function createMetricGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Matte neutral architectural graphite base (1 tile = 2m x 2m)
  ctx.fillStyle = '#1b1e23';
  ctx.fillRect(0, 0, size, size);

  // Subtle checkerboard tonal modulation per 1.0m square so spatial distance reads effortlessly
  ctx.fillStyle = '#1e2228';
  ctx.fillRect(0, 0, size / 2, size / 2);
  ctx.fillRect(size / 2, size / 2, size / 2, size / 2);

  // 0.25m minor subdivisions (8 cells per 2m tile)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
  ctx.lineWidth = 2;
  const minorStep = size / 8;
  for (let i = 1; i < 8; i++) {
    const p = i * minorStep;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // 1.0m major grid lines
  ctx.strokeStyle = 'rgba(226, 224, 216, 0.18)';
  ctx.lineWidth = 4;
  for (const p of [0, size / 2]) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Calibration crosshairs at 1.0m intersections
  ctx.strokeStyle = 'rgba(163, 230, 53, 0.32)';
  ctx.lineWidth = 3;
  for (const cx of [0, size / 2]) {
    for (const cy of [0, size / 2]) {
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy);
      ctx.lineTo(cx + 14, cy);
      ctx.moveTo(cx, cy - 14);
      ctx.lineTo(cx, cy + 14);
      ctx.stroke();
    }
  }

  // Subtle "1.0m" calibration stamp inside each major meter cell
  ctx.fillStyle = 'rgba(218, 222, 230, 0.22)';
  ctx.font = '600 22px "Courier Prime", monospace';
  ctx.fillText('1.0m', 18, 36);
  ctx.fillText('1.0m', size / 2 + 18, size / 2 + 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22); // 44m x 44m calibrated floor
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Generate calibrated vertical elevation ruler texture (0m..7m) for the rear studio cyclorama wall. */
function createBackdropRulerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#101216');
  grad.addColorStop(1, '#181b20');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Horizontal elevation lines every 1.0m up to 7.0m (bottom = 0m, top = 7m)
  for (let m = 0; m <= 7; m++) {
    const y = h - (m / 7) * h;
    ctx.strokeStyle = m === 1 || m === 2 || m === 6 ? 'rgba(230, 223, 211, 0.22)' : 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = m % 2 === 0 ? 2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();

    if (m > 0 && m < 7) {
      ctx.fillStyle = 'rgba(220, 224, 232, 0.34)';
      ctx.font = '600 18px "Courier Prime", monospace';
      ctx.fillText(`${m}.0m`, 24, y - 6);
      ctx.fillText(`${m}.0m`, w - 82, y - 6);
    }
  }

  // Highlight NarahJL key vertical reference marks (1.70m ANNY human, 5.80m brutalist soffit)
  const yActor = h - (1.70 / 7) * h;
  ctx.strokeStyle = 'rgba(163, 230, 53, 0.45)';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, yActor);
  ctx.lineTo(w, yActor);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(190, 242, 100, 0.80)';
  ctx.font = '600 20px "Courier Prime", monospace';
  ctx.fillText('ANNY 1.70m', 180, yActor - 8);

  const ySoffit = h - (5.80 / 7) * h;
  ctx.strokeStyle = 'rgba(230, 200, 155, 0.40)';
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(0, ySoffit);
  ctx.lineTo(w, ySoffit);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(235, 212, 174, 0.72)';
  ctx.fillText('BRUTALIST AISLE SOFFIT 5.80m', 180, ySoffit - 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Build a sharp procedural studio display plaque texture for an in-world 3D lectern. */
function createPlaqueCanvasTexture(
  station: StudioStationSpec,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 768;
  const h = 480;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Matte anodized obsidian card face
  ctx.fillStyle = '#0e1013';
  ctx.fillRect(0, 0, w, h);

  // Subtle top architectural bar
  const accent =
    station.space === 'gym' ? '#a3e635' : station.space === 'zoo' ? '#e6c89a' : '#8ecae6';
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, 7);

  // Crisp inner hairline border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 18, w - 28, h - 32);

  // Space & station index kicker (plain unboxed metadata, no pills)
  ctx.fillStyle = accent;
  ctx.font = '600 22px "Courier Prime", monospace';
  const spaceLabel =
    station.space === 'gym' ? 'GYM' : station.space === 'zoo' ? 'ZOO' : 'MUSEUM';
  ctx.fillText(`${spaceLabel}  ·  ${station.code}`, 42, 64);

  ctx.fillStyle = 'rgba(220, 224, 232, 0.45)';
  ctx.font = '500 18px "Courier Prime", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('CLICK TO FOCUS', w - 42, 64);
  ctx.textAlign = 'left';

  // Exhibit Title
  ctx.fillStyle = '#f2efe9';
  ctx.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(station.title, 42, 114);

  // Subtitle
  ctx.fillStyle = 'rgba(222, 224, 230, 0.72)';
  ctx.font = '500 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(station.subtitle, 42, 150);

  // Hairline rule
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(42, 174);
  ctx.lineTo(w - 42, 174);
  ctx.stroke();

  // Technical spec rows (tabular monospace)
  ctx.font = '500 19px "Courier Prime", monospace';
  let y = 212;
  for (const line of station.specs.slice(0, 4)) {
    ctx.fillStyle = accent;
    ctx.fillRect(42, y - 12, 6, 6);
    ctx.fillStyle = '#dce0e8';
    ctx.fillText(line.slice(0, 62), 62, y);
    y += 38;
  }

  // Concise wrapped prose summary at bottom
  ctx.fillStyle = 'rgba(208, 212, 220, 0.72)';
  ctx.font = '400 18px "Plus Jakarta Sans", system-ui, sans-serif';
  const words = station.description.split(' ');
  let lineBuf = '';
  let py = 382;
  for (const word of words) {
    const test = lineBuf ? `${lineBuf} ${word}` : word;
    if (ctx.measureText(test).width > w - 84 && lineBuf) {
      ctx.fillText(lineBuf, 42, py);
      lineBuf = word;
      py += 26;
      if (py > 446) break;
    } else {
      lineBuf = test;
    }
  }
  if (lineBuf && py <= 446) ctx.fillText(lineBuf, 42, py);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Create a composite 4-part architectural museum lectern stand with an angled high-res
 * procedural plaque and a layer-1 click proxy for smooth raycast focus.
 */
export function createStudioPlaqueStand(
  station: StudioStationSpec,
  maxAnisotropy: number,
): StudioPlaqueHandle {
  const group = new THREE.Group();
  group.name = `Plaque_${station.id}`;
  group.position.set(station.plaquePos[0], station.plaquePos[1], station.plaquePos[2]);
  group.rotation.y = station.plaqueRotY;

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x20242b,
    roughness: 0.42,
    metalness: 0.78,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x2c323b,
    roughness: 0.34,
    metalness: 0.82,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });

  // 1. Weighted floor base plate (bottom-center flush at y = 0)
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.036, 0.40), metalMat);
  basePlate.position.set(0, 0.018, 0);
  group.add(basePlate);

  // 2. Twin tapered architectural columns
  for (const sx of [-0.18, 0.18]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.78, 0.044), metalMat);
    post.position.set(sx, 0.41, -0.02);
    group.add(post);
  }

  // 3. Angled lectern housing frame (tilted 34 deg for crisp readability from both eye-level & orbit)
  const head = new THREE.Group();
  head.position.set(0, 0.84, 0.01);
  head.rotation.x = -0.58;
  group.add(head);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.74, 0.045), frameMat);
  head.add(housing);

  // 4. High-anisotropy procedural plaque face (offset +0.024m in Z to avoid z-fighting)
  const plaqueTex = createPlaqueCanvasTexture(station, maxAnisotropy);
  const faceMat = new THREE.MeshBasicMaterial({ map: plaqueTex });
  const faceMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.10, 0.685), faceMat);
  faceMesh.position.set(0, 0, 0.024);
  head.add(faceMesh);

  // Dedicated invisible layer-1 raycast target covering the lectern & generous touch padding
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 1.24, 0.62),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.set(0, 0.66, 0.02);
  hitMesh.layers.set(STUDIO_PICK_LAYER);
  hitMesh.userData.stationId = station.id;
  group.add(hitMesh);

  let isActive = false;
  let isHovered = false;

  const syncVisual = () => {
    if (isActive) {
      frameMat.emissive.setHex(0xd8d0be);
      frameMat.emissiveIntensity = 0.42;
    } else if (isHovered) {
      frameMat.emissive.setHex(0xa3e635);
      frameMat.emissiveIntensity = 0.28;
    } else {
      frameMat.emissive.setHex(0x000000);
      frameMat.emissiveIntensity = 0.0;
    }
  };

  return {
    stationId: station.id,
    group,
    hitMesh,
    frameMat,
    setActive: (active: boolean) => {
      isActive = active;
      syncVisual();
    },
    setHovered: (hovered: boolean) => {
      isHovered = hovered;
      syncVisual();
    },
  };
}

/** Build a clean beveled studio display pedestal (bottom-center flush at y = 0). */
export function createStudioPedestal(
  width: number,
  height: number,
  depth: number,
  accentHex = 0x3b424d,
): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d22,
    roughness: 0.72,
    metalness: 0.18,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.36,
    metalness: 0.65,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.05, depth + 0.08), trimMat);
  plinth.position.y = 0.025;
  g.add(plinth);

  const bodyH = Math.max(0.08, height - 0.08);
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, bodyH, depth), baseMat);
  body.position.y = 0.05 + bodyH * 0.5;
  g.add(body);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(width + 0.03, 0.03, depth + 0.03), trimMat);
  cap.position.y = height - 0.015;
  g.add(cap);

  return g;
}

/**
 * Create the calibrated metric studio room + 4-preset physical lighting rig
 * (Studio Neutral, Act I Sodium & Clerestory, Act II Moss Eclipse, Act III Arterial Crimson).
 */
export function createCalibratedStudioEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGPURenderer,
  isSoftwareGl: boolean,
): CalibratedStudioEnvironment {
  const root = new THREE.Group();
  root.name = 'CalibratedMetricStudio';
  scene.add(root);

  const maxAniso = isSoftwareGl ? 2 : Math.min(8, renderer.getMaxAnisotropy?.() ?? 4);

  // Neutral Studio RoomEnvironment PMREM for honest lookdev & metallic speculars
  let studioEnvTex: THREE.Texture | null = null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    studioEnvTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = studioEnvTex;
    scene.environmentIntensity = 0.72;
    pmrem.dispose();
  } catch {
    // Graceful skip if PMREM unsupported
  }

  scene.background = new THREE.Color(0x111317);
  scene.fog = new THREE.FogExp2(0x111317, 0.018);

  // 1. Calibrated 1.0m / 0.25m Metric Studio Floor (44m x 44m, y = 0)
  const gridTex = createMetricGridTexture(maxAniso);
  const floorMat = new THREE.MeshStandardMaterial({
    map: gridTex,
    roughness: 0.74,
    metalness: 0.08,
  });
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = !isSoftwareGl;
  root.add(floorMesh);

  // 2. Calibrated Rear Architectural Metric Backdrop Wall (z = -7.2m, height = 7.0m)
  const rulerTex = createBackdropRulerTexture(maxAniso);
  const wallMat = new THREE.MeshStandardMaterial({
    map: rulerTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 7.0), wallMat);
  backWall.position.set(0, 3.5, -7.2);
  root.add(backWall);

  // Subtle architectural base molding along rear wall
  const baseboard = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.12, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.65, metalness: 0.3 }),
  );
  baseboard.position.set(0, 0.06, -7.12);
  root.add(baseboard);

  // 3. Balanced 3-Point Studio Lighting Rig + Hemisphere Fill + Upward Crimson/Eclipse Accent Light
  const hemi = new THREE.HemisphereLight(0xdce6f5, 0x262930, 0.78);
  root.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.15);
  keyLight.position.set(6.5, 11.5, 8.5);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 38;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  root.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xa8c6e8, 0.85);
  fillLight.position.set(-9.5, 6.2, 5.5);
  root.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xd2e4ff, 1.05);
  rimLight.position.set(0.5, 8.0, -9.5);
  root.add(rimLight);

  const floorAccentLight = new THREE.PointLight(0xcc1414, 0.0, 24, 1.5);
  floorAccentLight.position.set(0, 0.55, 1.5);
  root.add(floorAccentLight);

  const applyLightingPreset = (preset: StudioLightPreset, uniforms: FilmUniforms) => {
    if (preset === 'studio') {
      (scene.background as THREE.Color).setHex(0x111317);
      (scene.fog as THREE.FogExp2).color.setHex(0x111317);
      (scene.fog as THREE.FogExp2).density = 0.015;
      scene.environmentIntensity = 0.72;
      hemi.color.setHex(0xdce6f5);
      hemi.groundColor.setHex(0x282c34);
      hemi.intensity = 0.78;
      keyLight.color.setHex(0xfff6eb);
      keyLight.intensity = 2.15;
      fillLight.color.setHex(0xa8c6e8);
      fillLight.intensity = 0.85;
      rimLight.color.setHex(0xd4e5ff);
      rimLight.intensity = 1.05;
      floorAccentLight.intensity = 0.0;

      uniforms.uFluorescentK.value = 0.92;
      uniforms.uEclipseMix.value = 0.0;
      uniforms.uMossSplit.value = 0.0;
      uniforms.uCrimsonBleed.value = 0.0;
      uniforms.uOrbGlow.value = 0.0;
    } else if (preset === 'act1') {
      // Act I: Warm aged sodium-ivory overhead tube vs cold cyan-slate clerestory slits & warm rust floor bounce
      (scene.background as THREE.Color).setHex(0x07090c);
      (scene.fog as THREE.FogExp2).color.setHex(0x07090c);
      (scene.fog as THREE.FogExp2).density = 0.022;
      scene.environmentIntensity = 0.44;
      hemi.color.setHex(0x74a3cc);
      hemi.groundColor.setHex(0x2b1c15);
      hemi.intensity = 0.42;
      keyLight.color.setHex(0xffdfa8);
      keyLight.intensity = 2.35;
      fillLight.color.setHex(0x5d8eb8);
      fillLight.intensity = 0.78;
      rimLight.color.setHex(0x88b8e0);
      rimLight.intensity = 1.25;
      floorAccentLight.color.setHex(0xc87846);
      floorAccentLight.intensity = 6.0;

      uniforms.uFluorescentK.value = 1.0;
      uniforms.uEclipseMix.value = 0.0;
      uniforms.uMossSplit.value = 0.0;
      uniforms.uCrimsonBleed.value = 0.0;
      uniforms.uOrbGlow.value = 0.0;
    } else if (preset === 'act2') {
      // Act II: Painting 2 oxidized moss-green cosmic eclipse rim & ambient wrap
      (scene.background as THREE.Color).setHex(0x071109);
      (scene.fog as THREE.FogExp2).color.setHex(0x071109);
      (scene.fog as THREE.FogExp2).density = 0.017;
      scene.environmentIntensity = 0.36;
      hemi.color.setHex(0x7ca658);
      hemi.groundColor.setHex(0x162212);
      hemi.intensity = 0.56;
      keyLight.color.setHex(0xc2de92);
      keyLight.intensity = 1.85;
      fillLight.color.setHex(0x4b6e35);
      fillLight.intensity = 0.85;
      rimLight.color.setHex(0xd6f0a8);
      rimLight.intensity = 1.75;
      floorAccentLight.color.setHex(0x6da642);
      floorAccentLight.intensity = 12.0;

      uniforms.uFluorescentK.value = 0.12;
      uniforms.uEclipseMix.value = 1.0;
      uniforms.uMossSplit.value = 1.0;
      uniforms.uCrimsonBleed.value = 0.0;
      uniforms.uOrbGlow.value = 1.0;
    } else {
      // Act III: Arterial crimson blood pool uplight against obsidian shadow floor
      (scene.background as THREE.Color).setHex(0x0a0607);
      (scene.fog as THREE.FogExp2).color.setHex(0x0a0607);
      (scene.fog as THREE.FogExp2).density = 0.020;
      scene.environmentIntensity = 0.30;
      hemi.color.setHex(0x525866);
      hemi.groundColor.setHex(0x4d090b);
      hemi.intensity = 0.40;
      keyLight.color.setHex(0xd6dce8);
      keyLight.intensity = 1.25;
      fillLight.color.setHex(0xb81a1f);
      fillLight.intensity = 1.15;
      rimLight.color.setHex(0x9ab0c8);
      rimLight.intensity = 0.95;
      floorAccentLight.color.setHex(0xe0161c);
      floorAccentLight.intensity = 34.0;

      uniforms.uFluorescentK.value = 0.18;
      uniforms.uEclipseMix.value = 0.28;
      uniforms.uMossSplit.value = 0.0;
      uniforms.uCrimsonBleed.value = 1.0;
      uniforms.uOrbGlow.value = 0.25;
    }
  };

  const dispose = () => {
    studioEnvTex?.dispose();
    gridTex.dispose();
    rulerTex.dispose();
    floorMat.dispose();
    wallMat.dispose();
  };

  return { root, applyLightingPreset, dispose };
}
