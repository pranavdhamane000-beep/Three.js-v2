[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Adjustable lamp design, hierarchy and derived dimensions

**Guide 04** · Corrected PDF 33–35 · Original pages 38–41 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Texel density, screen error and lamp profiles](study-density.md)

**Related topics**  
[04 · lamp assembly](lamp-assembly.md) · [05 · metals](../05-materials/metals.md) · [07 · lighting](../07-cinematography/lighting.md)

---

## 10  Worked Example: The Adjustable Desk Lamp

This chapter walks the brief-to-inspectable-result path end to end with one object: an adjustable two-arm desk lamp. The brief: 'a classic architect-style desk lamp - round weighted base, two articulated arms with visible pivot bolts, a tapered conical shade with a rolled rim and visible wall thickness, and a power cable following a plausible curve; about 45 cm tall; render close-ups of the rim and wide shots of the whole lamp.' Everything the brief leaves open is resolved in the params file with explicit assumptions. All listings are reference examples (author-written, unexecuted in this session) sharing one file map; math.mjs is Listing 4-2 and geometry helpers reuse Listing 5-1. Every dimension lives in Listing 10-1; derived values are computed, not estimated.

### 10.1 The specification

| Part | Dimensions | Notes / assumptions |
| --- | --- | --- |
| Base | disc r 0.090, h 0.022, rim roll 0.004 | Weighted look: low + wide; assumed proportions |
| Riser + shoulder | r 0.008, h 0.030; pivot at (0, 0.052, 0) | Shoulder tilt 35 deg from vertical |
| Lower arm | r 0.006 tube, length 0.250 | Elbow tilt -95 deg relative |
| Upper arm | r 0.005 tube, length 0.200 | Cumulative tilt -60 deg |
| Shade | top r 0.040, bottom r 0.055, h 0.095, wall 0.0015, rim roll 0.003 | Opening faces down; neck r 0.009 |
| Pivot bolts | M6: shank r 0.003, hole r 0.0032, head r 0.0055 | 0.4 mm diametral clearance; hex head |

#### Original Guide Page 39

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 35 -->

| Part | Dimensions | Notes / assumptions |
| --- | --- | --- |
| Cable | r 0.0025, CatmullRom through derived points | Rebuilt from pose-derived joint positions |
| Clearances | joint gap 0.0004, arm-shade 0.001, cap inset 0.0005 | Constant under articulation |
| Shot | 1920 x 1080 @ 30 fps, 150 frames, seed 42 | Chapter 1 contract |

Table 10-1. Lamp specification (metres; every value is a named parameter)

### 10.2 File map

````text
lamp/
  params.mjs       SHOT, DIM, POSE, LOD - the single source of truth (Listing 10-1)
  math.mjs         seeded RNG + streams (Listing 4-2, chapter 4)
  profiles.mjs     shade + base lathe profiles (Listing 10-4)
  assembly.mjs     pose math, hierarchy, pivot assembly, cable (Listings 10-3, 10-5)
  inspect.mjs      aspect-aware framing + six-angle contact sheet (Listing 10-6)
  scene.mjs        renderer, camera, lights, ground, materials (Listing 10-7)
  main.mjs         entry point: build, contact sheet, scripted dolly (Listing 10-8)
````

File map. Each file is independently extractable; dependencies flow top to bottom.

### 10.3 Parameters, hierarchy and local joint axes

````js
// lamp/params.mjs - every number in one place; nothing else hardcodes dimensions.
export const SHOT = { width: 1920, height: 1080, fps: 30,
                      frameCount: 150, seed: 42 };
export const DIM = {
  base:    { radius: 0.090, height: 0.022, roll: 0.004 },
  riser:   { radius: 0.008, height: 0.030 },
  lower:   { radius: 0.006, length: 0.250 },
  upper:   { radius: 0.005, length: 0.200 },
  shade:   { topR: 0.040, bottomR: 0.055, height: 0.095,
             wall: 0.0015, roll: 0.003 },
  neck:    { radius: 0.009, length: 0.030 },
  bolt:    { r: 0.003, holeR: 0.0032, headR: 0.0055, headH: 0.004,
             shankLen: 0.022 },
  cable:   { radius: 0.0025, segments: 64, radial: 8 },
  gaps:    { joint: 0.0004, armShade: 0.001, capInset: 0.0005 },
};
export const POSE = { shoulderDeg: 35, elbowDeg: -95, neckDeg: 10 };
export const LOD = { shadeHero: 32, shadeFar: 16, arm: 24, bolt: 16 };
````

Listing 10-1. lamp/params.mjs (complete).

The hierarchy is a chain of Object3D joints; each joint declares its rotation axis (all Z in this design, the classic parallel-arm lamp):

````text
lampRoot (Object3D)
  baseGroup          static: base lathe + riser cylinder + grommet
  shoulder (0,0.052,0), rotation.z = -pose.shoulder
    lowerArmMesh     cylinder along local +Y, origin at joint
    shoulderBolt     pivot assembly (axis Z) at joint origin
    elbow (0, DIM.lower.length, 0), rotation.z = -pose.elbow
      upperArmMesh   cylinder along local +Y
      elbowBolt      pivot assembly (axis Z)
      neck (0, DIM.upper.length, 0), rotation.z = -pose.neck
        neckMesh     short cylinder along local -Y
        shadeLOD     THREE.LOD: shade wall + cap at 32 / 16 segments
        cableEnd     marker Object3D for the cable's last control point
````

#### Original Guide Page 40

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 36 -->

