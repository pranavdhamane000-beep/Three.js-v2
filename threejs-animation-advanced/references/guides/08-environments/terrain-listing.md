[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Terrain, erosion, hydrology and channel listings

**Guide 08** · Corrected PDF 30–34 · Original pages 39–43 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Height sampling, terrain generation and erosion](study-terrain.md) · [D8 routing, moisture fields, channel and mesh](study-drainage.md)

---

### 10.3 env-terrain.mjs - fields, erosion, hydrology, mesh

The terrain module owns the height array and every derived field. The erosion passes are written conservatively (mass moved = mass received, §3.5) and the hydrology follows §3.6-3.7. The droplet parameter defaults are the typical practitioner ranges of Table 3 (Ch. 3), marked as such there; the virtual-pipes functions are included for the display water’s flow field but the terrain-level erosion here uses droplets, as Chapter 9 declares.

#### Original Guide Page 40

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 39 -->

````js
// env-terrain.mjs - terrain + fields (author-written, unexecuted)
import * as THREE from 'three';
import { makeFbm, makeWarp, smoothstep } from './env-noise.mjs';
import { makeRng } from './env-rng.mjs';
export function createTerrain(THREE_, params, streams) {
  const { size = 100, segments = 128, baseAmp = 4.5, ridgeAmp = 3.0,
          seed } = params;
  const N = segments + 1, dx = size / segments;
  const heights = new Float32Array(N * N);
  const layout = makeRng(streams.stream('layout'));
  const base = makeWarp(makeFbm(seed, { octaves: 5 }), 0.8, 0.8);
  const ridge = makeWarp(makeFbm(seed + 91, { octaves: 4, mode: 'ridged' }), 0.5, 0.5);
  let hMax = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * dx, z = j * dx;
    const h = baseAmp * (2 * base(x, z) - 1)
            + ridgeAmp * (2 * ridge(x * 0.5, z * 0.5) - 1);
    heights[j * N + i] = h;
    hMax = Math.max(hMax, h);
  }
  const grid = { heights, N, dx, size, hMax, streams };
  dropletErosion(grid, params.erosion ?? {}, layout);
  thermalErosion(grid, params.thermal ?? {});
  return grid;
}
// --- hydraulic erosion, droplet model (Ch. 3.5; Beyer 2015 formulation) ---
export function dropletErosion(g, { droplets = 60000, inertia = 0.25,
    capacity = 4, erosion = 0.12, deposition = 0.25, evaporate = 0.01,
    radius = 3, minSlope = 0.01 } = {}, rng) {
  const { heights, N, dx } = g;
  const brush = [], R = radius;
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const d = Math.hypot(i, j);
    if (d <= R) brush.push([i, j, 1 - d / (R + 1)]);
  }
  const at = (x, z) => {                       // bilinear height sample
    const i = Math.max(0, Math.min(N - 2, Math.floor(x / dx)));
    const j = Math.max(0, Math.min(N - 2, Math.floor(z / dx)));
    const fx = x / dx - i, fz = z / dx - j;
    const k = j * N + i;
    return heights[k] * (1 - fx) * (1 - fz) + heights[k + 1] * fx * (1 - fz)
         + heights[k + N] * (1 - fx) * fz + heights[k + N + 1] * fx * fz;
  };
  for (let b = 0; b < droplets; b++) {
    let x = rng.range(0, (N - 1) * dx), z = rng.range(0, (N - 1) * dx);
    let dirX = 0, dirZ = 0, speed = 1, water = 1, sediment = 0;
    for (let life = 0; life < 200 && water > 0.01; life++) {
      const i0 = Math.floor(x / dx), j0 = Math.floor(z / dx);
      const gx = (at(x + dx, z) - at(x - dx, z)) / (2 * dx);
      const gz = (at(x, z + dx) - at(x, z - dx)) / (2 * dx);
      dirX = dirX * inertia - gx;              // gravity response
      dirZ = dirZ * inertia - gz;
      const len = Math.hypot(dirX, dirZ) || 1;
````

#### Original Guide Page 41

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 40 -->

````js
      dirX /= len; dirZ /= len;
      x = Math.max(dx, Math.min((N - 1) * dx - dx, x + dirX * dx));
      z = Math.max(dx, Math.min((N - 1) * dx - dx, z + dirZ * dx));
      const dh = at(i0 * dx, j0 * dx) - at(x, z);
      speed = Math.sqrt(Math.max(speed * speed + dh, 0));
      water *= (1 - evaporate);
      const cap = Math.max(-dh, minSlope) * speed * water * capacity;
      const k = j0 * N + i0;
      if (sediment > cap || dh < 0) {          // deposit
        const drop = Math.min(sediment - cap, 0.05) * deposition;
        sediment -= drop; heights[k] += drop;
      } else {                                  // erode over brush, conserved
        let amount = Math.min((cap - sediment) * erosion, dh * 0.5);
        for (const [bi, bj, w] of brush) {
          const kk = (j0 + bj) * N + (i0 + bi);
          if (i0 + bi < 0 || i0 + bi >= N || j0 + bj < 0 || j0 + bj >= N) continue;
          const take = amount * w;
          heights[kk] -= take; sediment += take;
        }
      }
    }
    if (sediment > 0) {                         // write back leftovers
      const i = Math.max(0, Math.min(N - 1, Math.round(x / dx)));
      const j = Math.max(0, Math.min(N - 1, Math.round(z / dx)));
      heights[j * N + i] += sediment;
    }
  }
}
// --- thermal erosion: talus shuffle (Ch. 3.7; Musgrave 1989) ---
export function thermalErosion(g, { iterations = 12, talus = 0.6,
    rate = 0.5 } = {}) {
  const { heights, N } = g;
  const nx = [-1, 1, 0, 0], nz = [0, 0, -1, 1];
  for (let it = 0; it < iterations; it++) {
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i;
      let lower = 0, nLow = 0;
      for (let n = 0; n < 4; n++) {
        const h2 = heights[(j + nz[n]) * N + (i + nx[n])];
        if (heights[k] - h2 > talus) { lower += heights[k] - h2; nLow++; }
      }
      if (!nLow) continue;
      const move = Math.min((lower / nLow - talus) * 0.5, heights[k]) * rate;
      for (let n = 0; n < 4; n++) {
        const kk = (j + nz[n]) * N + (i + nx[n]);
        if (heights[k] - heights[kk] > talus) heights[kk] += move / nLow;
      }
      heights[k] -= move;
    }
  }
}
````

