[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Frame clock, named streams, channel ownership and evaluation order

**Guide 06** · Corrected PDF 5–7 · Original pages 8–11 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Original diagrams**  
[Figure 2-1 on p. 10](../../corrected-research-guides/.working/06-motion-and-biomechanics-complete.pdf#page=10)

**Related topics**  
[06 · seeking](seeking.md) · [07 · cuts](../07-cinematography/cuts.md) · [09 · frames](../09-rendering/frames.md) · [09 · TAA](../09-rendering/taa.md)

---

#### Original Guide Page 8

## 2   Shared Contract and Local Foundations

The six subject guides share one authoring contract. This chapter restates the parts this volume depends on, with the local definitions the standalone example needs. Nothing here requires a downloadable runtime: the "framework" is a set of conventions plus the helper code in Chapters 3-15.

### 2.1  Units, axes, colors, time

• Units: metres, kilograms, seconds, radians. Angles in APIs are radians; degrees appear only in prose and

tables (marked deg). Gravity is \[0, -9.81, 0\] m/s2.

• World: right-handed, Y-up, exactly the Three.js default. Camera at rest looks down -Z; +X is screen right.

• Character convention: the figure faces +Z of its own root group. Bone local +Y points along the bone

toward the child joint, matching how the two-bone solver in C7.3 orients bones with setFromUnitVectors.

• Color: keep scene math in linear space; renderer.outputColorSpace = THREE.SRGBColorSpace performs

the single display conversion. Do not hand-convert colors mid-pipeline. Code-generated Canvas textures used as color maps are declared texture.colorSpace = THREE.SRGBColorSpace; data textures stay NoColorSpace.

• Time: t = frame / fps in seconds. Frame indices are integers in \[0, frameCount). A fractional offset is

allowed only when subframe sampling is explicitly declared (for example motion blur in Guide 09); this volume always samples at integer frames. Wall-clock time, Date.now() and rAF timestamps are never simulation inputs (01 p. 54 / att. 4).

• Shot: a shot is {width, height, fps, frameCount, seed}. Camera aspect is width / height, set from these values

and updated via updateProjectionMatrix whenever either changes.

• Randomness: named seeded streams only. hash32(i, j, seed) (C2.4) is the single primitive; no

Math.random(), no sequential generator calls as time sources (01 p. 54 / att. 4).

### 2.2  Three.js version and renderer routes

All examples target three@0.187.0 (r187), the current release at writing time \[28\], via the standard module build plus official add-ons (examples/jsm) imported from the same package version. Guide 01's migrated baseline is also r187 (01 p. 19 / att. 2), with a preserved r160 vendor copy for comparison only. Two renderer routes exist and must not be mixed inside one pipeline stage:

• WebGLRenderer (primary for this volume). All Listings here are written against it. Custom code = none

for the core path; the only shader-adjacent requirement is the skinning and morph support built into MeshStandardMaterial.

• WebGPURenderer with TSL (possible WebGL backend). Viable for the same scene graph, but GPU

compute paths (particle simulation, storage buffers) are non-deterministic-critical: float ordering varies, so they are excluded from deterministic captures (01 p. 58 / att. 8). If a project already renders with WebGPURenderer, every chapter here works unchanged because all motion is CPU-side; only renderer construction and capability queries differ.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 3 -->

#### Original Guide Page 9

Renderer requirements (contract)

Renderer owns: the WebGL context, render targets, and pixel readback. Scene code owns: geometry, materials, textures, animation state. Cleanup rule: whoever constructs a resource disposes it - geometry.dispose(), material.dispose(), texture.dispose(), renderer.dispose(); the ResourcePool pattern in 01 core.mjs (att. 34-36) counts references and disposes at zero. A shared scene graph must survive repeated build/render/dispose with stable resource counts (validator V6.6, 01 p. 70 / att. 13).

### 2.3  Deterministic seeking: the frame clock and named streams

Two primitives cover every timing need in this volume. The first is the integer frame clock: evaluateAtFrame(frame) is the single entry point used by the interactive loop (snapped to the nearest frame index) and offline capture alike (01 p. 55 / att. 5). The second is the seeded hash stream: any "random" variation (gait noise, particle birth, expression asymmetry) is a pure function of integer inputs, so it replays identically.

conventions.mjs - frame clock, seeded hash stream, clamped easing helpers (author-written, unexecuted)

````js
export const FPS = 30;
export function frameToSeconds(frame) {
  // frame is an integer in [0, frameCount); t is exact rational seconds
  if (!Number.isInteger(frame) || frame < 0) throw new Error('bad frame: ' + frame);
  return frame / FPS;
}
// Deterministic 32-bit hash -> [0, 1). Same inputs, same output, forever.
export function hash32(x, y, seed = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)
           + Math.imul(seed | 0, 1013904223)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
// One octave of smooth value noise built on hash32 (from 01/core.mjs, att. 35).
export function valueNoise2(x, y, seed = 0) {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash32(i, j, seed),     b = hash32(i + 1, j, seed);
  const c = hash32(i, j + 1, seed), d = hash32(i + 1, j + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
export function lerp(a, b, u) { return a + (b - a) * u; }
````

### 2.4  Ownership: who writes which channel

Every animated property has exactly one writer per stage. Duplicate ownership is the root cause of most "pops" and "fights" between systems - an authored track overwriting IK results, or physics overwriting a hand-authored door angle. The master table below combines the stage contracts of 01 pp. 54-55 (att. 4-5) and A.3 (att. 14). GSAP (or any external tween library) may animate its own private proxies or the targets of constraint systems, never the constrained channels themselves.

| Stage | Owns (writes) | Must not touch |
| --- | --- | --- |
| Baseline reset | Authored rest pose, morph weights, material defaults | anything sampled below |
| Clip sampling | Keyframed bone transforms, morph influence tracks, scalar material tracks | IK-corrected limbs, physics bodies |

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 4 -->

#### Original Guide Page 10

| Stage | Owns (writes) | Must not touch |
| --- | --- | --- |
| Procedural drivers | Locomotion targets, look-at targets, breathing weights, seeded variation | channels owned by clips in the same stage |
| Constraints / IK | Solved limb bone rotations inside declared contact/reach intervals; pelvis corrections | clips' authored rotations (reads them only) |
| Physics / simulation | Rigid-body transforms, Verlet particle positions, hinge angle of dynamic doors | kinematic bodies (driven by authored paths, read by physics) |
| Secondary dynamics | Spring/Verlet channels: jiggle bones, cloth, rope | their own anchor inputs (read-only) |
| Camera / output | Camera transform, exposure, final presentation | character and prop channels |

Table 2-1. Channel ownership by stage (combined from 01 p. 54 / att. 4 and A.3 / att. 14).

### 2.5  Evaluation order

The pipeline is a pure function of (frame, fps, seed). Backward seeks re-enter at stage 1 with replay inside stage 5 and 6 (C8.6, C9.4); nothing accumulates from wall-clock. Fig. 2-1 is the reference order used by every listing in this volume; it merges 01 p. 55 (att. 5), A.4 (att. 15) and C.6 of Guide 03 (att. 32) into one sequence with explicit channel ownership.

Figure 2-1. The eight-stage evaluation order. Stage numbers are referenced throughout the listings.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 5 -->

#### Original Guide Page 11

### 2.6  Stateful effects: reset, snapshot or replay

Anything with internal state - mixers with fades, physics worlds, Verlet cloth, springs, doors - needs an explicit policy before it can be seeked. Three policies, in preference order: (a) closed form - compute state from (frame, seed) with no integration (C4, C9.3 smoothing); (b) fixed-step replay - simulate from a known state with identical steps every run, with checkpoints for O(1) random access (C8.6); (c) snapshot restore - store serialized state and jump (Rapier world.takeSnapshot() is verified for this \[9\]). Chapter 3 applies the same choices to mixer state; Chapter 9 to springs and Verlet.
