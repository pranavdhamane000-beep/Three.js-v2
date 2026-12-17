[Package index](../index-human-19-21.md) · [Guide 20: Biomechanics](index.md)

# 20.4 · Trajectory design — minimum jerk, Hermite curves and transition timing

**Guide 20 · Topic 4** · File `trajectory-design.md`

**Read when** you must author *how* a joint, the pelvis or the COM travels between two states — reach curves, weight shifts, foot swings, stops, landings — with controlled overshoot and derivative continuity at the seams.
**Required inputs** [../interface-human-19-21.md](../interface-human-19-21.md) (§1 units/frames, §9 time conventions); masses/COM from [segment-mechanics.md](segment-mechanics.md); gait windows from [../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md); worked example [S12], [S13], [S16].
**Expected outputs** reusable 1-D curve generators (`minJerk`, quintic/cubic Hermite, critically damped follower), a timing table for the five standard transitions, and seam/overshoot rules used by [kinetic-chains.md](kinetic-chains.md), [movement-quality.md](movement-quality.md) and [dynamic-recovery.md](dynamic-recovery.md).
**Prerequisites** [segment-mechanics.md](segment-mechanics.md) · **Related** [forces-and-weight.md](forces-and-weight.md), [../21-locomotion/transitions.md](../21-locomotion/transitions.md), [../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md) · **Revision notes** [scope and corrections](../motion-integration.md)

## Contents

