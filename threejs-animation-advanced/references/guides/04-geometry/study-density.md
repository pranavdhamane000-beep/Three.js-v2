[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Texel density, screen error and lamp profiles

**Guide 04** · Corrected PDF 90–92 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_04_helpers.mjs` · lines 1275–1421. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Companion reading**  
[Silhouette, screen error, wall thickness, asymmetry and dents](shape-design.md) · [UV projections, islands, texel density and seams](uv-mapping.md) · [Adjustable lamp design, hierarchy and derived dimensions](lamp.md) · [Lamp pivots, cable routing, propagation and close-ups](lamp-assembly.md) · [Organic pear shape and seeded variation](pear.md)

**Names in this excerpt**  
`scaleTexelDensity`, `screenSpaceSegments`, `LAMP_DIM`, `LAMP_POSE`, `computeDerived`, `tipOverCheck`, `shadeWallProfile`, `shadeCapProfile`, `baseProfile`

---

````js
// ============================================================================
// Chapter 8 & 9: Texel Density & Screen-Space Tolerance
// ============================================================================

export function scaleTexelDensity(geometry, { targetTexelsPerUnit = 512, textureSize = 1024 } = {}) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  if (!pos || !uv) throw new Error('scaleTexelDensity: requires position and uv');
  const idx = geometry.index;
  const triCount = idx ? idx.count / 3 : pos.count / 3;
  const getI = (k) => (idx ? idx.getX(k) : k);

  let sumWorld = 0, sumUv = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), cr = new THREE.Vector3();
  for (let t = 0; t < triCount; t++) {
    const i0 = getI(3 * t), i1 = getI(3 * t + 1), i2 = getI(3 * t + 2);
    a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
    ab.subVectors(b, a); ac.subVectors(c, a);
    sumWorld += 0.5 * cr.crossVectors(ab, ac).length();

    const u0 = uv.getX(i0), v0 = uv.getY(i0);
    const u1 = uv.getX(i1), v1 = uv.getY(i1);
    const u2 = uv.getX(i2), v2 = uv.getY(i2);
    sumUv += 0.5 * Math.abs((u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0));
  }
  if (sumUv < 1e-12 || sumWorld < 1e-12) return geometry;
  const currentTexelsPerUnit = Math.sqrt(sumUv / sumWorld) * textureSize;
  const scale = targetTexelsPerUnit / currentTexelsPerUnit;

  let cx = 0, cy = 0;
  for (let i = 0; i < uv.count; i++) { cx += uv.getX(i); cy += uv.getY(i); }
  cx /= uv.count; cy /= uv.count;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, cx + (uv.getX(i) - cx) * scale, cy + (uv.getY(i) - cy) * scale);
  }
  uv.needsUpdate = true;
  geometry.deleteAttribute('tangent');
  return geometry;
}

/**
 * Screen-space chord-error to radial segment count (Section 9.3, corrected).
 */
export function screenSpaceSegments({
  radius,
  distance,
  fovDeg = 40,
  viewportHeight = 1080,
  maxErrorPx = 1.0,
  grazingDeg = 0,
} = {}) {
  const fPx = (viewportHeight / 2) / Math.tan((fovDeg * Math.PI) / 360);
  const cosG = Math.cos((grazingDeg * Math.PI) / 180);
  const eMax = ((maxErrorPx * distance) / fPx) * cosG * cosG;
  const ratio = Math.min(0.999999, eMax / radius);
  const exactN = Math.PI / Math.acos(1 - ratio);
  return { fPx, eMax, exactN, segments: Math.ceil(exactN) };
}

// ============================================================================
// Chapter 10 & 11: Desk Lamp & Pear Fixed Helpers
// ============================================================================

export const LAMP_DIM = {
  base:  { radius: 0.090, height: 0.022, roll: 0.004 },
  riser: { radius: 0.008, height: 0.030 },
  lower: { radius: 0.006, length: 0.250 },
  upper: { radius: 0.005, length: 0.200 },
  shade: { topR: 0.040, bottomR: 0.055, height: 0.095, wall: 0.0015, roll: 0.003 },
  neck:  { radius: 0.009, length: 0.030 },
  bolt:  { r: 0.003, holeR: 0.0032, headR: 0.0055, headH: 0.004, shankLen: 0.022 },
  cable: { radius: 0.0025, segments: 64, radial: 8 },
  gaps:  { joint: 0.0004, armShade: 0.001, capInset: 0.0005 },
};
export const LAMP_POSE = { shoulderDeg: 35, elbowDeg: -95, neckDeg: 10 };

const rad = (d) => (d * Math.PI) / 180;

export function computeDerived(pose = LAMP_POSE, dim = LAMP_DIM) {
  const t1 = rad(pose.shoulderDeg);
  const t2 = t1 + rad(pose.elbowDeg);
  const S = new THREE.Vector3(0, dim.riser.height + dim.base.height, 0);
  const E = S.clone().add(new THREE.Vector3(dim.lower.length * Math.sin(t1), dim.lower.length * Math.cos(t1), 0));
  const N = E.clone().add(new THREE.Vector3(dim.upper.length * Math.sin(t2), dim.upper.length * Math.cos(t2), 0));
  return { shoulder: S, elbow: E, neck: N, tilt1: t1, tilt2: t2 };
}

export function tipOverCheck(derived, dim = LAMP_DIM) {
  const margin = dim.base.radius - Math.abs(derived.neck.x);
  return {
    margin,
    ok: margin > 0,
    note: margin > 0 ? 'neck stays over the base footprint' : 'neck beyond base radius - lamp would tip',
  };
}

/**
 * Fixed shadeWallProfile: removes duplicate point at i = arc
 * and closes the top flat ring back to (dim.topR, 0).
 */
export function shadeWallProfile(dim = LAMP_DIM.shade) {
  const pts = [];
  pts.push(new THREE.Vector2(dim.topR, 0));
  pts.push(new THREE.Vector2(dim.bottomR, -dim.height));
  const cx = dim.bottomR - dim.roll, cy = -dim.height;
  const arc = 12;
  for (let i = 1; i <= arc; i++) {
    const a = (i / arc) * Math.PI;
    pts.push(new THREE.Vector2(cx + dim.roll * Math.cos(a), cy - dim.roll * Math.sin(a)));
  }
  pts.push(new THREE.Vector2(dim.topR - 2 * dim.roll, 0));
  pts.push(new THREE.Vector2(dim.topR, 0)); // closes flat top ring
  return pts.reverse();
}

export function shadeCapProfile(dim = LAMP_DIM.shade, gaps = LAMP_DIM.gaps) {
  const y0 = -gaps.capInset;
  const holeR = LAMP_DIM.neck.radius + gaps.joint;
  return [
    new THREE.Vector2(holeR, y0 - 0.010),
    new THREE.Vector2(holeR, y0),
    new THREE.Vector2(dim.topR - 2 * dim.roll - 0.0005, y0),
    new THREE.Vector2(dim.topR - 2 * dim.roll - 0.0005, y0 - 0.001),
    new THREE.Vector2(holeR, y0 - 0.001),
  ];
}

/**
 * Fixed baseProfile: removes duplicate point at i = 0
 * and closes top face to (0, dim.height) for a watertight solid.
 */
export function baseProfile(dim = LAMP_DIM.base) {
  const pts = [new THREE.Vector2(0, 0)];
  pts.push(new THREE.Vector2(dim.radius - dim.roll, 0));
  for (let i = 1; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    pts.push(new THREE.Vector2(
      dim.radius - dim.roll + dim.roll * Math.sin(a),
      dim.roll - dim.roll * Math.cos(a)
    ));
  }
  pts.push(new THREE.Vector2(dim.radius, dim.height));
  pts.push(new THREE.Vector2(0, dim.height));
  return pts;
}

````
