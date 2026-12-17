[Package index](../index-human-19-21.md) · [Guide 21: Locomotion](index.md)

# 21.7 · Control methods — seven ways to make legs walk, and which one ships

**Guide 21 · Topic 7** · File `control-methods.md`

**Read when** you must choose a locomotion architecture (or defend the choice): what each method needs as input, what data it requires, what it costs at runtime, what it cannot do — and what the fully procedural, non-trained fallback produces.
**Required inputs** [Shared interface](../interface-human-19-21.md) (body specs, time conventions); the phase machine [21.1](gait-and-phase.md); the planner [21.2](trajectory-and-footsteps.md).
**Expected outputs** a method-by-method comparison (inputs, data, runtime cost, limits); the reference route (phase curves + LIPM stepping + IK constraints) with worked capture-point numbers; an explicit list of what is impossible without motion or training data; the complete `lipm-stepping.js` listing.
**Prerequisites** [21.1](gait-and-phase.md) · **Related** [19.6 balance](../19-full-body-ik/balance-control.md) · [20.6 dynamic recovery](../20-biomechanics/dynamic-recovery.md) · [21.8](deterministic-evaluation.md) · **Revision notes** [scope and corrections](../motion-integration.md)

## Contents

1. [What the control method must produce](#what-the-control-method-must-produce)
2. [Symbol table](#symbol-table)
3. [Method profiles](#method-profiles)
4. [Comparison table](#comparison-table)
5. [The reference route: phase curves + LIPM stepping + IK constraints](#the-reference-route-phase-curves--lipm-stepping--ik-constraints)
6. [What cannot be reproduced without motion or training data](#what-cannot-be-reproduced-without-motion-or-training-data)
7. [Complete listing: `lipm-stepping.js`](#complete-listing-lipm-steppingjs)
8. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
9. [Pitfalls and corrections](#pitfalls-and-corrections)

## What the control method must produce

Whatever the architecture, its per-frame duty is identical: given intent (path, speed), body
spec, terrain and current contacts, produce (a) footfall schedule, (b) root/pelvis trajectory,
(c) joint targets satisfying contacts and limits, and (d) diagnostics. Methods differ in where
those four outputs come from — measured data, learned weights, optimization, or closed-form
mechanics — and that decides licensing, determinism and runtime cost.

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `z_com` | COM height above ground (inverted-pendulum length) | m |
| `ω₀ = √(g/z_com)` | pendulum natural frequency | rad/s |
| `x`, `ẋ` | COM horizontal position / velocity | m, m/s |
| `ξ = x + ẋ/ω₀` | extrapolated center of mass (XCoM) / capture point | m |
| `s_cap` | capture step length | m |
| `τ_preview` | preview-control horizon | s |
| `k_warp` | phase/stride warp gain (PFNN/MM context) | – |

## Method profiles

### Procedural phase curves (the package's base layer)

- **Applicability**: any shot where timing is authorable; the [21.1](gait-and-phase.md) clock
  plus Guide 20 curve generators ([20.4](../20-biomechanics/trajectory-design.md)).
- **Inputs**: speed, step length or cadence, phase fractions, character spec. **Data**: none —
  fractions come from literature ranges ([PerryBurnfield2010](sources.md#perryburnfield2010), [Winter2009](sources.md#winter2009)) labelled typical.
- **Runtime cost**: negligible (closed-form curves). **Limits**: no individual style, no
  reactive balance unless the LIPM/capture layer is added; micro-variation must be authored
  (seeded, [20.5](../20-biomechanics/movement-quality.md)).

### Central pattern generators (CPG)

- **Applicability**: coupled oscillator control of joints; historically the neuro-mechanical
  model of locomotion ([Taga1991](sources.md#taga1991): neural oscillators generating bipedal locomotion in an
  unpredictable environment; review: [Ijspeert2008](sources.md#ijspeert2008)).
- **Inputs**: oscillator parameters (frequencies, coupling gains), reflex couplings to
  feedback. **Data**: parameter sets are usually tuned per gait; transferable sets are
  research artifacts, not published tables this package can quote.
- **Runtime cost**: trivial O(joints) per step. **Limits**: parameter tuning is opaque;
  footfall placement is emergent, so precise path following (the [S10] turn) is hard to
  guarantee; determinism across engines is delicate (integration order matters).

### Linear inverted pendulum (LIPM) and its descendants

- **Applicability**: footstep placement and COM trajectory on flat/slowly-varying ground. The
  canonical control formulation is preview control of ZMP ([Kajita2003](sources.md#kajita2003)); the ZMP concept
  itself is [Vukobratovic2004](sources.md#vukobratovic2004); the stability condition XCoM/CoP is [Hof2005](sources.md#hof2005); capture-point
  stepping is [Pratt2006](sources.md#pratt2006); the divergent component of motion generalizes it
  ([Englsberger2015](sources.md#englsberger2015)).
- **Inputs**: COM height `z_com`, current COM state, desired speed. **Data**: none.
- **Runtime cost**: O(1) per tick; preview control adds a horizon (tens of samples).
- **Limits**: point-foot, constant-height COM assumption; knee/ankle detail and vertical COM
  motion are outside the model (they come from the phase curves, [21.5](whole-body-gait.md)).
  The minimal-control limit of walking mechanics — stability from body geometry alone — is
  passive dynamic walking [McGeer1990](sources.md#mcgeer1990); LIPM control is what you add on top of that insight
  when a path must be followed exactly.

### Spring-loaded inverted pendulum (SLIP)

- **Applicability**: running and hopping dynamics — the spring-mass model explains walking
  *and* running with compliant legs ([Geyer2006](sources.md#geyer2006); the model itself [Blickhan1989](sources.md#blickhan1989)).
- **Inputs**: leg stiffness, touchdown angle, energy per step. **Data**: stiffness values are
  population estimates; per-character stiffness needs fitting.
- **Runtime cost**: O(1) per tick but requires numeric integration (fixed 1/120 s ticks,
  interface §9). **Limits**: no active path control without an outer loop; landing scatter
  grows with speed; combining with exact footfall targets (the [S10] schedule) needs a hybrid
  controller where an outer layer decides footfalls and SLIP shapes the stance dynamics.

### Motion matching

- **Applicability**: database-driven locomotion for games; pick the best-matching clip frame
  each eval ([Clavet2016](sources.md#clavet2016), [Zadziuk2016](sources.md#zadziuk2016); early pose-search roots: [Kovar2002](sources.md#kovar2002) motion graphs;
  production summary [ButtnerClavet2015](sources.md#buttnerclavet2015)).
- **Inputs**: animation database with footfall annotations, trajectory features (position,
  velocity, pose). **Data**: required — minutes of locomotion capture per style; footfall
  tags for contact-accurate transitions.
- **Runtime cost**: pose search per frame (linear over the database; KD-tree or cached
  candidates mitigate). **Limits**: cannot produce motion absent from the database; memory
  footprint; determinism depends on search tie-breaking; no new body proportions without
  re-capture or retargeting.

### Phase-functioned neural networks (PFNN) and learned motion matching

- **Applicability**: dense, style-rich locomotion from user input; PFNN conditions joint
  rotations on a phase variable ([Holden2017](sources.md#holden2017)); learned motion matching compresses the
  database into trained projections ([Holden2020](sources.md#holden2020)).
- **Inputs**: user trajectory, terrain heights, phase. **Data**: required — trained on
  phase-labeled mocap ([Holden2017](sources.md#holden2017)); Learned Motion Matching trains on the same kind of
  database ([Holden2020](sources.md#holden2020)).
- **Runtime cost**: one or a few small network evaluations per frame (PFNN's phase-gated
  weights keep it cheap); learned MM is designed for real time.
- **Limits**: needs training infrastructure and weights files; black-box failure modes; exact
  reproducibility across devices requires fixed precision and deterministic inference;
  retraining per significant body change.

### Trajectory optimization and physics-based control

- **Applicability**: offline hero shots; contact-invariant optimization discovers behaviors
  from objectives ([Mordatch2012](sources.md#mordatch2012)); physics-based character control from reference motion
  ([Peng2018](sources.md#peng2018) DeepMimic; needs reference clips + a physics engine).
- **Inputs**: objective functions, contact schedule candidates, full body model. **Data**:
  DeepMimic requires reference motion clips; CIO requires only objectives but heavy
  optimization software.
- **Runtime cost**: minutes-to-hours offline; not per-frame runtime in production engines.
  **Limits**: solver tuning per behavior; contact schedules must be seeded sensibly (the
  [S10] schedule is exactly the kind of seed it needs).

### SIMBICON-style hand-tuned controllers

- **Applicability**: balance-first finite-state controllers with PD tracking
  ([Yin2007](sources.md#yin2007) SIMBICON: simple biped locomotion control with stance/swing target poses and
  stepping for balance). Robustness for interactive demos without data.
- **Inputs**: state-machine target poses, PD gains. **Data**: none, but gains are hand-tuned.
- **Runtime cost**: small. **Limits**: style is machine-like without heavy tuning; the
  state machine must be re-tuned per body.

## Comparison table

| Method | Data required | Runtime (per frame) | Determinism | Best for | Cannot do |
| --- | --- | --- | --- | --- | --- |
| Phase curves | none | O(curves) | exact | authored timing, any body | reactive stepping alone |
| CPG | tuned oscillator params | O(joints) | integration-dependent | research, emergent gait | exact footfall targets |
| LIPM | none | O(1) | exact | footfall placement, stop/turn | vertical COM, foot detail |
| SLIP | fitted stiffness | O(1) + integration | integration-dependent | running feel | precise path following alone |
| Motion matching | mocap database + tags | search (ms) | tie-break dependent | rich style, games | motion not in database |
| PFNN | phase-labeled mocap, training | small NN eval | fixed-precision only | dense interactive style | no-weights environments |
| Learned MM | mocap database, training | small NN eval | fixed-precision only | AAA-scale style libraries | no-weights environments |
| Trajectory opt. | objectives (+clips for RL) | offline | solver-dependent | hero shots, discovery | interactive runtime |
| SIMBICON | hand-tuned gains | small | exact-ish | interactive robustness | natural style out of the box |

## The reference route: phase curves + LIPM stepping + IK constraints

The package's principal route is fully procedural and needs **no** meshes, rigs, clips, mocap,
paid plugins, remote inference or pretrained models:

1. **Phase curves** ([21.1](gait-and-phase.md)): closed-form cycle timing and phase windows;
  Guide 20 curve generators shape joints ([20.3](../20-biomechanics/kinetic-chains.md),
  [20.4](../20-biomechanics/trajectory-design.md)).
2. **LIPM stepping** (this file): decides *where* footfalls go and *when* to stop or recover.
  ω₀ = √(g/z_com): Alex 3.1421 rad/s (z = 0.9936 m [S3.1]), Bri 3.2758 rad/s (z = 0.9142 m
  [S3.1]); XCoM = x + ẋ/ω₀ ([Hof2005](sources.md#hof2005)); capture step = XCoM + 0.05 m margin [S3.1].
  Preview control ([Kajita2003](sources.md#kajita2003)) is the analytical upgrade when smooth ZMP tracking matters;
  DCM ([Englsberger2015](sources.md#englsberger2015)) is the modern formulation of the same divergent mode.
3. **IK constraints** (Guide 19): the solved whole-body layer — analytic two-bone limbs
  ([19.2](../19-full-body-ik/limb-solvers.md); classical limb-IK theory [Tolani2000](sources.md#tolani2000)), damped
  least-squares chains where analytic IK ends ([19.3](../19-full-body-ik/jacobian-solvers.md);
  [Buss2004](sources.md#buss2004)), FABRIK as an alternative for long chains ([Aristidou2011](sources.md#aristidou2011)), multi-effector
  priorities ([19.4](../19-full-body-ik/multi-effector-ik.md)), contact semantics
  ([19.5](../19-full-body-ik/contacts.md)), balance escalation
  ([19.6](../19-full-body-ik/balance-control.md)).

Worked capture numbers (all as examples or directly derivable from [S3], [S13], [S14]):
stopping from 1.30 m/s: XCoM offset 0.4137 m [S13.1], capture step 0.4637 m [S13.1]; from
0.60 m/s: XCoM 0.1910 m [S3.1], capture 0.2410 m (derived); a 0.5 m/s push jumps XCoM by
0.1591 m with capture estimate 0.2091 m [S14]. The illustrative mild-reaction cue extends to 0.5704 m/s
[S3.2]. Use the [actual support geometry](../19-full-body-ik/balance-control.md) for feasibility. The procedural approach supplies plausible timing cues. Contact, dynamic balance and style still depend on the actor, path and solver.

## What cannot be reproduced without motion or training data

Be explicit with stakeholders; the procedural route does **not** reproduce:

1. **Individual idiosyncratic style** — a specific person's asymmetric coordination, favorite
   arm carriage, gait signature; that is definitionally motion data (motion matching,
   [Clavet2016](sources.md#clavet2016); style-from-data IK, [Grochow2004](sources.md#grochow2004)).
2. **Learned secondary dynamics** — soft-tissue jiggle, cloth-like response of the body,
   fine heel-pad compression timing; PFNN-class systems learn some of it from mocap
   ([Holden2017](sources.md#holden2017)), learned MM continues it ([Holden2020](sources.md#holden2020)).
3. **Emergent discovered behaviors** — novel recoveries, unusual contact strategies; these
   come from optimization ([Mordatch2012](sources.md#mordatch2012)) or RL ([Peng2018](sources.md#peng2018)), not closed-form curves.
4. **Population-calibrated force/timing statistics** — e.g. speed-dependent GRF peaks
   (1.10–1.20 BW typical rows [S16.1, S16.2], [Winter2009](sources.md#winter2009)) are literature values; a
   data-free pipeline can match the *shape* but must label such numbers as attributed
   ranges, not measured outputs.
5. **Exact film-quality micro-timing** — the 60–70° total foot-roll sweep marked typical in
   [S8] and similar "typical" rows are ranges; matching footage frame-for-frame requires
   reference data.

Everything else in this guide — phase timing ([S9]), turn footfalls ([S10]), stairs ([S11]),
braking ([S13]), schedules ([S17]), platform footfalls ([S18]) — is closed-form arithmetic
from the interface specs and reproducible without any dataset.

## Complete listing: `lipm-stepping.js`

```js
// lipm-stepping.js — LIPM capture-point stepping policy (no data, no training).
// Educational listing for Guide 21.7. Pure scalar math; no THREE needed.

const G = 9.81; // m/s^2, standard Earth example (interface section 1)

/** Inverted-pendulum natural frequency omega0 = sqrt(g / z_com) [rad/s]. */
export function omega0(zCom, g = G) { return Math.sqrt(g / zCom); }

/** Capture point / XCoM: xi = x + xdot / omega0 [m] [Hof2005]. */
export function capturePoint(x, xdot, w0) { return x + xdot / w0; }

/** Capture step to stop from the current state, foot at XCoM + margin [S3.1]. */
export function captureStepLength(xdot, w0, margin = 0.05) {
  return xdot / w0 + margin;
}

/**
 * Stepping policy: returns the action for the current COM state.
 * thresholds: { ankle: XCoM window, step: XCoM beyond which a step is mandatory }
 * Reference values for Alex: ankle 0.1815 m, step 0.8044 m/s-equivalent [S3.2].
 */
export function steppingPolicy(x, xdot, w0, thresholds) {
  const xi = capturePoint(x, xdot, w0);
  if (xi <= thresholds.ankle) {
    return { action: "hold", xi, captureStep: 0 };
  }
  const s = captureStepLength(xdot, w0, 0.05);
  return { action: "step", xi, captureStep: s };
}

/**
 * Constant-deceleration plan for a commanded stop (used for braking steps).
 * Returns per-step speed sequence: v_k = v0 * r^k with ratio r chosen so the
 * per-step distance fits the stride bound (the [S13.3] pattern uses 0.55).
 */
export function steppedBraking(v0, ratio, steps) {
  const out = [];
  let v = v0;
  for (let k = 0; k < steps; k++) {
    const next = v * ratio;
    out.push({ from: v, to: next, distance: (v * v - next * next) / (2 * 0.7 * G) });
    v = next;
  }
  return out;
}

/** Demo reproducing [S3], [S13], [S14] rows for Alex and Bri. */
export function demo() {
  const lines = [];
  const wA = omega0(0.9936);                       // 3.1421 [S3.1]
  const wB = omega0(0.9142);                       // 3.2758 [S3.1]
  lines.push(`omega0 A ${wA.toFixed(4)}, B ${wB.toFixed(4)} rad/s`);
  lines.push(`XCoM A at 1.30 m/s: ${capturePoint(0, 1.30, wA).toFixed(4)} m`);   // 0.4137
  lines.push(`capture step A at 1.30 m/s: ${captureStepLength(1.30, wA).toFixed(4)} m`); // 0.4637
  lines.push(`capture step A at 0.60 m/s: ${captureStepLength(0.60, wA).toFixed(4)} m`); // 0.2410
  const policy = steppingPolicy(0, 0.5, wA, { ankle: 0.1815 });
  lines.push(`policy at 0.5 m/s push: ${policy.action}, step ${policy.captureStep.toFixed(4)} m`); // 0.2091
  for (const b of steppedBraking(3.20, 0.55, 3)) {
    lines.push(`brake ${b.from.toFixed(4)} -> ${b.to.toFixed(4)} m/s over ${b.distance.toFixed(4)} m`);
  }
  return lines.join("\n");
}
```

`demo()` prints ω₀ for both characters [S3.1], the XCoM/capture rows [S13.1], the [S14] push
policy answer (0.2091 m), and the [S13.3] stepped-braking distances (0.5201 / 0.1573 /
0.0476 m).

## Degeneracies and visible artifacts

- **LIPM against stairs**: the constant-height assumption breaks on risers; on stairs the
  placement policy must use the [21.4](terrain-and-stairs.md) geometry and treat ω₀ per tread
  height, or simply hand placement to the planner there.
- **SLIP scatter**: integrating stance dynamics without touchdown-angle control scatters
  footfalls; keep SLIP for feel layers only in the package route.
- **PFNN determinism**: network inference on GPUs is not bit-reproducible across devices;
  if replay matters ([21.8](deterministic-evaluation.md)), quantize to CPU inference or cache
  the run.
- **Motion-matching loops**: database loops without footfall tags produce drift and skating at
  seams; annotations are not optional ([Clavet2016](sources.md#clavet2016), [ButtnerClavet2015](sources.md#buttnerclavet2015)).

## Pitfalls and corrections

- Citing ZMP/LIPM/DCM interchangeably — they answer different questions ([Vukobratovic2004](sources.md#vukobratovic2004)
  vs [Kajita2003](sources.md#kajita2003) vs [Englsberger2015](sources.md#englsberger2015)); use the right one for the layer.
- Assuming a research method exists in Three.js — none of these are engine features;
  [ThreejsDocs](sources.md#threejsdocs) covers renderer/scene APIs only.
- Shipping the procedural route while silently quoting measured-looking GRF numbers — label
  them ([diagnosis.md](diagnosis.md) "non-reproducible replay" row for the determinism angle).
- Full symptom table: [diagnosis.md](diagnosis.md).
