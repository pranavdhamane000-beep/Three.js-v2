[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Lofts, revolution, extrusion, NURBS and patches

**Guide 04** · Corrected PDF 16–18 · Original pages 20–22 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Loft sections, resampling and alignment](study-loft.md) · [Clamped knots, SDF blending and Surface Nets](study-implicit.md)

**Related topics**  
[04 · curves](curves.md) · [04 · sweeps](sweeps.md) · [04 · normals](normals.md) · [04 · UV mapping](uv-mapping.md) · [05 · coordinates](../05-materials/coordinates.md)

---

#### Original Guide Page 20

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 16 -->

### 5.4 The generalized loft (A-F)

A - When. Cross-sections change shape, size or orientation along a spine: hulls, handles, horns, vases with varying sections, fairings between dissimilar ends. B - Interface. { sections: Vector3\[\]\[\] with explicit closedRing/closedPath flags, resample, smooth: 'linear' | 'catmullrom', samplesPerSpan, alignSections: 'auto' | 'none', capStart, capEnd }. C - Why correspondence dominates: the surface interpolates across sections, so the mesh is only as good as the point-to-point mapping between consecutive contours - mismatched starts twist the skin, mismatched counts resample badly, and nonplanar caps triangulate into dents. D - Build (algorithm): (1) validate contours (5.2), remove duplicated final points of closed rings; (2) resample each ring by piecewise-linear perimeter arc length to a common count, j/N for closed rings, j/(N-1) for open strips; (3) align cyclic starts by minimizing summed squared point-to-point distance to the previous section (alignSections: 'none' preserves intentional correspondence); (4) interpolate between corresponding vertices - linear between sections, or sample one CatmullRom through the per-column points at the same section parameter (never independent arc-length reparameterization, which distorts alignment); (5) duplicate seam vertices only at the render-attribute boundary, triangulate caps in each endpoint's local plane, reject caps on closed longitudinal paths.

At r187 the official LoftGeometry addon exists and is verified (docs: 'generate a geometry by lofting (skinning) a surface through a series of cross sections... the general case of LatheGeometry and TubeGeometry'): new LoftGeometry(sections, { closed = true, capStart = false, capEnd = false }). Note what the native class does and does not do: it requires equal point counts across sections and a single closed flag for sections; it documents the winding rule (sections ordered counter-clockwise as seen from the end of the loft looking back, or the surface is inside-out); it has no automatic correspondence alignment, no spline resampling and no separate closedPath - for those, wrap it or use the algorithm above \[4\]. The research sources' richer contract (closedRing, closedPath, resample, smooth, alignSections) is therefore reproduced as this chapter's algorithm, with the native class as the substrate for the equal-count, ring-only cases. E - Errors: a twist that appears from nowhere = shifted starts misaligned (use auto alignment); caps bulging = nonplanar end contours (project to the endpoint plane first or reject); a pinched seam = per-column arc lengths reparameterized independently. F - Skill rule: explicit correspondence beats automatic matching when a feature (a spine ridge, a logo notch) must travel along the loft; expose alignSections rather than hiding it.

ACCEPTANCE FIXTURES (FROM THE SOURCE TEST RECORD)

Capped aligned square loft of length 3 gives volume 12; shifted starts do not create a twist; a closed path with closed rings forms a watertight torus; an open strip has no caps and a valid face count. The bundled r160 test suite passed all 15 geometry/CPU tests (sweep, loft, adapters, invalidation, registry, fields, sampling); treat those as the historical evidence base and re-run equivalents on your own runtime.

#### Original Guide Page 21

> **VERIFIED CORRECTION — PAGES 21–23, LISTINGS 5-2 &amp; 5-3 (CLAMPEDKNOTS, SURFACENETS) — FIXED**

> clampedKnots  fixed loop bound i &lt; m  (replacing broken i &lt; L  where L = \[\] ). Complete 3D Surface Nets mesher ( surfaceNets ) and omitted sweepProfile  / loftSections  helpers are provided in src/guide_04_helpers.mjs . LoftGeometry  is verified as an official Three.js r185+  addon ( three/addons/geometries/LoftGeometry.js ).

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 17 -->

### 5.5 Revolution and extrusion (A-F)

A - When. Revolution (lathe) covers every axisymmetric solid: wine glasses, rockets, chess pieces, bolts, bottles, lamp shades. Extrusion covers plan sections pushed along a straight depth or a path: windows, doors, baseboards, nameplates, packaging, letters, circuit boards. B - Interfaces (verified). new LatheGeometry(points, segments = 12, phiStart = 0, phiLength = 2 pi) revolves points of the (x, y) half-plane around the Y axis; points accept Vector2 or Vector3. new ExtrudeGeometry(shape, { depth, bevelEnabled, bevelThickness, bevelSize, bevelSegments, curveSegments, steps, extrudePath, UVGenerator }). C - Why profiles rule these families: the lathe turns thickness into a profile problem (Section 9.4) and gives poles for free where x = 0; the extruder turns bevels into options rather than modeling work - but bevels are only supported for a straight depth (with extrudePath they are not applied, per the verified builder table).

