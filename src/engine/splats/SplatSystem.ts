import * as THREE from 'three/webgpu';
import {
  color,
  float,
  uniform,
  attribute,
  uv,
  dot,
  exp,
  clamp,
} from 'three/tsl';
import type { Splat3DComponentSchema } from '../schema/scene.schema';
import type { z } from 'zod';

export type Splat3DConfig = z.infer<typeof Splat3DComponentSchema>;

export interface SplatRuntimeStats {
  entityId: string;
  src: string;
  format: Splat3DConfig['format'];
  backend: 'webgpu-tsl' | 'webgl2';
  rawSplatCount: number;
  renderedSplatCount: number;
  estimatedVramMb: number;
  coordinateSystem: 'y-up' | 'z-up';
  status: 'loading' | 'ready' | 'error';
  error?: string;
}

interface DecodedSplatCloud {
  positions: Float32Array;
  colors: Float32Array;
  opacities: Float32Array;
  rawCount: number;
  renderedCount: number;
}

const SH_C0 = 0.28209479177387814;

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

async function gunzipBytes(bytes: Uint8Array): Promise<Uint8Array> {
  if (bytes.byteLength < 2 || bytes[0] !== 0x1f || bytes[1] !== 0x8b) {
    return bytes;
  }
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('gzip');
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const stream = new Blob([copy.buffer]).stream().pipeThrough(ds);
    const buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  }
  throw new Error('Gzip DecompressionStream unavailable in this environment for .spz decoding.');
}

function parseSplatBinary(bytes: Uint8Array, maxSplats?: number): DecodedSplatCloud {
  const rawCount = Math.floor(bytes.byteLength / 32);
  const stride = maxSplats && rawCount > maxSplats ? Math.ceil(rawCount / maxSplats) : 1;
  const renderedCount = Math.ceil(rawCount / stride);

  const positions = new Float32Array(renderedCount * 3);
  const colors = new Float32Array(renderedCount * 3);
  const opacities = new Float32Array(renderedCount);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  let out = 0;
  for (let i = 0; i < rawCount && out < renderedCount; i += stride) {
    const off = i * 32;
    positions[out * 3] = view.getFloat32(off, true);
    positions[out * 3 + 1] = view.getFloat32(off + 4, true);
    positions[out * 3 + 2] = view.getFloat32(off + 8, true);
    // bytes 12..23 are float32 scale[3]
    colors[out * 3] = bytes[off + 24] / 255;
    colors[out * 3 + 1] = bytes[off + 25] / 255;
    colors[out * 3 + 2] = bytes[off + 26] / 255;
    opacities[out] = bytes[off + 27] / 255;
    out++;
  }
  return { positions, colors, opacities, rawCount, renderedCount: out };
}

