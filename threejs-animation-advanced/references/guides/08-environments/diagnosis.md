[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Diagnostics, numerical checks and visual acceptance

**Guide 08** · Corrected PDF 46–47 · Original pages 56–58 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[04 · diagnosis](../04-geometry/diagnosis.md) · [05 · diagnosis](../05-materials/diagnosis.md) · [06 · diagnosis](../06-motion/diagnosis.md) · [07 · diagnosis](../07-cinematography/diagnosis.md) · [09 · diagnosis](../09-rendering/diagnosis.md)

---

## 11  Troubleshooting and Acceptance Checks

This chapter consolidates every symptom table from Chapters 2-8 into one diagnostic index, adds the checks that run without a GPU (array and buffer assertions), and separates what must be judged in motion from what a single frame proves. The retained source test evidence is quoted once, marked historical, and converted into checks you re-run after adaptation.

### 11.1 Master symptom index

| Symptom | Most likely cause | Distinguish by | Fix |
| --- | --- | --- | --- |
| Axis-aligned streaks in terrain | value-noise lattice | rotate field 45 deg - streaks rotate too | simplex or warp (Ch. 2) |
| Heights drift when octaves change | fBm not normalized | recompute norm | divide by amp sum |
| Terrain explodes to NaN | CFL violated in pipes/water | oscillation precedes NaN | smaller dt, outflow limiter (Ch. 3) |
| Mass grows over erosion | non-conservative deposit | sum heights before/after | write back leftover sediment |
| Single-cell spikes | erosionRadius 1 | histogram deltas | brush radius 3-5 |

#### Original Guide Page 57

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 56 -->

| Symptom | Most likely cause | Distinguish by | Fix |
| --- | --- | --- | --- |
| Streams die mid-slope | unfilled pits in D8 | accumulation overlay | priority-flood fill (Ch. 3) |
| Water covers distant flat land | mesh clipped wrong | depth sign check | positive d = water; occlude with terrain (Ch. 4) |
| Foam flickers | mask rebuilt per frame | watch mask texture | bake once; one seeded noise phase |
| Normals swim vs waves | two displacement functions | freeze geometry, light changes | one function for both |
| Gerstner folds over | steepness sum &gt; 1 | crest loop geometry | Q/(w A numWaves) renormalize |
| Trees intersect | scatter distance not enforced | pairwise distance test | Bridson with per-species r (Ch. 5) |
| Plants float or sink | no sink term / terrain changed after placement | probe 10 instances | sink 0.05-0.15 m; place last |
| Branch directions wrong | applyMatrix4 on directions | unit test F+F | extractBasis / transformDirection |
| Canopy moves in unison | no per-instance phase | slow-motion two trees | seeded phases + gust field (Ch. 6) |
| Shadows static while plants move | depth materials unpatched | point light test | patch customDepth/DistanceMaterial |
| Wind path differs per run | wall-clock or Math.random | render frame 500 twice | t = frameIndex/fps only |
| Smoke collapses to a point | velocity field has divergence | closed-box test AT-P2 | curl field (Ch. 7) |
| Rain strobes | no staggered births | t = 0 probe | closed-form modulo recycling |
| Shadow acne / stripes | bias vs fit | single light, AO off | tighten fit; separate bias/normalBias (Ch. 7) |
| Shadow shimmer on travel | unstable light matrix | freeze frustum | texel snap; refit on cuts only |
| Scene washes out | color space double-transform | check DataTexture tags | NoColorSpace for data; sRGB for albedo |
| Objects vanish when panning | stale bounding spheres | recompute bounds | fresh boundingSphere or cull off (Ch. 8) |

Table 20. Master symptom index (full detail in each chapter’s table).

### 11.2 Numerical acceptance checks to re-run

• Determinism (source AT-P1/PR1 pattern): render or evaluate the same frame twice from cold start; hash the position arrays; equality must be exact on the CPU path. The r160 evidence line "10 tests passed" (03, att. 45) is historical; your re-run must record its own r-number.

• Wave derivative (03, att. 44 "wave derivative normal and time repeat"): central-difference slope matches the analytic normal component to 1e-7 and waveSurface(t) is time-repeatable.

• Wind anchors (03, att. 44 "wind anchors and Jacobian"): offset is 0 at the root; numerical d(offset)/dy matches the analytic slope term.

• Poisson property (02, att. 25 AT-PR3): all pairwise distances ≥ minDist; two runs with the same seed produce identical sequences.

#### Original Guide Page 58

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 57 -->

• Conservation (Ch. 3): total moved mass is conserved across an erosion pass to float tolerance; terrain array sum change equals deposited leftover.

• Bounds and disposal (03, att. 44 "water CPU update bounds and disposal"): bounding spheres stay finite after updates; dispose releases geometry, material and mask and restores borrowed state (wind test, same file).

• L-system budget (02, att. 24): string length capped; turtle convention test pins F+F to a 90-degree turn about the pitch axis.

### 11.3 What must be judged in motion

Single frames cannot certify these; always review a strip of frames: wind synchronization and gust travel; foam breathing rate and foam-to-flow advection direction; rain readability and streak tilt; fog transition during the dolly legs; shadow stability across cuts; LOD band crossings (watch for popping at the hysteresis thresholds); and wetness drying pace after the rain event stops. Record the frame ranges inspected next to each check - it is the acceptance log the contract asks for.
