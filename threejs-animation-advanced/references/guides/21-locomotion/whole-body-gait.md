[Package index](../index-human-19-21.md) · [Guide 21: Locomotion](index.md)

# 21.5 · Whole-body gait — pelvis, arms, torso and the order of writers

**Guide 21 · Topic 5** · File `whole-body-gait.md`

**Read when** the legs already follow footfalls correctly but the body still looks wrong: pelvis bobbing too much or too little, no weight shift, arms dead or anti-phased, head sliding, or when two systems fight over the same bone and the pose tears.
**Required inputs** [Shared interface](../interface-human-19-21.md) (§4 pose representation, §6 residuals); phase clock [21.1](gait-and-phase.md); root/footfall plan [21.2](trajectory-and-footsteps.md); Guide 19 constraint outputs; Guide 20 curve generators.
**Expected outputs** the pelvis translation/rotation derivation (determinants with [S20] numbers); stance-knee response; arm/shoulder phase law; torso and gaze stabilization rules; the evaluation-order pipeline with a one-writer-per-channel table; the complete `whole-body-gait.js` listing.
**Prerequisites** [21.1](gait-and-phase.md) · **Related** [19.4 multi-effector IK](../19-full-body-ik/multi-effector-ik.md) · [19.6 balance](../19-full-body-ik/balance-control.md) · [20.3 kinetic chains](../20-biomechanics/kinetic-chains.md) · [20.4 trajectory design](../20-biomechanics/trajectory-design.md) · **Revision notes** [scope and corrections](../motion-integration.md)

## Contents

