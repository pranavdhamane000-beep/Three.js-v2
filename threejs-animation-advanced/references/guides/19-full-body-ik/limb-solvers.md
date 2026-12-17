[Package index](../index-human-19-21.md) · [Guide 19: Full-body IK and balance](index.md)

# 19.2 · Limb solvers — analytic two-bone IK, poles, reach limits and flips

**Guide 19 · Topic 2** · File `limb-solvers.md`

**Read when** an arm or a leg (exactly two long bones) must reach a target: this is 95% of the
IK problems on a human character. Two straight links with a known bend plane admit a closed-form solution.

**Required inputs** shoulder/hip world pose, target (world, from
[kinematic-chain.md](kinematic-chain.md)), bone lengths from the `CharacterSpec`
([../interface-human-19-21.md](../interface-human-19-21.md) §5), a pole reference (rest joint
position), limits from §8 of the interface.
**Expected outputs** complete two-bone solve with pole vector, soft reach, reach cone,
flip/twist handling, deterministic fallbacks, and the comparison of CCD vs FABRIK for longer
chains.
**Prerequisites** [kinematic-chain.md](kinematic-chain.md) · **Related**
[jacobian-solvers.md](jacobian-solvers.md) · [../20-biomechanics/segment-mechanics.md](../20-biomechanics/segment-mechanics.md)
(for why near-straight legs matter) · **Corrections** hard clamping at max reach is rejected
here — use soft reach.

## Contents

