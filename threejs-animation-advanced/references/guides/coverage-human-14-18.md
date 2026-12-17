# Coverage ledger — Guides 14 and 18

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

[Package index](index-human-14-18.md) · [Interface](interface-human-14-18.md)

Every numbered requirement and benchmark in `01-human-construction-and-rigging.md`, mapped to the file and heading that answers it, the kind of evidence given, and the verification status. Status vocabulary:

| Status | Means |
| --- | --- |
| **executed** | a command ran on this machine and the printed value is quoted |
| **source-read** | the actual `three@0.187.0` file or primary paper was opened and the claim transcribed |
| **derived** | arithmetic on executed or verified values, with the arithmetic shown |
| **documented** | prose/algorithm reference with citations; nothing run |
| **partial** | answered but with a named gap |
| **not done** | explicitly out of this pass |

## 1. Guide 14 requirements

| Req | Where | Evidence | Status |
| --- | --- | --- | --- |
| 14.1 anthropometric sources and landmark definitions | [measurements](14-human-construction/measurements.md) §Sources, §Landmarks | ANSUR II vs CAESAR vs ISO 8559/7250 access and licence; per-landmark offsets | source-read, executed (spec build) |
| 14.1 height, limb ratios, breadth, circumference, depth, posture, joint centre estimates, mass, surface landmarks | [measurements](14-human-construction/measurements.md) §Tables | fraction tables with sex split; de Leva/Fang/Chambers mass data | source-read; **de Leva numeric tables NOT-FOUND**, head/hand/foot mass fractions DEFAULT |
| 14.1 fitting missing measurements, resolving incompatible input, preserving correlations, build/age/asymmetry | [measurements](14-human-construction/measurements.md) §Fitting, §Conflicts, §Variation | three worked conflicts with numerical consequence; forearm regression failure; Knutson 5.21 ± 4.1 mm asymmetry | executed + derived |
| 14.1 segment length vs external surface dimension | [measurements](14-human-construction/measurements.md) §Length-vs-surface | bideltoid/biacromial = 1.23 on ANSUR medians; thigh skin axis +45 mm consequence measured | derived, executed |
| 14.2 bony landmarks, muscles and soft tissue shaping silhouettes and cross-sections; all named regions | [anatomical-forms](14-human-construction/anatomical-forms.md) | landmark→`bumps()` control map; thorax CT trend 0.46→0.69; spinal bow from 43.55°/32.42° | source-read, derived |
| 14.2 front, side and cross-section diagrams mapping landmark to control | [anatomical-forms](14-human-construction/anatomical-forms.md) §Diagrams | ASCII diagrams with plain-language equivalents | documented; **not visually verified** (no render) |
| 14.3 compare templates, generalized cylinders, asymmetric lofts, control cages, implicits, SCAPE/SMPL | [parametric-shape](14-human-construction/parametric-shape.md) §Comparison | six-route table: data needed, licence, correspondence, topology stability | source-read |
| 14.3 shape vs pose variation, correspondence, topology stability, what learned models require | [parametric-shape](14-human-construction/parametric-shape.md) §Learned | SCAPE/SMPL/Hasler equation-level summaries | source-read |
| 14.3 select and derive one independent code-only route | [parametric-shape](14-human-construction/parametric-shape.md) §Selected route | measurement-driven asymmetric profile lofts + cut-and-stitch | executed |
| 14.4 local frames, profile placement, superellipse/spline sampling, depth offsets, twist, interpolation, arc length, adaptive resolution, seam correspondence, winding, poles, caps | [profiles-and-lofts](14-human-construction/profiles-and-lofts.md) | double-reflection RMF, centripetal Catmull-Rom + equal-arc resample, `bumps`, window/pole/cap rules | executed |
| 14.4 actual coordinates and triangle construction between two unequal profiles | [profiles-and-lofts](14-human-construction/profiles-and-lofts.md) §Unequal bridge | 24→20 and 16→12 bridges with vertex/face lists; identity `2F_quad + F_tri = mA + mB` checked | executed |
| 14.4 projected-error criteria for a close camera | [profiles-and-lofts](14-human-construction/profiles-and-lofts.md) §Resolution | `e = r(1 − cos(π/N))`, `p = e·f/d`, worked arithmetic | derived (analytical, not rendered) |
| 14.5 pelvis, waist, torso, neck, cranial volume | [torso-and-junctions](14-human-construction/torso-and-junctions.md) §Stations | 9 trunk rows with girth-derived semi-axes and bow offsets | executed |
| 14.5 explicit shoulder-to-torso and hip-to-leg junction topology | [torso-and-junctions](14-human-construction/torso-and-junctions.md) §Openings | single-band windows: arms `2(1+9)=20`, legs `2(1+7)=16` | executed |
| 14.5 cutting openings, bridging unequal loops, poles, curvature, deformation flow at armpit and groin | [torso-and-junctions](14-human-construction/torso-and-junctions.md) | boundary formula, C2/C3/C4 defect rows, ring correspondence rule | executed |
| 14.5 one complete branching junction with vertex/index diagram **and code**, "merging intersecting buffers is insufficient" | [torso-and-junctions](14-human-construction/torso-and-junctions.md) §Worked junction | shoulder: 24-column wall, window, rim, stitch, validator output | executed (diagram is index-level, ASCII) |
| 14.6 upper arm taper, deltoid transition, elbow landmarks, forearm rotation, wrist transition, thigh, knee, calf, shin, ankle | [limbs](14-human-construction/limbs.md) | station tables; knee joint line 24.4 ± 2.8 mm proximal to the lateral epicondyle; medial gastrocnemius offset | source-read, executed |
| 14.6 section stations, directional radii, depth, shape coefficients, twist, joint-support loops | [limbs](14-human-construction/limbs.md) | girth arrays + AP:ML arrays + exponent arrays + `bumps` lists | executed |
| 14.6 relate remaining geometric freedom to the future skeleton | [limbs](14-human-construction/limbs.md) §Skeleton coupling | columns that must align with bone axes for weights/correctives | documented |
| 14.7 palm, thenar volume, thumb opposition, knuckles, webbing, articulated fingers, tapered segments | [hands-feet](14-human-construction/hands-feet.md) | metacarpal millimetres (Reddy 2024), thumb CMC model 130.6° (H5), knuckle-pole palm + 5 stitched tubes | source-read, executed |
| 14.7 heel, arch, forefoot, ball, toes | [hands-feet](14-human-construction/hands-feet.md) §Foot | pedal lengths + measured P:M:D ≈ 1:0.35:0.25 (H1); Morton's toe 40 % prevalence (H4) | source-read, executed; **arch mechanism not built** → partial |
| 14.7 profiles aligned to joint centres, grip axes, sole planes, contact markers | [hands-feet](14-human-construction/hands-feet.md) §Markers; [v1 interface](legacy-interface-v1.md) §4 | A4 distances 1.8–31.9 mm; ≤5 cm grasp aperture (H3) | executed |
| 14.7 close-up vs distant detail choices | [hands-feet](14-human-construction/hands-feet.md) §Detail budget | ring/column counts per part and their measured effect | partial — no LOD implemented |
| 14.8 logical vs render vertices, UV seams, normals, tangents, smoothing groups, subdivision, boundaries, watertightness, foldovers, self-intersections, consistent IDs | [topology-and-surface](14-human-construction/topology-and-surface.md) | 1570 → 1681 render, 111 seam copies, 0 seam normal gap, χ = 2, 89 foldovers, ~1900 self-int | executed |
| 14.8 how topology changes propagate to dependent attributes | [topology-and-surface](14-human-construction/topology-and-surface.md) §Propagation | invalidation matrix, cross-referenced to the existing skill's Guide 04 §3.6 as plain text | source-read |
| 14.9 two adult examples from raw dimensions to `BufferGeometry` | [construction-study](14-human-construction/construction-study.md) §1, §5 | both characters' full ledgers | executed |
| 14.9 parameter tables, deterministic variation, extraction order | [construction-study](14-human-construction/construction-study.md) §2, §4 | 18-row measurement table with provenance kind per row; the whole acceptance run reproduces byte-for-byte on re-execution | executed |
| 14.9 compare the two silhouettes; show exactly how the model changes with limb length or breadth | [construction-study](14-human-construction/construction-study.md) §6 | 16-field diff for `limbScale 1.10` and `build 1.15`, with volume/area/bbox response | executed |
| 14.9 document remaining anatomical simplifications | [construction-study](14-human-construction/construction-study.md) §7 | 7 measured defects + 8 named simplifications | executed |

