[Package index](../index-human-14-18.md) · [Coverage](../coverage-human-14-18.md) · [Archived v1](../legacy-interface-v1.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# 18 · Skeletal rigging and anatomical deformation

**Guide 18** · 8 topics · three@0.187.0 (r187) verified from installed source · binds the Guide 14 body and deforms it

> **Correction check.** Several citations that circulate for this subject do not exist, and three of them were re-checked in this pass: "Mohr & Gleicher — *Building better bones via dual quaternion skinning*" (their 2003 ACM TOG paper is about fitting skins from examples, not dual quaternions), "geodesic voxel binding at SIGGRAPH 2015 by Epic" (it is Autodesk, SCA 2013), and "GPU Gems 3, skinning with dual quaternions" (not verifiable; the real NVIDIA white paper is Kolchin 2008). Full list in [audit](audit.md) §Rejected citations and in [sources.md](sources.md). Dual-quaternion skinning is Kavan et al. 2007/2008.

> **API warning.** Three.js r187 implements **linear blend skinning only**, with exactly four influences, in `src/renderers/shaders/ShaderChunk/skinning_vertex.glsl.js`. There is no dual-quaternion path and no corrective-shape path in core or addons; a search for `dualquat`/`dual_quat` across `src/` and `examples/jsm/` returns nothing. Anything in this subject beyond LBS is a custom implementation, and each chapter labels it as such.

## Topics

| Topic | Read when | Prerequisites | Key equations / algorithms | Related | Worked example | Validation |
| --- | --- | --- | --- | --- | --- | --- |
| [18.1 skeleton-and-spaces](skeleton-and-spaces.md) | bone axes are mirrored, roll is wrong, or the hierarchy does not reproduce the landmarks | [14.1](../14-human-construction/measurements.md), [v1 interface](../legacy-interface-v1.md) | `v_world = Σ w_k (M_k B_k⁻¹) v`; basis derivation `x = cross(y,z)`; quaternion `[x,y,z,w]` | [18.3](threejs-binding.md) | Parent + child transform worked numerically from the shipped spec; round-trip error 4.44e-16 m | Executed: right-handedness assertion, hierarchy round trip |
| [18.2 joint-mechanics](joint-mechanics.md) | you need real ranges and axes, or a joint bends the wrong way | 18.1 | ISB joint coordinate sequences; swing–twist decomposition (two orderings); elliptical reach cone | [14.6](../14-human-construction/limbs.md), [18.7](retargeting.md) | The shipped limits table, per-row source, with clinical vs population-mean distinction | Executed: swing–twist example, both factorisations |
| [18.3 threejs-binding](threejs-binding.md) | the mesh will not bind, is glued to the bind pose, or raycasts wrong | 18.1 | `bind` / `calculateInverses` / `update` order; `bindMatrixInverse` per bind mode; chunk order | [18.5](skinning-methods.md), [14.8](../14-human-construction/topology-and-surface.md) | Rest identity, one-bone rotation, transformed-mesh tests — all run against 0.187.0 | Executed: 1.054e-7 m max rest deviation |
| [18.4 weight-generation](weight-generation.md) | weighting is slow, the armpit leaks, seams split, or left and right disagree | 18.1, [14.5](../14-human-construction/torso-and-junctions.md) | Region-masked Dijkstra graph geodesic; `w = 1/max(d,d0)^p`; pruning to 4; L1 normalisation; bounded biharmonic QP | [18.6](corrective-deformation.md), [14.8](../14-human-construction/topology-and-surface.md) | A vertex's weights worked before and after pruning, with the raw distances | Executed: sums in [0.99999996, 1.00000004], 0 invalid, 0 unused bones |
| [18.5 skinning-methods](skinning-methods.md) | the elbow collapses, the forearm candy-wraps, or the joint bulges | 18.3, 18.4 | LBS collapse proof; dual quaternion blend, antipodal alignment; normals without inverse-transpose | [18.6](corrective-deformation.md) | Same forearm twist and elbow bend under both methods, measured | Executed: elbow ring area 51.2 % LBS vs 114.8 % DQS at 140° |
| [18.6 corrective-deformation](corrective-deformation.md) | a pose looks wrong in a way the skeleton cannot express | 18.4, 18.5 | Pose space deformation, Gaussian RBF `d̂(x)=Σ w_k φ(‖x-x_k‖)`; procedural bulge and skin-slide deltas; deformation order | [14.8](../14-human-construction/topology-and-surface.md) | Generating elbow-fold and bulge deltas without sculpting anything | Executed: ring area 51.2 % → 68.3 % with the procedural corrective |
| [18.7 retargeting](retargeting.md) | one animation must drive two bodies of different proportions | [14.9](../14-human-construction/construction-study.md), 18.1 | Local rotations are scale-invariant; root translation is not; contact anchors stay in support space | [v1 interface](../legacy-interface-v1.md), [18.4](weight-generation.md) | The same pose on character A and B, with the reach difference measured | Executed: 1.1906 m vs 1.0621 m from `clavicle.L` (ratio 0.892) |
| [18.8 rig-study](rig-study.md) | you want the whole bound character and the acceptance ledger | all of 18, [14.9](../14-human-construction/construction-study.md) | Initialisation order; the pose demonstrations; the exported spec and markers | [coverage](../coverage-human-14-18.md) | Rest, arm lift, elbow bend, forearm twist, fist, deep squat, heel lift, asymmetric reach | Executed: the A2/A3/A4 tables, plus what the numbers do **not** prove |

## Supporting files

| File | Contents |
| --- | --- |
| [sources.md](sources.md) | Bibliography with DOI/URL, section and supported claim; the exact `node_modules/three` files read; licence notes; the NOT-FOUND and rejected-citation lists. |
| [audit.md](audit.md) | Verification method per claim, executed commands, the bugs this build found and how the tests caught them, supersessions of the old capsule rig, and what is unverified. |
| [diagnosis.md](diagnosis.md) | Symptom → likely cause → diagnostic → repair → retest, for binding and deformation faults. |

## Lookup terms

rig, skeleton, bones, bind, binding, skin, skinning, weights, weight painting, skinIndex, skinWeight, `THREE.Bone`, `THREE.Skeleton`, `THREE.SkinnedMesh`, `boneInverses`, `boneMatrices`, `bindMatrix`, `bindMode`, `Attached`, `Detached`, `normalizeSkinWeights`, `applyBoneTransform`, `getVertexPosition`, `updateMatrixWorld`, `computeBoneTexture`, `SkeletonUtils`, `retarget`, `CCDIKSolver`, FABRIK, IK, joint limits, cone, swing, twist, quaternion, dual quaternion, LBS, DQS, candy wrapper, sugar cane, volume loss, bulge, collapse, corrective, blend shape, morph target, `morphAttributes`, `morphTargetsRelative`, pose space deformation, PSD, RBF, Shepard, heat method, geodesic, bounded biharmonic, armpit, groin, leakage, pruning, normalisation, retargeting, proportions, contact markers, heel, ball, toe, palm.

## Reading notes

- The three.js facts in this subject were read from the installed `three@0.187.0` package (`REVISION 187`), not from documentation memory. Where a claim depends on a file, the path is given as read from `node_modules/three`.
- CPU skinning in [18.5](skinning-methods.md) is a **reference implementation used to measure error**. The renderer never runs it: `USE_SKINNING` is derived from `object.isSkinnedMesh` and the GPU path is authoritative. Do not read the CPU code as a three.js feature.
- Deformation quality is stated as measured geometry (ring area, enclosed volume, edge stretch, method disagreement). **Nothing in this subject was inspected as a rendered image in this pass**, so every visual claim is labelled as an expectation. [audit](audit.md) §Unverified carries the list.
