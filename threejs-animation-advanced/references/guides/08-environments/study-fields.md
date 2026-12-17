[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Random streams, hashes and fractal fields

**Guide 08** · Corrected PDF 65–67 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_08_forest_stream.mjs` · lines 1–173. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Companion reading**  
[Seeded streams, hashing, noise and fractal fields](fields.md) · [Random stream and noise listings](field-listing.md)

**Names in this excerpt**  
`mulberry32`, `sfc32`, `hash32`, `makeStreams`, `makeRng`, `hash2`, `valueNoise2`, `makeFbm`, `makeWarp`, `voronoiF1`, `smoothstep`

---

## Appendix C — Corrected Reference Source Module:

guide_08_forest_stream.mjs

Verified with node --check  (Node.js v18.20.4). Delivered alongside this guide in src/guide_08_forest_stream.mjs .

````js
/**
 * Guide 08 — Corrected Reference Implementation: Forest Stream After Rainfall
 * Target: three@0.187.0 (WebGLRenderer + GLSL onBeforeCompile strict route)
 * Contract: metres, seconds, radians, right-handed Y-up, centered XZ [-size/2, +size/2]
 *
 * Fixes all 5 audited issues + deep-review mathematical & integration bugs:
 *  1. Attaches all scattered vegetation InstancedMeshes (high + low LOD) to scene,
 *     fixes cylinder joint offset, DoubleSide leaves, species tints, bounds, and disposal.
 *  2. Drives rainIntensity via authored rainTimeline(t) coupled to P.wind.
 *  3. Separates Float32Array wetness state from Uint8Array wetUpload DataTexture buffer
 *     with unpackAlignment = 1, NoColorSpace, flipY = false, and dirty-tracked needsUpdate.
 *  4. Declares vWorldXZ varying + wetBounds uniform in terrain wetness shader patch
 *     with persistent uniform binding and customProgramCacheKey.
 *  5. Implements deterministic fixed-step weather simulation with snapshot checkpoints
 *     so arbitrary forward/backward frame seeking produces bit-identical wetness state.
 *  6. Fixes world-centered coordinates, dropletErosion dh/capacity/brush normalization,
 *     thermalErosion negative-height bug, Barnes Priority-Flood D8 routing, post-carve
 *     field recomputation, water depth sign & waterLevel Y, world-space wind gusts,
 *     and cut-only light-space shadow fitting.
 */

// ---------------------------------------------------------------------------
// 10.1 env-rng — Deterministic Randomness & Named Streams
// ---------------------------------------------------------------------------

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

export function hash32(...xs) {
  let h = 0x811c9dc5;
  for (const x of xs) {
    const s = String(x);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    h ^= 0x9e3779b9;
    h = Math.imul(h, 0x85ebca6b) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  return h >>> 0;
}

export function makeStreams(rootSeed) {
  const stream = (name) => mulberry32(hash32(rootSeed, name));
  const sfc = (name) => {
    const s = (k) => hash32(rootSeed, name, k);
    return sfc32(s('a'), s('b'), s('c'), 0x9e3779b9);
  };
  const spawn = (parent) => mulberry32(Math.floor(parent() * 0xffffffff));
  return { stream, sfc, spawn, hash32 };
}

export function makeRng(rand) {
  const range = (a, b) => a + (b - a) * rand();
  const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const pick = (arr, weights) => {
    let r = rand() * weights.reduce((s, w) => s + w, 0);
    for (let i = 0; i < arr.length; i++) {
      r -= weights[i];
      if (r <= 0) return arr[i];
    }
    return arr[arr.length - 1];
  };
  const gauss = () => {
    const u = Math.max(rand(), 1e-12);
    const v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  return { rand, range, int, pick, gauss };
}

// ---------------------------------------------------------------------------
// 10.2 env-noise — Bit-Deterministic Integer-Hashed Value Noise & fBm
// ---------------------------------------------------------------------------

export function hash2(ix, iy, seed) {
  let h = Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iy, 0x165667b1) ^ Math.imul(seed, 0x9e3779b9);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export function valueNoise2(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function makeFbm(seed, { octaves = 5, gain = 0.5, lacunarity = 2, mode = 'fbm' } = {}) {
  return (x, y) => {
    let sum = 0;
    let amp = 1;
    let freq = 1;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
      let n = valueNoise2(x * freq, y * freq, seed + o * 1013);
      if (mode === 'ridged') n = 1 - Math.abs(2 * n - 1);
      else if (mode === 'billow') n = Math.abs(2 * n - 1);
      sum += amp * n;
      norm += amp;
      amp *= gain;
      freq *= lacunarity;
    }
    return sum / norm;
  };
}

export function makeWarp(fbm, wx = 0.8, wy = 0.8) {
  return (x, y) => fbm(x + wx * fbm(x + 5.2, y + 1.3), y + wy * fbm(x + 1.7, y + 9.2));
}

export function voronoiF1(x, y, seed, jitter = 0.9) {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  const best = [1e9, 1e9];
  for (let j = cy - 1; j <= cy + 1; j++) {
    for (let i = cx - 1; i <= cx + 1; i++) {
      const fpx = i + jitter * hash2(i, j, seed);
      const fpy = j + jitter * hash2(i, j, seed + 7);
      const d = Math.hypot(x - fpx, y - fpy);
      if (d < best[0]) {
        best[1] = best[0];
        best[0] = d;
      } else if (d < best[1]) {
        best[1] = d;
      }
    }
  }
  return { f1: best[0], edge: best[1] - best[0] };
}

export function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}

````