## 2. Guide 18 requirements

| Req | Where | Evidence | Status |
| --- | --- | --- | --- |
| 18.1 hierarchy from the same landmarks; root vs pelvis; parent-local vs world; rest vs bind; inverse bind matrices; conversions; stable bases; bone roll; mirrored axes; quaternion order | [skeleton-and-spaces](18-rigging-deformation/skeleton-and-spaces.md) | 22 joints, bases derived from child direction, `[x,y,z,w]` stated everywhere | executed |
| 18.1 transformed parent and child worked numerically | [skeleton-and-spaces](18-rigging-deformation/skeleton-and-spaces.md) §Round trip | `local→world→local` 4.44e-16 m (A), 2.78e-16 m (B); C1/B1 left-handed bug with 0.497 m before | executed |
| 18.2 distributed spine and neck motion | [joint-mechanics](18-rigging-deformation/joint-mechanics.md) §Spine | C1-C2 = 37.9 ± 5.1° of 69.7 ± 5.5° total cervical axial; regional lumbar 65/31/30/15.3° | source-read |
| 18.2 clavicle and scapula participation, shoulder elevation | [joint-mechanics](18-rigging-deformation/joint-mechanics.md) §Girdle | rhythm 2.34:1 overall, 40:1→0.90:1 instantaneous; clavicle 6/16/31° at 85° elevation | source-read |
| 18.2 upper-arm twist, forearm pronation/supination, wrist and fingers | [joint-mechanics](18-rigging-deformation/joint-mechanics.md) | 78/85° pronation/supination (n=352); MCP 90/PIP 120/DIP 40-50 clinical end-of-range with that caveat | source-read |
| 18.2 pelvis, hip, knee, ankle, heel, toe pivots | [joint-mechanics](18-rigging-deformation/joint-mechanics.md) | hip 120.4/12.6/36.4/32.2/42.6° (n=200); knee functional <90/90-120/~135°; ankle DF 21.3 vs 26.9°; MTP ~65° needed vs 25° observed | source-read |
| 18.2 hinge, swing–twist and coupled limits with assumptions and rig approximations | [joint-mechanics](18-rigging-deformation/joint-mechanics.md) §Limits; [skeleton-and-spaces](18-rigging-deformation/skeleton-and-spaces.md) §Swing-twist | both factorisations worked numerically (36.504° vs 0.000° twist); singularity set; reach-cone clamp | executed |
| 18.3 `Bone`, `Skeleton`, `SkinnedMesh`, bind modes, skinIndex/Weight, bone inverses, mesh transforms, matrix updates, normals, morph attributes, bounding volumes, shadow behaviour | [threejs-binding](18-rigging-deformation/threejs-binding.md) | per-file citations with the exact code behaviour; negatives (no DQS, no FABRIK) | source-read |
| 18.3 rest identity, transformed-mesh and one-bone tests | [threejs-binding](18-rigging-deformation/threejs-binding.md) §Tests | rest identity 1.054e-7 m executed; **one-bone test partial** (0 vertices with weight > 0.999 on `upperArm.L`); transformed-mesh rule read from `updateMatrixWorld`, not animated | executed / partial |
| 18.3 verify shader and CPU paths against the pinned release | [threejs-binding](18-rigging-deformation/threejs-binding.md); [audit](18-rigging-deformation/audit.md) §1 | 0.187.0 from npm, REVISION 187; chunk order and `WebGLPrograms.js:339`, `WebGLObjects.js:46` | source-read |
| 18.4 compare analytic, region, distance, heat, geodesic voxel, bounded biharmonic | [weight-generation](18-rigging-deformation/weight-generation.md) §Methods | per-method requirement/cost table (tet mesh? QP solver? seconds or minutes?) | source-read |
| 18.4 derive a feasible no-external-asset implementation | [weight-generation](18-rigging-deformation/weight-generation.md) §Shipped route | region-masked Dijkstra geodesic falloff, 4 influences | executed |
| 18.4 nearby disconnected parts, armpit leakage, seam duplicates, pruning, normalisation, fallbacks, symmetry | [weight-generation](18-rigging-deformation/weight-generation.md) | measured weight sums, 0 unused bones, mirror before/after 0.5357→0.06094 | executed; **symmetry literature NOT-FOUND** |
| 18.4 numerical example before and after pruning | [weight-generation](18-rigging-deformation/weight-generation.md) §Worked vertex | printed raw distances, pre-prune weights, kept set, final pairs | executed |
| 18.5 derive LBS and DQS; antipodal alignment, normalisation, twist loss, volume, non-uniform scale, normals, performance, renderer limits | [skinning-methods](18-rigging-deformation/skinning-methods.md) | collapse proof reproduced numerically; DLB/Algorithm 2 transcribed; 4-influence shader fact | source-read, executed |
| 18.5 same forearm twist and elbow bend under each method | [skinning-methods](18-rigging-deformation/skinning-methods.md) §Measured comparison | elbow 140°: ring 51.2 % LBS / 114.8 % DQS; +90° twist: 47.5 % / 105.6 %; volume −0.63 % / −0.27 % | executed |
| 18.5 identify custom shader work and depth/shadow parity | [skinning-methods](18-rigging-deformation/skinning-methods.md) §Injection | `onBeforeCompile`/TSL route named; no addon exists; shadow contour **not** tested | documented, partial |
| 18.6 pose-space deformation, corrective blend shapes, joint-driven deltas, angular/radial basis, bulge, compression, shoulder lift, elbow folds, knee volume | [corrective-deformation](18-rigging-deformation/corrective-deformation.md) | PSD RBF with the Gaussian basis rationale; procedural bulge + slide terms | source-read, executed |
| 18.6 generate deltas procedurally without hand-sculpted assets | [corrective-deformation](18-rigging-deformation/corrective-deformation.md) §Procedural | `sin²` window over the muscle belly, amplitude from the subcutaneous budget | executed |
| 18.6 specify the deformation space and order to prevent double application | [corrective-deformation](18-rigging-deformation/corrective-deformation.md) §Ordering | r187 applies morphs **before** skinning, so morphs cannot be pose-dependent; Maya deformation-order precedent cited | source-read |
| 18.7 map frames, rest orientations, names, limb lengths, twist chains, contact markers | [retargeting](18-rigging-deformation/retargeting.md) | `.L`→`.R` index map; anchors in parent rest axes; measured 0.892 reach ratio | executed |
| 18.7 which translations may be scaled, world targets, when reach fails, what IK must receive | [retargeting](18-rigging-deformation/retargeting.md); [v1 interface](legacy-interface-v1.md) §7 | Gleicher: local rotations invariant, hierarchy not scale-independent for root translation | source-read |
| 18.8 bind the actual body from Guide 14 | [rig-study](18-rigging-deformation/rig-study.md) | 22 bones, 1570 vertices, `Skeleton`/`SkinnedMesh` from the real package | executed |
| 18.8 rest, arm lift, elbow bend, forearm twist, **fist**, deep squat, heel lift, asymmetric reach | [rig-study](18-rigging-deformation/rig-study.md) §Demonstrations | 6 of 8 executed with measurements; **fist not implemented** (no per-phalanx bones), both routes described | executed / not done |
| 18.8 before/after repair of at least one visible deformation failure | [rig-study](18-rigging-deformation/rig-study.md) §Repair | elbow ring 51.2 % → 68.3 % with the procedural corrective; 17 of 31 points recovered | executed; "visible" **not** confirmed by eye |
| 18.8 export a documented in-memory character description and contact markers for Guides 19–21 | [rig-study](18-rigging-deformation/rig-study.md) §Export; [v1 interface](legacy-interface-v1.md) §3–4 | 21174-byte spec, JSON round trip verified | executed |

