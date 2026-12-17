[Package index](../index-human-19-21.md) · [Guide 21: Locomotion](index.md)

# Guide 21 — Advanced procedural locomotion: subject index

**Guide 21 · File `index.md`**

Guide 21 is the planner and phase layer: it converts a commanded path and speed into root
motion, footfalls, gait phase and terrain adaptation, then hands each frame's constraints to
Guide 19's solver stack and Guide 20's curves. It owns the contact *schedule*, the walk–run
clock, turns, stairs, transitions and the deterministic evaluator that ties the package
together. See [worked examples](../coverage-human-19-21.md), [sources](sources.md) and [diagnosis](diagnosis.md).

## Topic table

| Topic file | Read when | Prerequisites | Key equations / algorithms | Worked example | Related files | Common pitfalls |
| --- | --- | --- | --- | --- | --- | --- |
| [gait-and-phase.md](gait-and-phase.md) | converting speed into cadence, phase windows and contact schedules | [../interface-human-19-21.md](../interface-human-19-21.md) §9 | `T = 2/cadence`; `step = v/cadence`; duty factor; Perry phase windows | [S9] walk 1.30 m/s → T 1.0811 s, 32.4 f/cycle @30 fps; run duty 33.3% | [trajectory-and-footsteps.md](trajectory-and-footsteps.md), [../20-biomechanics/kinetic-chains.md](../20-biomechanics/kinetic-chains.md) | rounding the cycle to whole frames without drift accounting |
| [trajectory-and-footsteps.md](trajectory-and-footsteps.md) | path intent → root poses + future foot placements, turns included | [gait-and-phase.md](gait-and-phase.md) | arc-length sampling; inner/outer footfall radii; stride warping; feasibility test | [S10] 90° right turn at R = 0.55 m: footfalls (−0.095, 0), (−0.031, 0.383), (−0.416, 0.435) with headings 0°, −36.4°, −72.8° | [foot-roll-and-lock.md](foot-roll-and-lock.md), [../19-full-body-ik/balance-control.md](../19-full-body-ik/balance-control.md) | validating arc steps against chord distances; crossover on the inner foot |
| [foot-roll-and-lock.md](foot-roll-and-lock.md) | heels, balls and toes: what sticks, what rolls, what never slides | [trajectory-and-footsteps.md](trajectory-and-footsteps.md), [../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md) | one compatible constraint set per phase; heel rise `L_hb·sin α`; support-local planting | [S8] heel rise 0.0496/0.0958/0.1467 m at 15°/30°/50° | [terrain-and-stairs.md](terrain-and-stairs.md) | freezing the whole foot to stop skating |
| [terrain-and-stairs.md](terrain-and-stairs.md) | height queries, slopes, stairs, clearance and replanting | [foot-roll-and-lock.md](foot-roll-and-lock.md) | raycast height queries; discrete-tread rule; shoe-volume swing sweep; pelvis-height correction | [S11] tread 0.28 / riser 0.17: swing knee 60.05° at placement, climb 0.1889 m/s | [transitions.md](transitions.md), [../19-full-body-ik/limb-solvers.md](../19-full-body-ik/limb-solvers.md) | blending normals across a stair edge as if it were a ramp |
| [whole-body-gait.md](whole-body-gait.md) | pelvis, COM, arms, torso, gaze — and who writes what, when | [gait-and-phase.md](gait-and-phase.md), [../20-biomechanics/kinetic-chains.md](../20-biomechanics/kinetic-chains.md) | channel/writer table; pelvis profile clamped to 0.020–0.035 m excursion; arm phase vs legs | [S20] geometric pelvis drop 0.0751 m vs real excursion band | [../19-full-body-ik/multi-effector-ik.md](../19-full-body-ik/multi-effector-ik.md), [../20-biomechanics/movement-quality.md](../20-biomechanics/movement-quality.md) | two writers on the root or pelvis channel |
| [transitions.md](transitions.md) | standing→walking, walk↔run, braking, pivots, side/back steps | [whole-body-gait.md](whole-body-gait.md) | event-aware blending at IC; inertialization `e^{−t/τ}`; contact-anchor continuity | [S13] braking 3.2 → 0: 0.7456 m at 0.7 g | [control-methods.md](control-methods.md) | cross-fading poses; blending mid-contact |
| [control-methods.md](control-methods.md) | choosing between phase curves, CPGs, LIPM/SLIP, motion matching, PFNN, trajectory optimization | all above | method comparison table; the fully procedural reference route | [S9]-driven phase curves + LIPM stepping (optional balance extension) | [deterministic-evaluation.md](deterministic-evaluation.md) | importing a trained model and calling it "procedural" |
| [deterministic-evaluation.md](deterministic-evaluation.md) | replay, scrubbing, cut handling, seeded variation that must reproduce | [control-methods.md](control-methods.md) | persistent-state ledger; fixed 1/120 s ticks; fractional-time evaluator; half-open intervals | [S19] indexed variation and plan-dependent arm scaling | [../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md) | reading state from the last displayed pose |
| [locomotion-study.md](locomotion-study.md) | the end-to-end demonstration: idle → walk → turn → stairs → run → stop | everything | frame-indexed phase schedule; moving-platform footfalls | [S17] Alex [0,510), 17.63 m, [S18] landing on a rotating platform | [../19-full-body-ik/solver-study.md](../19-full-body-ik/solver-study.md), [../20-biomechanics/biomechanics-study.md](../20-biomechanics/biomechanics-study.md) | one body's timings reused for another actor |

