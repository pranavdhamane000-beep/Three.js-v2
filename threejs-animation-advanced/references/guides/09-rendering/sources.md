[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Bibliography and source register

**Guide 09** · Corrected PDF 46–48 · Original pages 52–54 · [Page map](../coverage.md)

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

---

## Chapter 14. Bibliography and Source Register

Categories: \[V\] verified during this volume’s research (opened, read, cited by claim); \[L\] classical literature; \[S\] the supplied source guides (attachment pages in 09-temporal-rendering-sources.pdf). Source-attributed claims from the guides keep their own attribution in Chapter 12.

### 14.1 Verified primary sources

• \[V1\] Three.js r187 / npm three@0.187.0 (latest, published 2026-10-30; MIT). https://www.npmjs.com/package/three ; release notes: https://github.com/mrdoob/three.js/releases

• \[V2\] Three.js r187 source - VelocityNode (motion vectors, NDC-space, per-camera and per-object previous

matrices; quoted comments). https://github.com/mrdoob/three.js/blob/dev/src/nodes/accessors/VelocityNode.js

• \[V3\] Three.js r187 source - Position.js (positionPrevious semantics) and Skinning.js (previousBoneMatrices writing positionPrevious). https://github.com/mrdoob/three.js/blob/dev/src/nodes/accessors/Position.js ; .../src/nodes/accessors/Skinning.js

• \[V4\] Three.js r187 addon - MotionBlur TSL node (16 symmetric taps spanning ±0.5 × velocity).

https://github.com/mrdoob/three.js/blob/dev/examples/jsm/tsl/display/MotionBlur.js

• \[V5\] Three.js r187 addon + docs - TRAANode (beauty, depth, velocity, camera). https://github.com/mrdoob/three.js/blob/dev/examples/jsm/tsl/display/TRAANode.js ;

https://threejs.org/docs/pages/TRAANode.html

• \[V6\] Three.js official examples - WebGPU motion blur (velocity MRT) and TRAA. https://threejs.org/examples/webgpu_postprocessing_motion_blur.html ;

https://threejs.org/examples/webgpu_postprocessing_traa.html

• \[V7\] Three.js r187 addon - TAARenderPass (accumulates jittered samples; no reprojection; static scenes).

https://github.com/mrdoob/three.js/blob/dev/examples/jsm/postprocessing/TAARenderPass.js

• \[V8\] three-gpu-pathtracer 0.0.31 (WebGPU variant API: setScene/updateCamera/updateTransforms/updateLi ghts/updateMaterials/updateEnvironment/reset/renderSample/getSampleCountsAsync/renderTo; PhysicalCamera via getCameraRayFn; SampleCounts min/max/avg/finished).

#### Original Guide Page 53

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 52 -->

https://github.com/gkjohnson/three-gpu-pathtracer ;

https://github.com/gkjohnson/three-gpu-pathtracer/blob/main/src/webgpu/API.md

• \[V9\] mediabunny - writing media files (Output, Mp4OutputFormat, BufferTarget, CanvasSource, add(timestamp, duration) in seconds, frame-rate snapping). https://mediabunny.dev/guide/writing-media-files ; https://github.com/Vanilagy/mediabunny

• \[V10\] MDN Web API reference - VideoEncoder (encode, timestamps, encodeQueueSize backpressure, isConfigSupported). https://developer.mozilla.org/en-US/docs/Web/API/VideoEncoder

### 14.2 Classical and technical literature

• \[L1\] Cook, R. L., Porter, T., Carpenter, L. “Distributed Ray Tracing.” Computer Graphics (SIGGRAPH ’84)

18(3) - sampling in time and on the lens; the joint origin of motion blur and depth-of-field sampling. https://dl.acm.org/doi/10.1145/964965.808590

• \[L2\] Kolb, C., Mitchell, D., Hanrahan, P. “A Realistic Camera Model for Computer Graphics.” SIGGRAPH ’95 - lens systems and circle of confusion. https://www.cs.utexas.edu/\~fussell/courses/cs395t/lens.pdf

• \[L3\] Pharr, M., Jakob, W., Humphreys, G. Physically Based Rendering, 3rd ed., §6.2 Projective Camera

Models (thin lens, CoC derivation). https://www.pbr-book.org/3ed-2018/Camera_Models/Projective_Camera_Models

• \[L4\] Mitchell, D. P. “Consequences of Stratified Sampling in Graphics.” SIGGRAPH ’96 - variance reduction of stratified/jittered sampling for smooth integrands. https://dl.acm.org/doi/10.1145/237170.237265

• \[L5\] Karis, B. “High-Quality Temporal Supersampling.” SIGGRAPH 2014, Advances in Real-Time Rendering (neighborhood clipping, jitter, α blend).

https://de45xmedrsdbp.cloudfront.net/Resources/files/TemporalAA_small-59732822.pdf ; course: https://advances.realtimerendering.com/s2014

• \[L6\] Salvi, M. “An Excursion in Temporal Supersampling.” GDC 2016 (variance clipping). https://developer.download.nvidia.com/gameworks/events/GDC2016/msalvi_temporal_supersampling.pdf

• \[L7\] Yang, L., Liu, S., Salvi, M. et al. “A Survey of Temporal Antialiasing Techniques.” Computer Graphics Forum 39(2), Eurographics 2020 - the definitive TAA failure-mode catalog.

http://behindthepixels.io/assets/files/TemporalAA.pdf

• \[L8\] RED Digital Cinema. “RED 101: Shutter Angles.” (180° = 1/48 s at 24 fps and the creative trade-offs).

https://www.reddigitalcinema.com/red-101/shutter-angle-tutorial

• \[L9\] Shirley, P. Ray Tracing in One Weekend (defocus blur chapter - thin-lens sampling recipe).

https://raytracing.github.io/books/RayTracingInOneWeekend.html

• \[L10\] GPU Gems 3, Ch. 28 “Practical Post-Process Depth of Field” (CoC from thin lens; screen-space DOF and its filtering). https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-28-practical-post-process-depth-field

### 14.3 Published demonstrations paired with code

The research standard for this volume requires published visual demonstrations paired with matching source. Two strong exact pairings exist, both first-party Three.js material; a third is a related example rather than an exact pairing, and is labeled as such.

#### Original Guide Page 54

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 53 -->

| Demonstration (what is visible) | Matching source | Assets / transfer |
| --- | --- | --- |
| WebGPU motion blur demo: rotating tori, morphing cubes and a skinned, animated Xbot on a checkerboard floor, all smearing under camera auto-rotate; a blur-amount slider and an inspector panel expose color and velocity buffers live. threejs.org/examples/webgpu_postprocessing_motion _blur.html | The example file itself plus the first-party MotionBlur.js TSL addon (16 symmetric taps) and VelocityNode (NDC delta), all read from the r187 release source and quoted in Sections 5.2-5.3. | The demo loads a glTF model and JPEG textures (repo assets), but the technique is fully procedural: the velocity MRT, node wiring and blur kernel transfer 1:1 to asset-free scenes. |
| TRAA demo: two rotating boxes - one wireframe, one with a Nearest-filtered brick texture - alternating between motion and stillness; edges stay clean under motion, the naive-aliasing texture is the stress case. threejs.org/examples/webgpu_postprocessing_traa.html | The example file plus TRAANode.js (beauty, depth, velocity, camera inputs), verified in the r187 release and quoted in Section 6.2. | Loads one JPEG texture; everything else is generated. The traa() wiring transfers directly. |
| Path-traced depth of field (related example, not an exact pairing for this volume’s motion scope): a physical-camera bokeh demo with a DoF slider. gkjohnson.github.io/three-gpu-pathtracer | The three-gpu-pathtracer 0.0.31 repository, whose WebGPU API.md documents PhysicalCamera ray generation via getCameraRayFn (Section 7.3). | The demo scenes load glTF models and HDR environments; the thin-lens method itself is asset-free and transfers to the path-webgpu profile with generated scenes. |

Evidence gap. No published demonstration of a full shutter-scheduled multi-subframe accumulation with a matching open implementation was found - published renderers with the feature are either closed-source or engine-internal. The worked example of Chapters 9-10 fills that gap as original, unexecuted reference code; its verification is exactly what the TQ gates of Section 11.3 are for.

### 14.4 The supplied source guides

• \[S1\] Guide 01 - Generalized Procedural 3D Modelling, Animation and Rendering Framework (revised edition,

December 2026). Supplied excerpts: original pp. 1-20, 50-55, 61-89 = attachment pp. 2-56; core.mjs/test.mjs/test-results at attachment pp. 121-126.

• \[S2\] Guide 02 - Three.js Skill Supplementary Implementation Guide (verified, December 2026). Supplied

excerpts: original pp. 1-10, 52-69, 77-81 = attachment pp. 57-89; the advanced reference set at attachment pp. 127-137.

• \[S3\] Guide 03 - Advanced Visual Quality and GPU Rendering (Rev 2, December 2026). Supplied excerpts: original pp. 1-5, 11-18, 27-44 = attachment pp. 90-120; the implementation expansion and reference code at attachment pp. 121-125 (guide listing headers) and 138-142.