D - Build: enforce profile x &gt;= 0; place poles (x = 0) deliberately - the normal compiler collapses pole rings to ring-neighbor averages, so a hard point at the axis is safe; UVs are revolution-angle fraction around and profile-perimeter fraction along, and pole rings collapse the u spread to avoid the full-texture pinch at poles (average one representative UV per pole ring). For extrusion: profiles must be simple polygons, CCW outer plus CW holes; three's own UVs are shape-space and untexurable in practice, so re-project - sides get sweep-style UVs (perimeter x depth) and caps get planar UVs. E - Errors: an inside-out lathe = profile wound the wrong way (reverse point order); a pinched pole = UV spread not collapsed; extrusion bevels missing on a curved path = expected limitation, rebuild as a sweep with a beveled profile. F - Skill rule: any time you catch yourself writing a parametric S(u, v) for an axisymmetric shape, stop and write the profile instead.

### 5.6 Parametric surfaces and patches (A-F)

A - When. You possess the math S(u, v) on the unit square: Klein bottles, shell fixtures, sails, cloth-like drapes, car hoods and sofa cushions where smooth controlled curvature beats polygon pushing. B - Interface. new ParametricGeometry(fn, slices, stacks) with fn(u, v, target); NURBS: new NURBSSurface(degree1, degree2, knots1, knots2, controlPoints) plus NURBSUtils.calcSurfacePoint(p, q, U, V, P, u, v, target) - control points are Vector4 arrays where xyz is position and w the weight. C - Why NURBS exists here: exact circles, conics and car-class fillets are representable with rational weights, which ordinary splines cannot reach; NURBSVolume (present since r180) extends the same math to solids. Knot vectors must contain exactly controlCount + degree + 1 non-decreasing values; clamped vectors repeat the first and last knot degree + 1 times so the curve interpolates its ends - build them with a clampedKnots helper so misuse is impossible. Weights must be positive; a zero weight divides by zero, and weights over 100x their neighbors destabilize the surface.

````js
// r187-verified NURBS surface tessellation path (source: docs + addon layout).
import { NURBSSurface } from 'three/addons/curves/NURBSSurface.js';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';
function clampedKnots(n, p) {            // n control points, degree p -> length n+p+1
  const L = [], U = n + p + 1;
  for (let i = 0; i < L; i++)
    L.push(i <= p ? 0 : (i >= U - 1 - p ? U - 2 * p - 1 : i - p));
  return L;
}
const controlPoints = buildControlGrid(); // 3x5 grid of THREE.Vector4(x,y,z,w)
````

#### Original Guide Page 22

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 18 -->

````js
const surface = new NURBSSurface(2, 3, clampedKnots(3, 2), clampedKnots(5, 3),
                                 controlPoints);
const geometry = new ParametricGeometry(
  (u, v, target) => surface.getPoint(u, v, target), 64, 64);
geometry.computeVertexNormals();
````

Listing 5-2. NURBS surface to mesh (reference example; the NURBS addon has no built-in tessellation and no trimming - trimmed

patches must be approximated by control-point placement or post-cut).

D - Conventions this guide adds on top: u runs along the long axis, v across; the UV set (u, v) is emitted by default so textures follow parameter lines; normals come from cross products of central finite differences S(u+h, v) - S(u-h, v) with h = 1 / (4 x slices) unless the function provides analytic derivatives (more stable for per-face smoothing). Degenerate edges (poles of a sphere-like surface) produce zero-length normals; collapse them to ring averages rather than averaging invalid normals into neighbors. E - Errors: silent wrong points = malformed knot vector (length or monotonicity); NaNs = zero-weight control point; creases that wander = per-column arc-length parameterization instead of the shared section parameter. F - Skill rule: NURBS is for shapes that truly need exact conics; everything else is loft or parametric.

Reflection-line check (connects to Chapter 9.2): the fastest way to judge patch transitions is to look at reflection lines. Positional (G0) continuity shows as a cut; tangent (G1) continuity shows as a kink in reflections; curvature (G2) continuity looks clean. Bezier and NURBS patches join G0 by construction; G1 needs matched edge tangents; G2 needs matched cross-derivatives - when a highlight breaks across a seam, either blend with an implicit fillet (5.8) or re-plane the control rows so the derivative rows align.
