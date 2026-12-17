[Package index](../index-human-19-21.md) · [Guide 20: Biomechanics](index.md)

# Guide 20 — Human biomechanics and natural movement: subject index

**Guide 20 · File `index.md`**

Guide 20 supplies the *numbers and curves* that make Guide 19's solver stack and Guide 21's
planner produce movement that reads human: segment masses and the whole-body centre of mass,
plausible forces and weight cues, the phase-driven kinetic chain, curve families for every
transition, quality parameters, recovery thresholds, and a two-speed study that binds it all
to frame-indexed worked example. Guide 19 consumes the mass/COM/ω₀ quantities
([../19-full-body-ik/balance-control.md](../19-full-body-ik/balance-control.md)); Guide 21
consumes the timing tables and chain amplitudes
([../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md)). See [examples](../coverage-human-19-21.md), provenance in

[sources.md](sources.md), troubleshooting in [diagnosis.md](diagnosis.md).

## Topic table

| Topic file | Read when | Prerequisites | Key equations / algorithms | Worked example | Related files | Common pitfalls |
| --- | --- | --- | --- | --- | --- | --- |
| [segment-mechanics.md](segment-mechanics.md) | before any weight, balance or load-transfer decision — you need segment masses, COMs, inertias, momentum | [../interface-human-19-21.md](../interface-human-19-21.md) §5 | mass-weighted COM `Σmᵢyᵢ/Σmᵢ`; rod inertias `ml²/12`, `ml²/3`; `p = Mv`, `L = Iω` | full [S2.1]/[S2.2] COM tables for Alex and Bri; 35 mm COM shift from a table swap | [forces-and-weight.md](forces-and-weight.md), [../19-full-body-ik/kinematic-chain.md](../19-full-body-ik/kinematic-chain.md) | mixing Dempster and de Leva tables; pairing `.L/R` rows wrong |
| [forces-and-weight.md](forces-and-weight.md) | a shot must *feel* heavy: braking, impacts, friction limits, load sharing | [segment-mechanics.md](segment-mechanics.md) | impulse `J = Δp`; `μ_req = a/g`; cycle closure `∫Fz dt = M g T_c`; 9-item cannot-infer list | one stop, three honest routes (0.1723 m brake vs 0.4637 m capture, [S13.1]) | [trajectory-design.md](trajectory-design.md), [../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md) | flat 1.0 BW GRF; deriving forces from poses; `μ` reused across surfaces |
| [kinetic-chains.md](kinetic-chains.md) | walk/turn/stop looks segmented — dead arms, glued head, square pelvis | [segment-mechanics.md](segment-mechanics.md), [trajectory-design.md](trajectory-design.md) | one phase clock → pelvis → spine → chest → arms → head; `θ_c = −k_c·θ_p`; head gain 0.8 | chain channels at φ = 0.31/0.56 for 1.00 m/s ([S16.1], [S19]) | [../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md), [movement-quality.md](movement-quality.md) | per-bone oscillators (rejected); full 0.0751 m pelvis drop instead of 0.020–0.028 m |
| [trajectory-design.md](trajectory-design.md) | authoring *how* anything travels between two states without kinks or overshoot | [segment-mechanics.md](segment-mechanics.md) | min-jerk quintic `10τ³−15τ⁴+6τ⁵`; peaks `1.875Δx/T`, `5.7735Δx/T²`, `60Δx/T³`; Hermite; damped follower | weight-shift profile table 0.10 m / 0.50 s ([S12.2]); 1.514Δ overshoot demo | [../21-locomotion/transitions.md](../21-locomotion/transitions.md), [../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md) | cubic Hermite with hostile tangents; C0 seams; rest quintic reused with moving endpoints |
| [movement-quality.md](movement-quality.md) | motion is correct but flat: no anticipation, metronome stride, endless jitter | [trajectory-design.md](trajectory-design.md), [kinetic-chains.md](kinetic-chains.md) | 20/60/20 anticipation/action/follow-through; first-order lag `gap = Δ·e^{−t/τ}`; seeded `mulberry32(fnv1a(seed:channel:context))` | [S19] indexed samples and bounded mapping | [../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md), [../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md) | per-frame variation; variation breaking locked contacts; unbounded fatigue |
| [dynamic-recovery.md](dynamic-recovery.md) | starts, stops, pushes, stumbles — choosing ankle/hip/step/simulate | [forces-and-weight.md](forces-and-weight.md), [trajectory-design.md](trajectory-design.md) | `ω₀ = √(g/z)`; `XCoM = COM + v/ω₀`; authored ankle 0.1815 m / hip 0.2560 m windows ([S3.3]); capture `v/ω₀ + 0.05` | push dv = 1.0 → 0.3683 m capture + 0.0728 m brake ([S14.2]) | [../19-full-body-ik/balance-control.md](../19-full-body-ik/balance-control.md), [../21-locomotion/transitions.md](../21-locomotion/transitions.md) | thresholds past LIPM assumptions; capture without margin or residual brake |
| [biomechanics-study.md](biomechanics-study.md) | you need the whole guide demonstrated: two speeds, frame tables, robotic baseline | [kinetic-chains.md](kinetic-chains.md), [dynamic-recovery.md](dynamic-recovery.md) | event ladders in 30 fps frames; swing peaks `60Δx/T³`; mid-walk push slack `(v+dv)/ω₀ + 0.05` vs plan | frame-indexed first-two-steps tables at 1.00/1.40 m/s ([S16]); baseline audit 4.28 BW start | [../21-locomotion/locomotion-study.md](../21-locomotion/locomotion-study.md), [../19-full-body-ik/solver-study.md](../19-full-body-ik/solver-study.md) | amplitudes fetched without their clock; rounding contacts off the fractional cycle |