#### Original Guide Page 42

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 41 -->

````js
// --- hydrology: pit fill + D8 accumulation (Ch. 3.7) ---
export function routeD8(g) {
  const { heights, N } = g;
  const filled = Float32Array.from(heights);
  const acc = new Int32Array(N * N).fill(1);
  const order = [...Array(N * N).keys()].sort((a, b) => filled[a] - filled[b]);
  for (const k of order) {                     // priority-flood style fill
    const i = k % N, j = (k / N) | 0;
    if (i === 0 || j === 0 || i === N - 1 || j === N - 1) continue;
    let spill = Infinity;
    for (let [di, dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]])
      spill = Math.min(spill, filled[(j + dj) * N + (i + di)] + 1e-4);
    if (filled[k] < spill) filled[k] = spill;
  }
  for (const k of [...order].reverse()) {      // accumulate downhill
    const i = k % N, j = (k / N) | 0;
    if (i === 0 || j === 0 || i === N - 1 || j === N - 1) continue;
    let best = -1, bh = filled[k], bi = i, bj = j;
    for (let [di, dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]) {
      const i2 = i + di, j2 = j + dj;
      if (filled[j2 * N + i2] < bh) { bh = filled[j2 * N + i2]; best = j2 * N + i2;
        bi = i2; bj = j2; }
    }
    if (best >= 0) acc[best] += acc[k];
  }
  return { filled, acc };
}
// --- fields: slope/aspect, moisture, distance to water (Ch. 3.8) ---
export function buildFields(g, route, { waterLevel, flowThreshold = 400,
    w = [0.5, 0.35, 0.15], moistureSeed = 5, sunAzimuth = Math.PI * 1.3 } = {}) {
  const { heights, N, dx, hMax } = g;
  const slope = new Float32Array(N * N), aspect = new Float32Array(N * N);
  const moist = new Float32Array(N * N), solar = new Float32Array(N * N);
  const accMax = Math.max(...route.acc);
  const l2 = Math.log2(1 + accMax);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i;
    const gx = (heights[j * N + Math.min(N - 1, i + 1)]
              - heights[j * N + Math.max(0, i - 1)]) / (2 * dx);
    const gz = (heights[Math.min(N - 1, j + 1) * N + i]
              - heights[Math.max(0, j - 1) * N + i]) / (2 * dx);
    slope[k] = Math.atan(Math.hypot(gx, gz));
    aspect[k] = Math.atan2(-gz, -gx);
    const normAcc = Math.min(1, Math.log2(1 + route.acc[k]) / l2);
    const lowland = Math.max(0, 1 - heights[k] / hMax);
    const wiggle = 0.05 * Math.sin(i * 12.9898 + j * 78.233 + moistureSeed);
    moist[k] = Math.min(1, Math.max(0,
      w[0] * normAcc + w[1] * lowland + w[2] * (0.5 + wiggle)));
    solar[k] = 0.5 + 0.5 * Math.cos(aspect[k] - sunAzimuth);
  }
  const distWater = new Float32Array(N * N).fill(1e9);
  const queue = [];
  for (let k = 0; k < N * N; k++)
    if (route.acc[k] >= flowThreshold) { distWater[k] = 0; queue.push(k); }
  for (let q = 0; q < queue.length; q++) {     // BFS distance transform
    const k = queue[q], i = k % N, j = (k / N) | 0;
    for (let [di, dj] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const i2 = i + di, j2 = j + dj;
      if (i2 < 0 || j2 < 0 || i2 >= N || j2 >= N) continue;
      const k2 = j2 * N + i2;
      if (distWater[k2] > distWater[k] + dx) {
        distWater[k2] = distWater[k] + dx; queue.push(k2);
      }
    }
  }
  return { slope, aspect, moisture: moist, solar, distWater, acc: route.acc,
           filledHeights: route.filled };
}
````