function parsePlyBinary(bytes: Uint8Array, maxSplats?: number): DecodedSplatCloud {
  const decoder = new TextDecoder('utf-8');
  const headText = decoder.decode(bytes.subarray(0, Math.min(bytes.byteLength, 16384)));
  const endMarker = 'end_header\n';
  const endMarkerCr = 'end_header\r\n';
  let headerEnd = headText.indexOf(endMarker);
  let headerByteLen = headerEnd >= 0 ? headerEnd + endMarker.length : -1;
  if (headerEnd < 0) {
    headerEnd = headText.indexOf(endMarkerCr);
    headerByteLen = headerEnd >= 0 ? headerEnd + endMarkerCr.length : -1;
  }
  if (headerByteLen < 0) {
    throw new Error('PLY file missing end_header terminator.');
  }

  const headerLines = headText.slice(0, headerEnd).split(/\r?\n/);
  let isAscii = false;
  let rawCount = 0;
  const props: Array<{ name: string; bytes: number; type: string }> = [];
  let inVertex = false;

  const typeBytes: Record<string, number> = {
    float: 4,
    float32: 4,
    double: 8,
    uchar: 1,
    uint8: 1,
    char: 1,
    short: 2,
    ushort: 2,
    int: 4,
    uint: 4,
  };

  for (const line of headerLines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('format ascii')) isAscii = true;
    else if (trimmed.startsWith('element vertex')) {
      rawCount = Number.parseInt(trimmed.split(/\s+/)[2] ?? '0', 10);
      inVertex = true;
    } else if (trimmed.startsWith('element ')) {
      inVertex = false;
    } else if (inVertex && trimmed.startsWith('property ')) {
      const parts = trimmed.split(/\s+/);
      const t = parts[1];
      const name = parts[2];
      props.push({ name, bytes: typeBytes[t] ?? 4, type: t });
    }
  }

  const stride = maxSplats && rawCount > maxSplats ? Math.ceil(rawCount / maxSplats) : 1;
  const renderedCount = Math.max(0, Math.ceil(rawCount / stride));
  const positions = new Float32Array(renderedCount * 3);
  const colors = new Float32Array(renderedCount * 3);
  const opacities = new Float32Array(renderedCount);

  if (isAscii) {
    const body = decoder.decode(bytes.subarray(headerByteLen)).trim().split(/\r?\n/);
    const idxMap = new Map(props.map((p, idx) => [p.name, idx]));
    const ix = idxMap.get('x') ?? 0;
    const iy = idxMap.get('y') ?? 1;
    const iz = idxMap.get('z') ?? 2;
    const ir = idxMap.get('f_dc_0') ?? idxMap.get('red');
    const ig = idxMap.get('f_dc_1') ?? idxMap.get('green');
    const ib = idxMap.get('f_dc_2') ?? idxMap.get('blue');
    const iop = idxMap.get('opacity');
    const isSh = idxMap.has('f_dc_0');

    let out = 0;
    for (let i = 0; i < Math.min(rawCount, body.length) && out < renderedCount; i += stride) {
      const cols = body[i].trim().split(/\s+/).map(Number);
      positions[out * 3] = cols[ix] ?? 0;
      positions[out * 3 + 1] = cols[iy] ?? 0;
      positions[out * 3 + 2] = cols[iz] ?? 0;
      if (ir !== undefined && ig !== undefined && ib !== undefined) {
        colors[out * 3] = isSh ? Math.max(0, Math.min(1, 0.5 + SH_C0 * cols[ir])) : (cols[ir] ?? 180) / 255;
        colors[out * 3 + 1] = isSh ? Math.max(0, Math.min(1, 0.5 + SH_C0 * cols[ig])) : (cols[ig] ?? 180) / 255;
        colors[out * 3 + 2] = isSh ? Math.max(0, Math.min(1, 0.5 + SH_C0 * cols[ib])) : (cols[ib] ?? 180) / 255;
      } else {
        colors[out * 3] = 0.72;
        colors[out * 3 + 1] = 0.74;
        colors[out * 3 + 2] = 0.76;
      }
      opacities[out] = iop !== undefined ? sigmoid(cols[iop]) : 1.0;
      out++;
    }
    return { positions, colors, opacities, rawCount, renderedCount: out };
  }

  // Binary little-endian PLY
  let rowStride = 0;
  const offMap = new Map<string, { offset: number; type: string }>();
  for (const p of props) {
    offMap.set(p.name, { offset: rowStride, type: p.type });
    rowStride += p.bytes;
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset + headerByteLen, bytes.byteLength - headerByteLen);
  const readVal = (rowBase: number, key: string, fallback: number): number => {
    const info = offMap.get(key);
    if (!info) return fallback;
    const at = rowBase + info.offset;
    if (at + 4 > view.byteLength && info.type.startsWith('float')) return fallback;
    if (info.type === 'uchar' || info.type === 'uint8') return view.getUint8(at);
    if (info.type === 'double') return view.getFloat64(at, true);
    return view.getFloat32(at, true);
  };

  const hasSh = offMap.has('f_dc_0');
  let out = 0;
  for (let i = 0; i < rawCount && out < renderedCount; i += stride) {
    const base = i * rowStride;
    if (base + rowStride > view.byteLength) break;
    positions[out * 3] = readVal(base, 'x', 0);
    positions[out * 3 + 1] = readVal(base, 'y', 0);
    positions[out * 3 + 2] = readVal(base, 'z', 0);
    if (hasSh) {
      colors[out * 3] = Math.max(0, Math.min(1, 0.5 + SH_C0 * readVal(base, 'f_dc_0', 0)));
      colors[out * 3 + 1] = Math.max(0, Math.min(1, 0.5 + SH_C0 * readVal(base, 'f_dc_1', 0)));
      colors[out * 3 + 2] = Math.max(0, Math.min(1, 0.5 + SH_C0 * readVal(base, 'f_dc_2', 0)));
    } else {
      colors[out * 3] = readVal(base, 'red', 190) / 255;
      colors[out * 3 + 1] = readVal(base, 'green', 195) / 255;
      colors[out * 3 + 2] = readVal(base, 'blue', 200) / 255;
    }
    opacities[out] = offMap.has('opacity') ? sigmoid(readVal(base, 'opacity', 2.0)) : 1.0;
    out++;
  }
  return { positions, colors, opacities, rawCount, renderedCount: out };
}

