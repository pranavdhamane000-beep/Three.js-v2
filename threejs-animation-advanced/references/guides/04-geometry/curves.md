[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Curve sampling and parallel transport

**Guide 04** · Corrected PDF 9–11 · Original pages 13–14 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Parallel transport and closed-loop twist](study-frames.md) · [Tube radius and profile sweep](study-sweep.md)

**Related topics**  
[04 · sweeps](sweeps.md) · [04 · lofts](lofts.md) · [04 · normals](normals.md) · [04 · UV mapping](uv-mapping.md) · [05 · coordinates](../05-materials/coordinates.md)

---

## 4  The Mathematical Kit: Curves, Frames, Seeds and Fields

Four small toolboxes power every constructor in Chapter 5 and every deformer in Chapter 7: curve evaluation, transported frames, deterministic randomness and spatial fields. They are pure TypeScript-style modules with zero rendering imports - testable in isolation and identical on every machine - and this chapter defines each one completely so the rest of the guide can call them by name.

### 4.1 Curves: reuse three.js, add only frames

three.js already provides the curve zoo: LineCurve3, QuadraticBezierCurve3, CubicBezierCurve3, CatmullRomCurve3 (with centripetal parameterization, which suppresses cusps on unevenly spaced control points), ArcCurve, EllipseCurve, SplineCurve (2D) and CurvePath; the NURBSCurve addon implements The NURBS Book algorithms A4.1-A4.3 \[7\]. The base class exposes getPoint(t), getPointAt(u) (arc-length parameterized via getLengths + getUtoTmapping), getTangent, getTangentAt and computeFrenetFrames. Wrap rather than subclass: a thin adapter normalizes any curve into the interface below, and the frame policy is selectable because Frenet frames flip at inflection points, which ruins sweeps.

| Policy | Definition | Use / caution |
| --- | --- | --- |
| frenet | three.js computeFrenetFrames: N, B from curve derivatives | Default for smooth planar-ish paths; flips at inflections - reject or split there |
| parallel | Rotation-minimizing frames by parallel transport (double reflection, Wang et al. 2008) | Recommended default for sweeps: O(n), no trigonometric solves, no flips; seed N(0) from an arbitrary non-parallel axis |
| up | Fixed world up vector; project tangent; vertical-tangent fallback | Roads, rails, anything that must not roll with the path |
| manual | Per-control-point frames interpolated spherically | Artistic control; you own the plausibility |

Table 4-1. Frame policies for sweeps and lofts (from the source contract, verified behavior)

#### Original Guide Page 14

> **VERIFIED CORRECTION — PAGE 14, LISTING 4-1 (TRANSPORTFRAMES) — SUPERSEDED BY GUIDE_04_HELPERS.MJS**

> The original transportFrames  listing used tangents instead of chord vectors ( P\[i\] - P\[i-1\] ), collapsed its second reflection plane to -T_i , and lacked an orthogonal seed fallback and closed-loop twist distribution. Use transportFrames(points, { closed, up })  from src/guide_04_helpers.mjs .

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 10 -->

The double-reflection parallel-transport step is small enough to inline; this is the structure from Wang, Juttler, Zheng and Liu (ACM TOG 2008, the cited paper's Section 3), with the guards the source listing adds:

````js
// Parallel transport of normals along sampled tangents (double reflection).
// Reference example, structure per Wang et al. 2008; guards per source listing.
function transportFrames(tangents, up = new THREE.Vector3(0, 1, 0)) {
  const N = [up.clone().projectOnPlane(tangents[0]).normalize()];
  for (let i = 1; i < tangents.length; i++) {
    const v1 = tangents[i].clone().sub(tangents[i - 1]);       // bisector plane (v1, v2)
    const c = v1.clone().add(tangents[i - 1]);
    if (c.lengthSq() < 1e-12) { N.push(N[i - 1].clone()); continue; } // collinear guard
    let Ni = N[i - 1].clone()
      .sub(c.clone().multiplyScalar(2 * N[i - 1].dot(c) / c.lengthSq())); // reflect 1
    const v2 = tangents[i].clone().multiplyScalar(-1);
    Ni.sub(v2.clone().multiplyScalar(2 * Ni.dot(v2) / v2.lengthSq()));   // reflect 2
    N.push(Ni.projectOnPlane(tangents[i]).normalize());
  }
  return N; // B_i = cross(T_i, N_i)
}
````

Listing 4-1. Double-reflection parallel transport (reference example; production adds the closed-loop twist correction of Section 5.3).

Edge cases that matter: tangent length near zero (guard lengthSq &lt; 1e-12 and reuse the previous tangent); closed curves, where you must measure the total twist after one loop and distribute the residual rotation back around the path - the classic closure fix, implemented in the sweep of Section 5.3; and non-parallel initial axes, where you project the seed normal perpendicular to T(0) or reject.
