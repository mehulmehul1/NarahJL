import * as THREE from 'three/webgpu';

export interface MeshletCluster {
  clusterId: number;
  mesh: THREE.Mesh;
  boundsSphere: THREE.Sphere;
  triangleCount: number;
  geometricError: number;
  lodLevel: 0 | 1;
  visible: boolean;
}

export interface VirtualMeshStats {
  sourceTriangleCount: number;
  clusterCount: number;
  visibleClusters: number;
  culledClusters: number;
  renderedTriangles: number;
  lod1Clusters: number;
}

export interface VirtualMeshOptions {
  maxTrisPerCluster?: number;
  lodErrorPx?: number;
  frustumCulling?: boolean;
  material?: THREE.Material;
  drawBoundsDebug?: boolean;
}

const _projScreenMatrix = new THREE.Matrix4();
const _frustum = new THREE.Frustum();
const _worldCenter = new THREE.Vector3();
const _camPos = new THREE.Vector3();

/**
 * Nanite-inspired VirtualMeshSystem:
 * Splits dense Three.js BufferGeometry into spatial triangle meshlets (`~64–128` tris each),
 * computes tight bounding spheres + simplified LOD1 proxy geometry per cluster, and performs
 * per-frame sphere frustum culling + screen-space pixel error LOD selection.
 *
 * Works identically on both WebGPU and software WebGL2 without compute shaders!
 */
export class VirtualMeshSystem {
  readonly group = new THREE.Group();
  readonly clusters: MeshletCluster[] = [];
  readonly lod1Meshes: THREE.Mesh[] = [];

  private debugGroup: THREE.Group | null = null;
  private sourceTriangles = 0;
  private lastStats: VirtualMeshStats = {
    sourceTriangleCount: 0,
    clusterCount: 0,
    visibleClusters: 0,
    culledClusters: 0,
    renderedTriangles: 0,
    lod1Clusters: 0,
  };

  constructor(
    sourceGeometry: THREE.BufferGeometry,
    private readonly opts: VirtualMeshOptions = {},
  ) {
    this.group.name = 'virtual_mesh_root';
    this.buildClusters(sourceGeometry);
  }

  private buildClusters(sourceGeometry: THREE.BufferGeometry): void {
    const maxTris = Math.max(16, this.opts.maxTrisPerCluster ?? 96);
    const nonIndexed = sourceGeometry.index ? sourceGeometry.toNonIndexed() : sourceGeometry;
    const posAttr = nonIndexed.getAttribute('position') as THREE.BufferAttribute;
    const normAttr = nonIndexed.getAttribute('normal') as THREE.BufferAttribute | undefined;
    const uvAttr = nonIndexed.getAttribute('uv') as THREE.BufferAttribute | undefined;
    if (!posAttr) return;

    const totalTris = Math.floor(posAttr.count / 3);
    this.sourceTriangles = totalTris;
    if (totalTris === 0) return;

    // Sort triangles spatially by centroid along dominant variance axis for coherent meshlet clusters
    const triEntries: Array<{ idx: number; cx: number; cy: number; cz: number }> = [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (let t = 0; t < totalTris; t++) {
      const i0 = t * 3;
      const cx = (posAttr.getX(i0) + posAttr.getX(i0 + 1) + posAttr.getX(i0 + 2)) / 3;
      const cy = (posAttr.getY(i0) + posAttr.getY(i0 + 1) + posAttr.getY(i0 + 2)) / 3;
      const cz = (posAttr.getZ(i0) + posAttr.getZ(i0 + 1) + posAttr.getZ(i0 + 2)) / 3;
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;
      if (cz < minZ) minZ = cz;
      if (cz > maxZ) maxZ = cz;
      triEntries.push({ idx: t, cx, cy, cz });
    }

    const sx = maxX - minX;
    const sy = maxY - minY;
    const sz = maxZ - minZ;
    triEntries.sort((a, b) => {
      if (sx >= sy && sx >= sz) return a.cx - b.cx || a.cz - b.cz;
      if (sz >= sx && sz >= sy) return a.cz - b.cz || a.cx - b.cx;
      return a.cy - b.cy || a.cx - b.cx;
    });

    const baseMat =
      this.opts.material ??
      new THREE.MeshStandardMaterial({
        color: '#6b7078',
        roughness: 0.62,
        metalness: 0.14,
      });

    if (this.opts.drawBoundsDebug) {
      this.debugGroup = new THREE.Group();
      this.debugGroup.name = 'virtual_mesh_debug_bounds';
      this.group.add(this.debugGroup);
    }

    let clusterId = 0;
    for (let start = 0; start < totalTris; start += maxTris) {
      const count = Math.min(maxTris, totalTris - start);
      const vertCount = count * 3;
      const posArr = new Float32Array(vertCount * 3);
      const normArr = new Float32Array(vertCount * 3);
      const uvArr = uvAttr ? new Float32Array(vertCount * 2) : null;

      for (let k = 0; k < count; k++) {
        const srcTri = triEntries[start + k].idx;
        for (let c = 0; c < 3; c++) {
          const sv = srcTri * 3 + c;
          const dv = k * 3 + c;
          posArr[dv * 3] = posAttr.getX(sv);
          posArr[dv * 3 + 1] = posAttr.getY(sv);
          posArr[dv * 3 + 2] = posAttr.getZ(sv);
          if (normAttr) {
            normArr[dv * 3] = normAttr.getX(sv);
            normArr[dv * 3 + 1] = normAttr.getY(sv);
            normArr[dv * 3 + 2] = normAttr.getZ(sv);
          } else {
            normArr[dv * 3 + 1] = 1;
          }
          if (uvArr && uvAttr) {
            uvArr[dv * 2] = uvAttr.getX(sv);
            uvArr[dv * 2 + 1] = uvAttr.getY(sv);
          }
        }
      }

      const geo0 = new THREE.BufferGeometry();
      geo0.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      geo0.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
      if (!normAttr) geo0.computeVertexNormals();
      if (uvArr) geo0.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
      geo0.computeBoundingSphere();

      const sphere = (geo0.boundingSphere ?? new THREE.Sphere()).clone();
      const mesh0 = new THREE.Mesh(geo0, baseMat);
      mesh0.name = `meshlet_${clusterId}_lod0`;
      mesh0.castShadow = true;
      mesh0.receiveShadow = true;
      this.group.add(mesh0);

      // Build coarse LOD1 proxy box/octahedron when cluster has >= 16 triangles
      const lod1Geo = new THREE.OctahedronGeometry(Math.max(0.05, sphere.radius * 0.72), 0);
      lod1Geo.translate(sphere.center.x, sphere.center.y, sphere.center.z);
      const mesh1 = new THREE.Mesh(lod1Geo, baseMat);
      mesh1.name = `meshlet_${clusterId}_lod1`;
      mesh1.visible = false;
      this.group.add(mesh1);
      this.lod1Meshes.push(mesh1);

      if (this.debugGroup) {
        const dbgGeo = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(Math.max(0.04, sphere.radius), 1));
        dbgGeo.translate(sphere.center.x, sphere.center.y, sphere.center.z);
        const dbgMat = new THREE.LineBasicMaterial({
          color: new THREE.Color().setHSL((clusterId * 0.17) % 1, 0.75, 0.55),
          transparent: true,
          opacity: 0.45,
        });
        this.debugGroup.add(new THREE.LineSegments(dbgGeo, dbgMat));
      }

      this.clusters.push({
        clusterId,
        mesh: mesh0,
        boundsSphere: sphere,
        triangleCount: count,
        geometricError: Math.max(0.015, sphere.radius * 0.08),
        lodLevel: 0,
        visible: true,
      });
      clusterId++;
    }

    if (nonIndexed !== sourceGeometry) {
      nonIndexed.dispose();
    }
  }