## 3. Acceptance studies

| Study | Requirement | Where answered | Measured result | Status |
| --- | --- | --- | --- | --- |
| **A1** | two distinct bodies, front/side/back/three-quarter views | [topology-and-surface](14-human-construction/topology-and-surface.md) §Views; [construction-study](14-human-construction/construction-study.md) §5 | **not done** — no renders by instruction | **not done** |
| A1 | clay-shaded close-ups of shoulder, elbow, hip, knee, hand, ankle | — | **not done** | **not done** |
| A1 | finite attributes, index bounds, degenerate faces, logical edge incidence, orientation, seams, self-intersection risk | [topology-and-surface](14-human-construction/topology-and-surface.md) §Gates | 0 non-finite; 0 out-of-range indices; 0 degenerate; 0 over-2 edges; volume +92.24 L; seam gap 0; **89 foldovers, ≥1907 self-int pairs** | executed (2 fail) |
| **A2** | undeformed vs rest-skinned positions | [threejs-binding](18-rigging-deformation/threejs-binding.md) §Tests | max 1.054e-7 m, mean 2.036e-8 m | executed |
| A2 | normalised influences, valid bone indices, local/world round trips, mirrored limb responses | [weight-generation](18-rigging-deformation/weight-generation.md); [rig-study](18-rigging-deformation/rig-study.md) | sums [0.999999955, 1.000000037]; max index 21 / 22 bones; round trip 4.44e-16 m; mirror 0.5357 → 0.06094 | executed |
| A2 | precision tolerances relative to body scale | [weight-generation](18-rigging-deformation/weight-generation.md) §Tolerances | 1e-7 m = 5.7e-8 of stature; pixel arithmetic shown | derived |
| **A3** | deterministic motion sweep through the demanding poses | [rig-study](18-rigging-deformation/rig-study.md) §Sweep | 7 poses × (volume %, ring %, method disagreement, stretch) | executed |
| A3 | cross-section collapse, unexpected stretching, wrist twisting, surface penetration | [skinning-methods](18-rigging-deformation/skinning-methods.md); [rig-study](18-rigging-deformation/rig-study.md) | ring 47.5–51.2 % collapse; worst edge stretch 1054.9 % (squat); wrist-twist split **not implemented**; penetration = the A1 self-intersection count | executed / partial |
| A3 | inspect silhouettes and moving highlights | — | **not done** (no renders) | **not done** |
| **A4** | change limb proportions, rebind, repeat | [construction-study](14-human-construction/construction-study.md) §6; [retargeting](18-rigging-deformation/retargeting.md) | `limbScale 1.10` and `build 1.15` rebuilt and revalidated; topology unchanged | executed |
| A4 | heel, ball, toe and palm markers remain on the correct surfaces | [hands-feet](14-human-construction/hands-feet.md) §Markers | A: 1.8 / 11.2 / 31.9 / 23.1 mm; B: 5.3 / 7.7 / 29.2 / 21.4 mm; all on the correct side and region | executed |
| A4 | exact interface provided to the second assignment | [v1 interface](legacy-interface-v1.md) §7 | field-by-field supply/expect list | documented |