1. [Two-bone geometry and the law of cosines](#two-bone-geometry-and-the-law-of-cosines)
2. [Pole vectors: where the elbow and knee go](#pole-vectors-where-the-elbow-and-knee-go)
3. [Reach limits, reach cones and soft reach](#reach-limits-reach-cones-and-soft-reach)
4. [Flips, twist continuity and deterministic fallbacks](#flips-twist-continuity-and-deterministic-fallbacks)
5. [Worked examples [S4]](#worked-examples-s4)
6. [Complete JavaScript listing](#complete-javascript-listing)
7. [CCD and FABRIK for longer chains](#ccd-and-fabrik-for-longer-chains)
8. [Degeneracies, artifacts and remedies](#degeneracies-artifacts-and-remedies)
9. [Pitfalls and corrections](#pitfalls-and-corrections)

## Two-bone geometry and the law of cosines

### Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `S`, `T` | start (shoulder/hip) and target positions | m |
| `E` | middle joint (elbow/knee) position | m |
| `L1`, `L2` | proximal and distal segment lengths | m |
| `d` | distance `‖T − S‖` | m |
| `γ` | interior angle at the middle joint | rad |
| `θ_f` | flexion = `π − γ` (straight limb: 0) | rad |
| `α` | angle between `S→T` and the proximal segment | rad |
| `h` | perpendicular distance of `E` from the `S→T` line | m |
| `a_proj` | projection of `S→E` onto `S→T` | m |

The three points `S, E, T` form a triangle with sides `L1`, `L2`, `d`. The law of cosines
gives the interior angle at the middle joint:

```text
cos γ = (L1² + L2² − d²) / (2·L1·L2)          θ_f = π − γ
cos α = (L1² + d² − L2²) / (2·L1·d)
```

Clamp distance to the geometric interval, protect division by zero with a small positive floor, and clamp cosine values to [−1,1] to absorb roundoff. Keep the original target for reporting error.

The elbow/knee position is then: take the unit vector `u = (T − S)/d`, a perpendicular
`poleDir` (next section), and

```text
C      = S + u · a_proj                        # closest point of the S–T line to E
h      = 2·Area / d     (Heron's formula)      # or L1·sin α
E      = C + poleDir · h
```

with a_proj = (L1² − L2² + d²)/(2d). Aim the upper link at E and the lower at the **effective** target S + d_eff u. Normalize u with the original length before clamping. Use the anatomical hinge axis for the final pose.

## Pole vectors: where the elbow and knee go

The triangle determines *distances* but not which side of the `S→T` line the joint sits on —
that is the pole's job. The robust, animation-friendly construction uses the **rest pose**:

1. Compute the rest-position of the middle joint `E_rest` (FK from the rest pose,
   [kinematic-chain.md](kinematic-chain.md)).
2. Project `E_rest` onto the `S→T` line, giving `C` and the perpendicular direction
   poleDir = normalize(E_rest − C). If the projection nearly vanishes, use a planned forward knee or rear elbow cue orthogonalized against the target ray. The compact listing falls back to world +Z then +X. For arbitrary headings supply a nondegenerate character-relative pole.

The pole also defines the **side sign**: `sign = sign( (E_rest − C) · poleCandidate )` must be
constant across frames; a sign change is a flip (next section).

## Reach limits, reach cones and soft reach

**Minimum reach** `|L1 − L2|`: targets closer than this to the shoulder fold the limb; clamp
`d` up and let the elbow angle saturate (a hand touching the chest is fine — the solve is
stable there).

**Maximum reach** `L1 + L2`: beyond it the limb cannot touch the target. Two options:

- *Soft reach* (recommended): solve for an effective distance
  `d_eff = L − ε·ln(1 + e^{(L − d)/ε})`, a smooth minimum of `d` and `L` with softness `ε`
  (metres). The hand asymptotically approaches the target while the limb stays slightly bent —
  no hard boundary. Use ε ≈ 10% of L as an illustrative reach setting.
- A planted marker needs exact placement inside reach. Use ε = 0 there and ask the planner for a feasible pelvis position with a bend margin. A hard clamp beyond reach is diagnostic, never a reason to move the anchor.

**Reach cones** ([Tolani2000](sources.md#tolani2000)): a shoulder or hip cannot point everywhere; approximate the
anatomical envelope with a cone per limb (axis = rest pointing direction, half-angle from the
interface limit table, e.g. hip cone ≈ 110–130°). If the target lies outside the cone, project
it onto the cone surface *before* solving, and report the residual — the balance layer may
decide to turn the torso or step instead ([multi-effector-ik.md](multi-effector-ik.md)).

## Flips, twist continuity and deterministic fallbacks

A rest pole can become collinear. Prefer a continuously planned pole or parallel-transport a prior pole from a checkpoint, reproject it perpendicular to the reach direction and choose the same hemisphere. A fixed fallback is deterministic but may still jump at degeneracy. Twist here is a signed angle about local +Y, applied before the aim rotation. Never read twist from the last displayed frame.

Forearm pronation/supination carries the hand's orientation task; the upper arm carries only
what the limits force it to.

**Deterministic fallbacks** (always defined, never NaN):

| Input condition | Fallback |
| --- | --- |
| coincident | choose a deterministic axis, clamp the distance and report the remaining offset |
| `d` within ε of min reach | interior angle saturates; solve continues with clamped `d` |
| `d > L1 + L2` | soft reach; residual `d − d_eff` reported |
| pole degenerate | deterministic forward/backward pole per §pole vectors |
| `acos` domain violation | impossible after clamping; assert in debug builds |

## Worked examples [S4]

**Arm, comfortable reach** [S4.1]: Alex `L1 = 0.3255 m`, `L2 = 0.2555 m`, target at
`d = 0.4500 m`:

- cos γ = (0.3255² + 0.2555² − 0.45²)/(2·0.3255·0.2555) ≈ −0.187. Flexion π−γ is about 79°. The projection a = (0.3255²−0.2555²+0.45²)/0.90 ≈ 0.2702 m and height √(0.3255²−a²) ≈ 0.1815 m. These values use geometric reach, ε = 0.

**Near-straight** [S4.1]. At d = 0.575 m, flexion is about 17° and triangle height about 0.041 m.
The elbow approaches the line. With ε = 0.06 m, L = 0.581 m and d = 0.62 m, the softened distance is 0.581 − 0.06 ln(1+exp(−0.65)) ≈ 0.556 m. Use the softened endpoint for both segments.

**Leg** [S4.2]: `L1 = 0.4287 m`, `L2 = 0.4305 m`, `d = 0.8000 m` → **knee flexion 42.80°**,
hip offset about 21°, h ≈ 0.157 m. Near full stance extension, preserve the prescribed ankle target and move the pelvis into reach.

## Complete JavaScript listing

```js
// Listing 19.2-A — limb-solvers.js
// Analytic two-bone IK with pole vector, soft reach and deterministic fallbacks.
// Educational and complete; works on plain vectors (THREE.Vector3).
import * as THREE from 'three';

const EPS_LEN = 1e-6;         // geometric epsilon, metres
const POLE_EPS = 1e-4;        // pole degeneracy threshold, metres

export function softReach(d,L,eps) {
  if (!(eps>0)) return Math.min(d,L);
  return Math.min(d,L)-eps*Math.log1p(Math.exp(-Math.abs(L-d)/eps));
}
export function solveTwoBoneIK(S,T,poleRef,L1,L2,opts={}) {
  if (Math.min(L1,L2)<=EPS_LEN) throw new RangeError('zero segment');
  const v = T.clone().sub(S), d = v.length();
  const u = d<EPS_LEN ? new THREE.Vector3(0,-1,0) : v.divideScalar(d);
  const pole = poleRef.clone().sub(S).projectOnPlane(u);
  if (pole.length()<POLE_EPS) {
    pole.set(0,0,1).projectOnPlane(u);
    if (pole.length()<POLE_EPS) pole.set(1,0,0).projectOnPlane(u);
  }
  pole.normalize();
  const minD = Math.max(EPS_LEN,Math.abs(L1-L2));
  const de = Math.max(minD,softReach(d,L1+L2,opts.softReachEps??0));
  const end = S.clone().addScaledVector(u,de);
  const a = (L1*L1-L2*L2+de*de)/(2*de);
  const h = Math.sqrt(Math.max(0,L1*L1-a*a));
  const elbow = S.clone().addScaledVector(u,a).addScaledVector(pole,h);
  const aim = (p,q,angle) => {
    const Y = new THREE.Vector3(0,1,0);
    return new THREE.Quaternion().setFromUnitVectors(Y,q.clone().sub(p).normalize())
      .multiply(new THREE.Quaternion().setFromAxisAngle(Y,angle));
  };
  const c = (de*de-L1*L1-L2*L2)/(2*L1*L2);
  return {elbow,end,poleDir:pole,flexion:Math.acos(THREE.MathUtils.clamp(c,-1,1)),
    qUpper:aim(S,elbow,opts.upperTwistRad??0),qLower:aim(elbow,end,opts.lowerTwistRad??0),
    residual:{position:end.distanceTo(T),clamped:Math.abs(d-de)>EPS_LEN}};
}
// These are world aim frames. For a hinge rig construct a shared plane as in §21.8.

export function s4Example() {
  const S = new THREE.Vector3(0.20, 1.4315, 0);           // Alex left shoulder
  const T = new THREE.Vector3(0.20 + 0.45, 1.4315, 0);    // d = 0.45 along +X
  const poleRef = new THREE.Vector3(0.22, 1.1060, -0.05); // rest elbow, behind
  const r = solveTwoBoneIK(S, T, poleRef, 0.3255, 0.2555);
  return r;   // r.flexion ≈ 1.382 rad = 79.2°; residual.position = 0
}
```

The example uses the geometric solution. Additional joint limits can make a geometrically reachable point infeasible.

## CCD and FABRIK for longer chains

Chains of 3+ joints (fingers, spine look-ups, tentacle-like props) rarely have closed forms.
Two iterative families dominate; both are summarizers here, not benchmarks — algorithmic
behaviour per [Aristidou2011](sources.md#aristidou2011) and [Buss2004](sources.md#buss2004).

| Method | Idea | Strengths | Weaknesses with limits | Use when |
| --- | --- | --- | --- | --- |
| CCD (cyclic coordinate descent) | rotate each joint in turn to face the target, root→tip or tip→root | trivial to implement, respects limits per joint easily | end segments dominate; visible "curl" transients; can stall in loops | single chain, loose quality bar, e.g. the official `CCDIKSolver` add-on ([ThreejsDocs](sources.md#threejsdocs)) |
| FABRIK | forward pass shrinks the chain to the target, backward pass re-anchors from the base | few iterations, smooth, cheap | joint limits need extra constraints; no orientation tasks natively | chains without hard orientation tasks ([Aristidou2011](sources.md#aristidou2011)) |
| Jacobian/DLS | §19.3 | tasks with orientation + priorities + limits | needs small linear algebra, damping care | multi-effector bodies — the route this guide ships |

FABRIK with limits ([Aristidou2011](sources.md#aristidou2011) §on constraints) projects each joint into its limit cone
after each pass; that is the variant to pick if you need a limit-respecting FABRIK. For the
human skeleton, limbs are two-bone (analytic) and the rest is DLS — CCD/FABRIK remain for
non-anthropomorphic chains.

## Degeneracies, artifacts and remedies

| Situation | Artifact | Remedy |
| --- | --- | --- |
| `d` crosses `L1+L2` | limb snaps straight | soft reach [S4.3] |
| target crosses sagittal plane | knee/elbow flips side | rest-pole construction; side-sign carry |
| pole near S–T line | elbow position jumps | deterministic fallback pole |
| fast target | hand lags, then overshoots | predict target one frame ahead ([S7]); damp the pole, not the solve |
| twist budget exhausted | wrist winds up | move twist to the proximal channel within limits |

## Pitfalls and corrections

- Never clamp `d` before computing `residual` — the balance layer needs the true deficit to
  decide on a step ([solver-study.md](solver-study.md)).
- Soft-reach ε scales with limb length; a fixed ε tuned on Alex hyper-softens Bri's shorter
  arm (reach 0.5484 m [S15.2]).
- The pole is a *direction*, not a target point: normalizing and projecting (as in the
  listing) is what keeps it stable at extreme reach.
- For multi-task problems (both feet planted + reach) continue in
  [multi-effector-ik.md](multi-effector-ik.md); for near-singular chains and orientation
  tasks, [jacobian-solvers.md](jacobian-solvers.md).
