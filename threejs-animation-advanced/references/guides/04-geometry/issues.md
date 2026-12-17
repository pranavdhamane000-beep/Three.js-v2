[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Geometry defects, corrections and verification results

**Guide 04** · Corrected PDF 58–63 · [Page map](../coverage.md)

The checks and outcomes below are reported by the source authors. The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization.

---

2. Screen-Space Chord-Error Tolerance (Ch. 9.3, p. 35–36):

- Focal length in pixels: $f_{\text{px}} = \frac{H}{2 \tan(\text{fov}/2)}$. For $H = 1080, \text{fov} = 40^\circ$: $f_{\text{px}} = \frac{540}{\tan 20^\circ} = 1483.6377\text{ px}$.

- World-space error budget at distance $d$ and grazing angle $\gamma$:

$$e_{\max} = \frac{p_{\max} \cdot d}{f_{\text{px}}} \cos^2\gamma$$

- Minimum radial segments for radius $r$:

$$N \ge \frac{\pi}{\arccos(1 - e_{\max}/r)}$$

- Lamp Shade ($r = 0.055\text{ m}, d = 0.4\text{ m}, p_{\max} = 1\text{ px}$): $e_{\max} = \frac{0.4}{1483.6377} = 2.6961 \times 10^{-4}\text{ m} \implies N \ge 31.72 \to \mathbf{32}$ (at $2\text{ px}$: $22.42 \to \mathbf{23}$; at $\gamma = 60^\circ, \cos^2 60^\circ = 0.25$: $N \ge 63.48 \to \mathbf{64}$).

- Pear ($r = 0.055\text{ m}, d = 0.15\text{ m}, p_{\max} = 1\text{ px}$): $e_{\max} = 1.0110 \times 10^{-4}\text{ m} \implies N \ge 51.80 \to \mathbf{52}$ ($48$ segments yields $1.16\text{ px}$).

3. Clamped NURBS Knot Vector (Ch. 5.2, p. 21–22):

- For $n$ control points and degree $p$, total knot count is $U = n + p + 1$ with $p + 1$ repeated ends. Interior knots count is $n - p - 1$ (valid when $n \ge p + 1$).

4. FBM / Displacement Normalization (Ch. 7.2, p. 29):

- Mean of 3 zero-centered terms $\in [-0.5, 0.5]$ must divide the entire sum by $3$: ((n1 + n2 + n3) / 3) - 0.5 .

5. Signed Volume via Divergence Theorem (Ch. 12.1):

- $V = \frac{1}{6} \sum_{t} \mathbf{v}_0 \cdot (\mathbf{v}_1 \times \mathbf{v}_2)$. Positive for outward-wound closed manifolds.

## 5. Detailed Issue-by-Issue Audit &amp; Corrections

### Issue 1 — transportFrames  Mathematically Broken (Critical)

- Location: Page 14, Section 4.1, Listing 4-1 ( transportFrames )

- Original Problem: Signature takes only tangents  (no points ), computes v1 = tangents\[i\] - tangents\[i-1\] , sets c = v1 + tangents\[i-1\]  (which algebraically equals tangents\[i\] ), and reflects across c  ( T_i ) and v2 = -T_i  (same plane!). Double reflection across the same plane is the identity $R_{-\mathbf{n}}(R_{\mathbf{n}}(\mathbf{N})) = \mathbf{N}$. It also crashes/produces (0,0,0)  when up || tangents\[0\]  and lacks closed-loop twist distribution.

- Technical Explanation: Wang et al. (2008) requires the chord vector $\mathbf{v}_1 = \mathbf{P}_i - \mathbf{P}_{i-1}$ for the first reflection plane and $\mathbf{v}_2 = \mathbf{T}_i - \mathbf{t}_L$ for the second reflection plane.

- Corrected Code: Implemented in transportFrames(points, tangents, { up, closed })  in guide_04_helpers.mjs  (lines 254–304) with parallel-seed fallback, degenerate-chord quaternion fallback, and closed-loop twist distribution.

- References: https://www.microsoft.com/en-us/research/wp-content/uploads/2016/12/Computation-of-rotation-minimizing-frames.pdf

- Verification Status: Verified ( run_tests.mjs  Test 3 passed).

<!-- •  •  •  •  •  •  •  •  •  •  •  •  •  •  -->

### Issue 2 — clampedKnots  Loop Never Executes (Critical)

- Location: Pages 21–22, Section 5.2, Listing 5-2 ( clampedKnots )

- Original Problem: Initializes const L = \[\]  and loops for (let i = 0; i &lt; L; i++) . In JS, 0 &lt; \[\] coerces \[\]  to 0 , so 0 &lt; 0  is false ; the function always returns \[\] .

- Corrected Code: Loop bound must be U = n + p + 1  (implemented in clampedKnots(n, p, normalize)  in guide_04_helpers.mjs , lines 761–777).

- Verification Status: Verified ( run_tests.mjs  Test 4 passed).

### Issue 3 — surfaceNets  Unrunnable Skeleton (Critical)

- Location: Page 23, Section 5.5, Listing 5-3 ( surfaceNets )

- Original Problem: References undefined edgeMask  and EDGE , uses gx  out of scope, computes vx from un-normalized corner  offsets without grid spacing, ignores bounds , and omits the quad-emission pass.

- Corrected Code: Complete 12-edge dual-contouring Surface Nets implementation in surfaceNets(sdf, bounds, dims, iso)  in guide_04_helpers.mjs  (lines 795–895) with corner-sign edge interpolation, per-active-cell centroid placement, and dual-quad emission oriented by SDF gradient.

- Verification Status: Verified ( run_tests.mjs  Test 7 passed on unit sphere SDF).

### Issue 4 — displaceGeometry  Undefined Call &amp; Operator Precedence Bug (Critical)

- Location: Page 29, Section 7.2, Listing 7-2 ( displaceGeometry )

- Original Problem: Calls undefined noise2D(x, y)  (Listing 4-3 defines 3-arg valueNoise2(x, y, seed) ), and writes noise2D(...) + noise2D(...) + noise2D(...) / 3 - 0.5  where only the 3rd term is divided by 3 , giving range \[-0.5, +2.17\]  and inflating the mesh outward by +1.67 \* amount .

- Corrected Code: Uses fbm  / (n1 + n2 + n3) / 3 - 0.5  with seed , recomputes normals, deletes stale tangent , and updates boundingBox  &amp; boundingSphere  (in guide_04_helpers.mjs , lines 1134– 1168).

- Verification Status: Verified ( run_tests.mjs  Test 9 passed).

### Issue 5 — Desk Lamp Profile Duplicates, Open Loops &amp; Arm Pivot Offset (Major)

- Location: Pages 40–42, Section 10.4–10.5, Listings 10-4 &amp; 10-5 ( shadeWallProfile , baseProfile , buildLamp )

- Original Problem:

1. shadeWallProfile  duplicates (0.049, -0.095)  at i = arc  and fails to close back to (dim.topR, 0) , wrongly claiming LatheGeometry  auto-closes the loop. It also winds CW in (r, y)  so outer normals point inward.

2. baseProfile  duplicates (0.086, 0)  at i = 0  and stops at r = 0.010 , leaving a 2 mm gap around riser  ( r = 0.008 ).

3. buildLamp  creates CylinderGeometry  arms centered at y = 0  ( \[-len/2, +len/2\] ) without setting position.y = len / 2 , causing arms to clip downward past shoulder/elbow pivots.

4. \*Runtime discovery:\* Three.js LatheGeometry  emits 1 degenerate triangle per radial segment at r = 0  poles and leaves the last initNormals  entry unnormalized on horizontal cap segments.

- Corrected Code: shadeWallProfile  (reversed CCW for outward normals, closed to dim.topR ) and baseProfile  (closed to r = 0 ) in guide_04_helpers.mjs  (lines 1376–1420), paired with repairMesh(g, { recomputeNormals: true })  (which strips degenerate pole triangles, compacts

<!-- •  •  •  •  •  •  •  •  •  •  •  •  •  •  •  -->

orphaned vertices, and recomputes normals). In buildLamp , set mesh.position.y = len / 2  inside armMesh() .

- Verification Status: Verified ( run_tests.mjs  Test 12 passed with positive signed volumes).

### Issue 6 — creaseNormals  / finalizeMesh  Incomplete &amp; computeMikkTSpaceTangents  Side Effect (Major)

- Location: Pages 11–12, Section 3.4, Listings 3-2 &amp; 3-3

- Original Problem: creaseNormals  stops before splitting vertices or writing normals; finalizeMesh calls undefined creasedNormalsInPlace , computeTangentsSafe , validateMesh . Section 3.4 omits that BufferGeometryUtils.computeMikkTSpaceTangents()  de-indexes indexed geometries and omits BufferGeometryUtils.toCreasedNormals() .

- Corrected Code: Complete creasedNormalsInPlace , computeTangentsSafe , and finalizeMesh  in guide_04_helpers.mjs  (lines 125–243).

- References: https://threejs.org/docs/pages/module-BufferGeometryUtils.html

- Verification Status: Verified ( run_tests.mjs  Test 2 passed).

### Issue 7 — bakeDrawRange  Crashes on Non-Indexed Geometry &amp; Drops Groups (Major)

- Location: Page 27, Section 6.3, Listing 6-2 ( bakeDrawRange )

- Original Problem: Assumes geometry.index  is non-null ( TypeError  on non-indexed geometry) and discards geometry.groups .

- Corrected Code: Handles both indexed and non-indexed geometries and clips/shifts geometry.groups  into \[0, count)  (lines 956–1014 in guide_04_helpers.mjs ).

- Verification Status: Verified ( run_tests.mjs  Test 8 passed).

### Issue 8 — Deformation Helpers Violate Section 3.6 Invalidation Contract (Major)

- Location: Pages 29–30, Section 7.1–7.3, Listings 7-1..7-3 ( taperGeometry , bendGeometry , displaceGeometry , createFFD )

- Original Problem: Omit deleteAttribute('tangent') , computeBoundingBox() , and computeBoundingSphere() ; bendGeometry  lacks an axis === dir  guard.

- Corrected Code: Fixed in guide_04_helpers.mjs  (lines 1037–1245).

- Verification Status: Syntax-checked and bounds/tangent invalidation verified.

### Issue 9 — Section 9.3 Screen-Space Tolerance Calculation Error (Math)

- Location: Pages 35–36, Section 9.3

- Original Problem: Worked example omits \* d  ( 0.4 m ), computing e_max = 1 / 1483.6 = 6.7e-4 m and N &gt;= 20.05 -&gt; 21  (2 px -&gt; 15 , 60°  grazing -&gt; 48 ).

- Corrected Values: At d = 0.4 m , e_max = 0.4 / 1483.6377 = 2.6961e-4 m , giving N &gt;= 31.72 -&gt; 32 (2 px -&gt; 23 , 60°  grazing -&gt; 64 ).

- Verification Status: Verified ( run_tests.mjs  Test 11 passed).

### Issue 10 — Section 11.1 Pear Tolerance &amp; Open Poles (Math / Geometry)

- Location: Pages 46–47, Section 11.1, Listing 11-1

- Original Problem: States d = 0.15 m, r = 0.055 m  needs N &gt;= 33  for 1 px  error; true value is N &gt;= 51.80 -&gt; 52  ( 48  segments yields 1.16 px ). Also pearBody  stops at t = 0.97  ( r &gt; 0 ), leaving open poles, and imports scaledTube  from ./geometry.mjs  (absent from file map).

- Verification Status: Verified ( run_tests.mjs  Test 11 passed).

<!-- •  •  •  •  •  •  •  •  •  •  •  •  •  •  •  •  •  •  •  •  •  -->

### Issue 11 — Section 15.1 False "Unavailable Evidence" Flags (Documentation)

- Location: Page 58, Section 15.1

- Original Problem: Marks LoftGeometry  r185 release provenance and TSL triplanarTexture signature as unverifiable.

- Correction: Both are verified in official Three.js r185/r187 docs and GitHub issues (see Section 3 table).

### Issue 12 — Missing Helper Implementations &amp; preflight  Gap (Completeness)

- Location: Chapters 4.2, 5.3, 5.4, 6.2, 7.4, 7.6, 8.3, 12.1–12.2

- Original Problem: sweepProfile , loftSections , poissonDisc , selectRegion  + combinators, taubinSmooth , mirrorGeometry , scaleTexelDensity , and repairMesh  were omitted; exportSTL  lacked imports; preflight  missed drawRange.start !== 0 .

- Correction: All implemented in /working_dir/c_1610498360c32997/work/src/guide_04_helpers.mjs .

## 6. Helper Module &amp; Unit Test Verification

- File: /working_dir/c_1610498360c32997/work/src/guide_04_helpers.mjs  (1,630+ lines, ESM)

- Syntax Check: node --check /working_dir/c_1610498360c32997/work/src/guide_04_helpers.mjs  → Passed (exit 0).

- Unit Test Suite: 13/13 tests passed in Node.js v18.20.4 against three@0.178.0 :

1. fromBufferGeometry  / toBufferGeometry  round-trip

2. creasedNormalsInPlace  hard-edge preservation &amp; signed volume

3. transportFrames  Wang et al. (2008) RMF + vertical tangent seed fallback

4. clampedKnots  exact n + p + 1  knot vector

5. sweepProfile  square prism signed volume ( 12.000 )

6. loftSections  capped loft signed volume ( 12.000 )

7. surfaceNets  unit sphere extraction &amp; validateMesh

8. bakeDrawRange  indexed, non-indexed &amp; groups  clipping

9. displaceGeometry  + taubinSmooth  volume preservation

10. mirrorGeometry  winding reversal preserving positive volume

11. screenSpaceSegments  exact math ( 32 , 64 , 52 )

12. shadeWallProfile  &amp; baseProfile LatheGeometry  + repairMesh  + tipOverCheck

13. makeRNG  deterministic streams &amp; poissonDisc

## 7. LLM Skill Suitability Check (20 Required Elements)

| # | Required Element | Status | Notes |
| --- | --- | --- | --- |
| 1 | Task index &amp; routing table | Pass | Ch. 0–1 clearly routes tasks to constructors, deformations, and validation. |
| 2 |  | Pass |  |

<!-- •  •  •  •  •  •  •  •  •  -->

|  | Prerequisites &amp; environment contract |  | ES modules, Three.js r187, BufferGeometry conventions. |
| --- | --- | --- | --- |
| 3 | Minimum end-to-end workflow | Pass | Spec → Base → Detail → Finalize → Validate → Export. |
| 4 | A–F unit structure | Pass | Consistently applied across constructors and worked examples. |
| 5 | Brief-to-spec discipline | Pass | Dimension tables, derived kinematics, clearance/tip-over checks. |
| 6 | Silhouette-first hierarchy | Pass | Primary massing before bevels, seams, and micro-displacement. |
| 7 | Screen-space tessellation tolerances | Partial | Framework is strong; Ch. 9.3 &amp; 11.1 worked math must be corrected. |
| 8 | Manufactured details without CSG | Pass | Lathe profiles, bevels, gaps, and fasteners modeled cleanly without boolean fragility. |
| 9 | Organic landmarking &amp; profiles | Pass | Pear landmarks and radial modulation well structured. |
| 10 | Defect channel allocation | Pass | Macro silhouette vs normal map vs roughness/AO separation clear. |
| 11 | Worked Desk Lamp example | Partial | Strong pedagogy, but Listings 10-4/10-5 have profile &amp; arm-pivot bugs. |
| 12 | Transfer Pear example | Partial | Good transfer structure; pole closure, import path, and tolerance math need fixes. |
| 13 | Renderer / GLSL vs TSL split | Partial | Conceptually clear, but Ch. 15.1 must update triplanarTexture verification. |
| 14 | Determinism &amp; seeded RNG | Partial | mulberry32/sfc32 present; poissonDisc and makeRNG helpers were missing. |
| 15 | Units, Y-up, right-handedness | Pass | Metres, radians, seconds, +Y up enforced consistently. |
| 16 | Troubleshooting table | Pass | Diagnostic table covers common artifacts and remedies. |

| 17 | V1–V3 validation + repair | Partial | validateMesh incomplete; repairMesh was missing (now in guide_04_helpers.mjs). |
| --- | --- | --- | --- |
| 18 | Export preflight | Partial | Misses drawRange.start !== 0 and missing imports in exportSTL. |
| 19 | Skill extraction index + sample task | Pass | Present and well-formatted for downstream skill generation. |
| 20 | Coverage ledger &amp; primary references | Partial | Ledger present, but Ch. 15.1 needs r185/r187 LoftGeometry &amp; TSL updates. |
