[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Random stream and noise listings

**Guide 08** · Corrected PDF 28–30 · Original pages 37–39 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Random streams, hashes and fractal fields](study-fields.md)

---

#### Original Guide Page 37

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 36 -->

## 10  Reference Implementation (Complete Listings)

This chapter is the runnable spine of the guide: ten ES modules that build the Chapter 9 scene from a parameter block, plus the dry hillside transfer example. The code is author-written for this guide and unexecuted; it adapts, with attribution, the tested r160 recipes of Guide 03 (water, wind) and Guide 02 (fBm, Bridson scatter, L-system), and states each adaptation where it occurs. Everything imports from three.js core and official addons only; the pinned target is three@0.187.0 (r187, released December 2025 per GitHub Releases) with WebGLRenderer.

How to run

Renderer and runtime requirements. Node 20+ or a modern browser; three@0.187.0; WebGL2. The listings use GLSL via onBeforeCompile on the strict route; no WebGPU/TSL is required. For offline capture, render frames with renderFrame(frameIndex) into an ffmpeg pipe (Guide 03’s streamPNG pattern, 03, att. 44, is the historical reference). The full parameter set lives in PARAMS inside main.mjs; every module is a pure function of (params, streams).

| File | Owns | Exports (used by) |
| --- | --- | --- |
| env-rng.mjs | Seeded streams, hashing, distributions | mulberry32, sfc32, hash32, makeStreams, rng helpers |
| env-noise.mjs | Value noise, fBm family, warp, Voronoi, smoothstep | hash2, valueNoise2, makeFbm, makeWarp, voronoiF1, smoothstep |
| env-terrain.mjs | Height grid, erosion, hydrology, fields, mesh | createTerrain (+ dropletErosion, thermalErosion, routeD8, buildFields) |
| env-water.mjs | Stream surface, foam mask, flow advection | makeStreamWater (+ shoreTexture, waveSurface) |
| env-plants.mjs | L-system/tree geometry, scatter, instances | lSystem, interpretTurtle, buildTreeArchetype, poissonDisk2D, scatterVegetation |
| env-wind.mjs | Shader wind + shadow parity + gusts | installWind |
| env-weather.mjs | Rain emitter, wetness state, wetness map | createWeather |
| env-sky.mjs | Sun, sky dome, IBL, fog, shadow fit | createSkyAndLights |
| main.mjs | Shot spec, camera legs, frame loop, teardown | buildScene, renderFrame |
| hillside.mjs | Dry-climate variant (transfer example) | script entry |

Table 18. File map. Ownership column = the single owner of those channels (contract, Ch. 1).

### 10.1 env-rng.mjs - streams and hashing

Adapted from Guide 01 section 6.2 (01, pp. 27-28 / att. 3-4): the two PRNGs are the documented public-domain family members, hash32 is the FNV-style mixer, and the stream rules (named children, coordinate hashing, distribution helpers) are implemented exactly as the contract requires.

#### Original Guide Page 38

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 37 -->

````js
// env-rng.mjs - deterministic randomness (adapted from 01, pp. 27-28 / att. 3-4)
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function sfc32(a, b, c, d) {
  return function () {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    let t = (a + b) >>> 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) >>> 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) >>> 0;
    t = (t + d) >>> 0;
    c = (c + t) >>> 0;
    return (t >>> 0) / 4294967296;
  };
}
export function hash32(...xs) {              // order-free coordinate hashing
  let h = 0x811c9dc5;
  for (const x of xs) {
    const s = String(x);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    h ^= 0x9e3779b9; h = Math.imul(h, 0x85ebca6b) >>> 0;
  }
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  return h >>> 0;
}
export function makeStreams(rootSeed) {      // contract: named child streams
  const stream = (name) => mulberry32(hash32(rootSeed, name));
  const sfc = (name) => {
    const s = (k) => hash32(rootSeed, name, k);
    return sfc32(s('a'), s('b'), s('c'), 0x9e3779b9);
  };
  const spawn = (parent) => mulberry32(Math.floor(parent() * 0xffffffff));
  return { stream, sfc, spawn, hash32 };
}
export function makeRng(rand) {              // distribution helpers
  const range = (a, b) => a + (b - a) * rand();
  const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const pick = (arr, weights) => {
    let r = rand() * weights.reduce((s, w) => s + w, 0);
    for (let i = 0; i < arr.length; i++) { r -= weights[i]; if (r <= 0) return arr[i]; }
    return arr[arr.length - 1];
  };
  const gauss = () => {                      // Box-Muller, two uniforms
    const u = Math.max(rand(), 1e-12), v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  return { rand, range, int, pick, gauss };
}
````

Listing 6. env-rng.mjs - complete. (continued over 2 cards)

#### Original Guide Page 39

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 38 -->

### 10.2 env-noise.mjs - the field core

Value noise with integer hashing only (bit-deterministic cross-engine, §2.2); the fBm family is Guide 02’s preserved algorithm with the per-octave seed offset of Guide 01.

````js
// env-noise.mjs - fields (adapted from 01, att. 3-4; 02, p. 45 / att. 21)
export function hash2(ix, iy, seed) {        // integer lattice -> [0,1)
  let h = Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iy, 0x165667b1)
        ^ Math.imul(seed, 0x9e3779b9);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
export function valueNoise2(x, y, seed) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function makeFbm(seed, { octaves = 5, gain = 0.5, lacunarity = 2,
                                mode = 'fbm' } = {}) {
  return (x, y) => {
    let sum = 0, amp = 1, freq = 1, norm = 0;
    for (let o = 0; o < octaves; o++) {
      let n = valueNoise2(x * freq, y * freq, seed + o * 1013);
      if (mode === 'ridged') n = 1 - Math.abs(2 * n - 1);
      else if (mode === 'billow') n = Math.abs(2 * n - 1);
      sum += amp * n; norm += amp;
      amp *= gain; freq *= lacunarity;
    }
    return sum / norm;                       // [0,1] for any octave count
  };
}
export function makeWarp(fbm, wx = 0.8, wy = 0.8) {
  return (x, y) => fbm(x + wx * fbm(x + 5.2, y + 1.3),
                       y + wy * fbm(x + 1.7, y + 9.2));
}
export function voronoiF1(x, y, seed, jitter = 0.9) {   // speckle/fracture
  const cx = Math.floor(x), cy = Math.floor(y), best = [1e9, 1e9];
  for (let j = cy - 1; j <= cy + 1; j++)
    for (let i = cx - 1; i <= cx + 1; i++) {
      const fp = { x: i + jitter * hash2(i, j, seed),
                   y: j + jitter * hash2(i, j, seed + 7) };
      const d = Math.hypot(x - fp.x, y - fp.y);
      if (d < best[0]) { best[1] = best[0]; best[0] = d; }
      else if (d < best[1]) best[1] = d;
    }
  return { f1: best[0], edge: best[1] - best[0] };
}
export function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
````

Listing 7. env-noise.mjs - complete.
