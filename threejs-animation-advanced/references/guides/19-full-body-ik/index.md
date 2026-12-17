[Package index](../index-human-19-21.md) · [Guide 19: Full-body IK and balance](index.md)

# Guide 19 — Full-body inverse kinematics and balance: subject index

**Guide 19 · File `index.md`**

Guide 19 is the constraint layer of the movement package: it turns world-space intents (a
target for the hand, a planted foot, a desired centre-of-mass position) into joint rotations
that satisfy them, and it decides — deterministically — when a constraint set is impossible and
a footstep must be scheduled instead. Guide 21 supplies the intents (root plan, footfalls,
phase) and Guide 20 supplies the numbers (masses, COM, timing curves); this guide consumes both
and reports residuals back ([../interface-human-19-21.md](../interface-human-19-21.md) §6).

For [Sn.k] see the [worked examples](../coverage-human-19-21.md). Find
provenance in [sources.md](sources.md), troubleshooting in [diagnosis.md](diagnosis.md).

## Topic table

| Topic file | Read when | Prerequisites | Key equations / algorithms | Worked example | Related files | Common pitfalls |
| --- | --- | --- | --- | --- | --- | --- |
| [kinematic-chain.md](kinematic-chain.md) | wiring a skeleton to Three.js, or converting any target between world / support / joint spaces | [../interface-human-19-21.md](../interface-human-19-21.md) §1–§4 | FK composition `q_world = q_parent ∘ q_rest ∘ q_joint`; effector offsets; swing–twist orientation error | [S7] moving platform → support-local hand target, predicted 1 frame ahead | [limb-solvers.md](limb-solvers.md), [contacts.md](contacts.md), [../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md) | Euler for runtime state; applying world rotations as local; forgetting `updateMatrixWorld` |
| [limb-solvers.md](limb-solvers.md) | arms and legs: analytic two-bone IK, poles, reach limits, flips | [kinematic-chain.md](kinematic-chain.md) | law of cosines; pole vector from closest point; soft reach `L − ε·ln(1+e^{(L−d)/ε})`; reach cones | [S4.1] arm d=0.45 → elbow 79.16°, pole height 0.1815 m; [S4.3] soft-reach table | [jacobian-solvers.md](jacobian-solvers.md), [../20-biomechanics/segment-mechanics.md](../20-biomechanics/segment-mechanics.md) | hard clamp pops; knee/elbow flip when target crosses the sagittal plane; pole on the S–T line |
| [jacobian-solvers.md](jacobian-solvers.md) | chains of 3+ joints, orientation + position tasks, or near-singular poses | [limb-solvers.md](limb-solvers.md) | `J` column = axis × (ee − joint); transpose, pseudoinverse, DLS `Δq = Jᵀ(JJᵀ+λ²I)⁻¹e`; adaptive λ; step limits | [S5] planar example, σ ≈ (0.647, 0.247), Δq ≈ (0.1154, 0.0380) rad | [multi-effector-ik.md](multi-effector-ik.md) | fixed tiny λ (sluggish) or λ=0 (explosion); mixing m and rad in one task; no warm start |
| [multi-effector-ik.md](multi-effector-ik.md) | hands, feet, pelvis, torso and head must be solved together | [jacobian-solvers.md](jacobian-solvers.md) | weighted LS vs strict priorities; null space `N = I − J⁺J`; unit normalization; limit clamping | [S6] planar task: N matrix, null-space drift with `J·Δq ≈ 0` | [balance-control.md](balance-control.md), [../20-biomechanics/kinetic-chains.md](../20-biomechanics/kinetic-chains.md) | one weight for m and rad tasks; feet solved at equal priority with the reach; no replan trigger |
| [contacts.md](contacts.md) | anything must stick: ground, stairs, moving platforms, handles | [kinematic-chain.md](kinematic-chain.md) | anchors + orientation offsets in support-local space; lifecycle acquire/hold/roll/release; one compatible constraint set per roll phase | [S7.1] heel anchor carried at 0.2961 m/s by a rotating, translating platform | [../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md), [balance-control.md](balance-control.md) | world-space anchors; double-applied platform motion; release before the next support is acquired |
| [balance-control.md](balance-control.md) | the character must not fall: standing, leaning, pushing, stepping | [contacts.md](contacts.md), [../20-biomechanics/forces-and-weight.md](../20-biomechanics/forces-and-weight.md) | `c̈ = ω₀²(c − p)` LIPM; `XCoM = c + v/ω₀` [Hof2005](sources.md#hof2005); capture point [Pratt2006](sources.md#pratt2006); ankle/hip/step ladder | [S3] authored cues: ankle to 0.1815 m (vx ≤ 0.57 m/s), hip to 0.2560 m, step beyond | [../20-biomechanics/dynamic-recovery.md](../20-biomechanics/dynamic-recovery.md), [../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md) | static polygon used during flight or hard braking; COM task fighting foot tasks; no escalation ladder |
| [solver-study.md](solver-study.md) | you need the whole stack demonstrated on one hard shot | all of the above | priority stack + residuals + escalation; reach-feasibility chain | [S15] both feet planted, hand reach: t0 feasible, t1 needs roughly 0.052 m ideal shoulder advance, t2 impossible → step | [../21-locomotion/locomotion-study.md](../21-locomotion/locomotion-study.md), [../20-biomechanics/biomechanics-study.md](../20-biomechanics/biomechanics-study.md) | reading residuals only after failure; testing with one body's proportions |

## Lookup terms and aliases

| Concept | Aliases you might search for |
| --- | --- |
| Forward kinematics | FK, transform chain, bone hierarchy, `updateMatrixWorld`, skeleton evaluation |
| Two-bone IK | analytic IK, law of cosines, arm/leg IK, `solveTwoBoneIK`, pole vector, elbow pole, knee pole |
| Reach handling | soft IK, soft reach, stretch clamp, unreachable target, reach cone, shoulder cone |
| Jacobian methods | Jacobian transpose, pseudoinverse, `J+`, damped least squares, DLS, Levenberg–Marquardt, singularity, singular value |
| Multi-task IK | weighted IK, priority IK, null space, null-space projection, task stack, pose regularization, joint limits |
| Contacts | foot planting, foot lock, foot skating, anchor, support transform, rolling contact, pivot, heel/ball/toe |
| Balance | centre of mass (COM / center of mass), support polygon, centre of pressure (CoP), zero moment point (ZMP), XCoM, extrapolated COM, capture point, capture step, ankle strategy, hip strategy, stepping strategy |
| Diagnostics | residual, task error, constraint violation, escalation, replan trigger |

## Minimal reading paths

1. **"Make the arm reach a point and the knees not flip"** — [kinematic-chain.md](kinematic-chain.md) → [limb-solvers.md](limb-solvers.md) → [diagnosis.md](diagnosis.md) (rows on flips and soft reach).
2. **"Character stands on a moving platform and stays planted"** — [kinematic-chain.md](kinematic-chain.md) ([S7] conversion) → [contacts.md](contacts.md) → [../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md).
3. **"Build the full solver stack with stepping fallback"** — [limb-solvers.md](limb-solvers.md) → [jacobian-solvers.md](jacobian-solvers.md) → [multi-effector-ik.md](multi-effector-ik.md) → [balance-control.md](balance-control.md) → [solver-study.md](solver-study.md).

## Interfaces to the other guides

- **Consumes from Guide 21**: root plan and footfall schedule ([../21-locomotion/trajectory-and-footsteps.md](../21-locomotion/trajectory-and-footsteps.md)), phase clock ([../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md)), foot-roll phase decisions ([../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md)).
- **Consumes from Guide 20**: segment masses and COM ([../20-biomechanics/segment-mechanics.md](../20-biomechanics/segment-mechanics.md)), timing curves ([../20-biomechanics/trajectory-design.md](../20-biomechanics/trajectory-design.md)), recovery thresholds ([../20-biomechanics/dynamic-recovery.md](../20-biomechanics/dynamic-recovery.md)).
- **Produces**: joint rotations, contact records and residuals in the `PoseSample` layout ([../interface-human-19-21.md](../interface-human-19-21.md) §6); step-request events consumed by the Guide 21 planner.
