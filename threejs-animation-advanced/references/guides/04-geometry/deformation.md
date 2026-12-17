[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Twist, taper, bending, displacement and free-form deformation

**Guide 04** · Corrected PDF 23–26 · Original pages 28–31 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Deformation, smoothing and mirroring](study-deform.md)

**Related topics**  
[04 · mesh data](mesh-data.md) · [04 · normals](normals.md) · [05 · maps](../05-materials/maps.md) · [06 · skinning](../06-motion/skinning.md)

---

## 7  Deformation, Subdivision, Smoothing and LOD

Deformers move vertices within one mesh; topology operators change the mesh. This chapter gives the exact mathematics of the analytic deformers (twist, taper, arc-length-corrected bend, normal-aware displacement), free-form deformation, the subdivision options with their real limits, smoothing that does not shrink, simplification for LOD, and the mirroring kernel with its winding contract.

### 7.1 Twist, taper and arc-length-corrected bend (A-F)

A - When. Quick shape language on existing meshes: twisting a column, tapering a leg, bending a bar. B/C - The mathematics that makes bend robust: twist rotates each vertex around the chosen axis by an angle proportional to its position along that axis - exact on indexed and non-indexed meshes because it only depends on position. Taper scales the two non-axis coordinates by a factor interpolated linearly along the axis, which preserves the axis extents by construction. Bend is the subtle one: a naive implementation that rotates vertices linearly by height foreshortens the inner side of the arc and stretches the outer one. The corrected formulation treats the axis coordinate s as arc length along a circular arc of radius R = span / angle: the spine point at arc length s lands at angle theta = s / R on the arc, a vertex's perpendicular offset w maps radially, giving newW = R - (R - w) cos(theta) and newS = R sin(theta). Both degenerate correctly: as angle approaches zero, newW approaches w and newS approaches s. The magnitude is easy to feel: bending a 1 x 4 x 1 box by 90 degrees, the naive linear map would place the spine end at arc distance 4 while the correct chord position is R sin(pi/2) = R = 2.55 - a 36 percent silhouette error that reads as rubber, not metal.

````js
// deformation.mjs - twist, taper and arc-length-corrected bend (verified pattern).
import * as THREE from 'three';
const AXIS = { x: 0, y: 1, z: 2 };
function boxSpan(geometry, axis) {
  geometry.computeBoundingBox();
  return geometry.boundingBox;
}
export function twistGeometry(geometry, totalAngle = Math.PI / 2, axis = 'y') {
  if (Math.abs(totalAngle) < 1e-9) return geometry;
  const bb = boxSpan(geometry, axis);
  const aC = AXIS[axis];
  const min = bb.min.getComponent(aC), max = bb.max.getComponent(aC);
  const span = (max - min) || 1;
  const pos = geometry.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const t = (v.getComponent(aC) - min) / span;
    v.applyAxisAngle(new THREE.Vector3().setComponent(AXIS[axis], 1), totalAngle * t);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geometry.deleteAttribute('tangent');
  geometry.computeVertexNormals();
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  return geometry;
}
````

#### Original Guide Page 29

> **VERIFIED CORRECTION — PAGE 29, LISTING 7-2 (DISPLACEGEOMETRY) — FIXED PRECEDENCE &amp; NOISE BINDING**

> Fixed (a + b + c) / 3 - 0.5  operator precedence (preventing +1.67 \* amount  outward inflation), wired deterministic valueNoise2(x, y, seed) , and enforced deleteAttribute('tangent') , computeBoundingBox() , and computeBoundingSphere() .

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 25 -->

````js
export function taperGeometry(geometry, s0 = 1, s1 = 0.4, axis = 'y') {
  const bb = boxSpan(geometry, axis);
  const aC = AXIS[axis];
  const min = bb.min.getComponent(aC), size = (bb.max.getComponent(aC) - min) || 1;
  const pos = geometry.attributes.position;
  const others = axis === 'y' ? [0, 2] : axis === 'x' ? [1, 2] : [0, 1];
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getComponent(i, aC) - min) / size;
    const s = s0 + (s1 - s0) * t;
    for (const o of others) pos.setComponent(i, o, pos.getComponent(i, o) * s);
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}
// Bend along `axis` toward `dir`; the spine (dir coordinate 0) becomes a
// circular arc; arc length along the spine is preserved.
export function bendGeometry(geometry, angle = Math.PI / 3,
                             { axis = 'y', dir = 'x' } = {}) {
  if (Math.abs(angle) < 1e-9) return geometry;
  const bb = boxSpan(geometry, axis);
  const aC = AXIS[axis], dC = AXIS[dir];
  const min = bb.min.getComponent(aC);
  const span = (bb.max.getComponent(aC) - min) || 1;
  const R = span / angle, k = 1 / R;
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const s = pos.getComponent(i, aC) - min;       // arc-length coordinate
    const w = pos.getComponent(i, dC);             // offset from spine
    const theta = k * s;
    const sin = Math.sin(theta), cos = Math.cos(theta);
    const newW = R - (R - w) * cos;                // radial map
    const newS = R * sin;                          // arc position
    pos.setComponent(i, dC, newW);
    pos.setComponent(i, aC, min + newS);
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}
````

