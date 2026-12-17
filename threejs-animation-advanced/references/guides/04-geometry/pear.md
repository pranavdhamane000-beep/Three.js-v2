[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Organic pear shape and seeded variation

**Guide 04** · Corrected PDF 40–42 · Original pages 45–47 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Texel density, screen error and lamp profiles](study-density.md)

**Related topics**  
[04 · noise](noise.md) · [05 · noise](../05-materials/noise.md) · [05 · aging](../05-materials/aging.md)

---

## 11  Transfer Example: The Pear

The second example transfers Chapter 9's organic doctrine to a smaller case: a pear with an asymmetric stem transition. It exercises landmark profiles, one controlled asymmetry pass, and the reusable scaled tube of

Listing 5-1 for the stem - deliberately reusing the sweep machinery so the two examples share one codebase.

What the brief gives ('a pear, about 10 cm tall, with a natural stem') becomes explicit marks and one asymmetry amplitude; everything else is the recipe of Section 9.5 with numbers.

````js
// pear/pear.mjs - landmark body + tapered stem (reuses Listing 5-1 scaledTube).
import * as THREE from 'three';
import { scaledTube } from './geometry.mjs';        // Listing 5-1, chapter 5
````

#### Original Guide Page 46

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 42 -->

````js
export function pearBody({ height = 0.10, radius = 0.055, seed = 7,
                           segments = 48, rings = 40, asym = 0.05 } = {}) {
  // 1. Botanical landmarks: [heightFraction, radiusFraction] pairs.
  //    base flare -> belly max -> waist dip -> shoulder -> crown.
  const marks = [[0.00, 0.28], [0.22, 1.00], [0.55, 0.62],
                 [0.80, 0.52], [0.97, 0.18]];
  const curve = new THREE.CatmullRomCurve3(
    marks.map(([t, r]) => new THREE.Vector3(r, t, 0)), false, 'catmullrom');
  const pts = [];
  for (let i = 0; i <= rings; i++) {
    const p = curve.getPoint(i / rings);
    pts.push(new THREE.Vector2(Math.max(p.x, 1e-4) * radius, p.y * height));
  }
  const body = new THREE.LatheGeometry(pts, segments);   // smooth profile lathe
  // 2. One asymmetry pass: radius modulation peaked at the waist (9.5).
  const pos = body.attributes.position;
  const phi0 = ((seed % 628) / 100);                     // seeded phase, 0..6.28
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const phi = Math.atan2(z, x);
    const w = Math.exp(-Math.pow((y / height - 0.55) / 0.25, 2));  // waist window
    const s = 1 + asym * Math.sin(phi + phi0) * w;
    pos.setXYZ(i, x * s, y, z * s);
  }
  body.computeVertexNormals();
  return body;
}
export function pearStem() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.000, 0.098, 0.000),
    new THREE.Vector3(0.004, 0.106, 0.002),
    new THREE.Vector3(0.011, 0.110, 0.006),            // gentle lean
  ], false, 'centripetal');
  return scaledTube(curve, { segments: 24, radial: 10, closed: false,
    radiusAt: (u) => 0.0035 * (1 - 0.55 * u) + 0.0008 });  // taper to the tip
}
````

Listing 11-1. pear/pear.mjs (complete for its scope; scene and lighting reuse Listing 10-7 with the subject box from these two meshes).

Three deliberate teaching points. First, the stem is the stem transition the brief asked for: the profile's crown landmark (r = 0.18 x radius = 9.9 mm) meets a stem root of about 4.3 mm radius, and the tube's radiusAt taper starts at 4.3 mm so the join reads as grown, not glued; for a close-up hero you would add an implicit blend ring (Section 5.8) or two extra profile rings at the crown. Second, the stem path is nearly vertical - the classic Frenet stress case - and Listing 5-1 accepts it because a circular section is rotation-invariant around the tangent; the moment this stem needs a non-circular profile, switch to the parallel-transport frames of Section 4.1. Third, the asymmetry is one pass: amplitude 0.05 (5 percent), a Gaussian window centered at the waist with width 0.25 of the height, and a seeded phase - the same pear from the same seed, a different pear from a different seed, and no hand-moved vertices. The Surface Nets alternative (Section 5.8) applies when the pear must blend into something else: 100 mm of pear at a 4 mm stem means cells of 2 mm or finer, so at least 50 cells per axis - 64 per axis is the practical floor and 96 is comfortable, at the memory cost Table 9-1 of the sources implies (Section 3.7).

What the views reveal. The close-up (pear at 0.15 m: the 110 mm belly spans roughly 815 px) judges the waist dip's smoothness - any ring-scale banding means the profile curve needs more rings (40 -&gt; 64) or landmark spacing is too coarse; it also judges the stem join and the skin noise, which at 0.5 mm amplitude is displacement territory under the Section 9.6 rule (h x f/d: 0.5 mm at 0.15 m = 4.9 px - geometry, not shading). The side view judges the pear's overall silhouette against the real fruit: the belly should sit low (t = 0.22), the waist should read at 55 percent height, and the crown must narrow enough that the stem looks attached to a shoulder, not planted on a ball. Top view checks the asymmetry: the cross-section at the waist

#### Original Guide Page 47

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 43 -->

should be slightly oval, not a perfect circle, and the deviation direction must be consistent with the seeded phase - if two pears in one shot lean the same way, their seeds collided; reseed per instance.

### 11.1 Decision trace for the pear

1. Axisymmetric enough? Yes -&gt; lathe, not loft or SDF (Section 5.1).

2. Profile from landmarks, not freehand: five marks, Catmull-Rom, rings = 40 (Section 9.5).

3. Asymmetry: one radius-modulation pass, amplitude 0.05, waist window, seeded phase (Section 9.5).

4. Stem: reuse scaledTube with radiusAt taper; centripetal frames; 24 segments (Listing 5-1).

5. Segments: 48 radial - the waist close-up at 0.15 m needs N &gt;= 33 for a 1 px chord error (Section 9.3 arithmetic with r = 0.055, d = 0.15); 48 gives margin for the 5 percent asymmetry's local curvature.

6. Skin detail: triplanar displacement at 0.5 mm amplitude plus one Taubin pass; shading-only wear below 1 px at the closest camera (Section 9.6).

7. Validate: V1/V2 on the final body + stem (Chapter 12.1); lathe poles get the ring-average normal collapse (Section 5.6).
