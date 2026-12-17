[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Tube radius and profile sweep

**Guide 04** · Corrected PDF 78–80 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_04_helpers.mjs` · lines 479–644. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Companion reading**  
[Curve sampling and parallel transport](curves.md) · [Profiles, curvature, degeneracy and sweeps](sweeps.md)

**Names in this excerpt**  
`scaledTube`, `sweepProfile`

---

````js
// ============================================================================
// Chapter 5: Constructors (Sweep, Loft, NURBS Knots, SDF & Surface Nets)
// ============================================================================

export function scaledTube(path, {
  segments = 64,
  radial = 16,
  closed = false,
  frames = 'parallel',
  radiusAt = () => 1,
} = {}) {
  const ringCount = segments + (closed ? 0 : 1);
  const pts = [];
  const tangents = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    pts.push(path.getPointAt(u, new THREE.Vector3()));
    tangents.push(path.getTangentAt(u, new THREE.Vector3()).normalize());
  }
  const frameSet = frames === 'frenet'
    ? path.computeFrenetFrames(segments, closed)
    : transportFrames(pts, tangents, { closed });

  const pos = [], uvA = [], idx = [];
  for (let i = 0; i < ringCount; i++) {
    const u = i / segments;
    const p = pts[i];
    const r = radiusAt(u);
    if (r <= 0) throw new Error(`scaledTube: non-positive radius ${r} at u=${u}`);
    const N = frameSet.normals[i];
    const B = frameSet.binormals[i];
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const cx = Math.cos(a) * r, cy = Math.sin(a) * r;
      pos.push(
        p.x + N.x * cx + B.x * cy,
        p.y + N.y * cx + B.y * cy,
        p.z + N.z * cx + B.z * cy
      );
      uvA.push(u, j / radial);
    }
  }
  for (let i = 0; i < segments; i++) {
    const nextRow = closed && i === segments - 1 ? 0 : i + 1;
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = nextRow * (radial + 1) + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvA, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Generalized 2D-profile sweep along a 3D Curve (Section 5.3).
 */
export function sweepProfile(path, profile, {
  segments = 64,
  frames = 'parallel',
  closed = false,
  caps = 'flat',
  scaleAlong = () => 1,
  twistAlong = () => 0,
} = {}) {
  if (!profile || profile.length < 3) throw new Error('sweepProfile: profile needs >= 3 points');
  const pts = [];
  const tangents = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    pts.push(path.getPointAt(u, new THREE.Vector3()));
    tangents.push(path.getTangentAt(u, new THREE.Vector3()).normalize());
  }
  const frameSet = frames === 'frenet'
    ? path.computeFrenetFrames(segments, closed)
    : transportFrames(pts, tangents, { closed });

  // Compute cumulative perimeter for V coordinate
  const nP = profile.length;
  const perim = [0];
  for (let j = 0; j < nP; j++) {
    const a = profile[j];
    const b = profile[(j + 1) % nP];
    perim.push(perim[j] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const totalPerim = perim[nP] || 1;

  const pos = [], uvs = [], idx = [];
  const ringCount = closed ? segments : segments + 1;
  for (let i = 0; i < ringCount; i++) {
    const u = i / segments;
    const p = pts[i];
    const s = scaleAlong(u);
    if (s <= 0) throw new Error(`sweepProfile: non-positive scale ${s} at u=${u}`);
    const ang = twistAlong(u);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const N = frameSet.normals[i];
    const B = frameSet.binormals[i];
    for (let j = 0; j <= nP; j++) {
      const pt = profile[j % nP];
      const lx = s * (pt.x * ca - pt.y * sa);
      const ly = s * (pt.x * sa + pt.y * ca);
      pos.push(
        p.x + N.x * lx + B.x * ly,
        p.y + N.y * lx + B.y * ly,
        p.z + N.z * lx + B.z * ly
      );
      uvs.push(u, perim[j] / totalPerim);
    }
  }

  for (let i = 0; i < segments; i++) {
    const nextRow = closed && i === segments - 1 ? 0 : i + 1;
    for (let j = 0; j < nP; j++) {
      const a = i * (nP + 1) + j;
      const b = nextRow * (nP + 1) + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }

  // Flat caps via fan/Earcut when open path
  if (!closed && caps === 'flat') {
    const capEnds = [0, segments];
    for (const endIdx of capEnds) {
      const isStart = endIdx === 0;
      const p = pts[endIdx];
      const s = scaleAlong(isStart ? 0 : 1);
      const ang = twistAlong(isStart ? 0 : 1);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const N = frameSet.normals[endIdx];
      const B = frameSet.binormals[endIdx];
      const baseV = pos.length / 3;
      const tris = THREE.ShapeUtils.triangulateShape(
        profile.map((q) => new THREE.Vector2(q.x, q.y)),
        []
      );
      for (let j = 0; j < nP; j++) {
        const pt = profile[j];
        const lx = s * (pt.x * ca - pt.y * sa);
        const ly = s * (pt.x * sa + pt.y * ca);
        pos.push(
          p.x + N.x * lx + B.x * ly,
          p.y + N.y * lx + B.y * ly,
          p.z + N.z * lx + B.z * ly
        );
        uvs.push(pt.x * 0.5 + 0.5, pt.y * 0.5 + 0.5);
      }
      for (const [t0, t1, t2] of tris) {
        if (isStart) idx.push(baseV + t0, baseV + t2, baseV + t1);
        else idx.push(baseV + t0, baseV + t1, baseV + t2);
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

````
