[Package index](../index-human-19-21.md) · [Guide 21: Locomotion](index.md)

# 21.4 · Terrain and stairs — height queries, treads and keeping the swing clear

**Guide 21 · Topic 4** · File `terrain-and-stairs.md`

**Read when** the character must walk on anything that is not an infinite flat plane: slopes, irregular ground, narrow supports or stairs, and when legs overextend, toes clip stair noses, or a slope has to decide whether it is a ramp or a staircase.
**Required inputs** [Shared interface](../interface-human-19-21.md) (§5 `CharacterSpec`, sole thickness); scene meshes or analytic height functions; stair geometry constants [S11]; swing trajectory from [21.2](trajectory-and-footsteps.md).
**Expected outputs** a height/normal query layer (analytic + `THREE.Raycaster`); the discrete-tread rule for stair edges; the worked stair-ascent leg geometry with [S11] values; clearance-volume sweep; pelvis-height correction and overextension handling; the complete `terrain-query.js` listing.
**Prerequisites** [21.2](trajectory-and-footsteps.md) · **Related** [21.3](foot-roll-and-lock.md) · [19.5 contacts](../19-full-body-ik/contacts.md) · [19.6 balance](../19-full-body-ik/balance-control.md) · **Corrections** [diagnosis.md](diagnosis.md) (blending normals across stair edges is a rejected approach)

## Contents

