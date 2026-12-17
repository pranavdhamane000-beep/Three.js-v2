[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Seeded streams, hashing, noise and fractal fields

**Guide 08** · Corrected PDF 6–8 · Original pages 8–11 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Random streams, hashes and fractal fields](study-fields.md)

**Related topics**  
[08 · terrain](terrain.md) · [08 · erosion](erosion.md) · [08 · water](water.md) · [04 · noise](../04-geometry/noise.md)

---

## 2  Deterministic Foundations: Streams, Noise and Fields

Every landscape in this guide is a pure function of (seed, parameters). The same brief re-run on another machine must produce byte-identical arrays and therefore the same frames. That contract has three parts: seeded random streams replace Math.random(); noise fields are built from integer hashing, not from trigonometric or stateful primitives; and every consumer reads fields by coordinate, never by visit order. This chapter supplies the machinery; the sources define it in Guide 01 chapter 6 (01, pp. 26-29 / att. 2-5) and Guide 02 chapter 10 (02, pp. 48-49 / att. 21-22).

### 2.1 When to choose what

| Need | Use | Why not the alternative |
| --- | --- | --- |
| Art-direction randomness (scatter jitter, species pick, color vary) | mulberry32 stream | sfc32 costs a little more; mulberry32 is adequate for short streams and is the framework default (01, att. 3) |
| Long streams (particles, thousands of placements) | sfc32 stream | mulberry32 shows statistical defects over very long draws; sfc32 is the documented upgrade |
| Position-stable decisions (does tree (i,j) exist?) | hash32(ix, iy, iz, name, rootSeed) | A sequential stream depends on visit order; coordinate hashing is order-free and tile-friendly |
| Value noise, fBm, ridged, billow, domain warp | Chapter 2.3 field core | Simplex variants are faster to sample but the value-noise core is bit-deterministic and seamless when needed |
| Speckle, cell plates, cracked ground | Voronoi F1 and F2-F1 | fBm cannot produce cell borders |

Table 3. Randomness and field choices at a glance.

#### Original Guide Page 9

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 8 -->

### 2.2 Seeded streams and hashing

The framework contract bans Math.random() in every generation path and names streams after their purpose (geometry, layout, texture, particles, camera). Guide 01 ships two public-domain-family 32-bit PRNGs, mulberry32 and sfc32, plus an FNV-style mixer hash32 that turns any tuple of numbers and strings into a uniform 32-bit seed (01, p. 27 / att. 3). The full listing adapted for this guide is env-rng.mjs in Chapter 10; the structural rules matter more than the constants:

• Derive, never share. A scene root seed creates named streams via hash32(rootSeed, name); nested generators spawn child streams from their parent, so a tree’s branch draws never perturb its trunk’s decisions (01, att. 4).

• Spatial decisions hash coordinates. Scatter fields and per-tile variation call hash32(ix, iy, iz, streamName, rootSeed) directly - a pure function of place, stable under iteration reordering and tile tiling.

• Distribution helpers are part of the contract. rng.range(a, b), rng.int(a, b), pick(arr, weights), gauss(rng) (Box-Muller from two uniforms) - define them once (Chapter 10 does) and reuse; ad-hoc reshaping of uniforms at call sites is where determinism quietly dies.

Determinism boundary

Math.sin, Math.cos and Math.tan are not bit-identical across JavaScript engines (01, p. 27 / att. 4). The noise core below therefore uses only integer arithmetic and is bit-identical cross-browser. Where trigonometry is unavoidable (camera orbits, spiral placement), reproducibility is stated as to-tolerance, not bit-exact - the contract says so explicitly.

### 2.3 Noise and fractal fields

Value noise assigns each integer lattice point a pseudo-random value from an integer hash and interpolates between them with a smooth ramp. It is the cheapest field primitive and, because the hash is pure integer math, perfectly deterministic. Guide 01 gives the canonical hash2 and valueNoise2 pair (01, p. 27 / att. 3); Guide 02 preserves the fBm family over any base noise (02, p. 45 / att. 21). The essential algebra of fractal layering:

• fBm: sum octaves of noise at growing frequency and shrinking amplitude, then divide by the total amplitude so the result stays in \[0, 1\] regardless of octave count. Skipping the normalization is the classic octave-count scaling bug (02, att. 24).

• Ridged: reshape each octave with n′ = 1 - |2n - 1| before summing. Mountain crests: where the base noise crosses 0.5, ridges appear (02, att. 21).

• Billow: n′ = |2n - 1| for puffy, cumulus-like forms.

• Domain warping: evaluate fBm twice to make an offset vector, then evaluate fBm a third time at the offset point - marble, wood, flow lines. Two extra field evaluations per sample.

#### Original Guide Page 10

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 9 -->

