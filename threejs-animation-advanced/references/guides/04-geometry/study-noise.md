[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Random streams, Poisson distribution, fBm and Voronoi

**Guide 04** · Corrected PDF 75–78 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_04_helpers.mjs` · lines 306–478. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Companion reading**  
[Seeded randomness, Poisson sampling, noise fields and replay](noise.md)

**Names in this excerpt**  
`mulberry32`, `sfc32`, `hash32`, `wrapStream`, `makeRNG`, `poissonDisc`, `valueNoise2`, `fbm`, `ridged`, `turbulence`, `voronoi`

---

````js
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
    let t = (a + b) >>> 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) >>> 0;
    c = ((c << 21) | (c >>> 11)) >>> 0;
    d = (d + 1) >>> 0;
    t = (t + d) >>> 0;
    c = (c + t) >>> 0;
    return (t >>> 0) / 4294967296;
  };
}

export function hash32(...xs) {
  let h = 0x811c9dc5;
  for (const s of xs) {
    const str = String(s);
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
      h ^= 0x9e3779b9;
      h = Math.imul(h, 0x85ebca6b) >>> 0;
    }
    h ^= h >>> 16;
    h = Math.imul(h, 0x7feb352d) >>> 0;
    h ^= h >>> 15;
  }
  return h >>> 0;
}

export function wrapStream(fn) {
  return {
    next: fn,
    range: (a, b) => a + (b - a) * fn(),
    int: (a, b) => Math.floor(a + (b - a + 1) * fn()),
    pick: (arr, weights = null) => {
      if (!weights) return arr[Math.floor(fn() * arr.length)];
      let total = 0;
      for (const w of weights) total += w;
      let r = fn() * total;
      for (let i = 0; i < arr.length; i++) {
        r -= weights[i];
        if (r <= 0) return arr[i];
      }
      return arr[arr.length - 1];
    },
    gauss: () => {
      const u1 = Math.max(1e-12, fn());
      const u2 = fn();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    },
  };
}

export function makeRNG(rootSeed) {
  return {
    stream: (name) => mulberry32(hash32(rootSeed, name)),
    richStream: (name) => wrapStream(mulberry32(hash32(rootSeed, name))),
    spatial: (...c) => hash32(...c, 'field', rootSeed),
  };
}

export function poissonDisc(rngFn, r, bounds = { minX: 0, maxX: 1, minY: 0, maxY: 1 }, k = 30) {
  const w = bounds.maxX - bounds.minX;
  const h = bounds.maxY - bounds.minY;
  const cell = r / Math.SQRT2;
  const gw = Math.ceil(w / cell);
  const gh = Math.ceil(h / cell);
  const grid = new Int32Array(gw * gh).fill(-1);
  const pts = [];
  const active = [];

  const add = (x, y) => {
    const idx = pts.length;
    pts.push([x, y]);
    active.push(idx);
    const gx = Math.floor((x - bounds.minX) / cell);
    const gy = Math.floor((y - bounds.minY) / cell);
    grid[gy * gw + gx] = idx;
  };

  add(bounds.minX + rngFn() * w, bounds.minY + rngFn() * h);
  while (active.length > 0) {
    const ai = Math.floor(rngFn() * active.length);
    const p = pts[active[ai]];
    let found = false;
    for (let attempt = 0; attempt < k; attempt++) {
      const ang = rngFn() * Math.PI * 2;
      const rad = r * (1 + rngFn());
      const nx = p[0] + Math.cos(ang) * rad;
      const ny = p[1] + Math.sin(ang) * rad;
      if (nx < bounds.minX || nx >= bounds.maxX || ny < bounds.minY || ny >= bounds.maxY) continue;
      const gx = Math.floor((nx - bounds.minX) / cell);
      const gy = Math.floor((ny - bounds.minY) / cell);
      let ok = true;
      for (let oy = -2; oy <= 2 && ok; oy++) {
        for (let ox = -2; ox <= 2 && ok; ox++) {
          const cx = gx + ox, cy = gy + oy;
          if (cx < 0 || cx >= gw || cy < 0 || cy >= gh) continue;
          const ni = grid[cy * gw + cx];
          if (ni !== -1) {
            const dx = nx - pts[ni][0], dy = ny - pts[ni][1];
            if (dx * dx + dy * dy < r * r) ok = false;
          }
        }
      }
      if (ok) { add(nx, ny); found = true; break; }
    }
    if (!found) active.splice(ai, 1);
  }
  return pts;
}

function hash2(ix, iy, seed) {
  let h = Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iy, 0x165667b1) ^ Math.imul(seed, 0x9e3779b9);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export function valueNoise2(x, y, seed = 42) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x, y, seed = 42, octaves = 5, lacunarity = 2, gain = 0.5) {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise2(x * freq, y * freq, seed + i * 1013);
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return sum / norm;
}

export const ridged = (x, y, s = 42, o = 4) => 1 - Math.abs(2 * fbm(x, y, s, o) - 1);
export const turbulence = (x, y, s = 42, o = 4) => Math.abs(fbm(x, y, s, o) * 2 - 1);

export function voronoi(x, y, seed = 42, jitter = 0.9) {
  const cx = Math.floor(x), cy = Math.floor(y);
  let f1 = Infinity, f2 = Infinity;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cxx = cx + i, cyy = cy + j;
      const h = hash2(cxx, cyy, seed);
      const fpx = cxx + jitter * (h - 0.5);
      const fpy = cyy + jitter * (hash2(cxx, cyy, seed + 7) - 0.5);
      const d = Math.hypot(x - fpx, y - fpy);
      if (d < f1) { f2 = f1; f1 = d; }
      else if (d < f2) { f2 = d; }
    }
  }
  return { f1, f2, edge: f2 - f1 };
}

````
