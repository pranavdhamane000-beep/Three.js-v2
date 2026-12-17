[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Region selection and draw ranges

**Guide 04** · Corrected PDF 85–86 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_04_helpers.mjs` · lines 926–1023. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Companion reading**  
[Selection, bevels, Boolean operations and CSG](operators.md)

**Names in this excerpt**  
`selectRegion`, `selectUnion`, `selectIntersect`, `selectInvert`, `bakeDrawRange`

---

````js
// ============================================================================
// Chapter 6: Region Selectors & CSG DrawRange Baking
// ============================================================================

export function selectRegion(geometry, spec = {}) {
  const pos = geometry.attributes.position;
  const nV = pos.count;
  const mask = new Float32Array(nV);

  if (spec.predicate) {
    const v = new THREE.Vector3();
    for (let i = 0; i < nV; i++) {
      v.fromBufferAttribute(pos, i);
      mask[i] = spec.predicate(v, i) ? 1 : 0;
    }
  } else if (spec.normal) {
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    const nrm = geometry.attributes.normal;
    const dir = spec.normal.dir.clone().normalize();
    const cosT = Math.cos((spec.normal.angleDeg * Math.PI) / 180);
    const n = new THREE.Vector3();
    for (let i = 0; i < nV; i++) {
      n.fromBufferAttribute(nrm, i);
      mask[i] = n.dot(dir) >= cosT ? 1 : 0;
    }
  } else if (spec.materialIndex !== undefined) {
    const idx = geometry.index;
    const gr = geometry.groups.find((g) => g.materialIndex === spec.materialIndex);
    if (gr) {
      const end = gr.start + gr.count;
      for (let t = gr.start; t < end; t++) {
        mask[idx ? idx.getX(t) : t] = 1;
      }
    }
  } else if (spec.near) {
    const { point, radius } = spec.near;
    const r2 = radius * radius;
    const v = new THREE.Vector3();
    for (let i = 0; i < nV; i++) {
      v.fromBufferAttribute(pos, i);
      mask[i] = v.distanceToSquared(point) <= r2 ? 1 : 0;
    }
  } else if (spec.random) {
    const { ratio = 0.25, seed = 42 } = spec.random;
    for (let i = 0; i < nV; i++) {
      mask[i] = hash32(i, seed) / 4294967296 < ratio ? 1 : 0;
    }
  }
  return mask;
}

export const selectUnion = (a, b) => a.map((v, i) => Math.max(v, b[i]));
export const selectIntersect = (a, b) => a.map((v, i) => Math.min(v, b[i]));
export const selectInvert = (a) => a.map((v) => 1 - v);

/**
 * Fixes Listing 6-2 bakeDrawRange: handles both indexed and non-indexed geometries
 * and preserves/clamps material groups.
 */
export function bakeDrawRange(geometry) {
  const { start = 0, count = Infinity } = geometry.drawRange;
  const out = new THREE.BufferGeometry();
  const srcIdx = geometry.index;

  if (srcIdx) {
    const n = Math.max(0, Math.min(count === Infinity ? srcIdx.count : count, srcIdx.count - start));
    for (const name of Object.keys(geometry.attributes)) {
      out.setAttribute(name, geometry.attributes[name].clone());
    }
    const baked = new srcIdx.array.constructor(n);
    baked.set(srcIdx.array.subarray(start, start + n));
    out.setIndex(new THREE.BufferAttribute(baked, 1));
    for (const gr of geometry.groups) {
      const gStart = Math.max(gr.start, start);
      const gEnd = Math.min(gr.start + gr.count, start + n);
      if (gEnd > gStart) out.addGroup(gStart - start, gEnd - gStart, gr.materialIndex);
    }
  } else {
    const pos = geometry.attributes.position;
    const n = Math.max(0, Math.min(count === Infinity ? pos.count : count, pos.count - start));
    for (const name of Object.keys(geometry.attributes)) {
      const a = geometry.attributes[name];
      const s = a.itemSize;
      const sliced = new a.array.constructor(n * s);
      sliced.set(a.array.subarray(start * s, (start + n) * s));
      out.setAttribute(name, new THREE.BufferAttribute(sliced, s, a.normalized));
    }
    for (const gr of geometry.groups) {
      const gStart = Math.max(gr.start, start);
      const gEnd = Math.min(gr.start + gr.count, start + n);
      if (gEnd > gStart) out.addGroup(gStart - start, gEnd - gStart, gr.materialIndex);
    }
  }
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

````
