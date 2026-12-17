[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Hydraulic and thermal erosion, drainage, moisture and exposure

**Guide 08** · Corrected PDF 10–12 · Original pages 13–16 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Height sampling, terrain generation and erosion](study-terrain.md) · [D8 routing, moisture fields, channel and mesh](study-drainage.md)

**Related topics**  
[08 · fields](fields.md) · [08 · terrain](terrain.md) · [08 · water](water.md) · [04 · noise](../04-geometry/noise.md)

---

### 3.5 Hydraulic erosion I: droplet model

The droplet (particle) model - specified in Beyer’s 2015 thesis and popularized by Sebastian Lague’s implementation - drops b water particles on the grid and lets each one pick up, carry and drop sediment (Beyer 2015; the thesis traces to Musgrave et al.’s 1989 particle formulation, Musgrave, Kolb, Mace 1989). One step, with all quantities in grid units and metres:

1.  Sample height and gradient (gx, gz) at the droplet position; newDir = newDir \* inertia - g \* (gx, gz), normalized. Inertia near 0 follows the gradient (rambling), near 1 powers straight through (rivers).

2.  Move one step (or a substep of the cell size); track speed as the height drop dh = h(old) - h(new).

3.  Sediment capacity: c = max(-dh, minSlope) \* speed \* water \* Kc. A fast, wet droplet on a steep drop carries more.

4.  If c &gt; s: erode R \* (c - s) from the height array (distributed over a small radius with a precomputed brush, weighted toward the center); else deposit (s - c) \* depositionRate at the current cell. Clamp: never dig below a floor, never raise above a ceiling.

5.  s = s_after; water \*= (1 - evap); stop when water &lt; 0.01 or steps &gt; maxLife; then write remaining s back as deposition.

Conservation and reproducibility. Height moved between cells must sum to zero across the pass (within float tolerance): erode exactly into s, deposit exactly what s releases, and add leftover s back at the end. Droplet order comes from the layout stream, positions from rng.range, so the pass is reproducible; a checkpoint of the height array after each k droplets gives O(1) replay for seeks (contract, Ch. 1). The parameter table below compiles typical starting points from practitioner reproductions of the thesis (marked typical, verify against the thesis for published values).

#### Original Guide Page 14

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 13 -->

| Parameter | Typical range | Meaning / failure when wrong |
| --- | --- | --- |
| inertia | 0.05 - 0.4 | Path straightness; too high cuts straight trenches, too low meanders into mush |
| capacity Kc | 2 - 8 | Carry strength; too high scours canyons everywhere |
| erosion R | 0.05 - 0.3 (grid units) | Dig rate per deficit; too high leaves spiky pits (erosion radius clamps it) |
| erosionRadius | 3 - 5 cells | Brush width; 1 gives single-cell holes |
| evap | 0.005 - 0.05 | Water loss per step; too high stops drops early |
| gravity g | 4 - 10 | Gradient response; scales effective slopes |
| depositionRate | 0.1 - 0.4 | How fast excess s settles; low = muddy far drift |
| minSlope | 0.01 | Capacity floor so flats still creep |
| b (droplets) | 10k - 100k for 256² | Budget; visible change saturates well before 200k on small plots |

Table 6. Droplet erosion parameters (typical practitioner starting points; unverified against thesis tables).

### 3.6 Hydraulic erosion II: virtual pipes (grid, conserved)

The grid model of Mei, Decaudin and Hu couples a shallow-water layer to the terrain and erodes by flux, which makes water motion and erosion the same computation (Mei, Decaudin, Hu, "Fast Hydraulic Erosion Simulation and Visualization on GPU", Pacific Graphics 2007, pp. 47-56, paper). The water surface is h = terrain + d (terrain height plus water depth); four flux fields L, R, T, B hold outflow per cell boundary. The pipes formulation used by practitioner writeups (lisyarus, "Simulating water over terrain"), which this guide follows, is:

````js
// Fields: d = water depth, s = suspended sediment, fluxL/R/T/B (per edge).
// 1) flow acceleration toward lower total surface; friction damping
fluxX(i,j) = fluxX(i,j) * pow(friction, dt)
           + (surf(i-1,j) - surf(i,j)) * g * dt / dx;      // +Y direction likewise
// 2) limit outflow so a cell can never emit more water than it holds
outflow = max(0,-fluxX(i,j)) + max(0,-fluxY(i,j))
        + max(0, fluxX(i+1,j)) + max(0, fluxY(i,j+1));
scale = min(1, d(i,j) * dx * dy / dt / outflow);           // conservation limiter
// 3) advect sediment with the resulting velocity, erode/deposit vs capacity
//    C ~ Kc * |v| * sin(angle ~ slope)  (Mei 2007 eq. for capacity),
//    Ks suspension, Kd deposition, Ke evaporation per step.
// 4) update depth: d += (inflow - outflow) * dt / (dx*dy)
````

Listing 2. Virtual-pipes update: flux, outflow limiter, sediment, depth (lisyarus; Mei et al. 2007).

