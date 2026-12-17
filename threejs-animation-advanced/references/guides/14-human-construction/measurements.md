[Package index](../index-human-14-18.md) / [Human construction](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Measurements and anthropometry

**Guide 14** · Topic 14.1 · Measurements and anthropometry

> **Read when** the figure's proportions look wrong; when you only know a height and need every other number; when two measurement sources disagree; when you need circumferences, breadths or joint centres instead of a stylised stick figure; when someone asks "how do I make this person look heavy / old / unequal-legged".

**Required inputs** a stature in metres, a sex label used only as a fraction-set selector, optionally a body mass, a girth multiplier (`build`), a limb multiplier and a seed.
**Expected outputs** the `measurements`, `landmarks` and `derived` blocks of a `CharacterSpec` ([interface §3](../legacy-interface-v1.md)): five vertical stations, six breadths/depths, seven circumferences, four segment lengths, every one of them tagged `VERIFIED` / `DERIVED` / `DEFAULT` / `UNVERIFIED`, plus an error budget that says how far the joint centres can be trusted.
**Prerequisites** none. This is the entry point of Guide 14.
**Related topics** [anatomical-forms.md](anatomical-forms.md) (what the numbers mean on a body) · [parametric-shape.md](parametric-shape.md) (which construction consumes them) · [construction-study.md](construction-study.md) (the same table executed for two characters) · [18.1 skeleton-and-spaces](../18-rigging-deformation/skeleton-and-spaces.md) (the same landmarks as bone origins) · [diagnosis.md](diagnosis.md) · [sources.md](sources.md)

> **Correction warning.** The legacy route in the existing skill (Guide 06 `rig-listing.md` proportions table plus `autoSkin`) derives every body dimension from a handful of stature fractions attributed to Drillis & Contini and ships one capsule per segment. It is a **diagnostic baseline only**, not the recommended route. Three of its fractions conflict with the measured medians used here — upper arm 0.186 vs 0.1698, trochanteric height 0.530 vs 0.512 — and the capsule assembly has no cross-section to attach a girth to at all. See §Conflicts below and [audit.md](audit.md) §Supersessions.

Contents of this file:

- [A. Which anthropometric source, and what it cannot give you](#a-which-anthropometric-source-and-what-it-cannot-give-you)
- [B. Landmarks, their definitions, and the joint-centre error budget](#b-landmarks-their-definitions-and-the-joint-centre-error-budget)
- [C. Segment length versus external surface dimension](#c-segment-length-versus-external-surface-dimension)
- [D. Circumference to section: the inversion, derived with intermediates](#d-circumference-to-section-the-inversion-derived-with-intermediates)
- [E. Fitting missing measurements](#e-fitting-missing-measurements-allometry-isometry-and-regressions)
- [F. Conflicts: resolving incompatible input](#f-conflicts-resolving-incompatible-input)
- [G. Build, age and asymmetry as deterministic variation](#g-build-age-and-asymmetry-as-deterministic-variation)
- [H. Body mass and segment mass](#h-body-mass-and-segment-mass)
- [I. Checks that catch a wrong proportion before the mesh does](#i-checks-that-catch-a-wrong-proportion-before-the-mesh-does)
- [J. Extraction](#j-extraction)

---

## A. Which anthropometric source, and what it cannot give you

| Source | What it is | What it can give this build | What it cannot give | Access / licence |
| --- | --- | --- | --- | --- |
| **ANSUR II** [A1] | 2012 US Army survey, $N = 6068$ (4082 M / 1986 F), 93 measurements | Adult medians for the five vertical stations, four breadths and seven girths used here; raw person-level data released publicly 31 May 2017, so a real covariance matrix is obtainable | Children; anything non-military in distribution; the *measurement protocol text* for each named item (levels and arm position were not readable in this pass) | Public reporting (DTIC ADA611869) plus public raw data. No restriction found on using published medians. |
| **CAESAR** | Civilian 3D scan database, referenced here only through the papers that consumed it | Nothing directly. [A21] states SMPL used CAESAR registrations (1700 M / 2100 F) for shape training; [A22] states SCAPE's shape set included 8 CAESAR meshes | Any number. This package never opened a CAESAR table, so no CAESAR value appears anywhere in the code or in these files | NOT-FOUND in this pass. What would settle it: the CAESAR data-access terms (civil and public-use subsets are licensed separately) and its variable list. |
| **ISO body-dimension standards** (named in [index.md](index.md) lookup terms as ISO 8559 / ISO 7250) | Standardised measurement definitions | Nothing used. Definitions are the reason this file restates each landmark in words | Any value; and it is not established here whether these parts are free to read | NOT-FOUND in this pass — the documents were not opened. Do not cite "the ISO value for X" anywhere in a build; the definitions in [A2] and [A18] are the ones actually consulted. |
| **Biomechanics landmark papers** [A2][A3][A4][A5][A6][A7][A8] | Small-$n$ measurements of *where joints are*, from DXA, MRI, cadaver dissection, fluoroscopy | Landmark-to-landmark definitions, joint-centre prediction equations with published errors, palpation error SDs | Population breadth (16–280 subjects), and any US-Army-scale girth | Journal articles; values transcribed, equations reproduced in comments. |
| **Legacy skill table** (`SKILL` in `spec.mjs` `SOURCES`) | Guide 06 Table 10-1 fractions | Nothing accepted. Kept only so `notes.conflicts` can report the disagreement | Everything — `NOT re-verified in this pass` is its own source string | In-repository text. |

Selection rule that the code follows: **lengths and breadths from [A1], joint interior from the biomechanics papers, and no number from anywhere that was not opened.** `spec.mjs` encodes this as a `kind` letter per measurement (`V`/`D`/`X`/`U`) and a `src` string drawn from its `SOURCES` map, so a reader can audit one line without opening the paper.

The fraction table actually used, computed by `ratios(sex)` in `spec.mjs` as $\text{median} / \text{median stature}$ of the same sex. Quote of the shipped table:

```js
const ANSUR = {
  M: {
    stature: 175.5, acromial: 143.9, crest: 106.1, trochanteric: 89.9,
    malleolus: 7.3, biacromial: 41.5, bideltoid: 50.9, chestBreadth: 28.9,
    chestDepth: 25.3, waist: 93.7, hip: 101.7, chestCirc: 105.6,
    thigh: 62.4, calf: 39.2, ankle: 22.8, wrist: 17.6, bicristal: 27.6
  },
  F: {
    stature: 162.6, acromial: 133.2, crest: 99.3, trochanteric: 84.4,
    malleolus: 6.3, biacromial: 36.5, bideltoid: 45.0, chestBreadth: 26.8,
    chestDepth: 24.5, waist: 85.2, hip: 101.8, chestCirc: 94.0,
    thigh: 61.3, calf: 37.2, ankle: 21.5, wrist: 15.4, bicristal: 27.3
  }
};
```

All values VERIFIED as transcribed from [A1] (centimetres). Executed divisions, DERIVED:

| Quantity | M ratio | F ratio | M−F relative | Reads as |
| --- | ---: | ---: | ---: | --- |
| `acromial` (shoulder height) | 0.81994 | 0.81919 | −0.09 % | shoulder sits at the same fractional height both sexes |
| `iliacCrest` | 0.60456 | 0.61070 | +1.02 % | crest marginally higher relative to stature in F |
| `trochanteric` | 0.51225 | 0.51907 | +1.33 % | hip centre fractionally higher in F |
| `lateralMalleolus` | 0.04160 | 0.03875 | −6.85 % | **the largest station disagreement in the table** |
| `biacromial` breadth | 0.23647 | 0.22448 | −5.07 % | bony shoulder narrower in F |
| `bideltoid` breadth | 0.29003 | 0.27675 | −4.57 % | outer shoulder narrower in F |
| `bicristal` breadth | 0.15726 | 0.16790 | +6.77 % | pelvic breadth **wider** in F |
| `chestBreadth` / `chestDepth` | 0.16467 / 0.14416 | 0.16482 / 0.15068 | +0.09 % / +4.52 % | equal width, deeper F chest |
| `waist` girth | 0.53390 | 0.52399 | −1.86 % | nearly stature-proportional |
| `hip` girth | 0.57949 | 0.62608 | +8.04 % | the strongest sex signal in the set |
| `thigh` girth | 0.35556 | 0.37700 | +6.03 % | heavy lower-body girth signal in F |
| `calf` / `ankle` / `wrist` | 0.22336 / 0.12991 / 0.10028 | 0.22878 / 0.13223 / 0.09471 | +2.43 % / +1.79 % / −5.56 % | small bones, similar girths |

Two consequences for a builder. First, `chestDepth/chestBreadth` is 0.8754 for M and 0.9142 for F (DERIVED: $25.3/28.9$ and $24.5/26.8$) — the external thorax of the female fraction set is measurably rounder, which is why the shipped `thoraxShape` conflict string prints a different ratio per sex. Second, a female built at 1.60 m gets a thigh girth of 0.603 m against a male at 1.75 m getting 0.622 m: **15 cm less height for 97 % of the girth.** Do not "correct" a short character toward slimness; the fraction sets say the girth barely tracks stature.

```mermaid
flowchart LR
  H[stature m] --> R[sex fraction set A1]
  R --> S[stations: acromial crest trochanteric malleolus]
  R --> B[breadths: biacromial bideltoid bicristal chest]
  R --> G[girths x build]
  A3[A3 upper arm 29.8 cm] --> L[segment lengths]
  A2[A2 landmark definitions] --> L
  S --> L
  G --> E[ellipse inversion D]
  B --> E
  L --> J[joint rest transforms]
  E --> MESH[loft sections, 14.4]
  J --> MESH
```
Plain-language reading: height and the sex fraction set feed three kinds of dimension; segment lengths come from a separate measured source; only girths are multiplied by the `build` factor; and the joint transforms plus the ellipse inversions are the two things the mesh actually consumes.

## B. Landmarks, their definitions, and the joint-centre error budget

A landmark is a name for a place on the skeleton, and the same name means different places in different papers. The shipped definitions, quoted from [A2] (which is what `spec.mjs` and `body.mjs` follow):

| Segment | Definition [A2] | Shipped implementation | Note |
| --- | --- | --- | --- |
| thigh | greater trochanter → knee centre | `thighLength = trochantericHeight − kneeHeight` | knee centre is **estimated**, not measured (§B2) |
| shank | knee centre → lateral malleolus | `shankLength = kneeHeight − lateralMalleolusHeight` | both endpoints are ANSUR stations |
| upper arm | acromion → lateral humeral epicondyle | `0.1698 × height` from [A3] | [A3] says *lateral* acromion, ~1 SD ≈ 1.7 cm apart in definition |
| forearm | lateral epicondyle → ulnar styloid | `0.855 × upperArmLength` | the regression cross-check in §F4 fails, so a ratio is adopted |

Merrill et al. report that predicting segment masses and lengths from these landmark definitions lands within 5 % of DXA, and within 3 % for the torso, while legacy prediction models err by up to 60 % [A2]. Converted to millimetres on character A (DERIVED, $0.4201 \times 0.05 = 21.0$ mm shank, $0.4036 \times 0.03 = 12.1$ mm thigh), that is the floor under every joint placement in this package: **no landmark-derived joint is better than ±1 cm without imaging.** The 60 % figure applied to the same shank is 252 mm — the reason a hand-tuned stick figure can look right and still have every bone in the wrong place.

### B1. Per-landmark error, as published

| Landmark / joint | Published error | Source, $n$, method | Effect on this build |
| --- | --- | --- | --- |
| lateral malleolus by palpation | 15.8 ± 10.2 mm (SD) | [A7], 16 palpators, surface | ankle $Y$ and the sole plane can be wrong by 1.6 cm |
| lateral humeral epicondyle by palpation | 12.6 ± 9.9 mm | [A7] | elbow $Y$; directly feeds `upperArmLength` |
| medial meniscus (knee line proxy) | 7.8 ± 7.5 mm | [A7] | knee $Y$ |
| same three, ultrasound-guided retest | 3.7 / 6.5 / 2.6 mm | [A7] | shows the bulk of the error is palpation, not anatomy |
| lateral epicondyle → joint line | 24.4 ± 2.8 mm (M 25.6 ± 2.4, F 22.5 ± 2.3) | [A5], 130 knees, MRI | the patella/knee station in [14.6](limbs.md) |
| medial epicondyle → joint line | 18.6 ± 2.5 mm | [A5] | joint line is oblique, not transverse |
| transepicondylar axis vs functional flexion–extension axis | 6.7 ± 2.2 mm medial and 3.2 ± 1.5 mm superior/anterior | [A6], 20 in-vivo biplanar fluoroscopy | a hinge built from the epicondyles is 6–7 mm off its true axis |
| hip centre from skin markers | Bell 18.5, Davis 22.7, Harrington 13.2, STT 11.1, SCoRE 10.8 mm | [A8], 11 subjects, dual fluoroscopy | every conventional marker protocol is ≥1 cm wrong |
| hip centre with bony inputs | 1.2–1.4 mm | [A8] | the ceiling for a rig that knows the bone |
| hip centre from leg length | MAE 5.2 (PA), 4.4 (ML), 3.8 (IS) mm | [A4], 157 cadavers | best available no-imaging route, see §F |

Root-sum-square for the knee centre from the surface route, using palpation SD 7.8 mm, joint-line SD 2.8 mm and the [A6] axis offset 6.7 mm:

$$\sqrt{7.8^2 + 2.8^2 + 6.7^2} = \sqrt{60.84 + 7.84 + 44.89} = 10.66\ \text{mm}$$

With ultrasound palpation instead: $\sqrt{2.6^2 + 2.8^2 + 6.7^2} = 7.71$ mm. **State the caveat:** [A6]'s 6.7 mm is a systematic offset between two defined axes, not a random error, so an RSS combination is a bound and not a distribution; the honest range for a surface-derived knee centre is 8–11 mm, and it is dominated by whichever term you can improve, which per [A7] is palpation technique. The same construction for the ankle gives 15.8 mm alone → 3.7 mm instrumented; the ankle is the worst landmark in the body for palpation and the one a foot contact marker depends on ([14.7](hands-feet.md), [18.7](../18-rigging-deformation/retargeting.md)).

### B2. What the build does with that

`spec.mjs` does not attempt sub-centimetre joint placement. It places joints at ANSUR stations (VERIFIED endpoints) and admits the interior split as a DEFAULT with a printed derivation. The knee is the only free parameter:

```
legLength  = (0.51225 − 0.04160) × 1.75 = 0.823647 m      DERIVED
kneeHeight = 0.04160×1.75 + 0.51 × 0.823647 = 0.492852 m  DEFAULT split 0.51
thighLength= 0.896439 − 0.492852 = 0.403587 m             DERIVED
shankLength= 0.492852 − 0.072792 = 0.420060 m             DERIVED
```

The 0.51 split was chosen so the knee fraction lands within 1 % of the legacy value ($0.492852/1.75 = 0.28163$ against legacy 0.285, a 1.18 % difference = 5.9 mm) — the code's own comment says so. The consequence, stated plainly: **the shipped shank span (420.1 mm) is longer than the shipped thigh span (403.6 mm) by 16.5 mm.** That is a property of the skin-surface endpoints, not a claim about femur versus tibia length — the hip centre lies below the trochanter tip and the knee centre lies above the joint line, and the vertical offset between a greater trochanter and the femoral head was NOT-FOUND in this pass. Merrill et al. [A2] is the source that would settle the thigh/shank split directly, since it measures both segments against DXA; its tables were not transcribed here. Until then treat `kneeFractionOfLeg = 0.51` as DEFAULT and re-tune it before trusting any knee-centre-sensitive deformation.

## C. Segment length versus external surface dimension

A segment length is a distance between two joint centres. A girth, a breadth and a depth are properties of the skin envelope, which contains bone, muscle, fat and air space. They are different quantities and mixing them is the most common cause of a figure that measures correctly and looks wrong. Four worked cases from the shipped numbers:

**C1. The deltoid case (breadth versus bone).** [A1] gives biacromial 41.5 cm and bideltoid 50.9 cm for the same median male. The soft-tissue shoulder is therefore 9.4 cm wider in total, 4.7 cm per side (DERIVED: $(50.9-41.5)/2$), a factor of $50.9/41.5 = 1.227$; the female set gives $45.0/36.5 = 1.233$. So the outer silhouette of the shoulder sits ~23 % lateral to the bony landmark that the `upperArm` bone rotates about. `spec.mjs` encodes exactly this: `acromion.L` is at $X = -0.2069$ m (half biacromial) while `deltoidMax.L` is at $X = -0.2538$ m (half bideltoid) and 4.7 cm lower. A rig whose arm bones sit at the bideltoid breadth puts the glenohumeral rotation centre inside the deltoid, and the arm visibly detaches from the torso when it lifts.

**C2. The shoulder cap.** The acromial station is a *bone* height. `body.mjs` puts the first arm section above it: `spine[0] = [cx, sh + 0.048*ua, 0]`, i.e. $0.048 \times 0.2972 = 14.3$ mm above `acromialHeight` (DERIVED), and the trunk's shoulder-shelf ring at `acromialY + 0.014*H` = 24.5 mm above it. The surface dimension of the upper arm is therefore longer than the `upperArmLength` measurement at both ends. Neither is wrong; the loft needs the surface, the bone needs the joint.

**C3. The thigh girth versus the thigh length.** `thighCircumference` for A is 622.2 mm (VERIFIED ratio 0.35556 × 1.75) and `thighLength` is 403.6 mm: girth exceeds length. Any construction that treats a thigh as a capsule of radius `girth/2π` and length `thighLength` produces a fat short cylinder. The shipped loft instead uses 0.560 m for its widest thigh section (DEFAULT, [14.6](limbs.md)) — 10 % below the ANSUR maximal girth, because ANSUR's `thigh` item is a *maximal* circumference, not the girth of the mid-thigh plane the loft samples.

**C4. The pelvic span check.** The two hip centres in `spec.mjs` are 116.0 mm apart (DERIVED: $2 \times 0.058 \times (1.75/1.75)$). The `greaterTrochanter.L` landmark sits at $X = -112.8$ mm ($0.275214/2 \times 0.82$) and `deltoidMax.L` at $X = -253.8$ mm. The straight-line distance trochanter→deltoid is

$$\sqrt{(253.8-112.8)^2 + (1356.2-896.4)^2} = \sqrt{140.9^2 + 459.7^2} = 480.8\ \text{mm} = 58.4\%\ \text{of the leg length}$$

so the pelvis-plus-shoulder girdle "box" is over half a leg tall. Put the hip and shoulder bones at the *breadth* landmarks instead of the joint centres and you get a torso that is 140 mm wider at the hips and cannot fold.

## D. Circumference to section: the inversion, derived with intermediates

The shipped function is quoted complete from `spec.mjs`. It turns a measured tape girth and an antero-posterior : medio-lateral ratio into the two semi-axes of the section, inverting the Ramanujan II ellipse perimeter by bisection:

```js
export function ellipseFromCircumference(circumference, apToMl) {
  let lo = 1e-6, hi = circumference;
  const perim = (ml) => {
    const a = ml / 2, b = (ml * apToMl) / 2;
    return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  };
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (perim(mid) < circumference) lo = mid; else hi = mid;
  }
  const ml = (lo + hi) / 2;
  return { semiMajor: ml / 2, semiMinor: (ml * apToMl) / 2, mlDiameter: ml };
}
```

`semiMajor` is the medio-lateral semi-axis (mapped to `frame.x`), `semiMinor` the antero-posterior one (mapped to `frame.z`), so every shipped body section has $b \le a$: no limb or torso ring is ever taller than it is wide. Units: the argument is metres, the returns are metres.

Because `apToMl` is fixed before the solve, the equation is linear in the unknown diameter $d$ and has a closed form, with $s = apToMl$, $a = d/2$, $b = sd/2$:

$$P = \pi\left(3(a+b) - \sqrt{(3a+b)(a+3b)}\right) = \frac{\pi d}{2}\left[3(1+s) - \sqrt{(3+s)(1+3s)}\right] \;\Rightarrow\; d = \frac{2C}{\pi\left[3(1+s) - \sqrt{(3+s)(1+3s)}\right]}$$

**Worked example 1 — thigh.** $C = 62.4$ cm $= 0.624$ m (VERIFIED [A1] male median), $s = 0.85$ (DEFAULT, `body.mjs` `legAp[2]`).

| Step | Expression | Value |
| --- | --- | ---: |
| 1 | $3(1+s) = 3 \times 1.85$ | 5.55000 |
| 2 | $(3+s)(1+3s) = 3.85 \times 3.55$ | 13.66750 |
| 3 | $\sqrt{\cdot}$ | 3.69696 |
| 4 | bracket $= 5.55000 - 3.69696$ | 1.85304 |
| 5 | $d = 2 \times 0.624 / (\pi \times 1.85304) = 1.248 / 5.82115$ | 0.21438 m |
| 6 | $a = d/2$ | **107.19 mm** |
| 7 | $b = s d/2$ | **91.11 mm** |

So a 62.4 cm thigh girth at AP:ML 0.85 is a section 214.4 mm wide and 182.2 mm deep, enclosing $\pi a b = 306.8$ cm².

**Worked example 2 — waist.** $C = 0.93433$ m. That is the shipped value for character A: $93.7/175.5 \times 1.75 = 0.93433$, i.e. the ANSUR male waist median re-applied at 1.75 m, which is 0.27 cm *below* the published median because 1.75 m is 5 mm shorter than the 175.5 cm median stature (DERIVED; see §E2 for why this transfer is weakest for girths). $s = 0.86$ (DEFAULT, `trunkRows[3]`).

| Step | Expression | Value |
| --- | --- | ---: |
| 1 | $3(1.86)$ | 5.58000 |
| 2 | $3.86 \times 3.58$ | 13.81880 |
| 3 | $\sqrt{\cdot}$ | 3.71736 |
| 4 | bracket | 1.86264 |
| 5 | $d = 1.86866 / 5.85171$ | 0.31899 m |
| 6 | $a$ | **159.67 mm** |
| 7 | $b$ | **137.32 mm** |

Breadth 319.3 mm, depth 274.6 mm, area 688.3 cm². Note the cross-check the numbers give for free: `bicristalBreadth` is 275.2 mm, so the lofted waist is 44 mm wider than the pelvic bone breadth — that difference *is* the abdominal and gluteal soft tissue, and it is why the `iliacCrest` landmark is placed at $0.275214/2 \times 1.15 = 158.2$ mm, 10.7 mm inside the lofted crest ring (§C in [anatomical-forms.md](anatomical-forms.md)).

**Accuracy of the formula.** Executed comparison of the shipped Ramanujan II value against an exact perimeter (complete-elliptic-integral series, cross-validated against a $4\times10^6$-segment arc sum) for the axes above:

| $a/b$ | exact perimeter | Ramanujan II | relative error |
| --- | ---: | ---: | ---: |
| 1.000 (circle) | 3.120072744 × 10⁻¹ m | same | $0$ |
| 1.142 (chest) | 1.055984714 | 1.055984537 | −0.00017 ppm |
| 1.176 (thigh) | 0.624002337 | 0.624002337 | −0.00056 ppm |
| 1.250 (hip, calf) | 1.016986773 | 1.016986770 | −0.00369 ppm |

Worst case $3.7\times10^{-9}$ relative, i.e. nanometres on a body girth. The inversion's error budget is therefore the *measurement*, not the mathematics: [A13] measured scan-derived circumferences against tape at a 1.75 cm bias for the waist and 3.17 cm for the hip with $R^2 = 0.95 / 0.92$. A 3.17 cm hip bias moves the hip semi-major axis by $3.17/101.7 = 3.1\%$ (DERIVED from §D arithmetic on [A1]'s 101.7 cm), 5.6 mm on each semi-axis and 11.2 mm of breadth — more than the [A14] leg-length mean inequality and more than any joint-centre error in §B1. Ask which instrument produced your girth before tuning the shape coefficients.

**Why bisect at all**, if a closed form exists: the bisection stays valid when the profile is not an ellipse. Once [14.4](profiles-and-lofts.md) superellipse exponents are applied, $P(a,b,n)$ is no longer linear in $d$; the iteration is the seam that lets a non-elliptical section be solved for a target girth. See §E4 for the cost of *not* doing that yet.

## E. Fitting missing measurements: allometry, isometry and regressions

You will almost never have all 17 measurements. Three fitting routes, in order of trustworthiness.

### E1. Route 1 — same-sex fraction of stature (what the code does)

Take $\text{value}/H_\text{median}$ for the subject's own sex and multiply by the subject's stature. Error sources are the sex difference in shape (quantified in §E2) and the spread of the original distribution (not published in the transcribed table; NOT-FOUND, would settle: [A1]'s per-measurement SD tables).

### E2. Route 2 — cross-sex transfer, and how badly isometry fails

If you only have male medians and need a female figure, the naive move is $F = M \times 162.6/175.5 = M \times 0.9265$. Executed against the actual [A1] female medians:

| Item | iso-predicted (cm) | ANSUR II actual | error |
| --- | ---: | ---: | ---: |
| `acromial` | 133.32 | 133.2 | −0.09 % |
| `chestBreadth` | 26.78 | 26.8 | +0.09 % |
| `iliacCrest` | 98.30 | 99.3 | +1.02 % |
| `trochanteric` | 83.29 | 84.4 | +1.33 % |
| `ankle` girth | 21.12 | 21.5 | +1.78 % |
| `waist` girth | 86.81 | 85.2 | −1.86 % |
| `chestCirc` | 97.84 | 94.0 | −3.92 % |
| `bideltoid` | 47.16 | 45.0 | −4.58 % |
| `biacromial` | 38.45 | 36.5 | −5.07 % |
| `wrist` girth | 16.31 | 15.4 | −5.56 % |
| `thigh` girth | 57.81 | 61.3 | +6.03 % |
| `bicristal` | 25.57 | 27.3 | +6.76 % |
| `lateralMalleolus` | 6.76 | 6.3 | −6.85 % |
| `hip` girth | 94.22 | 101.8 | +8.04 % |

The pattern is not noise: **vertical bony stations transfer isometrically to within ~1 %, breadths of the shoulder over-transfer by 5 %, and pelvic/lower-limb girths under-transfer by 6–8 %.** So the rule for a build is: reuse the male station ratios for the skeleton of a short female, but never derive her hip or thigh girth from a male value by scaling with height. The two rows that break hardest (`hip` +8.04 %, `bicristal` +6.76 %) are exactly the features a viewer reads as sexed.

### E3. Route 3 — regressions, and the failure of moving one between populations

`spec.mjs` carries a real example of this trap. A stature-estimation regression, REPORTED and kept as a cross-check only:

$$\text{stature}_{cm} = 111.48 + 2.261 \times \text{forearm}_{cm}\quad(\text{olecranon} \to \text{styloid})$$

Inverting it to get a forearm from a height gives an estimate whose ratio to the measured upper arm drifts monotonically with stature, because a non-zero intercept does not scale:

| Stature | olecranon→styloid | minus 28 mm offset | upper arm (0.1698 H) | ratio | shipped forearm (0.855 × UA) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1.50 m | 17.04 cm | 14.24 cm | 25.47 cm | **0.559** | 21.78 cm |
| 1.60 m | 21.46 cm | 18.66 cm | 27.17 cm | **0.687** | 23.23 cm |
| 1.70 m | 25.88 cm | 23.08 cm | 28.87 cm | 0.800 | 24.68 cm |
| 1.75 m | 28.09 cm | 25.29 cm | 29.72 cm | **0.851** | 25.41 cm |
| 1.85 m | 32.52 cm | 29.72 cm | 31.41 cm | 0.946 | 26.86 cm |
| 1.90 m | 34.73 cm | 31.93 cm | 32.26 cm | **0.990** | 27.58 cm |

The ratio is 0.851 exactly where the regression was presumably centred and 0.559 at 1.50 m — a forearm of 14.2 cm on a 150 cm adult, roughly half a typical value. That is why `spec.mjs` adopts `0.855 × upperArmLength` (a ratio between two *measured* limb segments, which does transfer) and keeps the regression only as a sanity check at the population mean. The 28 mm olecranon→epicondyle offset inside it is a DEFAULT with no transcribed source.

Rules that generalise:
1. A regression with an intercept may be used **only** near the mean of its fitting population; check the mean stature of the study before applying it, and if you cannot find it, do not use it.
2. Prefer ratios between two measurements of the same kind (segment/segment, girth/girth) over measurement/stature.
3. Prefer a same-sex fraction over a cross-sex transfer; if you must transfer, transfer the station, not the girth.

### E4. Preserving correlations

Real bodies co-vary: adiposity raises waist, hip, thigh and calf girths together; frame breadth raises biacromial, bideltoid and bicristal together; wrist girth tracks bone frame, not adiposity. The shipped `build` parameter is a first approximation of exactly that — it multiplies `waist`, `hip`, `chestCirc`, `thigh`, `calf`, `ankle` by one shared factor and deliberately leaves `wrist`, all breadths and all stations alone (VERIFIED behaviour in `spec.mjs`; the *choice* of which items to scale is DEFAULT).

What the current model does not do: it treats every measurement as independent, so seeded jitter applied per item would produce bodies with a 90th-percentile waist and a 10th-percentile hip, which no population contains. To fix it properly you need a covariance matrix; [A1]'s person-level file is the place to get one and was not analysed in this pass (NOT-FOUND: the ANSUR II inter-measurement correlations). Interim rule, and the one to code against:

```js
// Latent-factor variation: move groups of measurements together, never alone.
// Factors are drawn from ONE seeded stream, so a seed reproduces exactly.
const adiposity = 1 + g(0, 0.06);   // waist, hip, chest, thigh, calf, ankle
const frame     = 1 + g(0, 0.03);   // biacromial, bideltoid, bicristal, wrist
const limbLen   = 1 + g(0, 0.04);   // upperArm, forearm, thigh, shank spans
const trunkLen  = 1 + g(0, 0.03);   // station offsets only
// g = seeded gaussian; see 14.9 §deterministic variation for the stream.
// PSEUDOCODE SKETCH: `g(mu, sd)` is not defined here — implement it over the
// shipped makeRngFromSeed stream (Box-Muller pair) before use.
```

Each $g$ above replaces up to six independent jitters, which is why three factors give more believable bodies than fifteen. `girth` rows then also need the exponent fix in §D applied after scaling, since a superellipse exponent $n > 2$ inflates the girth that the axes were solved for: executed at 4000 columns, $n = 2.1$ gives $+0.93\%$, $n = 2.2$ $+1.81\%$, $n = 2.3$ $+2.64\%$, $n = 2.4$ $+3.44\%$, $n = 2.6$ $+4.86\%$ at the shipped ratios, and the gain is scale-invariant. The shipped rows that inherit it are the wrist (+2.63 %), the ankle (+3.44 %, 228 → 235.8 mm) and the shank mid-calf (+1.81 %). Pre-compensate by dividing the input girth by $1 + \text{gain}(n, s)$, or accept that the tape value is a lower bound.

## F. Conflicts: resolving incompatible input

`spec.mjs` prints three live conflicts in `notes.conflicts` rather than silently picking a value. All three are reproduced here with the numerical consequence.

### F1. Upper arm fraction 0.1698 versus legacy 0.186

- **Both sides.** 0.1698 is [A3]'s lateral acromion → lateral epicondyle mean of $29.8 \pm 1.7$ cm divided by [A1]'s male median stature: $29.8/175.5 = 0.16980$ (DERIVED; [A2] confirms this endpoint pair is the definition of "upper arm"). Legacy 0.186 is the `SKILL` row, tagged UNVERIFIED.
- **Reported by the code:** −8.71 % (printed `deltaPercent`).
- **Absolute consequence at 1.75 m:** $0.1698 \times 1750 = 297.2$ mm against $0.186 \times 1750 = 325.5$ mm — the elbow moves **28.3 mm** (DERIVED).
- **Is the legacy value even possible?** [A3]'s reported range is 26.3–33.0 cm, i.e. fractions 0.1499–0.1880, and $0.186 \times 175.5 = 32.6$ cm is $+1.67$ SD. So 0.186 is an *upper-tail* individual value used as a population mean.
- **Which the code uses and why:** [A3]. Choosing 0.186 would lengthen the arm chain by 28.3 mm and, because `forearmLength = 0.855 × upperArm`, another 24.2 mm beyond it — a 52 mm error at the wrist, larger than the whole §B1 error budget.
- **Scale interaction.** `limbScale` multiplies this fraction, so the error grows with it: the acceptance build's second character uses `limbScale = 1.10` at 1.60 m and prints an upper arm of 0.2988 m, where the legacy constant would give $0.186 \times 1.60 \times 1.10 = 0.3274$ m — again ~28.6 mm. The acceptance arm chains are A $0.2972 + 0.2541 + 0.1890 = 0.7402$ m and B $0.2988 + 0.2555 + 0.1728 = 0.7272$ m, i.e. the 1.60 m character ends up with a *shorter* arm than the 1.75 m one even at +10 % limb scale; that is the intended behaviour of a fraction-based model and the reason [18.7](../18-rigging-deformation/retargeting.md) must transfer rotations, not endpoints.
- **Documentation defect found in this pass:** the resolution string says "the 0.1662 vs 0.186 gap", but the chosen constant in the code is 0.1698. $0.1662$ would move the elbow 34.7 mm, not the quoted 2.8 cm. One of the two strings is stale; `notes.conflicts.chosen` (0.1698) is the value in use.

### F2. Trochanteric height 0.512 versus legacy 0.530

- **Both sides.** $89.9/175.5 = 0.51225$ from [A1] (printed by the executed build as 0.5122507); legacy 0.530, UNVERIFIED.
- **Reported by the code:** −3.35 % for the male fraction set; −2.06 % for the female set ($84.4/162.6 = 0.51907$), i.e. the same legacy constant is a bigger error against female proportions.
- **Absolute consequence at 1.75 m:** $0.530 \times 1750 = 927.5$ mm against $896.4$ mm — **31.1 mm** (DERIVED). The conflict note says "2.8 cm" for this item; the arithmetic on the shipped fractions gives 31.1 mm, so treat the note's magnitude as approximate.
- **What it cascades through.** `pelvisY` is the trochanteric height, so 0.530 raises `pelvis`, both `thigh.*` origins, `waistY` (= `pelvisY + 0.11 H`) and the entire trunk ring stack, and — because `legLength = trochanteric − malleolus` and the knee is a fixed fraction of it — it also raises the knee by $0.51 \times 31.1 = 15.9$ mm and lengthens the thigh by $0.49 \times 31.1 = 15.2$ mm. It does **not** move the sole, so the shank lengthens by 15.9 mm and the character's whole pelvis floats.
- **Which the code uses and why:** [A1]. The measured survey value has a stated $n$ and a stated definition; the legacy constant has neither in the file that cites it.
- **Open caveat:** the trochanteric *station* is a palpated point, and the vertical offset from that point to the femoral head centre is NOT-FOUND in this pass ([A4] gives it relative to a pelvic frame the code could not resolve — see §F4). The shipped build therefore places `thigh.L` at `pelvisY` with `hjcSuperior = 0.0`, which is a DEFAULT and the single largest unexamined joint assumption in the spec.

### F3. Thorax shape: ANSUR external breadth/depth versus Nathan CT

- **Both sides.** [A1] gives the *skin-surface* chest breadth 28.9 cm and depth 25.3 cm → AP:ML 0.875. [A11] measured 500 thorax CTs: apex AP 165 ± 20 / transverse 358 ± 32 mm (ratio 0.46), carina 206 ± 20 / 348 ± 27 (0.59), base 216 ± 23 / 313 ± 30 (0.69); female 0.46 / 0.59 / 0.68.
- **They are not measuring the same object.** [A11] is an internal thoracic cavity at three named internal levels; [A1] is the outside of a body including muscle, breast and adipose — [A17] alone accounts for 6.5 mm of subscapular and 5.1 mm of suprailiac adipose per side before any muscle. Expect the external ratio to be larger, which it is, by 0.875 against 0.46–0.69.
- **Numerical consequence of using the wrong one.** Feeding [A11]'s ratios into §D at the shipped chest circumference of 1.0530 m gives, executed:

| AP:ML used | section breadth | section depth |
| --- | ---: | ---: |
| 0.875 (adopted, [A1]) | 357.0 mm | 312.6 mm |
| 0.69 ([A11] base) | 393.3 mm | 271.4 mm |
| 0.59 ([A11] carina) | 414.7 mm | 244.7 mm |
| 0.46 ([A11] apex) | 443.8 mm | 204.2 mm |

  Adopting [A11]'s absolute ratios while keeping the girth would give a chest 87 mm wider and 108 mm shallower than the adopted section at the apex — a plank with arms.
- **Which the code uses and why:** absolute size and absolute ratio from [A1]; only the *cranio-caudal trend* from [A11]. `trunkRows` therefore runs AP:ML 0.823 at the upper chest → 0.875 at the nipple row → 0.902 just above the waist, i.e. relatively flat and wide on top, rounder below, which is the same direction as 0.46 → 0.69 top-to-bottom. The shipped `resolution` string states exactly this: "absolute size from ANSUR; cranio-caudal shape TREND from Nathan (levels and boundary definitions differ, so the two are not interchangeable)".
- **What would settle it:** a paired data set of external trunk cross-sections and internal CT at matched levels. NOT-FOUND.

### F4. The impossibility you must know about: ANSUR's own chest triple

The three [A1] chest numbers cannot all be true of one ellipse, and this is provable without any further source. For an ellipse with semi-major $a$ and semi-minor $b \le a$, the perimeter ranges from $4a$ (degenerate, $b \to 0$) to $2\pi a$ (circle). So a body with transverse chest breadth 288.2 mm ($a = 144.1$ mm) can enclose at most $2\pi \times 144.1 = 905.4$ mm of perimeter — but [A1]'s chest circumference median is 1053 mm for character A. **No elliptical section with the measured breadth reaches the measured girth.** Conversely, the measured girth requires $a \ge C/2\pi = 167.6$ mm, i.e. a breadth of at least 335.2 mm, 47.0 mm more than the measured chest breadth. Executed: driving the section from $b = 0.875a$ and $C = 1.0530$ gives breadth 357.0 mm and depth 312.6 mm, both **+23.9 %** over ANSUR's chest breadth and depth (ratio $1053.0 / 849.9 = 1.2390$, where 849.9 mm is the perimeter of the ellipse built directly from the two breadths).

Three readings, and the code takes the third:
1. the circumference item includes tissue the breadth/depth items exclude (arms adducted, scapulae, breast);
2. the three items are taken at different levels — NOT-FOUND: the [A1] protocol definition and level for `Chest circumference`, `Chest breadth` and `Chest depth`; the ANSUR II procedures manual would settle it;
3. the section is not elliptical, and a fixed-perimeter shape with a flat back encloses less width than an ellipse.

**Consequence for the builder:** the loft uses circumference for *size* and breadth/depth only for *ratio*, so the built chest is ~24 % larger in both horizontal dimensions than ANSUR's two linear chest measures. Silhouette-wise this is the conservative choice (a girth is what a viewer sees), but it is the dominant contributor to the +18 % enclosed-volume defect reported in [construction-study.md](construction-study.md) §7 and [audit.md](audit.md): integrating the shipped trunk rings alone gives ≈58.3 L of the 92.24 L total (executed prism sum of the built ring areas 566 / 812 / 746 / 679 / 822 / 889 / 966 / 973 / 483 cm² over the station spacings). If you replace the girth-driven chest with a breadth/depth-driven one you honour two of the three measurements and shrink the chest ring to 850 mm of perimeter — 19.3 % under the stated girth — so **never** claim agreement with all three; print which two you honoured.

Finally, the same analysis exposes a missing degeneracy guard: solving §D for the AP:ML that honours both a girth and a breadth returns the bisection bracket's lower bound (0.02 → a 10.6 mm-deep section) instead of "no solution". Add `if (C > 2 * Math.PI * (breadth / 2)) report('girth impossible for this breadth')` at the call site; the geometric maximum perimeter for a given breadth is the circle.

## G. Build, age and asymmetry as deterministic variation

### G1. Build

One scalar (`build`) plus the DEFAULT ap ratios is a one-parameter body-type model. Its justification is §E2's measured hip and thigh sex differences (girths are where populations differ most) and [A19]: in adults aged ≥65, obesity shifts mass toward the trunk and away from thigh and shank. Read that as a *shape* instruction: a heavier character should not get a uniformly scaled body — raise `waist`, `chestCirc`, `hip` more than `thigh`, `calf`, and leave `wrist` fixed ([A12]'s cohort shows male waist means moving 93.5 → 99.5 cm over 1993–2019 while bone frame does not; the shipped `waist` median 93.7 sits almost exactly on the 1993 value, a coincidence worth noting and not a provenance claim).

### G2. Age: proportions, not just size

[A15] reports crown-to-pubis : pubis-to-heel as 1.7 at birth, 1.5 at 12 months, 1.2 at 5 years and 1.0 after age 7. Writing $k$ for that ratio, the pubic station sits at $1/(k+1)$ of stature:

| Age | $k$ | pubic station / stature | Leg span fraction |
| --- | ---: | ---: | ---: |
| birth | 1.7 | 0.3704 | 0.370 |
| 12 months | 1.5 | 0.4000 | 0.400 |
| 5 years | 1.2 | 0.4545 | 0.455 |
| > 7 years | 1.0 | 0.5000 | 0.500 |
| adult ([A1], M) | — | `trochanteric` 0.5123 | 0.4707 |

The adult `trochanteric` fraction 0.5123 is consistent with the ">7 years ⇒ 1.0" line (the trochanter is slightly above the pubic symphysis), so an adult figure passes this check automatically; a child built from adult fractions puts the crotch ~5 % of stature too high at age 5 (DERIVED: $0.512 - 0.455 = 0.057$ of stature, 10 mm at a 175 cm frame, proportionally ~7 mm on a 110 cm five-year-old) and reads instantly as a short-legged adult.

Head size is the other age signal, and it is a *canon* question, not only a growth question. [A16] measured 1307 subjects aged 2–16: the head-length canon is 4 HL at newborn, 5.59/5.72 at 2 y, 5.99 at 4–5 y, 7.50/7.60 at 15 y, with the adult canon 7.5–8 HL (Vitruvius 1/8 HL, Richer 7.5 HL). The shipped `headHeight = 0.130 × height` is tagged UNVERIFIED legacy, and it survives an independent check: $1/0.130 = 7.69$ HL, inside [A16]'s adult 7.5–8 band. So the legacy head *length* is defensible even though its provenance is not — but note that no cited measurement anchors the head or neck *breadths* in this build (see [anatomical-forms.md](anatomical-forms.md) §G for the executed ambiguity), so treat head width as DEFAULT.

### G3. Asymmetry, and why the shipped model is too timid

[A14]: structural leg-length inequality averaged 5.21 mm (SD 4.1 mm, $n = 573$); roughly 90 % of people are asymmetrical; 20.1 % of 2978 people had ≥10 mm; more than 20 mm occurs in about 1/1000. The shipped model:

```js
const limbBias = asymmetry ? (rng() * 2 - 1) * 0.00521 : 0;   // m, left vs right
```

This is uniform on $\pm 5.21$ mm. Three measured consequences (executed, seeds as shipped): seed 1418 gives +1.294 mm, seed 2027 gives −2.830 mm, and the maximum attainable magnitude is 5.21 mm — so **the shipped distribution can never produce the 20.1 % of people with ≥10 mm**, and it under-uses the SD, since [A14]'s own spread implies values beyond 10 mm are common. It also conflates a *magnitude* (the published 5.21 mm is $|\Delta|$) with a signed offset, and it does not use the ~90 % prevalence: `asymmetry` is a boolean, so a "symmetrical" character is an anatomical minority.

Replacement that keeps determinism and matches the published distribution:

```js
// magnitude ~ N(5.21, 4.1) mm clamped at >= 0, sign ~ Bernoulli, 10 % zero.
// Two draws from ONE seeded stream => reproducible, and 20% of characters
// actually exceed 10 mm as [A14] measured.
function legBias(rng) {                 // rng: seeded uniform() -> [0,1)
  if (rng() < 0.10) return 0;                       // the symmetric ~10% [A14]
  const u1 = Math.max(rng(), 1e-12), u2 = rng();    // Box-Muller pair
  const mag = Math.abs(0.00521 + 0.0041 * Math.sqrt(-2 * Math.log(u1))
                        * Math.cos(2 * Math.PI * u2));
  return (rng() < 0.5 ? -1 : 1) * Math.min(mag, 0.020);  // cap at 20 mm: ~1/1000
}
```

Consequence to watch on the mesh: `limbBias` is applied to the $Y$ of `thigh.L` and `upperArm.L` only, so it tilts the pelvis bone's children but not the sole plane. The acceptance run shows exactly that: `heel.L` world $Y = 0.0105$ against `heel.R` $0.0092$ for A (1.3 mm off the ground), and $-2.83$ mm bias for B — a contact bug that must be resolved at binding time, not by squashing the leg ([18.7](../18-rigging-deformation/retargeting.md) §contacts). For the upper body, a ±5 mm shoulder asymmetry is below the [A7] 12.6 mm palpation SD, so it is invisible in a static shot and valuable in motion.

### G4. Seeding discipline

`makeRngFromSeed` in `spec.mjs` is an integer-hash counter stream (the form commonly called mulberry32), not a language RNG, so a seed reproduces byte-for-byte across runs and platforms — the acceptance record's `spec JSON-safe round trip: ok, 21174 bytes`, quoted in [construction-study.md](construction-study.md) §5, is the check. Two rules: consume the stream in a fixed order (a new draw inserted early shifts every later value and silently changes every seed in your regression suite), and derive *variation* only from the stream — never from `Math.random()` (see [14.9](construction-study.md) §Reproduce).

## H. Body mass and segment mass

[A10] measured segment masses by DXA in 100 subjects (78 M / 22 F, mean age 38–46, a spinal-cord-injury population — say so whenever you reuse these, as muscle mass is depressed). Percentages of whole-body mass:

| Segment | [A10] M | [A10] F | shipped `massFraction` | verdict |
| --- | ---: | ---: | ---: | --- |
| trunk | 48.8–52.0 % | 47.2–50.0 % | `spine` 0.18 + `chest` 0.30 = **0.48** | at the bottom edge of the male band |
| thigh | 10.7–11.9 % | 11.6–12.4 % | **0.107** | bottom of both bands; female values are higher |
| shank | 3.3–3.8 % | 3.4–3.7 % | **0.035** | inside |
| upper arm | 3.3–3.7 % | 2.9–3.3 % | **0.033** | inside |
| forearm | 1.4–1.5 % | 1.2–1.3 % | **0.0145** | inside |
| head, hand, foot | NOT-FOUND | NOT-FOUND | 0.071 / 0.006 / 0.0145 | **no cited support**; DEFAULT |
| neck, clavicle | NOT-FOUND | NOT-FOUND | 0.022 / 0.021 | DEFAULT |

Two hard findings. **(1) The shipped fractions sum to 1.0350** (executed: $0.48 + 0.022 + 0.071 + 2(0.021+0.033+0.0145+0.006) + 2(0.107+0.035+0.0145)$), 3.50 % over unity. Renormalising divides every bone by 1.035 and drops the trunk to 0.4638 — outside [A10]'s bands, which shows the surplus is *not* one bad number but a few percent spread across the unanchored head/neck/hand/foot rows. If a downstream system needs per-bone mass (dynamics, [18.1](../18-rigging-deformation/skeleton-and-spaces.md)), renormalise at load time and say so. **(2) [A10] also reports that males carry 5.0 % (trunk), 11.6 % (upper arm) and 19.3 % (forearm) more normalised segment mass** — so a single fraction set cannot serve both sexes for the arms; the shipped build ignores this (a documented simplification, since it is a 22 F sample).

Segment centres of mass, from the same paper, as a fraction of segment length from the proximal end: trunk 54.8 ± 1.6 M / 55.2 ± 2.3 F; thigh 41.6 ± 2.5 / 40.3 ± 2.6; shank 43.2 ± 1.1 / 42.0 ± 1.8; upper arm 54.7 ± 2.5 / 53.2 ± 7.9; forearm 43.2 ± 1.0 / 43.4 ± 0.9. These are the values to put in a `CharacterSpec` when a downstream solver needs balance; the thigh's proximal bias (41 %) versus the shank's (43 %) is why a legged figure tips forward when you place both segment COMs at their midpoints.

Finally, mass versus envelope: `massKg` is an input (kind `X`, DEFAULT) and is **not coupled to the geometry**. Executed from the acceptance record, character A encloses 92.24 L at a build mass of 78 kg, i.e. 78 L of volume per 1000 kg/m³, so the surface over-encloses by +18 %; character B encloses 66.30 L at 58 kg, +14 %. A body-consistent check is therefore $\text{volume} \approx \text{mass}/1000$ with the premise "humans float near neutral" (engineering assumption, no source opened in this pass); it is cheap, and it caught a real defect. If you accept a mass, derive `build` from it rather than fixing `build = 1`.

## I. Checks that catch a wrong proportion before the mesh does

| Symptom | Likely measurement cause | Diagnostic on the numbers only |
| --- | --- | --- |
| Legs look short, torso long | `trochanteric` fraction from a legacy table (0.530 vs 0.512) | print `trochanteric/stature`; expect 0.512 (M) / 0.519 (F) |
| Elbow at the wrong height, wrist past the hip | upper-arm fraction, or a forearm regression applied off-mean | check `forearm/upperArm`; expect 0.855, never the 0.69 an off-mean regression yields |
| Head too big for the body | head length set directly instead of by canon | $1/(\text{headHeight}/H)$ should be 7.5–8 [A16] |
| Child looks like a short adult | adult station ratios on a juvenile | pubic station / stature should be ~0.455 at 5 y [A15] |
| Chest too deep, hips too round | girth-driven ellipse + the ANSUR chest triple (§F4) | compare lofted breadth to `chestBreadth`; 1.24× means both are honoured wrongly |
| Waist too narrow at the tape level | girth taken at the navel instead of [A12]'s "small of the back" site | re-measure; then re-check [A13]'s 1.75 cm scan-vs-tape bias |
| One foot floats | `limbBias` applied to bone $Y$ without a ground adjustment | compare mirrored contact world $Y$; A measured 1.3 mm apart |
| Every body of one sex looks like one person | independent per-item jitter, no correlations | count distinct latent factors drawn; expect 3–4 (§E4) |
| Girth grows when you only changed shape coefficient | superellipse exponent applied after the inversion | §E4 gain table; pre-compensate |

## J. Extraction

**Signatures.** `buildCharacterSpec({seed, sex, height, massKg, limbScale, torsoScale, build, variation, asymmetry}) → CharacterSpec`; `ellipseFromCircumference(circumference, apToMl) → {semiMajor, semiMinor, mlDiameter}`; `ratios(sex) → fraction table`; `notes.conflicts → [{item, chosen, legacy, deltaPercent, resolution}]`.

**Rules that survive a change of population.**
1. Tag every number $V/D/X/U$ and keep the tag next to the value, not in a comment block; `SOURCES` is a lookup table, not prose.
2. Lengths and stations may transfer between sexes by height scaling (≤1.3 % error for the four stations); girths and pelvic breadths may not (up to 8 %).
3. A regression may be evaluated only near its fitting population's mean stature, and must be reported as a ratio check, never as the adopted value.
4. Before trusting a joint position, combine the landmark errors: the knee is ±8–11 mm from surface data alone; the hip is ±11 mm from marker protocols and ±1.4 mm only with bony inputs [A8].
5. Girth → section needs a ratio. The ratio is where this build is weakest (§D's DEFAULT column, [anatomical-forms.md](anatomical-forms.md) §H).
6. Honour the isoperimetric and $4a \le P \le 2\pi a$ bounds at the call site; print a warning instead of a solution when they are violated.

**Sources used in this file.** [A1] [A2] [A3] [A4] [A5] [A6] [A7] [A8] [A10] [A12] [A13] [A14] [A15] [A16] [A17] [A19] — full entries, the licence notes and the NOT-FOUND register (gaps G1–G19) are in [sources.md](sources.md). Code quoted from `src/spec.mjs` as shipped; every "executed" figure above came from running `buildCharacterSpec`, `ellipseFromCircumference`, `body.mjs`'s `trunkRows`/`limbGirths` and the acceptance ledger reproduced in [construction-study.md](construction-study.md) §5 on 2026-12-17.

**Next**: what these landmarks look like on a body → [anatomical-forms.md](anatomical-forms.md); which construction consumes them → [parametric-shape.md](parametric-shape.md); the same numbers assembled into two bodies → [construction-study.md](construction-study.md).