## Lookup terms and aliases

| Ordinary language | Technical name(s) | Where |
| --- | --- | --- |
| centre of mass, balance point | COM / center of mass, whole-body CoM, `z_com` | [segment-mechanics.md](segment-mechanics.md) |
| where the weight sits on the foot | CoP / centre of pressure / center of pressure; ZMP (zero moment point, Guide 19's formulation) | [forces-and-weight.md](forces-and-weight.md), [../19-full-body-ik/balance-control.md](../19-full-body-ik/balance-control.md) |
| where a fall is heading | XCoM / extrapolated CoM, capture point / capture step | [dynamic-recovery.md](dynamic-recovery.md) |
| smoothness-limited motion | min-jerk / minimum-jerk, jerk-limited, the 10-15-6 quintic, "smoothstep" family | [trajectory-design.md](trajectory-design.md) |
| twist against yourself | counter-rotation, trunk rotation, arm swing antiphase | [kinetic-chains.md](kinetic-chains.md) |
| which foot is where | stance / swing, IC (initial contact, heel strike), TO (toe-off), heel-off, double support (DS), duty factor | [kinetic-chains.md](kinetic-chains.md), [../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md) |
| ground push | GRF / ground reaction force, measured in BW (body weights), two-hump vertical profile | [forces-and-weight.md](forces-and-weight.md) |
| kick and catch | impulse, momentum `Mv`, braking distance | [forces-and-weight.md](forces-and-weight.md) |
| wind-up and glide | anticipation, follow-through, overlap, settle, passive lag | [movement-quality.md](movement-quality.md) |
| springy leg | LIPM (linear inverted pendulum), spring-mass / SLIP model | [dynamic-recovery.md](dynamic-recovery.md) |
| controlled noise | seeded variation, variation channel, stride jitter, frozen contact | [movement-quality.md](movement-quality.md) |
| hip-tilt details | pelvic list (obliquity), pelvic rotation/yaw, lumbar/thoracic curvature | [kinetic-chains.md](kinetic-chains.md) |
| curve plumbing | Hermite curve, tangent, spline, C0/C1/C2 continuity, damped follower | [trajectory-design.md](trajectory-design.md) |
| absorbs the landing | impact absorption, loading response, knee flexion window | [dynamic-recovery.md](dynamic-recovery.md), [kinetic-chains.md](kinetic-chains.md) |
| first move of a shot | weight shift, first step, start-of-walk anticipation window | [dynamic-recovery.md](dynamic-recovery.md), [movement-quality.md](movement-quality.md) |
| heel-to-toe action | foot roll, heel strike, heel-off, toe-off, ball pivot (geometry owned by Guide 21) | [../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md) |
| slowing down | braking distance, capture step, recovery step, stop cascade | [dynamic-recovery.md](dynamic-recovery.md), [forces-and-weight.md](forces-and-weight.md) |
| robot look | robotic baseline, dead arms, ice-skatey stop, floating dolly | [biomechanics-study.md](biomechanics-study.md), [diagnosis.md](diagnosis.md) |

## Shared conventions used by every topic

- **Units and axes**: metres, kilograms, seconds, radians; right-handed world, +Y up, +Z
  forward, gravity `[0, −9.81, 0]` m/s² ([../interface-human-19-21.md](../interface-human-19-21.md) §1).
- **Time**: frame indices are integers in `[0, N)`, `time = frame/fps`; the reference example
  runs at 30 fps; dynamics ticks are fixed 1/120 s (interface §9).
- **Characters**: only Alex (1.75 m / 70 kg, seed 19427) and Bri (1.60 m / 55 kg, seed 77130);
  no topic may hard-code one measurement set ([../interface-human-19-21.md](../interface-human-19-21.md) §5, §10).
- **Numbers**. [Sn.k] identifies an illustrative example. See the [ledger](../coverage-human-19-21.md).

- **Variation**: all randomness flows through `mulberry32(fnv1a(seed:channel:context))`, bounded
  (±3% stride, ±15% arm swing) and frozen while a contact is locked (interface §9,
  [movement-quality.md](movement-quality.md)).

## Minimal reading paths

1. **"My walk looks robotic"** — [biomechanics-study.md](biomechanics-study.md) (diagnose
   against the baseline table) → [kinetic-chains.md](kinetic-chains.md) (re-couple the
   channels to one phase clock) → [movement-quality.md](movement-quality.md) (add seeded
   variation and settle) → [diagnosis.md](diagnosis.md) for the symptom index.
2. **"Author a stop, a landing or a push recovery"** — [trajectory-design.md](trajectory-design.md)
   (pick the curve and `T`) → [forces-and-weight.md](forces-and-weight.md) (impulse and
   friction audit) → [dynamic-recovery.md](dynamic-recovery.md) (ankle/hip/step decision) →
   [../21-locomotion/transitions.md](../21-locomotion/transitions.md) (seam handling in the
   locomotion pipeline).
3. **"Give a character physical weight for IK and balance"** —
   [segment-mechanics.md](segment-mechanics.md) (masses, COM, inertia per `CharacterSpec`) →
   [forces-and-weight.md](forces-and-weight.md) (plausible load without simulation) →
   [../19-full-body-ik/balance-control.md](../19-full-body-ik/balance-control.md) (the
   solver-side consumer) → [../19-full-body-ik/solver-study.md](../19-full-body-ik/solver-study.md)
   (worked integration).

## Scope boundaries

In scope: segment parameters, plausible-load estimation, chain coupling, transition curves,
movement quality, recovery thresholds, and their frame-indexed verification. Out of scope
(interfaces only): body mesh construction and deformation (the 14–18 package), faces, speech,
clothing, acting systems, action libraries; joint solving and contact mechanics are owned by
[../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md) and consumed here; gait
phase scheduling and terrain are owned by Guide 21. Props and hand contacts appear only where
they constrain the whole body ([S15] reach logic in [forces-and-weight.md](forces-and-weight.md)).
