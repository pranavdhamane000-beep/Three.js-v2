[Package index](../index-human-19-21.md) · [Guide 20: Biomechanics](index.md)

# 20.1 · Segment mechanics — masses, centres of mass, inertia and momentum

**Guide 20 · Topic 1** · File `segment-mechanics.md`

**Read when** you need segment masses, local centres of mass, moments of inertia, whole-body COM position or linear/angular momentum for a character built from a `CharacterSpec` — i.e. before any weight cue, balance threshold or load-transfer decision.
**Required inputs** [Character measurements and nominal mass](../interface-human-19-21.md) in metres and kilograms.
**Expected outputs** a per-character segment parameter table (mass, COM height, moment of inertia), whole-body standing COM height and its uncertainty statement, and momentum estimators consumed by [forces-and-weight.md](forces-and-weight.md), [dynamic-recovery.md](dynamic-recovery.md) and [../19-full-body-ik/balance-control.md](../19-full-body-ik/balance-control.md).
**Prerequisites** none inside Guide 20 (this file defines the numbers the other topics consume) · **Related** [kinetic-chains.md](kinetic-chains.md), [movement-quality.md](movement-quality.md), [../19-full-body-ik/kinematic-chain.md](../19-full-body-ik/kinematic-chain.md), [../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md)

## Contents

