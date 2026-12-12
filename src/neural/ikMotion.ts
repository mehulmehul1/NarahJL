import * as THREE from 'three/webgpu';

/**
 * ============================================================================
 * CONTINUOUS DEFORMING CLOTH-RIBBON BLACK PATTI ENGINE (SHOT 09)
 * ============================================================================
 * Continuously morphs a single soft fabric ribbon across 3 seamless physical states
 * driven directly from Justice Lady's live Head bone and Weird One's animated LeftHand:
 *  - `pullProgress === 0`: Snugly wrapped around Justice Lady's eyes with two
 *    fluttering knot tails behind her head.
 *  - `0 < pullProgress < 1`: Unwrapping off her eyes & streaming tautly into
 *    Weird One's pulling hand.
 *  - `dropProgress > 0`: Released during recoil, fluttering & draping flat onto
 *    the mirror water (`y = 0.024m`).
 */

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const u = clamp01((x - edge0) / (edge1 - edge0 || 1e-6));
  return u * u * (3 - 2 * u);
}

export const PATTI_SEG_U = 36;
export const PATTI_SEG_V = 4;

export function buildDeformingPattiRibbon(
  pattiMat: THREE.Material,
  isSoftwareGl: boolean,
): {
  mesh: THREE.Mesh;
  updateRibbon: (
    headPos: THREE.Vector3,
    headQuat: THREE.Quaternion,
    pullHandWorld: THREE.Vector3,
    pullProgress: number,
    dropProgress: number,
    t: number,
  ) => void;
} {
  const geo = new THREE.PlaneGeometry(1.0, 1.0, PATTI_SEG_U, PATTI_SEG_V);
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const restPos = new Float32Array(posAttr.count * 3);
  const restNorm = new Float32Array(posAttr.count * 3);
  for (let i = 0; i < posAttr.count; i++) {
    restPos[i * 3] = posAttr.getX(i);
    restPos[i * 3 + 1] = posAttr.getY(i);
    restPos[i * 3 + 2] = 0;
    restNorm[i * 3 + 2] = 1;
  }
  geo.setAttribute('restPosition', new THREE.BufferAttribute(restPos, 3));
  geo.setAttribute('restNormal', new THREE.BufferAttribute(restNorm, 3));

  const mesh = new THREE.Mesh(geo, pattiMat);
  mesh.name = 'DeformingBlackPattiRibbon';
  mesh.castShadow = !isSoftwareGl;
  mesh.receiveShadow = !isSoftwareGl;
  mesh.frustumCulled = false;

  const _localPt = new THREE.Vector3();
  const _localUp = new THREE.Vector3();
  const _wHeadEye = new THREE.Vector3();
  const _wHeadKnot = new THREE.Vector3();
  const _wUp = new THREE.Vector3();
  const _wRight = new THREE.Vector3();
  const _wFwd = new THREE.Vector3();
  const _pWrap = new THREE.Vector3();
  const _pPull = new THREE.Vector3();
  const _pDrop = new THREE.Vector3();
  const _pFinal = new THREE.Vector3();
  const _ribbonSide = new THREE.Vector3();

  const updateRibbon = (
    headPos: THREE.Vector3,
    headQuat: THREE.Quaternion,
    pullHandWorld: THREE.Vector3,
    pullProgress: number,
    dropProgress: number,
    t: number,
  ) => {
    const pull = clamp01(pullProgress);
    const drop = clamp01(dropProgress);

    _wRight.set(1, 0, 0).applyQuaternion(headQuat).normalize();
    _wUp.set(0, 1, 0).applyQuaternion(headQuat).normalize();
    _wFwd.set(0, 0, 1).applyQuaternion(headQuat).normalize();

    // Exact eye band center & rear knot world coordinates on ANNY Justice Lady's head
    _wHeadEye.copy(headPos).addScaledVector(_wUp, 0.088).addScaledVector(_wFwd, 0.012);
    _wHeadKnot.copy(_wHeadEye).addScaledVector(_wFwd, -0.118);

    // Direction from knot toward Weird One's natural animated pulling hand
    const pullDirX = pullHandWorld.x - _wHeadKnot.x;
    const pullDirY = pullHandWorld.y - _wHeadKnot.y;
    const pullDirZ = pullHandWorld.z - _wHeadKnot.z;
    const pullLen = Math.max(0.18, Math.hypot(pullDirX, pullDirY, pullDirZ));

    // Drop landing center behind Justice Lady on the mirror water
    const dropAnchorX = _wHeadKnot.x + (pullDirX / pullLen) * (0.48 + drop * 0.55);
    const dropAnchorZ = _wHeadKnot.z + (pullDirZ / pullLen) * (0.48 + drop * 0.55);

    const cols = PATTI_SEG_U + 1;
    const rows = PATTI_SEG_V + 1;
    const bandHalfH = 0.029; // 5.8cm cloth blindfold width

    for (let r = 0; r < rows; r++) {
      const vNorm = r / PATTI_SEG_V - 0.5;
      for (let c = 0; c < cols; c++) {
        const u = c / PATTI_SEG_U;
        const idx = r * cols + c;

        // 1. WRAPPED STATE: wraps cleanly around eyes + two soft fluttering tails behind knot
        if (u < 0.14) {
          const tailU = (0.14 - u) / 0.14;
          const flutter = Math.sin(t * 4.2 + tailU * 4.0) * 0.014 * tailU;
          _localPt.set(
            -0.022 - tailU * 0.025 + flutter,
            0.088 - tailU * 0.21,
            -0.112 - tailU * 0.045 + Math.cos(t * 3.5 + tailU * 3.0) * 0.01 * tailU,
          );
          _localUp.set(1, 0, 0);
        } else if (u > 0.86) {
          const tailU = (u - 0.86) / 0.14;
          const flutter = Math.cos(t * 3.9 + tailU * 4.5) * 0.015 * tailU;
          _localPt.set(
            0.022 + tailU * 0.028 + flutter,
            0.088 - tailU * 0.22,
            -0.112 - tailU * 0.05 + Math.sin(t * 3.2 + tailU * 3.2) * 0.01 * tailU,
          );
          _localUp.set(1, 0, 0);
        } else {
          const wrapU = (u - 0.14) / 0.72;
          const theta = -Math.PI + wrapU * Math.PI * 2.0;
          const rx = 0.104;
          const rz = 0.116;
          _localPt.set(
            Math.sin(theta) * rx,
            0.088 + Math.sin(theta * 2.0) * 0.002,
            0.012 + Math.cos(theta) * rz,
          );
          _localUp.set(0, 1, 0);
        }

        _pWrap.copy(_localPt).applyQuaternion(headQuat).add(headPos);
        _ribbonSide.copy(_localUp).applyQuaternion(headQuat).normalize();
        const widthFactor = u < 0.14 || u > 0.86 ? 0.62 : 1.0;
        _pWrap.addScaledVector(_ribbonSide, vNorm * 2.0 * bandHalfH * widthFactor);

        // 2. PULLED/UNWRAPPED STATE: Ribbon streams from Weird One's natural LeftHand back toward her temple
        const peelDelay = (1.0 - Math.abs(u - 0.5) * 2.0) * 0.42;
        const localPull = smoothstep(peelDelay * 0.35, 0.55 + peelDelay * 0.45, pull);

        const stripLen = 0.92;
        const backX = -(pullDirX / pullLen);
        const backZ = -(pullDirZ / pullLen);
        const sag = Math.sin(u * Math.PI) * (0.075 + 0.04 * (1 - pull));
        const whip = Math.sin(u * 9.0 - t * 14.0) * 0.055 * u;
        const gentleTwist = Math.sin(u * 2.4 + t * 2.0) * 0.45;
        const widthY = Math.cos(gentleTwist) * vNorm * bandHalfH * 2.4;
        const widthZ = Math.sin(gentleTwist) * vNorm * bandHalfH * 1.4;

        _pPull.set(
          pullHandWorld.x + backX * u * stripLen * 0.72,
          pullHandWorld.y - sag - u * 0.14 + whip + widthY,
          pullHandWorld.z + backZ * u * stripLen * 0.72 + widthZ,
        );

        _pFinal.lerpVectors(_pWrap, _pPull, localPull);

        // 3. DROPPED STATE: After release, ribbon falls softly & drapes flat on the mirror sea
        if (drop > 0.001) {
          const gravityY = Math.max(
            0.024,
            _pFinal.y * (1 - drop * drop) + 0.024 * (drop * drop),
          );
          const curlAngle = u * 4.2 + 0.6;
          const flatX = dropAnchorX + Math.cos(curlAngle) * (0.14 + u * 0.34);
          const flatZ = dropAnchorZ + Math.sin(curlAngle) * (0.12 + u * 0.28);
          const flutterDrop = (1 - drop) * Math.sin(t * 9.0 + u * 6.0) * 0.045;
          _pDrop.set(
            flatX + vNorm * bandHalfH * 1.9,
            gravityY + flutterDrop,
            flatZ + Math.cos(curlAngle) * vNorm * bandHalfH * 1.6,
          );
          const settleU = smoothstep(0.0, 1.0, drop);
          _pFinal.lerp(_pDrop, settleU);
        }

        posAttr.setXYZ(idx, _pFinal.x, _pFinal.y, _pFinal.z);
      }
    }

    posAttr.needsUpdate = true;
    geo.computeVertexNormals();
  };

  return { mesh, updateRibbon };
}
