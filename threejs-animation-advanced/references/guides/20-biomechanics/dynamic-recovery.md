[Package index](../index-human-19-21.md) · [Guide 20: Biomechanics](index.md)

# 20.6 · Dynamic recovery — starts, stops, perturbations and when to simulate

**Guide 20 · Topic 6** · File `dynamic-recovery.md`

**Read when** a character must start from idle, stop on a line, absorb a push or landing, stumble and recover — and you must decide between ankle correction, hip correction, a recovery step, or a real simulation.
**Required inputs** [../interface-human-19-21.md](../interface-human-19-21.md) (§9 tick conventions); COM/ω₀ from [segment-mechanics.md](segment-mechanics.md); impulse/friction limits from [forces-and-weight.md](forces-and-weight.md); contact/step ownership from [../19-full-body-ik/balance-control.md](../19-full-body-ik/balance-control.md) and [../21-locomotion/trajectory-and-footsteps.md](../21-locomotion/trajectory-and-footsteps.md); worked example [S3], [S12]–[S14], [S17].
**Expected outputs** a recovery decision function (ankle / hip / step / multi-step / simulate); capture-step and braking distances for any speed; model-limitation statements for the inverted-pendulum and spring-mass families.
**Prerequisites** [forces-and-weight.md](forces-and-weight.md), [trajectory-design.md](trajectory-design.md) · **Related** [movement-quality.md](movement-quality.md), [biomechanics-study.md](biomechanics-study.md), [../19-full-body-ik/balance-control.md](../19-full-body-ik/balance-control.md) · **Revision notes** [scope and corrections](../motion-integration.md)

## Contents

