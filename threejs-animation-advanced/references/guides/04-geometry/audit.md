[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Corrections, technical audit and verification limits

**Guide 04** · Corrected PDF 54–57 · [Page map](../coverage.md)

The checks and outcomes below are reported by the source authors. The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization.

---

## Appendix A — Verified Corrections &amp; Technical Audit (Guide 04)

## Guide 04 Technical Audit &amp; Correction Report

Guide Audited: 04-procedural-object-construction-complete.txt  (59 PDF pages, 3,025 lines)

Target Runtime: Three.js r187 ( three@0.187.0 )

Reference Inputs:

- Original Research Prompt: 04-procedural-object-construction-prompt.txt

- Prior Review: six-guide-review.md  &amp; threejs-skill-assessment.md

- Complete Corrected &amp; Missing Helpers: /working_dir/c_1610498360c32997/work/src/guide_04_helpers.mjs

## 1. Executive Summary

Guide 04 has strong architectural bones—its A–F unit structure, brief-to-spec discipline, silhouette-first modeling philosophy, defect channel allocation, and worked Desk Lamp + Pear transfer examples are well aligned with LLM skill generation. However, 12 concrete technical, mathematical, and completeness defects prevent several core code listings from running or producing valid geometry out of the box:

- 4 Critical Code Bugs:

1. transportFrames  (p. 14, Listing 4-1) uses tangents instead of chord vectors ( v1 = P\[i\] - P\[i-1\] ), collapses its second reflection plane to -T_i  (reducing the double reflection to an identity transform), lacks a parallel-seed fallback ( up || T0  produces a zero vector), and omits closed-loop twist distribution.

2. clampedKnots  (p. 21–22, Listing 5-2) loops i &lt; L  where L = \[\]  ( 0 &lt; \[\]  is false ), always returning \[\] .

3. surfaceNets  (p. 23, Listing 5-3) is an unrunnable skeleton ( edgeMask  and EDGE  undefined, gx  out of scope, bounds  unused, emitQuad  pass omitted).

4. displaceGeometry  (p. 29, Listing 7-2) calls undefined noise2D(x, y)  (Listing 4-3 defines 3-arg valueNoise2(x, y, seed) ) and has an operator-precedence bug ( a + b + c / 3 - 0.5 ) that inflates meshes outward by +1.67 \* amount .

- 4 Major Geometry, Topology &amp; API Defects:

5. shadeWallProfile , baseProfile , and buildLamp  (p. 40–42, Listings 10-4 &amp; 10-5) duplicate profile vertices, leave the shade top ring and base-riser junction open, wind shadeWallProfile  inward, and omit position.y = len / 2  on centered CylinderGeometry  arms (causing arms to clip downward past joints).

6. creaseNormals  / finalizeMesh  (p. 11–12, Listings 3-2 &amp; 3-3) are truncated ( creaseNormals  never splits vertices or writes normals; finalizeMesh  calls undefined functions), and Section 3.4 omits that BufferGeometryUtils.computeMikkTSpaceTangents()  de-indexes indexed geometries and that BufferGeometryUtils.toCreasedNormals()  exists natively in r187.

<!-- •  •  •  •  •  -->

7. bakeDrawRange  (p. 27, Listing 6-2) throws TypeError  on non-indexed geometries and drops geometry.groups .

8. taperGeometry , bendGeometry , displaceGeometry , and createFFD  (p. 29–30, Listings 7-1..7-3) violate Section 3.6's own invalidation contract by omitting deleteAttribute('tangent') , computeBoundingBox() , and computeBoundingSphere() .

- 2 Mathematical Calculation Errors:

9. Section 9.3 (p. 35–36) omits \* d  ( 0.4 m ) in e_max = 1 / f_px , yielding N &gt;= 21  instead of the true N &gt;= 32  (and N &gt;= 48  instead of 64  at 60°  grazing).

10. Section 11.1 (p. 47) states N &gt;= 33  for a pear at d = 0.15 m, r = 0.055 m, 1 px ; the true requirement is N &gt;= 52  ( 48  segments yields 1.16 px ).

- 2 Completeness / Provenance Defects:

11. Section 15.1 (p. 58) marks LoftGeometry  r185 release provenance and TSL triplanarTexture signature as "unavailable evidence," whereas both are verified in official Three.js r185/r187 sources.

12. Several helpers referenced in the prompt/text ( sweepProfile , loftSections , poissonDisc , selectRegion  + combinators, taubinSmooth , mirrorGeometry , scaleTexelDensity , repairMesh ) were omitted from the PDF listings. All have been implemented in guide_04_helpers.mjs  and verified via node --check  and 13/13 Node unit tests.

## 2. Comparison Against Original Prompt &amp; Prior Review

Comparing 04-procedural-object-construction-complete.txt  against 04-procedural-object-construction-prompt.txt  and six-guide-review.md :

| Prompt / Review Requirement | Guide 04 Status | Gap / Inconsistency |
| --- | --- | --- |
| A–F unit format &amp; brief-to-spec discipline | Present (Ch. 1–2, 10–11) | Strong coverage; minor missing scaledTube import target in Ch. 11. |
| Screen-space tolerance math &amp; worked example | Present (Ch. 9.3, Ch. 11.1) | Math error: \* d  omitted in Ch. 9.3; Ch. 11.1 pear calculation off ( 33  vs 52 ). |
| Parallel transport (Bishop) frames vs Frenet | Present (Ch. 4.1) | Broken code: Listing 4-1 uses tangents instead of chords and collapses to identity. |
| Deterministic PRNG &amp; noise/Poisson disc | Partial (Ch. 4.2–4.3) | mulberry32/sfc32 &amp; valueNoise2 present; poissonDisc and makeRNG.richStream omitted. |
| Constructors: Extrude, Lathe, Tube, Sweep, Loft, NURBS, SDF | Partial (Ch. 5) | clampedKnots has fatal i &lt; L bug; surfaceNets incomplete; sweepProfile &amp; loftSections omitted. |
| Topology: selection, splitting, bakeDrawRange, mergeGeometries | Partial (Ch. 6) | selectRegion &amp; combinators omitted; bakeDrawRange crashes on non-indexed meshes. |
| Deformations: twist, taper, bend, FFD, Taubin smooth, mirror | Partial (Ch. 7) | displaceGeometry  broken; invalidation contract violated; |

<!-- •  •  -->

|  |  | taubinSmooth  &amp; mirrorGeometry omitted. |
| --- | --- | --- |
| UVs, texel density, triplanar TSL vs GLSL | Partial (Ch. 8) | scaleTexelDensity omitted; triplanarTexture marked unverifiable in Ch. 15.1. |
| Worked Desk Lamp + Transfer Pear | Present (Ch. 10–11) | Profile duplicates, unclosed top/base-riser gap, arm pivot offset bug, pear open poles. |
| Validation (V1–V3) + Repair + Export Preflight | Partial (Ch. 12) | validateMesh checks V2.1/V1.4 only (no V1.5/V1.6/V1.8/V3); repairMesh omitted; preflight misses drawRange.start. |
| r187 API verification (LoftGeometry, TSL, BufferGeometryUtils) | Partial (Ch. 15) | Ch. 15.1 incorrectly flags verified r185/r187 APIs as unavailable. |

## 3. Three.js r187 ( three@0.187.0 ) API Verification Matrix

| API / Feature | Guide 04 Claim | Verified r187 Status | Supporting Reference |
| --- | --- | --- | --- |
| three@0.187.0 release | Target r187 | Released Oct 30, 2026 | https://www.npmjs.com/package/three |
| LoftGeometry | Unverified provenance in 15.1 | Introduced in r185 ( r185dev  / r185 milestone). Signature: new LoftGeometry(sections, { closed: true, capStart: false, capEnd: false }) | https://threejs.org/docs/pages/LoftGeometry.html&lt;br&gt;https://github.com/mrdoob/three.js/issues/33809 |
| TSL triplanarTexture | Marked unverifiable in 15.1; triplanarNode mentioned | triplanarTexture(textureXNode, textureYNode = null, textureZNode = null, scaleNode = float(1), positionNode = positionLocal, normalNode = normalLocal) returns Node.&lt;vec4&gt;. (triplanarNode does not exist.) | https://threejs.org/docs/pages/TSL.html&lt;br&gt;https://github.com/mrdoob/three.js/wiki/Three.js-Shading-Language |
| BufferGeometryUtils.computeMikkTSpaceTangents | Implies indexed geometry required | De-indexes indexed geometries! Requires position , normal , uv . ( BufferGeometry.computeTangents() requires indexed geometry.) | https://threejs.org/docs/pages/module-BufferGeometryUtils.html&lt;br&gt;https://threejs.org/docs/#api/en/core/BufferGeometry.computeTangents |
| BufferGeometryUtils.toCreasedNormals | Omitted in Ch. 3.4 | Official addon utility: toCreasedNormals(geometry, creaseAngle = Math.PI / 3) | https://threejs.org/docs/pages/module-BufferGeometryUtils.html |

| BufferAttribute &amp; InterleavedBufferAttribute | Used in Ch. 3.2/3.4 | Both implement .getComponent(index, component) and .setComponent(index, component, value) | https://threejs.org/docs/pages/BufferAttribute.html&lt;br&gt;https://threejs.org/docs/pages/InterleavedBufferAttribute.html |
| --- | --- | --- | --- |
| ExtrudeGeometry | Bevel &amp; path extrusion | bevelEnabled  defaults true ; bevels are not supported when extrudePath  is set | https://threejs.org/docs/pages/ExtrudeGeometry.html |
| LatheGeometry | Assumes auto-close in Ch. 10.4 | Revolves open polyline points ; does not close last point back to first. Emits degenerate pole tris at r = 0  and unnormalized end normal on horizontal cap segments | https://threejs.org/docs/pages/LatheGeometry.html |
| TubeGeometry | Used in Ch. 5.3 | new TubeGeometry(path, tubularSegments = 64, radius = 1, radialSegments = 8, closed = false) | https://threejs.org/docs/pages/TubeGeometry.html |
| NURBSSurface.getPoint | Normalized domain | getPoint(t1, t2, target) with t1, t2 in \[0, 1\] | https://threejs.org/docs/pages/NURBSSurface.html |
| SimplifyModifier.modify | LOD simplification | Async: returns Promise&lt;BufferGeometry&gt; in r187 | https://threejs.org/docs/pages/SimplifyModifier.html |
| three-bvh-csg | CSG groups | Evaluator.useGroups defaults true | https://github.com/gkjohnson/three-bvh-csg |

## 4. Math &amp; Equation Verification Log

1. Wang et al. (2008) Double-Reflection RMF (Ch. 4.1, p. 14):

- Verified Formula: Given curve samples $\mathbf{x}_i$ and unit tangents $\mathbf{t}_i$:

$$\mathbf{v}_1 = \mathbf{x}_{i+1} - \mathbf{x}_i, \quad c_1 = \mathbf{v}_1 \cdot \mathbf{v}_1$$

$$\mathbf{r}_i^L = \mathbf{r}_i - \frac{2}{c_1}(\mathbf{v}_1 \cdot \mathbf{r}_i)\mathbf{v}_1, \quad \mathbf{t}_i^L = \mathbf{t}_i - \frac{2}{c_1}(\mathbf{v}_1 \cdot \mathbf{t}_i)\mathbf{v}_1$$

$$\mathbf{v}_2 = \mathbf{t}_{i+1} - \mathbf{t}_i^L, \quad c_2 = \mathbf{v}_2 \cdot \mathbf{v}_2, \quad \mathbf{r}_{i+1} = \mathbf{r}_i^L - \frac{2}{c_2}(\mathbf{v}_2 \cdot \mathbf{r}_i^L) \mathbf{v}_2$$

- Reference: Wang, Jüttler, Zheng &amp; Liu (2008), \*Computation of Rotation Minimizing Frames\*, ACM TOG 27(1): https://www.microsoft.com/en-us/research/wp-content/uploads/2016/12/Computation-of-rotation-minimizing-frames.pdf

<!-- •  •  -->
