[Package index](../index-human-19-21.md) · [Guide 21: Locomotion](index.md)

# 21.2 · Trajectory and footsteps — from path intent to planted feet

**Guide 21 · Topic 2** · File `trajectory-and-footsteps.md`

**Read when** you have a desired path (straight, curved, or a turn) plus a facing intent and must produce the root waypoint stream and the future footfall list that the rest of the gait system executes.
**Required inputs** [Shared interface](../interface-human-19-21.md) (§1 spaces, §5 `CharacterSpec` for hip half-width and foot sizes, §4 root-vs-pelvis distinction); cycle timing from [21.1](gait-and-phase.md); terrain queries from [21.4](terrain-and-stairs.md).
**Expected outputs** a footfall plan `{index, foot, worldPosition, heading, expectedFrame}`; root pose stream along the path; crossover/feasibility checks; stride-warp correction; the worked 90° turn with coordinates from [S10] plus the exit-straight placement derived here.
**Prerequisites** [21.1](gait-and-phase.md) · **Related** [21.4](terrain-and-stairs.md) · [19.5 contacts](../19-full-body-ik/contacts.md) · [20.4 trajectory design](../20-biomechanics/trajectory-design.md) · **Corrections** [diagnosis.md](diagnosis.md) ("turn radius ignored" row)

## Contents

