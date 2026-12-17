[Package index](../index-human-14-18.md) / [Human construction](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Parametric shape: choosing a construction route

**Guide 14** · Topic 14.3 · Parametric shape models

> **Read when** you are choosing how the body gets its shape; when someone has proposed SMPL, SCAPE, a metaball body, a subdivision mannequin or a scanned asset; when you need to say what the shipped construction can and cannot deliver; when a licence question has to be answered before writing code.

**Required inputs** the measurement set from [measurements.md](measurements.md), a target render budget, a licence constraint, and a statement of whether the figure must change shape under pose.
**Expected outputs** a selected route with its data requirement, correspondence model, topology behaviour and fidelity envelope — plus the derived mesh plan (ring/column counts) that the selected route guarantees before a single vertex is built.
**Prerequisites** [14.1](measurements.md). Read [14.4](profiles-and-lofts.md) for the loft mechanics this route selects and [14.5](torso-and-junctions.md) for the junctions.
**Related topics** [anatomical-forms.md](anatomical-forms.md) (what the route must be able to express) · [topology-and-surface.md](topology-and-surface.md) (what a topology change costs) · [construction-study.md](construction-study.md) · [18.6 corrective-deformation](../18-rigging-deformation/corrective-deformation.md) · [sources.md](sources.md)

> **Correction warning.** The legacy capsule rig in the existing skill (Guide 06 `rig-listing.md`, merged `CapsuleGeometry` + `autoSkin`) is a *segment tree with skin*, not a shape model: it has one radius per segment, no cross-sectional parameters, and no correspondence between body and bone beyond proximity. Keep it as a diagnostic baseline for reproducing failures; it cannot reach Level 5, and no route in this file is graded against it. **Rejected sources:** several published body-modelling systems are named in circulation but could not be established from an opened source during this research pass, so nothing here depends on them — BodyBuilder (Yu et al. 2012), "Character Models Aligned on Contour Curves", Dynasty (Larson et al.), Muscle Builder (Guaillon-Corvar), the BSDF body model (Botsch et al. 2010), SLM (Lassner et al. 2017), 3DQ, Hui & Zhang (2001), and Paulsen's super-ellipse generalized cylinders (1985). Do not cite them; see [sources.md](sources.md) §Rejected.

Contents:

- [A. The decision, made up front](#a-the-decision-made-up-front)
- [B. Six routes, one table](#b-six-routes-one-table)
- [C. What each route actually demands](#c-what-each-route-actually-demands)
- [D. The shape algebra the selected route uses](#d-the-shape-algebra-the-selected-route-uses-superellipses)
- [E. The selected route, derived: lofts plus cut-and-stitch](#e-the-selected-route-derived-measurement-driven-asymmetric-lofts-with-cut-and-stitch)
- [F. The licence wall around SMPL and SCAPE](#f-the-licence-wall-around-smpl-and-scape--and-what-licensing-takes)
- [G. Fidelity limits: what a viewer can and cannot see](#g-fidelity-limits-what-a-viewer-can-and-cannot-see)
- [H. Extraction](#h-extraction)

---

## A. The decision, made up front

The principal route is **measurement-driven asymmetric profile lofts joined by cut-and-stitch openings**: a chain of closed rings, one per station, each ring an ellipse (or superellipse) whose axes are inverted from a girth and an AP:ML ratio, placed on a per-segment frame, stitched to its neighbour by quads, with limbs launched through rectangular windows cut in the parent wall and their rims welded to the boundary loop.

It is selected because it is the only one of the six that satisfies all four constraints at once:

1. **no asset** — no mesh, rig, clip, capture file, scan, PCA basis or trained coefficient is imported;
2. **measured inputs** — every ring's size comes from the ANSUR-derived numbers of [14.1](measurements.md) §A–D;
3. **stable correspondence** — vertex identity is a function of `(part, ring, column)`, which is fixed before geometry exists, so skin weights, morphs and UVs survive a proportion change ([18.7](../18-rigging-deformation/retargeting.md) needs exactly this);
4. **anatomy expressible at the ring** — the `bumps()` mechanism of [14.2](anatomical-forms.md) §B puts a landmark into a cross-section without leaving the loft.

The price is stated in §G: this route has **no learned shape prior**, so nothing stops it producing an anatomically impossible combination of inputs, and it cannot synthesise the non-linear shape changes that muscles make under contraction — the same limitation SCAPE states for itself in its own limitations section [A22].

## B. Six routes, one table

| Route | Inputs it demands | Shape variation | Pose variation | Correspondence | Topology stability | Licence exposure |
| --- | --- | --- | --- | --- | --- | --- |
| **Measurement-driven templates** (§C1) | girths, breadths, stations, ratios; a section table per body region | explicit, per parameter, but each parameter is independent unless you add factors ([14.1](measurements.md) §E4) | none: shape is authored at rest | implicit and total — `(part, ring, column)` is the ID | fixed by construction; changing ring counts is a rebuild | none |
| **Generalized cylinders / swept sections** (§C2) | a spine curve + a section + a frame field | radius, taper, section shape along the path | spine curve = pose, so bending is first-class | along-arc parameter $t$ + section angle $\theta$ | one manifold sheet per sweep; **branching is unsolved** | none |
| **Asymmetric profile lofts (selected)** (§C3) | stations, girths, AP:ML, exponents, per-column offsets | full: size, flatness, squareness, front/back asymmetry, landmark relief | none natively; pose needs [18.6](../18-rigging-deformation/corrective-deformation.md) | `(part, ring, column)` + shared rings at joins | fixed ring counts; unequal counts bridged by a proven identity (§E2) | none |
| **Subdivision control cages** (§C4) | an artist-authored cage, crease set, level count | coarse-to-fine; hard to hit a stated girth | cage deformation = pose, intuitive but unmeasured | stable if the cage topology is frozen | fixed; base-mesh edits break everything downstream | none in principle; the cage is an asset if you ship one |
| **Implicit surfaces / SDF + iso-scan** (§C5) | scalar field, iso-level, grid resolution, a mesher | blended union of primitives; girths are not controllable | trivial (move the primitives) | **none** — vertex count and positions change every frame unless you re-parameterise | grid-limited; thin features vanish or fuse | none; Marching Cubes [A29] is a published algorithm |
| **Statistical models: SCAPE / SMPL / Hasler** (§C6) | a fitted basis (shape + pose coefficients), a template mesh, a linear blend skinning weight matrix | excellent, and *correlated* — 10 orthogonal components capture real population variation [A21] | built in: pose blendshapes [A21] Eq (9); SCAPE regresses per-triangle maps from joint twists [A22] | total and learned | fixed template topology by definition | **blocking**: model data is licence-gated (§F) |

Plain-language summary of the table: the first five routes differ mainly in *what you are allowed to control* (dimensions, path, section, cage, field) and the sixth differs in *who did the controlling* (a fitted population). Only the loft row lets you type "thigh girth 62.4 cm, patella 6 mm forward" and get both, with vertex IDs that never move.

## C. What each route actually demands

### C1. Measurement-driven templates

The classical garment/CAD approach: a library of parametric parts (a sleeve, a torso block) sized from anthropometry, joined by rules. It needs the same measurement set as this build, plus a template library and a joining rulebook. It gives you measurement *traceability* — you can print which measurement owns which vertex, which is why [construction-study.md](construction-study.md) can publish a parameter table at all. It gives you nothing about smoothness or junctions; those are exactly the parts that this file moves into §E3's cut-and-stitch. Its real weakness is correlation handling: independent per-parameter dials produce bodies outside the population, and fixing that needs a covariance matrix — obtainable from ANSUR II's public raw data ([14.1](measurements.md) §E4, gap G8), and the reason SMPL's PCA looks attractive (§C6).

### C2. Generalized cylinders

Sweeping a section along a curve, with the section scaled and rotated by a frame field — Bishop's "there is more than one way to frame a curve" is the original statement of the frame problem [A30], the projection method is the cheap robust version [A30], and the double-reflection rotation-minimising frame is the exact one [A30]. The shipped code uses the projection form per segment (`frameDown` in `body.mjs`) for limbs and a fixed axis-aligned frame (`flatFrame`) for the trunk; a full parallel-transport chain is [14.4](profiles-and-lofts.md)'s subject. What generalized cylinders do **not** solve is branching: one spine cannot become two, so a torso with arms and legs either becomes a union of separate sweeps (intersecting shells, no watertight skin — the exact failure mode of the legacy capsule rig) or needs a junction operator, which is what §E3 is.

### C3. Asymmetric profile lofts

The selected route, derived in §E. "Asymmetric" carries two distinct mechanisms, both shipped: a whole-section fore/aft `depthShift` (which is what makes a waist flat in front and lumbar behind while keeping its tape girth) and a per-column radial offset (`bumps`), which is what puts a styloid, a patella or a medial gastrocnemius at an angle. The quantified behaviour of both, including the ±7 % amplitude loss when a bump centre falls between columns, is [14.2](anatomical-forms.md) §B.

### C4. Subdivision control cages

A coarse cage plus a limit surface. Excellent for silhouette authoring and for stylised characters; the smoothing and crease machinery is covered by the existing skill's Guide 04 subdivision notes — *named as an in-skill pointer, not re-verified for `three@0.187.0` here, and deliberately not linked because that file is outside this ZIP*. Two mismatches with this brief: hitting a *stated girth* requires solving an inverse problem (a limit surface's cross-section is not its cage's), and the cage is hand-authored, which is an asset by any reasonable reading of "no imported meshes". Where it wins outright is intentional boundaries and hard creases — a uniform loft cannot keep a knife edge, so a costume or armour layer that must stay hard-edged is a cage job ([14.8](topology-and-surface.md) §Boundaries).

### C5. Implicit surfaces

Union of smooth-min field primitives, meshed by Marching Cubes [A29] (or Dual Contouring [A29] if you need preserved corners and sharper features, or Wyvill-style metaballs [A29] for the classic organic blend). Pose is trivial — move the primitives — and self-intersection is unrepresentable, so the failure family that costs this package 1907 face pairs disappears. What you lose: the mesh is a function of the field on a grid, so (a) vertex count and positions change as the body moves unless you cache or re-parameterise, killing correspondence, morphs and skin weights; (b) girth is not an input — you tune primitives until the iso-surface looks like 62.4 cm, and a grid step of $\Delta$ sets your feature floor, so a 1.7 mm effective subcutaneous layer ([14.2](anatomical-forms.md) §A) is sub-voxel; (c) thin structures (Achilles, fingers) either fuse to their neighbours or disappear at the resolution you can afford. The route is right for **one** thing in this package: quick sub-dermal masses for a diagnostic pass, or a clay-shaded block-out where a watertight mesh is not needed. Note that three.js has shipped a `MarchingCubes` object as an add-on for a long time; it is **not** part of the core API verified here, and its behaviour at `0.187.0` was not re-opened in this pass, so treat any use as unverified.

### C6. Statistical models: SMPL, SCAPE, Hasler

**SMPL** [A21] is a linear blend skinning model over a fixed template:

$$M(\beta, \theta) = W\big(T_P(\beta, \theta),\; J(\beta),\; \theta,\; W\big) \tag{5}$$
$$T_P(\beta, \theta) = \bar{T} + B_S(\beta) + B_P(\theta) \tag{6}$$
$$B_S(\beta) = \sum_{n} \beta_n S_n \tag{8} \qquad B_P(\theta) = \sum_{n} \big(R_n(\theta) - R_n(\bar{\theta})\big) P_n \tag{9}$$

with 6890 template vertices, 23 joints plus a root, 10 shape components by default, 207 pose blendshapes, at most 4 bones per vertex, trained from 1786 registrations of 40 subjects together with CAESAR registrations (1700 male / 2100 female) [A21]. Every quantity you would need is a *trained coefficient array*: $S_n$, $P_n$, $W$, $J$ — that array is the product, and it is what the licence covers. The face count often quoted for SMPL (13768) was NOT-FOUND in the paper and is not used here.

Its pose term $B_P$ is the interesting one for a procedural builder: it is a correction **to linear blend skinning**, added as shape deltas driven by joint rotations — the same job as [18.6](../18-rigging-deformation/corrective-deformation.md), obtained by regression instead of by hand. Note also what §C1 called SMPL's real advantage: $\beta$ is a set of *orthogonal, correlated* dials, which is precisely the latent-factor model that independent measurements cannot give you. A hand-built route with three factors (adiposity, frame, limb length) is a crude version of the same idea.

**SCAPE** [A22] represents each triangle by a $3\times 3$ linear map; the pose term $Q$ is regressed from the twists of the two nearest joints (6 parameters per triangle) and the shape space is a PCA over those matrices, regularised by a smoothness weight $w_s = 0.001$, fitted from 70 poses of one person with a shape set of 37 people plus 8 CAESAR meshes, at roughly 50k triangles from Cyberware WBX scans of ~200k points each [A22]. Its own Section 9 limitations are the honest boundary for any learned body model: no muscle-shape coupling, an inability to distinguish a flexed from a lax biceps, unsuitability for faces, and an armpit artefact from hole-filling [A22]. No open licence was found for SCAPE in this pass.

**Hasler et al.** [A23] built a joint pose-and-shape space from about 550 full-body scans of 114 subjects on one symmetric template, and rejected components by **generalisation** rather than by eigenvalue order — worth remembering whoever later fits a basis here, because the leading components of a body PCA are often alignment artefacts, not population variation.

For a *volumetric, anatomically structured* variant of the learned idea, Abdrashitov et al. [A28] grow muscle and bone volumes from strokes along anatomical paths inside a body envelope; it needs a template body and interactive authoring, so it is a research dependency rather than a code-only route, and it is the right pointer if a later guide needs real muscle sliding.

```mermaid
flowchart TD
  M[measurements + landmarks] --> L[loft rings: girth + AP:ML + exponent + bumps]
  L --> W[cut window in parent wall]
  W --> S[stitch rim -> tube]
  S --> V[welded LogicalMesh: fixed V,F, chi=2]
  V --> SK[skin weights by region + ring]
  P[pose] --> SK
  SK --> C[corrective deltas, 18.6]
  C --> OUT[deformed surface]
  L -.->|what is missing| N[no learned shape prior, no muscle coupling]
  N -.-> C
```
Plain-language reading: measurements feed rings, rings are stitched through openings into one welded mesh with a fixed index plan, and everything the loft route cannot do — learned shape correlation and muscle behaviour under contraction — re-enters later as pose-driven corrections rather than as geometry authoring.

## D. The shape algebra the selected route uses: superellipses

The rings are superellipses. From Barr [A24], the parametric and implicit forms of the plane curve, with $E$ his exponent:

$$x = a \cos^{E} t, \quad y = b \sin^{E} t \quad \Longleftrightarrow \quad |x/a|^{n} + |y/b|^{n} = 1, \qquad n = \frac{2}{E}$$

**Flagging the convention inversion, because it silently breaks tuning.** Barr's $E$ and the modern Lamé exponent $n$ are reciprocal up to the factor 2, and his stated behaviour is in *his* variable:

| Barr $E$ | his description [A24] | Lamé $n = 2/E$ | what the shipped `exponent` means |
| ---: | --- | ---: | --- |
| $E < 1$ | somewhat square | $n > 2$ | `exponent: 2.4` → squarer |
| $E = 1$ | round | $n = 2$ | `exponent: 2` → exact ellipse |
| $E = 2$ | flat bevel | $n = 1$ | `exponent: 1` → diamond |
| $E > 2$ | pinched | $n < 1$ | concave sides, unusable for bodies |

`body.mjs` stores $n$: `superellipseProfile` computes `const e = 2 / exponent` and then $u = a\,\mathrm{sign}(c)|c|^{e}$, $v = b\,\mathrm{sign}(s)|s|^{e}$, which is Barr's parametric form with $E = 2/n$. So in this package **larger exponent means squarer**, and the shipped values (2.0 trunk, 2.1–2.3 limbs, 2.4 ankle, 2.6 shoulder shelf) are all mildly squared — none is boxy. Barr also gives the inside/outside test for the solid version, needed if you ever replace the loft with a field:

$$f(x,y,z) = \left[\left(\frac{x}{a_1}\right)^{2/e_2} + \left(\frac{y}{a_2}\right)^{2/e_2}\right]^{e_2/e_1} + \left(\frac{z}{a_3}\right)^{2/e_1}$$

compared against 1 [A24]. Note the exponent names in that expression belong to the two-axis and third-axis powers separately, which is the second place Barr's paper and modern implementations disagree; if you port it, port the symbols, not the intuition.

The one quantified cost of using $n \neq 2$ **after** solving the axes from a girth: the section's perimeter grows, so the ring no longer matches the measurement. Executed at 4000 columns (scale-invariant, so the percentages hold for any girth):

| $n$ | 2.0 | 2.1 | 2.2 | 2.3 | 2.4 | 2.6 | 3.0 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| girth gain | 0 % | +0.93 % | +1.81 % | +2.64 % | +3.42 % | +4.86 % | +7.29 % |

Live cases in the shipped build: the wrist row ($n = 2.3$) is 180.6 mm against a 176 mm input, and the ankle row ($n = 2.4$) is 235.8 mm against 228 mm. Fix by dividing the input girth by $1 + \text{gain}$, or by solving the superellipse perimeter directly — [14.1](measurements.md) §D explains why the shipped bisection was written iteratively so this fix is one function body away.

## E. The selected route, derived: measurement-driven asymmetric lofts with cut-and-stitch

### E1. The primitives

Four operators, all shipped in `body.mjs`, are sufficient for a whole body:

```js
newRing(pts, region, meta)              // one closed loop of n vertices on a frame
strip(A, B, meta)                       // A.length === B.length  -> 2n quads
bridge(A, B)                            // unequal counts -> quads + wedges, manifold
pole(ring, point, region)               // fan a loop to a single vertex -> cap
cutWindow(part, r0, r1, c0, c1, lookup) // delete a rectangular face set,
                                        // return its boundary loop (2*(h+w) verts)
```

A limb is not merged into the trunk: `cutWindow` deletes faces from the trunk wall and returns the boundary loop, which is passed to `buildLimb` as the tube's `baseRing`, so the limb's first ring **is** the hole's rim and there is one surface, not two shells. That single design decision is what the legacy capsule assembly cannot do, and what the audit's C4 defect was about (a multi-band window strands its interior ring vertices — hence `h = 1`, rim $= 2(1+w)$).

### E2. The count identity that makes bridges legal

For an annulus patch between rings of $m_A$ and $m_B$ vertices, with $F_\text{quad}$ quads and $F_\text{tri}$ triangles, manifoldness requires that every edge have exactly two owners, which forces

$$2 F_\text{quad} + F_\text{tri} = m_A + m_B .$$

With $W = |m_A - m_B|$ wedges and $F_\text{quad} = \min(m_A,m_B)$, $F_\text{tri} = W + \big(|m_A - m_B|\big) = $ one fan of $k+1$ triangles per cell spanning $k$ big-loop edges, so the shipped `bridge` emits $F = \min + W$ cells and satisfies the identity — `body.mjs` states the reasoning in its own comment: "Cell between one small-loop edge and k big-loop edges has k+3 vertices, so it needs k+1 triangles. Total = mBig + mSmall, which is exactly the manifold identity". The defect the audit records as C5 was `bridge` emitting $2k$ triangles instead of $k+1$ (a 16→12 patch produced 28 where 24 was required).

### E3. Derived mesh plan, checked against the executed build

Because ring counts are inputs, the vertex and face budget is computable **before** building. Executed region tally from `buildHumanBody` for character A (each part's vertex count is rings × columns, and `buildLimb` skips its station 0):

| Part | rings | columns | vertices | faces |
| --- | ---: | ---: | ---: | ---: |
| trunk (rows 0–8) | 9 | 24 | 216 | 8 × 48 = 384 |
| crotch pole | 1 | — | 1 | 24 |
| neck (2 new rows, shares the trunk's top rim) | 2 | 24 | 48 | 2 × 48 = 96 |
| skull | 4 | 24 | 96 + 1 pole | 48 + 3 × 48 + 24 = 216 |
| shoulder shelf row (row 7) | 1 | 24 | counted in trunk | — |
| each arm (window rim 20 → 7 rings) | 7 | 20 | 140 | 7 × 40 = 280 |
| each leg (window rim 16 → 7 rings) | 7 | 16 | 112 | 7 × 32 = 224 |
| each hand | — | — | 206 | shared remainder |
| each foot | — | — | 146 | shared remainder |
| **total** | | | **1570** | **3136** |

The predicted 1570 and 3136 match the acceptance ledger exactly, and the topological invariant closes: for a closed manifold $E = 3F/2 = 4704$, so

$$\chi = V - E + F = 1570 - 4704 + 3136 = 2 \;\Rightarrow\; \text{genus } 0$$

which is what the acceptance ledger reports (`chi = 2, genus = 0`, 0 edges over valence 2, 0 boundary edges, 0 orphan vertices). Both limbs' ring counts follow from the window definition: arms `w = 9` with `h = 1` → rim $2(1+9) = 20$; legs `w = 7` → rim 16, leaving 8 of the trunk's 24 columns between and around the two groin openings for the perineum and the seat.

**Why this is the engineering argument for the route:** the plan is a function of the parameters, not of the surface, so a 20 % taller character with 10 % longer limbs has *identical* topology (verified in [construction-study.md](construction-study.md) §6: 1570/3136 for all three change-study runs), and every downstream asset — skin weights, UVs, morph targets, region masks, the 1570→1681 seam split — is reusable without recomputation. Learned models get the same stability from a fixed template; subdivision cages get it only if nobody edits the cage.

### E4. What the route deliberately does not solve

- **Junction smoothness.** Stitching guarantees manifoldness, not curvature continuity; the armpit and groin creases are the visible cost, and the collar/bridge fillet that would fix them is [14.5](torso-and-junctions.md) §Bridging. The executed consequence is the ≥1907 intersecting non-adjacent face pairs and the 89 foldover faces recorded in [construction-study.md](construction-study.md) §7.
- **Uniform resolution.** Columns and rings are fixed inputs, so a chunky hand stays chunky at any size; adaptive per-part resolution is specified in [14.4](profiles-and-lofts.md) §Resolution and not exercised.
- **Station ordering.** Nothing in the API forces the rings of a part to be monotonic along its axis; the shipped trunk violates it by 12.8 mm at the waist/rib transition ([14.2](anatomical-forms.md) §C1). A one-line assertion at build time is the cheapest defect-prevention in this subject.
- **Non-elliptical sections.** Every ring is convex, so a real buttock-over-thigh silhouette, the breast contour and the concave waist-to-hip transition are approximated by radial offsets up to ±9 mm.
- **Shape correlation** (§A) and **muscle behaviour under contraction** ([18.6](../18-rigging-deformation/corrective-deformation.md)).

## F. The licence wall around SMPL and SCAPE — and what licensing takes

Stated bluntly, because it is the most common wrong turn in this subject: **SMPL and SCAPE cannot be part of the principal route.** They are not algorithms you can re-implement from a paper; the useful artefacts are fitted data — the shape bases $S_n$, pose bases $P_n$, the skinning weights $W$, the joint regressor $J(\beta)$ [A21], or SCAPE's per-triangle maps [A22] — and you cannot obtain them without the authors' files.

| Model | Verified licence position | Consequence for this package |
| --- | --- | --- |
| SMPL / SMPL-H family [A21] | Max-Planck-Gesellschaft terms: **non-commercial research, education and artistic use only; commercial use requires written permission; redistribution forbidden** | cannot ship the mesh, cannot ship a converted derivative, cannot ship a re-exported blendshape; a build instruction that assumes the file is present is not a code-only route |
| SCAPE [A22] | no open licence found in this pass | unusable; the mechanism is documented, the data is not |
| Hasler [A23] | paper only, no released body data found in this pass | method reference |
| MakeHuman / MPFB2 [A27] | **code GPLv3; assets (base mesh, morph targets, modifiers, rigs, textures) CC0 1.0, "no claim whatsoever over output"** | the only genuinely unencumbered human *asset* found. Still an imported mesh, so it stays off the principal route — and note the mechanism is a fixed artist-authored base mesh plus morph targets, **not** scan PCA, and no peer-reviewed description of it exists [A27] |
| Capsule rig from the existing skill | in-repo teaching text | baseline only; no licence issue, no shape model |

What licensing a learned body model actually takes. Items 1 and 2 are documented facts from [A21]'s terms; items 3–5 are ordinary licensing practice and are labelled as engineering guidance, not as a citation:

1. **Identify the exact artefact and version.** Model names are families; the terms attach to the file you download, and derivatives count.
2. **Obtain written permission for the commercial field of use**, since the non-commercial grant covers research, education and artistic work but not shipping a product.
3. Negotiate **redistribution**: a game or a web build ships the model to the user's machine, which most research licences forbid outright, and baking it into another format does not launder the term.
4. Clear the **data chain**, not just the model: the basis is fitted from consented scans and, for SMPL, from CAESAR registrations (1700 M / 2100 F) [A21], whose own access terms are separate (gap G9 — NOT-FOUND in this pass).
5. Budget **maintenance**: a licensed basis is frozen to its template topology and its joint layout, so [18.7](../18-rigging-deformation/retargeting.md)-style proportion changes and any change of skeleton mean must round-trip through the model's own parameterisation.

If a project can hold that licence, a learned model beats §E on realism, especially for shape correlation and joint-region artefacts. If it cannot, the choice is this route plus hand-authored pose corrections, and §G is where to look for what you gave up.

## G. Fidelity limits: what a viewer can and cannot see

Measured on character A (1.75 m, `three@0.187.0` build, [construction-study.md](construction-study.md) §5) with the shipped resolution of 24 trunk columns, 20 arm columns, 16 leg columns.

**Holds up to a viewer at a normal shot distance:**

- overall proportion, because the stations are survey medians ($\pm$0.1–1.3 % between sexes for bony stations, [14.1](measurements.md) §E2);
- breadth and girth silhouette per region — the loft's chest ring is 357 mm wide against a measured 288 mm, and that is a *deliberate* resolution of an inconsistent input, not an accident ([14.1](measurements.md) §F4): the girth is what the eye reads as area;
- the trunk's S-curve in profile (32.9 mm thoracic, 14.8 mm lumbar bows) and the waist's flat-front/round-back asymmetry;
- sexed silhouette from the two girth ratios that actually differ (hip 0.579 vs 0.626 $H$, bicristal 0.157 vs 0.168);
- one closed surface: $\chi = 2$, single component, no holes, so no interior-face flashes in motion.

**Will be visible as a failure in a close-up:**

- landmark relief is limited to ±9 mm radial offsets realised to within −7 % when they fall between columns ([14.2](anatomical-forms.md) §B2), so the styloid, malleoli and patella read as soft swellings, never as edges;
- the leg's landmarks currently fire one station early, so the knee has no patella control and the ankle no malleolar control at all ([14.2](anatomical-forms.md) §F1) — this is the most visible single defect in the build;
- no scapula, no rib cage geometry, no carpal architecture, no Achilles relief, no muscle-belly separation beyond the arm's two ±6–8 mm bands ([14.2](anatomical-forms.md) §D–G);
- 89 foldover faces at the waist/xiphoid ring inversion, and $\geq$ 1907 self-intersecting non-adjacent pairs concentrated at the soles, the groin and the hand-against-forearm contact ([construction-study.md](construction-study.md) §7);
- the head and neck are un-anchored: their implied girths are 781/583/621 mm under a correct semi-axis reading, which no population supports ([14.2](anatomical-forms.md) §G);
- enclosed volume 18 % above the mass/density estimate for A (92.24 L at 78 kg) and 14 % for B — the visible sign is a body that reads slightly inflated under grazing light and too "solid" at the waist.

**Will fail in motion, and is not this route's job to fix:** the elbow ring collapses to 51.2 % of its rest area at 140° under linear blend skinning (114.8 % under dual quaternion), and the deep-squat pose loses 36.1 % of enclosed volume under LBS ([construction-study.md](construction-study.md) §5, A3 ledger). What the construction owes the deformation stage is what it does provide: rings *at* the joints (the elbow and knee stations exist as separate rings with 20 and 16 columns, which is why the acceptance harness can sample them), stable vertex IDs, and enough longitudinal density that a corrective delta can be authored as a function of `(part, ring, column)` — see [18.6](../18-rigging-deformation/corrective-deformation.md).

**The honest comparison to the learned route.** SMPL ships 6890 template vertices with 207 pose blendshapes [A21]; this build ships 1570 logical vertices with zero. The learned model's shape space is correlated by construction, and its joint regions were fitted from data; this route's are hand-set DEFAULTs, and [14.1](measurements.md) §F and [14.2](anatomical-forms.md) §I list exactly where that is weakest — the AP:ML ratio table and the chest triple being first. If you need a hero close-up of a flexed arm, this route is the wrong answer unless you add authored corrections; if you need a hundred distinct bodies from a text description with no assets, it is the only answer here that is legal.

## H. Extraction

**Selection rule.** Need girth/landmark control, fixed correspondence and no assets → asymmetric profile lofts (§E). Need a single swept limb with no branch → generalized cylinders (§C2). Need hard stylised edges and can hand-author → subdivision cage (§C4). Need a disposable block-out where correspondence is irrelevant → implicit field (§C5). Need maximum realism with a signed licence → SMPL-family learned model (§C6, §F).

**Derivations to keep.** $\chi = V - \tfrac{3F}{2} + F = 2$ for a closed manifold; $2F_\text{quad} + F_\text{tri} = m_A + m_B$ for a bridge; window rim $= 2(h+w)$ with $h = 1$; $n = 2/E$ between Lamé and Barr exponents; girth gain versus $n$; the ring/column plan as a predictive budget (it reproduced 1570/3136 exactly).

**Sources.** [A21] [A22] [A23] [A24] [A25] [A26] [A27] [A28] [A29] [A30], plus [A1] [A2] [A16] [A17] [A19] [A20] for the input side; full entries and the rejected list in [sources.md](sources.md).

**One more mechanism you will be asked about.** The Blender skin-modifier family [A26] and the original constructive "Skin" system [A25] both grow a surface over a *branching skeleton*, which is the tempting shortcut for this brief: it needs no measurements and handles branching natively. Their output is a mostly-quad mesh with triangles appearing around intersections [A26], with vertex layout driven by per-vertex radii and skeleton branching rather than by stations; Markosian's version builds explicit connectivity via constrained Delaunay and smooths with Loop subdivision, and prevents self-intersection by creasing rather than by construction [A25]. That gives you a branchable watertight body with no measurements — and no correspondence, no girth control, and an uncontrolled ring layout at every branch, which is precisely what §E3's identity buys. If you must have branching without authored windows, budget for a remesh-plus-reparameterise pass; do not expect stable vertex IDs out of the box. `Create Armature` in [A26] also shows the other half of the temptation: one bone per edge of the skeleton, which yields a rig with no anatomical joint semantics at all ([18.1](../18-rigging-deformation/skeleton-and-spaces.md)).
