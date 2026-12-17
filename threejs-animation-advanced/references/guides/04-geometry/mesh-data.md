[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Vertex attributes, indexing, groups and invalidation

**Guide 04** · Corrected PDF 5–7 · Original pages 9–10 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Mesh conversion, creased normals, tangents and finalization](study-mesh.md) · [Signed volume, validation and repair](study-repair.md)

**Related topics**  
[04 · deformation](deformation.md) · [04 · normals](normals.md) · [05 · maps](../05-materials/maps.md) · [06 · skinning](../06-motion/skinning.md)

---

#### Original Guide Page 9

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 5 -->

## 3  Geometry Foundations: BufferGeometry, Attributes and Invalidation

A-F UNITS IN THIS CHAPTER: 3.2 ATTRIBUTES - 3.4 NORMALS/TANGENTS - 3.6 FINALIZATION

three.js renders triangles from a BufferGeometry: named attributes (position, normal, uv, ...) stored in typed arrays, plus an optional index array that selects attribute rows per triangle. An indexed cube stores 8 position rows and 36 index entries; a non-indexed cube stores 36 position rows. Both render, and several generators (Surface Nets, marching cubes output, triangulators) naturally produce non-indexed data - a validator must treat non-indexed as a first-class case, not an error. Everything else in this chapter - normals, seams, bounds, invalidation - follows from that one data model.

### 3.1 Render vertices versus geometric vertices

The single most useful distinction in procedural geometry: a geometric vertex is a position in space; a render vertex is one row in every attribute array. Wherever two faces need different normals or different UVs at the same position (a cube corner, a UV seam, a hard cap edge), the mesh stores two render vertices with identical positions. Consequences: edge counts derived from render vertices overcount the geometric topology; welding by position must not silently merge UV seams or hard edges you authored on purpose; and validateMesh (Chapter 12.2) must therefore check solid closure on a tolerance-welded geometric graph while reporting render-index boundaries separately. The research sources formalize this as two adjacency domains - render adjacency (exact index pairs) and geometric adjacency (position equivalence within epsilon) - and this guide keeps that rule verbatim because it prevents an entire class of seam-vs-hole misdiagnoses.

### 3.2 Attribute lifecycle, interleaving and normalization (A: when/what)

A - When it matters. Any time you convert between your build-side mesh representation and three.js, share one mesh between operators, or accept geometry from another system. B - Interface. Treat each attribute as a record, not a raw array: { array: TypedArray, itemSize, normalized, name, usage }. Interleaved buffers (one array, stride across attributes) are a GPU layout optimization; semantic interchange must deinterleave to plain typed arrays and preserve raw normalized integer values. Unsupported representations - instance buffers, GPU-only or half-float encodings - must reject with an actionable error rather than be reinterpreted silently. Ownership: a three.js BufferAttribute keeps the array you hand it, so adapters copy by default; no-copy borrowing is an opt-in with documented lifetime.

C - Why records beat arrays. itemSize and normalized are semantic (a Uint8 normal attribute with normalized=true decodes differently from raw bytes); round-tripping them exactly is what makes deterministic rebuild tests possible. D - Build it as two pure functions:

````js
// Reference example (author-written, unexecuted): semantic mesh adapters.
// Reject what you cannot represent; copy what you do not own.
function attrRecord(a) {
  if (a.isInterleavedBufferAttribute || a.data?.isInterleavedBufferAttribute) {
    // deinterleave: copy strided component-wise into a plain array
    const n = a.count, s = a.itemSize, out = new Float32Array(n * s);
````

#### Original Guide Page 10

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 6 -->

````js
    for (let i = 0; i < n; i++)
      for (let j = 0; j < s; j++) out[i * s + j] = a.getComponent(i, j);
    return { array: out, itemSize: s, normalized: !!a.normalized, name: a.name || '' };
  }
  if (!ArrayBuffer.isView(a.array))
    throw new Error('attribute array must be a CPU typed array');
  return { array: new a.array.constructor(a.array), itemSize: a.itemSize,
           normalized: !!a.normalized, name: a.name || '' };
}
export function fromBufferGeometry(g) {
  if (g.isInstancedBufferGeometry)
    throw new Error('instanced geometry is not a base mesh');
  const attributes = Object.fromEntries(Object.entries(g.attributes)
    .map(([k, a]) => [k, attrRecord(a)]));
  const index = g.index ? g.index.array.slice() : null;
  return { attributes, index, groups: g.groups.map((x) => ({ ...x })),
           name: g.name, drawRange: { ...g.drawRange } };
}
export function toBufferGeometry(m) {
  const g = new THREE.BufferGeometry();
  for (const [k, r] of Object.entries(m.attributes))
    g.setAttribute(k, new THREE.BufferAttribute(r.array.slice(), r.itemSize,
                                                r.normalized));
  if (m.index) g.setIndex(new THREE.BufferAttribute(m.index.slice(), 1));
  for (const gr of m.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  if (m.drawRange) g.setDrawRange(m.drawRange.start, m.drawRange.count);
  g.name = m.name || '';
  return g;
}
````

Listing 3-1. Semantic adapters: copy-in, copy-out, reject unsupported classes (reference example).

E - Recognizing errors: a mesh that renders black or throws in the shader usually means an attribute length mismatch (every attribute must have length = position length x itemSize - validator check V1.8); stripes or garbage colors after a merge usually mean interleaved data was copied flat. F - Skill rule: convert at the boundary once, operate on plain records inside your pipeline, and never mutate a BufferAttribute array that was handed to the renderer without setting needsUpdate.

### 3.3 Groups, draw ranges, custom channels, rigs and morphs

Material groups slice the index into ranges (start, count, materialIndex) so one geometry renders with several materials; drawRange limits the rendered span without truncating buffers. CSG results use drawRange and must be baked (copied to a fresh geometry) before export or validation - Chapter 6.5 gives the bakeDrawRange listing. Custom channels (vertex colors, skinIndex/skinWeight, any named attribute) are records like any other; the framework contract in the sources adds region and smoothing-group metadata alongside them, which this guide adopts as optional fields. Two contracts are load-bearing for rigs: skin weights must sum to 1.0 per vertex because three.js does not renormalize in the shader (validator V5.4), and morph target attributes must match the base position layout exactly (V5.5). Geometry-level ownership rule: the rig/skin system owns skinIndex and skinWeight; topology-changing operators must either remap them or reject the input - never silently drop them.