1. [Height and normal queries: analytic fields vs raycasts](#height-and-normal-queries-analytic-fields-vs-raycasts)
2. [Symbol table](#symbol-table)
3. [Stair geometry and the discrete-tread rule](#stair-geometry-and-the-discrete-tread-rule)
4. [Worked example: the leg on a stair step](#worked-example-the-leg-on-a-stair-step)
5. [Timing, climb speed and pelvis rise](#timing-climb-speed-and-pelvis-rise)
6. [Slopes: project, do not flatten](#slopes-project-do-not-flatten)
7. [Irregular ground and narrow supports](#irregular-ground-and-narrow-supports)
8. [Clearance volumes: the shoe through the swing](#clearance-volumes-the-shoe-through-the-swing)
9. [Reactive replanting, overextension and pelvis-height correction](#reactive-replanting-overextension-and-pelvis-height-correction)
10. [Complete listing: `terrain-query.js`](#complete-listing-terrain-queryjs)
11. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
12. [Pitfalls and corrections](#pitfalls-and-corrections)

## Height and normal queries: analytic fields vs raycasts

Two complementary terrain backends; the gait layer must not know which one answered:

- **Analytic** height functions (heightfields, stairs, ramps): exact, deterministic, cheap,
  and required for stair *discreteness* (next section). Prefer them whenever the support has a
  closed form.
- **Raycasts** against scene meshes: `THREE.Raycaster` ([ThreejsDocs](sources.md#threejsdocs)) fired downward from
  above the query point. Core Three.js; no add-on needed. Returns the first hit point and
  (via `face.normal` transformed to world space by the object's normal matrix) the surface
  normal. A downward ray against a vertical wall can miss the tread edge it should have hit,
  so stair-like meshes must be sampled at multiple probe points (below).

Reliability rules for raycast probing (engineering defaults): start the ray at
`query + 2 m·ŷ` so grazing hits are avoided; use `far = 50 m`; require at least two of three
probes (heel, ball, toe plan positions) to agree within 0.01 m before trusting a normal, else
classify the support as an edge and fall back to the analytic rule.

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `h(x,z)` | terrain height at plan position | m |
| `n(x,z)` | terrain normal at plan position | – (unit vector) |
| `tread`, `riser` | stair tread depth / riser height | m |
| `φ_stair` | stair pitch = atan(riser/tread) | rad |
| `d_swing` | hip→ankle distance of the swing (upper) leg at placement | m |
| `d_stance` | hip→ankle distance of the stance (lower) leg | m |
| `k_flex` | swing knee flexion at placement | rad |
| `c_nose` | toe clearance above tread nose | m |
| `L_leg` | leg reach hip→ankle | m |
| `Δ_h_pelvis` | pelvis-height correction per frame | m |

## Stair geometry and the discrete-tread rule

The package stair [S11.1] uses tread = **0.28 m**, riser = **0.17 m**, pitch = **31.26°**
(atan(0.17/0.28) = 0.5455 rad — reproduces [S11.1] exactly). A staircase is a *discrete*
support: the surface is a sum of flat treads and vertical faces, not a ramp.

**The discrete-tread rule (engineering law for this package):** the support height under a
footfall is

```text
h(x,z) = floor( forwardStairCoord(x,z) / tread ) · riser      (inside the staircase)
```

and the *normal* is exactly (0, 1, 0) anywhere on a tread — never the average of the tread
normal and the riser normal, and never the 31.26° ramp normal. Blending normals across a tread
edge as if the stair were a ramp is **rejected**: it tilts the sole plane, sinks the toe or
heel into the riser, and makes contact anchors wrong on both sides of the edge. Marked as an
outdated approach in [diagnosis.md](diagnosis.md). The stair pitch exists for *stride planning*
(what slope the body climbs overall), not for foot orientation.

Edge classification: for each foot marker, decide on-tread vs on-edge by comparing the height
sample at the marker position against the samples at ±0.03 m along the walking direction
(probe width, engineering default). If they differ by ≥ riser/2, the marker is on an edge:
snap its plan position to the nearest tread centre before building the contact anchor.

## Worked example: the leg on a stair step

Setup: the character stands with the stance foot on a tread, hip (pelvis) directly above the
stance ankle, both legs at reach for the stance leg. The swing foot targets the next tread:
one tread forward (0.28 m) and one riser up (0.17 m). Numbers from [S11.1] and the formulas
using the following geometric approximation.

```text
stance hip->ankle  d_stance = 0.8592 m      (full leg reach, knee ~straight) [S11.1]
hip height above stance ankle = d_stance (hip above ankle by assumption of the model)
swing target offset from stance ankle: (0.28 forward, 0.17 up)
d_swing = sqrt(0.28² + (0.85925 − 0.17)²) ≈ 0.744 m
```

Two-bone IK on the swing leg (thigh 0.42875 m, shank 0.43050 m, [S1.1]) with span
`d_swing = 0.7440`: the interior knee angle satisfies
cos k_int = (t² + s² − d²)/(2ts) ≈ −0.50. The interior angle is about 120° and flexion about 60°. The straight stance is a limiting geometry, not an instruction to lock a knee.

On descent √(0.28² + 0.17²) ≈ 0.328 m is the step diagonal, not a hip-to-ankle distance. With the hip still above the upper ankle, reaching down would require √(0.28² + (0.85925 + 0.17)²) ≈ 1.067 m. Lower and advance the pelvis before loading the lower foot.

## Timing, climb speed and pelvis rise

[S11.2] timing rows: ascent step period **0.9000 s** default, cadence **66.7 steps/min**
(= 60/0.9, conversion shown), vertical climb speed **0.1889 m/s** (= 0.17/0.9, derived
reproduces the rounded value), pelvis rise per step **0.1700 m** (one riser). Toe clearance
above the tread nose **0.02–0.05 m**, marked *illustrative* in [S11.2] — a literature-style
range to aim for, not a computed constant ([McFadyenWinter1988](sources.md#mcfadyenwinter1988) reports the biomechanics of
normal stair ascent and descent that such ranges summarize).

At 30 fps the 0.9 s step period is 27 frames per stair step; three treads take 81 frames —
exactly the [S17.1] stair window (240–321), which [21.9](locomotion-study.md) uses. Pelvis
height on the staircase is the standing hip height plus the risers gained: Alex stands at
0.9342 m [S20.1] and finishes three treads at 0.9342 + 0.51 = **1.4442 m** (derived; Bri:
0.8860 + 0.51 = 1.3960 m, derived from [S1.2] hips).

## Slopes: project, do not flatten

On a ramp or slope with normal `n`:

1. Project the commanded progression direction onto the slope plane; the horizontal speed and
   the along-slope speed differ by `cos(pitch)`; timing the phase clock on the *horizontal*
   speed while placing feet along the slope keeps cadence stable.
2. Pelvis height tracks `h(x,z)` of the support plus the standing hip height: on a 31.26° stair
   pitch the body climbs 0.1889 m/s [S11.2]; on a 10° ramp (engineering default example) the
   pelvis follows the same rule with the ramp's local rise.
3. Sole orientation aligns to `n` via a roll (and small pitch) about the foot frame; do not
   blend normals across discontinuities (stairs are not ramps — section above).

## Irregular ground and narrow supports

- **Irregular ground**: sample `h` at the three sole markers independently (heel, ball, toe);
  if their spread exceeds 0.04 m (engineering default), treat the support as "broken" and
  average only for the pelvis, keeping each marker's contact anchor at its own height.
- **Narrow supports** (beams, kerbs): a footfall is admissible only if the whole sole rectangle
  (foot length × 2·`footHalfWidthM` [S1.1]) fits inside the support boundary with 0.02 m
  margin; otherwise re-plan the footfall ([21.2](trajectory-and-footsteps.md) recovery) or
  schedule a partial contact with reduced weight in `PoseSample.contacts`.
- **Contact weight bookkeeping**: with one foot partially supported, scale the contact
  `weight` field (interface §6) and hand the supportPolygon shrinkage to
  [19.6](../19-full-body-ik/balance-control.md) — the balance layer decides if a quick step is
  needed.

## Clearance volumes: the shoe through the swing

A foot is a volume, not a point: foot length 0.2660 m, half-width 0.0500 m, sole thickness
0.02 m for Alex [S1.1]; 0.2320/0.0460/0.02 for Bri [S1.2]. During swing, the swept volume must
clear obstacles:

1. Represent the shoe as an oriented box (length × width × `soleThicknessM` + ankle offset
   volume; box is the educational proxy — label: engineering default).
2. Sweep over each interval. Enclose all orientations in a sphere of radius equal to the half-diagonal about the shoe center. Expand the AABB of the center segment by this radius plus a bound on path curvature error.
3. An overlap is a candidate. Subdivide the interval, then refine with oriented-box tests or a continuous collision query. Corner probes alone miss narrow obstacles. If unable to prove clearance, lift the arc or replan. Check that the higher arc remains reachable. Handle intended sole contact separately from collision with a riser.

## Reactive replanting, overextension and pelvis-height correction

The terrain can change under a planned footfall (moving platform, shifted mesh). The replant
policy:

1. Re-query `h` for every *pending* footfall each frame; if the height moved more than 0.05 m
   (engineering default) from the plan, re-emit the contact anchor and re-run the
   [21.3](foot-roll-and-lock.md) acquire.
2. **Reach**. With horizontal separation ρ and allowed length L, the highest hip above an ankle at y is y + √(L²−ρ²). Lower the pelvis to this bound when needed. If ρ > L, no height suffices. Move the pending target or change the root. For two contacts intersect the vertical intervals including knee bend and joint-limit constraints. A capped correction must leave a reported residual.

3. **Pelvis-height correction** runs after the root planner wrote the root and before leg IK:
   one writer per channel ([21.5](whole-body-gait.md)). On stairs it adds the accumulated
   riser (0.17 m per step [S11.1]); on irregular ground it smooths `h` with a 3-frame moving
   average so the pelvis does not jitter with probe noise.
4. During descent, the stance leg is the *upper* one and lowering is eccentric: let the knee
   yield under load. The riser height is 0.17 m, not the 0.328 m diagonal.

## Complete listing: `terrain-query.js`

```js
// terrain-query.js — height/normal queries, discrete stairs, clearance, pelvis correction.
// Educational listing for Guide 21.4. THREE core only (Raycaster, Vector3).

import * as THREE from 'three';

export const STAIR = { tread: 0.28, riser: 0.17 };   // [S11.1]

/** Discrete stair height: floor(coord / tread) * riser. No normal blending here. */
export function stairHeight(coordAlongStair, stair = STAIR) {
  return Math.floor(coordAlongStair / stair.tread) * stair.riser;
}

/** Stair pitch in radians: atan(riser/tread). For stride planning, not foot orientation. */
export function stairPitch(stair = STAIR) { return Math.atan2(stair.riser, stair.tread); }

/**
 * Analytic heightfield provider. Providers return {height, normal} for a plan
 * position; the gait layer never knows which backend answered.
 */
export function makeStairProvider(originForwardAxis) {
  // originForwardAxis: THREE.Vector3, unit, pointing up the stairs (XZ plane).
  const dir = originForwardAxis.clone().normalize();
  return {
    query(p) {
      const s = p.x * dir.x + p.z * dir.z;            // coordinate along the stairs
      return { height: stairHeight(s), normal: new THREE.Vector3(0, 1, 0) };
    },
  };
}

/**
 * Mesh-based provider using THREE.Raycaster downward probes at heel/ball/toe
 * plan positions. Three probes; a majority vote rejects grazing edge hits.
 */
export function makeMeshProvider(sceneRoot) {
  const raycaster = new THREE.Raycaster();
  raycaster.far = 50;
  const DOWN = new THREE.Vector3(0, -1, 0);
  function probe(origin) {
    raycaster.set(origin, DOWN);
    const hits = raycaster.intersectObject(sceneRoot, true);
    if (hits.length === 0) return null;
    const hit = hits[0];
    const normal = hit.face
      ? hit.face.normal.clone().applyNormalMatrix(
          new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld)
        )
      : new THREE.Vector3(0, 1, 0);
    return { height: hit.point.y, normal };
  }
  return {
    query(p, soleMarkers) {
      const results = soleMarkers.map((m) =>
        probe(new THREE.Vector3(p.x + m.x, p.y + 2, p.z + m.z))
      );
      const ok = results.filter(Boolean);
      if (ok.length < 2) return null;                 // not enough agreement
      ok.sort((a, b) => a.height - b.height);
      return ok[Math.floor(ok.length / 2)];           // median height
    },
  };
}

// Conservative broad phase for piecewise-linear shoe-center motion.
// pathErrorM bounds deviation from each chord. A candidate is not a measured penetration.
export function swingClearance(samples,half,obstacles,pathErrorM=0) {
  if(samples.length<2 || !(pathErrorM>=0)) throw Error('missing sweep bounds');
  const candidates=[];
  for(let i=1;i<samples.length;i++){
    const box=new THREE.Box3().setFromPoints([samples[i-1].position,samples[i].position])
      .expandByScalar(half.length()+pathErrorM);
    obstacles.forEach((ob,index)=>{
      if(box.intersectsBox(ob)) candidates.push({interval:i-1,index});
    });
  }
  return {clear:candidates.length===0,candidates};
}

/** Eight corners of a box from half-extents (no Three.Box3 geometry needed). */
export function boxCorners(h) {
  return [
    new THREE.Vector3(-h.x, -h.y, -h.z), new THREE.Vector3(h.x, -h.y, -h.z),
    new THREE.Vector3(-h.x, h.y, -h.z),  new THREE.Vector3(h.x, h.y, -h.z),
    new THREE.Vector3(-h.x, -h.y, h.z),  new THREE.Vector3(h.x, -h.y, h.z),
    new THREE.Vector3(-h.x, h.y, h.z),   new THREE.Vector3(h.x, h.y, h.z),
  ];
}

// Signed change. A negative value lowers the pelvis.
export function pelvisHeightCorrection(hip,ankle,legReach,cap=.06) {
  const rho=Math.hypot(hip.x-ankle.x,hip.z-ankle.z), L=.999*legReach;
  if(rho>L) return {delta:0,replan:true};
  const maxY=ankle.y+Math.sqrt(L*L-rho*rho);
  const need=Math.min(0,maxY-hip.y);
  return {delta:Math.max(-cap,need),replan:need < -cap};
}
```

For ρ = 0.28 m and L ≈ 0.8584 m the maximum vertical separation is about 0.811 m. A separation of 0.840 m requires about 29 mm of lowering.

## Degeneracies and visible artifacts

- **Ramp-smoothed stairs** (rejected): a normal-blended staircase turns every tread edge into a
  soft gradient; soles tilt, heels sink into risers, and the 31.26° pitch leaks into the ankle.
  Remedy: analytic stair provider + edge snapping, per the discrete-tread rule.
- **Probe misses on thin geometry**: a single downward ray at a tread edge can hit the riser
  face or nothing; the 3-probe majority rule above is the guard.
- **Clearance grazing**. Sample density alone never proves continuous clearance. Bound the motion between sample times and refine overlaps.

- Filter noisy terrain estimates before scheduling contact, never after anchoring a foot.

- **Overextension pop**: clamping the leg straight at full reach looks like a snap; the
  pelvis-height correction must run before leg IK, every frame, with its cap.

## Pitfalls and corrections

- Blending normals across a stair edge — rejected approach; see [diagnosis.md](diagnosis.md).
- Timing stair climbing by horizontal speed alone — the climb speed is 0.1889 m/s vertical at
  0.9 s steps [S11.2]; keep both clocks.
- Hand-animating the 60° swing knee — it follows from geometry ([S11.1]); see worked example.
- Full symptom table: [diagnosis.md](diagnosis.md).
