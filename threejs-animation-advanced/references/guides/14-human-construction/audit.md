[Package index](../index-human-14-18.md) / [Human construction](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Corrections, technical audit and verification limits — Guide 14

**Guide 14** · audit · three@0.187.0 · executed 2026-12-16 → 2026-12-17

This is the record of what was checked, how, what broke, and what is still open. Corrected advice lives at the point of use in the topic files; this file is the ledger behind it.

## 1. Environment and how the numbers were produced

| Item | Value |
| --- | --- |
| Node | v24.15.0 |
| npm | 11.12.1 |
| three | 0.187.0 installed from npm into the workspace; `require('./node_modules/three/package.json').version` → `0.187.0`; `import('three').then(t => t.REVISION)` → `187` |
| Platform | Windows 10.0.26300 x64, Git Bash shell |
| Check type | **CPU only.** Geometry, topology, weights and skinning were computed and measured. |
| Renders | **None.** No frame was produced, opened or inspected in this pass, by instruction. Every statement about appearance is a measured geometry quantity or a labelled expectation. |

Commands that produced the quoted numbers, run from the scratch directory that held `src/` and `tests/`:

```bash
node --check src/core.mjs            # syntax
node tests/window_stitch.mjs         # minimal cut + tube on a closed surface
node tests/acceptance.mjs            # A1 geometry, A2 binding, A3 deformation, A4 transfer
node tests/seams.mjs                 # logical -> render split, UV and seam report
node tests/diag.mjs                  # foldover and self-intersection breakdown by region
node tests/dqs.mjs                   # single-influence LBS vs DQS agreement
node tests/compare.mjs               # clearance repair on/off comparison
```

Expected-value discipline: a check was only accepted after it had been shown to fail on a deliberately broken input. That is not a formality here — eight of the nine construction defects in §2 were found *by* a gate that was already running, and one gate (self-intersection) was reporting "pass" while the mesh had 40 non-manifold edges because the scan skipped vertex-neighbour face pairs and the incidence test counted an open patch's legitimate boundary as a fault.

## 2. Construction defects found, with before/after measurements

All "before" values are measured on the build described, not estimates.

| ID | Defect | Symptom as measured | Cause | Repair | After |
| --- | --- | --- | --- | --- | --- |
| **C1** | Bone basis derived as `x = cross(ref, y)` | Hierarchy local→world round trip max error **0.497 m**; whole left side mirrored | `cross(ref, y)` then `cross(y, x)` yields a **left-handed** triad | Derive `z` from the projected reference, `x = cross(y, z)`, then `z = cross(x, y)`, and assert `cross(x,y) === z` | **4.60e-16 m** |
| **C2** | `cutWindow` filtered face columns without the modulo | **18** edges shared by three faces; **5** stray boundary edges | A window crossing column 0 has cell indices `21,22,23,0..4`; faces were stored with their original non-negative `c`, so cells 21–23 were not dropped while their boundary vertices were reused by the limb tube | Build the cell set through `cc = (x % n + n) % n`, matching the loop construction | 0 non-manifold edges |
| **C3** | Window band index recorded the upper ring, loop built from the lower | **25** over-2 edges, **5** boundary edges, surface not closed | `strip(..., {r: i-1})` in the palm/foot builders disagreed with `cutWindow(r0, r1, ...)`'s row lookup by one | Record `r: i` (lower ring index) in the hand and foot strips | closed surface |
| **C4** | Multi-band window (3 rows) over the pelvis | **35 orphan vertices** (22 in the `pelvis` region, 13 in `shoulder`) for the shipped arm `h=2,w=10` + leg `h=3,w=9` configuration; two leg openings merged into one hole. The count is configuration-dependent — other band/column choices measured 50, 36, 32 and 18 | Vertices in an interior ring of a rectangular window lose every incident face | Single-band windows only: `h = 1`, rim `= 2(1 + w)`; arms `w = 9` → 20, legs `w = 7` → 16 | 0 orphan vertices |
| **C5** | `bridge()` emitted 2 triangles per big-loop edge | 16→12 patch produced **28** triangles where the manifold identity requires **24** | The cell between one small edge and *k* big edges has `k+3` vertices, so it needs `k+1` triangles, not `2k` | Fan each cell over its own polygon | 16→12: **28** boundary edges = `mA+mB`, χ = 0, 0 over-2 (verified in `window_stitch.mjs`) |
| **C6** | Pole position built from vertex *indices* treated as positions | **1 non-finite vertex** (head crown), plus foot poles at garbage positions | `rings.skull[3][0][2]` reads a number's property | Take the ring centroid from `mesh.pos` first | 0 non-finite |
| **C7** | Foot sections used foot-length fractions for half-breadth | Feet ≈ 23 cm wide, forefoot crossing the midline; **foot~foot** intersections 69–75 per side | `a: footLen * 0.44` set breadth from length | Breadth from measured foot breadth scale (`a: 0.036–0.045 × height`), sole plane at y ≈ 0 | feet no longer dominant contributor |
| **C8** | `mesh.rings` never populated by the builder | Render-vertex split ratio **5.992**, **3136** degenerate UV triangles, mean texel scale 0 | The UV step reads `(row, column)` from the ring record; with none, every vertex got `u = v = 0.5` | Push each new ring into `mesh.rings` | ratio **1.0707**, **0** degenerate UV triangles, max texel scale 5.689, mean 1.383, seam normal gap **0** |

Two of these (C1, C2) are generic enough that they appear in the topic files as worked lessons rather than as changelog noise. C1 and C8 are the two that a shipped project would most plausibly publish as "looks fine" — C1 only mirrors non-vertical bones, and C8 only breaks texture authoring, which nobody checks until a material is applied.

## 3. Rejected approaches, with the measurement that rejected them

| Approach | Why it was tried | Measured outcome | Status |
| --- | --- | --- | --- |
| Legacy capsule-per-segment body (existing skill Guide 06 `rig-listing.md`) | It is the shipped teaching example and runs | 12 merged capsules, no junction topology, silhouette is the union of primitives; the brief states this fails Level 5 | **Baseline only.** Not a delivery route. |
| Radial escape march to remove limb/trunk interpenetration | 1958 self-intersecting face pairs after construction | March made it **2042** pairs and volume 89.6 → 93.9 L; a plain X-push made 1909 | **Rejected.** Kept in the tree behind `opts.clearance: 'none'` so the comparison is reproducible. The correct repair is a collar/fillet ring, not a post-hoc displacement. |
| Collar taper (extra narrow section at each limb root) | Same goal | Shifted intersections rather than removing them (bands 1.3–1.4 m appeared) | **Rejected** as ineffective at this ring count. |
| Hip joint centre from Hara 2016's published regression | It is a VERIFIED formula with 3.8–5.2 mm MAE | Applying it from the greater trochanter and from the ASIS midpoint gives centres **57 mm vs 24 mm** from the midline — a 33 mm disagreement, larger than the formula's own error | **Not applied.** The paper's pelvic reference-frame origin could not be established from the open text. Kept as a magnitude reference in `derived.haraRaw`, and the shipped hip X is a DEFAULT. |
| Stature regression `height = 111.48 + 2.261 × forearm` to derive forearm length | It is citable and gives a sane ratio at 1.75 m | Ratio forearm/upper-arm is 0.855 at 1.75 m but **0.69** at 1.60 m — outside the measured adult range, because the intercept makes the ratio stature-dependent | **Rejected as a driver.** Used only as a cross-check. Forearm is derived as a ratio instead. |
| Implicit surface + marching cubes for the whole body | Guarantees watertightness and free branching | Not implemented: it yields no edge loops, no pole placement and no UV layout; Markosian 1999 needed explicit connectivity plus Loop subdivision to get a usable control mesh, and Blender's skin modifier concedes triangles and overlaps at branch vertices | **Rejected for this route.** Discussed with its costs in [parametric-shape](parametric-shape.md). |

## 4. Corrections to sources and to prior claims

| Claim | Correction | Evidence |
| --- | --- | --- |
| "SCAPE, SIGGRAPH Asia 2005, *Shape and Content Articulated People*" | The title is *SCAPE: Shape Completion and Animation of People*, **ACM TOG 24(3):408–416, SIGGRAPH 2005**, DOI 10.1145/1073204.1073207 | Paper PDF opened |
| "SMPL, Eurographics 2015, 13768 faces" | Venue is **ACM TOG 34(6)**, DOI 10.1145/2816795.2818013 (SIGGRAPH Asia issue). 6890 vertices and 23 joints + root are stated in the paper; **the face count is not stated in the paper or in the MPI code** and must not be quoted as cited | Paper PDF and `smplx/body_models.py` opened |
| "SMPL shape space is 10 and pose space is 207 always" | 10 betas is the shipped default (`num_betas` default 10, verified in code); 207 is `9K` for K = 23 joints, so it scales with the rig | Same sources |
| FABRIK available as a Three.js addon | **Absent from 0.187.0 entirely.** `grep -rl FABRIK node_modules/three` returns nothing; `examples/jsm/animation/` contains only `AnimationClipCreator.js` and `CCDIKSolver.js` | Installed package read |
| ISB "Part II covers spine, thorax, pelvis, lower limbs" | Reversed: **Part I** (Wu 2002) is ankle, hip and spine; **Part II** (Wu 2005) is shoulder, elbow, wrist and hand | Both citations verified |
| Guide 06 Table 10-1 proportions | Kept for comparison, tagged UNVERIFIED; three values conflict with ANSUR II medians and the resolution is recorded in `spec.mjs notes.conflicts` | [14.1](measurements.md) §Conflicts |

## 5. What remains unverified in Guide 14

Stated as open items, not as caveats.

1. **No visual acceptance.** Foldovers, seam shading and silhouette were computed, never looked at. Level 5 visual quality is **not claimed** for either character.
2. **Self-intersection: 1907 non-adjacent face pairs on character A (of 54927 candidate pairs), 1892 on B.** Concentrated at the soles, the groin and where the hand rests against the forearm. Cause: limbs are stitched through single-band openings without a fillet ring, so the tube's second section still lies inside the parent wall at some columns. Repair path is named in [torso-and-junctions](torso-and-junctions.md) §Openings.
3. **89 foldover faces.** All at the trunk's waist/xiphoid transition and the pelvis/shoulder window corners — the same sites as item 2.
4. **Limb girths.** Wrist, thigh, calf, ankle and waist girths are ANSUR II medians (VERIFIED). **Upper-arm, forearm, neck and hand girths are DEFAULTS**: ANSUR II carries arm-circumference fields but the values were not extracted in this pass, and the neck/anthropometry tables behind ISO 7250-1 and ISO 8559-1 are paywalled.
5. **Cross-section ratios.** No peer-reviewed anteroposterior:mediolateral ratio was found for thigh, calf, upper arm or forearm. The shipped ratios are DEFAULTS calibrated so that circumference + ratio reproduces the measured girths. Only the thorax has a measured trend ([14.2](anatomical-forms.md)).
6. **Head and hands are simplified volumes.** The skull is a four-section egg closed by one pole with a bridged nape step; the hand is a palm loft with a knuckle pole plus five tubes stitched into the palm wall. There is no carpal architecture, no facial feature geometry (excluded by the brief), no nail, and no arch mechanism in the foot.
7. **de Leva 1996 numeric tables were not readable**, so segment mass fractions come from a DXA study of 100 adults with spinal cord injury ([10.1016/j.jbiomech.2017.01.036](https://doi.org/10.1016/j.jbiomech.2017.01.036)) — a population that must not be presented as general. Head, hand and foot mass fractions: NOT-FOUND; the shipped values are DEFAULTS and `spec.mjs` says so per field.
8. **Palm and toe contact markers are 21–32 mm from the nearest logical vertex** (A4). The heel is 1.8 mm. The tolerance budget follows palpation error ([A7] 15.8 ± 10.2 mm at the lateral malleolus), so the marker values are inside the stated budget — but the toe and palm anchors are the ones to re-derive before shipping a grip or a push-off.

## 5bis. Causal findings added after the first audit pass (each re-verified by the lead)

The §5 items said *what* was wrong. Re-running the construction with targeted probes says *why*, and two of the three causes of the volume and foldover figures are now closed rather than open:

| Finding | Measured | Consequence |
| --- | --- | --- |
| **Trunk ring stations are not monotonic in y** | ring maximum-y ladder in mm: 800.2 / 896.4 / 1058.0 / 1088.9 / **1220.2** / **1207.4** / 1338.7 / 1459.4 / 1487.4 — station 5 sits 12.8 mm *below* station 4 | The band between them folds: this is the mechanism behind the **89 foldover faces**, which cluster at exactly that waist/xiphoid transition (§5 item 1). Repair is a station ordering fix, not a smoothing pass. |
| **Superellipse exponent inflates the girth the semi-axes were solved from** | Same axes, executed perimeter: n=2 → 175.4 mm, n=2.1 → 177.0 (**+0.58 %**), n=2.3 → 180.0 (**+2.28 %**), n=2.6 → 183.9 (**+4.50 %**) | The ellipse inversion solves for a perimeter at n=2, then the profile is sampled at n>2, so every inflated section silently exceeds its measured circumference. Live at the wrist (176 → 180.6 mm) and ankle (228 → 235.8 mm). This is a real contributor to the **+14–18 % volume error** in §5 item 3, and it is scale-invariant, so it does not improve at a different height. |
| **The shipped mass fractions do not sum to 1** | `Σ joints[*].massFraction = 1.0350` | Any downstream inertia or centre-of-mass computation inherits a 3.5 % bias, and head/hand/foot entries have no cited support (§5 item 7). |
| **`notes.skinThicknessBudget` stores raw skinfolds, not the halved value its own `src` string claims** | stored `triceps 0.0126` against Davidson's 12.6 mm *skinfold* → adipose ≈ 6.3 mm, ≈ 5.3 mm after dermis | The bulge amplitudes in 18.6 are justified against a budget 2× too large. The field is labelled `kind: V`, which is now known to be wrong for that transformation. |
| **Landmarks and the lofted surface are not reconciled on the anterior midline** | Executed probe: **0 mesh vertices within ±25 mm of the `sternalNotch` height at \|x\| < 0.05**; the xiphoid row has 82 nearby vertices but none inside that band either | The `landmarks` block of `CharacterSpec` is currently an independent derivation from the same fractions, not a set of points read off the finished mesh. A consumer that attaches a prop or a contact to `sternalNotch` will not find skin there. Either project landmarks onto the mesh after construction, or assert the nearest-vertex distance for every landmark the way 14.7 does for the four contacts. |
| **Isometry across sexes is not symmetric** | Derived from ANSUR medians: station heights within **1.3 %**, but hip girth **+8.04 %**, bicristal **+6.76 %**, biacromial **−5.07 %** when a female table is scaled to a male by stature alone | Fitting the missing sex from height only is acceptable for stations and unacceptable for girths and breadths. |

**Correction to my own earlier text.** §5 item 3 recorded the volume overshoot as unexplained. It is now partly explained: exponent inflation (§5bis row 2), non-monotonic stations inflating a folded band, and the trunk rings alone enclosing **≈58 L of the 92.24 L**. Residual: ANSUR's chest breadth/depth/girth triple is internally inconsistent — for the measured breadth the maximum possible perimeter is `2πa = 905 mm` against a stated girth of 1053 mm — so the adopted chest section is **+23.9 %** in both dimensions. That is a source-data problem, not a code problem, and it should be resolved by taking two of the three measures and deriving the third.

## 5ter. Hand and foot defects found while documenting 14.7 and 14.8 (all executed)

These were discovered by the writer of those chapters probing the build, not by me while constructing it. They are more serious than the §5 items because they change what the hand and foot actually are, and they are **open** — unlike the §2 defects, no fix has been applied, because a fix changes every A1/A3/A4 number in this package and this pass was CPU-only with a frozen measurement set.

| Finding | Measured | Consequence |
| --- | --- | --- |
| **The palm and digit loft direction is inverted** | section offsets use `−dir` against a `dir` that already points down the hand; **195 of 206** `handL` vertices lie **proximal** to the wrist plane, the highest hand vertex sits **141.7 mm up the forearm**, and the closest hand↔forearm pair is **6.4 mm** | The hand is built back toward the elbow rather than forward from the wrist. This, not the marker arithmetic, is why the `palm` markers land 21–23 mm from the nearest vertex and in the `armL` region on one character. Repair is a sign change in `buildHand`/`buildDigit`, then re-measure everything. |
| **Digit and toe windows wrap the parent ring** | finger windows span ~**80 %** of the palm's circumference, toe windows ~**94 %** of the forefoot's | Fingers leave the palmar face and toes grow along the sole line instead of across the toe box. `41` left-foot vertices cross the midline (x = 0). |
| **Hallux length misassigned from the source table** | `28.0 + 11.1 + 22.5` mm uses the **second** toe's middle phalanx; the great toe has none, so the correct sum is **50.5 mm** | `ballFraction` moves **0.7684 → 0.8102**, i.e. **11.1 mm** of travel in the ball-of-foot contact anchor — one of the two reasons that marker is not tighter. |
| **Part-name collision between thumb and index finger** | both are tagged `digit*0`, measured as **6 rings in one part** | Any per-part operation (region weights, mirroring, a per-digit bone, LOD) treats the thumb and index as one mesh. |
| **Mirrored feet straddle the frame's reference-swap threshold** | `foot.L` yields `|dot| = 0.9798` (no swap), `foot.R` `0.9811` (swap), and the thigh rest rotations straddle 180° (182.50° / 177.50°) | The `> 0.98` guard in `frameFromY` picks a different roll reference for the two sides, so left and right feet are built with different local frames. This is the same class of bug as §2 C1 — a handedness/roll convention that only bites on the mirrored side. |

**Also verified against the installed r187 source, and relevant to anyone who welds this mesh into a scene:** calling `computeVertexNormals()` after the seam split **silently re-breaks the seam normals** (measured gap returns to **1.69** across the 111 duplicated vertices), and `computeMikkTSpaceTangents()` **de-indexes** the geometry from 1681 to 9408 rows (70.9 KiB → 441.0 KiB). Both are documented in [topology-and-surface](topology-and-surface.md) with the source references.

## 6. Reproducing the ledger

```bash
cd <workspace>/_scratch_h1418
node tests/acceptance.mjs > out_acceptance.txt   # A1-A4, ~40 s
node tests/seams.mjs                             # seam and UV statistics
node tests/diag.mjs                              # defect breakdown by region and height band
node tests/compare.mjs                           # clearance on/off comparison (~2 min)
```

The scripts import from `src/` and expect `node_modules/three` at 0.187.0. `out_acceptance.txt` is the file the topic chapters quote; if you re-run and a number differs, the chapter is stale and the chapter is wrong until it is updated.
