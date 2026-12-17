[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Profiles, curvature, degeneracy and sweeps

**Guide 04** · Corrected PDF 13–16 · Original pages 16–19 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Parallel transport and closed-loop twist](study-frames.md) · [Tube radius and profile sweep](study-sweep.md)

**Related topics**  
[04 · curves](curves.md) · [04 · lofts](lofts.md) · [04 · normals](normals.md) · [04 · UV mapping](uv-mapping.md) · [05 · coordinates](../05-materials/coordinates.md)

---

## 5  The Constructor Catalog: Profiles to Solids

Constructors are the modeling vocabulary: parameter-driven functions that turn mathematical descriptions into meshes. This chapter maps each family onto verified three.js capabilities, then gives the general algorithms where native classes stop - the generalized sweep and loft, contour correspondence, cap handling, the implicit/Surface Nets path and composites. Every constructor accepts a plain params object and is a pure function of (params, seed); the same object also records its parameters into mesh metadata for reproducibility. Table 5-1 is the decision table; the sections after it give each family the A-F treatment where depth is warranted.

#### Original Guide Page 17

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 13 -->

| Family | Choose when | Native substrate (verified) | This guide adds |
| --- | --- | --- | --- |
| Primitive | Box/sphere/capsule and friends suffice | BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, CapsuleGeometry, IcosahedronGeometry; RoundedBoxGeometry addon | Segment-quality presets; see Table 4 of the sources for exact defaults |
| Revolve | Axisymmetric: glasses, bottles, rockets, bolts, shades | LatheGeometry(points, segments, phiStart, phiLength) | Profile validation, pole handling, wall thickness by profile (5.5) |
| Extrude | Plan section along a straight-ish path; letters, plates | ExtrudeGeometry with bevel options, curveSegments, steps, extrudePath | UV re-projection contract; bevel tier note (6.4) |
| Sweep | Profile follows an arbitrary 3D path: tubes, cables, mouldings | TubeGeometry (circular profile only) | Generalized sweep: arbitrary profile, holes, twist, scale, frames (5.3) |
| Loft | Sections change shape/size along a spine | LoftGeometry addon (verified r187 docs) | Correspondence, closure axes, cap validation (5.4) |
| Parametric | You have S(u,v) math: Klein bottle, shell, sail | ParametricGeometry addon; NURBSSurface for exact conics | Conventions: u along long axis, finite-difference normals (5.6) |
| Polygonal | Stylized plates, low-poly rocks, orgami looks | ShapeGeometry + Earcut (bundled in three) | Direct vertex/face authoring, n-gon triangulation (5.7) |
| Heightfield | Terrain, dunes, wavy cloth on a table | None (grid generator) | Shared-vertex grid + central-difference normals (5.7) |
| Implicit | Blends, organic blobs, metaballs, booleans-by-field | MarchingCubes addon (metaball-oriented) | SDF evaluator + Surface Nets for controlled meshes (5.8) |
| Composite | Assemblies from parts | BufferGeometryUtils.mergeGeometrie s / mergeVertices | Region tagging, instance tables (5.9) |

Table 5-1. Constructor decision table (verified substrate at r187)

CLOSED SECTIONS VERSUS CLOSED PATHS

The distinction that prevents most constructor bugs: a closed section is a contour whose last point joins its first (a ring); a closed path is a spine whose end meets its start. A capped hull has closed sections and an open path; a torus has closed sections and a closed path; a ribbon has open sections and an open path. Never encode both with one ambiguous flag - the sources require separate flags for exactly this reason, and the official LoftGeometry docs acknowledge the same split by defining closed (sections) plus separate capStart/capEnd options.

#### Original Guide Page 18

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 14 -->

### 5.1 Choosing by curvature, topology and downstream use

The expert choice is not aesthetic, it is structural. Ask three questions. First, is the shape axisymmetric? If a single profile in a half-plane describes it, revolve (bottles, chess pieces, lamp shades) - it is the cheapest, most controllable family and it makes wall thickness a profile problem. Second, does one contour plausibly follow the whole length? A profile that sweeps or extrudes describes tubes, pipes and mouldings; if the contour must change, loft. Third, is the topology imposed by blending rather than by structure? Fillets between blobs, melted joins and creature bodies are implicit-surface territory (Section 5.8), where boolean-free smoothing replaces knife-edge intersections. Downstream use shifts the balance: parts that will be CSG-cut must stay watertight solids (which argues for capped sweeps and lathes); parts that will deform at joints need edge loops at the articulation (Chapter 9.5); parts that only ever appear far away can be polygonal stylizations.

### 5.2 Profiles, validation and degeneracy

