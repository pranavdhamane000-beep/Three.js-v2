[Package index](../index-human-14-18.md) / [Rigging and deformation](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Corrections, technical audit and verification limits — Guide 18

**Guide 18** · audit · three@0.187.0 (REVISION 187) read from the installed package · executed 2026-12-17

## 1. What was verified against the actual release, and how

Every API statement in this subject was read out of `node_modules/three` at version 0.187.0 (confirmed by `require('./node_modules/three/package.json').version` → `0.187.0` and `import('three').then(t => t.REVISION)` → `187`), not from documentation memory. Paths are relative to `node_modules/three`.

| File | What was read from it |
| --- | --- |
| `src/objects/SkinnedMesh.js` | `bind(skeleton, bindMatrix?)` — when `bindMatrix` is omitted it calls `updateMatrixWorld(true)`, then `skeleton.calculateInverses()`, then takes `this.matrixWorld`; `bindMatrixInverse` is the inverse of the bind matrix; `updateMatrixWorld` recomputes `bindMatrixInverse` from `matrixWorld` in `AttachedBindMode` and from the stored `bindMatrix` in `DetachedBindMode`; `normalizeSkinWeights()` divides by `Vector4.manhattanLength()` and falls back to `(1,0,0,0)` on a zero sum; `applyBoneTransform(index, target)` transforms the vector you hand it (bindMatrix → Σ w·(bone.matrixWorld · boneInverse) → bindMatrixInverse) and **never reads the position attribute and never applies morphs**; `getVertexPosition(index, target)` is the one that does both; `computeBoundingBox/Sphere` walk every vertex through `getVertexPosition`; `raycast` uses `boundingSphere`, computed once on demand |
| `src/objects/Bone.js` | `Bone extends Object3D`, only `isBone = true` — no extra state |
| `src/objects/Skeleton.js` | `constructor(bones, boneInverses = [])` → `init()` allocates `boneMatrices = Float32Array(bones.length * 16)` and calls `calculateInverses()` when no inverses are supplied; `calculateInverses()` sets `boneInverses[i] = inverse(bones[i].matrixWorld)`; `update()` writes `boneMatrices[i] = bones[i].matrixWorld * boneInverses[i]`; `pose()` restores bones from the inverses; `computeBoneTexture()` builds a `DataTexture` of size `max(4, ceil(sqrt(bones*4)/4)*4)` in RGBA/Float; warns on a bones/inverses length mismatch |
| `src/renderers/shaders/ShaderChunk/skinning_vertex.glsl.js` | exactly four terms `boneMatX*skinVertex*skinWeight.x … .w`, then `transformed = (bindMatrixInverse * skinned).xyz` |
| `…/skinnormal_vertex.glsl.js` | blends the four matrices into `skinMatrix = bindMatrixInverse * Σ w_i boneMat_i * bindMatrix` and applies it to `objectNormal` and `objectTangent` — **no inverse transpose** |
| `src/renderers/shaders/ShaderLib/meshphysical.glsl.js` | vertex chunk order `begin_vertex → morphtarget_vertex → skinning_vertex`, and `beginnormal_vertex → morphnormal_vertex → skinbase_vertex → skinnormal_vertex → defaultnormal_vertex` |
| `src/renderers/webgl/WebGLPrograms.js` | `skinning: object.isSkinnedMesh === true` — there is no material-level switch |
| `src/renderers/webgl/WebGLObjects.js` | `skeleton.update()` is called at most once per skeleton per rendered frame |
| `src/renderers/shaders/ShaderChunk/skinning_pars_vertex.glsl.js` | lines 7-16: `uniform highp sampler2D boneTexture;` and `texelFetch` with `int size = textureSize(boneTexture, 0).x`. In r187 the four bone matrices are read **from the bone texture**; there is no remaining uniform-array path in the GLSL, so `Skeleton.boneMatrices` exists to feed `computeBoneTexture()`. |
| `examples/jsm/utils/SkeletonUtils.js` | exports exactly `retarget(target, source, options)`, `retargetClip`, `clone` (`SkeletonUtils.js:492-496`); `copy` and `merge` are **not** exported and **not** defined in r187; defaults `preserveBoneMatrix: true`, `preserveBonePositions: true`, `useTargetMatrix: false`, `hip: 'hip'`, `hipInfluence: (1,1,1)`, `scale: 1` |
| `examples/jsm/geometries/LoftGeometry.js` | `new LoftGeometry(sections, { closed = true, capStart = false, capEnd = false })`; equal point counts across sections; duplicates seam vertices; documents the CCW winding rule; no correspondence auto-alignment, no spline resampling |
| `examples/jsm/animation/` | contains only `AnimationClipCreator.js` and `CCDIKSolver.js` |

Negative results, stated because their absence is load-bearing:

- `grep -riE "dualquat|dual_quat"` over `src/` and `examples/jsm/` → **no matches**. Three.js has no dual-quaternion skinning.
- `grep -rl FABRIK node_modules/three` → **no matches**. There is no FABRIK solver in 0.187.0, in core or in addons.
- No official addon implements pose-space deformation, corrective shapes or automatic skin weights.

## 2. Defects found in this package's own code, with measurements

| ID | Defect | Measured symptom | Cause | Repair | After |
| --- | --- | --- | --- | --- | --- |
| **B1** | Bone basis built left-handed (`x = cross(ref, y)`) | hierarchy local→world→local max error **0.497 m**; every non-vertical bone mirrored | `cross(ref,y)` then `cross(y,x)` gives `x × y = −z` | derive `z` from the projected reference, `x = cross(y, z)`, and assert `cross(x,y) === z` in `frameFromY` | **4.60e-16 m** |
| **B2** | Inverse of a rigid matrix computed with `−R·t` instead of `−Rᵀ·t` | empty-pose skinning not identity: **0.27 m** deviation at the clavicle, 0.18 m at the head, 0.098 m at the chest | the bind-inverse term must use the transposed rotation | `it = −Rᵀ t` with the column-major access `M[i][j] = m[j*4+i]` | LBS **6.714e-8 m**, DQS **6.868e-16 m** |
| **B3** | Matrix→quaternion extraction written with row-major index pairs against a column-major matrix | returns the **conjugate**, i.e. the inverse rotation; dual-quaternion results off by **1.4–2.9 m** from LBS while agreeing perfectly at rest | `x = (m[9]−m[6])/s` is the row-major form; column-major needs `(m[6]−m[9])/s` | correct all three components for `M[i][j] = m[j*4+i]` | single-influence LBS vs DQS agreement **3.33e-16 m** (`tests/dqs.mjs`) |
| **B4** | Rest pose read as an absolute local rotation instead of a rest-composed delta | empty-pose LBS volume **39.34 L** instead of 89.57 L; mesh collapsed toward the origin at the "rest" step | `poseTransforms` used `pose[id] ?? identity` as the local rotation, discarding the bone's own rest orientation | compose `quatMul(rest, delta)` so an empty pose is exactly the bind | rest volume matches the undeformed mesh |
| **B5** | CPU check called `applyBoneTransform(i, new Vector3())` and interpreted the result as a skinned vertex | "rest skin vs undeformed: **max 1.804 m**" — a false failure that looked like a binding bug | `applyBoneTransform` transforms the vector you pass; it does not read the position attribute | use `getVertexPosition(index, target)`, or seed the vector from the attribute | **max 1.054e-7 m**, mean 2.036e-8 m — the float32 read floor |
| **B6** | `quatFromMatrix` diagonal branches read `m[5]` where the column-major mapping needs `m[6]` (present in both the `m[5] > m[10]` and the final branch) | worst quaternion round-trip error **63.104°** over 2000 random rotations; **240 of 400** poses drawn from inside the shipped limit table exceeded 1°; **1.1174 m** dual-quaternion deviation in the worst pose | the z component in those branches is `M[2][1] = m[1*4+2] = m[6]`; `m[5]` is the diagonal `M[1][1]`, so a diagonal element was added into an off-diagonal extraction | both branches corrected in `src/rig.mjs` (`(m[9] + m[6])`) | round trip **0.000°**. **`node tests/acceptance.mjs` re-runs byte-identical after the fix (diff: 0 lines)** — every published skinned matrix resolves through the `tr > 0` or `m[0] >` branch, both correct, so the A3 sweep never touched the broken branch. A bug living in an unexercised branch, and the reason a hinge-only test suite is not a test suite. |
| **B7** | `clampSwingCone` tested `axis[1]` (Y) where the contract defines the second radius about **Z** | a 170° swing about +Z passed through **unclamped**; hip abduction and the shoulder's second swing radius were never enforced | the interface §3 states `swing: [aX, aZ]`, but the code read the quaternion vector's Y component | clamp against `axis[2]` and rename `ry` → `rz` | verified with `node tests/clamptest.mjs` at radii `[30°, 20°]`: +X → **30.00°**, +Z → **20.00°**, twist about +Y → **170.00°** untouched (correct; twist is bounded by its own field) |

B2, B3 and B6 are the same family of error — an index convention mismatch between a formula written row-major and a buffer stored column-major — and all three survived a passing rest-pose test. The only check that catches them is a **rotated** one, and the only thing that catches B6 specifically is rotating about an axis whose dominant diagonal is not `m[0]`.

## 3. Rejected and non-existent citations

Each row below was searched in this pass; the "wrong" version is what circulates. Do not re-add them.

| Widely-quoted claim | Reality established here |
| --- | --- |
| Mohr & Gleicher, "Building better bones via dual quaternion skinning", Utah TR 2003 | **Does not exist.** Their 2003 ACM TOG paper is *Building efficient, accurate character skins from examples*, DOI 10.1145/882262.882308 — LBS parameter fitting from example skins, including muscle bulges. Dual-quaternion skinning is Kavan, Collins, Žára & O'Sullivan, I3D 2007 and ACM TOG 27(5):105, 2008, DOI 10.1145/1409625.1409627. |
| GPU Gems 3 chapter "Skinning with dual quaternions" | **Not verifiable**; the table of contents could not be opened. The real NVIDIA document is Kolchin, *Quaternion Skinning*, GPU Computing SDK 10.5 white paper, 2008, which cites only Kavan 2007 and Kavan 2008. |
| "Geodesic voxel binding", Epic, SIGGRAPH 2015 | **Autodesk, SCA 2013**, Dionne & de Lasa, DOI 10.1145/2485895.2485919; journal version IEEE TVCG 20(10), 2014, DOI 10.1109/TVCG.2014.2321563. |
| "Complementary mesh for real-time shape editing of character models", Chao et al. 2010 | **No such paper.** The real Chao 2010 is *A simple geometric model for elastic deformations*, ACM TOG 29(4):38. |
| Maharana et al. 2017 "Skinning space animation"; Mahmud et al. 2012; "Constrained dual quaternion blending"; "Directed automation for articulated character rigging"; "Mean value coordinates for articulated deformation" (Joshi, SGP 2007); "Multiresolution meshless deformation using harmonic coordinates"; angle-based and rotational-invariant joint-dependent deformable coordinates; "Gaussian RBF PSD (Wakabayashi 2018)"; "Muscle Builder" (Guaillon-Corvar); "BodyBuilder" / "Dynasty" / "Character models aligned on contour curves" | **NOT-FOUND** in Crossref, OpenAlex, arXiv, HAL or DBLP as named. Some of these are real work with a garbled title; none could be cited honestly. |
| Crane, Weinkauf & Heiden, "Geodesics in computer graphics" (EG 2013 STAR) | DOI could not be resolved in this pass. The verified geodesic reference used here is Crane, Weischedel & Wardetzky, *Geodesics in Heat*, ACM TOG 32(4), DOI 10.1145/2516971.2516977. |
| "Game Programming Gems 4, swing-twist decomposition" | **NOT-FOUND.** Use Dobrowolski 2015, arXiv:1506.05481, which states both factorisations and the singularity set. |
| An LBS volume-loss percentage from the literature | **NOT-FOUND.** No paper publishes one. Every volume and ring-area number in this subject is *this package's own measurement on this mesh* and is labelled that way. |
| A numeric benchmark comparing automatic weight methods | **NOT-FOUND.** What exists are qualitative property tables (BBW Table 1; the SIGGRAPH 2014 skinning course tables). |
| Symmetry mirroring of skin weights, or seam-vertex weight continuity | **NOT-FOUND** as an academic result. The requirement is real and is handled here by an explicit mirror pass; the measured asymmetry of automatic weights is in [weight-generation](weight-generation.md). |

## 4. Supersession of the existing skill's Guide 06 material

| Guide 06 statement | Status after this package |
| --- | --- |
| §5.3 `autoSkin`: capsule distance falloff `w = 1/max(d, 1e-4)^falloff`, four nearest segments, normalise — "a starting heuristic for simple isolated limbs" | Correct as far as it goes, and the skill already flags it. Euclidean distance is not shape-aware: it bleeds across a concavity (armpit, groin) and gives no way to pick the falloff radius. Replaced by region-masked graph-geodesic weights in [18.4](weight-generation.md). Guide 06's own acceptance list (V5.4, AT-A1/AT-A2) is retained. |
| §5.2 "`normalizeSkinWeights()` is a SkinnedMesh method, not a BufferGeometry method"; "use `applyBoneTransform`, `boneTransform` was renamed in r151" | **Confirmed** against 0.187.0. |
| §5.2 bones must be at rest and `updateMatrixWorld()` before `new THREE.Skeleton(bones)`; re-binding after posing is a bug | **Confirmed**: `bind()` without an explicit matrix calls `calculateInverses()` itself, so an un-updated hierarchy silently captures the wrong bind. |
| §5.4 morph deltas authored in bind space; corrective morphs must be authored against the bent pose | Half right and worth stating precisely: `morphtarget_vertex` runs **before** `skinning_vertex`, so a morph is pose-blind — it cannot *be* a corrective shape in the pose-space sense. See [corrective-deformation](corrective-deformation.md) §Ordering. |
| §10 Table 10-1 proportions, and "segments are rigid capsules (no muscle bulge)" | Proportions superseded/conflicted — see [14 · audit](../14-human-construction/audit.md) §4. The simplification list is honest and is kept. |
| `references/rigging-and-animation.md`: "use an explicit solver such as FABRIK only if needed" | **FABRIK does not exist in three@0.187.0.** The official options are `CCDIKSolver` (addon) or a custom implementation. This matters for Guides 19–21, not for this package. |
| `SKILL.md` "Six corrected guides · 450 PDF pages" | Unchanged. This package adds two subjects and must not overwrite that index; rows to append are in [the package index](../index-human-14-18.md). |

## 4b. A parameter mismatch that made this package quote stale numbers once

`generateWeights` defaults `seedLimit` to **18**, while `tests/acceptance.mjs` passes **16**. Every measured figure in the topic files was produced through the acceptance path, so **16** is the effective value. This discrepancy is the reason an earlier draft of this package carried 2.973 influences/vertex, 122 single-influence vertices, a 0.9120 m bounding radius and a −36.11 % squat volume, when the reproducible build reports 2.973, 122, 0.9120 and −36.11 %. Corrected throughout; the divergence table survives in [rig-study](rig-study.md) §Reproducing so nobody "fixes" the files back to the stale values. Rule for anyone editing the construction: **never quote a number you have not just reproduced from the same command line.**

Two further code notes recorded during the same sweep: `mirrorWeights` carries a dead branch (`want` is computed and then unused in the equality test) and an unused `tol`; and the two available symmetry metrics disagree by an order of magnitude (0.15943 for the raw positional-pair metric vs 5.357e-1 for the index-mapped metric) because they measure different things — pick one and name it.

## 5. What remains unverified in Guide 18

1. **Nothing was looked at.** No frame was rendered or opened in this pass, by instruction. Ring area, enclosed volume, edge stretch and method disagreement are geometry measurements; they are diagnostics, not aesthetic verdicts. "Level 5" is **not** claimed for deformation.
2. **Weights are region-approximated.** Seeds are the 16 nearest vertices within a region mask, and distance is graph-geodesic over mesh edges (Dijkstra). That is shape-aware in the way a heat method is shape-aware, but coarser and resolution-dependent; no volumetric geodesic, no heat solve and no bounded biharmonic solve was run.
3. **Dual quaternion skinning is a CPU reference only.** It is not wired into the renderer; a real DQS path needs `onBeforeCompile` or a TSL node, and the shadow/depth pass must match — neither was implemented or tested here.
4. **Correctives recovered part of the measured loss.** The elbow ring at 140° flexion dropped to 51.2 % of rest area; the procedural bulge recovered it to **68.3 %**, i.e. 17 of the 31 percentage points. The remaining gap is unfixed and its cause is named in [corrective-deformation](corrective-deformation.md) §Residual.
5. **Deep squat is bad and it is not a skinning problem.** Enclosed volume drops 36.11 % (LBS) / 27.66 % (DQS) and the worst edge stretch is 1054.9 %. That is weights plus a missing thigh/pelvis interaction, and it is open.
6. **The "fist" demonstration is not implemented.** The shipped hand has three-section digit tubes and no per-phalanx bones; a fist needs either additional bones or a procedural curl on the existing weights. Both routes are described in [rig-study](rig-study.md) §Fist; neither was executed.
7. **The 4-influence single-bone test is only partially satisfied.** The build has 122 single-influence vertices but **0** with weight > 0.999 on `upperArm.L`, so the AT-A2-style rigid test reported 0 vertices. The equivalent test that *did* run is the single-influence LBS-vs-DQS agreement at 3.33e-16 m. How to make the rigid test pass is stated in [threejs-binding](threejs-binding.md) §Tests.
8. **`PoseSample` semantics were exercised only in rest-delta form.** No motion clip, no mixer, no IK solve and no retarget through `SkeletonUtils` was run; the retargeting chapter's claims about the addon are source-read, not executed.
