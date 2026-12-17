[Package index](../index-human-14-18.md) / [Rigging and deformation](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Weight generation: turning a mesh and a skeleton into `skinIndex` / `skinWeight`

**Guide 18** · Topic 18.4 · Weight generation

> **Read when** the character binds but deforms in the wrong places; when a weight blows up across the armpit or groin; when the left and right limbs behave differently; when automatic weighting is too slow or needs assets you do not have; or when a validator rejects your `skinWeight` sums.

**Required inputs**

| Input | Type / space | Where it comes from | Notes |
| --- | --- | --- | --- |
| A welded **logical mesh** | `pos: [x,y,z][]` in metres, mesh-local space; `faces: [a,b,c][]`; `region: string[]` | [14.8 topology-and-surface](../14-human-construction/topology-and-surface.md), produced by the loft in Guide 14 | Must be the *logical* (welded) vertex set, not the render set. Weights are per logical vertex. |
| A `CharacterSpec` with `joints[id].restWorld` | metres, world space at rest | [18.1 skeleton-and-spaces](skeleton-and-spaces.md) | `restWorld` is the joint origin, not a segment endpoint. |
| A bone order | `string[]`, index → bone | `Object.keys(spec.joints)` | 22 bones for the shipped character. The order defines what `skinIndex` values mean. |
| Per-bone region predicate | `REGION_RULES[id]`, a function of a region string returning a boolean | `src/rig.mjs` (module-private) | The only "art direction" the scheme needs, and it is derived from construction, not painting. |

**Expected outputs**

| Output | Type | Contract |
| --- | --- | --- |
| `skinIndex` | `Uint16Array(V * 4)` | Bone-array indices, all `< boneCount`; no duplicated **non-zero** joint per vertex |
| `skinWeight` | `Float32Array(V * 4)` | Non-negative; sum within the tolerance budget in §D.7; zero-padding reuses slot 0's index |
| `stats` | object from `reportWeights` | `minWeightSum`, `maxWeightSum`, `invalidEntries`, `unusedBones`, `influencesPerVertex`, `verticesWithOneInfluence`, `verticesWithFour`, `boneCoverage` |

**Prerequisites** — [18.1](skeleton-and-spaces.md) (rest world positions, bone order), [14.5](../14-human-construction/torso-and-junctions.md) (why the armpit and groin are junctions with real concavities), [14.8](../14-human-construction/topology-and-surface.md) (logical vs render vertices, seams).

**Related topics** — [18.3 threejs-binding](threejs-binding.md) (how the arrays reach the GPU), [18.5 skinning-methods](skinning-methods.md) (what weights *do* once bound), [18.6 corrective-deformation](corrective-deformation.md) (what weights cannot fix), [14.8 topology-and-surface](../14-human-construction/topology-and-surface.md).

> **Correction warning.** The `autoSkin()` listing in the existing skill — Guide 06 §5.3, "auto-skinning by distance falloff", `w = 1 / max(d, 1e-4)^falloff` over the four nearest **bone segments** by straight-line (Euclidean) distance — is a **starting heuristic only**, and on a real connected humanoid body it is measurably wrong. Re-implemented verbatim against character A and run here (command `node tests/legacy_probe.mjs`), it produces **584 influences above 2 % on the contralateral side's bone** across the 1208 bilateral vertices tested, with a worst case of **0.9667** — vertex 1536, region `footR`, receives **96.67 %** of its weight from `foot.L`, because the two forefeet overlap in straight-line space near the midline. The shipped graph-geodesic scheme produces **0** such influences and a worst contralateral weight of **0.0000** on the same mesh. Straight-line distance has no concept of the surface: it crosses the axilla, the groin and the inside of a bent elbow as if through air. See §C.3 for the mechanism and [audit](audit.md) §Supersession for the disposition of Guide 06 §5.3.

> **Do not re-add these citations.** Several names that circulate for this topic were searched for and **do not exist**; they are listed so the next author does not put them back. NOT-FOUND (verified absent from the reference list used in this build, and unsupported by any opened source): *Maharana et al. 2017 "Skinning Space Animation"*; *Mahmud et al. 2012*; *"Constrained dual quaternion blending"*; *"Directed Automation for Articulated Character Rigging"*; *Joshi, "Mean Value Coordinates for Articulated Deformation", SGP 2007* (Joshi et al. 2007 is *Harmonic Coordinates* in ACM TOG, [S12]); *"Complementary mesh"* (Chao 2010 — the real paper is *A Simple Geometric Model for Elastic Deformations* [S23]); *"angle-based / rotational-invariant JDDC"*; *"Gaussian RBF pose-space deformation, Wakabayashi 2018"*. Also: **no published paper states an LBS volume-loss percentage.** The 51.2 % elbow ring area at 140° quoted throughout this package is **our measurement on our mesh and our rig**, never a literature value.

---

## A. When to use which weighting method

| Situation | Route |
| --- | --- |
| You generated the mesh procedurally and own its region labels | **This chapter's shipped route**: region-masked Dijkstra graph geodesic + inverse-square falloff. No external asset, no solver, ~20 ms. |
| You have a clean watertight mesh **and** can afford a tetrahedral mesher and a sparse QP solver at build time | Bounded biharmonic weights [S8] — strictly better properties, minutes not milliseconds, still a one-time CPU bake. |
| You have an imported art mesh that is non-manifold, has holes, overlapping shells or loose parts | Geodesic voxel binding [S10] — this is exactly the problem it exists for; you need a voxel library, not a tet mesh. |
| You want shape-aware falloff on a clean triangle soup with no volumes | Heat-method geodesic distances [S11] then the same falloff; replaces Dijkstra with a better metric at ~the same cost profile. |
| The character is a robot / rigid segmented thing whose parts do not share a surface | Analytic segment weights are fine and simplest. Nothing bleeds because nothing is connected. |
| An animator is available and the shot is a hero close-up | Paint or repair by hand. Every automatic method here is a starting point, and [S7]/[S8] are both documented as needing artist cleanup at the hips and shoulder/neck. |

If none of the above applies because you are *debugging*: §E maps symptoms to causes.

---

## B. Interface

The shipped entry point, verbatim from `src/rig.mjs`:

```js
// listing B.1 — complete, from src/rig.mjs (executed: node tests/acceptance.mjs)
export function generateWeights(mesh, spec, boneOrder, opts = {}) {
  const falloff = opts.falloff ?? 2;
  const seedLimit = opts.seedLimit ?? 18;
  const prune = opts.prune ?? 0.004;
  const adj = adjacency(mesh);
  const V = mesh.pos.length;
  const dists = {};
  for (const id of boneOrder) {
    const j = spec.joints[id];
    if (!j) continue;
    const filter = REGION_RULES[id];
    const seeds = boneSeeds(mesh, j.restWorld, filter ? (r) => filter(r) : null, seedLimit);
    dists[id] = distFromSeeds(adj, seeds, opts.maxDistance ?? 0.6);
  }
  const skinIndex = new Uint16Array(V * 4);
  const skinWeight = new Float32Array(V * 4);
  const raw = new Float32Array(V * boneOrder.length);
  const d0 = opts.d0 ?? 0.012;                 // metres: flat core around the axis
  for (let v = 0; v < V; v++) {
    let sum = 0;
    for (let bi = 0; bi < boneOrder.length; bi++) {
      const d = dists[boneOrder[bi]][v];
      const w = Number.isFinite(d) ? 1 / Math.pow(Math.max(d, d0), falloff) : 0;
      raw[v * boneOrder.length + bi] = w;
      sum += w;
    }
    if (sum === 0) {
      // fallback region: the nearest bone by straight-line distance, so no
      // vertex is ever left unweighted (three would otherwise collapse it)
      let best = 0, bd = Infinity;
      for (let bi = 0; bi < boneOrder.length; bi++) {
        const j = spec.joints[boneOrder[bi]];
        if (!j) continue;
        const p = mesh.pos[v];
        const dd = Math.hypot(p[0] - j.restWorld[0], p[1] - j.restWorld[1], p[2] - j.restWorld[2]);
        if (dd < bd) { bd = dd; best = bi; }
      }
      skinIndex[v * 4] = best;
      skinWeight[v * 4] = 1;
      continue;
    }
    const cand = [];
    for (let bi = 0; bi < boneOrder.length; bi++) {
      const w = raw[v * boneOrder.length + bi] / sum;
      if (w > 0) cand.push([w, bi]);
    }
    cand.sort((a, b) => b[0] - a[0]);
    const kept = cand.filter(([w], i) => i < 4 && w >= prune);
    const use = kept.length ? kept : [cand[0]];
    let ks = 0;
    for (const [w] of use) ks += w;
    for (let k = 0; k < 4; k++) {
      if (k < use.length) {
        skinIndex[v * 4 + k] = use[k][1];
        skinWeight[v * 4 + k] = use[k][0] / ks;
      } else {
        skinIndex[v * 4 + k] = use[0][1];
        skinWeight[v * 4 + k] = 0;
      }
    }
  }
  return { skinIndex, skinWeight, V, boneOrder, stats: reportWeights(skinWeight, skinIndex, boneOrder, V) };
}
```

Tunables actually used for the measured character (and where they came from):

| Option | Value used | Unit | Provenance | Why |
| --- | --- | --- | --- | --- |
| `falloff` | 2 | dimensionless exponent *p* | DEFAULT, inherited from the legacy heuristic it replaces | `p→1` flattens toward `1/n`; `p→8` isolates bones. Measured sweep in §C.4. |
| `d0` | 0.012 | **metres** | DEFAULT; ≈ the 12.6 mm triceps skinfold budget in `spec.mjs` `notes.skinThicknessBudget` | Stops `1/d²` diverging on the bone axis; creates a flat-weight plateau of radius `d0`. |
| `seedLimit` | **16** (acceptance) vs code default **18** | vertices | DEFAULT | Seeds per bone. The mismatch between the code default and the run parameter is a real inconsistency — see §E. |
| `prune` | 0.004 | normalised weight | DEFAULT; = 0.23 % of stature in effect (4 mm of weight-mass, see §D.7) | Drops negligible influences so the 4 slots carry real bones. |
| `maxDistance` | 0.6 | **metres** (graph geodesic) | DEFAULT; ≈0.34·H at H = 1.75 m | Bounds the Dijkstra frontier; also the only thing that keeps a bone from reaching the far side of the body. |
| `inferences` | 4 | per vertex | **VERIFIED** — hard-coded in `src/renderers/shaders/ShaderChunk/skinning_vertex.glsl.js` and required by glTF [S19] | Not a choice. |

`reportWeights` — the only honest gate on the output (verbatim):

```js
// listing B.2 — complete and verbatim from src/rig.mjs
export function reportWeights(skinWeight, skinIndex, boneOrder, V) {
  let minSum = Infinity, maxSum = -Infinity, bad = 0, unused = new Set(boneOrder.map((_, i) => i));
  let nonZero = 0;
  const perBone = new Map();
  for (let v = 0; v < V; v++) {
    let s = 0;
    for (let k = 0; k < 4; k++) {
      const w = skinWeight[v * 4 + k];
      s += w;
      if (w > 0) { nonZero++; perBone.set(skinIndex[v * 4 + k], (perBone.get(skinIndex[v * 4 + k]) || 0) + 1); unused.delete(skinIndex[v * 4 + k]); }
      if (w < 0 || skinIndex[v * 4 + k] >= boneOrder.length) bad++;
    }
    minSum = Math.min(minSum, s); maxSum = Math.max(maxSum, s);
  }
  return {
    vertices: V, minWeightSum: minSum, maxWeightSum: maxSum,
    invalidEntries: bad, unusedBones: [...unused].map(i => boneOrder[i]),
    influencesPerVertex: nonZero / V,
    verticesWithOneInfluence: countExact(skinWeight, V, 1),
    verticesWithFour: countExact(skinWeight, V, 4),
    boneCoverage: [...perBone.entries()].map(([i, c]) => [boneOrder[i], c]).sort((a, b) => b[1] - a[1])
  };
}
function countExact(sw, V, want) {
  let n = 0;
  for (let v = 0; v < V; v++) { let c = 0; for (let k = 0; k < 4; k++) if (sw[v * 4 + k] > 0) c++; if (c === want) n++; }
  return n;
}
```

`countExact` counts **slots with weight strictly greater than 0**, so a zero-weight padded slot never inflates the histogram. `minWeightSum`/`maxWeightSum` are accumulated in float64 over four float32 reads, which is why they expose the storage floor rather than any algorithmic error (§D.7).


---

## C. Why a graph geodesic, and not a distance

### C.1 The design space, priced honestly

| Method | What it needs that you might not have | Typical cost on a 50 k-vertex biped | Shape-aware? | Properties you get for free | Source |
| --- | --- | --- | --- | --- | --- |
| **Analytic segment weights** (point/segment distance, no falloff normalisation) | Nothing. Just joint positions. | milliseconds | No | None | — (baseline) |
| **Region masks / vertex maps** | A reliable `region` label per vertex. This package has one because the loft writes it. | milliseconds | Partly (by construction) | Hard control of who can reach whom; no leakage between masked parts | used as a **support** to the shipped method |
| **Normalised inverse-distance falloff (Shepard)** | Nothing | milliseconds | No | Partition of unity *by construction*, nothing else | critique [S9] |
| **Laplacian / Poisson surface blendshapes** (Baran–Popović automatic rigging) | A mesh that **bounds a connected volume**, surface cotangent Laplacian, sparse linear solver; joints must be placed by another method | 12.6 s @ 19,001 v, 56.8 s @ 34,339 v, 77.1 s @ 56,856 v, mean 31.3 s; attachment alone 0.9–3.2 s (timings as published, 1.73 GHz Core Duo) | Yes | Σw = 1 follows automatically from summing Eq (1) over bones | [S7] |
| **Heat-method / geodesic falloff** | A sparse symmetric linear solve on the mesh (Laplacian factorisation); no volumes | one factorisation + one solve per bone; on the order of Baran's attachment time, dominated by the factorisation | Yes | Monotone-with-geodesic falloff; smooth across junctions | [S11] |
| **Geodesic voxel binding** | A sparse voxelisation library; a geodesic distance field in a grid; handling of degenerate/non-manifold/non-watertight/multi-component input is the whole point of it | production-feasible; not measured here | Yes | Tolerates dirty art meshes; interior paths | [S10] — **Autodesk**, Proc. SCA 2013, DOI 10.1145/2485895.2485919; journal version Dionne & de Lasa 2014, IEEE TVCG 20(10), DOI 10.1109/TVCG.2014.2321563 |
| **Bounded biharmonic weights** | A **tetrahedral** mesh of the body's interior (Triangle / TetGen, "seconds") **and** a sparse quadratic-program solver | per handle: Armadillo 142,073 tets → 12.087 s; Mouse 112,355 → 8.446 s; Hand 51,263 → 3.127 s (2.66 GHz Xeon). So ≈20 bones on a 50 k-vertex character is **minutes** | Yes | Non-negative, in [0,1], partition of unity, global — the strongest property set available | [S8] |
| **Harmonic coordinates** | A cage **enclosing** the shape; no mesh topology requirement | not measured | Yes (cage-aware) | Meshless; smooth | [S12] |
| **Elasticity-inspired / swing–twist deformers** | Per-joint deformer setup; not a weight generator | runtime cost per vertex | Yes | Recovers rigid-body behaviour locally | [S4] |

Two facts collapse this list for a code-only package. First, **[S7] requires the mesh to bound a connected volume and its own joint placement is documented to place degree-2 joints (knee, elbow) incorrectly and to be hardest at the hips and shoulder/neck**; 13 of 16 blind-test models rigged correctly — which is a *great* result for a 2007 paper and a bad reason to skip your own region labels. Second, **[S8] is a quadratic program with bounds, not a linear program**, and needs a tet mesh; its stated per-handle times are seconds each, which multiplies by bone count.

> Common misreading to avoid: [S8]'s optimisation is
> $$\arg\min_{w_j}\ \sum_j \tfrac12 \lVert \Delta w_j \rVert^2\,dV \quad\text{s.t.}\quad w_j\big\rvert_{H_k} = \delta_{jk},\ \ w_j \text{ linear on cage faces},\ \ \sum_j w_j(p) = 1,\ \ 0 \le w \le 1,$$
> i.e. a **QP** (quadratic objective *with inequality bounds*). Calling it "an LP" is wrong and will send you to the wrong solver. Dropping the partition-of-unity constraint and normalising afterwards gives roughly a **50× speedup** at the price of a mean absolute weight error of **4.3e-3** and a maximum of **1.8e-1** [S8, VERIFIED transcription] — and note what that maximum means: 18 % of a weight is a visible band on a limb.

### C.2 What is actually feasible with no external assets

Constraints this package honours: no imported meshes, no volumetric mesh, no sparse QP solver, no GPU precompute, no pretrained rig, plain JavaScript, one-time cost only. That leaves one route that is shape-aware and cheap:

```
region mask  →  seed set  →  Dijkstra over mesh EDGES  →  geodesic d  →  w = 1/max(d,d0)^p
                                                              ↓
                                     top-4, prune, renormalise → skinIndex / skinWeight
```

It is shape-aware because the path must walk the surface triangulation. It is cheap because Dijkstra with a binary heap over `E ≈ 3V/2` edges and 22 sources is O(B·(E log E)) ≈ 22 × 2355 × 11 ≈ 5.7·10⁵ heap operations — measured end to end at **19.2–22.2 ms** for character A (`generateWeights(A) wall time: 22.2 ms` and `19.225 ms` on two separate `node` runs; 1570 vertices, 3136 faces, 22 bones). For scale, [S7]'s smallest reported model is 19,001 vertices — **12.1×** this mesh — taking 12.6 s; the two are not directly comparable (different algorithm, different hardware, and their time includes joint placement and a linear solve), but the order-of-magnitude gap is the point.

**Graph geodesic is an approximation.** It overestimates true geodesic distance (shortest path along edges ≥ shortest path on the surface), and the error is largest exactly where you care: coarse triangulation near a joint. With the shipped 20- and 16-vertex rings the overestimate is bounded by the ring chord error, which for a 20-gon is 1 − cos(π/20) ≈ **2.46 %** of the ring radius per half-segment — DERIVED, and it is the reason this route degrades gracefully rather than catastrophically on a coarse procedural body. The upgrade path when it is not enough is [S11] (heat method): same falloff, same seeds, same pruning, better metric, needs only a sparse Laplacian solve.

### C.3 Armpit and groin leakage: the mechanism, and the measurement

The axilla is a **concavity**. A vertex in the armpit is Euclidean-close to `chest`, `neck` and `clavicle` because the torso wall is a few centimetres of air away, but geodesically far because the surface path must go around the deltoid. Straight-line distance sees through air; geodesic distance does not. This is precisely [S9]'s objection to shape-blind weights and the reason [S10] and [S11] exist.

Measured, character A, vertex 392 (region `armL`, position `[-0.1809, 1.3599, 0.0070]`), command `node tests/legacy_probe.mjs`:

| Bone | Legacy Euclidean capsule falloff | Shipped graph geodesic |
| --- | --- | --- |
| `upperArm.L` | 0.7382 | 0.0153 |
| `clavicle.L` | 0.2068 | 0.9847 |
| `chest` | **0.0310** | 0.000677 |
| `spine` | **0.0240** | (not in top set) |
| `neck` | (5th, pruned) | 0.001381 |

Torso bones hold **5.5 %** of a pure-arm vertex under the legacy rule and **0.2 %** under the geodesic rule. Across the whole body the effect is far worse than one vertex suggests: **584 contralateral influences > 2 %** for legacy, worst **0.9667**, versus **0** for the shipped scheme.

At the groin (vertex 731, region `legL`, `[-0.0111, 0.7798, 0.0383]`) the same comparison gives `thigh.R` **0.1533** under the legacy rule versus **0.001211** under the geodesic rule, and it puts `root` at 0.5209 — a trajectory bone that should never deform the thigh at all.

> **Honest counter-example, measured.** Shape-aware distance removes *cross-body* leakage; it does not remove *seed* bias. Vertex 392 sits exactly on a `clavicle.L` seed, so its geodesic distance to that bone is 0 and the `d0` clamp gives raw weight `1/0.012² = 6944.4`, which is why it ends up 98.47 % clavicle and only 1.53 % upper arm. An armpit vertex that should blend arm into torso instead sticks to the shoulder girdle. This is a known, reproducible defect of the shipped scheme (§E, row "armpit is welded to the shoulder"). The fix is not a better distance; it is fewer/tighter seeds, or a seed set that excludes the joint's own support ring from the falloff's maximum.

### C.4 What the falloff exponent actually controls (measured)

[S9]'s critique of normalised inverse-distance ("Shepard") weights, verbatim in substance: after normalisation **"the notion of farther becomes relative"**, all weights tend to `1/n` when the distances are comparable, the weights are **non-monotonic with local extrema between handles**, and the exponent is a **crude control**. Measured on the same three vertices (`node tests/legacy_probe.mjs`), normalising the four nearest segment distances at different exponents:

```
v392 dists 0.037,0.070,0.181,0.206 m   1/n = 0.250
  p=0.5 [0.384,0.279,0.174,0.163]   p=1 [0.522,0.276,0.107,0.094]
  p=2   [0.738,0.207,0.031,0.024]   p=4 [0.925,0.073,0.002,0.001]
  p=8   [0.994,0.006,0.000,0.000]
v731 dists 0.040,0.055,0.073,0.123 m   1/n = 0.250
  p=0.5 [0.317,0.269,0.233,0.180]   p=1 [0.386,0.279,0.210,0.125]
  p=2   [0.521,0.271,0.153,0.054]   p=4 [0.731,0.198,0.063,0.008]
  p=8   [0.925,0.068,0.007,0.000]
v415 dists 0.039,0.144,0.164,0.205 m   1/n = 0.250
  p=0.5 [0.410,0.213,0.199,0.178]   p=1 [0.591,0.159,0.139,0.111]
  p=2   [0.860,0.062,0.048,0.030]   p=4 [0.991,0.005,0.003,0.001]
  p=8   [1.000,0.000,0.000,0.000]
```

Plain-language reading: at `p=0.5` the vertex cannot tell a 4 cm bone from a 20 cm one (0.41 vs 0.18 — "farther" has become relative, exactly [S9]'s phrase). At `p=8` the weights become a hard switch: the nearest bone takes everything and the joint line becomes a crease, because a weight jumping from 1.000 to 0.000 between two adjacent vertices is a surface discontinuity, not a blend. `p=2` is where the shipped build sits, and it is a **DEFAULT**, not a finding: the only defensible statement about `p` is that it trades crease risk against bleed radius and you must sweep it on your own body.

### C.5 Why convex weights are not a design constraint here (and where they are)

The shipped weights are non-negative and sum to 1 — they satisfy [S19] and three.js's L1 renormalisation trivially. Worth knowing for [18.5](skinning-methods.md): **dual quaternion blending does not require convex weights** because it is homogeneous of degree 0 in `w` [S3, VERIFIED], so a weighting method that produced negatives would still be usable there. LBS would not: a negative weight pulls a vertex along the wrong transform.

---

## D. Build

### D.1 Adjacency: the graph the geodesic runs on

```js
// listing D.1 — complete, from src/rig.mjs
export function adjacency(mesh) {
  const adj = mesh.pos.map(() => []);
  for (const F of mesh.faces) {
    for (let i = 0; i < 3; i++) {
      const a = F[i], b = F[(i + 1) % 3];
      const w = Math.hypot(mesh.pos[a][0] - mesh.pos[b][0], mesh.pos[a][1] - mesh.pos[b][1], mesh.pos[a][2] - mesh.pos[b][2]);
      adj[a].push([b, w]);
      adj[b].push([a, w]);
    }
  }
  return adj;
}
```

Edges are added twice (once per incident face) when a face shares an edge with another face; the Dijkstra is unaffected because it takes the minimum, but the adjacency list carries duplicate entries, so memory is ~2× the true edge count. Not a correctness issue; noted because a production rewrite would deduplicate. **Runs on the welded logical mesh** — see §D.5 for why the render mesh is the wrong input.

### D.2 Multi-source Dijkstra

```js
// listing D.2 — complete, from src/rig.mjs
export function distFromSeeds(adj, seeds, maxCost = 1e9) {
  const n = adj.length;
  const d = new Float64Array(n).fill(Infinity);
  const heap = [];
  for (const s of seeds) { d[s] = 0; heap.push([0, s]); }
  // binary heap
  const hs = heap.map(([k, v]) => [k, v]);
  const push = (item) => {
    hs.push(item);
    let i = hs.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (hs[p][0] <= hs[i][0]) break; [hs[p], hs[i]] = [hs[i], hs[p]]; i = p; }
  };
  const pop = () => {
    const top = hs[0], last = hs.pop();
    if (hs.length) {
      hs[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < hs.length && hs[l][0] < hs[m][0]) m = l;
        if (r < hs.length && hs[r][0] < hs[m][0]) m = r;
        if (m === i) break;
        [hs[m], hs[i]] = [hs[i], hs[m]];
        i = m;
      }
    }
    return top;
  };
  for (const it of heap.slice(1)) { /* seeds already in hs */ }
  hs.length = 0;
  for (const s of seeds) push([0, s]);
  while (hs.length) {
    const [dd, v] = pop();
    if (dd > d[v] || dd > maxCost) continue;
    for (const [w, len] of adj[v]) {
      const nd = dd + len;
      if (nd < d[w]) { d[w] = nd; push([nd, w]); }
    }
  }
  return d;
}
```

Two dead statements are worth flagging so nobody "fixes" them into a bug: `const n = adj.length;` is unused (the `Float64Array` sizes itself from `adj.length` via the `fill`), and the `for (const it of heap.slice(1)) {}` loop has an empty body. `hs.length = 0` then correctly rebuilds the heap from the seed set. `d` is `Float64Array` deliberately: distances feed `1/d²`, and accumulating `float32` edge lengths over a 0.6 m path is the kind of precision loss §D.7 is about.

### D.3 Seeds and region masks

```js
// listing D.3 — complete, from src/rig.mjs
export function boneSeeds(mesh, jointPos, regionFilter, limit = 24) {
  const scored = [];
  for (let v = 0; v < mesh.pos.length; v++) {
    if (regionFilter && !regionFilter(mesh.region[v])) continue;
    const p = mesh.pos[v];
    scored.push([Math.hypot(p[0] - jointPos[0], p[1] - jointPos[1], p[2] - jointPos[2]), v]);
  }
  scored.sort((a, b) => a[0] - b[0]);
  return scored.slice(0, limit).map(s => s[1]);
}
```

Note the deliberate asymmetry: **seeds** are chosen by *Euclidean* distance (the joint is a 3-D point and the nearest surface patch to it is physically where the bone is), while **falloff** uses *geodesic* distance (the influence must spread along the surface). Using geodesic distance to pick seeds would be circular — the seeds define the geodesic field.

```js
// listing D.4 — complete, from src/rig.mjs. NOT exported: this const is
// module-private, so any probe that needs per-bone distances must duplicate it
// (tests/wg_probe.mjs does) — an interface smell worth fixing.
const REGION_RULES = {
  pelvis: r => /^(pelvis|spine)/.test(r) || /^leg[LR]/.test(r),
  spine: r => /^(pelvis|spine|chest)/.test(r),
  chest: r => /^(spine|chest|shoulder|neck|arm[LR])/.test(r),
  neck: r => /^(chest|neck|shoulder)/.test(r),
  head: r => /^(neck|head)/.test(r),
  'clavicle.L': r => /^(shoulder|chest|armL)/.test(r),
  'clavicle.R': r => /^(shoulder|chest|armR)/.test(r),
  'upperArm.L': r => /^armL/.test(r),
  'upperArm.R': r => /^armR/.test(r),
  'forearm.L': r => /^armL/.test(r),
  'forearm.R': r => /^armR/.test(r),
  'hand.L': r => /^(armL|handL|digitL)/.test(r),
  'hand.R': r => /^(armR|handR|digitR)/.test(r),
  'thigh.L': r => /^legL/.test(r),
  'thigh.R': r => /^legR/.test(r),
  'shin.L': r => /^legL/.test(r),
  'shin.R': r => /^legR/.test(r),
  'foot.L': r => /^(legL|footL|toeL)/.test(r),
  'foot.R': r => /^(legR|footR|toeR)/.test(r),
  'toe.L': r => /^(footL|toeL)/.test(r),
  'toe.R': r => /^(footR|toeR)/.test(r)
};
```

`REGION_RULES` has **21 keys**; `boneOrder` has **22** bones. The missing one is `root`, and that is a live defect:

```
root seeds 1451:footR 849:footL 850:footL 851:footL 1450:footR 1452:footR 848:footL
             865:footL 1467:footR 866:footL 1466:footR 833:footL 1435:footR 834:footL 1434:footR
root max weight 0.9902 at vertex 866 region footL
vertices with root >5%: 254      vertices with root >30%: 109
root coverage ["root", 365]     (the highest of any bone)
```
(`node -e` probe against `src/rig.mjs`, character A.) With no region rule, `root`'s seed set is the 16 vertices nearest the origin `[0,0,0]` *globally* — and `root` sits at ground level between the feet, so all sixteen seeds are sole vertices. `root` therefore becomes the best-covered bone in the rig and takes up to 99 % of the weight of left-foot vertices. Because `root` has no `.L`/`.R` counterpart, it is also the direct cause of the worst mirror asymmetry in §D.6. Harm is limited only because `root` is a trajectory bone that no acceptance pose rotates; the moment you give it a translation or a rotation the feet will move with it. **Repair**: add `root: r => /^(pelvis|spine)$/.test(r)`, or exclude `root` from `boneOrder` for weighting and drive the body through `pelvis`.

### D.4 Worked numerical example: before and after pruning

All figures below are from `node tests/wg_probe.mjs` on character A (1570 logical vertices, 3136 triangles, 22 bones, H = 1.75 m, seed 1418). Options as run: `falloff 2, seedLimit 16, prune 0.004, d0 0.012, maxDistance 0.6`.

**Armpit — vertex 392, region `armL`, position `[-0.1809, 1.3599, 0.0070]`**

| Bone | geodesic *d* (m) | raw `1/max(d,0.012)²` | normalised (pre-prune) | kept? | Euclidean *d* to joint (m) |
| --- | --- | --- | --- | --- | --- |
| `spine` | 0.5889 | 2.8837e+0 | 0.000406 | no | 0.3258 |
| `chest` | 0.4562 | 4.8059e+0 | 0.000677 | no | **0.2058** |
| `neck` | 0.3193 | 9.8095e+0 | 0.001381 | no | **0.2213** |
| `head` | 0.4235 | 5.5750e+0 | 0.000785 | no | 0.3377 |
| `clavicle.L` | **0.0000** | **6.9444e+3** | 0.977687 | **YES** | 0.1068 |
| `upperArm.L` | 0.0963 | 1.0781e+2 | 0.015179 | **YES** | 0.0810 |
| `forearm.L` | 0.2396 | 1.7415e+1 | 0.002452 | no | 0.2311 |
| `hand.L` | 0.4772 | 4.3921e+0 | 0.000618 | no | 0.4798 |
| `clavicle.R` | 0.5875 | 2.8977e+0 | 0.000408 | no | 0.2806 |
| `upperArm.R` | 0.5875 | 2.8977e+0 | 0.000408 | no | 0.3950 |

Raw sum = 7102.9357. **Final four slots:** `[clavicle.L(6)=0.984712, upperArm.L(7)=0.015288, clavicle.L(6)=0.000000, clavicle.L(6)=0.000000]`, final sum 0.999999986030.

Walk the arithmetic once so it transfers:
1. `clavicle.L` distance is 0, clamped to `d0 = 0.012`, giving raw `1/0.012² = 6944.44` — matches the printed 6.9444e+3 exactly. This is the plateau.
2. `upperArm.L` at 0.0963 m gives `1/0.0963² = 107.81`.
3. Normalise over **all** bones that reached this vertex: `107.81 / 7102.94 = 0.015179`.
4. Prune: everything below `0.004` is dropped even if it is in the top 4 — so `chest` (0.000677) and `neck` (0.001381) never get a slot despite being the 3rd and 4th largest by weight in the raw list. (Check: the code sorts *then* filters on `i < 4 && w >= prune`, so rank and threshold are applied together.)
5. Renormalise over the kept set: `0.977687/(0.977687+0.015179) = 0.984712`. ✓
6. Unused slots get slot 0's index with weight exactly `0.0`, which keeps `Vector4.manhattanLength()` unchanged and keeps glTF's "no duplicated **non-zero** joint" rule satisfied ([18.3 threejs-binding](threejs-binding.md) §normals and padding).

Contrast with what the same vertex gets from **joint-point** Euclidean falloff: `upperArm.L 0.4137, clavicle.L 0.2378, chest 0.0640, neck 0.0554` — 11.9 % of an arm vertex owned by the torso.

**Groin — vertex 731, region `legL`, position `[-0.0111, 0.7798, 0.0383]`**

| Bone | geodesic *d* (m) | raw | normalised (pre-prune) | kept? | Euclidean *d* to joint (m) |
| --- | --- | --- | --- | --- | --- |
| `pelvis` | 0.0321 | 9.6833e+2 | 0.493225 | **YES** | 0.1233 |
| `spine` | 0.3931 | 6.4708e+0 | 0.003296 | no | 0.3117 |
| `chest` | 0.5258 | 3.6165e+0 | 0.001842 | no | 0.4838 |
| `thigh.L` | 0.0321 | 9.6833e+2 | 0.493225 | **YES** | 0.1326 |
| `shin.L` | 0.2870 | 1.2144e+1 | 0.006186 | **YES** | 0.2888 |
| `foot.L` | 0.7087 | 1.9909e+0 | 0.001014 | no | 0.7076 |
| `thigh.R` | 0.6485 | 2.3781e+0 | **0.001211** | no | **0.1409** |

Raw sum = 1963.2552. **Final:** `[pelvis(1)=0.496884, thigh.L(10)=0.496884, shin.L(11)=0.006232, pelvis(1)=0.000000]`, sum 0.999999989755.

This row is the whole argument of the chapter in one number: **`thigh.R` is 0.1409 m from this vertex in a straight line and 0.6485 m along the surface.** Under Euclidean falloff the right thigh would take 18.7 % of a left-groin vertex; under the geodesic it takes 0.12 % and the prune removes it entirely.

**Mid-shaft — vertex 415, region `armL`, `[-0.2035, 1.2723, -0.0284]`** (included because it shows the *healthy* case)

Nine bones reached it (all with finite geodesic distance), six of which survive the 0.004 threshold; the top four are kept: **`[clavicle.L(6)=0.513964, forearm.L(8)=0.283841, upperArm.L(7)=0.165760, hand.L(9)=0.036436]`**, sum 1.000000011176. Note `clavicle.L` dominating an arm mid-shaft: the clavicle's seed set includes `armL` (`/^(shoulder|chest|armL)/`), so its geodesic field runs all the way down the arm. Whether that is desirable depends on how much you want the shoulder girdle to participate in arm motion — it is a **rig decision encoded in a region rule**, not a numerical accident, and it is the knob to turn first.

Influence-count histogram over all 1570 vertices (`node tests/legacy_probe.mjs`): `[0, 122, 438, 370, 640]` — nobody with 0, 122 with 1, 438 with 2, 370 with 3, 640 with 4. Mean non-zero influences `4668/1570 = 2.973`, matching `influences per vertex 2.973` from `node tests/acceptance.mjs`.

### D.5 Seam duplicates and disconnected body parts

Weights live on **logical vertices**; the render buffer duplicates them at UV seams. Getting this order wrong is the single most common cause of "the arm tears when I bend it".

```mermaid
flowchart LR
  L[Logical mesh 1570 v] --> W[generateWeights]
  W --> SI[skinIndex/skinWeight per LOGICAL vertex]
  SI --> S[seam split]
  S --> R[render buffer 9408 v]
  R --> B[SkinnedMesh bind]
```

Plain-language equivalent: compute weights while every position still has one id, then duplicate — carrying the 4 index/weight pairs with each duplicate. Never weight a render mesh: two coincident seam copies would be seeded, Dijkstra'd and pruned independently, and would disagree because their neighbourhoods differ.

Measured on the shipped build (`node tests/acceptance.mjs`, A1): **1570 logical → 9408 render vertices, split ratio 5.992, duplicatedPositions 1570, positionsWithNormalDiscontinuity 7540**. Every logical position is duplicated at least once in the render buffer; `0 logical vertices sharing a position (expected 0 before seam splitting)` confirms the logical mesh is genuinely welded and is therefore the correct weighting input. A split ratio near 6 is high — it reflects Guide 14's aggressive hard-normal and UV seam splitting, and it means a naive "weight the render mesh" implementation would compute ~6× the Dijkstra work for the same body.

**Disconnected and near-disconnected parts.** The graph geodesic only propagates along edges, so a vertex in its own connected component gets finite distance **only** to bones whose seeds landed in that component; every other bone is `Infinity` and contributes raw weight 0. Consequences and the shipped handling:

| Case | What happens | What the code does |
| --- | --- | --- |
| Truly separate shell (e.g. an eye, a detached weapon) whose component contains no seed | `sum === 0` → fallback branch | assigns weight 1.0 to the nearest bone by straight-line distance (`generateWeights`, `if (sum === 0)`) |
| Separate shell that contains a seed | works normally, weights from that seed only | no action needed |
| Two parts touching at a pinch (thigh/calf in a deep squat, overlapping toes) | the geodesic **does** cross the contact, so weights bleed through the joint | nothing detects it; see the footR/root contralateral case and the 1907 self-intersecting face pairs |
| Component with faces but no seeds at all | every vertex hits the fallback | silently; `reportWeights` does not flag it |

Measured fallback incidence on character A: **0 vertices** (`vertices with no finite regional distance (fallback path): 0`, `node tests/wg_probe.mjs`). So the fallback branch is present, is correct by inspection, and is **untested by the shipped acceptance run** — no character in this build triggers it. If you add fingers as separate shells, you are the first to exercise it.

`reportWeights` gives `unused bones []` for both characters, which is the check that catches the mirror image of this problem: a bone whose region mask is so narrow it never wins a slot anywhere.

### D.6 Symmetry, and why automatic weights are *not* symmetric

This is a finding, not a hypothesis. Seeds are chosen by `scored.sort((a,b) => a[0]-b[0]).slice(0, limit)` — a sort that is **not stable across the midline** and whose ties resolve by vertex index. Two mirrored vertices whose distances to a joint are equal to floating-point equality get different seed membership because their indices differ, and once one side is a seed (geodesic distance 0, weight clamped to `d0`) and the other is not, their weights diverge by a large factor.

Measured on a deliberately symmetric build (asymmetry disabled so left/right positions coincide), `node tests/acceptance.mjs`:

```
--- character A (H=1.75 m, seed 1418, M)
    mirrored weights (symmetric build): 398 pairs, worst difference BEFORE mirroring 5.357e-1,
      after mirroring 6.094e-2 over 400 pairs (314 vertices rewritten)
--- character B (H=1.6 m, seed 2027, F)
    mirrored weights (symmetric build): 399 pairs, worst difference BEFORE mirroring 7.960e-1,
      after mirroring 1.857e-2 over 400 pairs (316 vertices rewritten)
```

**0.5357** (A) and **0.7960** (B) — over half a weight, and nearly the whole weight, on a *geometrically symmetric* character. The worst offenders are at the feet, and the cause is visible when you print the pair (`node tests/wg_probe.mjs`):

```
worst pair diff 0.535720  L v862 [footL] toe.L:0.5357 root:0.3774 foot.L:0.0787 shin.L:0.0082
                                    R v1470 [footR] root:0.5432 toe.R:0.3169 foot.R:0.1277 shin.R:0.0122
worst pair diff 0.505168  L v861 [footL] toe.L:0.5052 root:0.3802 foot.L:0.1030 shin.L:0.0116
                                    R v1471 [footR] root:0.4330 toe.R:0.4089 foot.R:0.1439 shin.R:0.0142
worst pair diff 0.448747  L v399 [armL] clavicle.L:0.4487 upperArm.L:0.4446 forearm.L:0.0763 neck:0.0303
                                    R v999 [armR] upperArm.R:0.4514 clavicle.R:0.4417 forearm.R:0.0742 neck:0.0327
```

Read the third pair — an arm — as the *good* case: the weight split is nearly symmetric in value (`0.4487/0.4446` vs `0.4514/0.4417`), but the **slot order** differs, so an index-mapped comparison still reports 0.449. That is the subtlety: `skinIndex`/`skinWeight` are per-slot arrays, and a method whose top-2 weights are within 0.01 of each other will emit them in opposite orders on the two sides. Your symmetry metric must therefore be *slot-mapped*, not *multiset-equal*, if you care about deterministic slot behaviour; it must be multiset-equal if you only care about the deformed shape. The shipped comparison is slot-mapped.

The fix is a post-pass that generates one side and copies across the midline:

```js
// listing D.6 — complete, from src/rig.mjs
export function mirrorWeights(mesh, boneOrder, weights, opts = {}) {
  const pos = mesh.pos, reg = mesh.region;
  const tol = opts.tolerance ?? 1e-3;
  const rightIndex = new Map();
  pos.forEach((q, i) => {
    if (!/[R2]$/.test(reg[i])) return;
    rightIndex.set(q[0].toFixed(3) + '|' + q[1].toFixed(3) + '|' + q[2].toFixed(3), i);
  });
  const mirrorBone = (id) => id.endsWith('.L') ? id.slice(0, -1) + 'R' : id;
  const out = { skinIndex: weights.skinIndex.slice(), skinWeight: weights.skinWeight.slice() };
  let copied = 0, unchanged = 0, worstBefore = 0, pairs = 0;
  pos.forEach((p, i) => {
    if (!/[L1]$/.test(reg[i])) return;
    const key = (-p[0]).toFixed(3) + '|' + p[1].toFixed(3) + '|' + p[2].toFixed(3);
    const j = rightIndex.get(key);
    if (j === undefined) return;
    pairs++;
    let diff = 0;
    for (let t = 0; t < 4; t++) {
      const bi = weights.skinIndex[i * 4 + t];
      const bj = weights.skinIndex[j * 4 + t];
      const want = mirrorBone(boneOrder[bi]);
      if (boneOrder[bj] !== want) diff = Math.max(diff, Math.abs(weights.skinWeight[i * 4 + t] - weights.skinWeight[j * 4 + t]));
      else diff = Math.max(diff, Math.abs(weights.skinWeight[i * 4 + t] - weights.skinWeight[j * 4 + t]));
    }
    worstBefore = Math.max(worstBefore, diff);
    if (diff <= (opts.threshold ?? 1e-6)) { unchanged++; return; }
    for (let t = 0; t < 4; t++) {
      const bi = weights.skinIndex[i * 4 + t];
      out.skinIndex[j * 4 + t] = boneOrder.indexOf(mirrorBone(boneOrder[bi]));
      out.skinWeight[j * 4 + t] = weights.skinWeight[i * 4 + t];
    }
    copied++;
  });
  return { skinIndex: out.skinIndex, skinWeight: out.skinWeight, stats: { pairs, copied, unchanged, worstBefore } };
}
```

Code-review notes on this listing, stated because they will bite the next author:

- The `if (boneOrder[bj] !== want) ... else ...` branch has **identical bodies** — the `want` computation is dead. Harmless today (it makes the metric a pure max-absolute weight difference), but it silently does *not* penalise index misordering, which is the thing §D.6 just said was the common failure. Fix by scoring an infinite difference when `want !== boneOrder[bj]`.
- `const tol = opts.tolerance ?? 1e-3;` is unused. Position matching is done by `toFixed(3)` string keys, i.e. an implicit 1 mm bucket — a quantisation, not a tolerance, so two vertices 0.6 mm apart across the midline match and two 1.4 mm apart do not.
- Measured `mirrorWeights` stats on the symmetric A build: `{pairs: 398, copied: 314, unchanged: 84, worstBefore: 0.15943}`. **`worstBefore` from this function is 0.159, while the acceptance script's own independent comparison reports 5.357e-1 for the same weights.** They disagree because they use different pair sets and different index-mapping rules — `mirrorWeights` matches regions ending `[L1]`/`[R2]` and compares raw slots; acceptance matches regions ending `L`/`R` and zeroes the right-hand weight when the mapped index is absent. Both are legitimate metrics; they are **not** the same metric. Quote them separately and never average them.
- `mirrorWeights` writes left → right unconditionally for any pair above `threshold`, so it *discards* right-side information. On an intentionally asymmetric character that is exactly what you want for weighting (the asymmetry is geometric, not topological), but the shipped acceptance run builds a symmetric spec for this test *because* `buildCharacterSpec` applies a seeded 5.21 mm leg-length bias by default (`asymmetry: true`), which destroys exact left/right position correspondence.

After mirroring, the residual asymmetry is **6.094e-2** (A) and **1.857e-2** (B), not zero. Residual source: midline vertices (`pelvis`, `chest`, `head`) whose region labels end in neither `L` nor `R` are excluded from pairing, so a tie there stays a tie.

### D.7 Pruning, normalisation semantics, and the tolerance budget

**Who normalises, and how.** There are three different normalisations in play and they are not equivalent:

1. **This generator** normalises twice: first over all bones that reached the vertex (`raw/sum`), then over the kept set (`use[k][0]/ks`). Only the second one is authoritative; the first exists so the prune threshold is comparable across vertices.
2. **three.js** `SkinnedMesh.normalizeSkinWeights()` normalises by **L1 norm via `Vector4.manhattanLength()`**, and on a zero-length vector (`scale === Infinity`) it writes `(1, 0, 0, 0)`. VERIFIED from `node_modules/three/src/objects/SkinnedMesh.js`:
   ```glsl
   const scale = 1.0 / vector.manhattanLength();
   if ( scale !== Infinity ) { vector.multiplyScalar( scale ); } else { vector.set( 1, 0, 0, 0 ); }
   ```
   Because `manhattanLength` is `|x|+|y|+|z|+|w|`, calling it on already-summed weights is a no-op to rounding. Calling it on *un*-summed weights rescues them — but if you ever emit a vertex whose four weights are all zero, three will silently make it a pure slot-0 bone. That is a *behaviour*, not a *fix*: the vertex will snap.
3. **glTF 2.0** §3.7.3.3, VERIFIED verbatim from the specification: *"The number of joints that influence one vertex is limited to 4 per set"*; `JOINTS_n` must be unsigned byte or unsigned short; `WEIGHTS_n` must be float, or normalized byte/short; weights **MUST NOT be negative**; no duplicated non-zero joint per vertex; float sums **SHOULD** be as close as reasonably possible to 1.0; normalized sums **MUST** equal 255/65535 before normalisation; the validator threshold is **2e-7 times the number of non-zero weights**; and weights **must be renormalised after quantisation**.

How the shipped output satisfies them:

| glTF rule | Status of the shipped output | Evidence |
| --- | --- | --- |
| ≤ 4 influences | satisfied by construction | 4 slots, hard cap in listing B.1 |
| non-negative | satisfied | measured `negative weights: 0` |
| no duplicated non-zero joint | satisfied | measured `vertices with a duplicated NON-ZERO joint index (glTF violation): 0`; the 804 repeated indices are **zero-weight** padding, which the rule permits |
| sum ≈ 1 (float) | satisfied with 18× headroom | see the budget arithmetic below |
| unsigned short indices | satisfied | `Uint16Array`, measured `skinIndex max 21` with `bone count 22` |
| renormalise after quantisation | **not done** | if you export, you must re-normalise after `Uint8`/`Uint16` quantisation of the weights |

**The tolerance budget.** `node tests/acceptance.mjs`, character A:

```
weight sums min 0.999999955297 max 1.000000037253; invalid entries 0
```

Arithmetic, shown in full:

```
max |sum − 1| = max(1 − 0.999999955297, 1.000000037253 − 1)
              = max(4.4703e-8, 3.7253e-8) = 4.4703e-8
glTF validator threshold = 2e-7 × 4 non-zero weights = 8.0e-7
headroom = 8.0e-7 / 4.4703e-8 = 17.9×
```
Confirmed independently by a float32 round-trip probe: `max |sum-1| after generation: 4.470e-8`, `max |sum-1| after float32 storage: 4.470e-8` — storing in `Float32Array` changes nothing, because the error *is* float32 storage error, accumulated over 4 additions.

What a weight-sum error of `4.47e-8` means physically: LBS is affine, so a vertex whose weights sum to `1−ε` lands at `(1−ε)` of the way from the correct position **toward the weighted blend's fixed point**. Bounding it crudely against the skeleton extent (measured `geometry boundingSphere r=0.9120`), the position error is at most `ε × 0.9120 = 4.08e-8 m`. That is far below the float32 grid, so it is unmeasurable, and the useful statement is the next one.

**Scale-relative reading, with the arithmetic.**

```
1e-7 m as a fraction of stature:  1e-7 / 1.75  = 5.71e-8 body heights

float32 spacing (ulp = 2^(exponent−23)):
   at 0.50 m  5.9605e-8 m
   at 1.00 m  1.1921e-7 m      at 1.36 m  1.1921e-7 m      at 1.75 m  1.1921e-7 m

measured rest-skin deviation 1.054e-7 m ÷ ulp(1.36 m)  = 0.884  → under one float32 ulp
measured empty-pose LBS identity 6.714e-8 m ÷ ulp(1.36 m) = 0.563 → half an ulp
```

So the headline A2 result — *"three.js rest skin vs undeformed: max 1.054e-7 m, mean 2.036e-8 m"* — is **not a skinning error**. It is the float32 floor of reading a position back out of a `Float32BufferAttribute` after the matrices themselves were flattened to `Float32Array` in `Skeleton.update()` (`_offsetMatrix.toArray(boneMatrices, i * 16)` into a `new Float32Array(bones.length * 16)`; VERIFIED in `node_modules/three/src/objects/Skeleton.js`). Any tolerance in a rest-identity test **below ~1e-7 m at body scale is asking a float32 buffer to store digits it does not have.** Set the pass gate at a few ulp, e.g. `1e-6 m`, and treat anything under `2e-7 m` as "indistinguishable from storage error" rather than "excellent skinning".

**Pixels.** A tolerance is only meaningful against a camera. Ground-sample distance for a perspective camera:

$$\text{m/px} = \frac{2\,d\,\tan(\theta_v/2)}{h_{px}}$$

| Camera (VERIFIED inputs; all values DERIVED) | m/px | `1e-7 m` | `1 mm` | `0.0904 m` (measured max \|LBS−DQS\|, elbow 140°) |
| --- | --- | --- | --- | --- |
| default `fov 50`, d = 4 m, h = 1080 | 3.4541e-3 | 2.90e-5 px | 0.29 px | 26 px |
| default `fov 50`, d = 2 m, h = 1080 | 1.7271e-3 | 5.79e-5 px | 0.58 px | 52 px |
| `fov 35`, d = 3 m, h = 2160 (close-up) | 8.7583e-4 | 1.14e-4 px | 1.14 px | 103 px |
| `fov 50`, d = 6 m, h = 720 (wide) | 7.7718e-3 | 1.29e-5 px | 0.13 px | 12 px |

Worked once for row 1: visible world height `= 2·4·tan(25°) = 8·0.46631 = 3.7305 m`; `3.7305 / 1080 = 3.4541e-3 m/px`; `1e-7 / 3.4541e-3 = 2.895e-5 px`.

The conclusion the table forces: **weight-sum precision is a non-issue and weight *placement* is everything.** A 1 mm error is a third of a pixel at a full-body framing but 1.1 px in a close-up; a 0.09 m error — the *measured disagreement between two legitimate skinning methods* at the same pose — is 26 to 103 pixels. Every micrometre you spend arguing about normalisation tolerance is spent in the wrong place.

---

## E. Errors and known defects of the shipped scheme

| Symptom | Likely cause here | Diagnostic | Repair | Retest |
| --- | --- | --- | --- | --- |
| Arm does not lift with the shoulder, or torso stretches into the arm | `chest`/`neck` reached across the axilla; or `clavicle.L` rule includes `armL` | print geodesic vs Euclidean distance for a known armpit vertex (listing D.2 + `node tests/wg_probe.mjs`) | tighten `REGION_RULES.chest`, or lower `maxDistance` below the torso→arm surface path | contralateral / cross-region influence count must drop to 0 |
| Foot moves with `root`, or left and right feet differ | `root` has **no** entry in `REGION_RULES` → its seeds are all 16 sole vertices; measured max weight 0.9902, 254 vertices > 5 % | print `root` seeds and `boneCoverage` | add a `root` rule, or drop `root` from the weighting `boneOrder` | `root` coverage should fall to torso-only, and §D.6 worst-before asymmetry should collapse |
| One side of the body deforms differently | tie-breaking in `boneSeeds` by vertex index (**by construction**, §D.6) | worst index-mapped difference before mirroring | call `mirrorWeights` after `generateWeights` | acceptance mirror line < 1e-2 |
| A limb creases sharply at a joint | too few seeds, or `falloff` too high, or `prune` too aggressive | histogram of influence counts; count 1-influence vertices | raise `seedLimit`, lower `falloff` toward 1, lower `prune` | 1-influence count near the joint should fall; watch `max\|LBS-DQS\|` for the twist-transfer change described in [18.5](skinning-methods.md) |
| Vertex explodes to a distant location | index ≥ bone count (stale `boneOrder`), or all-zero weights patched by three into `(1,0,0,0)` | `reportWeights().invalidEntries`, and `skinIndex.max()` | rebuild the bone order from the *same* spec used to bind | `invalidEntries === 0`, `unusedBones: []` |
| Mesh collapses to a point | weights not summing to 1 | `minWeightSum`/`maxWeightSum` | normalise, and re-normalise after any quantisation step (glTF [S19]) | sums in `[1−1e-6, 1+1e-6]` |
| Distant part jitters as a bone rotates | `maxDistance` truncates the field, so a vertex sits exactly on the `Infinity` boundary | set `maxDistance` to `Infinity` for one bone and diff the weights | raise `maxDistance` or accept the cut with a plateau (the shipped fallback makes it a hard 0, not a boundary) | no vertex within `maxDistance ± ε` |

**Reported defects that this build did not fix** — stated here so the reader does not mistake shipped numbers for clean numbers:

- **89 foldover faces at rest** (`[FAIL] foldovers :: 89 faces whose normal opposes all three vertex normals`, A1, both characters). These are geometry defects, but they *propagate into weighting*: a folded face makes its region's local surface path longer, so geodesic distances near a fold are biased.
- **1907 self-intersecting non-adjacent face pairs (A) / 1892 (B)**, concentrated at the soles, groin and hand/forearm, out of 54927 / 64423 AABB-overlapping pairs tested. A graph geodesic will happily route a left-foot influence through a right-foot contact patch, because on the triangulation they *are* connected-ish; and the contralateral `foot.L` weight on a `footR` vertex (§Correction warning) is exactly such a route.
- Deep-squat global volume still drops **36.11 % (LBS) / 27.66 % (DQS)** — `node tests/squat_probe.mjs` reproduces the acceptance figures exactly and localises it: pelvis-region surface area falls to **63.3 %** under LBS (92.2 % under DQS) while leg regions stay at 98–99 %, and foldover faces rise only from 89 to 101. That is a **weight / rigidity problem at the hip junction, not a skinning-method problem** — see [18.5](skinning-methods.md) §C.6.
- `seedLimit` is 18 in the code default and 16 in the acceptance run, so the published weight statistics correspond to `16`, and re-running without the explicit option gives slightly different numbers. Make them agree before trusting a regression baseline.

---

## F. Skill rule

1. **Never weight a render mesh.** Weights are per *logical* vertex; split for seams after generating, carrying all four index/weight pairs with each duplicate.
2. **Shape-aware or nothing on a connected body.** Straight-line falloff (`1/max(d,d₀)^p` over bone *segments*) is a prototype: measured 584 contralateral influences > 2 %, worst 0.9667, versus 0 for the graph geodesic. Ship the geodesic; upgrade to the heat method [S11] if you need better distance on a coarse mesh; reach for [S7]/[S8]/[S10] only when you can also supply their required assets (volume, solver, voxels).
3. **Region masks are rig decisions — write them down.** Every rule in listing D.4 should be justified in a comment; `root` is the counter-example and cost the rig its cleanest feet.
4. **Symmetry is not free.** Automatic weights are asymmetric *by construction* through seed ties. Generate one side, then `mirrorWeights`. Expect a residual, not zero, and know which of the two possible symmetry metrics you are reporting.
5. **Prune, then renormalise over what survived**, and pad unused slots with slot 0's index at weight exactly 0. Do not emit duplicate non-zero joints. Verify `invalidEntries === 0` and `unusedBones.length === 0`.
6. **Set tolerances in body units.** Weight sums: gate at `1e-6`, not `1e-9` — you are at the float32 floor (`ulp ≈ 1.2e-7 m` for coordinates near 1 m). Rest-pose skinning: gate at a few ulp, `~1e-6 m`. Then convert to pixels with `2 d tan(θ/2)/h_px` before deciding anything "looks fine".
7. **Re-normalise after quantisation** if you export to glTF, and keep sums ≥ 0.999999 and weights ≥ 0 ([S19]).
8. **Fallbacks must be exercised.** The zero-sum fallback is untested in this build (0 vertices triggered it). If your character has separate shells, that branch is your code now.
