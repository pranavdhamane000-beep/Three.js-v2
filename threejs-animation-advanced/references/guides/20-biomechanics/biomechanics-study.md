[Package index](../index-human-19-21.md) · [Guide 20: Biomechanics](index.md)

# 20.7 · Biomechanics study — one character at two speeds: first step, stop, recovery

**Guide 20 · Topic 7** · File `biomechanics-study.md`

**Read when** you need to *see* the biomechanics of this guide working together: the same character (Alex, 1.75 m / 70 kg) walking at 1.00 m/s versus 1.40 m/s, with frame-indexed motion curves, phase relationships, weight cues, a stop and a push recovery — and a deliberately robotic baseline to quantify what "mechanical" means numerically.
**Required inputs** [../interface-human-19-21.md](../interface-human-19-21.md) (§1 units, §9 time/seeds, §10 Alex's measurements); timing tables [S16], stop rows [S13], perturbation rows [S14], first-step schedule [S17.1], seeded samples [S19]; channel formulas from [kinetic-chains.md](kinetic-chains.md); stop/impulse formulas from [forces-and-weight.md](forces-and-weight.md) and [dynamic-recovery.md](dynamic-recovery.md).
**Expected outputs** a per-speed event schedule in integer 30 fps frames; frame-indexed chain-channel tables for the first two steps at each speed; computed swing/stop/capture numbers with their formulas; a robotic-baseline audit table; and `speedStudy.js`, a complete evaluator that reproduces every table in this file.
**Prerequisites** [kinetic-chains.md](kinetic-chains.md), [dynamic-recovery.md](dynamic-recovery.md) · **Related** [movement-quality.md](movement-quality.md), [forces-and-weight.md](forces-and-weight.md), [trajectory-design.md](trajectory-design.md), [../19-full-body-ik/balance-control.md](../19-full-body-ik/balance-control.md), [../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md), [../21-locomotion/locomotion-study.md](../21-locomotion/locomotion-study.md) · **Revision notes** [scope and corrections](../motion-integration.md)

## Contents

1. [Study design — what is compared and how to reproduce it](#study-design--what-is-compared-and-how-to-reproduce-it)
2. [Symbol table](#symbol-table)
3. [Timing and phase comparison at 1.00 and 1.40 m/s](#timing-and-phase-comparison-at-100-and-140-ms)
4. [Frame-indexed schedule at 30 fps — first two steps at 1.00 m/s](#frame-indexed-schedule-at-30-fps--first-two-steps-at-100-ms)
5. [Frame-indexed schedule at 30 fps — first two steps at 1.40 m/s](#frame-indexed-schedule-at-30-fps--first-two-steps-at-140-ms)
6. [Motion curves — swing foot, pelvis height, arm swing](#motion-curves--swing-foot-pelvis-height-arm-swing)
7. [Expected phase relationships](#expected-phase-relationships)
8. [First step, stop and recovery at the two speeds](#first-step-stop-and-recovery-at-the-two-speeds)
9. [Observable weight cues for a viewer](#observable-weight-cues-for-a-viewer)
10. [The robotic baseline — definition and numerical comparison](#the-robotic-baseline--definition-and-numerical-comparison)
11. [Reference implementation](#reference-implementation)
12. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
13. [Pitfalls and corrections](#pitfalls-and-corrections)

## Study design — what is compared and how to reproduce it

One character (Alex, interface §10: 1.75 m, 70 kg, standing COM 0.9936 m, ω₀ = 3.1421 rad/s
[S3.1]) performs the same three tasks at two cruise speeds. The speeds are the package's
worked example pair [S16.1]/[S16.2]: 1.00 m/s (step 0.60 m) and 1.40 m/s (step 0.75 m). The
1.40 m/s condition sits at the top of the ~1.2–1.4 m/s band of normal comfortable walking
[Bohannon2011](sources.md#bohannon2011); 1.00 m/s is the deliberately relaxed lower bookend, just below that band. The tasks:

1. **First step** from idle (the [S17.1] window, frames 36–60) — identical at both speeds
   because it ends at 0.40 m/s, below either cruise; cruise is reached during steady walking.
2. **Stop** from cruise — in-stance braking and capture-step routes, computed per speed.
3. **Recovery from a disturbance** — a standing push (speed-independent, [S14]) and a
   mid-walk push (speed-dependent through the planned step's capture slack).

Reproduce the whole study for any speed pair with this procedure (algorithm steps):

1. Read the per-speed timing rows ([S16] here; re-derive from `v = step × cadence` for other
   speeds, as [../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md) does).
2. Build the integer-frame event schedule at 30 fps (`frames = T × 30`), using the DS split
   (half of the DS fraction per transition) and the package heel-off convention (below).
3. Evaluate the chain channels of [kinetic-chains.md](kinetic-chains.md) (`amplitudeSet(speed)`)
   at the sample frames — tables in the next two sections.
4. Compute stop and capture numbers from `d = v²/(2a)`, `t = v/a`, `d_cap = v/ω₀ + 0.05`.
5. Compute the mid-walk push slack: `need = (v + dv)/ω₀ + 0.05` versus the planned step.
6. Run the robotic-baseline audit (section below) and record every number beside its [Sn.k]
   anchor so review can diff the two columns.

```mermaid
flowchart LR
  subgraph S1["1.00 m/s — T 1.2000 s, 36.00 f"]
    A1["L IC f0"] -->|"DS1 5.04 f"| B1["R TO f5"] -->|"L single support"| C1["L heel-off f13"] --> D1["R IC f18"] -->|"DS2"| E1["L TO f23"] -->|"L swing"| F1["L IC f36"]
  end
  subgraph S2["1.40 m/s — T 1.0714 s, 32.14 f"]
    A2["L IC f0"] -->|"DS1 3.21 f"| B2["R TO f3"] -->|"L single support"| C2["L heel-off f13"] --> D2["R IC f16"] -->|"DS2"| E2["L TO f19"] -->|"L swing"| F2["L IC f32"]
  end
```

In plain language: at the slow speed the character spends 28% of every cycle on two feet and
the whole cycle takes 36 frames; at the fast speed double support shrinks to 20%, the cycle
compresses to 32 frames, and everything downstream (arms, bounce, forces) amplifies.

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `v` | cruise speed of the condition | m/s |
| `T` | gait cycle duration | s |
| `f_c` | cycle length in frames, `T × 30` | frames |
| `s` | step length | m |
| `φ` | cycle phase `[0,1)` anchored at L initial contact | – |
| `A_p, A_list` | pelvis yaw / list amplitudes | deg |
| `A_a` | arm-swing amplitude | deg |
| `Δz` | COM vertical excursion peak-to-peak | m |
| `XCoM` | extrapolated COM offset `v/ω₀` ahead of the COM | m |
| `d_br` | in-stance braking distance `v²/(2a)` | m |
| `d_cap` | capture-step distance `v/ω₀ + 0.05` | m |
| `dv` | push velocity increment | m/s |
| `slack` | planned step minus post-push capture requirement | m |
| `μ_req` | friction coefficient an authored move demands | – |
| `BW` | body-weight unit `M·g` (686.7 N for Alex) | N |

## Timing and phase comparison at 1.00 and 1.40 m/s

Package worked example [S16.1] (1.00 m/s) and [S16.2] (1.40 m/s), shown for illustration; "typ."
rows are literature ranges attributed in [sources.md](sources.md):

| Quantity | 1.00 m/s [S16.1] | 1.40 m/s [S16.2] | Delta |
| --- | --- | --- | --- |
| step length | 0.60 m | 0.75 m | +25% |
| cadence | 1.667 steps/s (100/min) | 1.867 steps/s (112/min) | +12% |
| gait cycle `T` | 1.2000 s | 1.0714 s | −10.7% |
| stance fraction | 64% = 0.7680 s | 60% = 0.6429 s | −4 pp |
| swing fraction | 36% = 0.4320 s | 40% = 0.4286 s | ≈ equal time, larger distance |
| double support total | 28% = 0.3360 s | 20% = 0.2143 s | −8 pp — the primary speed cue |
| cycle at 30 fps | 36.00 f | 32.14 f | rounding to 32 f → +0.45% speed error (computed: `T × 30/32 − 1 = 1.0714 × 0.9375 − 1`) |
| XCoM offset | 0.3183 m | 0.4456 m | +0.1273 m |
| arm swing (typ.) | 12.0° | 28.0° | +16.0° — the loudest visual cue |
| COM vertical excursion (typ.) | 0.020 m | 0.028 m | +40% |
| GRF first peak (typ.) | 1.10 BW | 1.20 BW | force grows with speed [Weyand2000](sources.md#weyand2000) |

Frame math for both conditions (`f_c = 30·T`; DS split evenly between the two transitions;
heel-off placed at the swing-fraction point of the cycle, the convention the package's own
event table uses — [S9.2] puts L heel-off at 0.4108 s = 38.0% of the reference cycle, exactly
its swing fraction):

| Event (cycle fraction) | 1.00 m/s | 1.40 m/s |
| --- | --- | --- |
| L initial contact | f 0.00 | f 0.00 |
| R toe-off (initial DS ends) | f 5.04 | f 3.21 |
| L heel-off (heel rise begins) | f 12.96 | f 12.86 |
| R initial contact (second DS begins) | f 18.00 | f 16.07 |
| L toe-off (L swing begins) | f 23.04 | f 19.29 |
| L initial contact (next cycle) | f 36.00 | f 32.14 |

Both event ladders come straight from the fractions in the [S16] rows; only the 1.40 row
needs a rounding decision — 32.14 f truncates to 32 f with a +0.45% speed error, the same
class of rounding the package reports for its reference walk ([S9.1]: 1.35% at 30 fps).
Policy ([../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md) owns the
general rule): keep the fractional cycle internally, round only published tables.

## Frame-indexed schedule at 30 fps — first two steps at 1.00 m/s

"First two steps" = two footfalls: L initial contact → R initial contact (step 1, frames
0–17) and R initial contact → L initial contact again (step 2, frames 18–35), i.e. one full
cycle of 36.00 frames. Chain channels use `amplitudeSet(1.00)`: pelvis yaw/list ±4°, arm swing
±12.0°, excursion 0.020 m, sway 0.020 m; formulas from [kinetic-chains.md](kinetic-chains.md)
(`yaw = −A_p·sin 2πφ`, `arm.L = +A_a·sin 2πφ`, `height = −(Δz/2)(1 − cos 4π(φ−0.31))`,
`sway = sway·sin 2π(φ−0.06)`); values computed from those closed forms:

| frame | t (s) | φ | phase (contacts) | pelvis yaw | list | arm.L | height offset | sway | head yaw |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 0.00 | 0.000 | DS1 (L+R) | −0.00° | −0.00° | +0.00° | −0.0173 m | −0.0074 m | −0.00° |
| 4 | 0.13 | 0.111 | DS1 (L+R) | −2.57° | −2.57° | +7.71° | −0.0180 m | +0.0063 m | +1.03° |
| 8 | 0.27 | 0.222 | L single support | −3.94° | −3.94° | +11.82° | −0.0055 m | +0.0170 m | +1.58° |
| 12 | 0.40 | 0.333 | L single support | −3.46° | −3.46° | +10.39° | −0.0004 m | +0.0198 m | +1.39° |
| 16 | 0.53 | 0.444 | L single support | −1.37° | −1.37° | +4.10° | −0.0112 m | +0.0133 m | +0.55° |
| 20 | 0.67 | 0.556 | DS2 (L+R) | +1.37° | +1.37° | −4.10° | −0.0200 m | +0.0006 m | −0.55° |
| 24 | 0.80 | 0.667 | L swing | +3.46° | +3.46° | −10.39° | −0.0123 m | −0.0124 m | −1.39° |
| 28 | 0.93 | 0.778 | L swing | +3.94° | +3.94° | −11.82° | −0.0008 m | −0.0196 m | −1.58° |
| 32 | 1.07 | 0.889 | L swing | +2.57° | +2.57° | −7.71° | −0.0045 m | −0.0176 m | −1.03° |
| 36 | 1.20 | 1.000 | DS1 next cycle | −0.00° | −0.00° | +0.00° | −0.0173 m | −0.0074 m | −0.00° |

Phase-window boundaries (half-open, interface §6 style): DS1 `[0, 5.04)`, L single support
`[5.04, 18.00)`, DS2 `[18.00, 23.04)`, L swing `[23.04, 36.00)`; the R foot stays planted from
f 18.00 into the next cycle (R stance = 23.04 frames, wrapping past f 36). Reading the table:
pelvis yaw and the left arm peak together near f 8–12 (mid right swing), the pelvis is at its
highest around f 12 (mid single support) and lowest around f 20 (double support), and sway
crosses zero while weight transfers between feet (f 20).

## Frame-indexed schedule at 30 fps — first two steps at 1.40 m/s

Same construction with `amplitudeSet(1.40)`: pelvis yaw ±6°, list ±4°, arm swing ±28.0°,
excursion 0.028 m, sway 0.018 m ([S16.2] rows; sway is an artistic default from
[kinetic-chains.md](kinetic-chains.md)). Cycle = 32.14 f, so f 32 sits at φ = 0.996 — the
0.14-frame residue of the fractional cycle:

| frame | t (s) | φ | phase (contacts) | pelvis yaw | list | arm.L | height offset | sway | head yaw |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 0.00 | 0.000 | DS1 (L+R) | −0.00° | −0.00° | +0.00° | −0.0242 m | −0.0066 m | −0.00° |
| 4 | 0.13 | 0.124 | L single support | −4.23° | −2.82° | +19.73° | −0.0237 m | +0.0071 m | +1.69° |
| 8 | 0.27 | 0.249 | L single support | −6.00° | −4.00° | +28.00° | −0.0039 m | +0.0167 m | +2.40° |
| 12 | 0.40 | 0.373 | L single support | −4.29° | −2.86° | +20.01° | −0.0042 m | +0.0166 m | +1.71° |
| 16 | 0.53 | 0.498 | DS2 (L+R) | −0.08° | −0.06° | +0.39° | −0.0239 m | +0.0069 m | +0.03° |
| 20 | 0.67 | 0.622 | L swing | +4.17° | +2.78° | −19.45° | −0.0239 m | −0.0069 m | −1.67° |
| 24 | 0.80 | 0.747 | L swing | +6.00° | +4.00° | −27.99° | −0.0042 m | −0.0166 m | −2.40° |
| 28 | 0.93 | 0.871 | L swing | +4.35° | +2.90° | −20.28° | −0.0039 m | −0.0167 m | −1.74° |
| 32 | 1.07 | 0.996 | DS1 next cycle (f 32.14 exact) | +0.17° | +0.11° | −0.78° | −0.0237 m | −0.0071 m | −0.07° |

Phase windows: DS1 `[0, 3.21)`, L single support `[3.21, 16.07)`, DS2 `[16.07, 19.29)`,
L swing `[19.29, 32.14)`. Compared with the 1.00 table, every channel has grown (arm swing
28° vs 12°, yaw 6° vs 4°, bounce 0.028 vs 0.020 m) while the swing itself barely moved in
time (12.86 f vs 12.96 f of single support — the [S16] swing durations 0.4286 vs 0.4320 s) and
the double-support windows shrank (10.08 → 6.43 f total). That combination — same swing time,
bigger amplitudes, less double support — is what a viewer reads as "brisk".

## Motion curves — swing foot, pelvis height, arm swing

**Swing-foot horizontal profile** is the min-jerk quintic of
[trajectory-design.md](trajectory-design.md) (`s(τ) = 10τ³ − 15τ⁴ + 6τ⁵`) applied over the
swing window. Peaks follow `v_p = 1.875·d/T`, `a_p = 5.7735·d/T²`, `j_p = 60·d/T³` — computed
for each study condition (formulas shown so they transfer; the [S12.3] reference row is
quoted for scale):

| Condition | swing distance | swing time | v_peak | a_peak | j_peak |
| --- | --- | --- | --- | --- | --- |
| 1.00 m/s (computed) | 0.60 m | 0.4320 s | 2.6042 m/s | 18.5619 m/s² | 446.5306 m/s³ |
| 1.40 m/s (computed) | 0.75 m | 0.4286 s | 3.2810 m/s | 23.5720 m/s² | 571.5523 m/s³ |
| package reference walk [S12.3] | 0.7027 m | 0.4108 s | 3.2072 m/s | 24.0396 m/s² | 608.1325 m/s³ |

Both study swings stay inside the reference row's envelope because their swing windows are
slightly longer than the reference 0.4108 s; if an authored cycle compresses swing below
~0.40 s at these step lengths, peaks cross the reference row and the foot begins to "snap".
Vertical foot lift is authored as a separate short bump with terrain-dependent clearance
([../21-locomotion/terrain-and-stairs.md](../21-locomotion/terrain-and-stairs.md) owns
clearance volumes; the illustrative stair band is 0.02–0.05 m, [S11.1]).

**Pelvis height** rides the two-bob curve of the frame tables (maxima at mid single support,
minima in double support) with peak-to-peak 0.020 m / 0.028 m ([S16.1]/[S16.2], typical rows
[Winter2009](sources.md#winter2009)); never the raw 0.0751 m straight-leg double-support drop ([S20.1] — the
determinants exist to absorb it, see [kinetic-chains.md](kinetic-chains.md)).

**Arm swing** is a pure phase function peaking at mid contralateral swing: ±12.0° / ±28.0°
([S16.1]/[S16.2]) scaled per cycle by the seeded ±15% armswing channel. See [variation](movement-quality.md). Arm swing is

not cosmetic: it counter-rotates against the pelvis and reduces the trunk rotation the body
needs [Collins2009](sources.md#collins2009), which is why the robotic baseline (zero arm swing) must *also* zero its
chest counter-rotation to stay self-consistent.

## Expected phase relationships

The relationships a reviewer should be able to point at, each verifiable in the two frame
tables above:

1. **Arm vs same-side leg**: the left arm's forward peak lands at φ ≈ 0.31, mid *right* swing
   ([S9.2] event anchors at the reference speed; identical rule here) — arms and legs beat in
   antiphase [Collins2009](sources.md#collins2009).
2. **Pelvis yaw toward the swing leg**: yaw peaks between contralateral toe-off (R TO at
   φ 0.14 at 1.00 m/s and φ 0.10 at 1.40 m/s; 0.12 in the reference walk, [S9.2]) and
   ipsilateral initial contact, i.e. inside single support —
   table rows f 8–12 (1.00) and f 4–12 (1.40).
3. **Chest counter-rotation**: chest yaw = −0.5 × pelvis yaw throughout; the pair never share
   a sign (checked at every table row).
4. **Head level**: neck cancels 80% of accumulated yaw ([Pozzo1990](sources.md#pozzo1990) stabilization pattern),
   leaving the ±1.6°/±2.4° residuals in the tables — small, alive, never locked.
5. **Height maxima at mid single support** (φ 0.31 / 0.81), **minima in double support**
   (φ 0.06 / 0.56): two bobs per cycle, one per step.
6. **Heel-off precedes toe-off** by the roll interval (heel-off f 12.96 → toe-off f 23.04 at
   1.00 m/s); heel-rise geometry is [S8.1] (0.0592 m at 18° of foot pitch about the ball).
7. **Double support shrinks with speed** (28% → 20%): at 1.40 m/s the DS2 window is 3.2 frames
   wide — weight transfer must be decided before it starts, or it reads as a hop.

## First step, stop and recovery at the two speeds

**First step**. Adapt the first-step law of [21.9](../21-locomotion/locomotion-study.md) to each speed. With 0.32 m in 0.8 s, use exponent 2.5 for a 1 m/s exit and 3.5 for 1.4 m/s. From rest a 70 kg actor gains 70 or 98 N·s of horizontal impulse. Corresponding mean forces are 87.5 and 122.5 N. Both starts share a mean speed of 0.40 m/s despite their different endpoints.

**Stops** (computed with `d = v²/(2a)`, `t = v/a`; the package's 0.5g standard from [S13.1]):

| Route from cruise | 1.00 m/s (computed) | 1.40 m/s (computed) | Reference 1.30 m/s [S13.1] |
| --- | --- | --- | --- |
| in-stance brake at 0.5g | 0.1019 m in 0.2039 s | 0.1998 m in 0.2854 s | 0.1723 m in 0.2650 s |
| capture step `v/ω₀ + 0.05` | 0.3183 + 0.05 = 0.3683 m | 0.4456 + 0.05 = 0.4956 m | 0.4137 + 0.05 = 0.4637 m |

The 1.00 m/s capture value cross-checks [S14.2] exactly (its "capture step for dv = 1.0" row
is the same formula at v = 1.00). Friction gates: both 0.5g stops need `μ ≥ 0.5` ([S13.1]);
mixing brake-then-step is the natural-looking default ([dynamic-recovery.md](dynamic-recovery.md)).

**Standing recovery from a push** is speed-independent — the [S14.1] rows apply as examples
whatever the character was about to do: a push of `dv = 0.25/0.50/1.00 m/s` jumps the XCoM by
`0.0796/0.1591/0.3183 m`. The conservative forward allowance of 0.156 m is exceeded by the last two cases. The 0.1815 m reaction cue is not a physical limit.
`dv = 1.00` needs a capture step of `1.00/3.1421 + 0.05 = 0.3683 m` plus `0.0728 m` of residual
braking at 0.7g ([S14.2]).

**Mid-walk recovery** is where the two speeds differ, because the *planned* next footfall is
already ahead of the character. Slack test (engineering default built on the capture-point
rule [Pratt2006](sources.md#pratt2006); computed, formulas shown): required placement after a push is
`need = (v + dv)/ω₀ + 0.05`; the planned step provides `s`:

| mid-walk push | required (m) | planned step (m) | slack at 1.00 m/s | slack at 1.40 m/s |
| --- | --- | --- | --- | --- |
| dv = 0.25 | 0.4478 / 0.5751 | 0.60 / 0.75 | +0.1522 m — absorb | +0.1749 m — absorb |
| dv = 0.50 | 0.5274 / 0.6547 | 0.60 / 0.75 | +0.0726 m — absorb | +0.0953 m — absorb |
| dv = 1.00 | 0.6865 / 0.8138 | 0.60 / 0.75 | −0.0865 m — extra step | −0.0638 m — extra step |

Solving `need = s` for `dv` gives the largest mid-walk push the planned step can absorb:
`dv_max = (s − 0.05)·ω₀ − v` → **0.7282 m/s at 1.00** and **0.7995 m/s at 1.40** (computed).
Past that, the recovery is one capture step sized `dv/ω₀ + 0.05` beyond the plan, then the
[S14.2] residual brake — at 1.40 m/s the extra step is *smaller* (−0.0638 m deficit) because
the longer planned step carries more slack, even though everything else about 1.40 m/s is
more violent. That inversion is the study's most useful recovery insight.

## Observable weight cues for a viewer

What physically distinguishes the two conditions on screen, each row anchored to a number:

| Cue | 1.00 m/s | 1.40 m/s | Where the number lives |
| --- | --- | --- | --- |
| double-support dwell | 10.08 f per cycle | 6.43 f | [S16.1]/[S16.2] |
| vertical bounce | 0.020 m | 0.028 m | [S16.1]/[S16.2] (typ.) |
| arm swing | 12.0° | 28.0° | [S16.1]/[S16.2] (typ.) |
| head yaw residual | ±1.6° | ±2.4° | frame tables above (0.8 × chain yaw) |
| GRF first peak | 1.10 BW | 1.20 BW | [S16.1]/[S16.2] (typ.), [Weyand2000](sources.md#weyand2000) |
| XCoM (fall-forward reserve) | 0.3183 m | 0.4456 m | [S16.1]/[S16.2], [Hof2005](sources.md#hof2005) |
| stop footprint | 0.1019 m / one step option 0.3683 m | 0.1998 m / 0.4956 m | computed, [S13.1] band |
| sway over stance leg | ±0.020 m | ±0.018 m | amplitude set, [kinetic-chains.md](kinetic-chains.md) |

The GRF rows stay in the [S20.4] two-hump band (peaks 1.10–1.20 BW, valley 0.70 BW) at both
speeds; a flat 1.0 BW trace is the robotic tell quantified next.

## The robotic baseline — definition and numerical comparison

The baseline is a deliberately mechanical variant defined by five authoring choices: trunk
moves at constant cruise speed from frame 0 and stops in two frames; pelvis height, yaw, list
and sway constant; arm swing and chest counter-rotation zero; double support instantaneous
(weight jumps 50/50 between feet); and no weight shift before the first step. It is not a
straw man — every symptom in [diagnosis.md](diagnosis.md) maps onto one of those choices.
The audit (computed values; formulas shown in the table notes):

| Quantity | Human reference | Robotic baseline | Verdict the viewer forms |
| --- | --- | --- | --- |
| first-step impulse | 28 N·s over 0.8 s → mean 35 N = 0.05 BW ([S17.1], computed) | 98 N·s in one frame (0 → 1.40 m/s) → 2940 N = 4.28 BW, `μ_req = 4.28` | impossible friction; reads as "spawn-gliding" |
| stop from 1.40 m/s | 0.5g → 0.1998 m / 0.2854 s (computed, [S13.1] band) | 2 frames → a = 1.40/0.0667 = 21.0 m/s² = 2.14 g, `μ_req = 2.14` | "magnet-brake" |
| COM vertical motion | 0.020 / 0.028 m two-bob excursion ([S16]) | 0 m, constant height | "floating dolly shot" |
| arm swing | 12° / 28° antiphase with legs ([S16], [Collins2009](sources.md#collins2009)) | 0° | "dead arms" |
| double support | 28% / 20% of cycle ([S16]) | 0% (instant transfer) | "weightless flip" between feet |
| XCoM honesty | CoP has 0.3183 / 0.4456 m of work to do each cycle ([Hof2005](sources.md#hof2005)) | CoP never migrates; at any v > 0 the body is formally falling | "ignore gravity" look |
| curve smoothness | bounded jerk: 446.53 / 571.55 m/s³ swing peaks (computed) | C0 seams at start/stop → unbounded jerk spikes | "tweened robot" |
| push dv = 1.00 mid-walk | planned-step slack audit → −0.0638 m deficit → capture step ([S14.2] logic) | no response model | drifts through the push |

Two numbers deserve emphasis because they are *cheap* to enforce and catch most of the look:
the first-step mean force (0.05 BW vs 4.28 BW — a factor of 84) and the stop deceleration
(0.5 g vs 2.14 g — a factor of 4.3). Everything else in the table follows from giving the
channels their [S16] amplitudes and letting one phase clock drive them
([kinetic-chains.md](kinetic-chains.md)).

## Reference implementation

`speedStudy.js` reproduces every table in this file for the two study speeds and any other
speed the caller supplies (timing re-derived from `v = step × cadence`). Pure JavaScript,
ES2015+ module, no dependencies — chain channels and thresholds only; rendering is the
business of the Guide 19 solver stack.

```javascript
// speedStudy.js — ES2015+ module. Two-speed biomechanics study (biomechanics-study.md).
// worked example: [S16.1]/[S16.2] timing rows, [S3.1]/[S3.3] windows, [S13]/[S14] stops/pushes.
// Chain channel formulas: kinetic-chains.md. No Three.js import required.

export const G_EARTH = 9.81;                       // interface section 1
const FPS = 30;
const TAU = Math.PI * 2;

// Alex (interface section 10): mass 70 kg, standing COM 0.9936 m ([S2.1]).
export const CHARACTER = { massKg: 70.0, comHeightM: 0.9936 };
export const omega0 = (c = CHARACTER) => Math.sqrt(G_EARTH / c.comHeightM);   // [S3.1]

// Per-speed timing + amplitude set. 1.00/1.40 rows are [S16.1]/[S16.2]; other speeds
// re-derive timing from v = step * cadence (duty/DS fractions interpolated per 21.1 policy).
const SPEED_ROWS = {
  1.00: { step: 0.60, cadence: 1.667, T: 1.2000, stance: 0.64, ds: 0.28,
          xcom: 0.3183, armDeg: 12.0, excursionM: 0.020, grfPeakBW: 1.10 },
  1.40: { step: 0.75, cadence: 1.867, T: 1.0714, stance: 0.60, ds: 0.20,
          xcom: 0.4456, armDeg: 28.0, excursionM: 0.028, grfPeakBW: 1.20 },
};

export function timingTable(speed) {
  const r = SPEED_ROWS[speed];
  if (!r) throw new Error(`no package row for speed ${speed}; derive one first`);
  const fc = r.T * FPS;                            // cycle length in frames
  return { step: r.step, cadence: r.cadence, T: r.T, stance: r.stance, ds: r.ds,
           xcom: r.xcom, armDeg: r.armDeg, excursionM: r.excursionM,
           grfPeakBW: r.grfPeakBW,
           framesCycle: fc,
           framesStance: fc * r.stance,
           framesSwing: fc * (1 - r.stance),
           framesDS: fc * r.ds,
           framesDS1: fc * r.ds / 2 };             // DS split evenly between transitions
}

// Event ladder in frames. Heel-off at the swing-fraction point of the cycle
// (package convention from [S9.2]: 0.4108 s = 38% of the 62%-stance reference cycle).
export function eventFrames(t) {
  const heelOff = t.framesSwing;
  return { lIC: 0, rTO: t.framesDS1, lHeelOff: heelOff,
           rIC: t.framesCycle / 2, lTO: t.framesCycle * t.stance,
           cycle: t.framesCycle };
}

// Chain channels at one frame (amplitudeSet(speed) of kinetic-chains.md; list and sway
// are artistic defaults from that file; excursion/arm/yaw are [S16] rows).
export function chainAt(frame, t, speed) {
  const ap = speed >= 1.4 ? 6 : 4;                 // pelvis yaw amplitude, deg
  const listA = 4;                                 // pelvic list amplitude, deg
  const sway = speed >= 1.4 ? 0.018 : 0.020;
  const phi = frame / t.framesCycle;
  const py = -ap * Math.sin(TAU * phi);
  return {
    phi,
    pelvisYawDeg: py,
    listDeg: -listA * Math.sin(TAU * phi),
    armLDeg: t.armDeg * Math.sin(TAU * phi),       // left arm forward at mid RIGHT swing
    armRDeg: -t.armDeg * Math.sin(TAU * phi),
    heightOffsetM: -(t.excursionM / 2) * (1 - Math.cos(2 * TAU * (phi - 0.31))),
    swayM: sway * Math.sin(TAU * (phi - 0.06)),
    headYawDeg: -0.8 * (py - 0.5 * py),            // neck cancels 80% of accumulated yaw
  };
}

// Stops and recovery ([S13.1] band; [S14.2] capture logic).
export const brakeStop = (v, decelG = 0.5) =>
  ({ distanceM: (v * v) / (2 * decelG * G_EARTH), timeS: v / (decelG * G_EARTH), muRequired: decelG });
export const captureStep = (v, marginM = 0.05) => v / omega0() + marginM;

// Mid-walk push slack: required placement (v+dv)/omega0 + margin vs planned step length.
// Positive slack = planned step absorbs the push; negative = an extra capture step is needed.
export function pushSlack(v, dv, plannedStepM) {
  const need = (v + dv) / omega0() + 0.05;
  return { requiredM: need, plannedM: plannedStepM, slackM: plannedStepM - need };
}
// Largest mid-walk push the planned step absorbs: solve need = s for dv.
export const maxAbsorbablePush = (v, plannedStepM) => (plannedStepM - 0.05) * omega0() - v;

// Robotic-baseline audit (biomechanics-study.md table). stopFrames is the baseline's abrupt
// stop; the start ramps to `speed` in one frame. Everything else is the human reference row.
export function baselineAudit(speed, t, stopFrames = 2) {
  const dtStop = stopFrames / FPS;
  const stopDecel = speed / dtStop;                        // m/s^2
  const startImpulse = CHARACTER.massKg * speed;           // N s (one frame ramp)
  const startForce = startImpulse / (1 / FPS);             // N over one frame
  return {
    startImpulseNs: startImpulse,
    startForceBW: startForce / (CHARACTER.massKg * G_EARTH),   // human window: 0.05 BW
    startMuRequired: startForce / (CHARACTER.massKg * G_EARTH),
    stopDecelMps2: stopDecel,
    stopDecelG: stopDecel / G_EARTH,                           // human stop: 0.5 g
    stopMuRequired: stopDecel / G_EARTH,
    excursionM: 0, armSwingDeg: 0, dsFraction: 0,              // baseline zeroes [S16] channels
    humanXcomM: t.xcom,                                        // CoP work the baseline skips
  };
}
```

Worked values: `timingTable(1.00)` → T 1.2000 s, 36.00 f, stance 23.04 f, DS 10.08 f
([S16.1]); `eventFrames` → R TO 5.04 f, R IC 18.00 f, L TO 23.04 f; `chainAt(8, …, 1.00)` →
pelvis yaw −3.94°, arm.L +11.82°, height −0.0055 m (table above); `chainAt(24, …, 1.40)` →
yaw +6.00°, arm.L −27.99° ([S16.2] amplitudes); `brakeStop(1.40)` → 0.1998 m / 0.2854 s
(computed, 0.5 g band [S13.1]); `captureStep(1.00)` → 0.3683 m ([S14.2] cross-check),
`captureStep(1.40)` → 0.4956 m (computed); `pushSlack(1.40, 1.00, 0.75)` → −0.0638 m;
`maxAbsorbablePush(1.00, 0.60)` → 0.7282 m/s (computed); `baselineAudit(1.40, …)` →
start 4.28 BW / stop 2.14 g (computed).

## Degeneracies and visible artifacts

- **Rounding the 1.40 cycle to 32 frames** (+0.45% speed error): harmless alone, but if the
  *contact windows* round to integers while the root keeps the fractional cycle, feet drift
  0.14 frames per cycle — visible as slow foot-slide after ~20 cycles. Keep contacts on the
  fractional schedule ([../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md)).
- **Amplitudes without the clock**: using the 28° arm swing of [S16.2] with the 36-frame
  cycle of [S16.1] produces arms that beat against a slow stride — amplitude and timing are
  one package, always fetched together (`timingTable` + `amplitudeSet`).
- **Head residual removed instead of kept**: cancelling 100% of accumulated yaw reads as a
  gimbal-stabilized head; the ±1.6–2.4° residual is the *desired* output of the 0.8 gain
  ([Pozzo1990](sources.md#pozzo1990) stabilization is partial, not perfect).
- **Capture step computed at the wrong ω₀**: Bri's COM height (0.9142 m, [S3.2]) with Alex's
  rows shifts capture distances by ~4% — always derive ω₀ from the moving character's spec.
- **Slack test applied to the wrong foot**: `need` is measured from the *stance* foot at push
  time; measuring from the swing foot double-counts and invents recoveries.
- **Baseline shipped accidentally**: a "fixed" build that zeroes excursion/sway/arm channels
  while keeping [S16] timing is the robotic baseline with a limp — audit the channel
  amplitudes, not just the schedule.
- **Push response without residual brake**: after any capture step the character still moves;
  skipping the 0.0728 m / 0.7 g brake ([S14.2]) reads as a stutter followed by a teleport-stop
  (see [dynamic-recovery.md](dynamic-recovery.md)).

## Pitfalls and corrections

- The [S16] "typ." rows (arm swing, excursion, GRF peaks) are literature ranges
  ([Winter2009](sources.md#winter2009), [Weyand2000](sources.md#weyand2000)), not per-character constants; the frame tables' derived
  channels are package conventions — retune per character, never per frame.
- The mid-walk slack test is an engineering default: the XCoM condition it builds on is
  [Hof2005](sources.md#hof2005) and the stepping policy is [Pratt2006](sources.md#pratt2006); neither paper prescribes animation — they
  bound where the foot must be, and the slack arithmetic merely compares that bound with the
  plan.
- Do not read the two speeds as a "slow = safe" rule: XCoM reserve *grows* with speed
  (0.3183 → 0.4456 m) but so does the planned-step slack that pays for it; recovery capacity
  is the *difference* (computed `maxAbsorbablePush`), not either number alone.
- First-step numbers are shared by both speeds only because the study starts from idle; a
  start *during* walking (step-over-step acceleration) re-uses the cruise windows instead
  ([S17.1] run-acceleration row).
- The robotic baseline exists to be diagnosed, not shipped: its five choices map one-to-one
  onto the symptom rows of [diagnosis.md](diagnosis.md); fixes live in
  [kinetic-chains.md](kinetic-chains.md) (channels), [movement-quality.md](movement-quality.md)
  (variation and settle), [forces-and-weight.md](forces-and-weight.md) (impulse/friction) and
  [dynamic-recovery.md](dynamic-recovery.md) (recovery ladder).