  /**
   * Evaluates frustum culling + projected pixel error LOD selection each frame.
   */
  update(camera: THREE.Camera, viewportHeightPx = 720): VirtualMeshStats {
    this.group.updateMatrixWorld();
    camera.updateMatrixWorld();
    _projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_projScreenMatrix);
    camera.getWorldPosition(_camPos);

    const frustumCulling = this.opts.frustumCulling ?? true;
    const errorThreshPx = this.opts.lodErrorPx ?? 1.8;
    const fovDeg =
      'fov' in camera && typeof (camera as THREE.PerspectiveCamera).fov === 'number'
        ? (camera as THREE.PerspectiveCamera).fov
        : 45;
    const focalScale = viewportHeightPx / (2 * Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5)));

    let visibleClusters = 0;
    let culledClusters = 0;
    let renderedTriangles = 0;
    let lod1Clusters = 0;

    for (let i = 0; i < this.clusters.length; i++) {
      const c = this.clusters[i];
      const lod1Mesh = this.lod1Meshes[i];

      _worldCenter.copy(c.boundsSphere.center).applyMatrix4(this.group.matrixWorld);
      const worldSphere = c.boundsSphere;
      const dist = Math.max(0.25, _camPos.distanceTo(_worldCenter));

      let inFrustum = true;
      if (frustumCulling) {
        const savedCenter = worldSphere.center.clone();
        worldSphere.center.copy(_worldCenter);
        inFrustum = _frustum.intersectsSphere(worldSphere);
        worldSphere.center.copy(savedCenter);
      }

      if (!inFrustum) {
        c.visible = false;
        c.mesh.visible = false;
        lod1Mesh.visible = false;
        culledClusters++;
        continue;
      }

      const projectedErrorPx = (c.geometricError * focalScale) / dist;
      const useLod1 = projectedErrorPx < errorThreshPx && dist > c.boundsSphere.radius * 6.0;

      c.visible = true;
      c.lodLevel = useLod1 ? 1 : 0;
      c.mesh.visible = !useLod1;
      lod1Mesh.visible = useLod1;

      visibleClusters++;
      if (useLod1) {
        lod1Clusters++;
        renderedTriangles += 8;
      } else {
        renderedTriangles += c.triangleCount;
      }
    }

    this.lastStats = {
      sourceTriangleCount: this.sourceTriangles,
      clusterCount: this.clusters.length,
      visibleClusters,
      culledClusters,
      renderedTriangles,
      lod1Clusters,
    };
    return this.lastStats;
  }

  setBoundsDebugVisible(visible: boolean): void {
    if (this.debugGroup) {
      this.debugGroup.visible = visible;
    }
  }

  getStats(): VirtualMeshStats {
    return this.lastStats;
  }

  dispose(): void {
    const disposedMats = new Set<THREE.Material>();
    for (const c of this.clusters) {
      c.mesh.geometry.dispose();
      const m = c.mesh.material;
      if (m instanceof THREE.Material && !disposedMats.has(m)) {
        disposedMats.add(m);
        m.dispose();
      }
    }
    for (const m1 of this.lod1Meshes) {
      m1.geometry.dispose();
    }
    if (this.debugGroup) {
      for (const ch of this.debugGroup.children) {
        if (ch instanceof THREE.LineSegments) {
          ch.geometry.dispose();
          if (ch.material instanceof THREE.Material) ch.material.dispose();
        }
      }
    }
    this.clusters.length = 0;
    this.lod1Meshes.length = 0;
  }
}
