[Package index](index-human-14-18.md) · [Coverage](coverage-human-14-18.md)

> **Archived v1 only.** The −X label below identifies the original build. For current work use the [v2 interface](interface-human-14-18.md).

# Shared interface — Guides 14 and 18

**Package:** `human-construction-14-18` · **Counterpart:** `human-motion-19-21` (Guides 19–21, not part of this delivery) · **Target:** three@0.187.0 (r187) · **Written:** 2026-12-17

This file records the original construction format. It stands alone: if the motion package is unavailable, every section below still defines what this package produces and what it expects back. Where a counterpart file is missing, the expected path is given as plain text, not a link.

| Item | Value |
| --- | --- |
| CharacterSpec producer | `14-human-construction/measurements.md` §Building the spec, `14-human-construction/construction-study.md` |
| CharacterSpec consumer (this package) | `18-rigging-deformation/skeleton-and-spaces.md`, `weight-generation.md`, `rig-study.md` |
| CharacterSpec consumer (other package) | Guides 19, 20, 21 — full-body IK, biomechanics, locomotion |
| PoseSample producer (this package) | `18-rigging-deformation/rig-study.md` §Exported description |
| PoseSample producer (other package) | Guide 19 solver output, Guide 21 locomotion evaluator |
| Contact markers | defined here, placed by `14-human-construction/hands-feet.md`, verified in acceptance study A4 |
| Expected path of the counterpart interface | `references/guides/interface-human-19-21.md` (plain text; not shipped in this ZIP) |

---

## 1. World, units and axes

Right-handed world. **+Y up. The character faces +Z at rest.** A camera looks down its own local **−Z**. Bone local **+Y points toward its primary child**.

Internal units are metres, kilograms, seconds and radians. Any API taking degrees is marked `deg` at the point of use. Standard Earth gravity in examples is `[0, -9.81, 0]` m/s².

Secondary axes are derived, not free:

```
y = normalize(childRest - thisRest)          # toward the primary child
z = normalize(ref - y * dot(ref, y))         # ref = [0,0,1] unless |dot| > 0.98
x = normalize(cross(y, z))                   # then z = cross(x, y)
assert cross(x, y) == z                      # right-handed
```

`assert cross(x, y) === z` is not decoration. Deriving `x` as `cross(ref, y)` and then `z` as `cross(y, x)` produces a **left-handed** basis, which mirrors every bone that is not exactly vertical. This package's own builder produced a 0.497 m error on the hierarchy round trip until the assertion was added; see `18-rigging-deformation/audit.md`, defect **B1**.

### End bones and branches

| Case | Rule |
| --- | --- |
| Branch bone (e.g. `chest` has `neck`, `clavicle.L`, `clavicle.R`) | +Y points at the **primary** child named in `joints[id].child`. For `chest` that is `neck`. Non-primary children carry their own direction in their own +Y. |
| End bone (`head`, `hand.L`, `toe.L`) | No child. +Y inherits the parent's +Y; the bone exists to carry an orientation, not a direction. |
| `root` | Identity by construction. Trajectory root, not pelvis pose. |
| Mirrored sides | Anatomical sides. `L` is the character's own left, which is **−X** when the character faces +Z. The mirror map is `id.replace(/\.L$/, '.R')` plus negation of the X component of every rest offset. |

## 2. Joint identifiers

Required set (22 joints in the shipped build):

```
root, pelvis, spine, chest, neck, head,
clavicle.L, upperArm.L, forearm.L, hand.L,
clavicle.R, upperArm.R, forearm.R, hand.R,
thigh.L, shin.L, foot.L, toe.L,
thigh.R, shin.R, foot.R, toe.R
```

`root` is separate from `pelvis`: the root carries the trajectory (where the character is), the pelvis carries the pose (how the hips are oriented). A solver that writes both is double-counting translation.

Optional joints, defined separately so a consumer can ignore them safely:
`foot.L.heel`, `foot.R.heel`, `hand.L.palm`, `hand.R.palm`, `spine.L1`, `spine.L2`, `spine.T8`, `spine.T11`, `neck.C1`, `neck.C2`, `head.end`, `hand.L.end`.

Effectors (contact points, not joints):
`heel.L`, `ball.L`, `toe.L`, `palm.L`, `heel.R`, `ball.R`, `toe.R`, `palm.R`.

## 3. CharacterSpec

JSON-safe. Round-trip measured on the shipped build: `JSON.stringify` → `JSON.parse` succeeds, **21174 bytes** for character A, 21361 for character B.

