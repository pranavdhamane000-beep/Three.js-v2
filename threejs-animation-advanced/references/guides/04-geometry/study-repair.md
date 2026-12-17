[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Signed volume, validation and repair

**Guide 04** · Corrected PDF 92–95 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_04_helpers.mjs` · lines 1422–1629. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Companion reading**  
[Vertex attributes, indexing, groups and invalidation](mesh-data.md) · [Creases, tangent frames, winding, bounds and memory](normals.md) · [Topology checks, mesh repair and multi-angle inspection](validation.md)

**Names in this excerpt**  
`signedVolume`, `validateMesh`, `repairMesh`

---

````js
// ============================================================================
// Chapter 12: Validation (V1-V3) & Repair
// ============================================================================

export function signedVolume(geometry) {
  const pos = geometry.attributes.position;
  if (!pos) return 0;
  const idx = geometry.index;
  const triCount = idx ? idx.count / 3 : pos.count / 3;
  const getI = (k) => (idx ? idx.getX(k) : k);
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3();
  const cr = new THREE.Vector3();
  let vol6 = 0;
  for (let t = 0; t < triCount; t++) {
    p0.fromBufferAttribute(pos, getI(3 * t));
    p1.fromBufferAttribute(pos, getI(3 * t + 1));
    p2.fromBufferAttribute(pos, getI(3 * t + 2));
    vol6 += p0.dot(cr.crossVectors(p1, p2));
  }
  return vol6 / 6;
}

export function validateMesh(geometry, { requireClosed = false, relEps = 1e-7 } = {}) {
  const problems = [], warnings = [], stats = {};
  const pos = geometry.attributes.position;
  if (!pos) return { ok: false, problems: ['V1.1: missing position attribute'], warnings, stats };

  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const diag = bb.min.distanceTo(bb.max) || 1;
  const areaEps = relEps * diag * diag;
  stats.vertices = pos.count;

  // V1.8 attribute lengths
  for (const [name, attr] of Object.entries(geometry.attributes)) {
    if (attr.count !== pos.count) {
      problems.push(`V1.8: attribute '${name}' count ${attr.count} != position count ${pos.count}`);
    }
  }

  // V1.1 finite vertices
  for (let i = 0; i < pos.count; i++) {
    if (!Number.isFinite(pos.getX(i)) || !Number.isFinite(pos.getY(i)) || !Number.isFinite(pos.getZ(i))) {
      problems.push('V1.1: non-finite vertex at ' + i);
      break;
    }
  }

  // V1.2 index sanity
  const idx = geometry.index;
  let triCount;
  if (idx) {
    if (idx.count % 3 !== 0) problems.push('V1.2: index count not multiple of 3');
    for (let i = 0; i < idx.count; i++) {
      const v = idx.getX(i);
      if (v < 0 || v >= pos.count) {
        problems.push('V1.2: index out of range at ' + i);
        break;
      }
    }
    triCount = Math.floor(idx.count / 3);
  } else {
    triCount = Math.floor(pos.count / 3);
  }
  stats.triangles = triCount;

  // V1.3 degenerate + duplicate faces + V2.1 render-edge classification
  const getKey = (t) => (idx ? idx.getX(t) : t);
  const faces = new Map();
  const edges = new Map();
  for (let t = 0; t < triCount; t++) {
    const a = getKey(3 * t), b = getKey(3 * t + 1), c = getKey(3 * t + 2);
    const ax = pos.getX(a), ay = pos.getY(a), az = pos.getZ(a);
    const ux = pos.getX(b) - ax, uy = pos.getY(b) - ay, uz = pos.getZ(b) - az;
    const vx = pos.getX(c) - ax, vy = pos.getY(c) - ay, vz = pos.getZ(c) - az;
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    const area2 = Math.hypot(cx, cy, cz);
    if (area2 <= 2 * areaEps) problems.push('V1.3: degenerate face at ' + t);

    const fkey = [a, b, c].sort((p, q) => p - q).join(',');
    if (faces.has(fkey)) problems.push('duplicate face ' + fkey);
    faces.set(fkey, 1);

    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const ek = p < q ? `${p},${q}` : `${q},${p}`;
      edges.set(ek, (edges.get(ek) || 0) + 1);
    }
  }

  let boundary = 0, nonManifold = 0;
  for (const n of edges.values()) {
    if (n === 1) boundary++;
    else if (n > 2) nonManifold++;
  }
  stats.boundaryEdges = boundary;
  stats.nonManifoldEdges = nonManifold;
  if (requireClosed && boundary > 0) warnings.push(`V2.1: ${boundary} render-boundary edges`);
  if (nonManifold > 0) warnings.push(`V2.1: ${nonManifold} non-manifold edges`);

  // V1.5 signed volume for closed solids
  if (requireClosed) {
    const vol = signedVolume(geometry);
    stats.signedVolume = vol;
    if (vol <= 0) problems.push(`V1.5: negative/zero signed volume (${vol.toFixed(6)})`);
  }

  // V1.4 normal sanity
  const nrm = geometry.attributes.normal;
  if (nrm) {
    for (let i = 0; i < nrm.count; i++) {
      const l = Math.hypot(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
      if (!Number.isFinite(l) || Math.abs(1 - l) > 1e-3) {
        problems.push(`V1.4: abnormal normal at ${i} len ${l.toFixed(3)}`);
        break;
      }
    }
  }

  // V3.1 UV range
  const uv = geometry.attributes.uv;
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i);
      if (!Number.isFinite(u) || !Number.isFinite(v) || u < -2 || u > 3 || v < -2 || v > 3) {
        problems.push(`V3.1: UV out of [-2, 3] at ${i} (${u}, ${v})`);
        break;
      }
    }
  }

  return { ok: problems.length === 0, problems, warnings, stats };
}

export function repairMesh(geometry, {
  removeDegenerateFaces = true,
  flipWinding = 'auto',
  recomputeNormals = false,
  relEps = 1e-7,
} = {}) {
  const details = [];
  let changed = false;
  const pos = geometry.attributes.position;
  if (!pos) return { op: 'repairMesh', changed: false, details: ['missing position'] };

  geometry.computeBoundingBox();
  const diag = geometry.boundingBox.min.distanceTo(geometry.boundingBox.max) || 1;
  const areaEps = relEps * diag * diag;

  if (removeDegenerateFaces && geometry.index) {
    const src = geometry.index.array;
    const kept = [];
    let removed = 0;
    for (let t = 0; t < src.length; t += 3) {
      const a = src[t], b = src[t + 1], c = src[t + 2];
      const ax = pos.getX(a), ay = pos.getY(a), az = pos.getZ(a);
      const ux = pos.getX(b) - ax, uy = pos.getY(b) - ay, uz = pos.getZ(b) - az;
      const vx = pos.getX(c) - ax, vy = pos.getY(c) - ay, vz = pos.getZ(c) - az;
      const area2 = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      if (area2 > 2 * areaEps) kept.push(a, b, c);
      else removed++;
    }
    if (removed > 0) {
      // Compact unreferenced vertices so V1.4 normal checks don't hit orphaned pole vertices
      const remap = new Int32Array(pos.count).fill(-1);
      const used = [];
      for (let i = 0; i < kept.length; i++) {
        const v = kept[i];
        if (remap[v] === -1) {
          remap[v] = used.length;
          used.push(v);
        }
        kept[i] = remap[v];
      }
      for (const [k, a] of Object.entries(geometry.attributes)) {
        const s = a.itemSize;
        const out = new a.array.constructor(used.length * s);
        for (let i = 0; i < used.length; i++) {
          const srcV = used[i];
          for (let j = 0; j < s; j++) out[i * s + j] = a.getComponent(srcV, j);
        }
        geometry.setAttribute(k, new THREE.BufferAttribute(out, s, a.normalized));
      }
      geometry.setIndex(new THREE.BufferAttribute(new src.constructor(kept), 1));
      details.push(`removed ${removed} degenerate faces`);
      changed = true;
    }
  }

  if (flipWinding === 'auto' && signedVolume(geometry) < 0) {
    if (geometry.index) {
      const arr = geometry.index.array;
      for (let t = 0; t < arr.length; t += 3) {
        const tmp = arr[t + 1]; arr[t + 1] = arr[t + 2]; arr[t + 2] = tmp;
      }
      geometry.index.needsUpdate = true;
      details.push('flipped inverted winding');
      changed = true;
    }
  }

  if (recomputeNormals) {
    geometry.computeVertexNormals();
    details.push('recomputed vertex normals');
    changed = true;
  }

  return { op: 'repairMesh', changed, details };
}
````
