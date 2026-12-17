[Package index](../index-human-19-21.md) · [Guide 19: Full-body IK and balance](index.md)

# 19.4 · Multi-effector IK — hands, feet, pelvis, spine and head together

**Guide 19 · Topic 4** · File `multi-effector-ik.md`

**Read when** more than one effector has an opinion: both feet planted, a hand reaching, the
pelvis balancing, the head looking — one weighted least-squares solve cannot serve them all.
**Required inputs** the task list (targets + priorities), the joint vector, limits
([../interface-human-19-21.md](../interface-human-19-21.md) §8), masses/COM for the balance
task ([../20-biomechanics/segment-mechanics.md](../20-biomechanics/segment-mechanics.md)).
**Expected outputs** a priority-ordered task stack with unit normalization, null-space
projection, limit handling, unreachable-target handling, and an explicit footstep-replanning
trigger.
**Prerequisites** [jacobian-solvers.md](jacobian-solvers.md) · **Related**
[balance-control.md](balance-control.md) · [contacts.md](contacts.md) ·
[../20-biomechanics/kinetic-chains.md](../20-biomechanics/kinetic-chains.md) ·
**Corrections** single weighted solves for full bodies are rejected — use strict priorities.

## Contents

1. [Tasks, weights and the unit problem](#tasks-weights-and-the-unit-problem)
2. [Weighted objectives versus strict priorities](#weighted-objectives-versus-strict-priorities)
3. [Null-space projection [S6]](#null-space-projection-s6)
4. [Pose regularization, joint limits, unreachable and conflicting targets](#pose-regularization-joint-limits-unreachable-and-conflicting-targets)
5. [Preserving planted feet while reaching](#preserving-planted-feet-while-reaching)
6. [When to replan a footstep](#when-to-replan-a-footstep)
7. [Complete JavaScript listing](#complete-javascript-listing)
8. [Degeneracies, artifacts and remedies](#degeneracies-artifacts-and-remedies)
9. [Pitfalls and corrections](#pitfalls-and-corrections)

## Tasks, weights and the unit problem

### Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `e_i` | error of task i (position 3 rows in m; orientation 3 rows in rad) | m / rad |
| `J_i` | Jacobian of task i | m/rad, 1/rad |
| `w_i` | task weight | 1/scale² |
| `s_i` | characteristic scale of task i | m or rad |
| `q`, `Δq` | joint vector and update | rad |
| `N_1` | null-space projector of task 1 | − |

A *task* is a residual + Jacobian pair: "hand.L → world point" (position), "foot.R → anchor"
(contact), "COM → desired point" (balance), "head → gaze direction". The naive weighted solve
`min Σ wᵢ‖JᵢΔq − eᵢ‖²` mixes rows with different units: a 1-rad orientation error and a 1-m
position error are incommensurable, and with raw weights the orientation rows silently
dominate (their Jacobian entries are O(1) vs O(m) for position on metre limbs). Fix: scale
each task's rows by a characteristic length before stacking:

```text
position rows:  divide by s_pos = 0.10 m      (errors become dimensionless ~ e/0.10)
rotation rows:  divide by s_rot = 0.20 rad
```

so a 5 cm hand error and a 0.1 rad gaze error both map to 0.5. Convert back to physical units for reporting. Use metres for the 0.05 m replanning threshold.

## Weighted objectives versus strict priorities

| Approach | Behaviour | Failure mode | Use for |
| --- | --- | --- | --- |
| Single weighted LS | one solve, tasks compromise | a heavy reach task visibly drags planted feet | non-conflicting small corrections |
| Strict priorities (this package) | solve task 1, project task 2 into its null space, … | needs a ladder and a replan trigger | contacts + balance + reach stacks |
| Quadratic programming | explicit bounds and inequalities | infeasible tasks require slack or priority policy | joint limits and multiple support constraints |

Strict priorities at one linearization, initially Z = I and update Δq = 0, with columns of Z orthonormal:

```text
for each level k, stack equal-priority rows into J and e
  A = J Z
  b = e − J Δq
  Δq ← Δq + Z DLS(A,b)
  Z ← Z orthonormalBasis(kernel(A))
```

Priority ladder used everywhere in this package (fixed order, one writer per channel —
[../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md)):

1. **Contacts** — planted feet/hands, anchors from [contacts.md](contacts.md).
2. **Balance** — COM/XCoM correction ([balance-control.md](balance-control.md)).
3. **Primary interaction** — the reach/grab/step the shot is about.
4. **Gaze** — head alignment ([../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md)).
5. **Style/regularization** — rest-pose pull, variation ([../20-biomechanics/movement-quality.md](../20-biomechanics/movement-quality.md)).

## Null-space projection [S6]

N = I − J⁺J is the orthogonal projector onto the kernel of J. For independent rows J⁺ = Jᵀ(JJᵀ)⁻¹. Otherwise use a rank-aware factorization. Null updates preserve the linearized task to first order.

Worked example [S6]. For a scaled linear task J = [[1,0,1],[0,1,1]], the normalized free direction is z = (−1,−1,1)/√3. Therefore N = zzᵀ. A desired joint change (0,0,0.03) rad projects to (−0.01,−0.01,0.01) rad. Each row of J gives zero on this update. For a secondary row (0,0,1), J₂z = 1/√3, so a requested +0.01 rad change in the last coordinate needs √3 × 0.01 in reduced coordinates before damping.

To first order J Δq_null ≈ 0. Finite rotations can still cause drift. Form an orthonormal column basis Z for the remaining joint directions. A lower task sees A = J Z and b = e − J Δq_so_far. Solve for reduced coordinates u, then add Z u. Restrict Z to the kernel of A for the next task. A zero-dimensional kernel leaves no new directions. Recompute actual errors after applying the step. A product of unrelated projectors generally does not preserve earlier tasks.

## Pose regularization, joint limits, unreachable and conflicting targets

- **Pose regularization** (priority 5): `Δq += k_rest · N_all · (q_rest − q)` with
  `k_rest ≈ 2 s⁻¹` per tick — keeps idle DoF from wandering and gives the pose a
  "deliberate" quality ([../20-biomechanics/movement-quality.md](../20-biomechanics/movement-quality.md)).
- A clamped joint removes a **column** of J. Scale the entire update to its first bound and freeze outward motion on the next iteration. Check higher-priority residuals again after nonlinear forward kinematics.

- **Unreachable targets**: clamp the target to soft reach ([limb-solvers.md](limb-solvers.md)),
  keep the residual, and let the *pelvis* channel (a translation DoF) consume part of the
  deficit within its own budget — the pelvis shift is the natural first response of a human,
  before stepping.
- **Conflicting constraints**: detect rather than hope. If the residual of a mid-priority task
  grows over `K = 6` consecutive frames despite converging lower-priority tasks, the
  constraints genuinely conflict; escalate ([solver-study.md](solver-study.md)): allow pelvis
  shift → allow torso rotation → schedule a footstep.

## Preserving planted feet while reaching

The concrete recipe, used by [solver-study.md](solver-study.md):

1. Contacts as tasks 1 (both feet, anchors support-local, [contacts.md](contacts.md)).
2. Balance as task 2 with the COM target derived from the support polygon
   ([balance-control.md](balance-control.md)).
3. Reach as task 3. Its Jacobian includes the legs, but the null-space projection removes
   every motion that would move a contact anchor or the COM beyond tolerance.
4. Pelvis translation is a free channel with a **shift budget** (≤ 0.12 m from the stance
   centre — engineering default consistent with [S15]): the reach uses it before anything
   else moves.
5. Check post-FK distance once per public frame. Six consecutive frames above 0.05 m with a saturated budget trigger replanning if the stance permits. Inner solver iterations do not increment that counter.

## When to replan a footstep

Trigger (all must hold, checked once per frame on the fixed tick):

```text
handResidual > 0.05 m AND shift ≥ 0.12 m (allow 1 mm numerical tolerance)
for six consecutive frames AND a support may be released
→ emit stepRequest, deficit and targetDir to the planner

```

The worked study [S15] shows the trigger in action: at target t2 Alex's shoulder–target
distance is 0.9244 m vs reach 0.6660 m; a saturated 0.12 m pelvis shift leaves a 0.1384 m
deficit — stepping is the only remaining resolution, and the planner receives the request
with the measured deficit so the step lands where it helps ([../21-locomotion/trajectory-and-footsteps.md](../21-locomotion/trajectory-and-footsteps.md)
places the new foot toward the target direction).

## Complete JavaScript listing

```js
// Listing 19.4-A — multi-effector-ik.js
// Priority task stack: contacts -> balance -> reach, with null-space control
// and a step-request trigger. Educational; dlsStep from jacobian-solvers.md.
import * as THREE from 'three';
import { dlsStep } from './jacobian-solvers.js';

const S_POS = 0.10;           // metres, characteristic position scale
const S_ROT = 0.20;           // radians, characteristic rotation scale
const K_REST = 2.0;           // rest-pull gain, 1/s (per tick, tick = 1/120 s)
const PELVIS_BUDGET = 0.12;   // metres, shift budget from stance centre
const HAND_TOL = 0.05;        // metres, normalized reach tolerance
const CONFLICT_FRAMES = 6;    // consecutive frames before escalation

// One differential pass. Rows are raw task units, residual = desired - current.
// Group equal priorities, keep a joint-space orthonormal basis as a list of columns.
// q uses radian coordinates. Normalize translational coordinates before mixing units.
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const norm=v=>Math.hypot(...v);
function remove(v,basis) {
  let w=v.slice();
  for(let pass=0;pass<2;pass++) for(const b of basis){
    const d=dot(w,b); w=w.map((x,i)=>x-d*b[i]);
  }
  return w;
}
export function solvePriorities(tasks,q,limits,tickDt,qRest,locked=[]) {
  const n=q.length, dq=q.map(()=>0);
  let Z=q.map((_,i)=>q.map((_,j)=>+(i===j))).filter((_,i)=>!locked.includes(i));
  const levels=[...new Set(tasks.map(t=>t.priority))].sort((a,b)=>a-b);
  for(const level of levels){
    if(!Z.length) break;
    const rows=[], e=[];
    for(const t of tasks.filter(t=>t.priority===level)){
      const scale=t.kind==='rot'?S_ROT:S_POS;
      const err=t.residual.toArray?.()??t.residual;
      if(err.length!==t.jacobian.length) throw Error('task dimension');
      t.jacobian.forEach((row,i)=>{
        if(row.length!==n) throw Error('joint dimension');
        rows.push(row.map(x=>x/scale)); e.push(err[i]/scale);
      });
    }
    const A=rows.map(row=>Z.map(z=>dot(row,z)));
    const b=rows.map((row,i)=>e[i]-dot(row,dq));
    const step=dlsStep(A,b,.05);
    if(!step) throw Error('singular priority solve');
    Z.forEach((z,j)=>z.forEach((x,i)=>dq[i]+=x*step.dq[j]));
    // Remove the joint-space row directions of J projected into span(Z).
    const blocked=[];
    for(const row of A){
      const v=q.map((_,i)=>dot(row,Z.map(z=>z[i])));
      const w=remove(v,blocked), l=norm(w);
      if(l>1e-9) blocked.push(w.map(x=>x/l));
    }
    const next=[];
    for(const z of Z){
      const w=remove(z,[...blocked,...next]), l=norm(w);
      if(l>1e-9) next.push(w.map(x=>x/l));
    }
    Z=next;
  }
  if(qRest) for(const z of Z){
    const gain=K_REST*tickDt*dot(z,q.map((x,i)=>qRest[i]-x-dq[i]));
    z.forEach((x,i)=>dq[i]+=gain*x);
  }
  let f=1; const freeze=[];
  dq.forEach((d,i)=>{
    const [lo,hi]=limits[i];
    if(q[i]<lo||q[i]>hi) throw Error('infeasible input');
    if(d) f=Math.min(f, .20/Math.abs(d), ((d>0?hi:lo)-q[i])/d);
  });
  const delta=dq.map(x=>x*f), qTest=q.map((x,i)=>x+delta[i]);
  qTest.forEach((x,i)=>{
    if((dq[i]<0&&x<=limits[i][0]+1e-10)||(dq[i]>0&&x>=limits[i][1]-1e-10)) freeze.push(i);
  });
  const report=tasks.map(t=>{
    const b=t.residual.toArray?.()??t.residual;
    return {id:t.id,linearResidual:norm(t.jacobian.map((row,i)=>b[i]-dot(row,delta)))};
  });
  return {dq:delta,qTest,report,freeze};
}

// Step-request trigger [S15]: saturated pelvis + persistent hand residual.
export function replanTrigger(state) {
  const saturated = state.pelvisShift >= PELVIS_BUDGET - 1e-3;
  const persistent = state.handResidualFrames >= CONFLICT_FRAMES
                     && state.handResidual > HAND_TOL;
  const canStep = state.contactReleasable;
  if (saturated && persistent && canStep) {
    return { stepRequest: true, deficit: state.handResidual, dir: state.targetDir };
  }
  return { stepRequest: false };
}
```

Use up to eight relinearizations as an initial budget. Rebuild task errors and Jacobians at qTest. Reject a trial if earlier hard constraints exceed their tolerance, backtrack or replan. Pass outward-bound indices as locked and release them on an inward trial. The report is a linear prediction, never the post-FK residual. Reorthogonalization is for small dense problems. Prefer rank-revealing QR or SVD for ill-conditioned rows.

## Degeneracies, artifacts and remedies

| Situation | Artifact | Remedy |
| --- | --- | --- |
| all priorities in one weighted solve | reach drags planted feet | strict priorities + projection |
| null space collapses (‖N‖→0) | lower tasks starve silently | report ‖N₂N₃‖; trigger replan |
| limits clamp mid-solve | discontinuous task motion | freeze clamped joints' rows and re-solve |
| unit mixing | orientation dominates or vanishes | normalize rows by s_pos / s_rot |
| conflict unresolved | oscillation between two postures | K-frame residual growth test → escalate |

## Pitfalls and corrections

- Never let two systems write the same channel: the pelvis translation is written by *either*
  the balance stage *or* the reach's shift budget, per frame — [../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md)'s
  writer table is the contract.
- Data-driven priors (e.g. style-based IK [Grochow2004](sources.md#grochow2004)) can replace priority 5
  (regularization) when a motion library exists — flagged as out of the procedural route's
  scope, not forbidden.
- A saturated pelvis with an unserved reach is *normal* human behaviour for a second or two
  (people lean before they step); do not shorten the conflict window to zero or every reach
  becomes a step.
- For the balance quantities behind priority 2, continue in
  [balance-control.md](balance-control.md); for the full worked shot,
  [solver-study.md](solver-study.md).
