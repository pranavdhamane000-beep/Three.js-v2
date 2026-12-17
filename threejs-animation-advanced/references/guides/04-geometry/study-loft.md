[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Loft sections, resampling and alignment

**Guide 04** · Corrected PDF 80–82 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_04_helpers.mjs` · lines 645–779. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Companion reading**  
[Lofts, revolution, extrusion, NURBS and patches](lofts.md)

**Names in this excerpt**  
`loftSections`

---

````js
/**
 * Generalized loft through cross-sections (Section 5.4).
 * Supports resampling, cyclic start alignment, closedRing/closedPath, and caps.
 */
function resampleContour(pts, targetCount, closedRing) {
  const n = pts.length;
  const segs = closedRing ? n : n - 1;
  const dists = [0];
  for (let i = 0; i < segs; i++) {
    dists.push(dists[i] + pts[i].distanceTo(pts[(i + 1) % n]));
  }
  const total = dists[segs] || 1;
  const out = [];
  for (let j = 0; j < targetCount; j++) {
    const targetD = (closedRing ? j / targetCount : j / (targetCount - 1)) * total;
    let k = 0;
    while (k < segs - 1 && dists[k + 1] < targetD) k++;
    const segLen = dists[k + 1] - dists[k] || 1;
    const f = (targetD - dists[k]) / segLen;
    out.push(pts[k].clone().lerp(pts[(k + 1) % n], f));
  }
  return out;
}

function alignRingShift(prev, curr) {
  const n = curr.length;
  let bestShift = 0, bestErr = Infinity;
  for (let shift = 0; shift < n; shift++) {
    let err = 0;
    for (let j = 0; j < n; j++) {
      err += prev[j].distanceToSquared(curr[(j + shift) % n]);
    }
    if (err < bestErr) { bestErr = err; bestShift = shift; }
  }
  if (bestShift === 0) return curr;
  return curr.map((_, j) => curr[(j + bestShift) % n]);
}

export function loftSections(sections, {
  closedRing = true,
  closedPath = false,
  resample = null,
  alignSections = 'auto',
  capStart = false,
  capEnd = false,
} = {}) {
  if (!sections || sections.length < 2) throw new Error('loftSections: need >= 2 sections');
  if (closedPath && (capStart || capEnd)) {
    throw new Error('loftSections: caps cannot be enabled on a closed longitudinal path');
  }
  const targetN = resample || sections[0].length;
  const rings = sections.map((sec) => resampleContour(sec, targetN, closedRing));
  if (closedRing && alignSections === 'auto') {
    for (let i = 1; i < rings.length; i++) {
      rings[i] = alignRingShift(rings[i - 1], rings[i]);
    }
  }

  const pos = [], uvs = [], idx = [];
  const nS = rings.length;
  const cols = closedRing ? targetN + 1 : targetN;
  for (let i = 0; i < nS; i++) {
    const u = i / (closedPath ? nS : nS - 1);
    for (let j = 0; j < cols; j++) {
      const p = rings[i][j % targetN];
      pos.push(p.x, p.y, p.z);
      uvs.push(u, j / (cols - 1));
    }
  }
  // Determine ring orientation relative to path direction c0 -> c1
  const centroid = (ring) => {
    const c = new THREE.Vector3();
    for (const p of ring) c.add(p);
    return c.divideScalar(ring.length || 1);
  };
  const ringNormal = (ring, c) => {
    const n = new THREE.Vector3();
    for (let j = 0; j < ring.length; j++) {
      const p0 = ring[j].clone().sub(c);
      const p1 = ring[(j + 1) % ring.length].clone().sub(c);
      n.add(new THREE.Vector3().crossVectors(p0, p1));
    }
    return n;
  };
  const c0 = centroid(rings[0]);
  const c1 = centroid(rings[Math.min(1, nS - 1)]);
  const pathDir = c1.clone().sub(c0);
  const ccwAroundPath = closedRing ? ringNormal(rings[0], c0).dot(pathDir) > 0 : false;

  const segS = closedPath ? nS : nS - 1;
  for (let i = 0; i < segS; i++) {
    const nextI = (i + 1) % nS;
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = nextI * cols + j;
      if (ccwAroundPath) idx.push(a, a + 1, b, b, a + 1, b + 1);
      else idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  if (closedRing && (capStart || capEnd)) {
    const addCap = (secIdx, neighborIdx) => {
      const ring = rings[secIdx];
      const c = centroid(ring);
      const cNbr = centroid(rings[neighborIdx]);
      const outward = c.clone().sub(cNbr);
      const reverse = ringNormal(ring, c).dot(outward) < 0;
      const centerIdx = pos.length / 3;
      pos.push(c.x, c.y, c.z);
      uvs.push(0.5, 0.5);
      const base = pos.length / 3;
      for (let j = 0; j < ring.length; j++) {
        pos.push(ring[j].x, ring[j].y, ring[j].z);
        uvs.push(0.5 + 0.5 * Math.cos((j / ring.length) * Math.PI * 2),
                 0.5 + 0.5 * Math.sin((j / ring.length) * Math.PI * 2));
      }
      for (let j = 0; j < ring.length; j++) {
        const a = base + j;
        const b = base + ((j + 1) % ring.length);
        if (reverse) idx.push(centerIdx, b, a);
        else idx.push(centerIdx, a, b);
      }
    };
    if (capStart) addCap(0, Math.min(1, nS - 1));
    if (capEnd) addCap(nS - 1, Math.max(0, nS - 2));
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

````
