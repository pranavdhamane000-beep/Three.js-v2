[Package index](../index-human-14-18.md) / [Rigging and deformation](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Retargeting motion across proportions

**Guide 18** · Topic 18.7 · Retargeting, verified against r187

> **Read when** a motion authored (or captured, or procedurally driven) on one body must drive a **different** body — different limb lengths, different torso-to-leg ratio, different hand size — without the feet sliding, the hands detaching from held objects, or the elbows inverting; or when you must decide whether to trust the official `SkeletonUtils.retarget` addon or hand-roll the transfer.

**Required inputs**
- Two `CharacterSpec`s (version 1, `../legacy-interface-v1.md` §3) sharing the joint-ID vocabulary but differing in `measurements`/`joints[*].restWorld`.
- A source pose expressed as **local rotations per joint** (`PoseSample.joints`, rest deltas, §4), plus any world-space contact intent (`activeContacts`).
- `three@0.187.0` (r187) for the addon facts.

**Expected outputs**
- A retargeted pose on the target that (a) preserves the *shape* of the motion, (b) keeps contacts on the intended surfaces or reports the residual, and (c) tells the downstream IK solver exactly where pure rotation transfer **failed** and what target to hit.

**Prerequisites** · [18.1 skeleton-and-spaces](skeleton-and-spaces.md) (rest vs bind frames, bone +Y to child), [18.3 threejs-binding](threejs-binding.md) (`boneInverses`, bind order), [18.4 weight-generation](weight-generation.md) (mirrored weights).

**Related topics** · [18.1](skeleton-and-spaces.md) · [18.3](threejs-binding.md) · [18.4](weight-generation.md) · [18.2 joint-mechanics](joint-mechanics.md) · [18.8 rig-study](rig-study.md) · [14.8 topology-and-surface](../14-human-construction/topology-and-surface.md) · [v1 interface](../legacy-interface-v1.md)

> **Correction warning.** Three retargeting claims that are commonly stated wrongly: (1) **"you can scale the whole hierarchy by the height ratio"** — false: only the *root/pelvis translation* rescales, the parent→child local **rotations** are already scale-invariant, and scaling every local translation collapses the bones to a point. (2) **"`SkeletonUtils.retarget` maps joints by anatomy"** — it does not; it matches by **name** through `options.names` or a `getBoneName` callback, and it assumes the hip bone is literally named **`'hip'`** (`examples/jsm/utils/SkeletonUtils.js:49`, `:17-27`). This package's IDs (`root`, `pelvis`, `clavicle.L`, …) will not match a default Mixamo/`'hip'` rig without a name table you supply. (3) **"the 1998 Mohr & Gleicher paper covers dual-quaternion skinning"** — it does not (their work is fitting skins from examples); see [audit](audit.md) §Rejected citations. Contact preservation is a **Gleicher** result (1998/2001), not a Three.js feature, and r187 ships no contact solver.

---

## A. The one invariant: local rotations transfer, positions do not

A skeleton is a tree of parent→child local transforms. The child's local **rotation** $R$ carries the *bend* of the joint; its local **translation** $t$ carries the *bone length* (the offset to the child). Under a change of body size,

$$\text{transferable} = R,\qquad \text{body-specific} = t,\qquad \text{rescalable only at the root} = T_{\text{pelvis}}^{\text{world}}$$

This is exactly Gleicher's formulation: retargeting is solved in the space of joint angles (rotations), while the global free parameter that does not follow from angles — the root translation — must be handled on its own [VERIFIED: Gleicher, *Retargeting Motion to New Characters*, SIGGRAPH '98, DOI 10.1145/280814.280820]. The claim is **DERIVED** here from that result and is what makes retargeting well-posed at all.

```
source (long shins)                 target (short shins)
   hip                                 hip
    |  thigh 0.44m                       |  thigh 0.41m   <- local TRANSLATION differs
    |  knee  R=12deg                     |  knee  R=12deg   <- local ROTATION transfers 1:1
    v  shank 0.42m                       v  shank 0.36m
   ankle                                ankle
```
*Plain-language equivalent:* copy the *angles* across verbatim; re-derive the *lengths* from the target spec; and re-solve *where the body is*, because a shorter leg reaches the floor at a different pelvis height.

