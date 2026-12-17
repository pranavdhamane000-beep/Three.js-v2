[Package index](../index-human-19-21.md) · [Guide 19: Full-body IK and balance](index.md)

# Guide 19 — Diagnosis: IK and balance failures and their fixes

**Guide 19 · File `diagnosis.md`**

General troubleshooting guidance for the solver layer. Each row names a visible symptom, the
most likely cause in this package's architecture, the recommended correction, and what to
check next. Corrected advice also lives at the point of use in the topic files; this table is
the lookup index. Approaches this guide explicitly rejects are listed at the end and marked as
rejected wherever the topics touch them.

## Symptom table

| Symptom | Likely cause | Recommended correction | Also check |
| --- | --- | --- | --- |
| Foot pops when the platform starts moving | A stale world anchor or support displacement applied twice | Store `anchor` support-locally and re-project each tick from the current support transform ([contacts.md](contacts.md), [S7.1]) | Support transform evaluated on the same fixed tick as the solver |
| Knee or elbow flips when the target crosses the body plane | Pole vector switched sides: the IK picked the mirror solution with the pole on the wrong side of the shoulder–target line | Pin the pole side from the rest pose, detect sign change of the pole offset, and fall back to the previous frame's pole direction ([limb-solvers.md](limb-solvers.md)) | Pole nearly on the S–T line (degenerate); target crossing reach cone |
| Limb stretches or pops near full extension | Hard clamp at `L1+L2` with no softening | Soft reach `d_eff = L − ε·ln(1+e^{(L−d)/ε})` with ε ≈ 0.06 m ([S4.3], [limb-solvers.md](limb-solvers.md)) | Lower the pelvis for a distant planted foot below the hip ([balance-control.md](balance-control.md)) |
| Hand oscillates around the target | Damping too low near a singularity, or Jacobian step size unclamped | Adaptive λ from σ_min plus per-frame step clamp on both `Δq` and target error ([S5], [jacobian-solvers.md](jacobian-solvers.md)) | Iteration budget exhausted each frame (slow oscillation) |
| IK explodes when the leg is nearly straight | λ = 0 or tiny with a singular J (σ_min → 0.0034 in the straight-leg example, condition ≈ 287) | Damping floor λ_min and convergence bail-out; prefer the analytic two-bone solver for limbs ([jacobian-solvers.md](jacobian-solvers.md)) | Warm start missing, so the solver re-converges from scratch each frame |
| Reaching drags the planted foot | Feet and hand solved at equal weight, or no null-space priority | Strict priorities: contacts first, balance second, reach inside the remaining null space ([multi-effector-ik.md](multi-effector-ik.md)) | Residual reporting on the foot channel (is it actually moving?) |
| Planted foot slides a few millimetres per second | Constraint residual corrected only partially each tick, or correction applied to the wrong bone | Full position feedback on constrained axes with a per-tick correction clamp (anti-pop), residual accumulated for diagnostics ([contacts.md](contacts.md)) | Foot-roll marker actually pinned ([../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md)) |
| Character leans but never falls / never recovers | Static support-polygon test used while COM velocity is significant | Use XCoM = COM + v/ω₀ against the polygon + margin ([S3], [Hof2005](sources.md#hof2005), [balance-control.md](balance-control.md)) | Flight phases (no polygon at all); braking frames |
| Character takes a step at the slightest motion | Step trigger using COM position alone, or margin budget zero | Trigger on XCoM outside polygon − margin; keep ankle/hip windows first ([S3.3] windows) | Margin larger than the foot's own CoP travel |
| Balance correction fights the reach (jitter between the two) | Two writers on the pelvis channel, or COM task competing with contact tasks in one weighted solve | One writer per channel; COM as second priority, reach only in its null space ([multi-effector-ik.md](multi-effector-ik.md), [../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md)) | Residual growth over K frames = real conflict, replan instead |
| Foot or hand snaps a few cm at contact acquisition | Effector teleported onto the anchor in one tick | Schedule acquire over 2–3 frames with weight fade, clamp per-tick correction ≤ 0.005 m ([contacts.md](contacts.md)) | Anchor reachable at all (reach feasibility before acquire) |
| Twist jumps 360° mid-reach | Twist extracted from a quaternion without continuity handling | Track twist about the bone axis continuously, clamp Δtwist per frame, unwrap ([kinematic-chain.md](kinematic-chain.md)) | slerp path direction between the two nearest representations |
| Step never triggers although the reach is impossible | Residual threshold checked in the wrong units (rad vs m), or checked only on the hand channel | Compare position residuals in metres after unit normalization; escalate on hand residual > threshold for K consecutive frames ([S15], [solver-study.md](solver-study.md)) | Pelvis shift already saturated (0.12 m cap in the worked study) |
| Pelvis drifts upward over long holds | Cumulative constraint feedback adding correction instead of re-deriving it | Re-derive the correction from the current residual each tick; never accumulate ([contacts.md](contacts.md)) | COM target drifting from the balance integrator |
| Two-bone IK hits NaN at d = 0 | Coincident shoulder/target handled by `acos` outside domain | Clamp d to `[|L1−L2|+ε', L1+L2−ε']` and use the deterministic fallback pose ([limb-solvers.md](limb-solvers.md)) | Target exactly at the joint (choose rest orientation) |
| Solve order matters: results differ run to run | Constraint solver iterates over an unordered set of tasks | Fixed task order array, deterministic iteration, no Set/Map ordering ([../21-locomotion/deterministic-evaluation.md](../21-locomotion/deterministic-evaluation.md)) | Floating-point accumulation order in matrices |

## Failure families (triage)

```mermaid
graph TD
    S[Visible failure] --> Q1{Is a contact moving?}
    Q1 -- yes --> C[Contact layer: contacts.md]
    Q1 -- no --> Q2{Does the body stay balanced?}
    Q2 -- no --> B[Balance layer: balance-control.md]
    Q2 -- yes --> Q3{Is one limb wrong?}
    Q3 -- yes --> L[Limb layer: limb-solvers.md]
    Q3 -- no --> M[Task layer: multi-effector-ik.md / jacobian-solvers.md]
```

Plain language: first check whether a contact is sliding or popping (contact layer), then
whether the body stays balanced (balance layer), then whether one limb solves wrong (limb
layer), and only then look at the multi-task setup — in that order, because each layer masks
the next.

## Rejected approaches (do not use)

| Rejected approach | Why rejected | Use instead |
| --- | --- | --- |
| Euler angles as runtime joint state | Gimbal problems, non-composable, order-dependent | Quaternions everywhere ([../interface-human-19-21.md](../interface-human-19-21.md) §1) |
| Per-bone oscillators for arm swing / balance sway | Breaks phase coupling and contact locking ([../20-biomechanics/kinetic-chains.md](../20-biomechanics/kinetic-chains.md)) | One phase clock driving chains |
| High-gain COM correction with no escalation ladder | Fights contacts, oscillates, never steps | Priority ladder with residuals and a step trigger ([balance-control.md](balance-control.md)) |
| World-space contact anchors | Double motion on moving supports | Support-local anchors ([contacts.md](contacts.md)) |
| Hard reach clamp `min(d, L)` | Visible pops at full extension | Soft reach ([S4.3]) |
| Fixed damping with λ = 0 or λ tiny everywhere | Oscillation near singularities; sluggish elsewhere | Adaptive damping from σ_min ([S5]) |