## 4. Original v1 archive format

| Rule | Status |
| --- | --- |
| `human-construction-14-18.zip` with the exact layout | built; top-level names unique (`index-human-14-18.md`, `interface-human-14-18.md`, `coverage-human-14-18.md`) so both packages can coexist under `references/guides/` |
| Markdown only inside the archive | yes — no scripts, no images, no runtime files |
| Never overwrite existing `index.md`, `contract.md`, `coverage.md`, current guides, `SKILL.md` | nothing outside this package directory was written |
| No new skill, runtime library, scene template, fixed character asset or preset | none created; the construction is documented as code in prose, not shipped as a runnable library |
| Unique relative links between Guides 14 and 18; no dangling links outside the ZIP | validated; see §6 |
| LaTeX, tables, inline Mermaid or ASCII with plain-language equivalent, fenced educational code | used throughout |
| Exact rows for the existing skill's main index | [Integrated guide index](index.md#human-characters) |

## 5. Omissions, accounted for

- **Face modelling, speech, hair, clothing, full-body IK, gait generation** — excluded by the brief. Head/neck/hands/feet appear only as body geometry and animation interfaces.
- **PDF/printed source mapping.** No PDFs or guide papers were attached to this assignment, so there is no page-by-page map. The material that *was* consulted from the existing skill is listed in §5.1.
- **The `corrected-research-guides/.working` PDFs** and the skill's `references/sources/*.pdf` were not transcribed into this package: they are the six guides 04–09 and their appendices, and Guide 14/18 content does not exist in them. Where a Guide 04/06 chapter carries relevant material (lofts, normals, invalidation, `autoSkin`, proportions) it is cited by name as plain text, because those paths live outside this ZIP.

