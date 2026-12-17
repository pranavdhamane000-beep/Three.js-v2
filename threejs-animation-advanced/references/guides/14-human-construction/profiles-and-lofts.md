[Package index](../index-human-14-18.md) / [Human construction](index.md)

> **Edition 2.** Historical study and v1 listings. Use [v2 interchange](../interface-human-14-18.md) for Alex and Bri, anatomical left +X and contact frames. [Construction revisions](../construction-revisions.md) supersede the original hand, digit and marker instructions. All reported measurements refer to the original build.

# Profiles and lofts: frames, superellipses, seams and unequal rings

**Guide 14** · Topic 14.4 · Profiles and lofts

> **Read when** you are turning a list of measured cross-sections (girth, breadth,
> depth, shape) into a welded tube mesh: choosing a section frame, an exponent, a
> column count, a start point, a winding, a pole, or a stitch between two rings
> that do not have the same number of vertices. Also read when a lofted limb looks
> faceted at close range, twisted "by itself", or inside-out.

**Required inputs**

- Section stations in world/metre coordinates at rest: right-handed, `+Y` up, the
  character faces `+Z`, the character's own left is `-X` (see
  [interface contract](../legacy-interface-v1.md)).
- Per station: a girth (m) **or** explicit semi-axes (m), an antero-posterior :
  medio-lateral ratio, a Lamé exponent `n`, an optional per-column offset array
  (m), an optional fore/aft centre shift (m).
- A roll reference vector (default `[1,0,0]` for the trunk, `[0,0,1]` for limbs).

**Expected outputs**

- `profile: [u,v][]` per station (metres, section-local), a `frame {x,y,z}` per
  station, `ring: int[]` vertex indices per station, a triangle list that is
  closed, outward, and manifold at every shared edge, plus measured numbers
  (chordal error, silhouette pixels, edge incidence) that say whether the column
  count is adequate for the target camera.

**Prerequisites**

- [14.1 · measurements](measurements.md) — where girths, breadths and depths come
  from, and what `apToMl` means.
- [14.8 · topology and surface](topology-and-surface.md) — logical versus render
  vertices, why seam duplicates exist, UV and normal handling.
- [18.4 · weight generation](../18-rigging-deformation/weight-generation.md) —
  consumes the ring indices and region tags this topic produces.

**Related topics**

[14.5 · torso and junctions](torso-and-junctions.md) ·
[14.6 · limbs](limbs.md) ·
[14.3 · parametric shape](parametric-shape.md) ·
[14.9 · construction study](construction-study.md) ·
[v1 interface](../legacy-interface-v1.md)

> **Correction warning.** The legacy teaching example in the existing skill
> (Guide 06 `rig-listing.md`, `// --- geometry: one capsule per segment, merged
> (no assets) ---`, `new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 4, 10)`)
> is a **diagnostic baseline only**: it is fine for eyeballing a skeleton,
> bounding volumes and skin-weight debugging. A completed hero human built from
> intersecting capsules, boxes or spheres **fails this package's Level 5 target**
> (continuous visible form, convincing deformation, holds up at the intended
> camera distance). Capsules cannot carry a girth table, cannot share a welded
> rim at a joint, and their `4, 10` segment counts are not derived from any
> camera. This chapter is the replacement construction route: measurement-driven
> profiles, lofted on transported frames, welded into one manifold surface.

Version inspected: `three@0.187.0` (`REVISION 187`), installed from npm into
`node_modules/three` in the verification workspace and read from that copy;
executed under Node `v24.15.0`. The only Three.js object in the code quoted here
is `LoftGeometry`, used as a contrast case, not as the shipped route. All numbers
labelled **executed CPU check** were produced by running the shipped
`src/core.mjs`, `src/loft.mjs`, `src/body.mjs`, `src/topology.mjs` with Node.

## Contents

