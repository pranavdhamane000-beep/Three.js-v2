[Package index](../index-human-14-18.md) / [Human construction](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Limbs: stations, tapers, joint landmarks and the skeleton interface

**Guide 14** · Topic 14.6 · Limbs

> **Read when** you are turning arm and leg lengths, girths and joint landmarks
> into a chain of lofted sections — the upper arm taper, the deltoid transition,
> the elbow pivot, forearm rotation, the wrist, the thigh, knee, calf, shin,
> ankle and malleoli — or when a limb looks like a traffic cone, its muscles
> appear on the wrong side, it sinks into the trunk, or a bend collapses its
> cross-section.

**Required inputs**

- Segment lengths and joint rest positions in metres, in the package rest frame
  (right-handed, `+Y` up, faces `+Z`, anatomical left is `-X`):
  acromial height, upper-arm length, forearm length, wrist height, trochanteric /
  knee-line / malleolus heights ([14.1](measurements.md)).
- Per-station girth (m), antero-posterior : medio-lateral ratio `apToMl`, Lamé
  exponent `n`, and an optional `[[centreDeg, widthDeg, mm], …]` landmark list
  ([14.4 §4](profiles-and-lofts.md)).
- The junction rim from [14.5](torso-and-junctions.md); its length
  (`2·(h+w)`) becomes the tube's column count unless you bridge.

**Expected outputs**

- `armData` / `legData`: `{spine:{L,R}, girths[], ap[], exps[], asym[]}` —
  measured in this file — plus 8 rings per limb, welded at the rim and at the
  wrist/ankle, with a documented silhouette error and a documented joint-loop
  census.
- A limb whose columns correspond to bone axes, so
  [18.4 weight generation](../18-rigging-deformation/weight-generation.md) and
  [18.6 correctives](../18-rigging-deformation/corrective-deformation.md) can
  address anatomy by column index instead of by search.

**Prerequisites**

[14.4 · profiles and lofts](profiles-and-lofts.md) (frames, `bumps`, bridging,
resolution criterion) · [14.5 · torso and junctions](torso-and-junctions.md)
(rims, collars) · [14.1 · measurements](measurements.md).

**Related topics**

[14.2 · anatomical forms](anatomical-forms.md) ·
[14.7 · hands and feet](hands-feet.md) ·
[14.8 · topology and surface](topology-and-surface.md) ·
[18.2 · joint mechanics](../18-rigging-deformation/joint-mechanics.md) ·
[18.5 · skinning methods](../18-rigging-deformation/skinning-methods.md) ·
[v1 interface](../legacy-interface-v1.md)

> **Correction warning.** The legacy Guide 06 example (`rig-listing.md`,
> `new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 4, 10)`, one capsule
> per segment) gives a limb **one radius**, a constant circular section, and a
> pivot at the segment end. Real limbs have elliptical, exponent-shaped, asymmetric
> sections whose widest point is *between* joints (the medial gastrocnemius head is
> ~50% of its own length below the knee line [L13]), and the elbow pivot is **not**
> at the palpated epicondyle (24.4 mm proximal to it [L12]). Capsules cannot
> express any of that. Use them only as a binding diagnostic; a hero limb built
> from them fails the Level 5 target.

Version inspected: `three@0.187.0` (`REVISION 187`) from `node_modules/three`
(npm); executed under Node `v24.15.0`. Every **executed CPU check** below came
from running the shipped `src/spec.mjs`, `src/body.mjs`, `src/loft.mjs`,
`src/topology.mjs` with `seed 1418`, `sex 'M'`, `height 1.75 m`,
`columns: 24`, `clearance: 'none'` unless stated.

## Contents

1. [Section stations and directional radii](#1-section-stations-and-directional-radii)
2. [Upper arm taper and the deltoid transition](#2-upper-arm-taper-and-the-deltoid-transition)
3. [Elbow landmarks: the pivot is not the epicondyle](#3-elbow-landmarks-the-pivot-is-not-the-epicondyle)
4. [Forearm rotation: spreading pronation over two joints](#4-forearm-rotation-spreading-pronation-over-two-joints)
5. [Wrist transition](#5-wrist-transition)
6. [Upper leg: the skin axis is outboard of the joint axis](#6-upper-leg-the-skin-axis-is-outboard-of-the-joint-axis)
7. [Knee, calf and shin](#7-knee-calf-and-shin)
8. [Ankle and malleoli](#8-ankle-and-malleoli)
9. [Shape coefficients, depth and twist: the reference table](#9-shape-coefficients-depth-and-twist-the-reference-table)
10. [Joint-support loops](#10-joint-support-loops)
11. [What the future skeleton needs from these columns](#11-what-the-future-skeleton-needs-from-these-columns)
12. [Measurement provenance: verified versus default girths](#12-measurement-provenance-verified-versus-default-girths)
13. [Validation](#13-validation)

---

## 1. Section stations and directional radii

**A — When.** Every limb. **B — Interface.** A limb is a tube lofted from its
junction rim down a polyline of stations; one ring per station. The shipped data
are two parallel arrays plus a spine per side, in `limbGirths()`:

```js
// src/body.mjs, excerpt (arm branch of limbGirths, lines 298-333)
    const sh = M.acromialHeight.value;
    const ua = M.upperArmLength.value, fa = M.forearmLength.value, hand = M.handLength.value;
    // Girths: wrist is VERIFIED ANSUR; arm and forearm girths are DEFAULT
    // (ANSUR II carries Arm Circumference but the value was not extracted in
    // this pass - see sources.md, gap G3).
    const g = [0.230, 0.286, 0.292, 0.262, 0.245, 0.272, 0.235, 0.176].map(v => v * (H / 1.75));
    out.girths = g;
    out.ap = [0.90, 0.95, 0.92, 0.90, 0.86, 0.82, 0.80, 0.85];
    out.exps = [2.1, 2.1, 2.0, 2.0, 2.0, 2.0, 2.1, 2.3];
    out.asym = [
      null,
      [[300, 70, 8]],                       // deltoid mass
      [[90, 70, 6], [270, 70, 6]],          // biceps / triceps
      [[90, 60, 4], [270, 60, 7]],          // triceps, approaching elbow
      [[270, 55, 6]],                       // olecranon
      [[90, 60, 6], [270, 60, 6]],          // forearm flexor mass
      [[60, 50, 3]],                        // brachioradialis / snuffbox
      null                                              // wrist
    ];
    for (const side of ['L', 'R']) {
      const sx = side === 'L' ? -1 : 1;
      const cx = sx * Math.abs(H * 0.131);             // shoulder centre, ~ bideltoid/2
      const pts = [
        [cx, sh + 0.048 * ua, 0],
        [cx, sh + 0.012 * H, 0],
        [cx, sh - 0.075 * ua / 0.297, 0.004 * H],
        [cx, sh - 0.55 * ua, 0.002 * H],
        [cx, sh - ua, 0],                              // elbow
        [cx, sh - ua - 0.30 * fa, 0.006 * H],
        [cx, sh - ua - 0.75 * fa, 0.004 * H],
        [cx, sh - ua - fa, 0]                           // wrist
      ];
      out.spine[side] = pts;
    }
```

```js
// src/body.mjs, excerpt (leg branch of limbGirths, lines 334-372)
    // Collar taper: the first two sections of a tube that leaves a lofted wall
    // must interpolate from the opening rather than start at full girth, or the
    // joint ring interpenetrates the parent surface it was welded to.
    const g = [0.430, 0.500, 0.560, 0.470, 0.360, 0.392, 0.300, 0.228].map(v => v * (H / 1.75));
    out.girths = g;
    out.ap = [0.70, 0.80, 0.85, 0.88, 0.86, 0.80, 0.85, 0.92];
    out.exps = [2.0, 2.0, 2.0, 2.0, 2.1, 2.0, 2.2, 2.4];
    out.asym = [
      [[90, 70, 8], [270, 70, 8]],          // gluteal / hamstring mass
      [[90, 80, 7], [270, 80, 9]],          // quad / hamstring
      [[90, 60, 5], [270, 60, 4]],          // vastus medialis
      [[90, 50, 4], [270, 50, 4], [0, 40, 6]], // knee: patella forward
      [[90, 70, 9], [270, 70, 7], [315, 40, 4]], // gastroc, medial head higher
      [[270, 60, 4], [90, 60, 4]],          // soleus / tibial anterior
      [[200, 45, 4], [340, 45, 4]]          // malleoli
    ];
    for (const side of ['L', 'R']) {
      const sx = side === 'L' ? -1 : 1;
      // Skin axes sit lateral to the joint axes: the thigh's surface axis is
      // ~45 mm outboard of the hip joint centre. Two 60 cm thigh ellipses on a
      // 116 mm joint span otherwise interpenetrate across the midline.
      const thighSkin = hipX + 0.045, kneeSkin = kneeX + 0.030, ankSkin = ankleX + 0.012;
      out.spine[side] = [
        [sx * (thighSkin * 0.80), hipY + 0.055 * H, spec.joints['thigh.L'].restWorld[2]],
        [sx * thighSkin, hipY, spec.joints['thigh.L'].restWorld[2]],
        [sx * (thighSkin * 0.97), hipY - 0.30 * (hipY - kneeY), 0.004 * H],
        [sx * (thighSkin * 0.92), hipY - 0.70 * (hipY - kneeY), 0.006 * H],
        [sx * kneeSkin, kneeY, 0.004 * H],
        [sx * (kneeSkin * 0.97), kneeY - 0.28 * (kneeY - ankY), 0.004 * H],
        [sx * (ankSkin * 1.02), kneeY - 0.70 * (kneeY - ankY), -0.004 * H],
        [sx * ankSkin, ankY, 0]
      ];
    }
```

**Station semantics — read this before editing.** The arm has 8 entries but
`buildLimb` skips index 0 (`if (i === 0) continue;`): the tube starts at the rim
and the *first new ring* is station 1. So the arm girth array is indexed
`0 = collar target (unused), 1 = deltoid, 2 = distal deltoid, 3 = biceps belly,
4 = elbow, 5 = proximal forearm, 6 = distal forearm, 7 = wrist`. The leg's array
uses the same layout with `0 = groin collar target, 1 = hip level, 2 = mid-thigh,
3 = distal thigh, 4 = knee, 5 = proximal calf, 6 = mid-shin, 7 = ankle`.

**Executed station geometry** (`H = 1.75`, metres; `a` medio-lateral semi-axis,
`b` antero-posterior semi-axis, both from `ellipseFromCircumference`). Left side,
arm:

| st | region | `y` | girth | `apToMl` | `n` | `a` | `b` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | collar | 1.449163 | 0.230 | 0.90 | 2.1 | 0.038506 | 0.034655 |
| 1 | deltoid | 1.455900 | 0.286 | 0.95 | 2.1 | 0.046678 | 0.044344 |
| 2 | distal deltoid | 1.359862 | 0.292 | 0.92 | 2.0 | 0.048389 | 0.044518 |
| 3 | biceps | 1.271468 | 0.262 | 0.90 | 2.0 | 0.043863 | 0.039477 |
| 4 | elbow | 1.137750 | 0.245 | 0.86 | 2.0 | 0.041869 | 0.036007 |
| 5 | prox. forearm | 1.061531 | 0.272 | 0.82 | 2.0 | 0.047455 | 0.038913 |
| 6 | distal forearm | 0.947203 | 0.235 | 0.80 | 2.1 | 0.041429 | 0.033143 |
| 7 | wrist | 0.883687 | 0.176 | 0.85 | 2.3 | 0.030233 | 0.025698 |

Left side, leg:

| st | region | `y` | girth | `apToMl` | `n` | `a` | `b` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | groin collar | 0.993982 | 0.430 | 0.70 | 2.0 | 0.079890 | 0.055923 |
| 1 | hip | 0.897732 | 0.500 | 0.80 | 2.0 | 0.088147 | 0.070518 |
| 2 | mid-thigh | 0.776268 | 0.560 | 0.85 | 2.0 | 0.096195 | 0.081766 |
| 3 | distal thigh | 0.614316 | 0.470 | 0.88 | 2.0 | 0.079496 | 0.069957 |
| 4 | knee | 0.492852 | 0.360 | 0.86 | 2.1 | 0.061521 | 0.052908 |
| 5 | proximal calf | 0.375235 | 0.392 | 0.80 | 2.0 | 0.069107 | 0.055286 |
| 6 | mid-shin | 0.198810 | 0.300 | 0.85 | 2.2 | 0.051533 | 0.043803 |
| 7 | ankle | 0.072792 | 0.228 | 0.92 | 2.4 | 0.037783 | 0.034760 |

**Directional radii and depth.** `a` is the *medio-lateral* half-extent and `b`
the *antero-posterior* half-extent, both in metres; the pair is the "directional
radius" representation this package uses, because a single radius cannot make a
forearm that is wide side-to-side and thin front-to-back. `apToMl = b/a` is the
**depth ratio** (dimensionless) and, with the girth, is a complete ellipse
specification. Trend to notice and copy: `apToMl` *decreases* down the forearm
(0.90 → 0.80) as the section flattens toward the wrist, and *increases* at the
ankle (0.92) where the malleoli make the section nearly round front-to-back.
**Segment length versus surface dimension** ([14.1](measurements.md)): the elbow
station is placed at `sh − ua` where `ua` is the acromion→lateral-epicondyle span,
so the *bone* length sets the station and the *surface* length is whatever the
`bumps()` budget adds at each end.

**Measurement definitions.** Segment endpoints follow the standard landmark
convention — trochanter centre → knee centre, knee centre → lateral malleolus
[L11] — not joint-line to joint-line. Use those definitions verbatim when fitting
a new body, or the stations drift relative to the skeleton.

---

## 2. Upper arm taper and the deltoid transition

**Executed taper arithmetic** (`Δ` over each pair of neighbouring stations;
half-angle = `atan(|Δ semiMajor| / Δ y)`):

| segment | Δ`y` (m) | Δ`a` (m) | taper half-angle | girth ratio |
| --- | --- | --- | --- | --- |
| collar → deltoid | 0.006737 | +0.008172 | **50.5°** | 1.2435 |
| deltoid → distal deltoid | 0.096038 | +0.001711 | 1.02° | 1.0210 |
| distal deltoid → biceps | 0.088395 | −0.004526 | 2.93° | 0.8973 |
| biceps → elbow | 0.133717 | −0.001994 | 0.85° | 0.9351 |
| elbow → prox. forearm | 0.076219 | +0.005587 | 4.19° | 1.1102 |
| prox. → distal forearm | 0.114328 | −0.006026 | 3.02° | 0.8640 |
| distal forearm → wrist | 0.063516 | −0.011196 | **10.0°** | 0.7489 |

Read the first row as the *deltoid transition itself*: the arm's first new ring
(station 1, girth 0.286) sits only 6.7 mm above the collar target and 22 mm
outboard of the trunk's bideltoid half-breadth — executed: arm station-1 outer
surface at `|x| = 0.275928` versus trunk shoulder row `|x| = 0.253775`, so the
deltoid protrudes **22.2 mm** past the shoulder shelf. The taper is therefore not
a cone at all: the upper arm *widens* by 24% from the collar to the widest deltoid
station (0.230 → 0.286 → 0.292 girth), then tapers ~6% to the elbow.

**Why the taper must be piecewise, not one cone.** A single conical section from
shoulder to elbow produces "traffic-cone arm". The measured fix is three things:
(1) a station at the widest deltoid (~10–15% below the acromion), (2) a station at
the biceps belly, (3) a station *at* the elbow with a smaller `apToMl` (0.86) so
the hinge reads narrow from the side. Executed ring shapes for the left arm
(anterior/posterior extents about each ring's own centroid, in metres):

```
 st1 y=1.455854 ant 0.044867 post 0.047053 A/P 0.954 halfbreadth 0.047079
 st2 y=1.359862 ant 0.050478 post 0.050478 A/P 1.000 halfbreadth 0.048389
 st3 y=1.271474 ant 0.043709 post 0.046213 A/P 0.946 halfbreadth 0.043863
 st4 y=1.137689 ant 0.036116 post 0.041169 A/P 0.877 halfbreadth 0.041869
```

The posterior dimension exceeds the anterior at stations 1, 3 and 4 — that is the
`bumps()` triceps/olecranon mass doing its job (the arm is *not* symmetric
front-to-back even though the base ellipse is).

**Degeneracy — the collar band.** The rim-to-station-1 band is measured at
mean `32.6 mm`, max `71.5 mm` of straight surface ([14.5 §6.4](torso-and-junctions.md)).
Longer than about 40 mm and the deltoid reads as a flare, not a transition. Add an
intermediate ring, or move station 1 onto the rim plane.

---

## 3. Elbow landmarks: the pivot is not the epicondyle

**The measurement.** MRI study of 130 knees: the distance from the epicondyle to
the knee joint line is **24.4 ± 2.8 mm laterally** and **18.6 ± 2.5 mm medially**
[L12]. (The same offset class exists at the elbow; the shipped code uses the elbow
spine station as the pivot and the epicondyle as a *surface* landmark.)

**Executed consequence in the shipped spec.**

```
 lateral epicondyle -> joint line 24.4 mm = 0.0244 m = 8.211 % of upper-arm length (0.2972 m)
 medial   epicondyle -> joint line 18.6 mm = 0.0186 m = 6.259 % of upper-arm length
 spec.landmarks['lateralEpicondyle.L'] = [-0.248699, 1.13775, 0]
 forearm spine elbow station           = [-0.229250, 1.13775, 0]
 -> the loft elbow axis is 19.449 mm medial of the palpated epicondyle
```

So: place the pivot at the **joint line**, which is 24.4 mm *proximal* to where
you can feel the lateral epicondyle, and remember the joint line is oblique
(24.4 lateral versus 18.6 medial, a 5.8 mm difference that tilts the axis ~2° over
a 60 mm epicondyle span). A hinge placed at the epicondyle bends the forearm about
a point that is **8.2% of the upper-arm length** inside the triceps mass: the skin
over the olecranon then slides *backwards* relative to the bone and the weights
pull the elbow crease into the joint.

**What the geometry must therefore carry.**

- An olecranon bump on the posterior side, one station *proximal* to the pivot:
  shipped `asym[4] = [[270, 55, 6]]` = 6 mm posterior, 55° wide.
- A slightly smaller `apToMl` at the elbow (0.86) so the hinge is narrow in
  profile, and a bigger girth ratio distal to it (0.245 → 0.272, +11%) for the
  flexor mass that begins below the joint.
- Skin slack on the flexor side: measured elbow **skin displacement** across
  flexion is 18.95 ± 5.91 mm at quarter flexion rising to 78.76 ± 12.24 mm at full
  flexion [L14]. That is not a weight problem you can solve by smoothing — the
  surface must be able to travel 19–79 mm, which is why §10 asks for loops on both
  sides of the axis, and why the correctives pass of
  [18.6](../18-rigging-deformation/corrective-deformation.md) has to add folds
  procedurally.
- A subcutaneous budget to keep bumps honest: skinfold thickness gives
  triceps 12.6 mm, biceps 5.4 mm, subscapular 15.0 mm, suprailiac 12.2 mm of
  adipose half-thickness (Davidson 2011, carried in `spec.mjs` as
  `skinThicknessBudget`) [L15]. Executed: the shipped A3b corrective peaks at
  **8.21 mm**, inside the 12.6 mm triceps budget — a bump of 20 mm at the triceps
  would be bone-deep fat plus muscle and should be re-derived instead.

**Validation.** Re-measure after any change: the pivot's distance to the nearest
ring, the A/P ratio at that ring, and (in a bend sweep) the ring area ratio. The
accepted A3 numbers for the shipped binding are
`elbow bend 140 → elbow ring area LBS 51.2% / DQS 114.8%`; a good junction
topology plus correct weights should bring LBS toward 90–110% without a corrective.

---

## 4. Forearm rotation: spreading pronation over two joints

**A — When.** The forearm pronates/supinates 70–85° in a normal adult
(`spec.mjs` carries `forearm.L: twist d(85)` from the measured pronation 78 /
supination 85 range), but anatomically that rotation is **distributed**: the radius
crosses the ulna from the proximal radioulnar joint to the distal one, so the
surface twist is spread along the whole segment. **B — Interface.** In a loft,
rotation is authored per station as a roll of the section frame (see the twist
table in [14.4 §2](profiles-and-lofts.md)); in a rig it is authored as a swing–twist
split of the joint quaternion ([18.2](../18-rigging-deformation/joint-mechanics.md)).

**Why the surface geometry must pre-share it.** Executed arithmetic on the shipped
sections (`a` = medio-lateral semi-axis, arc travel = `r·θ`):

```
 mid-forearm semiMajor r = 0.047455 m
 90 deg at ONE joint      -> surface travel r*theta = 0.074543 m (74.5 mm)
 split 45 deg elbow + 45 deg wrist:
   at the elbow section (r = 0.041869) -> 0.032884 m
   at the wrist section (r = 0.030233) -> 0.023745 m
   sum of the two halves               -> 0.056628 m
 twist limit 85 deg (spec) at r = 0.047455 -> 0.070402 m
```

If the twist is applied at one joint and the columns are welded as they are now,
the 74.5 mm of travel happens in a single panel: the executed A3 sweep measures the
result as `elbow 140 + forearm twist 90: elbow ring area LBS 47.5% / DQS 105.6%`,
`max|LBS-DQS| 0.09057 m`, `worst edge stretch 110.7%`. Distributing the roll across
the elbow *and* wrist rings — by giving the loft a per-station roll ramp and letting
weights straddle both joints — is the geometric half of the fix; the skinning-method
half is [18.5](../18-rigging-deformation/skinning-methods.md).

**Authoring the ramp.** `buildLimb` places every limb ring with `frameDown`, whose
roll reference is world `+Z`, so **at rest all limb columns are anatomically
labelled** (column `j` ↔ `θ = 2πj/N`) and no accidental roll is baked in. Add roll
deliberately: `θ_roll(i) = φ·(i − i₀)/(N_st − i₀)` per station `i`, then place the
profile rotated by `θ_roll(i)`. Because the columns are index-locked, a linear
ramp stays a linear ramp under deformation, which is exactly what a twist chain
needs at retarget time ([18.7](../18-rigging-deformation/retargeting.md)).

**Failure signs.** A "watch strap" — a ring of compressed skin at the wrist with a
clean forearm above it — is a twist concentrated at one joint. A spiral shading
line running down the flexor mass is a roll ramp with the wrong sign.

---

## 5. Wrist transition

**Executed geometry.** The forearm's last station is the wrist (girth `0.176 m`,
`apToMl 0.85`, `n = 2.3`) at `y = 0.883687`; the hand chain then begins from that
rim (`buildHand` bridges the wrist ring to its own first section).

```
 wrist ring      centre (-0.22925, 0.883687, 0)  half-span x 0.030233  z 0.025543
 first hand ring centre (-0.248699, 0.884981, 0) half-span x 0.062950  z 0.034993
 handL bounding box: breadth 0.202038 m, depth 0.115513 m
```

Three things to take from that. (1) The wrist is the **narrowest** ring of the arm
(`a = 0.030233`, girth ratio `0.176/0.235 = 0.749` from the station above) and the
highest exponent of the arm (`n = 2.3`), which is correct: the styloids make the
wrist bony and nearly rectangular, not round. (2) The *first hand ring is more than
twice the width of the wrist* (`0.06295` versus `0.030233`), so the bridge band is
a flare rather than a transition — the whole palm chain inherits it, and the
measured hand bounding breadth of **202 mm** is roughly double an adult palm
breadth. (3) The `handL`/`palm.L` marker mismatch of 21–23 mm in the accepted A4
transfer table is consistent with that flare. Full hand construction, including the
`<= 0.05 m` grasp aperture constraint from the 33-type grasp taxonomy [L16], and
the metacarpal-length ordering (index longest) [L17], belongs to
[14.7 · hands and feet](hands-feet.md); what belongs *here* is the rule:

> A wrist transition needs at least two rings of decreasing `a` and increasing
> `apToMl` between the last forearm station and the first palm station, and the
> palm's breadth must be authored from a **breadth** measurement, never from a
> fraction of hand length. The shipped code got burned by exactly that at the foot
> (`buildFoot`: *"using foot-length fractions here (0.44 * 0.266 = 0.117) produced
> 23 cm wide feet whose forefoot crossed the midline"*), and the same class of
> error is still live in the hand.

---

## 6. Upper leg: the skin axis is outboard of the joint axis

The comment in `limbGirths` states the requirement; the arithmetic proves it.

**Inputs (executed).** `hipX = 0.058` (DEFAULT, derived medial offset of the hip
joint centre), `kneeX = 0.040396`, `ankleX = 0.046396`; skin axes
`thighSkin = hipX + 0.045 = 0.103`, `kneeSkin = 0.070396`, `ankSkin = 0.058396`.
Widest thigh section `girth 0.560`, `apToMl 0.85` → `a = 0.096195 m`.

**The consequence of dropping the 45 mm offset** (DERIVED, evaluated by execution):

```
 widest thigh station, medial surface x:
   skin axis WITH  the 45 mm offset: -0.006805 m  (6.8 mm left of the midline)
   skin axis WITHOUT        it:      +0.038195 m  (38.2 mm ACROSS the midline)
 -> the two thigh ellipses would overlap by 2 * 38.195 = 76.4 mm
 hip station (girth 0.500, a = 0.088147): -0.014853 m with, +0.030147 m without
```

**Measured on the shipped mesh** (`region 'legL'`/`'legR'`, no clearance pass):

| band | legL most medial `x` | legR most medial `x` | clearance |
| --- | --- | --- | --- |
| upper thigh (0.85–0.95 m) | −0.014881 | +0.014881 | **0.029763 m** |
| mid thigh (0.60–0.70 m) | −0.016816 | +0.010933 | 0.027749 m |
| knee (0.45–0.52 m) | −0.008885 | +0.008885 | 0.017769 m |
| all leg vertices | **+0.000739** | −0.000739 | **−0.001478 m** |

So the offset does what it claims — the thighs keep a 17–30 mm gap through the
standing pose — and the *self-intersection consequence* is still measurable at the
groin, where the most medial left-thigh vertex crosses the midline by 0.74 mm
(the whole-body `V2.5` check reports 1907 intersecting non-adjacent face pairs
without the clearance pass). A standing figure with thighs touching is anatomical;
one where the *meshes* interpenetrate is a failure, because it (a) shows through in
a silhouette when the legs adduct, (b) makes heat/geodesic weight binding leak from
one leg to the other ([18.4](../18-rigging-deformation/weight-generation.md)), and
(c) is invisible in the numeric `χ` check, which stays at 2.

**Rule for a new body:** derive the skin axis from the *greater trochanter*
position, not the joint centre; keep `thighSkin − hipCentre ≥ 0.045 m` scaled by
`H/1.75`, and re-run the midline test. Note the shipped `thighSkin * 0.80` and
`thighSkin * 0.97` factors on stations 0 and 2: the collar tucks inboard so the
groin rim can sit on the wall, and the mid-thigh follows the sartorius line.

---

## 7. Knee, calf and shin

**Knee.** Station 4 sits exactly on the measured knee line (`y = 0.492852` versus
`kneeJointLineHeight = 0.492852`), with `girth 0.360`, `apToMl 0.86`, `n = 2.1`
and the intended patella emphasis. Executed ring shape at the knee:
`anterior 0.061883, posterior 0.059933, A/P 1.033, half-breadth 0.061701` — a
forward-biased section, which is what a patella needs.

**Calf — the measured anatomy to encode.** One cadaver study (22 limbs, 11
cadavers) [L13]:

| measure | medial head | lateral head |
| --- | --- | --- |
| length | 23.0 ± 3.4 cm | 20.5 ± 2.9 cm |
| maximum width | 5.5 ± 1.6 cm | 4.2 ± 1.1 cm |
| widest point | ≈50% of head length below the joint line | same convention |
| proximal extent above the joint line | 5.4 ± 1.2 cm | 3.5 ± 1.0 cm |

Translated into loft requirements: the medial head starts **19 mm higher** and ends
**25 mm lower**, is **13 mm wider**, and the calf's widest point is ~11–12 cm below
the knee line — which lands between the shipped stations 5 (`0.375235`) and 6
(`0.198810`), whose spacing is **176 mm**. With 16 columns and one ring per 118–176
mm, the L13 asymmetry is *below the resolution of the current station set*: the
shank needs stations every 40–60 mm between the knee line and the malleolus, and
medial/lateral bumps (`asym` at 180° and 0°) rather than anterior/posterior ones.

**Executed finding: the leg's `asym` array is applied one station early.** The
comments describe `asym[3]` as the knee and `asym[6]` as the malleoli, but
`buildLimb` indexes `o.asym[i]` against spine station `i`, and the leg supplies 7
entries for 8 stations. Measured:

```
 station 3 y=0.614316 (distal thigh)  bumps [[90,50,4],[270,50,4],[0,40,6]]
   -> max 6 mm at column 0 (0 deg = LATERAL)   intended: patella at the KNEE
 station 4 y=0.492852 (KNEE line)     bumps [[90,70,9],[270,70,7],[315,40,4]]
   -> max 9 mm at column 4 (90 deg = ANTERIOR) intended: gastrocnemius on the calf
 station 5 y=0.375235 (proximal calf) bumps [[270,60,4],[90,60,4]]  max 4 mm anterior
 station 6 y=0.198810 (mid-shin)      bumps [[200,45,4],[340,45,4]] max 3.88 mm at 202.5 deg
   intended: MALLEOLI at the ankle
 station 7 y=0.072792 (ankle)         asym: none
```

Two independent errors are visible in that output, and both are the kind you can
only find by printing where the mass actually landed:

1. **Off-by-one.** The malleolar bumps land 126 mm above the ankle and the ankle
   station gets nothing; the patella emphasis lands on the distal thigh. The
   `asym` array must be padded to `spine.length` (the arm's array already is, with
   explicit `null` at 0 and 7).
2. **Wrong axis for a medial/lateral feature.** 90°/270° are anterior/posterior;
   the medial/lateral distinction that L13 measures is 180°/0°. The calf
   asymmetry as authored cannot produce a higher medial head even if the station
   index were right.

**Shin.** Station 6 (`girth 0.300`, `apToMl 0.85`, `n = 2.2`) is where the tibial
crest belongs — a *subcutaneous anterior ridge*, best expressed as
`asym = [[90, 40, 4]]` (4 mm forward, 40° wide) with the `n = 2.2` exponent
flattening the sides. The soleus/tibialis anterior mass goes at 270°/90°. Because
the crest is roughly 15–20 mm wide and the column step at 16 columns is 22.5°
(`= 360/16` = 0.3927 rad, i.e. **20.3 mm** of arc on the mid-shin radius
`a = 0.051533 m`, 23.6 mm at a 60 mm radius), a 16-column ring cannot place a
15 mm ridge between two columns: the requested amplitude lands discretised, exactly
as §3 of [14.4](profiles-and-lofts.md) showed for the chest (a requested 9 mm peak
measured 8.4 mm). Use 20–24 columns on the shank if the crest must read in a
close-up.

---

## 8. Ankle and malleoli

Ankle station: `girth 0.228`, `apToMl 0.92`, `n = 2.4` — nearly round, quite
square — at `y = 0.072792` (the ANSUR lateral-malleolus height ratio
`7.3/175.5 = 0.0416`), the highest exponent of the leg. That combination is
deliberate: the malleoli make the ankle wide side-to-side *and* flat front-to-back,
so a high `n` buys the flat medial face that a round section cannot.

Landmark reality to respect: the palpation uncertainty of the lateral malleolus is
**15.8 mm SD** (ultrasound retest 3.7 mm), of the lateral humeral epicondyle
**12.6 mm**, of the medial meniscus **7.8 mm** (`spec.mjs`, `landmarkUncertainty`,
Cho & Reckelhoff 2019, n = 16). **Rule: never place a bone pivot at a palpated
malleolus within that tolerance**; place the ankle pivot at the *joint axis*, which
is proximal and superior, and place the malleolus bumps relative to it. The shipped
`ankSkin = ankleX + 0.012` lateral shift and the `+0.004·H`-scale `z` offsets are
within a landmark error bar — treat them as DEFAULT, not measurement.

The foot construction (heel pole, sole plane `y = 0`, arch, ball, toes) is
[14.7](hands-feet.md); the ankle-to-foot transition inherits this file's rules,
and the executed foot bounding box (`y ∈ [−0.005677, 0.1565]`, i.e. the heel pole
dips 5.7 mm **below** the sole plane) is the first thing that study should fix,
because a sub-zero sole breaks the heel/ball/toe contact markers that
[18.8](../18-rigging-deformation/rig-study.md) grounds.

---

## 9. Shape coefficients, depth and twist: the reference table

Consolidating what a limb needs per station, with the shipped values as the
starting point. `a`, `b` metres; `n` dimensionless; `bump` = peak executed
amplitude in mm.

| limb / station | girth | `apToMl` (depth ratio) | `n` | purpose of the value |
| --- | --- | --- | --- | --- |
| arm 1 deltoid | 0.286 | 0.95 | 2.1 | nearly round section + 8 mm posterolateral mass at 300° |
| arm 2 | 0.292 | 0.92 | 2.0 | widest arm station; biceps 90°/triceps 270° at 6 mm |
| arm 4 elbow | 0.245 | 0.86 | 2.0 | flat in profile; olecranon 6 mm posterior |
| arm 5 forearm | 0.272 | 0.82 | 2.0 | flexor mass; `apToMl` starts falling |
| arm 7 wrist | 0.176 | 0.85 | **2.3** | bony, rectangular; no bumps |
| leg 1 hip | 0.500 | 0.80 | 2.0 | gluteal 8 mm posterior |
| leg 2 thigh | 0.560 | 0.85 | 2.0 | widest leg station; quad 7 mm anterior |
| leg 4 knee | 0.360 | 0.86 | 2.1 | patella should be here (see §7 off-by-one) |
| leg 5 calf | 0.392 | 0.80 | 2.0 | widest shank station; gastroc mass |
| leg 6 shin | 0.300 | 0.85 | 2.2 | tibial crest |
| leg 7 ankle | 0.228 | 0.92 | **2.4** | malleoli; nearly round, flat-faced |

Rules of thumb the table encodes (**DEFAULT**, engineering defaults rather than
measurements): joints get the highest `n` (bony, flat-faced); muscle bellies get
`n ≈ 2.0` with bumps; `apToMl` falls from a joint toward the muscle belly and
rises again at the next bony landmark. Depth ratio and exponent interact — raising
`n` makes a section *look* deeper at 45°, so change one at a time and re-read the
executed `A/P` column, not the input.

**Twist** at rest is zero for every shipped limb ring (`frameDown` references world
`+Z`), which is what makes column indices anatomically meaningful. Any non-zero
rest roll must be recorded in the spec, or retargeting will lose it
([18.7](../18-rigging-deformation/retargeting.md)).

---

## 10. Joint-support loops

**A — When.** Any hinge or condylar joint that will bend past ~60°.
**B — Interface.** Extra rings at a fixed offset from the joint line, plus a
region tag and a station number so weights and correctives can find them.

Executed census on the shipped body — rings whose first vertex lies within
40 mm / 80 mm of the joint line:

| joint | `y` of joint line | loops ≤ 40 mm | loops ≤ 80 mm |
| --- | --- | --- | --- |
| elbow | 1.137750 | 1 | 2 |
| wrist | 0.883687 | 1 | 2 |
| knee | 0.492852 | 1 | 1 |
| ankle | 0.072792 | 1 | 1 |
| neck base | 1.487400 | 2 | 2 |

Panel geometry explains the cost: mean longitudinal step is `0.103 m` on the arm
and `0.142 m` on the thigh against mean circumferential steps of `0.019 m` and
`0.031 m` — panel aspect ratios of **5.41** and **4.53** (worst individual panels
10.95 and 8.26). A bend of 140° at the elbow must be absorbed by two panels of
76–134 mm each, so the ring goes oval and the volume goes:
`elbow bend 140 → elbow ring area LBS 51.2%`, `worst edge stretch 111.6%`,
`LBS volume −0.63%`.

**Recipe (DERIVED from the criterion above, to be measured before adoption).**
Place support rings at the joint line and at ±one section-radius on either side:
for the elbow `r ≈ 0.042 m` → rings at 1.138, 1.096, 1.180 (three loops in
84 mm instead of one in 199 mm); for the knee `r ≈ 0.062 m` → rings at 0.493,
0.431, 0.555. This raises the arm from 8 to 10 rings and the leg likewise, costs
about `+2 × 20 × 2 = 80` triangles per limb (a 1570-vertex body grows ~5%), and
should be validated by re-running the A3 sweep and reading `elbow ring area` for
LBS — the target is that LBS stays within a few percent of DQS's 114.8% rather
than halving. **This is a proposal, not a measured result: the ±r recipe was not
built and swept in this pass (NOT-FOUND).**

**What a support loop must not do.** It must not change the column count without a
bridge (that is [14.4 §10](profiles-and-lofts.md)), and it must not sit exactly on
a rim (the rim already carries the parent/child weight split; a duplicate loop
there gives two coincident deformation seams and a visible fold).

---

## 11. What the future skeleton needs from these columns

The limb loft has a few remaining degrees of freedom — roll reference, column
count, station offsets, `apToMl`, `n`, `bumps` — and each one is consumed by Guide
18. Fix them this way:

1. **`+y` of the loft frame = toward the next station; bone `+Y` = toward the
   primary child.** Executed agreement between `frameDown(spine[i], spine[i+1])`
   and `frameFromY(child − joint)` from `spec.mjs`:

   ```
    thigh.L    bone x -0.999677,-0.025431,0   loft x -0.999677,-0.025431,0   angle(x) 0 deg  angle(y) 0 deg
    shin.L     bone x -0.999839,-0.017953,0   loft x -0.999839,-0.017953,0   angle(x) 0 deg  angle(y) 0 deg
    upperArm.L bone x -1,0,0                  loft x -1,0,0                  angle(x) 0 deg  angle(y) 0 deg
   ```

   Zero degrees, exactly, on all three axes checked. **This is the property that
   makes weights and correctives addressable by column instead of by search**: a
   corrective that says "push the anterior columns of the elbow" (`θ ≈ 90°`) works
   only because loft and bone frames coincide at rest.
2. **Watch the sign change between trunk and limbs.** The trunk's `flatFrame` has
   `+u = +X`; a downward limb frame has `+u = −X`. Executed consequence: the
   most-lateral column is index 0 on the left arm and index 10 on the right arm,
   so an asymmetric `bumps()` list is **mirrored between the sides**. Either
   author per side (`side === 'L' ? deg : (360 - deg) % 360`) or build the limb
   frame from a side-relative `x`. Left unchecked this is how a "medial head"
   becomes a lateral one on one leg.
3. **Columns must not wander at a junction.** The tube inherits its column count
   from the rim (20/16/8/6), so the *window geometry* decides the limb's column
   layout. Keep the window centred on the same anatomical column across the body
   (arm at columns 7–16 left, −5…4 right) so that a bone's local `+Z` (anterior)
   maps to the same column band on both sides and both limbs
   ([18.1](../18-rigging-deformation/skeleton-and-spaces.md), mirrored axes).
4. **Region tags and ring records are part of the interface.** Every vertex carries
   a region (`'armL'`, `'legR'`, `'handL'`, …) and every ring is recorded with
   `{part, index, station}` — 111 ring records in the shipped body. Weight
   generation uses the region as its first mask and the ring's `station` as its
   falloff coordinate ([18.4](../18-rigging-deformation/weight-generation.md));
   renaming a region or reordering rings silently changes weights, not geometry.
5. **Contact markers need surface truth.** The A4 transfer study checks
   heel/ball/toe/palm against the nearest vertex; executed distances were
   heel 1.8 mm, ball 11.2 mm, toe 31.9 mm, palm 23.1 mm (character A). Anything
   over ~10 mm means the geometry, not the marker, is wrong — a toe marker 32 mm
   from the skin is a foot that is too short in the wrong place, and the fix is a
   station, not a re-anchor.

---

## 12. Measurement provenance: verified versus default girths

Executed comparison of the literals in `limbGirths()` against the ANSUR-anchored
values in `spec.measurements`, scaled to `H = 1.75 m` [L5]:

| girth | shipped literal (m) | ANSUR-scaled (m) | Δ | status |
| --- | --- | --- | --- | --- |
| wrist (`armData[7]`) | 0.176000 | 0.175499 | **+0.29%** | **VERIFIED** — matches the ANSUR male median 17.6 cm |
| calf (`legData[5]`) | 0.392000 | 0.390883 | **+0.29%** | **VERIFIED** — ANSUR 39.2 cm |
| ankle (`legData[7]`) | 0.228000 | 0.227350 | **+0.29%** | **VERIFIED** — ANSUR 22.8 cm |
| thigh, widest shipped station (`legData[2]`) | 0.560000 | 0.622222 | **−10.0%** | station value is DEFAULT; the *measurement* `thighCircumference` is ANSUR-verified in `spec.mjs` but the loft does not use it |
| upper arm, all stations (`armData[1..6]`) | 0.230–0.292 | — | — | **DEFAULT** — `body.mjs` says so in the line comment: *"wrist is VERIFIED ANSUR; arm and forearm girths are DEFAULT"* |
| forearm, all stations | 0.235–0.272 | — | — | **DEFAULT**, same comment |

The uniform `+0.29%` on the three verified rows is the rounding of the ANSUR ratio
back through `× (H/1.75)` — evidence that those three literals were typed from the
survey medians and not invented.

**The thigh discrepancy is worth reading carefully rather than "fixing".** ANSUR
*Thigh Circumference* is taken at the widest/shortest part of the thigh, close to
the perineum; the shipped `0.560` sits at 30% down the thigh from the hip. Applying
`0.6222` there would make an elephant leg. Two honest options: (a) put the ANSUR
thigh value on station 0/1 (near the groin) and taper hard, or (b) keep `0.560` and
label the whole thigh profile DEFAULT. The shipped code does neither consistently:
station 0 (0.430) and 1 (0.500) are also below the survey value while station 2
(0.560) is the maximum. **What would settle it:** ANSUR II thigh circumference plus
a thigh-circumference-vs-height-along-segment profile from a cadaveric or CT study;
neither was extracted in this pass.

**What would settle the arm and forearm rows (gap G3):** read the sex-specific
medians for the arm-circumference variables of ANSUR II [L5] at their defined
heights above/below the acromiale, then re-fit `a`/`b` per station through
`ellipseFromCircumference` exactly as the wrist/calf/ankle rows were. The
mechanism already exists and round-trips to 2.22e-16 m; only the numbers are
missing. Until then, treat arm and forearm thickness as **artistic parameters**
and expect them to disagree with any real subject by more than the ±0.29% the
verified rows show.

---

## 13. Validation

Commands actually executed in the verification workspace:

```bash
node tests/seams.mjs
node tests/window_stitch.mjs
node tests/acceptance.mjs
node tests/dqs.mjs
```

Checks owned by this topic, with measured values:

| check | measured | verdict |
| --- | --- | --- |
| limb rings welded at the rim, no orphan vertices | 0 orphans; `χ = 2`, `bnd = 0`, `over2 = 0` on `V1570 E4704 F3136` | PASS |
| rim → column count | arm 20, leg 16, hand ring 20, foot ring 16, finger 8, toe 6 | PASS |
| bone frame vs loft frame at rest | 0.0000° on `thigh.L`, `shin.L`, `upperArm.L` | PASS |
| thigh midline clearance, upper thigh | +0.029763 m | PASS |
| thigh midline clearance, most medial vertex overall | **−0.001478 m** (0.74 mm crossing) | **FAIL** |
| silhouette error at `d = 0.8 m` | arm 0.60–0.92 px, thigh 2.96 px, knee 1.89 px, calf 2.13 px, ankle 1.16 px, finger 2.35 px, toe 4.13 px | PARTIAL — thigh/calf/toe need more columns or an explicit close-up budget decision |
| joint support loops | 1 loop within 40 mm at elbow, wrist, knee, ankle | **DIAGNOSTIC — too few** |
| panel aspect | arm 5.41 (worst 10.95), thigh 4.53 (worst 8.26) | **DIAGNOSTIC** |
| elbow ring area at 140° bend | LBS 51.2% versus DQS 114.8% | **FAIL (diagnosis, not limb-topology-only)** |
| squat volume / stretch | LBS −36.11%, worst edge stretch 1054.9% | **FAIL** |
| leg `asym` station alignment | malleoli bumps at `y = 0.198810` (ankle is 0.072792); ankle station has none | **FAIL — off-by-one, §7** |
| side mirroring of `bumps()` | lateral column index 0 (L) vs 10 (R) for the same array | **FAIL — author per side or fix the frame** |
| calf L13 features resolvable? | shank ring spacing 117.6 / 176.4 / 126.0 mm vs a 19 mm proximal-extent difference | **NOT RESOLVABLE at current stations** |
| palm breadth from the wrist transition | 0.202038 m bounding breadth | **FAIL — belongs to 14.7** |
| heel below the sole plane | `y_min(footL) = −0.005677 m` | **FAIL — belongs to 14.7** |

Re-run the numbers, not the prose: the executed scripts print every value above,
and the two arrays `armData.girths` / `legData.girths` are the only place limb
thickness is decided.

---

## Sources cited in this file

| ID | Full citation | Supports |
| --- | --- | --- |
| [L5] | Gordon CC et al., 2014, *ANSUR II* (NSRDEC-TR-15/007, DTIC ADA611869), N=6068 | wrist 17.6 cm, calf 39.2 cm, ankle 22.8 cm, thigh 62.4 cm medians; the ±0.29% and −10.0% rows of §12 |
| [L11] | Merrill Z, Perera S, Cham R, 2019, J Biomech 96:109349, DOI 10.1016/j.jbiomech.2019.109349 | segment landmark definitions (trochanter centre → knee centre, knee centre → lateral malleolus) used by the leg spine |
| [L12] | Aljuhani WS et al., 2023, J Exp Orthop 10:62, DOI 10.1186/s40634-023-00621-z — epicondyle to knee joint line 24.4 ± 2.8 mm lateral, 18.6 ± 2.5 mm medial, 130 knees | §3: a palpated epicondyle is not the pivot; the 8.21% / 6.26% of segment length |
| [L13] | Thomas K, Peeler J, 2024, Anatomia 3(4):244-255, DOI 10.3390/anatomia3040021, 22 limbs/11 cadavers: medial gastrocnemius head 23 ± 3.4 cm vs lateral 20.5 ± 2.9 cm; max width 5.5 ± 1.6 vs 4.2 ± 1.1 cm; widest point ~50% of head length below the joint line; proximal extent 5.4 ± 1.2 vs 3.5 ± 1.0 cm | §7 calf asymmetry and the station-spacing argument |
| [L14] | Choi SH, 2023, Skin Res Technol, DOI 10.1111/srt.13288, n=40: elbow skin displacement 18.95 ± 5.91 mm (quarter flexion) to 78.76 ± 12.24 mm (full flexion) | §3 and §10: how much skin a hinge must carry |
| [L15] | Davidson LE et al., 2011, MSSE 43(3):542-549, DOI 10.1249/MSS.0b013e3181ef3f07 | skinfold thicknesses by site — the subcutaneous budget that bounds `bumps()` amplitudes |
| [L16] | Feix T et al., 2016, IEEE Trans Human-Machine Systems — the majority of grasps need hand openings of 5 cm or less (33 grasp types) | §5: the aperture constraint the wrist/hand transition must respect |
| [L17] | Reddy MV et al., 2024, Indian J Plast Surg 57(4):270-277, DOI 10.1055/s-0044-1787688, 100 hands | §5: metacarpal lengths (index longest) for the palm width authored at the wrist |

**Unresolved / NOT-FOUND.** (1) ANSUR II arm and forearm circumference medians were
not extracted in this pass, so `armData.girths[1..6]` and the forearm values stay
**DEFAULT** (§12, gap G3). (2) No source was located for a thigh-circumference
*profile* along the segment, so the −10.0% thigh row cannot be resolved to a
station. (3) The ±one-section-radius support-loop recipe of §10 was **derived but
not built and swept**; its cost estimate and its target ring-area figure are
proposals, not measurements. (4) The measured 19.449 mm medial offset between the
shipped elbow axis and the `lateralEpicondyle.L` landmark is a *model* output, not
a cadaveric measurement; the axis is DEFAULT and needs a radiographic or
ultrasound anchor. (5) No source was found for the 45 mm skin-axis offset itself;
it is stated in the code comment and justified here only by the geometric
consequence it prevents.
