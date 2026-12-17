[Package index](../index-human-19-21.md) · [Guide 19: Full-body IK and balance](index.md)

# 19.1 · The kinematic chain — forward kinematics, spaces and orientation error

**Guide 19 · Topic 1** · File `kinematic-chain.md`

**Read when** you wire a skeleton to Three.js, convert a target between world / support /
joint spaces, or a contact and an IK solver disagree about where a point actually is.
**Required inputs** a `CharacterSpec` ([../interface-human-19-21.md](../interface-human-19-21.md) §5), a `PoseSample`
(§6), and the current support transforms.
**Expected outputs** exact forward-kinematics code, end-effector offset math, swing–twist
orientation error, and the moving-support → local-joint-target conversion with numbers [S7].
**Prerequisites** none inside Guide 19 (this is the foundation) · **Related**
[limb-solvers.md](limb-solvers.md) · [contacts.md](contacts.md) ·
[../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md) ·
**Revision notes** [scope and corrections](../motion-integration.md).

## Contents

1. [Forward kinematics by quaternion composition](#forward-kinematics-by-quaternion-composition)
2. [Local versus world targets and end-effector offsets](#local-versus-world-targets-and-end-effector-offsets)
3. [Orientation error and swing–twist decomposition](#orientation-error-and-swingtwist-decomposition)
4. [Joint axes, degrees of freedom and pose representation](#joint-axes-degrees-of-freedom-and-pose-representation)
5. [Worked example: moving support to local joint target [S7]](#worked-example-moving-support-to-local-joint-target-s7)
6. [Complete JavaScript listing](#complete-javascript-listing)
7. [Three.js integration notes](#threejs-integration-notes)
8. [Degeneracies, artifacts and remedies](#degeneracies-artifacts-and-remedies)
9. [Pitfalls and corrections](#pitfalls-and-corrections)

## Forward kinematics by quaternion composition

### Symbol table

| Symbol | Meaning | Unit / type |
| --- | --- | --- |
| `p_j` | world position of joint `j` | m |
| `R_j`, `q_j` | world rotation of joint `j` | quaternion `[x,y,z,w]` |
| `q_rest(j)` | rest orientation of bone `j` ([../interface-human-19-21.md](../interface-human-19-21.md) §3) | quaternion |
| `q_loc(j)` | joint rotation from the `PoseSample` | quaternion |
| `t_loc(j)` | local translation to the child (fixed per spec) | m |
| `T(j)` | world transform of joint `j` (position + rotation) | pair |

Forward kinematics evaluates the chain from the root outward. For each joint `j` with parent
`par(j)` ([../interface-human-19-21.md](../interface-human-19-21.md) §2):

```text
q_j      = q_par(j) ∘ q_rest(j) ∘ q_loc(j)
p_j      = p_par(j) + R_par(j) · (t_rest_parent + delta_t_parent)
```

The joint rotation cannot rotate its own parent-relative origin. For example the half-turn about Z of a thigh maps the local shin offset (0, +0.42875, 0) to world (0, −0.42875, 0). Only the parent rotation acts on that offset.

**Why quaternions and not Euler angles**: joint orientations compose multiplicatively and an
orientation error must be subtracted and re-applied around arbitrary axes. Euler triples are
order-dependent and develop gimbal degeneracies near ±90° pitch; the interface forbids them as
runtime state ([../interface-human-19-21.md](../interface-human-19-21.md) §1). Conversions from authored
Euler data happen once at load ([ThreejsDocs](sources.md#threejsdocs), `Quaternion.setFromEuler`).

### Degrees of freedom accounting

The expanded hierarchy has 22 nodes, including root and clavicles. Count independent scalar columns after choosing the active axes. A knee hinge contributes one column, a locked node none. A quaternion has four stored values but only three independent angular coordinates.

## Local versus world targets and end-effector offsets

A named marker attached to bone b has pWorld = p_b + R_b oLocal, and an optional orientation q_b × qMarkerLocal. Only a design displacement expressed in world bind axes needs oLocal = inverse(R_worldBind) oDesign. Use the actual marker carrier, which may be the toe rather than the foot.

A **target** for an effector is given either in world space (a doorknob) or in support-local
space (a handle mounted on a moving platform). Both forms exist because different consumers
know different frames: the planner ([../21-locomotion/trajectory-and-footsteps.md](../21-locomotion/trajectory-and-footsteps.md))
thinks in root-relative terms, the contact system stores anchors support-locally
([contacts.md](contacts.md)), and the solver needs the position expressed at the chain base
(root or shoulder). Conversions are the same formula in both directions:

```text
support-local → world:  p_w = p_s + R_s · p_local
world → support-local:  p_local = R_sᵀ · (p_w − p_s)
chain-base local:       target_base = R_baseᵀ · (target_world − origin_base)
```

## Orientation error and swing–twist decomposition

The orientation error between current effector orientation `q_cur` and desired `q_des` is
`q_err = q_des ∘ q_cur⁻¹` (unit quaternion; `||q_err|| = 1` because both inputs are unit). As
an axis–angle pair it drives Jacobian rotation tasks (§19.3). For limbs it is usually better to
split the error into **swing** (perpendicular to the bone axis) and **twist** (about the bone
axis), because the two are controlled by different joints and have different limit budgets:

```text
a        = unit bone direction (world)
q_twist  = twist component of q_err about a
q_swing  = q_err ∘ q_twist⁻¹
```

The twist extraction: project the error's vector part onto `a` and renormalize
(normalize the quaternion with vector part a times dot(a,v_err) and scalar part w_err). See the listing for the
robust form. Swing errors then rotate the proximal joint; twist errors rotate the twist channel
(forearm, thigh) — this is what keeps elbow rotations from "winding up" the shoulder
([limb-solvers.md](limb-solvers.md) §twist continuity).

## Joint axes, degrees of freedom and pose representation

The interface fixes bone local frames: limb bones have local +Y toward the child (down at
rest), `foot` has +Y toward the toes and +Z up, `toe` has +Y forward
([../interface-human-19-21.md](../interface-human-19-21.md) §3). Joint rotations act about those
local axes, which gives the DoF naming used everywhere in this package:

| DoF | Rotation axis (bone-local) | Positive direction | Typical joints |
| --- | --- | --- | --- |
| pitch | local X | hanging thigh forward, bending knee uses negative angle | hips, knees, shoulders, elbows, spine |
| roll | local Z | distal end toward world +X | hips (abduction), shoulders, ankles |
| twist | local +Y (bone axis) | distal forward axis toward local +X | forearm, thigh, upper arm |

A full-body pose is the flat list: root world transform (position + quaternion) + one
quaternion per joint + optional pelvis translation — exactly the `PoseSample` layout
([../interface-human-19-21.md](../interface-human-19-21.md) §6). Nothing else is authoritative:
derivations (COM, momentum) and diagnostics are computed **from** it.

## Worked example: moving support to local joint target [S7]

A handle is mounted on a moving platform; the right hand must follow it. Platform state at
time t ([S7.1] header values):

| Quantity | Value |
| --- | --- |
| platform position `P` | (0.6000, 0.7500, 1.2000) m |
| platform yaw | 25.00° = 0.4363 rad |
| angular velocity ω | 0.6000 rad/s (about +Y) |
| linear velocity `v_s` | (0.1500, 0.0000, −0.1000) m/s |
| handle world position `W` at t | (1.0200, 1.3200, 1.5100) m |

Step 1 — to support-local space: `W − P = (0.4200, 0.5700, 0.3100)`; rotate by −yaw:
`local = R_y(−25°)·(W − P) = (0.2496, 0.5700, 0.4585) m` [S7.1]. Round-trip check:
`P + R_y(25°)·local = (1.0200, 1.3200, 1.5100)` ✓.

Step 2 — predict one frame ahead (dt = 1/30 s): yaw becomes
`25° + 0.6 × (180/π) × (1/30) = 26.15°`, position becomes
`(0.6050, 0.7500, 1.1967)`. The handle's predicted world position is
`P' + R_y(26.15°)·local = (1.0311, 1.3200, 1.4982) m` [S7.1] — a displacement of
`(0.0111, 0.0000, −0.0118) m` per frame, i.e. the target itself moves; the solver must chase
the *predicted* position, not the stale one, or the hand lags visibly on fast platforms.

Step 3. Suppose the shoulder frame at the predicted time has origin (0.20,1.4315,0) and world orientation Rz(π). The world displacement (0.8311,−0.1115,1.4982) becomes (−0.8311,0.1115,1.4982) in shoulder axes after the inverse rotation. The distance exceeds arm reach. Subtract the rotated palm offset before solving for the wrist. Escalate the remaining deficit rather than stretching a bone.

The same conversion, applied to a *contact anchor* instead of a target, is what keeps a
planted foot correct: [S7.1] carries a heel anchored at platform-local `(0.2500, 0.0200, 0.1000)`
to world `(0.8688, 0.7700, 1.1850)` at t and `(0.8735, 0.7700, 1.1763)` at t+1/30 — a carried
speed of **0.2961 m/s** that the character inherits purely from standing on the platform
([contacts.md](contacts.md) builds on this).

## Complete JavaScript listing

```js
// Listing 19.1-A — kinematic-chain.js
// Forward kinematics + space conversions for the interface skeleton.
// Educational, complete, dependency-free except for Three.js math classes.
import * as THREE from 'three';

const G_EARTH = 9.81;                       // m/s^2, interface section 1

// --- Quaternion helpers -------------------------------------------------------
// Compose: apply b first, then a (Three.js convention: qa.multiply(qb) === a∘b)
function quatMul(a, b) { return a.clone().multiply(b); }

// Twist component of quaternion q about unit axis a (world).
// Returns the rotation about a alone; q_swing = q_err ∘ q_twist^-1.
function twistAbout(qErr, a) {
  const v = new THREE.Vector3(qErr.x, qErr.y, qErr.z);
  const proj = v.dot(a);                       // vector part projected on axis
  let qT = new THREE.Quaternion(a.x * proj, a.y * proj, a.z * proj, qErr.w);
  if (qT.lengthSq() < 1e-10) return new THREE.Quaternion(); // no twist
  qT.normalize();
  // keep the shortest representation
  if (qT.w < 0) qT.set(-qT.x, -qT.y, -qT.z, -qT.w);
  return qT;
}

// --- Forward kinematics -------------------------------------------------------
// spec: CharacterSpec (interface section 5). pose: PoseSample-like object with
// rootWorld {position, quaternion} and jointRotations {id: THREE.Quaternion}.
// Evaluates joints in parent-before-child order (spec.joints is authored so).
export function forwardKinematics(spec, pose) {
  const world = new Map();                     // id -> {p: Vector3, q: Quaternion}
  world.set('root', {
    p: new THREE.Vector3(...pose.rootWorld.position),
    q: new THREE.Quaternion(...pose.rootWorld.quaternion).normalize(),
  });
  const restQ = new Map(), restT = new Map();  // precomputed rest transforms
  for (const j of spec.joints) {
    restQ.set(j.id, new THREE.Quaternion(...j.restQuaternion).normalize());
    restT.set(j.id, new THREE.Vector3(...j.restTranslation)
      .add(new THREE.Vector3(...(pose.jointTranslations?.[j.id] ?? [0,0,0]))));
  }

  for (const j of spec.joints) {
    if (j.id === 'root') continue;
    const parent = world.get(j.parent);
    const raw = pose.jointRotations?.[j.id] ?? [0,0,0,1];
    const qLoc = raw.isQuaternion ? raw.clone().normalize() : new THREE.Quaternion(...raw).normalize();

    // q_world = q_parent ∘ q_rest ∘ q_local
    const qWorld = quatMul(parent.q, quatMul(restQ.get(j.id), qLoc));
    // p_world = p_parent + R_parent · t_local
    const pWorld = parent.p.clone().add(
      restT.get(j.id).clone().applyQuaternion(parent.q)
    );
    world.set(j.id, { p: pWorld, q: qWorld });
  }
  return world;                                // id -> world pose
}

// --- Effector offsets ---------------------------------------------------------
// Only for offsets originally expressed in world bind axes.
export function effectorLocalOffset(bindWorld, jointId, design) {
  return new THREE.Vector3(...design).applyQuaternion(bindWorld.get(jointId).q.clone().invert());
}

// World effector position from bone world pose.
export function effectorWorld(boneP, boneQ, oLocal) {
  return oLocal.clone().applyQuaternion(boneQ).add(boneP);
}

// --- Space conversions --------------------------------------------------------
// world -> support-local  (pLocal = R_s^T (p_w - p_s))
export function worldToSupport(pWorld, supportPos, supportQuat) {
  return pWorld.clone().sub(supportPos).applyQuaternion(
    supportQuat.clone().invert());
}
// support-local -> world
export function supportToWorld(pLocal, supportPos, supportQuat) {
  return pLocal.clone().applyQuaternion(supportQuat).add(supportPos);
}
// Predict a support-attached point one frame ahead (constant velocities).
export function predictOnSupport(pLocal, support, dt) {
  const q = support.quat.clone();
  const yawRate = support.yawRate ?? 0;        // rad/s about +Y
  const yawStep = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0), yawRate * dt);
  q.premultiply(yawStep);
  const p = support.pos.clone().addScaledVector(support.vel ?? new THREE.Vector3(), dt);
  return { pos: p, quat: q };
}

// --- Worked example [S7] ------------------------------------------------------
// Platform P=(0.60,0.75,1.20) yaw=25° ω=0.6 rad/s v=(0.15,0,-0.10); handle at
// W=(1.02,1.32,1.51). Expected: local (0.2496,0.5700,0.4585); predicted world
// at t+1/30 = (1.0311,1.3200,1.4982)  [S7.1]
export function s7Example() {
  const P = new THREE.Vector3(0.60, 0.75, 1.20);
  const yaw = 25 * Math.PI / 180;
  const support = {
    pos: P,
    quat: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
    vel: new THREE.Vector3(0.15, 0, -0.10),
    yawRate: 0.6,
  };
  const W = new THREE.Vector3(1.02, 1.32, 1.51);
  const local = worldToSupport(W, support.pos, support.quat);
  const next = predictOnSupport(local, support, 1 / 30);
  const Wnext = supportToWorld(local, next.pos, next.quat);
  return { local, Wnext };
  // local  ≈ (0.2496, 0.5700, 0.4585)
  // Wnext  ≈ (1.0311, 1.3200, 1.4982)   -> matches [S7.1]
}

export { G_EARTH, quatMul, twistAbout };
```

The listing is self-contained: every helper used by `s7Example` is defined above it, and the
expected outputs are quoted from [S7.1]. In production the same functions wrap
`THREE.Object3D` nodes — see below.

## Three.js integration notes

- If the skeleton lives in `THREE.Object3D` nodes (bones of a `SkinnedMesh` or a plain rig),
  call `scene.updateMatrixWorld(true)` once per frame **after** writing `bone.quaternion`,
  then read `bone.matrixWorld` — never read matrices you have not updated ([ThreejsDocs](sources.md#threejsdocs),
  Object3D). Cache bind transforms when optimizing. The example allocates temporary vectors.

- `THREE.Quaternion.slerp` blends orientations along the shortest arc; for continuous twist
  channels prefer the explicit twist extraction above.
- The official add-on `examples/jsm/animation/CCDIKSolver.js` ([ThreejsDocs](sources.md#threejsdocs) source tree,
  tag `r187`) solves single chains with a fixed joint subset by CCD. It is adequate for a
  one-off look-at bone; it has no balance, contact or multi-task support, which is why this
  guide builds its own stack (§19.2–§19.5).

## Degeneracies, artifacts and remedies

| Situation | What you see | Remedy |
| --- | --- | --- |
| Non-normalized quaternion after many compositions | scale drift in matrices | renormalize every write, or normalize once per frame per joint |
| Antipodal quaternion samples | discontinuous interpolation | choose signs relative to the previous planned sample by dot product, with an authored path at exact half-turns |
| World rotation applied as local | limb rotates about the wrong axis | keep the composition order of §FK; convert with `R_parentᵀ` first |
| Stale `matrixWorld` | effector positions lag one frame | deterministic FK path for solvers; scene graph only for rendering |
| Support transform read at render time | contacts jitter on moving platforms | evaluate supports on the fixed 1/120 s tick ([../interface-human-19-21.md](../interface-human-19-21.md) §9) |

## Pitfalls and corrections

- Mixing spaces is the most common IK bug: always name the space in the variable
  (`pWorld`, `pLocal`, `pSupport`) and convert at the boundary — [S7] shows both directions.
- Carrier-local offsets are ready to use. Only convert world-aligned design offsets at bind time.

- Twist extraction must happen on the *error* quaternion, not the absolute orientation, or
  the twist channel will fight the swing solver.
- For foot contact specifics (which marker is pinned when) continue in
  [contacts.md](contacts.md) and [../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md);
  for solving the limb that reaches the converted target, continue in
  [limb-solvers.md](limb-solvers.md).
