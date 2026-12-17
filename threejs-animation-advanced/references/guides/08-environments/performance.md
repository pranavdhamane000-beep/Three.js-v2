[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Budgets, caching, pooling, tiling and large worlds

**Guide 08** · Corrected PDF 24–25 · Original pages 30–32 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[08 · vegetation](vegetation.md) · [08 · placement](placement.md) · [08 · wind](wind.md) · [04 · smoothing](../04-geometry/smoothing.md)

---

## 8  Performance and Scale

An environment is a large scene by construction: one terrain mesh, hundreds of instanced plants, particles, water and post passes. The sources set explicit budgets and verified levers for exactly this (Guide 01 chapter 22; Guide 02’s audit tables for optimization rows), and this chapter applies them to offline capture, where the goal shifts from 60 fps interaction to bounded build time and predictable per-frame cost.

### 8.1 Budgets

#### Original Guide Page 31

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 30 -->

| Metric | Interactive budget (01, att. 14) | Offline-capture reading |
| --- | --- | --- |
| Draw calls | ≤ 300 per frame (renderer.info.render.calls) | Same ceiling: capture is usually 1-3 × interactive cost with shadow and post passes counted separately |
| Triangles | ≤ 2 M per frame | Keep headroom for shadow pass doubles |
| Resident geometries / textures | ≤ 150 / ≤ 120 | Build-time warning when exceeded; cache hits reduce it |
| Frame time (preview) | ≤ 16.6 ms median | Preview-only; offline uses frames/s throughput instead |
| Scene build | ≤ 5 s generation pipeline | Includes terrain fields, erosion, scatter, bakes |
| Video capture | realtime ×3 or better | Offline ffmpeg pipelines (02, att. 44 stream test) exceed this routinely |

Table 16. Budget system (01, ch. 22.1, att. 14) interpreted for this guide.

The sources’ perf validator records these per scene and fails regressions beyond 10% versus a stored baseline (01, att. 14). Without that harness, keep a text log of the six numbers per build - it is the same discipline and it catches the classic slow leak (a factory that allocates one more texture per run).

### 8.2 Levers, in the order they pay

1.  Instance, don’t duplicate. Generators emit instance tables; one InstancedMesh per archetype (or BatchedMesh when archetypes share a material but not geometry - constructor verified at r187, §5.7). Baking copies is opt-in in the sources’ design (01, att. 12, 14) and nearly never right for vegetation.

2.  Merge static same-material clutter. BufferGeometryUtils.mergeGeometries collapses co-visible static meshes - the sources’ #1 draw-call reducer; region tags recorded before the merge survive it (01, att. 14).

3.  LOD by distance bands (§5.7) with hysteresis; SimplifyModifier (async since r186, count = vertices removed) is available but authored low-poly variants are more predictable (02, att. 27).

4.  Culling hygiene. Frustum culling is on by default; keep geometry.boundingSphere fresh after any vertex edit and after instance matrix changes - stale bounds are the classic "objects disappear when panning" bug (01, att. 14). Wind-patched meshes set frustumCulled = false or inflated bounds (Ch. 6).

5.  Texture economy. Shared cache keyed by field-graph hash; atlas small generated textures; anisotropy clamped to 8; f16 via DataUtils.toHalfFloat for HDR data; NPOT is allowed on WebGL2 but powers of two pack atlases better (01, att. 14; color-space rules from 01, att. 6-7).

6.  Memory discipline. Dispose geometry, materials, textures and targets on last release; Object3D.dispose() exists since r186 per the audit row, and PMREMGenerator.dispose is mandatory after baking (02, att. 27).

### 8.3 Build-time versus frame-time work

The standing boundary rule (01, p. 45 / att. 14): build-time CPU does geometry generation, UVs, normals, texture baking and validation; frame-time CPU does timeline evaluation and closed-form particles; the GPU does all rendering, shader-animated fields and post. Nothing in the geometry layer may allocate GPU resources and nothing in the render layer may re-generate geometry per frame, except explicitly flagged dynamic geometry (cloth-like updates, water displacement buffers - which this guide flags and budgets). For offline capture this means: terrain, fields, scatter, masks and baked textures run once per build; the frame loop only evaluates positions (waves, wind uniforms, particle states) and uploads. A build that re-bakes a texture per frame is a defect,

#### Original Guide Page 32

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 31 -->

not a style.

### 8.4 Caching, registries and reproducible builds

Guide 01 caches generate() results by hash of (rules JSON, parameters, seed, detailLevel, framework version), content-addressed so identical calls never recompute, and serializes inputs - not outputs - so the whole result is reproducible from its inputs (01, p. 44 / att. 13). Adopt the same key shape for your own pipeline: hash(terrain params, erosion budget, species rules, seed) → fields; hash(species rules, seed, archetype) → instance tables. This is what makes the second render of a shot free, and what makes "same seed, same bytes" checkable at the cache layer before the renderer is involved.

### 8.5 Spatial partitioning, pooling and packages

Guide 02’s audit matrix (02, pp. 60-61 / att. 26-27) settles the dependency questions this guide inherits: raycasting with instanceId/batchId hits is native; spatial partitioning via three-mesh-bvh 0.10.0 (computeBoundsTree, firstHitOnly) is a third-party package, not an official addon - fine for raycast-heavy dev tools, unnecessary for offline capture; object pooling is pure code (Ch. 7 §7.2); GLTF/GLB export via the addon is a delivery path, not a runtime dependency. Distinguish this from optional physics (Rapier via the sources’ facade - 02, att. 20, historical for this volume: nothing here needs rigid bodies).

### 8.6 Big worlds: tiles, seeds, floating origin, repetition

• Deterministic tile seeds: tile content is a pure function of tile coordinates + master seed (hash32 §2.2), so tiles can build in any order and cache independently.

• Edge matching: noise periodicity, border accumulation exchange and merged-region erosion (§3.8) - the three places seams appear.

• Floating origin: for worlds beyond a few kilometres, rebase world coordinates periodically to keep float precision (jitter appears around 10-20 km in float32 transforms); every subsystem must read positions through the rebase, which is why the contract owns coordinates centrally.

• Avoiding repetition: blue-noise placement (Bridson) plus per-tile field jitter plus instance variation removes the wallpaper look; popping is avoided by hysteresis LOD bands and by fading tiles in with distance rather than hard toggles.

Surface optics (reflections, refraction quality) and temporal reconstruction are Guide 05 and Guide 09 territory respectively; when this guide’s budgets are exceeded by shading rather than geometry, that is the documented hand-off point.
