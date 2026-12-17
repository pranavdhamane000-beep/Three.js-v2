[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Deformation, smoothing and mirroring

**Guide 04** · Corrected PDF 86–90 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_04_helpers.mjs` · lines 1024–1274. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Companion reading**  
[Twist, taper, bending, displacement and free-form deformation](deformation.md) · [Subdivision, smoothing, simplification, LOD and mirroring](smoothing.md)

**Names in this excerpt**  
`twistGeometry`, `taperGeometry`, `bendGeometry`, `displaceGeometry`, `createFFD`, `taubinSmooth`, `mirrorGeometry`

---

````js
// ============================================================================
// Chapter 7: Deformers, Taubin Smoothing & Mirroring
// ============================================================================

const AXIS_IDX = { x: 0, y: 1, z: 2 };

function invalidateAfterPositionEdit(geometry) {
  geometry.attributes.position.needsUpdate = true;
  geometry.deleteAttribute('tangent');
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export function twistGeometry(geometry, totalAngle = Math.PI / 2, axis = 'y') {
  if (Math.abs(totalAngle) < 1e-9) return geometry;
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const aC = AXIS_IDX[axis];
  const min = bb.min.getComponent(aC);
  const span = (bb.max.getComponent(aC) - min) || 1;
  const pos = geometry.attributes.position;
  const axisVec = new THREE.Vector3().setComponent(aC, 1);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const t = (v.getComponent(aC) - min) / span;
    v.applyAxisAngle(axisVec, totalAngle * t);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  return invalidateAfterPositionEdit(geometry);
}

export function taperGeometry(geometry, s0 = 1, s1 = 0.4, axis = 'y') {
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const aC = AXIS_IDX[axis];
  const min = bb.min.getComponent(aC);
  const size = (bb.max.getComponent(aC) - min) || 1;
  const pos = geometry.attributes.position;
  const others = axis === 'y' ? [0, 2] : axis === 'x' ? [1, 2] : [0, 1];
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getComponent(i, aC) - min) / size;
    const s = s0 + (s1 - s0) * t;
    for (const o of others) pos.setComponent(i, o, pos.getComponent(i, o) * s);
  }
  return invalidateAfterPositionEdit(geometry);
}

export function bendGeometry(geometry, angle = Math.PI / 3, { axis = 'y', dir = 'x' } = {}) {
  if (axis === dir) throw new Error('bendGeometry: axis and dir must be distinct');
  if (Math.abs(angle) < 1e-9) return geometry;
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const aC = AXIS_IDX[axis], dC = AXIS_IDX[dir];
  const min = bb.min.getComponent(aC);
  const span = (bb.max.getComponent(aC) - min) || 1;
  const R = span / angle, k = 1 / R;
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const s = pos.getComponent(i, aC) - min;
    const w = pos.getComponent(i, dC);
    const theta = k * s;
    const sin = Math.sin(theta), cos = Math.cos(theta);
    pos.setComponent(i, dC, R - (R - w) * cos);
    pos.setComponent(i, aC, min + R * sin);
  }
  return invalidateAfterPositionEdit(geometry);
}

/**
 * Fixes Listing 7-2: uses valueNoise2(x, y, seed) from Chapter 4.3
 * and fixes operator precedence `(n1 + n2 + n3) / 3 - 0.5`.
 */
export function displaceGeometry(geometry, amount = 0.01, frequency = 2, seed = 42) {
  geometry.computeVertexNormals();
  const pos = geometry.attributes.position;
  const nrm = geometry.attributes.normal;
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(nrm, i);
    const f = frequency;
    const d = (
      valueNoise2(v.x * f, v.y * f, seed) +
      valueNoise2(v.y * f, v.z * f, seed + 17) +
      valueNoise2(v.z * f, v.x * f, seed + 31)
    ) / 3 - 0.5;
    pos.setXYZ(i, v.x + n.x * amount * d, v.y + n.y * amount * d, v.z + n.z * amount * d);
  }
  return invalidateAfterPositionEdit(geometry);
}

function bernstein(n, i, s) {
  let c = 1;
  for (let k = 0; k < i; k++) c = (c * (n - k)) / (k + 1);
  return c * Math.pow(s, i) * Math.pow(1 - s, n - i);
}

export function createFFD(geometry, { nx = 2, ny = 2, nz = 2 } = {}) {
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox.clone();
  const size = new THREE.Vector3();
  bb.getSize(size);
  size.x = size.x || 1; size.y = size.y || 1; size.z = size.z || 1;

  const lattice = [];
  for (let i = 0; i <= nx; i++) {
    for (let j = 0; j <= ny; j++) {
      for (let k = 0; k <= nz; k++) {
        lattice.push(new THREE.Vector3(
          bb.min.x + (size.x * i) / nx,
          bb.min.y + (size.y * j) / ny,
          bb.min.z + (size.z * k) / nz
        ));
      }
    }
  }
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
        const s = cl((o.x - bb.min.x) / size.x);
        const t = cl((o.y - bb.min.y) / size.y);
        const u = cl((o.z - bb.min.z) / size.z);
        out.set(0, 0, 0);
        for (let a = 0; a <= nx; a++) {
          for (let b = 0; b <= ny; b++) {
            for (let c = 0; c <= nz; c++) {
              out.addScaledVector(
                lattice[index(a, b, c)],
                bernstein(nx, a, s) * bernstein(ny, b, t) * bernstein(nz, c, u)
              );
            }
          }
        }
        pos.setXYZ(vi, out.x, out.y, out.z);
      }
      dirty.v = false;
      return invalidateAfterPositionEdit(geometry);
    },
  };
}

/**
 * Taubin shrinkage-free smoothing (Section 7.4).
 */
export function taubinSmooth(geometry, { iterations = 3, lambda = 0.5, mu = -0.53, pinBoundary = true } = {}) {
  const idx = geometry.index;
  if (!idx) throw new Error('taubinSmooth: requires indexed geometry');
  const pos = geometry.attributes.position;
  const nV = pos.count;
  const adj = Array.from({ length: nV }, () => new Set());
  const edgeCounts = new Map();

  for (let t = 0; t < idx.count; t += 3) {
    const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
    adj[a].add(b); adj[a].add(c);
    adj[b].add(a); adj[b].add(c);
    adj[c].add(a); adj[c].add(b);
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const ek = p < q ? `${p}_${q}` : `${q}_${p}`;
      edgeCounts.set(ek, (edgeCounts.get(ek) || 0) + 1);
    }
  }

  const pinned = new Uint8Array(nV);
  if (pinBoundary) {
    for (const [ek, count] of edgeCounts.entries()) {
      if (count === 1) {
        const [p, q] = ek.split('_').map(Number);
        pinned[p] = 1;
        pinned[q] = 1;
      }
    }
  }

  const snap = new Float32Array(nV * 3);
  const step = (factor) => {
    snap.set(pos.array);
    for (let i = 0; i < nV; i++) {
      if (pinned[i] || adj[i].size === 0) continue;
      let ax = 0, ay = 0, az = 0;
      for (const nb of adj[i]) {
        ax += snap[3 * nb]; ay += snap[3 * nb + 1]; az += snap[3 * nb + 2];
      }
      const inv = 1 / adj[i].size;
      const sx = snap[3 * i], sy = snap[3 * i + 1], sz = snap[3 * i + 2];
      pos.setXYZ(
        i,
        sx + factor * (ax * inv - sx),
        sy + factor * (ay * inv - sy),
        sz + factor * (az * inv - sz)
      );
    }
  };

  for (let it = 0; it < iterations; it++) {
    step(lambda);
    step(mu);
  }
  return invalidateAfterPositionEdit(geometry);
}

/**
 * Mirror geometry across a plane and flip triangle winding (Section 7.6).
 */
export function mirrorGeometry(geometry, axis = 'x', origin = 0) {
  if (geometry.attributes.skinIndex || geometry.morphAttributes?.position?.length) {
    throw new Error('mirrorGeometry: skinned or morphed inputs require dedicated bind/morph reflection');
  }
  const aC = AXIS_IDX[axis];
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setComponent(i, aC, 2 * origin - pos.getComponent(i, aC));
  }
  if (geometry.index) {
    const idx = geometry.index.array;
    for (let t = 0; t < idx.length; t += 3) {
      const tmp = idx[t + 1];
      idx[t + 1] = idx[t + 2];
      idx[t + 2] = tmp;
    }
    geometry.index.needsUpdate = true;
  } else {
    for (const attr of Object.values(geometry.attributes)) {
      const s = attr.itemSize;
      const arr = attr.array;
      for (let t = 0; t < attr.count; t += 3) {
        const i1 = (t + 1) * s, i2 = (t + 2) * s;
        for (let k = 0; k < s; k++) {
          const tmp = arr[i1 + k];
          arr[i1 + k] = arr[i2 + k];
          arr[i2 + k] = tmp;
        }
      }
      attr.needsUpdate = true;
    }
  }
  return invalidateAfterPositionEdit(geometry);
}

````
