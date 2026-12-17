# Human movement and locomotion — package index (Guides 19, 20, 21)

> **Aligned edition.** Both packages share [v2](interface-human-19-21.md) and the [same builder](motion-integration.md). Inspect the bind landmarks of imported rigs before choosing a side map.

[All guides](index.md) · [Construction and rigging](index-human-14-18.md) · [Legacy mapping](construction-integration.md)

**Package `human-motion-19-21`** · Research delivery for the procedural-character skill ·
Target: `three@0.187.0`, plain JavaScript.

This package is the research library for **full-body inverse kinematics and balance (Guide
19)**, **human biomechanics and natural movement (Guide 20)** and **advanced procedural
locomotion (Guide 21)**. It is written for an LLM building original, production-quality
procedural characters in plain JavaScript and Three.js: open only the chapters relevant to the
shot, and find searchable, self-contained derivations, algorithms and worked examples in each.

- Shared conventions, `CharacterSpec`/`PoseSample` and both example skeletons:
  [interface-human-19-21.md](interface-human-19-21.md)
- Coverage ledger (23 research topics → files → headings):
  [coverage-human-19-21.md](coverage-human-19-21.md)
- Subject indexes: [Guide 19](19-full-body-ik/index.md) · [Guide 20](20-biomechanics/index.md) ·
  [Guide 21](21-locomotion/index.md)
- **Revised edition.** Start with the [integration notes and example builder](motion-integration.md) before combining these guides with Guides 14 and 18. The common labels [Sn.k] identify examples, not external evidence.
- [Worked route](21-locomotion/locomotion-study.md) → [kinematic evaluator](21-locomotion/deterministic-evaluation.md). This is an educational design with explicit limits. Examples have not been executed or visually assessed.

## Subjects at a glance

| Guide | Folder | Chapters | Owns | Read first |
| --- | --- | --- | --- | --- |
| 19 — Full-body IK and balance | [19-full-body-ik/](19-full-body-ik/index.md) | 7 topics + sources + diagnosis | constraint solving, contacts, balance decisions, escalation | [interface-human-19-21.md](interface-human-19-21.md) → [kinematic-chain.md](19-full-body-ik/kinematic-chain.md) |
| 20 — Biomechanics | [20-biomechanics/](20-biomechanics/index.md) | 7 topics + sources + diagnosis | masses/COM, plausible forces, kinetic chains, curves, quality, recovery | [segment-mechanics.md](20-biomechanics/segment-mechanics.md) |
| 21 — Locomotion | [21-locomotion/](21-locomotion/index.md) | 9 topics + sources + diagnosis | root planning, footfalls, phase clock, terrain, transitions, determinism | [gait-and-phase.md](21-locomotion/gait-and-phase.md) |

## Task-to-file table (realistic user requests)

| "User" request | Files to open (in order) |
| --- | --- |
| Set up a character from measurements | [interface-human-19-21.md](interface-human-19-21.md) §1–§8, §10 → [19 kinematic-chain](19-full-body-ik/kinematic-chain.md) |
| Make the arm reach a point; knees must not flip | [19 limb-solvers](19-full-body-ik/limb-solvers.md) → [19 jacobian-solvers](19-full-body-ik/jacobian-solvers.md) if orientation matters |
| Reach while both feet stay planted (grab a moving handle) | [19 multi-effector-ik](19-full-body-ik/multi-effector-ik.md) → [19 solver-study](19-full-body-ik/solver-study.md) → [21 trajectory-and-footsteps](21-locomotion/trajectory-and-footsteps.md) for the fallback step |
| Feet slide or skate; foot pops on a moving platform | [19 contacts](19-full-body-ik/contacts.md) → [21 foot-roll-and-lock](21-locomotion/foot-roll-and-lock.md) → [19 diagnosis](19-full-body-ik/diagnosis.md) |
| Walk from A to B and turn a corner | [21 gait-and-phase](21-locomotion/gait-and-phase.md) → [21 trajectory-and-footsteps](21-locomotion/trajectory-and-footsteps.md) → [21 whole-body-gait](21-locomotion/whole-body-gait.md) |
| Climb stairs / walk on slopes / irregular ground | [21 terrain-and-stairs](21-locomotion/terrain-and-stairs.md) (+ [19 limb-solvers](19-full-body-ik/limb-solvers.md) for overextension) |
| Stop, brake, absorb a push, stumble and recover | [20 dynamic-recovery](20-biomechanics/dynamic-recovery.md) → [19 balance-control](19-full-body-ik/balance-control.md) → [21 transitions](21-locomotion/transitions.md) |
| Movement starts/stops abruptly or overshoots | [20 trajectory-design](20-biomechanics/trajectory-design.md) → [21 transitions](21-locomotion/transitions.md) |
| Motion is correct but looks robotic / floaty | [20 movement-quality](20-biomechanics/movement-quality.md) → [20 kinetic-chains](20-biomechanics/kinetic-chains.md) → [20 biomechanics-study](20-biomechanics/biomechanics-study.md) |
| Feels weightless or too heavy | [20 forces-and-weight](20-biomechanics/forces-and-weight.md) → [20 segment-mechanics](20-biomechanics/segment-mechanics.md) |
| Character must be deterministic / replayable / scrubbable | [21 deterministic-evaluation](21-locomotion/deterministic-evaluation.md) → [interface-human-19-21.md](interface-human-19-21.md) §9 |
| Pick a control architecture (procedural vs learned) | [21 control-methods](21-locomotion/control-methods.md) |
| Ship the whole thing: idle→walk→turn→stairs→run→stop | [21 locomotion-study](21-locomotion/locomotion-study.md) (with [19 solver-study](19-full-body-ik/solver-study.md) and [20 biomechanics-study](20-biomechanics/biomechanics-study.md) as companions) |
| A second actor with different proportions breaks everything | [interface-human-19-21.md](interface-human-19-21.md) §10 → [19 solver-study](19-full-body-ik/solver-study.md) §proportions → [21 locomotion-study](21-locomotion/locomotion-study.md) §Bri |