In this package the invariant is honoured by construction: `poseTransforms(spec, order, pose)` composes the pose delta onto each joint's `localRotation` and rebuilds the world chain from the **target's own** `localTranslation` (`src/rig.mjs:326-347`). The same delta quaternion applied to two specs therefore runs through two different length chains automatically.

## B. What may be scaled and what may not

| Quantity | Space | May you scale it? | Rule |
| --- | --- | --- | --- |
| `joints[id].localRotation` (all) | parent rest axes | **Never — it transfers as-is.** | Bend is dimensionless. `[x,y,z,w]`, contract §3. |
| `joints[id].localTranslation` (limb offsets) | parent rest axes | **No — re-derive from target `measurements`.** | These *are* the limb lengths; they already differ per body. |
| `rootWorld.translation` / `pelvis.restWorld` height | world | **Yes, by a *vertical* factor only.** | Pelvis height must track leg length or the feet float/bury. |
| `rootWorld.translation` horizontal | world | Only by a uniform ground-plane factor; not the limb factor. | Stride length scales with leg, but root XZ is trajectory, solved by Guide 19/21. |
| `contacts[eff].anchor` | **parent rest axes** | **No — stored in rest axes so it survives the change.** | Contract §4; verified below. |
| `limits` | radians | Never (angles). | Feasibility test for the IK stage. |

The trap is applying the height ratio to limb local translations: two bodies with the **same height** but different leg-to-torso ratio (`limbScale 1.10` / `torsoScale 0.90` for character B) share neither the height factor nor a single scale. You must scale each chain by its own measured length, which is why the spec carries per-segment lengths (`measurements.upperArmLength`, `.thighLength`, `.shankLength`) rather than one `scale`.

## C. Contact markers and world-space preservation

The contract fixes four effectors per side — `heel`, `ball`, `toe`, `palm` — stored with their anchor in the **parent joint's rest axes** (`../legacy-interface-v1.md` §3, §4). Because the anchor is in rest axes, retargeting a pose does not need to touch the anchor at all: the world position of the marker is `restWorld(parent) ⊕ anchor`, and both terms come from the target spec.

Measured on the shipped build (`out_acceptance.txt`, A4) — distance from each marker's *world* position to the **nearest logical surface vertex** after the transfer:

| Marker | Char A | Char B |
| --- | --- | --- |
| heel | 1.8 mm (footL) | 5.3 mm (footL) |
| ball | 11.2 mm (footL) | 7.7 mm (footL) |
| toe | 31.9 mm (footL) | 29.2 mm (footL) |
| palm | 23.1 mm (armL) | 21.4 mm (handL) |

The toe residual (~29–32 mm) is larger than heel/ball because the toe effector is a **pivot estimate** near a lofted toe cap, not a sculpted contact — that is an anatomy simplification, not a transfer bug, and the motion package must read these as the **measured residual budget** it is allowed (interface §7 point 3), not as a hard "on-surface" guarantee.

World-space contact **preservation** (the foot that must not slide once planted) is the part pure rotation transfer cannot deliver. Gleicher's retargeting is a **constraint** solve over *spacetime* goals — positions/velocities over the whole clip, not per-frame — and his follow-up makes contact an **implicit constraint** rather than a baked keyframe [VERIFIED concept: Gleicher 1998; Gleicher & Fischer, *Retargeting animation to hierarchical models with implicit contact*, 2001 — **title/author VERIFIED, DOI/venue NOT independently re-verified in this pass**]. Three.js r187 gives you **none** of this: there is no spacetime solver, no contact constraint, and no FABRIK in `examples/jsm/animation/` (**NOT-FOUND**, [audit](audit.md)). Contact locking lives in Guides 19/21; what this package supplies is the *anchor data* (`activeContacts`, `interface` §4) and the *residual budget* (the mm table above) so that solver can hold a stated tolerance.

## D. When reach fails, and what the IK solver must receive

Copy local rotations verbatim and the **end-effector lands in the wrong world place** whenever the limb *proportions* differ, because a chain of rotations at different lengths sweeps a different reachable volume. Measured directly: applying the **identical** local rotations to both skeletons (`tests/acceptance.mjs:361-373`) puts `hand.L` at

| | distance `hand.L` → `clavicle.L` | arm chain `upper+fore+hand` |
| --- | --- | --- |
| Char A | **1.1906 m** | 0.2972 + 0.2541 + 0.1890 = **0.7402 m** |
| Char B | **1.0621 m** | 0.2988 + 0.2555 + 0.1728 = **0.7272 m** |

