# Architecture and validation

Separate authored parameters and seed, scene construction, frame evaluation, and rendering. Add registries, caches and typed mesh interchange only when reuse or editable scenes warrant them. Serialize schema version, stable generator IDs and JSON-safe parameters. Validate inputs and recreate live Three.js objects when loading.

For mesh interchange, document index type, attribute domains, topology, material groups, local transforms and bounds. Track which changes invalidate normals, tangents, bounds and connectivity. Reuse static geometry and materials with explicit ownership. Dispose of textures, geometries, materials, render targets and passes when their last owner releases them. Clean up animation loops and listeners.

| Area | Verification |
|---|---|
| Startup | Launch the real entry point; check renderer, version, console and draw calls |
| Timeline | Compare sequential, backwards, repeated and shuffled frames; check seams |
| Geometry | Check finite attributes, bounds, topology, material assignment and color tagging |
| Motion | Check support-space error, limb lengths, clamps, clearance and framing; review at speed |
| Rendering | Inspect key frames at target aspect and resolution; check shadows, silhouettes and GPU errors |
| Resources | Check resize, representative performance and repeated build/dispose as applicable |
| Capture | Verify frame order, dimensions and any stated pixel tolerance |

Record CPU determinism, same-device pixel repeatability and cross-device visual equivalence separately. Identify the tests actually run. Treat the guides' proposed APIs and third-party integrations as reference material.

## Source index

Page numbers in these references count physical PDF pages, including front matter.

| ID | Supplied source | Coverage |
|---|---|---|
| A | Generalized-Procedural-3D-Framework-Research-Guide-Deduplicated(1).pdf | Renderer pp. 9–14; architecture and mesh interchange pp. 19–25; geometry pp. 26–42; surfaces pp. 43–50; lighting, timeline, camera and effects pp. 51–61; budgets, ownership and tests pp. 62–75. |
| B | Threejs-Skill-Supplementary-Implementation-Guide-Deduplicated(1).pdf | Scope and corrections pp. 5–9; geometry and deformation pp. 10–27; textures and UVs pp. 28–34; rigs and clips pp. 35–38; effects and simulation pp. 39–52; validation and dependencies pp. 53–58. |
| C | Advanced-Visual-Quality-and-GPU-Rendering-Guide-Revised(1).pdf | Profiles and art direction pp. 3–10; GPU, budgets and review pp. 11–16; code patterns and test boundaries pp. 18–31. |
| M | 3d-movement-revised(1).md | §§1–3 motion brief and timeline; §§4–8 anchors, IK, gait and grip; §§9–12 transitions, retargeting and acceptance; Appendices A–B helper recipes and original test scope. |

Use A for shared architecture, B for algorithms, C for renderer-specific guidance, and M for movement staging. Confirm imports against the installed release. The demo is a fresh scene built from those patterns. Existing rig and capture modules described in the guides are dependencies only in projects that already contain them.

## Pinning and migration

For a new standalone implementation use one pinned Three.js release with consistent core and addon paths. For a migrated project inventory the actual renderer, import map and existing scene/rig/render entry points first. Baseline with the existing package and representative frame IDs. Pin the upgrade, rerun the baseline against the existing renderer, and enable node/render changes as a separate verified profile. Keep native packages, optional third-party examples and runtime contracts distinct.

| Area | r187 guide correction to verify before using |
|---|---|
| Core/browser | WebGLRenderer uses WebGL 2. Use ES modules and matching import versions. Check stencil need explicitly. Prefer the current timing API if interactive timing is needed; use integer frame sampling for reproducible scenes. |
| Shadow and shader | Use `PCFShadowMap` for the legacy soft filter at this pin. Do not mix legacy material hooks or composer plugins with the node profiles. |
| Loft and subdivision | For native loft, check section point count, winding, closure/caps and linear-correspondence contract. The official simplifier is asynchronous and its count is approximate removed vertices at this pin. |
| Curve modifiers | Inspect official `Flow` and `InstancedFlow` exports and their documented update functions. |
| Data and maps | Match RedFormat/nearest toon ramp and explicit texture upload. Configure AO/light-map second UV with `texture.channel` and `uv1` where intended. |
| Vertex welding | Official attribute-aware welding can keep duplicate positions when other attributes differ. Choose deliberate transform, remap and seam policy. |
| Controls | Add `TransformControls.getHelper()` to the scene. Bind controls to the intended camera and DOM element, route drag states carefully, and dispose listeners. |
| Export | Verify the exact return type or async interface for each exporter. For GLB use the documented binary `parseAsync` path and check the environment's browser file API dependencies. For text, choose procedural vector forms or explicitly supplied/permitted font data. |