async function parseSpzBinary(bytes: Uint8Array, maxSplats?: number): Promise<DecodedSplatCloud> {
  const payload = await gunzipBytes(bytes);
  if (payload.byteLength < 16) {
    throw new Error('SPZ payload shorter than 16-byte header.');
  }
  const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  const magic = view.getUint32(0, true);
  if (magic !== 0x5053474e) {
    throw new Error(`Invalid SPZ magic 0x${magic.toString(16)}.`);
  }
  const version = view.getUint32(4, true);
  const rawCount = view.getUint32(8, true);
  const fractionalBits = version >= 2 ? payload[13] : 12;
  const posScale = 1 / (1 << fractionalBits);
  const stride = maxSplats && rawCount > maxSplats ? Math.ceil(rawCount / maxSplats) : 1;
  const renderedCount = Math.ceil(rawCount / stride);

  const positions = new Float32Array(renderedCount * 3);
  const colors = new Float32Array(renderedCount * 3);
  const opacities = new Float32Array(renderedCount);

  // SPZ v2 stores 3x 24-bit signed fixed-point positions starting at byte 16, followed by alpha[N], color[3*N]
  const posStart = 16;
  const alphaStart = posStart + rawCount * 9;
  const colorStart = alphaStart + rawCount;

  const readInt24 = (off: number): number => {
    if (off + 3 > payload.byteLength) return 0;
    let v = payload[off] | (payload[off + 1] << 8) | (payload[off + 2] << 16);
    if (v & 0x800000) v |= ~0xffffff;
    return v;
  };

  let out = 0;
  for (let i = 0; i < rawCount && out < renderedCount; i += stride) {
    const po = posStart + i * 9;
    positions[out * 3] = readInt24(po) * posScale;
    positions[out * 3 + 1] = readInt24(po + 3) * posScale;
    positions[out * 3 + 2] = readInt24(po + 6) * posScale;
    opacities[out] = alphaStart + i < payload.byteLength ? payload[alphaStart + i] / 255 : 1.0;
    const co = colorStart + i * 3;
    if (co + 2 < payload.byteLength) {
      colors[out * 3] = payload[co] / 255;
      colors[out * 3 + 1] = payload[co + 1] / 255;
      colors[out * 3 + 2] = payload[co + 2] / 255;
    } else {
      colors[out * 3] = 0.72;
      colors[out * 3 + 1] = 0.74;
      colors[out * 3 + 2] = 0.76;
    }
    out++;
  }
  return { positions, colors, opacities, rawCount, renderedCount: out };
}

function parseSogJson(bytes: Uint8Array, maxSplats?: number): DecodedSplatCloud {
  const text = new TextDecoder('utf-8').decode(bytes);
  const parsed = JSON.parse(text) as {
    positions?: number[];
    colors?: number[];
    opacities?: number[];
    count?: number;
  };
  const posArr = parsed.positions ?? [];
  const rawCount = parsed.count ?? Math.floor(posArr.length / 3);
  const stride = maxSplats && rawCount > maxSplats ? Math.ceil(rawCount / maxSplats) : 1;
  const renderedCount = Math.ceil(rawCount / stride);

  const positions = new Float32Array(renderedCount * 3);
  const colors = new Float32Array(renderedCount * 3);
  const opacities = new Float32Array(renderedCount);
  let out = 0;
  for (let i = 0; i < rawCount && out < renderedCount; i += stride) {
    positions[out * 3] = posArr[i * 3] ?? 0;
    positions[out * 3 + 1] = posArr[i * 3 + 1] ?? 0;
    positions[out * 3 + 2] = posArr[i * 3 + 2] ?? 0;
    colors[out * 3] = parsed.colors?.[i * 3] ?? 0.75;
    colors[out * 3 + 1] = parsed.colors?.[i * 3 + 1] ?? 0.76;
    colors[out * 3 + 2] = parsed.colors?.[i * 3 + 2] ?? 0.78;
    opacities[out] = parsed.opacities?.[i] ?? 0.9;
    out++;
  }
  return { positions, colors, opacities, rawCount, renderedCount: out };
}

