[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Sensor gates, projection and bounds

**Guide 07** · Corrected PDF 58–61 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_07_cinematography.mjs` · lines 1–194. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** Check sensor fit and shake decay against the audit. The workshop review identifies discrepancies between the shot sheets and the example scene. See [technical audit](audit.md).

**Companion reading**  
[Pinhole projection, sensor gates, focal lengths and perspective](lens.md) · [Bounding-box fit, off-axis projection, clipping and visibility](framing.md)

**Names in this excerpt**  
`getEffectiveFilmHeightMm`, `fovYFromFocalLength`, `focalLengthFromFovY`, `effectiveFovY`, `subjectFill`, `distanceForFill`, `matchedFramingDistance`, `fitSphereDistance`, `buildCameraBasis`, `projectPointNDC`, `axisSideCrossXZ`

---

## Appendix C — Corrected Reference Source Module:

guide_07_cinematography.mjs

Verified with node --check  (Node.js v18.20.4). Delivered alongside this guide in src/guide_07_cinematography.mjs .

````js
/**
 * Verified Cinematography & Direction Helpers for Guide 07 (Three.js r187)
 * Units: metres, radians (degrees where Three.js PerspectiveCamera.fov uses degrees), seconds.
 * Coordinate system: right-handed Y-up (+X right, +Y up, +Z toward viewer).
 */

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

// ---------------------------------------------------------------------------
// 1. Sensor Gate, Focal Length & PerspectiveCamera Math
// ---------------------------------------------------------------------------

/**
 * Compute film height in mm matching Three.js PerspectiveCamera.getFilmHeight():
 * - 'horizontal' (Three.js default when aspect >= 1): filmGauge / Math.max(aspect, 1)
 * - 'vertical-24mm' (36x24mm 3:2 still gate vertical equivalence): 24 mm
 */
export function getEffectiveFilmHeightMm({
  filmGaugeMm = 35,
  aspect = 16 / 9,
  fit = 'horizontal',
} = {}) {
  if (fit === 'vertical-24mm') return 24;
  return filmGaugeMm / Math.max(aspect, 1);
}

/**
 * Convert focal length (mm) to vertical FOV (degrees).
 * Matches THREE.PerspectiveCamera.setFocalLength() when fit === 'horizontal'.
 */
export function fovYFromFocalLength(
  focalLengthMm,
  { filmGaugeMm = 35, aspect = 16 / 9, fit = 'horizontal' } = {}
) {
  if (!(focalLengthMm > 0)) throw new Error('focalLengthMm must be > 0');
  const filmH = getEffectiveFilmHeightMm({ filmGaugeMm, aspect, fit });
  const vExtentSlope = (0.5 * filmH) / focalLengthMm;
  return RAD2DEG * 2 * Math.atan(vExtentSlope);
}

/**
 * Convert vertical FOV (degrees) to focal length (mm).
 * Matches THREE.PerspectiveCamera.getFocalLength() when fit === 'horizontal'.
 */
export function focalLengthFromFovY(
  fovYDeg,
  { filmGaugeMm = 35, aspect = 16 / 9, fit = 'horizontal' } = {}
) {
  if (!(fovYDeg > 0 && fovYDeg < 180)) throw new Error('fovYDeg must be in (0, 180)');
  const filmH = getEffectiveFilmHeightMm({ filmGaugeMm, aspect, fit });
  const vExtentSlope = Math.tan(DEG2RAD * 0.5 * fovYDeg);
  return (0.5 * filmH) / vExtentSlope;
}

/**
 * Effective vertical FOV accounting for camera.zoom (PerspectiveCamera.getEffectiveFOV).
 */
export function effectiveFovY(fovYDeg, zoom = 1) {
  if (!(zoom > 0)) throw new Error('zoom must be > 0');
  return RAD2DEG * 2 * Math.atan(Math.tan(DEG2RAD * 0.5 * fovYDeg) / zoom);
}

/**
 * Vertical subject fill fraction: fill = h_s / (2 * D * tan(fovY / 2)).
 */
export function subjectFill(subjectHeightM, distanceM, fovYDeg) {
  if (!(distanceM > 0)) throw new Error('distanceM must be > 0');
  return subjectHeightM / (2 * distanceM * Math.tan(DEG2RAD * 0.5 * fovYDeg));
}

/**
 * Distance required for a vertical subject height to occupy `fill` of frame height.
 */
export function distanceForFill(subjectHeightM, fill, fovYDeg) {
  if (!(fill > 0)) throw new Error('fill must be > 0');
  return subjectHeightM / (2 * fill * Math.tan(DEG2RAD * 0.5 * fovYDeg));
}

/**
 * Matched framing distance when changing fovY0Deg -> fovY1Deg while holding subject fill constant.
 */
export function matchedFramingDistance(d0, fovY0Deg, fovY1Deg) {
  return d0 * (Math.tan(DEG2RAD * 0.5 * fovY0Deg) / Math.tan(DEG2RAD * 0.5 * fovY1Deg));
}

// ---------------------------------------------------------------------------
// 2. Aspect-Aware Bounding-Box Fit & Projection Helpers
// ---------------------------------------------------------------------------

/**
 * Corrected sphere-tangency distance for aspect-aware bounding-sphere fit (Guide 01 §17.2 / Guide 07 §3.4).
 */
export function fitSphereDistance(radiusM, fovYDeg, aspect, fill = 0.85, marginM = 0) {
  if (!(radiusM > 0)) throw new Error('radiusM must be > 0');
  if (!(fill > 0 && fill <= 1)) throw new Error('fill must be in (0, 1]');
  const tanY = Math.tan(DEG2RAD * 0.5 * fovYDeg);
  const tanX = aspect * tanY;
  const theta = Math.atan(fill * Math.min(tanX, tanY));
  return radiusM / Math.sin(theta) + marginM;
}

function sub3(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
function len3(a) {
  return Math.hypot(a[0], a[1], a[2]);
}
function norm3(a) {
  const l = len3(a);
  if (l === 0) throw new Error('zero-length vector');
  return [a[0] / l, a[1] / l, a[2] / l];
}

/**
 * Build an orthonormal camera basis matching THREE.Matrix4.lookAt(eye, target, up):
 * +Z = normalize(eye - target) (camera looks down -Z), +X = normalize(up x Z), +Y = Z x X.
 * Falls back to [0, 0, 1] if up is nearly parallel to Z.
 */
export function buildCameraBasis(eye, target, up = [0, 1, 0]) {
  const zAxis = norm3(sub3(eye, target));
  let xRaw = cross3(up, zAxis);
  if (len3(xRaw) < 1e-6) {
    xRaw = cross3([0, 0, 1], zAxis);
    if (len3(xRaw) < 1e-6) xRaw = cross3([1, 0, 0], zAxis);
  }
  const xAxis = norm3(xRaw);
  const yAxis = cross3(zAxis, xAxis);
  return { xAxis, yAxis, zAxis };
}

/**
 * Project a 3D world point to Three.js NDC [-1, 1]^3 using exact PerspectiveCamera frustum math.
 */
export function projectPointNDC(
  point,
  eye,
  target,
  { fovYDeg, aspect = 16 / 9, near = 0.1, far = 50, zoom = 1, up = [0, 1, 0] }
) {
  const { xAxis, yAxis, zAxis } = buildCameraBasis(eye, target, up);
  const rel = sub3(point, eye);
  const cx = dot3(rel, xAxis);
  const cy = dot3(rel, yAxis);
  const cz = dot3(rel, zAxis); // negative when in front of camera

  const tanY = Math.tan(DEG2RAD * 0.5 * fovYDeg) / zoom;
  const tanX = aspect * tanY;
  const depth = -cz;

  if (depth <= 0) {
    return { x: NaN, y: NaN, z: NaN, depth, inFront: false };
  }

  const ndcX = cx / (depth * tanX);
  const ndcY = cy / (depth * tanY);
  // OpenGL/Three.js perspective NDC z in [-1, 1]
  const A = -(far + near) / (far - near);
  const B = (-2 * far * near) / (far - near);
  const ndcZ = (A * cz + B) / -cz;

  return {
    x: ndcX,
    y: ndcY,
    z: ndcZ,
    depth,
    inFront: true,
    inFrustum: Math.abs(ndcX) <= 1 && Math.abs(ndcY) <= 1 && ndcZ >= -1 && ndcZ <= 1,
  };
}

/**
 * 180-degree rule side test in the XZ plane:
 * Returns 2D cross product (B - A) x (C - A) = (Bx - Ax)(Cz - Az) - (Bz - Az)(Cx - Ax).
 * All cameras keeping the same sign remain on the same side of the actor-target axis.
 */
export function axisSideCrossXZ(actorXZ, targetXZ, camXZ) {
  const abX = targetXZ[0] - actorXZ[0];
  const abZ = targetXZ[1] - actorXZ[1];
  const acX = camXZ[0] - actorXZ[0];
  const acZ = camXZ[1] - actorXZ[1];
  return abX * acZ - abZ * acX;
}

````
