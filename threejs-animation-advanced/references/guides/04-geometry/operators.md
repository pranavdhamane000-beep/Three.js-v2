[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Selection, bevels, Boolean operations and CSG

**Guide 04** · Corrected PDF 20–23 · Original pages 24–28 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Region selection and draw ranges](study-regions.md)

---

## 6  Operators, Region Selection, Booleans and Bevels

Operators are pure functions (mesh, params, selection) -&gt; mesh, executed in pipelines where each operator sees the previous result and selection persists until changed. This chapter specifies the pipeline shape, the seven region selectors and their combinators, the essential operator set, the honest three-tier bevel contract and the boolean-library decision - including the dependency-free constructions that avoid CSG entirely for the parts that would otherwise need it.

### 6.1 The pipeline contract

Each operator returns the mesh plus a changed/invalidated declaration; the pipeline flushes dirty prerequisites before a dependent operator reads them, or rebuilds once at the boundary. Topology-changing operators must either provide explicit old-to-new vertex lineage (and interpolate/rebuild attributes correctly) or reject already-rigged/morphed inputs; silently dropping skin weights, morph targets, regions or groups is forbidden. The reference shape of a pipeline run reads like this:

````js
// Operator pipeline (contract shape; operators are pure functions).
const result = pipeGeometry(
  initial,
  selectRegion({ predicate: (v) => v.y > 0 }),   // mask persists
  taper({ axis: 'y', amount: 0.3 }),             // runs on selected vertices only
  bevel({ width: 0.05, onEdges: 'convex' }),     // constrained bevel, see 6.4
  clearSelection(),
  computeNormals({ creaseAngle: 40 }),
  computeBounds()
);
````

Listing 6-1. Pipeline shape with region selection (contract example from the sources, restated).

#### Original Guide Page 25

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 21 -->

### 6.2 Region selectors and weighted combinations

