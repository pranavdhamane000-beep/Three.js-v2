[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Task selection, shared conventions and file map

**Guide 05** · Corrected PDF 2–5 · Original pages 4–7 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

#### Original Guide Page 4

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 1 -->

## G05-00 How to Use This Guide

This volume is one of six subject guides (04-09) that turn a Three.js research library into loadable skill material. It teaches material-specific physical realism: how real surfaces differ optically, how wear and aging break up an otherwise uniform render, and how to diagnose which subsystem is lying to you. The manuscript is self-contained: every foundation needed to use it - UV and triplanar mapping, seeded noise, height-to-normal conversion, ORM packing, color spaces, physically based lighting, procedural environments, shadow fitting, exposure and tone mapping - is rebuilt locally in G05-01. Other guides are referenced for provenance and deeper study only, never as a required step.

The guide consolidates selected excerpts of three research guides - Guide 01 (Framework), Guide 02 (Implementation) and Guide 03 (Visual and GPU) - supplied as a 70-page attachment, and combines them with internet research against the three.js r187 release and primary PBR literature. Evidence rules: release-specific claims were verified against the official npm package of three@0.187.0 and the static documentation pages cited inline; claims that could not be verified are labeled as such. Citations of the attachment use the form (Guide 01 §11.3a, orig. pp. 45-46 / attachment pp. 6-7), where the original page refers to the source guide's own PDF viewer position and the attachment page refers to the supplied file. All source code listings in this manuscript are original text written for this guide: they follow verified API contracts but were not executed during the writing phase, and they are marked as author-written reference code where relevant. Adapted listings carry attribution to the original guide section they consolidate.

### G05-00.1 Task index

Entries below are phrased as realistic user requests. Each maps to one or more stable section IDs; an agent can load only the referenced sections. The trigger column lists phrases that should activate the entry; inputs and prerequisites name what must exist before starting; the deliverable column is what the finished task must hand back.

| Task | Trigger (typical brief) | Section | Inputs | Prerequisites | Deliverable |
| --- | --- | --- | --- | --- | --- |
| T1 | Choose the right material model for a described surface (metal, paint, glass, cloth...) and defend it | G05-01.7, G05-02 | Material description, viewing distance, lighting mood | G05-00.3 | Material class decision + parameter plan with rationale |
| T2 | Generate all texture channels in code for a prop (no image assets) | G05-01.4, G05-01.5, G05-01.6 | Physical size in metres, desired tileability, seed | G05-00.3 | Seeded noise, albedo/normal/ORM DataTextures bound to a material |
| T3 | Texture a code-built object without UV authoring, or fix stretched, seamy UVs | G05-01.2, G05-01.3 | Geometry, world scale, animation intent | G05-00.3 | Projection or triplanar setup with seam and swimming notes |
| T4 | Light and expose a scene so a hero material reads correctly | G05-01.8, G05-01.9 | Scene bounds, style word (studio/cinematic/ outdoor) | G05-00.3 | Rig, procedural IBL, fitted shadows, exposure and tone-map decision |
| T5 | Make a surface look used, not noisy: chipping, grime, fingerprints, rain streaks | G05-03 | Object history (who touches it, where water flows), age | T2, T3 | Wear-mask field model + linked channel updates |

#### Original Guide Page 5

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 2 -->

| Task | Trigger (typical brief) | Section | Inputs | Prerequisites | Deliverable |
| --- | --- | --- | --- | --- | --- |
| T6 | Deliver one of the named recipes: brushed metal, chipped steel, wet stone, varnished wood, fabric, thick glass, skin | G05-04 | Scale, viewing distance, lighting plan | T2-T4 | Recipe parameters + failure-mode list for the shot |
| T7 | Something looks fake - say whether material, lighting, scale, normals, environment or tone mapping is at fault | G05-05 | A render or its parameters | T4 | Attribution with a controlled-comparison result and targeted fix |
| T8 | Show the same object as new, used and weathered under identical light | G05-06 | Object brief with contact/touch/exposure story | T1, T2, T5 | Three-state material set on shared geometry and lighting |
| T9 | Stylized or toon look with outline, cel bands, hatching | G05-07 | Style reference, renderer profile | G05-00.3 | Optional-styling plan labeled as non-photoreal |
| T10 | Verify a material setup (color spaces, channels, sizes) before a long render | G05-01.6, G05-01.7, G05-08.1 | Material and texture inventory | none | Validation report (V4-style) with specific corrections |
| T11 | Decide where wetness, oxidation or abrasion comes from and how it evolves over a shot | G05-03.2, G05-03.6 | Environment story (rain, salt, handling) | T5 | Aging schedule with anti-swimming guarantees |
| T12 | Hand off the material skill rules to another agent or pipeline step | G05-08.3 | Target use case | whole guide | Skill extraction index entries + decision rules |

Table 0-1: Task index. Section IDs are stable and usable as retrieval keys.

### G05-00.2 Minimum complete workflow

The shortest path from a user brief to an inspectable result is fixed. It assumes baseline programming literacy and no assets beyond code. Each step names the section that defines it; an agent that cannot execute a step should re-read that section before continuing rather than improvising a different pipeline.

1. Parse the brief into a material sentence: what the object is made of, its physical size in metres, its condition (new, handled, weathered), and the viewing distance (G05-01.7, G05-02). If the brief is underspecified, choose the defaults declared in G05-01.7 and state them in the reply.

2. Choose the renderer profile and record it: WebGLRenderer with GLSL for the strict route of this guide, or WebGPURenderer (WebGPU or forced-WebGL2 backend) with TSL where explicitly noted (G05-00.3).

3. Build or reuse generated geometry with Y-up metres and outward normals; register the mask inputs the geometry owes the material system (edge distance, curvature, accessibility, regions) (G05-03.3, G05-06.2).

4. Choose the mapping strategy: authored projections with welded seams for hero surfaces, triplanar for code-built or deformation-prone assets (G05-01.2, G05-01.3).

5. Generate the channel set from one seeded field model: albedo (sRGB-tagged), normal from height (central differences, wrapped), packed ORM (AO red, roughness green, metalness blue, NoColorSpace) (G05-01.4, G05-01.5, G05-01.6).

6. Wear the field model: apply cause-driven masks (touch, water, shelter, flow) that correlate the right channels and leave the rest independent (G05-03.2, G05-03.5).

#### Original Guide Page 6

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 3 -->

7. Light and expose: fit the key shadow to the shot bounds, bake a procedural HDR environment through PMREM, calibrate with the gray-card procedure, pick one tone curve and lock it (G05-01.8).

8. Diagnose under controlled comparison before shipping: neutral reference, broad/grazing/back lighting, highlight tracking; attribute the problem to one subsystem (G05-05).

9. Run the acceptance checks: determinism, color-space tags, tileability, channel isolation, no leftover placeholders; only then deliver (G05-01.6, G05-08.1).

Workflow rule Nothing in this guide requires another PDF, a project ZIP, helper files on disk, or an internet connection at run time. Where a listing consolidates source-guide code, the listing is complete in this document and credits the original section. Where evidence was unavailable (for example the unreleased ZIP of Guide 01 helpers), the guide says so explicitly instead of referencing the missing artifact.

### G05-00.3 Shared contract

The six guides share one authoring contract. It is restated here in full because every listing in this volume depends on it. The contract is a proposed convention for these documents, not a downloadable runtime: each guide defines and implements the helpers it needs.

| Contract item | Convention used in this guide |
| --- | --- |
| Units | Metres for all positions and sizes, radians for angles, seconds for time. Material parameters are unitless scalars in \[0, 1\] unless stated; physical sizes of procedural features are given in millimetres and converted to UV scale explicitly (G05-03.5). |
| World space | Right-handed, Y-up. Light direction conventions: DirectionalLight uses position and target to define travel direction; to-light vector L is the negation of travel (G05-06.3). |
| Transforms | Order: local geometry, then object transform, then world. Triplanar and wear masks declare which space they sample (local for deforming assets, world for stationary architecture) (G05-01.3). |
| Camera | Perspective, aspect matched to output width/height; camera direction recorded with each diagnostic shot (G05-05.1). |
| Shot | Defined by width, height, fps, frameCount, seed. Frame indices are integers in \[0, frameCount). Time is t = frameIndex / fps; fractional offsets are allowed only for declared subframe sampling. Sampling never reads wall-clock time. |
| Seeding | Named seeded random streams (for example seeds 11/23/37 for chip/oxide/streak in the worked example). Same seed, same bytes - determinism is an acceptance test (G05-01.6). |
| Stateful effects | Anything with internal state (accumulated wear, cached bakes, temporal passes) must declare reset or snapshot replay for seeking. This guide keeps all material fields closed-form in the frame index, so seeking is free (G05-03.6). |
| Ownership | One owner per resource: raw HDR equirect (texture owner), PMREM target (derived, kept alive while scene.environment references it), shadow map (light owner), geometry and materials (scene owner). Disposal paths are explicit (G05-01.8, G05-06.4). |
| Color pipeline | Calculations in scene-linear RGB. One display conversion at the end: renderer.outputColorSpace = THREE.SRGBColorSpace with tone mapping set once; on the EffectComposer path OutputPass is the last tone-mapping pass (G05-01.8). Color maps are tagged SRGBColorSpace; data maps NoColorSpace; linear HDR LinearSRGBColorSpace. |
| Renderer | Examples target WebGLRenderer (GLSL, three@0.187.0, verified). WebGPURenderer with TSL is described where it is the better route, with its limitations; the strict route comes first everywhere (G05-01.3, G05-07.4). |

Table 0-2: Shared contract restated locally.

#### Original Guide Page 7

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 4 -->

### G05-00.4 Conventions, names and the reference file map

Stable section IDs follow the pattern G05-.; sub-points are cited as G05-01.5b. Identifiers in listings use the same names as the prose: field, mask, channel, and map have the meanings fixed in G05-01.1. Function names are reused across listings (makeHDR, installLegacyIBL, heightToNormalData, packORM, fitSunBox, applySunFit, dataTexture) so that a reader can grep the manuscript for a function and find its single definition. The reference example of G05-06 is laid out as these files:

| File | Contains | Listed in |
| --- | --- | --- |
| realism-noise.mjs | Seeded hash, value noise, periodic seamless fBm, domain warp, stream seeds | G05-01.4 |
| realism-textures.mjs | dataTexture helper, heightToNormalData, packORM, box blur, field-to-map baker, curvature/edge/accessibility mask helpers | G05-01.5 |
| realism-env.mjs | fitSunBox, applySunFit, bakeRadiance, makeHDR, installLegacyIBL, makeRasterRig | G05-01.8 |
| triplanar-standard.mjs | GLSL onBeforeCompile triplanar injection for MeshStandardMaterial | G05-01.3 |
| hinge-maps.mjs | Hinge field model: mask attributes, map generation, material binding | G05-06.2 |
| hinge-example.mjs | Scene assembly, three hinge states, camera, lighting, entry point, disposal | G05-06.4 |
| diagnosis-harness.mjs | Neutral reference spheres and light toggles for controlled comparison | G05-05.1 |

Table 0-3: Reference file map for the listings in this volume.

Evidence status of listings All listings are author-written reference code for this guide. Listings marked adapted reuse the algorithm and constants of a source-guide section that was fully printed in the attachment (for example advanced-lighting.mjs, attachment pp. 61-62); they are reconstructed there so this volume never requires the original ZIP. No listing was executed while writing this PDF; the implementation phase is expected to run the acceptance tests named alongside each listing.