Ratio B/A = **0.892**. So a motion that "touches" an object on A does not reach it on B, and a reach that was within A's limits can exceed B's — the wrist is now 12.8 % closer to the shoulder for the same angles.

Reach fails in three distinct ways, and the solver must be told which:

```mermaid
graph TD
  P[Retargeted local rotations] --> Q{End-effector vs world target}
  Q -->|inside reachable shell, wrong spot| R[ROTATIONAL RETARGET: solver rotates to hit target]
  Q -->|outside shell: too far| S[UNREACHABLE: return clamped pose + reachError > 0]
  Q -->|would break a joint limit| T[LIMIT-VIOLATION: return clamped pose + jointLimitViolation > 0]
```
*Plain-language equivalent:* after copying rotations, measure how far the wrist is from where you wanted it; if it can get there by rotating, hand it to IK; if it can't, report the deficit instead of faking it.

What the downstream IK solver (Guide 19) must receive, per interface §7 point 2:

1. The **retargeted local rotations** (the pose so far), as rest deltas — so IK starts from the transferred shape, not from rest.
2. The **world target** for each constrained effector (a `PoseSample.activeContacts[].anchorInSupportSpace` mapped through the current support bone).
3. The **chain definition** (effector ID → bone IDs up to the root of that limb) and the **`limits`** table, so the solver clamps to the sourced ranges (`joint-mechanics.md`) rather than hyper-extending.
4. The **failure residual**: `reachError` and `jointLimitViolation` are fields of `PoseSample.residuals` (`interface` §4). Emit them; never silently clamp.

r187 offers only **[addon]** `CCDIKSolver` (`examples/jsm/animation/CCDIKSolver.js`), which works on a `SkinnedMesh` and needs each chain as `{ target, effector, links:[{ index, limitation, enabled }], iteration, minAngle, maxAngle, blendFactor }` (verified: constructor `:43`; `ik.effector` `:116`, `ik.target` `:117`, `ik.links` `:123`, `link.enabled` `:146`, `link.limitation` `:148`/`@property` `:600`, `ik.iteration` default 1 `:124`, `minAngle` `:184`, `maxAngle` `:190`, `blendFactor` `:108`). Note for accuracy against older write-ups: r187 CCDIKSolver has **no per-link `rotationMin`/`rotationMax`** (**NOT-FOUND** — the `minAngle`/`maxAngle` clamp is per-chain, not per-link), and it is **CCD**, not FABRIK, so it is a local, cyclic-descent solver with no guarantee of global feasibility — exactly the kind of solver that *needs* the reach/limit residual above rather than assuming it found a solution.

## E. FBX Bind-Pose vs Rest-Pose, and the offset formula

