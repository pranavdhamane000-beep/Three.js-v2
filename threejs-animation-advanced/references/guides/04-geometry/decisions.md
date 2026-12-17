[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Intent, chapter choices and example decisions

**Guide 04** · Corrected PDF 47–50 · Original pages 53–55 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md) and [issue details](issues.md).

---

## 14  Skill Extraction Index and a Sample Task

### 14.1 Intent-to-asset index

| Intent | Chapters | Reusable functions / files | Dependencies | Decision rule (condensed) | Failure recovery |
| --- | --- | --- | --- | --- | --- |
| Specific object from brief | 9.1, 5.1, 10 | computeDerived, buildLamp (10-3, 10-5); params file pattern (10-1) | three core; math.mjs (4-2) | Revolve if axisymmetric; sweep if path-following; loft if sections change; implicit if blending | validateMesh gate (12-1); adjust constructor, not vertices |
| Tube / cable / moulding | 5.3, 4.1 | scaledTube (5-1); transportFrames (4-1) | three core curves | Circular profile + no twist -&gt; TubeGeometry; else general sweep with parallel frames | Flips -&gt; parallel transport; cusps -&gt; centripetal + spacing |
| Skin through sections | 5.4 | loft algorithm (5-4); native LoftGeometry for equal rings | three core; LoftGeometry addon | Equal-count rings -&gt; native; else align + resample per algorithm | Twist -&gt; align starts; bad caps -&gt; planarize endpoints |

#### Original Guide Page 54

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 50 -->

| Intent | Chapters | Reusable functions / files | Dependencies | Decision rule (condensed) | Failure recovery |
| --- | --- | --- | --- | --- | --- |
| Revolved solid with wall | 5.5, 9.4 | shadeWallProfile pattern (10-4) | three core | Profile carries thickness; roll arc = 180 deg; cap inset &gt;= 0.5 mm | Inside-out -&gt; reverse profile; pole pinch -&gt; collapse pole UV ring |
| Blends / organic blob | 5.8, 7.2, 9.5 | surfaceNets (5-3); smin formulas (5-8); displaceGeometry (7-2) | typed arrays only | Blend thickness = smin k; resolution &gt;= 2 cells per feature | Vanishing features -&gt; raise resolution; faceting -&gt; SDF-gradient normals |
| Holes / bores / cuts | 6.5, 9.4 | brush + bakeDrawRange (6-2); profile-hole pattern (10-4) | three-bvh-csg 0.0.19 (optional) | Axisymmetric bore -&gt; profile hole, no library; else CSG on watertight brushes | Missing faces after export -&gt; bake; non-manifold -&gt; manifold-3d or repair |
| Smooth / keep volume | 7.4 | Taubin pass pattern (7-4 contract) | indexed geometry | lambda 0.5, mu -0.53, 1-3 iterations; pin boundaries | Shrinkage -&gt; Taubin not Laplacian; drift -&gt; pin edge vertices |
| Reduce for far shots | 7.5, 9.3 | buildLodChain (7-4); Table 9-1 arithmetic | SimplifyModifie r addon (async) | Budget from px error at shot distances, not percentages | Missing await -&gt; chain of Promises; pops -&gt; cut at threshold |
| Texture without stretch | 8.1-8.4 | texelDensity pattern (8-3); projection formulas (8-1) | three core; optional TSL triplanar | 512 tex/unit default; islands scaled around centroids | Swimming -&gt; rebuild tangents; stretch &gt; 4 -&gt; add seams |
| Render-safe check | 12.1, 12.2 | validateMesh v2 (12-1); V1-V3 tables (12-1/12-2) | three core | Fail on V1 errors; warn on topology and UV findings | Fix via repair contract; never silent mutation |
| Pre-shot inspection | 12.3, 10.7 | frameObject + contactSheet (10-6) | renderer with pr eserveDrawingB uffer | Six angles, fill 0.5-0.95, same seed/light across tiles | Fill violations -&gt; reframe with fill parameter |
| Ship an asset | 12.4 | exportGLB / exportSTL + preflight (12-2) | exporter addons | GLB primary; STL refuses non-manifold; bake drawRange always | Preflight throws -&gt; repair, then re-export |
| Dimension change | 10.6 | computeDerived + tipOverCheck (10-3) | none (pure math) | Derived quantities only; clearances in joint frames | Tip-over warn -&gt; re-pose or re-proportion |

Table 14-1. Skill extraction: user intent -&gt; chapters, reusable functions, dependencies, decision rules, failure recovery

### 14.2 Chapter accessibility

Each chapter is written to be loaded on demand: the task index (2.1) routes a request to sections; each A-F unit states its own interface (B) and failure modes (E) without requiring the chapters before it; the shared contract of Chapter 1 is restated locally wherever a section depends on it; and the only cross-chapter hard dependencies are the math helpers of Chapter 4, which Chapters 5, 7 and 10 import by name (Listing numbers given at each use). An agent implementing a single technique needs Chapter 1, its own chapter, and Chapter 12 to gate the result.

#### Original Guide Page 55

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 51 -->

### 14.3 Sample task with the expected decision sequence

Task: 'A wall-mounted coat hook: a 60 mm rounded rectangle backplate, 12 mm thick, with a 15 mm-diameter hook arm that sticks out 55 mm and curves up 25 mm; two countersunk screw holes; close-up hero shot of the hook curve.' Expected decisions, in order:

1. Spec (9.1): dimensions to params with units; missing values assumed explicitly (backplate radius 6 mm edge radius, screw M4 with 8.5 mm head). Attachment: two screw landmarks at +/-20 mm from centerline; permitted motion: none (rigid).

2. Constructor per part (5.1): backplate -&gt; ExtrudeGeometry from a rounded-rect Shape (plan section; tier-1 bevel available, but rounded-rect Shape corners plus bevel already deliver the 6 mm read); hook -&gt; general sweep (5.3) along a CatmullRom path (out then up) with a circular profile, constant radius, parallel frames; screws -&gt; cylinder + cone + hex head pivot-style assembly, instanced twice; countersinks -&gt; profile cone around each hole via the dependency-free pattern: extrude the backplate Shape with two circular holes (shape holes), then countersink cones merged as separate regions - no Boolean library needed (9.4).

3. Segments (9.3): hook profile r = 7.5 mm; hero close-up at 0.25 m -&gt; N &gt;= 12 for 1 px; choose 16 for the curve's grazing highlight; backplate 8 bevelSegments on corners.

4. Hierarchy: backplate group at wall plane (Y-up world, plate on XZ); hook group parented to plate with local origin at the plate face; screws parented to plate holes. Clearances: 0.3 mm around screw shanks, hook root fillet in the sweep profile.

5. Finalize + validate (3.6, 12.1): crease normals 40 deg; merge hook + plate as separate regions; validateMesh: expect V2 warning if hook root is welded open - fix by capping the hook start inside the plate (watertight by construction, not by patch).

6. Inspect (12.3): contact sheet - the close tile frames the hook curve at 0.25 m; the front tile must show both screw heads concentric with the countersinks; the side tile checks the 55 mm projection and the 25 mm rise against the brief.

7. Handoff: export GLB with preflight (12.4); record params + seed so the hero curve can be re-tuned (raise the up-bend to 30 mm) without touching code.

WHAT THE SEQUENCE TEACHES

Note that no step invented geometry: the hook's curve is the sweep's path, the countersinks are profile cones, the rounded corners are Shape arcs. Every visual requirement was routed to a constructor decision - which is exactly what a brief-to-object skill should do, and what distinguishes this workflow from freehand vertex pushing.
