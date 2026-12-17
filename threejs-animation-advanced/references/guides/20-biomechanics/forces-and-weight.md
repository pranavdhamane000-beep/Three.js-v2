[Package index](../index-human-19-21.md) · [Guide 20: Biomechanics](index.md)

# 20.2 · Forces and weight — ground reactions, impulse, friction and plausible load

**Guide 20 · Topic 2** · File `forces-and-weight.md`

**Read when** a shot needs weight to *feel* real — braking distances, impact peaks, friction limits, load sharing between feet — or when you must decide what a pose/trajectory can and cannot tell you about forces.
**Required inputs** [../interface-human-19-21.md](../interface-human-19-21.md) (§1 gravity, §5 `CharacterSpec`, §9 tick conventions); segment masses and COM from [segment-mechanics.md](segment-mechanics.md); transition curves from [trajectory-design.md](trajectory-design.md).
**Expected outputs** impulse/GRF/friction estimators for any character and speed; a decision list of which quantities are inferable from kinematics; weight-cue parameters (peak BW, COM drop, braking distance) to hand to [dynamic-recovery.md](dynamic-recovery.md), [movement-quality.md](movement-quality.md) and [../19-full-body-ik/balance-control.md](../19-full-body-ik/balance-control.md).
**Prerequisites** [segment-mechanics.md](segment-mechanics.md) · **Related** [trajectory-design.md](trajectory-design.md), [dynamic-recovery.md](dynamic-recovery.md), [../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md), [../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md) · **Revision notes** [scope and corrections](../motion-integration.md)

## Contents

