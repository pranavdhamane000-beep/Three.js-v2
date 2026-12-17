[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Landforms, grids, normals, slope and terrain materials

**Guide 08** · Corrected PDF 8–10 · Original pages 11–13 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Height sampling, terrain generation and erosion](study-terrain.md) · [D8 routing, moisture fields, channel and mesh](study-drainage.md)

**Related topics**  
[08 · fields](fields.md) · [08 · erosion](erosion.md) · [08 · water](water.md) · [04 · noise](../04-geometry/noise.md)

---

## 3  Terrain: Fields, Erosion and Hydrology

Terrain is the substrate every other subsystem reads, so this chapter is written as a pipeline: choose the landform, build a deterministic field, shape it with conservative erosion processes, then derive the hydrology and climate fields that water and vegetation consume. The sources provide the heightfield builder, slope coloring and scatter hooks (02, pp. 48-49 / att. 21, 24); the erosion and hydrology treatment below integrates the primary literature (Musgrave et al. 1989; Mei et al. 2007; Beyer 2015) with the shared contract.

### 3.1 Choosing a terrain approach

An underspecified brief ("make a believable landscape") resolves through the visual intent. Ridged fBm gives sharp crests and is the default for mountains; billow or plain fBm with low amplitude gives rolling hills; domain warping turns either into flow-like strata; and a channel carved along a flow-accumulation line gives the readable "one river through the scene" composition. Erosion is an additive refinement, not a generator: run it after the base field so its depositional fans and valley flooring have something to reshape.

#### Original Guide Page 12

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 11 -->

| Intent | Build | Cost | Notes |
| --- | --- | --- | --- |
| Distant mountains | ridged fBm, 5-7 octaves, high amplitude | noise only | Erosion optional; silhouette matters more than gullies |
| Rolling farmland | billow/plain fBm, 3-5 octaves, low amplitude | noise only | Slope mask gentle; ideal for clumped trees |
| River valley / stream scene | fBm base + channel carve from flow accumulation | noise + D8 pass | Chapter 9 uses this; erosion after carve |
| Rocky canyon, talus | fBm + thermal erosion then hydraulic pass | erosion budget | Thermal first stabilizes walls; hydraulic adds streaks |
| Tileable world chunks | periodic noise + border-matched erosion | noise + seams pass | §3.8; determinism per tile seed |

Table 5. Landform intent to build plan.

### 3.2 Grid geometry, normals, slope and aspect

The heightfield is an (N+1) × (N+1) grid of samples across a W × W metre plot (Guide 02 builds it by displacing a PlaneGeometry rotated onto XZ - the geometry is rotated once so that local +Y is world up; 02, p. 48 / att. 24). Grid spacing is dx = W / N metres. Store heights in a Float32Array indexed \[j \* (N+1) + i\]; the mesh positions are derived from it, never edited independently. All field consumers (erosion, water, scatter) read the same array through bilinear interpolation at continuous (x, z).

Normals, slope and aspect come from central differences of the height array, not from the triangle mesh: the array is the authority and stays valid after CPU erosion without re-running geometry normal computation. With spacing dx and heights h, the gradient is gx = (h\[i+1, j\] - h\[i-1, j\]) / (2 dx) and gz likewise; the surface normal is normalize(-gx, 1, -gz); slope angle is atan(sqrt(gx² + gz²)); aspect (downhill compass bearing) is atan2(-gz, -gx). For mesh normals after erosion use geo.computeVertexNormals() once, at build time. Both normalizations agree to first order; pick one consumer per purpose - slopes/fields from the array, render normals from the geometry - and record which owns what (contract, Ch. 1).

### 3.3 From landform intent to a height field

Compose the base height as a sum of named layers, each a Chapter 2 field with its own seed stream: base = baseAmp \* (fbm(x, z) - 0.5) \* 2 + ridgeAmp \* (ridged(x, z) - 0.5) \* 2, optionally warped. Guide 02’s builder normalizes its ridged field to \[0, 1\] and scales by amplitude (02, p. 48 / att. 24); this guide keeps amplitudes in metres and expresses intent as ratios (Chapter 9 uses base 4.5 m and ridge 7.5 m on a 100 m plot). Strata (layered rock banding) are a cheap second field read at material time, not a geometry change: band = fbm(x \* 0.5, z \* 0.5, seed = strata) quantized into 3-5 levels and mixed into rock color by slope. Rock fracture reads from Voronoi edges (F2 - F1) thresholded steeply.

Elevation bands also encode biology later, so record the range: a plot with base 0 m at the stream and +12 m on ridges gives vegetation rules a single height coordinate to reason about. Keep the base field centered (subtract 0.5) so the water level you declare in metres sits at a meaningful percentile of the height distribution; Chapter 9 sets waterLevel = 1.6 m and checks it against the height histogram before carving.

#### Original Guide Page 13

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 12 -->

### 3.4 Terrain materials without image textures

The constraint is code-only: no image maps, no environment photographs. Two mechanisms carry all terrain appearance. First, slope-height vertex colors (Guide 02’s verified pattern, 02, p. 48 / att. 24): rock factor from normal.y (rock = clamp((0.72 - ny) \* 8, 0, 1)), snow from normalized height, grass as the residual, written into a color attribute consumed by vertexColors on MeshStandardMaterial. Second, triplanar projection of code-generated textures (Guide 03, p. 9 / att. 28): bake field tiles to DataTextures (Guide 01, pp. 30-31 / att. 6-7 documents the baker and the color-space contract: albedo SRGBColorSpace, data maps NoColorSpace) and blend three projections weighted by the world normal - this kills the stretching that planar UVs show on cliffs. Guide 03’s node recipe is TSL/WebGPU-native and marked as the optional path; on the strict WebGL route the same weights are four lines injected via onBeforeCompile (the reference water material in Chapter 10 shows the injection pattern).

Decision note

Position and normal must be in the same space for triplanar blending, and tangent-space normal maps need an axis-aware reorientation, not a reuse of the color blend (03, p. 9 / att. 28). Vertex colors are the honest first choice for a code-only terrain: no UV space, no seams, no color-space traps.