All profile-driven constructors consume simple planar contours: no repeated points, no self-intersections, holes inside the outer ring and not overlapping each other. Validate cheaply: closed means first point equals last within epsilon or the caller says closedRing; repeated points fail; segment-segment intersection tests between non-adjacent edges fail; the shoelace area (Section 3.5) must exceed epsilon; point-in-polygon tests place holes. Orientation contract: outer ring CCW, holes CW in the constructor's local frame. Degeneracy handling: reject zero-perimeter loops and zero-area caps with an actionable message; collapse near-duplicate contour vertices (below 1e-6 of loop length) instead of emitting sliver triangles; and treat contour features smaller than 2 grid cells as out of scope for field-based meshing (Section 5.8). These checks are cheap - O(n log n) with sorted edge tests - and they catch at the profile what would otherwise become invisible geometry bugs.

### 5.3 The generalized sweep (A-F)

A - When. A 2D profile must travel a 3D path: cables, pipes, ribbons, mouldings, stairs, roads, pipes-with-flanges - the highest-value constructor in the set. Native TubeGeometry covers only circular profiles with constant radius; anything else needs the general formula. B - Interface. S(u, v) = C(u) + N(u)(s x (x cos a - y sin a)) + B(u)(s x (x sin a + y cos a)), where C is the path, (N, B) the transported frame with B = T x N, (x, y) the profile point, s the scale and a the twist at u. Params: { path, profile (outer + optional holes), frames: 'parallel' | 'up' | 'manual', segments, profileSteps, closed, caps: 'none' | 'flat', scaleAlong, twistAlong }. C - Why the pieces exist: parallel frames stop the roll flips Frenet frames produce at inflections; twist and scale descriptors are functions of u so they serialize; flat caps are triangulated per end with separate hard-normal vertices because averaging cap normals into wall normals would smear the edge read.

D - Build (algorithm): (1) validate the profile per 5.2; (2) sample the path at segments + 1 uniform arc-length points, computing tangents from getTangentAt; (3) transport normals with Listing 4-1; (4) for a closed path, distribute the residual roll so the first and last frames agree (periodic tangent sampling at the seam, twist must be a whole rotation); (5) build indexed side strips with outward winding, duplicating vertices at UV seams and cap boundaries; (6) triangulate flat caps with Earcut on the projected loop, enforce opposite orientation to the walls, and emit hard normals + planar cap UVs. A dependency-light

#### Original Guide Page 19

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 15 -->

implementation for the common circular case, useful when you do not want to ship the full machinery:

````js
// Tube-with-scale along a curve: the 80-percent sweep (reference example).
// Handles: variable radius, closed path, round sections. Not: holes, flat caps.
export function scaledTube(path, { segments = 64, radial = 16, closed = false,
                                    radiusAt = (u) => 1 } = {}) {
  const frames = path.computeFrenetFrames(segments, closed);
  const pos = [], uvA = [], idx = [];
  const ring = segments + (closed ? 0 : 1);
  for (let i = 0; i < ring; i++) {
    const u = i / segments;
    const p = path.getPointAt(u, new THREE.Vector3());
    const r = radiusAt(u);
    const N = frames.normals[Math.min(i, segments)], B = frames.binormals[Math.min(i, segments)];
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const cx = Math.cos(a) * r, cy = Math.sin(a) * r;
      pos.push(p.x + N.x * cx + B.x * cy, p.y + N.y * cx + B.y * cy,
               p.z + N.z * cx + B.z * cy);
      uvA.push(u, j / radial);
    }
  }
  for (let i = 0; i < segments; i++)
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvA, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
````

Listing 5-1. Scaled tube (reference example; Frenet frames acceptable here because a circular section is rotation-invariant around T -

flip artifacts appear as a UV roll, not as geometry).

E - Errors and limits. Frenet flips on inflection-heavy paths show as sudden section rolls - switch to parallel transport; curves with near-zero tangents (cusps) destabilize any frame - keep control points at least one radius apart or use centripetal CatmullRom; large profiles on tight curves self-intersect (the formula samples, it does not prove non-self-intersection) - reduce radius/curvature or check separately; a closed sweep must have matching end positions, frames, scale and twist or the seam shows as a shear. Non-positive scale and non-periodic closure on a closed path are rejections, not warnings. Acceptance fixtures carried from the sources: square profile area 4 extruded length 3 gives signed volume 12; the same with a unit-area hole gives 9; varying scale/twist yields finite unit normals; closed loops have no caps and must agree at the seam.

F - Skill rules: circular profile + no twist = TubeGeometry fast path; everything else = the general sweep; if the part is one-off and low-poly, a loft of explicit rings (5.4) is simpler than a sweep with descriptors.