## Lookup terms and aliases

| Concept | Aliases you might search for |
| --- | --- |
| Gait timing | gait cycle, stride, step length, cadence, duty factor, stance, swing, double support, flight phase |
| Foot placement | footfall, footstep, foot planting, step planning, footfall schedule, crossover |
| Foot contact | foot skating, foot roll, heel-toe roll, pivot, toe-off, heel strike, plant |
| Terrain | height query, raycast, ground ray, stair treads, risers, slope, clearance, replanting |
| Whole body | root motion, pelvis trajectory, COM shift, arm swing, counter-rotation, gaze, head stabilization |
| Transitions | walk-to-run, run-to-walk, inertialization, event-aware blend, pivot, sidestep, backpedal |
| Control | LIPM, linear inverted pendulum, ZMP preview, spring-loaded inverted pendulum, SLIP, CPG, central pattern generator, motion matching, phase-functioned neural network, PFNN, trajectory optimization |
| Evaluation | deterministic replay, fixed tick, fractional time, shutter sampling, seeded variation, random access |

## Minimal reading paths

1. **"First walk cycle from scratch"** — [gait-and-phase.md](gait-and-phase.md) → [trajectory-and-footsteps.md](trajectory-and-footsteps.md) → [whole-body-gait.md](whole-body-gait.md) → [../19-full-body-ik/limb-solvers.md](../19-full-body-ik/limb-solvers.md).
2. **"Feet slide / skate"** — [diagnosis.md](diagnosis.md) → [foot-roll-and-lock.md](foot-roll-and-lock.md) → [../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md).
3. **"Ship the whole character"** — [control-methods.md](control-methods.md) → [deterministic-evaluation.md](deterministic-evaluation.md) → [locomotion-study.md](locomotion-study.md), with [transitions.md](transitions.md) and [terrain-and-stairs.md](terrain-and-stairs.md) as the scene demands.

## Interfaces to the other guides

- **Consumes from Guide 19**: two-bone and multi-effector solves, contact constraints, balance
  escalation ([../19-full-body-ik/index.md](../19-full-body-ik/index.md)); the planner emits
  footfalls and receives `StepRequest`s back.
- **Consumes from Guide 20**: segment masses, COM behaviour, timing curves and recovery
  thresholds ([../20-biomechanics/index.md](../20-biomechanics/index.md)).
- **Produces**: root plan, phase clock, contact intervals (`PoseSample.contacts`),
  foot-roll phase decisions — all in the shared `PoseSample` layout
  ([../interface-human-19-21.md](../interface-human-19-21.md) §6).
