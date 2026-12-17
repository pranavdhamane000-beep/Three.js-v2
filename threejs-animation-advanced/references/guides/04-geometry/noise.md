[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Seeded randomness, Poisson sampling, noise fields and replay

**Guide 04** · Corrected PDF 11–13 · Original pages 14–16 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Random streams, Poisson distribution, fBm and Voronoi](study-noise.md)

**Related topics**  
[04 · pear](pear.md) · [05 · noise](../05-materials/noise.md) · [05 · aging](../05-materials/aging.md) · [08 · fields](../08-environments/fields.md) · [08 · terrain](../08-environments/terrain.md) · [08 · erosion](../08-environments/erosion.md) · [08 · water](../08-environments/water.md)

---

### 4.2 Deterministic randomness (A-F)

A - When. Every variation that must survive a re-render: scatter, jitter, dents, per-part color variation, camera shake. B - Interface. Named streams from one root seed:

````js
// mulberry32: tiny, adequate for art randomization. sfc32: long streams.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t = (t ^ (t + Math.imul(t ^ (t >>> 7), t | 61))) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function sfc32(a, b, c, d) {
  return function () {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    let t = (a + b) >>> 0; a = b ^ (b >>> 9);
    b = (c + (c << 3)) >>> 0; c = (c << 21) | (c >>> 11); d = (d + 1) >>> 0;
    t = (t + d) >>> 0; c = (c + t) >>> 0;
    return (t >>> 0) / 4294967296;
  };
}
// FNV-style integer hash -> 32-bit seed (coordinate decisions, stream names)
export function hash32(...xs) {
  let h = 0x811c9dc5;
  for (const s of xs) {
    const str = String(s);
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0;
      h ^= 0x9e3779b9; h = Math.imul(h, 0x85ebca6b) >>> 0;
    }
    h ^= h >>> 16; h = Math.imul(h, 0x7feb352d) >>> 0; h ^= h >>> 15;
  }
````

#### Original Guide Page 15

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 11 -->

````js
  return h >>> 0;
}
// Named independent streams from (rootSeed, streamName)
export function makeRNG(rootSeed) {
  return {
    stream: (name) => mulberry32(hash32(rootSeed, name)),
    spatial: (...c) => hash32(...c, 'field', rootSeed),  // order-independent
  };
}
````

Listing 4-2. Seeded PRNG pair and stream factory (algorithms are public-domain standards from the research sources' Ch. 6.2;

implementations retyped for this guide).

C - Why these two. mulberry32 is tiny and statistically adequate for short art streams; sfc32 has better quality for long streams (particles, generations). Coordinate hashing makes spatial decisions a pure function of position, so re-selection after a topology change stays stable. D - Usage rules: the shot seed creates streams per subsystem (geometry, texture, layout, particles, camera); nested generators spawn child streams from their parent; distribution helpers are rng.range(a, b), rng.int(a, b), pick(arr, weights), gauss(rng) (Box-Muller with two uniforms) and poissonDisc(rng, r, bounds) for blue-noise-ish scattering. E - Errors: value drift between runs means someone called Math.random() or reordered stream consumption; a visible seam after re-selection means a sequential RNG fed a spatial decision. F - Skill rule: if a decision can be expressed as f(position), express it that way.

One honesty note carried over from the sources: Math.sin/cos/tan are not bit-identical across JavaScript engines, so pure-integer-hash noise is bit-identical cross-browser while trigonometry paths are reproducible-to-tolerance. State which level a feature promises.

### 4.3 Noise and spatial fields

CPU fields are authoritative for anything geometry consumes. Value noise from an integer lattice hash, smootherstep interpolation, fBm with per-octave seed offsets, ridged and turbulence variants, and Voronoi F1/F2-F1 from a jittered grid - the listing below is the complete CPU kit:

````js
// Deterministic 2D value noise + fBm (integer hashes; no trig -> bit-identical).
function hash2(ix, iy, seed) {
  let h = Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iy, 0x165667b1) ^ Math.imul(seed, 0x9e3779b9);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
export function valueNoise2(x, y, seed) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);      // smootherstep
  const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = hash2(ix, iy, seed),     b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;  // [0,1]
}
export function fbm(x, y, seed, octaves = 5, lacunarity = 2, gain = 0.5) {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise2(x * freq, y * freq, seed + i * 1013);
    norm += amp; freq *= lacunarity; amp *= gain;
  }
  return sum / norm;
}
export const ridged = (x, y, s, o = 4) => 1 - Math.abs(2 * fbm(x, y, s, o) - 1);
export const turbulence = (x, y, s, o = 4) => Math.abs(fbm(x, y, s, o) * 2 - 1);
// Voronoi F1 and F2-F1 over a jittered 3x3 neighborhood
````

#### Original Guide Page 16

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 12 -->

````js
export function voronoi(x, y, seed, jitter = 0.9) {
  const cx = Math.floor(x), cy = Math.floor(y);
  let f1 = Infinity, f2 = Infinity;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cxx = cx + i, cyy = cy + j;
    const h = hash2(cxx, cyy, seed);
    const fpx = cxx + jitter * (h - 0.5), fpy = cyy + jitter * (hash2(cxx, cyy, seed + 7) - 0.5);
    const d = Math.hypot(x - fpx, y - fpy);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
  }
  return { f1, f2, edge: f2 - f1 };
}
````

Listing 4-3. The CPU field kit (retyped from the source contract; identical algorithm, tested numeric behavior at r160).

fBm is the workhorse of terrain, roughness and displacement; edge = F2 - F1 drives cell borders (stone tiles, plating) while f1 drives speckle masks. A useful capacity rule for dents and warp: 3 octaves at frequency 8 per unit on a 0.2 m object gives a base wavelength of 25 mm and a finest detail of about 3 mm - below that, budget another octave or accept smoothness. GPU noise (TSL MaterialX noise on the node renderer) may be used for decorative-only fields; do not require pointwise equality between different algorithms (Section 4.4).

### 4.4 State, replay and the GPU boundary

Stateful effects (particles with drag, physics, cloth) need a replay strategy because frames may render out of order or be re-rendered. Two compliant designs: closed-form evaluation, where particle state at time t is a function of (birth time, spawn index, seed) - for gravity plus drag, v(t) = v0 x exp(-k t) + (g/k)(1 - exp(-k t)) gives exact random access to any frame with no stepping - or fixed-step simulation with checkpoints every N frames and an explicit seek that restores the nearest earlier checkpoint. Both are deterministic; pick closed-form whenever forces are constant or analytically integrable. The standing CPU/GPU boundary from the sources is worth keeping verbatim: build-time CPU owns geometry generation, UVs, normals and tangents; frame-time CPU owns timeline evaluation and closed-form particles; the GPU owns rendering; nothing in the geometry layer may allocate GPU resources, and nothing in the render layer may regenerate geometry per frame unless it was flagged dynamic at creation (a deforming cloth or a MarchingCubes field updated per frame - budgeted, never incidental).
