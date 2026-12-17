[Package index](../index-human-14-18.md) / [Human construction](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Topology and surface: logical mesh, render mesh and what an edit costs

**Guide 14** · Topic 14.8 · Topology and surface · three@0.187.0 (REVISION `'187'`, read from the installed `node_modules/three/build/three.core.js:6`)

> **Read when** something broke after you edited a mesh; when normals, UVs, winding or seams misbehave; when a morph or a skin weight lands on the wrong vertex; or before you write an exporter at all.

**Required inputs** — a `LogicalMesh` (`pos`, `faces`, `region`, `rings` — the container in `src/loft.mjs`), the loft ring records that produced it, a target material (whether normal maps exist decides whether tangents are built), and the declared edit you are about to make.

**Expected outputs** — a render mesh whose vertex count is explained term by term, seam-integrity and topology metrics with measured values (including the ones that fail), an invalidation set for the edit, and a retest command.

**Prerequisites** — [14.4 profiles and lofts](profiles-and-lofts.md) (what a ring is), [14.5 torso and junctions](torso-and-junctions.md) (windows, rims, bridges, poles), [14.7 hands and feet](hands-feet.md) (why the digits dominate the self-intersection count).

**Related topics** — [14.9 construction study](construction-study.md) · [18.3 three.js binding](../18-rigging-deformation/threejs-binding.md) (attribute contracts at bind time) · [18.4 weight generation](../18-rigging-deformation/weight-generation.md) (seam duplicates and weights) · [14 · diagnosis](diagnosis.md) · [14 · audit](audit.md)

> **Correction warning.** The legacy capsule route in the existing skill merges per-segment `CapsuleGeometry` buffers and never builds a welded adjacency, so it has no logical/render distinction, no seam policy, and its intersecting shells are precisely the failure the Level 5 statement rejects. Keep it as a diagnostic baseline: intersecting capsules, boxes or spheres **fail Level 5** ([v1 interface](../legacy-interface-v1.md) §6). Everything below is measured on the welded body, not on the baseline.

## Contents

1. [Two adjacency domains: logical vertices versus render vertices](#1-two-adjacency-domains-logical-vertices-versus-render-vertices)
2. [UV seams, and why a loft must split at column 0](#2-uv-seams-and-why-a-loft-must-split-at-column-0)
3. [Normals: averaging across seam duplicates](#3-normals-averaging-across-seam-duplicates)
4. [Tangents and MikkTSpace, verified against r187](#4-tangents-and-mikktspace-verified-against-r187)
5. [Smoothing groups, creases and subdivision](#5-smoothing-groups-creases-and-subdivision)
6. [Intentional boundaries, poles and watertightness](#6-intentional-boundaries-poles-and-watertightness)
7. [Foldovers: 89 faces, where they are and why](#7-foldovers-89-faces-where-they-are-and-why)
8. [Self-intersection: an open item, attributed](#8-self-intersection-an-open-item-attributed)
9. [Stable vertex IDs for morphs and skin weights](#9-stable-vertex-ids-for-morphs-and-skin-weights)
10. [How a topology change propagates to every dependent attribute](#10-how-a-topology-change-propagates-to-every-dependent-attribute)
11. [Finalization order, budget and retest commands](#11-finalization-order-budget-and-retest-commands)

---

## 1. Two adjacency domains: logical vertices versus render vertices

**A — When it matters.** Every conversion between the builder and `BufferGeometry`, every weld, every "why did my vertex count triple".

**B — The two graphs.** A *logical* vertex is one position that face adjacency should treat as a single point; it is where skin weights, region tags and morph deltas live. A *render* vertex is one row in every attribute array, which is what the GPU reads. They differ exactly where an attribute must be discontinuous at a shared position — in a body loft, that is the UV wrap of each ring (§2). Counting edges, Euler characteristic or genus on the render graph is a category error; counting attribute lengths on the logical graph is a crash.

Measured on the shipped body, both characters, `columns: 24`, built with `clearance: 'none'` (VERIFIED, executed `node tests/seams.mjs` and `node tests/breakdown.mjs`):

| Quantity | Value | Note |
| --- | --- | --- |
| Logical vertices | **1570** | `out_acceptance.txt` A1 |
| Triangles | **3136** | index entries 9408 = 3 × 3136 |
| Edges | **4704** | = 3F/2 exactly, which only holds when every edge has 2 faces |
| Boundary edges | **0** | closed |
| Non-manifold edges | **0** | |
| χ = V − E + F | **2** → genus 0 | |
| Render vertices from `buildRenderMesh` | **1681** | |
| Split ratio render/logical | **1.0707** | 1 + 111/1570 |
| Seam copies | **111** | one per loft ring; `mesh.rings.length` is also 111 (VERIFIED) |
| Positions with a normal discontinuity after averaging | **0** | |
| Max normal gap across a seam | **0** | |

Now the same body through the other exporter that is still in the tree (`toRender()` inside `tests/acceptance.mjs`, one render vertex per face corner, plus `toRenderMesh()` in `src/loft.mjs`):

| Quantity | Value | Reading |
| --- | --- | --- |
| Render vertices | **9408** | every corner its own row |
| Split ratio | **5.992** | 6×, i.e. 3 corners × 2 attribute policies |
| Duplicated positions | 1570 | every position duplicated |
| Max normal gap across a seam | **1.99999…** | two rows at one position point almost exactly opposite |
| Positions with normal discontinuity | **7540** | |
| Degenerate UV triangles | 4 | |
| Max texel scale | 40.38 (A) / 30.34 (B) | |

(VERIFIED — these are the A1 `seams:` and `UV:` lines of `out_acceptance.txt`.) Both numbers are true of the same 1570-vertex body; they differ only in the splitting policy. **The split ratio is therefore a diagnostic, not a statistic**: ≈ 1.07 means "seams only, intentional"; 3.0 means "per-face-corner, everything duplicated"; anything else means you split on something you did not decide to split on.

**C — Why this package splits on the loft seam only.** Because the body's attributes are authored per logical vertex: `region` drives weight seeding ([18.4](../18-rigging-deformation/weight-generation.md)), `rings` drive the UV unrolling, and morph deltas are indexed by logical id. Duplication must be a *last step* with a recorded back-pointer, or all three of those break.

**D — Build it.** `src/loft.mjs`'s `buildRenderMesh` (complete function, quoted in §2) emits `logicalId[]` and `isSeam[]` alongside the attribute arrays, so the render→logical map always exists. `validateSeams` then re-derives position groups at 1e-6 to check nothing unintended was duplicated.

**E — Recognising errors.** A mesh whose vertex count equals 3 × triangles is unwelded; a mesh where `splitRatio` jumps after an unrelated edit has a new attribute discontinuity you did not author; a hole that appears only in shading (not in the silhouette) is a seam whose normals were not averaged.

**F — Skill rule.** Author on the logical graph, split at export, and record the map. Never let a downstream tool re-derive identity by hashing positions — §9 shows the measured cost.

---

## 2. UV seams, and why a loft must split at column 0

The loft gives every logical vertex a natural texture coordinate from the construction: row along the spine, column around the section.

$$u = \frac{c}{m}, \qquad w = \frac{r}{R}$$

with $m$ = columns in that ring, $r$ = ring index, $R$ = ring count − 1. As $c$ runs $0 \dots m-1$, $u$ runs $0 \dots (m-1)/m$ — and then the mesh **closes**: the last column is adjacent to column 0, whose $u$ is 0. $u$ cannot be continuous around the ring and stay inside one tile. That discontinuity is a seam, and it is unavoidable for any closed loft mapped this way. Splitting means giving the two sides of that cut separate render vertices with separate UVs; not splitting means one row at $u \approx 1$ is shared with a face at $u \approx 0$, and the triangle spanning the cut sweeps the entire texture.

Excerpt, `src/loft.mjs` lines 366–392 (the identity, the seam choice and the wrap test):

```js
const render = { pos: [], uv: [], normal: [], index: [], logicalId: [], isSeam: [] };
const cache = new Map();
const idFor = (v, copy) => {
  const k = v + ':' + copy;
  let id = cache.get(k);
  if (id !== undefined) return id;
  id = render.pos.length;
  const p = mesh.pos[v];
  const r = rowOf.get(v), c = colOf.get(v);
  const u = c === undefined ? 0.5 : c / (ringLen.get(r) || 1);
  const w = r === undefined ? 0.5 : r / rows;
  render.pos.push([p[0], p[1], p[2]]);
  render.uv.push([u * uvScale[0], w * uvScale[1]]);
  render.normal.push([0, 0, 0]);
  render.logicalId.push(v);
  render.isSeam.push(copy === 1);
  cache.set(k, id);
  return id;
};
// A face may reference a seam vertex; use the copy that matches the face's
// own winding side so the strip does not tear at column 0.
for (const F of mesh.faces) {
  const cols = F.map(v => (colOf.has(v) ? colOf.get(v) : -1));
  const spans = cols.filter(c => c >= 0);
  const wrap = spans.length === 3 && (Math.max(...spans) - Math.min(...spans)) > (ringLen.get(rowOf.get(F[0])) || 99) / 2;
  const copy = wrap ? 1 : 0;
  const ids = F.map(v => idFor(v, colOf.has(v) && colOf.get(v) === (ringLen.get(rowOf.get(v)) || 1) - 1 ? copy : 0));
```

Read it as three decisions: **(1)** the duplicated row is the **last column** of each ring — that is the vertex whose $u$ must be able to read as both $(m-1)/m$ and, for the wrapping faces, as the far side of the cut; **(2)** a face "wraps" when its column spread exceeds half the ring, which identifies the single quad band straddling the cut; **(3)** faces that wrap take copy 1, everyone else copy 0. Measured consequence: exactly **one seam copy per ring** → 111 for 111 rings (VERIFIED). The choice of *which* column to split on is free — column 0 is where the natural start of the section is, so the seam lands on the profile's $+u$ axis, which for the trunk rows is the character's right flank.

**Where to put the seam deliberately.** $u$ starts at $+u$ = the section's medio-lateral axis, so with the shipped mapping the seam runs down the sides of the trunk and limbs. For a character wearing a normal-mapped skin, you want it on a line that hides: the lateral mid-line of the arm is acceptable, the centre of the back is not. Rotate the seam by rotating the profile's start index, not by moving vertices: `superellipseProfile` starts at $\theta = 0$ (`src/loft.mjs:37-59`), so a `startColumn` offset applied to the same set of points moves the seam while leaving the geometry identical.

**Verification.** `T.validateUV` (excerpt, `src/topology.mjs:310-326`) measures range, degenerate UV triangles and the texel scale $\sqrt{A_{3D}/A_{UV}}$ per triangle. Executed on the seam-split render mesh at `uvScale: [1, 1]` (VERIFIED):

| Metric | Character A | Character B | Gate |
| --- | --- | --- | --- |
| UV components outside [−2, 3] | 0 | 0 | V3.1 pass |
| Degenerate UV triangles | **0** | **0** | V3.2 pass |
| Max texel scale | 5.689 | 4.933 | ratio to mean → V3.4/V3.6 |
| Mean texel scale | 1.383 | 1.275 | |
| max / mean | **4.11** | 3.87 | > 2× warns in the existing skill's V3.6 |

So the layout is valid but has roughly a 4× texel-density spread — the neck's ring and the chest's ring both occupy the full width of the tile, so a centimetre of neck skin gets about as many texels as a centimetre of chest. Fix by weighting $u$ by ring circumference rather than by column index, and $w$ by arc length along the spine (both are already available in the ring records) — [14 · audit](audit.md) tracks this as an open item.

---

## 3. Normals: averaging across seam duplicates

Splitting a vertex for UV reasons must not split it for lighting reasons. `buildRenderMesh` therefore accumulates unit face normals per render row and then overwrites every group of rows sharing a logical id with their normalised average (excerpt, `src/loft.mjs:402-420`, complete loop):

```js
for (const nrm of render.normal) {
  const l = Math.hypot(nrm[0], nrm[1], nrm[2]) || 1e-12;
  nrm[0] /= l; nrm[1] /= l; nrm[2] /= l;
}
const groups = new Map();
render.logicalId.forEach((v, i) => {
  if (!groups.has(v)) groups.set(v, []);
  groups.get(v).push(i);
});
for (const list of groups.values()) {
  if (list.length < 2) continue;
  const n = [0, 0, 0];
  for (const i of list) for (let k = 0; k < 3; k++) n[k] += render.normal[i][k];
  const l = Math.hypot(...n) || 1e-12;
  const avg = n.map(x => x / l);
  for (const i of list) render.normal[i] = avg.slice();
}
render.seamCopies = render.isSeam.filter(Boolean).length;
```

Measured: `maxNormalGapAcrossSeam = 0`, `positionsWithNormalDiscontinuity = 0` on both characters (VERIFIED, `tests/seams.mjs`), against 7540 discontinuous positions in the corner-split path (§1). The UV is discontinuous where it must be; the normal is not discontinuous anywhere.

> **Correction — one API call silently destroys this.** Executed (`tests/breakdown10.mjs`): running `BufferGeometry.computeVertexNormals()` on the geometry built from this render mesh recomputes normals **per render row**, and the worst gap across the 111 split positions returns to **1.69** (unit-vector distance, max possible 2.0). That is the whole point of the averaging pass, thrown away. Rule: after `buildRenderMesh`, either keep the stored normals and never call `computeVertexNormals`, or re-run the averaging pass afterwards. A shading stripe down one side of every limb is this bug.

Creases are the deliberate opposite case — a discontinuity you want. three.js has no per-edge crease concept: `computeVertexNormals()` is smooth-everywhere. The addon `BufferGeometryUtils.toCreasedNormals(geometry, creaseAngle = Math.PI/3)` (VERIFIED present at `examples/jsm/utils/BufferGeometryUtils.js:1295` in the installed 0.187.0, default 60°) implements it by de-indexing and welding by normal direction. For this body, a crease policy is only wanted at authored edges — the nape-to-skull bridge and the jaw line ([14.5](torso-and-junctions.md)) — and a 60° default will not catch them, since the dihedral there is 15–35° (DEFAULT estimate, not measured in this pass).

---

## 4. Tangents and MikkTSpace, verified against r187

Tangents exist to make a normal map follow the UV layout, so they are a function of `position`, `normal` **and `uv`** — and therefore of the seam you chose in §2.

Verified in the installed `three@0.187.0` (VERIFIED by reading the files, not the docs):

| Fact | Where | Consequence |
| --- | --- | --- |
| `computeMikkTSpaceTangents(geometry, MikkTSpace, negateSign = true)` exists in the addon | `examples/jsm/utils/BufferGeometryUtils.js:40` | requires an initialised MikkTSpace module and **throws** without one: `"Initialized MikkTSpace library required."` |
| It requires `position`, `normal`, `uv` | same file, line 48 | fails late if your exporter skipped UVs |
| **"MikkTSpace algorithm requires non-indexed input"** — it calls `geometry.toNonIndexed()` when indexed | same file, lines 90–92 | your vertex count explodes; the function then writes the result back with `geometry.copy(_geometry)` (line 141), so your indexed geometry **becomes** non-indexed |
| The `.w` component is negated by default because "texture coordinate convention of glTF differs from the apparent default of the MikkTSpace library" | lines 100–110 | flipping `negateSign` changes normal-map green direction; pick one and keep it |
| Quantised normals get quantised tangents of the same precision | lines 116–132 | if you compress normals you must compress tangents too or the parity disagrees |
| Core `BufferGeometry.computeTangents()` also exists | `build/three.core.js:19239` | a non-WASM fallback; it needs an index and errors out otherwise (line 19252). Label it a fallback, not equivalent |

Measured cost on this body (VERIFIED, `tests/breakdown10.mjs`): the seam-split render mesh is 1681 rows + 9408 index entries ≈ **70.9 KiB** with position, normal, UV and a Uint16 index; after `toNonIndexed()` it is **9408 rows** and with a 4-component tangent attribute ≈ **441.0 KiB** — a **6.2×** increase for one material feature.

**Decision rule.** Build tangents only if the material actually samples a normal map, and build them **after** the UV layout is frozen (any UV edit invalidates them, §10). If a skinned mesh needs normal maps, decide deliberately whether you accept the non-indexed form for the whole asset — there is no per-attribute indexing in three.js — and remember that de-indexing replicates `skinIndex`/`skinWeight` per corner, which multiplies the skinning work in the shader without changing the result. [18.3](../18-rigging-deformation/threejs-binding.md) owns the binding side of that trade.

---

## 5. Smoothing groups, creases and subdivision

three.js has **no smoothing groups**. What the DCC concept maps onto here is: a set of vertex splits plus per-row normals. That is exactly what `buildRenderMesh` produces for seams; producing them for shading needs the same machinery keyed on a different rule.

| Mechanism | How in this stack | Use on a human |
| --- | --- | --- |
| Smooth everywhere | `computeVertexNormals()` on an indexed mesh | default for skin; and the trap in §3 |
| Crease by angle | `BufferGeometryUtils.toCreasedNormals(g, 60°)` (VERIFIED r187) | authored edges only; the default 60° is too blunt for the jaw line |
| Explicit groups | split rows + assign normals yourself, or use material `groups` for a separate pass | the nape/skull bridge, the lip/face boundary if you ever build one |
| Subdivision | no core support; either re-loft at more columns/rows, or a Catmull-Clark addon | see below |

**Subdivision, and why re-lofting beats it.** A body loft is already a control cage: the ring grid *is* a coarse quad mesh. Running a generic subdivision on the render mesh triples the vertex count, destroys `logicalId` correspondence unless you keep the map, and — crucially — subdivides across the window-cut rims where the quad grid is not a grid (a 1-row window leaves a T-junction of valence 5–6 around the finger rim). Re-lofting at higher `columns` regenerates a clean grid, keeps the same ring structure and lets you keep the same (row, column) addressing, which is what §9 needs for morph and weight correspondence. Cost: every logical vertex id changes if you do not preserve the emission order — so re-loft from the same spec and the same extraction order, and rebuild the region tags from the ring records, which are keyed by `part` and `station`, not by index.

---

## 6. Intentional boundaries, poles and watertightness

**Boundaries.** A boundary edge (1 incident face) is a hole unless you meant it. On a closed humanoid, `boundary = 0` is a hard gate: the shipped build measures **0** on both characters, which is also what makes the signed volume and χ tests legal (`topology.mjs:124-137` refuses V1.5 and V2.4 when boundary > 0, reporting "surface open"). Legitimate boundaries elsewhere: an open surface (a cape, an eyeball), or a deliberately open junction you close later. The rule from the existing skill's Guide 04 §12.1 (outside this ZIP, plain text: `threejs-animation-advanced/references/guides/04-geometry/validation.md`): a closed-solid profile requires 0 boundary edges, and >2-face edges are non-manifold and break CSG and subdivision.

**Poles.** `BodyBuilder.pole` (complete function, `src/body.mjs`):

```js
  pole(ring, point, region) {
    const i = this.mesh.addVertex(point, region);
    for (let c = 0; c < ring.length; c++) {
      this.mesh.addFace(ring[c], ring[(c + 1) % ring.length], i);
    }
    return i;
  }
```

Called 26 times per body by traced inspection (DERIVED): one perineal cap under the trunk, one crown, and per hand and foot one closure plus one per digit/toe tip. A pole is an intentional degenerate: $n$ triangles meeting at one vertex, all sharing the apex. Three consequences to carry: (1) every normal at the apex is the fan average, so a pole in a curved region produces a visible radial highlight; (2) tangent spaces are degenerate at the apex, so do not put a pole where a normal map must be readable — the crown and the fingertip pulp are acceptable, the back of the hand is not; (3) the apex is a valence-$n$ vertex, so a later subdivision step will not be uniform.

**Watertightness, executed** (`out_acceptance.txt` A1, both characters; VERIFIED):

| Check | Result |
| --- | --- |
| V2.1 manifold edges | `0 edges shared by more than two faces` |
| V2.2 consistent winding | `0 interior edges used twice in the same direction, 0 without exactly one of each sense` |
| V1.5 outward orientation | signed volume **+0.09224 m³** (A, 92.24 L), **+0.06630 m³** (B, 66.30 L) |
| V2.3 connectivity | `1 components carrying faces, 0 orphan vertices` |
| V2.4 sphere topology | `chi = 2, genus = 0 (a closed humanoid must be genus 0)` |
| logical welding | `0 logical vertices sharing a position` |

Two cautions on reading that block. First, `0 orphan vertices` is a statement about *face* adjacency: this build references all 1570 logical vertices (VERIFIED by direct set count over `faces`), but the same check will not catch a vertex that is referenced only by faces belonging to another component. Second, the Euler test only runs when `boundary === 0`, so an open mesh silently skips the genus assertion — a pass there can mean "not tested".

Signed volume is the same formula three.js validators use, complete from `src/loft.mjs`:

```js
export function signedVolume(mesh) {
  let V = 0;
  for (const [a, b, c] of mesh.faces) {
    const p = mesh.pos, A = p[a], B = p[b], C = p[c];
    V += vdot(A, vcross(B, C)) / 6;
  }
  return V;
}
```

92.24 L for a 1.75 m / 78 kg male is about 4 % below the ~96 L a body of that mass would displace at ~1.01 kg/L — the mesh is a skin envelope, not a water displacement volume, and the difference is within the fidelity of the construction (DERIVED comparison; treated as a sanity bound, not a pass/fail).

---

## 7. Foldovers: 89 faces, where they are and why

**Definition used by the gate** (excerpt, `src/topology.mjs:140-155`): accumulate unnormalised face normals into vertex normals, then flag a face whose own normal has a negative dot product with **all three** of its vertex normals.

```js
  const vn = mesh.pos.map(() => [0, 0, 0]);
  for (const F of mesh.faces) {
    const n = faceNormal(mesh, F);
    for (const v of F) { vn[v][0] += n[0]; vn[v][1] += n[1]; vn[v][2] += n[2]; }
  }
  let fold = 0;
  for (const F of mesh.faces) {
    const fn = faceNormal(mesh, F);
    let inside = 0;
    for (const v of F) {
      const d = vdot(fn, vn[v]);
      if (d < 0) inside++;
    }
    if (inside === 3) fold++;
  }
  add('foldovers', fold === 0, `${fold} faces whose normal opposes all three vertex normals`);
```

That is a conservative test: it needs the face to disagree with the *average* of its own neighbourhood, so it fires on genuinely inverted facets rather than on tight-but-valid corners. Executed result: **89 faces on character A and 89 on character B** (VERIFIED, A1, both `[FAIL] foldovers :: 89 …`).

Attributed by region (VERIFIED, executed `tests/breakdown.mjs` on the shipped configuration):

| Region | A | B |
| --- | --- | --- |
| spine | 48 | 48 |
| chest | 7 | 8 |
| shoulder | 4 | 5 |
| handL / handR | 4 / 4 | 4 / 4 |
| footL / footR | 5 / 5 | 5 / 5 |
| pelvis | 3 | 2 |
| armL / armR | 3 / 2 | 2 / 2 |
| legL / legR | 2 / 2 | 2 / 2 |
| **total** | **89** | **89** |

Heights cluster at y ≈ 1.22 m (48 faces), 0.88–0.95 m, and 0.01–0.07 m (VERIFIED, `tests/diag.mjs` on the clearance-marched variant). **Diagnosis:** the 1.22 m cluster is the waist→chest transition, where `trunkRows` changes both the AP offset (`z: bows.lumbar * 0.18` then `-bows.lumbar * 0.15`) and the `ap` ratio (`0.86` → `chestApMl·1.03 ≈ 0.927`): the section ellipse moves forward while getting deeper, so two consecutive rings cross in the sagittal direction and the quads between them fold. The foot cluster is the heel bump pair (`bumps(16, [[90,80,6],[270,80,6]])`) applied to a section whose semi-minor is 0.041·H = 71.8 mm: a 6 mm lobe on a 16-column ring, where one column arc is ~24 mm, inverts the local fan. The hand cluster is the same bump mechanism at the knuckle ridge.

**Repair, in the order that works:**

1. **Move the profile, not the vertex.** Split the offending transition into two rows so the depth change and the AP shift happen in separate steps. This keeps every downstream count stable only if you also bump the ring-index lookups in `cutWindow` (`r0 = 6` for the arm, rows 1–2 for the groin are hard-coded) — see [14.5](torso-and-junctions.md).
2. **Halve the bump amplitude at low column counts.** A cosine lobe needs ≥ 6 columns across its footprint; at 16 columns, `widthDeg = 80` spans 3.5 columns. Either scale amplitude by columns/24 or raise `n` for the foot to 20.
3. **Local relaxation, as a last resort.** Taubin smoothing (λ 0.5 / μ −0.53) restricted to the 1-ring of the flagged faces, pinned at the ring boundary, then re-run the gate. Pure Laplacian shrinks volume monotonically; do not use it here.

**Retest:** `node tests/acceptance.mjs` and expect `[PASS] foldovers :: 0 faces …`, signed volume within 1 % of the pre-repair value, `V2.1/V2.2/V2.4` unchanged, and the A4 marker distances not worse. **Status in this build: open — 89 faces remain.**

---

## 8. Self-intersection: an open item, attributed

The scan (`src/topology.mjs:238-279`) is a uniform spatial hash at `cell = 0.03` m over face AABBs; candidate pairs are de-duplicated, vertex-neighbour pairs are excluded (they touch legitimately), and survivors get an edge-vs-triangle test in both directions (Möller–Trumbore style, `triTri`/`segTri`), under a `budget` cap on pairs tested.

Executed (VERIFIED, `out_acceptance.txt` A1 with `scanBudget: 400000`):

| Character | Intersecting non-adjacent pairs | Pairs tested | Volume | Surface area |
| --- | --- | --- | --- | --- |
| A (1.75 m, seed 1418, M) | **1907** | 54927 | 92.24 L | 2.804 m² |
| B (1.60 m, seed 2027, F, long limbs) | **1892** | 64423 | 66.30 L | 2.351 m² |

The gate is `[FAIL] V2.5 no self-intersection` on both. **This is reported as an open item, not as an accepted warning**: a Level 5 humanoid must not have 1907 pairs of faces through each other, and no lighting or normal trick hides it in motion.

Attribution (character A, executed `tests/breakdown2.mjs`; the same run that produced 1907 — VERIFIED):

| Bucket | Pairs | Share | Typical site |
| --- | --- | --- | --- |
| Hand/digit regions | 739 | 38.8 % | fingers against their own palm, hand against the forearm (`armL~handL 90`, `armR~handR 94`), hand against the trunk (`handL~pelvis 115`, `handR~pelvis 136`) |
| Foot/toe regions | 477 | 25.0 % | the two feet across the midline (`footL~footR 191`), toes through the sole line, foot against shin |
| Leg/groin | 298 | 15.6 % | thigh against thigh (`legL~legL 86`, `legR~legR 68`, `legL~legR 34`), thigh against the pelvis row |
| Arm (excluding hand) | 264 | 13.8 % | deltoid against chest (`armR~chest 49`, `armL~chest 46`) |
| Trunk internal | 129 | 6.8 % | window corners, `chest~shoulder 34` |

Height profile of the foot-bearing pairs (VERIFIED): y percentiles 5/25/50/75/95 = 26.4 / 46.8 / 67.8 / 81.8 / 94.2 mm; only **11** pairs sit below 10 mm, so "the feet intersect at the sole plane" is a *minority* of the foot pairs — most are the toes and forefoot colliding up to 94 mm, i.e. the two feet overlapping across the midline because each is 165.7 mm wide. Full analysis and the fix list are in [14.7 hands and feet](hands-feet.md) §9; the counts here are the surface-level consequence you will see in this gate.

**The clearance march is not the fix.** `clearLimbsFromTrunk` (`src/body.mjs:560-616`) binary-searches an outward radial shift for every limb vertex inside the trunk's interpolated section ellipse. Executed comparison on character A: with `clearance: 'none'` the build has 1907 pairs (54927 tested); with the march enabled the same spec reports 1991 pairs (57381 tested) — **+84 pairs** (VERIFIED, `tests/breakdown.mjs` vs `tests/diag.mjs`). The audit's earlier measurement of the same experiment recorded 1958 → 2042 with volume 89.6 → 93.9 L ([14 · audit](audit.md) §3), the same sign. Pushing skin out of an analytic ellipse does not resolve surface-vs-surface contact between digits, feet and the trunk; it only relocates volume. The correct repair is topological and proportional: correct the digit loft direction and the foot breadth ([14.7](hands-feet.md) §9.1–§9.2), then add collar/fillet rings at the junctions ([14.5](torso-and-junctions.md)).

**What the scan cannot see.** Faces separated by more than the budget, pairs skipped because they share a vertex (two tubes of a self-overlapping finger can be joined at a rim), and anything beyond `budget` pairs tested — the loop `break`s out of the whole scan at the cap (`topology.mjs:271`), so `pairsTested` is a *budget number*, not a completeness proof. Report both numbers together, always.

---

## 9. Stable vertex IDs for morphs and skin weights

Skin weights, region masks and morph deltas are all *per logical vertex*. If identity is not stable across a rebuild, they silently detach and the failure is only visible as a shoulder that bends the chest.

The build's identity chain, and its measured fragility:

| Artifact | Identity key | Stable across a proportion change? |
| --- | --- | --- |
| `mesh.region[v]` | logical index, emitted in ring order | yes, if the ring/column counts are unchanged ([14.7](hands-feet.md) §10) |
| `render.logicalId[i]` | explicit back-pointer | yes, by construction |
| Loft ring records `{part, index, station, verts}` | part + row + column | **yes** — this is the durable address |
| Weight arrays (`skinIndex`, `skinWeight`) | logical index | only if regenerated together with the mesh |
| Morph target arrays | logical index, and the base attribute length must match exactly | same |
| Position hash (`p.toFixed(3)` grouping) | rounded coordinates | **no** — see the measurement below |

**Measured: distance-based generation is not symmetric even on a mirrored mesh.** Weight seeding picks the *k nearest* vertices to a joint, and ties break by index; two mirror-image vertices can therefore receive different bone sets. Executed A2 on symmetric builds (`asymmetry: false`), worst per-pair weight difference **before** mirroring: **0.5357** (A, 398 pairs) and **0.7960** (B, 399 pairs); after `mirrorWeights` rewrote 314 and 316 vertices respectively: **0.0609** and **0.0186** (VERIFIED, `out_acceptance.txt` A2). A half-of-a-weight discrepancy is a shoulder that lifts on one side only.

The lesson generalises: **any attribute derived from a floating-point position comparison must be followed by an explicit symmetry or lineage pass**, and the lineage you rely on should be `(part, row, column)` — never a rounded position, and never a bare index. The existing skill states the same rule for welding ("match by position within tolerance, never by attribute"); here the failure mode is the reverse direction — matching *only* by position loses your authored splits.

Three concrete contracts for the exporter:

1. Emit `logicalId` with the render mesh and keep it as a non-rendered side array; three.js will ignore an unknown attribute name, but it must not be *sent* to the material (delete it before `BufferGeometry` upload, or store it outside the geometry).
2. Morph targets are deltas against the **base position attribute of the same render mesh**; because seam rows duplicate positions, a morph delta must be applied to *all* duplicates of the logical vertex or the seam opens in the silhouette. This is the single most common morph-vs-seam bug: a blink that tears at the seam.
3. Skin weights must sum to 1 per render row (three.js does not renormalise in the shader — [18.3](../18-rigging-deformation/threejs-binding.md)); after any de-indexing step (§4) re-check the sums, since the replicated rows inherit the same weights and stay valid, but a subsequent weld would merge rows with different weights.

---

## 10. How a topology change propagates to every dependent attribute

**A — When.** Before any edit, so the dirty set is declared rather than discovered as a bug.

**B — The propagation map.** Read it as: what you touched ⇒ what must be rebuilt before anything reads it again.

| You changed | Rebuild | Do not silently keep |
| --- | --- | --- |
| **position** of existing vertices (moving a ring, a bump, the clearance march) | normals, tangents, bounding box/sphere, any BVH/spatial hash, self-intersection scan, foldover test, contact-marker distances | any precomputed geodesic distance field used for weights (they are edge-length sums, so they change too) |
| **index / topology** (a window, a bridge, a pole, a column-count change, welding) | **everything per-vertex**: normals, tangents, bounds, groups, region tags, `skinIndex`/`skinWeight`, morph correspondence, ring records, adjacency, all topology gates | any stored vertex-keyed attribute at all — an index change shifts meaning, not just values |
| **UVs** (seam move, re-layout, texel scaling) | tangents, UV metrics (degeneracy, texel density), any baked lightmap/AO | normal-map appearance (it will "swim" if tangents are stale) |
| **material groups** | groups only; bounds and normals are unaffected | nothing |
| **normals** (crease policy change) | tangents, and any render depending on the parity of `.w` | nothing else |
| **joint rest transforms** (spec change) | inverse bind matrices, weight seeds, contact anchors, the mesh itself if stations come from the spec | the pose deltas of an authored clip (local rotations are the scale-invariant part — [18.7](../18-rigging-deformation/retargeting.md)) |

**C — Why index changes are the expensive one.** A triangle index is a *pointer into every other array at once*. Re-emitting the face list in a different order silently re-pointers skin weights, morphs, regions and groups simultaneously. This is why the builder keeps a `gridFaces` record (`{part, r, c, s, f}`) and rewrites it inside `cutWindow` (`src/body.mjs:145-153`): the face remap must be applied to every side table at the moment the faces change, not later.

**D — Reuse the existing skill's contract.** This package adopts the invalidation contract and finalization order of the existing skill's Guide 04 §3.6 (outside this ZIP; plain-text path `threejs-animation-advanced/references/guides/04-geometry/normals.md`, Listing 3-3): **remap → UV → normals → tangents → bounds → validate**, one finalizer, dirty sets declared by operators, no derived data carried across an operator boundary unless versioned. Do not restate it as a three.js feature: `finalizeMesh` does not exist in core 0.187.0; it is a helper you write.

**E — Recognising errors.** Mesh vanishes at some camera angles ⇒ stale bounds. Lighting looks like the old pose ⇒ normals not recomputed. Normal map swims after a re-unwrap ⇒ stale tangents. A limb bends a neighbouring limb ⇒ skin weights were not remapped through a topology change. A blink tears at a seam ⇒ morph deltas not applied to seam duplicates.

**F — Skill rule.** Every function that touches a mesh returns `{mesh, changed: Set<'pos'|'index'|'uv'|'normal'|'groups'>}`, and the caller refuses to read a derived attribute whose prerequisite is in `changed`. That single discipline is what makes §7 and §8 measurable rather than anecdotal.

---

## 11. Finalization order, budget and retest commands

**Local finalizer for this build** — the reference order below is **pseudocode, not a shipped function**: steps 1–3 exist in `src/loft.mjs` / `src/body.mjs`, steps 4–7 are what the caller must do (and `finalizeMesh` is not a three.js API; §10):

```js
// reference order for a body mesh built by LogicalMesh + buildRenderMesh
// 1. cut/bridge/pole edits        -> declare {index} dirty, rewrite gridFaces
// 2. makeConsistentOrientation     -> winding, outward check via signedVolume
// 3. buildRenderMesh               -> seam splits + logicalId + normal averaging
// 4. three.js BufferGeometry       -> position/normal/uv/index (Uint16: 1681 < 65536)
// 5. tangents ONLY if a normal map -> remember it de-indexes (1681 -> 9408)
// 6. computeBoundingBox/Sphere     -> after any step above that moved a vertex
// 7. validate (V1, V2, V3) + validateSeams -> measured values in the audit
```

**Budget.** At 1681 render rows this body is small: ~70.9 KiB indexed with position/normal/UV/Uint16 index, ~441 KiB as non-indexed with tangents (VERIFIED, §4). The real costs are the *checks*, not the mesh: the self-intersection scan tested 54927 pairs, `validateSeams` groups all render positions at 1e-6, and `mirrorWeights` builds a rounded-position index. Run them at build and edit time, not per frame; release adjacency and hash structures before caching ([14 · audit](audit.md) §6).

**Commands, as executed on 2026-12-17 with Node v24.15.0 and three@0.187.0 installed in the scratch workspace:**

```bash
node tests/acceptance.mjs    # A1-A4; source of every PASS/FAIL quoted here
node tests/seams.mjs         # buildRenderMesh path: 1570 -> 1681, ratio 1.0707, 111 copies, gap 0
node tests/diag.mjs          # self-intersection and foldover attribution (clearance march on)
node tests/breakdown.mjs     # attribution at the shipped A1 config (clearance 'none'), V/E/F, seams by region
node tests/breakdown10.mjs   # computeVertexNormals regression, toNonIndexed cost, byte budget
node tests/breakdown12.mjs   # referenced-vertex count: 1570 of 1570, 0 orphans
```

**Unverified in this pass (declared, not hidden):** rendered appearance of any kind — no image was inspected, so every statement about how a stripe, fold or seam *looks* is an expectation derived from measured geometry, not an observation; crease dihedral angles at the jaw and nape (DEFAULT estimate); texel-density target after re-layout; and whether the 4 degenerate UV triangles reported by the corner-split path also exist in the shipped `buildRenderMesh` path — they do **not** (0 measured), and the 4 belong to the acceptance script's own local `toRender()` helper, which assigns planar UVs (`u = x + 0.5`, `v = y`) so any triangle lying in a horizontal plane collapses in texture space;

**Provenance.** Every numeric value in this file is either VERIFIED (executed on the shipped build, from `out_acceptance.txt` or the listed probe scripts), DERIVED (arithmetic on such values, shown inline), DEFAULT (an engineering choice stated as such), or NOT-FOUND (named as a gap). Citations [H1]–[H31] are listed in [14 · sources](sources.md); no source outside that cleared list was used, and no page numbers or results were inferred.
