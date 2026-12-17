[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Topology checks, mesh repair and multi-angle inspection

**Guide 04** · Corrected PDF 42–44 · Original pages 47–50 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Mesh conversion, creased normals, tangents and finalization](study-mesh.md) · [Signed volume, validation and repair](study-repair.md)

**Related topics**  
[04 · shape design](shape-design.md) · [07 · framing](../07-cinematography/framing.md) · [07 · preview](../07-cinematography/preview.md)

---

## 12  Validation, Inspection and Export

Validation is a first-class subsystem applied at every layer boundary, not only before final render: mandatory checks fail builds, visual-quality recommendations produce warnings the authoring loop can surface. This chapter consolidates the validator families (V1 geometry, V2 topology, V3 UV), the deliberately invalid fixtures, the repair contract, the multi-angle inspection gates, and the export formats with their real losses.

### 12.1 The validator families V1-V3

All epsilons below are defaults; profiles may override. The harness shape is one call: validateMesh(mesh, profile) -&gt; { profile, findings: \[{ code, severity, message, location }\], passed }. Error-code namespaces: V1 geometry, V2 topology, V3 UV, V4 material/texture, V5 animation/physics, V6 rendering/perf; E2xxx codes mark constructor and operator findings.

| Check | Rule (default epsilon) | Severity |
| --- | --- | --- |
| V1.1 NaN/Inf positions | any !isFinite vertex coordinate | error |
| V1.2 Index range | every index &lt; vertex count | error |
| V1.3 Degenerate faces | area &lt; 1e-12 (in local units) OR repeated indices | error (repairable) |
| V1.4 Zero normals | normal length &lt; 1e-8 after compute | error |
| V1.5 Winding/orientation | closed solids: signed volume (1/6) sum(dot(p0, cross(p1, p2))) positive; open surfaces: adjacent-face normal agreement &gt;= 99% | error / warning |
| V1.6 Bounds freshness | Box3.setFromObject vs stored bounds &lt;= 1e-4 | error |
| V1.7 Duplicate vertices | spatial hash at eps 1e-6; count &gt; 5% of V (unexpected) | warning |

#### Original Guide Page 48

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 44 -->

| Check | Rule (default epsilon) | Severity |
| --- | --- | --- |
| V1.8 Attribute lengths | every attribute length == position length x itemSize | error |

Table 12-1. Geometry validator V1 (defaults; sources 01 pp. 68-70)

| Check | Rule | Severity |
| --- | --- | --- |
| V2.1 Manifold edges | every edge has 1 (boundary) or 2 (interior) faces; profile closed-solid requires 0 boundary edges; &gt;2-face edges are non-manifold and break CSG/subdivision | error per profile |
| V2.2 Edge-face parity | sum of incidences == 3F for triangle meshes | error |
| V2.3 Connectivity | face graph has 1 component (or N == declared composite parts) | warning |
| V2.4 Boundary loops | boundary edges form closed loops (open surfaces) | warning |
| V2.5 Self-intersection (optional) | BVH surface self-overlap probe on demand (expensive) | warning |
| V3.1 UV range | all UVs in \[-2, 3\] (outside \[0, 1\] is legal for tiling; wildly out-of-range is an error) | error |
| V3.2 Degenerate UV triangles | zero UV area with nonzero world area (stretch = infinity) | error |
| V3.3 Normal-map handedness | MikkTSpace-consistent tangents + green-channel orientation probe | warning |
| V3.4 Stretch per island | sqrt(A_w / A_uv) scaled to texel density; ratio &gt; 2.5 warning, &gt; 4 error | warning / error |
| V3.5 Island overlap | rasterized occupancy grid: cross-island overlap warning, intra-island error | warning / error |
| V3.6 Texel density variance | across islands of one asset &gt; 2x | warning |

Table 12-2. Topology validator V2 and UV validator V3 (defaults)

