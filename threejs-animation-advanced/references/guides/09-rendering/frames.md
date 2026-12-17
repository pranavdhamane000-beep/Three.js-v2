[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Renderer profiles, integer frames and fractional evaluation

**Guide 09** · Corrected PDF 5–6 · Original pages 7–8 · [Page map](../coverage.md)

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Camera optics, projection and tracking](study-lens.md) · [Thin lens, focus pulls, budgets and history](study-focus.md)

**Related topics**  
[06 · clock](../06-motion/clock.md) · [06 · seeking](../06-motion/seeking.md) · [07 · cuts](../07-cinematography/cuts.md) · [09 · TAA](taa.md)

---

## Chapter 2. The Frame Contract and the Rendering Path

This chapter rebuilds the complete offline rendering path for a generated test scene: renderer selection, scene and camera timing, resolution, color pipeline, render targets, readback, alpha and row orientation, ordered delivery, memory limits, recovery and cleanup. It consolidates Guide 01 §§2.3a, 15.1-15.4, 16.1a, 23.2a-b and 24; Guide 02 §§2.2, 11.3 and B.0; and Guide 03 pp. 3, 12-16 and 27-31, then extends the frame contract from integer frames to subframe evaluation.

### 2.1 Renderer families and profiles

Three.js r187 (npm three@0.187.0, MIT; verified on the npm registry as the latest release, published 2026-10-30) exposes two renderer families. The distinction matters for every temporal technique in this guide, because the two families own different post-processing systems and different velocity machinery.

#### Original Guide Page 8

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 7 -->

| Profile | Renderer | Post-processing | Temporal capability |
| --- | --- | --- | --- |
| legacy-web gl | WebGLRenderer (three) | EffectComposer + passes, or pmndrs composer | Manual subframe accumulation (Ch. 4); custom velocity pass (Ch. 5); TAARenderPass accumulates only static scenes |
| node-webgp u | WebGPURenderer (three/webgpu) | RenderPipeline + TSL nodes | MRT velocity + motionBlur() and traa() nodes (Ch. 5-6); path tracer profile |
| node-webgl | WebGPURenderer({forceW ebGL:true}) | Same node pipeline, capability-gated | Same node effects where the WebGL2 backend supports them; verify per release |
| path-webgp u | WebGPURenderer + three-gpu-pathtracer 0.0.31 | Tracer-owned output | Finite-SPP job per pose; optional PhysicalCamera DOF (Ch. 8) |

The binding rules come from Guide 01 §2.3a and are repeated because violations are the most common integration failure: never hand a legacy EffectComposer, ShaderMaterial or onBeforeCompile injection to a node renderer; do not treat the WebGL2 backend of WebGPURenderer as the traditional renderer; on failed initialization dispose the attempted renderer and create a fresh canvas rather than reusing one that may hold a GPU context; fallback is opt-in, logged, and prohibited during golden-image capture. A scene manifest records the requested configuration, the actual renderer and backend, package versions, resolution, tone mapping, exposure, shadow options and the effect list.

Default for this volume. Every main listing targets legacy-webgl first, because it is the one profile that runs everywhere and owns the deterministic capture contracts of Guides 01-03. The node-family route appears where the technique has no legacy equivalent (built-in velocity MRT, traa()). When a brief pins a profile, do not silently switch; report the capability difference.

### 2.2 The frame contract and its fractional extension

The public contract accepts integer frames only: output frame indices are integers in \[0, frameCount), and scene time is frameIndex / fps. Internally, temporal rendering must evaluate the scene at fractional times inside each frame’s exposure window. The resolution used by all code in this guide:

• evaluateAtFrame(f) remains the only public entry point and receives an integer.

• evaluateAtTime(t) is the internal sampler; it receives any real time, including fractional frame times, and

must be a pure function of t.

• A subframe never escapes to capture, encoding or the manifest; every delivered frame is still produced by

exactly one accumulation of K subframes.

• Interactive preview snaps the animation timestamp to the frame grid: elapsed seconds convert at the boundary

to n = round(t · fps), t = n / fps (Guide 01 §15.4, §16.1a).

Determinism levels follow Guide 01 §24.2 and bound what may be claimed: L0 bit-identical CPU data on one machine (guaranteed for pure arithmetic in fixed order); L1 bit-identical images on one machine, renderer, GPU, driver and backend (verified by double-render and hash); L2 perceptually equivalent images across machines (pixelmatch with thresholds, never raw hashes). Never promise cross-hardware pixel equality, and never use a PNG after tone mapping to measure linear light (Guide 03 C.1).
