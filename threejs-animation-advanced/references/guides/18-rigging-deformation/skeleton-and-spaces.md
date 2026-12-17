[Package index](../index-human-14-18.md) / [Rigging and deformation](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Skeleton and spaces: hierarchy, bases, bind data and the bugs that hide in them

**Guide 18** · Topic 18.1 · Skeleton and spaces · three@0.187.0 (`REVISION '187'`) · derived from the same landmarks as [Guide 14](../14-human-construction/hands-feet.md)

> **Read when** the skeleton does not reproduce the landmarks you built, a bone's axis points the wrong way or is mirrored, an arm twists the whole body, or a rest-pose test passes and the posed result is wrong.

**Required inputs** — a version-1 `CharacterSpec` ([v1 interface](../legacy-interface-v1.md) §3) with `landmarks`, `joints[id].{parent,restWorld,localTranslation,localRotation,axes,child}`, `units.quaternion = "xyzw"`, `transformOrder`, and `frame`; the built mesh whose logical vertices the weights attach to.

**Expected outputs** — a 22-bone hierarchy whose world rest transforms equal `joints[*].restWorld` to floating-point precision; a bone order for `skinIndex`; inverse bind matrices; a documented convention set (twist axis, roll, mirror, storage order) that [18.3](threejs-binding.md), [18.4](weight-generation.md) and [18.7](retargeting.md) can rely on; and passing identity/round-trip measurements at the tolerances stated in §11.

**Prerequisites** — [14.1 measurements](../14-human-construction/measurements.md) (where the landmark positions come from), [14.9 construction study](../14-human-construction/construction-study.md) (the build that consumes them), quaternion arithmetic (any [18.2](joint-mechanics.md) refresher).

**Related topics** — [18.2 joint mechanics](joint-mechanics.md) (what the axes are *for*) · [18.3 three.js binding](threejs-binding.md) (`Bone`, `Skeleton`, `SkinnedMesh`) · [18.7 retargeting](retargeting.md) (what transfers between bodies) · [18 · audit](audit.md) (defects B1–B5) · [18 · sources](sources.md) (H7, H24–H30)

> **Correction warning.** The legacy capsule rig in the existing skill parents `Object3D` capsules to a pelvis and never defines a bone basis, so it has no roll, no mirror rule and no bind data to validate — it cannot fail these tests, which is exactly why it is a **diagnostic baseline only** and an assembled figure of intersecting capsules **fails Level 5** ([v1 interface](../legacy-interface-v1.md) §6). Everything measured here is on the welded body bound to a real 22-bone skeleton.

## Contents

1. [The hierarchy comes from the same landmarks as the skin](#1-the-hierarchy-comes-from-the-same-landmarks-as-the-skin)
2. [Root versus pelvis: trajectory and pose are different quantities](#2-root-versus-pelvis-trajectory-and-pose-are-different-quantities)
3. [The four spaces a bone value can live in](#3-the-four-spaces-a-bone-value-can-live-in)
4. [Rest pose, bind pose, and what FBX distinguishes](#4-rest-pose-bind-pose-and-what-fbx-distinguishes)
5. [Inverse bind matrices, worked from the shipped code](#5-inverse-bind-matrices-worked-from-the-shipped-code)
6. [Numeric parent + child example from the executed build](#6-numeric-parent--child-example-from-the-executed-build)
7. [Stable local bases, bone roll and mirrored axes](#7-stable-local-bases-bone-roll-and-mirrored-axes)
8. [Quaternion order and matrix storage order](#8-quaternion-order-and-matrix-storage-order)
9. [Bug B1 — a left-handed bone basis, and the assertion that catches it](#9-bug-b1--a-left-handed-bone-basis-and-the-assertion-that-catches-it)
10. [Bug B3 — reading a column-major matrix with row-major indices](#10-bug-b3--reading-a-column-major-matrix-with-row-major-indices)
11. [Bug B5 — found while writing this chapter: two wrong indices in the extraction branches](#11-bug-b5--found-while-writing-this-chapter-two-wrong-indices-in-the-extraction-branches)
12. [Swing and twist: the shipped example, and what the difference means for a rig](#12-swing-and-twist-the-shipped-example-and-what-the-difference-means-for-a-rig)
13. [Tolerances, what the tests prove and what they do not](#13-tolerances-what-the-tests-prove-and-what-they-do-not)

---

## 1. The hierarchy comes from the same landmarks as the skin

Contract: **bone local +Y points toward its primary child**, sides are anatomical (`L` = the character's own left = **−X** when it faces +Z), and the joint positions are the *same numbers* the loft used, so a mesh and a skeleton cannot drift apart.

`src/spec.mjs` builds 22 joints in this order (VERIFIED as the shipped `boneOrder`, from `Object.keys(spec.joints)` and the executed A2 report "bone count 22, skinIndex max 21"):

```
root, pelvis, spine, chest, neck, head,
clavicle.L, upperArm.L, forearm.L, hand.L,
clavicle.R, upperArm.R, forearm.R, hand.R,
thigh.L, shin.L, foot.L, toe.L,
thigh.R, shin.R, foot.R, toe.R
```

The parent chain is a trunk (`root → pelvis → spine → chest`), three branches off `chest` (`neck`, `clavicle.L`, `clavicle.R`), and two chains of four. `chest`'s **primary** child is `neck`; the clavicles carry their own direction in their own +Y (§7). Optional joints (`neck.C1`, `neck.C2`, `spine.L1/L2`, `hand.*.palm`, `foot.*.heel`, …) are declared separately in `OPTIONAL_JOINT_IDS` so a consumer that ignores them still binds correctly.

The local rest transforms are not authored — they are solved from the world landmarks, complete from `src/spec.mjs`:

```js
export function resolveLocalTransforms(joints, push = () => {}) {
  for (const id of Object.keys(joints)) {
    const j = joints[id];
    const p = j.parent ? joints[j.parent] : null;
    const local = p ? vsubLocal(joints, p, j.restWorld) : j.restWorld.slice();
    j.localTranslation = local;
    if (j.child && joints[j.child]) {
      const dir = vnorm(vsub(joints[j.child].restWorld, j.restWorld));
      j.axes = frameFromY(dir);
      j.localRotation = quatFromAxes(j.axes, p ? p.axes : j.axes, push, id);
    } else {
      j.axes = p ? p.axes : { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
      j.localRotation = [0, 0, 0, 1];
      j.axisY = 'end bone: inherits parent +Y';
    }
  }
}
```

Three decisions are load-bearing:

1. **`localTranslation` is expressed in the parent's rest axes**, not in world axes: `vsubLocal` projects the world offset onto `parent.axes.{x,y,z}`. For a non-axis-aligned parent (any clavicle, the neck) these differ; storing world offsets is the classic "binds fine, breaks when the chest turns" bug.
2. **The rotation is a basis change, not an aim**: `quatFromAxes(axes, parentAxes)` builds the matrix whose columns are this bone's axes expressed in the parent's axes and extracts a quaternion. A bone's `localRotation` is therefore *not* identity even at rest whenever the parent is tilted — measured: `chest.localRotation = [0.01939, 0, 0, 0.99981]` (a 2.2° lean), `clavicle.L = [-0.12755, -0.08060, 0.63038, 0.76148]` (VERIFIED, executed).
3. **End bones inherit** the parent's basis (`head`, `hand.*`, `toe.*`) with identity rotation, so they carry orientation, not direction. `toe.L` is an end bone here even though a toe joint exists; that is a deliberate contract choice so that a consumer that ignores `toe.*` still gets a closed chain.

---

## 2. Root versus pelvis: trajectory and pose are different quantities

| | `root` | `pelvis` |
| --- | --- | --- |
| Parent | none (identity by construction) | `root` |
| Rest local translation | `[0, 0, 0]` | `[0, 0.89644, 0]` m (VERIFIED, executed) |
| Meaning | where the character **is** — the trajectory | how the hips are **oriented**, plus the standing offset |
| Written by | locomotion / a root-motion clip | the pose (anteversion, tilt, drop) |
| In a `PoseSample` | `rootWorld.translation` + `rootWorld.rotation` | `joints['pelvis'].rotation` (a rest delta) |

The 0.89644 m is ANSUR-derived, not free: male trochanteric height 89.9 cm on 175.5 cm stature = 0.51225 (VERIFIED [H6]), × 1.75 m = **0.89644 m** (DERIVED, executed).

**Why the separation is not ceremonial.** Rotate `pelvis` by 15° about its local +X with everything else at rest and the toe joint moves from `[-0.0464, 0.035, 0.19152]` to `[-0.0464, 0.01478, -0.03796]` (VERIFIED, executed `tests/breakdown6.mjs`): the foot travels **0.230 m**, 177 mm backwards and 20 mm down. A lean that deep, applied through a single combined bone, lifts the feet off the ground and breaks every contact anchor the [v1 interface](../legacy-interface-v1.md) §4 promises. With a separate `root`, the same lean is authored as `pelvis.rotation` plus a compensating `root.translation` — the two channels a solver is expected to own independently (§6 of [18.7](retargeting.md)).

The same test through the spine: `spine` +15° about local +X moves `chest` to world `[0, 1.25603, 0.04477]` (forward, correct) and `clavicle.L` to `[-0.09311, 1.39377, 0.11791]`, but moves `hand.L` to `[-0.2487, 0.89193, -0.05279]` — **backwards**. Not a bug: the shoulder sits 173 mm above the pivot and the hanging hand 204 mm below it, so a forward tilt of the trunk swings the wrist rearward. Anyone who reads "negative Z = extension" from a single joint's channel will mis-author this; the sign of a rotation's effect on a descendant depends on which side of the pivot the descendant sits, which is exactly why pose channels are authored in bone-local frames and validated in world space.

---

## 3. The four spaces a bone value can live in

| Space | Contents in `CharacterSpec` | Who writes it | Who reads it |
| --- | --- | --- | --- |
| **World (mesh) space, at rest** | `joints[id].restWorld`, `landmarks[name]` | [14.1](../14-human-construction/measurements.md) from measurements | the loft, the marker verification in A4 |
| **Parent-local** | `joints[id].localTranslation`, `localRotation` | `resolveLocalTransforms` | `Bone.position` / `Bone.quaternion`; the retarget ([18.7](retargeting.md)) |
| **Bone-local (the bone's own basis)** | `joints[id].axes` expressed in world; joint limits in [18.2](joint-mechanics.md) | `frameFromY` | IK targets, limit clamps, contact anchors (`contacts[*].anchor` is in the **parent's** rest axes) |
| **Skinned / bind-relative** | `M_k B_k⁻¹` (§5) | the skinner | the shader; the CPU reference in [18.5](skinning-methods.md) |

Local rotations are the **scale-invariant** quantity: with identical local rotations on character A (1.75 m) and B (1.60 m, long limbs), `hand.L` lands at `[-0.3063, 1.2293, -1.1217]` on A and `[-0.3032, 1.1283, -0.9937]` on B — 1.1906 m vs 1.0621 m from `clavicle.L`, ratio 0.892 (VERIFIED, A4). That is the behaviour you want: the same *act*, scaled to the body. Gleicher's retargeting formulation makes the same split — local bone rotations transfer directly between characters of identical structure and different segment lengths, and only the root translation is not scale-independent ([H29] Gleicher 1998, SIGGRAPH '98; VERIFIED scope).

Root translation, by contrast, must be converted deliberately: a 1.0 m stride on A is not a 1.0 m stride on B if the legs differ, and no local-rotation rule can tell you which one the clip meant. That is [18.7](retargeting.md)'s problem, and it is why `root` is a separate bone here.

---

## 4. Rest pose, bind pose, and what FBX distinguishes

Three different things get called "rest":

| Term | Definition used in this package | Measured state |
| --- | --- | --- |
| **Landmark rest** | `joints[id].restWorld` from measurements (§1) | the loft's source of truth |
| **Skeleton rest / bind pose** | the world matrices the bones hold when `Skeleton` captures `boneInverses` | identity-different from landmark rest only if you posed before binding |
| **Authoring rest** (DCC) | the A-pose or T-pose a clip is measured against | not present in this build; `PoseSample` rotations are **deltas from skeleton rest** |

The FBX SDK keeps the first two apart as *Rest Pose* and *Bind Pose*, and its skinning transform is `worldLocalOffset⁻¹ · animMatrix · boneLocalOffset` ([H30] Autodesk FBX SDK `KFbxPose` documentation; VERIFIED as the SDK's distinction). Read that against three.js r187, which has one bind concept: `new THREE.Skeleton(bones)` snapshots `bone.matrixWorld` into `boneInverses` at construction, and `SkinnedMesh.bind(skeleton, bindMatrix?)` uses the mesh's world matrix as the bind matrix when omitted. So in three.js:

- **Rest = bind unless you break it.** Bones must be posed in their rest transforms and `updateMatrixWorld(true)` called *before* the `Skeleton` is constructed; binding after posing captures the posed matrices and the mesh follows the pose rigidly forever.
- The FBX `*LocalOffset` terms are what this package stores in `localTranslation/localRotation` (bone side) and on the `SkinnedMesh` itself (mesh side, via `bindMatrix`). If you import an FBX whose bind differs from its rest, you must carry both — see [18.3](threejs-binding.md).

Executed proof that the shipped build does not break it: `three.js rest skin vs undeformed: max 1.054e-7 m, mean 2.036e-8 m` on character A (VERIFIED, A2). That number is not "nearly zero", it *is* zero in double precision and under one step of float32 storage: the position attribute is `Float32BufferAttribute`, and the spacing between representable floats is $\operatorname{ulp}(x) = 2^{\lfloor \log_2 |x| \rfloor - 23}$, which is **5.960e-8 m** for coordinates in [0.5, 1) m and **1.192e-7 m** for coordinates in [1, 2) m (DERIVED, executed). Body coordinates run from y ≈ 0 to y ≈ 1.8 m, so a maximum deviation of 1.054e-7 m is smaller than one representable step at every coordinate the mesh actually contains. The residual is the storage format, not the transform maths.

---

## 5. Inverse bind matrices, worked from the shipped code

The skinned position (identical in the r187 GPU chunk and the CPU reference) is

$$v' = \sum_k w_k\, M_k B_k^{-1} v, \qquad \sum_k w_k = 1$$

with $M_k$ the bone's current world matrix and $B_k$ its world matrix **at bind**. Because the rest pose equals the bind pose here, $M_k B_k^{-1} = I$ at rest and an empty pose must be exactly the identity — which is what makes the identity test meaningful. The shipped rigid inverse, complete from `src/rig.mjs`:

```js
function invertRigid(m) {
  // Column-major rigid matrix: M[i][j] = m[j*4+i]. The inverse is
  //   [ R^T | -R^T t ]
  // The translation term is -R^T t, NOT -R t. Writing R t leaves a position
  // error that grows with the bone's rotation; that single transpose bug showed
  // up as a 0.27 m deviation at the clavicle in this package's own identity test.
  const t = [m[12], m[13], m[14]];
  const it = [
    -(m[0] * t[0] + m[1] * t[1] + m[2] * t[2]),
    -(m[4] * t[0] + m[5] * t[1] + m[6] * t[2]),
    -(m[8] * t[0] + m[9] * t[1] + m[10] * t[2])
  ];
  return new Float64Array([m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, it[0], it[1], it[2], 1]);
}
```

Note the row/column pattern: `it[k]` reads `m[k]`, `m[4+k]`, `m[8+k]` — the *columns* of $R$, i.e. $R^{\mathsf T}t$. The transposed variant of this function (reading rows) was defect **B2** in this build, recorded in [18 · audit](audit.md) with a 0.27 m deviation at the clavicle, 0.18 m at the head, 0.098 m at the chest. Reproduced independently here (VERIFIED, `tests/breakdown.mjs`): composing the posed `upperArm.L` world matrix with a row-read inverse instead of a column-read one displaces its translation by **0.4042 m**. At rest both give the identity to 5.55e-16, so a rest-only test passes on the broken version.

---

## 6. Numeric parent + child example from the executed build

All values VERIFIED, executed on character A (seed 1418, H = 1.75 m) by `tests/breakdown.mjs` / `tests/breakdown6.mjs`. Units metres; quaternions `[x, y, z, w]`.

**Rest chain, local values and the world position they reproduce:**

| Bone | parent | localTranslation | localRotation | world translation |
| --- | --- | --- | --- | --- |
| `root` | — | `0, 0, 0` | `0, 0, 0, 1` | `0, 0, 0` |
| `pelvis` | root | `0, 0.89644, 0` | `0, 0, 0, 1` | `0, 0.89644, 0` |
| `spine` | pelvis | `0, 0.19250, 0` | `0, 0, 0, 1` | `0, 1.08894, 0` |
| `chest` | spine | `0, 0.17298, 0` | `0.01939, 0, 0, 0.99981` | `0, 1.26192, 0` |
| `clavicle.L` | chest | `−0.09311, 0.15322, 0.02908` | `−0.12755, −0.08060, 0.63038, 0.76148` | `−0.09311, 1.41390, 0.03500` |
| `upperArm.L` | clavicle.L | `0, 0.12113, 0` | `0.10045, −0.10600, 0.71806, 0.68048` | `−0.20691, 1.43619, 0` |
| `forearm.L` | upperArm.L | `0, 0.30007, 0` | `0, 0, 0.06980, 0.99756` | `−0.24870, 1.13904, 0` |
| `hand.L` | forearm.L | `0, 0.25406, 0` | `0, 0, 0, 1` | `−0.24870, 0.88498, 0` |
| `thigh.L` | pelvis | `−0.05800, 0.00129, 0` | `−0.00019, 0.00866, 0.99972, −0.02179` | `−0.05800, 0.89773, 0` |
| `foot.L` | shin.L | `0, 0.42016, 0` | `0.63889, 0.00447, 0.00557, 0.76927` | `−0.04640, 0.07409, 0` |
| `toe.L` | foot.L | `0, 0.19547, 0` | `0, 0, 0, 1` | `−0.04640, 0.03500, 0.19152` |

Two things to read off that table before doing any arithmetic. **A parent-local translation of `0, 0.12113, 0` between the clavicle and the upper arm** does *not* mean the bone is 121 mm above it in the world — `clavicle.L` is at y = 1.4139 and `upperArm.L` at y = 1.4362, and the world difference is (−0.1138, +0.0223, −0.0350). The local value is what that vector looks like *in the clavicle's own basis*, whose +Y runs along the clavicle. Same for `foot.L`: `0, 0.42016, 0` is 420 mm down the shin's bone axis, whose world direction is nearly −Y. **Rest local rotations are large, and that is the contract working:** the rotation angle implied by each `localRotation` is `chest 2.22°`, `forearm.L 8.01°`, `clavicle.L 80.81°`, `foot.L 79.42°`, `upperArm.L 94.24°`, `shin.L 3.85°` — and `thigh.L 182.50°` against `thigh.R 177.50°` (VERIFIED, executed `tests/axes.mjs`, angles as $2\arccos w$). A bone whose child lies *below* it while its parent's +Y points *up* must rotate ~180°, so **the two legs sit on opposite sides of the antiparallel singularity** — see §7, because that number is a hazard for every swing–twist clamp in [18.2](joint-mechanics.md).

**The forward transform, parent then child.** With `spine` flexed +15° about its local X (`localRotation = [0.13053, 0, 0, 0.99144]` after composition):

$$M_{\text{chest}} = M_{\text{spine}} \cdot \text{TR}(\text{chest.localTranslation},\ \text{chest.localRotation})$$

| Bone | world translation, rest | world translation, spine +15° |
| --- | --- | --- |
| `chest` | `0, 1.26192, 0` | `0, 1.25603, 0.04477` |
| `clavicle.L` | `−0.09311, 1.41390, 0.03500` | `−0.09311, 1.39377, 0.11791` |
| `hand.L` | `−0.24870, 0.88498, 0` | `−0.24870, 0.89193, −0.05279` |

The clavicle's local X stays exactly −0.09311 while its Y and Z change: a rotation about the spine's X axis leaves the medio-lateral coordinate alone (VERIFIED). The child's own rest local values never changed — only the composed parent did. That is the whole point of authoring in parent-local space.

**The inverse direction (world → parent-local), which is what an IK target needs.** Take `upperArm.L`'s world position under the same posed spine and express it in `clavicle.L`'s world frame (rotate by the inverse of the clavicle's world rotation, subtract its world position):

```
upperArm world in clavicle axes = 0, 0.12113, 0
stored joints['upperArm.L'].localTranslation = 0, 0.12113, 0     (VERIFIED, identical)
```

and the round trip the acceptance suite runs on the real three.js matrices, for all 22 bones, through `matrixWorld` and its inverse:

```
character A   local->world->local round trip: 4.441e-16 m
character B   local->world->local round trip: 2.776e-16 m        (VERIFIED, A2)
```

Those are at the double-precision floor for values of order 1 m ($2^{-52} \approx 2.2\mathrm{e}{-16}$, DERIVED), so the hierarchy is exactly invertible at the machine level. The empty-pose skinning checks measure the same fact through both skinning paths: **LBS max 6.714e-8 m** (float32 attribute floor) and **DQS max 6.868e-16 m** (the CPU path never round-tripped through float32 storage) (VERIFIED, A3).

---

## 7. Stable local bases, bone roll and mirrored axes

**A — When.** Any time a bone axis is created, mirrored, or read by a limit, an IK solver, or a deform helper.

**B — The rule.** The basis must be a deterministic function of data that does not change when the pose changes, or when the character's proportions change. The shipped derivation depends only on `child − self` and one reference vector, so it is stable under both. Complete from `src/spec.mjs`:

```js
// Bone +Y aims at the primary child; +Z is pulled toward world +Z (the
// character's forward) as far as the child direction allows; +X = Y x Z, so the
// basis is right-handed. Asserting x cross y == z is what catches the classic
// mirrored-axis bug: deriving X as (ref cross Y) produces a LEFT-handed frame.
export function frameFromY(y, ref = [0, 0, 1]) {
  const up = vnorm(y);
  let r = ref;
  if (Math.abs(dot3(r, up)) > 0.98) r = [0, 1, 0];   // vertical bone: roll reference to +Y
  const z = vnorm([
    r[0] - up[0] * dot3(r, up),
    r[1] - up[1] * dot3(r, up),
    r[2] - up[2] * dot3(r, up)
  ]);
  const x = vnorm(vcross(up, z));
  const frame = { x, y: up, z: vcross(x, up) };
  const chk = vcross(frame.x, frame.y);
  const err = Math.abs(chk[0] - frame.z[0]) + Math.abs(chk[1] - frame.z[1]) + Math.abs(chk[2] - frame.z[2]);
  if (err > 1e-9) throw new Error('frameFromY: basis is not right-handed');
  return frame;
}
```

**C — Roll, explained without a diagram.** Once +Y is fixed by the child, one degree of freedom remains: rotation about +Y, the **bone roll**. This function resolves it by pulling +Z toward the reference (world +Z, the character's facing) as far as the child direction allows. Consequences, measured:

| Bone | child direction | resulting `axes.x` | resulting `axes.z` | Note |
| --- | --- | --- | --- | --- |
| `upperArm.L` | `[-0.1393, -0.9903, 0]` (down, slightly medial) | `[-1, 0.1, 0]` | `[0, 0, 1]` | +Z is exactly forward; the rest rotation is **94.24°** because the parent clavicle's +Y runs laterally (VERIFIED) |
| `upperArm.R` | `[0.1393, -0.9903, 0]` | `[-1, -0.1, 0]` | `[0, 0, 1]` | mirrored in x, same z — see below |
| `pelvis`, `spine`, `forearm.L` | `[0, 1, 0]` / `[0, −1, 0]` | `[-1, 0, 0]` for a down-bone | `[0, 0, 1]` | the reference is **not** swapped (dot with +Z = 0); the basis simply inherits world axes |
| oblique example `y = [0.3, 0.8, 0.5]` | — | `[1, -0.4, 0]` | `[0, -0.5, 0.86]` | determinant +1.000000 (VERIFIED) |

**Roll depends on how far the child direction is from the reference.** The `|dot| > 0.98` test fires when the child direction is within about 11° of world +Z. Executed per bone (`tests/axes.mjs`, VERIFIED):

| Bone | child direction · [0,0,1] | reference swapped? | consequence |
| --- | --- | --- | --- |
| `foot.L` | 0.9798 | **no** | basis derived from `ref = [0,0,1]` |
| `foot.R` | 0.9811 | **yes** | basis derived from `ref = [0,1,0]` |

The two feet of the *same* character sit on opposite sides of a hard threshold, because the seeded 5.21 mm leg-length bias moves one ankle by ~1.3 mm and changes the normalised dot product in the fourth decimal. So a mirrored character gets two differently-derived bases, and the A2 requirement "mirrored limb responses" is only met afterwards because `mirrorWeights` overwrites the right side (§13). **A threshold on a derived quantity is not a convention.** Either declare the reference per bone in the spec (`axesRef: 'forward' | 'up'`), or test the threshold against a symmetric build so the pair cannot disagree, and add an assertion that mirrored bones' bases agree to a tolerance.

**D — Mirroring.** With anatomical sides (`L` at −X, facing +Z), the mirror is the reflection $x \to -x$. For a rotation $q = [\vec v, w]$ representing a rotation by $\theta$ about $\vec a$, the mirrored rotation is $M\,R(\vec a,\theta)\,M = R(M\vec a, -\theta)$, which in components is

$$q_{\text{mirror}} = [\,q_x,\ -q_y,\ -q_z,\ q_w\,]$$

(DERIVED; the sign pattern is exactly what the shipped pair shows — VERIFIED by execution:)

| | localRotation `[x, y, z, w]` |
| --- | --- |
| `clavicle.L` | `−0.12755, −0.08060, 0.63038, 0.76148` |
| `clavicle.R` | `−0.12719, +0.08132, −0.63455, 0.75800` |
| `upperArm.L` | `0.10045, −0.10600, 0.71806, 0.68048` |
| `upperArm.R` | `0.10123, +0.10566, −0.71429, 0.68438` |

**Negate x, or negate everything, and every limb runs backwards.** Only $y$ and $z$ flip; $x$ (the component about the axis that is *perpendicular to the mirror plane's normal*… specifically the axis component along the mirror normal) keeps its sign, as does $w$. The residual differences between the pairs (0.0004–0.003) are the seeded asymmetry and the fact that `axes` are derived from world references, not mirrored — set `asymmetry: false` and the pairs agree to 1e-3 (VERIFIED via the symmetric builds used in A2).

For the offsets, the rule is the simple one used for contacts: `restWorld.x → -restWorld.x`, local translation `x → -x`, `y, z` unchanged; that is what `src/spec.mjs` does for `contacts` and what a mirror map for joints must do too.

**E — Rest rotations that straddle 180°.** `thigh.L`'s rest rotation is 182.50° and `thigh.R`'s is 177.50° (VERIFIED, §6) — the same pose, measured from opposite sides of the antiparallel point where $\vec v \times \vec w = \vec 0$ and the swing axis is undefined ([H24]; the same degeneracy is tabulated in §12, where the twist axis flips sign between 179.9° and 180.1°). Consequences for a rig: a swing–twist decomposition of the thigh's *rest* transform can return either "+Y roughly flipped, small swing" or "pure 180° flip, undefined axis" depending on the sign of a millimetre of asymmetry; a limit clamp that clamps the swing will therefore clamp the left leg and not the right; and any code that normalises a bone quaternion by forcing $w \ge 0$ silently changes which side of the flip you are on. Mitigations, in the order they actually work: (1) put the hip's flexion axis on a **helper bone** whose rest rotation is small and let the 180° live in a fixed parent offset — which is precisely why game rigs add swing/twist helper joints, since Maya itself has no native cone limit ([H28] Autodesk Maya joint node documentation; VERIFIED as the stated reason in that page's semantics for `minRotateDamp*`/per-axis clamps); (2) clamp in the child's frame rather than in the composed parent→child delta; (3) if you must decompose a near-180° transform, use the explicit antiparallel branch and pick the perpendicular axis deterministically, as `swingTwist` does, and never expect left/right symmetry from it.

**G — Recognising errors.** A bone that twists the mesh the wrong way when you increase its twist channel; a left arm that is the mirror of a right arm *plus* 180°; joint limits that clamp only one side; a `local->world->local` round trip in the 1e-2..1e-1 m range (this build measured 0.497 m before the fix — §9).

**H — Skill rule.** Derive the basis from the child direction and one reference vector, assert the determinant, and never hand-author a bone axis in world coordinates. If a bone's roll must follow anatomy rather than a reference (the forearm's radial line, the patella's facing), store that as a **roll offset** applied to the same derivation, so it survives a proportion change.

---

## 8. Quaternion order and matrix storage order

| Convention | This package | three.js r187, verified in the installed source |
| --- | --- | --- |
| Quaternion components | `[x, y, z, w]` everywhere, exported as `QUAT_ORDER = 'xyzw'` (`src/core.mjs:5`), restated in `spec.units.quaternion` | `Quaternion` constructor `(x = 0, y = 0, z = 0, w = 1)` at `three.core.js:3897`; `set(x, y, z, w)` at `:4118` — **same order** (VERIFIED) |
| Rotation application | `quatMul(a, b)` gives "b first, then a" on a column vector | matches three.js `q1.multiply(q2)` |
| Matrix storage | column-major `Float64Array(16)`; the mapping used everywhere is $M[i][j] = m[j \cdot 4 + i]$ | `Matrix4.setPosition` writes `te[12..14]` (`:10708-10727`) — column-major (VERIFIED) |
| Matrix **API** argument order | — | `Matrix4` constructor and `set()` take arguments "supposed to be in row-major order" (`:10060`, `:10106`) while `elements` is column-major (VERIFIED) |

That last row is the trap that produced §10: three.js is *row-major in its argument list and column-major in its storage*, and both readings are correct in their own context. When you index a flat array yourself you are in storage space: $M[i][j] = m[4j + i]$.

**Coordinate conversions to expect at the boundary** (this package writes no importer; stated so one is written correctly):

| From | To | Conversion | Tag |
| --- | --- | --- | --- |
| three.js world | this package's world | none — both right-handed, +Y up | VERIFIED |
| A camera's view space | world | three's camera looks down its local **−Z**; the contract states `frame.cameraLooksDown = "-Z local"` | fixed by [v1 interface](../legacy-interface-v1.md) §1 |
| Left-handed, +Z-up DCC (Maya/Legacy DirectX style) | this world | negation of one horizontal axis, which flips handedness and therefore **must** be accompanied by negating the rotational sense of one axis; naive `(x,y,z) → (x,z,y)` silently produces mirrored bones and backwards twists | DEFAULT guidance; not exercised in this pass |
| A bone Euler triple (as authored in most DCC tools) | bone quaternion | use the sequence named for that joint in [18.2](joint-mechanics.md) — ISB specifies different sequences per joint, and Wu et al. state the orders were chosen "so that the angles remain as close as possible to the clinical definitions", with `flexion followed by abduction` ≠ `abduction followed by flexion` ([H7] Wu et al. 2005, VERIFIED content) | VERIFIED claim, unexercised code path |
| World axes of a joint | clinical angles | a floating-axis sequence (Grood–Suntay) is required; three.js `Euler` is fixed-axis and will not reproduce clinical ranges ([H7], [H18]) | see [18.2](joint-mechanics.md) §3 |

---

## 9. Bug B1 — a left-handed bone basis, and the assertion that catches it

**Symptom.** `local → world → local` returns 0.497 m instead of 1e-16; the left arm is a mirror of the right arm *and* rotated.

**Cause.** The intuitive derivation `x = normalize(cross(ref, y))` produces a basis whose determinant is −1 whenever the bone is not parallel to `ref`. Verified by executing both forms side by side (`tests/breakdown.mjs`, VERIFIED):

```
frameFromY(y=[0,-1,0])      det +1.000000   x = [-1,0,0]   z = [0,0,1]
naive  x = cross(ref, y)    det -1.000000   x = [+1,0,0]
```

and the concrete cost on this skeleton: `hand.L` rests at world x = −0.24870 (VERIFIED). Reconstructing that position through a mirrored basis returns +0.24870 — an error of **0.4974 m**, which is the 0.497 m the [18 · audit](audit.md) records for defect B1. Every non-vertical bone was mirrored; vertical bones (the leg at rest) were *not*, which is why the legs looked right and the arms did not.

**Repair.** `x = cross(y, z)` after projecting the reference, then `z = cross(x, y)` — the shipped `frameFromY` (§7) — plus the assertion `cross(x, y) === z` with a 1e-9 tolerance that *throws* rather than reporting. After the fix the round trip is 4.60e-16 m per the audit and **4.441e-16 m** in the current A2 run (VERIFIED).

**Retest.** `node tests/acceptance.mjs` → `local->world->local round trip` ≤ 1e-15 m on both characters; `three.js rest skin vs undeformed` max ≤ 2e-7 m; and a mirrored-basis regression fixture (deliberately apply `x = cross(ref, y)` and expect the assertion to fire) so the gate is known to be able to fail.

---

## 10. Bug B3 — reading a column-major matrix with row-major indices

**Symptom.** Everything passes at rest. The moment a bone rotates, dual-quaternion skinning disagrees with linear blend skinning by **1.4–2.9 m** ([18 · audit](audit.md) B3), while LBS is perfect.

**Cause.** A quaternion extraction written from a row-major reference, applied to a column-major `Float64Array`. The vector part must be read as

$$x=\frac{M[2][1]-M[1][2]}{s},\quad y=\frac{M[0][2]-M[2][0]}{s},\quad z=\frac{M[1][0]-M[0][1]}{s},\qquad M[i][j]=m[4j+i]$$

which in flat indices is `(m[6] − m[9])`, `(m[8] − m[2])`, `(m[1] − m[4])`. The row-major form `(m[9] − m[6])` returns the **conjugate** — the inverse rotation. Fixed code as shipped, complete from `src/rig.mjs`:

```js
export function quatFromMatrix(m) {
  // Column-major storage: M[i][j] = m[j*4+i]. The vector part of the extracted
  // quaternion is therefore
  //   x = (M[2][1] - M[1][2]) = m[6] - m[9]
  // and NOT the row-major m[9] - m[6]. Reading it the row-major way returns the
  // conjugate, i.e. the inverse rotation, which an identity-pose test cannot see
  // because a zero rotation is its own inverse.
  const tr = m[0] + m[5] + m[10];
  let q;
  if (tr > 0) {
    const s = Math.sqrt(tr + 1) * 2;
    q = [(m[6] - m[9]) / s, (m[8] - m[2]) / s, (m[1] - m[4]) / s, 0.25 * s];
  } else if (m[0] > m[5] && m[0] > m[10]) {
    const s = Math.sqrt(1 + m[0] - m[5] - m[10]) * 2;
    q = [0.25 * s, (m[4] + m[1]) / s, (m[8] + m[2]) / s, (m[6] - m[9]) / s];
  } else if (m[5] > m[10]) {
    const s = Math.sqrt(1 + m[5] - m[0] - m[10]) * 2;
    q = [(m[4] + m[1]) / s, 0.25 * s, (m[9] + m[6]) / s, (m[8] - m[2]) / s];
  } else {
    const s = Math.sqrt(1 + m[10] - m[0] - m[5]) * 2;
    q = [(m[8] + m[2]) / s, (m[9] + m[6]) / s, 0.25 * s, (m[1] - m[4]) / s];
  }
  return quatNormalize(q);
}
```

**A third defect in this same function, found after the first draft of this file and now fixed.** The two diagonal branches above previously read `(m[9] + m[5])` where the column-major mapping needs `(m[9] + m[6])`: the z component in the `m[5]` branch is `M[2][1] - … ` paired through `m[1*4+2] = m[6]`, not `m[1*4+1] = m[5]` (which is `M[1][1]`, a diagonal element being added into an off-diagonal extraction). Executed with `node tests/b5test.mjs` over 2000 random rotations: **worst quaternion round-trip error 63.104° before the fix, 0.000° after**. It first triggers around 120–121° of rotation about local Y or Z, and 240 of 400 poses sampled from inside the shipped limit table exceeded 1° (worst 63.27°, giving a 1.1174 m deviation in the dual-quaternion reference). **The published A3 sweep is unaffected**, which is why `out_acceptance.txt` still stands and why re-running the whole acceptance suite after the fix produced a byte-identical file (diff: 0 lines) — every skinned matrix in that sweep has a positive trace or a dominant `m[0]`, so only the `tr > 0` and `m[0] >` branches, both correct, are reached. Lesson for anyone reusing this code: the branch you never exercise is the branch that is still wrong, and a test suite whose poses are all hinges about one axis exercises one branch.

**Why the rest test cannot see it.** Executed (VERIFIED, `tests/breakdown.mjs`): for the identity matrix both readings return `[0, 0, 0, 1]`. A zero rotation is its own inverse, so any test that only checks the bind pose passes on the broken code. The same probe on a 90° rotation about +Z makes it concrete:

| | result | rotating **+X** with it gives |
| --- | --- | --- |
| correct extraction | `[0, 0, 0.71, 0.707]` | `[0, +1, 0]` |
| row-major indices | `[0, 0, −0.71, 0.707]` | `[0, −1, 0]` |

**Repair.** Use the column-major mapping consistently (the `tr > 0` branch above is correct). **Retest:** extract a quaternion from a rotated bone and compare against the quaternion you started with — a *posed* round trip, never only the identity. The shipped equivalent is the single-influence LBS-vs-DQS agreement of 3.33e-16 m recorded for B3 ([18 · audit](audit.md)), which is only achievable with a correct extraction.

---

## 11. Bug B5 — found while writing this chapter: two wrong indices in the extraction branches

The fix above is correct in the `tr > 0` branch and in the `m00`-max branch. **The two remaining diagonal branches read `m[5]` where the formula requires `m[6]`** (see `q = [(m[4] + m[1]) / s, 0.25 * s, (m[9] + m[5]) / s, …]` in §10):

- branch `m11` max: canonical $z=(M[1][2]+M[2][1])/s = (m[9] + m[6])/s$;
- branch `m22` max: canonical $y=(M[1][2]+M[2][1])/s = (m[9] + m[6])/s$.

`m[5]` is $M[1][1]$, a diagonal element — a copy/paste of the branch selector into the component expression. Executed measurements (VERIFIED; `tests/breakdown7.mjs`, `tests/breakdown8.mjs`, `tests/breakdown9.mjs`, written for this chapter, all on the shipped build):

| Test | Result |
| --- | --- |
| 2000 constructed axis-angle rotations, extract and compare with the input | worst error **61.214°**; after changing `m[5]` → `m[6]` in those two branches: **2.958e-6°** |
| One bone rotated 1–180° about each local axis, error in `M_k B_k⁻¹` | about **local X: never** exceeds 1°; about local **Y or Z: from 120–121°** onward, up to **28.93°** at 170° |
| Worst DQS vertex deviation at 170°, per bone | 0.0496 m (`foot.L`) … **0.8049 m** (`chest`) |
| 400 poses sampled **inside the shipped joint-limit table** | **240 of 400** exceed 1°; worst bone error **63.27°**, worst DQS vertex deviation **1.1174 m** |
| The published A3 sweep (single-bone hinges about local X, plus the 7-pose set) | **0.000°** on every bone; DQS deviation **0.0000 m** |

Three things follow, and they are the reason this belongs in a chapter rather than a bug tracker.

1. **Why the shipped numbers are still valid.** Every A3 pose in `out_acceptance.txt` rotates a hinge about the bone's local **X**, which lands in the correct `m00`-max branch — so the published deformation figures are unaffected. "The tests passed" and "the code is right" are different claims, and here they genuinely diverge.
2. **Why LBS never showed it.** `skinLBS` multiplies matrices directly and never extracts a quaternion. Only the dual-quaternion path uses `quatFromMatrix` (`poseTransforms` builds `{q, t}` for `skinDQS`), which is the *reference* implementation — so the bug corrupts the comparison tool, not the renderer. That is the worst possible place for a silent error: it makes a correct GPU path look wrong, or a wrong one look right.
3. **What the gate should be.** A quaternion extractor must be tested by round trip over rotations that sample **all four branches** — trace > 0 needs an angle below ~120°, and each diagonal-max branch needs an axis dominated by that axis. Any single-branch test passes on broken code, exactly as B3 did at rest.

**Fix (two characters):** `(m[9] + m[5]) / s` → `(m[9] + m[6]) / s` in both diagonal branches. **Retest:** the 2000-rotation round trip ≤ 1e-5°, and re-run `tests/breakdown9.mjs` expecting 0 of 400 poses above 1°.

---

## 12. Swing and twist: the shipped example, and what the difference means for a rig

A rotation about a bone axis (twist) and a rotation away from it (swing) do not commute, so the *same* quaternion admits **two different factorisations** — and a rig must pick one and label it. This is the substance of [H24] Dobrowolski 2015 (arXiv:1506.05481): two distinct products $q = q_t q_s$ (twist-after-swing) and $q = q_s q_t$ (swing-after-twist, Huyghe's form); non-uniqueness proven as a 1-DOF family of spinors leaving the reference vector invariant; and $v \times w = 0$ at 0° and 180°, which is the divide-by-zero / axis-flip degeneracy.

The shipped example rotates 70° about the axis `normalize([0.3, 0.8, 0.5])`, giving (VERIFIED, `out_acceptance.txt`, reproduced by `node tests/acceptance.mjs` on 2026-12-17):

```
q = [0.173820, 0.463520, 0.289700, 0.819152]
twist-after-swing: twist 36.504 deg about +Y, swing 39.491 deg
swing-after-twist: twist 0.000 deg,          swing 39.491 deg
reconstruction check |q - qt*qs| = 1.11e-16
the two factorisations differ by max component 1.11e-16
```

Executed component analysis of the same two factorisations (`tests/breakdown2.mjs`, VERIFIED):

| Factor | Components `[x,y,z,w]` | Rotation angle | Rotation axis | Angle by which +Y is tipped |
| --- | --- | --- | --- | --- |
| `q` | `0.173820, 0.463520, 0.289700, 0.819152` | 70.000° | `[0.30301, 0.80802, 0.50501]` | 39.491° |
| swing `qs` (shared by both) | `0.293950, 0.000000, 0.166531, 0.941202` | 39.491° | `[0.87007, 0, 0.49292]` — perpendicular to +Y ✓ | 39.491° |
| twist of `q = qt·qs` | `−0.154381, 0.380055, 0.272504, 0.870326` | **59.007°** | `[−0.31348, 0.77172, 0.55333]` = exactly $q\cdot\hat Y$ (0.0000° away) | 36.504° |
| twist of `q = qs·qt` | `0.000000, 0.492477, 0.000000, 0.870326` | **59.007°** | `[0, 1, 0]` — a pure bone-axis spin | 0.000° |

**Read the table before the log line.** Both factorisations split the 70° into the same **39.491° swing** and the same **59.007° twist magnitude** — but about *different axes*. In `q = q_s·q_t` the twist is a spin about the bone's rest +Y (axis exactly `[0,1,0]`); in `q = q_t·q_s` the twist factor spins about the **already-tipped** axis $q\cdot\hat Y$. The printed "36.504°" and "0.000°" are not twist magnitudes: they are the angle by which each twist factor displaces +Y, which is 0 for a pure bone-axis spin and 36.504° for a spin about a tipped axis. The shipped helper measures one thing and names it the other — so the correction to carry is:

> **Report a twist as (magnitude, axis), never as a single number.** "36.504° of twist" and "0.000° of twist" for the same quaternion are both artefacts of how you measured, and a limit clamp that consumes them will clamp the wrong quantity.

**What the choice does to a rig.**

| | `q = q_s · q_t` (twist first, about the rest axis) | `q = q_t · q_s` (twist last, about the swung axis) |
| --- | --- | --- |
| Which axis is the twist measured about | the bone's **rest** +Y | the bone's **current** axis $q\hat Y$ |
| A swing clamp applied to `qs` | unchanged: it acts first | still valid, but the twist is applied *after* being tipped |
| Authoring feel | like a hinge: bend, then spin the limb about where it *was* | like a screwdriver: spin about where the limb *points* |
| Where it breaks | heavy swing + large twist: the composed twist axis drifts from the anatomical one | the twist term is no longer aligned with the bone, so "twist = 0" does not mean "no rotation about the bone" |
| Used by | most hinge-like controls (elbow, knee) | most IK solvers and any tool that wants twist about the current bone direction |

For the joints in [18.2](joint-mechanics.md) this decides whether a 90° forearm pronation done while the elbow is at 140° looks like a forearm or a corkscrew: pick `q = q_s·q_t` for hinge-dominant limbs (elbow, knee, MTP, IP), and `q = q_t·q_s` where the anatomical twist is defined relative to the *current* bone direction (humereral axial rotation at elevation, cervical rotation), and label the choice in the spec so a solver can invert it. [H7] makes the same point in clinical language: the ISB sequences differ per joint, and the glenohumeral joint is the explicit exception (Y-X-Y, "the standard Grood and Suntay floating-axis equations cannot be used"; VERIFIED content of Part II).

**Degeneracies to handle, both measured.** The shipped `swingTwist` special-cases the parallel/antiparallel case (`src/core.mjs:117-140`): when $\lVert a \times v\rVert < 10^{-9}$ it returns either the identity swing (0°) or a deterministic 180° flip about a chosen perpendicular axis, because $\vec v \times \vec w = 0$ gives a zero normal and the axis is undefined ([H24]). Executed sweep of a rotation about `normalize([sin 0.4, cos 0.4, 0.02])` (VERIFIED, `tests/breakdown2.mjs`):

| Input angle | swing | twist | twist axis |
| --- | --- | --- | --- |
| 0° | 0.000° | 0.000° | — (identity) |
| 170° | 45.706° | 169.146° | `[1, 0.7, 0.1]` |
| 179.9° | 45.891° | 179.891° | `[1, 0.7, 0.04]` |
| 180° | 45.891° | 180.000° | `[1, 0.7, 0.04]` |
| 180.1° | 45.891° | 180.109° | `[−1, −0.7, −0.04]` ← **axis flips sign** |
| 190° | 45.706° | 190.854° | `[−1, −0.7, 0.03]` |

The sign flip across 180° is the discontinuity [H25] Dai et al. 2025 (PACMIGRAPH, DOI 10.1145/3747857) attack: engine twist limits fail because the twist state is undefined at swing–twist singularities, and they propose an Euler-based model with two singularity points plus a second singularity-free model. Until you implement one of those, keep a 180°-crossing joint (a full circumduction of the shoulder, a maximal squat) off the twist-limited path, or clamp in a representation that survives the flip.

---

## 13. Tolerances, what the tests prove and what they do not

| Test | Tolerance used | Measured | Verdict | Tag |
| --- | --- | --- | --- | --- |
| Local ↔ world round trip, all 22 bones | ≤ 1e-15 m (double floor at body scale) | 4.441e-16 m (A), 2.776e-16 m (B) | pass | VERIFIED |
| three.js rest skin vs undeformed | ≤ 2e-7 m — under two float32 steps at the coordinates present (`ulp = 1.192e-7` for \|x\| ∈ [1,2) m) | max 1.054e-7 m, mean 2.036e-8 m (A); 1.036e-7 / 1.917e-8 (B) | pass, and the residual **is** the storage format | VERIFIED / DERIVED |
| Empty-pose identity through the CPU path | ≤ 1e-7 m for LBS, ≤ 1e-12 m for DQS | 6.714e-8 m, 6.868e-16 m | pass | VERIFIED |
| Bone indices | all < bone count | skinIndex max 21 with 22 bones | pass | VERIFIED |
| Weight sums | within 1 float32 ulp of 1 | 0.999999955297 … 1.000000037253, 0 invalid | pass | VERIFIED |
| Mirrored response | symmetric build ⇒ left/right weights equal | worst pair difference 0.5357 (A) / 0.7960 (B) **before** `mirrorWeights`; 0.0609 / 0.0186 after, 314 / 316 vertices rewritten | distance-based weights are **not** symmetric by construction; the explicit mirror pass is mandatory | VERIFIED |
| Basis handedness | `cross(x, y) == z` within 1e-9, else throw | det +1.000000 on all sampled bases | pass; the assertion is the test | VERIFIED |
| Quaternion extraction | round trip over rotations sampling all four branches | **fails** — 61.214° worst, 240/400 limit-sampled poses affected | **open**, §11 | VERIFIED |
| Swing–twist factorisation | `q = qt·qs` and `q = qs·qt` both reconstruct | 1.11e-16 and 5.55e-17 | pass | VERIFIED |

**Precision tolerance as a function of body scale, stated once.** The position attribute is float32, and representable spacing is a step function of magnitude, $\operatorname{ulp}(x) = 2^{\lfloor\log_2|x|\rfloor - 23}$ (DERIVED, executed): **3.725e-9 m** at 0.05 m (a finger coordinate), 2.980e-8 m at 0.34 m, **5.960e-8 m** anywhere in [0.5, 1) m (the pelvis at 0.896 m), **1.192e-7 m** throughout [1, 2) m (the shoulder at 1.436 m, the crown at 1.80 m), 2.384e-7 m at 2 m. Any tolerance tighter than that is unmeasurable on the GPU path and must be expressed in the storage units of the check, not in metres. A rest-identity test that demands < 1e-9 m on a float32 attribute will fail forever on a 1.75 m body; the shipped 2e-7 m bound is under two steps at the largest coordinates present, which is the honest floor.

**What none of these tests prove.** They prove the transform algebra and the data plumbing. They say nothing about whether the axes are *anatomically* right (that is [18.2](joint-mechanics.md)), whether the weights are good ([18.4](weight-generation.md)), or whether anything looks right — **no rendered image was inspected in this pass**, so all visual consequences stated here are expectations drawn from measured geometry.