1. [The linear inverted pendulum and the XCoM condition](#the-linear-inverted-pendulum-and-the-xcom-condition)
2. [Symbol table](#symbol-table)
3. [Strategy windows — ankle, hip, step](#strategy-windows--ankle-hip-step)
4. [The recovery decision ladder](#the-recovery-decision-ladder)
5. [Start](#start)
6. [Stop](#stop)
7. [Sudden turn](#sudden-turn)
8. [Perturbation and stumble recovery](#perturbation-and-stumble-recovery)
9. [Impact absorption](#impact-absorption)
10. [Limitations of the inverted-pendulum and spring-mass models](#limitations-of-the-inverted-pendulum-and-spring-mass-models)
11. [When a recovery step is necessary — and when simulation is warranted](#when-a-recovery-step-is-necessary--and-when-simulation-is-warranted)
12. [Reference implementation](#reference-implementation)
13. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
14. [Pitfalls and corrections](#pitfalls-and-corrections)

## The linear inverted pendulum and the XCoM condition

The workhorse model treats the body as a point mass at height `z_com` on a massless leg.
Linearising the pendulum about upright gives exponential divergence with rate

`ω₀ = √(g / z_com)`

For the package characters: `ω₀ = 3.1421 rad/s` for Alex (`z_com = 0.9936 m`, [S3.1]) and
`3.2758 rad/s` for Bri (`z_com = 0.9142 m`, [S3.2]). The characteristic time `1/ω₀` (0.3183 s
and 0.3053 s) is the horizon within which balance corrections must act.

Moving at speed `v`, the COM diverges as if it stood at the **extrapolated centre of mass**
(XCoM) [Hof2005](sources.md#hof2005):

`XCoM = COM + v/ω₀`

The condition for being able to stay upright without stepping is that the XCoM (and therefore
where the CoP can go) remains inside the support envelope [Hof2005](sources.md#hof2005). The **capture point**
— the place a foot must reach to bring the body to rest — coincides with the XCoM plus a
placement margin [Pratt2006](sources.md#pratt2006); the package uses `XCoM + 0.05 m` as its capture-step rule, which
is exactly how the [S3.1]/[S14.2] capture rows are computed.

Offsets grow linearly with speed: Alex's XCoM sits 0.0318 m ahead of the COM at 0.1 m/s,
0.1591 m at 0.5 m/s and 0.3183 m at 1.0 m/s ([S3.1]); at the study speeds of
[biomechanics-study.md](biomechanics-study.md) the offsets are 0.3183 m (1.00 m/s) and
0.4456 m (1.40 m/s) ([S16.1]/[S16.2]).

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `z_com` | COM height (standing) | m |
| `ω₀` | pendulum divergence rate `√(g/z_com)` | rad/s |
| `v` | horizontal COM speed | m/s |
| `XCoM` | extrapolated COM = `COM + v/ω₀` | m |
| `Δx_cop` | centre-of-pressure travel available | m |
| `I_trunk` | trunk inertia about the hip (rod est.) | kg·m² |
| `θ̈` | trunk angular acceleration (hip strategy) | rad/s² |
| `dv` | perturbation velocity increment | m/s |
| `d_cap` | capture-step distance `v/ω₀ + margin` | m |
| `a_G` | braking deceleration in g | g |
| `μ` | friction coefficient | – |

## Strategy windows — ankle, hip, step

Postural recovery is classically organised into ankle, hip and stepping strategies, ordered by
how the body moves [HorakNashner1986](sources.md#horaknashner1986). Separate the support test from illustrative animation timing. For Alex, heel, ball and toe forward offsets relative to ankle are −0.050, 0.14152 and 0.216 m. Subtract the assumed COM lead 0.03 m and edge margin 0.03 m from each forward edge.

| Physical screen | Alex | Calculation |
| --- | --- | --- |
| heel to ball / toe | 0.19152 / 0.266 m | difference of marker offsets |
| forward allowance to ball | 0.08152 m | 0.14152 − 0.06 |
| forward allowance to toe | 0.156 m | 0.216 − 0.06 |
| equivalent instantaneous speed to toe | ≈0.49 m/s | 0.156 × 3.142 |
| trunk mass above hip | 34.79 kg | [S2.1] trunk |
| `I_trunk` about hip (rod est.) | 2.867 kg·m² | [segment-mechanics.md](segment-mechanics.md) |
| `θ̈` for +0.10 m CoP shift | 23.95 rad/s² | `τ = 0.10 × M·g = 68.67 N·m` |

For the following **artistic decision ladder only**, use 0.1815 and 0.256 m as example thresholds for how strongly the torso reacts. They are not CoP limits. At 0.5 m/s the XCoM advance of about 0.159 m is already beyond the conservative 0.156 m support screen. Plan another support immediately if needed. An animation gain never authorizes a physically infeasible hold. For Bri derive the physical allowance from her toe, 0.192 − 0.06 = 0.132 m.

## The recovery decision ladder

```mermaid
flowchart TD
  A["disturbance: measure v (or dv), z_com"] --> B{"XCoM offset <= 0.1815 m? (ankle window [S3.3])"}
  B -- "yes" --> C["ankle strategy: shift CoP, small trunk lean"]
  B -- "no" --> D{"XCoM offset <= 0.2560 m? (hip window [S3.3])"}
  D -- "yes" --> E["hip strategy: rotate trunk, I_trunk = 2.867 kg m^2"]
  D -- "no" --> F{"capture step feasible? place foot at XCoM + 0.05 m [S14.2]"}
  F -- "yes" --> G["one recovery step, then brake window a = 0.7g"]
  F -- "no" --> H["multiple steps, or grab support, or simulate (1/120 s ticks)"]
```

In plain language: always try the cheapest correction first — shift pressure under the foot,
then swing the trunk, then take one step, then several or a full simulation.

## Start

Starting from idle is a *planned* loss of static balance: the character leans, the XCoM drifts
forward, and the first step catches it. The package schedule ([S17.1]) dedicates frames 36–60
(1.2–2.0 s) to a 0.32 m advance, averaging 0.40 m/s. The final 1.30 m/s walk requires 91 N·s from rest for Alex. XCoM at that speed is already about 0.414 m ahead of COM. Use the future contacts in the plan, not a quiet-standing limit.

## Stop

Stopping is starting in reverse with a friction ceiling ([forces-and-weight.md](forces-and-weight.md)).
Three honest routes for Alex from the 1.30 m/s walk ([S13.1]):

- in-stance brake at `0.5g`: `0.1723 m`, `0.2650 s`, `μ = 0.5`;
- capture step: foot lands `0.4137 + 0.05 = 0.4637 m` ahead ([S13.1]);
- soft brake at `2.6 m/s²` for 0.50 s: `0.325 m` ([S12.4]).

From the 3.20 m/s run the same choices scale up: `0.7g` braking needs `0.7456 m` and `0.4660 s`
([S13.2]); the stepwise route sheds 45% of speed per step — `3.20 → 1.76 → 0.968 → 0.5324 m/s`
with braking distances `0.5201 / 0.1573 / 0.0476 m` ([S13.3]). The shrinking geometric
sequence is why a run stop *looks* like 1 big step and 2 small ones; reproducing that pattern
beats any single-shot deceleration curve.

## Sudden turn

A 90° turn at speed `v` rotates the momentum vector; the required impulse magnitude is

`|Δp| = √2 · M · v`  (velocity changes from `(v, 0)` to `(0, v)`)

Entering the package's turn window at 1.30 m/s: `|Δp| = 1.4142 × 70 × 1.30 = 128.7 N·s`.
Spread over the scheduled turn ([S17.1]: 2.0 s, frames 180–240) the mean net horizontal force
is `64.3 N = 0.094 BW`; compressed into a 0.5 s snap turn it is `257.4 N = 0.375 BW`, i.e.
`μ ≥ 0.375` — sharp turns are friction events as much as steering events. The footfall
geometry (inner/outer radii, yaw advance per footfall, arc steps) is owned by
[../21-locomotion/trajectory-and-footsteps.md](../21-locomotion/trajectory-and-footsteps.md)
(worked example [S10]: yaw rate 1.176 rad/s for the reference turn); this file's contribution is
the momentum bookkeeping and the rule that the CoP migrates to the *inner* foot during the
turn — the same load-transfer logic as [forces-and-weight.md](forces-and-weight.md).

## Perturbation and stumble recovery

A push that changes speed by `dv` jumps the XCoM by `dv/ω₀` ([S14.1]): `0.0796 m` for
`dv = 0.25`, `0.1591 m` for `0.50`, `0.3183 m` for `1.00` (Alex). The ladder then applies:

- dv = 0.50 gives 0.159 m. This is in the mild reaction band but crosses the physical screen. Consider a step.

- `dv = 1.00`: jump 0.3183 m exceeds both the ankle (0.1815 m) and hip (0.2560 m) limits →
  capture step of `1.00/3.1421 + 0.05 = 0.3683 m` ([S14.2]); after the step the residual
  braking at `0.7g` needs `0.0728 m` ([S14.2]).

**Stumble recovery** (swing foot hits an obstacle) is the same bookkeeping rotated into the
swing: the options are (a) *early foot-down* — shorten the swing and place sooner than planned,
a capture step in miniature; (b) *swing re-acceleration* — lift the foot over if the obstacle
is low (toe clearance 0.02–0.05 m is the illustrative stair band, [S11.1]; stair-specific
stance/joint-moment scales are the subject of [McFadyenWinter1988](sources.md#mcfadyenwinter1988)); (c) *step through* —
if XCoM already passed the window, accept the extra step. The capture-point rule
[Pratt2006](sources.md#pratt2006) sizes all three: place the foot where the XCoM will be when it lands, plus margin.
Foot-roll geometry for the planted recovery foot is
[../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md).

## Impact absorption

Landing from a drop is a prescribed absorption window ([S12.5], from a 0.30 m drop absorbed in
0.15 s): impact speed `2.4261 m/s`, mean decel `16.1741 m/s² = 1.6487 g`, COM drop during
absorption `0.1820 m` — the knees must shorten the leg by that much (compare the straight-leg
0.8592 m hip→ankle and the 15°-flexion 0.8519 m of [S20.1]/[S20.2]: real landings flex far
more, typically 45–90° at the knee, artistic default). With the triangular force assumption of
[forces-and-weight.md](forces-and-weight.md) the peak load is `4.30 BW`. Absorption is the
landing version of the stop: lengthen the window (`T`) and every peak drops with `1/T` —
the min-jerk peak scaling of [trajectory-design.md](trajectory-design.md) applies as examples.

## Limitations of the inverted-pendulum and spring-mass models

**Linear inverted pendulum (LIPM/XCoM)** — used above for thresholds:

- assumes *constant* COM height; real walking bounces 0.020–0.035 m ([S20.4], [Winter2009](sources.md#winter2009))
  and the study speeds show 0.020–0.028 m ([S16]);
- the simplest implementation uses a point support. With a finite foot, bound the CoP by the actual contact patch. Alex has a 0.266 m shoe, only part of which may be loaded.

- ignores swing-leg and arm angular momentum — which is precisely what the hip strategy and
  arm swing exploit ([Hof2005](sources.md#hof2005) states the condition; it is a stability criterion, not a
  controller);
- linearisation is only valid near upright; large leans (hip/step strategies) leave its regime.

Use it for thresholds, capture distances and phase-time constants — not as a whole-body
controller. The full-body constraint side of the same quantities lives in
[../19-full-body-ik/balance-control.md](../19-full-body-ik/balance-control.md).

**Spring-mass model** — a compliant leg (spring) carrying the body; Blickhan established it
for running and hopping [Blickhan1989](sources.md#blickhan1989), and Geyer, Seyfarth & Blickhan showed compliant leg
behaviour reproduces the basic dynamics of *both* walking and running [Geyer2006](sources.md#geyer2006). Strengths:
correct stance-time/step-frequency scaling with speed and duty factors (compare [S9.1]'s
0.6703 s stance and [S9.3]'s 0.2400 s contact at run speed). Limitations:

- conservative (no damping, no energy loss per step) — real legs dissipate and re-inject
  energy at push-off;
- one stiffness per leg; no ankle torque detail, no trunk;
- produces periodic gaits, not recoveries — a pushed spring-mass model just falls.

Practical rule: use LIPM for *balance thresholds*, spring-mass for *timing constants*
(stance/contact/flight durations), and the package tables [S13]/[S14] for the actual numbers —
never re-simulate what a row already gives you.

## When a recovery step is necessary — and when simulation is warranted

**Replan support** when the predicted capture region is outside the available support after accounting for current COM, velocity, direction, finite foot geometry, contact timing and friction. A longer braking interval can also reduce required friction. The [S3] angular-momentum cues are heuristics, not universal stepping speeds.

**Simulation is warranted when**:

- perturbations *chain* (push during turn during landing) and hand-authored ladders cannot
  cover the combinations;
- support changes under load (platforms — the [S18] interface; grabbing rails — the [S15]
  reach/pelvis-shift logic);
- you need emergent foot placement for out-of-distribution pushes and must guarantee
  physically consistent contact forces;
- you accept the costs: fixed 1/120 s ticks (interface §9), convergence/boundary reporting,
  and determinism engineering ([../21-locomotion/deterministic-evaluation.md](../21-locomotion/deterministic-evaluation.md)).

Between those poles stays the package default: kinematic motion with numbers injected from
[forces-and-weight.md](forces-and-weight.md) and this file — deterministic, directable, and
auditable against [Sn.k] rows.

## Reference implementation

Pure JavaScript; illustrates the [S3.3]/[S14] thresholds and capture rows. Consumed by
the balance-control stage ([../19-full-body-ik/balance-control.md](../19-full-body-ik/balance-control.md))
and by the stop/recovery scheduling in [../21-locomotion/transitions.md](../21-locomotion/transitions.md).

```javascript
// recoveryDecision.js — ES2015+ module. XCoM thresholds and recovery ladder.
// worked example: [S3.1]/[S3.3] windows, [S14.1]/[S14.2] push rows, [S13] braking.

export const G_EARTH = 9.81;                       // interface section 1

export function omega0(comHeightM) {               // omega0 = sqrt(g/z)  ([S3.1])
  return Math.sqrt(G_EARTH / comHeightM);
}

export function xcomOffset(v, comHeightM) {        // XCoM ahead of COM  ([Hof2005], [S3.1])
  return v / omega0(comHeightM);
}

// Marker-based forward allowances, separate from the reaction ladder.

export function strategyWindows(ballEdgeAheadOfAnkleM, toeEdgeAheadOfAnkleM,
                                nominalLeadM = 0.03, marginM = 0.03) {
  const ankle = ballEdgeAheadOfAnkleM - nominalLeadM - marginM;
  const hip = toeEdgeAheadOfAnkleM - nominalLeadM - marginM; // toe envelope only

  return { ankleXcomM: ankle, hipXcomM: hip };
}

// Capture-step distance ([S14.2]: dv=0.5 -> 0.2091, dv=1.0 -> 0.3683 for Alex).
export function captureStep(v, comHeightM, marginM = 0.05) {
  return v / omega0(comHeightM) + marginM;
}

// Residual braking after the capture step ([S14.2]: dv=1.0 -> 0.0728 m at 0.7g).
export function brakeAfter(vRemaining, decelG = 0.7) {
  const a = decelG * G_EARTH;
  return { distanceM: (vRemaining * vRemaining) / (2 * a), timeS: vRemaining / a,
           muRequired: decelG };
}

// The ladder. windows: {ankleXcomM, hipXcomM}; maxStepM: reach limit for one step.
export function decideRecovery(v, comHeightM, windows, maxStepM) {
  const xcom = xcomOffset(v, comHeightM);
  if (xcom <= windows.ankleXcomM) {
    return { strategy: "ankle", xcomM: xcom };
  }
  if (xcom <= windows.hipXcomM) {
    return { strategy: "hip", xcomM: xcom };
  }
  const step = captureStep(v, comHeightM);
  if (step <= maxStepM) {
    return { strategy: "step", xcomM: xcom, stepM: step,
             after: brakeAfter(v) };                 // residual brake at 0.7g
  }
  return { strategy: "multi", xcomM: xcom, firstStepM: maxStepM,
           note: "multi-step cascade or simulation (1/120 s ticks)" };
}
```

Illustration: `xcomOffset(0.5704, 0.9936)` → 0.1815 m (ankle boundary, [S3.3]);
`xcomOffset(0.8044, 0.9936)` → 0.2560 m (hip boundary, [S3.3]); `captureStep(0.5, 0.9936)` →
0.2091 m and `captureStep(1.0, 0.9936)` → 0.3683 m ([S14.2]); `brakeAfter(1.0)` → 0.0728 m
([S14.2]); `decideRecovery(1.3, 0.9936, {ankleXcomM: 0.1815, hipXcomM: 0.2560}, 0.5)` →
strategy "step" with 0.4637 m ([S13.1]).

## Degeneracies and visible artifacts

- **Thresholds computed from the wrong ω₀**: using Bri's COM height with Alex's capture rows
  (or vice versa) shifts every distance by ~4%; always re-derive per character ([S3.1] vs
  [S3.2]).
- **Capture step without the +0.05 margin**: the foot lands exactly at the XCoM and the body
  still drifts — [S14.2]'s margin is not decoration, it is the difference between catching and
  touching.
- **Recovery step placed but not braked**: after the step, residual speed needs the 0.0728 m
  brake ([S14.2]); skipping it reads as a stutter followed by teleport-stop.
- **Ankle strategy used past its window**: visible as the character "leaning forever"; the
  0.1815 m limit exists because the sole ends at the ball ([S3.3], [S14.2]).
- **Run stop as one curve**: the [S13.3] cascade (3 steps, distances 0.5201/0.1573/0.0476 m)
  is what a human does; a single constant-deceleration curve reads as a brake press.
- **Landing without the 0.1820 m COM drop** ([S12.5]): knees straight, peak forces implied but
  invisible; the absorption window must be *acted*, not stated.
- **Simulation without fixed ticks**: variable dt breaks the interface §9 determinism contract;
  recovery simulation runs at 1/120 s ticks with render frames sampling state.

## Pitfalls and corrections

- XCoM/capture values are *conditions*, not animations: they tell you where the foot must be;
  the foot trajectory itself is a [trajectory-design.md](trajectory-design.md) curve and the
  contact handling is [../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md).
- Do not extend LIPM thresholds past their assumptions (constant height, point foot) — the
  spring-mass family [Blickhan1989](sources.md#blickhan1989), [Geyer2006](sources.md#geyer2006) covers the compliant-leg regime instead.
- Keep `μ` in scene data; recovery thresholds assume the friction needed by the chosen brake
  ([S13.1] μ rows) is actually available.
- Stumble "recoveries" that cancel the step in a blend look like magnetic feet; schedule the
  early foot-down as a new planned contact instead
  ([../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md)).
- Symptom-side fixes (ice-skatey stops, teleport recoveries, endless leaning) are indexed in
  [diagnosis.md](diagnosis.md); the two-speed comparison of all these windows in action is
  [biomechanics-study.md](biomechanics-study.md).