Listing 10-2. Part hierarchy (declarative). Joint axis = local Z; angles tilt toward +X as positive values; the code negates so that

rotation.z = -angle matches the (sin, cos) derivation of Listing 10-3. The cable is a root-level child built from derived pose math (Listing 10-5).

Pure pose math lives outside the scene graph so the cable and checks can use it before any Object3D exists - the same numbers the hierarchy will realize:

````js
// lamp/assembly.mjs - derived pose math, hierarchy, cable, tip-over check.
import * as THREE from 'three';
import { DIM, POSE } from './params.mjs';
const rad = (d) => (d * Math.PI) / 180;
export function computeDerived(pose = POSE, dim = DIM) {
  const t1 = rad(pose.shoulderDeg);
  const t2 = t1 + rad(pose.elbowDeg);
  const S = new THREE.Vector3(0, dim.riser.height + dim.base.height, 0); // 0.052
  const E = S.clone().add(new THREE.Vector3(
    dim.lower.length * Math.sin(t1), dim.lower.length * Math.cos(t1), 0));
  const N = E.clone().add(new THREE.Vector3(
    dim.upper.length * Math.sin(t2), dim.upper.length * Math.cos(t2), 0));
  return { shoulder: S, elbow: E, neck: N, tilt1: t1, tilt2: t2 };
}
export function tipOverCheck(derived, dim = DIM) {
  const margin = dim.base.radius - Math.abs(derived.neck.x);
  return { margin, ok: margin > 0,
           note: margin > 0 ? 'neck stays over the base footprint'
                            : 'neck beyond base radius - lamp would tip' };
}
````

Listing 10-3. assembly.mjs, part 1: derived pose math (complete for its scope).

### 10.4 One curved profile, derived numerically

The shade wall is a single closed lathe profile: outer cone down, a 180-degree roll around the rim, inner cone up, and a flat top ring closing the wall cross-section. The roll is the only curved piece and it is pure formula: center C = (bottomR - roll, -height), arc from angle 0 to -pi, so the inner wall departs at exactly bottomR - 2 x roll = 0.049 m and the rim thickness reads 2 x roll = 6 mm. The cap is a second, inset lathe (0.5 mm below the wall's top ring to avoid coplanar z-fighting) with a short hole tube; its bottom edge stays open where the neck passes through:

````js
// lamp/profiles.mjs - lathe profiles (Vector2: x = radius, y = height).
import * as THREE from 'three';
import { DIM } from './params.mjs';
// Shade WALL: closed profile loop -> watertight shell of revolution.
// outer cone -> 180 deg rim roll -> inner cone -> flat top ring.
export function shadeWallProfile(dim = DIM.shade) {
  const pts = [];
  pts.push(new THREE.Vector2(dim.topR, 0));                       // outer top edge
  pts.push(new THREE.Vector2(dim.bottomR, -dim.height));          // outer bottom edge
  const cx = dim.bottomR - dim.roll, cy = -dim.height;            // roll center
  const arc = 12;
  for (let i = 1; i <= arc; i++) {                                // 0 -> -pi
    const a = (i / arc) * Math.PI;
    pts.push(new THREE.Vector2(cx + dim.roll * Math.cos(a),
                               cy - dim.roll * Math.sin(a)));
  }
  pts.push(new THREE.Vector2(dim.bottomR - 2 * dim.roll, -dim.height));
  pts.push(new THREE.Vector2(dim.topR - 2 * dim.roll, 0));        // inner top edge
  return pts;   // lathe closes the loop; reverse the array if normals invert
}
// Shade CAP: top face 0.5 mm below the wall ring (anti z-fight), hole tube.
````

#### Original Guide Page 41

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 37 -->

````js
export function shadeCapProfile(dim = DIM.shade, gaps = DIM.gaps) {
  const y0 = -gaps.capInset, holeR = DIM.neck.radius + gaps.joint;
  return [
    new THREE.Vector2(holeR, y0 - 0.010),          // tube outer, open bottom edge
    new THREE.Vector2(holeR, y0),
    new THREE.Vector2(dim.topR - 2 * dim.roll - 0.0005, y0),  // face outer edge
    new THREE.Vector2(dim.topR - 2 * dim.roll - 0.0005, y0 - 0.001),
    new THREE.Vector2(holeR, y0 - 0.001),          // underside back to the tube
  ];
}
// BASE: floor disc -> 90 deg roll -> wall -> top face (open profile, pole-safe).
export function baseProfile(dim = DIM.base) {
  const pts = [new THREE.Vector2(0, 0)];
  pts.push(new THREE.Vector2(dim.radius - dim.roll, 0));
  for (let i = 0; i <= 6; i++) {                    // quarter arc
    const a = (i / 6) * Math.PI / 2;
    pts.push(new THREE.Vector2(dim.radius - dim.roll + dim.roll * Math.sin(a),
                               dim.roll - dim.roll * Math.cos(a)));
  }
  pts.push(new THREE.Vector2(dim.radius, dim.height));
  pts.push(new THREE.Vector2(DIM.riser.radius + 0.002, dim.height));
  return pts;
}
````

Listing 10-4. profiles.mjs: the derived shade profile (complete; roll sampled at 12 arc steps, base roll at 6).

Why these choices: wall thickness comes from the profile (Section 9.4), so no shell operator and no boolean is needed anywhere in the lamp; the 0.5 mm cap inset implements the nearly-coplanar rule with a real number; and the hole-tube bottom is left open because the neck cylinder fills it - a closed tube there would add coincident faces for no visible gain.
