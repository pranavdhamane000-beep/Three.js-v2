[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Parallel transport and closed-loop twist

**Guide 04** · Corrected PDF 74–75 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_04_helpers.mjs` · lines 245–305. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Companion reading**  
[Curve sampling and parallel transport](curves.md) · [Profiles, curvature, degeneracy and sweeps](sweeps.md)

**Names in this excerpt**  
`transportFrames`

---

````js
// ============================================================================
// Chapter 4: Transported Frames (Wang et al. 2008), Seeded RNG & Spatial Fields
// ============================================================================

/**
 * Wang et al. (2008) Double-Reflection Rotation-Minimizing Frames.
 * Fixes Listing 4-1: uses chord vectors v1 = P[i] - P[i-1] (not tangents)
 * and includes parallel-seed fallback + optional closed-loop twist distribution.
 */
export function transportFrames(points, tangents, { up = new THREE.Vector3(0, 1, 0), closed = false } = {}) {
  if (points.length !== tangents.length || points.length === 0) {
    throw new Error('transportFrames: points and tangents must be non-empty and equal length');
  }
  const T0 = tangents[0].clone().normalize();
  let seed = up.clone().projectOnPlane(T0);
  if (seed.lengthSq() < 1e-10) {
    const alt = Math.abs(T0.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    seed = alt.projectOnPlane(T0);
  }
  const N = [seed.normalize()];
  const T = [T0];

  for (let i = 1; i < points.length; i++) {
    const Ti = tangents[i].clone().normalize();
    T.push(Ti);
    const v1 = points[i].clone().sub(points[i - 1]);
    const c1 = v1.lengthSq();
    if (c1 < 1e-12) {
      // Degenerate chord: minimal rotation from T[i-1] to Ti
      const q = new THREE.Quaternion().setFromUnitVectors(T[i - 1], Ti);
      N.push(N[i - 1].clone().applyQuaternion(q).projectOnPlane(Ti).normalize());
      continue;
    }
    const rL = N[i - 1].clone().addScaledVector(v1, (-2 * N[i - 1].dot(v1)) / c1);
    const tL = T[i - 1].clone().addScaledVector(v1, (-2 * T[i - 1].dot(v1)) / c1);
    const v2 = Ti.clone().sub(tL);
    const c2 = v2.lengthSq();
    const Ni = c2 < 1e-12
      ? rL
      : rL.clone().addScaledVector(v2, (-2 * rL.dot(v2)) / c2);
    N.push(Ni.projectOnPlane(Ti).normalize());
  }

  // Closed-loop twist distribution so end normal aligns with start normal
  if (closed && points.length > 2) {
    const nLast = N[N.length - 1];
    const nFirst = N[0];
    const dot = Math.max(-1, Math.min(1, nLast.dot(nFirst)));
    let twist = Math.acos(dot);
    const crossSign = new THREE.Vector3().crossVectors(nLast, nFirst).dot(T[0]);
    if (crossSign < 0) twist = -twist;
    const total = N.length - 1;
    for (let i = 1; i < N.length; i++) {
      N[i].applyAxisAngle(T[i], (twist * i) / total).normalize();
    }
  }

  const B = T.map((Ti, i) => new THREE.Vector3().crossVectors(Ti, N[i]).normalize());
  return { tangents: T, normals: N, binormals: B };
}

````