Deliberately invalid fixtures (ship them as tests so the validator's failure paths are exercised, not assumed): a mesh with one NaN vertex (expect V1.1); two tetrahedra sharing one edge (expect V2.1 non-manifold); an inverted-index mesh (expect V1.2); a flipped-winding teapot (expect V1.5 negative volume). The repair contract: repairs are explicit, opt-in per call, and always reported - repairMesh(mesh, { removeDegenerateFaces, weldDuplicates, recomputeNormals, flipWinding: 'auto', fillHoles: { maxEdges }, normalizeSkinWeights }) returns a RepairReport { op, changed, details } and validators never mutate: silent modification is forbidden. flipWinding: 'auto' only when signed volume is negative and the profile is closed-solid. Protect shading and skin data during edits: welding must preserve intentional seam splits (match by position within tolerance, never by attribute), and topology-changing repairs must remap skinIndex/skinWeight and morph targets or reject the input (Section 3.3).

#### Original Guide Page 49

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 45 -->

### 12.2 validateMesh v2: tolerance, welded topology and render vertices

The v2 check catches the production bugs the first-order sketch misses: duplicate faces (a canonical sorted-key hash finds doubled triangles after boolean or merge accidents), orphan vertices (unreferenced slots inflate counts and confuse skinning), edge-manifold classification (1 face = boundary, fine for open surfaces; 3+ = non-manifold, breaks CSG and subdivision), and normal sanity. Degeneracy scales with the mesh: a fixed 1e-8 area threshold flags sub-millimetre triangles on a car-sized mesh and misses slivers on a 1 cm prop, so the threshold derives from the bounding-box diagonal. The listing below is the complete core; the V1/V2/V3 tables extend it per check:

````js
// validation.mjs - mesh integrity core (v2). Reference example, complete.
import * as THREE from 'three';
export function validateMesh(geometry, { requireClosed = false, relEps = 1e-7 } = {}) {
  const problems = [], warnings = [], stats = {};
  const pos = geometry.attributes.position;
  if (!pos) return { ok: false, problems: ['missing position attribute'],
                     warnings, stats };
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const diag = bb.min.distanceTo(bb.max) || 1;
  const areaEps = relEps * diag * diag;        // scale-aware degeneracy
  stats.vertices = pos.count;
  // 1. finite vertices
  for (let i = 0; i < pos.count; i++)
    if (!Number.isFinite(pos.getX(i)) || !Number.isFinite(pos.getY(i)) ||
        !Number.isFinite(pos.getZ(i))) {
      problems.push('non-finite vertex at ' + i); break;
    }
  // 2. index sanity
  const idx = geometry.index;
  let triCount;
  if (idx) {
    if (idx.count % 3 !== 0) problems.push('index count not multiple of 3');
    for (let i = 0; i < idx.count; i++)
      if (idx.getX(i) >= pos.count) { problems.push('index out of range'); break; }
    triCount = idx.count / 3;
  } else triCount = pos.count / 3;
  stats.triangles = triCount;
  // 3. degenerate + duplicate faces; edge classification (welded by position!)
  const getKey = (t) => idx ? idx.getX(t) : t;
  const faces = new Map(); const edges = new Map();
  for (let t = 0; t < triCount; t++) {
    const a = getKey(3 * t), b = getKey(3 * t + 1), c = getKey(3 * t + 2);
    const ax = pos.getX(a), ay = pos.getY(a), az = pos.getZ(a);
    const ux = pos.getX(b) - ax, uy = pos.getY(b) - ay, uz = pos.getZ(b) - az;
    const vx = pos.getX(c) - ax, vy = pos.getY(c) - ay, vz = pos.getZ(c) - az;
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    const area2 = Math.hypot(cx, cy, cz);
    if (area2 <= 4 * areaEps) problems.push('degenerate face at ' + t);
    const key = [a, b, c].sort((p, q) => p - q).join(',');
    if (faces.has(key)) problems.push('duplicate face ' + key);
    faces.set(key, 1);
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const ek = p < q ? p + ',' + q : q + ',' + p;
      edges.set(ek, (edges.get(ek) || 0) + 1);
    }
  }
  let boundary = 0, nonManifold = 0;
  for (const n of edges.values()) {
    if (n === 1) boundary++;
    else if (n > 2) nonManifold++;
  }
  stats.boundaryEdges = boundary; stats.nonManifoldEdges = nonManifold;
  // NOTE: these edges join RENDER vertices. Render seams look like boundaries.
````

#### Original Guide Page 50

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 46 -->

````js
  // Solid-closure judgments need a position-welded graph (Section 3.1); keep the
  // two domains separate when interpreting this count.
  if (requireClosed && boundary > 0)
    warnings.push(boundary + ' render-boundary edges (check welded graph too)');
  if (nonManifold > 0) warnings.push(nonManifold + ' non-manifold edges');
  // 4. orphan vertices
  const referenced = new Set();
  for (let t = 0; t < triCount * 3; t++) referenced.add(getKey(t));
  if (idx && referenced.size < pos.count)
    warnings.push((pos.count - referenced.size) + ' orphan vertices');
  // 5. normal sanity
  const nrm = geometry.attributes.normal;
  if (nrm) for (let i = 0; i < nrm.count; i++) {
    const l = Math.hypot(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
    if (!Number.isFinite(l) || Math.abs(1 - l) > 1e-3) {
      warnings.push('abnormal normal at ' + i + ' len ' + l.toFixed(3)); break;
    }
  }
  return { ok: problems.length === 0, problems, warnings, stats };
}
````

Listing 12-1. validateMesh v2 core (reference example; integrates the sources' v2 listing with the render-vs-geometric adjacency rule

of Section 3.1 made explicit).

### 12.3 Multi-angle inspection and the acceptance gates

Render fixed camera poses using the framing helper of Listing 10-6, one tile per output, with the same declared style and light. The six angles each have a job: front (poster read), three-quarter (volume and depth), side (proportion against the brief), back (unfinished-business finder), top (axis alignment and concentricity), close detail (the hero feature at the Section 9.3 close-up distance). Include frame/time, seed, camera and profile identifiers in the sheet labels; render separately and compose if the back-end does not honor viewport/scissor inside its post pipeline. View and frame criteria for the lamp example: subject fill 0.5-0.95 of frame; all eight bounding-box corners inside the frustum with positive camera depth (the framing contract guarantees both); the close-rim tile at 0.4 m equivalent distance so Table 9-1's segment budget is actually tested; identical seed and lighting across tiles so only the viewpoint varies.

| Gate | Acceptance |
| --- | --- |
| VQ1 color &amp; lighting | No accidental double tone mapping; contact shadows grounded; sky/fog consistent; no obvious clipping except intentional style |
| VQ2 shading integrity | No compile errors; stable outlines near/far; silhouettes correct in motion; normals behave under deformation |
| VQ3 GPU &amp; budgets | Actual approved renderer/backend; no context loss; peak memory and frame time within budget |
| VQ4 deterministic capture | Re-render first/middle/last frames before and after batch; decoded pixel hashes equal or documented tolerance |
| VQ5 delivery | All frames present in order; output dimensions/fps/count correct; visual review of reported black/freeze intervals |
| VQ6 lifecycle | Dispose owned passes, targets and captures after completion; no unexplained resource growth across repeated jobs |

Table 12-3. Visual QA gates (VQ1-VQ6, adapted from Guide 03's acceptance table)