1. [The evaluation order: who writes what, when](#the-evaluation-order-who-writes-what-when)
2. [Symbol table](#symbol-table)
3. [Pelvis translation: forward, vertical, lateral](#pelvis-translation-forward-vertical-lateral)
4. [Why the determinants flatten the 0.0751 m drop](#why-the-determinants-flatten-the-00751-m-drop)
5. [Pelvis rotation](#pelvis-rotation)
6. [Stance knee response](#stance-knee-response)
7. [Arm and shoulder phase](#arm-and-shoulder-phase)
8. [Torso stabilization and gaze alignment](#torso-stabilization-and-gaze-alignment)
9. [Hand constraints](#hand-constraints)
10. [Worked example: Alex pelvis through one cycle](#worked-example-alex-pelvis-through-one-cycle)
11. [Complete listing: `whole-body-gait.js`](#complete-listing-whole-body-gaitjs)
12. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
13. [Pitfalls and corrections](#pitfalls-and-corrections)

## The evaluation order: who writes what, when

The full-body gait pose is assembled in a fixed order each frame. Each channel has exactly one
writer per stage; a channel written twice is a bug (the pose tears or jitters). The pipeline:

```mermaid
flowchart LR
    A[Root planner 21.2] --> B[Authored phase curves 20.3/20.4]
    B --> C[Guide 19 constraints 19.4/19.5]
    C --> D[Guide 20 dynamics ticks]
    D --> E[PoseSample + residuals]
```

Plain language: first decide where the body is going and where the feet will land, then shape
the joints with authored curves, then satisfy the hard contact and balance constraints, and
finally let the fixed-tick dynamics layer make its small corrections before the pose ships.

| Stage | Writer | Channels it owns | Channels it must not touch |
| --- | --- | --- | --- |
| 1 | Root planner ([21.2](trajectory-and-footsteps.md)) | `rootWorld` position + yaw, footfall schedule, contact intervals | any joint rotation, pelvis local translation |
| 2 | Authored phase curves (Guide 20 generators; [20.3](../20-biomechanics/kinetic-chains.md), [20.4](../20-biomechanics/trajectory-design.md)) | leg/arm joint rotation *targets*, pelvis rotation targets, breathing/settle (Guide 20) | `rootWorld`, contact anchors |
| 3 | Guide 19 constraints ([19.4](../19-full-body-ik/multi-effector-ik.md), [19.5](../19-full-body-ik/contacts.md)) | solved joint rotations (legs, arms), pelvis *local translation* (height/lateral correction), residuals | root plan, footfall schedule |
| 4 | Guide 20 dynamics ([20.1](../20-biomechanics/segment-mechanics.md) masses; 1/120 s ticks, interface §9) | small inertial corrections on non-contact channels, COM diagnostic | footfall timing, contact anchors |
| 5 | Evaluator ([21.8](deterministic-evaluation.md)) | assembles `PoseSample`, freeze/lock bookkeeping, diagnostics out | everything upstream |

Rationale: balance corrections belong *after* the authored curves so they can measure and fix
their error, and the dynamics ticks come last because they integrate the result, never drive
it. The `pelvis` local translation is written **only** in stage 3: the planner's root height is
a planning value, the pelvis correction is a constraint answer.

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `z_pelvis(t)` | pelvis height above local support | m |
| `L_leg` | hip→ankle reach | m |
| `z_sole` | ankle→sole height (0.0750 A / 0.0700 B) | m |
| `d(t)` | horizontal ankle-to-hip offset of the weighted leg | m |
| `h_mid` | pelvis height at midstance (straight leg, feet under hips) | m |
| `h_DS` | pelvis height in double support with ±half-step spread | m |
| `A_com` | realized COM vertical excursion | m |
| `θ_list` | pelvic list (roll) amplitude | rad |
| `θ_rot` | pelvic transverse rotation amplitude | rad |
| `k_arm` | arm swing amplitude | rad |
| `ψ_head` | head yaw compensation for gaze | rad |
| `e_gaze` | gaze residual (interface §6) | rad |

## Pelvis translation: forward, vertical, lateral

**Forward** translation is owned entirely by the root planner: the pelvis rides the root
(`p_pelvis = p_root + R_root · t_pelvis_local`, interface §4). Gait never adds forward drift
outside the planner, or footfalls go stale.

**Vertical** translation follows from the weighted leg's geometry. With the stance ankle `d`
metres forward/behind the hip line, the straight-leg pelvis height above ground is

```text
z_pelvis(d) = sqrt( L_leg² − d² ) + z_sole
```

Verbatim [S20.1] rows for Alex (`L_leg = 0.8592 m`, `z_sole = 0.0750 m`, half-step
`0.3513 m` = 0.7027/2 [S9.1]):

| Quantity | Value | Reproduction |
| --- | --- | --- |
| half step (ankle to hip line) | 0.3513 m | 0.7027/2 [S20.1] |
| pelvis height at midstance (straight) | 0.9342 m | 0.8592 + 0.0750 [S20.1] |
| max pelvis height in DS (straight legs) | 0.8591 m | sqrt(0.8592² − 0.3513²) + 0.0750 = 0.8591 [S20.1] |
| **geometric pelvis drop midstance→DS** | **0.0751 m** | 0.9342 − 0.8591 [S20.1] |
| hip→ankle with 15° knee flexion | 0.8519 m | two-bone with k_int = 165° [S20.1] |

**Lateral** translation is the COM shift toward the stance foot. Engineering default: sway
amplitude 0.02–0.04 m, peak near midstance, phase-locked to the weighted leg (opposite the
swing side), frequency exactly one cycle per stride. The XCoM machinery of
[19.6](../19-full-body-ik/balance-control.md) supplies the physically-required shift
(v/ω₀: 0.3183 m at 1.0 m/s, 0.4456 m at 1.4 m/s [S16.1, S16.2]); the *visible* pelvis sway is
the smaller, stylistic part of that.

## Why the determinants flatten the 0.0751 m drop

If the legs stayed perfectly straight, the pelvis would sink 0.0751 m from midstance into
double support ([S20.1], table above) — every step would visibly bob 7.5 cm. Real walking
shows a whole-body COM vertical excursion of only **0.020–0.035 m** (literature range,
Winter-typed *typical* row [S20.1]; the classical explanation is the six "determinants of
gait", [PerryBurnfield2010](sources.md#perryburnfield2010), [Winter2009](sources.md#winter2009)). The package reconciles the two numbers as follows —
this is the derivation to reuse:

1. **Pelvic list** (roll toward the swing side, ~5°, engineering default amplitude): drops the
   swing-side hip and, more importantly, lowers the *peak* the weighted side would otherwise
   reach.
2. **Stance knee flexion**: midstance is *not* a straight leg; ~15° loading-response flexion
   shortens the leg to 0.8519 m [S20.1], lowering the midstance peak by roughly
   0.9342 − (0.8519 + 0.0750) = 0.0073 m (derived) and removing the sharp extremes.
3. **Foot roll**: the ankle rides the rolling sole ([21.3](foot-roll-and-lock.md)); heel
   strike and toe-off put the ankle lower than a flat-footed model predicts.
4. **Pelvic rotation** (transverse, ~4–7°, engineering default): lengthens the effective limb
   at extremes, so the same step needs less hip spread and less drop.

Net effect to author: clamp the authored pelvis vertical profile to the literature band
0.020–0.035 m [S20.1] even though the naive straight-leg geometry says 0.0751 m; the difference
is not an error, it is the determinants. [21.9](locomotion-study.md) uses the clamped profile.

## Pelvis rotation

Three small rotations ride on the root yaw (amplitudes are engineering defaults informed by
[20.3](../20-biomechanics/kinetic-chains.md)):

- **List (roll)**: ±4–6° toward the swing side, peak at midstance of the weighted leg.
- **Transverse rotation**: ±4–7°, leading into the swing leg's side during terminal swing
  (pelvis arrives slightly before the foot), zero-crossing at double support.
- **Pitch**: ±1–3° with COM vertical velocity (forward lean grows with speed; at run speeds
  label it explicitly as artistic).

All three are authored in stage 2 and may be *reduced* by stage 3 corrections, never re-added.

## Stance knee response

The stance knee flexes during loading response (~15° typical, [PerryBurnfield2010](sources.md#perryburnfield2010)) and
re-extends through terminal stance. The 15° flexion shortens the leg to 0.8519 m [S20.1] —
this is the value that makes the pelvis profile in the previous sections consistent. Implement
the knee as a function of phase (a Guide 20 curve, stage 2), with the constraint stage able to
reduce depth if balance demands a stiffer leg. A knee that snaps straight at toe-off usually
means the heel-rise geometry of [21.3](foot-roll-and-lock.md) is missing: the ankle must gain
height via the sole roll first.

## Arm and shoulder phase

Arms counter-rotate against the legs: the left arm swings forward with the right leg.
Amplitude grows with speed (typical values [S16.1, S16.2]: 12.0° at 1.0 m/s, 28.0° at
1.4 m/s, Alex; illustrative rows). Phase law (engineering default, phase-locked to the
[21.1](gait-and-phase.md) clock):

```text
shoulderPitch.L = +k_arm · sin(2π·φ)          // positive is forward, L-IC clock
shoulderPitch.R = −k_arm · sin(2π·φ)

elbowFlex      = 10° + 15°·(1 − cos(2π·φ))/2   // slight carry, engineering default
```

Implement via the shoulder pitch DoF from the interface §8 (`upperArm.*` pitch [−60, 185°]);
keep clavicle rigid unless a shrug is authored (interface §2). Arm swing is a Guide 20 curve
concern ([20.3](../20-biomechanics/kinetic-chains.md)); the gait layer only supplies φ and
amplitude.

## Torso stabilization and gaze alignment

Head stabilization during locomotion keeps the gaze target stable while the trunk pitches and
bounces ([Pozzo1990](sources.md#pozzo1990), head-trunk coordination experiments across locomotor speeds). For the
animation:

1. **Gaze target**: a world-space point ahead on the path (root planner supplies it).
2. **Head yaw compensation**: `ψ_head` cancels the sum of root yaw change and authored torso
   twist so the head's world yaw tracks the gaze direction; drive `neck` yaw then `head` yaw
   with a 2:1 split (engineering default) inside the interface limits (neck yaw ±75°, §8).
3. **Vertical smoothing**: the head follows the pelvis vertical profile low-pass filtered
   (~2 Hz cutoff, engineering default) — the bounce visible at the pelvis must not fully
   reach the eyes.
4. **Residual**: report `e_gaze` (rad) in `PoseSample.residuals` (interface §6);
   [21.8](deterministic-evaluation.md) escalates if it exceeds 0.1 rad for more than 5 frames.

## Hand constraints

Hands join gait only when they constrain the body: a hand on a stair railing imports a
`palm` contact ([19.5](../19-full-body-ik/contacts.md) semantics, interface §7) that (a)
shortens the free arm's swing, (b) adds a reach constraint the stance IK must respect (reach
to palm centre 0.6660 m Alex, 0.5484 m Bri, [S1.1, S1.2]; reach feasibility worked in
[S15.1/S15.2]), and (c) biases the pelvis laterally toward the rail. Treat the rail hand as a
stage-3 hard constraint exactly like a planted foot. Prop-carrying (a mug, a bag) changes only
the free-arm amplitude and adds no constraint unless the prop touches something.

## Worked example: Alex pelvis through one cycle

Walking at 1.30 m/s, step 0.7027 m, cycle T = 1.0811 s [S9.1]. Authored profile (clamped to
the determinants band):

| Phase event | φ | Pelvis height z_pelvis | Note |
| --- | --- | --- | --- |
| L-IC (heel strike) | 0.00 | 0.927 m (authored) | leg angled forward, ankle low via heel contact |
| Midstance L | 0.31 | 0.9342 m | [S20.1] peak (15° knee already accounted: 0.8519 + 0.0750 = 0.9269 m; authored peak sits between) |
| Double support | 0.50–0.62 | 0.920 m (authored) | straight-leg bound 0.8591 m [S20.1] + determinants clamp |
| L-TO | 0.62 | 0.922 m (authored) | toe-off roll lowers ankle |
| TSw L | 0.87–1.00 | 0.928 m (authored) | decelerating toward IC |

Interpretation: the authored 0.020–0.035 m band (here 0.920→0.934→0.920, ±0.007 m about the
mean ≈ 0.014–0.028 m total excursion) sits inside the literature 0.020–0.035 m [S20.1] and far
below the naive 0.0751 m drop — the determinants do the flattening. The COM check: standing
COM height is 0.9936 m for Alex [S2.1]; walking keeps the COM within ±0.02 m of that row, which
is the observable to match against footage.

## Complete listing: `whole-body-gait.js`

```js
// whole-body-gait.js — pelvis profile, arm phase, gaze compensation.
// Educational listing for Guide 21.5. Uses THREE.Quaternion for root yaw handling.

import * as THREE from 'three';

export const DETERMINANTS_BAND = { min: 0.020, max: 0.035 }; // m COM excursion, [S20.1]
export const NAIVE_GEOMETRIC_DROP = 0.0751;                  // m, [S20.1]

/**
 * Straight-leg pelvis height above ground for ankle-to-hip offset d.
 * z(d) = sqrt(L^2 - d^2) + z_sole.  Reproduces [S20.1]: d=0 -> 0.9342,
 * d=0.3513 -> 0.8591 (drop 0.0751).
 */
export function straightLegPelvisHeight(L_leg, z_sole, d) {
  const dd = Math.min(Math.abs(d), 0.999 * L_leg);
  return Math.sqrt(L_leg * L_leg - dd * dd) + z_sole;
}

/**
 * Authored pelvis vertical profile for one cycle (determinants-flattened).
 * Returns height above the local support; excursion is clamped to the band.
 * peakAt: phase of midstance peak (0.31 per Perry windows).
 */
export function pelvisProfile(phi, hMid, band = DETERMINANTS_BAND) {
  const amplitude = (band.min + band.max) / 2 / 2;   // ±half of total excursion
  const twoBumps = amplitude * Math.cos(4 * Math.PI * (phi - 0.31));
  // Lowest near double support (phi ~0.56), highest at midstance (phi 0.31 and 0.81).
  return hMid + twoBumps;
}

/**
 * Arm swing pitch (radians) for one arm. phi: gait phase [0,1) on the L-IC
 * clock; side +1 = left arm (forward with right leg), -1 = right.
 * amplitudeDeg: peak-to-zero shoulder pitch, e.g. 12 deg at 1.0 m/s [S16.1].
 */
export function armSwingPitch(phi, side, amplitudeDeg) {
  const a = (amplitudeDeg * Math.PI) / 180;
  return side * a * Math.sin(2 * Math.PI * phi); // same authored phase as 20.3
}

/** Elbow carry flexion in radians (engineering default curve). */
export function elbowCarry(phi) {
  const flex = (10 + 15 * (1 - Math.cos(2 * Math.PI * phi)) / 2);
  return (flex * Math.PI) / 180;
}

/**
 * Head yaw compensation: cancel root yaw rate and torso twist so world gaze
 * holds. targetYaw - (rootYaw + torsoTwist) is distributed 2:1 neck:head.
 */
export function gazeYaw(rootYaw, torsoTwist, targetYaw) {
  const a=targetYaw-rootYaw-torsoTwist, err=Math.atan2(Math.sin(a),Math.cos(a));
  return {neckYaw:2*err/3,headYaw:err/3,requestedYaw:err}; // measure residual after limits

}

/** Pelvic list and transverse rotation profiles (radians, engineering defaults). */
export function pelvisRotation(phi) {
  const listDeg = 5 * Math.cos(2 * Math.PI * phi);            // toward swing side
  const rotDeg = 5.5 * Math.sin(2 * Math.PI * (phi - 0.06));  // leads swing side
  return {
    listRad: (listDeg * Math.PI) / 180,
    transverseRad: (rotDeg * Math.PI) / 180,
  };
}

/** Demo: [S20.1] geometry rows and a one-cycle pelvis profile at 30 fps. */
export function demo() {
  const lines = [];
  const L = 0.8592, zSole = 0.0750;                       // [S1.1]
  const hMid = straightLegPelvisHeight(L, zSole, 0);
  const hDS = straightLegPelvisHeight(L, zSole, 0.3513);  // half step [S9.1]
  lines.push(`midstance ${hMid.toFixed(4)} m, DS ${hDS.toFixed(4)} m, drop ${(hMid - hDS).toFixed(4)} m`);
  for (let f = 0; f < 32; f += 4) {
    const phi = f / 32;
    const z = pelvisProfile(phi, hMid);
    lines.push(`frame ${f}: phi ${phi.toFixed(3)}, z_pelvis ${z.toFixed(4)} m`);
  }
  const g = gazeYaw(0.5, -0.2, 0.35);
  lines.push(`gaze: neck ${(g.neckYaw * 180 / Math.PI).toFixed(2)} deg,` +
    ` head ${(g.headYaw * 180 / Math.PI).toFixed(2)} deg, residual ${(g.residual * 180 / Math.PI).toFixed(2)} deg`);
  return lines.join("\n");
}
```

`demo()` reproduces the [S20.1] midstance/DS rows (0.9342 / 0.8591, drop 0.0751), samples the
determinants-flattened profile (excursion inside 0.020–0.035 m [S20.1]), and shows the 2:1
gaze split.

## Degeneracies and visible artifacts

- **Double-written root**: a balance correction nudging `rootWorld` after the planner wrote it
  makes footfalls drift every frame (classic "moonwalk"). The one-writer table is the fix.
- **Naive bob**: using the straight-leg 0.0751 m drop unclamped produces a rubber-legged walk
  at odds with the 0.020–0.035 m literature excursion [S20.1].
- **Anti-phased arms** (left forward with left leg): phase sign error in `armSwingPitch`;
  cross-check against the counter-phase law above.
- **Owl head**: gaze compensation without the 2:1 split or with the raw pelvis bounce looks
  mechanical; filter vertical and split yaw ([Pozzo1990](sources.md#pozzo1990) rationale).
- **Pelvis-vs-root double motion**: the interface (§4) separates trajectory root from pelvis
  pose; writing both channels for the same correction doubles it.

## Pitfalls and corrections

- Adding arm swing as an independent oscillation instead of a phase-locked curve — see
  [20.3](../20-biomechanics/kinetic-chains.md) and [diagnosis.md](diagnosis.md).
- Letting two stages write pelvis translation — the stage table is the contract.
- Assuming `omega0` or COM values without the character's own mass table — Alex and Bri differ
  ([S2.1], [S2.2]); always re-derive from the `CharacterSpec`.
- Full symptom table: [diagnosis.md](diagnosis.md).
