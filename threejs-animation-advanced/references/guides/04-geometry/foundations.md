[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Units, time, seeds and renderer choices

**Guide 04** · Corrected PDF 3–4 · Original pages 5–6 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md) and [issue details](issues.md).

---

#### Original Guide Page 5

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 3 -->

## 1  The Contract: Units, Shots, Seeds and Ownership

Every geometry you build in this guide is consumed by a renderer, a camera and a frame loop. Before any constructor is called, the whole pipeline must agree on the measurement system, the parameterization of time, and the rules that make two runs of the same script produce identical pixels. This chapter fixes that contract. It is restated locally wherever a technique depends on it, so this volume stays usable on its own; the deeper materials treatment lives in Guide 05 and motion control in Guide 06, and this guide deliberately stops at their boundaries.

### 1.1 World, units and axes

Use metres, radians and seconds in a right-handed, Y-up world. +X is right, +Y is up, +Z is toward the viewer, and rotations follow the right-hand rule about the stated axis. Local part frames are declared explicitly: every joint in the worked example names its own origin and rotation axis, and every constructor below documents which local axes it consumes. When a cited source uses another convention (Blender-style Z-up exports, degree-based angles), convert at the boundary and say so in the code; never mix units inside one transform chain.

Transformation order follows three.js defaults: an Object3D applies translation, then rotation, then scale to its children through its matrixWorld. Specify who owns each transform: in this guide the scene graph owns part placement (Object3D.position / quaternion), while geometry-level deformers of Chapter 7 own vertex positions inside one mesh. A deformer never writes to the scene graph and the scene graph never edits vertices; that separation is what makes cache invalidation (Section 3.6) decidable.

### 1.2 Shot definition and time

A shot is a plain object with five fields; there is no hidden state:

````js
export const SHOT = { width: 1920, height: 1080, fps: 30,
                       frameCount: 150, seed: 42 };
````

The shot record. Frame indices are integers in \[0, frameCount).

Evaluate time as t = frameIndex / fps. The only permitted fractional offset is a declared subframe sampling epsilon (for example 0.5 / fps for motion-blur-style sampling), and it must appear as a named parameter, not an implicit constant. Sampling never depends on wall-clock rate: an animation function takes frameIndex or t, never performance.now(). With fps 30 and frameCount 150 the shot covers exactly 5.0 seconds, and frame 75 is t = 2.5 s exactly.

Camera aspect must equal width / height of the output, not the editor preview. Set camera.aspect = width / height and renderer.setSize(width, height, false) in the same place; Section 12.3 gives the aspect-aware framing helper that positions a camera from a bounding sphere.

#### Original Guide Page 6

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 2 -->

### 1.3 Determinism and seeded streams

Math.random() is banned in generation paths. Every subsystem draws from a named stream derived from the shot seed, so a tree's branches never perturb its trunk's random decisions and a geometry build reproduces byte-identically. Chapter 4.2 gives the two 32-bit PRNGs this guide uses (mulberry32 for short art streams, sfc32 for long streams) and the coordinate hash for order-independent decisions. A scene description plus (seed, frame) must reproduce every generated value exactly; stateful effects must either be closed-form functions of t or support explicit reset/replay (Section 4.4).

### 1.4 Color and the renderer split

Keep calculations in linear color and assign display conversion to exactly one place. With WebGLRenderer: renderer.outputColorSpace = THREE.SRGBColorSpace; color textures are marked colorSpace = SRGBColorSpace

and data maps stay NoColorSpace. Tone mapping is declared once

(THREE.ACESFilmicToneMapping is the default choice for physically lit fixtures). This volume's examples target WebGLRenderer with GLSL; the code is also compatible with WebGPURenderer (TSL, with its WebGL back-end) except where a section explicitly says otherwise, because the examples stick to core materials and geometry APIs that both renderers support. TSL node-material specifics, such as the node-based triplanar recipe, are labeled optional and only appear in Section 8.6.

### 1.5 Version pin and verification policy

This volume targets three@0.187.0 (r187). Verified against primary sources in December 2026: threejs.org advertises r187 as the current release \[1\], and release-announcement posts date it to October 2026 with a 7-to-11-week cadence since r185 \[2, 3\]. The r187 API facts cited in this guide were checked against the r187 documentation pages and the r187-tagged addon sources (LoftGeometry \[4\], MarchingCubes \[5, 6\], NURBSUtils \[7\], SimplifyModifier \[8\], GLTFExporter \[9\]) listed in the References. The research sources for this volume contain older r160-era evidence; where a claim is known only at r160 it is labeled historical in the Coverage Ledger, and where a version could not be verified the guide says so instead of guessing.

HONESTY RULES FOR CODE IN THIS GUIDE

Code labeled reference example is author-written for this guide and has not been executed in this session; treat it as a precise specification, run the validator of Chapter 12 on real output, and fix what the validator finds. Code taken from the research sources is marked with its origin. No listing depends on a helper file, ZIP or other PDF: every function a listing calls is defined in this volume.
