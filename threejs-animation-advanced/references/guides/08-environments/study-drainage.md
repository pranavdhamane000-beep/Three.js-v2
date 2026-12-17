[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# D8 routing, moisture fields, channel and mesh

**Guide 08** · Corrected PDF 71–75 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_08_forest_stream.mjs` · lines 395–696. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Companion reading**  
[Landforms, grids, normals, slope and terrain materials](terrain.md) · [Terrain, erosion, hydrology and channel listings](terrain-listing.md) · [Hydraulic and thermal erosion, drainage, moisture and exposure](erosion.md)

**Names in this excerpt**  
`routeD8`, `buildFields`, `carveChannel`, `buildTerrainMesh`

---

````js
// Barnes et al. (2014) Priority-Flood depression filling + D8 accumulation
export function routeD8(g) {
  const { heights, N, dx } = g;
  const total = N * N;
  const filled = Float32Array.from(heights);
  const visited = new Uint8Array(total);
  const acc = new Int32Array(total).fill(1);

  // Simple binary min-heap on [index, elevation]
  const heapIdx = [];
  const heapVal = [];
  const push = (idx, val) => {
    let pos = heapIdx.length;
    heapIdx.push(idx);
    heapVal.push(val);
    while (pos > 0) {
      const parent = (pos - 1) >> 1;
      if (heapVal[parent] <= val) break;
      heapIdx[pos] = heapIdx[parent];
      heapVal[pos] = heapVal[parent];
      pos = parent;
    }
    heapIdx[pos] = idx;
    heapVal[pos] = val;
  };
  const pop = () => {
    const topIdx = heapIdx[0];
    const lastIdx = heapIdx.pop();
    const lastVal = heapVal.pop();
    if (heapIdx.length > 0) {
      let pos = 0;
      const n = heapIdx.length;
      while (true) {
        const l = (pos << 1) + 1;
        const r = l + 1;
        let smallest = pos;
        if (l < n && heapVal[l] < lastVal) smallest = l;
        if (r < n && heapVal[r] < (smallest === pos ? lastVal : heapVal[smallest])) smallest = r;
        if (smallest === pos) break;
        heapIdx[pos] = heapIdx[smallest];
        heapVal[pos] = heapVal[smallest];
        pos = smallest;
      }
      heapIdx[pos] = lastIdx;
      heapVal[pos] = lastVal;
    }
    return topIdx;
  };

  // Seed boundary cells
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      if (i === 0 || j === 0 || i === N - 1 || j === N - 1) {
        const k = j * N + i;
        visited[k] = 1;
        push(k, filled[k]);
      }
    }
  }

  const dirs = [
    [1, 0, dx], [-1, 0, dx], [0, 1, dx], [0, -1, dx],
    [1, 1, dx * Math.SQRT2], [-1, 1, dx * Math.SQRT2],
    [1, -1, dx * Math.SQRT2], [-1, -1, dx * Math.SQRT2],
  ];

  while (heapIdx.length > 0) {
    const k = pop();
    const i = k % N;
    const j = (k / N) | 0;
    const hk = filled[k];
    for (const [di, dj] of dirs) {
      const i2 = i + di;
      const j2 = j + dj;
      if (i2 < 0 || j2 < 0 || i2 >= N || j2 >= N) continue;
      const k2 = j2 * N + i2;
      if (visited[k2]) continue;
      visited[k2] = 1;
      if (filled[k2] <= hk) filled[k2] = hk + 1e-4;
      push(k2, filled[k2]);
    }
  }

  // Sort descending by filled elevation and route to steepest downhill neighbor
  const order = new Int32Array(total);
  for (let k = 0; k < total; k++) order[k] = k;
  order.sort((a, b) => filled[b] - filled[a]);

  for (let p = 0; p < total; p++) {
    const k = order[p];
    const i = k % N;
    const j = (k / N) | 0;
    if (i === 0 || j === 0 || i === N - 1 || j === N - 1) continue;
    let best = -1;
    let bestSlope = 0;
    const hk = filled[k];
    for (const [di, dj, stepLen] of dirs) {
      const k2 = (j + dj) * N + (i + di);
      const sl = (hk - filled[k2]) / stepLen;
      if (sl > bestSlope) {
        bestSlope = sl;
        best = k2;
      }
    }
    if (best >= 0) acc[best] += acc[k];
  }

  return { filled, acc };
}

export function buildFields(
  g,
  route,
  {
    flowThreshold = 400,
    w = [0.5, 0.35, 0.15],
    moistureSeed = 5,
    sunAzimuth = Math.PI * 1.3,
  } = {}
) {
  recomputeHeightBounds(g);
  const { heights, N, dx, hMin, hMax } = g;
  const hSpan = Math.max(1e-4, hMax - hMin);
  const total = N * N;

  const slope = new Float32Array(total);
  const aspect = new Float32Array(total);
  const moist = new Float32Array(total);
  const solar = new Float32Array(total);

  let accMax = 1;
  for (let k = 0; k < total; k++) if (route.acc[k] > accMax) accMax = route.acc[k];
  const l2 = Math.log2(1 + accMax);

  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const k = j * N + i;
      const gx = (heights[j * N + Math.min(N - 1, i + 1)] - heights[j * N + Math.max(0, i - 1)]) / (2 * dx);
      const gz = (heights[Math.min(N - 1, j + 1) * N + i] - heights[Math.max(0, j - 1) * N + i]) / (2 * dx);
      slope[k] = Math.atan(Math.hypot(gx, gz));
      aspect[k] = Math.atan2(-gz, -gx);
      const normAcc = Math.min(1, Math.log2(1 + route.acc[k]) / l2);
      const lowland = clamp(1 - (heights[k] - hMin) / hSpan, 0, 1);
      // Pure integer-hashed wiggle (no Math.sin)
      const wiggle = 0.05 * (hash2(i, j, moistureSeed) * 2 - 1);
      moist[k] = clamp(w[0] * normAcc + w[1] * lowland + w[2] * (0.5 + wiggle), 0, 1);
      solar[k] = 0.5 + 0.5 * Math.cos(aspect[k] - sunAzimuth);
    }
  }

  // 8-neighbor Chamfer distance transform (isotropic vs 4-neighbor Manhattan)
  const distWater = new Float32Array(total).fill(1e9);
  const queue = [];
  for (let k = 0; k < total; k++) {
    if (route.acc[k] >= flowThreshold) {
      distWater[k] = 0;
      queue.push(k);
    }
  }
  const dirs = [
    [1, 0, dx], [-1, 0, dx], [0, 1, dx], [0, -1, dx],
    [1, 1, dx * Math.SQRT2], [-1, 1, dx * Math.SQRT2],
    [1, -1, dx * Math.SQRT2], [-1, -1, dx * Math.SQRT2],
  ];
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q];
    const i = k % N;
    const j = (k / N) | 0;
    for (const [di, dj, stepLen] of dirs) {
      const i2 = i + di;
      const j2 = j + dj;
      if (i2 < 0 || j2 < 0 || i2 >= N || j2 >= N) continue;
      const k2 = j2 * N + i2;
      const nd = distWater[k] + stepLen;
      if (distWater[k2] > nd) {
        distWater[k2] = nd;
        queue.push(k2);
      }
    }
  }

  return {
    slope,
    aspect,
    moisture: moist,
    solar,
    distWater,
    acc: route.acc,
    filledHeights: route.filled,
  };
}

export function carveChannel(g, fields, { depth = 1.1, bankWidth = 6, flowThreshold = 400, sunAzimuth = Math.PI * 1.3 } = {}) {
  const { heights, N, dx } = g;
  const mask = new Uint8Array(N * N);
  for (let k = 0; k < N * N; k++) {
    if (fields.acc[k] >= flowThreshold) mask[k] = 1;
    const bank = smoothstep(0, bankWidth, fields.distWater[k]);
    heights[k] -= depth * (1 - bank);
  }
  // Recompute height bounds and dependent slope/aspect/solar after carving
  recomputeHeightBounds(g);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const k = j * N + i;
      const gx = (heights[j * N + Math.min(N - 1, i + 1)] - heights[j * N + Math.max(0, i - 1)]) / (2 * dx);
      const gz = (heights[Math.min(N - 1, j + 1) * N + i] - heights[Math.max(0, j - 1) * N + i]) / (2 * dx);
      fields.slope[k] = Math.atan(Math.hypot(gx, gz));
      fields.aspect[k] = Math.atan2(-gz, -gx);
      fields.solar[k] = 0.5 + 0.5 * Math.cos(fields.aspect[k] - sunAzimuth);
    }
  }
  return mask;
}

export function buildTerrainMesh(THREE_, g, fields, { amplitudeScale = 1 } = {}) {
  const { heights, N, size } = g;
  const hSpan = Math.max(1e-4, g.hMax - g.hMin);
  const geo = new THREE_.PlaneGeometry(size, size, N - 1, N - 1);
  geo.rotateX(-Math.PI / 2); // XZ plane in [-size/2, +size/2], +Y up
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, heights[i] * amplitudeScale);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();

  const nrm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const ny = nrm.getY(i);
    const h = pos.getY(i);
    const rock = THREE_.MathUtils.clamp((0.72 - ny) * 8, 0, 1);
    let r = 0.28 + rock * 0.27;
    let gg = 0.40 + rock * 0.20;
    let b = 0.24 + rock * 0.22;
    const snow = THREE_.MathUtils.clamp(((h - g.hMin) / hSpan - 0.85) * 6, 0, 1);
    r += snow * (0.9 - r);
    gg += snow * (0.92 - gg);
    b += snow * (0.95 - b);
    colors[i * 3] = r;
    colors[i * 3 + 1] = gg;
    colors[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE_.BufferAttribute(colors, 3));

  const mat = new THREE_.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0,
  });

  // Persistent uniform container for Issue 4 (wetness shader patch)
  const wetUniform = { value: null };
  const wetBounds = { value: new THREE_.Vector4(-size * 0.5, -size * 0.5, size, size) };

  mat.onBeforeCompile = (s) => {
    s.uniforms.wetMap = wetUniform;
    s.uniforms.wetBounds = wetBounds;

    if (!s.vertexShader.includes('#include <begin_vertex>')) {
      throw new Error('missing shader token #include <begin_vertex>');
    }
    if (!s.fragmentShader.includes('#include <color_fragment>')) {
      throw new Error('missing shader token #include <color_fragment>');
    }

    s.vertexShader = 'varying vec2 vWorldXZ;\n' + s.vertexShader;
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vWorldXZ = (modelMatrix * vec4(transformed, 1.0)).xz;`
    );

    s.fragmentShader =
      'varying vec2 vWorldXZ;\nuniform sampler2D wetMap;\nuniform vec4 wetBounds;\n' +
      s.fragmentShader;
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       vec2 wuv = clamp((vWorldXZ - wetBounds.xy) / wetBounds.zw, 0.0, 1.0);
       float w = texture2D(wetMap, wuv).r;
       diffuseColor.rgb *= (1.0 - 0.30 * w);`
    );
  };
  mat.customProgramCacheKey = () => 'terrain-wet-v2';

  const mesh = new THREE_.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;

  return {
    mesh,
    wetUniform,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

````