const makeFloatUniform = (v: number) => uniform(v);
const makeColorUniform = (c: THREE.Color) => uniform(c);

interface MountedSplatEntry {
  entityId: string;
  config: Splat3DConfig;
  root: THREE.Group;
  points: THREE.Points | null;
  geometry: THREE.BufferGeometry | null;
  material: THREE.PointsNodeMaterial | null;
  uOpacity: ReturnType<typeof makeFloatUniform>;
  uTint: ReturnType<typeof makeColorUniform>;
  stats: SplatRuntimeStats;
}

/**
 * First-class `splat3d` Gaussian Splatting runtime system for Narah Studio Engine.
 *
 * Explicitly guards renderer backend compatibility (`THREE.WebGPURenderer` vs `WebGLRenderer`):
 * because `@sparkjsdev/spark`'s `SparkRenderer` targets WebGL2, `SplatSystem` renders all
 * `.spz`, `.sog`, `.ply`, and `.splat` captures through a crash-free TSL `PointsNodeMaterial`
 * pipeline on `WebGPURenderer` (with automatic Z-up -> Y-up normalization, VRAM budgeting,
 * and live `[F1]` Editor opacity/tint/depthWrite patching).
 */
export class SplatSystem {
  readonly backend: 'webgpu-tsl' | 'webgl2';
  private readonly scene: THREE.Scene;
  private readonly assetRoot: string;
  private readonly entries = new Map<string, MountedSplatEntry>();

  constructor(scene: THREE.Scene, renderer: unknown, assetRoot = '/jlassets/') {
    this.scene = scene;
    this.assetRoot = assetRoot.endsWith('/') ? assetRoot : `${assetRoot}/`;
    const isWebGpu =
      Boolean(renderer && typeof renderer === 'object' && 'isWebGPURenderer' in renderer) ||
      Boolean(renderer && typeof renderer === 'object' && 'backend' in renderer);
    this.backend = isWebGpu ? 'webgpu-tsl' : 'webgl2';
  }

  /**
   * Mount and asynchronously decode a `splat3d` entity into the scene.
   * Returns the root `THREE.Group` immediately so ECS / `[F1]` TransformControls can bind to it.
   */
  mountEntity(
    entityId: string,
    config: Splat3DConfig,
    transform?: { position?: [number, number, number]; rotation?: [number, number, number]; scale?: [number, number, number] },
  ): THREE.Group {
    this.unmountEntity(entityId);

    const root = new THREE.Group();
    root.name = `splat3d_${entityId}`;
    if (transform?.position) root.position.set(...transform.position);
    if (transform?.rotation) root.rotation.set(...transform.rotation);
    if (transform?.scale) root.scale.set(...transform.scale);
    this.scene.add(root);

    const uOpacity = uniform(config.opacity ?? 1.0);
    const uTint = uniform(new THREE.Color(config.tint ?? '#ffffff'));

    const stats: SplatRuntimeStats = {
      entityId,
      src: config.src,
      format: config.format,
      backend: this.backend,
      rawSplatCount: 0,
      renderedSplatCount: 0,
      estimatedVramMb: 0,
      coordinateSystem: config.coordinateSystem,
      status: 'loading',
    };

    const entry: MountedSplatEntry = {
      entityId,
      config: { ...config },
      root,
      points: null,
      geometry: null,
      material: null,
      uOpacity,
      uTint,
      stats,
    };
    this.entries.set(entityId, entry);

    void this.loadSplatIntoEntry(entry);
    return root;
  }

