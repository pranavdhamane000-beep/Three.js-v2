[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Polygons, heightfields, SDFs, Surface Nets and composites

**Guide 04** · Corrected PDF 18–20 · Original pages 22–24 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Clamped knots, SDF blending and Surface Nets](study-implicit.md)

---

### 5.7 Polygonal construction, heightfields and grids

Direct vertex/face authoring serves hard-surface stylization: explicit vertex arrays, indexed faces (n-gons allowed), triangulated with Earcut (bundled inside three; also available as earcut 2.3.4 standalone; O(n log n), robust for planar polygons with holes). Rules: faces are planarized by projection onto the dominant normal plane (Newell's method for the plane normal); non-planar n-gons produce a validator warning, not an error - stylized meshes sometimes accept the fold; holes are supported when the outer ring is CCW and holes CW in the projection. Low-poly rocks, crystals, hull plates and flat-shaded scenery are polygonal builds; combined with bevel-lite and subdivision (Chapter 7) they cover the low-poly-stylized capability completely.

Heightfields are grid displacement generators: a shared-vertex grid (index buffer) with normals from central differences of the height function (dh/dx cross dh/dz gives the normal direction), optional skirt for chunk-style terrain, UVs planar over the footprint, and optional LOD via quadtree chunking where each chunk is its own mesh. Terrain, snow drifts, sand dunes, puddle depressions and 'wavy cloth on a table' are heightfields composed with the fbm/ridged fields of Listing 4-3. Budget rule from the sources' memory model: a 256 x 256 heightfield is 66k vertices, about 0.8 MB position plus normals - keep the resolution the camera can actually resolve (Section 9.3).

#### Original Guide Page 23

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 19 -->

### 5.8 Implicit surfaces: SDF fields and Surface Nets (A-F)

A - When. The shape is best described by what it blends with: metaballs, creature bodies, melted joins, sci-fi panel blends, snow accumulation. Signed distance fields make CSG trivial (min/max), blending trivial (smooth-min), and the mesh extraction the only hard part. B - Interface. surfaceNets(sample, bounds, resolution) takes a scalar field f(p) and an iso level and returns positions + quads; the MarchingCubes addon (verified r187 API) takes resolution, material, enableUvs = false, enableColors = false, maxPolyCount = 10000) and exposes init(resolution) (allocates the field, isolation defaults to 80.0), reset() \[5, 6\], addBall(x, y, z, strength, subtract, colors) in normalized 0-1 coordinates, addPlaneX/Y/Z(strength, subtract), setCell/getCell with linear index size2 x z + size x y + x, and update(), which polygonizes the field in place and sets drawRange. C - Why Surface Nets over marching cubes: Surface Nets (Gibson 1998 \[21\]) is the dual - one vertex per crossed cell at the mass-conserved zero crossing, connected diagonally - giving smooth results from modest grids and quads that weld cleanly; normals come from the SDF gradient (central differences), which is far better than mesh-derived normals on coarse grids and free because f is evaluable anywhere. Determinism is structural: fixed scan order plus an integer grid gives bit-identical output.

````js
// Surface Nets core (dual of marching cubes). Reference example: structure from
// the source listing; production adds edge-case guards + typed arrays throughout.
export function surfaceNets(sample, bounds, resolution = 32, iso = 0) {
  const [nx, ny, nz] = resolution;                     // cells per axis
  const out = [], quads = [], vertMap = new Int32Array(nx * ny * nz).fill(-1);
  const cube = new Float32Array(8);
  for (let z = 0; z < nz - 1; z++)
   for (let y = 0; y < ny - 1; y++)
    for (let x = 0; x < nx - 1; x++) {
      let mask = 0;
      for (let i = 0; i < 8; i++) {                    // corner values
        const gx = x + (i & 1), gy = y + ((i >> 1) & 1), gz = z + ((i >> 2) & 1);
        cube[i] = sample(gx, gy, gz);
        if (cube[i] < iso) mask |= (1 << i);
      }
      if (mask === 0 || mask === 255) continue;
      let vx = 0, vy = 0, vz = 0, count = 0;           // average edge crossings
      for (let i = 0; i < 12; i++) {
        if (!(edgeMask & (1 << i))) continue;          // edge table lookup
        const g0 = EDGE[i][0], g1 = EDGE[i][1];
        const d0 = cube[g0] - iso, d1 = cube[g1] - iso;
        const t = d0 / (d0 - d1);                      // linear interpolation
        vx += gx + t * (g1 % 2 ? 1 : 0) - x;           // accumulate relative to cell
        // ... y and z components likewise (corner deltas from EDGE table)
        count++;
      }
      out.push([x + vx / count, y + vy / count, z + vz / count]);
      vertMap[nx * (y + ny * z) + x] = out.length - 1;
    }
  // second pass: connect vertices of cells sharing a diagonal (12 quads per cell)
  // ... emitQuad(x, y, z, i, vertMap, quads) for the 3 diagonals
  // -> finalizeMesh(): normals come from the SDF gradient (5.8)
}
````

Listing 5-3. Surface Nets skeleton (abridged: the EDGE table and quad-diagonal emission follow the classic algorithm; the full

treatment with guards is a standard reference implementation - Gibson 1998, and the mikolalysenko/isosurface implementation for JS).

D - The SDF side: primitives compose with exact min/max for union/subtraction and smooth-min for blends. Polynomial smooth-min (Quilez \[17\]): h = clamp(0.5 + 0.5(b - a)/k, 0, 1); smin(a, b, k) = mix(b, a, h) - k x h(1 - h); bounded and overflow-free. Exponential form: r = exp2(-a/k) + exp2(-b/k); return -k x log2(r); conservative (never overestimates) but distorts inputs everywhere. k is measured in distance units and equals

#### Original Guide Page 24

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 20 -->

the blend-region thickness. Smooth subtraction and intersection derive by sign flips. E - Errors and limits: the isosurface crossing cell corners ambiguously - the validator warns; features smaller than 2 cells vanish - set resolution from the smallest real feature (a 4 mm pear stem in a 100 mm pear needs cells of 2 mm or finer, i.e. 50+ per axis, so a 64-cube default is the practical floor); marching cubes output beyond maxPolyCount is dropped with one console warning - set maxPolyCount &gt;= resolution-squared for blobby fields and bake static results so the 3D field can be freed; polygons land in world space only after you scale the \[-1, 1\] grid back to bounds. F - Skill rule: field-based construction buys blending and pays in resolution; any part whose silhouette is made of crisp edges belongs to Sections 5.3-5.5 instead.

### 5.9 Composite construction

composite(parts, ops) assembles generated parts into one asset: merge via mergeGeometries after toBufferGeometry, parent-transform application, material-group assignment, and region tagging (each part becomes a named region so operators can target 'all faces from part wing'). Composite is also the entry point for boolean assembly (Chapter 6.5) and for instanced repetition - a composite of one part with an instance table emits an InstancedMesh descriptor instead of baked copies, which is the performance-critical path for scatter and fastener arrays. Keep regional metadata with the mesh (names, producer params, seed) so validation and export can attribute findings to parts rather than to face indices.