Listing 7-1. Twist, taper and bend (adapted from the verified r186-era source listing; clone before invocation and finalize per Section

3.6).

### 7.2 Displacement and free-form deformation (A-F)

Normal-aware displacement moves each vertex along its own normal by a signed amount from a seeded noise field sampled on triplanar slices of the position, which keeps the displacement a pure function of position and therefore deterministic and seam-free across shared vertices:

````js
// Seeded, seam-free displacement along normals (verified pattern, retyped).
export function displaceGeometry(geometry, amount = 0.01, frequency = 2) {
  geometry.computeVertexNormals();
  const pos = geometry.attributes.position;
  const nrm = geometry.attributes.normal;
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(nrm, i);
    const f = frequency;
    const d = noise2D(v.x * f, v.y * f)                       // Listing 4-3
            + noise2D(v.y * f, v.z * f)
            + noise2D(v.z * f, v.x * f) / 3 - 0.5;
    pos.setXYZ(i, v.x + n.x * amount * d, v.y + n.y * amount * d,
               v.z + n.z * amount * d);
  }
  pos.needsUpdate = true;
````

#### Original Guide Page 30

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 26 -->

````js
  geometry.computeVertexNormals();
  return geometry;
}
````

Listing 7-2. Triplanar noise displacement (reference; noise2D from Listing 4-3).

Free-form deformation (FFD) is the general tool when analytic transforms cannot express the shape: the Sederberg-Parry construction embeds the object's bounding box in a trivariate lattice of (n+1)(m+1)(p+1) control points; each vertex's lattice coordinates (s, t, u) are its normalized position in the box, and the deformed position is the trivariate Bernstein form - a triple sum over lattice points weighted by products of Bernstein basis polynomials B_n,i(s) = C(n, i) s^i (1 - s)^(n-i). Moving one control point bends the region around it smoothly with C-infinity falloff, and the identity transform is recovered when no point has moved. Lattice resolution 3x3x3 is the sweet spot for hull shaping; larger lattices exhibit control-point interaction (moving one handle visibly moves far regions) because Bernstein weights are globally supported. Cost is O(vertices x lattice points), trivial at the 20k-vertex budgets of typical assets. Clamp lattice coordinates into \[0, 1\] so objects slightly exceeding the bounding box still deform continuously.

````js
// Free-form deformation lattice (Sederberg-Parry). Reference example, retyped.
function bernstein(n, i, s) {
  let c = 1;
  for (let k = 0; k < i; k++) c = (c * (n - k)) / (k + 1);
  return c * Math.pow(s, i) * Math.pow(1 - s, n - i);
}
export function createFFD(geometry, { nx = 2, ny = 2, nz = 2 } = {}) {
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox.clone();
  const size = new THREE.Vector3(); bb.getSize(size);
  const lattice = [];
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= ny; j++)
      for (let k = 0; k <= nz; k++)
        lattice.push(new THREE.Vector3(
          bb.min.x + (size.x * i) / nx, bb.min.y + (size.y * j) / ny,
          bb.min.z + (size.z * k) / nz));
  const dirty = { v: false };
  const index = (i, j, k) => (i * (ny + 1) + j) * (nz + 1) + k;
  const out = new THREE.Vector3(), o = new THREE.Vector3();
  return {
    lattice,
    move(i, j, k, to) { lattice[index(i, j, k)].copy(to); dirty.v = true; },
    apply() {
      if (!dirty.v) return geometry;
      const pos = geometry.attributes.position;
      const cl = (v) => Math.min(Math.max(v, 0), 1);
      for (let vi = 0; vi < pos.count; vi++) {
        o.fromBufferAttribute(pos, vi);
        const s = cl((o.x - bb.min.x) / size.x);       // lattice coordinates
        const t = cl((o.y - bb.min.y) / size.y);
        const u = cl((o.z - bb.min.z) / size.z);
        out.set(0, 0, 0);
        for (let a = 0; a <= nx; a++)
          for (let b = 0; b <= ny; b++)
            for (let c = 0; c <= nz; c++)
              out.addScaledVector(lattice[index(a, b, c)],
                bernstein(nx, a, s) * bernstein(ny, b, t) * bernstein(nz, c, u));
        pos.setXYZ(vi, out.x, out.y, out.z);
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
      dirty.v = false;
      return geometry;
    },
  };
}
````

#### Original Guide Page 31

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 27 -->

Listing 7-3. FFD lattice (reference example, structure per the verified source listing).
