[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Camera optics, projection and tracking

**Guide 09** · Corrected PDF 61–64 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_09_temporal_rendering.mjs` · lines 1–238. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Companion reading**  
[Renderer profiles, integer frames and fractional evaluation](frames.md) · [Thin lenses, depth of field, focus pulls and composition order](optics.md) · [Wheel behind a post, blur, occlusion, focus and seeking](wheel.md) · [Shutter scheduler and wheel scene listings](wheel-listing.md) · [Original numerical verification and provenance](numerical-checks.md)

**Names in this excerpt**  
`DEG2RAD`, `RAD2DEG`, `SHOT`, `deriveCameraOptics`, `configureThreeCamera`, `perspectiveProjectionMatrix`, `lookAtViewMatrix`, `projectWorldPoint`

---

## Appendix C — Corrected Reference Source Module:

guide_09_temporal_rendering.mjs

Verified with node --check  (Node.js v18.20.4). Delivered alongside this guide in src/guide_09_temporal_rendering.mjs .

````js
/**
 * Guide 09 — Temporal Rendering, Cinematic Optics & Integration Helpers
 * Corrected reference math, camera optics, shutter scheduling, motion vectors,
 * thin-lens DoF, and budget/history utilities for Three.js r187.
 *
 * Units: metres, radians, seconds, right-handed Y-up.
 * Output frames: integers f in [0, frameCount).
 */

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

/**
 * Canonical shot contract for the Wheel-Behind-the-Post reference example.
 * Uses Horizontal Fit on a 36 mm full-frame width (active 16:9 area 36 x 20.25 mm),
 * matching Three.js PerspectiveCamera with filmGauge = 36 and setFocalLength(50).
 * Fixes:
 *  - fov: 22.895193 deg (was 26.99 deg, which contradicted f_px = 2666.67 px)
 *  - focus.endFrame: 59 (was 60, which was out of bounds for frameCount = 60)
 *  - camera.targetY: 0.55 (was 0.9, which caused 4.49 px vertical drift in tracking mode)
 */
export const SHOT = Object.freeze({
  width: 1920,
  height: 1080,
  fps: 24,
  frameCount: 60,
  seed: 20261209,
  shutter: Object.freeze({ angle: 180, K: 8, phase: 0, jitter: true }),
  camera: Object.freeze({
    mode: 'static',
    y: 1.4,
    targetY: 0.55, // matches wheel.hubY for exact center lock when tracking
    fov: 22.895192634525802, // 2 * atan((36 / (16/9) / 2) / 50) in degrees
    near: 0.1,
    far: 100,
  }),
  wheel: Object.freeze({
    radius: 0.5,
    spokes: 8,
    spin: 2 * Math.PI, // 1 rev/s
    hubY: 0.55,
    depth: 6,
    enterX: -2.6,
    enterT: 0.5,
    speed: 3, // m/s lateral
  }),
  post: Object.freeze({ halfWidth: 0.06, height: 2.2, depth: 3 }),
  focus: Object.freeze({ from: 3, to: 6, startFrame: 12, endFrame: 59 }),
  lens: Object.freeze({
    focalMM: 50,
    fNumber: 2.8,
    sensorWMM: 36,
    sensorHMM: 20.25, // 16:9 active crop of 36x24 mm full-frame
    fitMode: 'horizontal',
    cMaxMM: 0.03,
  }),
  bokeh: Object.freeze({ aperture: 0.018, maxblur: 0.012 }),
});

// ---------------------------------------------------------------------------
// 1. Camera Optics & 3D Projection
// ---------------------------------------------------------------------------

/**
 * Derive consistent camera optics from resolution, focal length, and sensor spec.
 * @param {object} params
 * @param {number} params.width - Output width in pixels
 * @param {number} params.height - Output height in pixels
 * @param {number} params.focalMM - Lens focal length in mm
 * @param {number} [params.sensorWMM=36] - Physical sensor width in mm (used in 'horizontal' fit)
 * @param {number} [params.sensorHMM=24] - Physical sensor height in mm (used in 'vertical' fit)
 * @param {'horizontal'|'vertical'} [params.fitMode='horizontal']
 */
export function deriveCameraOptics({
  width,
  height,
  focalMM,
  sensorWMM = 36,
  sensorHMM = 24,
  fitMode = 'horizontal',
}) {
  if (!Number.isFinite(width) || width < 1 || !Number.isFinite(height) || height < 1) {
    throw new Error('width and height must be positive');
  }
  if (!Number.isFinite(focalMM) || focalMM <= 0) {
    throw new Error('focalMM must be positive');
  }
  const aspect = width / height;
  let effectiveSensorWMM;
  let effectiveSensorHMM;
  if (fitMode === 'horizontal') {
    effectiveSensorWMM = sensorWMM;
    effectiveSensorHMM = sensorWMM / aspect;
  } else if (fitMode === 'vertical') {
    effectiveSensorHMM = sensorHMM;
    effectiveSensorWMM = sensorHMM * aspect;
  } else {
    throw new Error(`Unsupported fitMode: ${fitMode}`);
  }

  const pixelPitchMM = effectiveSensorWMM / width;
  const pixelPitchUM = pixelPitchMM * 1000;
  const focalLengthPx = focalMM / pixelPitchMM;
  const hFovRad = 2 * Math.atan((effectiveSensorWMM * 0.5) / focalMM);
  const vFovRad = 2 * Math.atan((effectiveSensorHMM * 0.5) / focalMM);
  const hFovDeg = hFovRad * RAD2DEG;
  const vFovDeg = vFovRad * RAD2DEG;
  const P11 = 1 / Math.tan(vFovRad * 0.5);
  const P00 = P11 / aspect;

  return {
    width,
    height,
    aspect,
    fitMode,
    focalMM,
    effectiveSensorWMM,
    effectiveSensorHMM,
    pixelPitchMM,
    pixelPitchUM,
    focalLengthPx,
    hFovDeg,
    vFovDeg,
    P00,
    P11,
  };
}

/**
 * Configure a Three.js PerspectiveCamera using horizontal-fit filmGauge + focalMM.
 * Note: Three.js setFocalLength() uses filmGauge as width when aspect >= 1.
 */
export function configureThreeCamera(camera, { width, height, focalMM, sensorWMM = 36, near = 0.1, far = 100 }) {
  camera.aspect = width / height;
  camera.filmGauge = sensorWMM;
  camera.near = near;
  camera.far = far;
  camera.setFocalLength(focalMM);
  camera.updateProjectionMatrix();
  return camera;
}

/**
 * Build a Three.js-compatible right-handed Perspective Projection Matrix (column-major 16-element array).
 */
export function perspectiveProjectionMatrix(vFovDeg, aspect, near, far) {
  const top = near * Math.tan(0.5 * vFovDeg * DEG2RAD);
  const height = 2 * top;
  const width = aspect * height;
  const left = -0.5 * width;
  const right = left + width;
  const bottom = top - height;

  const x = (2 * near) / (right - left);
  const y = (2 * near) / (top - bottom);
  const a = (right + left) / (right - left);
  const b = (top + bottom) / (top - bottom);
  const c = -(far + near) / (far - near);
  const d = (-2 * far * near) / (far - near);

  // Column-major
  return [
    x, 0, 0, 0,
    0, y, 0, 0,
    a, b, c, -1,
    0, 0, d, 0,
  ];
}

function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
function norm3(a) {
  const len = Math.hypot(a[0], a[1], a[2]);
  if (len === 0) throw new Error('Zero-length vector');
  return [a[0] / len, a[1] / len, a[2] / len];
}

/**
 * Build a right-handed Y-up view matrix (world -> camera) matching Object3D.lookAt for cameras.
 */
export function lookAtViewMatrix(camPos, target, up = [0, 1, 0]) {
  const zAxis = norm3(sub3(camPos, target)); // camera +Z points away from target
  const xAxis = norm3(cross3(up, zAxis));
  const yAxis = cross3(zAxis, xAxis);

  const tx = -dot3(xAxis, camPos);
  const ty = -dot3(yAxis, camPos);
  const tz = -dot3(zAxis, camPos);

  // Column-major
  return [
    xAxis[0], yAxis[0], zAxis[0], 0,
    xAxis[1], yAxis[1], zAxis[1], 0,
    xAxis[2], yAxis[2], zAxis[2], 0,
    tx, ty, tz, 1,
  ];
}

function mulMat4Vec4(m, v) {
  return [
    m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12] * v[3],
    m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13] * v[3],
    m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14] * v[3],
    m[3] * v[0] + m[7] * v[1] + m[11] * v[2] + m[15] * v[3],
  ];
}

/**
 * Project a 3D world point through a lookAt camera to NDC and pixel coordinates (top-left origin).
 */
export function projectWorldPoint(point, { camPos, target, up = [0, 1, 0], vFovDeg, width, height, near = 0.1, far = 100 }) {
  const V = lookAtViewMatrix(camPos, target, up);
  const P = perspectiveProjectionMatrix(vFovDeg, width / height, near, far);
  const viewPos = mulMat4Vec4(V, [point[0], point[1], point[2], 1]);
  const clipPos = mulMat4Vec4(P, viewPos);
  const ndcX = clipPos[0] / clipPos[3];
  const ndcY = clipPos[1] / clipPos[3];
  const ndcZ = clipPos[2] / clipPos[3];
  const xPx = (ndcX * 0.5 + 0.5) * width;
  const yPx = (0.5 - ndcY * 0.5) * height;
  return {
    xPx,
    yPx,
    ndcX,
    ndcY,
    ndcZ,
    depth: -viewPos[2],
    clipW: clipPos[3],
  };
}

````
