[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Two-bone IK, CCD, FABRIK and blending

**Guide 06** · Corrected PDF 17–19 · Original pages 22–25 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[06 · biomechanics](biomechanics.md) · [06 · locomotion](locomotion.md) · [06 · door](door.md) · [06 · skinning](skinning.md)

---

## 7   Inverse Kinematics

### 7.1  A. When to choose what

IK answers "which joint angles put the hand/foot HERE". Choose a two-bone analytic solve for limbs (two segments, closed form, exact, one pole vector); FABRIK for chains of three or more segments and drag-style interaction (better convergence behaviour on multi-joint chains, 01 p. 56 / att. 6); CCD (the official CCDIKSolver addon) when a rig already exposes bone chains with constraints and an official, maintained solver is preferred \[7\]. Blending rule: run IK only inside declared intervals (contact phases, reach phases) and crossfade its weight at interval edges; outside them the clip/pose layer owns the limb.

### 7.2  B. The two-bone analytic solve (limb workhorse)

Given root R, target T, segment lengths L1, L2 and pole direction (elbow/knee bend plane normal), let d = |T - R| clamped to \[|L1 - L2| + eps, L1 + L2 - eps\]. The knee/elbow interior angle by the law of cosines:

cos(thetaknee) = (L12 + L22 - d2) / (2 L1 L2) , and the hip/shoulder offset from the root-target axis: a = (L12 -

L22 + d2) / (2 d) .

Worked numbers (worked-example rig, C14.2): thigh L1 = 0.4287 m, shank L2 = 0.4305 m, foot target at d = 0.80 m from the hip. cos = (0.1838 + 0.1853 - 0.6400) / (2 x 0.4287 x 0.4305) = -0.7346, so the interior knee angle is 137.3 deg - i.e. knee flexion 42.7 deg from straight - and a = (0.1838 - 0.1853 + 0.64) / 1.6 = 0.280 m along the hip-to-ankle axis. The solver: place the joint at R + axis x a + planeNormal x h with h = sqrt(max(0, L12 - a2)), then orient bones with setFromUnitVectors along (joint - R) and (T - joint). Degeneracies, handled

explicitly in code: d &gt;= L1 + L2 - eps (target unreachable: clamp, fully extend, flag), d &lt;= |L1 - L2| + eps (target inside the inner hole: fold, flag), near-zero h (limb straight: pole vector meaningless, pick any stable normal), zero-length segments (reject).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 17 -->

#### Original Guide Page 23

ik.mjs - two-bone analytic solve with degeneracy handling (author-written, unexecuted)

````js
import * as THREE from 'three';
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
export function solveTwoBone(rootPos, targetPos, polePos, L1, L2, eps = 1e-6) {
  // Returns { joint, clamped, unreachable } in world space. Caller writes
  // bone rotations from the three returned points.
  const L12 = L1 + L2, Ldiff = Math.abs(L1 - L2);
  const dFull = _v1.subVectors(targetPos, rootPos);
  const d = dFull.length();
  const unreachable = d > L12 - eps || d < Ldiff + eps;
  const dClamped = THREE.MathUtils.clamp(d, Ldiff + eps, L12 - eps);
  const axis = _v2.copy(dFull).normalize();                 // root -> target
  const a = (L1 * L1 - L2 * L2 + dClamped * dClamped) / (2 * dClamped);
  let h2 = L1 * L1 - a * a;
  if (h2 < 0) h2 = 0;                                       // degenerate: straight limb
  const h = Math.sqrt(h2);
  // pole vector projected into the bend plane (normal to axis)
  const poleDir = new THREE.Vector3().subVectors(polePos, rootPos);
  poleDir.addScaledVector(axis, -poleDir.dot(axis));
  if (poleDir.lengthSq() < 1e-10) {
    // axis-degenerate pole: pick any stable perpendicular
    poleDir.set(0, 0, 1);
    if (Math.abs(axis.z) > 0.9) poleDir.set(1, 0, 0);
    poleDir.addScaledVector(axis, -poleDir.dot(axis));
  }
  poleDir.normalize();
  const joint = new THREE.Vector3().copy(rootPos)
    .addScaledVector(axis, a).addScaledVector(poleDir, h);
  const eff = unreachable
    ? new THREE.Vector3().copy(rootPos).addScaledVector(axis, dClamped)
    : new THREE.Vector3().copy(targetPos);
  return { joint, eff, clamped: unreachable };
}
// Aim a rest-identity bone so its rest direction points along targetDir.
// Works in world space: converts the desired world rotation into the
// bone's parent-local space (rig convention: all limb bones rest along -Y).
export function aimBone(bone, restDirWorld, targetDirWorld) {
  const q = new THREE.Quaternion().setFromUnitVectors(restDirWorld, targetDirWorld);
  const parentQ = bone.parent
    ? bone.parent.getWorldQuaternion(new THREE.Quaternion())
    : new THREE.Quaternion();
  bone.quaternion.copy(parentQ.invert().multiply(q));
}
// Write a two-bone solve onto a limb (root, mid); the end orientation is
// handled by the caller (foot pitch, wrist grip). Always updateMatrixWorld
// on the parent chain BEFORE calling - solvers read world space.
export function applyTwoBone(rootBone, midBone, solve, restDir) {
  const rootW = rootBone.getWorldPosition(new THREE.Vector3());
  aimBone(rootBone, restDir,
          new THREE.Vector3().subVectors(solve.joint, rootW).normalize());
  rootBone.updateMatrixWorld(true);
  const midW = midBone.getWorldPosition(new THREE.Vector3());
  aimBone(midBone, restDir,
          new THREE.Vector3().subVectors(solve.eff, midW).normalize());
  midBone.updateMatrixWorld(true);
}
````

### 7.3  C. CCD and FABRIK (multi-joint chains)

CCD (cyclic coordinate descent, official CCDIKSolver \[7\]): iterate joints from the end-effector's parent down to the root; rotate each bone so the end-effector aims at the target, apply that joint's limit, repeat a fixed number of iterations. Deterministic given fixed iteration order and counts (01 p. 55 / att. 5); its known weakness is end-effector curl-up on long chains - the last joints do all the work.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 18 -->

#### Original Guide Page 24

FABRIK (Aristidou and Lasenby 2011 \[10\], adopted in-framework \~80 lines, 01 p. 56 / att. 6): forward and backward reaching passes on joint positions; converges linearly; 10 iterations is ample for stylized rigs. Pseudocode as given in the source:

FABRIK (01 p. 56 / att. 6; reference algorithm \[10\]) - pseudocode, not executable

````text
FABRIK(chain P0..Pn, target, iterations = 10):
  if |P0 - target| > sum(|len_i|):
      stretch chain toward target (full extension); return
  for it in 1..iterations:
      # backward pass
      Pn := target
      for i = n-1 .. 0: P_i := P_{i+1} + normalize(P_i - P_{i+1}) * len_i
      # forward pass
      P0 := root (unchanged)
      for i = 1 .. n:   P_i := P_{i-1} + normalize(P_i - P_{i-1}) * len_i
  (optional pole vector: bias middle-joint direction between passes)
````

Joint limits are applied after each pass by clamping each bone direction inside its limit cone; both solvers write bone rotations via setFromUnitVectors on the chain directions, making each iteration a pure function of (chain state, target) and therefore reproducible (01 p. 56 / att. 6). For elbows and knees that must bend in a fixed direction, the pole-vector bias between passes (or the analytic solver of B) is mandatory - a raw FABRIK chain happily bends backwards.

### 7.4  D. Mixing IK with animation

1.  Declare the interval: contact frames for legs, reach frames for arms, with fade-in/out margins of 2-3 frames.

2.  Compute the IK weight w(frame) (smoothstep over the fade); blend solved rotation qIK with authored rotation qClip: q = slerp(qClip, qIK, w).

3.  Update world matrices BEFORE reading joint positions (stage 4 of Fig. 2-1) - solvers read world space.

4.  Apply limits after the solve, never before; clamping the target instead of the result is a common pop source.

5.  On any unreachable target (clamped = true), prefer moving the body toward the target (root/pelvis shift, C14.4) over stretching - or flag and let the upper body lean instead.

### 7.5  E. Symptoms

| Symptom | Likely cause | First diagnostic |
| --- | --- | --- |
| Knee/elbow snaps 180 deg between frames | pole vector absent or flipping; or target crossed the bend plane | log poleDir sign per frame; keep pole on one side |
| Limb pops at interval edge | IK weight not faded | plot w(frame); smoothstep over 2-3 frames |
| Chain curls into itself (CCD) | long chain, no damping/limits | switch to FABRIK or reduce chain length |
| Limb stretches or jitters near full extension | target beyond L1+L2; h near 0 | clamp d and flag unreachable; move body |
| Knee bends backwards | no limit cone / pole on wrong side | apply swing cone after each pass |

Table 7-1. IK symptoms (remedies in C16.1).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 19 -->

#### Original Guide Page 25

### 7.6  F. Extraction

Signatures: solveTwoBone(root, target, pole, L1, L2) -&gt; {joint, eff, clamped}; fabrik(chain, target, {iterations, limits, pole}). Rules: two-bone analytic for limbs; FABRIK beyond three segments; CCD only via the official addon with fixed iterations; always fade IK weights at interval edges; always handle unreachable and folded degeneracies explicitly. Sources: \[7\], \[10\], 01 p. 56 (att. 6), 02 p. 45 (att. 24 scale discipline).
