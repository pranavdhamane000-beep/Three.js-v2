[Package index](../index-human-19-21.md) · [Guide 21: Locomotion](index.md)

# 21.1 · Gait and phase — walking and running as a reusable clock

**Guide 21 · Topic 1** · File `gait-and-phase.md`

**Read when** you must convert a commanded speed into cadence, step length, phase windows and left/right contact schedules, or when a gait looks mechanically wrong and you need canonical timing to compare against.
**Required inputs** [Shared interface](../interface-human-19-21.md) (§5 `CharacterSpec`, §9 time conventions); commanded speed in m/s; step length target from [21.2](trajectory-and-footsteps.md) or cadence target.
**Expected outputs** derivations of cadence, stride and cycle time from speed; the per-frame phase-advance rule; Perry-style phase windows; left/right contact schedules consumable as `PoseSample.contacts` intervals; numeric timing tables at 24, 30 and 60 fps for Alex and Bri; the complete `gait-timing.js` listing.
**Prerequisites** [Shared interface](../interface-human-19-21.md) · **Related** [21.2](trajectory-and-footsteps.md) · [21.5](whole-body-gait.md) · [19.5 contacts](../19-full-body-ik/contacts.md) · [20.3 kinetic chains](../20-biomechanics/kinetic-chains.md) · **Revision notes** [scope and corrections](../motion-integration.md)

## Contents

