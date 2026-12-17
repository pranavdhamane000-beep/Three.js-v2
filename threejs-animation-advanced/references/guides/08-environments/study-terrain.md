[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Height sampling, terrain generation and erosion

**Guide 08** · Corrected PDF 67–71 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_08_forest_stream.mjs` · lines 174–394. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Companion reading**  
[Landforms, grids, normals, slope and terrain materials](terrain.md) · [Terrain, erosion, hydrology and channel listings](terrain-listing.md) · [Hydraulic and thermal erosion, drainage, moisture and exposure](erosion.md)

**Names in this excerpt**  
`sampleGrid`, `recomputeHeightBounds`, `createTerrain`, `dropletErosion`, `thermalErosion`

---

````js
// ---------------------------------------------------------------------------
// 10.3 env-terrain — Centered Heightfield, Conserved Erosion, Priority-Flood D8
// ---------------------------------------------------------------------------

export function sampleGrid(g, worldX, worldZ) {
  const { heights, N, dx, size } = g;
  const gx = clamp((worldX + size * 0.5) / dx, 0, N - 1 - 1e-6);
  const gz = clamp((worldZ + size * 0.5) / dx, 0, N - 1 - 1e-6);
  const i = Math.min(N - 2, Math.floor(gx));
  const j = Math.min(N - 2, Math.floor(gz));
  const fx = gx - i;
  const fz = gz - j;
  const k = j * N + i;
  return (
    heights[k] * (1 - fx) * (1 - fz) +
    heights[k + 1] * fx * (1 - fz) +
    heights[k + N] * (1 - fx) * fz +
    heights[k + N + 1] * fx * fz
  );
}

export function recomputeHeightBounds(g) {
  let hMin = Infinity;
  let hMax = -Infinity;
  for (let k = 0; k < g.heights.length; k++) {
    const h = g.heights[k];
    if (h < hMin) hMin = h;
    if (h > hMax) hMax = h;
  }
  g.hMin = hMin;
  g.hMax = hMax;
  return g;
}

export function createTerrain(params, streams) {
  const { size = 100, segments = 128, baseAmp = 4.5, ridgeAmp = 3.0, seed = 20260408 } = params;
  const N = segments + 1;
  const dx = size / segments;
  const heights = new Float32Array(N * N);
  const layout = makeRng(streams.stream('layout'));
  const base = makeWarp(makeFbm(seed, { octaves: 5 }), 0.8, 0.8);
  const ridge = makeWarp(makeFbm(seed + 91, { octaves: 4, mode: 'ridged' }), 0.5, 0.5);

  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      // World-centered XZ in [-size/2, +size/2] matching PlaneGeometry
      const x = -size * 0.5 + i * dx;
      const z = -size * 0.5 + j * dx;
      // Scale into noise frequency space (~0.035 m^-1) for readable hills on 100 m plot
      const nx = x * 0.035;
      const nz = z * 0.035;
      heights[j * N + i] =
        baseAmp * (2 * base(nx, nz) - 1) +
        ridgeAmp * (2 * ridge(nx * 0.5, nz * 0.5) - 1) +
        1.5; // slight positive offset so stream sits near +1.6 m
    }
  }

  const grid = { heights, N, dx, size, hMin: 0, hMax: 0, streams };
  dropletErosion(grid, params.erosion ?? {}, layout);
  thermalErosion(grid, params.thermal ?? {});
  recomputeHeightBounds(grid);
  return grid;
}

export function dropletErosion(
  g,
  {
    droplets = 60000,
    inertia = 0.25,
    capacity = 4,
    erosion = 0.12,
    deposition = 0.25,
    evaporate = 0.01,
    radius = 3,
    minSlope = 0.01,
  } = {},
  rng
) {
  const { heights, N, dx, size } = g;
  const half = size * 0.5;

  // Precompute normalized erosion brush (sum of weights == 1)
  const brush = [];
  let weightSum = 0;
  for (let j = -radius; j <= radius; j++) {
    for (let i = -radius; i <= radius; i++) {
      const d = Math.hypot(i, j);
      if (d <= radius) {
        const w = 1 - d / (radius + 1);
        brush.push([i, j, w]);
        weightSum += w;
      }
    }
  }
  for (let b = 0; b < brush.length; b++) brush[b][2] /= weightSum;

  const atGrid = (gx, gz) => {
    const cx = clamp(gx, 0, N - 1 - 1e-6);
    const cz = clamp(gz, 0, N - 1 - 1e-6);
    const i = Math.min(N - 2, Math.floor(cx));
    const j = Math.min(N - 2, Math.floor(cz));
    const fx = cx - i;
    const fz = cz - j;
    const k = j * N + i;
    return (
      heights[k] * (1 - fx) * (1 - fz) +
      heights[k + 1] * fx * (1 - fz) +
      heights[k + N] * (1 - fx) * fz +
      heights[k + N + 1] * fx * fz
    );
  };

  for (let b = 0; b < droplets; b++) {
    // Operate in grid coordinates [0, N - 1]
    let gx = rng.range(0, N - 1);
    let gz = rng.range(0, N - 1);
    let dirX = 0;
    let dirZ = 0;
    let speed = 1;
    let water = 1;
    let sediment = 0;

    for (let life = 0; life < 200 && water > 0.01; life++) {
      const i0 = Math.min(N - 2, Math.floor(gx));
      const j0 = Math.min(N - 2, Math.floor(gz));
      const fx0 = clamp(gx - i0, 0, 1);
      const fz0 = clamp(gz - j0, 0, 1);
      const hOld = atGrid(gx, gz);
      const gradX = (atGrid(gx + 1, gz) - atGrid(gx - 1, gz)) / (2 * dx);
      const gradZ = (atGrid(gx, gz + 1) - atGrid(gx, gz - 1)) / (2 * dx);

      dirX = dirX * inertia - gradX * (1 - inertia);
      dirZ = dirZ * inertia - gradZ * (1 - inertia);
      const len = Math.hypot(dirX, dirZ);
      if (len < 1e-8) break;
      dirX /= len;
      dirZ /= len;

      gx = clamp(gx + dirX, 1, N - 2);
      gz = clamp(gz + dirZ, 1, N - 2);

      const hNew = atGrid(gx, gz);
      const dh = hOld - hNew; // positive when moving downhill
      speed = Math.sqrt(clamp(speed * speed + dh, 0.01, 25.0));
      water *= 1 - evaporate;

      const cap = Math.max(dh, minSlope) * speed * water * capacity;
      const k = j0 * N + i0;

      if (sediment > cap || dh < 0) {
        // Bilinear deposition across the 4 surrounding nodes (prevents single-cell spikes)
        const rawDrop = dh < 0 ? Math.min(sediment, -dh) : (sediment - cap) * deposition;
        const drop = clamp(rawDrop, 0, sediment);
        sediment -= drop;
        heights[k] += drop * (1 - fx0) * (1 - fz0);
        heights[k + 1] += drop * fx0 * (1 - fz0);
        heights[k + N] += drop * (1 - fx0) * fz0;
        heights[k + N + 1] += drop * fx0 * fz0;
      } else {
        // Erode over normalized brush, strictly conserved and step-bounded
        const amount = Math.min((cap - sediment) * erosion, Math.max(0, dh) * 0.5, 0.25 * dx);
        for (const [bi, bj, w] of brush) {
          const ii = i0 + bi;
          const jj = j0 + bj;
          if (ii < 0 || ii >= N || jj < 0 || jj >= N) continue;
          const take = amount * w;
          heights[jj * N + ii] -= take;
          sediment += take;
        }
      }
    }

    if (sediment > 0) {
      const i = clamp(Math.round(gx), 0, N - 1);
      const j = clamp(Math.round(gz), 0, N - 1);
      heights[j * N + i] += sediment;
    }
  }
  void half;
}

export function thermalErosion(g, { iterations = 12, talus = 0.6, rate = 0.5 } = {}) {
  const { heights, N } = g;
  const nx = [-1, 1, 0, 0];
  const nz = [0, 0, -1, 1];
  for (let it = 0; it < iterations; it++) {
    for (let j = 1; j < N - 1; j++) {
      for (let i = 1; i < N - 1; i++) {
        const k = j * N + i;
        const hk = heights[k];
        let maxDiff = 0;
        let totalExcess = 0;
        let nLow = 0;
        for (let n = 0; n < 4; n++) {
          const diff = hk - heights[(j + nz[n]) * N + (i + nx[n])];
          if (diff > talus) {
            totalExcess += diff - talus;
            if (diff > maxDiff) maxDiff = diff;
            nLow++;
          }
        }
        if (!nLow) continue;
        // Conserved talus transfer (works for negative heights too)
        const move = (maxDiff - talus) * 0.5 * rate;
        let moved = 0;
        for (let n = 0; n < 4; n++) {
          const kk = (j + nz[n]) * N + (i + nx[n]);
          const diff = hk - heights[kk];
          if (diff > talus) {
            const share = move * ((diff - talus) / totalExcess);
            heights[kk] += share;
            moved += share;
          }
        }
        heights[k] -= moved;
      }
    }
  }
}

````
