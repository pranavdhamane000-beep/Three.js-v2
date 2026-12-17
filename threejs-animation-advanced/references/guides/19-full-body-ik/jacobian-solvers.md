[Package index](../index-human-19-21.md) · [Guide 19: Full-body IK and balance](index.md)

# 19.3 · Jacobian solvers — transpose, pseudoinverse, damped least squares

**Guide 19 · Topic 3** · File `jacobian-solvers.md`

**Read when** a task involves 3+ joints, orientation as well as position, or a chain that can
approach a singularity (nearly straight leg, elbow at limit) — everything the analytic
two-bone solver cannot express.
**Required inputs** current pose (FK from [kinematic-chain.md](kinematic-chain.md)), task
error vector, joint axes and limits ([../interface-human-19-21.md](../interface-human-19-21.md) §3, §8).
**Expected outputs** a numerically stable DLS implementation with explicit dimensions, units,
iteration budget and singular-configuration handling; the [S5] worked matrix example; finite
difference Jacobians.
**Prerequisites** [limb-solvers.md](limb-solvers.md) · **Related**
[multi-effector-ik.md](multi-effector-ik.md) · [../interface-human-19-21.md](../interface-human-19-21.md)
· **Corrections** fixed global damping is rejected — damping must adapt to σ_min.

## Contents