Sources: [A pp. 9–14 and 19–25](sources/framework.pdf#page=9); [B corrected API and material tables, pp. 7–9](sources/supplement.pdf#page=7), [dependency delta p. 58](sources/supplement.pdf#page=58).

## Scene descriptors, resources and interaction

- Separate declaration, resolution, generation, validation, frame evaluation and rendering/export. Define JSON-safe scene descriptors with schema version, generator ID and version, seed, units, fps and validated params. Resolve only registered builders, drivers and shaders. Canonicalize object keys without reordering ordered arrays. Include framework/library pin, backend and generator version in cache keys. Reject nonfinite numbers, unknown IDs and callbacks in a portable descriptor.
- If attributes must be snapshotted, version the binary codec and record element type, component count, layout, normalization and byte order. Verify bounds and budgets before decoding. Generated GLB is a delivery representation. Verify export of custom shaders, morphs, animations and skin, and bake channels where the target format requires it.
- Lease shared geometry, materials, textures, skeletons and render-target outputs to each actual owner. Let cache and instances own separate leases. Dispose on last release; roll back partial acquisitions in reverse order and keep borrowed resources alive. Use one owner for render targets and their attachments. Wait for work/readback to finish before freeing GPU resources. Test repeated create/render/dispose with stable documented caches.
- Isolate pointer and editor controls from offline evaluation. In interactive mode, map pointer coordinates from the actual viewport and use raycasting for pick/drag. Choose and validate a drag plane or bounded surface. Disable the input layer during capture, or promote intended user decisions into recorded deterministic scene data.
- Measure CPU evaluation/build work separately from GPU frame time, readback and encode. Reduce draw calls using shared geometry and materials, instancing, batching or merging as appropriate. Validate LOD behavior, culling bounds and material groups after reducing cost. Use scene-specific budgets and pinned comparison environments.

Sources: [A pp. 61–67](sources/framework.pdf#page=61), [A pp. 70–79](sources/framework.pdf#page=70), [B pp. 58–64](sources/supplement.pdf#page=58), [C pp. 11–13](sources/visual-gpu.pdf#page=11). See [embedded framework contract functions](sources/embedded/framework/core.mjs.txt) and [their original test results](sources/embedded/framework/test-results.txt).

## Validation profiles

Validate generated output with tolerances in context and include deliberate failure fixtures.

| Profile | Gate |
|---|---|
| V1 · Geometry | Finite attributes, correct element counts, valid indices, zero-area checks, fresh bounds and consistent winding |
| V2 · Topology | Edge incidence, boundaries, manifold/closed intent, connected components and optional self-overlap |
| V3 · UV | Valid layout, intentional seams/overlap, nonzero UV area, texel density and tangent convention |
| V4 · Material | Color/data tagging, texture dimensions, supported channels, intended alpha and group assignments |
| V5 · Animation | Binding, continuity and finite values, normalized weights, morph layout, seek repeatability and constraint/physics stability |
| V6 · Render | Camera framing and clipping, missing resources, repeat pixel tests on pinned backend, measured performance and lifecycle |

Compare six canonical directions plus intended shots where geometry or silhouette needs broad validation. Repair only explicit and measurable conditions; report changes to counts and outcomes. Test false positives such as intentional UV seams, multiple components, transparent materials and airborne motion. Link test evidence to a specific scene descriptor and renderer version. A new fixture and a project/migration test are separate milestones.

Sources: [A pp. 68–75 and 78–79](sources/framework.pdf#page=68), [B pp. 53–57](sources/supplement.pdf#page=53), [C pp. 16, 30–31](sources/visual-gpu.pdf#page=16). See [source navigation](source-navigation.md) for the complete chapter and page map.

## Framework boundaries for larger projects

A's [architecture and data-flow diagrams](sources/framework.pdf#page=70) separate the following responsibilities:

| Layer | Owns |
|---|---|
| Authoring | Scene descriptors, presets, skill instructions and test feedback |
| Math | Seeded RNG, curves, frames, noise and field primitives |
| Geometry | Mesh interchange, constructors, operators, regions, topology and UVs |
| Surface | Field evaluation and shader emission, procedural texture bakes and material compilers |
| Motion | Timeline, rig and IK, particles, fixed-step simulations, camera and optional interaction |
| Scene/render | Instantiation, lighting, renderer/profile selection, effects, optimization and export |
| Validation | Read-only checks at each boundary and explicit reported repairs |

Keep lower-level math and geometry independent of renderer internals. Build reusable resources once when possible. During normal frame evaluation update only owned transforms, weights, morph influences, particle/simulation data and uniforms; explicitly budget features that regenerate buffers. Register extensions through a versioned adapter with capability and validation information. Preserve typed failure details across module boundaries.

Use the [phase roadmap, correction fixtures and traceability matrix](sources/framework.pdf#page=73) for a framework-scale implementation. Verify preserve/adapt interfaces first, then bring in individual constructors, fields, timelines and renderer features behind measured acceptance gates.