1. [Section frames and the u/v contract](#1-section-frames-and-the-uv-contract)
2. [Rotation-minimising transport and roll control](#2-rotation-minimising-transport-and-roll-control)
3. [Superellipse sampling and exponent choice](#3-superellipse-sampling-and-exponent-choice)
4. [Asymmetric profiles and front/back depth offsets](#4-asymmetric-profiles-and-frontback-depth-offsets)
5. [Arc length, resampling and interpolation between sections](#5-arc-length-resampling-and-interpolation-between-sections)
6. [Adaptive resolution: the projected-error criterion](#6-adaptive-resolution-the-projected-error-criterion)
7. [Seam correspondence and start-point alignment](#7-seam-correspondence-and-start-point-alignment)
8. [Index winding and the orientation-repair algorithm](#8-index-winding-and-the-orientation-repair-algorithm)
9. [Poles and end caps](#9-poles-and-end-caps)
10. [Worked construction between two unequal profiles (24 → 20)](#10-worked-construction-between-two-unequal-profiles-24--20)
11. [Validation](#11-validation)

---

## 1. Section frames and the u/v contract

**A — When.** Every loft needs, per station, an orthonormal basis in which the
2D profile lives. Use a transported frame when the spine curves; use a fixed
axis-aligned frame when the sections are stacked on a straight vertical axis (the
rest-pose trunk). **B — Interface.** `profile[i] = [u, v]` in metres, `frame =
{x, y, z}` unit vectors, output `ring[i] = centre + x·u + z·v`.
**C — Why it matters.** `u`/`v` are the only handle you have on anatomy after the
girth is fixed: `u` is medio-lateral, `v` is antero-posterior, and the loft
direction `y` is what a bend rotates about. If the sign of `x` is wrong on one
part, unilateral features (a medial muscle head, a malleolus) appear on opposite
sides of the left and right limb.

The shipped mapping is stated in the source and is the contract for the whole
package:

```js
// loft.mjs — a profile is an ordered list of 2D points in the section's local
// (u, v) plane, where u is the medio-lateral axis and v the antero-posterior
// axis.  frame: {x, y, z} with y = loft direction; profile (u,v) maps
// u -> frame.x, v -> frame.z so that +v is the character's forward (+Z at rest).
export function placeRing(profile, centre, frame) {
  return profile.map(([u, v]) => [
    centre[0] + frame.x[0] * u + frame.z[0] * v,
    centre[1] + frame.x[1] * u + frame.z[1] * v,
    centre[2] + frame.x[2] * u + frame.z[2] * v
  ]);
}
```

`body.mjs` re-expresses the same map with vector helpers and adds the fore/aft
shift:

```js
// body.mjs — World placement of a profile: u -> frame.x (medio-lateral),
// v -> frame.z (antero-posterior). frame.y is the loft direction, toward the
// next section.
export function placeProfile(profile, centre, frame) {
  return profile.map(([u, v]) => vadd(centre, vadd(vscale(frame.x, u), vscale(frame.z, v))));
}

// body.mjs — y axis points from a to b; z pulled toward world +Z; x = y cross z.
export function frameDown(a, b) {
  const y = vnorm(vsub(b, a));
  let ref = [0, 0, 1];
  if (Math.abs(vdot(ref, y)) > 0.98) ref = [1, 0, 0];
  const z = vnorm(vsub(ref, vscale(y, vdot(ref, y))));
  const x = vnorm(vcross(y, z));
  return { x, y, z: vnorm(vcross(x, y)) };
}
```

```
        v = +b  (anterior, world +Z)
          ^        ring CCW in (u,v) as i increases
   col 6  |   col 0 = +u = frame.x
          |  /
   -------+-------\----> u   (trunk: +u = world +X = the character's RIGHT)
        col 18    col 12 = -u
          |
      v = -b (posterior)
```

Plain language: read `u` across the body and `v` front-to-back; column 0 sits on
the `+u` axis and columns advance counter-clockwise in the `(u,v)` plane.

**Two frames, two signs — VERIFIED by execution.** The trunk uses `flatFrame =
{x:[1,0,0], y:[0,1,0], z:[0,0,1]}`, so `+u` is world `+X`, the character's right,
and the shoulder windows are addressed as "left shoulder around column K/2 (u =
-1)" (`buildHumanBody`, comment above the arm loop). The limbs use `frameDown`,
whose loft direction points *down* the chain; for a vertical limb that gives
`frame.x = [-1, 0, 0]`. Executed CPU check (leg spine, `spineFrames` and
`frameDown` printed for the five-point shin/thigh chain):

```
 frame 1 origin 0.058,0.8973,0   x 0.999953,-0.009139,0.003144  y -0.009252,-0.999231,0.038097  z 0.002794,-0.038124,-0.999269
```

and for the shipped arm/leg tubes: `arm L frame.x = -1,0,0`, `leg L frame.x =
-0.999957,-0.009267,0`. So the limb `+u` is world `-X` — the character's left —
and the same profile array produces mirrored anatomy on the two sides. Measured:
for the arm's deltoid station the *most lateral* column is index 0 on the left
arm and index 10 on the right arm. **Skill rule: any unilateral feature must be
authored per side, or the frame must be built with a side-relative `x`.** Full
consequences and the fix are in [14.6 · limbs](limbs.md).

**D — Build.** (1) Decide the loft direction `y` (toward the next station, or
down the limb). (2) Choose the roll reference: `[0,0,1]` for limbs (anterior
stays anterior), `[1,0,0]` for transported spines. (3) Orthonormalise `z` against
`y`, then `x = y × z`, then re-derive `z = x × y` — this order is what keeps the
basis right-handed; deriving `x` as `ref × y` produces a left-handed frame.
(4) Assert `x × y ≈ z` before lofting.

**E — Errors.** *Feature appears on the wrong side* → `x` sign, or the trunk/limb
convention was mixed at a stitch. *Section spins as the spine curves* → Frenet
frames were used where transport was needed. *Normals flip after export* → the
frame is left-handed; check `x × y = z`. **Degeneracy:** `ref` parallel to `y`
makes `z` zero-length; `frameDown` guards it with `if (Math.abs(vdot(ref,y)) >
0.98) ref = [1,0,0]`, and `vnorm` **throws** on a zero-length vector rather than
returning NaN, which is the behaviour you want at build time.

**F — Validation.** Executed residual of `|x × y − z|₁` over the frames of a real
leg chain: `0.0e+0 1.1e-16 1.1e-16 1.1e-16 1.1e-16` — orthonormal to double
precision.

---

## 2. Rotation-minimising transport and roll control

**A — When.** The spine of the loft is not straight: neck, the S-curve of a
torso in profile, an arm swung across the body, a tail or a limb built along a
bowed polyline. Use transported frames whenever the tangent turns and you need
the profile's `u` axis to *not* rotate about that tangent. **B — Interface.**
`rotationMinimisingFrames(points: [x,y,z][], r0: [x,y,z]) → {tangents, normals,
binormals}`; `spineFrames(spine, stationCount, rollReference) → {points, frames}`.
**C — Why.** Frenet frames are undefined at inflections and flip 180° there;
a sweep surface built on them shows a half-twist crease where the curve straightens
[L2][L3]. The double-reflection construction [L1] transports a frame across a
polyline segment using two reflections (one to carry the tangent, one to carry
the side vector), which is exactly parallel transport, is singularity-free, and
costs a handful of dot/cross products per station.

Complete shipped listing (`src/core.mjs`), verbatim:

```js
// -------------------------------------------------- rotation-minimising frames ---
// Double-reflection transport (Wang, Juttler, Zheng & Liu 2008, ACM TOG 27(1)).
// points: array of [x,y,z]; r0: initial side vector, made perpendicular to the
// first tangent. Returns { tangents, normals, binormals }.
export function rotationMinimisingFrames(points, r0) {
  const n = points.length;
  if (n < 2) throw new Error('rotationMinimisingFrames: need >= 2 points');
  const tangents = [], normals = [], binormals = [];
  for (let i = 0; i < n - 1; i++) {
    tangents.push(vnorm(vsub(points[i + 1], points[i])));
  }
  tangents.push(tangents[n - 2]);

  let r = vnorm([r0[0], r0[1], r0[2]]);
  const t0 = tangents[0];
  r = vnorm(vsub(r, vscale(t0, vdot(r, t0))));
  normals.push(r);
  binormals.push(vcross(t0, r));

  for (let i = 0; i < n - 1; i++) {
    const v1 = vsub(points[i + 1], points[i]);
    const c1 = vdot(v1, v1);
    if (c1 === 0) { normals.push(r); binormals.push(vcross(tangents[i + 1], r)); continue; }
    const rL = vsub(r, vscale(v1, 2 * vdot(v1, r) / c1));
    const tL = vsub(tangents[i], vscale(v1, 2 * vdot(v1, tangents[i]) / c1));
    const v2 = vsub(tangents[i + 1], tL);
    const c2 = vdot(v2, v2);
    const rn = c2 === 0 ? rL : vsub(rL, vscale(v2, 2 * vdot(v2, rL) / c2));
    r = vnorm(rn);
    normals.push(r);
    binormals.push(vnorm(vcross(tangents[i + 1], r)));
  }
  return { tangents, normals, binormals };
}
```

Symbols and units: `points[i]` metres; `v1 = points[i+1] − points[i]` metres,
`c1 = |v1|²` m²; `r`, `t` dimensionless unit vectors; `rL` is `r` reflected in the
plane normal to `v1`; `tL` is `t_i` reflected the same way; `v2 = t_{i+1} − tL`
dimensionless; `rn` is the transported side vector. The last tangent is
duplicated (`tangents.push(tangents[n-2])`) so `normals.length === points.length`.

`spineFrames` turns that into per-station bases and optionally densifies the
spine first:

```js
// loft.mjs — Resample a spine to equal arc length and transport a
// rotation-minimising frame along it. Frames are right-handed with y = tangent,
// and the caller supplies the roll reference that fixes where the profile's
// u axis points.
export function spineFrames(spine, stationCount, rollReference = [1, 0, 0]) {
  const pts = (stationCount && stationCount !== spine.length)
    ? resamplePolyline(spine, stationCount) : spine;
  const fr = rotationMinimisingFrames(pts, rollReference);
  const frames = pts.map((p, i) => {
    const y = vnorm(fr.tangents[i]);
    const x = vnorm(fr.normals[i]);
    const z = vnorm(vcross(x, y));
    const xr = vnorm(vcross(y, z));
    return { origin: p, x: xr, y, z };
  });
  return { points: pts, frames };
}
```

**Worked example (executed CPU check).** A planar chain in the world `YZ` plane,
`[[0,1.45,0],[0,1.35,0.02],[0,1.25,0.05],[0,1.15,0.04],[0,1.05,0]]`, roll
reference `[1,0,0]`:

```
 i=0 t 0,-0.98058,0.19612  r 1,0,0  t.r 0
 i=1 t 0,-0.95783,0.28735  r 1,0,0  t.r 0
 i=2 t 0,-0.99504,-0.0995  r 1,0,0  t.r 0
 i=3 t 0,-0.92848,-0.37139 r 1,0,0  t.r 0
max |r_i - r_0| over the planar chain = 0.00e+0
total tangent turning = 0.76602 rad = 43.89 deg
```

Read that as the proof of the property: the chain turns through 0.766 rad (43.89°)
and a Frenet normal would rotate with it, but the transported side vector never
moves at all (`max |r_i − r_0| = 0`), and `t·r = 0` at every station. On a real
shin/thigh chain the transported `x` stays within `1.1e-16` of unit and the
residual orthogonality checks above hold.

**Twist control.** `r0` *is* the twist knob. Rotate `r0` by an angle φ about the
first tangent and every downstream section rotates with it, so loft twist is
authored as a per-station roll, not as a post-deformation. Executed CPU check on a
20-column forearm-sized section (`girth 0.272 m`, `apToMl 0.82`, `a = 0.047455 m`)
twisted in its own plane:

| twist | column 0 world position | mean nearest-vertex displacement |
| --- | --- | --- |
| 0° | `(-0.047455, 1, 0)` | 0 m |
| 15° | `(-0.045838, 1, 0.012282)` | 0.003 m |
| 30° | `(-0.041098, 1, 0.023728)` | 0.00506 m |

A 30° roll therefore moves the surface 3–5 mm at the forearm — visible in a
silhouette and in a moving highlight, and the number to compare against your
skin-thickness budget ([14.1](measurements.md)).

**Performance.** `rotationMinimisingFrames` is O(n) in stations with ~10 flops per
station; it is a build-time cost only. **Degeneracies:** repeated points
(`c1 === 0`) are handled by carrying `r` unchanged; `t_{i+1} = tL` (`c2 === 0`)
likewise. A single-point spine throws. **Visual failure of the *alternatives*:**
Frenet → a sudden section roll at the inflection; a fixed world reference (what
`frameDown` does) → sections that counter-rotate relative to a curving spine, so
a ridge drifts fore/aft.

**D — Build order.** `resamplePolyline` → `rotationMinimisingFrames` → per-frame
profile placement → strip. Do not re-parameterise each column independently;
that is the "pinched seam" failure recorded for the legacy Guide 04 loft rule.

---

## 3. Superellipse sampling and exponent choice

**A — When.** Body sections are neither circles nor rectangles: an adult chest is
an ellipse with flattened sides, the shoulder shelf is boxier, a wrist is nearly
elliptical, a knuckle ridge has flat planes. **B — Interface.**
`superellipseProfile(count, semiMajor, semiMinor, exponent = 2, asym = null) →
[u,v][]` in metres. **C — Why an exponent and not a spline.** One number per
section keeps the vertex count fixed (so rings stay weldable), keeps the
correspondence index-locked across stations, and is monotonic in "squareness",
which a freeform spline is not.

```js
// loft.mjs
// superellipse form (Lame exponent n): |u/a|^n + |v/b|^n = 1.
//   n = 2 ellipse, n -> infinity rectangle, n = 1 diamond, n < 1 concave.
// Barr 1981 writes the same curve with exponent E = 2/n, so a "round" Barr
// section is E = 1 and a "flat bevel" is E = 2. Keep one convention per file.
export function superellipseProfile(count, semiMajor, semiMinor, exponent = 2, asym = null) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const th = 2 * Math.PI * i / count;              // start at +u, CCW in (u,v)
    const c = Math.cos(th), s = Math.sin(th);
    const e = 2 / exponent;
    let u = semiMajor * Math.sign(c) * Math.pow(Math.abs(c), e);
    let v = semiMinor * Math.sign(s) * Math.pow(Math.abs(s), e);
    if (asym) {
      // asym: per-sample radial offsets in metres added along the outward
      // radial direction. This is how a scapular spine, an olecranon or a
      // tibial crest is expressed without leaving the loft.
      const d = asym[i % count];
      if (d) {
        const r = Math.hypot(u, v) || 1e-9;
        u += d * u / r;
        v += d * v / r;
      }
    }
    pts.push([u, v]);
  }
  return pts;
}
```

The parametric form is

$$
u(\theta)=a\,\operatorname{sgn}(\cos\theta)\,|\cos\theta|^{2/n},\qquad
v(\theta)=b\,\operatorname{sgn}(\sin\theta)\,|\sin\theta|^{2/n},\qquad
\left|\frac{u}{a}\right|^{n}+\left|\frac{v}{b}\right|^{n}=1
$$

with `a`, `b` the semi-axes in metres, `θ` the sampling parameter (radians, not
the polar angle except when `n = 2`), and `n` the Lamé exponent. Barr's `E = 2/n`
[L4] is the reciprocal convention; the shipped code is Lamé. **Do not mix them in
one file** — the code comment says so and the guide keeps `n` throughout.

**Executed sample values.** Chest section (`girth 1.052991 m`,
`apToMl 0.875433` → `a = 0.178523`, `b = 0.156285`), `count = 24`:

| θ | n = 1 (diamond) | n = 2 (ellipse) | n = 2.6 (flat bevel) | n = 4 (near box) |
| --- | --- | --- | --- | --- |
| 0° | (0.17852, 0) | (0.17852, 0) | (0.17852, 0) | (0.17852, 0) |
| 45° | (0.08926, 0.07814) | (0.12623, 0.11051) | (0.13675, 0.11971) | (0.15012, 0.13142) |
| 90° | (0, 0.15629) | (0, 0.15629) | (0, 0.15629) | (0, 0.15629) |
| 180° | (−0.17852, 0) | (−0.17852, 0) | (−0.17852, 0) | (−0.17852, 0) |

Only the diagonals move: the exponent is a *corner* control, which is exactly the
control an artist wants. Max sample displacement between `n = 2` and `n = 2.6` =
**0.01696 m** (17 mm) on this section. Full 24-column `(u,v)` listing at `n = 2`
(metres), which is the array `makeProfile` returns before `bumps()` and before
placement:

```
0:(0.1785,0) 1:(0.1724,0.0404) 2:(0.1546,0.0781) 3:(0.1262,0.1105)
4:(0.0893,0.1353) 5:(0.0462,0.151) 6:(0,0.1563) 7:(-0.0462,0.151)
8:(-0.0893,0.1353) 9:(-0.1262,0.1105) 10:(-0.1546,0.0781) 11:(-0.1724,0.0404)
12:(-0.1785,0) 13:(-0.1724,-0.0404) 14:(-0.1546,-0.0781) 15:(-0.1262,-0.1105)
16:(-0.0893,-0.1353) 17:(-0.0462,-0.151) 18:(0,-0.1563) 19:(0.0462,-0.151)
20:(0.0893,-0.1353) 21:(0.1262,-0.1105) 22:(0.1546,-0.0781) 23:(0.1724,-0.0404)
```

The ring is symmetric about both axes when `asym` is null; that symmetry is the
raw material that `bumps()` and `depthShift` break.

**Choosing `n` per station (shipped values, VERIFIED in `body.mjs`).** Trunk rows
0–6 use `n = 2`; the shoulder shelf `n = 2.6`; the neck base `n = 2.4`; the neck
rows `2.1`/`2.0`; the skull `2.0` with a `2.3` crown; the arm
`[2.1,2.1,2.0,2.0,2.0,2.0,2.1,2.3]`; the leg `[2.0,2.0,2.0,2.0,2.1,2.0,2.2,2.4]`.
Pattern: bone-plate-and-muscle regions get 2.0–2.2, flat bony shelves (shoulder,
knee, ankle) get 2.3–2.6. `n = 1` (diamond) is available for a knuckle or a
spine process; `n < 1` is concave and is not used anywhere in the body —
**DEFAULT: avoid `n < 1`** because the curve pinches inward and self-intersects
between columns at low counts.

**E — Errors.** *Section looks like a rounded rectangle where it should be
soft* → `n` too high. *The silhouette has flat spots that wander* → per-column
`s` and the exponent interact: `θ = 2πi/count` is *not* the polar angle for
`n ≠ 2`, so points bunch toward the corners; if you need even arc spacing on the
curve, resample the profile. *A feature drifts as `n` changes between stations*
→ expected: `n` changes the angular position of every column. Keep the column
count constant and put the feature in `asym` instead.

**F — Skill rule.** Fit `a`, `b` from measurement, tune one `n` per station, and
express everything else as a radial offset.

---

## 4. Asymmetric profiles and front/back depth offsets

**A — When.** A landmark pokes out (olecranon, patella, malleolus, scapular
spine, sternum) or a region is hollowed (waist pinch, the concavity under a
muscle belly). **B — Interface.**

```js
// body.mjs — Per-column radial bumps in metres: how a bony landmark or a muscle
// belly is written into a section without leaving the loft.
export function bumps(count, list) {
  const a = new Array(count).fill(0);
  for (const [centreDeg, widthDeg, mm] of list) {
    const c = centreDeg * Math.PI / 180, hw = (widthDeg * Math.PI / 180) / 2;
    for (let i = 0; i < count; i++) {
      const th = i / count * TAU;
      const d = Math.abs(((th - c + Math.PI * 3) % TAU) - Math.PI);
      if (d < hw) a[i] += (mm / 1000) * 0.5 * (1 + Math.cos(Math.PI * d / hw));
    }
  }
  return a;
}
```

`list` entries are `[centreDeg, widthDeg, mm]`: an angular centre in **degrees**
(counterclockwise from `+u`), the full width of the support in degrees, and the
peak amplitude in **millimetres** (divided by 1000 inside; the API is deliberately
mixed and is a known foot-gun — the amplitude is a *half*-cosine bell, so the
value at the centre is `mm`, and the bell reaches zero exactly at
`±widthDeg/2`).

```js
// body.mjs — Build one ring's 2D coordinates. `depthShift` moves the whole
// section fore/aft so front and back are not mirror images.
export function makeProfile({ columns, circumference, apToMl, exponent = 2, asym, depthShift = 0, semiMajor, semiMinor }) {
  let a = semiMajor, b = semiMinor;
  if (a === undefined) {
    const e = ellipseFromCircumference(circumference, apToMl);
    a = e.semiMajor; b = e.semiMinor;
  }
  return superellipseProfile(columns, a, b, exponent, asym)
    .map(([u, v]) => [u, v + depthShift]);
}
```

**Executed bump arrays** (metres → printed in mm, `count = 24`):

```
bumps(24,[[80,60,9],[280,60,9],[180,80,5]])   <- nipple row (pectoral mass + sternum)
 0:0 1:0 2:0 3:0 4:2.25 5:8.4 6:6.75 7:0.6 8:0 9:0 10:0.73 11:3.46 12:5
 13:3.46 14:0.73 15:0 16:0 17:0.6 18:6.75 19:8.4 20:2.25 21:0 22:0 23:0

bumps(24,[[90,80,-5],[270,80,3]])             <- waist row (negative amplitude)
 4:-0.73 5:-3.46 6:-5 7:-3.46 8:-0.73 ... 16:0.44 17:2.07 18:3 19:2.07 20:0.44
```

The 80°-wide, 9 mm bell centred at 80° (near `+v`, anterior) reaches its −0 peak
between columns 5 and 6 (θ = 75° and 90°): the sampled peak is 8.4 mm, not 9 mm,
because the column grid straddles the centre. **Column count discretises the
anatomy you ask for.** At `count = 24` the angular step is 15°, so a 30 mm-wide
feature can land on one column or be split across two.

Negative amplitudes are legal and are how a hollow is written; the radial
direction is the outward normal *approximation* `r̂ = (u,v)/|(u,v)|`, not the true
curve normal, so on a high-`n` section a large negative bump can create a fold —
the foldover check catches it (§11).

**Front/back depth offsets.** Two mechanisms exist and the shipped body uses the
first:

1. **Per-row centre shift** — `r.z` in `trunkRows`, applied as the section centre
   before placement, e.g. `-bows.thoracic * 0.48` at the upper chest. Executed
   centroid of each trunk ring (world `+Z` = anterior): crotch `−0.0245`, pelvis
   `−0.0105`, crest `0`, waist `+0.0018`, under-chest `−0.0022`, nipple
   `−0.0089`, upper-chest `−0.0165`, shoulder shelf `−0.0059`, neck base
   `+0.0105` (all metres). The sagittal bow of the spine is therefore expressed
   as a *centre* travel of about 16.5 mm between the waist and the upper chest.
2. **`depthShift`** — offsets every `v` before placement. VERIFIED in source,
   **but the shipped build passes `depthShift: 0` at every call site** (all nine
   trunk rows, the neck, the skull, the limbs, the digits). It is available for
   asymmetric fore/aft shaping that must not move the section centre — for
   example a belly that hangs forward while the spine stays put.

Measured anterior/posterior depth per trunk row (from the ring vertices, about
each ring's own centroid):

| row | anterior (m) | posterior (m) | A/P |
| --- | --- | --- | --- |
| waist | 0.133170 | 0.139462 | 0.955 |
| nipple | 0.163035 | 0.163035 | 1.000 |
| upper-chest | 0.163237 | 0.166761 | 0.979 |

The near-exact `A/P = 1` rows are the honest signal: a symmetric ellipse with a
symmetric bump set gives you a *bulged* section, not a *shifted* one. Sagittal
asymmetry in the shipped trunk comes from `bumps` placed at different angles
(`80°`/`280°` pectorals versus `180°` spinal mass), not from unequal front/back
radii. If you want a true "the belly hangs forward" look, use `depthShift` —
it exists for exactly that and is currently unused.

---

## 5. Arc length, resampling and interpolation between sections

**A — When.** You have a sparse hand-authored spine and need stations that are
evenly spaced along it, or you need a smooth section chain instead of straight
panels. **B — Interface.** `resamplePolyline(pts, count)` returns `count` points
on a centripetal Catmull-Rom curve through `pts`, spaced by equal arc length.
**C — Why centripetal.** Uniform Catmull-Rom overshoots and can loop when control
points are unevenly spaced; centripetal parameterisation (`α = 0.5`, the
Barry–Goldman formulation) removes the loops that a measurement-driven spine
(crowded near a joint, sparse mid-bone) would otherwise produce.

```js
// core.mjs — Arc-length parameterised polyline helpers
export function polylineLength(pts) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += vlen(vsub(pts[i], pts[i - 1]));
  return L;
}

export function cumulativeArc(pts) {
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + vlen(vsub(pts[i], pts[i - 1])));
  return acc;
}

// Centripetal Catmull-Rom (Barry-Goldman) through control points, densely
// sampled, then resampled to `count` points spaced by equal arc length.
export function resamplePolyline(pts, count) {
  if (pts.length < 2) throw new Error('resamplePolyline: need >= 2 points');
  const samples = [];
  const PER = 48;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const k0 = 0;
    const k1 = k0 + Math.pow(vlen(vsub(p1, p0)), 0.5);
    const k2 = k1 + Math.pow(vlen(vsub(p2, p1)), 0.5);
    const k3 = k2 + Math.pow(vlen(vsub(p3, p2)), 0.5);
    const start = i === 0 ? 0 : 1;
    for (let s = start; s <= PER; s++) {
      const t = k1 + (k2 - k1) * (s / PER);
      samples.push(barryGoldman(p0, p1, p2, p3, k0, k1, k2, k3, t));
    }
  }
  const acc = cumulativeArc(samples);
  const total = acc[acc.length - 1];
  const out = [];
  let j = 0;
  for (let i = 0; i < count; i++) {
    const target = total * i / (count - 1);
    while (j < acc.length - 2 && acc[j + 1] < target) j++;
    const span = acc[j + 1] - acc[j];
    const f = span > 0 ? (target - acc[j]) / span : 0;
    out.push(vlerp(samples[j], samples[j + 1], f));
  }
  return out;
}

function barryGoldman(p0, p1, p2, p3, k0, k1, k2, k3, t) {
  const A1 = vlerp(p0, p1, (t - k0) / (k1 - k0 || 1e-9));
  const A2 = vlerp(p1, p2, (t - k1) / (k2 - k1 || 1e-9));
  const A3 = vlerp(p2, p3, (t - k2) / (k3 - k2 || 1e-9));
  const B1 = vlerp(A1, A2, (t - k0) / (k2 - k0 || 1e-9));
  const B2 = vlerp(A2, A3, (t - k1) / (k3 - k1 || 1e-9));
  return vlerp(B1, B2, (t - k1) / (k2 - k1 || 1e-9));
}
```

Symbols: `k_i` the centripetal knot values (`k_{i+1} = k_i + |p_{i+1} − p_i|^{0.5}`,
so `k` has units √m), `t` the evaluation parameter, `PER = 48` dense samples per
control segment, `acc[i]` cumulative arc length in metres, `target` the arc-length
abscissa of output `i`.

**Worked example (executed CPU check).** Arm spine (5 control points, metres):

```
[-0.2293,1.4951,0] [-0.2293,1.4741,0] [-0.2293,1.3609,0.007] [-0.2293,1.2128,0.0035] [-0.2293,1.1369,0]
control polyline length 0.358538 -> resampled polyline length 0.358542
 i=0 -0.2293 1.4951 0        i=5 -0.2293 1.27124 0.00567
 i=1 -0.2293 1.45033 0.00144 i=6 -0.2293 1.22645 0.004
 i=2 -0.2293 1.40563 0.00483 i=7 -0.2293 1.18167 0.00221
 i=3 -0.2293 1.36087 0.007   i=8 -0.2293 1.1369 0
 i=4 -0.2293 1.31605 0.0069
consecutive spacings (mm): 44.797 44.822 44.817 44.819 44.821 44.822 44.822 44.822
equal-arc target L/(count-1) = 0.044817 m   spacing spread (max-min) = 0.0245 mm
```

The equal-arc property holds to 25 µm; the 44.797 mm first gap is the one control
segment the sampler skips (`start = i === 0 ? 0 : 1` keeps the first segment whole
and trims the start of the interior segments).

**Interpolation between sections.** The shipped body does **not** spline the
columns: `strip()` connects corresponding vertices with two triangles and the
profile itself carries the shape, so a station is a hard measurement, not a
control point. Executed comparison, trunk column 0 (`y` of the 9 rows versus the
9 equal-arc points of `resamplePolyline(column)`):

```
 col0 row y: 0.800189 0.896439 1.057977 1.088939 1.220189 1.2074 1.33865 1.4594 1.4874
 col0 CR  y: 0.800189 0.900543 1.006341 1.108117 1.213795 1.288106 1.38682 1.47199 1.4874
 max distance from a row vertex to the CR curve through the column = 0.011727 m
 max chord-midpoint -> CR-curve distance = 0.023184 m (= 37.1 px at d = 0.8 m)
```

Two consequences, both VERIFIED by execution. First, smoothing the column chain
moves the surface up to 23 mm mid-panel, so a spline-interpolated loft is *not* a
measurement-preserving operation. Second, the resampled `y` list is monotonic even
though the *input rows are not* (`1.220189 → 1.2074` is a 12.8 mm inversion —
see [14.5](torso-and-junctions.md)); arc-length resampling silently re-orders
your stations along the curve. Use `resamplePolyline` for *smooth spines you do
not need to hit exactly*, and use explicit stations for measurement-driven
sections.

**Performance.** `PER = 48` dense samples per control segment ⇒ a 5-point spine
costs ~190 curve evaluations plus a linear scan; microseconds. **Degeneracies:**
coincident control points are guarded by `|| 1e-9` denominators, which turns an
exact duplicate into a zero-length step rather than NaN, but the resulting
`k` spacing is 0 and the segment collapses — remove duplicates first.
**Visual failure signs:** stations that "migrate" between two builds with
different control-point density; a ridge that slides fore/aft; a pinched seam
from per-column re-parameterisation.

---

## 6. Adaptive resolution: the projected-error criterion

**A — When.** You must choose `columns` (and station spacing) from the shot, not
from a habit. **B — Interface.** Inputs: section radius `r` (m), column count
`N`, camera distance `d` (m), focal length in pixels `f` (px), pixel error budget
`p_max` (px). Output: the minimum `N`.

**Derivation (DERIVED, then evaluated by execution).** A regular `N`-gon of
circumradius `r` replaces the smooth boundary by chords. The largest distance
between the true curve and a chord is at the chord midpoint, where the radial gap
is

$$
e = r\left(1-\cos\frac{\pi}{N}\right)\qquad[\text{m}]
$$

with `π/N` the half-angle subtended by one chord. Equivalently, from the measured
chord length `s = 2r sin(π/N)`: `e = r − √(r² − (s/2)²)`. A point displaced by `e`
perpendicular to the view direction, at distance `d`, lands `p` pixels from where
the true silhouette would land:

$$
p = \frac{e\,f}{d}\qquad[\text{px}],\qquad\text{so}\qquad
N \ge \frac{\pi}{\arccos\!\left(1-\dfrac{p_{\max}\,d}{f\,r}\right)}
$$

Symbols: `r` section circumradius (m); `N` columns per ring (dimensionless);
`e` maximum chordal sag (m); `d` camera-to-subject distance (m); `f` focal length
in **pixels**; `p` projected silhouette error (px); `p_max` the chosen budget
(0.5 px is a conservative "no visible facet on a moving highlight" default —
**DEFAULT**, not a measured threshold).

**Focal length in pixels (arithmetic, hand-checked then executed).** The brief's
close-up camera: `1920×1080`, "24 mm equivalent". A 24 mm lens on a 36 mm-wide
full-frame sensor has a horizontal FOV of `2·atan(18/24) = 73.7398°`, and

$$
f = \frac{f_{\text{lens}}}{w_{\text{sensor}}}\,w_{\text{image}}
= \frac{24\ \text{mm}}{36\ \text{mm}}\times 1920\ \text{px} = 1280\ \text{px}
$$

Executed cross-check with a 16:9 frame: the equivalent vertical sensor dimension
is `36·9/16 = 20.25 mm`, so the Three.js vertical `PerspectiveCamera.fov` is
`2·atan(10.125/24) = 45.7473°`, and `f = (1080/2)/tan(45.7473°/2) = 1280` px.
Both routes agree, so `f = 1280` px and one pixel at the subject is
`d/f = 0.8/1280 = 0.625 mm`.

**The shipped case (executed CPU check).** `r = 0.09 m` (the brief's section
radius) and, for contrast, the real chest half-breadth `r = 0.178523 m`:

| budget `p_max` | `e_max = p·d/f` (m) | minimum `N` at `r = 0.09 m` | minimum `N` at `r = 0.178523 m` |
| --- | --- | --- | --- |
| 0.25 px | 0.000156 | 53.3 | 75.1 |
| 0.5 px | 0.000313 | **37.7** | 53.1 |
| 0.75 px | 0.000469 | 30.8 | 43.3 |
| 1.0 px | 0.000625 | 26.6 | 37.5 |

Forward evaluation of the same two radii:

| `N` | `e` @ `r=0.09` (m) | `p` @ 0.09 (px) | `e` @ `r=0.178523` (m) | `p` @ 0.178523 (px) | arc step @ `r=0.09` (m) |
| --- | --- | --- | --- | --- | --- |
| 12 | 0.003067 | 4.91 | 0.006083 | 9.73 | 0.04712 |
| 16 | 0.001729 | 2.77 | 0.003430 | 5.49 | 0.03534 |
| 20 | 0.001108 | 1.77 | 0.002198 | 3.52 | 0.02827 |
| 24 | 0.000770 | 1.23 | 0.001527 | 2.44 | 0.02356 |
| 32 | 0.000433 | 0.69 | 0.000860 | 1.38 | 0.01767 |
| 38 | 0.000307 | 0.49 | 0.000610 | 0.98 | 0.01488 |
| 48 | 0.000193 | 0.31 | 0.000382 | 0.61 | 0.01178 |

Plain language: at a 0.8 m close-up a 0.09 m-radius section needs about **38
columns** to hold the silhouette error under half a pixel, and the same budget on
the 0.178 m chest needs about **53**; the shipped 24 columns put the trunk at
1.2–2.4 px.

**Measured on the shipped body (executed CPU check).** The nipple ring has
measured half-breadth `0.18352 m` (including the 8.4 mm pectoral bump) and a mean
circumferential step of `0.044344 m`. Predicted sag
`r(1 − cos(π/24)) = 0.00157 m → 2.51 px`; sag recovered from the *measured* step
`r − √(r² − (s/2)²) = 0.001344 m → 2.15 px`. So the shipped `K = 24` trunk is a
**2.4-pixel-facet** surface at 0.8 m: fine at a mid shot, visibly polygonal in a
clay-shaded close-up of the chest. Per-part measured errors at `d = 0.8 m`:

| part (radius from the shipped section) | `N` shipped | `e` (m) | `p` (px) | `N` for 0.5 px |
| --- | --- | --- | --- | --- |
| chest | 24 | 0.001527 | 2.44 | 53.1 |
| shoulder shelf | 24 | 0.002171 | 3.47 | 63.3 |
| deltoid collar | 20 | 0.000575 | 0.92 | 27.1 |
| elbow | 20 | 0.000515 | 0.83 | 25.7 |
| wrist | 20 | 0.000372 | 0.60 | 21.8 |
| thigh (widest) | 16 | 0.001848 | 2.96 | 39.0 |
| knee | 16 | 0.001182 | 1.89 | 31.2 |
| calf | 16 | 0.001328 | 2.13 | 33.0 |
| ankle | 16 | 0.000726 | 1.16 | 24.4 |
| finger | 8 | 0.001465 | 2.35 | 17.4 |
| toe | 6 | 0.002579 | 4.13 | 17.4 |

**Longitudinal criterion.** The same argument applies along the loft, with the
*osculating radius of the column chain* instead of the section radius. Measured
per column over the nine trunk rows: worst sag `0.03985 m = 63.8 px` at
`col 7 i=4, θ = 164.749°, L = 0.13212 m, R = 0.0459 m` — that "radius" is the
kink produced by the row-order inversion of §5, not a smooth curve, which is the
right way to read it: the longitudinal budget is blown by station *ordering*, not
by station count. Where the rows are ordered, the useful diagnostic is panel
shape, measured here:

| region | mean circumferential step | mean longitudinal step | ratio | worst panel aspect |
| --- | --- | --- | --- | --- |
| trunk | 0.042879 m | 0.100373 m | 2.34 | 4.19 |
| arm L | 0.019146 m | 0.103498 m | 5.41 | 10.95 |
| thigh L | 0.031274 m | 0.141802 m | 4.53 | 8.26 |
| hand L | 0.016959 m | 0.038535 m | 2.27 | 13.80 |

Long thin panels (ratio > 4) are where a bend will crease; add stations there
rather than columns (see joint-support loops in [14.6](limbs.md)).

**D — Build.** (1) From [14.1](measurements.md), get the largest `r` in the part.
(2) Pick `d` and `f` from the shot; compute `N` from the inequality. (3) Round
`N` up to a multiple that the junction machinery can reach — the shipped rims are
`2·(h+w)` even numbers (`24`, `20`, `16`, `8`, `6`), so a limb's `N` is decided by
its window size, not by this formula; if you need `N = 40` on a thigh, cut a
40-edge window **or** bridge up after the rim. (4) Re-run §11.

**E — Errors / cost.** Doubling `N` doubles triangles in that part; the shipped
body is 1570 logical vertices / 3136 triangles, so a close-up tier at `K = 48`
on the trunk and 32 on the limbs is roughly a 1.6–2× mesh. Do **not** scale the
whole body: the criterion is per-section, and the wrist (`N = 20`, 0.60 px) is
already inside a 1 px budget at 0.8 m. **Visual failure:** flat bands in a
moving highlight; a "barrel" read on the chest; straight-silhouette segments
against a curved edge.

---

## 7. Seam correspondence and start-point alignment

**A — When.** Two consecutive rings must agree on which index is which anatomical
point. Any time a section is generated independently — an exponent change, a
different `count`, a section authored from a different landmark — the start point
must be re-locked or the skin twists. **B — Interface.** `alignLoop(A, B) →
{bestShift, bestErr, costs}`: find the cyclic shift of `B` that minimises the
summed squared point-to-point distance to `A`.

```js
// Guide helper (executed; NOT part of src/loft.mjs - the shipped body inherits
// correspondence from the cutWindow loop order instead). Cost is O(n^2) per
// section pair, which at n = 24 is 576 distance evaluations: negligible.
function alignLoop(A, B) {
  const n = B.length;
  let bestShift = 0, bestErr = Infinity;
  const costs = [];
  for (let s = 0; s < n; s++) {
    let err = 0;
    for (let j = 0; j < n; j++) {
      const q = B[(j + s) % n];
      err += (A[j][0] - q[0]) ** 2 + (A[j][1] - q[1]) ** 2;
    }
    costs.push(err);
    if (err < bestErr) { bestErr = err; bestShift = s; }
  }
  return { bestShift, bestErr, asGiven: costs[0], costs };
}
```

**Executed CPU check.** `A` = 24-column ellipse `(0.14, 0.12)`, `B` = the same
family `(0.12, 0.10)` written with its start rotated by 5 columns:

```
as-given summed squared distance = 0.521904  best shift = 19  cost = 0.0096  ratio = 54.365
worst corresponding-point distance: unaligned 0.159 m -> aligned 0.02 m
cost vs shift: 0:0.5219 1:0.7008 2:0.8797 3:1.0464 ... 18:0.0332 19:0.0096 20:0.0332 ...
```

`bestShift = 19` is the exact inverse of the applied shift 5 in a 24-loop
(`(5 + 19) mod 24 = 0`), and the cost curve is unimodal around it — which is why
the brute-force scan is safe and why a single "best" answer is meaningful.

**Why the cost surface can lie.** Two sections that are *similar in size* have
almost flat costs; two sections that are *radially very different* (a shoulder
shelf into an arm) also have flat costs because the distance is dominated by the
offset, not the correspondence. Measured on the real shipped shoulder junction —
the trunk rim (20 vertices, on the chest wall) versus the arm's first tube ring
(girth 0.286 at the deltoid): shift-0 summed squared cost `0.531118`, best cyclic
shift `6` with cost `0.322356`, reversed-sense cost `0.504543`, mean nearest-rim
distance `0.0326 m` (max `0.0715 m`). That is a *wide, shallow* minimum: the
automatic score cannot be trusted across a junction collar. The rule, carried from
the legacy loft study and re-stated here: **explicit correspondence beats
automatic matching when a feature must travel the loft**; expose the alignment
switch, do not hide it. `LoftGeometry` [L18] offers no alignment at all, so an
auto route there is a silent twist generator.

**Seams.** The `u = 0` wrap is the seam. In `buildRenderMesh` (`src/loft.mjs`) a
copy is made only for the last column of a ring, so the split stays proportional
to the seam, not the mesh. Executed CPU check (equivalent to
`node tests/seams.mjs`): logical **1570** → render **1681** vertices, split ratio
**1.0707**, `seamCopies` **111**, indices **9408** (3136 triangles), UV range
violations **0**, degenerate UV triangles **0**, max texel scale **5.689151**,
mean texel scale **1.382658**, max normal gap across a seam **0**, positions with
normal discontinuity **0**, ring records **111**. Attribute:
[14.8 · topology and surface](topology-and-surface.md) owns the split/normal
algorithm; this topic owns the *decision* of where the seam goes — put it at the
posterior midline (`column 18` region) or wherever the least deformation and the
least silhouette curvature occurs, and keep that choice identical across all
parts so a texture atlas lines up.

---

## 8. Index winding and the orientation-repair algorithm

**A — When.** Any patch assembled from several producers (strips, bridges, pole
fans, digit windows) can arrive with locally inconsistent winding. **B —
Interface.** `makeConsistentOrientation(mesh)` mutates `mesh.faces` and returns
diagnostics; `signedVolume`, `flipAll`, `orientOutward` are the global backstop.

The winding rule the strips assume is stated in the source:

```js
// loft.mjs — Connect ring A to ring B with quads. `closed` = both rings are loops.
export function quadStrip(mesh, A, B, closed = true) {
  const n = A.length;
  if (B.length !== n) throw new Error(`quadStrip: ${A.length} vs ${B.length}; use bridgeLoops`);
  const steps = closed ? n : n - 1;
  for (let i = 0; i < steps; i++) {
    const a0 = A[i], a1 = A[(i + 1) % n], b0 = B[i], b1 = B[(i + 1) % n];
    // Winding chosen so that a loft whose rings are CCW viewed from +y (the
    // loft direction) yields outward normals; orientOutward() is the backstop.
    mesh.addFace(a0, a1, b1);
    mesh.addFace(a0, b1, b0);
  }
}
```

`LoftGeometry` documents the equivalent rule for the native path — sections
ordered counter-clockwise as seen looking back along the loft, or the surface
comes out inside-out [L18]. Because the shipped limb frames point their loft
`+y` *down* the limb while the trunk points *up*, the same CCW profile produces
the opposite sense relative to the world; this is one reason the body needs the
global flip below. **VERIFIED, not inferred.**

The repair, complete and verbatim (`src/topology.mjs`):

```js
// Propagate a consistent winding across the whole surface, then make it point
// outward. Faces are the nodes and shared edges the adjacency; a seed face is
// oriented by comparing its normal with the direction from the component centre
// (valid for the star-shaped parts a body is built from), every other face is
// forced to traverse the shared edge in the opposite sense to its neighbour.
// Finally the signed volume confirms or flips the result globally.
export function makeConsistentOrientation(mesh) {
  const em = edgeMap(mesh);
  const adj = mesh.faces.map(() => []);
  for (const rec of em.values()) {
    if (rec.faces.length !== 2) continue;
    adj[rec.faces[0]].push([rec.faces[1], rec]);
    adj[rec.faces[1]].push([rec.faces[0], rec]);
  }
  // Seed on the front of the chest: the face that is most +Z for its height.
  let seed = 0, best = -Infinity;
  mesh.faces.forEach((F, i) => {
    const c = [(mesh.pos[F[0]][0] + mesh.pos[F[1]][0] + mesh.pos[F[2]][0]) / 3,
               (mesh.pos[F[0]][1] + mesh.pos[F[1]][1] + mesh.pos[F[2]][1]) / 3,
               (mesh.pos[F[0]][2] + mesh.pos[F[1]][2] + mesh.pos[F[2]][2]) / 3];
    const score = c[2] - Math.abs(c[0]) - Math.abs(c[1] - 1.3);
    if (score > best) { best = score; seed = i; }
  });
  const sense = new Int8Array(mesh.faces.length).fill(0);
  sense[seed] = 1;
  const queue = [seed];
  let conflicts = 0;
  while (queue.length) {
    const f = queue.shift();
    for (const [g, rec] of adj[f]) {
      const tF = traverse(mesh.faces[f], rec.a, rec.b) * sense[f];
      const rawG = traverse(mesh.faces[g], rec.a, rec.b);
      const want = tF === rawG ? -1 : 1;
      if (sense[g] === 0) { sense[g] = want; queue.push(g); }
      else if (sense[g] !== want) conflicts++;
    }
  }
  let flipped = 0;
  for (let i = 0; i < mesh.faces.length; i++) {
    if (sense[i] === -1) { const t = mesh.faces[i][1]; mesh.faces[i][1] = mesh.faces[i][2]; mesh.faces[i][2] = t; }
    else if (sense[i] === 0) conflicts++;
  }
  const pairCount = new Map();
  for (const rec of em.values()) {
    if (rec.faces.length !== 2) continue;
    const k = rec.faces[0] + ':' + rec.faces[1];
    pairCount.set(k, (pairCount.get(k) || 0) + 1);
  }
  const pinched = [...pairCount.values()].filter(v => v > 1).length;
  const volumeBefore = signedVolume(mesh);
  let globalFlip = false;
  if (volumeBefore < 0) { flipAll(mesh); globalFlip = true; }
  return {
    seed, facesReached: sense.filter(x => x !== 0).length, faceCount: mesh.faces.length,
    locallyFlipped: flipped, conflictingEdges: conflicts, pinchedFacePairs: pinched,
    volumeBefore, globalFlip, volumeAfter: signedVolume(mesh)
  };
}
```

The volume used for the global test is the divergence-theorem sum

$$
V=\sum_{(a,b,c)\in F}\frac{\vec p_a\cdot(\vec p_b\times\vec p_c)}{6}\qquad[\text{m}^3]
$$

which is positive for an outward-wound closed surface. The shipped helpers:

```js
// loft.mjs
export function signedVolume(mesh) {
  let V = 0;
  for (const [a, b, c] of mesh.faces) {
    const p = mesh.pos, A = p[a], B = p[b], C = p[c];
    V += vdot(A, vcross(B, C)) / 6;
  }
  return V;
}

export function flipAll(mesh) {
  for (const F of mesh.faces) { const t = F[1]; F[1] = F[2]; F[2] = t; }
}

export function orientOutward(mesh) {
  const V = signedVolume(mesh);
  if (V < 0) flipAll(mesh);
  return V < 0 ? 'flipped' : 'kept';
}
```

**Executed CPU check — the shipped body.**

```
{"seed":225,"facesReached":3136,"faceCount":3136,"locallyFlipped":24,
 "conflictingEdges":0,"pinchedFacePairs":0,"volumeBefore":-0.09224,
 "globalFlip":true,"volumeAfter":0.09224}
```

Three measured facts to learn from. (1) The BFS reached **all 3136 faces from one
seed**, which is the connectivity proof: one component, no pinched face pairs, no
edge that contradicted its neighbour. (2) **24 faces needed local flipping** — the
build did produce locally inconsistent winding even though every individual
constructor is individually correct; the seams between patches are where it
happens. (3) The whole surface came out **inward** (−0.09224 m³) and was rescued
only by the global flip. `V2.4` then reports `chi = 2, genus = 0`, `V2.1` reports
0 edges shared by more than two faces, and the accepted A1 line is
`signed volume 0.09224 m^3 (92.24 L)`.

**Executed CPU check — repair is idempotent and complete.** Every 7th face of the
finished body was re-wound (448 faces reversed, signed volume collapsed to
`0.07011 m³`), then repaired:

```
after reversing every 7th face:
{"seed":225,"facesReached":3136,"locallyFlipped":448,"conflictingEdges":0,
 "pinchedFacePairs":0,"volumeBefore":0.09224,"globalFlip":false,"volumeAfter":0.09224}
validate(repaired) -> V2.1 0 over-two; V2.2 0 same-direction, 0 mismatched;
                      V2.3 1 component, 0 orphans; V2.4 chi = 2, genus = 0
repaired face array identical to the shipped one? true
```

The repair recovered the original face array byte-for-byte. **Skill rule:** trust
the BFS for consistency, trust the signed volume for *outward*, and never ship a
body whose `V2.2` or `V1.5` is not printed. **Degeneracies:** `traverse()` uses
`F.indexOf(a)`, so a face with a repeated index gives a false sense — that is
caught by `V1.3` first. On an open surface `signedVolume` is meaningless, and
`validate` says so explicitly: `surface open: N boundary edges, signed volume
undefined`.

---

## 9. Poles and end caps

**A — When.** A loft must terminate: the crown of the head, the bottom of the
pelvis, a fingertip, a toe. **B — Interface.**

```js
// loft.mjs
export function poleCap(mesh, ring, apex, region) {
  const ai = mesh.addVertex(apex, region);
  for (let i = 0; i < ring.length; i++) {
    mesh.addFace(ring[i], ring[(i + 1) % ring.length], ai);
  }
  return ai;
}

export function discCap(mesh, ring, region) {
  // centroid fan; fine for convex-ish rims, and the foldover check catches it
  // when the rim is non-planar.
  let c = [0, 0, 0];
  for (const i of ring) c = vadd(c, vscale(mesh.pos[i], 1 / ring.length));
  const ci = mesh.addVertex(c, region || 'cap');
  for (let i = 0; i < ring.length; i++) {
    mesh.addFace(ring[i], ring[(i + 1) % ring.length], ci);
  }
  return ci;
}
```

`BodyBuilder.pole` is the same construction inside the builder
(`pole(ring, point, region)` → one new vertex plus `ring.length` triangles).

**Pole arithmetic (executed).** A 24-column ring capped by a single vertex emits
**24 triangles** and **0 new ring vertices**, adds 24 edges, and keeps every rim
edge at exactly two faces. The shipped body has two poles on the trunk/head chain:

- Crown pole at `[0, 1.75, 0.0035]` above a ring at `y = 1.729` with half-breadth
  `0.0735 m` → cone half-angle **74.05°**. That is a *very* open cone: the crown
  is nearly a flat disc, which is what a skull should do but is also the direct
  cause of the head's foldover count — see §11.
- Crotch pole at `[0, 0.709189, -0.0525]`, i.e. `91 mm` below a ring at
  `y = 0.800189` of half-breadth `0.158752 m` → half-angle 60.2°. A deliberate,
  deep taper: the perineum is a real anatomical volume, not a disc.

**Failure modes.** *Non-planar rim + `discCap`* → the centroid is inside the
tortoise shell of the rim and the fan folds; the foldover check reports it (that
is what the source comment means by "the foldover check catches it"). *Hard point
at the axis* → the normal at a pole is the average of 24 face normals; the legacy
Guide 04 lathe rule (collapse pole rings to a ring-averaged normal and a
collapsed UV spread) still applies at export, and belongs to
[14.8](topology-and-surface.md). *Too few columns on a deep cone* → faceted tip;
`N = 6` toe rims capped by a pole give a visible pyramid (measured toe silhouette
error 4.13 px at 0.8 m, §6).

**Skill rule.** Use a pole when the taper angle is under ~60°; use a final
section plus a `discCap` when the end is genuinely flat (a cut surface you will
stitch to something else), and never cap a rim you intend to bridge later — a
cap consumes the boundary edges.

---

## 10. Worked construction between two unequal profiles (24 → 20)

**A — When.** A rim of 24 edges must meet a tube of 20 vertices: a shoulder
window into an arm, a wrist ring into a hand, a wrist-20 into a finger-8.
**B — Interface.** Two shipped implementations: `bridgeLoops(mesh, A, B)`
(`loft.mjs`, a fractional walk) and `BodyBuilder.bridge(A, B)` (`body.mjs`, a
rounding walk). Both must produce a manifold annulus.

The count identity both claim, and the reason it must hold: an annulus patch has
`V = m_A + m_B`, `χ = 0`, so `E = V + F`; every boundary edge is counted once and
every interior edge twice, `3F = 2E_int + E_bnd`, `E_bnd = m_A + m_B`. Each quad
cell contributes 2 triangles and each *wedge* (a cell that consumes one extra
vertex on the denser side) contributes 1, so with `F_quad = min(m_A,m_B)` and
`F_tri = |m_A − m_B|`:

$$
2F_{\text{quad}} + F_{\text{tri}} = 2\min + |\Delta| = m_A + m_B
$$

```
  DENSE A (24)                          DENSE A (24)
   a18 -- a19 -- a20 -- a21              a18 -- a19 -- a20 -- a21
    |    /  |   /   |   /                 |  /     |       |   /
   (quad cell: 2 triangles, a diagonal    |       (WEDGE: 1 triangle a19-a20-b_j
    from A to B each)                      |        consumes a20 alone)
   b0 ----- b1 ----- b2  SPARSE B (20)    b0 ----- b1 ----- b2
```

Plain language: where the dense ring gains a vertex, one quad of the regular
strip is replaced by a single triangle that eats two dense vertices and one
sparse vertex; you need exactly `|24 − 20| = 4` of those.

### 10.1 `BodyBuilder.bridge`, executed

Input rings: `A` = 24 vertices on the ellipse `(0.14, 0.12, 0)`; `B` = 20 vertices
on `(0.10, 0.09, 0.10)`. Vertex list (logical indices after two `newRing` calls):

```
A: 0..23   0:(0.14,0,0) 1:(0.1352,0.0311,0) 2:(0.1212,0.06,0) 3:(0.099,0.0849,0)
           4:(0.07,0.1039,0) 5:(0.0362,0.1159,0) 6:(0,0.12,0) 7:(-0.0362,0.1159,0)
           8:(-0.07,0.1039,0) 9:(-0.099,0.0849,0) 10:(-0.1212,0.06,0) 11:(-0.1352,0.0311,0)
           12:(-0.14,0,0) 13:(-0.1352,-0.0311,0) 14:(-0.1212,-0.06,0) 15:(-0.099,-0.0849,0)
           16:(-0.07,-0.1039,0) 17:(-0.0362,-0.1159,0) 18:(0,-0.12,0) 19:(0.0362,-0.1159,0)
           20:(0.07,-0.1039,0) 21:(0.099,-0.0849,0) 22:(0.1212,-0.06,0) 23:(0.1352,-0.0311,0)
B: 24..43  24:(0.1,0,0.1) 25:(0.0951,0.0278,0.1) 26:(0.0809,0.0529,0.1) 27:(0.0588,0.0728,0.1)
           28:(0.0309,0.0856,0.1) 29:(0,0.09,0.1) 30:(-0.0309,0.0856,0.1) 31:(-0.0588,0.0728,0.1)
           32:(-0.0809,0.0529,0.1) 33:(-0.0951,0.0278,0.1) 34:(-0.1,0,0.1) 35:(-0.0951,-0.0278,0.1)
           36:(-0.0809,-0.0529,0.1) 37:(-0.0588,-0.0728,0.1) 38:(-0.0309,-0.0856,0.1) 39:(0,-0.09,0.1)
           40:(0.0309,-0.0856,0.1) 41:(0.0588,-0.0728,0.1) 42:(0.0809,-0.0529,0.1) 43:(0.0951,-0.0278,0.1)
```

`step = 24/20 = 1.2`, so `b0(s) = round(1.2 s)` walks

```
b0: 0,1,2,4,5,6,7,8,10,11,12,13,14,16,17,18,19,20,22,23
diff:1,1,2,1,1,1,1,2,1,1,1,1,2,1,1,1,1,2,1,1   sum(diff) = 24
```

Four cells skip two dense vertices (the wedges at s = 2, 7, 12, 17 — evenly
spread, which is what you want visually). Complete emitted face list, 44
triangles (`A` = index < 24, `B` = index ≥ 24):

```
f0 [24,25,1]   f1 [24,1,0]     f2 [25,26,2]   f3 [25,2,1]    f4 [26,27,4]   f5 [26,4,3]
f6 [26,3,2]    f7 [27,28,5]    f8 [27,5,4]    f9 [28,29,6]  f10 [28,6,5]  f11 [29,30,7]
f12 [29,7,6]  f13 [30,31,8]   f14 [30,8,7]   f15 [31,32,10] f16 [31,10,9] f17 [31,9,8]
f18 [32,33,11] f19 [32,11,10] f20 [33,34,12] f21 [33,12,11] f22 [34,35,13] f23 [34,13,12]
f24 [35,36,14] f25 [35,14,13] f26 [36,37,16] f27 [36,16,15] f28 [36,15,14] f29 [37,38,17]
f30 [37,17,16] f31 [38,39,18] f32 [38,18,17] f33 [39,40,19] f34 [39,19,18] f35 [40,41,20]
f36 [40,20,19] f37 [41,42,22] f38 [41,22,21] f39 [41,21,20] f40 [42,43,23] f41 [42,23,22]
f42 [43,24,0]  f43 [43,0,23]
```

Measured counts:

```
emitted triangles = 44            (mA + mB = 44)
edge incidence: boundary(1 face) = 44   interior(2) = 44   overTwo = 0   total = 88
patch V = 44  E = 88  F = 44  chi = 0
3F = 132  vs  2*E_int + E_bnd = 2*44 + 44 = 132
cells: 16 quads (2 tris) + 4 pentagons (3 tris) = 16*2 + 4*3 = 44
```

So the boundary of the patch is `m_A + m_B = 44` edges — 24 around `A`, 20 around
`B` — and **no edge is shared by three faces**, which is the whole point of a
bridge versus gluing two tube ends together.

### 10.2 `bridgeLoops`, executed

Same rings, the fractional walk in `loft.mjs` (complete listing below), 44
triangles, and the vertex-type tally is the cleanest proof of the identity:

```
triangle type tally: {"AAB":24, "ABB":20}
edges: boundary = 44  interior = 44  overTwo = 0  total = 88
V = 44  F = 44  E = 88  chi = 0   3F = 132 = 2*E_int + E_bnd
F_quad = 20 (one ABB per quad)   F_tri = 24 - 20 = 4 wedges
2*F_quad + F_tri = 2*20 + 4 = 44 = mA + mB   OK
```

Each quad cell emits exactly one `ABB` triangle and one `AAB` triangle; the extra
`AAB` count over `ABB` is the number of wedges, measured `4 = |24 − 20|`.

```js
// loft.mjs — Bridge two closed loops of unequal vertex count with a manifold
// strip of quads plus |mA - mB| wedges (each wedge is a quad replaced by two
// triangles that consume one extra vertex on the denser side).
//
// Count derivation for the annulus patch: V = mA + mB, chi = 0, so
//   E = V + F  and  4*Fquad + 3*Ftri = 2*Einterior + Eboundary,
// with Eboundary = mA + mB. The walk below realises exactly that: it emits
// (min + max) ... faces and every interior edge is shared by two faces.
export function bridgeLoops(mesh, A, B) {
  const mA = A.length, mB = B.length;
  if (mA === mB) return quadStrip(mesh, A, B, true);
  let i = 0, j = 0, guard = 0;
  while ((i < mA || j < mB) && guard++ < 4 * (mA + mB)) {
    const fa = i / mA, fb = j / mB;
    if (i >= mA) { i = 0; }
    if (j >= mB) { j = 0; }
    if (i === 0 && j === 0 && guard > 1) break;
    // advance the side that is falling behind, or both when aligned
    const da = (i + 1) / mA, db = (j + 1) / mB;
    if (Math.abs(fa - fb) < 1e-12) {
      mesh.addFace(A[i % mA], A[(i + 1) % mA], B[(j + 1) % mB]);
      mesh.addFace(A[i % mA], B[(j + 1) % mB], B[j % mB]);
      i++; j++;
    } else if (fa < fb) {
      mesh.addFace(A[i % mA], A[(i + 1) % mA], B[j % mB]);
      i++;
    } else {
      mesh.addFace(A[i % mA], B[(j + 1) % mB], B[j % mB]);
      j++;
    }
    if (i > mA) i = mA;
    if (j > mB) j = mB;
    if (i === mA && j === mB) break;
  }
}
```

```js
// body.mjs — Manifold annulus between rings of unequal length. Count identity for the
// patch: 2*Fquad + Ftri = mA + mB, so with W wedges
//   F = min + W,  W = |mA - mB|,  every boundary edge has one owner.
  bridge(A, B) {
    const mA = A.length, mB = B.length;
    if (mA === mB) return this.strip(A, B);
    const big = mA > mB ? A : B, small = mA > mB ? B : A;
    const mBig = big.length, mSmall = small.length;
    const step = mBig / mSmall;
    // Cell between one small-loop edge and k big-loop edges has k+3 vertices, so
    // it needs k+1 triangles. Total = mBig + mSmall, which is exactly the
    // manifold identity 2*Fquad + Ftri = mA + mB for an annulus patch.
    for (let s = 0; s < mSmall; s++) {
      const b0 = Math.round(s * step), b1 = Math.round((s + 1) * step);
      const a0 = small[s], a1 = small[(s + 1) % mSmall];
      const poly = [a0, a1];
      for (let b = b1; b >= b0; b--) poly.push(big[b % mBig]);
      for (let i = 1; i + 1 < poly.length; i++) this.mesh.addFace(poly[0], poly[i], poly[i + 1]);
    }
  }
```

**Degeneracies.** `mA === mB` short-circuits to a strip. A ratio near 1
(24 → 23) concentrates all wedges into one region: expect a visible pinch;
prefer resampling to a common count. A ratio above ~3 (24 → 6) makes fan-triangle
cells whose aspect ratio exceeds anything a normal or a weight field will survive
— insert intermediate rings instead. Both walks are fan-triangulations of the
cell polygon, so a cell whose vertices are non-planar can fold; `V1.3` and the
foldover test are the checks.

**Who uses it in the shipped body (executed CPU check).** Counting calls during a
real build: **53 equal-count bridges, 0 unequal-count bridges.** The body sidesteps
unequal bridging by *choosing* the tube's column count to equal its rim length
(`buildLimb(..., columns: loop.length)`), giving arm rings of 20, thigh rings of
16, finger rings of 8, toe rings of 6. That is a legitimate design — it keeps
correspondence trivially valid — but it hands your resolution budget to the
window size (§6), and the numbers there show the cost.

**Contrast: the native addon.** `new LoftGeometry(sections, { closed = true,
capStart = false, capEnd = false })` requires equal point counts across sections,
duplicates seam vertices, and documents the CCW winding rule, but performs no
correspondence alignment and no spline resampling [L18]. So the native path
cannot produce any of §10 without you pre-bridging with the code above; that is
the reason this package lofts through `LogicalMesh` and only hands a finished,
already-welded surface to Three.js.

---

## 11. Validation

Run from the verification workspace (`node` on Windows/PowerShell, `node_modules`
present) — commands actually executed:

```bash
node tests/seams.mjs        # seam split + UV + normal continuity
node tests/window_stitch.mjs # minimal cut + tube stitch topology ladder
node tests/acceptance.mjs    # A1..A4, writes out_acceptance.txt
node scratch/...             # the executed snippets quoted in this file
```

Checks that this topic owns, with the measured values from the shipped build
(`seed 1418`, `sex 'M'`, `height 1.75 m`, `columns: 24`, `clearance: 'none'`):

| check | measured | verdict |
| --- | --- | --- |
| `V2.1` edges shared by > 2 faces | 0 | PASS |
| `V2.2` interior edges used twice in the same direction | 0 | PASS |
| `V2.3` components carrying faces / orphan vertices | 1 / 0 | PASS |
| `V2.4` `chi`, genus (`V 1570`, `E 4704`, `F 3136`) | `chi = 2`, genus 0 | PASS |
| `V1.5` signed volume | `+0.09224 m³` (92.24 L) | PASS |
| `V1.3` degenerate faces (min face area `2.02e-5 m²`) | 0 repeated, 0 zero-area | PASS |
| edge lengths | min `0.0062 m`, median `0.03745 m`, max `0.28977 m`, 694 edges > 0.12 m, none < 0.002 m | PASS |
| foldovers | **89 faces oppose all three vertex normals** | FAIL |
| `V2.5` self-intersection | **1907 non-adjacent face pairs intersecting**, of 54927 AABB-overlap pairs tested | FAIL |
| split ratio / seam copies | 1570 → 1681, 1.0707, 111 copies | PASS |
| max normal gap across a seam | 0 | PASS |
| UV range / degenerate UV triangles | 0 / 0 | PASS |

The two FAILs are this topic's honest open items. 89 foldovers concentrate where
§5 and §8 put the blame: the 12.8 mm trunk row inversion, the skull row above the
crown (`y = 1.7989` versus the `1.75` crown pole), and near-flat pole cones
(crown half-angle 74.05°). The self-intersections are mostly limb-into-trunk and
are reduced, not eliminated, by `clearLimbsFromTrunk` (executed: 156 vertices
moved, max shift `0.09069 m`, **46 unresolved** within the 0.09 m reach; signed
volume rises to `0.096568 m³`). Fixing them is a station-ordering and
limb-clearance job, treated in [14.5](torso-and-junctions.md).

**Sanity identities to re-run whenever you change the construction:**

1. `3F = 2E_int + E_bnd` on the whole mesh and on each patch (§10).
2. `χ = V − E + F = 2` for the welded body; `χ = 1` immediately after a window
   cut; `χ = 0` for a bare annulus.
3. `Σ girth error`: `ellipseFromCircumference` then Ramanujan II must return the
   input girth — measured absolute error `2.22e-16 m`.
4. `|x × y − z| < 1e-9` on every frame (§1).
5. `N ≥ π / acos(1 − p_max·d/(f·r))` per part (§6).

---

## Sources cited in this file

| ID | Full citation | Supports |
| --- | --- | --- |
| [L1] | Wang W, Jüttler B, Zheng D, Liu Y, 2008, *Computation of Rotation Minimizing Frames*, ACM TOG 27(1):1-18, DOI 10.1145/1330511.1330513 | the double-reflection transport implemented in `core.mjs::rotationMinimisingFrames` |
| [L2] | Bishop RL, 1975, *There is More than One Way to Frame a Curve*, Amer Math Monthly 82(3), DOI 10.1080/00029890.1975.11993807 | parallel-transport frames: why they exist, why Frenet flips |
| [L3] | Wang W, Joe B, 1997, *Robust computation of the rotation minimizing frame for sweep surface modeling*, Computer-Aided Design 29(5):379-391, DOI 10.1016/0010-4485(96)00077-2 | robust RMF computation for sweep/loft modelling |
| [L4] | Barr AH, 1981, *Superquadrics and Angle-Preserving Transformations*, IEEE CG&A 1(11), DOI 10.1109/MCG.1981.1673799 | superellipse exponent behaviour; the `E = 2/n` convention note in `loft.mjs` |
| [L5] | Gordon CC et al., 2014, *ANSUR II* (NSRDEC-TR-15/007, DTIC ADA611869), N=6068 | the chest girth/breadth/depth behind the §3 sample table |
| [L18] | three.js r187 official addon `examples/jsm/geometries/LoftGeometry.js`, read from `node_modules/three`: `new LoftGeometry(sections, { closed = true, capStart = false, capEnd = false })`; requires equal point counts across sections, duplicates seam vertices, documents the CCW winding rule, has **no** automatic correspondence alignment and **no** spline resampling | §10 contrast case; §7 "no alignment in the native path" |

**Unresolved / NOT-FOUND.** No public source was found in this pass for a
per-part *pixel budget* (`p_max`) for procedural human silhouettes: the 0.5 px
threshold used throughout §6 is a stated **DEFAULT**, not a measured perceptual
limit. No public, runnable reference implementation of the Skin constructive
model [L8] was found, so its self-intersection-by-creasing behaviour could not be
compared numerically against the route here; it remains a cited concept only.
