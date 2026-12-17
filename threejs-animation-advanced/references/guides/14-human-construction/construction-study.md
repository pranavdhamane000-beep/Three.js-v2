[Package index](../index-human-14-18.md) / [Human construction](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Construction study: two adults, raw dimensions to BufferGeometry

**Guide 14** · Topic 14.9 · End-to-end worked implementation

**Read when** you want the whole construction wired — the parameter tables, the extraction order, both characters, and exactly what changes when a limb gets longer or a torso gets broader. This is the file that ties 14.1–14.8 together; it deliberately re-derives nothing and links instead.

**Required inputs** a height, a sex, a seed, and optionally `limbScale`, `torsoScale`, `build`, `asymmetry`.
**Expected outputs** one `CharacterSpec` ([interface §3](../legacy-interface-v1.md)), one welded closed `LogicalMesh`, one `BufferGeometry` with `position`/`normal`/`uv`/`skinIndex`/`skinWeight`, and a measured acceptance ledger.
**Prerequisites** [14.1](measurements.md) … [14.8](topology-and-surface.md).
**Related** [18.8 rig-study](../18-rigging-deformation/rig-study.md) · [coverage](../coverage-human-14-18.md) · [audit](audit.md)

> **Correction warning.** Every number below was produced by executing the construction on this machine (Node v24.15.0, `three@0.187.0`), not by writing down what the model should look like. Where a value is a DEFAULT it is tagged. Where a defect survived, it is listed in §Remaining defects rather than omitted. **No image was inspected in this pass.**

---

## 1. The two characters

| | Character A | Character B |
| --- | --- | --- |
| Role in the contract | integration example | "meaningfully different limb-to-torso ratios" |
| `seed` / `sex` / `height` | 1418 / M / **1.75 m** | 2027 / F / **1.60 m** |
| `massKg` | 78 | 58 |
| `limbScale` / `torsoScale` / `build` | 1 / 1 / 1 | **1.10** / **0.90** / **0.92** |
| Frame rate for consumers | 30 fps | 30 fps |

## 2. Parameter table, as built

Values printed by the executed build. `kind`: V = VERIFIED source, D = DERIVED, X = DEFAULT, U = UNVERIFIED legacy.

| Measurement | A (m) | B (m) | kind | Source |
| --- | ---: | ---: | :--: | --- |
| `acromialHeight` | 1.4349 | 1.3107 | V | ANSUR II ratio 0.820 M / 0.819 F |
| `trochantericHeight` | 0.8964 | 0.8305 | V | 0.512 / 0.519 |
| `iliacCrestHeight` | 1.0588 | 0.9771 | V | 0.605 / 0.611 |
| `lateralMalleolusHeight` | 0.0728 | 0.0620 | V | 0.042 / 0.039 |
| `kneeJointLineHeight` | 0.4929 | 0.4539 | D | leg length × 0.51 split (X) + malleolus height |
| `upperArmLength` | 0.2972 | 0.2988 | V | 0.1698 × height × `limbScale` |
| `forearmLength` | 0.2541 | 0.2555 | D | 0.855 × upper arm |
| `thighLength` | 0.4036 | 0.3766 | D | trochanteric − knee line |
| `shankLength` | 0.4201 | 0.3919 | D | knee line − malleolus |
| `biacromialBreadth` | 0.4138 | 0.3592 | V | 0.236 / 0.224 |
| `bideltoidBreadth` | 0.5075 | 0.4428 | V | 0.290 / 0.277 |
| `waistCircumference` | 0.9343 | 0.7713 | V × `build` | 0.5336 / 0.5239 |
| `hipCircumference` | 1.0141 | 0.9216 | V × `build` | 0.5796 / 0.6261 |
| `wristCircumference` | 0.1760 | 0.1515 | V | 0.1003 / 0.0947 |
| `handLength` | 0.1890 | 0.1728 | U | legacy 0.108 fraction |
| `footLength` | 0.2660 | 0.2432 | U | legacy 0.152 fraction |
| `headHeight` | 0.2275 | 0.2080 | U | legacy 0.130 fraction |

Derived geometry: knee line at 0.2816 × stature (A) and 0.2837 (B); heel→ball fraction 0.768 (A), 0.747 (B), from the measured great-toe phalanges 28.0 + 11.1 + 22.5 = 61.6 mm over `footLength`; hip / knee / ankle skin axes at X = 0.0580 / 0.0404 / 0.0464 (A) and 0.0530 / 0.0366 / 0.0426 (B) — the knee sits 17.6 mm medial of the hip because of the 2.5° mechanical valgus assumption, and the *thigh tube axis* is then pushed 45 mm lateral of the joint axis (see [limbs](limbs.md) and §Remaining defects).

## 3. Circumference → section, executed

The inversion is `|u/a|^n + |v/b|^n = 1` solved for the ellipse (n = 2) that has the measured perimeter, using Ramanujan II, then `b = a × (AP:ML)`. Printed by the build for character A:

| Site | Circumference | AP:ML (kind) | ML diameter | AP diameter |
| --- | ---: | :--: | ---: | ---: |
| thigh | 0.6240 | 0.85 (X) | 0.2144 | 0.1822 |
| calf | 0.3920 | 0.85 (X) | 0.1347 | 0.1145 |
| waist | 0.9343 | 0.86 (X) | 0.3193 | 0.2746 |
| chest | 1.0560 | 0.877 (D from ANSUR depth/breadth) | 0.3578 | 0.3138 |
| wrist | 0.1760 | 0.85 (X) | 0.0605 | 0.0514 |

The chest ratio is the only limb/torso AP:ML that comes from measurement (25.3 / 28.9 cm). The rest are DEFAULTS: no peer-reviewed AP:ML ratio for thigh, calf, arm or forearm was located ([audit](audit.md) §5.5). A wrong ratio at fixed circumference preserves girth and destroys silhouette, which is exactly the failure an observer reads as "the leg is round".

## 4. Extraction order

Order matters because each stage invalidates the output of the previous one.

1. **Measurements** — fractions × height, with `build` applied to girths only. Never a literal.
2. **Landmarks** — surface points in world/mesh space, right-handed with +Z forward and the v1 label L on −X. [Convert sides](../construction-integration.md) for v2, where anatomical left is +X.
3. **Joint centres** — from landmark heights plus the mechanical-axis derivation; the Hara 2016 regression is computed and recorded in `derived.haraRaw` but **not applied** ([audit](audit.md) §3).
4. **Local rest transforms** — `localTranslation` in the parent's axes, `localRotation` as the parent→child basis rotation, `[x,y,z,w]`. Assert `cross(x,y) === z`; assert the round trip.
5. **Limits** — radians, elliptical cone + twist, per row provenance ([18.2](../18-rigging-deformation/joint-mechanics.md)).
6. **Section stations** — one per named landmark, with girth, ratio, exponent, asymmetry bumps, fore/aft depth offset.
7. **Frames** — rotation-minimising transport along the spine ([14.4](profiles-and-lofts.md)).
8. **Loft the trunk**, cap the perineum with a pole, leave the neck rim open.
9. **Cut single-band windows** for the limbs (`h = 1`, rim `= 2(1+w)`); arms `w = 9` → 20 vertices, legs `w = 7` → 16.
10. **Loft the limbs** from those rims; bridge where the ring count changes.
11. **Neck, skull, hands, fingers, feet, toes** — same primitives, same stitching.
12. **Weld → orient → validate.** BFS winding propagation from a chest seed, then global signed-volume sign; then the gates in [14.8](topology-and-surface.md).
13. **Skeleton + weights + bind** → [18.8](../18-rigging-deformation/rig-study.md).

Skipping step 12 is how a mesh ships with 18 edges shared by three faces and a "watertight: true" flag nobody printed.

## 5. Result, both characters

| Quantity | A | B | Note |
| --- | ---: | ---: | --- |
| Logical vertices | 1570 | 1570 | identical *topology*: same ring counts, same face list, different positions |
| Triangles | 3136 | 3136 | |
| Ring records | 111 | 111 | trunk 9 × 24, neck 3, skull 4, per limb 8 sections |
| Enclosed volume | **92.24 L** | **66.30 L** | vs the density estimate 78 L / 58 L — **+18 % / +14 %**, open defect §7 |
| Surface area | 2.804 m² | 2.351 m² | |
| Smallest triangle | 2.02e-5 m² | 6.75e-6 m² | |
| Median / largest triangle | 6.31e-4 / 0.01304 m² | 5.60e-4 / 0.01117 m² | |
| Manifold edges | 0 over-2 | 0 over-2 | pass |
| Boundary edges | 0 | 0 | closed |
| χ / genus | 2 / 0 | 2 / 0 | single sphere |
| Winding | consistent | consistent | 0 mismatched interior edges |
| Signed volume sign | positive after global flip | positive | flip reported in the orientation record |
| Render vertices (with seam split) | 1681 (ratio 1.0707, 111 seam copies) | — | normals averaged, gap 0 |
| UV | 0 out of range, 0 degenerate, max texel scale 5.689, mean 1.383 | — | |
| Foldover faces | 89 | 89 | **fail** §7 |
| Self-intersecting pairs | 1907 of 54927 tested | 1892 of 64423 | **fail**, and a lower bound (budget-limited scan) §7 |

## 6. Silhouette comparison and the change study

Executed on the same seed with one factor changed at a time.

| Field | base | `limbScale` 1.10 | Δ | `build` 1.15 | Δ |
| --- | ---: | ---: | ---: | ---: | ---: |
| `acromialHeight` | 1.4349 | 1.4349 | 0.0 % | 1.4349 | 0.0 % |
| `trochantericHeight` | 0.8964 | 0.8964 | 0.0 % | 0.8964 | 0.0 % |
| `kneeJointLineHeight` | 0.4929 | 0.4929 | 0.0 % | 0.4929 | 0.0 % |
| `upperArmLength` | 0.2972 | 0.3269 | **+10.0 %** | 0.2972 | 0.0 % |
| `forearmLength` | 0.2541 | 0.2795 | **+10.0 %** | 0.2541 | 0.0 % |
| `thighLength` / `shankLength` | 0.4036 / 0.4201 | 0.4036 / 0.4201 | **0.0 %** | 0.4036 / 0.4201 | 0.0 % |
| `waistCircumference` | 0.9343 | 0.9343 | 0.0 % | 1.0745 | **+15.0 %** |
| `hipCircumference` | 1.0141 | 1.0141 | 0.0 % | 1.1662 | **+15.0 %** |
| `biacromialBreadth` | 0.4138 | 0.4138 | 0.0 % | 0.4138 | 0.0 % |
| elbow Y | 1.1390 | 1.1093 | −2.6 % | 1.1390 | 0.0 % |
| wrist Y | 0.8850 | 0.8299 | **−6.2 %** | 0.8850 | 0.0 % |
| Enclosed volume | 92.24 L | 92.83 L | +0.6 % | **106.85 L** | **+15.8 %** |
| Surface area | 2.804 m² | 2.833 m² | +1.0 % | 2.943 m² | +4.9 % |
| Mesh depth (bbox Z) | 0.3748 m | 0.3748 m | 0.0 % | **0.3986 m** | +6.3 % |
| Foldovers / self-int (same budget) | 89 / 1001 | 91 / 1034 | +2 / +33 | 89 / 1129 | 0 / +128 |

What this says about the model:

- **A limb-length change moves the joint, the rim, the whole downstream chain, and nothing upstream.** `limbScale 1.10` lengthens the arm by 10 % and drops the wrist 55 mm while `acromialHeight`, `neckY` and the trunk rings do not move by 0.1 mm. The shoulder window is unchanged because it lives in the trunk wall — which is the point of stitching a limb through an opening rather than merging it.
- **A breadth change moves radii and depth but not any station.** `build 1.15` inflates waist and hip girths 15 %, and the mesh's front-to-back extent grows 6.3 % — note the *sub-linear* response, because the ellipse inversion fixes the AP:ML ratio while the perimeter grows, and the trunk's ring count is fixed so the silhouette gains thickness, not resolution. Volume rises 15.8 %, i.e. faster than area (4.9 %), which is the expected cubic-vs-quadratic behaviour and a useful sanity check on a body builder.
- **`limbScale` currently honours only the arms.** Thigh and shank are derived from ANSUR landmark heights, which are not multiplied by `limbScale`, so a "long-limb" character gets long arms and normal legs. This is a **known limitation of the shipped derivation**, not of the route: making the legs honour it means deriving leg length from the ratio table instead of from the malleolus/trochanteric stations, and then re-checking that the sole still lands on y = 0. Character B therefore tests arm-to-torso and hip-height-to-torso variation, and its "different limb-to-torso ratio" claim should be read with that caveat.
- Neither change altered topology (1570/3136 in all three runs) because the ring and column counts are fixed inputs. Proportion changes must not change topology, or every weight, morph and UV correspondence invalidates with them ([14.8](topology-and-surface.md) §Propagation).

## 7. Remaining defects and anatomical simplifications, stated plainly

Measured, not stylistic:

1. **89 foldover faces** survive, clustered at the trunk waist/xiphoid transition and around the pelvis/shoulder window corners. Diagnosis and repair path: [diagnosis](diagnosis.md) rows "limb tube intersects" and "body volume is far from plausible".
2. **≥1907 self-intersecting non-adjacent face pairs** (budget-limited scan; the true count is higher). Dominant sites: soles and toes at the ground plane, the two thighs at the groin, the hand resting against the forearm. Cause: no fillet/collar ring at the openings. Attempts to fix it post-hoc by displacing vertices made it **worse** and were rejected ([audit](audit.md) §3).
3. **Volume is 14–18 % above the density estimate.** Either the girth→ellipse DEFAULT ratios are too round, or the junction masses double-count, or both. The check that finds it is `volume vs mass/1000`.
4. **Bounding box disagrees with stature.** Highest vertex 1.7989 m (region `head`), lowest −0.0057 m (regions `footL`/`footR`), for a spec `height` of 1.75 m: +48.9 mm and −5.7 mm. The feet dip below the sole plane through the toe tubes' tilt, and the crown overshoots. Every build must run the bbox-vs-stature check; nothing else in the gate list catches it.
5. **Topology identical between characters** — a fixed-resolution mesh, so a chunky hand stays chunky at any size. Adaptive resolution per [14.4](profiles-and-lofts.md) §Resolution is specified but not exercised.
6. **Anatomical simplifications deliberately kept:** no facial feature geometry (excluded by the brief); skull is a four-section egg with a bridged nape step, no mandible articulation; the neck is three sections, no sternocleidomastoid volumes beyond bumps; no carpal architecture — the palm is a loft closed by a knuckle pole with five tubes stitched into its wall, so webbing is a surviving strut rather than an authored fold; no per-phalanx bones in the digits; the foot has one rigid midfoot plus toe tubes, no arch mechanism; the rib cage, breast form and gluteal folds are expressed as radial bumps only; no muscle sliding, no fascial boundaries; the trunk has 9 rings for a 0.84 m span, so lumbar lordosis is a single bow offset rather than five vertebrae.
7. **`torsoScale` is honoured weakly.** It scales the waist station offset but not the acromial/crest stations, so a long-torso character does not currently read as long-torso. Recorded here rather than in a footnote because it misleads anyone calibrating proportions from character B.

## 8. What to hand to the next stage

`CharacterSpec` (JSON round trip verified at 21174 bytes for A, 21361 for B) plus: bone order, the per-vertex region tag, the ring record, and the measured marker-to-surface distances. Field names and semantics are in [interface §3](../legacy-interface-v1.md); the binding side is [18.8](../18-rigging-deformation/rig-study.md).

## 9. Reproduce

```bash
cd <workspace>/_scratch_h1418
node tests/acceptance.mjs      # the A1 ledger in §5
node tests/diff.mjs            # the change study in §6 and the ellipse table in §3
node tests/seams.mjs           # §5 render/UV/seam row
node tests/diag.mjs            # §7 items 1 and 2, by region and height band
```