1. [Segment mass fractions (Winter anthropometry discussion, Dempster-based)](#segment-mass-fractions-winter-anthropometry-discussion-dempster-based)
2. [Symbol table](#symbol-table)
3. [Local centres of mass — the geometric rules this package uses](#local-centres-of-mass--the-geometric-rules-this-package-uses)
4. [Whole-body COM — full mass-weighted calculation for both characters](#whole-body-com--full-mass-weighted-calculation-for-both-characters)
5. [Moments of inertia — engineering-default estimates](#moments-of-inertia--engineering-default-estimates)
6. [Linear and angular momentum](#linear-and-angular-momentum)
7. [Estimating parameters from measurements](#estimating-parameters-from-measurements)
8. [de Leva versus Dempster/Winter — what changes and why it matters](#de-leva-versus-dempsterwinter--what-changes-and-why-it-matters)
9. [Uncertainty bounds](#uncertainty-bounds)
10. [Reference implementation](#reference-implementation)
11. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
12. [Pitfalls and corrections](#pitfalls-and-corrections)

## Segment mass fractions (Winter anthropometry discussion, Dempster-based)

The package uses the classical Dempster-based fraction table reproduced in Winter's
*Biomechanics and Motor Control of Human Movement* anthropometry discussion [Winter2009](sources.md#winter2009), with raw segment
parameter data originating from Dempster's cadaver study [Dempster1955](sources.md#dempster1955). Each segment mass is a
fixed fraction of total body mass:

| Segment | Fraction of body mass | Alex (70 kg), both sides where paired | Bri (55 kg) |
| --- | --- | --- | --- |
| trunk | 0.4970 | 34.790 kg | 27.335 kg |
| head+neck | 0.0810 | 5.670 kg | 4.455 kg |
| thigh (each) | 0.1000 | 7.000 kg (pair 14.000) | 5.500 kg (pair 11.000) |
| shank (each) | 0.0465 | 3.255 kg (pair 6.510) | 2.558 kg (pair 5.115) |
| foot (each) | 0.0145 | 1.015 kg (pair 2.030) | 0.798 kg (pair 1.595) |
| upper arm (each) | 0.0280 | 1.960 kg (pair 3.920) | 1.540 kg (pair 3.080) |
| forearm (each) | 0.0160 | 1.120 kg (pair 2.240) | 0.880 kg (pair 1.760) |
| hand (each) | 0.0060 | 0.420 kg (pair 0.840) | 0.330 kg (pair 0.660) |

The fractions sum to exactly 1.000. Segment masses scale linearly with total body mass; the
fractions themselves are group averages from a small cadaver sample and are **not** rigid rules
for individuals — see [Uncertainty bounds](#uncertainty-bounds).

These are the only mass numbers used anywhere in this package. The whole-body COM heights,
impulse totals and strategy thresholds quoted in later topics ([S20.3], [S3.3]) all derive from
this table, so switching tables mid-project silently invalidates every downstream number.

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `m_i` | mass of segment `i` | kg |
| `M` | total body mass | kg |
| `y_i` | height of segment `i` centre of mass above the ground | m |
| `y_com` | whole-body centre of mass height | m |
| `l_i` | segment length (joint-to-joint) | m |
| `I_i` | moment of inertia of segment `i` | kg·m² |
| `I_i^com` | moment of inertia about the segment's own centre of mass | kg·m² |
| `d_i` | distance from segment COM to the reference axis (parallel-axis term) | m |
| `p` | linear momentum of the whole body | kg·m/s |
| `L` | angular momentum about a stated axis | kg·m²/s |
| `ω`, `θ̈` | angular velocity, angular acceleration | rad/s, rad/s² |
| `H` | stature | m |
| `z_com` | COM height used by the inverted-pendulum model | m |

## Local centres of mass — the geometric rules this package uses

The package computes each segment COM height from `CharacterSpec` landmarks with the following
rules (these are **engineering defaults** chosen for reproducibility; published tables such as
[Winter2009](sources.md#winter2009) give COM positions as fractions of segment length, which differ by a few percent —
see [Uncertainty bounds](#uncertainty-bounds)):

| Segment | COM placement rule | Alex | Bri |
| --- | --- | --- | --- |
| trunk | `hip + 0.45 × (shoulder − hip)` | 1.1580 m | 1.0633 m |
| head+neck | `shoulder + 0.70 × (stature − shoulder)` | 1.6544 m | 1.5040 m |
| thigh | midpoint of hip joint and knee joint | 0.7199 m | 0.6780 m |
| shank | midpoint of knee joint and ankle joint | 0.2903 m | 0.2700 m |
| foot | midpoint of ankle joint and sole | 0.0375 m | 0.0350 m |
| upper arm | midpoint of shoulder and elbow | 1.2688 m | 1.1440 m |
| forearm | midpoint of elbow and wrist | 0.9782 m | 0.9040 m |
| hand | midpoint between the wrist and the palm centre, i.e. `wrist − (palmCenterFractionOfHand × handLength) / 2` (the palm centre itself is the interface §7 palm contact marker) | 0.8080 m | 0.7658 m |

Check for Alex's thigh: hip 0.93425 m, knee 0.50550 m, midpoint 0.71988 m — matches [S2.1].
Check for Alex's hand: wrist at `1.4315 − 0.3255 − 0.2555 = 0.8505 m`; the palm centre marker
sits at `0.8505 − 0.45 × 0.189 = 0.7655 m` (interface §7 palm contact), and the hand *segment*
COM sits halfway between wrist and palm centre, `0.8505 − 0.45 × 0.189 / 2 = 0.8080 m` —
matches [S2.1] exactly, and ties the mass model to the
palm contact marker in interface §7.

## Whole-body COM — full mass-weighted calculation for both characters

The whole-body COM is the mass-weighted mean of segment COMs:

`y_com = Σ(m_i · y_i) / Σ(m_i)`

The worked calculations [S2.1] and [S2.2] use nominal inputs. Keep full precision until display. Each L/R row represents both sides combined. The moment column is mass times COM height.

**Alex (H = 1.75 m, M = 70 kg) — [S2.1]**

| segment | mass (kg) | y_com (m) | moment (kg·m) |
| --- | --- | --- | --- |
| trunk | 34.790 | 1.1580 | 40.287 |
| head+neck | 5.670 | 1.6544 | 9.381 |
| thigh.L/R | 14.000 | 0.7199 | 10.078 |
| shank.L/R | 6.510 | 0.2903 | 1.890 |
| foot.L/R | 2.030 | 0.0375 | 0.076 |
| uarm.L/R | 3.920 | 1.2688 | 4.974 |
| forearm.L/R | 2.240 | 0.9782 | 2.191 |
| hand.L/R | 0.840 | 0.8080 | 0.679 |
| **total mass** | **70.00 kg** | | |
| **standing COM height** | **0.9936 m** | | |
| **COM as fraction of stature** | **0.5678** | | |

**Bri (H = 1.60 m, M = 55 kg) — [S2.2]**

| segment | mass (kg) | y_com (m) | moment (kg·m) |
| --- | --- | --- | --- |
| trunk | 27.335 | 1.0633 | 29.065 |
| head+neck | 4.455 | 1.5040 | 6.700 |
| thigh.L/R | 11.000 | 0.6780 | 7.458 |
| shank.L/R | 5.115 | 0.2700 | 1.381 |
| foot.L/R | 1.595 | 0.0350 | 0.056 |
| uarm.L/R | 3.080 | 1.1440 | 3.524 |
| forearm.L/R | 1.760 | 0.9040 | 1.591 |
| hand.L/R | 0.660 | 0.7658 | 0.505 |
| **total mass** | **55.00 kg** | | |
| **standing COM height** | **0.9142 m** | | |
| **COM as fraction of stature** | **0.5714** | | |

Sanity checks worth memorising:

- Bri is 8.6% shorter but her COM is only 8.0% lower, and her COM fraction is *higher*
  (0.5714 vs 0.5678) because her legs are proportionally longer (leg/stature 0.510 vs 0.491,
  [S1.1]/[S1.2]) and her arms shorter (0.300 vs 0.332). Proportions, not stature, set the COM
  fraction.
- The inverted-pendulum frequency follows immediately: `ω₀ = √(g/z_com)` gives 3.1421 rad/s for
  Alex and 3.2758 rad/s for Bri ([S3.1], [S3.2]) — the numbers that drive every recovery
  threshold in [dynamic-recovery.md](dynamic-recovery.md).

## Moments of inertia — engineering-default estimates

Published inertia tables [Winter2009](sources.md#winter2009) ch. 3 give segment radii of gyration about the segment
COM and about proximal/distal endpoints. Where those exact coefficients are not wired in, the
package uses a **uniform-rod engineering default**:

- about the segment's own COM: `I_i^com = m_i · l_i² / 12`
- about a proximal joint: `I_i = m_i · l_i² / 3` (parallel-axis theorem,
  `I = I^com + m·d²` with `d = l/2`)

Worked values (labelled engineering defaults — real segments are not uniform rods, so expect
published coefficients to differ by tens of percent):

- Shank (one side). The pair weighs 6.510 kg, so use 3.255 kg for one leg, or 70 × 0.0465. At length 0.4305 m the rod approximation gives I_COM = 3.255 × 0.4305² / 12 ≈ **0.0503 kg·m²** and I_knee = 3.255 × 0.4305² / 3 ≈ **0.2011 kg·m²**. Both use an axis perpendicular to the segment.

- Trunk as a rod about the hip, `m = 34.79 kg`, `L = shoulder − hip = 1.4315 − 0.93425 = 0.4973 m`
  (uniform rod approximation) →
  `I_trunk = 34.79 × 0.4973² / 3 = 2.867 kg·m²` — exactly the value [S3.3] quotes as
  `I_trunk about hip (rod est.)`. This is the inertia that drives the hip recovery strategy in
  [dynamic-recovery.md](dynamic-recovery.md).

## Linear and angular momentum

**Linear momentum** `p = M · v_com`. From the package numbers:

- Alex walking at 1.30 m/s: `p = 70 × 1.30 = 91.0 kg·m/s`.
- Alex at the two study speeds of [S16.1]/[S16.2]: `p = 70.0 kg·m/s` at 1.00 m/s and
  `p = 98.0 kg·m/s` at 1.40 m/s — a 40% momentum change produced by a 0.4 m/s speed change.
- First-step average speed of 0.40 m/s corresponds to average momentum 28 kg·m/s. The required impulse depends on **endpoint** velocities. From rest to 1.30 m/s it is 91 N·s.

**Angular momentum** `L = I · ω` about the stated axis. Worked example from the hip strategy
([S3.3]): shifting the centre of pressure 0.10 m forward produces a trunk torque

`τ = Δx_cop · M · g = 0.10 × 70 × 9.81 = 68.67 N·m`

and `θ̈ = τ / I_trunk = 68.67 / 2.867 = 23.95 rad/s²` — [S3.3] quotes 23.95 rad/s², which
cross-checks the inertia model. Holding that torque for 0.10 s yields
`ω = 2.40 rad/s` and `L = I·ω = 2.867 × 2.40 = 6.87 kg·m²/s`. Angular momentum of the trunk is
only visible through its rotation; it must be returned to zero before the character settles,
which is why the hip strategy always ends with a decelerating counter-torque (see
[dynamic-recovery.md](dynamic-recovery.md)).

Conservation note: internal joint torques can redistribute angular momentum between segments
(arms vs trunk — see [kinetic-chains.md](kinetic-chains.md)) but only external forces (gravity
about a contact point, ground reaction forces) change the body's total momentum. That is the
whole reason arm swing "works" without a step and why a character floating in air cannot stop
its own spin.

## Estimating parameters from measurements

Given only a `CharacterSpec` (stature, mass, joint landmark heights), estimate the full
parameter set in this order:

1. **Segment lengths** come straight from spec joints (interface §5 `joints[].restTranslation`):
   e.g. Alex `thighM = 0.42875`, `shankM = 0.43050` ([S1.1]).
2. **Segment masses**: multiply the fraction table by total mass. If only mass and stature are
   known, this is the whole estimate.
3. **Segment COM heights**: apply the geometric rules of
   [Local centres of mass](#local-centres-of-mass--the-geometric-rules-this-package-uses) to the
   standing pose (root at world origin, rest quaternion identity for the central chain).
4. **Whole-body COM height**: mass-weighted sum (the [S2.1]/[S2.2] calculation).
5. **Inertias**: rod defaults above, or the published coefficients if you look them up in
   [Winter2009](sources.md#winter2009) ch. 3 and record the table version in the spec.
6. Treat stature ratios as rough context only. Investigate unexpected results by checking units, pairing, posture and segment definitions before attributing them to an error.

For a character outside the reference population, keep the *structure* of the calculation but
expect the fractions to be the weakest link; scale limb fractions toward the observed limb
masses if any are measured, and record every substitution in the spec.

## de Leva versus Dempster/Winter — what changes and why it matters

Two families of segment parameter tables coexist, and they are **not interchangeable**:

| Aspect | Dempster-based table (used here; [Winter2009](sources.md#winter2009) anthropometry discussion, from [Dempster1955](sources.md#dempster1955)) | de Leva adjustments to Zatsiorsky-Seluyanov ([DeLeva1996](sources.md#deleva1996); underlying data [Zatsiorsky2002](sources.md#zatsiorsky2002)) |
| --- | --- | --- |
| Population | 8 male cadavers (1950s) | living young adults, separate male and female tables |
| Segment boundaries | landmark-based, several joints assumed midline | boundaries redefined at anatomical joint centres |
| Mass fractions | the fraction table above | redistributed: the thigh fraction is markedly heavier (about 0.14 of body mass for men; verify exact decimals in [DeLeva1996](sources.md#deleva1996) before production use), the trunk lighter |
| COM reference | fraction of proximal-to-distal landmark length | joint-to-joint lengths, some segments measured from the distal end |
| Typical use | classical gait analysis, the Winter ecosystem | sports biomechanics, humanoid robotics literature |

The headline consequence, computed (formula shown so it can transfer): if the two thighs carry
fraction 0.100 each and you switch to a table where they carry 0.140 each, taking the extra
0.080 M from the trunk, the whole-body COM moves by

`Δy_com = (Δm_thigh_pair / M) · (y_thigh − y_trunk) = 0.080 × (0.7199 − 1.1580) = −0.0350 m`

i.e. Alex's standing COM drops 35.0 mm — about 2.0% of stature — with **no visible geometry
change**. Every ω₀, XCoM and capture-step number in [dynamic-recovery.md](dynamic-recovery.md)
would shift with it. Therefore: the package locks the Dempster/Winter table everywhere ([S2.1],
[S2.2] are its direct output); never mix fractions from one system with COM rules from another,
and if you migrate tables, re-run the whole number pipeline rather than patching individual
values.

## Uncertainty bounds

Every biomechanical parameter above carries uncertainty. The following bounds are computed from
the [S2.1] table by perturbing one fraction at a time. Each perturbation moves mass between the
affected segment and the trunk, so
`Δy_com = (Δm/M) · (y_seg − y_trunk)`; table errors hit *both* sides of paired segments, so the
paired mass is perturbed:

- **Thigh fractions ±10% relative** (pair 0.200 → 0.220 or 0.180, compensating mass from
  trunk): `Δy_com = ±0.020 × (0.7199 − 1.1580) = ∓8.8 mm`.
- **Head+neck fraction ±10% relative** (single segment): `±0.0081 × (1.6544 − 1.1580) = ±4.0 mm`.
- **Foot fractions ±10% relative** (pair): `±0.0029 × (0.0375 − 1.1580) = ∓3.2 mm`.
- **Geometric COM placement**: if a segment's true COM sits 0.03 m off the modelled position
  (e.g. the thigh COM above its midpoint), both thighs move the whole body by
  `(14.000 × 0.03) / 70.0 = 6.0 mm` — per segment, small; summed over all segments it grows.
- **Table-system choice** (previous section): a systematic shift of ~35 mm from the thigh
  redistribution alone.

Practical statement for shots: standing COM height is good to roughly **±1–2 cm** (about ±2% of
stature) across plausible adult parameter choices. That is below visual threshold for most
camera distances but is the same order as the 0.05 m capture-step margin [S3.1], so recovery
thresholds should be tuned, not trusted blindly. State the table version in the spec, and treat
COM height as a tunable parameter during shot review rather than a physical constant.

## Reference implementation

The listing below is the package's segment-parameter estimator. Fed the interface's
`CharacterSpec` measurements it reproduces [S2.1] and [S2.2] to rounding precision; it is pure JavaScript with
no dependencies (no Three.js objects are needed — the outputs feed IK and balance code that
lives in Guide 19).

```javascript
// segmentParameters.js — ES2015+ module. Reproduces package worked example [S2.1]/[S2.2].
// Mass fractions: Winter anthropometry discussion, Dempster-based ([Winter2009], [Dempster1955]).
// COM rules: package engineering defaults (see segment-mechanics.md).

export const FRACTIONS = {
  trunk: 0.4970, head: 0.0810, thigh: 0.1000, shank: 0.0465,
  foot: 0.0145, uarm: 0.0280, forearm: 0.0160, hand: 0.0060,
};

// CharacterSpec "measurements" subset (interface-human-19-21.md section 5).
export const ALEX = { heightM: 1.75, massKg: 70.0, thighM: 0.42875, shankM: 0.43050,
  ankleToSoleM: 0.07500, shoulderHeightM: 1.43150, upperArmM: 0.32550,
  forearmM: 0.25550, handLengthM: 0.18900, palmCenterFractionOfHand: 0.45 };
export const BRI = { heightM: 1.60, massKg: 55.0, thighM: 0.41600, shankM: 0.40000,
  ankleToSoleM: 0.07000, shoulderHeightM: 1.28000, upperArmM: 0.27200,
  forearmM: 0.20800, handLengthM: 0.15200, palmCenterFractionOfHand: 0.45 };

export function segmentTable(m) {
  const hip = m.thighM + m.shankM + m.ankleToSoleM;      // hip joint height, standing
  const sh = m.shoulderHeightM;
  const wristY = sh - m.upperArmM - m.forearmM;
  // rows: [name, pairBothSides, fractionOfBodyMass, comHeightRule]
  const rows = [
    ['trunk',     false, FRACTIONS.trunk,   hip + 0.45 * (sh - hip)],
    ['head+neck', false, FRACTIONS.head,    sh + 0.70 * (m.heightM - sh)],
    ['thigh.L/R', true,  FRACTIONS.thigh,   hip - m.thighM / 2],
    ['shank.L/R', true,  FRACTIONS.shank,   m.ankleToSoleM + m.shankM / 2],
    ['foot.L/R',  true,  FRACTIONS.foot,    m.ankleToSoleM / 2],
    ['uarm.L/R',  true,  FRACTIONS.uarm,    sh - m.upperArmM / 2],
    ['forearm.L/R', true, FRACTIONS.forearm, wristY + m.forearmM / 2],
    ['hand.L/R',  true,  FRACTIONS.hand,    wristY - m.palmCenterFractionOfHand * m.handLengthM / 2],
  ];
  let totalMass = 0, totalMoment = 0;
  const table = rows.map(([name, pair, frac, y]) => {
    const mass = frac * m.massKg * (pair ? 2 : 1);
    totalMass += mass;
    totalMoment += mass * y;
    return { name, massKg: mass, comYm: y, momentKgm: mass * y };
  });
  return { table, totalMassKg: totalMass,
           comHeightM: totalMoment / totalMass,
           comFraction: totalMoment / totalMass / m.heightM };
}

// Uniform-rod inertia estimates (engineering defaults, see topic text).
export function rodInertia(massKg, lengthM) {
  return { aboutCom: massKg * lengthM * lengthM / 12,        // I = m l^2 / 12
           aboutEnd: massKg * lengthM * lengthM / 3 };       // I = m l^2 / 3
}

// Momentum helpers used by forces-and-weight.md and dynamic-recovery.md.
export const linearMomentum = (massKg, v) => massKg * v;                 // p = m v
export const angularMomentum = (inertia, omega) => inertia * omega;      // L = I omega
```

Illustrative rounded values: `segmentTable(ALEX)` → total 70.00 kg, COM 0.9936 m, fraction 0.5678 ([S2.1]);
`segmentTable(BRI)` → total 55.00 kg, COM 0.9142 m, fraction 0.5714 ([S2.2]);
`rodInertia(34.79, 0.4973).aboutEnd` → 2.867 kg·m² ([S3.3]).

## Degeneracies and visible artifacts

- **COM fraction far outside 0.55–0.58**: almost always a units or pairing bug (massing one
  limb instead of the pair, or shoulder height measured to the joint instead of the acromion).
  Fix the table before tuning anything visual.
- **Top-heavy characters**: reusing the trunk fraction while making the head larger in the mesh
  divides attention between mesh volume and mass model; if the silhouette demands a heavier
  head, move fraction from trunk to head+neck *deliberately* and re-run the pipeline.
- **Non-average proportions**: Bri's long legs make midpoint rules for the thigh span a larger
  absolute distance; her COM is proportionally *higher*, which beginners misread as a bug.
- **Floating feel in idle**: a COM height that is right as a number but never *moves* (no sway,
  no breathing) reads as weightless; the cure is in [movement-quality.md](movement-quality.md),
  not in the mass table.
- **Moment-of-inertia blowups**: rod estimates about the *end* of long segments (trunk) can be
  2–3× published coefficients; if a hip-strategy rotation feels violently fast, halve the
  inertia rather than the torque and compare against [S3.3]'s 23.95 rad/s² bound.

## Pitfalls and corrections

- Treating the fraction table above (0.497 trunk, 0.081 head+neck, 0.100 thigh and so on) as individual measurements — they are group averages
  from cadaver data [Winter2009](sources.md#winter2009), [Dempster1955](sources.md#dempster1955); never "fix" an individual character to them.
- Mixing Dempster masses with de Leva COM locations: silently shifts COM by centimetres
  (computed example above). Lock one system per project.
- Forgetting that `.L/R` rows in [S2.1]/[S2.2] are *pairs*; halve them for per-side physics.
- Reporting momentum without naming the reference frame/axis; `p` and `L` are frame-dependent.
- Symptom-driven fixes for failures that look like mass-model bugs live in
  [diagnosis.md](diagnosis.md) (rows "character floats", "COM-based thresholds misfire").
- Deeper dynamics consumers: [forces-and-weight.md](forces-and-weight.md) (impulse, load
  transfer), [dynamic-recovery.md](dynamic-recovery.md) (ω₀, capture steps),
  [../19-full-body-ik/balance-control.md](../19-full-body-ik/balance-control.md) (the solver
  side of the same quantities).