1. [The walking cycle as a clock](#the-walking-cycle-as-a-clock)
2. [Symbol table](#symbol-table)
3. [Deriving cadence, stride and cycle time from speed](#deriving-cadence-stride-and-cycle-time-from-speed)
4. [Phase advancement per frame and frame quantization](#phase-advancement-per-frame-and-frame-quantization)
5. [Left and right contact schedules and event timing](#left-and-right-contact-schedules-and-event-timing)
6. [Timing tables at 24, 30 and 60 fps for both characters](#timing-tables-at-24-30-and-60-fps-for-both-characters)
7. [Running phases: contact, flight and duty factor](#running-phases-contact-flight-and-duty-factor)
8. [Speed transitions: what moves with speed](#speed-transitions-what-moves-with-speed)
9. [Complete listing: `gait-timing.js`](#complete-listing-gait-timingjs)
10. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
11. [Pitfalls and corrections](#pitfalls-and-corrections)

## The walking cycle as a clock

A gait cycle is one complete left-plus-right event sequence: initial contact of one foot, its
stance, swing, and return to initial contact. All timings in this guide are fractions of that
cycle, so every speed change re-uses the same clock. The package convention starts the cycle at
the **left foot's initial contact** (L-IC); all event times below follow that convention.

The eight canonical phase names and their typical percent windows ([PerryBurnfield2010](sources.md#perryburnfield2010),
clinical observation of adult walking; treat as ranges, not hard rules; the same partition is
used by [Whittle2007](sources.md#whittle2007)):

| Perry phase | Window (% of T) | Foot doing it | Contact event that bounds it |
| --- | --- | --- | --- |
| Initial contact (IC) | 0–2 | left | heel touches at 0% |
| Loading response (LR) | 2–12 | left | right toe-off at 12% ends initial double support |
| Midstance (MSt) | 12–31 | left | single support |
| Terminal stance (TSt) | 31–50 | left | heel-off during this window; right IC at 50% |
| Pre-swing (PSw) | 50–62 | left | second double support; left toe-off at 62% |
| Initial swing (ISw) | 62–75 | left | foot leaves floor |
| Mid swing (MSw) | 75–87 | left | foot passes under body |
| Terminal swing (TSw) | 87–100 | left | decelerates toward next IC |

With the package's walking defaults (62% stance, 38% swing, 24% total double support split as
two 12% windows — typical values for comfortable adult walking, see [PerryBurnfield2010](sources.md#perryburnfield2010) and
[Winter2009](sources.md#winter2009)), the whole cycle reduces to six events at 0, 12, 38, 50, 62, 88 and 100% of T:

```text
Walking cycle, percent of T (starts at L-IC):

 0%      12%          38%      50%      62%           88%      100%
 |L IC   |R TO        |L heel  |R IC    |L TO         |R heel  |L IC (next)
 |       |  off        |        |        |  off         |
 |<-L stance (62%)........................->|<-L swing (38%)...........>|
 |R stance|<-R swing (38%)........>|<-R stance to cycle boundary........>|

 |<-DS1 12%->|              |<-DS2 12%->|
```

Plain language: both feet are on the floor twice per cycle (12% each), each foot carries the
body alone for 38%, and each foot is in the air for 38%.

```mermaid
stateDiagram-v2
    LStance --> LDoubleSupport2: right IC at 50%
    LDoubleSupport2 --> LSwing: left TO at 62%
    LSwing --> LStance: left IC at 100% (= 0%)
    note right of LSwing: RStance and RSwing run the same schedule shifted by T/2
```

Plain language: the left foot's stance ends in a second double-support window, then it swings
and lands again exactly one cycle later; the right foot runs the same schedule half a cycle
offset.

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `v` | commanded progression speed | m/s |
| `L_step` | step length (one footfall to the next, alternating feet) | m |
| `L_stride` | stride length (same foot, two steps) = 2·`L_step` | m |
| `f_cad` | cadence (steps per second) | 1/s (Hz) |
| `T` | gait cycle duration = `L_stride`/`v` | s |
| `φ` | cycle phase in [0, 1); 0 and 1 = L-IC | – |
| `Δφ` | phase advance per rendered frame = (1/fps)/`T` | – |
| `d_stance`, `d_swing`, `d_DS` | stance/swing/double-support fractions | – |
| `N_cyc` | cycle length in frames = round(`T`·fps) | frames |
| `T′` | realized cycle after rounding = `N_cyc`/fps | s |
| `L_leg` | hip-to-ankle leg length (max reach) | m |
| `θ_half` | hip angle that spans half a step with a straight knee | rad |
| `fps` | public frame rate (24/30/60 in the tables) | 1/s |

## Deriving cadence, stride and cycle time from speed

Each footfall advances the body one step length, so cadence follows directly from speed:

```text
f_cad = v / L_step            [steps/s]  (m/s divided by m)
L_stride = 2 · L_step         [m]
T = L_stride / v = 2·L_step/v [s]
steps/min = 60 · f_cad        (multiply by 60)
km/h = 3.6 · (m/s)            (1.30 m/s = 4.68 km/h)
```

**Worked example — Alex walking at 1.30 m/s with step 0.7027 m [S9.1]:**

- cadence = 1.30 / 0.7027 = **1.8500 steps/s** = 111.0 steps/min (conversion ×60) [S9.1]
- stride = 2 × 0.7027 = **1.4054 m** [S9.1]
- T = 1.4054 / 1.30 = **1.0811 s** [S9.1]
- stance (62%) = **0.6703 s**, swing (38%) = **0.4108 s** [S9.1]
- double support total (24%) = **0.2595 s**, initial DS (12%) = **0.1297 s** [S9.1]

**Worked example — Bri walking at 1.22 m/s with step 0.6162 m [S9.2]:**

- cadence = 1.22 / 0.6162 = **1.9799 steps/s** = 118.8 steps/min [S9.2]
- stride = 2 × 0.6162 = **1.2324 m**; T = 1.2324 / 1.22 = **1.0102 s** [S9.2]
- stance = **0.6263 s**, swing = **0.3839 s**, DS total = **0.2424 s**, initial DS = **0.1212 s** [S9.2]

Note that Bri, being shorter (leg 0.8160 m [S1.2] vs 0.8592 m [S1.1]) but moving only slightly
slower, walks with *higher* cadence and *shorter* steps. Speed alone never fixes timing; you
need speed **and** one of (step, cadence).

**Leg-length feasibility bound.** With a straight knee, a foot planted `d` ahead/behind the hip
requires `d = L_leg · sin θ`. A step spans ±`L_step`/2 about the hip line, so the required hip
excursion is

```text
θ_half = asin( (L_step/2) / L_leg )      [rad; convert ×180/π for degrees]
```

Alex: asin(0.7027/2 / 0.8592) = asin(0.3513/0.8592) = **24.13°** (computed with the formula
above). Bri: asin(0.3081/0.8160) = **22.18°**. Both sit inside the interface hip pitch limits
[−25°, +125°] (§8 of the interface; animation-grade defaults), with margin for terrain. If a
commanded step pushes `θ_half` past the usable hip range (keep 5° margin), the step is
infeasible: either slow down, raise cadence, or bend the knee more — see
[21.2](trajectory-and-footsteps.md) for the planner-side clamp.

## Phase advancement per frame and frame quantization

The phase clock is a pure function of time, never of previous poses:

```text
φ(t) = ((t − t_cycle0) / T) mod 1        t = frame / fps  (interface §9)
Δφ per frame = (1/fps) / T
```

At 30 fps, Alex's Δφ = 0.033333 / 1.0811 = **0.030821 cycle/frame** (3.082% per frame). Phase
fractions map to phase names by the Perry table above.

**Frame quantization.** Public schedules want integer frame indices, so the cycle is rounded to
a whole number of frames `N_cyc = round(T·fps)`, which shortens or lengthens the realized cycle
T′ = N_cyc/fps. At fixed stride the relative speed error is T/T′ − 1.
- Alex at 30 fps goes from about 32.43 to 32 frames, giving about 1.318 m/s and +1.35%.

- Bri at 30 fps: T·30 = 30.30 → N_cyc = 30, T′ = 1.00000 s, realized speed = 1.2324/1.0 =
  **1.2324 m/s**; printed error **1.01 %** [S9.2].

Use exact timing for planning or quantize the whole cycle. For non-looping output round **absolute** landing and toe-off frames once. Never subtract double support from swing. Double support is contained in stance.

## Left and right contact schedules and event timing

Contacts are half-open intervals `[startFrame, endFrame)` per the interface §6. Alex walking
with the cycle quantized to 32 frames (T′ = 1.06667 s), cycle starting at L-IC on frame 0:

| Foot | Continuous interval (s) | 32-frame cycle | Phase |
| --- | --- | --- | --- |
| L | [0, 0.6703) | [0, 20) | stance |
| L | [0.6703, 1.0811) | [20, 32) | swing |
| R | [0, 0.1297) | [0, 4) | previous stance tail |
| R | [0.1297, 0.5405) | [4, 16) | swing |
| R | [0.5405, 1.2108) | [16, 36) | stance across boundary |

The two clocks are alternatives. At frames 0–3 and 16–19 both feet are down.

Event timing for the exact (unquantized) cycle, Alex [S9.3]:

| Event | Time (s) | Frame at 30 fps | Meaning |
| --- | --- | --- | --- |
| R toe-off (contralateral) | 0.1297 | 3.89 | ends initial DS |
| L heel-off | 0.4108 | 12.32 | starts terminal-stance push |
| R initial contact | 0.5405 | 16.22 | starts second DS |
| L toe-off | 0.6703 | 20.11 | L-TO; ends L stance |
| R heel-off | 0.9513 | 28.54 | starts R push |
| L initial contact (next) | 1.0811 | 32.43 | cycle wraps |

These six numbers are the whole schedule: they define both feet by symmetry (R runs the same
list shifted by T/2 = 0.5405 s), and they are what [21.3](foot-roll-and-lock.md) uses to decide
which foot marker is pinned at any instant, and what [21.6](transitions.md) uses as blend
triggers.

## Timing tables at 24, 30 and 60 fps for both characters

Continuous frame durations are given first. Parentheses are independent rounded displays, not scheduling instructions. Use the shared quantization rule for output.
frame counts used in public schedules.

**Alex walking 1.30 m/s [S9.1]:**

| fps | cycle | stance | swing | double support |
| --- | --- | --- | --- | --- |
| 24 | 25.95 (26) | 16.09 (16) | 9.86 (10) | 6.23 (6) |
| 30 | 32.43 (32) | 20.11 (20) | 12.32 (12) | 7.78 (8) |
| 60 | 64.86 (65) | 40.22 (40) | 24.65 (25) | 15.57 (16) |

**Bri walking 1.22 m/s [S9.2]:**

| fps | cycle | stance | swing | double support |
| --- | --- | --- | --- | --- |
| 24 | 24.24 (24) | 15.03 (15) | 9.21 (9) | 5.82 (6) |
| 30 | 30.30 (30) | 18.79 (19) | 11.52 (12) | 7.27 (7) |
| 60 | 60.61 (61) | 37.58 (38) | 23.03 (23) | 14.55 (15) |

Observe that rounding cycle and phase counts independently can
violate the 62/38 split by ±1 frame; the schedule builder must reconcile by assigning the
residual to swing, which is the least visible channel.

## Running phases: contact, flight and duty factor

Running replaces the two double-support windows with **flight**: exactly one foot down for a
short contact, then neither. The duty factor (contact fraction of the cycle) drops from 0.62 to
about 1/3:

**Alex running 3.20 m/s [S9.4]:** T = **0.7200 s**; contact = **0.2400 s** (duty 33.3%);
flight per transition = **0.1200 s**; step = **1.1520 m**; stride = **2.3040 m**; cadence =
**2.7778 steps/s**. Vertical take-off velocity **1.1772 m/s**, flight apex rise **0.0706 m**
[S9.4]. Derivation convention of those last two rows: they are computed from the *total
airborne time per cycle* (2 × 0.12 s = 0.24 s) as `v_up = g·t_air/2 = 9.81·0.24/2 = 1.1772 m/s`
and `h_apex = v_up²/(2g) = 0.0706 m` — matches [S9.4] exactly. Per single 0.12 s flight the
equivalent values are half (0.5886 m/s, 0.0177 m); state which convention your animation uses,
because it decides how much the COM rises between footfalls.

Run event timing, Alex [S9.4]:

| Event | Time (s) | Frame at 30 fps |
| --- | --- | --- |
| L initial contact | 0.0000 | 0.00 |
| L toe-off | 0.2400 | 7.20 |
| R initial contact | 0.3600 | 10.80 |
| R toe-off | 0.6000 | 18.00 |
| L initial contact (next) | 0.7200 | 21.60 |

Frame tables for Alex running [S9.4]: 24 fps → cycle 17.28 f, contact 5.76 f, flight 2.88 f;
30 fps → **21.60 / 7.20 / 3.60**; 60 fps → 43.20 / 14.40 / 7.20.

**Bri running 2.80 m/s [S9.5]:** T = **0.7000 s**; contact = **0.2350 s** (duty 33.6%);
flight per transition = **0.1150 s**; step = **0.9800 m** (stride 1.96 m; cadence = 2 steps /
0.70 s = 2.8571 steps/s, derived).

Why running is not "fast walking": duty factor, not cadence, is the qualitative switch. Faster
top speeds come from greater ground forces during contact, not from faster leg-swing frequency
([Weyand2000](sources.md#weyand2000), inverse-speed measurements on a treadmill population) — so procedurally you
extend contact force cues (deeper stance knee yield on landing, stronger push-off heel rise
from [21.3](foot-roll-and-lock.md)) rather than only shrinking `T`.

## Speed transitions: what moves with speed

Phase fractions themselves drift with speed. The two-speed comparison for Alex [S16.1, S16.2]
uses illustrative COM, arm and force values. See [Winter2009](sources.md#winter2009) for biomechanics background.

| Quantity | 1.00 m/s [S16.1] | 1.40 m/s [S16.2] |
| --- | --- | --- |
| step / cadence | 0.60 m / 1.667 steps/s (100/min) | 0.75 m / 1.867 steps/s (112/min) |
| cycle T | 1.2000 s | 1.0714 s |
| stance / swing | 64% / 36% | 60% / 40% |
| double support | 28% (10.08 f @30) | 20% (6.43 f @30) |
| XCoM offset v/ω₀ | 0.3183 m | 0.4456 m |
| arm swing amplitude (typ.) | 12.0° | 28.0° |
| COM vertical excursion (typ.) | 0.020 m | 0.028 m |
| GRF first peak (typ.) | 1.10 BW | 1.20 BW |

Engineering consequences for the phase machine: interpolate the phase fractions with speed
(the `deriveWalkCycle` listing takes fractions as a parameter), shrink double support toward
zero as speed approaches the walk–run boundary, and let arm amplitude follow
[20.3](../20-biomechanics/kinetic-chains.md). Walking in short bouts with frequent stops is the
human pattern ([Orendurff2008](sources.md#orendurff2008)); infinite perfectly steady gait reads as robotic.

## Complete listing: `gait-timing.js`

Pure scalar math; no Three.js objects required. Everything the tables above contain is
reproducible from these functions.

```js
// gait-timing.js — derive walk/run cycle timing from speed, step length and phase fractions.
// Educational listing for Guide 21.1. ES2015+ module; no external imports needed.

/** steps/min -> steps/s (divide by 60). */
export function stepsPerMinToHz(spm) { return spm / 60; }

/** m/s -> km/h (multiply by 3.6). */
export function msToKmh(v) { return v * 3.6; }

/**
 * Derive the full walking cycle. Default fractions are the package walking
 * defaults (62/38 with 24% double support split into two 12% windows).
 */
export function deriveWalkCycle(v, step, frac) {
  const f = frac ?? { stance: 0.62, swing: 0.38, doubleSupport: 0.24 };
  const cadence = v / step;                 // steps/s
  const stride = 2 * step;                  // m
  const T = stride / v;                     // s
  return {
    cadence, stride, T,
    stance: f.stance * T,
    swing: f.swing * T,
    doubleSupport: f.doubleSupport * T,
    initialDoubleSupport: 0.5 * f.doubleSupport * T,
  };
}

/**
 * Frame-quantized schedule. Rounds only the cycle length; phase frames are
 * derived from it. Residual rounding is assigned to swing (least visible).
 */
export function quantizeToFrames(T, fps, frac) {
  const f = frac ?? { stance: 0.62, swing: 0.38, doubleSupport: 0.24 };
  const exactCycleFrames = T * fps;
  const cycleFrames = Math.round(exactCycleFrames);
  const Trealized = cycleFrames / fps;
  const speedError=T/Trealized-1;
  const stanceFrames=Math.round(f.stance*cycleFrames);
  const swingFrames=cycleFrames-stanceFrames;
  const dsFrames=Math.max(0,2*stanceFrames-cycleFrames);

  return { exactCycleFrames, cycleFrames, Trealized, speedError, stanceFrames, swingFrames, dsFrames };
}

/**
 * Event times as fractions of the cycle, starting at left initial contact.
 * Boundaries follow the six-event reduction of the Perry windows.
 */
export function walkEventTimes(T) {
  return {
    RToeOff: 0.12 * T,          // contralateral toe-off ends initial DS
    LHeelOff: 0.38 * T,
    RInitialContact: 0.50 * T,
    LToeOff: 0.62 * T,
    RHeelOff: 0.88 * T,
    LInitialContactNext: 1.00 * T,
  };
}

/**
 * Half-open [start, end) contact intervals for both feet in seconds,
 * cycle starting at L-IC on t=0. R schedule = L schedule shifted by T/2.
 */
export function walkContactIntervals(T, frac) {
  const f = frac ?? { stance: 0.62, swing: 0.38, doubleSupport: 0.24 };
  const stance = f.stance * T;
  const half = 0.5 * T;
  const L = { stanceStart: 0, stanceEnd: stance, swingStart: stance, swingEnd: T };
  const R = { stanceStart: half, stanceEnd: half + stance, swingStart: half + stance, swingEnd: half + T };
  return { L, R, halfCycle: half };
}

/** Derive a running cycle from speed and contact (duty) fraction. */
export function deriveRunCycle(v, step, contactFraction, T) {
  const stride = 2 * step;                        // m
  const cycle = T ?? stride / v;                  // s (pass T to use measured value)
  const contact = contactFraction * cycle;        // s
  const flightPerTransition = (cycle - 2 * contact) / 2; // s
  return { cadence: 2 / cycle, stride, T: cycle, contact, flightPerTransition };
}

/** Frame table rows for one cycle at a given fps (walk or run). */
export function frameTable(T, fps) {
  const exact = T * fps;
  return { fps, exactCycleFrames: exact, rounded: Math.round(exact) };
}

/** Demo reproducing the S9 tables for both characters. */
export function demo() {
  const lines = [];
  const walkA = deriveWalkCycle(1.30, 0.7027);
  lines.push(`A walk: cadence ${walkA.cadence.toFixed(4)} 1/s, T ${walkA.T.toFixed(4)} s,` +
    ` stance ${walkA.stance.toFixed(4)} s, swing ${walkA.swing.toFixed(4)} s`);
  const walkB = deriveWalkCycle(1.22, 0.6162);
  lines.push(`B walk: cadence ${walkB.cadence.toFixed(4)} 1/s, T ${walkB.T.toFixed(4)} s,` +
    ` stance ${walkB.stance.toFixed(4)} s, swing ${walkB.swing.toFixed(4)} s`);
  for (const fps of [24, 30, 60]) {
    const qa = quantizeToFrames(walkA.T, fps);
    const qb = quantizeToFrames(walkB.T, fps);
    lines.push(`fps ${fps}: A cycle ${qa.exactCycleFrames.toFixed(2)} f (${qa.cycleFrames}),` +
      ` err ${(qa.speedError * 100).toFixed(2)}% | B cycle ${qb.exactCycleFrames.toFixed(2)} f` +
      ` (${qb.cycleFrames}), err ${(qb.speedError * 100).toFixed(2)}%`);
  }
  const runA = deriveRunCycle(3.20, 1.1520, 0.3333, 0.72);
  lines.push(`A run: T ${runA.T.toFixed(4)} s, contact ${runA.contact.toFixed(4)} s,` +
    ` flight/transition ${runA.flightPerTransition.toFixed(4)} s`);
  const ev = walkEventTimes(walkA.T);
  lines.push(`A walk events @30fps: R TO ${(ev.RToeOff * 30).toFixed(2)} f,` +
    ` R IC ${(ev.RInitialContact * 30).toFixed(2)} f, L TO ${(ev.LToeOff * 30).toFixed(2)} f`);
  return lines.join("\n");
}
```

Calling `demo()` prints the [S9.1]/[S9.2] cadence and cycle values, the 24/30/60 fps rows with
the quantized speed differences, run contact and flight split, and event frames. Expect small differences from rounding.

## Degeneracies and visible artifacts

- **Zero or negative speed** divides by zero in `v / L_step`; clamp the phase clock to
  standstill and drive idle sway instead (see [21.6](transitions.md)).
- **Very slow walking** pushes double support toward 100% of the cycle; the two DS windows
  merge and "swing" becomes a weight shift. Detect `d_DS ≥ 0.5` and switch to a
  shift-based slow gait instead of fighting the state machine.
- **Frame-rounding drift**: rounding phases independently of the cycle splits events apart
  (a toe-off landing after the next IC). Always derive phase frames from `N_cyc` with one
  residual absorbed by swing.
- **Cycle-length quantization changes speed** (1.35% / 1.01% [S9.1, S9.2]); if a shot must hold
  an exact speed, keep exact `T` and publish fractional event times via
  [21.8](deterministic-evaluation.md).
- **Asymmetric feet**: Alex's foot (0.2660 m [S1.1]) and Bri's (0.2320 m [S1.2]) have different
  heel-to-ball lengths, so terminal-stance timing can differ per foot if you time push-off by
  heel rise rather than by the phase clock; keep the clock authoritative.

## Pitfalls and corrections

- Using cadence alone to speed up a walk ("run feels like fast walk") — re-derive step length
  and duty together; see the run section and [diagnosis.md](diagnosis.md).
- Blending at arbitrary times instead of contact events — see [21.6](transitions.md).
- Treating the Perry percent windows as exact — they are typical adult ranges
  ([PerryBurnfield2010](sources.md#perryburnfield2010)); the package quantizes them to the six-event clock above.
- Full symptom table: [diagnosis.md](diagnosis.md).
