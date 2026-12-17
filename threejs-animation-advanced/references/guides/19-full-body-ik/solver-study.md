[Package index](../index-human-19-21.md) · [Guide 19: Full-body IK and balance](index.md)

# 19.7 · Solver study — planted feet, a moving reach, compensation and a step

**Guide 19 · Topic 7** · File `solver-study.md`

**Read when** you need the whole Guide 19 stack shown on one continuous shot — how residuals
expose a conflict frame by frame and how the solution changes with body proportions — or when
you are about to wire the stack together for the first time.
**Required inputs** everything previous in this guide; both character specs
([../interface-human-19-21.md](../interface-human-19-21.md) §5); the reach numbers [S15].
**Expected outputs** a frame-indexed walkthrough (both feet planted, left hand reaches a
rising, receding handle; torso compensates; a step is scheduled when reach becomes
impossible), the diagnostic residual plumbing, and an A-vs-B proportions comparison.
**Prerequisites** [limb-solvers.md](limb-solvers.md), [jacobian-solvers.md](jacobian-solvers.md),
[multi-effector-ik.md](multi-effector-ik.md), [contacts.md](contacts.md),
[balance-control.md](balance-control.md) · **Related**
[../21-locomotion/trajectory-and-footsteps.md](../21-locomotion/trajectory-and-footsteps.md),
[../20-biomechanics/biomechanics-study.md](../20-biomechanics/biomechanics-study.md) ·
**Revision notes** [scope and corrections](../motion-integration.md).

## Contents

