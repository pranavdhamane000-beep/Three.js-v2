[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Creases, tangent frames, winding, bounds and memory

**Guide 04** · Corrected PDF 7–9 · Original pages 11–13 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Mesh conversion, creased normals, tangents and finalization](study-mesh.md) · [Signed volume, validation and repair](study-repair.md)

**Related topics**  
[04 · curves](curves.md) · [04 · sweeps](sweeps.md) · [04 · lofts](lofts.md) · [04 · UV mapping](uv-mapping.md) · [05 · coordinates](../05-materials/coordinates.md) · [04 · mesh data](mesh-data.md) · [04 · deformation](deformation.md) · [05 · maps](../05-materials/maps.md) · [06 · skinning](../06-motion/skinning.md)

---

#### Original Guide Page 11

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 7 -->

### 3.4 Normals, creases and tangents (A-F)

A - When. computeVertexNormals() is area-weighted and fully smooth; it is correct for organic surfaces and wrong for hard-surface work, where a cube gets smudged corners and a beveled box loses its edge read. B - Interface. creaseNormals(mesh, { creaseAngleDeg, smoothingGroups }) returns per-render-vertex normals; tangents are computed only when a normal map exists. C - Why. Shading interpolates normals per fragment, so the edge look is entirely a normal-authoring decision: two faces meeting at a dihedral angle smaller than the crease threshold keep separate normals (hard edge); larger angles share the averaged normal (smooth edge). D - Build:

````js
// Crease normals (angle-based), after the research sources' Ch. 9 compiler.
// buildFaceNormals: zero-area faces excluded; smoothingGroups: per-face mask.
function creaseNormals(pos, idx, opts = {}) {
  const { creaseAngleDeg = 40, faceGroups = null } = opts;
  const cos = Math.cos((creaseAngleDeg * Math.PI) / 180);
  const nF = idx.length / 3;
  // 1. face normals
  const fn = new Float32Array(nF * 3);
  for (let f = 0; f < nF; f++) {
    const a = 3 * idx[3 * f], b = 3 * idx[3 * f + 1], c = 3 * idx[3 * f + 2];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    fn[3 * f] = nx / l; fn[3 * f + 1] = ny / l; fn[3 * f + 2] = nz / l;
  }
  // 2. union-find over edges shared by faces that may shade smoothly
  const parent = new Int32Array(nF).map((_, i) => i);
  const find = (x) => { while (parent[x] !== x) x = parent[x] = parent[parent[x]]; return x; };
  const uni = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[b] = a; };
  const edges = new Map();
  for (let f = 0; f < nF; f++)
    for (let e = 0; e < 3; e++) {
      const i = idx[3 * f + e], j = idx[3 * f + (e + 1) % 3];
      const k = i < j ? i + '_' + j : j + '_' + i;
      const other = edges.get(k);
      if (other === undefined) edges.set(k, f);
      else {
        const sameGroup = !faceGroups || faceGroups[other] === faceGroups[f];
        const d = fn[3*other]*fn[3*f] + fn[3*other+1]*fn[3*f+1] + fn[3*other+2]*fn[3*f+2];
        if (sameGroup && d >= cos) uni(other, f);
      }
    }
  // 3. average normals per bucket, emit one render vertex per bucket split
  //    (implementation: accumulate per root, then write per-face-vertex with
  //     its bucket normal; split vertices only where buckets differ)
  return { faceNormals: fn, bucket: (f) => find(f) };
}
````

Listing 3-2. Angle-based crease normal compiler - core loop (reference example, adapted from the source contract).

Numeric guards: clamp dot products to \[-1, 1\] before acos (normal length epsilon 1e-8), exclude zero-area faces, and collapse pole rings (zero-length normals) to the average of ring neighbors. Smoothing groups (per-face masks, 3ds-style) override angles when present, which is how you keep a beveled box crisp while its cylindrical boss shades smoothly.

Tangents. For tangent-space normal maps use

BufferGeometryUtils.computeMikkTSpaceTangents(geometry, mikktspaceWasm) with the mikktspace package (WASM, documented on the BufferGeometryUtils page of the r187 docs); the docs explicitly recommend MikkTSpace around mirrored UV seams. It requires indexed geometry with position, normal

