[Package index](../index-human-19-21.md) · [Guide 21: Locomotion](index.md)

# 21.6 · Transitions — changing speed, direction and mode without popping

**Guide 21 · Topic 6** · File `transitions.md`

**Read when** the character starts from idle, switches walk↔run, brakes, pivots, steps sideways or backward, changes incline, or must recover from a stumble — that is, whenever the gait plan itself has to change mid-motion.
**Required inputs** [Shared interface](../interface-human-19-21.md) (§6 contacts, §9 time); phase clocks for both gaits ([21.1](gait-and-phase.md)); braking/capture numbers [S13], [S3]; min-jerk profiles [S12]; perturbation data [S14].
**Expected outputs** a transition taxonomy with triggers and key numbers; event-aware blend policy; inertialization construction; capture-step braking worked example [S13]; mid-step change rules; the complete `transitions.js` listing.
**Prerequisites** [21.1](gait-and-phase.md) · [21.2](trajectory-and-footsteps.md) · **Related** [19.6 balance](../19-full-body-ik/balance-control.md) · [20.6 dynamic recovery](../20-biomechanics/dynamic-recovery.md) · [20.5 movement quality](../20-biomechanics/movement-quality.md) · **Revision notes** [scope and corrections](../motion-integration.md)

## Contents

1. [Transition taxonomy: short, long, and mid-step](#transition-taxonomy-short-long-and-mid-step)
2. [Symbol table](#symbol-table)
3. [Standing to walking: weight shift then first step](#standing-to-walking-weight-shift-then-first-step)
4. [Walking to running and back](#walking-to-running-and-back)
5. [Sprint acceleration](#sprint-acceleration)
6. [Braking and the balanced stop](#braking-and-the-balanced-stop)
7. [Pivots, curved paths and side steps](#pivots-curved-paths-and-side-steps)
8. [Backward walking and incline changes](#backward-walking-and-incline-changes)
9. [Step recovery after a push](#step-recovery-after-a-push)
10. [Event-aware blending and inertialization](#event-aware-blending-and-inertialization)
11. [Mid-step changes: what may change mid-swing](#mid-step-changes-what-may-change-mid-swing)
12. [Complete listing: `transitions.js`](#complete-listing-transitionsjs)
13. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
14. [Pitfalls and corrections](#pitfalls-and-corrections)

## Transition taxonomy: short, long, and mid-step

| Transition | Type | Trigger point | Key numbers |
| --- | --- | --- | --- |
| idle → walk | long (2 windows) | weight shift completes | shift 0.10 m in 0.50 s [S12.2]; first step window 36–60 f [S17.1] |
| walk → run | long | at an IC event | duty 62%→33.3% [S9.1, S9.4]; step 0.7027→1.1520 m; cadence 1.85→2.7778 1/s |
| run → walk | long | at an IC event | reverse of above; flight must close before blend ends |
| walk/run → stop | long | after final capture step | walk stop 0.1723 m @0.5g in 0.265 s [S13.2]; run stop 0.7456 m @0.7g in 0.4660 s [S13.2] |
| accelerate to sprint | long | at IC | 0→3.20 m/s ramp, 2.56 m over 1.6 s [S17.1] |
| pivot in place | short | at IC | yaw ≤ 45°/footfall rule ([21.2](trajectory-and-footsteps.md)) |
| curved path entry | short | continuous | yaw rate 1.1760 rad/s example [S10.1] |
| side step | short | at IC | step lateral, no heading change (engineering default) |
| backward walk | medium | at IC | negative progression, swing targets behind (engineering default) |
| incline change | medium | at IC near the break-over | pelvis profile re-target ([21.4](terrain-and-stairs.md)) |
| stumble recovery | short, reactive | immediately | capture step 0.2091 m for Δv=0.5 m/s [S14] |

Short transitions fit inside one swing (≤ 0.41 s walking swing [S9.1]); long ones span at
least a full cycle plus both double-support windows. Mid-step changes are handled in their own
section: only the *pending swing target* is editable.

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `v_in`, `v_out` | speed before / after transition | m/s |
| `T_in`, `T_out` | cycle times of the two gaits | s |
| `φ_in`, `φ_out` | phase of each gait's clock at blend start | – |
| `w_blend` | blend weight [0,1] | – |
| `o_pos`, `o_rot` | inertialization offsets (position/rotation) | m, – |
| `τ` | inertialization decay time constant | s |
| `d_stop` | braking distance | m |
| `a_brake` | braking acceleration | m/s² |
| `Δxcom` | XCoM jump from a speed change | m |
| `s_cap` | capture step length | m |

## Standing to walking: weight shift then first step

Two windows, matching the [S17.1] idle/first-step rows:

1. **Weight shift** (window 1): the COM moves over the stance-only side under a minimum-jerk
   profile — 0.10 m in 0.50 s gives v_peak = 0.3750 m/s and a_peak = 2.3094 m/s² [S12.2]
   (minimum-jerk: v_peak = 1.875·d/T, a_peak = 5.7735·d/T², [FlashHogan1985](sources.md#flashhogan1985) for the
   minimum-jerk law itself). The pelvis profile of [21.5](whole-body-gait.md) biases laterally;
   no footfall yet.
2. **First step** (window 2, frames 36–60 in [S17.1], 0.32 m root advance at 0.40 m/s avg
   [S17.1]): the swing foot lifts and plants the first footfall; the root advances roughly half
   a step (0.3513 m ideal [S20.1]; the schedule's 0.32 m is the eased realized value, example
   convention). Contact continuity: the stance foot's contact record persists through both
   windows; only the new footfall creates a record.

## Walking to running and back

The walk→run switch changes three coupled quantities at once (Alex [S9.1] vs [S9.4]): duty
62%→33.3%, step 0.7027→1.1520 m (ratio 1.64, derived), cadence 1.85→2.7778 1/s (ratio 1.50,
derived). The policy:

- **Trigger at an IC event** of the leading foot, never at an arbitrary frame: contact
  intervals are the only safe seam (interface §6 half-open intervals must not be blended).
- **Insert flight before stretch**: flight per transition must grow from 0 to 0.1200 s [S9.4]
  over the blend; if the blend ends while contact covers 100% of the cycle, the run reads as a
  jog-less sprint (see [diagnosis.md](diagnosis.md) "run feels like fast walk").
- **Phase-map, do not cross-fade clocks**: keep one master φ; walk and run read different
  window tables from it ([21.1](gait-and-phase.md)). Cross-fading two independent clocks double-
  strikes or drops contacts.
- **Back to walk**: close the flight windows first (flight→0), then re-widen double support to
  24% [S9.1] over the following cycle; the last run footfall must land *before* the first walk
  double-support window opens.

## Sprint acceleration

The [S17.1] run-acceleration window (frames 321–369, 1.6 s, 2.56 m) is a linear speed ramp
0→3.20 m/s (example convention; avg 1.60 m/s = 2.56/1.6 ✓). Footfall spacing eases from walk
spacing (16.22 f at 30 fps [S9.3]) to run spacing (10.80 f [S9.4]); implement spacing as
`halfCycle(v) = (2·L_step(v)/v)/2 · fps` with `L_step(v)` interpolated between the walk and run
step lengths over the ramp — each intermediate footfall stays within both stride bounds by
construction. Foot placement during acceleration leans forward: bias footfalls behind the COM
projection by up to 0.10 m at the start of the ramp (engineering default), shrinking to the
steady-run XCoM offset (3.20/3.3015 = 0.9693 m [S13.1] — note this uses the run COM height
z = 0.90 m convention of [S13.1]).

## Braking and the balanced stop

Two stop regimes, both from [S13] (verify each with the constant-deceleration formulas shown):

- **Walk stop**: a = 0.5g = 4.905 m/s² needs d = v²/(2a) = 1.30²/9.81 = **0.1723 m** in
  t = v/a = **0.2650 s** [S13.2]; μ ≥ 0.5 required [S13.2].
- **Run stop**: a = 0.7g = 6.867 m/s² needs d = 3.20²/13.734 = **0.7456 m** in
  t = **0.4660 s** [S13.2]; μ ≥ 0.7 [S13.2].
- **Stepped braking** (constant-deceleration steps, [S13.3]): 3.20→1.76 m/s over 0.5201 m;
  1.76→0.968 over 0.1573 m; 0.968→0.5324 over 0.0476 m — each step covers
  (v₁² − v₂²)/(2·0.7g), reproducing the illustrative distances.

The [S17.1] stop is gentler than the single-shot 0.7g stop: a linear deceleration ramp
3.20→0.60 m/s over 1.0 s covers 1.90 m (frames 420–450), then **braking/capture steps** cover
0.27 m over 0.9 s (frames 450–477), averaging 0.30 m/s. A capture estimate of 0.60/3.142 + 0.05 ≈ 0.241 m is a placement cue. Check the final support polygon independently.

## Pivots, curved paths and side steps

- **Pivot in place**: rotate root yaw ≤ 45° per footfall ([21.2](trajectory-and-footsteps.md)
  rule); the pivoting foot rolls to the ball first ([21.3](foot-roll-and-lock.md) toe pivot)
  so the heel arc does not skate. Small pivots (< 15°, engineering default) may happen during
  double support with both anchors re-acquired.
- **Curved paths**: no discrete transition needed — the planner bends the path
  ([21.2](trajectory-and-footsteps.md)); the yaw rate 1.1760 rad/s [S10.1] is the worked
  reference point.
- **Side steps**: order is *lead foot lateral, trail foot closes*; each step stays within the
  stride bound and the feet never cross; keep the phase clock running (a side step is one
  stride with lateral footfalls; engineering default).

## Backward walking and incline changes

- **Backward walking**: negative progression on the same phase machine; footfalls land behind
  the COM (XCoM logic mirrors: the capture point sits behind), heel lands *toe-first* is wrong
  — humans walk backward toe-first; flip the roll order to toe→ball→heel (engineering default,
  observable in any footage; not a literature-cited value).
- **Incline changes**: at the slope break-over, one footfall straddles the transition; query
  each sole marker separately ([21.4](terrain-and-stairs.md)), re-acquire that contact with the
  new surface normal, and let the pelvis profile re-target over one cycle. No blend of normals
  across the break — same discrete rule as stairs.

## Step recovery after a push

The perturbation table ([S14], Alex, ω₀ = 3.1421 rad/s [S3.1]):

| Forward push from rest | XCoM jump | Within 0.156 m allowance? | Response candidate |
| --- | --- | --- | --- |
| 0.25 m/s | 0.0796 m | yes | shift pressure |
| 0.50 m/s | 0.1591 m | marginally outside | plan additional support |
| 1.00 m/s | 0.3183 m | outside | evaluate a 0.368 m capture step |

The allowance assumes a flat foot, 0.03 m initial COM lead and 0.03 m margin. Re-evaluate for the actual direction and landing time. The recovery rules and model limits are in

discussion live in [20.6](../20-biomechanics/dynamic-recovery.md).

## Event-aware blending and inertialization

Cross-fading two poses between gaits double-drives contacts and pops anchors. The package
policy is **event-aware inertialization**:

1. **Seam**: choose the transition instant at a contact event (IC preferred, TO acceptable).
2. **Capture offsets**: at the seam, measure the difference between the outgoing gait's pose
   and the incoming gait's pose: `o_pos = p_out − p_in`, `o_rot = q_out ∘ q_in⁻¹` (per joint;
   quaternions `[x,y,z,w]`, interface §1).
3. **Decay**: drive both gaits' curves from the shared phase clock and add
   `offset(t) = o · exp(−t/τ)` with τ = 0.20 s (engineering default) to the incoming pose.
   The offset decays smoothly instead of the poses cross-fading.
4. **Exempt locked contacts**: channels carrying a locked contact (planted feet) take no
   offset — the contact anchors are already continuous by construction; adding an offset would
   skate them.
5. **Anchor continuity rule**: contact records are never blended. The outgoing record ends at
   the seam frame; the incoming gait's first record starts at the same frame with the same
   anchor (half-open intervals; interface §6).

```mermaid
stateDiagram-v2
    Walk --> SeamAtIC: run intent queued
    SeamAtIC --> RunCurves: offsets captured, clock shared
    RunCurves --> WalkCurves: at next IC when slowing
    note right of SeamAtIC: contact records never blend; offsets decay exp(-t/tau)
```

Plain language: keep walking until a foot lands, then start running from that exact contact
while a fading offset absorbs the pose difference; slowing down is the same trick in reverse.

## Mid-step changes: what may change mid-swing

Only the **pending swing target** may move continuously mid-swing ([21.2](trajectory-and-footsteps.md)
stride-warp rule). Everything else is locked until the next IC:

| Request | Mid-swing response |
| --- | --- |
| speed change | adjust swing duration within ±20% (engineering default); full retarget at IC |
| direction change | re-warp the swing landing laterally, bounded by stride/turn limits |
| stop | shorten the pending step to a capture step ([S3.1] margin rule) and stop at its IC |
| terrain changed | re-plan landing via [21.4](terrain-and-stairs.md) replant policy |
| stumble | override with capture step (table above); clock re-syncs |

If the change arrives during *stance*, queue it; applying it mid-stance moves a planted foot,
which is never allowed.

## Complete listing: `transitions.js`

```js
// transitions.js — inertialization, event-aware seam, speed-ramp footfall spacing.
// Educational listing for Guide 21.6. Pure scalar math; no THREE needed.

/** Exponential inertialization decay factor for a time step. */
export function decayFactor(dt, tau) { return Math.exp(-dt / tau); }

/**
 * Seam capture: difference between outgoing and incoming poses per joint.
 * Poses: { jointId: rad } for one scalar channel (e.g. shoulder pitch).
 * Returns offsets to add to the incoming pose, decaying each frame.
 */
export class PoseInertializer {
  constructor(tau = 0.20) {           // tau seconds, engineering default
    this.tau = tau;
    this.offsets = {};                // jointId -> offset
  }

  capture(poseOut, poseIn) {
    for (const j of Object.keys(poseIn)) {
      this.offsets[j] = (poseOut[j] ?? 0) - poseIn[j];
    }
  }

  /** Advance by dt; returns current offsets (call BEFORE sampling incoming pose). */
  step(dt) {
    const k = decayFactor(dt, this.tau);
    for (const j of Object.keys(this.offsets)) {
      this.offsets[j] *= k;
      if (Math.abs(this.offsets[j]) < 1e-6) delete this.offsets[j];
    }
    return { ...this.offsets };
  }
}

/** Contact-aware seam check: a seam is legal only at a contact boundary frame. */
export function seamIsLegal(frame, contacts) {
  return contacts.some((c) => frame === c.startFrame || frame === c.endFrame);
}

/**
 * Footfall spacing during a speed ramp: interpolated step length rule.
 * Returns seconds per footfall (half cycle) at speed v; walkStep/runStep in m,
 * walkT/runT in s (cycle times). Linear in v across [vWalk, vRun].
 */
export function rampFootfallPeriod(v, vWalk, vRun, walkStep, runStep, walkT, runT) {
  const a = Math.min(Math.max((v - vWalk) / (vRun - vWalk), 0), 1);
  const step = walkStep + a * (runStep - walkStep);   // interpolated step length
  const cyc = walkT + a * (runT - walkT);             // interpolated cycle time
  return cyc / 2 * (step / (step));                   // = cyc/2; kept explicit for clarity
}

/**
 * Capture-step length to stop from speed v: XCoM + margin.
 * omega0 = sqrt(g / z_com); margin 0.05 m [S3.1].
 */
export function captureStep(v, zCom, g = 9.81, margin = 0.05) {
  const omega = Math.sqrt(g / zCom);
  return v / omega + margin;
}

/** Constant-deceleration stop distance/time. d = v^2/(2a), t = v/a. */
export function stopDistance(v, a) { return { distance: (v * v) / (2 * a), time: v / a }; }

/** Demo reproducing [S13] and [S3.1] rows. */
export function demo() {
  const lines = [];
  const g = 9.81, zWalk = 0.9936, zRun = 0.90;        // [S3.1], [S13.1]
  const walkStop = stopDistance(1.30, 0.5 * g);
  lines.push(`walk stop: d ${walkStop.distance.toFixed(4)} m, t ${walkStop.time.toFixed(4)} s`);
  const runStop = stopDistance(3.20, 0.7 * g);
  lines.push(`run stop: d ${runStop.distance.toFixed(4)} m, t ${runStop.time.toFixed(4)} s`);
  lines.push(`capture step from 0.60 m/s: ${captureStep(0.60, zWalk).toFixed(4)} m`);
  lines.push(`capture step from 1.30 m/s: ${captureStep(1.30, zWalk).toFixed(4)} m`);
  lines.push(`XCoM offset run (z=0.90): ${(3.20 / Math.sqrt(g / zRun)).toFixed(4)} m`);
  const p = rampFootfallPeriod(2.0, 1.30, 3.20, 0.7027, 1.1520, 1.0811, 0.72);
  lines.push(`footfall period at 2.0 m/s on ramp: ${p.toFixed(4)} s`);
  return lines.join("\n");
}
```

`demo()` prints the [S13.2] stop rows (0.1723 m / 0.2650 s and 0.7456 m / 0.4660 s), the
derived capture steps (0.2410 m from 0.60 m/s; 0.4637 m from 1.30 m/s [S3.1]), the run XCoM
offset 0.9693 m [S13.1], and a sample ramp footfall period.

## Degeneracies and visible artifacts

- **Blend pops at walk→run**: cross-fading poses without inertialization, or blending at a
  non-event frame; both pop anchors. Remedy: seam at IC + offsets.
- **Double-support collapse**: entering the walk blend with the run's 33% duty leaves no DS
  window; the pelvis drops as if both legs buckle. Re-widen DS over a full cycle.
- **Moonwalk on stop**: braking distance shorter than the capture-step geometry needs; the
  feet plant but the root keeps sliding. Use the [S13] distances, not arbitrary eases.
- **Stutter on queued inputs**: applying a queued direction change mid-stance tears the stance
  foot; queue to IC (mid-step table).
- **Recovery snap**: capture steps scheduled by the phase clock arrive too late; recovery
  steps preempt the clock and re-sync it ([S14] rows).

## Pitfalls and corrections

- Treating walk→run as a speed change only — duty and flight must change too
  ([21.1](gait-and-phase.md)); see [diagnosis.md](diagnosis.md).
- Blending contact anchors or weights across seams — never; records are half-open and
  contiguous ([diagnosis.md](diagnosis.md)).
- Waiting for the phase clock to place recovery steps — preempt and re-sync.
- Full symptom table: [diagnosis.md](diagnosis.md).
