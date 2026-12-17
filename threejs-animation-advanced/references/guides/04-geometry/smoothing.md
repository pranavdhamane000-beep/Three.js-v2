[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Subdivision, smoothing, simplification, LOD and mirroring

**Guide 04** · Corrected PDF 27–28 · Original pages 31–32 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Deformation, smoothing and mirroring](study-deform.md)

**Related topics**  
[08 · vegetation](../08-environments/vegetation.md) · [08 · placement](../08-environments/placement.md) · [08 · wind](../08-environments/wind.md) · [08 · performance](../08-environments/performance.md)

---

### 7.3 Subdivision: schemes and practical limits (A-F)

A - When. Turning a blocky hull into a smooth surface; adding mesh density before displacement. B - Verified options. three.js dropped its built-in subdivision modifier in r125; the working options are the three-subdivide package (npm three-subdivide, MIT \[13\]) - LoopSubdivision.modify(geometry, iterations = 1, params) where params = { split = true (coplanar pre-split), uvSmooth = false, preserveEdges = false, flatOnly = false, maxTriangles = Infinity } - implementing Loop subdivision for triangle meshes (each triangle splits into four; interior old vertices move to (1 - nxb) times themselves plus b times the neighbor sum with b = (1/n)(5/8 - (3/8 + (1/4)cos(2 pi/n))^2); new edge vertices sit at 3/8 plus 3/8 of the edge endpoints plus 1/8 of the two opposite triangles' apexes), and Catmull-Clark for quad-dominant inputs via your own operator or a library. C - Limits: Loop output is non-indexed - weld with mergeVertices (delete normal/uv attributes you do not want to influence welding first) before manifold checks or instancing; level 2 on 100k faces is a build-time operation, not frame-time; flatOnly: true splits without smoothing when you only need vertices; hard budget guard maxTriangles protects against runaway input. D/E/F: acceptance - subdivide a closed box once: triangle count 4x input, result passes validation after welding; if normals look pinched after welding, recompute them with the crease policy rather than welding across hard edges.

### 7.4 Smoothing: Laplacian and Taubin (A-F)

A - When. Noisy displaced meshes, jagged silhouettes. B/C - Why Taubin: uniform Laplacian smoothing moves every vertex toward the average of its index-neighbors by a factor lambda per iteration; repeated pure Laplacian passes shrink the mesh noticeably - the classic failure on organic shapes. Taubin smoothing alternates a positive pass with a slightly larger negative pass (lambda = 0.5, mu = -0.53), cancelling the first-order shrinkage term while still attenuating high-frequency noise. One Taubin iteration builds adjacency from the index buffer with a Map of Sets, keeps a snapshot of positions so each pass reads pre-pass values (order-independent, deterministic), and leaves unreferenced vertices untouched. D - Acceptance: smooth a noisy sphere (seeded displacement) with 3 Taubin iterations: volume shrinks less than 1 percent while per-vertex normal variance drops. E - Limits: Taubin assumes closed two-manifold surfaces; open boundaries drift inward over many iterations - pin boundary vertices by skipping indices whose edge count is 1 (needs the edge map from the validator of Chapter 12.2). F - Skill rule: displacement then Taubin is the standard organic pass; Laplacian alone only when shrinkage is intended (melting effects).

### 7.5 Simplification and LOD chains (A-F)

B - Verified API (r187 docs): SimplifyModifier.modify(geometry, count) returns a Promise resolving to a new geometry - the r186 rewrite made it async, and count is the approximate number of vertices to remove (implementation based on meshoptimizer \[8\]; for a reduced index buffer only, use MeshoptSimplifier directly). Result vertex buffers contain only referenced vertices. D - The LOD chain pattern:

````js
// LOD chain with the r187 async SimplifyModifier (verified signature).
import { SimplifyModifier } from 'three/addons/modifiers/SimplifyModifier.js';
````

#### Original Guide Page 32

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 28 -->

````js
export async function buildLodChain(geometry, levels = [0.75, 0.5, 0.25]) {
  const chain = [];
  const modifier = new SimplifyModifier();
  let current = geometry;
  for (const keep of levels) {
    const remove = Math.floor(current.attributes.position.count * (1 - keep));
    current = await modifier.modify(current, remove);
    chain.push(current);                    // high -> low detail, in order
  }
  return chain;
}
````

Listing 7-4. Async LOD chain (reference example). SimplifyModifier removes approximately the requested count: assert budgets with

tolerance, not equality.

E - Errors: forgetting await (a common integration bug - the chain silently contains Promises); LOD budgets asserted with equality and failing; non-welded input producing a fragmented result - simplify after a weld. F - Skill rule: drive the LOD choice from screen-space error (Section 9.3), not from arbitrary percentage drops: compute what each level's chord error is in pixels at the distances your shot actually uses, then pick levels.

### 7.6 Mirroring and winding

Symmetry halves modeling work, and mirroring is where winding bugs are born. The verified kernel: negate positions on the chosen axis (pos = 2 x origin - pos), reverse index winding per triangle (swap corners 1 and 2), or swap per-triangle vertex corners for non-indexed input, then recompute normals. UVs stay attached to vertices when corners are reordered - that does not mirror the UV coordinates; explicitly reflect UVs only by author request. Skinned or morphed meshes need matching reflection of bind transforms and morph positions/deltas; reject those inputs until a dedicated adapter exists rather than producing silently broken rigs. Mirroring changes handedness, so signed conventions break: tangents from tangent-space normal maps flip - which is exactly why MikkTSpace tangents are recommended around mirrored UV seams (Section 3.4). Acceptance: mirror an indexed mesh, assert every triangle has opposite winding (signed area flips sign in the mirror-plane coordinate) and all normals point outward after recompute.