1. [Ground reactions, centre of pressure and the GRF shape](#ground-reactions-centre-of-pressure-and-the-grf-shape)
2. [Symbol table](#symbol-table)
3. [Gravity, impulse and the load-transfer loop](#gravity-impulse-and-the-load-transfer-loop)
4. [Friction — the hard ceiling on every acceleration](#friction--the-hard-ceiling-on-every-acceleration)
5. [Joint moments, work and inertia](#joint-moments-work-and-inertia)
6. [Kinematic animation versus force-based simulation](#kinematic-animation-versus-force-based-simulation)
7. [What a pose or trajectory CANNOT uniquely tell you](#what-a-pose-or-trajectory-cannot-uniquely-tell-you)
8. [Practical approximations for plausible weight](#practical-approximations-for-plausible-weight)
9. [Algorithm — auditing an authored move for plausible weight](#algorithm--auditing-an-authored-move-for-plausible-weight)
10. [Reference implementation](#reference-implementation)
11. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
12. [Pitfalls and corrections](#pitfalls-and-corrections)

## Ground reactions, centre of pressure and the GRF shape

A standing or moving human interacts with the world through **ground reaction forces** (GRF):
one resultant force per foot plus the **centre of pressure** (CoP), the point on the sole where
the resultant acts. The vertical GRF component `Fz` during walking is not a flat `M·g`; it has
two humps and a valley. The package quotes the literature shape as typical values:

- first and second peaks `1.10–1.20 BW`, mid-stance valley `0.70 BW` ([S20.4], attributed to
  [Winter2009](sources.md#winter2009) for background. Running curves vary with strike pattern and need a separate profile.)

- fore–aft (braking/propulsion) peaks `0.15–0.25 BW` ([S20.4], [Winter2009](sources.md#winter2009));
- the stance duty factor (fraction of the cycle each foot is loaded) is 0.62 for the reference
  walk. Under bilateral symmetry the mean per foot during stance is **1/(2×0.62) ≈ 0.8065 BW** [S20.3].

`BW` means "body weights": `1 BW = M·g`. Alex weighs `70 × 9.81 = 686.7 N`, Bri
`55 × 9.81 = 539.6 N`. Faster locomotion raises peak forces, not leg-swing speed — faster top
running speeds are achieved with greater ground forces, not more rapid leg movements
[Weyand2000](sources.md#weyand2000). That observation is the licence for treating GRF peaks as the primary *speed
cue* in [biomechanics-study.md](biomechanics-study.md).

Force flow, whole body (each arrow is a force the previous element exerts on the next):

```text
ground ──GRF (CoP)──> foot ──joint forces──> shank ──> thigh ──> pelvis ──> trunk/head/arms
   ^                                                                              |
   └──────────── gravity acts on every segment's mass simultaneously ─────────────┘
```

In plain language: the ground pushes the foot, the foot pushes up the chain, gravity pulls
everything down, and the COM acceleration is the sum of it all.

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `M` | total body mass | kg |
| `g` | gravitational acceleration (9.81, interface §1) | m/s² |
| `W` | weight, `M·g` | N |
| `BW` | body-weight unit, `M·g` | N |
| Fz, Fx, Fy | Force-plate notation here only. Map vertical to world +Y, forward to +Z and left to +X at rest. Rotate horizontal components with heading. | N |
| `CoP`, `x_cop` | centre of pressure position | m |
| `J` | impulse, `∫F dt` | N·s |
| `p` | linear momentum, `M·v` | kg·m/s |
| `μ` | Coulomb friction coefficient | – |
| `a` | horizontal COM acceleration | m/s² |
| `τ_j` | joint moment | N·m |
| `E_k` | translational kinetic energy, `½Mv²` | J |
| `duty` | stance duty factor (fraction of cycle in stance) | – |
| `T_c` | gait cycle duration | s |

## Gravity, impulse and the load-transfer loop

**Impulse–momentum theorem**: `J = Δp`. Over one gait cycle the vertical GRF must exactly
cancel gravity if vertical velocity repeats. Equality of height alone is insufficient. Integrate the **sum** of both ground reactions.

`J_vertical(per cycle) = M · g · T_c`

For Alex at the reference walk (`T_c = 1.0811 s`, [S9.1]): `70 × 9.81 × 1.0811 = 742.4 N·s`
([S20.3]). Each foot therefore delivers `≈ 371 N·s` per step, and because each foot is in
stance for 0.62 × 1.0811 ≈ 0.6703 s, one foot averages about 371.2/0.6703 ≈ **554 N**, or **0.8065 BW**. Mean force across both feet over the complete cycle is 1 BW. For unequal shares use J_i = s_i MgT and mean_i/BW = s_i/d_i, with shares summing to one. Swing contributes zero. A time-varying force split during double support still has to respect the total impulse.

**Load transfer in double support.** With both feet planted, the CoP can travel continuously
from one sole to the other; the split between feet is a choice the animation makes (weight
shift), not something geometry dictates. The reach study [S15.1] uses the package's working
estimates: shifting the pelvis 0.08 m moves the COM `0.08 × 0.9 = 0.0720 m` (the 0.9 factor is
an engineering default for how much of pelvis motion the COM follows), and the double-support
footprint half-width is `footHalfWidth + hipHalfWidth = 0.050 + 0.095 = 0.145 m` for Alex
([S15.1]). Loading response mechanics — how the leading leg accepts weight — are phased in
[kinetic-chains.md](kinetic-chains.md).

**Impulse in the horizontal direction.** To stop from speed `v`, the ground must supply
`J_h = M·v` of braking impulse. Alex stopping from the 1.30 m/s walk needs `70 × 1.30 = 91 N·s`
— the same number as the walking momentum in [segment-mechanics.md](segment-mechanics.md). If
that impulse is spread over a 0.50 s braking window ([S12.4]), mean horizontal force is
`182 N = 0.265 BW`; if it is spread over the sharper 0.5g stop of [S13.1] (0.2650 s), mean
force is `343.4 N = 0.5 BW`.

## Friction — the hard ceiling on every acceleration

Coulomb's model caps horizontal force at `|F_h| ≤ μ·Fz` (engineering default for animation;
real soles and surfaces vary). Any desired COM acceleration `a` therefore requires

`μ_required = a / g`

The package quotes exactly this for its two standard stops: braking at `0.5g` requires
`μ ≥ 0.5`, and the run stop at `0.7g` requires `μ ≥ 0.7` ([S13.1]). Consequences worth
enforcing in code:

- A "sudden stop" authored with `a = 1.2g` on a floor with `μ = 0.6` is physically impossible —
  the character must slip or take recovery steps ([dynamic-recovery.md](dynamic-recovery.md)).
- Landing is the same problem in the vertical/lateral plane: absorbing a 0.30 m drop in 0.15 s
  ([S12.5]) demands a mean deceleration of `1.6487 g`, so the *floor* must supply
  `M(g + a) = 70 × (9.81 + 16.17) = 1818.7 N = 2.65 BW` of mean vertical force during
  absorption — which is exactly why knees bend: bending extends the absorption window and
  divides the peak.
- Ice, wet floors and gravel: drop `μ` in the spec (0.1–0.4 are common artistic-default ranges)
  and every braking distance and capture step recomputes from the same formulas.

## Joint moments, work and inertia

**Joint moment** `τ_j = r × F`: the muscle-generated torque that a joint must produce given the
forces distal to it. Two illustrative examples:

- Trunk (hip strategy): shifting the CoP 0.10 m ahead of the COM produces
  `τ = 0.10 × 686.7 = 68.67 N·m`, accelerating the trunk at `θ̈ = 23.95 rad/s²` about the hip
  ([S3.3], inertias from [segment-mechanics.md](segment-mechanics.md)). Inverse dynamics is the
  discipline that computes such moments bottom-up; we use it here only as a plausibility gate.
- Ankle during braking: with `F_h = 343.4 N` applied near the sole and the ankle joint
  `0.075 m` above it (`ankleToSoleM`, [S1.1]), the braking force alone produces a
  `343.4 × 0.075 = 25.8 N·m` ankle moment, in addition to the vertical-load moments — the
  reason the stance leg *must* lean and the heel stays down during braking
  ([../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md) owns the
  roll geometry).

**Work and energy**: translational kinetic energy `E_k = ½Mv²`. Alex carries
`½·70·1.30² = 59.1 J` at the reference walk, `35.0 J` at 1.00 m/s, `68.6 J` at 1.40 m/s
([S16] speeds) and `358.4 J` at the 3.20 m/s run [S9.3]. A stop converts all of it into work
against the ground (mostly heat in muscle, visually into forward COM travel + a settling
motion). A 0.30 m drop arrives with `½·70·(2.4261)² = 206.0 J` to absorb ([S12.5] impact speed
2.4261 m/s). These energies set the *scale* of the follow-through and settling motions that
[movement-quality.md](movement-quality.md) choreographs.

**Inertia**: `F = M·a` ties every acceleration to a force a viewer subconsciously checks. A
head that snaps sideways with no trunk lean, or a stop with no forward COM travel, breaks the
`F = ma` contract even if the pose is photoreal. The five cannot-infer items below include
this: from the trajectory alone you cannot tell whether `a` was produced by muscle, by a push,
or by nothing (float).

## Kinematic animation versus force-based simulation

The package separates the two regimes and never mixes their responsibilities:

| Aspect | Kinematic animation (package default) | Force-based simulation (opt-in, [20.6]) |
| --- | --- | --- |
| Input | intent, timing, phase, curves | initial state + forces + integrator |
| COM path | authored directly (min-jerk etc.) | emerges from `M·a = ΣF` |
| Contacts | constraints solved by IK ([../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md)) | solved by collision + friction models |
| Determinism | exact per frame (interface §9) | needs fixed 1/120 s ticks (interface §9) |
| Weight cues | injected via formulas of this file | computed, but tuning-hungry |
| Failure mode | plausible-but-frozen motion | jitter, drift, instability |

The package's principal route is kinematic, with *plausible* dynamics injected from this file's
formulas: impulse totals, friction caps, peak BW, absorption windows. Full force-based
simulation is warranted only for genuine perturbation cascades — see
[dynamic-recovery.md](dynamic-recovery.md) §"when simulation is warranted".

## What a pose or trajectory CANNOT uniquely tell you

This is the list to quote whenever someone asks the solver to "just derive the forces from the
animation". Given a perfect full-body trajectory `q(t)` and nothing else:

1. **Ground reaction force per contact.** Only the *net* external force is constrained by the
   COM (`ΣF = M·a_com − M·g`, and even that needs masses from [segment-mechanics.md](segment-mechanics.md)).
   Its distribution across contacts is not.
2. **Centre of pressure.** Infinitely many CoP histories produce the same COM path; CoP is a
   force-side quantity ([Hof2005](sources.md#hof2005) builds balance conditions on it precisely because it is not
   kinematics).
3. **Per-contact force split** in double support or hand-and-feet contact: statically
   indeterminate without a compliance/contact model.
4. **Joint moments.** Inverse dynamics needs the GRF *and* segment accelerations; with contact
   forces unknown, every joint moment is unknown.
5. **Muscle activation, effort, intent.** Redundant muscles make even a solved moment
   non-unique; "effort" never appears in kinematics (same path, ten different efforts).
6. **Mass distribution.** A pose carries no masses; a skinny and a heavy character can share a
   trajectory.
7. **Friction coefficient `μ`.** Observed motion gives only a lower bound (`μ ≥ a/g` for the
   starest observed acceleration).
8. **Voluntary versus perturbed.** A stumble and an intentional lunge can be the same curve.
9. **Internal load transfer.** Internal forces cancel in whole-body dynamics; who "bears the
   load" is invisible at COM level.

What *can* be bounded from kinematics (engineering-default reasoning, not simulation): required
friction (item 7's bound), minimum impulse over a window (`Δp`), the impossibility of a
claimed acceleration if it exceeds `μg`, and COM-height-derived thresholds
(`ω₀ = √(g/z_com)` in [dynamic-recovery.md](dynamic-recovery.md)). Everything beyond that is
authored, not inferred — and should be labelled as such in code.

## Practical approximations for plausible weight

The package's standing recipes, all reproducible from worked example:

1. **Cycle impulse closure** ([S20.3]): draw any `Fz(t)` per foot; enforce
   ∫(FzL + FzR) dt = MgT per steady cycle, with each integral MgT/2 for a symmetric gait. Normalize each stance curve by its own area. An illustrative two-hump shape
   with peaks `1.10–1.20 BW` and valley `0.70 BW` ([S20.4]) reads "human"; a flat `1.0 BW`
   reads "robot" — this contrast is quantified in [biomechanics-study.md](biomechanics-study.md).
2. **Stop by distance or by step** ([S13.1]): in-stance braking at `0.5g` covers
   `v²/(2·0.5g) = 0.1723 m` in `0.2650 s` from the 1.30 m/s walk; a capture step needs
   `v/ω₀ + 0.05 = 0.4637 m` of foot placement. Both are legitimate stops; mix them (brake
   first, then a short settling step) for the most natural look — the split is an artistic
   default.
3. **Run stop cascade** ([S13.2], [S13.3]): from 3.20 m/s, a `0.7g` stop needs `0.7456 m` and
   `0.4660 s`; the stepwise route bleeds speed 45% per step (`3.20 → 1.76 → 0.968 → 0.5324`)
   with per-step braking distances `0.5201 / 0.1573 / 0.0476 m`. Cascade stops look like
   humans because each step is individually plausible.
4. **Landing absorption** ([S12.5]): from a 0.30 m drop absorbed in 0.15 s: impact speed
   `2.4261 m/s`, mean decel `16.1741 m/s² = 1.6487 g`, COM drop while absorbing
   `v·T/2 = 0.1820 m`. With a triangular force assumption (engineering default), the peak
   `Fz = M·(g + 2·a_mean) = 70 × 42.16 = 2951 N = 4.30 BW`. Bend the knees enough that the
   COM actually drops 0.18 m, or the numbers lie.
5. **First step**. A 0.32 m advance over 0.8 s gives mean speed 0.40 m/s. This alone does not determine the final speed. From rest to 1.30 m/s the impulse is 91 N·s, averaging 113.75 N over 0.8 s.

**Worked example — one stop, three honest routes.** Alex, walking 1.30 m/s, decides to stop:

- Route A (in-stance brake): `a = 0.5g`, `d = v²/(2a) = 0.1723 m`, `t = 0.2650 s`, `μ = 0.5`
  ([S13.1]). Mean force 0.5 BW. Check the required CoP independently, since friction alone does not establish balance.
- Route B (capture step): place the foot at `v/ω₀ + 0.05 = 0.4137 + 0.05 = 0.4637 m`
  ([S13.1], ω₀ from [S3.1]). The step "catches" the XCoM (see
  [dynamic-recovery.md](dynamic-recovery.md)); costs 0.4637 m of forward travel in one stride.
- Route C (soft brake): constant decel `1.30/0.50 = 2.6 m/s²` over `0.50 s` covering
  `0.325 m` ([S12.4]) — the gentlest, used when the shot wants a relaxed stop.

The force histories of A and C supply 91 N·s. B is a placement estimate. It still requires a feasible landing and braking force history.

## Algorithm — auditing an authored move for plausible weight

Run this checklist on any transition before it is animated; every step uses a formula already
derived above, so it transfers to new characters and speeds:

1. Use the velocity change, e.g. 70 × 1.30 = 91 N·s from rest.
2. Over 0.8 s mean horizontal force is 113.75 N or about 0.166 BW.

3. **Friction gate**: `μ_required = a/g` must not exceed the floor's `μ` ([S13.1] rows: 0.5 and
   0.7 for the package's two standard stops). If it does, lengthen `T` or schedule recovery
   steps ([dynamic-recovery.md](dynamic-recovery.md)).
4. Sum vertical forces from both feet before integrating over the cycle. Use MgT only for periodic vertical momentum.

5. **Landing/absorption check**: for impacts, require the COM to actually travel the
   `v·T/2` absorption distance ([S12.5]: 0.1820 m) inside the pose plan.
6. **Record the numbers** next to the curve so review can audit them (the [Sn.k] anchors make
   this reproducible for both reference characters).

## Reference implementation

Pure JavaScript, no dependencies; illustrates the [S12]/[S13]/[S20] rows for the
reference characters. Consumed by [dynamic-recovery.md](dynamic-recovery.md) (which adds the
XCoM strategy logic) and by shot-tooling that validates authored timing.

```javascript
// plausibleLoad.js — ES2015+ module. Weight-cue estimators for kinematic animation.
// All formulas and worked example rows: forces-and-weight.md; no Three.js objects required.

export const G_EARTH = 9.81; // interface-human-19-21.md section 1

// Coulomb friction gate: is the authored acceleration affordable on this floor?
export function frictionRequired(accelMps2) {
  return accelMps2 / G_EARTH;                       // mu_required = a / g  ([S13.1])
}

// In-stance braking stop ([S13.1] walk->stop rows: 0.5g gives 0.1723 m / 0.2650 s).
export function brakeStop(massKg, v, decelG = 0.5) {
  const a = decelG * G_EARTH;
  return { decelMps2: a, distanceM: (v * v) / (2 * a),   // d = v^2 / (2a)
           timeS: v / a,                                 // t = v / a
           muRequired: decelG,                           // mu = a/g = decelG
           horizontalForceN: massKg * a,                 // F = m a
           horizontalForceBW: massKg * a / (massKg * G_EARTH) };
}

// Capture-step distance for stopping via foot placement ([S13.1] capture row 0.4637 m).
// comHeight is the standing COM height from segment-mechanics.md ([S2.1] = 0.9936 for Alex).
export function captureStep(v, comHeightM, marginM = 0.05) {
  const omega0 = Math.sqrt(G_EARTH / comHeightM);      // omega0 = sqrt(g/z) ([S3.1])
  return { omega0Rps: omega0, xcomAheadM: v / omega0, stepM: v / omega0 + marginM };
}

// Landing absorption ([S12.5]: drop 0.30 m in 0.15 s -> 2.4261 m/s, 1.6487 g, 0.1820 m).
export function landingAbsorption(massKg, dropM, absorbTimeS) {
  const v = Math.sqrt(2 * G_EARTH * dropM);            // impact speed
  const aMean = v / absorbTimeS;                       // constant-decel mean
  const weightN = massKg * G_EARTH;
  return { impactSpeedMps: v,
           meanDecelMps2: aMean, meanDecelG: aMean / G_EARTH,
           comDropM: (v * absorbTimeS) / 2,            // d = v*T/2
           meanFzBW: (weightN + massKg * aMean) / weightN,
           // engineering default: triangular force profile doubles the mean deceleration
           peakFzBWTriangular: (weightN + massKg * 2 * aMean) / weightN };
}

// Vertical impulse closure per gait cycle ([S20.3]: 70 kg, T=1.0811 s -> 742.4 N s).
export function cycleVerticalImpulse(massKg, cycleTimeS) {
  return massKg * G_EARTH * cycleTimeS;                // J = M g T
}

// One side only. Validate the sum of the shares in the caller.
export function meanStanceLoadBW(dutyFactor, impulseShare=0.5) {
  if (!(dutyFactor>0 && dutyFactor<=1 && impulseShare>=0 && impulseShare<=1))
    throw new RangeError('duty or impulse share');
  return impulseShare/dutyFactor;
}

```

Illustrative calculation: `brakeStop(70, 1.30)` → 0.1723 m, 0.2650 s, μ 0.5 ([S13.1]);
`captureStep(1.30, 0.9936)` → 0.4637 m ([S13.1]); `landingAbsorption(70, 0.30, 0.15)` →
2.4261 m/s, 1.6487 g, 0.1820 m ([S12.5]); `cycleVerticalImpulse(70, 1.0811)` → 742.4 N·s,
meanStanceLoadBW(0.62) ≈ 0.8065 BW ([S20.3]).

## Degeneracies and visible artifacts

- **Impulse closure**. A constant 1 BW per foot for 62% of a cycle supplies 1.24 times the required impulse. A flat total of 1 BW closes impulse but gives no vertical acceleration.

- **Friction-cheating**: authored stops whose `μ_required` exceeds the floor's stated `μ`
  produce the classic "ice-skatey stop". Either lengthen the braking window or schedule
  recovery steps ([dynamic-recovery.md](dynamic-recovery.md)).
- **Absorption without COM drop**: quoting a landing peak of 4.30 BW while the pelvis drops
  only a few centimetres contradicts `d = v·T/2 = 0.1820 m` ([S12.5]); the pelvis *must*
  travel that distance during the absorption window.
- **Weightless limbs**: limbs animated on the same timing as the trunk read as massless;
  overlap/passive lag (passive lag in [movement-quality.md](movement-quality.md)) is the
  remedy, not heavier curves.
- **Double-support coin toss**: leaving the two-feet force split at 50/50 through the whole
  double support reads as balance-machine; ramp it with the weight-shift curve from
  [trajectory-design.md](trajectory-design.md).

## Pitfalls and corrections

- Never present the [S20.4] "typical" GRF peaks as exact individual values — they are
  literature ranges ([Winter2009](sources.md#winter2009)); individual ground contacts vary more than the table
  ([CavanaghLafortune1980](sources.md#cavanaghlafortune1980)).
- Do not compute joint moments from a pose alone (see the cannot-infer list); if a moment
  estimate is needed, author the force side explicitly and say so in the code.
- Do not use `μ` from one surface for another; keep it in scene/material data, not in the
  character spec.
- Impulse check is per *cycle*: hand-authored one-off steps still need `Δp = M·Δv` honesty for
  their own window — reuse `brakeStop`/`captureStep` rather than eyeballing.
- Symptom-side fixes ("stops look glued", "landing hits like a rock", "weight never shifts")
  are indexed in [diagnosis.md](diagnosis.md); the deeper recovery machinery is
  [dynamic-recovery.md](dynamic-recovery.md), and the solver-side contact accounting is
  [../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md).
