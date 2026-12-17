[Package index](../index-human-14-18.md) / [Human construction](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# References, provenance and gaps — Guide 14

**Guide 14** · sources · bibliography for topics 14.1–14.9 · three@0.187.0 · research pass 2026-12-16 → 2026-12-17

This is the only place in the package that records full bibliographic detail. Topic files cite the stable IDs (`[A1]`, `[A2]`, …) so that a number can be traced to a document without leaving the file that uses it. Every ID below is used by at least one file in this subject; the last table maps IDs to the claims and the files.

> **Correction warning.** Anything in this list marked **REPORTED** was transcribed from the shipped module's own source strings and was **not** opened by the writer of 14.1–14.3. Do not treat a REPORTED row as verified, and do not add page numbers or values to one. The legacy capsule route in the existing skill (Guide 06 `rig-listing.md` + `autoSkin`) is documented in [18-rigging-deformation/sources.md](../18-rigging-deformation/sources.md) and in [audit.md](audit.md); it is a diagnostic baseline, not a citation supporting anything in Guide 14.

## 1. Verified bibliography

### Anthropometry and body composition

**[A1]** Gordon CC, et al. (2014). *2012 Anthropometric Survey of U.S. Army Personnel (ANSUR II): Summary Statistics*. NSRDEC-TR-15/007, U.S. Army Research Institute of Environmental Medicine; DTIC accession ADA611869. $N = 6068$ (4082 male / 1986 female), 93 measurements. Raw person-level data released publicly 31 May 2017. **Supports:** every stature fraction, breadth, depth and girth median in [14.1](measurements.md) §A; the bideltoid/biacromial 1.23× deltoid case in [14.1](measurements.md) §C1; the sex-difference table; the input to the ellipse inversions in [14.1](measurements.md) §D. **Limit:** the per-measurement protocol definitions (level, arm position, instrument) were not readable in this pass — gap G14; no children.

**[A2]** Merrill Z, Perera S, Cham R (2019). *Accuracy of methods to estimate segment masses and lengths…* J Biomech 96:109349. DOI 10.1016/j.jbiomech.2019.109349 (PMC6905426). $n = 280$ working adults, 148 F, age 44.9 ± 13.4 y, DXA reference. **Supports:** the four segment endpoint definitions used by `spec.mjs` (thigh = greater trochanter → knee centre; shank = knee centre → lateral malleolus; upper arm = acromion → lateral humeral epicondyle; forearm = lateral epicondyle → ulnar styloid); the "within 5 % of DXA, torso ≤3 %, legacy models up to 60 % wrong" accuracy claims in [14.1](measurements.md) §B. **Limit:** the paper's own mean segment lengths were not transcribed — gap G12, which is why `kneeFractionOfLeg = 0.51` stays a DEFAULT.

**[A10]** Fang Y, et al. (2017). *Segment mass and centre of mass … by DXA*. J Biomech 55:11-17. DOI 10.1016/j.jbiomech.2017.01.036. $n = 100$ (78 M / 22 F), mean age 38–46 y, **spinal-cord-injury population**. **Supports:** [14.1](measurements.md) §H — trunk 48.8–52.0 % M / 47.2–50.0 % F; thigh 10.7–11.9 / 11.6–12.4; shank 3.3–3.8 / 3.4–3.7; upper arm 3.3–3.7 / 2.9–3.3; forearm 1.4–1.5 / 1.2–1.3; the COM-as-%-segment-length figures (trunk 54.8 ± 1.6 M / 55.2 ± 2.3 F, thigh 41.6 ± 2.5 / 40.3 ± 2.6, shank 43.2 ± 1.1 / 42.0 ± 1.8, upper arm 54.7 ± 2.5 / 53.2 ± 7.9, forearm 43.2 ± 1.0 / 43.4 ± 0.9); and the male excess of 5.0 % (trunk), 11.6 % (upper arm), 19.3 % (forearm) in normalised segment mass. **Limit:** head, hand and foot masses NOT-FOUND — gap G11. Population caveat must travel with the numbers.

**[A12]** Minetto MA, et al. (2022). *…Anthropometric Site Definitions and Waist Circumference Trends*. J Pers Med 12(6):906. DOI 10.3390/jpm12060906. **Supports:** the waist site definition ("at the small of the back between the lower rib and top of the iliac crest", i.e. above the umbilicus) used to justify `waistY` sitting 30.9 mm above the crest station in [14.2](anatomical-forms.md) §C3; site definitions for biceps, forearm, thigh, calf and neck girths; the male cohort waist means moving 93.5 → 99.5 cm across 1993–2019 in [14.1](measurements.md) §G1.

**[A13]** Ng BK, et al. (2016). *Agreement between anthropometric variables… derived from 3D body scans vs tape*. Eur J Clin Nutr 70(11):1265-1270. DOI 10.1038/ejcn.2016.109. **Supports:** the measurement-instrument budget in [14.1](measurements.md) §D — scan-derived versus tape circumferences give a waist bias of 1.75 cm, a hip bias of 3.17 cm, $R^2 = 0.95 / 0.92$.

**[A17]** Davidson LE, et al. (2011). *Ethnicity-age, sex, and BMI effects… skinfold thicknesses and fat plus fat-free components*. Med Sci Sports Exerc 43(3):542-549. DOI 10.1249/MSS.0b013e3181ef3f07. $n = 1675$, adults 18–110 y. **Supports:** [14.2](anatomical-forms.md) §A — mean skinfolds (mm) by site and ethnicity, men Caucasian/AA/Hispanic/Asian biceps 5.4/6.8/8.1/5.4, triceps 12.6/14.1/13.7/12.6, subscapular 15.0/18.4/22.7/16.5, suprailiac 12.2/15.8/21.2/12.9; women biceps 9.1/15.0/20.1/8.6, triceps 20.8/27.3/28.4/21.4, subscapular 14.9/24.0/31.5/19.2, suprailiac 14.2/22.0/25.5/17.3; and the two conversion conventions (skinfold = 2× adipose thickness; subtract ~1 mm dermis).

**[A19]** Chambers AJ, et al. (2009). *The influence of obesity on body composition…* Eur J Appl Physiol. DOI 10.1007/s00421-009-1243-0 (PMC2820296). $n = 83$, aged ≥65 y. **Supports:** the `build`/age rule in [14.1](measurements.md) §G1 and [14.2](anatomical-forms.md) §A — obesity shifts mass to the trunk and away from thigh and shank.

**[A15]** MSD Manual (Professional version). *Physical Growth of Infants and Children*. **Supports:** the crown-to-pubis : pubis-to-heel ratios 1.7 at birth, 1.5 at 12 months, 1.2 at 5 y, 1.0 after 7 y, converted to station fractions in [14.1](measurements.md) §G2. **Limit:** a tertiary clinical reference; no $n$, no method.

**[A16]** Domljan D, et al. (2024). *Head-to-body proportionality (head-length canon) in children and adolescents*. Appl Sci 14(16):7185. DOI 10.3390/app14167185. $n = 1307$, ages 2–16 y. **Supports:** the canon values 4 HL newborn, 5.59/5.72 at 2 y, 5.99 at 4–5 y, 7.50/7.60 at 15 y, adult canon 7.5–8 HL, Vitruvius 1/8 HL, Richer 7.5 HL — used in [14.1](measurements.md) §G2 to independently corroborate the legacy `headHeight = 0.130 H` fraction (7.69 HL) and in [14.2](anatomical-forms.md) §G.

### Landmarks, joint centres and reporting conventions

**[A3]** Samart et al. (2014). *Upper arm length (lateral acromion → lateral epicondyle).* J Med Assoc Thai. **Supports:** 29.8 ± 1.7 cm, range 26.3–33.0 → the adopted `upperArmLength = 0.1698 H` and the conflict analysis in [14.1](measurements.md) §F1. **Limit:** $n$ unstated in the string carried by `spec.mjs` SOURCES; the exact acromion sub-landmark differs from [A2]'s definition (§F1, UNVERIFIED 5–10 mm consequence).

**[A4]** Hara R, et al. (2016). *In vivo hip joint centre prediction…* Sci Rep 6:37707. DOI 10.1038/srep37707. $n = 157$ cadavers. **Supports:** the leg-length regression `PA = 11 − 0.063·LL`, `ML = 8 + 0.086·LL`, `IS = −9 − 0.078·LL` (mm, LL in mm) with per-axis MAE 5.2 / 4.4 / 3.8 mm, and the finding that sex terms improved error by <0.2 mm — quoted and computed but **not applied** in `spec.mjs` because the pelvic reference frame was not established ([14.1](measurements.md) §F2, §B).

**[A5]** Aljuhani WS, et al. (2023). *Distal femoral anatomy / joint-line offsets.* J Exp Orthop 10:62. DOI 10.1186/s40634-023-00621-z. 130 knees, MRI. **Supports:** lateral epicondyle → joint line 24.4 ± 2.8 mm (M 25.6 ± 2.4, F 22.5 ± 2.3) and medial 18.6 ± 2.5 mm — the oblique joint line in [14.2](anatomical-forms.md) §E and the knee error budget in [14.1](measurements.md) §B1.

**[A6]** Yin L, et al. (2015). *The anatomical transepicondylar axis … in vivo biplanar fluoroscopy.* PLoS ONE 10(6):e0128877. $n = 20$. **Supports:** the TEA lies 6.7 ± 2.2 mm medial and 3.2 ± 1.5 mm superior/anterior to the functional flexion–extension axis — [14.2](anatomical-forms.md) §E and the RSS combination in [14.1](measurements.md) §B1.

**[A7]** Cho JC, Reckelhoff K (2019). *Interrater reliability of palpated landmarks…* Chiropr Man Therap 27:47. DOI 10.1186/s12998-019-0269-4. $n = 16$ palpators. **Supports:** palpation error SD 15.8 ± 10.2 mm (lateral malleolus), 12.6 ± 9.9 mm (lateral humeral epicondyle), 7.8 ± 7.5 mm (medial meniscus), and the ultrasound-guided retest 3.7 / 6.5 / 2.6 mm — `spec.mjs notes.landmarkUncertainty` and the whole error budget in [14.1](measurements.md) §B1.

**[A8]** Fiorentino NM, et al. (2015). *In vivo hip joint center estimation error … dual fluoroscopy.* Ann Biomed Eng. DOI 10.1007/s10439-015-1522-1. $n = 11$. **Supports:** mean skin-marker error to the true femoral head centre — Bell 18.5, Davis 22.7, Harrington 13.2, STT 11.1, SCoRE 10.8 mm; with bony inputs 1.2–1.4 mm — [14.1](measurements.md) §B1, §J rule 4.

**[A9]** de Leva P (1996). *Adjustments to Zatsiorsky-Seluyanov's segment inertia parameters.* J Biomech 29(9):1223-1230. DOI 10.1016/0021-9290(95)00178-6. **Supports:** nothing numerically in this package. The methodological point — re-referencing segment parameters from skeletal landmarks to joint centres — is the reason Guide 14 places joints at joint centres. **The numeric tables were NOT readable in this pass**, so no de Leva value appears anywhere in Guide 14; any de Leva number encountered elsewhere is **REPORTED**, not verified. Gap G15.

**[A18]** Wu G, Cavanagh PR (1995). *ISB recommendation on the definition of reporting conventions for joint motion calculations.* J Biomech 28(10):1257-1261. DOI 10.1016/0021-9290(95)00017-C. Wu G, et al. (2002). *ISB recommendations Part I: ankle, hip and spine.* J Biomech 35(5):543-548. DOI 10.1016/S0021-9290(01)00222-6. Wu G, et al. (2005). *ISB recommendations Part II: shoulder, elbow, wrist and hand.* J Biomech 38(5):981-992. DOI 10.1016/j.jbiomech.2004.05.042. **Supports:** the frame-sequences and axis-naming referred to in the shipped joint-limit notes (`upperArm.L` "GH Euler Y-X-Y (ISB Part II)") and the coordinate-space vocabulary in [18.1](../18-rigging-deformation/skeleton-and-spaces.md). **Limit:** conventions, not dimensions; the recommended joint-centre coordinates were not transcribed — gap G16.

**[A20]** Cooperstein R, Truong F (2017). *Palpation of the iliac crest level.* J Can Chiropr Assoc 61(2):106-120. **Supports:** palpated iliac crest averages vertebral level L3.4–L3.6 rather than the L4/L5 disk — used in [14.2](anatomical-forms.md) §C3/C5 to place the waist above the crest. **Limit:** no DOI recorded in this pass.

**[A14]** Knutson GA (2005). *Structural and functional leg-length inequality.* Chiropr Osteopat 13:11. DOI 10.1186/1746-1340-13-11. $n = 573$ (and 2978 for prevalence). **Supports:** mean structural inequality 5.21 mm (SD 4.1), ~90 % of people asymmetrical, 20.1 % with ≥10 mm, >20 mm in about 1/1000 — `spec.mjs` `limbBias` and the distribution critique in [14.1](measurements.md) §G3.

### Shape construction and body models

**[A21]** Loper M, Mahmood N, Black MJ (2015). *SMPL: A Skinned Multi-Person Linear Model.* ACM Trans Graph 34(6) (SIGGRAPH Asia). DOI 10.1145/2816795.2818013. **VERIFIED from the MPI project PDF:** 6890 vertices; 23 joints plus root; LBS Eq (5) $M(\beta,\theta)=W(T_P(\beta,\theta),J(\beta),\theta,W)$; Eq (6) $T_P = \bar{T} + B_S(\beta) + B_P(\theta)$; Eq (8) $B_S=\sum_n \beta_n S_n$; Eq (9) $B_P=\sum_n (R_n(\theta)-R_n(\bar\theta))P_n$ with 207 pose blendshapes; 10 shape components by default; trained on 1786 registrations of 40 subjects plus CAESAR registrations (1700 M / 2100 F); ≤4 bones per vertex; licence — Max-Planck-Gesellschaft, non-commercial research/education/artistic use only, commercial use requires written permission, redistribution forbidden. **Supports:** [14.3](parametric-shape.md) §C6 and §F. **The face count 13768 was NOT-FOUND in the paper** and is not stated anywhere in Guide 14 (gap G17).

**[A22]** Anguelov D, et al. (2005). *SCAPE: Shape Completion and Animation of People.* ACM Trans Graph 24(3):408-416 (SIGGRAPH). DOI 10.1145/1073204.1073207. **VERIFIED from the PDF:** per-triangle 3×3 linear maps; pose term $Q$ regressed from the twists of the two nearest joints (6 parameters per triangle); shape by PCA of those matrices; smoothness weight $w_s = 0.001$; fitted from 70 poses of one person; shape set 37 people plus 8 CAESAR meshes; ~50k triangles; Cyberware WBX scans at ~200k points each; Section 9 limitations — no muscle-shape coupling, cannot distinguish a flexed from a lax biceps, unsuitable for faces, armpit artefact from hole-filling. No open licence found. **Supports:** [14.3](parametric-shape.md) §C6, §F and the contraction caveat in [14.2](anatomical-forms.md) §I.

**[A23]** Hasler T, et al. (2009). *A Statistical Model of Human Pose and Body Shape.* Comput Graph Forum 28(2):337-346. DOI 10.1111/j.1467-8659.2009.01373.x. **Supports:** ~550 full-body laser scans of 114 subjects on one symmetric template; components rejected by generalisation rather than eigenvalue order — [14.3](parametric-shape.md) §C6.

**[A24]** Barr AH (1981). *Superquadrics and Angle-Preserving Transformations.* IEEE Comput Graph Appl 1(11). DOI 10.1109/MCG.1981.1673799. **VERIFIED:** $x = a\cos^{E}t$, $y = b\sin^{E}t \iff (x/a)^{2/E}+(y/b)^{2/E}=1$; the solid inside/outside function $f = [(x/a_1)^{2/e_2}+(y/a_2)^{2/e_2}]^{e_2/e_1} + (z/a_3)^{2/e_1}$; and Barr's own behaviour note — $e<1$ somewhat square, $e=1$ round, $e=2$ flat bevel, $e>2$ pinched. **Supports:** the whole of [14.3](parametric-shape.md) §D, including the flagged convention inversion (modern Lamé $n = 2/E$, so $n=2$ is an ellipse, $n\to\infty$ a box, $n=1$ a diamond) that governs every `exponent` in `body.mjs`.

**[A25]** Markosian L, Cohen JM, Crulli T, Hughes JF (1999). *Skin: A Constructive Approach to Modeling Free-form Shapes.* Proc SIGGRAPH '99. Author PDF at cs.brown.edu. **Supports:** [14.3](parametric-shape.md) §H — particles grown over polyhedral skeletons, explicit connectivity via constrained Delaunay, Loop smoothing, and self-intersection prevented by creasing in Section 5; explicitly **not** watertight-by-loft in the structured sense this route needs.

**[A26]** Blender Foundation. *Skin Modifier* (Blender Manual, docs.blender.org). **Supports:** [14.3](parametric-shape.md) §H — per-vertex radius; "output is mostly quads, although some triangles will appear around intersections"; a branch point is any vertex with ≥3 edges; `Create Armature` makes one bone per skeleton edge.

**[A27]** MakeHuman Community / MakeHuman Protocol Foundation (MPFB2), GitHub repositories and documentation. **Supports:** [14.3](parametric-shape.md) §F — code GPLv3; assets (base mesh, morph targets, modifiers, rigs, textures) CC0 1.0 with "no claim whatsoever over output"; the mechanism is a fixed artist-authored base mesh plus morph targets rather than scan PCA; no peer-reviewed description of the system exists.

**[A28]** Abdrashitov R, Bang S, Levin DIW, Singh K, Jacobson A (2021). *Interactive Modelling of Volumetric Musculoskeletal Anatomy.* ACM Trans Graph (SIGGRAPH). DOI 10.1145/3450626.3459769; arXiv:2106.05161. **Supports:** [14.3](parametric-shape.md) §C6 as the volumetric, anatomy-structured alternative — strokes along muscle paths grow bone/muscle volumes inside an envelope; needs a template body and interactive authoring, so it is out of the code-only route.

**[A29]** Lorensen WE, Cline HE (1987). *Marching Cubes: A High Resolution 3D Surface Construction Algorithm.* Computer Graphics 21(4). DOI 10.1145/37402.37422. Ju T, Losasso F, Schaefer S, Warren J (2002). *Dual Contouring of Hermite Data.* ACM Trans Graph 21(3):339-346. DOI 10.1145/566654.566586. Wyvill G, McLean A, Field A (1986). *Animating Soft Objects.* Vis Comput 2(4):235-242. DOI 10.1007/BF01900347. **Supports:** [14.3](parametric-shape.md) §C5 — the implicit route's meshers and the blending primitives.

**[A30]** Wang W, Jüttler B, Zheng D, Liu Y (2008). *Computation of Rotation Minimizing Frames.* ACM Trans Graph 27(1):1-18. DOI 10.1145/1330511.1330513. Bishop RL (1975). *There is More than One Way to Frame a Curve.* Amer Math Monthly 82(3). DOI 10.1080/00029890.1975.11993807. Wang W, Joe B (1997). *Robust computation of the rotation minimizing frame for sweep surface modeling.* Comput Aided Des 29(5):379-391. DOI 10.1016/0010-4485(96)00077-2. **Supports:** [14.3](parametric-shape.md) §C2 (the frame problem for generalized cylinders, and why `body.mjs`'s per-segment projection frame is the Wang–Joe family rather than the exact double-reflection frame) and the frame derivation in [14.4](profiles-and-lofts.md).

## 2. Bibliographic strings carried by the shipped code, not opened by this writer

These appear verbatim in `src/spec.mjs`'s `SOURCES` map or in its joint-limit notes. They are **REPORTED**: the strings were transcribed from the module, the documents were not opened during the 14.1–14.3 pass, and the numbers derived from them belong to the rigging side of the package. Anyone quoting them should treat [audit.md](audit.md) as their status record.

| Key in `SOURCES` | String carried by the code | Where it is consumed |
| --- | --- | --- |
| `GILL` | Gill et al. 2020, PMC7549223 — active shoulder ROM, $n = 2404$ | `upperArm.*` limits (161° / 151°) in [18.2](../18-rigging-deformation/joint-mechanics.md) |
| `ZWERUS` | Zwerus et al. 2017, Shoulder Elbow, DOI 10.1177/1758573217728711 — elbow ROM, $n = 352$ | `forearm.*` flexion limit |
| `CHEATHAM` | Cheatham et al. 2017, IJSPT 12(6), PMC5685413 — hip ROM, $n = 200$, mean age 27.2 y | `thigh.*` limits |
| `MUDGE` | Mudge et al. 2014, JPOB 23(1) — ankle dorsiflexion, $n = 53$ children 4–16 y | `foot.*` limits (a **child** sample on an adult rig — flagged in [18.2](../18-rigging-deformation/joint-mechanics.md)) |
| `KANG` | Kang et al. 2019, PLoS ONE 14(4):e0215357 — cervical axial rotation in vivo, $n = 20$ | `neck`, `head` limits |
| `ROWE` | Rowe et al. 2000, Gait Posture 12:177 — functional knee flexion by activity | `shin.*` functional range |
| `PATIL` | Patil et al. 2017, JCDR 11(9):AC05 — metatarsal and pedal phalanx lengths, $n = 60$ | the heel→ball fraction (28.0 + 11.1 + 22.5 = 61.6 mm) in [14.7](hands-feet.md) |
| `REDDY` | Reddy et al. 2024, Indian J Plast Surg 57(4):270 — metacarpal lengths, $n = 100$ hands | finger segment lengths in [14.7](hands-feet.md) |
| `SCIBEK` | Scibek et al. 2012, JMPT — scapulohumeral rhythm, $n = 13$ | [14.2](anatomical-forms.md) §D, [18.2](../18-rigging-deformation/joint-mechanics.md) |
| `LUDWIG` | Ludewig et al. 2009, JBJS, DOI 10.2106/JBJS.G.01483 — clavicle kinematics, $n = 12$ | `clavicle.*` limits (6° elevation at 85° humeral elevation) |
| `FEIX` | Feix et al. 2016, IEEE THMS — grasp taxonomy, 33 grasp types | the ≤50 mm grasp aperture check in [14.7](hands-feet.md) |
| `MERILL` | alias of [A2]; the key is misspelled (no second "L"), and `spec.mjs` line 153 additionally reads the non-existent `SOURCES.MERILL_DEF` before falling back to a literal definition string | `src` labels on `upperArmLength` and `thighLength`; no numeric effect |
| `MSD`, `KNUTSON`, `CHO`, `DAVIDSON`, `HARA`, `ALJUHANI`, `NATHAN`, `FANG`, `ANSUR`, `SAMART` | aliases of [A15], [A14], [A7], [A17], [A4], [A5], [A11], [A10], [A1], [A3] | as above |
| `SKILL` | "Legacy Guide 06 Table 10-1 (Drillis & Contini fractions), NOT re-verified in this pass" | the three `notes.conflicts` rows in [14.1](measurements.md) §F; the UNVERIFIED `handLength`/`footLength`/`headHeight` fractions |
| inline strings | "Anatomy Standard" (lumbar/thoracic regional ROM), "LSUHSC orthopaedic protocol" (2–3° femoral valgus), Nawoczenski 1999 and Allan 2020 (first MTP), "Reported" stature-forearm regression | [14.1](measurements.md) §B2/§E3, [14.2](anatomical-forms.md) §C4, [18.2](../18-rigging-deformation/joint-mechanics.md). No venue or DOI recorded — treat all as REPORTED. |

## 3. Provenance summary

- **Who opened what.** Every `[A…]` entry above was opened during the research pass dated **2026-12-16 → 2026-12-17**, by the lead researcher or by the assigned subagent, and the values in [14.1](measurements.md), [14.2](anatomical-forms.md) and [14.3](parametric-shape.md) are transcriptions or arithmetic on those transcriptions. Entries marked REPORTED in §2 were **not** opened by the writer of 14.1–14.3; they are quoted from `src/spec.mjs`.
- **What was executed, not looked up.** All figures labelled "executed" in the three topic files came from running the shipped modules on this machine (`src/spec.mjs`, `src/body.mjs`, and standalone re-implementations of `ellipseFromCircumference` and the Ramanujan II / exact-perimeter comparisons), plus the acceptance ledger in §5 of [construction-study.md](construction-study.md). Node printed them; nothing was inferred from a render.
- **No visual verification.** No frame was rendered or inspected in this pass. Every statement about appearance is a measured geometry quantity or a labelled expectation — see [audit.md](audit.md) §Verification limits.
- **Three.js version actually inspected: `0.187.0`**, installed from npm into the verification workspace and read from `node_modules/three/package.json` (`0.187.0`); the shipped `package.json` pins `"three": "^0.187.0"`. **No Three.js API behaviour is claimed in 14.1, 14.2 or 14.3**: these three files are measurement, anatomy and construction-route material, and the API-level verification (core versus add-on, `BufferGeometry` attributes, `SkinnedMesh`) lives in [14.8](topology-and-surface.md) and [18.3](../18-rigging-deformation/threejs-binding.md). Where an add-on is named here (`MarchingCubes`, subdivision modifiers, `LoftGeometry`) the text says explicitly that it was not re-verified at this version.
- **Arithmetic transparency.** Where a value is DERIVED, the operation is shown inline (for example $50.9/41.5 = 1.227$, $\sqrt{7.8^2+2.8^2+6.7^2} = 10.66$ mm, $1.248/5.82115 = 0.21438$ m). No DERIVED figure in this subject uses a number that is not either in [A1]–[A30] above, in `src/spec.mjs`, in `src/body.mjs`, or printed by the acceptance run.

## 4. NOT-FOUND register

Each row names the gap, where it bites, and what document would close it.

| ID | Missing | Consequence in the build | What would settle it |
| --- | --- | --- | --- |
| **G1** | Peer-reviewed limb anteroposterior : medio-lateral cross-section ratios | every limb and trunk AP:ML value is DEFAULT; [14.2](anatomical-forms.md) §I is the weakest chain in the subject | cadaveric or MRI cross-section series reporting AP and ML diameters per station |
| **G2** | The specific thigh ratio trend (0.80 → 0.88 down the segment) | the thigh's shape change toward the knee is an opinion | the same series, thigh stations only |
| **G3** | ANSUR II upper-arm and forearm circumferences (the survey carries them; the values were not extracted) | arm girths 0.230–0.292 m are DEFAULT; only the wrist is measured. Referenced by name in `body.mjs` line 303 | [A1] summary-statistics tables, arm-girth rows |
| **G4** | Palm-length-to-hand-length ratio | `handY = wristY − 0.55 × handLength` is DEFAULT | [A2]-style digit/palm registration data |
| **G5** | Toe-box / forefoot cross-section | the foot's distal section is a shape guess | foot-sole scanning studies |
| **G6** | ANSUR II neck circumference and head breadth | the neck and skull rows are fractions of $H$ with an unresolved semi-axis/diameter ambiguity — [14.2](anatomical-forms.md) §G | [A1] summary tables for `Neck circumference`, `Head breadth`, `Head length` |
| **G7** | Per-muscle-belly cross-section sizes | bump amplitudes (6–9 mm) are conventions, not measurements | MRI or ultrasound muscle cross-sectional-area atlases at defined stations |
| **G8** | ANSUR II inter-measurement correlations | bodies generated by independent jitter are unphysical; the 3-factor model in [14.1](measurements.md) §E4 is a stand-in | the public ANSUR II person-level file (released 2017-05-31), correlation matrix |
| **G9** | CAESAR access and licence terms | no CAESAR value is used anywhere; the row in [14.1](measurements.md) §A is unfilled | the CAESAR data-access documentation |
| **G10** | de Leva (1996) numeric tables [A9] | no re-referenced inertia parameters are available to this package | the paper's tables (paywalled in this pass) |
| **G11** | Head, hand and foot segment masses [A10] | `head 0.071`, `hand 0.006`, `foot 0.0145` are DEFAULT and are where the shipped fractions' 3.50 % surplus concentrates | a DXA study of all 15 segments in a non-injured population |
| **G12** | Merrill et al. [A2] mean segment lengths by sex | the `kneeFractionOfLeg = 0.51` split stays DEFAULT; the shipped shank is 16.5 mm longer than the thigh span | [A2] results tables |
| **G13** | Vertical offset, greater trochanter → femoral head centre | `hjcSuperior = 0.0` places the hip joint at the trochanteric station | [A4]'s pelvic frame definition, or a cadaveric series |
| **G14** | ANSUR II protocol definitions for waist / chest breadth / chest depth / chest circumference | the chest triple is provably inconsistent as an ellipse ([14.1](measurements.md) §F4) and the waist level is inferred from [A12] instead | the ANSUR II procedures manual |
| **G15** | Patellar tendon and joint-line geometry below the patella; retromalleolar and Achilles section values | the knee and ankle contours are amplitude guesses ([14.2](anatomical-forms.md) §F) | imaging series referenced by [A5][A6]-class studies |
| **G16** | ISB Part I/II recommended joint-centre coordinates [A18] | bone origins come from [A1] stations rather than ISB definitions | the ISB papers' figures/tables |
| **G17** | SMPL face count (the often-quoted 13768) | not stated anywhere in Guide 14 | the SMPL paper's implementation section or the model file itself |
| **G18** | Radiocarpal joint offset proximal to the ulnar styloid | `wristY` is at the styloid, so the wrist bone origin is distal to the joint | [A2]-class wrist registration |
| **G19** | ISO 8559 / ISO 7250 contents and terms; the Drillis & Contini primary source behind the legacy fractions | the legacy 0.186 / 0.530 / 0.285 constants have no traceable origin in this package | the ISO catalogue entries; the original 1966 report |

## 5. Rejected, and why

Recorded so that a later reader does not re-add them. These were searched for and could not be established as openable, correctly-attributable sources during this pass; **no number, name or method in Guide 14 depends on any of them**, and none may be cited:

- *BodyBuilder: Interactive Structured Model Design* (attributed to Yu et al., 2012) — provenance not established.
- *Character Models Aligned on Contour Curves* — not established.
- *Dynasty* (attributed to Larson et al.) — not established.
- *Muscle Builder* (attributed to Guaillon-Corvar) — not established.
- BSDF body model (attributed to Botsch et al., 2010) — the method exists in circulation; this package never opened the paper, so §C of [14.3](parametric-shape.md) does not describe it.
- SLM (Lassner et al., 2017), 3DQ, Hui & Zhang (2001), Paulsen's super-ellipse generalized cylinders (1985) — not established.
- The Catmull–Clark (1978) DOI as commonly quoted, and the attribution "double reflection is the Wang–Zorin–Jacobson paper" — both wrong or unresolvable; the double-reflection frame is **[A30]** (Wang, Jüttler, Zheng, Liu 2008).

## 6. ID → claim → file map

| ID | Load-bearing claims used in this subject | Files |
| --- | --- | --- |
| A1 | medians, fractions, 1.23× deltoid case, sex ratio table | 14.1 §A–F, 14.2 §C–F, 14.3 §B |
| A2 | segment endpoint definitions, ±5 %/≤3 %/60 % accuracy | 14.1 §B, 14.2 §E–H |
| A3 | upper arm 29.8 ± 1.7 cm, conflict 0.1698 vs 0.186 | 14.1 §B, §F1 |
| A4 | hip-centre regression, MAE, frame ambiguity → not applied | 14.1 §B1, §F2 |
| A5, A6 | knee joint line and axis offsets | 14.1 §B1, 14.2 §E, §F |
| A7 | palpation SD 15.8 / 12.6 / 7.8 mm, ultrasound retest | 14.1 §B1, 14.2 §E–H |
| A8 | hip-centre method errors 10.8–22.7 mm vs 1.2–1.4 mm | 14.1 §B1, §J |
| A9 | joint-centre re-referencing only (no numbers) | 14.1 §B |
| A10 | segment masses, COM fractions, male excess | 14.1 §H |
| A11 | thorax AP:transverse 0.46 → 0.69 trend | 14.1 §F3, 14.2 §C2 |
| A12, A20 | waist site, crest vertebral level | 14.2 §C3, §C5 |
| A13 | scan vs tape girth bias 1.75 / 3.17 cm | 14.1 §D |
| A14 | leg-length inequality 5.21 mm, SD 4.1, 20.1 % ≥10 mm | 14.1 §G3 |
| A15, A16 | child station ratios, head-length canon | 14.1 §G2, 14.2 §G |
| A17, A19 | skinfold→adipose budget, obesity mass shift | 14.2 §A, 14.1 §G1 |
| A18 | ISB reporting conventions (vocabulary only) | 14.1 §B, 14.2 §D |
| A21–A23 | SMPL / SCAPE / Hasler: mechanism, data, licence | 14.3 §C6, §F |
| A24 | superellipse algebra and the exponent inversion | 14.3 §D |
| A25, A26 | skeleton-over-skin construction and its output | 14.3 §H |
| A27 | MakeHuman licence split, morph-target mechanism | 14.3 §F |
| A28 | volumetric musculoskeletal authoring | 14.3 §C6 |
| A29 | marching cubes / dual contouring / metaballs | 14.3 §C5 |
| A30 | rotation-minimising and projection frames | 14.3 §C2, 14.4 |

See also [18-rigging-deformation/sources.md](../18-rigging-deformation/sources.md) for the motion, skinning and rig-side bibliography; the two lists are independent and do not share IDs.
