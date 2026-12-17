[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Seeded seamless noise and fractal fields

**Guide 05** · Corrected PDF 7–9 · Original pages 10–11 · [Page map](../coverage.md)

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Color, luminance, photometry, Fresnel and noise](study-optics.md)

**Related topics**  
[04 · pear](../04-geometry/pear.md) · [04 · noise](../04-geometry/noise.md) · [05 · aging](aging.md)

---

### G05-01.4 Seeded repeatable noise

All procedural channels in this guide derive from seeded, repeatable noise. The core is a lattice hash: two integer coordinates and a seed stream are mixed with 32-bit multiplies and xor shifts into a uniform \[0, 1) value; value noise bilinearly interpolates four lattice hashes with the smoothing curve t2(3 - 2t); fractal Brownian motion (fBm)

sums octaves with gain 0.5 and lacunarity 2. The constants 374761393, 668265263, 1013904223 and 1274126177 come from the framework's verified core (01/core.mjs, attachment pp. 56-58); the same hash appears in Guide 02 §6.3 (orig. p. 29 / attachment p. 23). These functions are pure: same inputs, same output, no hidden state, which is what makes baked maps and CPU/GPU comparisons possible at all.

Tiling surfaces repeat their textures, and any non-periodic noise shows seams at the repeat boundary. The fix is periodic value noise: the lattice hash wraps its indices modulo a period, so the field is exactly periodic with that period. For fBm, each octave doubles both the frequency and the period together, keeping every octave and the sum seamless (Guide 02 §6.3, orig. p. 29 / attachment p. 23). Domain warping - feeding a first noise output back as an offset to a second - produces marble- and wood-like flow at no extra machinery; it is the workhorse of the recipes in G05-04. The acceptance test is quantitative: sample the field at x and x + period over a grid and assert the maximum difference is below 10-6 (AT-T3, Guide 02 §6.8, orig. p. 33 / attachment p. 27).

Listing 1-3 realism-noise.mjs - seeded hash, value noise, seamless fBm, domain warp (adapted from 01/core.mjs, attachment

pp. 56-58 and Guide 02 §6.3, orig. p. 29 / attachment p. 23; author-written reference code)

````js
// Deterministic scalar noise. Integer lattice, 32-bit hash, no hidden state.
export function hash2(xi, yi, seed) {
  let h = (Math.imul(xi, 374761393) + Math.imul(yi, 668265263)
         + Math.imul(seed, 1013904223)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const smooth = (t) => t * t * (3 - 2 * t);
export function valueNoise2(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = smooth(x - xi), v = smooth(y - yi);
  const a = hash2(xi, yi, seed),     b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// Periodic value noise: lattice wraps at `period`, so the field is exactly
// periodic with that period - seamless tiles by construction.
export function periodicNoise2(x, y, seed, period) {
  const wrap = (i) => ((i % period) + period) % period;
  const h = (a, b) => hash2(wrap(a), wrap(b), seed);
````

#### Original Guide Page 11

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 8 -->

````js
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = smooth(x - xi), v = smooth(y - yi);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// Seamless fBm: octave o runs at frequency 2^o with period period * 2^o.
export function seamlessFbm(x, y, seed = 0, period = 8, octaves = 5, gain = 0.5) {
  let sum = 0, norm = 0;
  for (let o = 0; o < octaves; o++) {
    const f = 2 ** o, a = gain ** o;
    sum += a * periodicNoise2(x * f, y * f, seed + o * 101, period * f);
    norm += a;
  }
  return sum / norm;                       // [0, 1]
}
// Domain warp: q = fbm(p); field = fbm(p + k * q). Keeps tileability when the
// inner and outer fbm share the base period.
export function warpedFbm(x, y, seed, period, octaves, k = 0.35) {
  const q = seamlessFbm(x, y, seed + 7, period, 3);
  return seamlessFbm(x + k * q, y + k * q, seed, period, octaves);
}
// Named stream policy (shared contract): one integer seed per cause, e.g.
// CHIP = 11, OXIDE = 23, STREAK = 37, GRAIN = 41. Never reuse a stream for two
// unrelated masks; that correlates them invisibly.
export const STREAM = { chip: 11, oxide: 23, streak: 37, grain: 41 };
````