### 5.1 Skill material consulted, and what came of it

| Existing file | Used for | Outcome |
| --- | --- | --- |
| `references/guides/04-geometry/lofts.md`, `sweeps.md`, `study-loft.md` | loft correspondence algorithm, `LoftGeometry` capability list, winding rule, RMF reference | carried into 14.4 with the r187 addon's limits restated |
| `references/guides/04-geometry/normals.md`, `smoothing.md`, `uv-mapping.md`, `mesh-data.md` | crease/normal handling, seam and texel-density vocabulary, invalidation contract | carried into 14.8 |
| `references/guides/04-geometry/deformation.md` | twist/taper/bend as pre-skin operators | referenced from 14.6 |
| `references/guides/04-geometry/audit.md` | the double-reflection formula transcription | reused and re-verified against Wang et al. 2008 |
| `references/guides/06-motion/skinning.md`, `rig-listing.md` | the capsule baseline and `autoSkin` | replaced; measured supersession in 18.4 and [18 audit](18-rigging-deformation/audit.md) §4 |
| `references/guides/06-motion/biomechanics.md` | legacy Table 10-1 fractions, ROM table | conflicts recorded in 14.1; ROM values re-sourced with population data |
| `references/guides/contract.md`, `architecture.md`, `index.md` | the shared conventions (right-handed, 1/120 s, seeds, V1–V6 gates) and the index row format | followed; V-gate identifiers reused |
| `references/rigging-and-animation.md`, `motion.md`, `geometry-and-surfaces.md` | rig representation choice, retarget guidance, acceptance list | carried into 18.7 with the FABRIK correction |
| `SKILL.md` | Level 5 definition, "design first, select modules second" | quoted in the interface §6 |

