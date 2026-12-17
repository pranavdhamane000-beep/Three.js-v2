[Package index](../index-human-14-18.md) / [Rigging and deformation](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Joint mechanics: real ranges, limit types and the shipped clamp table

**Guide 18** · Topic 18.2 · Joint mechanics · three@0.187.0 · ranges, axes, couplings and their rig-control approximations

> **Read when** a joint bends the wrong way or too far, a pose "looks impossible", a rig needs limit values and nobody can say where they came from, or a clamp misbehaves at the top of a shoulder circumduction.

**Required inputs** — the bone bases and rest transforms from [18.1](skeleton-and-spaces.md) (a limit is meaningless without knowing which axis it acts about); the joint IDs and `limits` records of `CharacterSpec`; the intended task (walking, squatting, gripping) rather than a generic "range of motion".

**Expected outputs** — a limit value per joint with a stated measurement definition (active or passive, end-of-range or population mean, which population), a limit *type* per joint (hinge, swing–twist cone, coupled), a documented handling of the swing–twist singularities, and the shipped table with per-row provenance (§14) including its known mismatches.

**Prerequisites** — [18.1 skeleton and spaces](skeleton-and-spaces.md) (twist axis = bone +Y, mirrored axes, quaternion order), [14.7 hands and feet](../14-human-construction/hands-feet.md) (contact anchors the ranges must serve), [14.1 measurements](../14-human-construction/measurements.md) (why a group mean is not a rule for an individual).

**Related topics** — [18.6 corrective deformation](corrective-deformation.md) (ranges a skeleton cannot express) · [18.7 retargeting](retargeting.md) (limits under proportion change) · [18.2 diagnosis pointers](diagnosis.md) · [18 · sources](sources.md) (H7–H31)

> **Correction warning.** The legacy capsule rig has no joint limits at all: `Object3D.rotation` is unbounded, so an elbow hyperextends 200° and a knee bends backwards, and that freedom is *not* evidence of a better rig. An assembled figure of intersecting capsules with unconstrained rotations is the diagnostic baseline this package replaced and **fails Level 5** ([v1 interface](../legacy-interface-v1.md) §6). Equally: a limit table copied from an "average human" chart without a measurement definition is not anatomy either — see §1.

## Contents

1. [How to read a range of motion without being misled](#1-how-to-read-a-range-of-motion-without-being-misled)
2. [Limit types: hinge, swing–twist, cone, coupled, learned](#2-limit-types-hinge-swingtwist-cone-coupled-learned)
3. [Anatomical axes and the ISB convention trap](#3-anatomical-axes-and-the-isb-convention-trap)
4. [Spine and neck: distributed motion and the C1–C2 consequence](#4-spine-and-neck-distributed-motion-and-the-c1c2-consequence)
5. [Shoulder girdle: clavicle and scapula participation](#5-shoulder-girdle-clavicle-and-scapula-participation)
6. [Shoulder elevation and upper-arm twist](#6-shoulder-elevation-and-upper-arm-twist)
7. [Elbow, pronation and supination: spreading twist across joints](#7-elbow-pronation-and-supination-spreading-twist-across-joints)
8. [Wrist and fingers](#8-wrist-and-fingers)
9. [Pelvis and hip](#9-pelvis-and-hip)
10. [Knee: functional demand and a contested rotation](#10-knee-functional-demand-and-a-contested-rotation)
11. [Ankle: knee-dependence and an oblique subtalar axis](#11-ankle-knee-dependence-and-an-oblique-subtalar-axis)
12. [Heel and toe pivots](#12-heel-and-toe-pivots)
13. [The shipped elliptical cone clamp, measured against its own contract](#13-the-shipped-elliptical-cone-clamp-measured-against-its-own-contract)
14. [The shipped limits table with per-row provenance](#14-the-shipped-limits-table-with-per-row-provenance)
15. [Validation, gaps and commands](#15-validation-gaps-and-commands)

---

## 1. How to read a range of motion without being misled

Every number in this chapter is a *measurement of a population under a protocol*. Four questions decide whether it can be used as a rig limit.

| Question | Why it changes the number | Example in this chapter |
| --- | --- | --- |
| Active or passive? | Active is smaller: the antagonist and the subject's comfort gate the motion before tissue does | shoulder flexion **161.5° active** in a 2404-person survey [H9] versus the "180° normal" convention quoted in the same literature |
| End-of-range clinical value or population mean ± SD? | A clinical range like "MCP 90°" is a *can-reach* band across patients, not a mean | wrist and finger values [H31] are explicitly end-of-range |
| Which posture was the limb in? | Rotations at one joint change the available rotation at another | ankle dorsiflexion **26.9° knee-flexed vs 21.3° knee-extended** [H17] |
| What counted as "the movement"? | Definitional choices move prevalence and magnitude by tens of percent | Morton's toe 40% vs 2.95–22% purely by definition ([14.7](../14-human-construction/hands-feet.md) §6.2); knee rotation 5–10° classical vs 17° in vivo [H20] |
| Age and sample | Ranges decline monotonically with age | shoulder flexion in men: **170.8° at 20–24 y → 127.8° at 85+** [H9] |

**Capacity versus demand.** A rig that can reach every clinical maximum is not more believable than one that reaches the demand of the action. [H23] Kadaba et al. 1990 measured *total ROM during self-selected walking* in 40 healthy adults 18–40 y: hip flexion/extension 43.2°, knee 56.7°, ankle 28°, pelvic tilt 13°, hip adduction ~13°, hip rotation ~16°, knee rotation ~16° (VERIFIED: study design, task and values; n = 40, speed self-selected, so "task" and "population" are stated). Those are the numbers a walk cycle must satisfy; the clinical tables in §9–§11 are the numbers a fallback pose must not exceed.

**Functional bands beat single maxima** where the task defines them: [H19] Rowe et al. 2000 give knee flexion by activity — gait and slopes < 90°, stairs and chairs 90–120°, bath ~135° (VERIFIED). Use the band as the *authoring* target and the maximum as the *clamp*.

**F — Skill rule.** When a brief says "use real ranges", it means: store the value with its definition (active/passive, mean/maximum, population, task) in the spec's `limits[id].note`, exactly as the shipped table does (§14), so the next person knows whether 143° is a mean or a wall.

---

## 2. Limit types: hinge, swing–twist, cone, coupled, learned

| Type | Form | Good for | Failure mode | Used by this rig |
| --- | --- | --- | --- | --- |
| **Hinge (1 DOF)** | scalar angle, clamped $[\theta_{\min}, \theta_{\max}]$ | elbow, knee, interphalangeal joints | nothing constrains the roll you were not modelling; a hinge driven about the wrong axis dislocates the limb | `shin.L` uses a cone but behaves as a hinge; fingers have no joints at all ([14.7](../14-human-construction/hands-feet.md) §5) |
| **Per-axis clamps in the parent's Euler order** | $[\theta_{i,\min}, \theta_{i,\max}]$ per channel, applied in a declared `rotateOrder` | tools and export (Maya's joint node does exactly this, with `minRotateDampRange`/`minRotateDampStrength` easing near the limit rather than stopping at it — [H28], VERIFIED semantics) | the clamp order **is** the meaning: flex-then-abduct ≠ abduct-then-flex ([H7]); the space is a box, not the anatomical region | not used; the shipped table is cone-based |
| **Swing–twist cone** | decompose $q$ into a swing (tips the bone axis) and a twist (spins about it); clamp each | most limb joints; matches "how far off the neutral pose, and how much spin" | singular at 0° and 180° where $\vec v \times \vec w = \vec 0$; two distinct factorisations ([H24]); twist state undefined at the singularity, which is why **existing engine twist limits fail there** ([H25]) | yes — `swingTwist` + `clampSwingCone` in `src/core.mjs` |
| **Coupled / parent-dependent** | the child's allowed range is a function of the parent's pose | scapulohumeral rhythm, gastrocnemius–knee coupling, screw-home, windlass | a table of independent rows cannot express it at all | **not implemented**; §11 and §5 state where it is needed |
| **Fitted surface / learned** | quaternion implicit surfaces or regression fitted to sampled ROM | matching a specific measured population, including child-joint limits as functions of parent pose ([H27] Herda et al. 2005, CVIU, VERIFIED scope) | needs the dataset of measured ranges; not a code-only route | not used (would require data this package does not have) |

The shipped representation is one record per joint, expressed in the parent bone frame, radians:

```
limits[id] = { swing: [aX, aZ], twist: t, note: "…" }
```

where `swing` are the half-angles of an elliptical cone about the bone's local X and Z axes when the twist axis is the bone's +Y ([v1 interface](../legacy-interface-v1.md) §3). **The shipped clamp does not implement that contract** — §13 measures the discrepancy.

---

## 3. Anatomical axes and the ISB convention trap

Clinical joint angles are floating-axis (Grood–Suntay) sequences, and the ISB recommendations name a *different Euler sequence per joint*, chosen "so that the angles remain as close as possible to the clinical definitions"; the same paper states plainly that "flexion followed by abduction gives a different result than abduction followed by flexion" ([H7] Wu et al. 2005, *J Biomech* 38(5):981-992, DOI 10.1016/j.jbiomech.2004.05.042 — **VERIFIED content of Part II**).

| Joint | ISB sequence (Part II) | Tag |
| --- | --- | --- |
| thorax → global | Z-X-Y | VERIFIED [H7] |
| sternoclavicular | Y-X-Z | VERIFIED [H7] |
| acromioclavicular | Y-X-Z | VERIFIED [H7] |
| glenohumeral | **Y-X-Y** — explicitly the *only* Euler-sequence joint, because "the standard Grood and Suntay floating-axis equations cannot be used" | VERIFIED [H7] |
| humero-ulnar | Z-X-Y, with the carrying angle as *b* | VERIFIED [H7] |
| proximal radioulnar | X-Z-Y | VERIFIED [H7] |
| wrist and fingers | Grood–Suntay floating axis | VERIFIED [H7] |
| **hip and ankle** | Part I, *not* Part II | **NOT-FOUND** in this pass — only scanned pages of [H7] Part I (Wu et al. 2002, *J Biomech* 35(5):543-548, DOI 10.1016/S0021-9290(01)00222-6) were available, so the sequences are not quoted here |

Three traps this table sets for an LLM writing a rig:

1. **The two parts are named opposite to the common assumption.** Ankle, hip and spine sequences live in **Part I**; shoulder, elbow, forearm, wrist and hand live in **Part II**. Citing "ISB Part II" for a hip convention is wrong and looks authoritative.
2. **Sequence choice is not a detail.** Changing the scapular Euler sequence has been measured to produce differences up to **50°** in reported rotations (Karduna et al. 2000, as reported within [H7]; VERIFIED as a reported comparison). A rig that mixes a Part-II-style order with Part-I numbers will produce 40° errors nobody can trace.
3. **three.js `Euler` is fixed-axis, intrinsic in a stated order** — it can reproduce a sequence only if you pick that order, and it cannot reproduce a Grood–Suntay floating axis at all. For the GH joint the practical answer is the swing–twist cone (§13) plus a note in the spec saying it approximates Y-X-Y. [H7] also notes the ankle's own convention derives from [H8] Wu & Cavanagh 1995 (DOI 10.1016/0021-9290(95)00017-C) — cited here only as the definitional source for the ankle coordinate system.

---

## 4. Spine and neck: distributed motion and the C1–C2 consequence

### 4.1 The regional table

| Region | Flexion / extension | Lateral bend | Axial rotation | Tag |
| --- | --- | --- | --- | --- |
| Cervical (whole) | 64° / 63° | 49° | 85° | VERIFIED content of [H16] Anatomy Standard, in vivo healthy young males |
| Thoracic | 26° / 22° | 30° | 47° | VERIFIED [H16] |
| Lumbar | 65° / 31° | 30° | 15.3° | VERIFIED [H16] |

Note the *distribution*: axial rotation is abundant in the neck (85°), moderate in the thoracic spine (47°), and nearly absent in the lumbar (15.3°, where the facet orientation is the cause). Flexion is the reverse: the lumbar supplies most trunk flexion (65°). A rig that gives every spine node the same cone rotates the lumbar like a neck.

### 4.2 The neck result that changes neck rigs

Total cervical axial rotation measured in vivo by CT/3D reconstruction, n = 20, mean age 24 y: **69.7 ± 5.5°**, of which **C1–C2 alone is 37.9 ± 5.1°** and Oc–C1 only 3.9 ± 3.0° ([H15] Kang et al. 2019, PLoS ONE 14(4):e215357; VERIFIED). Roughly **54 %** of the neck's axial rotation happens in the top two vertebrae (DERIVED: 37.9/69.7 = 0.544). Zhao 2013, *Folia Morphol.* (as reported alongside): Oc–C1 2.4 ± 1.8°, C1–C2 38.5 ± 4.7°, C2–C3 3.1 ± 1.1° (VERIFIED as a reported secondary comparison).

**Consequence for a two-node neck (`neck`, `head`).** The shipped rows are `neck: swing [35, 35], twist 30` and `head: swing [40, 30], twist 45` (VERIFIED, `src/spec.mjs`). Summed axial capacity is 75°, which matches the measured total (69.7°) *by accident*, and it distributes it wrongly: it says the mid/lower cervical spine supplies 30° and the atlanto-occipital + head joint supplies 45°, whereas about 38° belongs to C1–C2 specifically. Visible result: rotating the head to look over a shoulder pivots the whole skull about a line through the lower neck, so the chin traces an arc that shifts the face laterally instead of turning in place, and the neck's silhouette creases at the wrong height.

**The repair is one bone, not an algorithm.** Add `neck.C1` and `neck.C2` to the skeleton (they are already listed in `OPTIONAL_JOINT_IDS`), set `neck` (C2–C7) twist ≈ 15°, `neck.C2` (C1–C2) twist ≈ 38°, and `head` twist ≈ 5° (DERIVED allocation of the [H15] measurement; the individual splits are DEFAULT because [H15] gives segment totals, not per-node stiffness). With `head.end`/`neck.C1` available to the retarget as optional joints, consumers that ignore them still work — which is the whole reason the contract separates required from optional.

### 4.3 A spine is a chain, so its limits are per-node shares

Three rules that survive a change of rig:

1. **Divide by node count, not equally.** Lumbar flexion 65° across two nodes (`pelvis` + `spine`) with the pelvis doing more (it also carries hip motion) is a DEFAULT allocation, and the shipped note says so: `"share of lumbar ROM across 2 nodes, DEFAULT split"`.
2. **Do not double-count the hip.** A squat that needs 120° of trunk flexion can take it from the lumbar or from the hip; if both rows allow their full clinical maximum the character can fold in half. The shipped deep-squat pose (hips 120°, knees 130°) measurably loses **36.11 %** of enclosed volume under LBS and **27.66 %** under DQS, with a worst edge stretch of 1054.9 % (VERIFIED, A3) — a skinning failure whose *cause* is partly a pose no body should be asked to reach from an unclamped chain.
3. **Lateral bend and rotation couple** in the lumbar (facets limit rotation in flexion): a coupled limit, not two cones. §2 lists the mechanisms; the shipped table cannot express it.

---

## 5. Shoulder girdle: clavicle and scapula participation

Elevation of the arm is **not** one joint. The measured partition:

| Finding | Value | Tag |
| --- | --- | --- |
| Total scapulohumeral rhythm over 120° of elevation | **2.34 : 1** (humerus : scapula); instantaneous ratios swing from **40.01 : 1 down to 0.90 : 1**; the scapula contributed **35.95°** of the 120° | VERIFIED [H12] Scibek et al. 2012, JMPT, n = 13 |
| The classic "2:1 rule" (Inman) | quoted throughout the literature | REPORTED secondary, as [H12] itself presents it — do not use a fixed 2:1 ratio for a whole arc; the instantaneous data spans two orders of magnitude |
| Clavicle at **85°** of humeral elevation | elevation **6°**, retraction **16°**, posterior rotation **31°**; scapular upward rotation **39°** | VERIFIED [H13] Ludewig et al. 2009, JBJS, DOI 10.2106/JBJS.G.01483, n = 12 |
| Clavicle maxima | elevation **11–15°**, retraction **15–29°** | REPORTED (Ludewig & DeWees 2004, *JOSPT* 34(3):140) |
| AC joint during 0→90° scapular-plane abduction | upward rotation ≈ **14.6°**, internal rotation ≈ **4.3°**, posterior tilting ≈ **6.7°** | VERIFIED [H14] Teece et al. 2007, JOSPT 38(4):181-190, n = 30 |

**What the numbers say about a rig.** Almost all of the girdle's motion is *scapular*, and the clavicle's own contribution is small in elevation (6° at 85° of arm rise) but large in posterior rotation (31°). The shipped skeleton has **no scapula bone** and one `clavicle.L` row with `swing [15, 30]`, `twist 15` (VERIFIED, §14). Read against [H13]:

- the clavicle's 15° swing row is consistent with the measured 6–15° elevation band (VERIFIED-derived match);
- the 30° second swing radius can carry the ~16° retraction (fine);
- **nothing carries the 31° of posterior rotation**, and the 39° of scapular upward rotation is absent entirely, so the "shoulder shrug/blade rotation" that a lift of the arm actually has to show must come from the mesh: either a `scapula` bone (not in the 22-joint contract), or a procedural corrective driven by humeral elevation ([18.6](corrective-deformation.md)), or geometry that fakes it by moving the deltoid region ([14.2](../14-human-construction/anatomical-forms.md)).

**Order matters at the joint, not just the value.** [H7] gives the sternoclavicular and acromioclavicular sequences as **Y-X-Z** and the glenohumeral as **Y-X-Y**; a rig that composes `chest → clavicle → upperArm` with a single fixed XYZ Euler order will not reproduce the clinical decomposition, and per [H7]'s own warning the result differs when the order of flexion and abduction is swapped.

---

## 6. Shoulder elevation and upper-arm twist

| Quantity | Value | Definition | Tag |
| --- | --- | --- | --- |
| Active shoulder flexion | **M 161.5°, F 158.5°** (20–24 y men 170.8°, ≥85 y men 127.8°) | active, inclinometry, n = 2404 population | VERIFIED [H9] Gill et al. 2020, PMC7549223 |
| Active abduction | **M 151.5°, F 149.7°** | as above | VERIFIED [H9] |
| External rotation at the side | **M 56.8°, F 60.9°** | as above | VERIFIED [H9] |
| The "normal" 180 / 180 / 90 triple | convention | quoted *inside* [H9] as the AAOS norm being tested against, not as a measured mean | VERIFIED that it is quoted there; **it is a convention** |
| Glenohumeral-only range per plane | — | could not be established from the cleared sources | **NOT-FOUND** |
| Deltoid insertion angle (used to argue an upper-arm roll offset) | — | not recovered | **NOT-FOUND** |

The shipped row is `upperArm.L: swing [161, 151], twist 60` (VERIFIED). Read it as: **the two swing radii are flexion and abduction means from [H9]** (161.5 → 161, 151.5 → 151, rounded), and the twist 60° is a symmetric approximation of external/internal rotation, sitting between the measured ER at the side (56.8°) and the larger arcs some subjects show (DEFAULT allocation; the ER/IR split was not measured separately in [H9]'s reported set). Two honest caveats:

1. **A cone is not a GH joint.** The anatomical shoulder allows ~160° of elevation only *with* the girdle (§5). Using 161° as a single-bone limit attributes to the humerus the motion the scapula actually supplied. If there is no scapula bone (there is not), then either accept the visual cost above the shoulder's own ~120°, or split the arc — a common rig approximation is to move the first ~30° of elevation into the `clavicle`/shoulder-yoke and the rest into `upperArm`, which is what [H12]'s 2.34:1 total ratio implies as an average (DERIVED).
2. **Twist is bounded by the trunk, not the joint.** Hand-on-back-pocket internal rotation is limited by the elbow and the torso, so an axial-rotation limit measured "at the side" cannot be applied at 90° of abduction without a parent-dependent limit — the [H27] pattern.

Age is a free parameter the contract allows you to use: [H9]'s 20–24 y (170.8°) to 85+ (127.8°) gradient is a 43° swing, so an elderly character's limit table should shrink, and that is a *realistic anatomical requirement*, not stylisation ([v1 interface](../legacy-interface-v1.md) §6).

---

## 7. Elbow, pronation and supination: spreading twist across joints

In the 22-joint contract, `forearm.L` is the **shank** segment: its `swing` row is the humero-ulnar hinge and its `twist` row is the radioulnar axis.

| Quantity | Value | Definition | Tag |
| --- | --- | --- | --- |
| Elbow flexion (active goniometry) | **M 143°, F 148°** (95 % CI ± ~1°) | n = 352, 18–79 y | VERIFIED [H10] Zwerus et al. 2017, *Shoulder Elbow*, DOI 10.1177/1758573217728711 |
| Elbow extension | **M 0°, F −5° (−6 to −4)** | same sample; negative = hyperextension, and women hyperextend more | VERIFIED [H10] |
| Pronation / supination | **M 78 / 85°, F 82 / 88°** | same sample | VERIFIED [H10] |
| Dominant vs non-dominant side | **< 1° difference** | same sample | VERIFIED [H10] |
| Passive goniometry of the same joint in another population | not measured here (the passive values recorded in [H11] belong to the hip — see §9) | — | — |
| Carrying angle | modelled as **2.5°** of femoral-type valgus in the mechanical axis; the ISB humero-ulnar sequence is Z-X-Y **with the carrying angle as the *b* term** | 2.5° is REPORTED (LSUHSC orthopaedic protocol, via `src/spec.mjs`); the *b*-term role is VERIFIED [H7] | REPORTED |

So the shipped `forearm.L: swing [143, 2], twist 85` is *directly* the [H10] male means (143° flexion; 2° ≈ the 0° extension with a hair of slack; 85° supination). The 2° extension limit is the reason an elbow cannot hyperextend; the −5° measured in women is available as a spec-level variation if the character is female — and note the shipped row does **not** vary by sex, which is a documented simplification, not a finding.

**Should pronation be spread across elbow and wrist?** Some rigs do it to avoid the candy-bar rotation of the whole forearm. Two facts decide it:

1. Anatomically the motion is radioulnar, so the honest model puts it on `forearm.L` (the shank bone) and gives the wrist none. [H31]'s clinical wrist ranges (palmar flexion, extension, radial and ulnar deviation) contain no axial component; the wrist row's `twist 30` (§14) is therefore a rig convenience, not anatomy (DEFAULT).
2. **Arithmetically, spreading is trivially exact only when both joints twist about the same axis.** Executed (`tests/breakdown5.mjs`, VERIFIED): a total pronation of 85° split with share *s* between two bones that both have +Y along the limb measures as

| share s | measured twist | measured swing |
| --- | --- | --- |
| 1.0 (all in the forearm) | 85.00° | 0.000000° |
| 0.7 | 59.50° | 0.000000° |
| 0.5 | 42.50° | 0.000000° |

i.e. collinear twists add linearly and produce no swing at all. **The moment the parent is swung, that stops being true**: rotations about a tipped axis do not commute with the swing, so a 50/50 split at an elbow flexed 140° will not reproduce the rest-pose forearm direction, and the swing–twist decomposition of the result changes with the elbow angle. Rule: split pronation only to distribute *visual* twist across a long segment (and then split it in the bone's own frame, e.g. 70/30 forearm/hand at low angles), never to increase the range; and re-measure the composite pose, because the clamp that passes at rest can bind mid-motion.

---

## 8. Wrist and fingers

| Quantity | Value | Definition | Tag |
| --- | --- | --- | --- |
| Wrist palmar flexion | 40–80° | clinical **end-of-range** | VERIFIED [H31] (citing Culp & Jacoby 2012) |
| Wrist extension | 30–70° | as above | VERIFIED [H31] |
| Radial deviation | 10–30° | as above | VERIFIED [H31] |
| Ulnar deviation | 20–40° | as above | VERIFIED [H31] |
| MCP flexion | 90° | as above | VERIFIED [H31] |
| PIP flexion | 120° | as above | VERIFIED [H31] |
| DIP flexion | 40–50° | as above | VERIFIED [H31] |
| Total active digital movement | ≈ 260° | **active**, and reported second-hand: Adams et al. 1992 as cited in Pratt & Ball 2016, *BMC Musculoskelet Disord*, DOI 10.1186/s12891-016-0884-3 | REPORTED |
| Grasp aperture covering most grasp types | ≤ 50 mm | taxonomy of 33 grasps | VERIFIED [H3]; see [14.7](../14-human-construction/hands-feet.md) §1 |

**These are not population means.** A "40–80°" band is the union of what patients reach at end of range; it is a *feasibility envelope* for a rig, not a distribution to sample a character from. Say so in the spec: the shipped note is literally `"wrist clinical end-of-range values, NOT population means"` (VERIFIED, `src/spec.mjs`).

**What one `hand.L` bone can do.** The contract's required set has no finger joints, so wrist flexion/extension, radial and ulnar deviation all land on one bone whose +Y is the arm axis. With the twist axis being +Y, deviation is a *swing about an axis in the XZ plane* and cannot be distinguished from flexion by the cone alone — the cone's two radii can be unequal (the shipped row uses `[70, 70]`, a circular cone, VERIFIED), which is the correct shape for "flexion ≈ extension ≈ 70°" (midpoints of the [H31] bands, DERIVED: (40+80)/2 = 60 → the row uses 70; (30+70)/2 = 50) — so the shipped 70/70 sits above both midpoints and inside the upper end of each band. It is a deliberate, generous DEFAULT, and it is *wrong in shape*: a proper wrist row would be an ellipse with radii ≈ (flex/ext midpoint 60, deviation midpoint 20), and would additionally tilt because the radiocarpal axis is oblique (**NOT-FOUND**: a peer-reviewed value for that tilt was not cleared in this pass).

Fingers: build them with MCP 90 / PIP 120 / DIP 50 clamps when you add the joints, and drive the *pattern* rather than each angle — a realistic curl is a monotone cascade (MCP ≥ PIP ≥ DIP at light grip, with the DIP extending as the MCP flexes in a fist), which a single scalar can produce; that scalar is what [18.8](rig-study.md)'s fist demonstration needs and what a grasp taxonomy ([H3]) supplies as a pose library.

---

## 9. Pelvis and hip

| Quantity | Value | Definition | Tag |
| --- | --- | --- | --- |
| Hip flexion | **120.4 ± 14.5 / 121.3 ± 13.8°** (R/L) | **passive** goniometry, n = 200, mean age 27.2 ± 9.3 | VERIFIED [H11] Cheatham et al. 2017, IJSPT 12(6), PMC5685413 |
| Hip extension | 12.6 ± 5.9 / 12.6 ± 7.6° | as above | VERIFIED [H11] |
| Hip internal rotation | 36.4 ± 9.5 / 36.1 ± 8.7° | as above | VERIFIED [H11] |
| Hip external rotation | 32.2 ± 8.7 / 32.0 ± 9.4° | as above | VERIFIED [H11] |
| Hip abduction | 42.6 ± 11.3 / 43.2 ± 12.3° | as above | VERIFIED [H11] |
| Femoral anteversion | **18° women / 14° men**, mean side-to-side difference 3.8°, upper normal 9.8° | ultrasound, n = 100 normal adults | VERIFIED [H22] Bråten 1992, *Acta Orthop Scand* 63(5):507, DOI 10.3109/17453679209154844 |
| Anteversion development | ~30° at birth → ~15° adult | 2020 cohort | VERIFIED [H22 secondary] Scorcelletti et al., *J Anat* 237:868, DOI 10.1111/joa.13249 |
| Hip ROM during walking | 43.2° total F/E, ~13° adduction, ~16° rotation | task = self-selected gait, n = 40 | VERIFIED [H23] |
| Acetabular version | — | not recovered | **NOT-FOUND** |

**The shipped row is honest**: `thigh.L: swing [120, 13], twist 36`, note "hip flexion 120.4 ± 14.5, extension 12.6 ± 5.9, IR 36.4 (Cheatham 2017, n=200)" (VERIFIED §14) — the numbers are exactly the [H11] means. Three documented simplifications follow from reading the table against the study:

1. The values are **passive**. An active squat will not reach 120° for most people, so a limit set from passive data is a wall nobody should hit in a normal action — that is a safety margin, not an error.
2. Rotation is **asymmetric** (IR 36.4 vs ER 32.2) but the shipped `twist 36` is symmetric, so the rig allows 36° of external rotation it should not (DEFAULT).
3. **Abduction 42.6° is not represented at all.** The `swing` pair is (flexion, extension); an elliptical cone has two radii and the hip needs three numbers. Either accept a circular swing radius for the abduction direction (which is what happens: an axis pointing along the cone's second radius gets 13° — far too tight) or store a third value. **This is a real mismatch, measurable from the shipped row: `thigh.L = [120, 13]` forbids abduction beyond 13°, when the passive mean is 42.6°.** The row was written flexion/extension-first; see §13 for how the clamp's axes actually map, and fix by using radii (120, 43) with a separate extension clamp, or by extending the record shape.

**Femoral anteversion belongs to the mesh, not the limit.** [H22]'s 14–18° (with up to 9.8° of side-to-side difference) is a *rest* rotation of the thigh bone about its own axis, not a range. Encode it as the thigh's rest roll in `localRotation` (or as a spec `derived.femoralAnteversion` applied when the bases are built), so a character can be anteverted and still have a normal ROM. The shipped build models the mechanical valgus (2.5° → `kneeX` offset 17.6 mm at 0.404 m thigh, DERIVED/REPORTED) but not anteversion (**open item**).

**Pelvis row.** `pelvis: swing [40, 30], twist 40`, note "lumbar+pelvis combined, in vivo (Anatomy Standard); lumbar flexion 65 / ext 31 / lat 30 / AR 15.3" (VERIFIED). The [H16] lumbar axial figure is 15.3° while the row grants 40° of pelvic twist: that is intentional — the pelvis rotates on the femora during gait and axial trunk rotation is not all lumbar — but it is a **DEFAULT** and the spec note is the only thing distinguishing it from a mistake. [H23]'s pelvic tilt of 13° total during walking is the demand figure to check a walk cycle against.

---

## 10. Knee: functional demand and a contested rotation

| Quantity | Value | Definition | Tag |
| --- | --- | --- | --- |
| Functional knee flexion | gait/slopes < 90°; stairs/chairs 90–120°; bath ~135° | task-based bands | VERIFIED [H19] Rowe et al. 2000, *Gait Posture* 12:177 |
| Knee F/E total ROM in walking | **56.7°** | n = 40, self-selected speed | VERIFIED [H23] |
| Knee rotation in walking | ~16° total | same | VERIFIED [H23] |
| Tibial external rotation into terminal extension ("screw-home") | **≈17°** | 60 knees, 3D in vivo | **REPORTED / CONTESTED** — [H20] Kim et al. 2015, *Clin Orthop Surg* 7:303, DOI 10.4055/cios.2015.7.3.303; classical teaching is **5–10°** and soft-tissue artefact is suspected, so do not treat 17° as settled |
| Femoral rollback / helical-axis primary values | — | not recovered from a primary source in this pass | **NOT-FOUND** |

The shipped row is `shin.L: swing [135, 5], twist 20`, note "functional knee: gait <90, stairs 90-120, bath ~135 (Rowe 2000)" (VERIFIED §14): the flexion limit is the **upper functional demand** (bath), the 5° extension limit leaves a little hyperextension slack against the [H10] elbow-style measurement, and the 20° twist comfortably covers both [H23]'s 16° walking rotation and [H20]'s contested 17° screw-home without committing to it as a rest pose. That last choice is the correct way to handle a contested number: **let the limit cover the disputed range, and do not bake the disputed magnitude into the rest pose.** If you want the screw-home visible, implement it as a *coupled* rule — tibial external rotation as a function of extension angle, e.g. `rot = k·(1 − flexion/135)` with k between 5° and 17° marked REPORTED/CONTESTED — which is a [H27]-style parent-dependent limit rather than a static cone.

A reminder about the hinge axis itself: [H7] specifies the humero-ulnar sequence as Z-X-Y with the carrying angle as *b*; the knee's analogous obliquity changes through flexion, and with the helical axis NOT-FOUND here, the honest rig statement is "one axis, fixed, at the bone's +Z, with a small valgus built into the rest transform" and a note saying so.

---

## 11. Ankle: knee-dependence and an oblique subtalar axis

| Quantity | Value | Definition | Tag |
| --- | --- | --- | --- |
| Ankle dorsiflexion | **26.9 ± 6.6° knee-flexed vs 21.3 ± 5.4° knee-extended** | n = 53 children 4–16 y | VERIFIED [H17] Mudge et al. 2014, *J Pediatr Orthop B* 23(1), DOI 10.1097/BPB.0b013e328364220a |
| Gastrocnemius contribution | **≈ 5.6°** of dorsiflexion appears when the knee bends | DERIVED from the pair above (26.9 − 21.3) | DERIVED |
| Passive clinical ankle plantarflexion / dorsiflexion | 23–56° / 13–33° | clinical bands, same study | VERIFIED [H17] |
| Ankle F/E total in walking | ~28° | n = 40, self-selected | VERIFIED [H23] |
| Subtalar axis orientation | **16° medial to the long axis of the foot, 42° to the horizontal** | in vivo, confirming Inman's cadaver value | VERIFIED [H18] Lundberg 1989, *Acta Orthop Scand* 60 (Suppl 233) |
| Subtalar range of motion | **10–28°** | same | VERIFIED [H18] |
| Talo-crural axial rotation with ligaments intact | **6–15°** | same | VERIFIED [H18] |

**Two rig consequences, both actionable.**

1. **The ankle's limits depend on the knee.** Dorsiflexion is 5.6° larger with the knee bent, because the gastrocnemius crosses both. A static per-joint table cannot express it; the practical version is a coupled clamp `dorsiflexionMax = 21.3 + 5.6·(kneeFlexion/135)` (DERIVED from [H17]; the linear transfer is DEFAULT), which matters exactly in the deep-squat and heel-raise poses the acceptance studies use. The shipped row `foot.L: swing [27, 50], twist 25` (VERIFIED §14) uses 27° of dorsiflexion — the *knee-flexed* clinical mean — so a character squatting with knees extended is allowed 5.6° too much and the heel lifts off. That is the whole class of "heels come up in a squat" bugs, and the number is the explanation.
2. **Inversion/eversion is not about the bone axis.** The subtalar axis is oblique (16° medial of the foot's long axis and 42° above horizontal, [H18], VERIFIED), so a "roll the foot" control implemented as a twist about `foot.L`'s +Y produces the wrong coupling of dorsiflexion with eversion. Implement it as a rotation about a declared axis vector stored in the spec (an `axisOverride` on the joint), or as a helper bone. The **range** to clamp it with is 10–28° total ([H18]) and the shipped `twist 25` sits inside it (VERIFIED/DERIVED).

---

## 12. Heel and toe pivots

| Quantity | Value | Definition | Tag |
| --- | --- | --- | --- |
| First MTP extension needed for normal walking | **≈ 65°** | abstract claim | VERIFIED as stated in [H21] Nawoczenski 1999, *Foot Ankle Int* 20:230 (abstract only — the protocol behind the 65° could not be read, so treat the *task* definition as UNVERIFIED even though the number is) |
| First MTP extension actually measured in gait | **mean 25°, range 14–40°** | in-vivo biplane fluoroscopy/routine capture | VERIFIED [H21 secondary] Allan et al. 2020, *J Foot Ankle Res*, DOI 10.1186/s13047-020-00404-0 |
| Windlass mechanism: arch rise magnitude for a given MTP extension | — | not established from a peer-reviewed source in this pass ("Hikawa" surfaced and could not be verified) | **NOT-FOUND** |
| Heel-rise angle used in the A3 sweep | 25° | rig demonstration | VERIFIED (executed A3: LBS volume −0.66 %, elbow ring unaffected, worst edge stretch 67.5 %) |

The shipped `toe.L: swing [65, 10], twist 0` (VERIFIED §14) is therefore a **feasibility** limit, not a typical-motion limit: it allows the 65° that [H21] says normal walking requires while actual measured walking reaches a mean of 25°. That is the right direction for an error (a rig that cannot dorsiflex the toe cannot push off), but authoring should target 14–40° and the contact system should expect ~25°. Set `twist 0` deliberately: the MTP has negligible axial rotation, so any toe roll in a rig is a modelling artefact.

Heel and toe **pivots** for foot placement are a different object from the joint limits: they are the `heel.*` and `toe.*` contact anchors ([14.7](../14-human-construction/hands-feet.md) §8) whose measured distance to the skin (heel 1.8 mm; toe 31.9 mm on character A) is what a planner actually inherits. A roller-straight-leg gait model needs the ankle→heel and metatarsal-head→toe lever arms; those come from `foot.L.restWorld` minus the anchors, and their current accuracy is bounded by the §8 verification table, not by this chapter.

---

## 13. The shipped elliptical cone clamp, measured against its own contract

The clamp, complete from `src/core.mjs`:

```js
// Elliptical swing cone clamp (reach-cone family). `swing` is a quaternion and
// radii = [halfAngleAboutX, halfAngleAboutZ] in radians, matching the contract's
// `limits.swing: [aX, aZ]`; the twist axis (+Y) is limited separately.
export function clampSwingCone(swing, radii) {
  const angle = quatAngle(swing);
  if (angle < 1e-9) return swing;
  const axis = vnorm([swing[0], swing[1], swing[2]]);
  const rx = radii[0], rz = radii[1];
  const denom = Math.sqrt((axis[0] * axis[0]) / (rx * rx) + (axis[2] * axis[2]) / (rz * rz));
  const scale = angle * denom;
  if (scale <= 1) return swing;
  return quatFromAxisAngle(axis, angle / scale);
}
```

**Derivation of what it actually does** (all symbols radians, DERIVED). With a unit swing axis $\vec a$ and angle $\theta$, the rotation vector is $\vec\omega = \theta\,\vec a$. The gate $\theta\sqrt{a_x^2/r_x^2 + a_z^2/r_z^2} \le 1$ is equivalent to

$$\sqrt{\omega_x^2/r_x^2 + \omega_z^2/r_z^2} \le 1,$$

so the allowed set is the **elliptical disk in rotation-vector space spanned by the axis' x and z components** — the classic reach-cone idea (this family originates with K. Lee 1985, *IEEE JRA* — REPORTED only — and the formulation this code resembles is [H26] Wilhelms & Van Gelder 2001, *J Graphics Tools* 6, DOI 10.1080/10867651.2001.10487539; **VERIFIED: title and venue only — the paper's formulas were not read in this pass**, so agreement with its exact construction is unconfirmed. See also Shao & Ng-Thow-Hing, I3D 2003, DOI 10.1145/641480.641486, VERIFIED as a citation only). When it binds, the result is `angle / scale`, i.e. the returned angle is exactly $1/\text{denom}$, which keeps the axis and shortens the rotation — the right behaviour, because scaling the rotation vector toward the boundary is what a cone clamp means.

**Measured behaviour, and the contract mismatch that was fixed here** (executed `tests/breakdown5.mjs`, VERIFIED). The [v1 interface](../legacy-interface-v1.md) §3 says the radii act "about the bone's local X and Z axes when the twist axis is the bone's +Y". **The code as first written tested `axis[0]` and `axis[1]` — X and Y — so the second radius was inert.** Every "before" row below is the measured defect; the listing above and the final rows are the corrected code, re-verified with `node tests/clamptest.mjs`:

| Radii | Swing input | Axis | Clamped result | Reading |
| --- | --- | --- | --- | --- |
| [40°, 30°] | 50° | +X | **40.000°** | clamps correctly about X |
| [40°, 30°] | 90° | +X | 40.000° | saturates at rx |
| [40°, 30°] | 50° | **+Z** | **50.000° (unchanged)** | **the Z radius is never consulted** |
| [40°, 30°] | 90° | +Z | 90.000° | unlimited |
| [40°, 30°] | 90° | X+Z (45°) | 56.569° | partially clamped, by 1/‖·‖ of the in-plane component |
| [120°, 13°] (`thigh.L`) | 170° | +X | 120.000° | hip flexion wall works |
| [120°, 13°] | 170° | **+Z** | **170.000°** | so hip **abduction is unbounded** in practice, and the 13° was meant to be extension (§9) |
| [161°, 151°] (`upperArm.L`) | 170° | +Z | 170.000° | shoulder "second radius" also inert |
| [20°, 20°] | 39.491° | `[0.870, 0, 0.493]` | **22.987°** | looser than rx=20° because the axis leans out of the tested plane |
| [45°, 45°] | 39.491° | same | 39.491° (unchanged) | no clamp; the boundary is 1/‖(ax,ay)‖·45° = 44.3° |
| **[30°, 20°] (after fix)** | **170°** | **+X** | **30.00°** | `node tests/clamptest.mjs` — the X wall |
| **[30°, 20°] (after fix)** | **170°** | **+Z** | **20.00°** | was 170.00°; the Z wall now actually exists |
| **[30°, 20°] (after fix)** | **170°** | **+Y (twist)** | **170.00°** | correct — twist is bounded by the separate `twist` field, not this cone |

The last row's arithmetic shows the general behaviour: because $\|\vec a\| = 1$ and only two components are tested, a swing whose axis tilts toward Z is *less* constrained, and at $\vec a = \hat Z$ the denominator is 0 and the branch `scale <= 1` returns the swing untouched. **The repair is a two-line change to `src/core.mjs` and it is now APPLIED in this build** (the same change the first draft of this section proposed but had not made):

```js
// twist axis is the bone's +Y in this package's contract:
const denom = Math.sqrt((axis[0] * axis[0]) / (rx * rx) + (axis[2] * axis[2]) / (rz * rz));
```

and additionally guard the degenerate case `denom < 1e-12` (a swing about the twist axis itself, which should be routed to the twist clamp instead of the cone, since a swing axis parallel to the bone axis is the antiparallel/singularity configuration of [H24]).

**Singularity handling to pair with it.** Executed sweep (§12 of [18.1](skeleton-and-spaces.md), reproduced here for the limit path): a rotation of 179.9°, 180° and 180.1° about a fixed oblique axis returns swings of 45.891° each but a twist axis that flips sign between 179.9° and 180.1° (`[1, 0.7, 0.04]` → `[−1, −0.7, −0.04]`) while the twist angle continues through 180°. A clamp keyed on `axis` therefore jumps. [H25] Dai, Potomkin & Shinar 2025 (PACMIGRAPH, DOI 10.1145/3747857, VERIFIED: the paper's stated motivation) is explicit that **existing engine twist limits fail because the twist state is undefined at swing–twist singularities**, and proposes an Euler-based model with two singularity points plus a second singularity-free model. Until such a model is implemented, the pragmatic rig rules are: never let a rest transform sit at exactly 180° (the thigh's 182.5°/177.5° pair in [18.1](skeleton-and-spaces.md) §6 sits either side of it), clamp the *rotation vector* rather than the decomposed swing when the angle is above ~150°, and treat any swing axis whose component along the twist axis exceeds a threshold as "twist leaking into swing" and re-derive it in the parent frame.

**Maya reference for control feel** ([H28], VERIFIED as documentation semantics): per-axis clamps live in the joint node with `minRotateDampRange`/`minRotateDampStrength` easing near the bound, and **there is no native cone limit** — which is precisely why rigs add swing/twist helper joints. If a target pipeline is Maya-based, the shipped cone should be exported as helper-bone pairs rather than as attributes Maya will silently drop.

---

## 14. The shipped limits table with per-row provenance

Verbatim from `src/spec.mjs` (the `limits` object as written; degrees converted by `d = x * Math.PI / 180`, so the stored values are radians):

```js
  const d = (x) => x * Math.PI / 180;
  const limits = {
    pelvis: { swing: [d(40), d(30)], twist: d(40), note: 'lumbar+pelvis combined, in vivo (Anatomy Standard); lumbar flexion 65 / ext 31 / lat 30 / AR 15.3' },
    spine: { swing: [d(20), d(15)], twist: d(15), note: 'share of lumbar ROM across 2 nodes, DEFAULT split' },
    chest: { swing: [d(18), d(12)], twist: d(20), note: 'thoracic regional ROM 26/22/47 (Anatomy Standard, in vivo)' },
    neck: { swing: [d(35), d(35)], twist: d(30), note: 'C2-C7 share; C1-C2 alone is 37.9 +/- 5.1 deg axial (Kang 2019)' },
    head: { swing: [d(40), d(30)], twist: d(45), note: 'occipito-atlantal + remaining cervical axial, total cervical AR 69.7 (Kang 2019)' },
    'clavicle.L': { swing: [d(15), d(30)], twist: d(15), note: 'clavicle elevation 6 deg at 85 humeral elevation, retraction 16, post rotation 31 (Ludewig 2009, n=12)' },
    'upperArm.L': { swing: [d(161), d(151)], twist: d(60), note: 'active flexion 161.5 / abduction 151.5 deg M (Gill 2020, n=2404); swing cone is an approximation of the GH Euler Y-X-Y sequence (ISB Part II)' },
    'forearm.L': { swing: [d(143), d(2)], twist: d(85), note: 'elbow flexion 143 M (Zwerus 2017, n=352); twist = pronation 78 / supination 85' },
    'hand.L': { swing: [d(70), d(70)], twist: d(30), note: 'wrist clinical end-of-range values, NOT population means' },
    'thigh.L': { swing: [d(120), d(13)], twist: d(36), note: 'hip flexion 120.4 +/- 14.5, extension 12.6 +/- 5.9, IR 36.4 (Cheatham 2017, n=200)' },
    'shin.L': { swing: [d(135), d(5)], twist: d(20), note: 'functional knee: gait <90, stairs 90-120, bath ~135 (Rowe 2000)' },
    'foot.L': { swing: [d(27), d(50)], twist: d(25), note: 'ankle DF 21.3 extended / 26.9 flexed (Mudge 2014, n=53 children); PF clinical 23-56' },
    'toe.L': { swing: [d(65), d(10)], twist: 0, note: '1st MTP extension needed for normal walking ~65 deg (Nawoczenski 1999); in-vivo gait mean 25 deg (Allan 2020)' }
  };
  for (const id of Object.keys(limits)) {
    if (id.endsWith('.L')) {
      limits[id.replace('.L', '.R')] = { ...limits[id], mirrored: true };
    }
    if (joints[id]) joints[id].limits = limits[id];
  }
```

Stored radian values (VERIFIED by executing the table, `tests/breakdown5.mjs`) and per-row verdict:

| Joint | swing (rad) | = deg | twist (rad) | = deg | Basis | Tag | Row verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `pelvis` | 0.698132, 0.523599 | 40 / 30 | 0.698132 | 40 | [H16] lumbar 65/31/30/15.3 combined | VERIFIED values, DEFAULT allocation | plausible; needs the spine share subtracted to avoid double-count (§4.3) |
| `spine` | 0.349066, 0.261799 | 20 / 15 | 0.261799 | 15 | 2-node share of lumbar | DEFAULT (self-declared) | fine as a default; document that it is not a measurement |
| `chest` | 0.314159, 0.209440 | 18 / 12 | 0.349066 | 20 | [H16] thoracic 26/22/47 | VERIFIED values, DEFAULT split | 20° twist exceeds the per-node thoracic share; acceptable only if the neck/head rows do not also add rotation |
| `neck` | 0.610865, 0.610865 | 35 / 35 | 0.523599 | 30 | C2–C7 share; [H15] C1–C2 = 37.9 ± 5.1 | VERIFIED source, DEFAULT split | **shape wrong**: mid/lower cervical axial capacity is over-allocated; see §4.2 |
| `head` | 0.698132, 0.523599 | 40 / 30 | 0.785398 | 45 | Oc–C1 + remaining [H15] total 69.7 | VERIFIED source, DEFAULT split | Oc–C1 supplies ~4–5° of axial in reality; 45° here stands in for C1–C2 that has no bone |
| `clavicle.*` | 0.261799, 0.523599 | 15 / 30 | 0.261799 | 15 | [H13] elevation 6, retraction 16, posterior rotation 31 | VERIFIED source | **posterior rotation 31° is not on any bone**; no scapula (§5) |
| `upperArm.*` | 2.809980, 2.635447 | 161 / 151 | 1.047198 | 60 | [H9] active 161.5 / 151.5; ER at side 56.8 | VERIFIED means | 151 is used as a second cone radius and is inert (§13); girdle motion folded into the humerus (§6) |
| `forearm.*` | 2.495821, 0.034907 | 143 / 2 | 1.483530 | 85 | [H10] flexion 143 M, supination 85 | VERIFIED means | good row; second radius 2° is inert in the clamp, so extension is effectively unbounded unless the twist/swing mapping is fixed |
| `hand.*` | 1.221730, 1.221730 | 70 / 70 | 0.523599 | 30 | [H31] clinical end-of-range bands | VERIFIED as clinical, DEFAULT as chosen values | wrong *shape*: a circular cone conflates flexion (≈60 mid) with deviation (≈20 mid) (§8) |
| `thigh.*` | 2.094395, 0.226893 | 120 / 13 | 0.628319 | 36 | [H11] passive means 120.4 / 12.6 / IR 36.4 | VERIFIED means | passive, symmetric twist where IR ≠ ER, and abduction 42.6° has no home (§9) |
| `shin.*` | 2.356194, 0.087266 | 135 / 5 | 0.349066 | 20 | [H19] functional bands; [H23] 16° rotation | VERIFIED sources | sound; screw-home should be a coupled rule, not a static 20° (§10) |
| `foot.*` | 0.471239, 0.872665 | 27 / 50 | 0.436332 | 25 | [H17] DF 26.9 flexed / 21.3 extended; PF clinical 23–56; [H18] subtalar 10–28 | VERIFIED sources | **uses the knee-flexed DF value unconditionally** (§11) and the 25° "twist" stands in for an oblique subtalar axis, which it is not |
| `toe.*` | 1.134464, 0.174533 | 65 / 10 | 0.000000 | 0 | [H21] 65° requirement vs 25° measured | VERIFIED both, with the requirement/observation distinction preserved | correct and honest; author to 14–40°, clamp at 65° |

Rows are copied to `.R` with `mirrored: true` (verbatim loop above), so **no left/right asymmetry is modelled** — which is itself a documented simplification, given [H10] measured < 1° between dominant and non-dominant sides for the elbow (VERIFIED) but [H22] measured a mean side-to-side difference of 3.8° in femoral anteversion with an upper normal limit of 9.8° (VERIFIED).

---

## 15. Validation, gaps and commands

### 15.1 Tests that should gate a limit table

| Test | Method | Status in this build |
| --- | --- | --- |
| Cone clamps about the **declared** axes | rotate a bone 170° about local X, Y and Z, clamp with the row's radii, expect all three bounded | **FAIL** — the Z radius is never consulted: 170° about +Z passes for `thigh.L` [120,13] and `upperArm.L` [161,151] (VERIFIED, §13) |
| Equal-radius cone is isotropic in the tested plane | radii [20,20], swing axis at 45° in the plane, expect 20° | pass in-plane; **looser than rx when the axis tilts toward Z** (39.491° input → 22.987°, VERIFIED) |
| No clamping of twist where anatomy forbids it | `toe.L` twist 0 must reject any axial rotation | pass in value, but the twist path is not clamped by `clampSwingCone` at all (it only clamps swing) — the twist clamp is a separate `twistLimit` consumer, and `twist: 0` is stored but unexercised in the shipped A3 sweep |
| Rest transform not near a singularity | require `abs(restAngle - 180 deg) > epsilon` for every bone | **FAIL** — `thigh.L` 182.50°, `thigh.R` 177.50° (VERIFIED, [18.1](skeleton-and-spaces.md) §6) |
| Limits expressed in the right parent frame | compose parent pose, then clamp the child | covered by the round-trip tests of [18.1](skeleton-and-spaces.md) §13; the clamp itself has no parent-awareness |
| Coupling implemented where the literature demands it | knee→ankle dorsiflexion (§11), elbow→forearm twist (§7), humerus→scapula (§5) | **NOT IMPLEMENTED** (open) |
| Quaternion extraction feeding the clamp | branch-sampling round trip | **FAIL** — see [18.1](skeleton-and-spaces.md) §11 (B5); a posed clamp can be computed from a wrong twist |
| Feasibility of the shipped ranges for the acceptance poses | squat (hips 120, knees 130), heel lift 25, elbow 140 + twist 90 | all inside the table (VERIFIED: A3 executed those poses); the squat's −36.11 % LBS volume is a *skinning* failure, not a limit failure |

### 15.2 What is missing from the sources, stated plainly

**NOT-FOUND after this pass** (do not fabricate replacements; each line says what would resolve it):

- ISB **hip and ankle** rotation sequences — only scanned pages of [H7] Part I were available.
- Glenohumeral-only range per plane (everything in §6 is whole-shoulder).
- Deltoid insertion angle for an upper-arm roll offset.
- Acetabular version norms for a hip rest pose.
- Femoral rollback magnitude / helical-axis primary parameters for the knee.
- Windlass arch-rise magnitude per degree of MTP extension.
- Palm:hand ratio, fingertip arc, heel-to-ball ratio, toe-box cross-section, hallux valgus norms ([14.7](../14-human-construction/hands-feet.md) §2, §6).
- Landsmeer's originals for finger joint geometry (only secondary mentions surfaced), and the Game Programming Gems 4 swing–twist chapter often cited for cone clamps (could not be verified to exist as cited; the reachable primary references are [H24], [H25], [H26]).

### 15.3 Commands

Executed on 2026-12-17, Node v24.15.0, `three@0.187.0` installed in the scratch workspace:

```bash
node tests/acceptance.mjs      # the swing-twist block and the A3 pose sweep, as quoted in out_acceptance.txt
node tests/breakdown5.mjs      # limits table, cone behaviour per axis, hand/thumb axis angles, pronation shares
node tests/breakdown2.mjs      # swing/twist factor anatomy and the near-180deg sweep
node tests/axes.mjs            # per-bone child direction, rest rotation angle, reference-branch triggers
node tests/breakdown9.mjs      # 400 poses sampled inside this table, checked against the extraction branches
```

Values transcribed without re-execution are marked as such in `out_acceptance.txt`; everything tagged VERIFIED above was either reproduced from that file after re-running the suite or printed by one of the listed probes.

### 15.4 One-sentence summary of the chapter

Real ranges are cheap and plentiful; what actually breaks a rig is **which axis a limit acts about, which factorisation of swing and twist you chose, and whether the clamp is tested at the singularities and off-axis directions where the anatomy lives** — all three of which this build measured failing, and all three of which have two-line fixes recorded above.