## Minimal reading paths

- **Path A — "first walk cycle"** (~5 files): interface §1–§9 → [21.1](21-locomotion/gait-and-phase.md) →
  [21.2](21-locomotion/trajectory-and-footsteps.md) → [21.5](21-locomotion/whole-body-gait.md) →
  [19.2](19-full-body-ik/limb-solvers.md).
- **Path B — "grab and hold under balance"** (~5 files): [19.1](19-full-body-ik/kinematic-chain.md) →
  [19.4](19-full-body-ik/multi-effector-ik.md) → [19.6](19-full-body-ik/balance-control.md) →
  [19.7](19-full-body-ik/solver-study.md) → [21.2](21-locomotion/trajectory-and-footsteps.md).
- **Path C — "full pipeline with determinism"** (~9 files): Path A → [21.3](21-locomotion/foot-roll-and-lock.md) →
  [21.7](21-locomotion/control-methods.md) → [21.8](21-locomotion/deterministic-evaluation.md) →
  [21.9](21-locomotion/locomotion-study.md).

## Implied dependencies

- The **interface file is a dependency of every topic** (units, joint IDs, characters, frames).
- Guide 19 depends on Guide 20 only for *numbers* (masses, COM, ω₀, recovery thresholds) and on
  Guide 21 for *schedules* (phase, footfalls); both dependencies are by filename, not by
  reading order.
- Guide 21 depends on Guide 19's solver stack at runtime (per frame) and on Guide 20's curves
  for authored channels; its own chapters are self-contained for planning math.
- The three `diagnosis.md` files cross-link; the three `sources.md` files share entries
  ([Hof2005](19-full-body-ik/sources.md#hof2005), [Pratt2006](19-full-body-ik/sources.md#pratt2006), [Kajita2003](19-full-body-ik/sources.md#kajita2003), [Winter2009](19-full-body-ik/sources.md#winter2009), …) — each guide's bibliography is
  self-sufficient.

## Decision map: failure symptom → first file to open

| Symptom | Open first | Then |
| --- | --- | --- |
| A contact slides/pops | [19 diagnosis](19-full-body-ik/diagnosis.md) | [19 contacts](19-full-body-ik/contacts.md), [21.3](21-locomotion/foot-roll-and-lock.md) |
| Body balances wrongly / steps oddly | [19 diagnosis](19-full-body-ik/diagnosis.md) | [19.6](19-full-body-ik/balance-control.md), [20.6](20-biomechanics/dynamic-recovery.md) |
| One limb solves wrong / flips | [19 diagnosis](19-full-body-ik/diagnosis.md) | [19.2](19-full-body-ik/limb-solvers.md), [19.3](19-full-body-ik/jacobian-solvers.md) |
| Gait timing feels wrong (moonwalk, drift) | [21 diagnosis](21-locomotion/diagnosis.md) | [21.1](21-locomotion/gait-and-phase.md), [21.2](21-locomotion/trajectory-and-footsteps.md) |
| Terrain/stair interactions break | [21 diagnosis](21-locomotion/diagnosis.md) | [21.4](21-locomotion/terrain-and-stairs.md) |
| Transitions pop | [21 diagnosis](21-locomotion/diagnosis.md) | [21.6](21-locomotion/transitions.md) |
| Motion looks robotic / flat / jittery | [20 diagnosis](20-biomechanics/diagnosis.md) | [20.5](20-biomechanics/movement-quality.md), [20.3](20-biomechanics/kinetic-chains.md) |
| Weight/forces feel wrong | [20 diagnosis](20-biomechanics/diagnosis.md) | [20.2](20-biomechanics/forces-and-weight.md) |
| Replay/scrub diverges | [21 diagnosis](21-locomotion/diagnosis.md) | [21.8](21-locomotion/deterministic-evaluation.md) |