1. [Scenario and setup](#scenario-and-setup)
2. [The task stack for this shot](#the-task-stack-for-this-shot)
3. [Frame-by-frame walkthrough [S15]](#frame-by-frame-walkthrough-s15)
4. [Residual diagnostics](#residual-diagnostics)
5. [How the solution changes with proportions (Alex vs Bri)](#how-the-solution-changes-with-proportions-alex-vs-bri)
6. [Complete JavaScript listing](#complete-javascript-listing)
7. [Pitfalls and corrections](#pitfalls-and-corrections)

## Scenario and setup

Character Alex (1.75 m, 70 kg) stands at rest, both feet planted (supports `ground`), left
shoulder at `(0.20, 1.4315, 0.0000) m`, reach to palm centre **0.6660 m** [S15.1]. A handle
moves on a rail over 1.6 s through three stations:

| Station | Handle position | Shoulder→handle distance | Reachable? |
| --- | --- | --- | --- |
| t0 "handle" | (0.55, 1.30, 0.40) | 0.5475 m | yes, margin 0.1185 m |
| t1 "raised" | (0.68, 1.55, 0.52) | 0.7175 m | no — deficit 0.0515 m |
| t2 "far" | (0.80, 1.70, 0.65) | 0.9244 m | no — deficit 0.2584 m |

Frame timing (30 fps): t0 at frame 30 (1.0 s), t1 at frame 60 (2.0 s), t2 at frame 78 (2.6 s).
Keep the contacts until the planner can release one safely. Hold the final target through frame 96 to observe persistent conflict.

## The task stack for this shot

Priority ladder ([multi-effector-ik.md](multi-effector-ik.md)), one writer per channel:

| Priority | Task | Channel owned | Source of target |
| --- | --- | --- | --- |
| 1 | contact foot.L, contact foot.R | thigh/shin/foot of both legs | anchors on `ground` [contacts.md](contacts.md) |
| 2 | balance: COM → polygon centre | pelvis x/z translation | [balance-control.md](balance-control.md), masses from [../20-biomechanics/segment-mechanics.md](../20-biomechanics/segment-mechanics.md) |
| 3 | reach: hand.L palm → handle | upperArm.L/forearm.L/hand.L + pelvis shift budget | rail path above |
| 4 | gaze: head +Z toward handle | neck/head | [../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md) |
| 5 | regularization toward rest | remaining null space | rest pose |

Pelvis **shift budget** 0.12 m from stance centre ([multi-effector-ik.md](multi-effector-ik.md));
reach tolerance 0.05 m; conflict window 6 frames. All thresholds are the package defaults
stated in [multi-effector-ik.md](multi-effector-ik.md).

## Frame-by-frame walkthrough [S15]

| Frames | Handle | Action the stack takes | Numbers |
| --- | --- | --- | --- |
| 0–30 | first station | establish support, compare shoulder radius with reach | Alex has about 0.12 m spare |
| 31–60 | rising | try torso lean with planted feet | Alex needs about 0.052 m beyond arm reach at 60 |
| 61–78 | receding | recompute after each trial, reject drift and excessive COM shift | at 78 even a 0.12 m shift along the ray leaves about 0.138 m |
| 79–96 | hold | request step after six consecutive excesses, unload and swing if feasible | no preassigned trigger frame |

Example torso contribution. With a 0.497 m vertical shoulder lever, a 6° lean toward the horizontal target advances the shoulder about 0.052 m and lowers it by 0.0027 m. Recompute the 3D distance. If a 0.12 m total shoulder-advance budget is used, count the torso contribution inside it. Do not subtract it twice. Re-solve both planted legs after moving the pelvis. If a step is requested, shift weight to the other foot and release only the stepping foot. One candidate for Alex is a 0.25 m forward step in the horizontal target direction. Advance the shoulder by that amount only once the new contact supports it. At station 2 the horizontal range then falls from √(0.60²+0.65²)≈0.885 to 0.635 m. Including the vertical difference 0.2685 m leaves a 0.689 m reach, so approximately 0.023 m additional compensation is still needed. Check the stance footprint and plan another step if necessary.

## Residual diagnostics

Report position errors in metres and orientation errors in radians. Normalize only inside the optimization. Record shoulder range, remaining reach deficit, each foot's post-FK drift and the COM margin separately. A distance bound is not an IK result. For example a handle orientation constraint can shorten usable reach even when the distance bound is zero.

## How the solution changes with proportions (Alex vs Bri)

The identical shot, solved for Bri (1.60 m, 55 kg; longer legs, shorter arms —
[../interface-human-19-21.md](../interface-human-19-21.md) §10):

| Quantity | Alex | Bri | Consequence |
| --- | --- | --- | --- |
| reach to palm centre | 0.6660 m | 0.5484 m | Bri is 0.1176 m shorter-armed [S15.2] |
| t0 feasibility | margin about 0.118 m | margin about 0.003 m (d ≈ 0.545 m) | little reserve for Bri |
| t1 | about 0.052 m deficit | distance √(0.50²+0.27²+0.52²) ≈ 0.770 m, about 0.102 m beyond budget | Bri needs earlier replanning |
| t2 | about 0.138 m beyond budget | √(0.62²+0.42²+0.65²)−0.5484−0.12 ≈ 0.323 m | consider multiple steps |
| double-support polygon half-width | 0.145 m | 0.131 m | tighter margin during the compensation hold |

Bri has less reach and benefits from earlier replanning. The actual event depends on support, target orientation and how long the residual persists.

## Complete JavaScript listing

```js
// solver-study.js — geometric lower bound for the outer planning loop.
import * as THREE from 'three';
import {replanTrigger} from './multi-effector-ik.js';

// Rail path of the handle: t0 (f30), t1 (f60), t2 (f78) — [S15] stations.
export function handleAt(frame) {
  frame=Math.min(78,Math.max(30,frame));
  if (frame < 60) {
    const a = new THREE.Vector3(0.55, 1.30, 0.40);
    const b = new THREE.Vector3(0.68, 1.55, 0.52);
    return a.lerp(b, (frame - 30) / 30);
  }
  const b = new THREE.Vector3(0.68, 1.55, 0.52);
  const c = new THREE.Vector3(0.80, 1.70, 0.65);
  return b.lerp(c, (frame - 60) / 18);
}

// Sample history from the plan, not the display order. No pose data are fabricated.
export function reachScreen(spec,frame,contactReleasable) {
  const m=spec.measurements, reach=spec.landmarks.reachToPalmCenterM;
  const shoulder=new THREE.Vector3(m.shoulderHalfWidthM,m.shoulderHeightM,0);
  let count=0, state;
  for(let f=Math.max(0,frame-5);f<=frame;f++){
    const dir=handleAt(f).sub(shoulder), d=dir.length();
    const shift=Math.min(.12,Math.max(0,d-reach));
    const deficit=Math.max(0,d-shift-reach);
    count=deficit>.05 && shift>=.12 ? count+1 : 0;
    state={pelvisShift:shift,handResidual:deficit,handResidualFrames:count,
      contactReleasable,targetDir:dir.normalize()};
  }
  return {...state,...replanTrigger(state)};
}
```

This screen grants ideal translation along the ray, so it is optimistic. A real solver uses the actual post-FK error and checks both leg contacts. Use the [priority pass](multi-effector-ik.md) for coupled channels and the [step schedule](../21-locomotion/deterministic-evaluation.md) to represent a release. A request is not evidence that a step has already landed.

## Pitfalls and corrections

- The study's thresholds (0.05 m tolerance, 6-frame window, 0.12 m pelvis budget) are the
  package defaults from [multi-effector-ik.md](multi-effector-ik.md); a shot may tune them,
  but the *relationship* (pelvis before step, residual history before trigger) is structural.
- Proportion changes require recomputing shoulder position, segment lengths and the support budget.

- Hand-off hygiene: once a `StepRequest` is emitted, the reach task must yield (the pelvis
  shift stays saturated) until the planner confirms the new support — otherwise the solver
  fights the step ([../21-locomotion/trajectory-and-footsteps.md](../21-locomotion/trajectory-and-footsteps.md)
  consumes the request and returns new contact intervals).
- For the continuation of this exact character through walking, stairs and running, see
  [../21-locomotion/locomotion-study.md](../21-locomotion/locomotion-study.md); for the
  speed/stop/recovery companion study, [../20-biomechanics/biomechanics-study.md](../20-biomechanics/biomechanics-study.md).