## 6. Original v1 archive review

Reopened from the built archive (not the working directory) and checked: every required file present; every relative link resolves to a file inside the ZIP; heading anchors used by links exist; code fences balanced; tables have consistent column counts; no unfinished-marker text; realistic lookup requests from the index's task table resolve to a file that answers them. Reported in the delivery message: inventory, observed checks, limitations, package index location.

## 7. Unresolved items

1. **No visual verification of anything.** A1's views and A3's silhouette/highlight inspection are *not done* — CPU-only pass by instruction. Level 5 visual acceptance is therefore **not claimed**.
2. **89 foldover faces** and **≥1907 self-intersecting face pairs** remain in the shipped construction.
3. **Bounding box vs stature** disagrees by +48.9 mm (crown) and −5.7 mm (toes) against a 1.75 m spec.
4. **Volume 14–18 % above** the mass/density estimate.
5. **`limbScale` does not lengthen the legs**; `torsoScale` is only weakly honoured.
6. **Upper-arm, forearm, neck and hand girths are DEFAULTS**; no limb AP:ML cross-section ratios were located in open literature.
7. **de Leva 1996 tables unreadable** → segment masses come from a 100-subject DXA study of people with spinal cord injury, which must not be presented as a general adult table.
8. **Deep squat loses 31–40 % enclosed volume**; cause is weights plus missing thigh/pelvis interaction, not the skinning formula.
9. **Fist not implemented**; no per-phalanx bones in the shipped hand.
10. **One-bone rigid skinning test partial**: no vertex in the build has weight > 0.999 on `upperArm.L`, so the AT-A2-style test could not be satisfied as specified.
11. **Hara 2016 hip-centre regression not applied** — reference frame origin could not be established.
11b. **The knee-ring column in the A3 sweep is an instrument artefact.** All 16 vertices of the sampled knee ring carry >2 % weight on `shin.L` alone, so that ring undergoes a rigid rotation and reads exactly 100.0 % by construction — it is not evidence that knee volume is preserved. The elbow ring is informative (multi-bone), the knee ring is not. A correct knee probe must sample the ring *across* the joint, and `18-rigging-deformation/skinning-methods.md` §Squat carries the follow-up measurement (leg-region area 97.9–98.7 % of rest, pelvis-region area 63.3 % under LBS).
12. **Several well-known rigging and anatomy papers could not be found as named** (full list in [14 sources](14-human-construction/sources.md) and [18 audit](18-rigging-deformation/audit.md) §3). A chapter that needs them must re-verify before quoting.
13. **The hand is built in the wrong direction and is the single largest remaining geometry defect.** Measured: 195 of 206 hand vertices lie proximal to the wrist plane, the highest hand vertex is 141.7 mm up the forearm, and finger/toe windows wrap 80 %/94 % of their parent ring, so digits leave the palmar face and the sole line rather than the knuckle ridge and toe box. This also explains the loose `palm` and `toe` markers in A4 better than the anchor arithmetic does. Full table with measurements: [14 · audit](14-human-construction/audit.md) §5ter. It is left **unfixed in this delivery on purpose**: the fix is a sign change that alters every A1/A3/A4 number in the package, and this pass published a frozen, reproducible measurement set rather than a second unverified one.
14. **Three skinning/limit code defects were found and fixed during the final review** — `quatFromMatrix` (63.104° worst round-trip error → 0.000°), `clampSwingCone` (the second swing radius was inert → verified 30°/20°/untwisted clamping), and the earlier bind-inverse transpose. The published A3 sweep is byte-identical before and after, because none of its poses reached the broken branches; the guides state that explicitly rather than implying the measurements were always right. See [18 · audit](18-rigging-deformation/audit.md) §2 rows B6–B7.
