[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Visible mesh defects, causes and remedies

**Guide 04** · Corrected PDF 46–47 · Original pages 52–53 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md) and [issue details](issues.md).

**Related topics**  
[05 · diagnosis](../05-materials/diagnosis.md) · [06 · diagnosis](../06-motion/diagnosis.md) · [07 · diagnosis](../07-cinematography/diagnosis.md) · [08 · diagnosis](../08-environments/diagnosis.md) · [09 · diagnosis](../09-rendering/diagnosis.md)

---

## 13  Troubleshooting: Symptom to Cause to Remedy

Connect visible symptoms to likely causes, ways to distinguish them, and targeted remedies. Expected outcomes from earlier chapters are not repeated here; this table is for when something looks wrong. Symptoms marked \[motion\] must be judged on actual frames, not stills.

| Symptom | Likely causes (most probable first) | Distinguish by | Remedy |
| --- | --- | --- | --- |
| Black or vanished mesh | Stale bounding sphere after a deformer; zero-length normals; inside-out winding culled by backface | Mesh reappears at some camera angles = bounds; uniform black from all angles = normals; disappears on one side only = winding | computeBoundingSphere after edits; recompute normals (Listing 3-3); reverse profile order or flip winding (V1.5) |
| Smudged cube corners / soft box edges | computeVertexNormals fully smooths; crease angle too high | Corner normals point 45 deg outward instead of per-face | Crease compiler at 35-45 deg (Listing 3-2), or smoothing groups on the edges to keep |
| Faceted rim / striped highlight on cylinders | Radial segments below the Section 9.3 budget; grazing view without the cos^2 margin | Count segments, compute px error at the shot's closest distance | Raise N per Table 9-1; add one tier for grazing passes |
| Seam line of broken shading along one meridian | UV seam duplicated without normal averaging; mirrored UVs with non-MikkTSpace tangents | Seam at u = 0/1 boundary = generator seam; follows mirror plane = tangent issue | Average paired seam normals (Section 5.3 step 6); recompute MikkTSpace tangents after UV edits |
| Pinched or twisted section along a loft | Misaligned contour starts; per-column arc-length reparameterization | Twist grows linearly along the spine = start offset | alignSections auto (minimize squared distance) or explicit correspondence (5.4) |
| Cable/bulge artifacts on swept tubes | Frenet flips at inflections; cusps from too-close control points | Flip visible as a 180 deg roll between frames \[motion\] | Parallel transport frames (Listing 4-1); space control points &gt;= 1 radius apart; centripetal CatmullRom |
| Mesh holes or missing faces after export | drawRange-based geometry (CSG) exported unbaked | Geometry fine in viewer, wrong in file | bakeDrawRange (Listing 6-2) before every export |

#### Original Guide Page 53

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 49 -->

| Symptom | Likely causes (most probable first) | Distinguish by | Remedy |
| --- | --- | --- | --- |
| Z-fighting stripes on overlapping faces | Coincident faces from cap/rim intersections | Distance between layers &lt; 0.2 mm at the suspicious pair | Inset by &gt;= 0.5 mm (Listing 10-4's capInset) or delete one face |
| Mesh shrinks after smoothing | Pure Laplacian passes | Volume drops monotonically per iteration | Taubin lambda 0.5 / mu -0.53 (Section 7.4); pin open boundaries |
| Dents swim when a joint bends | World-space noise sampling on animated parts | Texture/surface detail stays fixed in world while part moves \[motion\] | Sample fields in object space (Section 9.6); Listing 7-2 samples position in local space |
| Cracks at UV seams after displacement | Displacement depends on more than position (per-vertex randomness, face index) | Two render vertices at one position diverge | Keep displacement a pure function of position (Listing 7-2) |
| Bevel flips or inverts on tight corners | Bevel width exceeds face inradius; concave corners over-radiused | Fails locally at specific corners, not globally | Halve width or raise segments; route through profile-based construction (9.4) |
| LOD pops mid-dolly | Distance threshold crossed during a continuous move | Pop coincides with a fixed distance \[motion\] | Cut at the threshold, or set thresholds outside the shot's distance range |
| Two runs differ | Math.random in a path; unordered stream consumption; trig-dependent hash | Diff vertex hashes between runs; seed stays fixed | Named seeded streams (Listing 4-2); pure position hashing; declare tolerance level (4.2) |

Table 13-1. Visual symptoms, causes, distinctions and remedies

Numerical checks to pair with the table: signed volume for closed solids (V1.5 formula) on every solid after any operator; vertex hash equality across two builds with identical params+seed; px-error recomputation of Table 9-1 whenever the camera plan changes. Document suggested checks with the asset so the next agent runs them, and clearly identify previously published results versus expected behavior versus unverified proposals - this guide claims no new test outcomes beyond the r160 record quoted in Section 12.4.
