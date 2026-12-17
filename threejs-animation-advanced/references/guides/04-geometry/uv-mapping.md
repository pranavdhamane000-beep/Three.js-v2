[All guides](../index.md)  /  [Object construction and geometry](index.md)

# UV projections, islands, texel density and seams

**Guide 04** · Corrected PDF 28–29 · Original pages 32–34 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Texel density, screen error and lamp profiles](study-density.md)

**Related topics**  
[04 · curves](curves.md) · [04 · sweeps](sweeps.md) · [04 · lofts](lofts.md) · [04 · normals](normals.md) · [05 · coordinates](../05-materials/coordinates.md)

---

## 8  UVs, Texel Density and Seams

UV generation is constructor-adjacent, not an afterthought: every constructor emits level-1/2 UVs by default so assets render correctly the moment they are created. This chapter gives the projection formulas, the generator-aware seam conventions, texel density as a first-class parameter, island and overlap analysis, and the honest limits of automatic unwrapping.

### 8.1 Level 1: projections

| Projection | Formula | Typical use |
| --- | --- | --- |
| Planar | uv = ((p . uAxis) - min.u) / size.u, ((p . vAxis) - min.v) / size.v (axis-aligned or arbitrary basis) | Decals, box faces, flat pieces |
| Cylindrical | u = atan2(p.z - c.z, p.x - c.x) / (2 pi) + 0.5, v = (p.y - c.y) / height | Bottles, barrels, columns |

#### Original Guide Page 33

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 29 -->

| Projection | Formula | Typical use |
| --- | --- | --- |
| Spherical | u = atan2(...) / (2 pi) + 0.5, v = acos(p.y) / pi | Globes, eyeballs, skydomes |
| Box (triplanar choice) | Pick dominant face normal per face; project on that axis pair; optional world-scale continuity via 3-planar blend in shader instead | Hard-surface kits, crates, buildings |

Table 8-1. Projection formulas (framework contract; scale = world units per UV unit)

All projections accept scale (the texel-density knob), offset, rotate and axis basis. Triplanar shader-side texturing is preferred over box-UV baking when materials allow it, because it removes seams entirely; box UVs remain the baking path for compilers without triplanar support. The node-renderer recipe (TSL, optional): a triplanarTexture node (node renderer; verify the signature at your pinned release) maps color with local coordinates for moving assets (to avoid swimming) and world coordinates only for stationary architecture; position and normal must use the same space. Verify the exact node signature against the pinned release before relying on it - this is one of the two places this guide permits renderer-specific node code, and it is labeled optional for that reason.

### 8.2 Level 2: generator-aware UVs and seam handling

Sweep and loft UVs follow one convention: u is the normalized longitudinal distance (or section parameter) and v is the normalized profile perimeter. Duplicate render vertices at UV seams and hard cap boundaries, retaining their geometric-vertex correspondence - equal positions are not necessarily the same render vertex. Revolution UVs: u = revolution angle fraction, v = profile perimeter fraction; pole rings collapse the u spread to avoid the full-texture pinch (one representative UV per pole ring, averaged). Extrusion: native UVs are shape-space, so the wrapper re-projects - sides get sweep-style UVs (perimeter x depth) and caps get planar UVs. Parametric and patch surfaces use parameter UVs by default, with a world-scale option for cross-asset consistent texel density; heightfields are planar over the footprint. Rebuild the tangent frame after UV edits (Section 3.6).

### 8.3 Texel density as a first-class parameter (A-F)

A - When. Multiple assets share one material and must look consistent under the same lighting. B - Interface. texelDensity(mesh, { targetTexelsPerUnit: 512 }) scales UV islands so that, at a 1024 texture, one world unit corresponds to 512 texels. C - Why it works: perceived detail consistency is a function of texels per world unit on screen; scaling islands around their UV centroids normalizes that without distorting shapes. D - Build: per-island scale factor = mean over triangles of (target x uvAreaScale) / worldArea; islands scale around their UV centroids to avoid cross-island drift. E - Errors: one asset's scratches visibly finer than its neighbor's = densities differ; texture swimming across a morph = density recomputed without rebuilding tangents. F - Skill rule: 512 texels per unit is a good prop default at 1024; hero close-ups justify 1024 texels per unit, background props can drop to 256.

#### Original Guide Page 34

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 30 -->

### 8.4 Islands, stretch and overlap (validation support)

Island detection is BFS over UV adjacency (same vertex and same UV within epsilon) - each connected component is an island, cost O(F); islands feed optional packing, density scaling and the overlap test. Seam-aware stretch: for a triangle with UV-space area A_uv and world-space area A_w, isotropic stretch s = sqrt(A_w / A_uv), scaled by texture size to texels-per-world-unit; the UV validator flags islands whose min/max stretch ratio exceeds 2.5 (warning) or 4 (error). Overlap detection rasterizes each island's triangles into a 256x256 UV occupancy grid with AABB bucketing; overlapping different islands is a warning (seams may legally share), overlapping triangles within an island is an error - exact polygon overlap is not attempted because rasterization catches the practical failure (z-fighting texture artifacts). Seam quality: a mesh with zero UV seams and high curvature gets an automatic warning that a projection with seams will stretch less - an actionable message, not a diagnosis.
