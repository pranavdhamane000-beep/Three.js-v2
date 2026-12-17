[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Construction decisions and inspection workflow

**Guide 04** · Corrected PDF 4–5 · Original pages 7–8 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md) and [issue details](issues.md).

---

#### Original Guide Page 7

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 3 -->

## 2  Task Index and the Minimum Workflow

This chapter is the retrieval front door. Section 2.1 lists the requests an agent actually receives, each mapped to the section that fulfills it. Section 2.2 states what this volume expects you to already know (programming literacy; no 3D background is assumed). Section 2.3 is the minimum end-to-end workflow from a brief to an inspectable result; if you follow nothing else, follow that.

### 2.1 Task index

| ID | Trigger (user request) | Required inputs | Prereq. | Deliverable -&gt; section |
| --- | --- | --- | --- | --- |
| T1 | Build a specific object (lamp, bottle, bracket) from a verbal brief with dimensions | Brief text; target fps/frames | Ch. 1-3 | Parametric asset code + validator report -&gt; Ch. 9, 10 |
| T2 | Make a tube, pipe, cable or moulding that follows a path | Path curve, profile, twist/scale rules | Ch. 4 | Sweep or TubeGeometry build -&gt; Ch. 5.3 |
| T3 | Skin a surface through cross-sections (hull, handle, vase) | Section contours, closure flags | Ch. 4 | Loft with correspondence -&gt; Ch. 5.4 |
| T4 | Revolve a 2D profile (glasses, rocket, bolt, shade) | Profile points in half-plane | Ch. 3 | Lathe with poles handled -&gt; Ch. 5.5 |
| T5 | Round/sharp edges, wall thickness, rolled rims | Edge radius, wall t, bevel policy | Ch. 3, 6 | Profile-in-lathe or bevel tier -&gt; Ch. 5.5, 6.4, 9.4 |
| T6 | Organic blob, creature body, pear, stem blend | Landmarks, cross-section plan | Ch. 4, 7 | SDF/Surface Nets or displaced lathe -&gt; Ch. 5.8, 7.2, 11 |
| T7 | Cut holes / intersect parts (vents, bores) | Solid inputs only | Ch. 6 | CSG decision + baking -&gt; Ch. 6.5; dependency-free route -&gt; Ch. 9.4 |
| T8 | Smooth or sharpen a mesh; keep volume | Indexed mesh, iterations | Ch. 3 | Taubin/Laplacian -&gt; Ch. 7.4 |
| T9 | Reduce polycount for far shots | Mesh, budget | Ch. 7 | SimplifyModifier LOD chain -&gt; Ch. 7.5 |
| T10 | Texture a generated object without stretching | Texel target, islands | Ch. 8 | Generator UVs + density -&gt; Ch. 8.2-8.4 |
| T11 | Check a mesh is render-safe / export-safe | MeshData or BufferGeometry | Ch. 12 | V1-V3 validator + export preflight -&gt; Ch. 12 |
| T12 | Inspect an object before committing a shot | Scene + camera spec | Ch. 12 | Six-angle contact sheet -&gt; Ch. 12.3 |
| T13 | Change one dimension without breaking the assembly | Parameter delta | Ch. 9-10 | Propagation recipe -&gt; Ch. 10.6 |

Table 2-1. Task index: realistic requests routed to sections

#### Original Guide Page 8

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 4 -->

### 2.2 Prerequisites this volume assumes

Baseline programming literacy in JavaScript (modules, typed arrays, closures) and comfort reading geometry formulas at the level of dot products and cross products. Everything 3D-specific - space conventions, attributes, normals, UVs, topology - is built here from first principles in Chapter 3. Nothing in the research-source ZIP, the other guides' files, or any external asset is required: the strict rule of this series is that cited material establishes provenance, never a missing step. If you read the source excerpts themselves, the suggested order for this subject is 01, then 02, then 03 - contracts first, implementations second, visual context third.

### 2.3 The minimum workflow: brief to inspectable result

1. Parse the brief into a specification. Extract dimensions, symmetry, cross-section plan, attachment points, clearances and motion (Chapter 9.1). Write them as one params object with units in the names where ambiguity is possible (shadeHeightM).

2. Choose the constructor per part using the decision table of Section 5.1: revolve for axisymmetric parts, sweep for path-following parts, loft for changing sections, implicit/Surface Nets for blends and organics, extrude for plan-section parts, polygonal for stylized plates.

3. Build the part hierarchy with local joint frames and clearances (Chapter 10.3). Parts are Object3D subtrees; geometry lives at local origin with declared axes.

4. Finalize each mesh: weld, compute normals with a crease policy, tangents only when normal maps exist, bounds (Chapter 3.6). Run the V1/V2 validator of Chapter 12.1 on every part.

5. Assemble the minimum inspection scene: camera matched to shot aspect, one key light, one fill, one ground plane (Chapter 10.5), then render the six-angle contact sheet (Chapter 12.3).

6. Fix what the checklist flags using the troubleshooting tables of Chapter 13, and only then hand the scene to the animation volume (Guide 06) or the export preflight (Chapter 12.4).

WHY THIS ORDER

Silhouette and proportion errors are cheapest to fix before materials and lighting exist, and topology errors are cheapest before UVs. The workflow front-loads exactly those checks: constructor choice (step 2) fixes 80 percent of silhouette failures, and validation (step 4) catches the winding, degeneracy and seam bugs that later stages amplify.