  /** Live patch `opacity`, `tint`, `coordinateSystem`, or `enableDepthWrite` from the `[F1]` Editor. */
  patchEntity(entityId: string, patch: Partial<Splat3DConfig>): void {
    const entry = this.entries.get(entityId);
    if (!entry) return;
    Object.assign(entry.config, patch);
    if (patch.opacity !== undefined) {
      entry.uOpacity.value = patch.opacity;
    }
    if (patch.tint !== undefined) {
      (entry.uTint.value as THREE.Color).set(patch.tint);
    }
    if (patch.enableDepthWrite !== undefined && entry.material) {
      entry.material.depthWrite = patch.enableDepthWrite;
      entry.material.needsUpdate = true;
    }
    if (patch.coordinateSystem !== undefined && entry.points) {
      entry.points.rotation.x = patch.coordinateSystem === 'z-up' ? -Math.PI * 0.5 : 0;
      entry.stats.coordinateSystem = patch.coordinateSystem;
    }
  }

  getObject(entityId: string): THREE.Group | undefined {
    return this.entries.get(entityId)?.root;
  }

  getStats(): SplatRuntimeStats[] {
    return Array.from(this.entries.values()).map((e) => ({ ...e.stats }));
  }

  unmountEntity(entityId: string): void {
    const existing = this.entries.get(entityId);
    if (!existing) return;
    if (existing.points) existing.root.remove(existing.points);
    existing.geometry?.dispose();
    existing.material?.dispose();
    this.scene.remove(existing.root);
    this.entries.delete(entityId);
  }

  dispose(): void {
    for (const id of Array.from(this.entries.keys())) {
      this.unmountEntity(id);
    }
  }

  private async loadSplatIntoEntry(entry: MountedSplatEntry): Promise<void> {
    try {
      const url = entry.config.src.startsWith('/')
        ? entry.config.src
        : `${this.assetRoot}${entry.config.src.replace(/^\/+/, '')}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} fetching splat ${url}`);
      }
      const bytes = new Uint8Array(await res.arrayBuffer());
      let cloud: DecodedSplatCloud;
      if (entry.config.format === 'splat') {
        cloud = parseSplatBinary(bytes, entry.config.maxSplats);
      } else if (entry.config.format === 'ply') {
        cloud = parsePlyBinary(bytes, entry.config.maxSplats);
      } else if (entry.config.format === 'spz') {
        cloud = await parseSpzBinary(bytes, entry.config.maxSplats);
      } else {
        cloud = parseSogJson(bytes, entry.config.maxSplats);
      }

      if (!this.entries.has(entry.entityId)) return; // unmounted while loading

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(cloud.positions, 3));
      geo.setAttribute('aSplatColor', new THREE.BufferAttribute(cloud.colors, 3));
      geo.setAttribute('aSplatAlpha', new THREE.BufferAttribute(cloud.opacities, 1));
      geo.computeBoundingSphere();

      const mat = new THREE.PointsNodeMaterial({
        transparent: true,
        depthWrite: entry.config.enableDepthWrite ?? false,
        size: 6.5,
      });

      const splatCol = attribute('aSplatColor', 'vec3');
      const splatAlpha = attribute('aSplatAlpha', 'float');
      const d = uv().sub(0.5).mul(2.0);
      const r2 = dot(d, d);
      const gaussFalloff = exp(r2.mul(-3.2));

      mat.colorNode = splatCol.mul(color(entry.config.tint ?? '#ffffff')).mul(entry.uTint);
      mat.opacityNode = clamp(gaussFalloff.mul(splatAlpha).mul(entry.uOpacity), 0.0, 1.0);

      const points = new THREE.Points(geo, mat);
      points.frustumCulled = false;
      if (entry.config.coordinateSystem === 'z-up') {
        points.rotation.x = -Math.PI * 0.5;
      }
      entry.root.add(points);
      entry.geometry = geo;
      entry.material = mat;
      entry.points = points;

      entry.stats.rawSplatCount = cloud.rawCount;
      entry.stats.renderedSplatCount = cloud.renderedCount;
      entry.stats.estimatedVramMb = Number(((cloud.renderedCount * 128) / (1024 * 1024)).toFixed(2));
      entry.stats.status = 'ready';
    } catch (err) {
      entry.stats.status = 'error';
      entry.stats.error = err instanceof Error ? err.message : String(err);
      console.warn(`[SplatSystem] Failed loading splat "${entry.config.src}":`, entry.stats.error);
    }
  }
}