#### Original Guide Page 12

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 8 -->

and uv, and throws when prerequisites are missing. The non-WASM BufferGeometry.computeTangents() path is a fallback; label it as such. UV edits must invalidate tangents (Section 3.6), and one tangent attribute serves only the UV set it was computed from.

E - Symptoms: black patches = zero-length normals; seams that catch light = hard edges where creaseAngle was too high; normal maps swimming across a mirrored seam = non-MikkTSpace tangents. F - Skill rule: set creaseAngleDeg once per asset class (35-45 for hard-surface props, 60+ for organic), and compute tangents last, after every UV edit.

### 3.5 Winding, orientation and signed volume

Winding is the order of the three indices of a triangle; front faces are counter-clockwise as seen from outside in a right-handed system. A closed solid with correct outward winding has positive signed volume V = (1/6) x sum(dot(p0, cross(p1, p2))) over its triangles; a negative sum on a mesh meant to be closed is an inverted-winding finding (validator V1.5). Two operators routinely flip winding: mirroring (Chapter 7.6 swaps index order per triangle) and profile reversal in lathes and lofts (if a surface renders inside-out, reverse the section point order - the LoftGeometry docs state this rule verbatim). Concave-angle winding checks: when authoring polygon loops, orient the outer ring CCW and holes CW in the local frame; positive polygon area (shoelace formula) detects orientation.

### 3.6 Bounds, finalization and the invalidation contract (A-F)

A - When. After every position edit. B - What. BoundingSphere/BoundingBox drive frustum culling and the framing helper; stale bounds after a deformation is the classic bug that makes a mesh vanish when the camera moves. C - Why. three.js computes bounds lazily and caches them; editors must recompute or declare. D - Build: finalize in one place, in dependency order:

````js
// Reference finalizer: remap -> UV -> normals -> tangents -> bounds -> validate.
export function finalizeMesh(g, opts = {}) {
  const { creaseAngleDeg = 40, needTangents = false, validate = true } = opts;
  if (!g.index) g.computeVertexNormals();          // non-indexed: per-face normals
  else creasedNormalsInPlace(g, creaseAngleDeg);   // Listing 3-2 integrated
  if (needTangents && g.attributes.uv && g.attributes.normal)
    computeTangentsSafe(g);                        // MikkTSpace when WASM available
  g.computeBoundingBox();
  g.computeBoundingSphere();
  if (validate) {
    const r = validateMesh(g);                     // Chapter 12.2
    if (!r.ok) throw new Error('validateMesh: ' + r.problems.join('; '));
  }
  return g;
}
````

Listing 3-3. Single finalization point (reference example).

E - Errors: mesh disappears at certain camera angles = stale bounding sphere; lighting looks baked-in-old = normals not recomputed after a deformer; normal map wrong after an unwrap = tangents stale. F - Invalidation rules (adopted from the source contract, condensed): position changes invalidate normals, tangents, bounds and any spatial acceleration; index/topology changes invalidate everything per-vertex including groups and morph correspondence; UV edits invalidate tangents and UV metrics but not bounds; a material group edit invalidates only groups. Operators declare what they changed; the finalizer rebuilds the

#### Original Guide Page 13

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 9 -->

declared dirty set in the order of Listing 3-3 before any consumer reads. Store no derived data across an operator boundary unless you version it.

### 3.7 Memory budget

Position plus index dominate: a mesh with V vertices and F faces costs 12V bytes for position and 6F (Uint16 index, V &lt; 65536) or 12F (Uint32) for the index; normals double the position cost, UVs add 8V, tangents add 16V. A 50k-vertex mesh is about 0.6 MB position-only; with normals and UVs about 1.6 MB; adding a Uint32 index and tangents brings it to roughly 3.5 MB. Topology caches (adjacency arrays of several times F entries) are the expensive extras: build them lazily, keep them out of the render mesh, and release them before caching large meshes. Constructors should therefore emit positions plus index and let finalizeMesh add exactly what materials and validators request.