Listing 8. env-terrain.mjs - generation and fields (part 1 of 2). (continued over 4 cards)

#### Original Guide Page 43

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 42 -->

````js
// env-terrain.mjs (part 2) - channel carve and the render mesh
export function carveChannel(g, fields, { depth = 1.1, bankWidth = 6,
    flowThreshold = 400 } = {}) {
  const { heights, N } = g;
  const mask = new Uint8Array(N * N);
  for (let k = 0; k < N * N; k++) {
    if (fields.acc[k] >= flowThreshold) mask[k] = 1;
    // Chapter 9 profile: full depth on the stem, tapering to 0 at bankWidth.
    // fields.distWater is 0 inside the mask and grows 1 cell per step out.
    const bank = smoothstep(0, bankWidth, fields.distWater[k]);
    heights[k] -= depth * (1 - bank);
  }
  return mask;
}
export function buildTerrainMesh(THREE_, g, fields, { waterLevel = 1.6,
    wetness = null, amplitudeScale = 1 } = {}) {
  const { heights, N, dx, size } = g;
  const geo = new THREE_.PlaneGeometry(size, size, N - 1, N - 1);
  geo.rotateX(-Math.PI / 2);                   // XZ plane, +Y up
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, heights[i] * amplitudeScale);  // grid order == vertex order
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {        // slope coloring (02, att. 24)
    const ny = nrm.getY(i), h = pos.getY(i);
    const rock = THREE_.MathUtils.clamp((0.72 - ny) * 8, 0, 1);
    const wet = wetness ? wetness[i] : 0;      // weather-supplied W field
    const bank = fields.distWater[i] < 2.5 ? 0.95 : wet;
    let r = 0.30 + rock * 0.25, gg = 0.42 + rock * 0.20, b = 0.28 + rock * 0.22;
    const snow = THREE_.MathUtils.clamp((h / g.hMax - 0.85) * 6, 0, 1);
    r += snow * (0.9 - r); gg += snow * (0.92 - gg); b += snow * (0.95 - b);
    r *= (1 - 0.30 * bank); gg *= (1 - 0.30 * bank); b *= (1 - 0.22 * bank);
    colors[i * 3] = r; colors[i * 3 + 1] = gg; colors[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE_.BufferAttribute(colors, 3));
  const mat = new THREE_.MeshStandardMaterial({ vertexColors: true,
    roughness: 0.94, metalness: 0 });
  const mesh = new THREE_.Mesh(geo, mat);
  mesh.receiveShadow = true; mesh.castShadow = true;
  return { mesh, dispose() { geo.dispose(); mat.dispose(); } };
}
````

Listing 9. env-terrain.mjs - carve and mesh (part 2 of 2).

Implementation note

The carve reads fields.distWater, which is 0 inside the accumulation mask and grows one cell per step outward - so the profile is exactly the depth = 1.1 \* (1 - smoothstep(0, 6, bankDistance)) shape declared in Chapter 9 §9.3, and the same field drives the bank coloring and the shore distance texture in env-water.mjs. One field, three consumers, single ownership.