| Field | Type | Meaning |
| --- | --- | --- |
| `version` | int | This document describes version `1`. |
| `seed` | int | Deterministic variation root. Same seed + same version reproduces the same body bit-for-bit. |
| `sex` | `M` or `F` | Selects the anthropometric fraction table. |
| `height` | m | Standing stature, the only required input. |
| `units` | object | `{"length":"m","mass":"kg","time":"s","angle":"rad","quaternion":"xyzw"}` |
| `frame` | object | handedness, up, forward, camera axis, gravity (section 1). |
| `transformOrder` | string | `"scale, rotation(quaternion), translation"` — the order a local matrix is composed in. |
| `measurements[name]` | `{value, unit, kind, src}` | Named measurement. `kind` is `V`erified, `D`erived, de`F`ault or unverified legacy; `src` names the source. |
| `landmarks[name]` | `[x, y, z]` | Surface landmark in world/mesh space at rest, metres. |
| `joints[id]` | object | see below |
| `optionalJoints`, `effectors` | string[] | section 2. |
| `contacts[effectorId]` | object | `{effector, parentJoint, anchor, unit, space}` where `anchor` is metres in the **parent joint's rest axes**. |
| `derived` | object | values computed from measurements (knee fraction, hip offsets, ball fraction, leg lengths) with their sources. |
| `notes` | object | `conflicts[]`, `skinThicknessBudget`, `landmarkUncertainty` — the provenance ledger. |
| `diagnostics` | array | input problems detected while building (empty on both shipped specs). |

`joints[id]`:

```
{ id, parent, restWorld: [x,y,z],
  localTranslation: [x,y,z],        # metres, in the PARENT's rest axes
  localRotation: [x,y,z,w],         # quaternion, [x,y,z,w] order, parent -> this basis
  axes: { x:[..], y:[..], z:[..] }, # this basis expressed in WORLD coordinates
  axisY, child, limits, massFraction }
```

`limits`: `{swing:[aX,aZ], twist:t, note}` — radians. `swing` are the half-angles of an elliptical cone about the bone's local X and Z axes when the twist axis is the bone's +Y; `twist` is the half-range about +Y. See `18-rigging-deformation/joint-mechanics.md` for how each number was sourced and why clinical end-of-range values are not population means.

### Complete example (both sides, small but runnable)

A three-joint chain, complete, valid, and consistent with section 1:

```json
{
  "version": 1, "seed": 1418, "sex": "M", "height": 1.75,
  "units": { "length": "m", "mass": "kg", "time": "s", "angle": "rad", "quaternion": "xyzw" },
  "frame": { "handedness": "right", "up": [0,1,0], "forward": [0,0,1],
             "cameraLooksDown": "-Z local", "gravity": [0,-9.81,0] },
  "transformOrder": "scale, rotation(quaternion), translation",
  "measurements": { "stature": { "value": 1.75, "unit": "m", "kind": "V", "src": "input" } },
  "landmarks": { "acromion.L": [-0.2069, 1.4349, 0], "acromion.R": [0.2069, 1.4349, 0] },
  "joints": {
    "root":   { "id": "root", "parent": null, "restWorld": [0,0,0],
                "localTranslation": [0,0,0], "localRotation": [0,0,0,1],
                "axes": { "x":[1,0,0], "y":[0,1,0], "z":[0,0,1] }, "child": "pelvis" },
    "pelvis": { "id": "pelvis", "parent": "root", "restWorld": [0,0.8964,0],
                "localTranslation": [0,0.8964,0], "localRotation": [0,0,0,1],
                "axes": { "x":[1,0,0], "y":[0,1,0], "z":[0,0,1] }, "child": "chest",
                "limits": { "swing": [0.6981, 0.5236], "twist": 0.6981 } },
    "clavicle.L": { "id": "clavicle.L", "parent": "pelvis", "restWorld": [-0.0931, 1.4132, 0.035],
                    "localTranslation": [-0.0931, 0.5168, 0.035],
                    "localRotation": [0, 0, 0, 1],
                    "axes": { "x":[1,0,0], "y":[0,1,0], "z":[0,0,1] }, "child": null,
                    "limits": { "swing": [0.2618, 0.5236], "twist": 0.2618 } }
  },
  "optionalJoints": [], "effectors": [],
  "contacts": {}, "derived": {}, "notes": {}, "diagnostics": []
}
```

The shipped 22-joint spec is the same shape with all fields populated; the full inventory is in `14-human-construction/construction-study.md`.

## 4. PoseSample

```
{ frame: int,                       # [0, N) at fps; time = frame / fps
  time: number,                     # seconds
  rootWorld: { translation:[x,y,z], rotation:[x,y,z,w], scale:[1,1,1] },
  joints: { "<id>": { rotation:[x,y,z,w], translation?: [x,y,z] } },
  activeContacts: [
    { effector, support, anchorInSupportSpace: [x,y,z],
      orientationOffset: [x,y,z,w], weight: 0..1,
      startFrame: int, endFrame: int }      # half-open [start, end)
  ],
  residuals: { contactDrift: m, jointLimitViolation: rad, reachError: m } }
```