Stability is a hard rule. Explicit schemes are subject to the Courant-Friedrichs-Lewy condition: information must not cross a cell in one step faster than the step advances time, so dt &lt; dx / c_max with c_max = sqrt(g \* h_max) the shallow-water wave speed for the deepest column (lisyarus states the condition as dx/dt not below the maximum fluid speed). On a 0.78 m grid with 2 m of water, sqrt(9.81 \* 2) = 4.43 m/s forces dt &lt; 0.176 s - comfortable; a storm surge of 10 m forces dt &lt; 0.078 s. Violations show up as high-frequency checkerboard oscillation in d, then NaNs; the fix is a smaller dt or the outflow limiter, never a bigger smoothing kernel. Boundary conditions: closed walls (zero flux) for isolated plots, or a fixed-depth ocean cell ring that absorbs outflow; Mei’s GPU version adds thermal erosion in the same pass for steep cells.

Which model, when: droplets for cheap, organic gully detail on any brief (seconds of CPU); virtual pipes when the brief also wants live water or when sediment transport visibly moves material downhill (fans, deltas). Both are deterministic given seeded rain placement; Chapter 9 uses droplets for the terrain pass and virtual pipes only for the stream’s visible surface.

#### Original Guide Page 15

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 14 -->

### 3.7 Thermal erosion and drainage networks

Thermal erosion (Musgrave’s thermal weathering) moves material from cells steeper than the talus angle to lower neighbors, producing scree slopes and stabilizing canyon walls. The 4-neighbor shuffle: for each cell above talus, move (h - talusHeight) \* rate, split proportionally to depth difference across the lower neighbors. A handful of iterations (5-30) suffices; each is conservative by construction (mass moved = mass received). Running thermal before hydraulic stops the hydraulic pass from re-digging the walls it just smoothed.

Drainage is computed with D8 flow directions: each cell sends its flow to the steepest-downhill of its 8 neighbors, accumulating area downstream (the classic scheme of O’Callaghan &amp; Mark 1984). Accumulation is the workhorse: streams begin where accumulation crosses a threshold in cells, and the wetness field (§3.8) reads it as distance-to-stream. The known failure is pits - local minima that capture flow and end accumulation early. Fix pits before routing: a priority-flood depression fill (raise each pit to the spill level of its lowest exit) makes the grid hydrologically connected; ArcGIS and modern tools default to breaching/filling for exactly this reason. On eroded terrain, re-run D8 after erosion - gullying changes the network, and stale accumulation is a common cause of streams that ignore their own valleys.

### 3.8 Environmental fields: moisture, exposure, shelter

Vegetation rules (Chapter 5) read a small set of derived fields, all computed from the height array once, all in \[0, 1\] unless noted:

• Moisture m = w1 \* norm(flowAccum) + w2 \* norm(h′) + w3 \* noise(x, z), where h′ = (1 - height/heightMax) for lowlands, noise breaks the hydrological determinism a little, and the weights encode climate (rainforest w2 low, w1 high).

• Solar exposure from aspect: s = 0.5 + 0.5 \* cos(aspect - sunAzimuth) times a slope factor; south-facing northern-hemisphere slopes are drier.

• Shelter: normalized relative height (1 - h/hMax) plus a lee term max(0, dot(windDir, gradient)) - wind-facing slopes are exposed, lee slopes sheltered.

• Distance to watercourse: distance transform of the accumulation-threshold mask (-1 inside water); drives reeds, wetness and the shoreline foam width.

Tile seams and determinism. For worlds larger than one grid, per-tile seeds must not leak: noise must be periodic across tile borders (integer-frequency sampling or hash-continued lattices), flow accumulation must exchange border accumulation before thresholds are applied, and erosion passes must run on the merged region (or accept visibly mismatched fans at borders - a documented limitation, not a hidden one). Coordinate hashing (§2.2) keeps per-tile decoration stable under different tile visit orders.

### 3.9 Errors, checks and acceptance

#### Original Guide Page 16

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 15 -->

| Symptom | Likely cause | Diagnosis | Correction |
| --- | --- | --- | --- |
| Height array explodes to NaN | Virtual-pipes dt too large (CFL) or missing outflow limiter | Oscillation precedes NaN; check dt vs sqrt(g\*h_max) | Reduce dt; enable outflow scaling (lisyarus step 2) |
| Terrain grows across erosion pass | Eroded mass not written to deposit, or droplets deposit without subtracting | Sum the array before/after the pass | Make the pass conservative; add leftover-s write-back (§3.5) |
| Single-cell spikes/pits | erosionRadius = 1 or capacity spikes on sharp drops | Histogram height deltas | Brush radius 3-5; clamp per-cell change |
| Streams vanish mid-slope | Pits capture D8 flow | Overlay accumulation on the height map; flows should end at scene edge/water | Priority-flood fill before routing |
| Gullies re-appear after smoothing | Hydraulic run after thermal without recomputed normals | Compare slope histogram before/after | Fix pass order: base - thermal - hydraulic |
| Banks look painted-on | Slope color thresholds tuned on un-eroded terrain | Sample colors along a bank profile | Re-tune thresholds on eroded slopes; wetness darkening for near-water cells (Ch. 4) |
| Tile borders show discontinuities | Non-periodic noise or per-tile erosion without border exchange | Diff border strips between neighbors | Periodic noise; merge-region erosion; border accumulation exchange |

Table 7. Terrain troubleshooting.

Acceptance checks to re-run later (Chapter 11): array sum conserved across an erosion pass within 1e-6 m of total moved mass; normals finite and unit-length after computeVertexNormals (source test AT-PR6, 02, att. 25); two builds with the same seed produce identical vertex buffers; and the water level percentile of the height histogram matches the declared water level to within one grid cell.
