[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Forest stream after rainfall and contrasting dry hillside

**Guide 08** · Corrected PDF 25–28 · Original pages 33–36 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Forest assembly, camera cuts and disposal](study-forest.md) · [Tree grammar, scattering and LOD](study-plants.md) · [Rain timeline, wetness buffers and replay](study-rain.md)

**Original diagrams**  
[Figure 1 on p. 34](../../corrected-research-guides/.working/08-procedural-environments-complete.pdf#page=34)

**Related topics**  
[08 · forest listing](forest-listing.md) · [08 · placement](placement.md) · [08 · rain](rain.md) · [07 · cuts](../07-cinematography/cuts.md)

---

#### Original Guide Page 33

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 32 -->

## 9  Worked Example: Forest Stream After Rainfall

This chapter walks the canonical brief end to end on paper: a 100 m × 100 m forest stream just after rain, wide establishing shot that travels to the bank. Every number below is either a declared parameter or computed arithmetic you can re-derive; Chapter 10 turns each step into the corresponding module of the reference implementation. A contrasting dry hillside variant closes the chapter, showing which decisions flip and which survive.

### 9.1 The brief, parsed

| Brief item | Decision | Where it lands |
| --- | --- | --- |
| 100 m × 100 m forest stream, after rainfall | Plot W = 100 m; stream through the middle third; wetness state on | Terrain + weather params |
| "forest" | Broadleaf archetype + shrub clumps + grass; species rules from moisture | Ch. 5 species table |
| Camera travels wide → bank | Shot 1920 × 1080, fps 30, frameCount 900 (30 s), track with two cuts | Shot spec + shadow fit |
| Determinism demanded | Master seed 20260408; streams named layout, moisture, particles | env-rng.mjs |
| Underspecified: season, wind | Late spring; wind 3 m/s from west, gusty | Defaults declared in report |

Table 17. Brief parsed into decisions.

### 9.2 Dependency order (the pipeline figure)

The one organizing diagram of the build - read it top to bottom, arrows mean "consumes":

#### Original Guide Page 34

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 33 -->

Figure 1. Generation pipeline dependency order for the worked example. Build-time stages run top to bottom; the bottom row is coupled

only through the fields it reads and the single frame clock.

### 9.3 Terrain grid and the stream

Grid: N = 128 segments, so 129 × 129 samples at dx = 100/128 = 0.781 m. Base field: baseAmp 4.5 m of fBm (octaves 5, gain 0.5) plus ridgeAmp 3.0 m of ridged fBm at half frequency, both domain-warped (warp 0.8) - gentle hills with a readable high corner in the north-east. Erosion: 60k droplets, inertia 0.25, capacity 4, radius 3, evap 0.01 - enough to gully the south-facing slopes and fan sediment into the low ground without changing the silhouette. Then the hydrology: priority-flood fill, D8 accumulation, and the channel mask at accumulation ≥ 400 cells - on this seed the mask traces one main stem from the north-east high ground to a west exit.

The channel carve, numerically. The carve lowers terrain under the mask by depth(d) = 1.1 \* smoothstep(0, 6, bankDistance) metres - the bed drops 0.55-1.1 m depending on lateral distance from the stem centerline, with the profile flattening at the bed so water pools rather than wedges. Water level is declared at 1.60 m absolute; the height histogram after carving shows the bed sitting between 0.9 and 1.4 m along the stem, so depth ranges 0.2-0.7 m - shallow enough for visible bed tint, deep enough to hide the mesh seam at banks. The shore distance field is baked at 256² over the water bounding box (Ch. 4 §4.3), foamWidth 0.6 m.

### 9.4 One cell through moisture

Take the cell containing (x, z) = (37.2, 41.8) (the placement example in §5.6) and run the field arithmetic exactly as env-terrain.mjs does:

1.  Local inputs. height h = 2.31 m (post-erosion); gradient gx = -0.18, gz = -0.24 → slope = atan(√(0.18² + 0.24²)) = 10.1°; accumulation A = 57 cells (a small draw feeding the stem 11 m west); distance to water d_w = 2.4 m.

#### Original Guide Page 35

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 34 -->

2.  Normalization. norm(A) = min(1, log2(1 + A) / log2(1 + A_max)) with A_max = 900 →

log2(58)/log2(901) = 5.86/9.81 = 0.60. Lowland term norm(h′) = clamp(1 - h / hMax, 0, 1) with hMax = 11.8 m → 1 - 2.31/11.8 = 0.80.

3.  Moisture mix (weights w = 0.5, 0.35, 0.15 for this temperate climate): m = 0.5 \* 0.60 + 0.35 \* 0.80 + 0.15 \* 0.31 = 0.30 + 0.28 + 0.047 = 0.627 → 0.63 after the moisture-stream noise wiggle (±0.05, seeded, deterministic).

4.  Wetness state. The rain event ended 20 minutes ago in shot time: W = 0.86 at capture start, drying with half-life 40 min; the bank cells within wetWidth = 2.5 m of the shoreline get W boosted to 0.95.

5.  Exposure. Sun azimuth 235° (late-afternoon west), aspect of this cell 128° → solar s = 0.5 + 0.5 cos(128° - 235°) = 0.5 + 0.5 \* (-0.29) = 0.35 - a shaded east-facing bank, which the species rules read as "ferns and alder tolerated, grass sparse".

Nothing here is per-frame: all five numbers are build-time outputs cached with the fields. The moisture field is what vegetation reads; wetness is what the terrain material reads; the two stay distinct by ownership (contract).

### 9.5 One plant through its placement decision

Scatter runs after the fields: Bridson disks over the full plot with r = 4.2 m for trees (the species’ crown radius), then field rules per disk point. The disk point at (37.2, 41.8) from §9.4: alder rules demand m ≥ 0.45 (0.63 passes), slope ≤ 25° (10.1° passes), d_w in \[1.5, 12\] m (2.4 m passes), accumulation below the in-stream cutoff of 400 cells (57 passes). The point emits an alder instance with scale 0.85 + 0.3 \* rand(layout) = 1.06, yaw 2π \* rand(layout), sink 0.12 m, wind phase φ = rand(layout) \* 2π = 4.31 rad. The next disk point 4.0 m east fails d_w (0.9 m - inside the bank band) and retires; the retired point leaves room for a reed clump instead, whose rules demand d_w ≤ 2.5 m. Every accept/reject is reproducible from the seed; the trace above is what the agent reports when asked "why is that tree there".

Counts on this seed: 214 tree disks accepted (alder 131 near the stem, oak 83 on the drier south slope), 403 shrub clumps, \~11k grass instances in the field band, 61 rocks slope-tolerant and moisture-indifferent. Those numbers land inside the Chapter 8 budget: 4 vegetation draw calls (2 tree LOD bands, shrubs, grass), plus terrain, water, rain, sky.

### 9.6 Synchronized wind and flow

The frame loop is one clock and four consumers (Figure 2, Chapter 1). Wind publishes direction (from azimuth 270°) and strength 3 m/s with a gust field g(x, z, t) = 0.5 + 0.5 fbm(x \* 0.06 - t \* 0.7, z \* 0.06, seed = gust); the shader amplitude per instance is A = 0.10 + 0.06 \* g - sheltered cells (Ch. 3 §3.8 lee term) multiply by 0.7. The stream’s foam phase scrolls along the local flow direction with speed v = min(1.2, sqrt(9.81 \* depth)) m/s - at the example cell, depth 0.42 m → v = 2.03 capped to 1.2 m/s, so foam texture coordinates advect 1.2 \* t metres. Rain: intensity ramps 0 → 0.9 in the first 6 s, then the event stops at t = 22 s; the wetness field pre-saturates the banks so the drying is what the camera sees. All three consumers evaluate at t = frameIndex / 30 - the update excerpt from env-water/env-wind needs no other state, which is what makes frame 500 renderable alone.

#### Original Guide Page 36

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 35 -->

````js
// Per-frame evaluation (excerpt; full modules in Chapter 10).
const t = frameIndex / shot.fps;              // seconds, deterministic
water.update(t);                              // waves + foam phase
wind.update(t);                               // gust uniforms (shared attribute)
weather.update(t);                            // rain rate, tilt; wetness decay
// one render: sun (static per shot) + hemisphere + fog, then capture.
````

Listing 5. The single-clock frame loop of main.mjs.

### 9.7 Camera travel without incoherence

The shot has three legs: wide establishing (frames 0-330), a cut to a mid dolly along the stream (331-660), and a cut to the bank close-up (661-900). Coherence under travel is a checklist, not luck:

• Shadow fit follows the legs. The wide leg fits the ortho shadow camera to the whole plot (mapSize 2048 → 5.1 cm/texel); the bank leg refits to a 12 m box (0.6 cm/texel) with the same bias policy - refits happen on cuts only, never mid-leg, so shadow texture never swims (§7.7).

• LOD bands rebuild on cuts. The tree band membership is recomputed at the two cut frames; within a leg, hysteresis holds (§5.7). The bank leg’s near trees switch to the high geometry - identical instance identities, so wind phases and colors persist.

• Fog and exposure stay fixed per leg. Fog near/far are set from the leg’s visibility range; the sun rig is world-space throughout, so light direction never swings with the camera.

• Determinism survives seeks. Because every consumer is a pure function of (frame, seed) - closed-form rain, pure-function gusts, no wall-clock - any frame can be rendered standalone for QC; the r160 stream test family (bounded queue, exact frame count) is the historical evidence for the capture path (03, att. 44).

### 9.8 The contrasting dry hillside

The transfer example (hillside.mjs, Chapter 10) flips the climate, not the machinery: no rainfall (weather intensity 0, wetness 0), moisture weights re-balanced to (0.2, 0.55, 0.25) so exposure and elevation dominate, water level declared below every channel cell so the stream mesh is skipped and the channel carve is shallow (0.4 m, a dry wash), species rules swap alder for juniper (m ≥ 0.25, slope ≤ 35°) with grass density scaled by 0.3, and the sun higher (elevation 52°) with a warmer hemisphere ground color. What survives unchanged: the grid, the erosion pass (thermal emphasis: 30 iterations for talus fans), the Poisson scatter, the wind rig (drier gusts read faster: gust frequency 1.4×), the shadow fit policy, the whole determinism contract. The lesson: climate is a parameter set over one pipeline; only the wash/foam path is conditional code.
