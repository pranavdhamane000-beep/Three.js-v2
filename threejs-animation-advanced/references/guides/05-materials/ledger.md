[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Coverage and task lookup

**Guide 05** · Corrected PDF 39–42 · Original pages 44–47 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

### G05-08.2 Coverage ledger

Every assigned source range and listing, its destination in this guide, and its disposition. Dispositions: integrated (substance present and usable here), corrected (integrated with an explicit later-overrides-earlier resolution), replaced (superseded by a different mechanism adopted here), historical (kept as context, not required by this volume's path), unresolved (could not be verified; stated).

#### Original Guide Page 45

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 42 -->

| Source (guide §, orig. pp / att. pp) | Destination | Disposition and notes |
| --- | --- | --- |
| 01 Ch 10 UV system (41-43 / 2-4) | G05-01.2 | Integrated. Projections, seam policy, texel density, island checks retained; level-3 unwrapping deferral preserved. |
| 01 Ch 11 field IR + policies (43-46 / 4-7) | G05-01.4-1.5 + policy callout | Integrated. Three execution policies adopted verbatim; scalar subset implemented in Listings 1-3/1-4. |
| 01 Ch 12 texture pipeline (47-49 / 8-10) | G05-01.5-1.6, Table 1-2 | Integrated and corrected: channel/color-space claims re-verified in r187 source. |
| 01 Ch 13 surface schema + 6 compilers (49-52 / 10-12) | G05-01.7, Table 1-3 | Integrated; capability matrix extended with r187-verified Physical channels. |
| 01 Ch 14 lighting/env/IBL (51-52 / 12-13) | G05-01.8 | Corrected: A.2 overrides the PCFSoft default with PCFShadowMap; correction stated in place. |
| 01 Ch 15 render/color/post/capture (52-53 / 13-14) | G05-01.8, G05-00.3 | Integrated; deterministic capture details deferred to Guide 09 (temporal), named as such. |
| 01 §25.4-25.5 V3/V4 validators (69 / 16) | G05-01.2, G05-01.6, Table 8-1 | Integrated; validator rules restated as acceptance checks. |
| 01 A.0 dependency pins (82 / 18) | G05-00.3 + ledger | Integrated; three@0.187.0 verified against npm (released Oct 30, 2026). gsap and three-gpu-pathtracer@0.0.31 remain optional candidates - historical here. |
| 01 A.1 lighting descriptor + units (83 / 19) | G05-01.8 callout | Integrated; photometric examples computed in code (25 lx, 39.79 cd, 0.461 sRGB). |
| 01 A.2 shadow fit + lifecycle + PCF override (84 / 20) | G05-01.8, Listing 1-5 | Corrected/integrated; the fitSunBox math is reproduced with attribution. |
| 01 §68-70 validators V1-V6 (68-70 / 15-17) | G05-01.6, Table 8-1 | Integrated; V4 channel mismatch reports drive the pre-render inventory (T10). |
| 02 §6.1 map rules table (27 / 21) | Table 1-2 | Integrated; every row verified against r187 chunks/docs (including LuminanceFormat absence). |
| 02 §6.2 data-map generators (28 / 22) | Listing 1-4 | Integrated (heightToNormalData, packORM, dataTexture adapted verbatim with attribution). |
| 02 §6.3 periodic noise (29 / 23) | Listing 1-3 | Integrated (makeSeamlessNoise2D/seamlessFbm constants preserved). |
| 02 §6.4 toon ramp (30 / 24) | Listing 7-1 | Corrected to r187: RedFormat, NearestFilter, needsUpdate; 30..245 ramp retained. |
| 02 §6.5 UV projections/welding (31 / 25) | G05-01.2 callout | Replaced: the source marks it superseded by Guide 01 Ch 10; later contract adopted. |
| 02 §6.6 atlas packer (31-32 / 25-26) | G05-01.2, G05-03.3 | Integrated by summary: deterministic shelf packing, 2 px padding, remapUVs named; not relisted because the worked example bakes one shared atlas instead of packing many tiles. |
| 02 §6.7 triplanar GLSL (32-33 / 26-27) | Listing 1-1 | Integrated (adapted verbatim with attribution; sharpness 4 default and limits retained). |
| 02 §6.8 edge cases + acceptance tests (33 / 27) | G05-01.5-1.6, Table 8-1 | Integrated; AT-T1..T4 / AT-U1..U4 named as acceptance checks. |
| 02 B.1 fitSunBox (70 / 29) | Listing 1-5 | Integrated; math reproduced with pole-safe up, half-texel snap and fixedHalf semantics. |
| 02 B.2 applySunFit + bias sweep (71 / 30) | Listing 1-5, G05-01.8 | Integrated; bias starting values and 5.86 mm/texel resolution check retained (recomputed). |
| 02 B.3 bakeRadiance (72 / 31) | Listing 1-5 | Integrated; derivation and panel no-double-sun rule retained. |
| 02 B.4 makeHDR + installLegacyIBL (73 / 32) | Listing 1-5 | Integrated; lifecycle contract (generator dies, target alive while referenced, raw caller-owned) preserved. |
| 03 pp. 3-9 stylized + profiles (3-9 / 33-39) | G05-07 (all), G05-01.3, G05-01.8 | Integrated; stylized options isolated in a labeled optional part; renderer profiles restated. |

#### Original Guide Page 46

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 43 -->

| Source (guide §, orig. pp / att. pp) | Destination | Disposition and notes |
| --- | --- | --- |
| 03 pp. 18-23 implementation expansion (18-23 / 40-45) | G05-07.2-7.3 | Integrated by reference: interfaces, defaults, restrictions and corrections retained; full listings remain in the attachment (visual-recipes.mjs, pp. 64-69) and are not duplicated because no stylized technique lies on this volume's core path. |
| 03 C.0 production config map (32 / 46) | G05-00, G05-07 | Integrated (manifest vocabulary, task-to-path table simplified). |
| 03 C.1 photometry + calibration (33 / 47) | G05-01.8 | Integrated; all example numbers recomputed (25/6.25 lx, 39.79 cd, 0.461 encode, 2^dEV). |
| 03 C.2 numerical rigs (34 / 48) | G05-01.8, G05-06.4 | Integrated; cinematic preset values used by the worked example. |
| 03 C.3 area lights + cookies (35 / 49) | G05-01.8 (RectAreaLight note) | Integrated by summary; cookie generation retained-by-reference (no cookie use on the core path). |
| 03 C.4 shadow filters + cascades (36 / 50) | G05-01.8 | Integrated by summary; CSM named with memory cost; fit-first rule retained. |
| 03 C.5 atmosphere + diagnostics (37 / 51) | G05-05, Table 8-1 | Integrated; the never-compensate-color-space-with-light rule quoted in G05-05.1. |
| 03 C.6 GSAP choreography (38 / 52) | - | Historical/deferred: temporal choreography belongs to Guide 09; no consequence for this volume's fields (closed-form in frame index). |
| 03 C.7-C.9 path tracing + fixture (39-41 / 53-55) | G05-02.5, G05-06.1 | Historical/optional: raster core unaffected; the fixture's role (asset-free closed-geometry test scene, fov 42 inspection camera) is adapted for the G05-06 hinge; the fixture's exact camera position is not reused; path-tracer package claims remain candidates, not verified facts. |
| 01/03 source listings (core.mjs 56-58; advanced-math 59-60; advanced-lighting 61-62; advanced-fixture 63; visual-recipes 64-69; smoke.html 70) | Listings 1-3/1-4/1-5; G05-07; G05-01.1 | Integrated where the core path needs them (hash/noise/bake, shadow fit, HDR/PMREM lifecycle, rig); ink/edge/hatch/wind/water adapters retained by reference in G05-07; canonicalJSON/registry/ResourcePool/invalidations and mesh adapters summarized in G05-00.3/G05-01.1 ownership rules (historical for this volume); smoke.html's PASS/FAIL harness pattern adopted as the acceptance-check style. |

Table 8-2: Coverage ledger. Research additions beyond the sources: Schlick/Fresnel formalization and the Filament measured-F0 table (G05-01.9, G05-02.2), MikkTSpace conventions (G05-01.5), Jensen-Legakis-Dorsey wet materials and Lagarde's channel-edit breakdown (G05-02.7, G05-04.3), Irawan-Marschner cloth model (G05-02.9, G05-04.5), d'Eon-Luebke preintegrated skin idea (G05-02.10, G05-04.7), Dorsey-Rushmeier's appearance-modeling frame for measured-vs-artistic values (G05-02.1, G05-03), and r187 verification throughout.

Source access completeness. All assigned page ranges were present and readable in the attachment (70 pages, selectable text), including all six code listings; no assigned topic lacked its source. The only unavailable artifact is the original project ZIP with helper modules beyond the printed listings; its exact consequence is nil for this volume because every function the core path needs is reproduced in Listings 1-3, 1-4, 1-5 and 4-2, and the stylized adapters are documented with interfaces and defaults in G05-07. Unresolved items are: the r147 introduction date of anisotropy (present in r187, verified; the date is not asserted); TSL triplanarTexture's exact signature (export verified present in r187; signature to confirm at implementation); three-gpu-pathtracer@0.0.31 compatibility (source candidate claims, not verified here). No technique on the core path depends on an unresolved item.

### G05-08.3 Skill extraction index

The index maps user intent to the chapter that answers it, the reusable functions defined in this guide, the decision rules to apply, and the recovery path when a shot fails. An agent can load only the referenced sections; function names are unique across the guide.

| Intent | Chapter | Functions / listings | Decision rule | Failure recovery |
| --- | --- | --- | --- | --- |
| Classify a surface, pick parameters | G05-02 | Table 2-1; recipe A sections | Measured constants copied; percepts tuned under G05-05.1 | Re-run Table 5-1 attribution |

#### Original Guide Page 47

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 44 -->

| Intent | Chapter | Functions / listings | Decision rule | Failure recovery |
| --- | --- | --- | --- | --- |
| Generate channels in code | G05-01.4-1. 6 | hash2/valueNoise2/seamlessFbm/warp edFbm; heightToNormalData/packOR M/boxBlur/bakeFieldToDataMap | One field model; baked-exact policy; tags per Table 1-2 | Table 8-1 build-time rows |
| Map without UVs / fix seams | G05-01.2-1. 3 | triplanarMaterial (Listing 1-1) | Hero surfaces: projections + welded seams; code-built or deforming: triplanar local space | Stretch report V3.4; seam rebuild |
| Light/expose for material inspection | G05-01.8-1. 9 | fitSunBox/applySunFit/bakeRadiance/ makeHDR/installLegacyIBL/makeRast erRig (Listing 1-5) | Fit shadows to shot bounds; calibrate with gray card; one tone map; env matches story | Table 5-1 lighting rows |
| Add believable wear | G05-03 | hingeField pattern (Listing 6-1); STREAM seeds | Cause per mask; correlate physics-linked channels; band &gt;= 2 texels | G05-03.4a/b fixes |
| Named recipe delivery | G05-04 | Listings 4-1..4-3 | Recipe A defaults when brief underspecified; state the defaults | Recipe E error lists |
| Attribute a visual fault | G05-05 | addReferenceSet/setShot (Listing 5-1) | Change one subsystem per iteration; broad/grazing/back protocol | Table 5-1 remedy column |
| Three-state object (new/handled/weathered) | G05-06 | bakeHingeMaps/bindHingeMaterial/bu ildHingeScene (Listings 6-1, 6-2) | States = age parameter sets on one field model; identical rig for comparison | Monotone dose check (G05-03.6) |
| Stylized render request | G05-07 | toonGradient (Listing 7-1); G05-07.2-3 selection table | Label as non-photoreal; one outline technique; verify profile compatibility | Renderer profile discipline |

Table 8-3: Skill extraction index.

Sample task with expected decision sequence. Brief: 'A 40 cm cast-iron garden tap, decades outdoors, shown close-up in rain - make it real.' Expected sequence: (1) classify: bare cast iron with oxide layers and mineral staining - metalness where bare, dielectric oxide elsewhere (G05-02.2/2.3); (2) scale: 400 mm object, hero close-up, so bands 0.5-8 mm, texels/mm from the hero map width; (3) mapping: cast geometry, code-built - triplanar local or cylinder/planar mix for the spout (G05-01.2/1.3); (4) fields: rust nucleation at fittings (water retention), rain streaks down the body (flow + gravity), polished handle top (touch - wiped by use), limescale zones (porous deposits) (G05-03.2/3.3); (5) channels: rust mask drives metalness 1 to 0 + roughness up + oxide albedo; wet mask darkens and halves roughness while raining (dose curve in frame index) (G05-03.5/3.6); (6) lighting: outdoor preset, sky env baked, key fitted, rain-darkened exposure, Neutral vs ACES checked on the saturated rust (G05-01.8); (7) diagnosis: grazing shot must show the oxide's high roughness killing the iron F0 shine; back lighting must show rain film (G05-05.1); (8) acceptance: determinism byte-compare, color-space inventory, wrap-difference test (G05-01.6). Each decision cites its section; none requires another document.