````js
// Field core shapes (full implementations: env-noise.mjs, Chapter 10).
// fbm(p, seed, octaves=5, lacunarity=2, gain=0.5) - normalized to [0,1]
// ridged(p) = per-octave 1 - |2n-1|   ; billow(p) = |2n-1|
// warped(x, y) = fbm(x + wx*fbm(x+5.2, y+1.3), y + wy*fbm(x+1.7, y+9.2))
export function makeFbm(noise2D, { octaves = 5, gain = 0.5, lacunarity = 2,
                                mode = 'fbm' } = {}) {
  return (x, y) => {
    let sum = 0, amp = 1, freq = 1, norm = 0;
    for (let o = 0; o < octaves; o++) {
      let n = noise2D(x * freq, y * freq);
      if (mode === 'ridged') n = 1 - Math.abs(2 * n - 1);
      else if (mode === 'billow') n = Math.abs(2 * n - 1);
      sum += amp * n; norm += amp;
      amp *= gain; freq *= lacunarity;
    }
    return sum / norm;                     // stays in [0,1] for any octaves
  };
}
````

Listing 1. fBm family with normalization (adapted from 02, p. 45 / att. 21; 01, p. 27 / att. 3).

Worked example. Sample the fBm along the line y = 0 with seed 7, octaves 4, gain 0.5: the amplitude weights are 1, 0.5, 0.25, 0.125 and norm = 1.875, so an octave that returns 0.8 at frequency 1 contributes 0.8/1.875 = 0.427 to the final value. Raising octaves to 6 adds weights 0.0625 and 0.03125 but also raises norm to 1.96875, so the first octave’s contribution moves only to 0.406 - this is what the normalization buys: octave changes retune texture, not terrain height.

Voronoi fields (F1 nearest-feature distance, F2 - F1 border distance) come from a jittered lattice: each cell owns one feature point at cell + jitter \* hash, and the 3 × 3 neighborhood is searched (01, p. 28 / att. 4). edge = F2 - F1 drives stone plates and cracked ground; F1 drives speckle masks. Guide 01 notes the GPU-side approximations (mx_cell_noise_float) are visual-only; CPU-baked fields are authoritative for anything two systems share (01, p. 28 / att. 4).

### 2.4 What the sources retire, and what remains open

Guide 02 marks its own chapter 10 opener as superseded on stream management: the canonical RNG, named streams and coordinate hashing live in Guide 01 section 6.2, and the Three.js SimplexNoise addon / ImprovedNoise / npm simplex-noise are alternative CPU implementations, explicitly not numerically equivalent to the field IR (02, p. 45 / att. 21). This guide adopts that ruling: env-rng.mjs and env-noise.mjs are the single source of

truth here, and the three.js SimplexNoise addon (verified present at r187 at

examples/jsm/math/SimplexNoise.js, constructor accepting a seeded random) is documented as an optional alternative when its statistical quality is preferred; do not require pointwise equality between different noise algorithms (01, p. 28 / att. 4).

One limitation is structural and unresolvable locally: the sources reference a companion volume ("Companion B") for the full L-system expansion and packed-map code (01, pp. 43, 44 / att. 12-13). That file is not part of this session’s evidence. The consequence is bounded and handled: Chapter 5 supplies complete, self-contained L-system and turtle implementations written for this guide, and Chapter 12 records the substitution. Similarly, Guide 01’s field-IR GPU parity tests reference chapter 11 and 24 test harnesses that are not included here; the practical rule stands (CPU authoritative, GPU visual-only) even though its fixture cannot be reproduced.

#### Original Guide Page 11

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 10 -->

### 2.5 Errors and acceptance checks

| Symptom | Likely cause | Correction |
| --- | --- | --- |
| Terrain shows axis-aligned ridges/stripes | Value noise on a square lattice | Switch to simplex for motion/terrain (02, att. 24) or add domain warping; keep value noise only where seamlessness matters |
| Height scale drifts when octaves change | fBm not normalized by amp sum | Divide by norm each call (02, att. 24) |
| Two "identical" seeds differ slightly | Trig-based paths or GPU noise mixed into shared fields | Confine trig to to-tolerance uses; CPU-bake authoritative fields (01, att. 4) |
| Scatter differs after code reorder | Sequential stream consumed in visit order | Hash coordinates instead of drawing from a stream (01, att. 4) |
| Marble/streak fields look stretched | Domain warp offsets applied in wrong units | Keep warp offsets in field units; wx, wy are multiplicative on the warp output (02, att. 21) |

Table 4. Foundations: symptoms to causes.

Acceptance checks adapted from the source test families AT-PR1/PR2 (02, att. 24): a mulberry32 stream with seed k must match a recorded 1000-value reference and diverge from another seed within 10 outputs; every field mode must stay in \[0, 1\] over a 64 × 64 sample grid; ridged output must crest where the base noise crosses 0.5. Chapter 11 collects these into one checklist.