1. [Why minimum jerk](#why-minimum-jerk)
2. [Symbol table](#symbol-table)
3. [Deriving the minimum-jerk quintic](#deriving-the-minimum-jerk-quintic)
4. [Position, velocity, acceleration and jerk of the quintic](#position-velocity-acceleration-and-jerk-of-the-quintic)
5. [Worked example — the full profile table](#worked-example--the-full-profile-table)
6. [Endpoint conditions and derivative continuity](#endpoint-conditions-and-derivative-continuity)
7. [Hermite curves and the overshoot trap](#hermite-curves-and-the-overshoot-trap)
8. [Splines — chaining segments](#splines--chaining-segments)
9. [Acceleration-limited transitions](#acceleration-limited-transitions)
10. [Damped systems and settling](#damped-systems-and-settling)
11. [Timing for the five standard transitions](#timing-for-the-five-standard-transitions)
12. [Algorithm — authoring a transition from scratch](#algorithm--authoring-a-transition-from-scratch)
13. [Reference implementation](#reference-implementation)
14. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
15. [Pitfalls and corrections](#pitfalls-and-corrections)

## Why minimum jerk

Human reaching movements are close to smooth in the sense that they minimise the integral of
squared jerk (the third derivative of position); Flash and Hogan proposed this and confirmed it
experimentally for point-to-point arm movements [FlashHogan1985](sources.md#flashhogan1985). For animation the model earns
its keep for three practical reasons:

1. **Zero endpoint velocity and acceleration** come out of the derivation for free, so curves
   start and stop without visible kinks — the #1 tell of "tweened" motion.
2. **No overshoot**: the position is monotone between endpoints, unlike naive cubic blends.
3. **Peak velocity/acceleration/jerk are predictable formulas** ([S12.1]), so a timing choice
   can be audited against strength limits before it is animated.

Minimum jerk is a *curve family*, not a biomechanical simulation: it shapes the path; forces
remain the business of [forces-and-weight.md](forces-and-weight.md).

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `x(τ)` | position profile, `τ = t/T ∈ [0,1]` | m |
| `Δx` | displacement between endpoints | m |
| `T` | transition duration | s |
| `v(τ), a(τ), j(τ)` | first/second/third time derivatives | m/s, m/s², m/s³ |
| `v_p, a_p, j_p` | peak values `1.875Δx/T`, `5.7735Δx/T²`, `60Δx/T³` | see left |
| `p₀, p₁` | endpoint positions | m |
| `m₀, m₁` | Hermite endpoint tangents (velocity × T for cubic) | m |
| `v₀, v₁, a₀, a₁` | endpoint velocities/accelerations (quintic) | m/s, m/s² |
| `ζ, ω` | damping ratio, natural frequency of a follower | –, rad/s |
| `a_G` | acceleration expressed in g (`a/9.81`) | g |

## Deriving the minimum-jerk quintic

Minimise the smoothness cost

`J[x] = ½ ∫₀ᵀ (x'''(t))² dt`

subject to six boundary conditions: `x(0) = x₀`, `x'(0) = v₀`, `x''(0) = a₀`, `x(T) = x₁`,
`x'(T) = v₁`, `x''(T) = a₁`. The Euler–Poisson equation for a Lagrangian depending on `x'''`
says `d³/dt³ (∂L/∂x''') = 0`, i.e.

`d⁶x/dt⁶ = 0` — the extremal is a **fifth-degree polynomial** in t.

For the rest-to-rest case (`v₀ = a₀ = v₁ = a₁ = 0`, `Δx = x₁ − x₀`), substituting the six
conditions into the general quintic gives the normalised profile

`x(τ) = x₀ + Δx · s(τ)`, `s(τ) = 10τ³ − 15τ⁴ + 6τ⁵`

Boundary checks: `s(0) = 0`; `s(1) = 10 − 15 + 6 = 1`; `s'(τ) = 30τ² − 60τ³ + 30τ⁴` vanishes at
τ = 0 and τ = 1 (`30 − 60 + 30 = 0`); `s''(τ) = 60τ − 180τ² + 120τ³` vanishes at τ = 0 and
τ = 1 (`60 − 180 + 120 = 0`). All six conditions hold — this is the "10-15-6" quintic used
throughout the package.

## Position, velocity, acceleration and jerk of the quintic

Differentiating `s(τ)` with respect to *time* (`τ = t/T`):

| Derivative | Formula | Normalised form | Peak (where) |
| --- | --- | --- | --- |
| velocity | `v(t) = Δx/T · (30τ² − 60τ³ + 30τ⁴)` | `30Δx/T · τ²(1−τ)²` | `1.875·Δx/T` at τ = 0.5 |
| acceleration | `a(t) = Δx/T² · (60τ − 180τ² + 120τ³)` | `60Δx/T² · τ(1−τ)(1−2τ)` | `±5.7735·Δx/T²` at τ ≈ 0.2113 / 0.7887 |
| jerk | `j(t) = Δx/T³ · (60 − 360τ + 360τ²)` | `60Δx/T³ · (1 − 6τ + 6τ²)` | `60·Δx/T³` at τ = 0 and τ = 1 |

The three peak coefficients are exactly the ones the package quotes for the standard reach:
`v_peak = 1.2500 m/s`, `a_peak = 6.4150 m/s²`, `j_peak = 111.1111 m/s³` for a 0.40 m reach in
0.60 s ([S12.1]: `1.875×0.4/0.6 = 1.25`, `5.7735×0.4/0.36 = 6.415`, `60×0.4/0.216 = 111.11`).
Note where each peak lives: velocity peaks *midway*, acceleration peaks at ±21% and ±79% of
the way, jerk is largest *at the endpoints* — endpoints are where smoothness is won or lost.

## Worked example — the full profile table

Weight shift: the COM moves `Δx = 0.10 m` sideways in `T = 0.50 s` ([S12.2]: `v_peak = 0.3750
m/s`, `a_peak = 2.3094 m/s²`). Normalising: `Δx/T = 0.2 m/s`, `Δx/T² = 0.4 m/s²`,
`Δx/T³ = 0.8 m/s³`. Sampling the three derivative formulas every 10% of the transition:

| τ | `s(τ)` | x (m) | v (m/s) | a (m/s²) |
| --- | --- | --- | --- | --- |
| 0.0 | 0.00000 | 0.00000 | 0.00000 | +0.00000 |
| 0.1 | 0.00856 | 0.00086 | 0.04860 | +1.72800 |
| 0.2 | 0.05792 | 0.00579 | 0.15360 | +2.30400 |
| 0.3 | 0.16308 | 0.01631 | 0.26460 | +2.01600 |
| 0.4 | 0.31744 | 0.03174 | 0.34560 | +1.15200 |
| 0.5 | 0.50000 | 0.05000 | 0.37500 | 0.00000 |
| 0.6 | 0.68256 | 0.06826 | 0.34560 | −1.15200 |
| 0.7 | 0.83692 | 0.08369 | 0.26460 | −2.01600 |
| 0.8 | 0.94208 | 0.09421 | 0.15360 | −2.30400 |
| 0.9 | 0.99144 | 0.09914 | 0.04860 | −1.72800 |
| 1.0 | 1.00000 | 0.10000 | 0.00000 | +0.00000 |

Row values check against the peak formulas: `v(0.5) = 1.875 × 0.2 = 0.3750` ([S12.2]) and
`a(0.2) = 5.76 × 0.4 ≈ a_peak = 2.3094` (the true peak is at τ = 0.2113). The same table
evaluated with `Δx = 0.40`, `T = 0.60` reproduces the [S12.1] reach row, and with
`Δx = 0.7027`, `T = 0.4108` the foot-swing row of [S12.3] (`v_peak = 3.2072 m/s`,
`a_peak = 24.0396 m/s²`, `j_peak = 608.1325 m/s³`) — foot swing is the most violent of the
five standard transitions by an order of magnitude in jerk, which is why swing timing is the
first thing to break when frames are rounded ([S9.1] reports the 1.35% speed error from
rounding the cycle to 32 frames at 30 fps).

## Endpoint conditions and derivative continuity

Seams between segments are where motion visibly breaks. The package's contract:

- **C0 (position)** — the minimum for anything; a C0-only seam is a visible corner. Constant
  velocity into a min-jerk stop is C0 and *always* looks robotic at the join.
- **C1 (velocity)** — required for limbs in view. Guarantee it by passing the outgoing velocity
  of segment k as the incoming velocity of segment k+1 (quintic Hermite or chained cubics).
- **C2 (acceleration)** — required for the trunk/COM and any weight-bearing motion; acceleration
  discontinuities show as force glitches (the eye reads `a` jumps as "hits"). Quintic Hermite
  carries endpoint accelerations precisely to enable C2 seams.
- Endpoint velocities/accelerations are *decisions*, not defaults: a stop means `v = a = 0`; a
  foot swing starts at `v ≈ 0` (stance foot is planted) but lands with small downward velocity
  that the contact manager absorbs ([../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md)).

## Hermite curves and the overshoot trap

Cubic Hermite interpolates two positions and two tangents:

`h(τ) = (2τ³ − 3τ² + 1)p₀ + (τ³ − 2τ² + τ)m₀ + (−2τ³ + 3τ²)p₁ + (τ³ − τ²)m₁`

with tangents `m₀ = v₀·T`, `m₁ = v₁·T` when authored as velocities. Cubics are cheaper than
quintics and are the right tool when only C1 is needed — but their interior behaviour is
governed by the tangents, and bad tangents overshoot or back up:

**Overshoot demonstration** (computed, keep these numbers): `p₀ = 0`, `p₁ = Δ`, `m₀ = 8Δ`,
`m₁ = 0` yields `h(τ) = 6τ³ − 13τ² + 8τ` (in units of Δ), which peaks at **1.514Δ at
τ = 0.4444** — the hand travels 51% *past* the target and comes back. Sampling: h(0.1) = 0.676Δ,
h(0.4) = 1.504Δ, h(0.5) = 1.500Δ, h(0.9) = 1.044Δ. Overshoot prevention rule (sufficient
condition, engineering default): with `α = m₀/Δ`, `β = m₁/Δ` and `α, β ≥ 0`, keep
`α + β ≤ 3` (each tangent below 3Δ); outside that region verify monotonicity numerically or
fall back to the min-jerk quintic. The min-jerk quintic **cannot** overshoot because its
normalised velocity `30τ²(1−τ)² ≥ 0` on the whole interval — prefer it whenever endpoints are
at rest.

**Anticipation demo** (used by [movement-quality.md](movement-quality.md)): tangents
`m₀ = m₁ = −Δ` give `h(τ) = −4τ³ + 6τ² − 2τ`, which dips to **−0.192Δ at τ = 0.211** before
rising — a small counter-move in the direction *opposite* to the action. That is the
mathematical shape of anticipation.

## Splines — chaining segments

- **C1 chains**: piecewise cubic Hermite with matched tangents. Tangent selection rules
  (engineering defaults): finite-difference tangents (`m_k = (p_{k+1} − p_{k−1})/2` —
  Catmull-Rom style) for pass-through waypoints; zero tangents at holds.
- **C2 chains**: piecewise quintic Hermite with matched velocity *and* acceleration; use for
  pelvis/COM paths where force smoothness matters ([forces-and-weight.md](forces-and-weight.md)).
- **Spatial vs joint space**: Three.js core provides `CatmullRomCurve3` for *world-space*
  paths (reach targets, gaze points) — that is a curve object, not a joint driver; joint-space
  chains (per-DoF profiles) remain custom code in this package. Do not confuse the two: a
  Catmull-Rom on world positions gives no guarantee about joint velocities [ThreejsDocs](sources.md#threejsdocs).
- **Fractional-time evaluation**: all chains here are closed-form in `τ = t/T`, so a
  continuous evaluator can re-derive any pose at any `t` — required by interface §9
  (fractional-time queries must reproduce integer-frame results exactly).

## Acceleration-limited transitions

When an explicit acceleration budget exists (friction, [forces-and-weight.md](forces-and-weight.md);
strength), compare the min-jerk peaks against it and switch profiles if needed:

- **Constant acceleration**: from speed `v` to 0 at `a = 0.5g`: distance `v²/(2a) = 0.1723 m`,
  time `0.2650 s` for the 1.30 m/s walk ([S13.1]). Velocity is a triangle; acceleration
  discontinuities at both ends (C1 breaks) — acceptable inside double support, visible if used
  for the COM.
- **Bang-coast-bang** (ramp to cruise): 0 → 1.40 m/s at 0.3g takes `0.4757 s` over `0.3330 m`;
  at 0.5g, `0.2854 s` over `0.1998 m`; at 0.7g, `0.2039 s` over `0.1427 m`. The walk→run
  acceleration window of [S17.1] (frames 321–369, avg 1.60 m/s) fits a ~0.4g ramp.
- **Triangular (no coast)**: reach `d = 0.30 m` under `0.3g`: time `√(2d/a) = 0.4515 s`, peak
  speed `0.6644 m/s`. Use when start *and* end are at rest but the distance is prescribed.
- **Min-jerk equivalent**: same distance/duration demands `a_peak = 5.7735·d/T²`; e.g. the
  0.30 m reach in 0.4515 s would peak at `8.5 m/s²` — min jerk trades a ~40% higher peak
  acceleration for perfect endpoint smoothness. Choose per shot: physics-critical transitions
  use accel-limited shapes; character-critical ones use min jerk with audited peaks.

## Damped systems and settling

Second-order follower for loose parts (trunk sway, passive lag, settle-to-idle):

`ẍ = ω²(x_target − x) − 2ζω·ẋ`

Closed form for critical damping (`ζ = 1`, no overshoot) starting at offset `x₀`:

`x(t) = x_target + (x₀ − x_target)(1 + ωt)e^{−ωt}`

Worked numbers (ω = 6 rad/s, initial offset 0.08 m — computed from the closed form):

| t (s) | residual (m) | remaining |
| --- | --- | --- |
| 0.1 | 0.07025 | 87.8% |
| 0.2 | 0.05301 | 66.3% |
| 0.3 | 0.03703 | 46.3% |
| 0.5 | 0.01593 | 19.9% |
| 0.7 | 0.00624 | 7.8% |
| 1.0 | 0.00139 | 1.7% |
| 1.5 | 0.00010 | 0.1% |

Practical reading: a critically damped follower at ω = 6 kills ~98% of an offset in 1 s —
that is the "settling never stops / jitters forever" cure. Underdamping overshoots by
`exp(−ζπ/√(1−ζ²))`: at ζ = 0.5 that is 16.3% of the initial offset per half-period, which
reads as a bounce. Overdamping just looks sluggish. `ω` is the whole tuning knob: ω ≈ 4–5 for
lazy follow-through, 6–8 for purposeful walking, 10+ for reactive corrections.

## Timing for the five standard transitions

Package worked example, one row per transition type (peaks from the [S12] formulas; stop rows
from [S12.4]/[S13.1]; landing from [S12.5]):

| Transition | Δx / condition | T | v_peak | a_peak | j_peak / notes |
| --- | --- | --- | --- | --- | --- |
| voluntary reach | 0.40 m | 0.60 s | 1.2500 m/s | 6.4150 m/s² | 111.1111 m/s³ [S12.1] |
| weight shift | 0.10 m | 0.50 s | 0.3750 m/s | 2.3094 m/s² | jerk ≈ 48 m/s³ [S12.2] |
| foot swing | 0.7027 m | 0.4108 s | 3.2072 m/s | 24.0396 m/s² | 608.1325 m/s³ [S12.3] |
| sudden stop | 1.30 → 0 m/s | 0.50 s | — | 2.6 m/s² const. | 0.325 m [S12.4]; sharp stop 0.5g: 0.1723 m / 0.2650 s [S13.1] |
| landing | 0.30 m drop | 0.15 s | 2.4261 m/s at impact | 16.1741 m/s² = 1.6487 g | COM drop 0.1820 m [S12.5] |

Reading the table: reach and weight shift are *gentle* (a_peak ≈ 0.65 g and 0.24 g); foot
swing is violent (2.45 g) because real gait compresses 0.7 m of travel into 0.41 s ([S9.1]
swing window); landing is the deceleration champion. If an authored transition's implied peaks
exceed these by large factors, the *timing* is wrong, not the curve — lengthen T before
reaching for a different profile. The two-speed comparison of how these windows change with
speed is [biomechanics-study.md](biomechanics-study.md).

## Algorithm — authoring a transition from scratch

1. **Fix the endpoints** `p₀, p₁` and decide the endpoint velocity/acceleration each side needs
   (rest → `v = a = 0`; pass-through → carry the neighbour's values; landing → small non-zero
   `v₁` handed to the contact manager).
2. **Choose `T`** from the transition tables above ([S12] rows for the five standard moves;
   scale with `Δx` for new distances).
3. **Audit the peaks**: `minJerkPeaks(Δx, T)` against friction ([forces-and-weight.md](forces-and-weight.md))
   and strength; lengthen `T` if `μ_required` or `a_peak` exceeds budget — never sharpen the curve.
4. **Pick the profile**: rest-to-rest → min-jerk quintic (no overshoot by construction);
   C1-only chain → cubic Hermite with `cubicTangentsSafe`; C2 chain or nonzero endpoints →
   quintic Hermite; acceleration-budgeted athletic move → accel-limited shape.
5. **Check the seams**: list the C-level of every join; upgrade the profile or carry
   velocity/acceleration across until no join is below the limb/trunk requirement.
6. **Verify continuity machinery**: one closed-form source of truth for integer frames and
   fractional-time queries (interface §9).

## Reference implementation

Complete, dependency-free (no Three.js objects needed — these are scalar/joint-space
generators):

```javascript
// trajectories.js — ES2015+ module. Curve generators for Guide 20.
// worked example anchors: [S12] peaks, [S13] stop rows; derivation in trajectory-design.md.

const TAU = Math.PI * 2;

// Minimum-jerk rest-to-rest profile. Returns absolute s/v/a/j at time t.
export function minJerkState(t, T, dx) {
  const tau = Math.min(Math.max(t / T, 0), 1);
  const s = 10 * tau ** 3 - 15 * tau ** 4 + 6 * tau ** 5;
  const ds = 30 * tau ** 2 - 60 * tau ** 3 + 30 * tau ** 4;
  const d2s = 60 * tau - 180 * tau ** 2 + 120 * tau ** 3;
  const d3s = 60 - 360 * tau + 360 * tau ** 2;
  return { s: dx * s,
           v: dx / T * ds,
           a: dx / (T * T) * d2s,
           j: dx / (T ** 3) * d3s };
}

// Peak audit (formulas [S12.1]); use to validate a timing choice before animating.
export function minJerkPeaks(dx, T) {
  return { vPeak: 1.875 * dx / T, aPeak: 5.7735 * dx / (T * T), jPeak: 60 * dx / (T ** 3) };
}

// Quintic Hermite: position + velocity + acceleration endpoints (C2-capable seams).
// Basis-derived; h(0)=p0, h'(0)=v0, h''(0)=a0, h(1)=p1, h'(1)=v1, h''(1)=a1.
export function quinticHermite(t, T, p0, p1, v0, v1, a0, a1) {
  const tau = Math.min(Math.max(t / T, 0), 1);
  const t2 = tau * tau, t3 = t2 * tau, t4 = t3 * tau, t5 = t4 * tau;
  const h00 = 1 - 10 * t3 + 15 * t4 - 6 * t5;
  const h10 = tau - 6 * t3 + 8 * t4 - 3 * t5; // normalized time, multiply by v0*T
  const h20 = 0.5 * t2 - 1.5 * t3 + 1.5 * t4 - 0.5 * t5; // a0 * T^2 / 2 term
  const h01 = 10 * t3 - 15 * t4 + 6 * t5;
  const h11 = -4 * t3 + 7 * t4 - 3 * t5;             // v1 * T term
  const h21 = 0.5 * t3 - t4 + 0.5 * t5;              // a1 * T^2 / 2 term
  return h00 * p0 + h10 * (v0 * T) + h20 * (a0 * T * T) +
         h01 * p1 + h11 * (v1 * T) + h21 * (a1 * T * T);
}

// Cubic Hermite with tangents m0, m1 (author as velocity * T). C1 only.
export function cubicHermite(t, T, p0, p1, m0, m1) {
  const tau = Math.min(Math.max(t / T, 0), 1);
  const t2 = tau * tau, t3 = t2 * tau;
  return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + tau) * m0 +
         (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1;
}

// Overshoot guard: sufficient monotonicity condition (engineering default, see text).
export function cubicTangentsSafe(m0, m1, dp) {
  if (dp === 0) return m0===0 && m1===0;
  const alpha = m0 / dp, beta = m1 / dp;
  return alpha >= 0 && beta >= 0 && (alpha + beta) <= 3;
}

// Critically damped follower step (use per fixed tick; interface section 9: 1/120 s ticks).
// x = x + v*dt; v = v + (omega^2*(target - x) - 2*omega*v)*dt
export function dampedStep(x, v, target, omega, zeta, dt) {
  const a = omega * omega * (target - x) - 2 * zeta * omega * v;
  const v2 = v + a * dt;
  return { x: x + v2 * dt, v: v2 };
}

// Closed-form critical-damping residual (planning/settling estimates; see table in text).
export function criticallyDampedResidual(x0, omega, t) {
  return x0 * (1 + omega * t) * Math.exp(-omega * t);
}

// Acceleration-limited brake window (d = v^2/(2a), t = v/a); [S13.1] rows.
export function brakeWindow(v, decelG) {
  const a = decelG * 9.81;
  return { distanceM: (v * v) / (2 * a), timeS: v / a };
}
```

Self-checks in this package's worked example: `minJerkPeaks(0.40, 0.60)` → 1.2500 / 6.4150 /
111.1111 ([S12.1]); `minJerkPeaks(0.7027, 0.4108)` → 3.2072 / 24.0396 / 608.1325 ([S12.3]);
`brakeWindow(1.30, 0.5)` → 0.1723 m / 0.2650 s ([S13.1]); `cubicTangentsSafe(8·Δ, 0, Δ)` →
false (the overshoot demo above).

## Degeneracies and visible artifacts

- **T overshoot (too short)**: peaks scale as `1/T`, `1/T²`, `1/T³`; halving T multiplies jerk
  by 8. Symptoms: limb snaps, foot swing "machine-gun". Fix: lengthen T toward the [S12] rows.
- **T undershoot (too long)**: `a_peak` collapses and the motion reads floaty; the character
  seems to drift into poses. Fix: shorten T or add anticipation [movement-quality.md](movement-quality.md).
- **C0 seams**: constant-velocity segments butted against min-jerk stops. Symptom: velocity
  kink exactly at the frame a new stage starts. Fix: carry velocity across the seam (quintic
  Hermite) or blend over ≥ 4 frames.
- **Hermite with hostile tangents**: the 1.514Δ overshoot above; also negative tangents
  (backwards anticipation) left in by accident read as flinches. Audit with
  `cubicTangentsSafe` or sample the derivative.
- **Damping with the wrong dt**: `dampedStep` is explicit Euler — stable for `ω·dt ≲ 0.3`; at
  the package tick 1/120 s that allows ω up to ~36 rad/s. Integrating per *render frame* with
  unstable ω produces the "settling never stops" jitter (see [diagnosis.md](diagnosis.md)).
- **Fractional-time mismatch**: a continuous evaluator that re-derives `s(τ)` with different
  rounding than the integer-frame path violates interface §9; keep one closed-form source of
  truth (the listing above) for both.

## Pitfalls and corrections

- Minimum jerk is a curve family [FlashHogan1985](sources.md#flashhogan1985), not a force model — do not quote its
  acceleration as a muscular capability; audit it against friction/strength via
  [forces-and-weight.md](forces-and-weight.md).
- Do not use cubic Hermite for COM/weight-bearing paths without the tangent guard; use the
  quintic for anything C2.
- Do not hard-code the [S12] durations as "human constants": they are the package's reference
  windows for the reference characters; rescale with `Δx/T` reasoning for other reaches and
  speeds ([S16] shows the gait windows shrinking with speed).
- The 10-15-6 quintic assumes rest at both ends; with nonzero endpoint velocity/acceleration
  use `quinticHermite`, never "shift and scale" the rest profile.
- Symptom-side fixes (abrupt starts, overshooting reaches, jitter at seams) are indexed in
  [diagnosis.md](diagnosis.md); where these curves plug into the whole body is
  [kinetic-chains.md](kinetic-chains.md), and how they change with intent is
  [movement-quality.md](movement-quality.md).