1. [The Jacobian and its columns](#the-jacobian-and-its-columns)
2. [Transpose, pseudoinverse and damped least squares](#transpose-pseudoinverse-and-damped-least-squares)
3. [Singular values, adaptive damping, step limits, convergence](#singular-values-adaptive-damping-step-limits-convergence)
4. [Finite-difference Jacobians](#finite-difference-jacobians)
5. [Worked numerical example [S5]](#worked-numerical-example-s5)
6. [Complete JavaScript listing](#complete-javascript-listing)
7. [Degeneracies, artifacts and remedies](#degeneracies-artifacts-and-remedies)
8. [Pitfalls and corrections](#pitfalls-and-corrections)

## The Jacobian and its columns

### Symbol table

| Symbol | Meaning | Unit / type |
| --- | --- | --- |
| `q ∈ ℝⁿ` | joint vector of the solved chain (n joints × DoF) | rad |
| `e ∈ ℝᵐ` | task error (position 3 + orientation 3) | m, rad |
| `J ∈ ℝ^{m×n}` | Jacobian, `J[i][j] = ∂e_i/∂q_j` | m/rad, 1/rad |
| `a_j` | world rotation axis of joint `j` (unit) | − |
| `p_j` | world position of joint `j` | m |
| `p_ee` | effector position | m |
| `λ` | damping factor | rad·s/m (unit-aware) |
| `σ_i` | singular values of `J` (roots of eigenvalues of `JJᵀ`) | mixed |

For a revolute joint `j` with world axis `a_j` through `p_j`, moving `q_j` by `δq` moves the
effector by `δq · a_j × (p_ee − p_j)` and rotates it by `δq · a_j`. Hence:

```text
J_pos[:, j] = a_j × (p_ee − p_j)        (3 rows, m/rad)
J_rot[:, j] = a_j                       (3 rows, 1/rad)
```

Orientation error enters as the axis–angle vector of `q_des ∘ q_cur⁻¹`
([kinematic-chain.md](kinematic-chain.md)); at small angles it is linear, which is exactly the
regime the solver works in (step limits keep it there).

## Transpose, pseudoinverse and damped least squares

Three update rules, in order of sophistication ([Buss2004](sources.md#buss2004)):

```text
transpose:      Δq = α · Jᵀ e                                   (cheap, robust, slow to converge)
pseudoinverse:  Δq = J⁺ e,  J⁺ = Jᵀ (J Jᵀ)⁻¹                    (exact, explodes at singularities)
DLS:            Δq = Jᵀ (J Jᵀ + λ² I)⁻¹ e                       (damped, the production choice)
```

Intuition for DLS: it solves the weighted compromise "move the effector as far toward the
target as a spring of stiffness `1/λ²` allows", trading task-space accuracy for joint-space
smallness. Near a singularity `J Jᵀ` loses rank, its inverse blows up, but `+ λ² I` keeps the
system invertible and the step bounded. The pseudoinverse is the λ→0 limit; the transpose
method is the λ→∞ limit re-weighted — DLS interpolates between them, which is why one
implementation covers all three ([Buss2004](sources.md#buss2004) §DLS, [BussKim2005](sources.md#busskim2005) for the per-singular-value
refinement).

**Adaptive damping** ([BussKim2005](sources.md#busskim2005) idea, engineering form): measure `σ_min` of `J`; use a
small λ when far from singularities and a floor near them:

```text
λ²(σ_min) = λ_min² + (λ_0² − λ_min²) · max(0, 1 − σ_min/σ_thresh)
```

with `λ_min = 0.02`, `λ_0 = 0.30`, `σ_thresh = 0.15` (units: mixed m/rad — see the
normalization note in §19.4; these are engineering defaults tuned for metre-scale limbs).

**Step limits**: clamp `‖Δq‖∞ ≤ 0.20 rad` per frame and `‖J Δq‖ ≤ 0.08 m` equivalent target
motion per frame (engineering defaults; scale with frame time `dt` as `× dt/0.0333` when the
frame rate varies). Step limits keep the linearization valid — the whole DLS derivation
assumes small motion.

**Convergence**: iterate up to `K = 8` iterations per frame (budget table below); stop early
when `‖e‖ < ε_pos` (position 0.002 m, orientation 0.005 rad). Report the final residual
either way — [solver-study.md](solver-study.md) escalates on persistent residuals.

## Singular values, adaptive damping, step limits, convergence

The singular values of `J` are the square roots of the eigenvalues of the `m×m` matrix
`J Jᵀ` (small: 2×2 for a planar task, 6×6 for a full pose task). For the worked example
below they are computed in closed form for the 2×2 case:

```text
JJᵀ = [[a, b], [b, c]]
eigenvalues  λ± = (a+c)/2 ± √(((a−c)/2)² + b²)
σ± = √λ±
```

`σ_min → 0` means some task direction has no joint support: the chain cannot move that way
(straight leg: no lateral ankle motion). The condition number `σ_max/σ_min` measures
ill-conditioning; the worked example hits ≈ 287 near full extension.

| Iteration budget (per frame, per task) | K | Notes |
| --- | --- | --- |
| limb two-bone (analytic) | 1 | §19.2 — no iteration at all |
| arm with orientation task | 6–8 | warm start from previous frame |
| leg with pelvis coupling | 6 | see §19.4 priorities |
| full-body stack | 4 | each task, in priority order ([multi-effector-ik.md](multi-effector-ik.md)) |

Warm start: initialize `q` from the previous frame's solution. Without it the solver
re-converges from the rest pose every frame — visible as a brief "sniffing" wiggle when a
target jumps.

## Finite-difference Jacobians

When analytic axes are inconvenient (mesh-deformed effectors, procedural channels), compute
`J` numerically by central differences:

```text
J[:, j] ≈ (f(q + h·e_j) − f(q − h·e_j)) / (2h),    h = 1e-3 rad
```

where `f(q)` is the forward task map (effector position/orientation). Cost: `2n` FK
evaluations per frame per task — for a 6-joint arm that is 12 cheap FKs, acceptable; for the
full body prefer the analytic columns. Central differences are second-order accurate
(`O(h²)`); forward differences (`h = 1e-3`, `O(h)`) are acceptable for diagnostics but can
bias the solver by ~1% of the step. Never use `h < 1e-5 rad` — float cancellation dominates.

## Worked numerical example [S5]

For transparent arithmetic, take a stylized planar leg with both links 0.40 m. Angles here are anatomical, so knee flexion subtracts from hip pitch. In the forward/up plane p = (a sin h + b sin(h−k), −a cos h − b cos(h−k)). At h = 0 and k = π/2 the foot is at (−0.4,−0.4) m. Differentiate to get

```text
J = [[ 0.4, 0   ],    e = [0.05, −0.03] m
     [−0.4, 0.4 ]]
Jᵀ e = [0.032, −0.012]
J Jᵀ = [[0.16, −0.16], [−0.16, 0.32]]
```

The eigenvalues of JJᵀ are (0.48 ± √0.128)/2, giving singular values about 0.647 and 0.247 m/rad. At λ = 0.10 the diagonal becomes 0.17, 0.33. Determinant = 0.17 × 0.33 − 0.16² = 0.0305. Solve for x = (0.0117, 0.0029)/0.0305. Then Δq = Jᵀx ≈ (0.1154,0.0380) rad. Predicted displacement is (0.0462,−0.0309) m. Measure the nonlinear error again at the new pose. At k = 0 the columns become dependent. Positive damping keeps the linear system invertible but cannot create an unattainable direction.

## Complete JavaScript listing

```js
// Listing 19.3-A — jacobian-solvers.js
// Damped least squares for small chains, with adaptive damping, step limits
// and a deterministic 2x2/3x3 symmetric solver. Dimensions: J is m x n
// (m = task rows, n = joints). Errors in metres/radians, angles in radians.
import * as THREE from 'three';

const LAMBDA_MIN = 0.02;      // damping floor
const LAMBDA_MAX = 0.30;      // damping far from singularities
const SIGMA_THRESH = 0.15;    // sigma_min below which damping ramps up
const MAX_DQ = 0.20;          // per-frame joint step clamp, rad
const MAX_DX = 0.08;          // per-frame task motion clamp, m
const K_ITER = 8;             // iteration budget
const EPS_POS = 0.002;        // convergence, m
const EPS_ROT = 0.005;        // convergence, rad

// Inverse of a symmetric matrix up to 3x3 by Gauss elimination with partial
// pivoting. Deterministic (fixed loop order). Returns null if singular.
export function solveSymmetric(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++)
      if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    if (Math.abs(M[piv][col]) < 1e-12) return null;   // singular
    [M[col], M[piv]] = [M[piv], M[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col] / M[col][col];
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

// Build J J^T + lambda^2 I for task matrix J (m rows).
function normalMatrix(J, lambda) {
  const m = J.length;
  const A = [];
  for (let i = 0; i < m; i++) {
    A.push([]);
    for (let k = 0; k < m; k++) {
      let s = 0;
      for (let j = 0; j < J[0].length; j++) s += J[i][j] * J[k][j];
      A[i].push(s + (i === k ? lambda * lambda : 0));
    }
  }
  return A;
}

// One DLS iteration. J: m x n; e: length m; q: current joints (rad).
// Returns {dq, stepApplied, lambda}.
export function dlsStep(J, e, lambda) {
  const n = J[0].length, m = J.length;
  const A = normalMatrix(J, lambda);
  const x = solveSymmetric(A, e.slice());          // (JJᵀ + λ²I)⁻¹ e
  if (!x) return null;
  const dq = new Array(n).fill(0);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < m; i++) dq[j] += J[i][j] * x[i];
  // step limits: joint space and task space
  let maxAbs = 0;
  for (const v of dq) maxAbs = Math.max(maxAbs, Math.abs(v));
  if (maxAbs > MAX_DQ) for (let j = 0; j < n; j++) dq[j] *= MAX_DQ / maxAbs;
  return { dq, lambda };
}

// Analytic Jacobian column for one revolute joint (world axis a through p).
export function jacobianColumn(a, pJoint, pEE) {
  const r = pEE.clone().sub(pJoint);
  return { pos: new THREE.Vector3().crossVectors(a, r), rot: a.clone() };
}

// ee(q) returns a world Vector3. Use x,y for this planar exercise.
// Rebuild J and residual for the current q. Never mutate a caller-owned vector.
export function solveDLS(ee,target,qStart) {
  const q=qStart.slice();
  const error=()=>{const p=ee(q);return [target.x-p.x,target.y-p.y]};
  for(let k=0;k<K_ITER;k++){
    const e=error(), length=Math.hypot(...e);
    if(length<=EPS_POS) break;
    const J=finiteDifferenceJacobian(ee,q);
    const [[a,b],[,c]]=normalMatrix(J,0);
    const sigma=Math.sqrt(Math.max(0,(a+c-Math.hypot(a-c,2*b))/2));
    const f=Math.max(0,1-sigma/SIGMA_THRESH);
    const lambda=Math.sqrt(LAMBDA_MIN**2+(LAMBDA_MAX**2-LAMBDA_MIN**2)*f);
    const step=dlsStep(J,e.map(x=>x*Math.min(1,MAX_DX/length)),lambda);
    if(!step) break;
    for(let j=0;j<q.length;j++) q[j]+=step.dq[j];
  }
  const residual=Math.hypot(...error());
  return {q,residual,converged:residual<=EPS_POS};
}

// Finite-difference Jacobian (central differences). taskMap: q -> Vector3.
export function finiteDifferenceJacobian(taskMap, q, h = 1e-3) {
  const n = q.length, J = [];
  for (let j = 0; j < n; j++) {
    const qp = q.slice(), qm = q.slice();
    qp[j] += h; qm[j] -= h;
    const fp = taskMap(qp), fm = taskMap(qm);
    J.push([((fp.x ?? fp[0]) - (fm.x ?? fm[0])) / (2 * h),
            ((fp.y ?? fp[1]) - (fm.y ?? fm[1])) / (2 * h)]);
  }
  return [J.map(c=>c[0]),J.map(c=>c[1])]; // 2 rows × n columns
}
```

Recompute the full forward pose inside ee(q). The planar example has no limits or orientation rows. For a spatial solve relinearize all active rows and account for task scales as in [19.4](multi-effector-ik.md).

## Degeneracies, artifacts and remedies

| Situation | Artifact | Remedy |
| --- | --- | --- |
| σ_min → 0 (straight leg) | huge Δq demands, jitter | adaptive λ floor [S5]; report residual |
| λ fixed too small | oscillation near limits | adaptive damping [BussKim2005](sources.md#busskim2005) form above |
| λ fixed too large | sluggish, never converges | adaptive damping; convergence check |
| no step clamp | solver "teleports" on target jumps | MAX_DQ / MAX_DX clamps |
| mixing m and rad rows | one task dominates the solve | normalize task rows (§19.4) before stacking |
| no warm start | sniffing wiggle each frame | start from previous frame's q |

## Pitfalls and corrections

- Damping units: `λ²` adds to `J Jᵀ` whose entries mix m²/rad² (position) and 1 (rotation);
  normalize task rows first ([multi-effector-ik.md](multi-effector-ik.md)) or keep λ
  unit-aware as here — do not copy a robot-arm λ from the literature blindly.
- Recompute `e` every iteration against the fresh FK, not once per frame.
- Deterministic order matters for replay: the fixed loop order in `solveSymmetric` is
  deliberate ([../21-locomotion/deterministic-evaluation.md](../21-locomotion/deterministic-evaluation.md)).
- For several simultaneous tasks, continue in [multi-effector-ik.md](multi-effector-ik.md);
  for the balance quantities that decide when a residual becomes a step,
  [balance-control.md](balance-control.md).