FBX distinguishes the **rest pose** (the model's T/A-pose as authored — what the skin weights were painted against) from the **bind pose** (`Model::BindPose` / a `BindPose` node — the armature state the file claims is the skinning bind). These can disagree: exporters sometimes write the BindPose as *an animation frame*, or with hierarchical scale inconsistent with the painted weights.

The official **[addon]** `FBXLoader` in r187 resolves this deliberately:

```js
// [addon] examples/jsm/loaders/FBXLoader.js
transformLink: new Matrix4().fromArray( boneNode.TransformLink.a )   // :845  per-bone global bind transform
// ...
// "Bones WITH clusters will get their bind pose from TransformLink ... which takes priority."  :964
const bindPoseMatrices = this.parsePoseNodes();   // :966  the BindPose section
// bindSkeleton(): "Compute bone inverses from TransformLink rather than from the bones' current
//   matrixWorld. The TransformLink matrices represent each bone's global transform at the time the
//   skin weights were painted" ...  :1562-1565
// "The BindPose section is intentionally not used here since it may contain scale/rotation ...
//   inconsistent with the TransformLink-based bone inverses."  :1598-1601
```

So the loader treats **`TransformLink` as authoritative for the inverse bind**, and de-prioritises the `BindPose` node. That is the FBX manifestation of the same `B_k⁻¹` you computed in [18.3](threejs-binding.md) — `M_k · B_k⁻¹`, where here $B_k = $ `TransformLink`.

The **offset formula** for moving an animated bone from a source rest frame to a target rest frame is the offset-in/offset-out sandwich. Written in the brief's FBX-style terms,

$$T_{\text{target}} = \big(O^{\text{world}}_{\text{local}}\big)^{-1}\;\cdot\;A\;\cdot\;O^{\text{bone}}_{\text{local}}$$

where $A$ is the animated bone's local matrix, $O_{\text{bone}}$ is the source bone's local offset (its rest local transform), and $O^{\text{world}}_{\text{local}}$ re-expresses the result in the target parent frame. Its skinning counterpart — the matrix `Skeleton.update` ultimately builds — is $\mathbf{M}_k\mathbf{B}_k^{-1}$ (`src/objects/Skeleton.js:232`). **[DERIVED]**: both are the same "undo the bind, apply the animation" sandwich, and `FBXLoader` `:1562-1565` confirms three.js fills `boneInverses` from `TransformLink` (= the `B_k⁻¹` side). If you retarget a *loaded* FBX onto a *procedural* skeleton, compute this offset per bone; do **not** assume the two files' bind frames coincide, because one came from `TransformLink` and the other from `calculateInverses` at your own bind time.

## F. The official addon: `SkeletonUtils.retarget` / `retargetClip`

`examples/jsm/utils/SkeletonUtils.js` exports exactly **`retarget, retargetClip, clone`** (`:492-496`). `copy` and `merge` are **NOT exported and NOT defined** (**NOT-FOUND**) — a widely repeated "exports copy/merge" claim is wrong for r187 and is corrected in [audit](audit.md).

`retarget(target, source, options)` (`:39`) default options, read verbatim (`:46-51`):

| Option | Default | Meaning, and the limit it implies |
| --- | --- | --- |
| `preserveBoneMatrix` | `true` | `:46` — resets `target.matrixWorld` to identity during the solve (`:85-101`) and restores it after (`:204-210`). |
| `preserveBonePositions` | `true` | `:47` — after solving, writes each bone's original `position` back **except the hip** (`:187-202`), i.e. it transfers **rotations only** by default. This is the §A invariant baked into the addon. |
| `useTargetMatrix` | `false` | `:48` — when true, copies `boneTo.matrixWorld` directly instead of relative-to-target (`:116-125`). |
| `hip` | `'hip'` | `:49` — the literal name it looks for. Mismatch ⇒ no root translation scaling happens at all. |
| `hipInfluence` | `Vector3(1,1,1)` | `:50` — per-axis multiplier on the hip translation only. |
| `scale` | `1` | `:51` — global factor applied **only** to the hip's world translation (`:156-158`). |

The name-matching is the second hard limit. Every bone is resolved through `getBoneName` (`:17-27`): `options.getBoneName(bone)` if given, else `options.names[bone.name]`; the source bone is then `getBoneByName(name, sourceBones)` (`:108`). If a name is missing from your table, that bone keeps its **target** pose (the `if (boneTo)` branch at `:112` is skipped), so an unmapped limb silently does nothing. Rotation extraction deliberately throws away scale — `scale.setFromMatrixScale(relativeMatrix)` then `relativeMatrix.scale(1/scale)` (`:129-130`) — confirming only the rotational part transfers.

Only the hip's translation is rescaled (`:154-168`):

```js
// [addon] SkeletonUtils.js:154-158 — scale touches elements 12/13/14 (translation) of ONE bone
if ( name === options.hip ) {
  globalMatrix.elements[12] *= options.scale * options.hipInfluence.x;
  globalMatrix.elements[13] *= options.scale * options.hipInfluence.y;
  globalMatrix.elements[14] *= options.scale * options.hipInfluence.z;
}
```

So the addon is a **rotation-transfer + single root-translate-scale** tool. It is correct for proportion-preserving clips between two similar humanoid skeletons *when you supply a `names` table and a correctly-named hip*, and it is the right first call for glTF→glTF on rigs that share a joint vocabulary. It does **not** do contact/spacetime constraints, does **not** re-solve limb lengths, and does **not** map by role. `retargetClip(target, source, clip, options)` (`:226`) retimes a clip's `VectorKeyframeTrack`/`QuaternionKeyframeTrack` (imported `:1-10`) into a new clip using the same machinery, so it inherits all of the above limits.

```js
// [addon] correct usage for this package's IDs -> a Mixamo-style source
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
const names = {}; for (const id of JOINT_IDS) names[id] = id.replace('.L','Left').replace('.R','Right');
SkeletonUtils.retarget(targetSkinnedMesh, sourceSkinnedMesh, {
  names, hip: 'Hips',           // the addon's hip assumption, satisfied by a table
  preserveBonePositions: true,  // rotations only; lengths come from the target bind
  scale: targetSpec.height / sourceHeight,   // applied ONLY to the hip translation
});
```

## G. How *this* package's `CharacterSpec` transfers

Because the shipped build is procedural and both characters come from the **same** `JOINT_IDS` vocabulary (`src/spec.mjs:85-91`), there is no name table to write: transfer is "apply the same `PoseSample.joints` deltas to the target's own `localRotation`/`localTranslation` chain." The `preserveBonePositions`-equivalent is structural — `poseTransforms` reads the target's `localTranslation` (`rig.mjs:336`) — so lengths are already per-body.

1. **Local rotations are the payload.** A `PoseSample`'s `joints[id].rotation` is a rest delta composed by `quatMul(rest, delta)` (`rig.mjs:334`); an empty pose reproduces the bind (identity error 6.714e-8 m CPU, `out_acceptance.txt` A3). A consumer that treats these as *absolute* must convert, or a fresh sample collapses the skeleton (`interface` §4).
2. **Twist chains.** Forearm pronation and thigh rotation live on the bone's own **+Y** (which the builder aims at the primary child, `spec.mjs:419-423`, `frameFromY` asserts right-handedness `:445-459`). A twist delta about +Y therefore means the same rotational twist on both bodies; the *amount of surface shear* it produces differs because circumference differs, which is a skinning concern ([18.5](skinning-methods.md)), not a transfer one.
3. **Contact markers.** Anchors are in parent rest axes and mirror via X-negation (`spec.mjs:335-348`), so a `.R` anchor is generated from `.L`, never hand-retyped. Measured residuals in §C.
4. **The mirrored-weight finding — why weights must be regenerated or mirrored, not copied.** Automatic geodesic weights are **not** left/right symmetric by construction: a bone's seed set is its *k*-nearest vertices and ties break by index, so the two sides of an *identical* mesh diverge. On a deliberately symmetric build (`out_acceptance.txt`, A2): **398 mirrored pairs, worst index-mapped weight difference 0.5357 BEFORE mirroring**, reduced to **0.06094 AFTER `mirrorWeights`** (314 vertices rewritten, character A; B: 399 pairs, 0.7960 → 0.1857, 316 rewritten). A weight difference of 0.53 means one side blends 53 % more toward a bone than its mirror twin — visually a different-looking elbow on left vs right from the *same* rotation. The lesson for transfer: **never reuse a source body's skin weights on a target body of different proportions; regenerate them from the target geometry, then run `mirrorWeights`.** Retarget *poses*, re-derive *weights*.

## Extraction quick reference

- **Signatures.** [addon] `SkeletonUtils.retarget(target, source, opts)` defaults `preserveBoneMatrix/Positions=true, useTargetMatrix=false, hip='hip', hipInfluence=(1,1,1), scale=1` (`SkeletonUtils.js:46-51`); `retargetClip(target, source, clip, opts)` (`:226`); `clone(source)` (`:392`). No `copy`/`merge` (**NOT-FOUND**). [addon] `FBXLoader` fills bone inverses from `TransformLink`, de-prioritises `BindPose` (`:845`, `:1562-1601`).
- **Rules.** Transfer local **rotations** verbatim; re-derive local **translations** from the target spec; scale **only** the root/pelvis world translation; keep contact anchors in parent rest axes; emit `reachError`/`jointLimitViolation` for the IK stage; regenerate weights on the new proportions, then `mirrorWeights`.
- **Executed.** hand.L→clavicle.L 1.1906 m (A) vs 1.0621 m (B), ratio 0.892; arm chains 0.7402 vs 0.7272; marker residuals §C; mirrored weights 0.5357→0.06094 over 398 pairs; spec JSON round-trip 21174 / 21361 bytes.
- **NOT-FOUND / unverified.** No FABRIK, no spacetime/contact solver, no pose-space addon in r187 (**NOT-FOUND**); Gleicher & Fischer 2001 DOI/venue not re-verified; no rendered image inspected, so "contacts look planted" is unconfirmed — only the mm residuals are.