| Selector | Signature | Algorithm and cost |
| --- | --- | --- |
| Position | selectRegion({ predicate }) or { box } / { sphere } | Evaluate predicate per vertex (O(V)); box/sphere compile to the same predicate |
| Normal direction | { normal: { dir, angleDeg } } | dot(n, dir) &gt;= cos(angle); requires normals (auto-rebuild if missing), O(V) |
| Material region | { materialIndex: k } | Faces in groups with materialIndex == k -&gt; their vertices, O(F) |
| Boundary | { boundary: true } | Topology-cache boundaryEdges -&gt; incident vertices; builds topology if missing, O(F) |
| Curvature | { curvature: { min, max } } | Per-vertex curvature proxy: mean of face-dihedral angles around each vertex, area-weighted; needs topology + normals, O(F), optional curvatureField cache |
| Distance | { near: { point, radius } } or { from: regionA, within: 0.5 } | BVH closest-point queries via three-mesh-bvh, or brute force O(V) for small meshes |
| Random | { random: { ratio: 0.25, seed, distribution: 'uniform' &#124; 'curvatureWeighted' } } | hash32(vertexIndex, seed) / 2^32 &lt; ratio - a pure function of coordinates and seed, so re-selection after topology change stays stable |

Table 6-1. The seven selectors (all run on render-vertex indices; combinable)

Combinators: selectUnion(a, b), selectIntersect(a, b), selectInvert(), growSelection (k-ring expansion over vertex adjacency), shrinkSelection, and featherSelection (float weights 0-1 for soft blends of displacement and material falloffs). Selections serialize as { method, params } so they survive scene serialization. The curvature-weighted random distribution is the one that pays for its topology cost: it concentrates dents and wear on edges and corners where real objects accumulate them (Section 9.6).

### 6.3 The essential operator catalog

| Operator | Params | Notes |
| --- | --- | --- |
| transform | translate &#124; rotate &#124; scale &#124; matrix | Normals rotated by the normal matrix; invalidates positions+normals+bounds |
| taper | axis, amount, profile: 'linear' &#124; 'smoothstep' &#124; fn | Scale factor along axis position: s(y) = 1 + amount x profile((y - y0) / h) |
| bend | axis, angleDeg, center, radius | Arc-length-preserving bend; guards against full-circle overlap (7.1) |
| twist | axis, anglePerUnit, clamp | Per-vertex rotation about the axis; UV islands unaffected (positions only) |
| noiseDisplace | field, amount, mode: 'normal' &#124; 'vector' | Displace along normals by a seeded field; the killer feature for organic surfaces |
| smooth | iterations, lambda, mu | Taubin (lambda = 0.5, mu = -0.53) shrinkage-free smoothing (7.4) |
| subdivide | level, scheme | Catmull-Clark for quad-dominant, Loop for pure triangles; level 2 on 100k faces is build-time, not frame-time (7.3) |
| weld | precision | Vertex welding with tolerance; remaps attributes; topology invalidated |

#### Original Guide Page 26

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 22 -->

| Operator | Params | Notes |
| --- | --- | --- |
| fillHoles | maxEdges | Triangulates boundary loops (Earcut on projected loop); reports unfilled |
| deleteFaces / extractRegion | sel | Face deletion with attribute remap; extract clones a region into a new MeshData |
| bevel | width, onEdges, sel, segments | Constrained bevel, three tiers (6.4) |
| reprojectUVs | method + options | Calls the Chapter 8 UV system |
| boolean | op: union &#124; subtract &#124; intersect, with | Library-backed (6.5) |
| computeNormals / Tangents / Bounds / Topology | options | Explicit rebuild operators for pipelines that need intermediate state |

Table 6-2. Essential-tier operators (params and notes; exact formulas in Ch. 7 where math matters)

### 6.4 Bevel: the honest contract (A-F)

A - Why bevels exist. Real objects have no zero-radius edges: bevels catch highlights, define silhouettes and make hard-surface renders read as manufactured rather than boolean-cut. B - The three tiers (each with declared failure reporting; general arbitrary-mesh filleting remains a research-grade operation and no guide should pretend otherwise):

1. Extrusion bevel (robust, verified): ExtrudeGeometry's bevelEnabled / bevelThickness / bevelSize / bevelSegments - used whenever the bevel target is an extrusion profile. Page 39 of the framework source distinguishes these from visual approximations; the bevel policy belongs at profile time (Chapter 9.4), not as a post-operation.

2. Convex-edge bevel (moderate): select convex edges (dihedral angle &lt; 170 degrees from topology plus normals), locally split adjacent faces by inserting edge rings at distance width, and connect. Works on prismatic geometry; fails - reported, operation skipped - when the offset collapses a face (width &gt; face inradius) or when non-manifold edges are involved.

3. Visual rounding (fallback): 1-2 levels of Catmull-Clark subdivision with crease tags on edges that must stay sharp - visually equivalent to a bevel for stylized content at a fraction of the complexity.

C - Why tiers, not one algorithm. A correct inset-every-face bevel with correct arc radius requires robust concave handling and self-intersection resolution; shipping it half-done produces the inverted-flip artifacts that Chapter 13's troubleshooting table maps to 'bevel width exceeded inradius'. D - Build: pick the tier automatically by input (extrusion profile -&gt; tier 1; prismatic indexed mesh -&gt; tier 2; dense organic-ish mesh -&gt; tier 3), and report which tier ran in the result note. E - Errors: pinched corners = width too large (halve width or raise segments); bevel missing on curved path = known extrude limit; shading artifacts on the bevel = crease angle set below the bevel's own dihedral. F - Skill rule: the cheapest correct bevel is the one you never run - put radius in the profile (lathe/sweep sections) whenever the shape allows it (Chapter 9.4).

#### Original Guide Page 27

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 23 -->

### 6.5 Boolean operations: the library decision (A-F)

A - When. Vent holes, bores, fillet-by-subtraction, part intersections - when profiles and sweeps genuinely cannot express the cut. B - The verified decision (r187 era): three-bvh-csg 0.0.19 (MIT; peers three &gt;= 0.179.0, three-mesh-bvh &gt;= 0.9.11) is the primary \[11, 12\] for interactive and build-time use - pure JavaScript,

BVH-bound-volume hierarchies, operations ADDITION, SUBTRACTION,

REVERSE_SUBTRACTION, INTERSECTION, DIFFERENCE, HOLLOW_SUBTRACTION,

HOLLOW_INTERSECTION. manifold-3d (3.5.5, Apache-2.0, WASM port of the Manifold library) is the primary for guaranteed-manifold output and heavy batches; three-csg-ts (3.2.0, BSP-based) is the legacy fallback, slower and numerically fragile on large meshes; hand-rolled BSP is rejected outright - it exceeds the complexity budget. C - Hard constraints (verbatim intent): all brush geometry must be two-manifold and watertight with no triangle interpenetration; brushes must use world matrices correctly (updateMatrixWorld before evaluate); a Brush's geometry is unique and must not be modified after being set; results use Geometry.drawRange, which can break exporters and naive validators - bake before export.

````js
// three-bvh-csg integration + drawRange baking (verified API at 0.0.19).
import * as THREE from 'three';
import { Brush, Evaluator, SUBTRACTION } from 'three-bvh-csg';
const evaluator = new Evaluator();
evaluator.useGroups = false;                       // one coherent geometry, no groups
evaluator.attributes = ['position', 'normal', 'uv'];
function brush(geometry, position) {
  const b = new Brush(geometry);
  b.position.copy(position);
  b.updateMatrixWorld();                            // REQUIRED before evaluate()
  return b;
}
const plate = brush(new THREE.BoxGeometry(4, 0.5, 4), new THREE.Vector3(0, 0, 0));
const hole  = brush(new THREE.CylinderGeometry(0.8, 0.8, 2, 48),
                    new THREE.Vector3(0, 0.25, 0));
const result = evaluator.evaluate(plate, hole, SUBTRACTION);  // returns a Brush
// CSG results are drawRange-based; bake before export or validation.
export function bakeDrawRange(geometry) {
  const src = geometry.index;
  const { start = 0, count = Infinity } = geometry.drawRange;
  const n = Math.min(count === Infinity ? src.count : count, src.count - start);
  const out = new THREE.BufferGeometry();
  for (const name of Object.keys(geometry.attributes)) {
    const a = geometry.attributes[name];
    out.setAttribute(name, a.clone());
  }
  const baked = new (src.array.constructor)(n);
  baked.set(src.array.subarray(start, start + n));
  out.setIndex(new THREE.BufferAttribute(baked, 1));
  return out;
}
````

Listing 6-2. CSG evaluation and drawRange baking (operation calls verified against the 0.0.19 README; the bake helper is the

sources' pattern retyped).

D - Build rules: only feed watertight inputs (boxes, spheres, capsules, extruded closed shapes, capped loft hulls); open profiles, planes and non-indexed triangle soup produce wrong or non-manifold results; keep brush triangle counts in the low thousands per operation; chains of 5+ deep subtractions on dense meshes should switch to manifold-3d. After each boolean: bake, rebuild topology, normals, tangents and bounds, and verify material groups. E - Errors: missing faces after export = drawRange not baked; inverted shells =

#### Original Guide Page 28

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 24 -->

input winding; slivers at intersections = brush resolution too low near the cut. F - Skill rule: if the boolean only removes an axisymmetric bore, do it with a profile hole instead (Section 9.4) - the geometry stays watertight by construction and the dependency disappears.
