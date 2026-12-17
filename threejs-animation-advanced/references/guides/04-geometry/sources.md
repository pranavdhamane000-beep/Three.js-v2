[All guides](../index.md)  /  [Object construction and geometry](index.md)

# References and primary documentation

**Guide 04** · Corrected PDF 52–53 · Original pages 58–59 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

---

## References

Primary documentation and sources consulted for this volume, with the claims they support. All URLs were opened during research in December 2026 unless marked otherwise.

\[1\] three.js - JavaScript 3D Library (current release notice: r187). https://threejs.org

\[2\] three.js r187 release announcement and changelog entry. https://threejs.org/changelog/?r187 (page is script-rendered; release month corroborated by \[3\] and the @threejs highlights post 'r187 released', https://x.com/threejs/highlights)

\[3\] Utsubo, 'Three.js Latest Version: r187 Changelog &amp; 2026 Releases' (cadence since r185: 7-11 weeks).

https://www.utsubo.com/blog/threejs-2026-what-changed

\[4\] three.js docs: LoftGeometry. https://threejs.org/docs/pages/LoftGeometry.html

\[5\] three.js docs: MarchingCubes. https://threejs.org/docs/pages/MarchingCubes.html

\[6\] three.js addon source at the r187 tag: examples/jsm/objects/MarchingCubes.js (init/isolation/update verified).

https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/objects/MarchingCubes.js

\[7\] three.js docs: module-NURBSUtils (10 exported functions).

https://threejs.org/docs/pages/module-NURBSUtils.html

\[8\] three.js docs: SimplifyModifier (async modify; meshoptimizer-based).

https://threejs.org/docs/pages/SimplifyModifier.html

#### Original Guide Page 59

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 55 -->

\[9\] three.js docs: GLTFExporter (binary option, animations, KHR extensions).

https://threejs.org/docs/pages/GLTFExporter.html

\[10\] three.js docs: STLExporter, OBJExporter, PLYExporter, USDZExporter pages.

https://threejs.org/docs/pages/STLExporter.html and siblings

\[11\] three-bvh-csg repository (constraints, operations, drawRange caveat). https://github.com/gkjohnson/three-bvh-csg

\[12\] npm registry: three-bvh-csg@0.0.19 (license, peer dependencies). https://registry.npmjs.org/three-bvh-csg/latest

\[13\] three-subdivide repository (Loop subdivision; API and params). https://github.com/stevinz/three-subdivide

\[14\] three.js example: webgl - marching cubes (demo paired with \[6\]).

https://threejs.org/examples/webgl_marchingcubes.html

\[15\] three.js example: webgl - modifier - subdivision (demo paired with \[13\]).

https://threejs.org/examples/webgl_modifier_subdivision.html

\[16\] three.js example: webgl - modifier - simplify modifier (demo paired with \[8\]).

https://threejs.org/examples/webgl_modifier_simplifier.html

\[17\] I. Quilez, 'Polynomial smooth-minimum' (formulas: mix form, normalized form, exponential form).

https://iquilezles.org/articles/smin

\[18\] I. Quilez, 'Signed Distance Functions' (primitives and Shadertoy pairing lt3BW2).

https://iquilezles.org/articles/distfunctions

\[19\] Shadertoy: 'Smooth Min Explained' (visual demo paired with \[17\]). https://www.shadertoy.com/view/Ml3Gz8

\[20\] J. Wang, Z. Juttler, B. Zheng, X. Liu, 'Computation of Rotation Minimizing Frames', ACM Transactions on Graphics 27(1), 2008 (double reflection method). https://dl.acm.org/doi/10.1145/1330511.1330513 - author PDF: https://www.microsoft.com/en-us/research/wp-content/uploads/2016/12/Computation-of-rotation-minimizing-fra mes.pdf

\[21\] S. F. F. Gibson, 'Constrained Elastic Surface Nets: Generating Smooth Surfaces from Binary Segmented Data', MICCAI'98 (Surface Nets; Springer chapter). https://link.springer.com/chapter/10.1007/BFb0056277

\[22\] M. Lysenko, isosurface - JavaScript Surface Nets/marching cubes implementations (JS reference).

https://github.com/mikolalysenko/isosurface

\[23\] three.js releases (r185 era notes; release cadence context). https://github.com/mrdoob/three.js/releases

Research-source attribution: the supplied source PDF excerpts derive from three guides in this series (01 Framework, 02 Implementation, 03 Visual and GPU) plus their 01/core.mjs, 01/geometry.mjs, 01/test.mjs and 01/test-results.txt listings; the source code and contracts quoted or retyped in Chapters 3-7 and 12 originate there, and the page map in the prompt file governed all citations. Algorithms attributed to third parties (mulberry32, sfc32, FNV-1a, Earcut, Loop, Catmull-Rom, Sederberg-Parry FFD, Taubin smoothing, MikkTSpace, meshoptimizer, Manifold) are named at their point of use; their implementations here are retyped reference versions, and reuse rights for embedded libraries follow their upstream licenses as listed in Table 12-4 and the package records above.
