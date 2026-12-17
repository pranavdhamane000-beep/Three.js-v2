[Package index](../index-human-14-18.md) / [Human construction](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Torso and junctions: the trunk loft, cut openings and a welded shoulder branch

**Guide 14** · Topic 14.5 · Torso and junctions

> **Read when** you are building the pelvis–waist–chest–neck–head chain from
> measurements, or you have to attach a limb to that chain so the result is **one
> closed surface** instead of two overlapping shells. Also read when a junction
> shows a hole, a triple-shared edge, orphan vertices, a pinch around the armpit,
> or a leg that intersects its own mirror image.

**Required inputs**

- A fitted `CharacterSpec` ([14.1](measurements.md)): stature `H` (m), girths (m),
  breadths/depths (m), joint rest positions (m, world rest frame: right-handed,
  `+Y` up, faces `+Z`, character's left is `-X`).
- `columns` (default 24) and the per-station shape inputs described in
  [14.4](profiles-and-lofts.md).
- For a branch: the parent wall's ring/column grid, and a window in `(row, column)`
  coordinates.

**Expected outputs**

- One welded `LogicalMesh` whose trunk, neck, head and four branches share
  vertices: measured `V = 1570`, `E = 4704`, `F = 3136`, `χ = 2`, 0 boundary
  edges, 0 edges shared by more than two faces, signed volume `+0.09224 m³`.
- A junction whose rim is a closed edge loop of `2(h+w)` edges with every rim edge
  owned by exactly one parent face and one branch face.

**Prerequisites**

- [14.4 · profiles and lofts](profiles-and-lofts.md) — frames, `bumps`, bridging,
  winding, poles. This file assumes that vocabulary.
- [14.1 · measurements](measurements.md) — provenance of every girth used here.

**Related topics**

[14.2 · anatomical forms](anatomical-forms.md) ·
[14.6 · limbs](limbs.md) ·
[14.7 · hands and feet](hands-feet.md) ·
[14.8 · topology and surface](topology-and-surface.md) ·
[14.9 · construction study](construction-study.md) ·
[18.4 · weight generation](../18-rigging-deformation/weight-generation.md) ·
[v1 interface](../legacy-interface-v1.md)

> **Correction warning.** The existing skill's diagnostic example (Guide 06
> `rig-listing.md`: *"geometry: one capsule per segment, merged (no assets)"*,
> `new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 4, 10)`) attaches
> limbs by **overlapping separate buffers**. That is exactly the approach this
> topic rejects: *"Simply merging intersecting buffers is insufficient."* Merged
> capsules have open ends, no shared rim, no `χ = 2`, and they produce a
> visible crease plus an inside-shell at the armpit and groin under any rotation.
> Keep the capsule body for weight/skeleton debugging only; a hero human built
> that way fails the Level 5 target.

Version inspected: `three@0.187.0` (`REVISION 187`), read from
`node_modules/three` installed from npm; executed under Node `v24.15.0`. Numbers
marked **executed CPU check** come from running `src/body.mjs`, `src/loft.mjs`,
`src/spec.mjs`, `src/topology.mjs` in the verification workspace, including
`node tests/seams.mjs`, `node tests/window_stitch.mjs` and
`node tests/acceptance.mjs`.

## Contents

1. [The trunk: stations, girths and the shipped row table](#1-the-trunk-stations-girths-and-the-shipped-row-table)
2. [Spinal bows: deriving the sagittal offsets](#2-spinal-bows-deriving-the-sagittal-offsets)
3. [Neck and cranial volume](#3-neck-and-cranial-volume)
4. [Junction machinery: cut, orphans, bridge, pole](#4-junction-machinery-cut-orphans-bridge-pole)
5. [Worked failure: the column-wrap bug in `cutWindow`](#5-worked-failure-the-column-wrap-bug-in-cutwindow)
6. [One complete branching junction: the shoulder, end to end](#6-one-complete-branching-junction-the-shoulder-end-to-end)
7. [Deformation flow around the armpit and groin](#7-deformation-flow-around-the-armpit-and-groin)
8. [Validation](#8-validation)

---

## 1. The trunk: stations, girths and the shipped row table

**A — When.** Always first: the trunk defines the two branch walls (shoulder,
groin), the neck rim, and the volume the rest of the body must not violate.
**B — Interface.** `buildHumanBody(spec, {columns, clearance})` returns
`{clearance, orientation, builder, rings, spec, trunkRows, armData, legData,
dims}`; `trunkRows` is the data you edit. **C — Why a table and not a formula.**
A body is a *sequence of measured sections*; every row is a decision (girth,
shape, fore/aft position, squareness, which landmarks poke out) that must survive
a change of stature. The rows are therefore written as ratios of `H` or of
ANSUR-derived measurements, never as absolute centimetres.

The shipped table, verbatim from `src/body.mjs` (all nine rows; `c` girth m,
`ap` antero-posterior : medio-lateral ratio, `z` sagittal centre offset m,
`a`/`b` explicit semi-axes m, `exp` Lamé exponent, `asym` = `bumps()` output):

```js
  const chestApMl = M.chestDepth.value / M.chestBreadth.value;   // VERIFIED ANSUR
  const bows = spineBows(H);
  const pelvisY = spec.joints.pelvis.restWorld[1];
  const crestY = M.iliacCrestHeight.value;
  const acromialY = M.acromialHeight.value;
  const waistY = pelvisY + 0.11 * H;
  const neckBaseY = spec.joints.neck.restWorld[1];
  const crotchY = pelvisY - 0.055 * H;
  const nippleY = acromialY - 0.13 * H;
  const rings = {};

  // ---- trunk -------------------------------------------------------------
  const trunkRows = [
    { y: crotchY, c: M.hipCircumference.value * 0.84, ap: 0.78, z: -0.014 * H, reg: 'pelvis', asym: bumps(K, [[0, 110, 7]]) },
    { y: pelvisY, c: M.hipCircumference.value, ap: 0.80, z: -0.006 * H, reg: 'pelvis', asym: bumps(K, [[12, 60, 8], [348, 60, 8], [180, 80, 6]]) },
    { y: crestY, c: M.hipCircumference.value * 0.96, ap: 0.83, z: 0, reg: 'pelvis', asym: bumps(K, [[180, 70, 7], [0, 70, 5]]) },
    { y: waistY, c: M.waistCircumference.value, ap: 0.86, z: bows.lumbar * 0.18, reg: 'spine', asym: bumps(K, [[90, 80, -5], [270, 80, 3]]) },
    { y: waistY + 0.075 * H, c: M.chestCircumference.value * 0.97, ap: chestApMl * 1.03, z: -bows.lumbar * 0.15, reg: 'spine', asym: bumps(K, [[180, 70, 5]]) },
    { y: nippleY, c: M.chestCircumference.value, ap: chestApMl, z: -bows.thoracic * 0.27, reg: 'chest', asym: bumps(K, [[80, 60, 9], [280, 60, 9], [180, 80, 5]]) },
    { y: acromialY - 0.055 * H, c: M.chestCircumference.value * 1.05, ap: chestApMl * 0.94, z: -bows.thoracic * 0.48, reg: 'chest', asym: bumps(K, [[270, 90, 9], [90, 60, 4]]) },
    { y: acromialY + 0.014 * H, a: M.bideltoidBreadth.value / 2, b: M.chestDepth.value / 2 * 0.90, z: -bows.thoracic * 0.18, reg: 'shoulder', exp: 2.6 },
    { y: neckBaseY, a: 0.075 * H, b: 0.062 * H, z: 0.006 * H, reg: 'neck', exp: 2.4, asym: bumps(K, [[180, 90, 8], [60, 50, 5], [300, 50, 5]]) }
  ];
  rings.trunk = [];
  trunkRows.forEach((r, i) => {
    const prof = makeProfile({
      columns: K, circumference: r.c, apToMl: r.ap, semiMajor: r.a, semiMinor: r.b,
      exponent: r.exp || 2, asym: r.asym, depthShift: 0
    });
    rings.trunk.push(B.newRing(placeProfile(prof, [0, r.y, r.z], flatFrame), r.reg, { part: 'trunk', index: i, station: i / (trunkRows.length - 1) }));
    if (i > 0) B.strip(rings.trunk[i - 1], rings.trunk[i], { part: 'trunk', r: i - 1 });
  });
  B.pole(rings.trunk[0], [0, crotchY - 0.052 * H, -0.030 * H], 'pelvis');
```

Girths come from the ANSUR II medians carried in `spec.mjs`
(`waist 93.7`, `hip 101.7`, `chest 105.6` cm against `stature 175.5` cm, sex M)
[L5], converted to semi-axes by inverting the Ramanujan II perimeter:

```js
// spec.mjs — Ramanujan II ellipse perimeter:
// p ~= pi*(3(a+b) - sqrt((3a+b)(a+3b))). Given a measured body circumference and
// an antero-posterior : medio-lateral ratio, recover the two semi-axes.
// Invert the perimeter formula by bisection.
export function ellipseFromCircumference(circumference, apToMl) {
  let lo = 1e-6, hi = circumference;
  const perim = (ml) => {
    const a = ml / 2, b = (ml * apToMl) / 2;
    return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  };
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (perim(mid) < circumference) lo = mid; else hi = mid;
  }
  const ml = (lo + hi) / 2;
  return { semiMajor: ml / 2, semiMinor: (ml * apToMl) / 2, mlDiameter: ml };
}
```

Note the assumption baked in: the measured girth is treated as the perimeter of an
**ellipse** with the given axial ratio, so `a = ml/2`, `b = ml·apToMl/2` — the
superellipse exponent is applied *after* the axes are solved, which means a high
`n` makes the actual polygon perimeter slightly larger than the measured girth
(the square contains more perimeter than the ellipse of the same axes). Executed
round-trip check on the chest input: recovered perimeter `1.052991 m` versus input
`1.052991 m`, absolute error **2.22e-16 m** (the bisection converges to double
precision).

**Executed row table** (`seed 1418`, `sex 'M'`, `H = 1.75 m`) — this is what the
nine rows above actually produce:

| row | region | `y` (m) | girth (m) | `apToMl` | `a` (m) | `b` (m) | `z` (m) | `n` | peak bump |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 crotch | pelvis | 0.800189 | 0.851846 | 0.78 | 0.151752 | 0.118367 | −0.0245 | 2.0 | 7.00 mm |
| 1 pelvis | pelvis | 0.896439 | 1.014103 | 0.80 | 0.178780 | 0.143024 | −0.0105 | 2.0 | 10.47 mm |
| 2 crest | pelvis | 1.057977 | 0.973538 | 0.83 | 0.168972 | 0.140247 | 0 | 2.0 | 7.00 mm |
| 3 waist | spine | 1.088939 | 0.934330 | 0.86 | 0.159670 | 0.137316 | +0.002656 | 2.0 | 3.00 mm |
| 4 under-chest | spine | 1.220189 | 1.021402 | 0.901696 | 0.170850 | 0.154055 | −0.002213 | 2.0 | 5.00 mm |
| 5 nipple | chest | 1.207400 | 1.052991 | 0.875433 | 0.178523 | 0.156285 | −0.008871 | 2.0 | 8.40 mm |
| 6 upper-chest | chest | 1.338650 | 1.105641 | 0.822907 | 0.192609 | 0.158499 | −0.015771 | 2.0 | 9.00 mm |
| 7 shoulder shelf | shoulder | 1.459400 | — | — | 0.253775 | 0.113526 | −0.005914 | 2.6 | — |
| 8 neck base | neck | 1.487400 | — | — | 0.131250 | 0.108500 | +0.0105 | 2.4 | 8.00 mm |

Row 7 is `a = bideltoid/2 = 0.50755/2 = 0.253775` and
`b = chestDepth/2 × 0.90 = 0.113526` — breadth-driven, not girth-driven, because
the shoulder shelf is a *breadth* measurement in ANSUR, not a circumference. Rows
0, 4 and 5 mix a fraction of the hip/chest girth with a `chestApMl` scaled by
0.97–1.05: the `apToMl` column is the one that carries the shape of the rib cage
down the torso.

**Provenance and one honest conflict.** `waist`, `hip`, `chest` girths, `chest
breadth`, `chest depth`, `biacromial`, `bideltoid`, `acromial`, `crest`,
`trochanteric` and `malleolus` heights are tagged `kind:'V'` in `spec.mjs` against
ANSUR II [L5]. The *trend* of `apToMl` along the torso is informed by thorax CT,
where the antero-posterior : transverse ratio runs **0.46 at the apex to 0.69 at
the base** (n = 500) [L6] — but the shipped rows use 0.78–0.90, which is the
**external** ANSUR ratio, not the internal CT ratio. `spec.mjs` records that
conflict explicitly (`resolution: 'absolute size from ANSUR; cranio-caudal shape
TREND from Nathan (levels and boundary definitions differ, so the two are not
interchangeable)'`). Use the CT paper for the *direction* of the change along the
torso and never for absolute numbers. The `0.84`, `0.96`, `1.05`, `0.97`, `1.03`,
`0.94`, `0.90` multipliers are **DEFAULT** artistic coefficients; `waistY =
pelvisY + 0.11·H` and `neckY = chestY + 0.030·H` are **DEFAULT** station heights.

**Degeneracy found while producing this table (VERIFIED by execution).** The rows
are **not monotonic in `y`**: row 4 (1.220189) sits **0.012788 m above** row 5
(1.207400), because `waistY + 0.075·H` lands above `acromialY − 0.13·H` at
`H = 1.75`. A loft does not care about `y` — it connects row *i* to row *i+1* —
so the panel between them wraps backward, which is precisely where the accepted
run's foldovers cluster. **Rule: sort stations along the spine (or assert the sign
of Δ along it) before lofting**, and check `worst longitudinal sag`, measured for
the shipped trunk as `0.03985 m = 63.8 px` at the inverted panel
(`θ = 164.7°`, i.e. a near-reversal) against `≈ 0.003 m` on the ordered panels.

---

## 2. Spinal bows: deriving the sagittal offsets

The trunk is not a stack of sections on a straight axis: the thoracic spine is
kyphotic and the lumbar lordotic. `spineBows(H)` converts measured regional angles
into a fore/aft travel of the section centres:

```js
// body.mjs — Circular-arc bow for the spinal curves: over a chord L turning
// through theta, sagittal bow = (L/theta) * (1 - cos(theta/2)).
export function spineBows(H) {
  const tk = 43.55 * Math.PI / 180;     // thoracic kyphosis, VERIFIED mean
  const ll = 32.42 * Math.PI / 180;     // lumbar lordosis, VERIFIED mean
  const bow = (L, th) => (L / th) * (1 - Math.cos(th / 2));
  return { thoracic: bow(0.20 * H, tk), lumbar: bow(0.12 * H, ll) };
}
```

**Derivation.** Model a spinal region as a circular arc of chord length `L`
(metres) that turns through a total angle `θ` (radians). Constant curvature gives
radius `R = L/θ` (metres), and the sagitta — the perpendicular distance from the
chord's midpoint to the arc — is

$$
\text{bow} = R\left(1-\cos\frac{\theta}{2}\right) = \frac{L}{\theta}\left(1-\cos\frac{\theta}{2}\right)\qquad[\text{m}]
$$

**Assumption to state out loud:** the *regional* Cobb-style angle is being used as
the arc's total turning, and the chord is being taken as a fraction of stature
(`0.20·H` thoracic, `0.12·H` lumbar). Those chord fractions are DEFAULT; the
angles are measured means from a radiographic study of 403 subjects: thoracic
kyphosis **43.55 ± 6.44°**, lumbar lordosis **32.42 ± 6.29°** [L7]. A group mean is
not an individual spine, and standing radiograph angles are not a relaxed soft
tissue surface: the result is an artistic sagittal budget, not a vertebra
position.

**Arithmetic (executed CPU check, `H = 1.75 m`).**

```
thoracic: theta = 43.55 deg = 0.760091 rad ; L = 0.20*H = 0.35 m
          R = L/theta = 0.460471 m ; 1 - cos(theta/2) = 0.071352
          bow = 0.032856 m = 32.86 mm
lumbar:   theta = 32.42 deg = 0.565836 rad ; L = 0.12*H = 0.21 m
          R = 0.371132 m ; 1 - cos(theta/2) = 0.039755
          bow = 0.014754 m = 14.75 mm
```

The rows then apply fractions of those bows as centre offsets, and the executed
ring centroids confirm the arithmetic reached the mesh:

| row | applied offset | value | measured ring centroid `z` |
| --- | --- | --- | --- |
| 3 waist | `+0.18·lumbar` | +0.002656 m | +0.001801 m |
| 4 under-chest | `−0.15·lumbar` | −0.002213 m | −0.002213 m |
| 5 nipple | `−0.27·thoracic` | −0.008871 m | −0.008871 m |
| 6 upper-chest | `−0.48·thoracic` | −0.015771 m | −0.016509 m |
| 7 shoulder | `−0.18·thoracic` | −0.005914 m | −0.005914 m |

(The two rows whose measured centroid differs from the input — waist, upper-chest
— differ because `bumps()` moves vertices outward asymmetrically and the centroid
is measured from the resulting ring, not from the centre. That is expected and is
a good cross-check to run: input centre versus vertex-derived centroid.)

**Visual failure signs if you skip the bows:** a "plank" back with no thoracic
curve, a chest that reads as a cylinder in profile, and a neck that comes out of
the top of a box. **Validation:** the numbers above, plus a profile-view render —
the bow is a silhouette feature, so a passing numeric check does not prove the
look.

---

## 3. Neck and cranial volume

The neck inherits the trunk's top rim; the skull is a four-section egg closed by a
crown pole, joined to the neck by a bridge so the jaw line is a real edge:

```js
// body.mjs — neck and head ride on the trunk's top rim
const neckRim = rings.trunk[rings.trunk.length - 1];
const headX = 0;
const neckRows = [
  { y: neckBaseY + 0.038 * H, a: 0.055 * H, b: 0.050 * H, z: 0.010 * H, reg: 'neck', exp: 2.1, asym: bumps(K, [[180, 80, 6], [55, 40, 5], [305, 40, 5]]) },
  { y: neckBaseY + 0.070 * H, a: 0.058 * H, b: 0.055 * H, z: 0.016 * H, reg: 'neck', exp: 2.0 }
];
rings.neck = [neckRim];
neckRows.forEach((r, i) => {
  const prof = makeProfile({ columns: K, semiMajor: r.a, semiMinor: r.b, exponent: r.exp, asym: r.asym, depthShift: 0 });
  rings.neck.push(B.newRing(placeProfile(prof, [headX, r.y, r.z], flatFrame), r.reg, { part: 'neck', index: i + 1, station: i / 2 }));
  B.strip(rings.neck[i], rings.neck[i + 1], { part: 'neck', r: i });
});
```

```js
// body.mjs — Skull: an egg of four sections closed by a crown pole. The nape-to-skull
// step is a bridge, so the jaw line is a real edge and not a stretch.
const chinY = spec.joints.head.restWorld[1] - 0.012 * H;
const KH = K;
const skullRows = [
  { y: chinY, a: 0.055 * H, b: 0.062 * H, z: 0.020 * H, e: 2.0, asym: bumps(KH, [[90, 55, -6]]) },
  { y: chinY + 0.045 * H, a: 0.066 * H, b: 0.074 * H, z: 0.014 * H, e: 2.0, asym: bumps(KH, [[75, 45, 4], [285, 45, 4]]) },
  { y: chinY + 0.100 * H, a: 0.064 * H, b: 0.072 * H, z: 0.006 * H, e: 2.0 },
  { y: H - 0.012 * H, a: 0.042 * H, b: 0.048 * H, z: 0.002 * H, e: 2.3 }
];
rings.skull = [];
skullRows.forEach((r, i) => {
  const prof = makeProfile({ columns: KH, semiMajor: r.a, semiMinor: r.b, exponent: r.e, asym: r.asym, depthShift: 0 });
  rings.skull.push(B.newRing(placeProfile(prof, [headX, r.y, r.z], flatFrame), 'head', { part: 'head', index: i, station: i / 3 }));
  if (i === 0) B.bridge(rings.neck[rings.neck.length - 1], rings.skull[0]);
  else B.strip(rings.skull[i - 1], rings.skull[i], { part: 'head', r: i - 1 });
});
const crownBase = centroid(B.mesh.pos, rings.skull[rings.skull.length - 1]);
B.pole(rings.skull[rings.skull.length - 1], [crownBase[0], H, crownBase[2]], 'head');
```

**Executed stations.** `neckBaseY = 1.4874`, neck ring `y = 1.5539`, `1.6099`;
`head` joint rest `[0, 1.6449, 0.0175]` → `chinY = 1.6239`; skull rows at
`y = 1.6239, 1.70265, 1.7989, 1.729`; crown pole `[0, 1.75, 0.0035]` over a ring
of half-breadth `0.0735 m` (cone half-angle **74.05°**). All rings are 24 columns,
so the nape "bridge" is an equal-count strip and the jaw line is carried by the
`asym` bumps at 75°/285° (4 mm) rather than by a count change.

**Two measured defects of this cranial volume — VERIFIED, not inferred.**

1. Skull row 2 is at `y = 1.7989`, i.e. **48.9 mm above the specified stature**
   `H = 1.75`, and row 3 is *below* it at `1.729`. The head therefore has a lip
   that overhangs its own crown pole, and the whole-body bounding box measured
   from the mesh is `y ∈ [−0.005677, 1.7989]` for a character nominally 1.75 m
   tall. Any "head height = 0.13·H" assumption is violated by the row table.
2. `chinY + 0.100·H` exceeds `H − 0.012·H` for any stature: expanding the chain
   (`chinY = acromial + 0.030·H + 0.090·H − 0.012·H = 0.92794·H` with the ANSUR
   acromial ratio) gives row 2 at `1.02794·H` and row 3 at `0.988·H`, so row 2 is
   always `0.03994·H` above row 3 — executed as `1.7989 − 1.729 = 0.0699 m` at
   `H = 1.75`. Fix by clamping the vertex rows to `[chinY, H]` before lofting, or by
   re-deriving the four rows from the measured chin/crown positions (which belong
   to [14.1](measurements.md)).

The face itself is out of scope for this package; a closed cranial volume plus the
nape/jaw edge loop is the requirement, and the acceptance study then inspects it in
front, side, back and three-quarter views ([14.9](construction-study.md)).

---

## 4. Junction machinery: cut, orphans, bridge, pole

### 4.1 Cutting an opening in a lofted wall

```js
// body.mjs — Remove the quads inside a window of a lofted wall and return the
// boundary loop in a consistent traversal order. Loop length = 2*(h + w).
  cutWindow(part, r0, r1, c0, c1, ringLookup) {
    const rowsPre = ringLookup(part);
    const ncols = rowsPre[r0].length;
    const cc = (x) => ((x % ncols) + ncols) % ncols;
    // The cell set is built through the same wrap the boundary loop uses, or a
    // window that crosses column 0 would keep faces whose edges get reused.
    const cellSet = new Set();
    for (let c = c0; c < c1; c++) cellSet.add(cc(c));
    const drop = new Set();
    for (const e of this.gridFaces) {
      if (e.part === part && e.r >= r0 && e.r < r1 && cellSet.has(cc(e.c))) drop.add(e.f);
    }
    if (drop.size === 0) throw new Error(`cutWindow ${part} rows ${r0}-${r1} cols ${c0}-${c1}: no faces`);
    const rows = ringLookup(part);
    // Each row keeps its own column count: a hand's wrist ring has the forearm
    // count, its knuckle ring has the hand count. Modulo per row, not globally.
    const at = (r, c) => { const R = rows[r]; return R[((c % R.length) + R.length) % R.length]; };
    if (rows[r0].length !== rows[r1].length) throw new Error('cutWindow: rows ' + r0 + '/' + r1 + ' have different column counts');
    const n = rows[r0].length;
    if (c1 - c0 >= n) throw new Error('cutWindow: window wider than the ring');
    const loop = [];
    for (let c = c0; c <= c1; c++) loop.push(at(r0, c));
    for (let r = r0 + 1; r <= r1; r++) loop.push(at(r, c1));
    for (let c = c1 - 1; c >= c0; c--) loop.push(at(r1, c));
    for (let r = r1 - 1; r > r0; r--) loop.push(at(r, c0));
    const remap = new Map();
    const nf = [];
    this.mesh.faces.forEach((F, i) => {
      if (drop.has(i)) return;
      remap.set(i, nf.length);
      nf.push(F);
    });
    this.mesh.faces = nf;
    this.gridFaces = this.gridFaces.filter(e => remap.has(e.f)).map(e => ({ ...e, f: remap.get(e.f) }));
    if (loop.includes(undefined)) throw new Error('cutWindow: bad ring lookup');
    return loop;
  }
```

The generic twin in `loft.mjs` (`cutWindow(mesh, faceFilter)` + `orderLoop`) is
filter-based: it drops faces by predicate, then rebuilds the boundary by walking
edges that touch exactly one dropped face, and **throws** if any boundary vertex
has 1 or 3 neighbours, or if the walk visits fewer vertices than the edge set
contains. Prefer the grid version for bodies (it keeps `gridFaces` valid for the
next cut) and the filter version for anything you cannot address by row/column.

### 4.2 Why a rectangular window has boundary length `2(h + w)`

A quad grid cell is `(row r, column c)` covering the corners
`(r,c),(r+1,c),(r+1,c+1),(r,c+1)`. A window of `h` row-bands and `w` column-bands
removes `h·w` quads = `2hw` triangles. Its boundary walks `w` edges along the top
row, `h` edges down one side, `w` edges back along the bottom row and `h` edges up
the other side:

$$
\text{rim edges} = \underbrace{w}_{\text{top}} + \underbrace{h}_{\text{right}} + \underbrace{w}_{\text{bottom}} + \underbrace{h}_{\text{left}} = 2(h+w)
$$

and the loop lists `2(w+1) + 2(h-1) = 2(h+w)` **vertices** — the two horizontal
runs contribute `w+1` each, and each vertical run contributes `h-1` *new* vertices
because its endpoints are already counted as corners. Executed confirmations:
`tests/window_stitch.mjs` cuts a `1×3` window in a 20-column wall and prints
`after 1x3 window (loop=8)` with `2*(1+3) = 8`; §6.2 lists the shipped 20-vertex
arm rim (`h=1, w=9`) and the 16-vertex leg rim (`h=1, w=7`). Consequence:
**an opening rim in a quad grid is always even.** If you need a 20-vertex tube you
need `h + w = 10`; if you need 16, `h + w = 8`.
That single equation is what sets the column count of every limb in this body
(arms `h=1,w=9 → 20`; legs `h=1,w=7 → 16`; fingers `2*(1+3) = 8`; toes
`2*(1+2) = 6`).

Rim parity also explains why a *triangulated* loft (implicit/meshing routes such
as marching cubes [L10], or the Skin modifier's branch triangles [L9]) does not
offer you this lever: its loop length is not a function of a rectangle you chose.

### 4.3 Why a multi-band window orphans interior ring vertices

This was hit and fixed. Look again at the loop walk: with `h ≥ 2` the loop only
visits rows `r0` and `r1` and columns `c0` and `c1`. The vertices on the
**interior** rows `r0+1 … r1−1` at the **interior** columns `c0+1 … c1−1` lose
every face they belonged to — the band below and the band above are both dropped —
so they become orphan logical vertices: present in `pos`, referenced by nothing.
Closed form per window:

$$
\text{orphans} = (h-1)(w-1)
$$

Reproduced by execution: `BodyBuilder.prototype.cutWindow` was temporarily wrapped
to restore the multi-band design, the body rebuilt, and the orphan count taken from
`connectedComponents` (the same counter reported by check `V2.3`):

| window configuration | arm rim | leg rim | orphan vertices |
| --- | --- | --- | --- |
| **shipped**: arms `h=1,w=9`; legs `h=1,w=7` | 20 | 16 | **0** |
| arms `h=2,w=10`; legs `h=3,w=9` (the design the comments still describe) | 24 | 24 | **50** |
| arms `h=2,w=10`; legs `h=2,w=10` | 24 | 24 | 36 |
| arms `h=2,w=9`; legs `h=2,w=9` | 22 | 22 | 32 |
| arms only `h=2,w=10` (legs single-band) | 24 | 16 | 18 |
| legs only `h=3,w=9` (arms single-band) | 20 | 24 | 32 |

The shipped single-band windows measure **0 orphan vertices** (and the accepted A1
line reads `1 components carrying faces, 0 orphan vertices`). The formula and the
measured table are the check to run: `2·(h−1)(w−1)` per side-pair plus whatever
the digits add. Note the arithmetic of the historical configuration:
`2·(2−1)(10−1) + 2·(3−1)(9−1) = 18 + 32 = 50`, which is what the run reports. The
brief's summary figure of 35 orphans was **not reproduced** by any configuration
measured above; the closest were 32 and 36, and the mechanism and closed form are
the transferable result. Tag: **executed, with a documented disagreement**.

Two other symptoms of the same mistake, both worth checking after any cut:
`bnd > 0` in `edgeMap` (interior vertices do not create boundary edges, so a
multi-band cut *looks* clean while leaving holes in the vertex set), and a lost
`χ` increment when the branch is stitched (the tube then closes nothing).

### 4.4 Bridging unequal counts, pole placement, curvature maintenance

- **Unequal counts.** Use the manifold walks of
  [14.4 §10](profiles-and-lofts.md); never resample-then-strip at a junction,
  because resampling a rim that is already welded to a parent wall moves vertices
  that other faces own. Measured in the shipped build: **0 unequal bridges** —
  the body matches counts by construction instead.
- **Poles.** The trunk is closed by one deep pole
  `[0, crotchY − 0.052·H, −0.030·H] = [0, 0.709189, −0.0525]` under a ring of
  half-breadth `0.158752 m` (cone half-angle 60.2°) and by the crown pole. Both
  add exactly 24 triangles and 1 vertex. Branch chains close with their own poles
  (`buildHand`, `buildFoot`, `buildDigit`), each returning the pole index so the
  region tag survives for weight generation.
- **Curvature maintenance.** Across a junction the *parent* wall keeps its
  exponent (2.0 through the chest, 2.6 at the shelf) while the *child* tube has its
  own; the collar band is where G1 continuity is lost, and it is unavoidable
  without adding a fillet ring. Keep the collar short and let `bumps()` carry the
  transition mass (the deltoid at 300°, 70°, 8 mm on the arm's station 1).
  Reflection-line reading (a positional break shows as a cut in a highlight, a
  tangent break as a kink) is the practical check; that test belongs to the render
  study in [14.9](construction-study.md).
- **Blender's Skin modifier** documents the same design tension from the other
  direction: its output is *"mostly quads, although some triangles will appear
  around intersections"*, and it defines a branch point as a vertex with ≥3
  edges [L9]. Here the branch point is explicit — the rim loop — and the triangles
  are counted rather than emergent.

---

## 5. Worked failure: the column-wrap bug in `cutWindow`

**The bug.** A window may straddle column 0, because on the *right* side of a
24-column wall the arm centre column is `0`, so `c0 = centreCol − 5 = −5` and
`c1 = c0 + 9 = 4`. The rim walk handles negative columns through
`at(r, c) = rows[r][((c % R) + R) % R]`. The **face drop** must use exactly the
same modulo — which is what the shipped `cc()` and `cellSet` do. Before the fix,
`cellSet` was built from the raw range `c0 … c1` and membership was tested
against `e.c ∈ [0, ncols)`, so the wrapped columns `20, 21, 22, 23` were never
dropped while the rim loop still walked through their vertices.

**Reproduced (executed CPU check).** `cutWindow` was replaced by the pre-fix
logic (same loop walk, raw `cellSet`), the full body rebuilt, and the topology
re-measured:

```
broken-cellSet body    V1570 E4720 F3152 chi2 bnd2 over2:18
  edges shared by >2 faces = 18   examples: 45-46:3  46-47:3  24-47:3  45-69:3  69-70:3  70-71:3
  orphan vertices = 0   components with faces = 1
shipped (fixed) body   V1570 E4704 F3136 chi2 bnd0 over2:0
```

Read the diagnosis carefully, because the symptom is deceptive:

- `V2.3` still says one component, **0 orphans** — nothing is missing.
- `V2.4` still says `χ = 2` — the surface is still topologically a sphere.
- What breaks is `V2.1`: **18 edges shared by three faces** and `bnd = 2`. Those
  18 edges are where the parent wall kept a face that the branch collar also
  claimed, plus the two rim edges at the seam of the un-dropped band. A
  non-manifold edge of order 3 makes every downstream consumer wrong: normal
  averaging gets a vote from a face that is not on either side of the surface,
  seam splitting duplicates the wrong vertices, and heat/biharmonic weight
  diffusion crosses a wall it should never see
  ([18.4](../18-rigging-deformation/weight-generation.md)).
- **Visual failure:** a small pinch plus a shading crease where the arm meets the
  chest, and a hole you can see *through* the shoulder in three-quarter view
  because the interior band is still there but the rim is stitched across it.

**Repair** = route the cell set through the same modulo as the loop (the shipped
line `cellSet.add(cc(c))`), and additionally keep the *per-row* column count in
`at()`, because after a wrist the ring length changes. **Retest:** `over2:0`,
`bnd:0`, `χ = 2`, and the rim-edge audit of §6.

---

## 6. One complete branching junction: the shoulder, end to end

The shipped shoulder is: a 24-column trunk wall; a window at rows `r0 = 6`,
`r1 = 7` and columns `c0 … c0+9`; a 20-vertex rim; a tube of 20-column rings
lofted down the arm spine; poles at the far end. Left side uses
`centreCol = round(K·0.5) = 12` (so `c0 = 7`), right side `centreCol = 0`
(so `c0 = -5`, wrapping).

### 6.1 The runnable demo

```js
// junction demo (executed CPU check) - a 24-column wall, one window, one tube.
import { LogicalMesh } from '../src/loft.mjs';
import { BodyBuilder, makeProfile, placeProfile, frameDown } from '../src/body.mjs';
import * as T from '../src/topology.mjs';

const m = new LogicalMesh('wall');
const B = new BodyBuilder(); B.mesh = m;
const K = 24, R = 9, rings = [];
for (let i = 0; i < R; i++) {                                     // the parent wall
  const prof = makeProfile({ columns: K, circumference: 1.05, apToMl: 0.875, exponent: 2 });
  rings.push(B.newRing(placeProfile(prof, [0, 0.9 + i * 0.07, 0],
    { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }), 'wall', { part: 'wall', index: i }));
  if (i > 0) B.strip(rings[i - 1], rings[i], { part: 'wall', r: i - 1 });
}
B.pole(rings[0], [0, 0.83, 0], 'cap');
B.pole(rings[8], [0, 1.53, 0], 'cap');

const loop = B.cutWindow('wall', 6, 7, 7, 16, () => rings);       // h=1, w=9 -> rim 20
const cen = [0, 0, 0];
for (const v of loop) for (let k = 0; k < 3; k++) cen[k] += m.pos[v][k] / loop.length;
const tube = [];
for (let i = 0; i < 4; i++) {                                     // the branch
  const prof = makeProfile({ columns: loop.length, circumference: 0.286 - i * 0.02, apToMl: 0.92 });
  const centre = [cen[0] - 0.03 - i * 0.01, cen[1] - 0.06 - i * 0.07, 0];
  tube.push(B.newRing(placeProfile(prof, centre, frameDown([cen[0], cen[1], 0], centre)),
    'tube', { part: 'tube', index: i }));
  if (i === 0) B.bridge(loop, tube[0]); else B.strip(tube[i - 1], tube[i], { part: 'tube', r: i - 1 });
}
B.pole(tube[3], [cen[0] - 0.07, cen[1] - 0.36, 0], 'cap');
T.makeConsistentOrientation(m);                                    // see 14.4 section 8
```

### 6.2 Vertex / index diagram of the rim

`cutWindow` returns an ordered loop. On the demo wall of §6.1 (same
`rows 6-7 / 9-column` geometry the shipped shoulder uses) it returns:

```
loop = 151,152,153,154,155,156,157,158,159,160, 184,183,182,181,180,179,178,177,176,175
```

```
 column:      7      8      9     10     11     12     13     14     15     16
 row 6 (y=1.32) 151 -> 152 -> 153 -> 154 -> 155 -> 156 -> 157 -> 158 -> 159 -> 160   <- top run, 10 verts
                  |                                                         |
 row 7 (y=1.39) 175 <- 176 <- 177 <- 178 <- 179 <- 180 <- 181 <- 182 <- 183 <- 184   <- bottom run, reversed
                       (184 is loop[10], 175 is loop[19]: the two side runs are the
                        single vertical edges 160-184 and 175-151)
```

Plain language: the rim walks the upper row left-to-right, steps down one row at
the last column, walks the lower row right-to-left, and steps back up at the first
column — 10 + 1 + 9 + 0 = 20 vertices and 20 edges, which is `2·(1 + 9)`.

Demo rim coordinates (metres; they trace the outside of the wall from the front
`z = +0.150` around the side `z = 0` to the back `z = −0.135`):

```
[0]  v151 (-0.046084,1.32,0.15049)   [10] v184 (-0.089028,1.39,-0.134926)
[1]  v152 (-0.089028,1.32,0.134926)  [11] v183 (-0.125904,1.39,-0.110166)
[2]  v153 (-0.125904,1.32,0.110166)  [12] v182 (-0.154201,1.39,-0.077899)
[3]  v154 (-0.154201,1.32,0.077899)  [13] v181 (-0.171989,1.39,-0.040324)
[4]  v155 (-0.171989,1.32,0.040324)  [14] v180 (-0.178056,1.39,0)
[5]  v156 (-0.178056,1.32,0)         [15] v179 (-0.171989,1.39,0.040324)
[6]  v157 (-0.171989,1.32,-0.040324) [16] v178 (-0.154201,1.39,0.077899)
[7]  v158 (-0.154201,1.32,-0.077899) [17] v177 (-0.125904,1.39,0.110166)
[8]  v159 (-0.125904,1.32,-0.110166) [18] v176 (-0.089028,1.39,0.134926)
[9]  v160 (-0.089028,1.32,-0.134926) [19] v175 (-0.046084,1.39,0.15049)
rim centroid = (-0.130638, 1.355, 0.015049)
```

The **shipped** body's four rims, executed (same index pattern as the demo, which
is why the demo is a faithful stand-in):

```
arm L rim indices 151,152,153,154,155,156,157,158,159,160,184,183,182,181,180,179,178,177,176,175
   v151 = (-0.050470, 1.338650, 0.139229)   v152 = (-0.096304, 1.338650, 0.121493)
   v153 = (-0.136195, 1.338650, 0.096305)   v154 = (-0.166804, 1.338650, 0.063479)
arm R rim indices 163,164,165,166,167,144,145,146,147,148,172,171,170,169,168,191,190,189,188,187
   v163 = ( 0.051941, 1.338650,-0.175287)   v164 = ( 0.097597, 1.338650,-0.154877)
leg L rim indices 33,34,35,36,37,38,39,40,64,63,62,61,60,59,58,57
   v33  = (-0.126417, 0.896439, 0.090634)   v34  = (-0.155626, 0.896439, 0.061381)
leg R rim indices 45,46,47,24,25,26,27,28,52,51,50,49,48,71,70,69
   v45  = ( 0.126417, 0.896439,-0.111634)   v46  = ( 0.157338, 0.896439,-0.083171)
```

Read `arm R` again: its loop contains indices `163…167` **then** `144…148`. Ring 6
occupies vertices 144–167, so `144…148` are columns 0–4 and `163…167` are columns
19–23 — the window **wraps through column 0**, exactly the case the `cc()` modulo
in §4.1 exists for. The left rim, at columns 7–16, never wraps; that asymmetry is
why the wrap bug only ever showed on the right side.

### 6.3 The topology ladder, measured

| stage | `V` | `E` | `F` | `χ = V−E+F` | boundary edges | edges > 2 faces |
| --- | --- | --- | --- | --- | --- | --- |
| wall + 2 poles | 218 | 648 | 432 | **2** | 0 | 0 |
| window cut (rim 20) | 218 | 631 | 414 | **1** | 20 | 0 |
| tube ring 0 bridged | 238 | 691 | 454 | 1 | 20 | 0 |
| tube ring 1 | 258 | 751 | 494 | 1 | 20 | 0 |
| tube ring 2 | 278 | 811 | 534 | 1 | 20 | 0 |
| tube ring 3 | 298 | 871 | 574 | 1 | 20 | 0 |
| tube pole (branch closed) | 299 | 891 | 594 | **2** | 0 | 0 |

Reading the ladder is the whole method:

- Cutting `h·w = 1·9` quads removes `18` triangles (`432 → 414`) and `17` edges
  (the 9 cell diagonals plus the 8 interior column edges between `c0…c1`; the top
  and bottom horizontal runs survive because the bands above and below still use
  them), so `χ` drops from 2 to 1: **a hole has `χ = 1`, a sphere has `χ = 2`.**
- Each tube ring adds 20 vertices and 40 faces (a 20-sided collar band = 40
  triangles) and closes nothing, so `χ` stays 1 while `bnd` moves from the parent
  wall to the tube's open end.
- The final pole adds 1 vertex and 20 faces and returns the surface to `χ = 2`,
  `bnd = 0`, `over2 = 0`.
- Rim audit: `rim edge face counts: 2,2,2,...,2 (20 values), sum 40` — every rim
  edge is owned by exactly one wall face and one branch face. That is the precise
  sense in which the branch is *welded* rather than *placed against* the wall.
- Orientation: `facesReached 594` of 594, `locallyFlipped 24`, `conflictingEdges 0`,
  `globalFlip true`, repaired signed volume `+0.053136 m³`; `validate` then passes
  `V1.1`, `V1.2`, `V1.3`, `V2.1`, `V2.2`, `V1.5`, `V2.3`, `V2.4`, `logical welding`
  and fails only `foldovers` and `V2.5` (52 pairs of 3806 tested) — expected for a
  synthetic tube pressed against a cylinder, and the reason the real body needs
  §7's clearance pass.

For comparison, `tests/window_stitch.mjs` runs the same ladder on a small tube
(`closed tube + 2 poles V82 E240 F160 chi2 bnd0` → `after 1x3 window (loop=8)
chi1 bnd8` → `after tube pole V99 E291 F194 chi2 bnd0`), so the identity is not
specific to a 24-column wall.

### 6.4 What the shipped body actually does at this junction

Executed: arm rims are **20** vertices on both sides, leg rims **16**, finger rims
**8**, toe rims **6**; arm rings all 20 columns, thigh rings all 16, hand rings 20,
foot rings 16; **111 ring records** in the whole body. Rim-to-first-tube-ring
nearest-vertex distances (the collar band, metres):

| junction | rim `y` range | tube ring `y` range | mean | max |
| --- | --- | --- | --- | --- |
| arm L | 1.33865 → 1.4594 | 1.452424 → 1.459124 | 0.032560 | 0.071534 |
| arm R | 1.33865 → 1.4594 | 1.452424 → 1.459124 | 0.032200 | 0.071534 |
| leg L | 0.896439 → 1.057977 | 0.892901 → 0.902513 | 0.055760 | 0.143761 |
| leg R | 0.896439 → 1.057977 | 0.892901 → 0.902513 | 0.054110 | 0.135703 |

The groin collar is the worst of the four: up to **144 mm** of uninterpolated
surface between the wall and the thigh tube. That single band is a primary driver
of the squat result in the acceptance sweep (`LBS volume −36.11%`, worst edge
stretch `1054.9%`), and the fix is station-side, not topology-side: add an
intermediate ring inside the collar, or move the leg's station 0/1 onto the rim
plane. The same `2(h+w)` arithmetic then tells you what that ring costs in columns.

**Hip-to-leg junction, as shipped.** One band (`rows 1…2`, i.e. pelvis → crest),
`w = 7`, so the rim is 16 of the 24 columns and **10 columns remain** between the
two openings — the comment states the intent: *"Groin openings: w = 7 -> rim 16
each, leaving 10 of the 24 columns for the perineum and the seat between them."*
Budget your openings this way: the two windows plus the retained wall must sum to
`K`, and the retained span is what carries the crotch geometry that the pole then
closes.

---

## 7. Deformation flow around the armpit and groin

A welded rim is necessary but not sufficient: the rim is also a **deformation
seam**. The rules that fall out of this build:

1. **One edge loop must run all the way around each opening.** The rim itself is
   that loop (20 edges at the shoulder, 16 at the groin). It is the only loop whose
   vertices are shared between parent and child, so it is the only loop that can
   be bent without tearing: any weight field that gives the rim's parent-side and
   child-side neighbours different bones produces a *gap in the surface*, not a
   crease. **But measure the rim before trusting it.** Executed rim edge lengths
   (mm, in loop order):

   ```
   arm L 49.1 47.2 44.9 42.8 41.5 41.5 42.8 44.9 47.1 |139.5| 47.8 38.6 33.1 40.7 40.7
         33.1 38.6 47.8 |59.8 131.6|
   leg L 41.3 40.0 38.7 38.7 40.0 41.3 43.4 |162.1| 41.5 39.7 39.0 38.2 38.2 39.0 39.7 |161.9|
   ```

   The row-following edges are 33–50 mm, but the two edges that *cross* from one
   trunk row to the next (marked) are **132–162 mm** — three to four times the
   others, because the rows they span are 121 mm apart at the shoulder and 161 mm
   apart at the groin. The rim is therefore a long thin loop, and the branch's
   rotation is concentrated on those two edges. **Repair options, in order of
   preference:** (i) add a trunk row between `r0` and `r1` and cut two single-band
   windows, stitching the tube with one intermediate ring — this keeps every
   interior-ring vertex owned; (ii) route the rim as a staircase through the
   intermediate row (a Z-shaped window) so the interior vertices stay on the
   boundary instead of being orphaned; (iii) leave it and let the collar absorb
   the rotation, which is the shipped state. Option (i)/(ii) are **derived, not
   built and swept in this pass (NOT-FOUND for a measured improvement)**.
   Keep the rim geometrically even *within* a row too: the 33–50 mm spread above is
   the superellipse's own uneven sampling.

2. **Loops must then run *around the branch*, perpendicular to its axis** — the
   tube rings — and at least two of them must straddle each joint. Measured
   census (loops whose first vertex lies within 40 mm of the joint line): elbow 1,
   wrist 1, knee 1, ankle 1, neck base 2. One loop at a hinge is what the accepted
   deformation sweep pays for:
   `elbow bend 140: elbow ring area LBS 51.2% / DQS 114.8%`,
   `elbow 140 + forearm twist 90: LBS 47.5% / DQS 105.6%`,
   worst edge stretch `111.6%`. Add a ring 40–60 mm either side of the axis and
   those numbers are the ones to re-measure ([14.6](limbs.md)).
3. **Loops must not terminate at the rim.** A tube ring that ends on the rim
   (which is what a fan or a triangle-strip terminator would do) puts a
   valence-6+ vertex on the deformation seam and the armpit creases from one point.
   All four shipped rims are even-length closed loops joined by quads/wedges only.
4. **Armpit specifics.** The shoulder rim spans two trunk rows (`1.33865` to
   `1.4594` = 121 mm of vertical travel) and sits on the *outer* wall (columns
   7–16 out of 24, wrapping the side). During abduction the latissimus/pec fold
   needs skin on the *inferior* side of the rim; the shipped body has exactly one
   band below it, which is why `arm lift 90 (abduction)` reports
   `worst edge stretch 172.2%` and an elbow-ring area of 174.6% (LBS). The
   anatomical reading is in [14.2](anatomical-forms.md); the geometric remedy is
   (a) a shorter collar band and (b) a trunk row *below* the window that is allowed
   to move with the arm through a partial weight, not a new hole.
5. **Groin specifics.** Hip flexion to 120° ([18.2 joint mechanics](../18-rigging-deformation/joint-mechanics.md))
   drives the thigh into the wall; the shipped remedy is a *positional* clearance
   pass rather than extra topology:

```js
// body.mjs — Push limb and digit vertices out of the trunk's interpolated section
// ellipse. The arm and thigh rims are welded into the wall, so the joint can be
// flush, but a hanging limb whose axis is inboard of the trunk surface otherwise
// interpenetrates it a hand's width below the shoulder.
export function clearLimbsFromTrunk(B, rings, lv, spines) { /* ...14.4/14.8 pattern... */ }
```

(Listing abbreviated here deliberately — it is 55 lines of binary search along a
ring's own radial direction; read it in `src/body.mjs:560-616`. It samples the
trunk's per-ring half-axes, interpolates them in `y`, tests the ellipse
`(x/a)² + ((z−cz)/b)² < 1` with a 3 mm margin, and marches the vertex along the
direction to its own limb spine point.) Executed result on the shipped body:
`moved 156 vertices`, `maxShift 0.09069 m`, **`unresolved 46`**, `margin 0.003 m`,
`reach 0.09 m`; signed volume rises from `0.092238` to `0.096568 m³`, and `V2.5`
still reports intersecting non-adjacent pairs. Treat clearance as a *diagnostic*,
not a repair: 46 vertices that cannot escape within the reach budget are telling
you a limb spine is inside the trunk, and the fix belongs to the station table
([14.6](limbs.md)).

**Alternatives, and why they were rejected here.**

| route | how it joins | verdict |
| --- | --- | --- |
| Merged overlapping capsules/boxes (legacy Guide 06) | no shared vertices | **rejected for hero bodies**: open ends, `χ` undefined, visible interior shells; keep for weight debugging |
| Implicit field + marching cubes [L10] | automatic blending | good silhouettes, no controlled loops, no stable vertex IDs for morphs; cost and banding at joints — [14.3](parametric-shape.md) |
| Skeleton-driven offset surface, Skin-style [L8][L9] | constrained Delaunay per cross-section | closest research analogue to this route; no public code found (**NOT-FOUND**), and its triangles "appear around intersections", i.e. the rim parity control of §4.2 is lost |
| Cut-and-stitch on one mesh (this route) | shared rim loop | full control of counts, winding and deformation flow; costs the `2(h+w)` bookkeeping |

---

## 8. Validation

Commands actually run in the verification workspace (`node v24.15.0`):

```bash
node tests/seams.mjs
node tests/window_stitch.mjs
node tests/acceptance.mjs
```

Checks owned by this topic, with the measured values for `seed 1418`,
`sex 'M'`, `H = 1.75`, `columns 24`:

| check | measured | verdict |
| --- | --- | --- |
| rim length equals `2(h+w)` | arm 20 = 2·(1+9), leg 16 = 2·(1+7), finger 8, toe 6 | PASS |
| rim edges owned by exactly 2 faces | 20 of 20 (demo), sum 40 | PASS |
| `V2.1` edges > 2 faces (fixed / pre-fix wrap) | 0 / **18** | PASS after fix |
| `V2.3` orphan vertices (single-band / multi-band) | **0** / 50, 36, 32, 18 | PASS after fix |
| `V2.4` `χ`, genus | `V1570 E4704 F3136 → χ = 2`, genus 0 | PASS |
| `V1.5` signed volume | `+0.09224 m³` = 92.24 L (with clearance `0.096568 m³`) | PASS |
| surface area | `2.8038 m²` | reference |
| station monotonicity in `y` | trunk rows 4→5 inverted by `0.012788 m`; skull rows 2→3 inverted, `y_max(head) = 1.7989 > H` | **FAIL — open** |
| foldovers | **89** faces | **FAIL — open** |
| `V2.5` self-intersection | **1907** pairs of 54927 tested (`clearance:'none'`) | **FAIL — open** |
| clearance pass | moved 156, max shift 0.09069 m, **46 unresolved** | **FAIL — open** |
| deformation reference | squat `−36.11%` LBS volume, edge stretch 1054.9% | diagnostic |

The open items are ordered by cause, not by size: (1) make the station tables
monotonic along the spine, (2) shorten the groin/shoulder collar bands, (3) then
re-read `foldovers` and `V2.5`. Fixing (1) and (2) is expected to reduce both, but
that is a **prediction, not a measurement** — re-run and report.

---

## Sources cited in this file

| ID | Full citation | Supports |
| --- | --- | --- |
| [L5] | Gordon CC et al., 2014, *ANSUR II* (NSRDEC-TR-15/007, DTIC ADA611869), N=6068 | every girth/breadth/height in `trunkRows`; the executed `a`/`b` table |
| [L6] | Nathan V et al., 2021, J Med Phys, DOI 10.4103/jmp.JMP_19_21 — thorax CT AP:transverse 0.46 apex → 0.69 base (n=500) | the cranio-caudal **trend** of `apToMl`; flagged as non-interchangeable with external girths |
| [L7] | Abrisham A et al., 2020, Maedica 15(1):87-91, n=403 radiographs: thoracic kyphosis 43.55 ± 6.44°, lumbar lordosis 32.42 ± 6.29° | the two angles consumed by `spineBows()` |
| [L8] | Markosian L et al., 1999, *Skin: A Constructive Approach to Modeling Free-form Shapes*, SIGGRAPH '99 | skeleton-driven offset surfaces, constrained Delaunay connectivity, Loop smoothing, self-intersection by creasing; **no public code found** |
| [L9] | Blender Foundation, *Skin Modifier* manual (dev): output "is mostly quads, although some triangles will appear around intersections"; branch point = vertex with ≥3 edges | the quads-plus-triangles-at-branch comparison in §4.4 |
| [L10] | Lorensen WE, Cline HE, 1987, *Marching Cubes*, Computer Graphics 21(4), DOI 10.1145/37402.37422 | the implicit alternative in §7's table |
| [L18] | three.js r187 official addon `examples/jsm/geometries/LoftGeometry.js`, read from `node_modules/three`: `new LoftGeometry(sections, { closed = true, capStart = false, capEnd = false })`; equal point counts required, seam vertices duplicated, CCW winding documented, no correspondence alignment, no spline resampling | why an equal-count native loft cannot make a branch junction |

**Unresolved / NOT-FOUND.** (a) The 35-orphan figure was not reproduced; measured
values are in §4.3. (b) No measurement source was located in this pass for the
collar-band length itself (the 32–144 mm bands in §6.4 are *model* outputs, not
anatomical data), so "how long should a deltoid collar be" remains an artistic
parameter — the A3 sweep is the only feedback available. (c) No public source was
found for the trunk row fractions (`0.84`, `0.96`, `1.05`, `0.97`, `0.94`, `0.90`,
`0.11·H`, `0.075·H`, `0.13·H`, `0.055·H`, `0.014·H`); all are DEFAULT and are the
first things a fit pass should regress against real cross-sectional data.
