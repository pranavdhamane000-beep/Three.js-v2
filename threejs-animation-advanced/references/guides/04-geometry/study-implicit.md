[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Clamped knots, SDF blending and Surface Nets

**Guide 04** · Corrected PDF 82–84 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_04_helpers.mjs` · lines 780–925. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Companion reading**  
[Lofts, revolution, extrusion, NURBS and patches](lofts.md) · [Polygons, heightfields, SDFs, Surface Nets and composites](implicit-surfaces.md)

**Names in this excerpt**  
`clampedKnots`, `sminPoly`, `sminExp`, `surfaceNets`

---

````js
/**
 * Clamped NURBS knot vector (fixes Listing 5-2 loop bound `i < L` -> `i < U`).
 */
export function clampedKnots(n, p, normalize = false) {
  if (n <= p) throw new Error(`clampedKnots: control point count (${n}) must exceed degree (${p})`);
  const L = [];
  const U = n + p + 1;
  const maxVal = U - 2 * p - 1; // equals n - p
  for (let i = 0; i < U; i++) {
    const val = i <= p ? 0 : (i >= U - 1 - p ? maxVal : i - p);
    L.push(normalize ? val / maxVal : val);
  }
  return L;
}

export function sminPoly(a, b, k) {
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / k));
  return b * (1 - h) + a * h - k * h * (1 - h);
}

export function sminExp(a, b, k) {
  return -k * Math.log2(Math.exp2(-a / k) + Math.exp2(-b / k));
}

// 12 cube edges (corner indices in 0..7 where bit 0=x, bit 1=y, bit 2=z)
const SN_EDGES = [
  [0, 1], [2, 3], [4, 5], [6, 7], // X edges
  [0, 2], [1, 3], [4, 6], [5, 7], // Y edges
  [0, 4], [1, 5], [2, 6], [3, 7], // Z edges
];

/**
 * Complete Surface Nets isosurface extractor (completes Listing 5-3).
 * sample(wx, wy, wz) -> signed distance in world coordinates inside bounds.
 */
export function surfaceNets(sample, bounds = { min: [-1, -1, -1], max: [1, 1, 1] }, resolution = [32, 32, 32], iso = 0) {
  const [nx, ny, nz] = Array.isArray(resolution) ? resolution : [resolution, resolution, resolution];
  const [minX, minY, minZ] = bounds.min;
  const [maxX, maxY, maxZ] = bounds.max;
  const sx = (maxX - minX) / (nx - 1);
  const sy = (maxY - minY) / (ny - 1);
  const sz = (maxZ - minZ) / (nz - 1);

  const grid = new Float32Array(nx * ny * nz);
  for (let z = 0; z < nz; z++) {
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        grid[nx * (y + ny * z) + x] = sample(minX + x * sx, minY + y * sy, minZ + z * sz);
      }
    }
  }

  const vertMap = new Int32Array(nx * ny * nz).fill(-1);
  const positions = [];
  const cube = new Float32Array(8);

  for (let z = 0; z < nz - 1; z++) {
    for (let y = 0; y < ny - 1; y++) {
      for (let x = 0; x < nx - 1; x++) {
        let mask = 0;
        for (let i = 0; i < 8; i++) {
          const gx = x + (i & 1), gy = y + ((i >> 1) & 1), gz = z + ((i >> 2) & 1);
          cube[i] = grid[nx * (gy + ny * gz) + gx];
          if (cube[i] < iso) mask |= (1 << i);
        }
        if (mask === 0 || mask === 255) continue;

        let vx = 0, vy = 0, vz = 0, count = 0;
        for (let e = 0; e < 12; e++) {
          const [c0, c1] = SN_EDGES[e];
          if (((mask >> c0) & 1) === ((mask >> c1) & 1)) continue;
          const d0 = cube[c0] - iso, d1 = cube[c1] - iso;
          const t = Math.abs(d0 - d1) > 1e-12 ? d0 / (d0 - d1) : 0.5;
          const x0 = c0 & 1, y0 = (c0 >> 1) & 1, z0 = (c0 >> 2) & 1;
          const x1 = c1 & 1, y1 = (c1 >> 1) & 1, z1 = (c1 >> 2) & 1;
          vx += x0 + t * (x1 - x0);
          vy += y0 + t * (y1 - y0);
          vz += z0 + t * (z1 - z0);
          count++;
        }
        if (count > 0) {
          vertMap[nx * (y + ny * z) + x] = positions.length / 3;
          positions.push(
            minX + (x + vx / count) * sx,
            minY + (y + vy / count) * sy,
            minZ + (z + vz / count) * sz
          );
        }
      }
    }
  }

  const indices = [];
  const getV = (x, y, z) => vertMap[nx * (y + ny * z) + x];
  const emitQuad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) indices.push(a, d, c, a, c, b);
    else indices.push(a, b, c, a, c, d);
  };

  for (let z = 1; z < nz - 1; z++) {
    for (let y = 1; y < ny - 1; y++) {
      for (let x = 1; x < nx - 1; x++) {
        const v0 = grid[nx * (y + ny * z) + x] < iso;
        // X-axis edge crossing
        const vx = grid[nx * (y + ny * z) + (x + 1)] < iso;
        if (v0 !== vx) {
          emitQuad(getV(x, y - 1, z - 1), getV(x, y, z - 1), getV(x, y, z), getV(x, y - 1, z), vx);
        }
        // Y-axis edge crossing
        const vy = grid[nx * (y + 1 + ny * z) + x] < iso;
        if (v0 !== vy) {
          emitQuad(getV(x - 1, y, z - 1), getV(x - 1, y, z), getV(x, y, z), getV(x, y, z - 1), vy);
        }
        // Z-axis edge crossing
        const vz = grid[nx * (y + ny * (z + 1)) + x] < iso;
        if (v0 !== vz) {
          emitQuad(getV(x - 1, y - 1, z), getV(x, y - 1, z), getV(x, y, z), getV(x - 1, y, z), vz);
        }
      }
    }
  }

  // Analytical SDF gradient normals
  const eps = 0.5 * Math.min(sx, sy, sz);
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    const px = positions[i], py = positions[i + 1], pz = positions[i + 2];
    const gx = sample(px + eps, py, pz) - sample(px - eps, py, pz);
    const gy = sample(px, py + eps, pz) - sample(px, py - eps, pz);
    const gz = sample(px, py, pz + eps) - sample(px, py, pz - eps);
    const len = Math.hypot(gx, gy, gz) || 1;
    normals[i] = gx / len;
    normals[i + 1] = gy / len;
    normals[i + 2] = gz / len;
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  g.setIndex(indices);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

````
