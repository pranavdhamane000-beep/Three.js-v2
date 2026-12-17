# Geometry and surfaces

See the [source index](architecture-and-validation.md#source-index) for A, B, and C. Page numbers refer to physical PDF pages.

| Shape | Start with | Check |
|---|---|---|
| Mechanical or blockout | Grouped primitives and filleted extrusions | Silhouette, pivots, scale, seams |
| Flat profile with thickness | Shape and ExtrudeGeometry | Winding, holes, cap triangulation, bevels, UVs |
| Rotational body | LatheGeometry with a radial profile | Poles, seam UVs, degenerates |
| Constant-radius tube | TubeGeometry and a sampled curve | Radius and curvature, ends, normals |
| Changing cross-section | Parallel-transport sweep with explicit profiles | Closed seam, twist, cap winding, sharp turns |
| Loft | Resampled corresponding loops with stable winding | Correspondence, closure, normals |
| Organic or implicit shape | Parametric geometry or a sampled field and extractor | Clipping, resolution, thin features |

For a custom sweep, use minimal rotation between neighboring tangents and distribute remaining twist for a closed path. Duplicate UV seam vertices without inflating weld-based diagnostics. For lofts, align loop orientations and point correspondence before interpolation. The supplement shows optional third-party Booleans and subdivision. For a Three.js-only build, use composition, explicit profiles, or a narrowly scoped JavaScript implementation.

Sources: A pp. 23–42; B pp. 10–20.

## Deform and validate

- Retain reference positions and evaluate deformation from rest for each requested frame. Define space, axis, pivot and bounds. When applying reflections, address winding and tangent handedness.
- Refresh affected attributes, normals, bounds and tangents after deformation. Rebuild index-dependent data after a topology edit. For GPU-only displacement configure conservative bounds or an explicit culling policy.
- Check finite values, attribute lengths, index bounds, degenerate triangles, winding, group assignments, and intended seams. For closed meshes, test topology after positional welding for diagnostics, while preserving split UV and normal vertices in the render mesh.

Sources: A pp. 24–25, 37–42, 68–70; B pp. 13–14, 21–27, 53–55.

## Generate the surface

- Start with procedural `CanvasTexture`/`DataTexture` color and bump/roughness maps paired with a cohesive scene palette and PMREM lighting (as in [assets/kit/](../assets/kit/README.md)), rather than flat untextured colors. Use `CanvasTexture` for drawing and `DataTexture` for pixel arrays. Mark color textures as sRGB, keep numeric maps in their data color space, set wrap and filtering deliberately, and dispose of generated textures.
- Use seeded periodic fields for tiles and seam-aware differences for height-derived normals. Match coordinates and seeds across baked and live materials. Test any required CPU/GPU equality.
- For triplanar mapping, specify local or world coordinates, axis sign, normals, blend weights, and tangent basis. Local coordinates keep a pattern attached to a moving object.
- Check procedural rim light, hatch, and toon effects at wide and close framing for flicker and loss of detail.

Sources: A pp. 43–50; B pp. 28–34; C pp. 8–9, 23.

## Mesh interchange and ownership

Keep a typed attribute map for CPU-readable triangle meshes when several geometry operators must compose. Use one authoritative position attribute and optional unsigned index. Preserve each attribute's typed-array constructor, item size, normalized flag and relevant name/usage and GPU type. Record material groups, draw range (null for unlimited in serialized data), morph arrays and relative/absolute mode, and versioned JSON-safe metadata. Deinterleave CPU-readable interleaved attributes. Make copying the default because BufferAttribute can retain a supplied array. Reject or explicitly codec unsupported float16, GPU-only, and special instanced data. Keep native objects and caches out of serialized mesh descriptors.

| Operation | Invalidate or rebuild |
|---|---|
| Positions, pose-independent analytic deformation | Bounds, affected normals/tangents and spatial caches; use conservative bounds for shader-only deformation |
| Indices or topology | Remap every affected attribute and group; invalidate adjacency, edge/face lookup, UV islands, normals, tangents and bounds |
| UV coordinates | Tangents, UV metrics, tangent-space maps/texture bake; positions remain valid |
| Normals | Tangents and consumers that use normal-dependent fields |
| Morph channels | Morph bindings and animated bounds |
| Material groups | Draw ranges and material index agreement as applicable |

Each operator declares writes and read prerequisites. Flush dirty prerequisites before an operation that consumes them; otherwise rebuild once before output. Rebuild topology/remaps first, followed by UVs, normals, tangents, bounds and validation. Reject unsupported attribute remaps with a useful diagnostic.

Sources: [A pp. 21–25](sources/framework.pdf#page=21), [37–42](sources/framework.pdf#page=37). Inspect [core.mjs](sources/embedded/framework/core.mjs.txt) and the [framework fixture](sources/embedded/framework/test.mjs.txt) before adapting their supported subset.

## Construction details

- **Sweep:** Resample the path with consistent arc distance. Build a stable initial basis and parallel-transport it using consecutive tangents. Author scale and twist along path. Reject duplicate path samples, validate profile winding and holes, and duplicate UV seams. For closed paths, transport through the seam and distribute residual twist. For open, capped sweeps triangulate an oriented profile including holes and test both cap normals and side strip. Sample sharp bends and large section diameters for self-intersection.
- **Loft:** Normalize section direction and sample counts, align closed seams by landmarks or a deterministic correspondence, and reverse inconsistent rings before building indexed strips. If the loft itself is closed, distinguish periodic section closure from closed cross-section and avoid duplicate seam geometry. Cap only simple profiles with a supported triangulation contract. Flag crossing correspondence or unsupported varying hole topology.
- **NURBS and parametric surfaces:** Generate vertices with documented UV domain, control point counts, knot convention and segment resolution. Test known endpoints/evaluations and tessellation quality. Reduce features lost between coarse samples. Use the pinned official addons where available.
- **Heightfield and implicit surfaces:** Use analytic normals or stable finite differences for a regular grid. For fields, declare inside/outside sign, bounds, cell size and isovalue. A thin feature near a grid cell can disappear, and a zero crossing at the volume edge can create an open boundary. Choose a triangulation or isosurface extractor that fits the quality and budget of the actual task.
- **Operators:** Work in declared local axes for taper, twist and bend. Use fixed rest data for iterative deformation. For patterned displacement use seeded fields and seam-consistent coordinates. Validate FFD lattice dimensions and interpolation at control points. Rebuild normals and bounds after changing positions. For smoothing, establish adjacency, preserve intended boundaries and creases, and test shrinkage against the reference. B distinguishes Laplacian smoothing from alternating Taubin steps.
- **Mirroring and seams:** Apply inverse-transpose normal transformations as needed, reverse triangle winding under reflection and correct tangent handedness. Weld only attributes that are meant to match. Count topological closure using positional equivalence when UV seams intentionally duplicate vertices. A modeling cutoff and a weld tolerance should be justified in the project's units.

Sources: [A pp. 26–42](sources/framework.pdf#page=26); [B pp. 10–27](sources/supplement.pdf#page=10). The original [geometry.mjs](sources/embedded/framework/geometry.mjs.txt) includes partial reference kernels for sweep and loft.
