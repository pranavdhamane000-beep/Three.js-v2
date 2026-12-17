[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Mesh conversion, creased normals, tangents and finalization

**Guide 04** · Corrected PDF 71–74 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_04_helpers.mjs` · lines 1–244. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Companion reading**  
[Vertex attributes, indexing, groups and invalidation](mesh-data.md) · [Creases, tangent frames, winding, bounds and memory](normals.md) · [Topology checks, mesh repair and multi-angle inspection](validation.md)

**Names in this excerpt**  
`fromBufferGeometry`, `toBufferGeometry`, `creasedNormalsInPlace`, `computeTangentsSafe`, `finalizeMesh`

---

## Appendix C — Corrected Reference Source Module:

guide_04_helpers.mjs

Verified with node --check  (Node.js v18.20.4). Delivered alongside this guide in src/guide_04_helpers.mjs .

````js
/**
 * Guide 04 — Procedural Object Construction & Geometric Realism
 * Complete, syntax-checked & unit-tested reference helper implementations
 * Target: three@0.187.0 (r187)
 */
import * as THREE from 'three';

// ============================================================================
// Chapter 3: MeshData Adapters, Crease Normals, Tangents & Finalization
// ============================================================================

function attrRecord(a) {
  if (a.isInterleavedBufferAttribute || a.data?.isInterleavedBufferAttribute) {
    const n = a.count;
    const s = a.itemSize;
    const out = new Float32Array(n * s);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < s; j++) out[i * s + j] = a.getComponent(i, j);
    }
    return { array: out, itemSize: s, normalized: !!a.normalized, name: a.name || '' };
  }
  if (!ArrayBuffer.isView(a.array)) {
    throw new Error('attribute array must be a CPU typed array');
  }
  return {
    array: new a.array.constructor(a.array),
    itemSize: a.itemSize,
    normalized: !!a.normalized,
    name: a.name || '',
  };
}

export function fromBufferGeometry(g) {
  if (g.isInstancedBufferGeometry) {
    throw new Error('instanced geometry is not a base mesh');
  }
  const attributes = Object.fromEntries(
    Object.entries(g.attributes).map(([k, a]) => [k, attrRecord(a)])
  );
  const index = g.index ? g.index.array.slice() : null;
  return {
    attributes,
    index,
    groups: g.groups.map((x) => ({ ...x })),
    name: g.name || '',
    drawRange: { ...g.drawRange },
  };
}

export function toBufferGeometry(m) {
  const g = new THREE.BufferGeometry();
  for (const [k, r] of Object.entries(m.attributes)) {
    g.setAttribute(k, new THREE.BufferAttribute(r.array.slice(), r.itemSize, r.normalized));
  }
  if (m.index) g.setIndex(new THREE.BufferAttribute(m.index.slice(), 1));
  for (const gr of m.groups || []) g.addGroup(gr.start, gr.count, gr.materialIndex);
  if (m.drawRange) g.setDrawRange(m.drawRange.start, m.drawRange.count);
  g.name = m.name || '';
  return g;
}

/**
 * Angle-based crease normal compiler (completes Listing 3-2).
 * Groups faces sharing edges within creaseAngleDeg (and matching faceGroups),
 * splits render vertices per smoothing bucket, and writes averaged unit normals.
 */
export function creasedNormalsInPlace(geometry, creaseAngleDeg = 40, faceGroups = null) {
  const posAttr = geometry.attributes.position;
  if (!posAttr) throw new Error('creasedNormalsInPlace: missing position attribute');

  const idxAttr = geometry.index;
  const pos = posAttr.array;
  const nF = idxAttr ? idxAttr.count / 3 : posAttr.count / 3;
  const idx = idxAttr
    ? idxAttr.array
    : Uint32Array.from({ length: posAttr.count }, (_, i) => i);

  // 1. Face normals (zero-area faces guarded at 1e-8)
  const fn = new Float32Array(nF * 3);
  const validFace = new Uint8Array(nF);
  for (let f = 0; f < nF; f++) {
    const a = 3 * idx[3 * f];
    const b = 3 * idx[3 * f + 1];
    const c = 3 * idx[3 * f + 2];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-8) {
      fn[3 * f] = nx / len;
      fn[3 * f + 1] = ny / len;
      fn[3 * f + 2] = nz / len;
      validFace[f] = 1;
    }
  }

  // 2. Union-find per (vertex, face) corner across shared edges within creaseAngleDeg
  const cosThresh = Math.cos((creaseAngleDeg * Math.PI) / 180);
  const nC = nF * 3;
  const parent = new Int32Array(nC);
  for (let i = 0; i < nC; i++) parent[i] = i;
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a, b) => {
    const ra = find(a), rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  // Map undirected vertex-index edges to incident (face, cornerA, cornerB)
  const edgeMap = new Map();
  for (let f = 0; f < nF; f++) {
    if (!validFace[f]) continue;
    for (let e = 0; e < 3; e++) {
      const c0 = 3 * f + e;
      const c1 = 3 * f + ((e + 1) % 3);
      const v0 = idx[c0];
      const v1 = idx[c1];
      const key = v0 < v1 ? `${v0}_${v1}` : `${v1}_${v0}`;
      const list = edgeMap.get(key);
      const rec = { f, v0, c0, v1, c1 };
      if (!list) edgeMap.set(key, [rec]);
      else list.push(rec);
    }
  }

  for (const list of edgeMap.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const A = list[i], B = list[j];
        if (faceGroups && faceGroups[A.f] !== faceGroups[B.f]) continue;
        const dot = Math.max(-1, Math.min(1,
          fn[3 * A.f] * fn[3 * B.f] +
          fn[3 * A.f + 1] * fn[3 * B.f + 1] +
          fn[3 * A.f + 2] * fn[3 * B.f + 2]
        ));
        if (dot >= cosThresh) {
          if (A.v0 === B.v0) { union(A.c0, B.c0); union(A.c1, B.c1); }
          else { union(A.c0, B.c1); union(A.c1, B.c0); }
        }
      }
    }
  }

  // 3. Accumulate normals per union-find root and emit deduplicated render vertices
  const accum = new Map();
  for (let f = 0; f < nF; f++) {
    if (!validFace[f]) continue;
    for (let e = 0; e < 3; e++) {
      const c = 3 * f + e;
      const r = find(c);
      let acc = accum.get(r);
      if (!acc) {
        acc = [0, 0, 0];
        accum.set(r, acc);
      }
      acc[0] += fn[3 * f];
      acc[1] += fn[3 * f + 1];
      acc[2] += fn[3 * f + 2];
    }
  }

  // Remap (origRenderVert, root) -> new render vertex index
  const attrEntries = Object.entries(geometry.attributes).filter(([k]) => k !== 'normal');
  const outAttrs = Object.fromEntries(attrEntries.map(([k, a]) => [k, []]));
  const outNormals = [];
  const outIndices = new Uint32Array(nC);
  const vertKeyMap = new Map();
  let nextVert = 0;

  for (let c = 0; c < nC; c++) {
    const origV = idx[c];
    const root = find(c);
    const vKey = `${origV}_${root}`;
    let newV = vertKeyMap.get(vKey);
    if (newV === undefined) {
      newV = nextVert++;
      vertKeyMap.set(vKey, newV);
      for (const [k, a] of attrEntries) {
        const s = a.itemSize;
        for (let j = 0; j < s; j++) outAttrs[k].push(a.getComponent(origV, j));
      }
      const acc = accum.get(root) || [0, 1, 0];
      const len = Math.hypot(acc[0], acc[1], acc[2]);
      if (len > 1e-8) {
        outNormals.push(acc[0] / len, acc[1] / len, acc[2] / len);
      } else {
        outNormals.push(0, 1, 0);
      }
    }
    outIndices[c] = newV;
  }

  for (const [k, a] of attrEntries) {
    const Ctor = a.array.constructor;
    geometry.setAttribute(k, new THREE.BufferAttribute(new Ctor(outAttrs[k]), a.itemSize, a.normalized));
  }
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(outNormals, 3));
  geometry.setIndex(new THREE.BufferAttribute(outIndices, 1));
  return geometry;
}

export function computeTangentsSafe(geometry, mikktspace = null, negateSign = true, bufferGeometryUtils = null) {
  if (!geometry.attributes.position || !geometry.attributes.normal || !geometry.attributes.uv) {
    return geometry;
  }
  if (mikktspace && bufferGeometryUtils?.computeMikkTSpaceTangents) {
    // Note: computeMikkTSpaceTangents de-indexes indexed geometries per r187 docs
    return bufferGeometryUtils.computeMikkTSpaceTangents(geometry, mikktspace, negateSign);
  }
  if (geometry.index) {
    geometry.computeTangents();
  }
  return geometry;
}

export function finalizeMesh(g, opts = {}) {
  const {
    creaseAngleDeg = 40,
    needTangents = false,
    validate = true,
    mikktspace = null,
    bufferGeometryUtils = null,
  } = opts;
  if (!g.index) g.computeVertexNormals();
  else creasedNormalsInPlace(g, creaseAngleDeg);
  if (needTangents && g.attributes.uv && g.attributes.normal) {
    computeTangentsSafe(g, mikktspace, true, bufferGeometryUtils);
  }
  g.computeBoundingBox();
  g.computeBoundingSphere();
  if (validate) {
    const r = validateMesh(g);
    if (!r.ok) throw new Error('validateMesh: ' + r.problems.join('; '));
  }
  return g;
}

````
