[Package index](../index-human-14-18.md) / [Human construction](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Hands and feet: palm, digits, sole plane and contact markers

**Guide 14** · Topic 14.7 · Hands and feet · three@0.187.0 · measurements and shipped construction

> **Read when** you are about to draw a hand or a foot close to camera, your grip misses the object it is holding, your character floats or sinks at the ankle, or someone asked you to "just add five cylinders for fingers".

**Required inputs** — a built `CharacterSpec` (version 1, see [v1 interface](../legacy-interface-v1.md) §3) with `measurements.handLength`, `measurements.footLength`, `measurements.wristCircumference`, `joints['hand.*'].restWorld`, `joints['foot.*'].restWorld`, `joints['toe.*'].restWorld`; a trunk build whose wrist and ankle rims exist as ring lists; the target camera distance for the shot.

**Expected outputs** — a palm loft closed by a knuckle pole, four articulated finger tubes and a thumb stitched into the palm wall; a foot loft with five toe tubes on a stated sole plane; four named contact anchors per side (`heel`, `ball`, `toe`, `palm`) whose distance to the skin has been measured, not assumed; a per-part column budget justified by projected pixel error.

**Prerequisites** — [14.4 profiles and lofts](profiles-and-lofts.md) (frames, superellipse sections, `bumps`), [14.5 torso and junctions](torso-and-junctions.md) (`cutWindow`, `bridge`, `pole`, the rim identity), [14.1 measurements](measurements.md) (where `handLength` and `footLength` come from and how reliably).

**Related topics** — [14.6 limbs](limbs.md) (the forearm and shin rims these parts inherit) · [14.8 topology and surface](topology-and-surface.md) (what the digit stitching does to seam and self-intersection counts) · [18.1 skeleton and spaces](../18-rigging-deformation/skeleton-and-spaces.md) (the joint centres these profiles must align with) · [18.2 joint mechanics](../18-rigging-deformation/joint-mechanics.md) (finger and MTP ranges) · [18.7 retargeting](../18-rigging-deformation/retargeting.md) (why contact anchors live in parent rest axes) · [14 · sources](sources.md) (bibliography H1–H6)

> **Correction warning.** The legacy teaching example in the existing skill builds a hand as five capsules and a foot as a box, parented to the wrist and ankle. That is a **diagnostic baseline only**: it tells you where a finger goes, never how skin crosses the knuckle, and an assembled figure of intersecting capsules, boxes or spheres **fails the Level 5 target** stated in the [v1 interface](../legacy-interface-v1.md) §6. This file documents the welded construction that replaced it — including, honestly, the two construction errors the replacement still carries (§9).

## Contents

1. [What the hand has to do, in millimetres](#1-what-the-hand-has-to-do-in-millimetres)
2. [Measured segment lengths: metacarpals and pedal bones](#2-measured-segment-lengths-metacarpals-and-pedal-bones)
3. [Palm volume, knuckle pole and the webbing strut](#3-palm-volume-knuckle-pole-and-the-webbing-strut)
4. [Thumb take-off and opposition geometry](#4-thumb-take-off-and-opposition-geometry)
5. [Articulated fingers and tapered segments](#5-articulated-fingers-and-tapered-segments)
6. [Heel, arch, forefoot, ball and toes](#6-heel-arch-forefoot-ball-and-toes)
7. [Sole plane, grip axis and alignment with joint centres](#7-sole-plane-grip-axis-and-alignment-with-joint-centres)
8. [Contact markers: construction and measured verification (A4)](#8-contact-markers-construction-and-measured-verification-a4)
9. [What the shipped build actually does — two measured defects and the better route](#9-what-the-shipped-build-actually-does--two-measured-defects-and-the-better-route)
10. [Close-up versus distant detail](#10-close-up-versus-distant-detail)
11. [Validation checklist and provenance ledger](#11-validation-checklist-and-provenance-ledger)

---

## 1. What the hand has to do, in millimetres

A hand is a gripper before it is a shape. Every dimension below is chosen so that a stated grasp is geometrically possible.

| Functional requirement | Number | Source ID | Tag |
| --- | --- | --- | --- |
| Hand opening that covers most grasp types | ≤ 50 mm aperture for most of Feix's 33 grasp types | [H3] Feix et al. 2016, *IEEE Trans Hum Mach Syst* | VERIFIED |
| MCP flexion | 90° (end-of-range clinical) | [H31] Hand Surgery Resource, citing Culp & Jacoby 2012 | VERIFIED (clinical range, **not** a population mean) |
| PIP flexion | 120° | [H31] | VERIFIED (clinical) |
| DIP flexion | 40–50° | [H31] | VERIFIED (clinical) |
| Wrist circumference at the joint the palm must emerge from | 17.6 cm M / 15.4 cm F | [H6] ANSUR II medians | VERIFIED |

**A — When this matters.** Any shot where the hand is nearer than ~1 m, any shot with an object in it, and any pose where a finger must touch a palm.

**B — Interface.** The hand consumes the forearm's terminal ring (`buildLimb` returns `rim`); it returns a `rings` array plus the finger/thumb ring lists so that weight generation ([18.4](../18-rigging-deformation/weight-generation.md)) can seed per-part, and so that [14.8](topology-and-surface.md) can find which vertices are digits.

**C — Why function first.** A 50 mm aperture ([H3], VERIFIED) is the design constraint that fixes palm depth, finger length and thumb reach relative to each other. If you build the palm as a slab and hang tubes off it, you can satisfy the aperture and still be unable to oppose the thumb — see §4.

**D — Derivation of the palm's own section from the wrist.** Wrist circumference 17.6 cm (VERIFIED, [H6]) is inverted to an ellipse with an assumed antero-posterior : medio-lateral ratio of 0.85 (DEFAULT, see [14.1](measurements.md) §Gaps):

$$\text{perimeter} \approx \pi\Big(3(a+b)-\sqrt{(3a+b)(a+3b)}\Big),\qquad b = 0.85a$$

Executed through `ellipseFromCircumference(0.176, 0.85)` (`src/spec.mjs:68-80`): semi-axes **30.1 mm × 25.6 mm**, so the wrist is **60.3 mm broad** (DERIVED, VERIFIED inputs). The palm's first station is `a = 0.036·H`, `b = 0.020·H` → 126 mm × 70 mm at H = 1.75 m (DERIVED from the code constants; the same arithmetic checks out against the executed knuckle-row measurement of **174.9 mm**, which equals `2 × 0.050·H`) — a **2.1× breadth step across a single bridged ring**. That flare is what a real wrist-to-thenar transition looks like in cross-section terms, and it is the reason the palm needs the bridge path rather than a strip.

**E — Recognising errors.** A hand that reads as a mitten at 0.5 m is almost always one of: palm breadth equal to finger-span breadth; all five digits on one arc; no thenar wedge; or a palm thickness comparable to its breadth (§3 measures exactly this failure in the shipped build).

**F — Skill rule.** Size the palm from the **grasp aperture and the metacarpal arc**, not from a fraction of stature. A fraction of stature cannot hold when `handLength` itself is only an UNVERIFIED legacy fraction (see the ledger in §11).

---

## 2. Measured segment lengths: metacarpals and pedal bones

These are the real numbers the package works against. They are cadaver/radiograph means with the population stated; they are **bone** lengths, so add soft tissue (≈ 2 × subcutaneous thickness, ~5–8 mm over the dorsum of the hand) when comparing to a skin silhouette.

### 2.1 Metacarpals — [H2] Reddy et al. 2024, *Indian J Plast Surg* 57(4):270-277, 100 hands, mm

| Bone | Male | Female | Male − Female | Tag |
| --- | --- | --- | --- | --- |
| 1st (thumb) | 47.5 | 42.8 | 4.7 | VERIFIED |
| 2nd (index) | 68.8 | 63.1 | 5.7 | VERIFIED |
| 3rd (middle) | 66.6 | 60.4 | 6.2 | VERIFIED |
| 4th | 59.2 | 52.9 | 6.3 | VERIFIED |
| 5th | 52.8 | 48.4 | 4.4 | VERIFIED |

Note the ordering: **the index metacarpal is the longest** in this sample (68.8 > 66.6), which contradicts the common artistic default that the middle finger is longest because its metacarpal is. The 2nd/3rd pair are within ~2 mm of each other, and 4th and 5th fall off by 7.4 and 16.0 mm from the 2nd (DERIVED from the table). The dorsal silhouette of the knuckle ridge should therefore be nearly flat between the index and middle knuckles and drop toward the little finger — a rule the shipped build does not implement (it uses a constant `a` per row and a uniform column spacing, §5).

### 2.2 Pedal bones — [H1] Patil et al. 2017, *J Clin Diagn Res* 11(9):AC05-AC09, n = 60 adults, mm

| Bone | Male | Female | Tag |
| --- | --- | --- | --- |
| Metatarsal 1 | 56.42 ± 4.41 | 50.09 ± 3.06 | VERIFIED |
| Metatarsal 2 | 67.61 ± 3.49 | 62.46 ± 3.45 | VERIFIED |
| Metatarsal 3 | 65.88 | 60.92 | VERIFIED |
| Metatarsal 4 | 66.52 | 60.78 | VERIFIED |
| Metatarsal 5 | 64.32 | 58.34 | VERIFIED |
| Proximal phalanx P1–P5 (male) | 28.0, 26.3, 24.6, 22.8, 21.3 | — | VERIFIED |
| Middle phalanx, toes 2–5 (male) | 11.1, 9.7, 7.6, 5.8 | — | VERIFIED |
| Distal phalanx, toe 1 then toes 2–5 (male) | 22.5; 6.9, 6.3, 5.6, 5.2 | — | VERIFIED |

Two structural facts fall out of the shape of that table (DERIVED):

1. **The hallux has no middle phalanx** — the source lists four middle values against five proximal and five distal values. Its length is P1 + D1 = 28.0 + 22.5 = **50.5 mm**, not a three-segment sum.
2. Total toe length from bone (male): T1 50.5, T2 44.3, T3 40.6, T4 36.0, T5 32.3 mm (DERIVED from the rows above). The lesser-toe ratio P : M : D ≈ 1 : 0.35 : 0.25 quoted by the source is the pattern across toes 2–5 (e.g. T2: 9.7/26.3 = 0.369, 6.9/26.3 = 0.262), **not** a rule for the great toe, whose distal phalanx (22.5 mm) is nearly as long as its proximal (VERIFIED, and the arithmetic is DERIVED).

> **Correction — a shipped comment misassigns a bone.** `src/body.mjs:525-527` states "Great toe P+M+D = 28.0+11.1+22.5 = 61.6 mm (Patil 2017, n=60)". The 11.1 mm value is the **second toe's middle phalanx**; the great toe has none. The defensible bony hallux length is 50.5 mm (DERIVED). The consequence is not cosmetic: `spec.mjs:313-319` uses `toeSpan = 0.0616` to place the ball of the foot, and recomputing with 0.0505 moves `ballFraction` from 0.7684 to 0.8102 (character A) — **11.1 mm** of anchor travel, which is exactly the size of the A4 ball error measured in §8. Fix the constant in `spec.mjs`, then re-run A4.

### 2.3 The Fibonacci finger convention is a modelling choice, not a measurement

The rule of thumb "segments of one finger are in 2 : 3 : 5 : 8 ratio" (distal : middle : proximal : metacarpal-ish) and the related hand-fraction ladder are **artistic conventions**. Against [H1]/[H2] the measured pedal proportions are ≈ 1 : 0.35 : 0.25 for P : M : D on toes 2–5, and the hand's phalanges were not recoverable from an open source in this pass (**NOT-FOUND** — see [14 · audit](audit.md) gap list). So:

| Claim | Status |
| --- | --- |
| Finger segment ratio 2:3:5:8 | DEFAULT / artistic convention. Do not cite as anatomy. |
| Toe segment ratio P:M:D ≈ 1:0.35:0.25 (toes 2–5) | DERIVED from [H1] (VERIFIED measurements) |
| Hallux P:D ≈ 28.0:22.5 = 1:0.80 | DERIVED from [H1] |
| Hand phalanx lengths from a peer-reviewed table | **NOT-FOUND** in the sources cleared for this package |
| `handLength = 0.108·H`, `footLength = 0.152·H` in the shipped spec | UNVERIFIED (legacy skill fractions; tagged `kind:'U'` in `src/spec.mjs:137-138`) |

Because the hand phalanges are NOT-FOUND here, the shipped digit lengths are stated as a design table, not anatomy: `[0.055, 0.070, 0.078, 0.066, 0.052] · (H/1.75)` metres for rays 1–5 plus a thumb at `0.95 × lengths[0]` (VERIFIED as what the code does; DEFAULT as anatomy).

---

## 3. Palm volume, knuckle pole and the webbing strut

The palm is **not** a box with holes in it. It is a four-station closed loft, and the fingers leave through its own wall.

```mermaid
flowchart LR
  W[wrist rim, 20 verts<br/>inherited from forearm] -->|bridge| S0["station t=0.00<br/>126 x 70 mm"]
  S0 -->|strip| S1["t=0.30<br/>157 x 91 mm"]
  S1 -->|strip| S2["t=0.72<br/>175 x 98 mm"]
  S2 -->|strip| S3["t=1.00 knuckle ridge<br/>175 x 105 mm"]
  S3 -->|pole| P[one knuckle-centre vertex]
  S2 -.->|cutWindow 1x3, rim 8| F[finger tube]
  S1 -.->|cutWindow 1x3, rim 8| TH[thumb tube]
```

Plain language: the palm is a flattened tube from wrist to knuckles. Its far end is shut by a single vertex (a *pole*) placed at the centroid of the knuckle ring, so the ridge closes without a hole. Four fingers are attached by deleting a small rectangle of the palm's own wall and sewing the finger's rim into the resulting boundary; the thumb does the same thing one row lower. The walls that survive between the deleted rectangles are the webbing.

Direction-corrected v1 excerpt. Positive distances below replace the original negative offsets in both hand and digit functions. The old wall windows and dimensions are retained here only to explain the audit — see [replacement geometry](../construction-revisions.md) for distal placement and cap openings. Original source, `src/body.mjs` (complete function):

```js
function buildHand(B, spec, side, wristRim, sx) {
  const H = spec.height;
  const wrist = wristRim;
  const w = spec.joints['hand.' + side].restWorld;
  const handLen = spec.measurements.handLength.value;
  const n = 20;
  // palm: bridge the wrist rim to a flatter, wider section, then to the
  // knuckle ridge, then close the palm with a pole at the finger roots.
  const stations = [
    { t: 0.00, a: 0.036 * H / 0.55 * 0.55, b: 0.020 * H, e: 2.6 },
    { t: 0.30, a: 0.045 * H, b: 0.026 * H, e: 2.4 },
    { t: 0.72, a: 0.050 * H, b: 0.028 * H, e: 2.2 },
    { t: 1.00, a: 0.050 * H, b: 0.030 * H, e: 2.0 }
  ];
  const dir = vnorm([sx * 0.04, -1, 0.02]);
  const fr = frameDown([0, 0, 0], dir);   // +Y distal
  const rings = [wrist];
  let prevCount = wrist.length;
  stations.forEach((s, i) => {
    const centre = vadd(w, vscale(dir, s.t * handLen * 0.45));
    const prof = makeProfile({ columns: n, semiMajor: s.a, semiMinor: s.b, exponent: s.e, asym: i === 3 ? bumps(n, [[90, 60, 2], [270, 60, 2]]) : null });
    const row = B.newRing(placeProfile(prof, centre, fr), 'hand' + side, { part: 'hand' + side, index: i, station: s.t });
    if (i === 0) B.bridge(wrist, row);
    else B.strip(rings[rings.length - 1], row, { part: 'hand' + side, r: i });
    rings.push(row);
  });
  const knuckleCentre = centroid(B.mesh.pos, rings[rings.length - 1]);
  const pole = B.pole(rings[rings.length - 1], vadd(knuckleCentre, vscale(dir, 0.016 * H)), 'hand' + side);
  // thumb: cut a window in the palm's proximal wall, on the radial side
  const fingerRings = [];
  const lengths = [0.055, 0.070, 0.078, 0.066, 0.052].map(v => v * (H / 1.75));
  for (let f = 0; f < 4; f++) {
    const cols = 8;
    const rowIdx = 2;
    // Archived window layout only. Replace with distal cap sockets in v2.
    const c0 = 1 + f * 4;
    const loop = B.cutWindow('hand' + side, rowIdx, rowIdx + 1, c0, c0 + 3, () => rings);
    const base = vadd(centroid(B.mesh.pos, loop), vscale(dir, 0.004 * H));
    const finger = buildDigit(B, spec, side, loop, base, dir, lengths[f], f);
    fingerRings.push(finger);
  }
  // Thumb leaves the palm on the radial side, one row lower than the fingers,
  // which is what opposition needs: its base ring plane is rotated about the
  // palm's long axis rather than following the finger line.
  const tc0 = sx === -1 ? 17 : 9;
  const tLoop = B.cutWindow('hand' + side, 1, 2, tc0, tc0 + 3, () => rings);
  const tCentre = centroid(B.mesh.pos, tLoop);
  const tDir = vnorm([sx * 0.72, -0.35, 0.60]);
  const thumb = buildDigit(B, spec, side, tLoop, tCentre, vnorm([0, 0, 1]), lengths[0] * 0.95, 0, tDir);
  return { rings, fingers: fingerRings, thumb, pole };
}
```

### 3.1 Reading the construction

| Element | Mechanism | Measured at H = 1.75 m | Tag |
| --- | --- | --- | --- |
| Palm cross-section family | superellipse, exponent falling 2.6 → 2.0 from wrist to knuckles (`e` per station) | knuckle row spans **174.9 mm** in X | VERIFIED (executed `tests/breakdown2.mjs`) |
| Palm length | stations at `t · handLength · 0.45` along `dir` | 85.1 mm of travel for `t = 1` | DERIVED (handLength is UNVERIFIED) |
| Knuckle ridge | `bumps(20, [[90,60,2],[270,60,2]])` — 2 mm radial bumps at the sides of the last row | present, ±2 mm | VERIFIED as built; DEFAULT as anatomy |
| Closure of the palm | `pole()` — one vertex at the ring centroid + 28 mm along `dir` | `0.016·H = 28.0 mm` | VERIFIED (executed) |
| Webbing | surviving columns between finger windows | columns `{4, 8, 12}` survive one quad each; flanks `{0}` and `{16,17,18,19}` | VERIFIED (traced from the `cellSet` in `cutWindow`) |
| Finger take-off row | `rowIdx = 2` (the band between palm rings 2 and 3) | base centroids y = 0.952–0.965 m | VERIFIED (executed) |
| Thumb take-off row | rows 1→2, `tc0 = 17` (L) / `9` (R) | one band lower than the fingers | VERIFIED (executed) |

**Why the webbing is a strut and not a detail.** Because the fingers are windows, not attachments, the material between two windows is the *only* web the mesh has. With a 1-row window, a web is exactly one quad tall, so as the MCP flexes the web cannot slide or bunch: it hinges. Real first-web space is a broad, compressible triangle (the first dorsal interosseous) and is the reason a hand can hold a broom handle across the palm. To get that, cut the windows from a **taller** palm (≥ 3 bands between knuckle ridge and wrist crease) and reserve two columns per web, or accept the hinge and never shoot a wide-thumb grasp close up.

**The rim identity you must respect.** A rectangular window of `h` row bands and `w` quad columns has a boundary loop of

$$L_{\text{rim}} = 2(h + w)$$

so rims are always even, and the digit tube you stitch in must start with that column count. Traced from the shipped calls (DERIVED): `cutWindow` runs 24 times per body — 2 arm openings (1 band × 9 columns → rim 20), 2 groin openings (1 × 7 → rim 16), 8 finger windows (1 × 3 → rim 8), 2 thumb windows (1 × 3 → rim 8), 10 toe windows (1 × 2 → rim 6); `pole()` runs 26 times (1 perineal, 1 cranial, 12 in the hands, 12 in the feet). Executed ring-column histogram over the whole body (both characters, `columns: 24`): `{6: 20, 8: 30, 16: 24, 20: 22, 24: 15}` (VERIFIED). Decoded: 20 toe rings of 6 (2 rows × 5 toes × 2 sides), 30 digit rings of 8 (3 rows × 5 rays × 2 sides), 24 of 16 (14 leg rows + 10 foot rows), 22 of 20 (14 arm rows + 8 palm rows), 15 of 24 (9 trunk + 2 neck + 4 skull). Every one of those counts was produced by the window formula, not chosen per part — which is why changing a window width silently changes the vertex count of a whole finger.

---

## 4. Thumb take-off and opposition geometry

Opposition is a **rotation of the thumb's metacarpal about the palm's long axis**, not a bend of the thumb. The saddle joint at the carpometacarpal (CMC) level lets the neck rotate; the geometry the build needs is a base ring whose plane is rotated relative to the finger line, which is what `tc0` on a different row and `tDir` tilted toward `+Z` deliver.

| Quantity | Value | Tag |
| --- | --- | --- |
| Thumb take-off direction (left hand) | `[-0.7197, -0.3498, 0.5997]` | VERIFIED (executed) |
| Finger line direction (left hand) | `[-0.0400, -0.9990, 0.0200]` | VERIFIED (executed) |
| Angle between thumb axis and finger axis | **67.03°** | DERIVED (executed, `arccos` of the dot) |
| Thumb tube length | `0.95 × 55 mm = 52.25 mm` | DERIVED from the design table (DEFAULT anatomy) |
| Modelled CMC neck rotation available in a 4.5 mm-offset model | 130.6° radial → palmar | VERIFIED content of [H5] Murai et al. 2022, *Front Bioeng Biotechnol* 10:868150 (PMC9200493) |

> **Provenance caveat on [H5].** 130.6° is the output of **one modelling study with a 4.5 mm offset**, not a measured cadaveric or in-vivo range. Use it to argue that a rigid thumb-on-a-palm loft cannot oppose, never as a range of motion for a rig limit row. A peer-reviewed in-vivo thumb CMC rotation table is **NOT-FOUND** in the cleared sources.

**How to express opposition with the fewest bones.** The shipped skeleton has one `hand.L` bone and no digit bones (22 joints, [v1 interface](../legacy-interface-v1.md) §2). Opposition therefore has to come from one of:

1. **Morph targets** driven by a scalar (`thumbOppose` 0..1). Needs stable vertex IDs — see [14.8](topology-and-surface.md) §9 — and the deltas can be generated procedurally by rotating each thumb-ring vertex about an axis through its base centroid.
2. **Extra joints** (`thumb.CMC`, `thumb.MCP`, `thumb.IP`) added to `optionalJoints`, which the [18.4](../18-rigging-deformation/weight-generation.md) region masks already tolerate because the `hand.L` seed filter accepts `/^(armL|handL|digitL)/`.
3. **A helper bone that is not skinned**, used only to author the morph drive.

Route 1 is what the shipped build supports with no code change; route 2 is what a fist close-up needs. The shipped build currently gives you **neither**, because `buildDigit` tags the thumb with the *same* part name as the index finger (`index = 0` in both calls):

```
digitL0  rows 6 cols 8   <- three rings from the index finger, three from the thumb
digitL1  rows 3 cols 8
digitL2  rows 3 cols 8
digitL3  rows 3 cols 8
```
(VERIFIED, executed `tests/breakdown2.mjs`.) Any per-ray logic — limits, weights, morphs, LOP selection — cannot separate the thumb from ray 1. **Repair:** pass `4` (or a string tag) as the thumb's `index`, then re-run the ring histogram; expect `{6:20, 8:30, …}` unchanged but the `8` group split into `digit*0..3` + `digit*4`.

---

## 5. Articulated fingers and tapered segments

Complete listing — the digit tube, `src/body.mjs` (complete function):

```js
function buildDigit(B, spec, side, baseLoop, centre, up, length, index, axis = null) {
  const dir = axis || up;
  const rows = [0.34, 0.66, 1.0];
  let prev = baseLoop;
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const t = rows[i];
    const c = vadd(centre, vscale(dir, length * t));
    const r = 0.011 * spec.height * (1 - 0.18 * t);
    const prof = makeProfile({ columns: prev.length, semiMajor: r, semiMinor: r * 0.85, exponent: 2.0 });
    const fr = frameDown(centre, c);
    const row = B.newRing(placeProfile(prof, c, fr), 'hand' + side, { part: 'digit' + side + index, index: i, station: t });
    if (i === 0) B.bridge(prev, row); else B.strip(prev, row, { part: 'digit' + side + index, r: i - 1 });
    out.push(row);
    prev = row;
  }
  const tip = vadd(centre, vscale(dir, length + 0.006 * spec.height));
  B.pole(prev, tip, 'hand' + side);
  return out;
}
```

What it encodes, and what it costs:

| Design choice | Formula | Value at H = 1.75 m | Anatomical reading | Tag |
| --- | --- | --- | --- | --- |
| Three joints per finger | `rows = [0.34, 0.66, 1.0]` | MCP at 34 %, PIP at 66 %, DIP at 100 % of the ray length | Matches the real three-phalanx layout for rays 2–5; ray 1 has only two joints, and the thumb here is built with three | DERIVED; thumb row DEFAULT |
| Radius taper | `r = 0.011·H·(1 − 0.18·t)` | 19.25 → 15.79 mm | Executed measurement: base ring 18.1 mm, tip ring 15.8 mm, i.e. **Ø 36.2 → 31.6 mm** | VERIFIED (executed) |
| Dorso-palmar flattening | semi-minor = 0.85 × semi-major | 36.2 mm × 30.8 mm section | Real fingers are flatter (≈ 0.8) and bulge at the joint | DEFAULT |
| Section resolution | `columns = prev.length` = rim length = 8 | 8 columns per finger | See §10: 8 columns gives ~5.8 px of chord error on an 18 mm tube at 0.35 m | DERIVED |
| Tip closure | pole at `length + 0.006·H` | +10.5 mm beyond the DIP ring | Nail bed volume | DEFAULT |

**Taper must be joint-relative, not station-relative.** A real finger is widest at the joint, narrowest at the mid-phalanx: the profile should carry a small positive bump at each `t` near a joint line and a negative one between. `bumps()` already does this on the trunk and limbs; the digit code passes no `asym` at all. The complete helper for reference, `src/body.mjs` (complete function):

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

`centreDeg` is measured CCW from `+u` (the section's medio-lateral axis), `widthDeg` is the **full** width of the cosine lobe and `mm` is its peak radial amplitude in millimetres; the lobe is $0.5\,\text{mm}\,(1+\cos(\pi d/h_w))$, so the peak is exactly the requested millimetres at the centre and zero at the edges (DERIVED from the expression). For a knuckle: `bumps(8, [[90, 50, 1.5], [270, 50, 1.5]])` puts 1.5 mm on both flanks of each finger — visible as a chain of four knuckles in a three-quarter light, invisible in silhouette, which is exactly the tier you want for a 0.5 m shot.

---

## 6. Heel, arch, forefoot, ball and toes

The foot is the same loft machinery turned through 90°: sections run heel-ward to toe-ward along +Z, and the frame swaps the vertical into the profile's `v` axis so the sole comes out flat.

Complete listing — `src/body.mjs` (complete function):

```js
function buildFoot(B, spec, side, ankleRim, sx) {
  const H = spec.height;
  const footLen = spec.measurements.footLength.value;
  const ank = spec.joints['foot.' + side].restWorld;
  const n = 16;
  // Sections run heel-ward to toe-ward along +Z; the sole is flat so the
  // sections are shifted down and the AP axis becomes the vertical.
  const fr = { x: [1, 0, 0], y: [0, 0, 1], z: [0, 1, 0] };
  // a = half breadth, b = half height above the sole. The sole plane of a bare
  // foot at rest is y = 0, so each centre sits exactly b above it.
  // a = half BREADTH, b = half height above the sole. Adult foot breadth is near
  // 0.10 m across the metatarsal heads, so a is ~0.05 m: using foot-length
  // fractions here (0.44 * 0.266 = 0.117) produced 23 cm wide feet whose forefoot
  // crossed the midline and intersected the other foot.
  const stations = [
    { t: 0.00, a: 0.036 * H, b: 0.041 * H, e: 2.2, z: ank[2] - footLen * 0.22 },
    { t: 0.22, a: 0.040 * H, b: 0.034 * H, e: 2.4, z: ank[2] - footLen * 0.02 },
    { t: 0.55, a: 0.043 * H, b: 0.026 * H, e: 2.4, z: ank[2] + footLen * 0.22 },
    { t: 0.80, a: 0.045 * H, b: 0.020 * H, e: 2.2, z: ank[2] + footLen * 0.44 },
    { t: 1.00, a: 0.040 * H, b: 0.016 * H, e: 2.0, z: ank[2] + footLen * 0.58 }
  ];
  const rings = [ankleRim];
  stations.forEach((s, i) => {
    const prof = makeProfile({
      columns: n, semiMajor: s.a, semiMinor: s.b, exponent: s.e,
      asym: i === 0 ? bumps(n, [[90, 80, 6], [270, 80, 6]]) : (i === 3 ? bumps(n, [[270, 50, 4]]) : null)
    });
    const centre = [sx * Math.abs(spec.derived.ankleX), s.b + 0.004 * H, s.z];
    const row = B.newRing(placeProfile(prof, centre, fr), 'foot' + side, { part: 'foot' + side, index: i, station: s.t });
    if (i === 0) B.bridge(ankleRim, row);
    else B.strip(rings[rings.length - 1], row, { part: 'foot' + side, r: i });
    rings.push(row);
  });
  // The heel end of the chain is the ankle rim, which is already welded into
  // the leg wall, so only the distal end needs a pole.
  const toeCentre = centroid(B.mesh.pos, rings[rings.length - 1]);
  const toePole = B.pole(rings[rings.length - 1], vadd(toeCentre, [0, 0.006 * H, footLen * 0.14]), 'foot' + side);
  // toes: five windows across the distal wall
  const toes = [];
  // Great toe P+M+D = 28.0+11.1+22.5 = 61.6 mm (Patil 2017, n=60); the lesser
  // toes follow the measured pedal ratio 1 : 0.35 : 0.25 rather than the
  // Fibonacci convention, and scale with foot length.
  const toeLen = [0.062, 0.050, 0.044, 0.036, 0.029].map(v => v * (H / 1.75) * (footLen / (0.152 * H)));
  for (let t = 0; t < 5; t++) {
    // Archived window layout only. Replace with toe-box sockets in v2.
    const c0 = 1 + t * 3;
    const loop = B.cutWindow('foot' + side, 3, 4, c0, c0 + 2, () => rings);
    const c = centroid(B.mesh.pos, loop);
    const dir = vnorm([0, 0.15, 1]);
    const rows = [];
    let prev = loop;
    for (let k = 0; k < 2; k++) {
      const cc = vadd(c, vscale(dir, toeLen[t] * (0.5 + 0.5 * k)));
      const r = 0.011 * H * (1 - 0.2 * k);
      const prof = makeProfile({ columns: prev.length, semiMajor: r, semiMinor: r * 0.8, exponent: 2.0 });
      const row = B.newRing(placeProfile(prof, cc, frameDown(c, cc)), 'foot' + side, { part: 'toe' + side + t, index: k, station: k });
      if (k === 0) B.bridge(prev, row); else B.strip(prev, row, { part: 'toe' + side + t, r: k - 1 });
      rows.push(row);
      prev = row;
    }
    B.pole(prev, vadd(c, vscale(dir, toeLen[t] + 0.008 * H)), 'foot' + side);
    toes.push(rows);
  }
  return { rings, toePole, toes };
}
```

### 6.1 Regions the loft produces, and what they measure

| Region of the foot | Station | Nominal section | Measured | Tag |
| --- | --- | --- | --- | --- |
| Heel / hindfoot | `t = 0.00`, `e = 2.2`, `bumps [[90,80,6],[270,80,6]]` | 126 mm broad × 143.5 mm tall, malleolar bumps ±6 mm | `footL` bbox X 165.7 mm, Y 162.2 mm, Z 250.0 mm | VERIFIED (executed) |
| Arch / midfoot | `t = 0.22` | 140 × 119 mm | part of the same bbox; **no sagittal arch curve exists** — every centre sits at the same height | VERIFIED as built; NOT-FOUND as anatomy (a peer-reviewed heel-to-ball ratio was not recovered in this pass) |
| Forefoot / ball | `t = 0.55`, `0.80`, `bumps [[270,50,4]]` | 150.5 × 91 mm then 157.5 × 70 mm, lateral flare | metatarsal-head bulge present only as a 4 mm lateral bump | VERIFIED as built |
| Distal rim | `t = 1.00` + pole at `+0.006·H, +0.14·footLen` | 140 × 56 mm | pole lands at z = 0.72·footLen = 0.1915 m, exactly `joints['toe.L'].restWorld[2]` | DERIVED/VERIFIED |
| Toes | 2 rings + pole each, 6 columns | Ø 38.5 → 30.8 mm | ring0→ring1 spacing 31.0 / 25.0 / 22.0 / 18.0 / 14.5 mm (A) | VERIFIED (executed) |

### 6.2 Population variation you must be able to express — and currently cannot

| Variation | Evidence | Shipped support |
| --- | --- | --- |
| Second toe longer than the hallux (Morton's foot) | pooled prevalence **40 %**, range 28–66 %, 5 studies / 2636 feet — [H4] Habib et al. 2026, *F1000Research*, DOI 10.12688/f1000research.180137.3 (VERIFIED). Older reviews quote 2.95–22 % because **the definition differs** (which toe pair, and whether a 2–3 mm difference counts) — the same discrepancy you must respect when you call a foot "normal" | **None.** `toeLen[0] > toeLen[1]` is hard-coded in the array; a `mortonsFoot: true` variant that swaps the first two entries is one line and should be driven from the seeded variation stream ([14.1](measurements.md) §Deterministic variation) |
| Toe length asymmetry between sides | not established in the cleared sources | **None** — `buildFoot` is called with the same `toeLen` per side; only the seeded leg-length bias (5.21 mm, Knutson 2005 via [14.1]) differs per side |
| Bunion / hallux valgus angle | **NOT-FOUND** (no norm recovered from a peer-reviewed source in this pass) | Not attempted; do not fake it with a radius change |
| Toe-box cross-section | **NOT-FOUND** | The build gives all toes the same circular-ish section (`semiMinor = 0.8·r`) |

---

## 7. Sole plane, grip axis and alignment with joint centres

### 7.1 The sole plane

The intended plane is $y = 0$. Construction intent: each section's centre is placed at `s.b + 0.004·H`, so the lowest point of every ellipse is a **constant 0.004·H = 7.0 mm above y = 0** (DERIVED). Executed measurement (character A, `tests/breakdown3.mjs`): plantar vertices (y < 12 mm) n = 25, mean y = **7.0 mm**, z range −58.5 → +154.3 mm; lowest vertex of the left foot **−5.7 mm**; exactly **1 vertex below y = 0** (VERIFIED).

So the shipped foot floats 7 mm and pokes 5.7 mm through the floor at one toe. Three consequences to handle at authoring time:

1. **Ground contact will read as a hover.** A plane at y = 0 under a sole whose skin averages y = 7 mm shows a lit gap at the heel in a low camera. Either lower the ankle joint by 7 mm, or place the floor at y = −0.004·H, or (best) restate the station centres as `s.b` exactly and let the heel bump carry the contact.
2. **Contact anchors are not on the plane.** `heel.L` world y = 10.5 mm (A) — 3.5 mm above the skin mean. Anchors are *inside* the soft tissue by design (§8), which is correct for a centre-of-pressure proxy and wrong for a shoe-last proxy.
3. **Windlass/arch rise is not modelled.** The magnitude of arch rise under metatarsophalangeal extension could not be established from a peer-reviewed source in this pass (**NOT-FOUND**; the name "Hikawa" surfaced in search and could not be verified, so it is not cited). Do not add a fake arch lift as a bone; make it a corrective morph ([18.6](../18-rigging-deformation/corrective-deformation.md)) driven by `toe.L` extension, and label it a modelling choice.

### 7.2 Grip axis and aperture

The functional axis of the hand is the line along the knuckle ridge; the aperture is measured from the pulp of the thumb to the line of the fingers, not from tip to tip.

| Quantity | Value | Tag |
| --- | --- | --- |
| Grasp aperture that covers most grasp types | ≤ 50 mm | VERIFIED [H3] |
| Knuckle ridge length in the build | 174.9 mm (A), 159.9 mm (B) | VERIFIED (executed) |
| Palm thickness at the knuckle row | 105 mm (2 × 0.030·H) | DERIVED from the code constant |
| Finger tube diameter | 36.2 mm at base | VERIFIED (executed) |
| Five digit tubes side by side | 5 × 36.2 = 181 mm of ridge needed | DERIVED |
| Wrist breadth for the same hand | 60.3 mm | DERIVED from [H6] |

**The internal-consistency failure is visible in that table**: the build asks a 60.3 mm wrist to carry a palm whose five 36 mm fingers (181 mm total) barely fit on a 174.9 mm ridge — and the palm is 105 mm thick, comparable to its own breadth. Real hands do not: no peer-reviewed MCP-breadth or palm-thickness figure was cleared for this package (**NOT-FOUND**, see [14 · sources](sources.md)), so the repair target below is anchored on quantities this package *does* have: [H2] metacarpal lengths and [H6] wrist circumference.

**Repair target (DERIVED, proposed):** make palm breadth a function of the metacarpal arc rather than of stature. Take the 2nd–5th metacarpal lengths from [H2] (68.8, 66.6, 59.2, 52.8 mm, VERIFIED) as the ray lengths, spread them over a **dorsal arc of 62°** at the ridge (DEFAULT), and set ridge radius = arc length / angle. That gives a knuckle ridge of about 90 mm — one half of the shipped 175 mm — with the correct length falloff toward the little finger, and it makes the palm narrow when the character is female ([H2] F values are 5–8 mm shorter per ray, VERIFIED) without touching a height fraction.

### 7.3 Alignment of profiles with joint centres

| Rule | Why | Check |
| --- | --- | --- |
| The knuckle ridge row must lie on the arc of the MCP centres | Otherwise the skin hinge and the bone hinge are different lines and every fist breaks the ridge | Project `joints['hand.L'].restWorld` and the finger base centroids onto the palm's `dir`; they must be within one chord |
| Finger base centroid ≈ MCP centre | The tube rotates about its own base | Executed: finger base centroids 46.0–78.4 mm from the palm axis; the palm's own `hand.L` joint sits at the wrist, and there are **no MCP bones in the 22-joint skeleton**, so this is verified only against the loft, not a joint |
| Toe base ≈ MTP centre | Same rule, plus the sole plane | Executed: toe base y 13–80 mm around a section whose centre is 42 mm — the bases wrap **below** the sole line (§9) |
| Ankle rim ≈ talo-crural axis | The leg must not shear through the skin at the ankle | Rim is the shin's terminal ring at the lateral-malleolus height (ANSUR-derived, VERIFIED input, UNVERIFIED as a joint axis) |
| Bone +Y toward its primary child | Contract rule | [18.1](../18-rigging-deformation/skeleton-and-spaces.md) §4 |

---

## 8. Contact markers: construction and measured verification (A4)

Anchors are stored **in the parent joint's rest axes**, not in world space, which is the single reason they survive a proportion change. Excerpt from `src/spec.mjs` lines 313–333 (a partial listing; the mirroring loop at lines 335–348 is summarised after it):

```js
// ---- named contact offsets ----
// Ball of foot = 1st metatarsal head. Derived: toe length (MT head -> tip) =
// P1+M1+D1 = 28.0+11.1+22.5 = 61.6 mm for the great toe (Patil 2017, n=60),
// so heel -> ball = footLength - 0.0616; as a fraction of footLength that is
// ~0.77 at footLength = 0.266 m.
const toeSpan = 0.0616;
const ballFraction = clamp((footLen - toeSpan) / footLen, 0.5, 0.95);
const H = height;
const A = {
  'heel.L': [-Math.abs(ankleX) * 0.55, -ankleWorld[1] + 0.006 * H, -footLen * (1 - ballFraction) * 0.95],
  'ball.L': [-Math.abs(ankleX) * 0.55, -ankleWorld[1] + 0.006 * H, footLen * (ballFraction - 0.52)],
  'toe.L': [-Math.abs(ankleX) * 0.55, -toeWorld[1] + 0.020 * H, footLen * 0.06],
  'palm.L': [0, -meas.handLength.value * 0.12, 0.020 * H]
};
```

The right-side anchors are never written by hand. `src/spec.mjs` lines 335–348 build each `.R` entry from its `.L` twin with the X component negated and the parent id mirrored, tagging the result `mirroredFrom: name`:

```js
anchor: [-anchor[0], anchor[1], anchor[2]],
unit: 'm', space: 'parent rest axes', mirroredFrom: name
```

That is why the A4 table shows left and right readings that agree to ≤ 1.1 mm on both characters (A: 0.0–0.3 mm, B: 0.0–1.1 mm, VERIFIED from the executed output): the pair cannot drift apart the way hand-written numbers do, so a side-dependent difference (A: palm.L 23.1 mm vs palm.R 23.4 mm; B: heel.L 5.3 mm vs heel.R 6.4 mm) reports a genuine geometry asymmetry — the seeded leg-length bias of 5.21 mm in [14.1](measurements.md) — rather than a typo.

The A4 metric the acceptance suite publishes is distance to the **nearest logical vertex**. Executed `node tests/acceptance.mjs` on 2026-12-17 reproduced `out_acceptance.txt` line for line; values below are VERIFIED (executed). Because the digit/foot tessellation is coarse (median logical edge: `footL` 28.9 mm, `handL` 22.5 mm — VERIFIED, executed), a nearest-**vertex** distance conflates marker placement with sampling. A second probe (`tests/breakdown4.mjs`, written for this document, self-tested against four synthetic point/triangle cases) measures distance to the **nearest triangle**, which isolates placement:

| Marker | Char A: nearest vertex | Char A: nearest surface | Char B: nearest vertex | Char B: nearest surface | Tag |
| --- | --- | --- | --- | --- | --- |
| `heel.L` | 1.8 mm | **0.44 mm** | 5.3 mm | 5.19 mm | VERIFIED (executed) |
| `ball.L` | 11.2 mm | **2.01 mm** | 7.7 mm | 1.33 mm | VERIFIED |
| `toe.L` | 31.9 mm | **27.29 mm** | 29.2 mm | 24.99 mm | VERIFIED |
| `palm.L` | 23.1 mm | **21.84 mm** | 21.4 mm | 21.36 mm | VERIFIED |
| `heel.R` | 1.8 mm | 0.00 mm | 6.4 mm | 6.08 mm | VERIFIED |
| `ball.R` | 11.2 mm | 0.07 mm | 8.4 mm | 4.01 mm | VERIFIED |
| `toe.R` | 31.9 mm | 27.29 mm | 29.2 mm | 24.99 mm | VERIFIED |
| `palm.R` | 23.4 mm | 22.97 mm | 21.0 mm | 20.60 mm | VERIFIED |

**Proposed tolerance (DEFAULT, stated so the next pass can beat it):** a contact marker passes when its distance to the nearest **surface triangle** is ≤ 4 mm, and the nearest logical vertex is within one median edge length of the marker. Applied to the table:

- **Heel: pass** on both characters (0–6.1 mm to surface; tightest metric, and it is the marker that actually matters for grounding).
- **Ball: pass** for A (2.0 mm) and B (1.3/4.0 mm) on the surface metric even though the vertex metric reads 7.7–11.2 mm. The gap is **sampling**: the anchor sits between vertices on a 29 mm mesh.
- **Toe: fail** — 25–27 mm to surface on both characters. This is a **placement** error, not sampling: the anchor is genuinely outside the skin. The mesh's furthest `footL` vertex is at z = 0.192 m and the toe tubes end near z ≈ 0.17 m, while the marker sits at z = 0.2075 m. Root causes: the toe windows come off the forefoot ring's perimeter rather than its distal face (§9), and `toeSpan = 0.0616` mis-assigns a bone (§2.2), which pushes the whole forefoot/ball chain forward.
- **Palm: fail** — 20.6–23.0 mm to surface on both. Also placement: `palm.L` is defined 12 % of hand length *distal* to the wrist, but the built hand grows **proximally** (§9), so there is no skin where the marker asks for it. The nearest face at 21.8 mm belongs to `armL`/`handL` at the wrist.

Why the two loose ones are systematically the toe and the palm: they are the only markers whose parent is a bone whose length is UNVERIFIED (`handLength`, and the `toe.L` station derived from `footLength · 0.72`), and the only ones whose local surface is generated by the window-cut digits rather than by a loft station.

---

## 9. What the shipped build actually does — two measured defects and the better route

Documenting this honestly is the point of the file. Both defects were found by running the validators, not by looking at the code.

### 9.1 Defect 1 — the hand is lofted in the wrong direction

`dir = vnorm([sx*0.04, -1, 0.02])` points **down** the arm, but the original build used `vscale(dir, −…)`, which points **up** it. Executed evidence (character A, `tests/breakdown5.mjs`, VERIFIED):

| Measurement | Value |
| --- | --- |
| `handL` vertex count | 206 |
| `handL` vertices **above** the wrist joint plane (y > 0.885 m) | **195 of 206** |
| Highest `handL` vertex | 141.7 mm above the wrist joint, 134.0 mm from the elbow joint |
| Closest hand-to-forearm vertex pair | **6.4 mm** apart |
| Region bbox, left hand | X 202.0 mm, Y 144.4 mm, Z 115.5 mm |
| Station travel for `t = 1` | +85.0 mm in **Y** (up the arm) |

So the palm and all five digits are built back into the forearm. This is invisible to every topology gate in [14.8](topology-and-surface.md) — the mesh stays manifold, closed, `chi = 2`, genus 0 — and visible in the self-intersection count, and fatal for the `palm` marker (§8). **Fix:** drop the negation (use `+s.t * handLen * 0.45` and `+length * t` in `buildDigit`, and `+0.016·H` for the pole), then re-run `node tests/acceptance.mjs` and expect `armL~handL` and `handL~handL` self-intersection pairs to collapse and `palm.*` surface distance to fall under the 4 mm tolerance.

### 9.2 Defect 2 — digit and toe windows wrap the whole parent ring

`buildHand` cuts finger windows at `c0 = 1 + 4f` for f = 0..3 on a **20-column** ring: the used columns are 1…16, i.e. 80 % of the ring's perimeter, which runs up the dorsum, over the radial flank, down the palmar face and back. `buildFoot` does the same with `c0 = 1 + 3t` on 16 columns (94 % of the ring). The intended "fan of five across the ridge" is therefore a **ring of five around the section**. Executed evidence:

- Toe base heights y = 80, 87, 51, 13, 21 mm (A) — the fourth toe leaves the foot **at the sole line** (VERIFIED).
- Adjacent toe-centroid spacing 84.6 / 56.7 / 57.3 / 84.6 mm; finger spacing 95.9 / 62.4 / 74.6 mm — versus a tube diameter of 36–38 mm, so the digits splay (VERIFIED).
- Left-foot vertices past the midline: **41** (right: 36); `footL~footR` self-intersecting face pairs **191** of 1907 (A) and 193 of 1892 (B) (VERIFIED).
- The feet are too wide for the same reason the code's own comment warns: `a = 0.045·H` = 78.75 mm **half**-breadth → 157.5 mm across the forefoot, versus the "near 0.10 m across the metatarsal heads" the comment targets. The comment's own fix (`a ≈ 0.05 m` absolute) was never applied; the values remained height-scaled (VERIFIED by reading the constants and measuring the 165.7 mm bbox).

### 9.3 Measured consequence, attributed by region

Executed `T.validate(mesh, {scanBudget: 400000})` plus region attribution (`tests/breakdown2.mjs`), character A built with `clearance: 'none'` (the shipped configuration): **1907 intersecting non-adjacent face pairs out of 54927 AABB-overlapping pairs tested**; character B: **1892 of 64423** (VERIFIED, matches `out_acceptance.txt`).

| Attribution (character A) | Pairs | Share |
| --- | --- | --- |
| Pairs involving a hand/digit region | 739 | 38.8 % |
| Pairs involving a foot/toe region | 477 | 25.0 % |
| Arm-only (forearm/upper-arm self and trunk) | 264 | 13.8 % |
| Leg/groin (thigh-thigh, thigh-pelvis) | 298 | 15.6 % |
| Trunk internal | 129 | 6.8 % |
| **Hands + feet** | **1216** | **63.8 %** |

Top individual pairs: `footL~footR 191`, `handR~handR 144`, `handL~handL 139`, `handR~pelvis 136`, `handL~pelvis 115`, `armR~handR 94`, `armL~handL 90`, `legL~legL 86` (VERIFIED). So the residual self-intersections named in [14.8](topology-and-surface.md) §8 are **concentrated in exactly the parts this file owns**: hands against the forearm and the trunk, the two feet against each other at the midline, thighs at the groin, and toes crossing the sole plane. Fixing §9.1–§9.2 is the highest-yield geometry work left in Guide 14.

### 9.4 The better route

1. **Ray-driven digits.** Compute the five MCP centres explicitly (arc over the metacarpal lengths from [H2], §7.2), then for each centre pick the ring columns whose *centroids* fall within ±35° of the ridge normal, and cut the window only there. Digits become a function of a skeleton-like input instead of a column index.
2. **Absolute, proportion-scaled sections.** Palm and foot breadths from hand/foot length and a breadth ratio, not from stature: `a_foot ≈ 0.05 m · (footLength / 0.266)` — which keeps the code comment's own target and stops the midline crossing at 1.60 m statures as well as 1.75 m.
3. **Bones where the hinges are.** Five MCP + nine IP joints per hand is a lot of bones; the practical minimum for Level 5 in [18.2](../18-rigging-deformation/joint-mechanics.md) terms is MCP + IP per ray (10 per hand) as `optionalJoints`, with the DIP as a corrective morph. Then the "articulated" claim in the topic title becomes literally true.
4. **Two-tier detail.** See §10 — one mesh cannot serve both a 0.35 m hand insert and a 3 m full-body shot at 8 columns.

---

## 10. Close-up versus distant detail

Chord error of an N-column ring of radius $r$ is $e = r\,(1-\cos(\pi/N))$ and projects to $e\,f/d$ pixels with $f = H_{\text{px}}/(2\tan(\text{fov}/2))$. At 1080 px and 40° fov, $f = 1483.6$ px (VERIFIED recomputation of the existing skill's Guide 04 §9.3 formula; that guide lives outside this ZIP at `threejs-animation-advanced/references/guides/04-geometry/shape-design.md`, quoted as plain text).

Executed (`tests/breakdown6.mjs`, VERIFIED):

| Part / shot | r | d | N for 1 px | N for 2 px | 8 columns gives | 16 gives | 24 gives |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Finger tube, hand insert | 18.1 mm | 0.35 m | **20** | 14 | **5.84 px** | 1.47 px | 0.66 px |
| Finger tube, full body | 18.1 mm | 3 m | 7 | 5 | 0.68 px | 0.17 px | 0.08 px |
| Toe tube, foot close-up | 19.3 mm | 0.5 m | 17 | 12 | 4.36 px | 1.10 px | 0.49 px |
| Wrist, hand insert | 30.1 mm | 0.35 m | **26** | 18 | 9.71 px | 2.45 px | 1.09 px |
| Trunk, full body | 190 mm | 3 m | 22 | 16 | 7.15 px | 1.81 px | 0.80 px |

**Decision rule.** The shipped uniform ladders (24 trunk, 20 arm/palm, 16 foot, 8 finger, 6 toe) are correct for a whole-body shot at ≥ 2 m and wrong for anything closer than ~0.6 m on a hand or foot. Two tiers are enough:

| Tier | Trigger | Columns | Extra content |
| --- | --- | --- | --- |
| Far | subject height > 40 % of frame, nearest surface > 1.5 m | as shipped | no knuckle/toe-nail bumps |
| Near | hand or foot fills > 15 % of frame | finger 16 → 20, toe 6 → 12, palm 20 → 28 | knuckle bumps ±1.5 mm, nail plate as a shallow pole inset, sole-plane flattening |

Rebuilding the mesh at a new column count changes **every** logical vertex ID, which invalidates skin weights, morph correspondence and region masks — see [14.8](topology-and-surface.md) §9 for the propagation contract. If you must switch tiers on a bound character, generate both tiers from the same (row, column) addressing so `logicalId` round-trips, and ship a morph correspondence table rather than two independent meshes.

---

## 11. Validation checklist and provenance ledger

### 11.1 Checks that must pass before a hand or foot leaves the shop

| Check | Command / function | Pass condition | Status in this build |
| --- | --- | --- | --- |
| Rim length formula | trace `cutWindow` per window | rim = 2(bands + cell columns) | VERIFIED (8 for fingers, 6 for toes, 20/16 for limbs) |
| No orphan ring vertices after a window | `validate` → V2.1/V2.3 | 0 non-manifold, 0 orphan | VERIFIED (0, 0) |
| Digit direction against the joint chain | executed probe | all hand vertices distal of the wrist plane | **FAIL** — 195/206 proximal (§9.1) |
| Toe footprint inside its own side | midline crossing count | 0 vertices past x = 0 | **FAIL** — 41/36 (§9.2) |
| Sole plane contact | plantar vertex statistics | mean abs(y) ≤ 2 mm and no vertex below the floor by > 1 mm | **FAIL** — mean 7.0 mm, min −5.7 mm (§7.1) |
| Contact markers to surface | `breakdown4.mjs` | ≤ 4 mm to nearest triangle | heel/ball **PASS**, toe/palm **FAIL** (§8) |
| Grasp feasibility | aperture vs [H3] 50 mm | a fist pose exists that keeps pulp–pulp ≤ 50 mm | **NOT TESTABLE** on the shipped build (no finger bones; direction defect) |
| Morton's variant | `toeLen` ordering | a seeded variant can make ray 2 longest | **MISSING** feature (6.2) |

### 11.2 Provenance summary

| Item | Tag | Basis |
| --- | --- | --- |
| Metacarpal and pedal lengths, pedal P:M:D ratio | VERIFIED | [H1], [H2] transcribed |
| ≤ 50 mm grasp aperture | VERIFIED | [H3] |
| Morton's toe 40 % pooled (28–66 %) | VERIFIED | [H4]; note the definition-dependent older range |
| 130.6° CMC neck rotation | VERIFIED as a model output | [H5] — caveat in §4; not a measured range |
| Wrist circumference 17.6/15.4 cm; 60.3 mm derived breadth | VERIFIED input / DERIVED output | [H6], `ellipseFromCircumference` |
| Every ring count, bbox, spacing, marker distance, self-intersection attribution in this file | VERIFIED (executed) | `node tests/acceptance.mjs`, `node tests/seams.mjs`, `node tests/breakdown2.mjs`, `node tests/breakdown3.mjs`, `node tests/breakdown4.mjs`, `node tests/breakdown5.mjs`, `node tests/breakdown6.mjs` (Node v24.15.0, `three@0.187.0`) |
| Palm/foot section constants, finger rows, taper, toe lengths | DEFAULT | design table in `src/body.mjs`; the code is the source of truth, the anatomy is not established |
| `handLength = 0.108·H`, `footLength = 0.152·H` | UNVERIFIED | legacy skill fractions, tagged `kind:'U'` in `src/spec.mjs` |
| Palm:hand ratio, fingertip arc, heel-to-ball ratio, toe-box cross-section, hallux valgus norms, Landsmeer originals, windlass arch-rise magnitude | **NOT-FOUND** | searched, no peer-reviewed value cleared; see [14 · sources](sources.md) |
| Finger segment ratio 2:3:5:8 | DEFAULT / convention | explicitly **not** a measurement (§2.3) |

### 11.3 What this file hands to the next guide

- To [18.4 weight-generation](../18-rigging-deformation/weight-generation.md): the region tags `handL/handR/footL/footR/digit*/toe*` and the fact that digits currently share the `hand*` tag, so a per-ray mask needs the thumb-name fix from §4 first.
- To [18.7 retargeting](../18-rigging-deformation/retargeting.md): contacts are in parent rest axes and mirror by X-negation; the measured residuals in §8 are the tolerance the retarget must preserve when limb ratios change (character B's `heel.L` 5.3 mm against A's 1.8 mm is the current proportion-sensitivity).
- To Guides 19–21 (not in this ZIP): sole plane at y = 7.0 mm mean, `heel/ball/toe/palm` anchor positions per character, and the toe-length array ordering, are the footfall interface; the toe/palm failures in §8 are the ones a contact solver must not be asked to hide.
