[Package index](../index-human-14-18.md) / [Rigging and deformation](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# The bound character, end to end — rig study

**Guide 18** · Topic 18.8 · Rig study, verified against r187

> **Read when** you want the whole thing assembled once and measured: how the Guide 14 surface becomes a deforming body, the exact order that makes `bind` correct, what each demanding pose does to the geometry (and what that number *does not* prove), how one visible deformation failure was repaired, and precisely what in-memory description the motion package (Guides 19–21) receives.

**Required inputs** · a `CharacterSpec` (Guide 14) and the binding rules of [18.3](threejs-binding.md), weighting rules of [18.4](weight-generation.md), skinning methods of [18.5](skinning-methods.md), retargeting rules of [18.7](retargeting.md).
**Expected outputs** · a bound `THREE.SkinnedMesh`, a pose-diagnostics ledger, one before/after repair, and the exported `CharacterSpec` + `PoseSample`/contact interface.

**Prerequisites** · all of Guide 18, plus [14.9 construction-study](../14-human-construction/construction-study.md).

**Related topics** · [18.1](skeleton-and-spaces.md) · [18.3](threejs-binding.md) · [18.4](weight-generation.md) · [18.5](skinning-methods.md) · [18.6](corrective-deformation.md) · [18.7](retargeting.md) · [14.8 topology-and-surface](../14-human-construction/topology-and-surface.md) · [v1 interface](../legacy-interface-v1.md) · [coverage](../coverage-human-14-18.md)

> **Correction warning.** This study's numbers are the output of `node tests/acceptance.mjs` in the scratch workspace, which matches the checked-in `out_acceptance.txt`. A few figures the requesting brief carried differ slightly from what reproduces today (the build was patched after those were captured); the divergences are listed under <a id="reproducing"></a>[Reproducing](#reproducing) and every table below uses the **reproduced** value. The second correction is about the hand: the shipped body builds fingers and toes as **tube lofts of three sections** with **no per-phalanx bones** (`src/body.mjs:465-484`, `buildDigit` rows `[0.34, 0.66, 1.0]` + a tip pole; the 22 joint IDs in `src/spec.mjs:85-91` include no finger bones). So the "fist" demonstration below is **not** a rigged grip — see §Fist. And the single most important honesty caveat: **no rendered image was inspected in this pass** — every claim is a CPU geometric measurement; silhouette and moving-highlight quality are **UNVERIFIED**.

---

## A. How the Guide 14 mesh and the Guide 18 skeleton meet

Two independent products join at exactly one contract: the **logical vertex list** and its **region tag** (Guide 14, [14.8](../14-human-construction/topology-and-surface.md)) become the mesh's `position` attribute and the seed of its weights, and the **joint IDs** (Guide 18, [18.1](skeleton-and-spaces.md)) become the `skinIndex` array order. Both characters in this study are `1570` logical vertices / `3136` triangles welded into one manifold, genus-0 surface (`out_acceptance.txt`, A1), split to `9408` render vertices on UV/normal seams (split ratio 5.992).

The pieces, by module:

| Piece | Source | Role in binding |
| --- | --- | --- |
| `spec` (measurements, landmarks, joints, contacts, limits) | `src/spec.mjs:buildCharacterSpec` | the shared `CharacterSpec` |
| `body.builder.mesh` — `pos`, `faces`, `region[]`, `rings[]` | `src/body.mjs:buildHumanBody` | logical surface + per-region masks + loft ring record |
| `weights.skinIndex/skinWeight` | `src/rig.mjs:generateWeights` | `skinIndex` = bone-array order, `skinWeight` = blend |
| `bones/order` (a real `THREE.Bone` tree) | `tests/acceptance.mjs:skeletonFromSpec` mirrors `src/rig.mjs:buildSkeleton` | the `Skeleton.bones` array |
| `THREE.SkinnedMesh` + `THREE.Skeleton` | pinned r187 | GPU skin |

The bone array order is `Object.keys(spec.joints)` — the 22 contract IDs — so `skinIndex` values live in `[0, 21]`, measured max `21` (`out_acceptance.txt`, A2).

## B. Exact initialisation order (the part that is easy to get wrong)

```mermaid
sequenceDiagram
  participant Spec as spec.joints (REST)
  participant Bones as THREE.Bone tree
  participant Geo as BufferGeometry
  participant Skel as THREE.Skeleton
  participant SM as THREE.SkinnedMesh
  Spec->>Bones: set position=localTranslation, quaternion=localRotation (REST), add(parent)
  SM->>SM: skinnedMesh.add(root)          // mesh owns the hierarchy (Attached)
  SM->>SM: skinnedMesh.updateMatrixWorld(true)  // :236  mesh world current
  Bones->>Bones: root.updateMatrixWorld(true)     // every bone.matrixWorld at REST
  Spec->>Geo: position(Float32) + skinIndex(Uint16,4) + skinWeight(Float32,4) + normals
  Geo->>Skel: new THREE.Skeleton(bonesAtRest)   // init->calculateInverses (:118/:148)
  SM->>Skel: skinnedMesh.bind(skeleton)         // bindMatrix = mesh.matrixWorld (:238-240)
  SM->>SM: optional normalizeSkinWeights() (:262)
```
*Plain-language equivalent:* build bones in **rest**, refresh their world matrices, build the `Skeleton` so `boneInverses` freeze at rest, *then* `bind()`. Any posing must come **after** this, or the bind matrix is wrong and the character is glued to a bent frame (see [18.3](threejs-binding.md) §B and the Guide 06 "re-binding after posing is a bug" rule).

The executed driver, verbatim from the acceptance build (`tests/acceptance.mjs:68-80`):

```js
// [custom] driver; the three.js calls are [core]
const geo = new THREE.BufferGeometry();
geo.setAttribute('position',  new THREE.Float32BufferAttribute(flatten(body.mesh.pos), 3));
geo.setAttribute('skinIndex',  new THREE.Uint16BufferAttribute(weights.skinIndex, 4));   // matches GLTFLoader type
geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights.skinWeight, 4));
geo.computeVertexNormals();
const { bones, order } = skeletonFromSpec(THREE, spec);
const skinnedMesh = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial());
skinnedMesh.add(bones['root']);
skinnedMesh.updateMatrixWorld(true);
bones['root'].updateMatrixWorld(true);
const skeleton = new THREE.Skeleton(order.map(id => bones[id])); // inverses from REST
skinnedMesh.bind(skeleton);                                        // AttachedBindMode
```

## C. Acceptance ledger — A2 binding (reproduced)

| Check | Char A | Char B | Provenance |
| --- | --- | --- | --- |
| bone count / `skinIndex` max | 22 / 21 | 22 / 21 | VERIFIED, executed |
| weight-sum range | `[0.999999955297, 1.000000037253]` | `[0.999999960884, 1.000000044703]` | VERIFIED, executed |
| invalid entries (neg weight / index ≥ count) | 0 | 0 | VERIFIED, executed |
| unused bones | none | none | VERIFIED, executed |
| influences / vertex | 2.973 | 3.097 | VERIFIED, executed |
| 1-influence / 4-influence vertices | 122 / 640 | 119 / 770 | VERIFIED, executed |
| three.js rest skin vs undeformed (max, mean) | 1.054e-7, 2.036e-8 m | 1.036e-7, 1.917e-8 m | VERIFIED — ≈ 1 float32 ULP at r≈0.91 m ([18.3](threejs-binding.md) §K.1) |
| bounding sphere radius (rest) | 0.9120 m | 0.8325 m | VERIFIED, executed |
| local→world→local round trip | 4.441e-16 m | 2.776e-16 m | VERIFIED, executed |

Rest-identity ≤ 1.06e-7 m is a **pass**: it equals the float32 attribute floor, not a skinning error. The one-bone test is **partially satisfied** — 0 vertices qualify (see [18.3](threejs-binding.md) §K.3).

## D. Pose demonstrations — each with its diagnostic and its limit

All from `out_acceptance.txt`, A3, character A (LBS unless noted). The GPU skin in r187 is LBS; DQS is a **[custom]** CPU reference used only to quantify the difference ([18.5](skinning-methods.md)). "Ring area %" is the lofted cross-section through the elbow/knee, measured by Newell polygon area (`src/rig.mjs:ringArea`), rest = 100 %.

| Pose (deterministic, `tests/acceptance.mjs:223-231`) | LBS Δvol % | max\|LBS−DQS\| m | worst edge stretch % | elbow / knee ring % | **What it does NOT prove** |
| --- | --- | --- | --- | --- | --- |
| **rest** | 0.00 | 0.00000 | 0.0 | 100 / 100 | Nothing about appearance; it only confirms the bind is identity. |
| **arm lift 90 (abduction)** | +0.79 (DQS +1.53) | 0.04849 | 172.2 | **174.6** / 100 | That the deltoid bulge reads as muscle, not a balloon; silhouette UNVERIFIED. |
| **elbow bend 140** | −0.63 (DQS −0.27) | 0.09044 | 111.6 | **51.2** / 100 | That the collapsed ring is unseen at camera distance; volume alone cannot say. |
| **elbow 140 + forearm twist 90** | −1.09 (DQS −0.31) | 0.09057 | 110.7 | **47.5** / 100 | That twist+flex creasing looks like skin fold vs. a pinch; no image inspected. |
| **fist** | — | — | — | — | **Not measured** — hand has no per-phalanx bones (§Fist). |
| **deep squat (hips 120, knees 130)** | **−36.11** (DQS −27.66) | 0.09241 | 1054.9 | 100 / 100 | That the volume loss is hidden; it is a real disclosed defect (§G). |
| **heel lift 25** | −0.66 (DQS −0.72) | 0.00328 | 67.5 | 100 / 100 | That the Achilles silhouette is believable; only ankle-ring area is held. |
| **asymmetric reach** | −2.12 (DQS −1.95) | 0.05943 | 263.3 | 100 / 100 | That torso twist does not shear the armpit; leakage is a weighting concern. |

Reading the table as diagnostics, not verdicts:

- **Empty-pose identity** (control, `out_acceptance.txt` A3): LBS max **6.714e-8 m**, DQS max **6.868e-16 m**. LBS ≈ 1 float32 ULP, DQS ≈ float64 floor — the CPU reference itself is sound.
- **Arm lift** raises the elbow ring to **174.6 %** under LBS (**213.7 %** under DQS). That is LBS *over*-inflating the blended section during abduction — the mirror failure of collapse. The ring number proves geometry changed a lot; it does not prove it looks like a flexed deltoid.
- **Elbow bend** and **bend+twist** collapse the ring to **51.2 %** / **47.5 %** under LBS while DQS holds **114.8 %** / **105.6 %** — the classic sugar-cane volume loss and candy-wrap twist, and the quantitative reason this package considers DQS as a reference ([18.5](skinning-methods.md)). r187's GPU path is LBS only, so on the shipped renderer you are *at* 51.2 % unless a corrective is applied (§E).
- **Deep squat** is the worst case: **−36.11 %** LBS / **−27.66 %** DQS enclosed volume with a **1054.9 %** worst-edge stretch. The thigh and calf lofts interpenetrate and the fold compresses; this is disclosed in §G, not glossed.
- **Heel lift** barely deforms the tested rings (ankle acts rigidly at 25°) — a *weak* positive: it shows the foot volume survives, nothing more.

## E. Before/after repair of one visible failure

**Failure chosen: the elbow-ring collapse at 140° bend** (51.2 %, the highest-consequence LBS artifact the sweep produces on the GPU path). **Repair: a procedural corrective** — a joint-driven radial bulge authored from the bone axis and radius, not sculpted per-vertex, so it needs no imported blend shapes and no PSD asset pipeline.

The generator (`tests/acceptance.mjs:464-485`, [custom]): for vertices in region `armL` whose axial parameter `t∈[0.15,0.85]` down the upper arm, displace radially by `0.012 · drive · sin²(π(t−0.15)/0.7)`, with `drive = 0.7` (normalised flexion). This mimics a muscle belly that shortens and thickens.

Measured repair (`out_acceptance.txt`, A3b):

| Metric | Rest | Bent LBS | Bent + corrective |
| --- | --- | --- | --- |
| elbow ring area | **56.09 cm²** | 28.71 cm² (**51.2 %**) | 38.33 cm² (**68.3 %**) |
| vertices displaced | — | — | **40**, peak **0.00821 m** |
| subcutaneous budget | — | — | 12.6 mm triceps fat (`spec.notes.skinThicknessBudget.triceps`) |

So the corrective recovers the ring from a 48.8 % loss to a 31.7 % loss (51.2 % → 68.3 % of rest), and its peak displacement 8.21 mm stays under the 12.6 mm measured triceps/subcutaneous thickness budget — a physical upper bound that keeps the bulge from floating skin off the muscle. The **174.6 % abduction bulge** (§D) is the opposite-sign sibling: a corrective there would *reduce* girth, not add it — same machinery, negative drive, and it is the natural follow-up this package specifies but does not ship.

What the repair does **not** prove: that 68.3 % looks like a relaxed elbow. 31.7 % of a ring is still gone. It also does not fix the foldovers or self-intersections (§G), which the bulge can worsen locally. It is a geometry-level improvement, honest only to the number stated.

## F. Fist — the honest case

A gripping fist needs the fingers to curl about their metacarpal/proximal/distal joints. The shipped hand does **not** have them:

- `buildHand` (`src/body.mjs:414-463`) lofts a palm and opens four finger windows plus a thumb window; `buildDigit` (`:465-484`) makes each finger a tube of **three sections** (stations `t = 0.34, 0.66, 1.0`) capped by a **pole**, and `hand.L`/`hand.R` are the **only** hand entries in `JOINT_IDS` (`src/spec.mjs:85-91`). Optional IDs like `hand.L.palm`/`hand.L.end` exist (`:94-98`) but are *not* in the bound 22-bone skeleton and carry no weights in this build.

Two ways to a fist, both described, neither shipped:

1. **Add per-digit bones.** Extend the skeleton with e.g. `proximalI.L … distalI.L` (and thumb) as children of `hand.L`, regenerate weights so each digit section binds to its phalanx (`weight-generation.md`), rebind, and retarget the curl as local rotations. Correct, animatable, contact-honest — but it grows the bone count beyond the 22-ID contract and needs re-weighted, re-mirrored digit geometry. **[custom], NOT implemented here.**
2. **Procedural curl on the existing weights.** Bend each finger's vertices about the knuckle by an axis-angle driven per section, applied as a **morph/PSD** layered *before* skinning (`corrective-deformation.md`) — i.e. fake the curl without new bones. Cheap, keeps 22 bones, but the palm/digit interiors are welded lofts, so a real grip interpenetrates and the "contact" is not a closed grip. **[custom], NOT implemented here.**

Neither is in the shipped build, so the **fist row in §D is deliberately blank**: no LBS/DQS measurement exists because there is no finger articulation to measure. What remains **UNVERIFIED**: whether either route closes the fingers without digit-on-digit self-intersection (the A1 baseline already reports self-intersecting non-adjacent pairs, §G). The Feix grasp taxonomy the spec cites (`src/spec.mjs:36`, `SOURCES.FEIX`, ≤5 cm aperture) is a *design target* for the future hand, not a delivered grip.

## G. Remaining defects, disclosed (not hidden)

| Defect | Measured | Interpretation |
| --- | --- | --- |
| Foldover faces | **89** faces whose normal opposes all three vertex normals (A1, both chars) | Inverted shading patches; will read as dark speckle under lighting. Unrepaired. |
| Self-intersection | **1907** intersecting non-adjacent pairs of 54927 tested (A); **1892** of 64423 (B) | Limb/trunk and digit overlaps at rest; grows under squat/fist. |
| Deep-squat volume loss | **−36.11 % LBS / −27.66 % DQS** | Hip/knee compression + interpenetration (§D). |
| CPU/GPU normal seam | possible under bone scale ≠ 1 | skinnormal has no inverse-transpose ([18.3](threejs-binding.md) §G). |
| **No render inspected** | — | Silhouette, moving highlights, crease believability all **UNVERIFIED** by the requester's instruction (CPU checks only). |

These are stated as of the reproduction run; none is claimed fixed.

## H. Exported in-memory description — the interface handed to Guides 19–21

> This section records the original v1 proposal. For Guides 19–21 convert the fields with the [rig mapping](../construction-integration.md) and use the [v2 schema](../interface-human-19-21.md).

The v1 proposal included the `CharacterSpec` (what the body *is*) plus the `PoseSample` format (how motion is *written back*), both defined verbatim in [legacy-interface-v1.md](../legacy-interface-v1.md). Field names below are from that contract as implemented by `src/spec.mjs` (VERIFIED).

### H.1 `CharacterSpec` — top-level fields (this package **supplies**)

```
version, seed, sex, height, massKg,
units { length:'m', mass:'kg', time:'s', angle:'rad', quaternion:'xyzw' },
frame { handedness:'right', up:[0,1,0], forward:[0,0,1], cameraLooksDown:'-Z local', gravity:[0,-9.81,0] },
transformOrder: 'scale, rotation(quaternion), translation',
measurements, landmarks, joints, optionalJoints, effectors, contacts, derived, notes, diagnostics
```

Per-entry sub-fields the motion package reads:

- `joints[id]` = `{ id, parent, restWorld:[x,y,z], localTranslation:[x,y,z] (metres in PARENT rest axes), localRotation:[x,y,z,w] (parent→this basis), axes:{x,y,z} (this basis in WORLD), axisY, child, limits, massFraction }`.
- `joints[id].limits` = `{ swing:[aX,aZ], twist:t, note }` — **radians**; the elliptical swing-cone half-angles + twist half-range that the IK stage clamps against (`joint-mechanics.md`).
- `contacts[effectorId]` = `{ effector, parentJoint, anchor:[x,y,z], unit:'m', space:'parent rest axes' }`, with `.R` mirrors generated by X-negation (`spec.mjs:335-348`). Effectors: `heel/ball/toe/palm` × `.L/.R`.
- `measurements[name]` = `{ value, unit, kind, src }`, `kind ∈ V|D|F|U` — the provenance tag a biomechanics consumer checks before trusting a segment length or mass fraction (`derived.hipCentreOffsets.mae`, `notes.landmarkUncertainty`).
- `massFraction` per joint (sum ≈ segment-mass split, `src/spec.mjs:263-285`) — what Guide 20 consumes for inverse-dynamics / ground-reaction estimates.

JSON-safety measured: `JSON.stringify → JSON.parse` succeeds at **21174 bytes** (A) / **21361 bytes** (B) (`out_acceptance.txt`, A4).

### H.2 `PoseSample` — original v1 response format

```
{ frame:int, time:number,
  rootWorld: { translation:[x,y,z], rotation:[x,y,z,w], scale:[1,1,1] },
  joints: { "<id>": { rotation:[x,y,z,w], translation?: [x,y,z] } },   // rotation = REST DELTA, not absolute
  activeContacts: [ { effector, support, anchorInSupportSpace:[x,y,z],
                      orientationOffset:[x,y,z,w], weight:0..1,
                      startFrame:int, endFrame:int } ],                 // half-open [start,end)
  residuals: { contactDrift:m, jointLimitViolation:rad, reachError:m } }
```

Consumer contract points this study enforces: `joints[id].rotation` is a **delta** composed by `quatMul(rest, delta)` (`src/rig.mjs:334`) — empty deltas reproduce the bind (identity 6.714e-8 m); `root` carries trajectory and `pelvis` carries pose, so applying the trajectory a second time to the pelvis would double-count translation ([v1 interface](../legacy-interface-v1.md) §2); contacts live in **support space**, never world, so a planted foot stays planted across root motion; frame indices are integers in `[0, N)` with `time = frame / fps` at 30 fps and a **separate** fractional-time evaluator for shutter sampling, 1/120 s tick where dynamics apply.

Proposed v1 consumers and their original field names

| Consumer | Fields it pulls | Why |
| --- | --- | --- |
| Guide 19 — full-body IK | `joints[*].limits`, `contacts`/`activeContacts`, current rest-delta rotations, `frame`/`time` | clamp the solve; hit world effector targets derived from support anchors |
| Guide 20 — biomechanics | `massFraction`, `measurements` (segment lengths), `derived` (hip centres, joint lines), `units.mass` | segment inertias, joint moments |
| Guide 21 — locomotion | `contacts`/`effectors`, `activeContacts` half-open ranges, `residuals.contactDrift`, `landmarks` (heel/toe), the bound `SkinnedMesh` region/ring record | foot plant/roll-off timing, sole-vertex identification |

This package writes **no motion**, so it claims no solve order on the motion package's behalf ([v1 interface](../legacy-interface-v1.md) §7).

## I. Local contents / reading path

`buildCharacterSpec → buildHumanBody → skeletonFromSpec → generateWeights → BufferGeometry{position,skinIndex,skinWeight} → SkinnedMesh → Skeleton(atRest) → bind → (normalizeSkinWeights)` — then pose with rest-delta rotations, measure with `getVertexPosition` (never `applyBoneTransform` on a fresh vector), repair with a procedural corrective, export the spec + contact table.

## Extraction quick reference

- **Executed**: A2 ledger (§C), A3 sweep + DQS comparison (§D), A3b corrective ring 51.2 %→68.3 % (§E), A4 marker residuals + JSON byte counts (§H.1).
- **Partially satisfied**: one-bone rotation test — 0 qualifying vertices ([18.3](threejs-binding.md) §K.3).
- **Not implemented / NOT-FOUND**: fist (no per-phalanx bones; both fixes [custom], neither shipped); dual-quaternion GPU skin, FABRIK, pose-space addon — none in r187 ([18.3](threejs-binding.md) §M, [18.7](retargeting.md) §F).
- **UNVERIFIED**: every visual property. No rendered frame was inspected; `−36.11 %` squat volume, 89 foldovers, and the self-intersection counts are open defects. Numbers are diagnostics, not proof of form.

## <a id="reproducing"></a>Reproducing the numbers (disclosure)

`node tests/acceptance.mjs` (workspace `D:\spare folder\_scratch_h1418`) reproduces `out_acceptance.txt`. Where the requesting brief listed different figures, this study used the **reproduced** value:

| Metric | Brief | **Reproduced (used above)** |
| --- | --- | --- |
| A2 char A influences / 1-infl / 4-infl | 2.977 / 126 / 641 | 2.973 / 122 / 640 |
| A2 rest-skin mean (A) / bounding radius | 2.042e-8 / 0.9126 | 2.036e-8 / 0.9120 |
| A3 arm-lift Δvol | +0.82 % | +0.79 % |
| A3 elbow-bend / bend+twist Δvol | −0.65 / −1.12 % | −0.63 / −1.09 % |
| A3 deep-squat Δvol / worst stretch | −40.46 % / 1017.8 % | **−36.11 % / 1054.9 %** |
| A3 heel-lift Δvol / stretch / max\|LBS−DQS\| | −0.71 / 55.6 / 0.00350 | −0.66 / 67.5 / 0.00328 |
| A3 asymmetric-reach Δvol | −2.27 % | −2.12 % |

All A3b corrective, ring-area (174.6 / 51.2 / 47.5 %), A4 marker-residual, A4 transfer (1.1906/1.0621 m, ratio 0.892), and mirrored-weight (0.5357→0.06094) values matched the brief exactly. The single-bone trap figure is the `tests/acceptance.mjs:81-83` comment value (**1.8 m**), and the `invertRigid` `−R·t` vs `−Rᵀ·t` bug figure is the `src/rig.mjs:350-355` comment value (**0.27 m at the clavicle**, fixed to 6.714e-8 m in the empty-pose identity).
