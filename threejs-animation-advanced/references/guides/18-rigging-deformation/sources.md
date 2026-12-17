[Package index](../index-human-14-18.md) / [Rigging and deformation](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Sources, provenance, corrections and licences — Guide 18

**Guide 18** · Supporting file · three@0.187.0 (r187) verified from the installed package

> **Read when** you need to check whether a claim in [18.4](weight-generation.md), [18.5](skinning-methods.md) or [18.6](corrective-deformation.md) is sourced, derived, defaulted or unsourced; when you need the exact `node_modules/three` file a claim came from; or before you cite anything from this subject elsewhere.

Every entry below carries: **what it supports**, the section/equation opened, a provenance tag, and a licence note. Provenance vocabulary as used across Guide 18:

| Tag | Meaning |
| --- | --- |
| **VERIFIED** | the source was opened and the transcribed formula, value or quotation was read in it |
| **DERIVED** | arithmetic on VERIFIED values, with the derivation shown at the point of use |
| **DEFAULT** | an engineering choice made in this build; no external authority |
| **REPORTED** | existence or a claim known through a secondary bibliography; the source was **not** opened |
| **NOT-FOUND** | searched for and could not be established; do not cite |

---

## 1. Bibliography

### Skinning methods

**[S1] Lander, J. (1998).** *Skin Them Bones: Game Programming for the Web Generation.* Game Developer Magazine, May 1998, pp. 11–16. Companion article: *Over My Dead, Polygonal Body*, Game Developer, October 1999, pp. 17–22.
- **Supports:** the canonical statement of linear blend skinning, $v = \sum_i w_i C_{ji}\,v$, and the practical four-influence budget in shipped game rigs.
- **Provenance:** **VERIFIED as the canonical LBS statement** (widely and consistently attributed); **no DOI exists** for the magazine articles, and **no peer-reviewed "first LBS paper" exists** — do not cite one.
- **Licence:** copyrighted magazine article, publisher successor chain (Game Developer / UBM TechWeb → Future US). No open-access copy known. Linking and short quotation with attribution; do not redistribute a PDF.

**[S2] Magnenat-Thalmann, N., et al. (1988).** *Joint-dependent local deformations for hand animation and object grasping.* Graphics Interface '88, pp. 26–33.
- **Supports:** the joint-dependent-local-deformation (JDD) family — pose-dependent shaping driven by joint angles, i.e. the ancestor of the corrective approach in [18.6](corrective-deformation.md).
- **Provenance:** cited as the JDD origin with the author list abbreviated exactly as supplied to this build; **the full author list was not independently re-derived**, and the specific equations were **not re-transcribed in this pass** → **REPORTED** for any formula use.
- **Licence:** conference proceedings, Graphics Interface / Canadian Advanced Research Institute. No DOI supplied by the reference list; linking only.

**[S3] Kavan, L., Collins, C., Žára, J., O'Sullivan, C. (2007).** *Skinning with Dual Quaternions.* I3D 2007, pp. 39–46. Journal version: **(2008)** *Geometric skinning with approximate dual quaternion blending*, ACM TOG 27(5):105, **DOI 10.1145/1409625.1409627**.
- **Supports:** everything dual-quaternion in [18.5](skinning-methods.md) §C.4. **VERIFIED transcriptions:**
  - $\mathrm{DLB}(\hat w; \hat q_1 \dots \hat q_n) = \dfrac{\sum_i \hat w_i \hat q_i}{\lVert \sum_i \hat w_i \hat q_i \rVert}$ — Eq. 11/15, Algorithm 1;
  - dual angle $\hat\theta = \theta_0 + \varepsilon\theta$;
  - $\lVert \hat q \rVert = \lVert q_0 \rVert$, therefore **full dual normalisation is unnecessary**;
  - antipodal alignment Eq. (16) with **Algorithm 2** ($s_1 = 0$; $s_i = 0$ if $\langle q_{j1}, q_{ji}\rangle \ge 0$ else $s_i = 1$) and **Lemma 5**;
  - **convex weights are not required** — DLB is homogeneous of degree 0 in $w$, so negative weights are admissible;
  - DQS is **rigid-only**; non-uniform scale needs the two-phase approach of §4.2;
  - bending under DQS produces *"somewhat unnatural bulging"*, twisting works well;
  - **corkscrew / multi-revolution fails for both LBS and DQS**;
  - §2.2, where differential blending ([S15]) is described as fixing the corkscrew for both LBS and DHS.
- **Deviation recorded in this build:** the CPU reference in `src/rig.mjs` aligns each quaternion to the **running blend sum**, not to the first influence as Algorithm 2 specifies; identical at ≤2 influences, unverified beyond. Documented in [18.5](skinning-methods.md) §C.4.
- **Licence:** ACM © 2008. ACM Translator/Letter permissions apply; cite the DOI, link to `https://dl.acm.org/doi/10.1145/1409625.1409627`, do not redistribute the accepted manuscript unless the ACM open lane applies. Author preprint pages exist for the conference version; equations above were read from an accessible copy.

**[S6] Kolchin, P. (2008).** *Quaternion Skinning.* NVIDIA GPU Computing SDK 10.5 white paper.
- **Supports:** the real, verifiable NVIDIA implementation write-up for DQS on the GPU — the engineering half of [18.5](skinning-methods.md) §D.5.
- **Provenance:** **VERIFIED as the correct NVIDIA document**; the frequently cited *"GPU Gems 3, chapter on dual-quaternion skinning"* **does not exist** (§3 below).
- **Licence:** NVIDIA white paper; NVIDIA's public-content terms, historically "for use in products/technical articles with attribution". Treat as reference-only: **implementation described, not copied**.

**[S15] Differential blending (fixing the corkscrew for LBS and DHS).**
- **Supports:** the statement that the corkscrew failure of both methods is addressed by a higher-order blending scheme.
- **Provenance:** **REPORTED / NOT VERIFIED.** Known to this build only through Kavan et al. 2008 §2.2. The primary reference was **not independently confirmed** and its exact author list/title/year could not be established in this pass, so **it is not used for any quantitative claim anywhere in Guide 18**. Do not upgrade this to a citation without opening it.

**[S16] Bloom, D., Blow, J., Muratori, G. (2004).** *Interpolating Rotations: It's Complicated* (log-matrix blending; circulated as `lcot_errors.pdf`).
- **Supports:** the limit on log-matrix blending — **not robust beyond roughly 90° of twist or bend because the matrix logarithm's inverse is non-injective** [18.5](skinning-methods.md) §C.6.
- **Provenance:** **VERIFIED** for the non-injectivity limitation as summarised here; the paper is a technical report without a DOI.
- **Licence:** Microsoft Research technical report; MSR's publishing terms allow personal and classroom use with attribution. Not ACM/IEEE.

**[S17] Lee, D., Lin, M., Schiller, R., Peters, R., McLaughlin, T., Hanner, C. (2013).** *Enhanced Dual Quaternion Skinning for Production Use.* SIGGRAPH 2013 Talks, 9:1, **DOI 10.1145/2504459.2504470** (EA Frozen).
- **Supports:** the two-phase scale/shear separation; **compensating vs non-compensating joints**; support joints bound in phase 1 and unbound in phase 2 — [18.5](skinning-methods.md) §C.4/C.6.
- **Licence:** ACM © 2013, short talk. DOI citation and linking.

**[S18] Kim, M., Han, J. (2014).** *Bulging-free dual quaternion skinning.* Computers & Animation 25(3–4):323–331, **DOI 10.1002/cav.1604**.
- **Supports:** the existence of bulge-suppressing DQS variants — mentioned once, in [18.5](skinning-methods.md) §C.4, as an alternative to a contractive corrective.
- **Provenance:** **REPORTED — existence verified, content not opened.** No method detail, parameter or result from this paper is used anywhere in Guide 18.
- **Licence:** Wiley (John Wiley & Sons) copyright; no open licence. Cite by DOI only.

**[S20] Le, B., Hodgins, J. (2016).** *Fast and Accurate Skinning.* ACM TOG 35(4), art. 37, **DOI 10.1145/2897824.2925959**.
- **Supports:** the centres-of-rotation method, and — **VERIFIED, quoted as the mechanism** — that LBS "generates candy wrapper and joint collapsing because the linear blending produces shearing transformations that cause volume loss"; plus the authors' own limit: slight volume loss remains where a vertex is influenced by **more than two joints**, because no unique centre of rotation exists.
- **VERIFIED timings:** CoR precomputation **0.7–18.0 s**; Goliath, 39,158 vertices / 78,312 faces / 77 bones → **15.7 s** on an 8-core 2.40 GHz machine.
- **Cited in Guide 18 for mechanism only, never for a percentage.** No published paper states an LBS volume-loss percentage; ours are labelled as ours.
- **Licence:** ACM © 2016.

**[S22] Wang, R., Yang, S.J., Garfinkel, D., Krysl, P. (2015).** *Deformation bundling with skew-surface linear blend skinning (LSDi).* ACM TOG 34(4).
- **Provenance:** **REPORTED — existence verified via later bibliographies; content not opened.** Nothing in Guide 18 depends on it.
- **Licence:** ACM © 2015.

**[S1] note on terminology:** "DHS" appearing in [S3] §2.2 is *dual hierarchical skinning* from the same research line, not a three.js thing.

### Weight generation

**[S7] Baran, I., Popović, J. (2007).** *Automatic Rigging and Animation of 3D Characters.* ACM TOG 26(3) (SIGGRAPH 2007), **DOI 10.1145/1276377.1276467**.
- **Supports:** [18.4](weight-generation.md) §C.1 — the Laplacian automatic-rigging baseline and, importantly, its **documented limits**.
- **VERIFIED transcriptions:** Eq. (1) $-\Delta w_i + H w_i = H p_i$ with the discrete **surface** Laplacian (cotangent weights); $p_{ij} = 1$ if bone $i$ is nearest to vertex $j$; $H_{jj} = c/d(j)^2$ when the shortest vertex→bone segment lies **inside** the volume and $0$ otherwise; $c \approx 0.22$ (**Pinocchio** uses $c = 1$); summing Eq. (1) over $i$ **proves $\sum w = 1$ automatically**; timings on a 1.73 GHz Core Duo — **19,001 v → 12.6 s; 34,339 → 56.8 s; 56,856 → 77.1 s; mean 31.3 s; attachment alone 0.9–3.2 s**; limits — the mesh **must bound a connected volume**, thinnest limb ≈ **2 cells**, degree-2 joints (**knee/elbow**) often placed incorrectly, **material-oblivious**, hardest at the **hips and shoulder/neck**; **13 of 16** blind-test models rigged correctly.
- **Licence:** ACM © 2007.

**[S8] Jacobson, A., Baran, I., Kavan, L., Popović, J., Sorkine, O. (2011).** *Bounded Biharmonic Weights for Real-Time Deformations.* ACM TOG 30(4), art. 78, **DOI 10.1145/2010324.1964973**.
- **Supports:** [18.4](weight-generation.md) §C.1 — the strongest property set, and the reason it is not free.
- **VERIFIED:** the optimisation is a **quadratic program with bounds**, $\arg\min \sum_j \tfrac12\lVert\Delta w_j\rVert^2 dV$ s.t. $w_j|_{H_k} = \delta_{jk}$, linear on cage faces, $\sum_j w_j(p) = 1$, $0 \le w \le 1$ — **not a linear program**; it **needs a tet mesh** (Triangle / TetGen, "seconds") **and a sparse QP solver**; bind times on a 2.66 GHz Xeon — Armadillo 142,073 tets **12.087 s per handle**, Mouse 112,355 → **8.446 s**, Hand 51,263 → **3.127 s**, so ≈20 bones on a 50 k-vertex character is **minutes** (CPU-feasible as a one-time bake, not interactive); dropping the partition-of-unity constraint and normalising gives **~50× speedup** at mean absolute error **4.3e-3**, max **1.8e-1**; weights **lack linear precision**.
- **Licence:** ACM © 2011. Reference implementation (`bbw`) is public under an academic licence; **not used** by this build.

**[S9] Jacobson, A., Sorkine-Hornung, O. (2014).** *Skinning: Real-time Shape Deformation.* SIGGRAPH 2014 course notes, `skinning.org`.
- **Supports:** [18.4](weight-generation.md) §C.3/§C.4 — the critique of normalised inverse-distance (Shepard) weights: after normalisation *"the notion of farther becomes relative"*, all weights tend to $1/n$, the weights are **non-monotonic with local extrema between handles**, and the falloff exponent is a **crude control**; also the method-comparison tables organised by **bottleneck** (closed form / Dijkstra / Voronoi / linear solve / convex program) and by **property** (shape-aware, non-negative, monotonic, local, lagging, $C^1$).
- **Licence:** course notes, authors' public PDF; not a peer-reviewed proceedings paper — cite as course notes.

**[S10] Dionne, B., de Lasa, C. (2013).** *Geodesic Voxel Binding for Production Character Meshes.* Proc. SCA 2013, pp. 173–180, **DOI 10.1145/2485895.2485919**. Journal version: **Dionne & de Lasa (2014)**, IEEE TVCG 20(10), **DOI 10.1109/TVCG.2014.2321563**.
- **Supports:** [18.4](weight-generation.md) §C.1/§C.3 — handling degenerate, non-manifold, non-watertight and multi-component meshes by sparse voxelisation; the production rationale (it tolerates dirty art).
- **Provenance correction, VERIFIED:** this is **Autodesk, SCA 2013** — **not Epic, not SIGGRAPH 2015** (§3).
- **Licence:** ACM © 2013 / IEEE © 2014 for the journal version; two separate copyrights, cite the one you use.

**[S11] Crane, K., Weischedel, C., Wardetzky, M. (2013).** *Geodesics in Heat.* ACM TOG 32(4), **DOI 10.1145/2516971.2516977**.
- **Supports:** [18.4](weight-generation.md) §C.2 — the practical route to shape-aware geodesic distance without voxels or tetrahedralisation; the named upgrade path from this build's Dijkstra metric.
- **Provenance:** the algorithm was **not implemented in this build**; only the complexity/feasibility claim is used, so this is **VERIFIED for the existence and method, not for a measured cost on our mesh**.
- **Licence:** ACM © 2013. The authors' reference implementation is **MIT-licensed** (`skegg`), which is the cleanest legal route if a future revision replaces Dijkstra.

**[S12] Joshi, P., Meyer, M., DeRose, T., Green, B., Sanocki, T. (2007).** *Harmonic Coordinates for Character Articulation.* ACM TOG 26(3):71 (SIGGRAPH 2007).
- **Supports:** [18.4](weight-generation.md) §C.1, [18.6](corrective-deformation.md) §C.3 — meshless, cage-based coordinates; **requires a cage enclosing the shape**.
- **Licence:** ACM © 2007.

**[S4] Kavan, L., Sorkine, O. (2012).** *Elasticity-inspired deformers for character articulation.* ACM TOG 31(6), **DOI 10.1145/2366145.2366215**.
- **Supports:** [18.5](skinning-methods.md) §C.4/§C.6 — the swing–twist deformer that composes an **SLERP'd twist** with a **linearly blended swing**; the "cheaper middle ground" option that is neither LBS nor DQS.
- **Licence:** ACM © 2012.

### Corrective deformation

**[S13] Lewis, J., Cordner, M., Fong, N. (2000).** *Pose Space Deformation: A Unified Approach to Shape Interpolation and Skeleton-Driven Deformation.* SIGGRAPH 2000, **DOI 10.1145/344779.344862**.
- **Supports:** all of [18.6](corrective-deformation.md) §C.1. **VERIFIED transcriptions:** $\hat d(x) = \sum_k w_k \phi(\lVert x - x_k\rVert)$; $\Phi w = d \Rightarrow w = \Phi^{-1} d$, with least squares giving the identical result; Gaussian basis $\phi = \exp(-\lVert x-x_k\rVert^2 / 2\sigma^2)$ **chosen over Shepard because Shepard has zero derivative at the data points and extrapolates to the data average while the Gaussian extrapolates to zero**; pose space of **$3(n-1)$ dimensions** for $n$ pose controls; **deltas measured in the local frame**, so rigid articulated motion yields $\delta = 0$; PSD is **a correction layered on skeleton-driven deformation, not pose interpolation**; solved **independently per control vertex**; layering starts a **new pose space** and computes $\delta$ **from the previous layered PSD**, *"while there is an issue of commutativity"*; **$n$ typically 1–10 poses**, cost paid at setup; a **singular $\Phi$ is treated as user error**; §4.1 *"unlike some SSD implementations, interpolation in pose space by definition cannot separate"* shared boundary vertices.
- **Licence:** ACM © 2000.

**[S14] Rhee, T., Lewis, J., Neumann, U. (2006).** *Real-time weighted pose-space deformation on the GPU.* Computer Graphics Forum 25(3) (Eurographics 2006), **DOI 10.1111/j.1467-8659.2006.00963.x**.
- **Supports:** [18.6](corrective-deformation.md) §C.1 — that PSD is GPU-executable and how the weighting variant works; the cost model behind §D.4's route R4.
- **Licence:** Eurographics / Wiley © 2006.

**[S5] Mohr, A., Gleicher, M. (2003).** *Building efficient, accurate character skins from examples.* ACM TOG 22(3):562–568, **DOI 10.1145/882262.882308**.
- **Supports:** [18.6](corrective-deformation.md) §C.2 — fitting LBS parameters (bone weights **and** bone transforms) to example skins, **including muscle bulges**. It is the closest match in this list to "learn a skin from poses".
- **Explicitly not:** a dual-quaternion paper. The widely repeated title *"Mohr & Gleicher — Building Better Bones via Dual Quaternion Skinning"* **does not exist** (§3).
- **Licence:** ACM © 2003.

**[S23] Chao, P., Pinkall, U., Sanan, D., Schröder, M. (2010).** *A Simple Geometric Model for Elastic Deformations.* ACM TOG 29(4):38.
- **Supports:** [18.6](corrective-deformation.md) §warning — cited **only** to record that this, not "Complementary mesh", is the real Chao 2010 paper. The co-rotational FEM line is the physics-deformer alternative to kinematic correctives; Guide 18 implements none of it.
- **Licence:** ACM © 2010.

**[S24] Teran, J., Sifakis, E., Blemker, S.S., Ng-Thow-Hing, V., Lau, C., Fedkiw, R. (2005).** *Creating and Simulating Skeletal Muscle from the Visible Human Data Set.* IEEE TVCG 11(3):317–328, **DOI 10.1109/TVCG.2005.42**.
- **Supports:** [18.6](corrective-deformation.md) §C.2 — what real muscle-as-volume requires (subject-specific mesh from a voxel model, hyperelastic material parameters, a solver), and therefore the boundary of what a kinematic bulge can claim.
- **Licence:** IEEE © 2005.

**[S25] Pratscher, G., et al. (2005).** *Outside-In Anatomy Based Character Rigging.* Proc. SCA 2005.
- **Supports:** [18.6](corrective-deformation.md) §C.2 — the anatomy-first ("outside-in") rigging design pattern referenced for Guides beyond this one.
- **Provenance:** author list abbreviated as supplied; **REPORTED** — full author list and content not independently re-opened in this pass.
- **Licence:** Eurographics / ACM (SCA proceedings).

### Standards, specifications and the runtime

**[S19] Khronos Group.** *glTF 2.0 Specification*, §3.7.3.3 (skins).
- **Supports:** [18.4](weight-generation.md) §D.7 — **VERIFIED verbatim**: *"The number of joints that influence one vertex is limited to 4 per set"*; `JOINTS_n` must be unsigned byte or unsigned short; `WEIGHTS_n` float, or normalized byte/short; weights **MUST NOT be negative**; no duplicated **non-zero** joint per vertex; float sums **SHOULD** be as close as reasonably possible to 1.0; normalized sums **MUST** be 255/65535 before normalisation; validator threshold **2e-7 × (number of non-zero weights)**; **renormalise after quantisation**.
- **Licence:** Khronos specification copyright; the text is freely redistributable with attribution under the Khronos copyright licence, and short verbatim quotation with a link is normal practice. **Do not mirror the whole specification into this package.**
- **URL:** `https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html`

**[S21] Autodesk.** *Maya 4.0 User Guide*, chapter *Understanding deformers*.
- **Supports:** [18.6](corrective-deformation.md) §D.4 — **VERIFIED**: deformation order defaults to **creation order**; the evaluation chain is **make node → original shape node → tweak → deformer nodes → final shape**; placement options **Default, Before, After, Split, Parallel, Front Of Chain**. Cited as the precedent that deformation ordering is a first-class authoring decision.
- **Licence:** Autodesk documentation copyright; historical (Maya 4.0, 2001-era) manual. Archived copies are third-party hosted — **link, do not host**.

**[S26] three.js v0.187.0 source, read from the installed package** (`node_modules/three`, `REVISION = 187`, npm `three@0.187.0`, Node v24.15.0). Exact files opened:

| Path (relative to `node_modules/three/`) | What was read and used |
| --- | --- |
| `src/objects/SkinnedMesh.js` | `bind()`, `normalizeSkinWeights()` — **VERIFIED** L1 normalisation via `vector.manhattanLength()` with the `(1,0,0,0)` fallback when `scale === Infinity`; `applyBoneTransform(index, target)`; `getVertexPosition(index, target)`; `computeBoundingBox`/`computeBoundingSphere` **iterating every vertex through `getVertexPosition` (lines 125 and 154)**; `bindMode` `Attached`/`Detached` and `updateMatrixWorld` |
| `src/objects/Skeleton.js` | `calculateInverses()` from `bone.matrixWorld`; `update()` writing `boneMatrices[i] = bone.matrixWorld * boneInverses[i]` into a **`Float32Array`** — line 114 `this.boneMatrices = new Float32Array( bones.length * 16 );` — so every bone matrix is quantised to float32 before the shader sees it; `computeBoneTexture()` **VERIFIED sizing comment** (1 matrix = 4 RGBA pixels; 8×8 → 16 bones, 16×16 → 64, 32×32 → 256, 64×64 → 1024) and `size = ceil(sqrt(n*4)/4)*4`, `max(size,4)` |
| `src/renderers/shaders/ShaderChunk/skinning_vertex.glsl.js` | **quoted in full**; four `skinned +=` terms = the fixed influence count |
| `src/renderers/shaders/ShaderChunk/skinnormal_vertex.glsl.js` | **quoted in full**; `skinMatrix = Σ wₖ boneMatX` applied directly to `objectNormal` and `objectTangent` — **no inverse-transpose** |
| `src/renderers/shaders/ShaderChunk/skinning_pars_vertex.glsl.js` | `uniform highp sampler2D boneTexture;` + `getBoneMatrix` by `texelFetch`; **no uniform-array path remains in r187** |
| `src/renderers/shaders/ShaderChunk/skinbase_vertex.glsl.js` | `boneMatX..W = getBoneMatrix(skinIndex.x..w)` |
| `src/renderers/shaders/ShaderLib/meshphysical.glsl.js` | **VERIFIED line numbers 40, 41, 42**: `begin_vertex` → `morphtarget_vertex` → `skinning_vertex` — the morph-before-skinning order |
| `src/renderers/shaders/ShaderLib/shadow.glsl.js` | same order in `main()` |
| `src/renderers/shaders/ShaderLib/depth.glsl.js` | **VERIFIED lines 33, 34, 35** |
| `src/renderers/shaders/ShaderLib/distance.glsl.js` | **VERIFIED lines 31, 32, 33** |
| `src/renderers/webgl/WebGLPrograms.js` | **line 339**: `skinning: object.isSkinnedMesh === true` |
| `src/renderers/webgl/WebGLProgram.js` | line 538: `parameters.skinning ? '#define USE_SKINNING' : ''` |
| `src/renderers/webgl/WebGLObjects.js` | **line 46**: `skeleton.update()` once per skeleton per rendered frame (frame-stamped `updateMap`) |
| `src/renderers/WebGLRenderer.js` | ~2707–2709: lazy `skeleton.computeBoneTexture()` then `setValue('boneTexture', …)` |
| `examples/jsm/utils/SkeletonUtils.js` | `retarget`, `retargetClip`, `clone` (relevant to [18.7](retargeting.md)) |
| `examples/jsm/animation/CCDIKSolver.js` | the **only** IK solver in the release |

- **VERIFIED negative results (searched, 0 files matched):** no `dualquat` / `dual_quat` / `dual quaternion` string anywhere in `src/` or `examples/jsm/`; **`FABRIK` does not exist in 0.187.0 at all**; `examples/jsm/animation/` contains only `AnimationClipCreator.js` and `CCDIKSolver.js`; **no official pose-space-deformation or corrective-shape addon**.
- **Licence:** **MIT** (Copyright © 2010–2026 three.js authors). Quoting source chunks with attribution is fully permitted; a distribution of this package should retain the MIT notice.

### Anatomy-derived numeric inputs used by Guide 18

These are read **from `src/spec.mjs`**, which records their own sources; they are listed here so a reader knows which numbers in [18.4](weight-generation.md)/[18.6](corrective-deformation.md) come from outside the graphics literature.

| Value used | Where | Provenance as recorded in `spec.mjs` | Status in Guide 18 |
| --- | --- | --- | --- |
| Subcutaneous skinfold budget: triceps **12.6 mm**, subscapular **15.0**, suprailiac **12.2**, biceps **5.4** | `notes.skinThicknessBudget` | *Davidson et al. 2011, MSSE 43(3):542*, "mean skinfold mm / 2, Caucasian men"; note *"skinfold = 2× adipose thickness; subtract ~1 mm dermis"* | **VERIFIED-as-shipped / REPORTED-paper** — the paper was not opened here. Used only as an amplitude ceiling. |
| Landmark palpation uncertainty: lateral malleolus **15.8 mm**, lateral humeral epicondyle **12.6 mm**, medial meniscus **7.8 mm** (SD, n = 16) | `notes.landmarkUncertainty` | *Cho & Reckelhoff 2019, Chiropr Man Therap 27:47* | **REPORTED**; used as a "how fine is this control really" remark |
| Elbow flexion limit **143°** (n = 352) | `joints['forearm.L'].limits.swing` | *Zwerus et al. 2017, Shoulder Elbow, DOI 10.1177/1758573217728711* | **REPORTED**; used to normalise the corrective drive |
| Hip flexion **120.4 ± 14.5°** (n = 200), knee functional ≈**135°** | `joints['thigh.L'/'shin.L'].limits` | *Cheatham 2017 IJSPT 12(6) PMC5685413*; *Rowe 2000 Gait Posture 12:177* | **REPORTED**; the squat pose in the sweep is at these limits |
| Stature / acromial / trochanteric / malleolus ratios | `measurements` | *ANSUR II, Gordon et al. 2014, NSRDEC-TR-15/007, N = 6068* | **REPORTED**; defines the 1.75 m example body the tolerances are quoted against |

---

## 2. Measurements actually executed for this guide

| Command | Where its output appears | Key numbers |
| --- | --- | --- |
| `node tests/acceptance.mjs` | [18.4](weight-generation.md) §D.6/§D.7, [18.5](skinning-methods.md) §C.5, [18.6](corrective-deformation.md) §D.3 | weight sums 0.999999955297–1.000000037253; invalid 0; influences/vertex 2.973; 122 one-influence, 640 four-influence; unused bones none; coverage root 365 / clavicle.R 353 / clavicle.L 352 / forearm.L 302 / forearm.R 302; rest skin 1.054e-7 m max / 2.036e-8 mean; mirror worst before 5.357e-1 (A) and 7.960e-1 (B), after 6.094e-2 / 1.857e-2 over 400 pairs, 314 (A) / 316 (B) rewritten; empty-pose identity LBS 6.714e-8 m, DQS 6.868e-16 m; full LBS/DQS sweep table; corrective 40 verts, peak 0.00821 m, ring 56.09 → 28.71 (51.2 %) → 38.33 cm² (68.3 %) |
| `node tests/dqs.mjs` | [18.5](skinning-methods.md) §C.5, §D.2 | single-influence LBS vs DQS: **3.33e-16 m** (two vertices), 2.22e-16 m (third); `chestWorld vs rest 0.00e+0` |
| `node tests/wg_probe.mjs` | [18.4](weight-generation.md) §D.4, §D.5, §D.6 | worked per-bone geodesic distances and pre/post-prune weights for vertices **392** (armpit), **731** (groin), **415** (midshaft); 0 fallback vertices; `generateWeights` wall time **22.2 ms**; 398 mirror pairs with the worst-pair weight lists; `mirrorWeights` stats `{pairs:398, copied:314, unchanged:84, worstBefore:0.15943}` |
| `node tests/legacy_probe.mjs` | [18.4](weight-generation.md) Correction warning, §C.3, §C.4 | legacy Euclidean capsule `autoSkin`: **584** contralateral influences > 2 %, worst **0.9667** at vertex 1536 (`footR` ← `foot.L`); graph-geodesic: **0**, worst 0.0000; exponent sweep tables; `skinLBS` 0.074 ms, `skinDQS` 0.497 ms, `poseTransforms` 0.128 ms, `generateWeights` 19.2 ms; influence histogram `[0,122,438,370,640]` |
| `node tests/collapse_demo.mjs` | [18.5](skinning-methods.md) §C.2 | LBS on-axis vertex at 180° → `0.000000000000` m from the joint (from 0.15 m); DQS → `0.150000000000` m; `|v'|/r` table incl. 0.5/0.5 at 180° → 0.000000, 0.6/0.4 → 0.200000, 0.5/0.5 at 90° → 0.707107; off-axis LBS keeps only the fold-axis component; antipodal sign flip is a no-op for DQS |
| `node tests/squat_probe.mjs` | [18.5](skinning-methods.md) §C.5, [18.6](corrective-deformation.md) §D.5 | volume baseline 92.24 L reproduced independently; squat LBS −36.11 % / DQS −27.66 %; **pelvis region area 63.3 % LBS / 92.2 % DQS**; leg regions 97.9/98.7 %; footL region area **+189.6 %** (289.6 % of rest, consistent with the 1054.9 % worst edge stretch); foldover faces 89 → 101 (LBS) / 98 (DQS); knee-approach 0.0271 → 0.0149 m; **all 16 sampled knee-ring vertices carry > 2 % weight on `shin.L` only** → the "knee ring 100 %" column is an instrument artefact |
| `node tests/corrective_probe.mjs` | [18.6](corrective-deformation.md) §D.2/§D.3 | bulge peak 8.21 mm → 68.3 %; slide peak 17.67 mm → 51.0 %; bulge+slide peak 17.88 mm → 68.1 %, roundness 0.5359 → 0.5752 → 0.5832; rest roundness 0.9770 (DERIVED from rest area 56.09 cm² and perimeter 0.2686 m); amplitude sweep 12/20/30/40/60 mm → 68.3/81.2/98.9/118.3/162.7 %; drive sweep 0/0.35/0.7/1.0 → 51.2/59.4/68.3/76.5 % |
| `node -e` weight-invariant probe | [18.4](weight-generation.md) §D.7 | `max|sum−1| = 4.470e-8` before and after float32 storage; negative weights 0; duplicated non-zero joint indices 0; 804 zero-weight repeated slots; `root` max weight **0.9902** at vertex 866 (`footL`), 254 vertices > 5 %, 109 > 30 %, all 16 `root` seeds are sole vertices |

Environment: Node **v24.15.0**, `three@0.187.0` (verified by `node -p "require('./node_modules/three/package.json').version"`), Windows, single-threaded CPU code only. **No rendered images were inspected in this pass.** Any sentence in Guide 18 describing how something *looks* is an expectation derived from measured geometry, not a visual observation; the strongest such statement this build can actually support is the **12–103 px** spread of the 0.09044 m method disagreement at the joint, computed in [18.4](weight-generation.md) §D.7.

---

## 3. CORRECTIONS — widely repeated citations that are wrong

These were checked by opening the sources. Each is also surfaced at the point of use.

| # | The popular claim | The fact | Where recorded |
| --- | --- | --- | --- |
| C1 | *"Mohr & Gleicher — Building Better Bones via Dual Quaternion Skinning"* | **Does not exist.** Their 2003 ACM TOG paper is *Building efficient, accurate character skins from examples* [S5], about **fitting LBS parameters to example skins**. Dual quaternion skinning is [S3]. | [18.5](skinning-methods.md) §C.6, [18.6](corrective-deformation.md) §C.2 |
| C2 | *"GPU Gems 3, the chapter on dual quaternion skinning"* | **No such verifiable chapter.** The real NVIDIA document is the Kolchin white paper [S6]. | [18.5](skinning-methods.md) §Correction warning |
| C3 | *"Geodesic voxel binding — Epic, SIGGRAPH 2015"* | **Autodesk, Proc. SCA 2013** [S10]; journal version IEEE TVCG 20(10), 2014. | [18.4](weight-generation.md) §C.1 |
| C4 | *"Chao et al. 2010, Complementary mesh"* | **Title does not exist.** The real paper is *A Simple Geometric Model for Elastic Deformations*, ACM TOG 29(4):38 [S23]. | [18.6](corrective-deformation.md) §warning |
| C5 | *"Joshi et al., Mean Value Coordinates for Articulated Deformation, SGP 2007"* | **NOT-FOUND.** Joshi et al. 2007 is *Harmonic Coordinates for Character Articulation*, ACM TOG 26(3):71 [S12]. | [18.6](corrective-deformation.md) §C.3 |
| C6 | Bounded biharmonic weights are "a linear program" | **A quadratic program with bounds** (quadratic objective, inequality bounds $0 \le w \le 1$), needing a **sparse QP solver** and a **tet mesh** [S8]. | [18.4](weight-generation.md) §C.1 |
| C7 | "Dual quaternion blending requires convex (non-negative, sum-to-one) weights" | **Not required**: DLB is homogeneous of degree 0 in the weights, so negative weights are admissible [S3]. | [18.4](weight-generation.md) §C.5, [18.5](skinning-methods.md) §C.4 |
| C8 | "Normalise both the real and dual parts of the blended dual quaternion" | $\lVert\hat q\rVert = \lVert q_0\rVert$, so **real-part normalisation alone is correct**; dual normalisation is a bug that alters the translation [S3]. | [18.5](skinning-methods.md) §C.4 |
| C9 | "three.js has an `autoSkin`/geometry-level `normalizeSkinWeights`" | `normalizeSkinWeights()` is a **`SkinnedMesh` method**, not a `BufferGeometry` method, and it normalises by **L1** (`Vector4.manhattanLength()`) with a `(1,0,0,0)` fallback. VERIFIED [S26]. | [18.4](weight-generation.md) §D.7 |
| C10 | "three.js supports FABRIK / dual quaternions / pose space deformation" | **None exist in 0.187.0.** VERIFIED negative search results [S26]. The only IK solver shipped is `CCDIKSolver`. | [18.5](skinning-methods.md) §Correction warning, [18.6](corrective-deformation.md) §warning |
| C11 | "Published measurements show LBS loses X % volume at a joint" | **No published paper states an LBS volume-loss percentage.** [S20] states the *mechanism*; every percentage in Guide 18 (51.2 %, 47.5 %, −36.11 %, 68.3 %, …) is **our own measurement on our own mesh and rig**. | [18.5](skinning-methods.md) §Correction warning |
| C12 | The existing skill's Guide 06 §5.3 `autoSkin()` distance-falloff listing | A **starting heuristic only**, superseded here: re-implemented verbatim and measured at **584 contralateral influences > 2 %**, worst **0.9667**, against **0** for the shipped graph-geodesic scheme. | [18.4](weight-generation.md) Correction warning; disposition in [audit](audit.md) §4 |
| C13 | Corrective blend shapes "just work" via `morphAttributes` | **r187 applies morphs before skinning** (`meshphysical.glsl.js` lines 40–42, and the same order in `shadow`/`depth`/`distance`), so morphs live in bind space and **cannot be pose-dependent**. Per-pose weights must be computed on the CPU or a custom shader must run after `skinning_vertex`. | [18.6](corrective-deformation.md) §Correction warning, §D.4 |
| C14 | Three.js delivers bone matrices as a `mat4` uniform array | **r187 delivers them only through `boneTexture`** (RGBA32F `DataTexture`); the uniform-array path is gone. VERIFIED [S26]. | [18.5](skinning-methods.md) §D.4 |

---

## 4. NOT-FOUND — searched, could not be established, do not cite

Restated in [18.4](weight-generation.md) and [18.6](corrective-deformation.md) so that the next author does not silently re-add them:

1. *Maharana et al. 2017 — "Skinning Space Animation"* — NOT-FOUND.
2. *Mahmud et al. 2012* (skinning) — NOT-FOUND.
3. *"Constrained dual quaternion blending"* — NOT-FOUND.
4. *"Directed Automation for Articulated Character Rigging"* — NOT-FOUND.
5. *Joshi — "Mean Value Coordinates for Articulated Deformation", SGP 2007* — NOT-FOUND (see C5; use [S12]).
6. *"Complementary mesh"* (Chao 2010) — NOT-FOUND (see C4; use [S23]).
7. *"angle-based / rotational-invariant JDDC"* — NOT-FOUND. The JDD lineage that *is* citable is [S2].
8. *"Gaussian RBF pose-space deformation", Wakabayashi 2018* — NOT-FOUND (use [S13], whose Gaussian choice and rationale are VERIFIED there).
9. *"GPU Gems 3 dual-quaternion skinning chapter"* — NOT-FOUND (use [S6]).
10. *"Mohr & Gleicher — Building Better Bones via Dual Quaternion Skinning"* — NOT-FOUND (use [S3] for DQS, [S5] for the real Mohr–Gleicher paper).
11. A **peer-reviewed first publication of LBS** — NOT-FOUND, and none exists; the canonical citation is [S1].
12. A **published LBS volume-loss percentage** for any named joint angle — NOT-FOUND; see C11.
13. **FABRIK in three.js 0.187.0** — NOT-FOUND in the package (VERIFIED negative search) [S26].
14. An **official three.js pose-space-deformation or corrective-shape addon** — NOT-FOUND (VERIFIED) [S26].

### Not-cited (present in adjacent literature, excluded deliberately)

- **Choi et al. 2023, elbow skin displacement 18.95 → 78.76 mm.** Requested for [18.6](corrective-deformation.md) as an elbow-fold amplitude anchor. It is **not in Guide 18's reference list**, so it is **not cited** and the number does not appear; the file uses the `spec.mjs` A4 subcutaneous budget instead, tagged REPORTED. If a later pass opens the primary source, add it as a new numbered entry with author list, venue, DOI and sample size before using its millimetres.
- **[S15] differential blending.** Kept in the list only because [S3] §2.2 describes it; the primary reference was not confirmed. No quantitative claim depends on it.
- **Pinocchio** (the automatic-rigging tool named inside [S7] for its $c = 1$ choice) is named only as a quotation from [S7]; it was not evaluated as software here.

---

## 5. Licence summary for this package

| Class | Entries | Rule applied in Guide 18 |
| --- | --- | --- |
| ACM / IEEE / Wiley/Semantic journal articles | S3, S4, S5, S7, S8, S10, S11, S12, S13, S14, S17, S18, S20, S22, S23, S24, S25 | **Cite by DOI, quote single equations or one-line results with attribution, link rather than mirror.** No PDFs are redistributed in this package. Fair quotation of short formulae and verbatim one-sentence findings only. |
| Trade magazine / technical reports | S1, S2, S16, S21 | Linking and short quotation with attribution; archived copies are third-party hosted; no PDF redistribution. |
| Vendor white paper | S6 | NVIDIA reference-only; the implementation described is **not** copied into this package. |
| Khronos specification | S19 | Verbatim quotation of normative sentences with a link, permitted under the Khronos copyright licence; the specification is not mirrored. |
| Course notes | S9 | Authors' public PDF; attribution and link. |
| Software | S26 | **three.js is MIT.** Quoted chunk source is reproduced with attribution; an MIT notice must accompany any redistribution of this package. `skegg` (the [S11] reference implementation) is also MIT and is *not* vendored here. |
| Code in this package | `src/rig.mjs`, `src/spec.mjs`, `src/topology.mjs`, `tests/*.mjs` | Original to this build; its licence is set by the package owner. It links against three.js under MIT terms. |

**Open questions of licence, stated rather than assumed:** whether the SCA/Eurographics proceedings (S14, S25) permit the same quotation breadth as ACM entries was not checked per-publisher; the Maya 4.0 manual's current redistribution status is unclear because Autodesk no longer hosts that version. Both are handled conservatively — short normative quotation with attribution, no hosted copies.

---

## 6. Reading order for this subject

[18.1 skeleton-and-spaces](skeleton-and-spaces.md) → [18.3 threejs-binding](threejs-binding.md) → [18.4 weight-generation](weight-generation.md) → [18.5 skinning-methods](skinning-methods.md) → [18.6 corrective-deformation](corrective-deformation.md), with [audit.md](audit.md) for verification method and defect accounting and [diagnosis.md](diagnosis.md) for symptom-driven lookups. Cross-subject: [14.8 topology-and-surface](../14-human-construction/topology-and-surface.md) is a hard prerequisite for the seam and welding rules in [18.4](weight-generation.md) §D.5.