1. [What "feasible" means for a footstep plan](#what-feasible-means-for-a-footstep-plan)
2. [Symbol table](#symbol-table)
3. [Path representation: arc length, curvature, heading, turn radius](#path-representation-arc-length-curvature-heading-turn-radius)
4. [Footfall scheduling on straight paths](#footfall-scheduling-on-straight-paths)
5. [The worked 90-degree right turn](#the-worked-90-degree-right-turn)
6. [Crossover prevention and turn-rate limits](#crossover-prevention-and-turn-rate-limits)
7. [Root motion, predictive planning and stride warping](#root-motion-predictive-planning-and-stride-warping)
8. [Recovery from infeasible plans](#recovery-from-infeasible-plans)
9. [Complete listing: `turn-planner.js`](#complete-listing-turn-plannerjs)
10. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
11. [Pitfalls and corrections](#pitfalls-and-corrections)

## What "feasible" means for a footstep plan

A plan is feasible when every scheduled footfall (a) is within stride bounds for the commanded
speed ([21.1](gait-and-phase.md)), (b) keeps each foot on its own side of the other foot's track
(no crossover), (c) lands on support the terrain query can actually resolve
([21.4](terrain-and-stairs.md)), and (d) leaves the root reachable — the hip-to-ankle distance
at planting must stay below the leg's reach `L_leg` (0.8592 m Alex [S1.1], 0.8160 m Bri
[S1.2]). The planner's job is to convert *intent* ("follow this curve, face along it") into a
list of world-space placements that satisfies all four.

Planning happens **once per plan instance, ahead of execution** ("predictive planning"): the
footfall list is a pure function of (path, body, seed, phase timing), which is what makes
random access possible in [21.8](deterministic-evaluation.md).

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `s` | path arc length from path start | m |
| `κ(s)` | path curvature | 1/m |
| `R = 1/κ` | turn radius of the root path | m |
| `θ(s)` | heading (yaw) at arc position `s` | rad |
| `w_hip` | hip half-width (lateral foot offset) | m |
| `r_in`, `r_out` | inner/outer foot track radius in a turn = `R ∓ w_hip` | m |
| `Δφ` | yaw advance per footfall in a turn | rad |
| `ω_yaw` | yaw rate = `Δφ` / time-per-footfall | rad/s |
| `L_arc(k) = 2·Δφ·r_k` | arc step along foot track | m |
| `L_chord(k) = 2·r_k·sin Δφ` | same-side chord step (two footfalls) | m |
| `P(φ) = C + R·(cos φ, 0, sin φ)` | footfall position on a circular arc | m |
| `d_clear` | lateral clearance between opposite-foot tracks | m |
| `k_warp` | stride-warp gain | – |

## Path representation: arc length, curvature, heading, turn radius

Any path the character follows is a curve `(x(s), z(s))` parameterized by arc length `s`.
Heading and curvature are its differential descriptors:

```text
θ(s) = atan2(dz/ds, dx/ds)      heading, rad
κ(s) = dθ/ds                    curvature, 1/m
R(s) = 1/κ(s)                   turn radius, m
```

Discrete implementation: sample the path at fixed arc steps, accumulate `θ`, and treat each
sample as a root waypoint with yaw-only orientation (interface §4). Root waypoints are *not*
pelvis poses; the pelvis is derived downstream ([21.5](whole-body-gait.md)). For a circular arc
of radius `R` and turn angle `Φ` the arc length is `s = R·Φ`; a 90° turn at `R = 0.55 m` covers
`0.55·π/2 = 0.8639 m` (computed), which is the number the [S17] turn window has to contain.

The inner and outer feet ride their own tracks around the same center: `r_in = R − w_hip`,
`r_out = R + w_hip`. For Alex (`w_hip = 0.095 m` [S1.1]) on `R = 0.55 m`:
`r_in = 0.4550 m`, `r_out = 0.6450 m` [S10.1].

## Footfall scheduling on straight paths

On straights, footfalls alternate `R, L, R, …` at world positions

```text
p_k = p_root(s_k) ± w_hip · l̂(θ_k)      l̂ = character's left = up × forward
```

with the longitudinal schedule from the phase clock: one footfall per half-cycle
(T/2 = 0.5405 s for Alex walking [21.1]), advancing the root `L_step` per footfall. Feasibility
per footfall:

1. **Stride bound**: `L_step ≤ L_leg·(sin θ_flex + sin θ_ext)` with margins; the straight-knee
   half-step angle was 24.13° for Alex, 22.18° for Bri ([21.1](gait-and-phase.md)).
2. **Foot spacing**: the two tracks are `2·w_hip = 0.19 m` apart (Alex). Lateral jitter beyond
   `±0.03 m` around the track (engineering default) reads as drunkenness.
3. **Reach**. For a hip above the target, lower the pelvis to the allowable height or shorten
   the step ([21.4](terrain-and-stairs.md) handles the correction).

## The worked 90-degree right turn

This is the canonical worked example of the guide; all [S10] values are quoted as examples. The
character (Alex) walks forward along +Z, then turns 90° to the right, ending facing −X. Turn
center `C = (−0.55, 0, 0)`, root path radius `R = 0.55 m`; positions below are `(x, z)`
([S10.2] uses `P(φ) = C + R·(cos φ, 0, sin φ)`).

**Geometry [S10.1]:**

| Quantity | Value | Derivation |
| --- | --- | --- |
| inner (right) foot radius | 0.4550 m | `R − w_hip` [S1.1] |
| outer (left) foot radius | 0.6450 m | `R + w_hip` [S1.1] |
| yaw advance per footfall | 36.42° = 0.6356 rad | set so inner arc step matches a comfortable step |
| yaw rate | 1.1760 rad/s | `Δφ / (T/2)`, T/2 = 0.5405 s [S9.1, S9.3] |
| outer arc step | 0.8201 m | `2·Δφ·r_out` [S10.1] |
| inner arc step | 0.5785 m | `2·Δφ·r_in` [S10.1] |
| outer chord step | 0.7659 m | `2·r_out·sin Δφ` (same-side footfalls are `2Δφ` apart) [S10.1] |
| inner chord step | 0.5403 m | `2·r_in·sin Δφ` [S10.1] |

Check of the yaw rate with the formula shown: `0.6356 rad / 0.5405 s = 1.1759 rad/s ≈ 1.1760`
[S10.1]. The chord is shorter than the arc (`0.7659 < 0.8201`, −6.6%) because the foot cuts the
corner between two of *its own* footfalls — plant feet at arc positions, but measure step
length with the chord when validating stride bounds.

**Footfall schedule [S10.2] (as examples):**

| Footfall | Foot | φ | Position (x, z) | Heading | Arc step |
| --- | --- | --- | --- | --- | --- |
| F0 | R | 0.0° | (−0.0950, 0.0000) | −0.0° | 0.5785 m |
| F1 | L | 36.4° | (−0.0310, 0.3830) | −36.4° | 0.8201 m |
| F2 | R | 72.8° | (−0.4158, 0.4348) | −72.8° | 0.5785 m |
| F3 | L | 109.3° | (−0.7629, 0.6089) | −109.3° | 0.8201 m |
| F4 | R | 145.7° | (−0.9258, 0.2565) | −145.7° | 0.5785 m |

```text
        z
        |        F1(L)   F2(R)
        |       *---*---*
        |      /    arc R=0.55
        |     |  C=(-0.55,0)
        |  F0(R)*
--------+-------------------> x   entry straight: walking +Z, then curve right
       (0,0)              exit: heading -90 deg, walking -X, F3 further left
```

Plain language: the right foot walks the tight inner circle, the left foot walks the big outer
circle, and each footfall rotates the facing by about 36.4 degrees until the character exits
facing −X.

**The turn completes at φ = 90°, between F2 and F3.** The extended arc schedule continues along
the arc past 90° (F3 at φ = 109.3° [S10.2]), but for the 90° turn that continuation is *not
executed*: after F2 the character is already 72.8° around, and the remaining 17.2° of yaw is
absorbed while the swing foot travels to the first exit-straight placement. F3 is therefore
**the first exit-straight footfall**, computed on the exit line, not on the arc:

```text
Arc end E      = C + R·(cos 90°, sin 90°) = (−0.55, 0.55)        [from P(φ) in S10.2]
Exit heading   = −90°, facing −X, forward f̂ = (−1, 0)
"One normal step" s = 0.7027 m                                    [S9.1]
On-line F3     = E + s·f̂ = (−0.55 − 0.7027, 0.55) = (−1.2527, 0.55)
```

The left foot does not plant on the root line; it plants `w_hip = 0.095 m` to the character's
left. Facing −X, the character's left is +Z (left = up × forward), so the planted position is

```text
F3 planted = (−1.2527, 0.645)
```

(derived here with `python3` from the formula above; the on-line point (−1.2527, 0.55) is the
root-line reference). Feasibility from F2 = (−0.4158, 0.4348) [S10.2]:

- step distance F2→F3: `√(0.8369² + 0.2102²) = 0.8629 m` — above the steady 0.7027 m [S9.1]
  because it also spans the arc-exit transition; still below the stride bound
  (`θ_half` equivalent = asin(0.4315/0.8592) ≈ 30.1°, inside limits);
- lateral gap to the right-foot track: `0.645 − 0.4348 = 0.2102 m ≥ 0.12 m` clearance rule
  (below) — no crossover.

At 1.176 rad/s the pure turn lasts about 1.336 s. This constant-rate construction is a geometry exercise. The [timed study](locomotion-study.md) instead integrates a varying speed, distributes the extra 0.236 m between approach and exit, and uses path samples for the landing placements.

## Crossover prevention and turn-rate limits

Crossover = the swing foot lands medial to (across) the stance foot's track. Rule for a turn of
radius `R`:

```text
lateral gap between tracks   d_track = r_out − r_in = 2·w_hip
required clearance           d_clear ≥ w_foot.L + w_foot.R + margin
                             (Alex: 0.05 + 0.05 + 0.02 = 0.12 m; w from [S1.1]; margin default)
```

The inner arc step must also not exceed what the hip adduction allows on the inside leg. For
Alex turning right at `R = 0.55 m`: inner step 0.5785 m [S10.1] against a 0.19 m track gap
passes with 0.07 m to spare. If the planner halves the turn radius to `R = 0.28 m` at the same
Δφ, the inner foot's required lateral convergence per footfall grows and the same-side chord
(`2·(R−w)·sin Δφ`) shrinks below foot length — the inner foot would have to land behind the
outer foot's track: reject and widen `R` or reduce speed. The quantified rejection test is in
the listing (`checkTurnFeasibility`).

A second, subtler failure: Δφ too *large* rotates the foot heading faster than the ankle can
stay comfortable. Keep the yaw advance per footfall `Δφ ≤ 45°` (engineering default) so each
foot's heading change per step stays under the interface ankle twist limits (±25° [§8] plus
hip twist share).

## Root motion, predictive planning and stride warping

The root stream is produced by advancing arc length `s(t)` at the commanded speed profile and
emitting `(p(s), θ(s))` per frame; footfalls are scheduled at half-cycle intervals of that
stream ([21.1](gait-and-phase.md)). Because the plan is predictive, the swing foot always knows
its landing spot before toe-off.

**Stride warping** corrects drift between the planned root and the root the animation actually
produced (blends, manual offsets, pushes): warp each pending footfall toward the *actual*
root by a fraction of the error instead of re-planning everything:

```text
p_foot_corrected = p_foot_planned + k_warp · (p_root_actual − p_root_planned)
k_warp ∈ [0.3, 0.8] (engineering default 0.6), clamped so the corrected step stays in bounds
```

Apply the warp only to footfalls that have not yet started swing; never move a planted foot
(contacts are owned by [19.5](../19-full-body-ik/contacts.md) once locked).

## Recovery from infeasible plans

When a footfall fails a check (terrain blocked, stride bound violated, crossover):

1. **Clamp**: move the footfall to the nearest feasible point (stride bound first, then lateral
   clearance); the phase clock does not change.
2. **Re-time**: if clamping makes the step shorter than 0.6·`L_step` (engineering default),
   hold the swing foot at the end of its arc and extend terminal swing — the foot "hovers"
   briefly rather than popping backward.
3. **Re-anchor**: if the terrain moved more than 0.10 m (engineering default) from the planned
   height, re-run the [21.4](terrain-and-stairs.md) query and re-emit the contact record with a
   new support anchor; never blend the old anchor position.
4. **Defer**: mid-swing intent changes (player turn input) are queued and applied at the *next*
   IC; only the pending swing target may be adjusted continuously.

## Complete listing: `turn-planner.js`

```js
// turn-planner.js — plan footfalls for a circular-arc turn and its exit straight.
// Educational listing for Guide 21.2. Uses THREE.Vector3 for world-space math.

import * as THREE from 'three';

/** Convert degrees to radians. */
export const deg2rad = (d) => (d * Math.PI) / 180;

/**
 * Plan one footfall on a circular arc.
 * C = turn center (x,z); r = this foot's track radius; phiDeg = arc angle.
 * Position P(phi) = C + r*(cos phi, 0, sin phi); heading = -phi (right turn).
 */
export function arcFootfall(C, r, phiDeg, foot) {
  const phi = deg2rad(phiDeg);
  const p = new THREE.Vector3(
    C.x + r * Math.cos(phi), 0, C.z + r * Math.sin(phi)
  );
  return { foot, phiDeg, position: p, headingRad: -phi };
}

/**
 * The [S10] 90-degree right turn for Alex: C=(-0.55,0), R=0.55, w_hip=0.095.
 * Returns the arc footfalls F0..F2 (executed) and the arc-continuation rows
 * F3', F4' from [S10.2], which the 90-degree turn does NOT execute.
 */
export function planAlexTurn() {
  const C = { x: -0.55, z: 0.0 };
  const rIn = 0.455, rOut = 0.645;              // [S10.1]
  const arc = [
    arcFootfall(C, rIn, 0.0, "foot.R"),         // F0 (-0.0950, 0.0000) heading -0.0
    arcFootfall(C, rOut, 36.42, "foot.L"),      // F1 (-0.0310, 0.3830) heading -36.4
    arcFootfall(C, rIn, 72.84, "foot.R"),       // F2 (-0.4158, 0.4348) heading -72.8
    arcFootfall(C, rOut, 109.26, "foot.L"),     // F3' (-0.7629, 0.6089) heading -109.3 (not executed)
    arcFootfall(C, rIn, 145.68, "foot.R"),      // F4' (-0.9258, 0.2565) heading -145.7 (not executed)
  ];
  return arc;
}

/**
 * First exit-straight footfall F3: one normal step along the exit tangent.
 * E = arc end, heading -90 deg (facing -X), step s along forward, left foot
 * planted w_hip to the character's left (+Z when facing -X).
 */
export function exitStraightFootfall(E, step, wHip) {
  const forward = new THREE.Vector3(-1, 0, 0);  // heading -90 deg
  const onLine = new THREE.Vector3().copy(E).addScaledVector(forward, step);
  const planted = new THREE.Vector3(onLine.x, 0, onLine.z + wHip);
  return { onLine, planted, headingRad: deg2rad(-90) };
}

/**
 * Crossover / feasibility checks for a candidate footfall.
 * tracksGap: lateral distance between opposite-foot tracks (m);
 * clearance: required minimum lateral clearance (m);
 * maxStep: stride bound (m). Returns {ok, reason}.
 */
export function checkFootfall(prev, candidate, tracksGap, clearance, maxStep) {
  const stepLen = candidate.position.distanceTo(prev.position);
  if (stepLen > maxStep) return { ok: false, reason: "stride bound" };
  if (tracksGap < clearance) return { ok: false, reason: "crossover risk" };
  return { ok: true, reason: "feasible", stepLen };
}

/** Demo: plan the [S10] turn, derive F3, validate the F2 -> F3 transition. */
export function demo() {
  const arc = planAlexTurn();
  const E = new THREE.Vector3(-0.55, 0, 0.55);          // arc end at phi=90
  const f3 = exitStraightFootfall(E, 0.7027, 0.095);    // step from [S9.1], w_hip from [S1.1]
  const check = checkFootfall(arc[2], { position: f3.planted }, 0.2102, 0.12, 1.0);
  return {
    footfalls: arc.map((f) => ({
      foot: f.foot, phiDeg: f.phiDeg,
      x: +f.position.x.toFixed(4), z: +f.position.z.toFixed(4),
      headingDeg: +((-f.headingRad * 180) / Math.PI).toFixed(1),
    })),
    exitF3: { onLine: { x: +f3.onLine.x.toFixed(4), z: +f3.onLine.z.toFixed(4) },
              planted: { x: +f3.planted.x.toFixed(4), z: +f3.planted.z.toFixed(4) } },
    f2ToF3: +check.stepLen.toFixed(4), feasible: check.ok, reason: check.reason,
  };
}
```

`demo()` reproduces the [S10.2] coordinates, the derived F3 = (−1.2527, 0.645), and the
F2→F3 step of 0.8629 m with the 0.2102 m lateral gap from the worked example.

## Degeneracies and visible artifacts

- **Turn radius ignored / corner cutting**: root waypoints sampled too coarsely let the root
  take chords across the arc; feet then skid sideways to keep up. Remedy: sample the arc at
  ≤ 0.10·R arc steps (engineering default) and drive footfalls from the *sampled* root.
- **Yaw popping at footfalls**: applying the full `Δφ` the instant a footfall registers reads
  as a twitch. Ease yaw between footfalls (the yaw rate 1.1760 rad/s [S10.1] is already the
  eased mean); never rotate the root while both the yaw author and a blend author write it —
  one writer per channel, [21.5](whole-body-gait.md).
- **Inside-foot dragging on tight turns**: when `r_in·Δφ` per footfall is under foot length,
  the inner foot cannot roll through its full contact before lifting; shorten contact (increase
  cadence through the turn) rather than sliding the sole.
- **Planning on stale terrain**: a footfall planned against yesterday's height sample plants in
  the air or inside the floor; every plan carries the terrain query version it used
  ([21.4](terrain-and-stairs.md), [21.8](deterministic-evaluation.md)).

## Pitfalls and corrections

- Measuring turn step length with arc steps while validating stride bounds against chords
  (or vice versa) — quote the right one: arc for placement, chord for stride ([S10.1]).
- Continuing the arc schedule past the intended turn angle ([S10.2] F3/F4 rows exist but are
  not executed for a 90° turn) — compute the exit-straight placement as above.
- Blending contact anchors during replanning — see [diagnosis.md](diagnosis.md) ("blend pops
  at walk→run" and "feet slide during turns" rows).
