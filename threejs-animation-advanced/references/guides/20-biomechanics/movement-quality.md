[Package index](../index-human-19-21.md) · [Guide 20: Biomechanics](index.md)

# 20.5 · Movement quality — anticipation, overlap, breathing and seeded variation

**Guide 20 · Topic 5** · File `movement-quality.md`

**Read when** motion is mechanically correct but emotionally flat — no anticipation, dead follow-through, metronome stride, symmetric left/right, endless jitter, or variation that breaks locked contacts.
**Required inputs** [../interface-human-19-21.md](../interface-human-19-21.md) (§9 seeded variation, contact records); curves from [trajectory-design.md](trajectory-design.md); chain amplitudes from [kinetic-chains.md](kinetic-chains.md); worked example [S16], [S17], [S19].
**Expected outputs** a quality parameter set per movement mode; anticipation/overlap timing rules; a seeded variation bank that freezes during locked contacts; fatigue envelope; review checklist.
**Prerequisites** [trajectory-design.md](trajectory-design.md), [kinetic-chains.md](kinetic-chains.md) · **Related** [forces-and-weight.md](forces-and-weight.md), [../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md), [../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md) · **Revision notes** [scope and corrections](../motion-integration.md)

## Contents

1. [The quality vocabulary](#the-quality-vocabulary)
2. [Symbol table](#symbol-table)
3. [How timing, stride, posture and effort change together](#how-timing-stride-posture-and-effort-change-together)
4. [Anticipation, action and follow-through — the timing split](#anticipation-action-and-follow-through--the-timing-split)
5. [Overlapping movement and passive lag](#overlapping-movement-and-passive-lag)
6. [Breathing without breaking contacts](#breathing-without-breaking-contacts)
7. [Settling and restful states](#settling-and-restful-states)
8. [Fatigue — a bounded drift envelope](#fatigue--a-bounded-drift-envelope)
9. [Three movement modes compared](#three-movement-modes-compared)
10. [Seeded bounded variation compatible with locked contacts](#seeded-bounded-variation-compatible-with-locked-contacts)
11. [Worked example — reproducing the seeded samples](#worked-example--reproducing-the-seeded-samples)
12. [Reference implementation](#reference-implementation)
13. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
14. [Pitfalls and corrections](#pitfalls-and-corrections)

## The quality vocabulary

These are animation principles [Parent2012](sources.md#parent2012) expressed as package parameters. Each entry names
the mechanism this package uses — none of them is a new curve family:

- **Anticipation**: a small counter-move in the opposite direction before the action. Shape:
  the cubic-Hermite anticipation profile of [trajectory-design.md](trajectory-design.md)
  (dip to −0.192Δ at τ = 0.211 with tangents −Δ), or a short reverse min-jerk nudge. Rule of
  thumb (artistic default): anticipation occupies ~20% of the action duration.
- **Action**: the primary displacement — a min-jerk or accel-limited segment
  ([trajectory-design.md](trajectory-design.md)) whose peaks are audited against
  [forces-and-weight.md](forces-and-weight.md).
- **Follow-through**: after the action, distal parts keep moving into a decelerating settle
  (critically damped follower, ω chosen per [trajectory-design.md](trajectory-design.md)).
  ~20% of the duration, overlapping the end of the action.
- **Overlapping movement**: distal channels start a few frames after proximal ones (artistic
  default 2–4 frames at 30 fps) so motion ripples down the chain instead of firing
  simultaneously — the chain order of [kinetic-chains.md](kinetic-chains.md) evaluated with a
  per-channel start offset.
- **Controlled asymmetry**: left/right and step-to-step differences that are seeded, bounded
  and frozen under contacts (below). Symmetry reads mechanical; unbounded asymmetry reads
  broken.
- **Passive lag**: a follower that trails its driver by a fixed fraction (first/second-order
  lag below) so hands, head and soft tissue appear to *react* rather than anticipate.
- **Breathing**: low-amplitude chest motion on a 3–5 s period (artistic default), routed so it
  never moves a locked hand.
- **Settling**: the final critically-damped approach into a rest state (the ω = 6 table in
  [trajectory-design.md](trajectory-design.md) kills 98% of an offset in 1 s).
- **Fatigue**: a slow, bounded drift of amplitudes over long continuous effort (envelope below),
  reset by rest.

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `T_a, T_act, T_f` | anticipation / action / follow-through durations | s |
| `Δ` | primary displacement of the action | m or rad |
| `u_k` | seeded uniform sample in `[0,1)` for channel/context/step | – |
| `j_stride` | stride jitter, `(2u − 1) × 0.03` | fraction of stride |
| `s_arm` | arm-swing scale, `1 + (2u − 1) × 0.15` | – |
| `τ_lag` | passive-lag time constant | s |
| `ω_l` | follower natural frequency | rad/s |
| `T_b` | breathing period | s |
| `A_b` | breathing chest bob peak | m |
| `A_a(v)` | arm-swing amplitude at speed `v` | deg |
| `cad` | cadence `v / step` | steps/s |
| `F_peak` | GRF first peak in BW | BW |

## How timing, stride, posture and effort change together

Speed couples everything at once — the package's two-speed worked example ([S16.1] at 1.00 m/s,
[S16.2] at 1.40 m/s) shows step length 0.60 → 0.75 m, cadence 1.667 → 1.867 steps/s, stance
64% → 60%, double support 28% → 20%, arm swing 12.0° → 28.0°, COM excursion 0.020 → 0.028 m,
GRF peak 1.10 → 1.20 BW. The derivation rules that keep a character coherent when its speed
changes:

1. **Cadence and stride both grow** (`cad = v/step`): never scale cadence alone (that is the
   moonwalk failure) nor stride alone (that is gliding). Within the studied band, both rows of
   [S16] are consistent with stride growing ~25% while cadence grows ~12% for a 40% speed
   increase — posture absorbs the difference.
2. **Arm swing is the loudest speed cue** and grows fastest. Interpolation default (from the
   two [S16] rows, labelled artistic default outside the band):
   `A_a(v) = 12.0 + (28.0 − 12.0) × (v − 1.00)/0.40` degrees — i.e. roughly `40·(v − 1) + 12`.
3. **Double support shrinks fastest** (28% → 20%); a walking character that keeps a 28% DS at
   1.40 m/s looks cautious — DS fraction is therefore part of *effort*, not just timing.
4. **Effort scales force peaks, not just speed**: GRF peak 1.10 → 1.20 BW ([S16]) with the
   literature backing that speed comes from ground force [Weyand2000](sources.md#weyand2000). Posture changes
   follow: more forward lean, higher COM excursion (0.020 → 0.028 m).
5. **Transitions between modes are scheduled, not blended implicitly**: the package's
   end-to-end schedule ([S17.1]) gives the idle-hold 36 frames, then a dedicated "weight shift
   + first step" window (frames 36–60, 0.8 s, 0.32 m at avg 0.40 m/s) before steady walking —
   the weight shift *is* the anticipation for walking. Normal comfortable walking speed for
   reference populations is ~1.2–1.4 m/s [Bohannon2011](sources.md#bohannon2011), which brackets the package's two
   study speeds.

## Anticipation, action and follow-through — the timing split

For an action of total duration `T_total` (artistic-default split, audited per shot):

```text
T_a ≈ 0.20 · T_total    anticipation: reverse nudge (Hermite tangents −Δ, 20.4)
T_act ≈ 0.60 · T_total  action: min-jerk primary displacement, peaks audited
T_f ≈ 0.20 · T_total    follow-through: damped settle, overlapping the last 30% of action
```

In plain language: wind up for a fifth of the move, perform three fifths, and let the body
glide to a stop for the last fifth while the limbs keep travelling.

Worked timing: a "reach to a handle" at [S15.1]'s t0 (0.5475 m shoulder→target, feasible
without pelvis shift) with a first guess `T_total = 0.8 s`: anticipation 0.16 s (a −0.05 m
nudge back along the reach direction), action 0.48 s → min-jerk peak velocity
`v_peak = 1.875 × 0.5475/0.48 = 2.14 m/s` — too hot against the [S12.1] calibration reach
(0.40 m in 0.60 s peaks at 1.25 m/s). Stretch the action to 0.60 s (so `T_total = 1.0 s`,
anticipation/follow-through 0.20 s each): `v_peak = 1.875 × 0.5475/0.60 = 1.71 m/s` and
`a_peak = 5.7735 × 0.5475/0.60² = 8.78 m/s²` — still brisk but acceptable for a deliberate
reach; if the shot wants the calm of [S12.1], scale duration with distance (`T ≈ 0.60 s ×
0.5475/0.40 = 0.82 s` of action). The lesson the arithmetic teaches: longer distances need more
time than instinct suggests; the [S12.1]
reach row is the calibration point, and the pelvis shift decision comes from [S15.1] rows
(t1 needs a roughly 0.052 m ideal shoulder advance to become feasible).

## Overlapping movement and passive lag

**Overlap** is scheduling: evaluate the chain of [kinetic-chains.md](kinetic-chains.md) with a
per-channel start delay (pelvis at frame f, spine at f+1, chest at f+2, arms at f+3 at 30 fps;
artistic default). Overlap is what makes the same amplitude set look organic versus mechanical.

**Passive lag** (first-order lag, engineering default): a channel value `x` follows its driver
`d` via `ẋ = (d − x)/τ_lag`, i.e. the gap decays as `gap(t) = (d − x₀)·e^{−t/τ_lag}`. With
`τ_lag = 0.08 s`, a driver that steps 0.10 m leaves the follower at
`0.10 × (1 − e^{−1}) = 0.0632 m` after one time constant — it has closed 63.2% of the gap and
trails by the remaining `0.10 × e^{−1} = 0.0368 m`, which decays exponentially. For looser
tissue use the second-order follower
([trajectory-design.md](trajectory-design.md) `dampedStep`) with ω 6–8 and ζ 0.8–1.0.
Lag applies *downstream* only: a locked contact must never lag (it is a constraint, not a
follower) — the contact manager owns it ([../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md)).

## Breathing without breaking contacts

Breathing is a chest channel with a period and a peak:

`z_breath(t) = A_b · (1 − cos(2π t / T_b)) / 2`  (chest vertical bob, peak `A_b`)

Artistic defaults: `T_b = 4.0 s`, `A_b = 0.006 m` at rest; the sample table: 0 mm at t = 0,
3.0 mm at t = 1 s, 6.0 mm at t = 2 s. Two compatibility rules:

1. **Hands locked to the world**: chest bob would drag the arms. Scale the bob by
   `(1 − maxHandContactWeight)` from the contact records (interface §6 `contacts[].weight`), and
   let arm IK ([../19-full-body-ik/multi-effector-ik.md](../19-full-body-ik/multi-effector-ik.md))
   absorb the residual shoulder motion. Breathing then reads in the ribcage/shoulders, not in
   the hands.
2. **Feet locked**: breathing never routes into the pelvis height channel while a foot contact
   is weight-bearing; the pelvis bob of [kinetic-chains.md](kinetic-chains.md) already owns
   vertical motion during gait — breathing is an idle-channel effect.

Effort raises breathing: during the walk→run acceleration of [S17.1], shorten `T_b` toward
3 s (artistic default) rather than raising amplitude (amplitude reads as panic at these
scales).

## Settling and restful states

Settling is the critically damped approach of [trajectory-design.md](trajectory-design.md)
(ω = 6: 98% of an offset gone in 1 s, 99.9% by 1.5 s). Rules that keep it from looking like a
bug:

- Settle **channels in order** (COM/pelvis first, then spine, then head, then arms) using the
  overlap delays above; simultaneous settling reads as "physics engine stopped".
- The *last* 1–2 frames of any stop belong to the settle, not to the action curve — the
  braking rows ([S13.1]: 0.1723 m / 0.2650 s at 0.5g) deliver momentum into the settle, and
  the settle absorbs it into posture.
- Restful standing is not frozen: sway (0.010 m, ~0.1–0.2 Hz, artistic default), breathing,
  micro weight shifts every 20–30 s (artistic default), gaze wandering. A perfectly still
  character reads as a statue (see [diagnosis.md](diagnosis.md)).

## Fatigue — a bounded drift envelope

Fatigue is modelled as a slow envelope `f(t) ∈ [0, 1]` over continuous effort (engineering
defaults; no literature claims):

| Channel | Drift over ~10 min continuous walking |
| --- | --- |
| stride length | −5% (jitter bounds unchanged) |
| arm swing amplitude | −20% |
| pelvis height | −0.01 m (slight stoop) |
| head pitch | +5° down |
| breathing period | 4.0 s → 3.0 s |

Implement as `value(t) = value₀ · (1 − fatigue·drift)` with `fatigue` accumulating during
motion and relaxing during idle (time constant ~30 s, artistic default). Hard bounds matter:
the envelope must never exceed the variation bounds of interface §9, and never modify contact
anchors or joint limits — fatigue changes *how much* a character moves, never *what it can*.

## Three movement modes compared

Package parameter sets (artistic defaults unless a citation is given):

| Parameter | Restful standing | Purposeful walking (1.00–1.40 m/s) | Cautious movement |
| --- | --- | --- | --- |
| weight-shift pattern | micro-shift every 20–30 s | continuous per step | small shifts, on the spot |
| stride | — | 0.60–0.75 m [S16.1]/[S16.2] | 0.30–0.45 m |
| step duration | — | half cycle 0.60/0.54 s [S16] | ~1.5× longer |
| double support | n/a | 28% → 20% [S16] | ≥ 30% (slow, careful) |
| arm swing | none, hands relaxed | 12°–28° [S16] | 30–50% of purposeful |
| COM excursion | sway only, ~0.010 m | 0.020–0.028 m [S16] | ~0.010 m |
| GRF peak | 1.0 BW static | 1.10–1.20 BW [S16] (typ.) | ~1.05 BW, soft heel strike |
| gaze | wanders | path ahead | near feet / target |
| breathing | 4 s / 6 mm | 3–4 s | 4.5 s / 3 mm shallow |
| XCoM offset | ~0 | 0.3183–0.4456 m [S16] | ≤ 0.15 m (stays in ankle window [S3.3]) |

The cautious row is deliberately close to the recovery thresholds of
[dynamic-recovery.md](dynamic-recovery.md): caution is what keeps `XCoM` inside the ankle
strategy window (0.1815 m for Alex, [S3.3]).

## Seeded bounded variation compatible with locked contacts

Choose a stable stream per actor and channel, indexed by the planned event number. A stride uses seed:stride:side. Arm scale uses seed:armswing without a trailing delimiter. Sampling event i regenerates i+1 stream values. This is O(i) for a cold lookup. Long plans can precompute per-event samples or checkpoint the stream. Use ±3% for stride and ±15% for arm swing as design bounds.

Compatibility rules with contacts:

1. Sample **per step/cycle index**, never per frame — per-frame sampling flickers.
2. **Freeze** every channel that could move a locked effector while
   `[startFrame, endFrame)` of the contact is active (interface §6): stride jitter is frozen
   the moment a foot's contact begins (a mid-stance stride change moves the foot), arm-swing
   scale is frozen while a hand holds a rail.
3. Advance to the next scheduled event index upon release. Keep the seed fixed.

4. Bounds are hard: clamp after scaling, so a bug upstream can never push a stride beyond ±3%
   or arm swing beyond ±15%.

## Worked example — reproducing the seeded samples

For an illustrative stride sample u = 0.10, (2u−1) × 0.03 = −0.024. A 0.7027 m step becomes 0.68584 m before reach and terrain checks. For an arm sample u = 0.75, scale = 1.075 and 12° becomes 12.9°. These are mapping examples, not claimed outputs of a particular seed.

## Reference implementation

The variation bank uses the planned index at acquisition. A random seek into a hold produces the same result as a query at acquisition.

```javascript
// variation.js — ES2015+ module. Seeded, bounded variation per interface section 9.
// worked example: [S19.1] stride (seed 19427, context "L"), [S19.2] armswing (empty context).

export function fnv1a(str) {
  let h = 2166136261;
  const bytes = new TextEncoder().encode(str);
  for (const b of bytes) {
    h = (h ^ b) >>> 0;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = (t + (t << 10)) >>> 0;
    t = (t ^ (t >>> 6)) >>> 0;
    t = (t + (t << 3)) >>> 0;
    t = (t ^ (t >>> 11)) >>> 0;
    t = (t + (t << 15)) >>> 0;
    return (t >>> 0) / 4294967296;
  };
}

// Empty context collapses to "seed:channel" (that is how [S19.2] was generated).
export function variationSample(seed, channel, context, index) {
  const key = context === "" ? `${seed}:${channel}` : `${seed}:${channel}:${context}`;
  const rnd = mulberry32(fnv1a(key));
  let u = 0;
  for (let i = 0; i <= index; i++) u = rnd();
  return u;
}

export const STRIDE_BOUND = 0.03;   // +-3% stride (interface section 9)
export const ARM_BOUND = 0.15;      // +-15% arm-swing amplitude

export const strideJitter = (seed, side, stepIndex) =>
  (variationSample(seed, "stride", side, stepIndex) * 2 - 1) * STRIDE_BOUND;
export const armScale = (seed, cycleIndex) =>
  1 + (variationSample(seed, "armswing", "", cycleIndex) * 2 - 1) * ARM_BOUND;

// Give each lock its planned variationIndex, never the display-call index.
export class VariationBank {
  constructor(seed){this.seed=seed;}
  sample(channel,context,index,frame,contacts){
    const carrier=channel==="stride"?"foot."+context:"hand.";
    const c=contacts.find(c=>c.effector.startsWith(carrier)&&frame>=c.startFrame&&frame<c.endFrame);
    if(c&&!Number.isInteger(c.variationIndex)) throw Error("missing planned index");
    return this._raw(channel,context,c?c.variationIndex:index);
  }

  _raw(channel, context, index) {
    if (channel === "stride") return strideJitter(this.seed, context, index);
    if (channel === "armswing") return armScale(this.seed, index);
    throw new Error(`unknown variation channel: ${channel}`);
  }
}

// Passive-lag follower (first-order), engineering default; drivers come from the chain.
export function lagStep(x, driver, tauLag, dt) {
  return tauLag>0 ? driver+(x-driver)*Math.exp(-dt/tauLag) : driver;
}

// Breathing bob (artistic default parameters in text); scaled down by hand-contact weight.
export function breathBob(t, periodS, peakM, handContactWeight) {
  return peakM * (1 - Math.cos((2 * Math.PI * t) / periodS)) / 2 * (1 - handContactWeight);
}
```

For locked contacts, assign variationIndex in the immutable plan or keep a constant value over the entire shot as in [21.8](../21-locomotion/deterministic-evaluation.md).

## Degeneracies and visible artifacts

- **Per-frame variation** (sampling inside the frame loop instead of per step): high-frequency
  shimmer on every bone. Fix: index by step/cycle; the bank above does exactly that.
- **Variation breaking a locked contact**: a stride change mid-stance slides the foot — the
  freeze rule exists for this; if it still happens, the channel→effector mapping in the bank
  (`holds`) is wrong for your naming scheme.
- **Anticipation without follow-through**: counter-moves everywhere but no settle; motion reads
  as nervous. The 20/60/20 split needs all three parts.
- **Overlap inverted**: distal channels leading proximal ones (hands arriving before the arm
  starts) — keep the delay hierarchy downstream-positive.
- **Breathing in the feet**: routing breath into pelvis height while weight-bearing; scale by
  hand-contact weight and keep it an idle channel.
- **Unbounded fatigue**: drift exceeding the ±3%/±15% bounds, or drifting into joint limits —
  clamp the envelope before applying.
- **Settling with underdamped ζ**: 16.3% overshoot per half-period at ζ = 0.5 (formula in
  [trajectory-design.md](trajectory-design.md)) reads as bouncing; use ζ ≥ 0.9 for posture.

## Pitfalls and corrections

- Anticipation/follow-through percentages are artistic defaults [Parent2012](sources.md#parent2012), not measurements
  — tune per shot, keep them in one parameter block.
- Do not reuse the [S19] sample values as a lookup table; re-derive with the seed functions so
  any seed/character combination works (the values above are verification anchors only).
- Keep variation *bounded* — the interface bounds exist so seeded noise can never fight
  contact constraints or joint limits ([../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md)).
- Interpolating the [S16] amplitude rows beyond 1.00–1.40 m/s is an extrapolation; for run
  speeds the gait side changes regime entirely ([../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md),
  [S9.3]).
- Symptom-side fixes (dead arms, statue idle, jitter that never settles, variation snapping
  contacts) are indexed in [diagnosis.md](diagnosis.md); the seeded-samples worked example is
  [S19]; the end-to-end scheduling example is [S17.1]/[S17.2].