`joints[id].rotation` is a **delta composed onto the rest rotation**, not an absolute. This package's skinner composes `quatMul(rest, delta)`, so an empty pose reproduces the bind exactly; measured identity error 6.714e-8 m through the CPU path and 1.054e-7 m through three.js `SkinnedMesh.getVertexPosition` (the float32 attribute floor). A consumer that treats `rotation` as absolute must say so and convert, otherwise a fresh `PoseSample` collapses the skeleton.

Contacts store the anchor in **support space**, never in world space. World anchors drift with every frame of root motion; support anchors are constant while the foot is planted. Half-open `[start, end)` means a contact ending at frame 40 and another starting at 40 do not overlap, and frame 40 belongs to the second one.

## 5. Integration example and timing

| Parameter | Value |
| --- | --- |
| Character A | adult male, stature 1.75 m, mass 78 kg, seed 1418 |
| Character B | adult female, stature 1.60 m, mass 58 kg, seed 2027, `limbScale 1.10`, `torsoScale 0.90`, `build 0.92` — a deliberately different limb-to-torso ratio |
| Frame rate | 30 fps |
| Frame indices | integers in `[0, N)`, `time = frame / fps` |
| Fractional time | separate evaluator for shutter sampling; never `frame/fps` re-derived from a rounded time |
| Simulation tick | 1/120 s where dynamics apply |

Neither character may be hard-coded downstream: every dimension in both specs derives from `height` times a fraction table with a documented provenance tag, and the second character exists specifically to break any code that assumed one body. Both were built and measured by the code in `14-human-construction/construction-study.md`.

## 6. Level 5

Level 5 means deliberate continuous visible form, convincing deformation, grounded functional relationships, natural movement, and a result that holds up at the intended camera distance and in motion.

**A completed hero human made of intersecting capsules, boxes or spheres fails this target.** Simple proxies are debug tools. The existing skill's Guide 06 example — one `CapsuleGeometry` per segment merged into one buffer with distance-falloff weights — is retained in this package only as a diagnostic baseline, and its measured failure is quantified in `18-rigging-deformation/weight-generation.md`.

Distinguish a realistic anatomical requirement (a neck that must be narrower than the head; a knee whose pivot is 24.4 mm proximal to the palpable lateral epicondyle) from an intentional stylised choice (a larger head, a slimmer waist). Both are allowed; only the first must not be treated as a defect.

## 7. What each package must give the other

**This package supplies:**

1. `CharacterSpec` version 1 as defined above, including `landmarks`, `joints[*].restWorld/localTranslation/localRotation/axes/limits`, and `contacts` with `anchor` in parent rest axes.
2. The bound `SkinnedMesh` description: bone order (the array index order of `skinIndex` values), the region tag per logical vertex, and the loft ring record (which vertices formed which section), because a footstep planner needs to know which vertices are the sole.
3. The measured residual budget: what "planted" means in metres for this body (A4: heel 1.8 mm, ball 11.2 mm, toe 31.9 mm, palm 23.1 mm to the nearest logical vertex).
4. The joint-limit table in radians with its provenance, which is the feasibility test the IK package clamps against.

**This package expects back** (written here so the motion package can conform; the file `references/guides/interface-human-19-21.md` does not exist in this delivery):

1. A `PoseSample` per frame in the format of section 4, with rotations as rest deltas.
2. An ordered solve plan: which channel owns `root` translation, which owns `pelvis` orientation, which owns each end-effector, and at what stage. This package writes no motion, so nothing here claims a solve order on its behalf.
3. A statement of the contact tolerances the solver is actually holding, in metres, measured — not requested.

## 8. Verification status of this file

| Claim | Status |
| --- | --- |
| Coordinate convention, joint IDs, `CharacterSpec`/`PoseSample` shapes | Fixed by the assignment brief; implemented as written. |
| Right-handed basis assertion catches a real mirroring bug | Executed CPU check (defect B1, `18-rigging-deformation/audit.md`). |
| Spec JSON round-trip byte counts | Executed CPU check (`out_acceptance.txt`, A4). |
| Rest identity error 1.054e-7 m | Executed CPU check through real `three@0.187.0` `SkinnedMesh.getVertexPosition`. |
| Empty pose composes as a rest delta | Executed CPU check; LBS identity 6.714e-8 m. |
| Character B "meaningfully different ratio" | Executed: same local rotations reach 1.1906 m on A and 1.0621 m on B (ratio 0.892). |
| Nothing in this file was judged visually | **No render was inspected in this pass.** |
