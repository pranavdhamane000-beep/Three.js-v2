[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Camera shake, trauma decay, speed and collision checks

**Guide 07** · Corrected PDF 16–18 · Original pages 20–21 · [Page map](../coverage.md)

> **Correction check.** Check sensor fit and shake decay against the audit. The workshop review identifies discrepancies between the shot sheets and the example scene. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Easing lanes, trauma decay and shot selection](study-motion.md)

**Original diagrams**  
[Figure 4.2 on p. 21](../../corrected-research-guides/.working/07-cinematography-and-direction-complete.pdf#page=21)

**Related topics**  
[07 · movement](movement.md) · [09 · velocity](../09-rendering/velocity.md) · [09 · shutter](../09-rendering/shutter.md)

---

#### Original Guide Page 20

### 4.4 Deterministic shake: the trauma model

Handheld energy comes from Squirrel Eiserloh's trauma model (GDC 2016, "Math for Game Programmers: Juicing Your Cameras With Math"): impacts add trauma in \[0, 1\]; trauma decays linearly; the actual shake amount is trauma2, so small traumas are subtle and near-saturation is violent \[37\]. The framework version

(G01 §17.3 | att. p.5) makes it deterministic by sampling offsets from seeded fbm noise instead of Math.random, with independent per-axis streams:

offset = amount · ( fbm(t · freq, seed), fbm(t · freq, seed+1), fbm(t · freq, seed+2) ), amount = trauma2, trauma decays linearly (e.g. 0.5 per second)

For offline determinism the decay must be evaluated from the frame index, not integrated across renders: trauma(f) = clamp(sum of impacts before f minus decayRate · (t_f - t_event), 0, 1). The listing below implements value-noise fbm from integer hashing (no external noise library), rotation shake as small roll/pitch offsets, and a pure evaluateShake(frame) that any evaluator can call in any order. Typical magnitudes: positional offset amplitude 0.02-0.08 m at 1.5-3 Hz, rotational ±0.4-1.5°; handheld ambience keeps trauma at a constant 0.15-0.3.

camera-shake.mjs (seeded value-noise shake; author-written, unexecuted)

````js
import * as THREE from 'three';
// Deterministic 3D value noise: integer-hash lattice + smooth interpolation.
function hash3(i, j, k, seed) {
  let h = (i * 374761393 + j * 668265263 + k * 2147483647) ^ (seed * 1274126177);
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295 * 2 - 1;   // [-1, 1)
}
function smooth(t) { return t * t * (3 - 2 * t); }
function valueNoise(x, y, z, seed) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const fx = smooth(x - i), fy = smooth(y - j), fz = smooth(z - k);
  const n = (a, b, c) => hash3(i + a, j + b, k + c, seed);
  const lerp = (a, b, t) => a + (b - a) * t;
  return lerp(
    lerp(lerp(n(0,0,0), n(1,0,0), fx), lerp(n(0,1,0), n(1,1,0), fx), fy),
    lerp(lerp(n(0,0,1), n(1,0,1), fx), lerp(n(0,1,1), n(1,1,1), fx), fy), fz);
}
export function fbm(x, y, z, seed, octaves = 3) {
  let v = 0, amp = 0.5, freq = 1;
  for (let o = 0; o < octaves; o++) {
    v += valueNoise(x * freq, y * freq, z * freq, seed + o * 101) * amp;
    amp *= 0.5; freq *= 2.03;
  }
  return v;                                  // roughly [-1, 1]
}
// traumaEvents: [{ frame, add }] - impacts. Decay is linear per second.
export function makeShake({ seed = 1, freq = 1.6, decayPerSec = 0.5,
    posAmpM = 0.045, rotAmpDeg = 0.9, fps = 30, traumaEvents = [] } = {}) {
  const sorted = [...traumaEvents].sort((a, b) => a.frame - b.frame);
  return function evaluateShake(frame, basePos, baseQuat) {
    let trauma = 0;
    for (const e of sorted) if (e.frame <= frame) {
      trauma = Math.min(1, trauma + e.add
        - decayPerSec * ((frame - e.frame) / fps));
    }
    trauma = Math.max(0, trauma);
    const amount = trauma * trauma;
    const t = frame / fps;
    const off = new THREE.Vector3(
      fbm(t * freq, 0.5, 0.5, seed), fbm(t * freq, 7.5, 2.5, seed + 1),
      fbm(t * freq, 3.5, 9.5, seed + 2)).multiplyScalar(amount * posAmpM);
    const rotDeg = new THREE.Vector3(
````

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 18 -->

#### Original Guide Page 21

````js
      fbm(t * freq, 5.5, 1.5, seed + 3), fbm(t * freq, 8.5, 4.5, seed + 4),
      fbm(t * freq, 2.5, 6.5, seed + 5)).multiplyScalar(amount * rotAmpDeg);
    const pos = basePos.clone().add(off);
    const quat = baseQuat.clone();
    quat.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(
      THREE.MathUtils.degToRad(rotDeg.x),
      THREE.MathUtils.degToRad(rotDeg.y),
      THREE.MathUtils.degToRad(rotDeg.z))));
    return { pos, quat, amount, trauma };
  };
}
````

Figure 4.2 - The trauma envelope: impacts add trauma (vertical ticks), trauma decays linearly, and the shake amount follows trauma

squared - small hits are subtle, near-saturation is violent. Reproduce exactly by evaluating from the frame index.

### 4.5 Speed changes, collision avoidance and visibility checks

Speed changes belong in easing, not in path knots: hold the geometric path fixed and shape u(t) (Section 4.2) - this keeps distance-based parameterization honest (equal u steps are equal metres) and makes the speed profile reviewable as a curve. If a move must arrive with zero velocity and restart (dolly-stop-look), author two lanes or a track with an easing break at the stop frame; do not let a solver invent intermediate pauses. Collision avoidance adapts the spring-arm pattern from game engines (Unreal's SpringArm concept; the Godot SpringArm node documents the same pattern - both pages are JS-rendered, so the pattern is cited as convention): cast a ray from the aim point toward the desired camera position; if it hits geometry at distance h, clamp the camera to h minus a margin (0.1-0.3 m) and optionally re-aim. In three.js this is one Raycaster call against a collision list per shot setup \[22\]; run it at shot setup and per frame on moving tracks, but note it makes the camera path geometry-dependent - log the clamped distances so captures are reproducible. Visibility checks close the loop with Chapter 3: per frame (or per 6-frame sample on long moves) assert the subject anchor's NDC stays within the declared fill, and assert Frustum.intersectsBox for anything the shot promises to show \[21\]. A move that breaks its own visibility contract is a story bug, not a rendering bug.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 19 -->
