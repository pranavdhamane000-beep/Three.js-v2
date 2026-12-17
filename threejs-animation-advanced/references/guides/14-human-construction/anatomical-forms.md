[Package index](../index-human-14-18.md) / [Human construction](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Anatomical forms: how tissue becomes a silhouette

**Guide 14** · Topic 14.2 · Anatomical forms

> **Read when** the body reads as a tube; when you know the numbers are right but the figure looks wrong; when you need to decide which contour a given landmark is responsible for; when a close-up of a shoulder, knee or ankle exposes that nothing is there.

**Required inputs** the `measurements`, `landmarks` and `derived` blocks from [measurements.md](measurements.md), plus the loft section lists in `body.mjs` (`trunkRows`, `limbGirths`).
**Expected outputs** for every region: which tissue layer owns the contour, which control implements it, the executed size of that control, and whether the claim is anatomy or convention. Plus a defect list for the shipped mapping.
**Prerequisites** [14.1](measurements.md). Read [14.6 limbs.md](limbs.md) alongside for the arm and leg station tables.
**Related topics** [parametric-shape.md](parametric-shape.md) (why these controls are expressible at all) · [profiles-and-lofts.md](profiles-and-lofts.md) (how a bump enters a ring) · [torso-and-junctions.md](torso-and-junctions.md) (armpit and groin) · [construction-study.md](construction-study.md) · [diagnosis.md](diagnosis.md) · [sources.md](sources.md)

> **Correction warning.** The legacy capsule rig (existing skill Guide 06, `rig-listing.md` + `autoSkin`) has **no cross-section**, so nothing in this file is expressible on it: a capsule is a circle of one radius and a landmark can only be represented by moving the whole segment. Use it to reproduce a failure, not to reach Level 5. See [audit.md](audit.md) §Supersessions.

**Epistemic labels used throughout.** **[fact]** = stated from an opened source in [sources.md](sources.md), with its ID. **[derived]** = arithmetic on those or on shipped code, shown. **[convention]** = a modelling choice with no source; it is what the code does, not what the body is. Anything NOT-FOUND is named with the measurement that would settle it.

Contents:

- [A. Three layers, three kinds of control](#a-three-layers-three-kinds-of-control)
- [B. The shipped control mechanism, and what a bump actually does](#b-the-shipped-control-mechanism-and-what-a-bump-actually-does)
- [C. Trunk: rib cage, abdomen, spine, pelvis](#c-trunk-rib-cage-abdomen-spine-pelvis)
- [D. Shoulder girdle, scapula and back](#d-shoulder-girdle-scapula-and-back)
- [E. Elbow and wrist](#e-elbow-and-wrist)
- [F. Gluteal region, thigh, knee, calf, ankle, Achilles](#f-gluteal-region-thigh-knee-calf-ankle-achilles)
- [G. Head and neck: the un-anchored rows](#g-head-and-neck-the-un-anchored-rows)
- [H. The landmark-to-control map, and two defects in it](#h-the-landmark-to-control-map-and-two-defects-in-it)
- [I. Cross-section atlas and the ratio gaps](#i-cross-section-atlas-and-the-ratio-gaps)
- [J. Extraction](#j-extraction)

---

## A. Three layers, three kinds of control

Every outer contour of a human is the sum of three contributions, and each has a different signature on the silhouette:

| Layer | Signature on the contour | Where it dominates | Control that expresses it | Cited budget |
| --- | --- | --- | --- | --- |
| **Bone** | sharp, small-radius, position fixed against movement | elbow, olecranon, malleoli, iliac crest, patella, spinous processes, ribs laterally | a *narrow* bump (30–60° wide) at a station pinned to a measured landmark | joint/landmark positions from [A1][A2][A5] |
| **Muscle** | broad, medium radius, changes with contraction and with the segment's twist | deltoid, biceps/triceps, quadriceps, gastrocnemius, gluteus, latissimus | a *wide* bump (60–90°) plus the section's AP:ML ratio | — (per-belly sizes NOT-FOUND, gap G7) |
| **Adipose + skin** | smooth, low spatial frequency, scales with `build`, asymmetric front/back | abdomen, gluteal fold, chest/breast, posterior arm, posterior thigh | the section's girth itself, plus front/back `depthShift` | [A17] skinfold table, [A19] distribution shift |

The single most useful number in this file is the conversion from a skinfold to a girth. [A17] measured skinfold thicknesses, and states the convention that **a skinfold is twice the adipose thickness** (the caliper lifts skin plus subcutaneous fat as a double fold), from which about **1 mm of dermis** should be subtracted for a true subcutaneous thickness. Executed conversion for the Caucasian columns:

| Site | Men skinfold | adipose | effective after −1 mm dermis | Women skinfold | adipose | effective |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| biceps | 5.4 mm | 2.7 | **1.7 mm** | 9.1 | 4.55 | **3.6 mm** |
| triceps | 12.6 | 6.3 | **5.3 mm** | 20.8 | 10.4 | **9.4 mm** |
| subscapular | 15.0 | 7.5 | **6.5 mm** | 14.9 | 7.45 | **6.5 mm** |
| suprailiac | 12.2 | 6.1 | **5.1 mm** | 14.2 | 7.1 | **6.1 mm** |

(The other ethnic columns in [A17] run up to 31.5 mm subscapular in Hispanic women, i.e. a 14.8 mm adipose layer — a 3× spread across populations at one site. Do not hard-code one column; make the site thickness an input of `build`.)

Applying a uniform shell of effective thickness $t$ to an ellipse re-scales both semi-axes *and* rounds the section, because the same $t$ is a bigger fraction of the smaller axis. Executed from the §D inversions in [14.1](measurements.md):

| Section | $a$, $b$ (mm) | + $t$ | girth gain | AP:ML before → after |
| --- | --- | ---: | ---: | --- |
| thigh | 107.2, 91.1 | 5.3 | **+5.33 %** | 0.850 → 0.857 |
| calf | 69.1, 55.3 | 5.3 | **+8.47 %** | 0.800 → 0.814 |
| waist | 159.7, 137.3 | 5.1 | +3.42 % | 0.860 → 0.863 |

So the same 5 mm of fat changes a calf girth 1.6× more than a thigh girth — DERIVED as $t/r$ behaviour. Two consequences: thin characters lose limb definition faster than trunk definition (which is what [A19] describes in reverse for obesity), and **trunk girth cannot be attributed to subcutaneous fat at all**, because the abdomen contains viscera; [A19]'s finding that mass moves to the trunk with obesity is the reason `build` scales `waist`/`chestCirc`/`hip` as a group rather than as an inflated skin.

> **Provenance defect, executed and worth knowing before you copy the number.** `spec.mjs` stores `notes.skinThicknessBudget = {triceps: 0.0126, subscapular: 0.0150, suprailiac: 0.0122, biceps: 0.0054}` with the comment "mean skinfold mm / 2 (Caucasian men)". Those are the **raw skinfold values in metres, not halved**: the correct adipose figures are 6.3 / 7.5 / 6.1 / 2.7 mm and the effective subcutaneous figures 5.3 / 6.5 / 5.1 / 1.7 mm. Everything sized from that object is 2× too generous — including the acceptance note "peak 0.00821 m (subcutaneous budget 12.6 mm triceps fat)", where 8.21 mm of corrective displacement passes against the doubled budget and **exceeds** the correct 5.3 mm triceps layer. Use 5–7 mm as the real budget for a male of that cohort.

## B. The shipped control mechanism, and what a bump actually does

There is exactly one mechanism for anatomy inside the loft: a per-column radial offset. Quoted complete from `body.mjs`:

```js
export function bumps(count, list) {
  const a = new Array(count).fill(0);
  for (const [centreDeg, widthDeg, mm] of list) {
    const c = centreDeg * Math.PI / 180, hw = (widthDeg * Math.PI / 180) / 2;
    for (let i = 0; i < count; i++) {
      const th = i / count * TAU;
      const d = Math.abs(((th - c + Math.PI * 3) % TAU) - Math.PI);
      if (d < hw) a[i] += (mm / 1000) * 0.5 * (1 + Math.cos(Math.PI * d / hw));
    }
  }
  return a;
}
```

A raised-cosine window, zero outside $\pm\,$`widthDeg/2`, peaking at `mm/1000` metres. In `superellipseProfile` the offset is added **along the radial direction** from the section centre, not along the surface normal:

```js
const d = asym[i % count];
if (d) {
  const r = Math.hypot(u, v) || 1e-9;
  u += d * u / r;
  v += d * v / r;
}
```

Three properties follow, all measured rather than assumed.

**B1. Angle convention — and it differs between trunk and limbs.** Profiles start at $+u$ and run counter-clockwise in $(u,v)$, with $u \to$ `frame.x` and $v \to$ `frame.z`. Trunk rows are placed with `flatFrame` ($x = +X$), so **0° = the character's right, 90° = anterior, 180° = left, 270° = posterior**. Limb rings are placed with `frameDown`, whose `x = normalize(cross(y, z))` evaluates to $(-1,0,0)$ for a downward spine — so on a limb **0° = the character's left** and 180° = right, while 90°/270° (front/back) stay put. A bump aimed at "medial" therefore means opposite things on the trunk and on a limb, and nothing in the API warns you.

**B2. Realised amplitude is quantised by the column count.** With $K = 24$ the columns are 15° apart, so a bump centred between columns is spread and never reaches its nominal height. Executed per-column amplitudes (mm):

| Shipped call | columns reached | peak realised |
| --- | --- | ---: |
| `[90, 80, -5]` (waist, anterior) | 4@−0.7 5@−3.5 **6@−5.0** 7@−3.5 8@−0.7 | 5.0 mm |
| `[80, 60, 9]` (nipple row) | 4@2.3 **5@8.4** 6@6.8 7@0.6 | 8.4 mm, displaced 10° |
| `[270, 90, 9]` (upper chest, back) | 16@2.3 17@6.8 **18@9.0** 19@6.8 20@2.3 | 9.0 mm |
| `[315, 40, 4]` (leg) | 20@0.6 **21@4.0** 22@0.6 | 4.0 mm |
| `[0, 40, 6]` (leg) | **0@6.0** 1@0.9 23@0.9 | 6.0 mm |

Rule of thumb: a listed centre on a column index reproduces its millimetres exactly; a centre between columns loses up to 7 % and shifts the landmark up to 7.5°. If the site is a bony point, choose `centreDeg` as a multiple of $360/K$.

**B3. Bumps are shared by both sides.** `limbGirths` returns **one** `asym` array and `buildHumanBody` passes it to the left and the right limb. Any bump that is not paired symmetrically about the 90°/270° sagittal axis is therefore wrong on one side by construction. In the shipped leg list that is `[0, 40, 6]` and `[315, 40, 4]`; in the arm list, `[300, 70, 8]` (deltoid, aimed at the "postero-lateral" mass) and `[60, 50, 3]` (brachioradialis, radial = lateral). The repair is per-side generation, not hand-edited numbers:

```js
// Mirror a bump list into the other side: theta -> 360 - theta.
// Keep a single authored (anatomically right-sided) list, derive the other.
const mirror = (list) => list.map(([c, w, mm]) => [(360 - c) % 360, w, mm]);
const asymFor = (side, list) => (side === 'L' ? list : mirror(list));
```

## C. Trunk: rib cage, abdomen, spine, pelvis

The trunk is nine rings, 24 columns, all placed with `flatFrame`, and its fore/aft bow is carried in `z`. Executed station list for character A (from the built `trunkRows`), millimetres above the floor. "Section" is the smooth profile before its bumps, "ring area" is the built ring including them — the bumps add between −0.3 % and +2.6 % of section area, which is how a landmark is expressed without changing the girth:

| i | name in code | $y$ | girth | AP:ML | $z$ offset | section breadth × depth | ring area |
| ---: | --- | ---: | ---: | ---: | ---: | --- | ---: |
| 0 | crotch (`pelvis`) | 800.2 | 851.8 | 0.78 | −24.5 | 303.5 × 236.7 mm | 566 cm² |
| 1 | hip (`pelvis`) | 896.4 | 1014.1 | 0.80 | −10.5 | 357.6 × 286.0 | 812 |
| 2 | crest (`pelvis`) | 1058.0 | 973.5 | 0.83 | 0 | 337.9 × 280.5 | 746 |
| 3 | waist (`spine`) | 1088.9 | 934.3 | 0.86 | +2.7 | 319.3 × 274.6 | 679 |
| 4 | sub-waist (`spine`) | 1220.2 | 1021.4 | 0.902 | −2.2 | 341.7 × 308.1 | 822 |
| 5 | nipple (`chest`) | 1207.4 | 1053.0 | 0.875 | −8.9 | 357.0 × 312.6 | 889 |
| 6 | upper chest (`chest`) | 1338.7 | 1105.6 | 0.823 | −15.8 | 385.2 × 317.0 | 966 |
| 7 | shoulder shelf | 1459.4 | semi-axis driven | 0.447 | −5.9 | 507.5 × 227.1 | 973 |
| 8 | neck base (`neck`) | 1487.4 | semi-axis driven | — | +10.5 | 262.5 × 217.0 | 483 |

**C1. Ordering defect, found by executing the build.** Row 4 sits at 1220.2 mm and row 5 at 1207.4 mm: **the trunk's ring list is not monotonic in $y$** — the "sub-waist" row is 12.8 mm *above* the nipple row. The strip between them therefore runs downward, and the section that should be the narrow waist-to-ribcage transition becomes an outward-and-downward kink. This is the mechanism behind the cluster reported in [audit.md](audit.md) ("89 foldover faces … all at the trunk's waist/xiphoid transition") and it is invisible in the tables above unless you print $y$ per row. Two-line repairs: sort the rows by $y$ before lofting, or move the sub-waist station to `waistY + 0.045*H` (1167 mm) so it lies below the nipple row while staying above the waist. Re-run the foldover count after either change; do not assume it fixes all 89.

**C2. Rib cage** — **[fact]** the thorax is deeper relative to its width lower down. [A11] measured 500 CT thoraxes: AP:transverse 0.46 at the apex, 0.59 at the carina, 0.69 at the base (female 0.46 / 0.59 / 0.68). **[convention]** the shipped rows carry only the *trend*, not the internal ratios, and run 0.823 (upper chest) → 0.875 (nipple) → 0.902 (sub-waist): relatively flat and broad on top, rounder below, which is the same direction. The absolute values come from ANSUR's external chest depth/breadth; see [measurements.md](measurements.md) §F3 for why the internal numbers cannot be used directly, and §F4 for the $4a \le P \le 2\pi a$ impossibility in ANSUR's own chest triple — which is why row 5 is 357 mm wide while the measured chest breadth is 288 mm.

**C3. Abdomen and the waist site** — **[fact]** [A12] defines the waist as measured "at the small of the back between the lower rib and top of the iliac crest", i.e. **above** the umbilicus, not at it. **[derived]** the code puts the waist at `pelvisY + 0.11*H` = 1088.9 mm and the palpated crest at 1058.0 mm, i.e. 30.9 mm above the crest — consistent with [A12]'s site and with [A20]: palpated crest level averages vertebral L3.4–3.6 rather than the L4/5 disk usually assumed, so the crest you can feel is higher than the textbook line, and a waist built at "crest level" is below the narrowest contour. **[convention]** the abdominal contour itself is a *negative* bump: row 3 carries `[90, 80, -5]` (front pulled in 5 mm) with `[270, 80, 3]` (back out 3 mm), so the waist ring is flat-fronted and lumbar-backed while keeping the tape girth. Executed net effect: perimeter −0.09 %, area −0.31 % (678.9 vs 681.0 cm²) — a waist bump is a **shape** change, not a size change. That is the whole point of the mechanism: to move the silhouette without breaking the measurement.

**C4. Spine** — the bow is computed once and distributed by row, from `spineBows(H)`:

$$\text{sagittal bow} = \frac{L}{\theta}\left(1 - \cos\frac{\theta}{2}\right)$$

with thoracic kyphosis $\theta = 43.55°$ over $L = 0.20\,H$ and lumbar lordosis $\theta = 32.42°$ over $L = 0.12\,H$ (the angles are tagged VERIFIED-mean in `body.mjs`; the chord lengths are DEFAULT). Executed: thoracic bow **32.9 mm**, lumbar bow **14.8 mm** at $H = 1.75$. Rows take fractions of those: $z = -0.48, -0.27, -0.15, +0.18$ × the relevant bow, so the upper chest sits 15.8 mm behind the crest plane and the waist 2.7 mm in front of it. **[convention]** the fractions are hand-assigned; the shipped model has nine rings across an 0.84 m span and therefore cannot express five lumbar vertebrae — see [construction-study.md](construction-study.md) §7 item 6.

**C5. Pelvis** — **[fact]** the two girths that differ most between the sexes are here: hip girth 0.579 $H$ (M) vs 0.626 $H$ (F) and bicristal breadth 0.157 vs 0.168 ([A1]; see [14.1](measurements.md) §E2 for the 8.04 % and 6.76 % isometry errors). **[convention]** the iliac wings are modelled as a *widening then narrowing* pair of rings: row 1 (hip girth, AP:ML 0.80, breadth 357.6 mm) then row 2 (crest, 0.96 × the same girth, AP:ML 0.83, breadth 337.9 mm), with bumps `[180,70,7]` and `[0,70,5]` adding the crest flare back on the left and right. Executed against the built mesh, `iliacCrest.L` at $|X| = 158.2$ mm lies **17.8 mm inside** the lofted wall at its own height, while `ASIS.L` at $z = 131.3$ mm sits **5.8 mm outside** the interpolated abdominal wall **[derived]** — one buried, one protruding, which is the correct sign pair for a crest lip under fat and a spine that reads through skin. The crest's 17.8 mm of cover exceeds the 5.1 mm of suprailiac adipose from [A17]; the difference is abdominal and gluteal muscle that this model does not separate into its own layer.

```
FRONT (character faces you, its LEFT is your right, −X is screen-right)
   shelf o 507mm ─────────────── acromion.L/R at ±207mm (bone, inside the shelf)
   upper  │  385 │  ← latissimus/pectoral ring, AP:ML 0.823
   nipple │  357 │  ← chest girth 1053; ANSUR chest breadth is 288 (§F4, 14.1)
   sub-waist 342│  ← 1220mm  ⚠ sits ABOVE the nipple row (C1 defect)
   waist  │  319 │  ← 934mm tape, crest landmark ±158 just inside
   crest  │  338 │  ← iliac wings; bicristal breadth 275
   hip    │  358 │  ← greatest hip breadth, trochanteric level (896mm)
   crotch └ 304 ┘  ← 800mm, closed by a pole 91mm lower
SIDE (anterior = right of the column)
   shelf   ──(−5.9)   neck base pushed +10.5 forward
   upper   ──(−15.8) ╮ thoracic kyphosis, bow 32.9mm total
   nipple  ──(−8.9)  ╛
   sub-waist −2.2    ╮ lumbar lordosis, bow 14.8mm
   waist   +2.7      ╛ abdomen anterior to the crest plane
   crest   0
   hip     −10.5  ── posterior: the gluteal mass, not the pelvic bone
```
Plain-language reading: front view lists the executed ring breadths top to bottom and where the bony landmarks fall inside them; side view lists the executed fore/aft offsets, which together draw an S — flat on the front of the chest, forward at the waist, back at the hips.

## D. Shoulder girdle, scapula and back

**Girdle** — **[fact]** the outer shoulder is 1.23× the bony shoulder: bideltoid 50.9 against biacromial 41.5 cm (male), 45.0 against 36.5 (female) [A1], i.e. 4.7 mm per side × 10 more than the bone. **[fact]** the upper arm rotates about a centre near the acromial station, and the surface extends above it: `body.mjs` puts the arm spine's first station 14.3 mm above `acromialHeight` and the shelf ring 24.5 mm above it **[derived]**. So the shoulder contour's topmost point is *not* the shoulder joint, and a rig that starts the `upperArm` bone at the shelf's top puts the rotation centre in the deltoid.

**The shelf ring is the girdle** — row 7 is not a girth, it is `semiMajor = bideltoidBreadth/2 = 253.8 mm`, `semiMinor = chestDepth/2 × 0.90 = 113.5 mm`, exponent 2.6 → executed 507.5 × 227.1 mm and an implied perimeter of 1243 mm. **[convention]** the 0.90 and 2.6 are choices; the exponent squares the section so the shoulder reads as a flat-topped yoke rather than a rounded cone. Note the consequence: the ring above (row 8, neck base) is only 262.5 mm wide, so the yoke-to-neck taper is 245 mm of horizontal collapse across 28 mm of height. At a distance this reads as trapezius; close up it reads as a cone. Junction topology is [14.5](torso-and-junctions.md)'s problem, not this file's.

**Scapula and back** — row 6 carries `[270, 90, 9]` (posterior midline, 90° wide, realised 9.0 mm exactly) and `[90, 60, 4]` (anterior). **[convention]** the posterior 9 mm stands for the spinous processes plus paraspinal mass together; the shipped model has no separate scapular geometry, so the two medial-border contours are absent and the shoulder blade appears only as the broad flat of row 6 and the `deltoidMax` gap. **[fact]** the scapula does move under the arm — scapulohumeral rhythm is referenced in `spec.mjs` `SOURCES.SCIBEK` ($n = 13$) and clavicle kinematics in `LUDWIG` ($n = 12$, 6° elevation at 85° humeral elevation, 16° retraction, 31° posterior rotation, quoted in the shipped joint-limit note) — but a static silhouette cannot show that; it belongs to [18.6 corrective-deformation](../18-rigging-deformation/corrective-deformation.md) and to the `clavicle.*` bones in [18.1](../18-rigging-deformation/skeleton-and-spaces.md).

**Axilla** — **[convention]** the arm opening is a `cutWindow('trunk', 6, 7, c0, c0+9)` in row 6's wall, 20 rim vertices; nothing in the shipped mesh creates an armpit *fold*, so the seam between girdle and chest wall is a stitched boundary whose smoothness is entirely [14.5](torso-and-junctions.md)'s collar-ring problem.

**Anterior midline landmarks do not touch the built skin — measured.** `sternalNotch` and `xiphoid` are both authored at $z = +0.115\,H = 201.3$ mm. Executed against the built trunk surface, the lofted chest front interpolated to `sternalNotch`'s height (1399.9 mm) is **126.9 mm** and at `xiphoid`'s height (1010.2 mm) it is **138.0 mm** — the two landmarks sit **74.3 mm and 63.3 mm in front of the skin they are supposed to be on** **[derived]**. Contrast the pair in §C5: `ASIS.L` is 5.8 mm *outside* the wall, `iliacCrest.L` 17.8 mm inside, so the error is specific to the upper trunk. The cause is structural, not a typo: `chestDepth` feeds only the AP:ML *ratio*, and [14.1](measurements.md) §F4 shows why the girth-driven section carries a different absolute depth than ANSUR's linear chest measures, while the landmarks were authored from that second definition. Print landmark-to-wall distances whenever you change a chest station; no other gate in this package catches it, and a marker 70 mm off the sternum breaks any chest-contact or breathing anchor downstream.

## E. Elbow and wrist

**Elbow landmarks** — **[fact]** the joint line is not at the epicondyles: from the lateral epicondyle to the joint line is $24.4 \pm 2.8$ mm (men 25.6 ± 2.4, women 22.5 ± 2.3) and medially $18.6 \pm 2.5$ mm [A5], so the line is oblique by ~6 mm across a 70 mm joint. **[fact]** the epicondylar axis itself is not the hinge: [A6] found the transepicondylar axis lies $6.7 \pm 2.2$ mm medial and $3.2 \pm 1.5$ mm superior/anterior to the functional flexion–extension axis. Put together: **a hinge built through the palpated epicondyles is ~25 mm proximal to the joint line and ~7 mm off its true axis**, which is why an elbow fold appears on the forearm instead of in the crease.

**Shipped controls** — the arm's `lateralEpicondyle.L` landmark is at `chestY − upperArmLength` (i.e. exactly the segment-length definition of [A2], so it inherits the ±12.6 mm palpation SD of [A7]); the elbow station takes the olecranon bump `[270, 55, 6]` — 6 mm posterior, 55° wide — plus `[90,60,4],[270,60,7]` one ring up for the triceps. Executed section at that station: girth 245 mm requested, 245.0 mm realised (exponent 2.0), AP:ML 0.86 → 83.7 × 72.0 mm. The elbow is the one joint where the shipped model is measurably honest: the olecranon is the only bump whose site, station and amplitude can all be traced to a cited landmark.

**Wrist** — the only girth-driven row at the distal arm: 176 mm (VERIFIED [A1] male median) at AP:ML 0.85, exponent 2.3 → executed breadth 60.5 mm, depth 51.4 mm, and a realised girth of 180.6 mm (**+2.63 %**, the exponent inflation from [14.1](measurements.md) §E4). **[fact]** the hand bones do not fill it: `ulnarStyloid` is a landmark, not a joint, and the radiocarpal joint sits proximal to the styloid — the offset was NOT-FOUND in this pass; [A2]'s forearm definition (lateral epicondyle → ulnar styloid) is what the code uses, so its `wristY` is at the styloid, ~10–15 mm distal to the joint (anatomically the styloid hangs below the joint line; the number is **[convention]** here). **[convention]** the carpal narrowing, the snuffbox hollow and the ulnar head are represented by `[60, 50, 3]` on one side only, which per §B3 is wrong on the other wrist.

## F. Gluteal region, thigh, knee, calf, ankle, Achilles

**Station map.** The leg has eight spine points but `buildLimb` discards index 0 (the loop `continue`s before creating a ring), so seven rings are built from the window rim, and the `asym` table has only seven entries. Executed stations, character A:

| spine $i$ | $y$ (mm) | anatomy there | `asym[i]` comment | realised |
| ---: | ---: | --- | --- | --- |
| 0 | 992.6 | inguinal, inside the trunk | gluteal / hamstring | **discarded, never built** |
| 1 | 896.4 | hip / greatest hip breadth | quad / hamstring | 7 mm ant, 9 mm post |
| 2 | 775.4 | mid-thigh | vastus medialis | 5 mm ant, 4 mm post |
| 3 | 613.9 | distal thigh | **"knee: patella forward"** | 6 mm at 0° = **character's left, 121 mm above the knee** |
| 4 | 492.9 | **knee** | "gastroc, medial head higher" | 9 mm ant, 7 mm post, 4 mm at 315° |
| 5 | 374.8 | proximal calf | soleus / tibial anterior | 4 mm post, 4 mm ant |
| 6 | 198.8 | mid-shin | **malleoli** | 4 mm at 200° and 340° |
| 7 | 72.8 | **ankle** | — | **`asym[7]` is undefined: no bumps** |

**F1. Defect: the leg bump table is one station high.** The comments are self-consistent with `asym[i]` belonging to spine $i+1$ (patella ⇒ knee, gastroc ⇒ proximal calf, malleoli ⇒ ankle), and the arm list proves the intended convention is *aligned* — it begins with an explicit `null` for the collar and its `[[270,55,6]]` olecranon lands exactly on the elbow station. The leg list omits the leading `null`, so every leg landmark from the knee upward fires one station early: the patella becomes a 6 mm bump on the *left side* of the distal thigh, the knee ring receives the gastrocnemius bulge (9 mm anterior — accidentally knee-shaped, which is exactly why it survived review), the calf gets the soleus offsets, and the ankle gets nothing. Fix: prepend `null` to `out.asym` in the leg branch and assert `asym.length === girths.length === spine.length`.

**Thigh** — **[fact]** the anterior and posterior contours are dominated by different compartments, and the greatest girth is proximal: the shipped girth table runs 500 mm at the hip, 560 at mid-thigh, 470 distally, and the ANSUR `thigh` item is 624 mm **[derived]** ratio 0.35556 × 1.75, so the loft's widest ring is 10 % below the measured maximal girth ([14.1](measurements.md) §C3). **[convention]** AP:ML rises 0.80 → 0.85 → 0.88 down the thigh, i.e. the section gets rounder toward the knee, which matches a palpable reality (the distal thigh is mostly vastus over femur with little fat) but has no source — gap G2.

**Knee** — **[fact]** [A5]/[A6] as tabulated in §E apply equally here, and the knee's surface is bone-anchored: the patella is subcutaneous anteriorly, so a 5–6 mm anterior relief is anatomically licensed **[convention]** as to amplitude. **[fact]** the joint line is oblique (6 mm medial-to-lateral), so a single ring cannot show both sides — the shipped rings are transverse planes; expressing the obliquity needs a per-column $v$ tilt, which [14.4](profiles-and-lofts.md) covers as profile placement. Executed knee ring for A: 360 mm requested, 363.3 mm at exponent 2.1 (**+0.93 %**), breadth 123.0 × depth 105.8 mm. **[convention]** the head of the fibula, the tibial tuberosity and Gerdy's tubercle are absent.

**Calf** — the widest leg ring after the thigh, girth 392 mm (VERIFIED [A1] `calf` median ratio 0.2234, and this row is one of the few in `limbGirths` that is a real ANSUR value rather than a DEFAULT) at AP:ML 0.80 → executed 138.2 × 110.6 mm. **[convention]** the belly sits at station 5 (`kneeY − 0.28 × shank`), which is high for the gastrocnemius heads but right for the belly, and the taper below it (300 mm at mid-shin) is the Achilles transition. **[fact]** the medial head is the larger and higher of the two — the shipped model encodes that only as a `[315,40,4]` unilateral bump, which §B3 shows lands on the wrong side for one leg.

**Ankle and Achilles** — **[fact]** `ankle` girth 228 mm (VERIFIED, ratio 0.1299 M / 0.1322 F — the *only* girth whose sex ratio is nearly equal, which is why an ankle reads as a frame cue rather than a weight cue), AP:ML 0.92, exponent 2.4 → executed 75.6 × 69.5 mm and a realised girth of 235.8 mm (**+3.44 %**, the worst inflation in the build; see [14.1](measurements.md) §E4 for the pre-compensation). The `lateralMalleolus` landmark is at the lateral malleolus station `0.0416 H` (M) and the rig's `foot.*` bone origin is the same, so the ankle ring *is* the joint station. One proportion trap sits right below it: `footLength` is a UNVERIFIED legacy fraction (0.152 H → 266 mm for A) and the ankle girth is VERIFIED, so the executed foot is **63 % as long as the shank span** (DERIVED: $266/420.1$) and its breadth is authored independently in the foot builder — a legacy-length error cannot be caught by the ankle girth, and it propagates straight into the heel, ball and toe contact anchors ([14.7](hands-feet.md)). The malleoli bumps themselves currently fire 126 mm above this station (F1).

The **Achilles** has no representation at all at its own station: the posterior relief between the malleolar level and the calcaneal tuberosity is carried only by the trunk-independent ankle ring's 0.92 AP:ML ratio plus the foot builder's sole plane. **[fact]** the retromalleolar course and the tendon's narrowing toward its insertion are what make a heel look human in profile. NOT-FOUND in this pass: peer-reviewed values for tendon thickness at the insertion and for the retromalleolar groove depth, which are what would set the amplitude and the station. What would settle it: a cadaveric or MRI series of ankle sagittal sections at defined distances from the joint line; until then a posterior bump of 3–5 mm at `spine[7]` with a 30–40° window is a **[convention]** and should be labelled that way in the call site.

```
CROSS-SECTION OF THE LEG, character A, looking up the limb (+Z is anterior,
−X is the character's left).  "◀"/"▶" mark where shipped bumps add material.
 station 2 mid-thigh   station 4 knee (receives the calf bump)   station 7 ankle
      ____                 ____  ◀ patella bump missing here        ____
    / 69.1b×55.3d \      / 61.5×52.9 \   ← 9mm ant, 7mm post       / 37.8×34.8 \
   |   138×111mm   |    |   123×106   |  |                        |   76×70mm   |
    \   ap 0.80    /     \   ap 0.86  /                            \  ap 0.92  /
      ‾‾‾‾‾‾‾‾‾‾           ‾‾‾‾‾‾‾‾‾‾                              ‾‾‾‾‾‾‾‾‾‾
   post = gastrocnemius   (tibia + fat pad; no patella control)   no bump at all:
   and soleus share the                                          malleoli fire at
   7mm posterior bump                                            station 6 instead
```
Plain-language reading: all three sections are wider than they are deep, the calf section is the one whose posterior bulge is real, and the ankle — the joint everyone looks at in a close-up — currently has no landmark control at all.

## G. Head and neck: the un-anchored rows

`body.mjs` builds the neck as two rows and the skull as four, and these are the **only** rows in the build whose sizes come from nothing but a fraction of $H$ — no ANSUR item, no girth, no cited measurement. Their axes are therefore ambiguous in a way the girth-driven rows are not, and the ambiguity is checkable. Reading `makeProfile({semiMajor, semiMinor})` correctly (they are semi-axes), and executing both readings for character A:

| Row | literal | breadth if semi-axis | implied girth if semi-axis | girth if it were a diameter |
| --- | --- | ---: | ---: | ---: |
| neck base (trunk row 8) | `0.075 H, 0.062 H` | 262.5 mm | 781 mm | 390 mm |
| neck 1 | `0.055 H, 0.050 H` | 192.5 mm | 583 mm | 291 mm |
| neck 2 | `0.058 H, 0.055 H` | 203.0 mm | 621 mm | 311 mm |
| chin | `0.055 H, 0.062 H` | 192.5 mm | 644 mm | 322 mm |
| cheek | `0.066 H, 0.074 H` | 231.0 mm | 770 mm | 385 mm |
| cranium | `0.064 H, 0.072 H` | 224.0 mm | 748 mm | 374 mm |
| crown | `0.042 H, 0.048 H` | 147.0 mm | 508 mm | 254 mm |

The two readings bracket the truth in opposite directions: the semi-axis reading makes the neck *wider than the head's own crown row is wide*, and equal in breadth to the chin row; the diameter reading yields a 291–311 mm neck girth, i.e. a child's neck on an adult frame. Neither is a body you would ship. What is *not* in question is the head's **length**: `headHeight = 0.130 H` gives $1/0.130 = 7.69$ head-lengths for the whole figure, inside [A16]'s adult canon of 7.5–8 HL (Vitruvius 1/8, Richer 7.5) — so a legacy fraction survives an independent check on one axis while the other two axes are unanchored. The repair is not a taste pass: put ANSUR II `Neck circumference` and `Head breadth` (both exist in the 93-measurement set; NOT-FOUND here — gap G6) through the same §D inversion as every other section, and let the head keep only its shape convention.

Neck **bumps** do exist and are the one place the sternocleidomastoid is expressed: trunk row 8 carries `[180,90,8]` plus `[60,50,5],[300,50,5]` and neck row 1 carries the same triple shifted to `[180,80,6],[55,40,5],[305,40,5]` — one midline posterior and two anterolateral bands. **[convention]** those three describe the surface grooves rather than the muscle bellies, and because the two rows are 38 mm apart with equal amplitudes the effect is a cable that runs straight down instead of converging on the sternum. Vary the amplitude per row (8 mm high, 4 mm low) before adding geometry.

## H. The landmark-to-control map, and two defects in it

Every key of `spec.mjs`'s `landmarks`, what it is anatomically, and which geometry object implements it. `bumps(...)` amplitudes are nominal; see §B2 for what the mesh actually realises.

| Landmark | Anatomy | Geometry control (real call) | Kind |
| --- | --- | --- | --- |
| `cervicale` | C7 spinous prominence, posterior neck | trunk row 8 `bumps(K,[[180,90,8],…])` at $z = -0.012 H$ | [fact] site / [convention] amplitude |
| `acromion.L/R` | lateral end of the clavicle, `upperArm` origin | `±halfBiacromial` = ±206.9 mm; row 6 `[90,60,4]` gives the cap | [fact] [A1][A2] |
| `sternalNotch` | manubrial top, anterior midline | `z = +0.115 H` = 201 mm — see §D conflict note | [convention] |
| `xiphoid` | sternum's lower end | `bumps(K,[[180,70,5]])` on row 4; $z$ same as notch | [convention] |
| `iliacCrest.L/R` | palpable crest, L3.4–3.6 average [A20] | `±halfBicristal×1.15` = ±158.2 mm; row 2 `[180,70,7]`/`[0,70,5]` | [fact] site / DEFAULT multiplier |
| `ASIS.L/R` | anterior superior iliac spine | `±halfBicristal×0.75` = ±103.2 mm, $y$ = pelvisY + 0.055 H, $z$ = +131 mm; row 1 `[12,60,8]`/`[348,60,8]` | [convention] (multipliers), DEFAULT $z$ |
| `greaterTrochanter.L/R` | palpable hip lateral prominence | `±halfBicristal×0.82` = ±112.8 mm at `pelvisY`; hip bone `hipX = 0.058` | [fact] station [A1] / DEFAULT offsets |
| `lateralEpicondyle.L/R` | upper arm / forearm boundary [A2] | `±halfBideltoid×0.98`, $y$ = chestY − upperArm | [fact] [A3], ±12.6 mm [A7] |
| `ulnarStyloid.L/R` | wrist landmark | `±halfBideltoid×0.98`, wrist ring `[60,50,3]` | [fact] definition / DEFAULT amplitude |
| `kneeJointLine.L/R` | knee centre proxy | ring at station 4; `z = +0.004 H` | DEFAULT split, [A5][A6] say ±8–11 mm |
| `lateralMalleolus.L/R` | ankle / `foot.*` origin | ring at station 7, `[200,45,4]`+`[340,45,4]` currently at station 6 (§F1) | [fact] station [A1], ±15.8 mm [A7] |
| `heelPosterior` | calcaneal back, contact `heel.*` | foot builder; $y$ 0.045 H, $z$ −0.055 H | DEFAULT; [14.7](hands-feet.md) |
| `deltoidMax.L/R` | widest surface point | row 7 semi-axes ±253.8 mm; arm ring 1 `[300,70,8]` | [fact] [A1] bideltoid |
| `ileumBroadest.L` | greatest hip breadth level | row 1 (hip girth) $x$ ±179.3 mm | [fact] girth / [convention] level |

The two structural defects in this map, stated as tests:

1. **§B3 — unilateral bumps shared by mirrored limbs.** Test: `assert(asym.every(([c]) => symList.includes(c) || mirroredPair))`, or generate the right side by mirroring.
2. **§F1 — table length mismatch.** Test: `if (asym.length !== girths.length) throw`, and print `(stationY, bumpCentres)` per ring. Both are cheap; both were invisible in numbers-only gates, which is why the acceptance ledger quoted in [construction-study.md](construction-study.md) §5 reports topology passing while the leg's landmarks are misplaced by up to 126 mm.

## I. Cross-section atlas and the ratio gaps

Executed from the shipped rows (character A, unbumped smooth section), with the provenance of the ratio that produced it:

| Section | breadth × depth (mm) | AP:ML | ratio kind | anatomical comment |
| --- | --- | ---: | :---: | --- |
| chest, upper | 385.2 × 317.0 | 0.823 | [fact] via ANSUR depth/breadth | flat, wide: rib cage + scapulae |
| chest, nipple | 357.0 × 312.6 | 0.875 | [fact] ANSUR, size inflated (§F4, 14.1) | rounder |
| waist | 319.3 × 274.6 | 0.860 | **DEFAULT** | abdomen over lumbar spine |
| hip | 358.6 × 286.9 | 0.800 | **DEFAULT** | greatest breadth, fat + muscle over pelvis |
| crest | 337.9 × 280.5 | 0.830 | **DEFAULT** | iliac wings |
| thigh, mid | 192.4 × 163.5 | 0.850 | **DEFAULT** | quad + ham + adductor |
| thigh, distal | 159.0 × 139.9 | 0.880 | **DEFAULT** | roundest thigh section |
| knee | 123.0 × 105.8 | 0.860 | **DEFAULT** | condyles + patella |
| calf | 138.2 × 110.6 | 0.800 | **DEFAULT**, girth [fact] | widest post., flat anterior crest |
| shin, mid | 103.1 × 87.6 | 0.850 | **DEFAULT** | tapering to tendon |
| ankle | 75.6 × 69.5 | 0.920 | **DEFAULT**, girth [fact] | nearly circular: malleoli both sides |
| wrist | 60.5 × 51.4 | 0.850 | **DEFAULT**, girth [fact] | flattened, wider than deep |
| upper arm, mid | 96.8 × 89.0 | 0.920 | **DEFAULT** | circular: no flat surface |

**This is the weakest evidence chain in Guide 14.** The AP:ML numbers above drive every limb and the waist/hip, and no peer-reviewed source for segment cross-section aspect ratios was found in this pass (searches covered cadaveric section series, MRI CSA studies and anthropometric survey appendices; none opened cleanly — recorded as gaps G1/G2 in [sources.md](sources.md)). They are DEFAULT values that the constructor judged from the silhouette consequences recorded in [audit.md](audit.md), not anatomy. Two honest observations that *do* follow from the table: a wrist at 0.85 and an ankle at 0.92 are self-consistent with the bones (a hinge joint is flattened, a mortise is boxed), and the arm at 0.92 being nearly circular is a real anatomical property — the upper arm has no flat subcutaneous face anywhere except the medial bicipital groove. If you replace them, replace them from a measured source and re-run §D's inversion, because the girth is fixed and every ratio change moves *both* axes.

Where you must not trust these ratios: **muscle contraction changes the ratio, not just the girth.** [A22] lists exactly this as a limitation of learned shape models — SCAPE "cannot distinguish a flexed biceps from a lax one" — and a loft driven by one AP:ML per station has the same blind spot. The route around it is pose-dependent section modification, which is [18.6](../18-rigging-deformation/corrective-deformation.md), not this file.

## J. Extraction

**Controls available, in the order to reach for them.**

1. girth + AP:ML (§D inversion, [14.1](measurements.md)) — sets the size and the flatness of everything;
2. `depthShift` / row `z` — front-back asymmetry of a ring; the lumbar and thoracic bows live here;
3. exponent $n$ — squareness (cost: girth inflation, §E4 of [14.1](measurements.md));
4. `bumps(columns, list)` — anything with a lateral position: bone, belly, groove;
5. ring stations — moving a station moves its landmark; the §F1 defect is a station/table misalignment, not a bad amplitude;
6. real geometry — ribs, scapulae, carpsals, tendons — needs [14.5](torso-and-junctions.md) collar rings or a separate mesh region, and skin weights that follow it ([18.4](../18-rigging-deformation/weight-generation.md)).

**Facts this file relies on.** [A1] breadths/girths/stations; [A2] segment definitions; [A5][A6] knee geometry; [A7] landmark uncertainty; [A11] thoracic shape trend; [A12] waist site; [A15][A16] head and proportion canon; [A17] fat budget; [A19] fat distribution; [A20] crest vertebral level; [A22] flexed-versus-lax limitation. **Conventions:** every AP:ML in §I, the bump amplitudes, the bow fractions, the head/neck fractions, the absence of scapular, carpal and Achilles geometry.

**Sources:** [sources.md](sources.md) [A1] [A2] [A5] [A6] [A7] [A11] [A12] [A15] [A16] [A17] [A19] [A20] [A22], gaps G1, G2, G6, G7. Next: [parametric-shape.md](parametric-shape.md) for why the loft route can carry these controls and a learned model cannot.
