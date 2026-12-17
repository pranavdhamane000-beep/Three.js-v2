[Package index](../index-human-14-18.md) / [Rigging and deformation](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Corrective deformation without sculpted assets

**Guide 18** · Topic 18.6 · Corrective deformation

> **Read when** a pose is geometrically correct and still looks wrong: the elbow flattens into a knife edge, the biceps disappears at full extension, the shoulder loses its lift, the knee bulges behind the heel, the abdomen creases at a twist. Those are not weighting or skinning failures — they are shapes a skeleton cannot express, and this chapter is about generating them procedurally, then getting them into the pipeline in the right **order**.

**Required inputs** — bound mesh and weights ([18.4](weight-generation.md), [18.3](threejs-binding.md)); a pose as local joint rotations ([18.1](skeleton-and-spaces.md)); joint centres in world/rest space; the subcutaneous thickness budget from the `CharacterSpec` (`spec.mjs`).

**Expected outputs** — a per-vertex delta field $\delta(x)$ generated from anatomy and joint angle rather than from sculpted targets; measured effect on a real joint cross-section; and an unambiguous statement of **where in the pipeline** the correction may be applied, which in three.js r187 is **not** where corrective blend shapes normally live.

**Prerequisites** — [18.4](weight-generation.md), [18.5](skinning-methods.md) (you must know what the skeleton already did before you can compute a residual), [14.2 anatomical-forms](../14-human-construction/anatomical-forms.md), [14.8 topology-and-surface](../14-human-construction/topology-and-surface.md).

**Related topics** — [18.5](skinning-methods.md), [18.2 joint-mechanics](joint-mechanics.md), [18.8 rig-study](rig-study.md).

> **Correction warning — the order thing, stated before anything else.** In three.js r187 the standard vertex shaders apply **morph targets BEFORE skinning**. VERIFIED line numbers in `node_modules/three/src/renderers/shaders/ShaderLib/meshphysical.glsl.js`: line 40 `#include <begin_vertex>`, line 41 `#include <morphtarget_vertex>`, line 42 `#include <skinning_vertex>`. The same order appears in `shadow.glsl.js`, `depth.glsl.js` (lines 33–35) and `distance.glsl.js` (lines 31–33). Consequence, and it is unavoidable: **a morph target lives in bind space and cannot be pose-dependent.** Corrective blend shapes as the industry defines them — a target selected *by* the current joint angle — are therefore **not implementable with `morphAttributes` alone** in r187. The morph is added to the bind-pose position, and the skeleton then blends the result; the renderer never sees a joint angle when it evaluates morphs. You have three options and each is labelled in §D.4: compute the correction on the CPU and write it into the position or a morph influence per frame; inject a custom shader chunk that runs after `skinning_vertex`; or fake pose-dependence by driving morph influences from the CPU at animation time — which is legitimate only because *you* evaluated the pose, and it is still applied before skinning, so it corrects the bind-pose surface, not the deformed one. Do not "fix" a corrective by adding more morphs; fix the order.

> **NOT-FOUND, do not cite.** The following names circulate for this subject and were searched for; none could be established, and they are listed so the next author does not re-add them: *Maharana et al. 2017, "Skinning Space Animation"*; *"Gaussian RBF pose-space deformation", Wakabayashi 2018*; *"Constrained dual quaternion blending"*; *"Directed Automation for Articulated Character Rigging"*; *"angle-based / rotational-invariant JDDC"*; *"Mahmud et al. 2012"*; *"Complementary mesh"* — **Chao et al. 2010's real paper is *A Simple Geometric Model for Elastic Deformations***, ACM TOG 29(4):38 [S23]; and *Joshi "Mean Value Coordinates for Articulated Deformation", SGP 2007* — Joshi et al. 2007 is **Harmonic Coordinates** [S12]. Also: **`FABRIK` does not exist anywhere in three 0.187.0** (0 files matching, `src/` and `examples/jsm/`), there is **no official pose-space-deformation addon** and **no corrective-shape addon**; `examples/jsm/animation/` contains only `AnimationClipCreator.js` and `CCDIKSolver.js`. Any PSD in this package is custom code.

---

## A. When a corrective is the right tool

| Symptom | Cause | Correctable? |
| --- | --- | --- |
| Elbow cross-section collapses at high flexion ([18.5](skinning-methods.md): measured 51.2 % of rest area at 140° under LBS) | LBS shear, §C.2 of [18.5](skinning-methods.md) | Yes — additive bulge |
| Forearm twists and the wrist skin does not follow | twist transfer loss | Partly — better weights, or DQS; a corrective can add the missing rotation locally |
| Muscle belly flattens when the muscle is contracted | skeleton has no muscle | Yes — radial bulge driven by activation or joint angle |
| Skin bunches on the compression side of a bend | nothing models slack | Yes — axial slide + fold displacement |
| Shoulder does not rise with the arm | scapula/clavicle participation | Better as rig motion ([18.2](joint-mechanics.md)); corrective only for the residual |
| Whole-body volume loss at a deep squat (measured −36.11 % LBS / −27.66 % DQS) | hip-junction **weights** crushing the pelvis shell, area down to 63.3 % | **No.** Fix weights first. A corrective on top of bad weights hides the fault and breaks the next pose. |
| Mesh passes through itself | geometry, not deformation (1907 measured self-intersecting face pairs at rest) | No |

Rule of thumb: a corrective buys back the residual between a **good** deformation and anatomy. If the deformation is bad, correct the deformation.

---

## B. Interface

What exists in this build (executed: `node tests/acceptance.mjs`, `node tests/corrective_probe.mjs`). Note the asymmetry of provenance, stated plainly: **`correctiveElbowBulge` ships in `tests/acceptance.mjs` and is the function the published 51.2 % → 68.3 % measurement came from**; **`skinSlide` exists only in `tests/corrective_probe.mjs`** — it is specified and measured here but is **not yet part of the shipped pipeline**, and §D.3 concludes against shipping it at the current `k`.

```
correctiveElbowBulge(mesh, spec, drive) -> delta[V][3]     // metres, BIND/mesh-local space
skinSlide(mesh, spec, drive, k)         -> delta[V][3]     // metres, along the bone axis
```

| Field | Meaning | Unit |
| --- | --- | --- |
| `drive` | normalised activation of the correction, 0 at rest, 1 at end of range | dimensionless |
| `mesh.region[v]` | the construction's own region label; the only "mask" the delta needs | string |
| `t` | bone-parameter of a vertex: $t = \frac{(p - a)\cdot \hat{axis}}{L} \in [0,1]$ along the segment from joint $a$ to joint $e$ | dimensionless |
| `0.012` | nominal peak bulge amplitude in the shipped function | **metres** |
| `k` | slide coupling strength (dimensionless multiplier on the profile derivative) | dimensionless |

Outputs are **deltas added to bind-space positions**, which is the only definition compatible with §D.4's ordering constraint.

---

## C. Why pose-space deformation, and why generated rather than sculpted

### C.1 Pose space deformation, exactly as published [S13]

Lewis, Cordner & Fong 2000 define a **linear skin** $d(x) = \Phi(x)w$ over a set of $n$ example poses sampled at **control vertices** $x$, and solve

$$\Phi\, w = d \;\Rightarrow\; w = \Phi^{-1} d$$

for the blend weights $w$, where $\phi$ is a radial basis:

$$\hat d(x) = \sum_k w_k\, \phi\bigl(\lVert x - x_k \rVert\bigr)$$

VERIFIED content from [S13], including the parts usually left out of summaries:

- The shipped basis is Gaussian: $\phi(r) = \exp\!\big(-r^2 / (2\sigma^2)\big)$. Chosen **over Shepard because Shepard has zero derivative at the data points and extrapolates to the data average, while the Gaussian extrapolates to zero** — i.e. far from any example pose, a Gaussian corrective vanishes and a Shepard corrective pulls you toward the mean of your examples. On a body where most poses *are* far from every captured pose, that difference is the whole design decision. Note the irony worth keeping straight: [S9]'s critique of Shepard in *weighting* and [S13]'s critique of Shepard in *pose space* are the same mathematical objection applied to two different fields.
- **Least squares gives the identical result** to solving $\Phi w = d$ when $\Phi$ is square, and is the robust choice when the number of control vertices exceeds the number of poses [S13].
- **The pose space has $3(n-1)$ dimensions for $n$ pose controls** — that is why PSD is used for a *few* controls (typically **1–10** poses per [S13]) and not for a whole skeleton.
- **Deltas are measured in the local frame**, so a rigid articulated motion produces $\delta = 0$. This is the single most important implementation detail: if you compute deltas in world space, then simply *raising the arm* looks like a deformation and your corrective double-counts it. Compute the example-pose vertex position **relative to its bone**, subtract the bind-pose position relative to the same bone, and the skeleton's own contribution cancels.
- **PSD is a correction layered on skeleton-driven deformation, not a pose interpolation method.**
- Each control vertex is solved **independently**, so the cost is $O(n_{ctrl})$ small systems at setup. The cost is **paid at setup**; runtime is one basis evaluation per vertex.
- A **singular $\Phi$ is treated as user error** — i.e. pick pose samples that are not linearly dependent, which in practice means do not include two nearly-identical poses.
- Layering: when a second PSD is stacked on the first, a new pose space is started and $\delta$ is computed **from the previous layered PSD**, with the paper's own caveat that *"there is an issue of commutativity"* [S13]. Plain language: bulge-then-slide does not equal slide-then-bulge. Pick an order, document it, and never reorder layers casually.
- §4.1: *"unlike some SSD implementations, interpolation in pose space by definition cannot separate"* shared boundary vertices. Read for a body: if two limbs share a vertex at a junction, PSD moves that vertex once, by a blend of the two regions' corrections — you cannot make one limb's corrective ignore the other's at a shared vertex. That is a **topology** constraint ([14.8](../14-human-construction/topology-and-surface.md)), and it is the reason the armpit and groin are the hardest places to correct.

GPU execution of PSD is [S14] (Rhee, Lewis & Neumann 2006, weighted PSD on the GPU), which is where the "evaluate many pose spaces per frame" cost model becomes tractable. Neither [S13] nor [S14] is available as a three.js feature ([S26], VERIFIED negative).

### C.2 Why we do not have sculpted targets, and what replaces them

Classical corrective blend shapes need an artist (or a scanned/magazine reference set) per pose. This package's constraint is code-only. So the "example poses" of §C.1 are replaced by **anatomically parameterised delta fields**: a function of bone parameter $t$ and radius direction, whose amplitude comes from a **measured tissue budget** rather than from a sculpt.

The budget is in the spec, VERIFIED from `src/spec.mjs`:

```js
skinThicknessBudget: {
  triceps: 0.0126, subscapular: 0.0150, suprailiac: 0.0122, biceps: 0.0054,
  kind: 'V', src: SOURCES.DAVIDSON + ' (mean skinfold mm / 2, Caucasian men)',
  note: 'skinfold = 2x adipose thickness; subtract ~1 mm dermis'
},
```

Source: the `spec.mjs` `SOURCES.DAVIDSON` string — *Davidson et al. 2011, MSSE 43(3):542, subcutaneous adipose thickness by site* — carried into this build as the A4 tissue budget. Provenance tag **REPORTED**: the paper itself was **not opened in this pass**; only the numbers recorded in `src/spec.mjs` are VERIFIED-as-shipped. This is what caps a bulge: **skin over a contracting muscle can move outward by roughly the thickness of the tissue that can be displaced, and 12.6 mm of triceps-side subcutaneous fat is the shipped ceiling at the elbow.** That is the honest number to size a corrective against — *not* an invented millimetre value, and *not* a literature displacement. (A frequently wanted figure, "elbow skin displaces 18.95→78.76 mm", comes from a 2023 motion-capture study that is **not** in this package's reference list; it is therefore **NOT-CITED here** — see [sources.md](sources.md) §Not-cited.)

Two further provenance notes:

- **Deep anatomical motion is out of budget.** [S24] (Teran et al. 2005) builds and simulates skeletal muscle from the Visible Human data set — it is the real reference for muscle-as-volume, and it requires a subject-specific mesh, hyperelastic material parameters and a physics solver. Nothing in this chapter does that; our bulges are kinematic. [S25] (Pratscher et al. 2005, *Outside-In Anatomy Based Character Rigging*, SCA 2005) is the anatomy-first rigging precedent; its bones-under-skin hierarchy is a design pattern for Guides beyond this one, not something the shipped 22-bone rig implements.
- **[S5] is not a corrective method and not a DQS paper.** Mohr & Gleicher 2003 fits **LBS parameters (bone weights and bone transforms) to example skins**, muscle bulges included. It is the closest thing in the reference list to "learn the skin from poses", and the popular citation *"Mohr & Gleicher, Building Better Bones via Dual Quaternion Skinning"* **does not exist**. DQS is [S3].

### C.3 Basis functions other than the Gaussian, and when each wins

| Basis | Form | Why choose it | Cost / risk |
| --- | --- | --- | --- |
| Gaussian RBF | $\exp(-r^2/2\sigma^2)$ | extrapolates to zero; smooth; standard [S13] | needs $\sigma$ per pose space; local support is only approximate |
| Thin-plate spline | $r^2 \log r$ | interpolates exactly through examples | global support → a corrective far from a joint still moves; can produce ripples |
| Multi-quadric | $\sqrt{r^2+\sigma^2}$ | monotone, no $\sigma$ tuning cliff | extrapolates to $\infty$ — **wrong for pose space** |
| Shepard / normalised RBF | $\phi = 1/r^p$ normalised | cheap | zero derivative at data points, extrapolates to the data **average** [S13] |
| **Angular basis** in joint space | $\sin^m(\pi t')$, $\sin^2(\pi (t-t_0)/(t_1-t_0))$ | pose is naturally angular; a flexion drive is already normalised; no $\sigma$ | not interpolatory; you choose the shape by hand |
| **Bone-parameter / radial basis** | profile in $t$ × radial direction | maps directly to a muscle belly's length and insertion | requires the bone frame; must be re-derived per limb |
| Barycentric / mean-value in a cage | cage weights | smooth, partition of unity | needs a cage; the mean-value variant for articulated deformation is **NOT-FOUND** as cited (§warning), harmonic coordinates is [S12] and needs an enclosing cage |

The shipped route uses the **angular/radial pair**: a $\sin^2$ profile in bone parameter $t$ driven by a normalised joint angle. It is chosen because the drive is already an angle, because $\sin^2$ is $C^1$ and vanishes at the band ends (no crease at $t = 0.15, 0.85$), and because it needs no kernel width to tune.

---

## D. Build

### D.1 The shipped radial bulge, verbatim

```js
// listing D.1 — complete, verbatim from tests/acceptance.mjs (function
// correctiveElbowBulge, executed with `node tests/acceptance.mjs` and
// re-executed with `node tests/corrective_probe.mjs`)
function correctiveElbowBulge(mesh, spec, drive) {
  // A bulge is a radial displacement of the skin over a muscle belly whose
  // length shortens and whose girth grows. The delta is authored as a function
  // of (bone parameter t, radius direction), not sculpted per vertex.
  const out = mesh.pos.map(() => [0, 0, 0]);
  const a = spec.joints['upperArm.L'].restWorld, e = spec.joints['forearm.L'].restWorld;
  const axis = vnorm(vsub(e, a));
  const L = vlen(vsub(e, a));
  for (let i = 0; i < mesh.pos.length; i++) {
    if (mesh.region[i] !== 'armL') continue;
    const d = vsub(mesh.pos[i], a);
    const t = vdot(d, axis) / L;
    if (t < 0.15 || t > 0.85) continue;
    const radial = vsub(d, vscale(axis, t * L));
    const rl = vlen(radial);
    if (rl < 1e-9) continue;
    const bell = Math.pow(Math.sin(Math.PI * (t - 0.15) / 0.7), 2);
    const amount = 0.012 * drive * bell;
    out[i] = vscale(vnorm(radial), amount);
  }
  return out;
}
```

Symbol by symbol, with units:

- $a, e$ — the **rest** world positions of `upperArm.L` and `forearm.L` (m). Using rest, not posed, positions is what makes the delta a bind-space field, which §D.4 requires.
- $\hat{axis} = \overrightarrow{ae}/\lVert\overrightarrow{ae}\rVert$ (dimensionless), $L = \lVert\overrightarrow{ae}\rVert$ (m) = 0.2972·(upper arm chain contribution); for character A the upper-arm length is 0.2972 m (VERIFIED from the acceptance A4 line `A arm chain 0.2972+0.2541+0.1890 = 0.7402 m`).
- $t = \frac{(p-a)\cdot\hat{axis}}{L}$, the dimensionless bone parameter; the band is $t \in [0.15, 0.85]$, i.e. the belly, excluding the 15 % at each end that belongs to the tendons/epicondyles.
- `radial` = the component of $p-a$ **perpendicular** to the axis (m); `rl < 1e-9` guards a vertex sitting exactly on the axis, where the direction is undefined and `vnorm` would throw.
- $\text{bell}(t) = \sin^2\!\big(\pi (t-0.15)/0.7\big) \in [0,1]$: 0 at both band ends, 1 at $t = 0.5$. It is $C^1$ at the ends because $\sin^2$ has a double zero there — that is the entire reason this profile was chosen over a triangle or a Gaussian: **no crease where the corrective switches off**.
- `amount = 0.012 · drive · bell` (m). `drive` here is the **constant 0.7** in the acceptance script — labelled in the source as `// normalised elbow flexion drive`. 0.7 is a DEFAULT, an arbitrary mid-range activation, not a measured elbow-flexion value. At the anatomical end of range (140° flexion against the `forearm.L` swing limit of 143° from Zwerus 2017 in `spec.mjs`), a linear normalisation `drive = flexion / limit` would be `140/143 = 0.979`, so 0.7 is a **deliberate under-drive**, which matters when you read the recovery numbers.

Provenance of the amplitude constant `0.012` m: it is the **shipped nominal amplitude**, DEFAULT, chosen *below* the measured 12.6 mm triceps subcutaneous budget (`spec.mjs` A4 budget, §C.2) so that `0.012 × drive` can never exceed the tissue available even at `drive = 1`. Note that the **actual** measured peak displacement is smaller than nominal because `bell` only reaches 1 where a vertex happens to lie exactly at $t = 0.5$: measured peak **0.00821 m** against `0.012 × 0.7 = 0.0084 m` nominal — the 2.3 % shortfall is the sampling of the ring, and the same arithmetic is why the printed budget line reads `peak 0.00821 m (subcutaneous budget 12.6 mm triceps fat)`.

### D.2 The axial skin-slide term

Mass cannot appear from nowhere: a band of skin that swells radially must take that skin from somewhere. The meridional (along-the-bone) transport implied by incompressibility is proportional to the **derivative** of the radial profile:

$$u(t) = -k \cdot A \cdot \text{drive} \cdot \frac{d}{dt}\Big[\sin^2\big(K (t - t_0)\big)\Big] = -k \cdot A \cdot \text{drive} \cdot K \sin\big(2K(t-t_0)\big), \qquad K = \frac{\pi}{0.7}$$

```js
// listing D.2 — the skin-slide term, executed via `node tests/corrective_probe.mjs`
function skinSlide(mesh, spec, drive, k = 0.5) {
  const out = mesh.pos.map(() => [0, 0, 0]);
  const a = spec.joints['upperArm.L'].restWorld, e = spec.joints['forearm.L'].restWorld;
  const axis = vnorm(vsub(e, a));
  const L = vlen(vsub(e, a));
  const K = Math.PI / 0.7;
  for (let i = 0; i < mesh.pos.length; i++) {
    if (mesh.region[i] !== 'armL') continue;
    const d = vsub(mesh.pos[i], a);
    const t = vdot(d, axis) / L;
    if (t < 0.15 || t > 0.85) continue;
    const u = K * (t - 0.15);
    const dbell = Math.sin(2 * u) * K;                 // d/dt of sin^2(u)
    const amount = -k * 0.012 * drive * dbell;
    out[i] = vscale(axis, amount);
  }
  return out;
}
```

Applied as `p' = p + bulge + slide`, then skinned with the ordinary weights — so the corrective participates in the blend exactly like the base geometry, which is what you want: the bend still shears the corrected vertex.

### D.3 Measured effect, with the honest size of it

`node tests/acceptance.mjs` (§A3b, the shipped run):

```
===== A3b CORRECTIVE (procedural, no sculpted assets) =====
    40 vertices displaced, peak 0.00821 m (subcutaneous budget 12.6 mm triceps fat)
    elbow ring area: rest 56.09 cm^2, bent LBS 28.71 (51.2%), bent+corrective 38.33 (68.3%)
```

Interpretation with the arithmetic shown, because this is where an over-claim would be easiest:

```
rest ring area            56.09 cm^2   (20 vertices, perimeter 0.2686 m)
rest roundness 4πA/P²     4π·0.005609 / 0.2686² = 0.070484 / 0.072146 = 0.9770  (nearly circular)
bent, LBS only            28.71 cm^2 = 51.2 % of rest; roundness 0.5359 (a slit)
bent, LBS + corrective    38.33 cm^2 = 68.3 % of rest; roundness 0.5752

recovered            68.3 − 51.2 = 17.1 percentage points
lost to the bend     100 − 51.2  = 48.8 percentage points
fraction recovered   17.1 / 48.8 = 35.0 %
still outstanding    100 − 68.3  = 31.7 percentage points
```

So the shipped corrective recovers **17.1 of the 48.8 points lost, leaving 31.7 outstanding** — roughly a third. (Where you see this written as "17 of the 31 percentage points", that is the recovered-versus-remaining ratio, not recovered-versus-lost; both numbers appear above so nobody has to guess which was meant.) The ring also stays far from circular: roundness 0.536 → 0.575 against a rest value of 0.977. **A radial bulge restores area, not shape** — the collapsed section is a lens, and pushing it outward uniformly keeps it a bigger lens.

How much bulge *would* restore the area, and whether we can afford it (`node tests/corrective_probe.mjs`, nominal amplitude swept at `drive = 0.7`):

| Nominal amplitude | Actual peak displacement | Bent ring area | Affordable within 12.6 mm budget? |
| --- | --- | --- | --- |
| 12 mm (shipped) | 8.21 mm | **68.3 %** | yes |
| 20 mm | 13.68 mm | 81.2 % | **no** (peak exceeds 12.6 mm) |
| 30 mm | 20.53 mm | **98.9 %** | no — 1.63× the tissue available |
| 40 mm | 27.37 mm | 118.3 % | no, and now it is a tumour |
| 60 mm | 41.05 mm | 162.7 % | no |

And the drive, at the shipped amplitude:

| `drive` | Actual peak | Bent ring area |
| --- | --- | --- |
| 0.00 | 0.00 mm | 51.2 % |
| 0.35 | 4.11 mm | 59.4 % |
| **0.70 (shipped)** | **8.21 mm** | **68.3 %** |
| 1.00 | 11.73 mm | 76.5 % |

Two conclusions, both uncomfortable and both stated because they are measured: (1) **full area restoration is not available within the tissue budget** — you would need ≈30 mm nominal (≈20.5 mm actual displacement) against 12.6 mm of subcutaneous fat, i.e. the bulge you need is mostly *muscle and bone*, not skin; (2) the **correct response is not a bigger bulge but better weights** — widening the elbow blend band so no vertex straddles ~140° attacks the 48.8-point loss at its cause ([18.5](skinning-methods.md) §C.2). A corrective sized to compensate for a weighting defect will fail the moment the pose changes.

What the slide term contributes (`node tests/corrective_probe.mjs`, same ring, same pose):

| Field | Vertices displaced | Peak displacement | Bent ring area | Ring roundness |
| --- | --- | --- | --- | --- |
| none | 0 | 0 | 51.2 % | 0.5359 |
| bulge | 40 | 8.21 mm | 68.3 % | 0.5752 |
| slide | 40 | 17.67 mm | **51.0 %** | 0.5462 |
| bulge + slide | 40 | 17.88 mm | 68.1 % | **0.5832** |

The slide term does **not** help the area (−0.2 points alone, −0.2 points combined) and its peak displacement (**17.67 mm**) **exceeds the tissue budget**, because differentiating $\sin^2(K(t-t_0))$ multiplies the amplitude by $K = \pi/0.7 = 4.488$ while the envelope $\sin(2u)$ still reaches 1: the analytic maximum axial displacement is $k \cdot A \cdot \text{drive} \cdot K = 0.5 \times 0.012 \times 0.7 \times 4.488 = 0.01885$ m, and the sampled mesh hit **17.67 mm**, i.e. 93.7 % of that. The axial swing is therefore larger than the radial bulge by the factor $kK \approx 2.24$ — the slide term is bigger than the thing it is supposed to conserve material for. Its only measured benefit is **shape**: roundness 0.5752 → 0.5832 combined, and 0.5359 → 0.5462 in isolation. Verdict as shipped: **the slide term is currently a cost, not a gain.** If you keep it, reduce `k` to about `0.7 / K ≈ 0.156` so its peak stays at the same 8 mm as the bulge, and validate on the moving highlight, not on the area — this build has not rendered it.

### D.4 Deformation space and order — the part that must not be guessed

Three.js r187's vertex stage order, VERIFIED from source, with the file and line numbers actually read:

```
meshphysical.glsl.js:  40 #include <begin_vertex>
                       41 #include <morphtarget_vertex>
                       42 #include <skinning_vertex>
depth.glsl.js:         33/34/35  begin_vertex, morphtarget_vertex, skinning_vertex
distance.glsl.js:      31/32/33  begin_vertex, morphtarget_vertex, skinning_vertex
shadow.glsl.js:        begin_vertex, morphtarget_vertex, skinning_vertex (same order)
```

So the pipeline is $v \xrightarrow{+\;\text{morph}} v_m \xrightarrow{\;\text{LBS}\;} v'$, i.e.

$$v' = \sum_k w_k C_k \big(v + \delta_{\text{morph}}\big) = \underbrace{\textstyle\sum_k w_k C_k v}_{\text{skeleton}} + \underbrace{\textstyle\sum_k w_k C_k \delta_{\text{morph}}}_{\text{corrective, ALSO blended by the skeleton}}$$

Two consequences that decide the architecture:

1. **The corrective is skinned.** A bind-space delta is moved by the same blend as the surface — which is *good* (it rides along with the limb) and *bad* (it is sheared by the same non-rigid blend that caused the problem, and near a hinge the delta for bone A gets partly rotated by bone B).
2. **The corrective cannot depend on the pose inside the shader.** `morphTargetInfluences` are evaluated before any bone matrix is consulted, so "select the target for 140° of flexion" must be decided **by you, on the CPU, before the draw call**.

The industry precedent for the ordering question is [S21], the Autodesk Maya 4.0 User Guide "Understanding deformers", VERIFIED in substance: deformation order defaults to **creation order**, the evaluation chain is **make node → original shape node → tweak → deformer nodes → final shape**, and placement options are **Default, Before, After, Split, Parallel, Front Of Chain**. The existence of an explicit placement API is the point: mature packages treat *where a deformer sits in the chain* as a first-class authoring decision, because the same delta produces a different surface before versus after the skeleton. three.js has one fixed chain — morphs, then skinning — and nothing else.

Combine that with [S13]'s commutativity caveat (§C.1): layered corrections do not commute. For this package the mandated order, and the reason for each step:

```
bind-space base geometry                       (Guide 14)
  └─+ procedural corrective deltas             (this chapter)   <- must be bind-space
        └─ skinning LBS(w, C_k)                (renderer / §C of 18.5)
              └─ pose-space delta on the SKINNED result         <- only possible on the CPU or after the skinning chunk
                    └─ pass-through vertex displacements (cloth, contact)
```

Plain-language equivalent: put anything that must travel *with* the limb before the skeleton, and anything that must depend *on* the skeleton's answer after it. three.js only lets you use the first slot from a material, so the second slot requires the CPU or a shader patch.

Three implementable routes, priced:

| Route | How | Pose-dependent? | Corrects | Cost / risk |
| --- | --- | --- | --- | --- |
| **R1 CPU delta at bind time** — bake `p + δ` into the position attribute once | Write the array before `bind()` | **No** (static) | Nothing that depends on pose | Cheapest; only for permanent shape fixes (asymmetry, sexed differences) |
| **R2 CPU delta per frame, then bind pose** — rebuild the base positions per frame with $\delta(\text{drive})$ | Update the `position` attribute; three still skins it | **No** — you are changing the input to the skinning, so the delta is *computed* from the pose but *applied* before it | Area/shape at the joint, approximately | One attribute upload per frame (1570×3 floats here); the delta is sheared by the blend. **This is what the shipped measurement does**: `skinLBS(mesh.pos.map((p,i) => vadd(p, deltas[i])), …)` |
| **R3 morph influence driven by pose** | `mesh.morphTargetInfluences[i] = f(angle)` | Selected on the CPU, applied before skinning | Same as R2, but on the GPU and with many targets | Needs a pre-authored target set; `morphAttributes.position[i][v] - base[i][v]` must be relative (`morphTargetsRelative = true`, [18.3](threejs-binding.md)) |
| **R4 custom chunk after `skinning_vertex`** | Inject $\delta$ computed from a pose texture/uniforms **after** the skin include, in every affected library | **Yes**, fully | The true residual | Must be patched in `meshphysical`, `shadow`, `depth`, `distance` for parity ([18.5](skinning-methods.md) §D.5 item 4); you are writing a skinning method |

**R2 is what this package executed** — and it is stated plainly here so no reader mistakes the 51.2 % → 68.3 % figure for a true pose-space deformation. The delta is computed from a `drive` constant, added to bind-space positions, then LBS'd. Under a real animation you would update `drive` per frame from `getWorldQuaternion` of the two bones and rebuild the delta; the acceptance numbers then become a *function of pose*, sampled at `drive = 0.7`.

Also required, and easy to forget: **bounding volumes.** `SkinnedMesh.computeBoundingBox/Sphere` iterate every vertex through `getVertexPosition` ([S26] VERIFIED), so they see the skinned base but, for R2, they see your modified `position` too — recompute the bound when the correction is large, or the mesh gets frustum-culled at an extreme pose. And **export**: an R2 delta that is not baked is invisible to glTF; a baked one must be documented, because the geometry no longer matches the spec's measurements ([18.8](rig-study.md)).

### D.5 Catalogue: which correction goes where, and what to drive it with

All drives are **angles from the local joint frame** ([18.1](skeleton-and-spaces.md)), normalised as `drive = clamp(angle / limit, 0, 1)` against the limits in `spec.mjs`. Limits quoted here are the shipped values with their sources, so a corrective is always tied to a range that has provenance rather than to a feeling.

| Correction | Region | Profile | Drive | Amplitude source | Signs it is needed |
| --- | --- | --- | --- | --- | --- |
| **Triceps / elbow bulge** | `armL/armR`, $t\in[0.15,0.85]$ | $\sin^2$ radial | `forearm.L` flexion / 143° (Zwerus 2017, n=352) | ≤ 12.6 mm triceps (`spec.mjs` A4 budget) | measured ring 51.2 % at 140° |
| **Biceps bulge on flexion** | `armL`, $t \in [0.25, 0.6]$ | $\sin^2$, anterior-biased radial (weight by $\max(0, \hat r \cdot \hat n_{\text{ant}})$) | same, plus an activation term | ≤ 5.4 mm biceps budget | biceps flat at end of flexion |
| **Elbow fold / slack skin** | posterior `armL`, narrow band near $t\approx0.5$ | displacement **along** the fold-normal, amplitude $\propto \sin^2(\text{flex}/2)$, offset toward the joint | elbow flexion | landmark uncertainty 12.6 mm at the lateral epicondyle (Cho & Reckelhoff 2019, n=16, `spec.mjs`) | skin vanishes into a knife edge; the measured roundness 0.536 is the number to beat |
| **Shoulder lift / trap bunching** | `shoulder`, `chest` | radial along the scapula spine | `upperArm` elevation **and** `clavicle` elevation (6° at 85° humeral elevation, Ludewig 2009, n=12) | subscapular 15.0 mm | arm raises without the shoulder — but check [18.4](weight-generation.md) §C.3 first: our 174.6 % ring is a **weight** fault |
| **Knee volume / rectus femoris** | `legL/legR` above the knee | $\sin^2$ radial, anterolateral bias | `shin` flexion / 135° (Rowe 2000 functional) | thigh circumference 62.4 cm ratio (ANSUR II) | patellar tendon disappears at full flexion |
| **Knee-under volume (compression)** | posterior `legL` | **inward** (negative amplitude), band at the calf's contact arc | knee flexion, gated by the measured closest approach across the knee (rest **0.0271 m** → squat **0.0149 m**, `node tests/squat_probe.mjs`) | calf 39.2 cm ratio | calf and thigh interpenetrate. Note this is contact, and the honest fix is a clearance pass at build time, not a delta |
| **Calf / gastrocnemius on plantarflexion** | `legR` posterior | $\sin^2$ over the belly | `foot` angle / 27° DF (Mudge 2014, n=53 **children** — do not extrapolate to adults without labelling it) | calf budget | heel lift produces a flat posterior calf; our heel-lift row shows LBS −0.66 % volume, so this is a silhouette fix, not a volume fix |
| **Abdominal compression / crease** | `pelvis`, `spine` | inward radial $\propto$ trunk flexion, plus a lateral bunching $\propto \lvert\text{twist}\rvert$ | `spine`/`chest` swing (20°/15° shipped) | suprailiac 12.2 mm | sitting, and axial rotation |
| **Groin/pelvis volume at the squat** | `pelvis` | **do not correct** | — | — | measured pelvis region area falls to **63.3 %** under LBS (92.2 % under DQS) at hips 120°/knees 130°; that is weights crushing the shell ([18.4](weight-generation.md) §E) |
| **Thenar / finger flexion** | `handL`, digits | per-phalanx $\sin^2$ | finger joint angles ([14.7](../14-human-construction/hands-feet.md)) | wrist 17.6 cm ratio | fist loses the palm cup. Not implemented in this build — `spec.mjs` lists digit joints only under `OPTIONAL_JOINT_IDS` |

The tag **`spec.mjs` A4 budget** throughout this file means `notes.skinThicknessBudget` as recorded in `src/spec.mjs` (triceps 12.6, subscapular 15.0, suprailiac 12.2, biceps 5.4 mm, with the code's own note *"skinfold = 2× adipose thickness; subtract ~1 mm dermis"*). The paper named in that file's source string is *Davidson et al. 2011, MSSE 43(3):542*; it was **not opened in this pass**, so every use of these millimetre values is tagged **REPORTED** here and **VERIFIED-as-shipped** for the code. Full note in [sources.md](sources.md) §Not independently verified.

### D.6 How to author a delta you can trust, in five checks

1. **Derive the drive from a joint angle, never from a vertex position**, and normalise by that joint's *documented* limit. A corrective keyed to a raw angle silently misfires when the pose is retargeted onto different proportions ([18.7](retargeting.md)).
2. **Bound the amplitude by a tissue budget with a source.** For this build: 12.6 / 15.0 / 12.2 / 5.4 mm (`spec.mjs` A4 budget, tagged REPORTED — see §C.2). If the amplitude you need exceeds the budget, the fault is upstream.
3. **Use a $C^1$ profile** ($\sin^2$, raised cosine). A $C^0$ profile is a crease that moves as the drive changes — the most distracting artefact you can produce.
4. **Measure a cross-section, not a screenshot.** Ring area **and** roundness ($4\pi A/P^2$, 1.0 = circle), because area can be restored while shape gets worse (D.3: bulge 0.5752 vs bulge+slide 0.5832 vs rest 0.977).
5. **Retest the invariant from [18.5](skinning-methods.md) §C.5 after adding a corrective**: at `drive = 0` everything must reduce to the uncorrected mesh bit-for-bit. Then verify at a *third* pose that you did not tune, so the amplitude is a function of drive and not a constant you hid.

---

## E. Errors

| Symptom | Likely cause | Diagnostic | Repair |
| --- | --- | --- | --- |
| The corrective does nothing | applied to `morphAttributes` but `morphTargetsRelative` mismatched, or `updateMorphTargets()` not called | print `mesh.morphTargetInfluences`, and the max abs of one target array | [18.3](threejs-binding.md) morph storage rules |
| The corrective is present at rest and gone in a pose (or the reverse) | the delta is in the wrong space: authored against the **deformed** surface but applied **before** skinning | set the pose to rest with a non-zero drive; if the shape changes at rest, your delta is world-space | re-author in bind space from rest joint positions (listing D.1) |
| The limb grows a lump that does not bend with it | delta added after skinning on the CPU but geometry skinned on the GPU (R2/R4 confusion) | render vs CPU readback comparison | one pipeline, and parity in the depth pass |
| Corrective is right at 90° and wrong at 140° | amplitude hard-coded instead of `× drive` | sweep `drive` (done above: 51.2 → 59.4 → 68.3 → 76.5 %) | make every term a function of a normalised drive |
| A crease appears at the edge of the corrected band | non-$C^1$ profile, or the region mask is a hard cut | plot displacement vs $t$ | $\sin^2$ ends, or taper the mask by geodesic distance ([18.4](weight-generation.md) §C.2) |
| Two corrections combine differently than authored | layer order / non-commutativity [S13] | apply A→B and B→A on the CPU and diff | fix and document the chain (§D.4) |
| Corrective makes volume loss worse | it is shear-shaped, not volume-shaped | recompute `meshVolume` after the delta | better weights or DQS first ([18.5](skinning-methods.md)) |
| Shadow silhouette has no bulge | morphs apply before skinning in `shadow.glsl.js` too, but a CPU-side R2 delta never reaches the shadow geometry unless the position attribute is the one being drawn | render a bulged limb onto a receiving plane | patch all libraries, or accept R2's single source of truth (the position attribute) |
| `FABRIK`/PSD import fails | not in three 0.187.0 | grep the package: 0 files | implement (§D.4 R4) or drop |

---

## F. Skill rule

1. **Three.js r187 applies morphs BEFORE skinning** (`meshphysical.glsl.js` lines 40–42, and the same order in `shadow`/`depth`/`distance`). Corrective blend shapes are **not** implementable with `morphAttributes` alone. Decide the deformation chain first; drive influences or deltas from the CPU, or patch after `skinning_vertex` in every affected library.
2. **Author deltas in bind space, drive them from normalised joint angles, cap the amplitude by a sourced tissue budget.** This build's caps are 12.6 / 15.0 / 12.2 / 5.4 mm of subcutaneous thickness.
3. **$\sin^2$ in bone parameter** is the default profile: zero at the band ends with zero slope, so the corrective switches off without a crease. Avoid multi-quadric (extrapolates to ∞) and Shepard (zero derivative at data points, extrapolates to the data mean) [S13].
4. **If PSD is what you want, [S13] is the specification, not a summary**: Gaussian basis, $w = \Phi^{-1}d$ (least squares is equivalent), $3(n-1)$-dimensional pose space, 1–10 poses, deltas in the **local** frame so rigid motion yields $\delta = 0$, per-control-vertex solves, cost at setup, singular $\Phi$ is user error, and layered spaces **do not commute**.
5. **Measure ring area *and* roundness.** The shipped elbow corrective recovers **17.1 of the 48.8 percentage points** lost at 140° (51.2 % → 68.3 % of rest area), leaves roundness at 0.583 against a rest 0.977, and would need ~30 mm nominal amplitude — over twice the available tissue — to fully restore the section. Quote all of that, never the 68.3 % alone.
6. **A corrective never substitutes for a fix.** The measured squat failures (−36.11 % volume, pelvis area 63.3 %) are weighting and self-intersection defects. Fix those first ([18.4](weight-generation.md) §E).
7. **Label the citation hazards**: [S5] is example-skin fitting (not DQS), Chao 2010 is *A Simple Geometric Model* [S23], Joshi 2007 is *Harmonic Coordinates* [S12], and the eight corrective/PSD papers listed in §warning are NOT-FOUND.
