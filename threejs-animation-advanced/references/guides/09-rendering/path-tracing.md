[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Path tracing, sampling budgets, reset and denoising

**Guide 09** · Corrected PDF 27–29 · Original pages 33–35 · [Page map](../coverage.md)

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Thin lens, focus pulls, budgets and history](study-focus.md)

**Related topics**  
[09 · accumulation](accumulation.md) · [09 · optics](optics.md) · [09 · capture](capture.md)

---

## Chapter 8. Optional Path Tracing with Motion

Path tracing is the optional photorealistic profile (path-webgpu). Guides 01-03 already fixed its job structure: finite samples per pixel (SPP), accumulation reset per output frame, no samples surviving across frames, MIS on, no learned denoiser by default, and the reminder that “a path-traced sample count at a fixed pose does not by itself integrate motion through exposure” (source prompt; Guide 03 C.9: the base job renders a single instantaneous pose per frame). This chapter adds the motion-aware layer: sample scheduling across the exposure, denoising policy, and cost and memory estimates with stated assumptions. General lighting and material models remain the province of Guide 05.

A. When to choose path tracing

Choose the path profile for photorealistic stills, hero inserts, or shots where reflections, refraction and area-light shadows must be physically right. Do not choose it as the default animation route: at 24 fps a 300-frame shot at 8 measured seconds per frame is 40 minutes (Guide 03 C.10’s timing model). The raster profiles carry the main workflow; the path profile is a separate job with its own manifest.

### 8.1 B. The two-layer sample budget

A moving path-traced frame needs two nested budgets: K temporal subframes inside the exposure, each converged to at least N SPP. The estimator per output frame is:

frame = Σ_k w_k · (1/N) Σ_i pathSample(t_k, ξ_i)

Renderer-specific implementation: loop the shutter scheduler over t_k, evaluate the pose, reset the tracer, converge to N SPP, accumulate with weight w_k - the TemporalAccumulator pattern of Chapter 4 with a path tracer behind renderSubframe. The independent-exposure accumulator of the source contract: the per-pose accumulation buffer resets each subframe, while a separate frame-level accumulator (owned by the shutter, not the tracer) holds the exposure sum. That separation is what keeps a tracer’s internal reset semantics intact while still integrating over time.

| Budget axis | Preset (Guide 03 C.9) | Notes |
| --- | --- | --- |
| Temporal K | 2-4 hero only; 1 (no blur) for drafts | each K multiplies total time |
| SPP N per subframe | draft 16-32 / preview 64-128 / production 256-512 / hero 1024+ | SE = 1/√N: 8.8% at 128 |

#### Original Guide Page 34

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 33 -->

| Budget axis | Preset (Guide 03 C.9) | Notes |
| --- | --- | --- |
| Bounces | 4-6 draft, 8-12 production | finite cap truncates transport; dark indirect regions reveal under-bounce |

### 8.2 Renderer-specific versus third-party features

• Renderer-specific (Three.js family): WebGPURenderer + the path tracer profile; PhysicalCamera with lens sampling; the three.js WebGPU example webgpu_renderer_pathtracer.html and the official pathtracer example wiring. The tracer API surface verified in three-gpu-pathtracer 0.0.31 (API.md, WebGPU variant):

setScene, updateCamera, updateTransforms, updateLights, updateMaterials, updateEnvironment,

reset, renderSample, getSampleCountsAsync (SampleCounts with min/max/avg/finished), renderTo,

plus settings maxSamples, maxBounces, stableNoise, multipleImportanceSampling, clampDirect,

clampIndirect, frameBudget.

• Third-party candidates treated as optional background: the same package’s OIDNDenoiser (needs downloaded weights - violates strict asset-free mode unless explicitly authorized) and FSRUpscaler (@pmndrs/upscaler). Default policy stays: denoiser none, upscaler none (Guide 02 advanced-profiles.json; advanced-path.mjs).

• Motion-specific gaps: the WebGPU path tracer has no built-in shutter integration; motion blur must come from the K-subframe loop above or from a velocity post pass, never assumed from the tracer. The source guides’ warning stands: base jobs render a single instantaneous pose per frame, and “motion blur likewise needs validated shutter-time sampling” (Guide 03 C.9).

### 8.3 Reset policy and the independent exposure accumulator

1. Per subframe k: evaluate pose at t_k; route dirty flags (\['transform','camera','lights'\] etc., Guide 02 B.10); tracer.reset() - no samples survive across subframes or output frames.

2. Converge to N SPP: poll complete and verify counts.min &gt;= N and counts.finished &gt;= 1

(renderSample dispatches are not samples - Guide 02 B.9; a deadline is a failure condition, not an alternate sample budget).

3. Read back or present renderTo(null,{output:'beauty'}) and add into the frame-level exposure

accumulator with weight w_k.

4. Never let the tracer’s own accumulation span a subframe boundary; the exposure accumulator is the only

thing that crosses them.

### 8.4 C. Cost and memory estimates (analytical, assumptions stated)

Estimates are arithmetic from stated assumptions, not benchmarks; real numbers come from measuring 5-10 representative frames on the target GPU (Guide 03 C.10).

| Quantity | Formula | Example (1080p, K=4, N=128) |
| --- | --- | --- |
| Tracer frames rendered | K × frameCount | 4 × 300 = 1200 |
| Total light samples | K · N · frameCount · W·H | 4·128·300·2.07M = 3.18×10¹¹ |
| Accumulation memory | (1 RGBA16F + 1 depth32) · W·H | 23.7 MiB plus tracer-internal buffers |
| Expected noise per subframe | 1/√N relative SE | 8.8% at 128 SPP; 4.4% at 512 |

#### Original Guide Page 35

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 34 -->

| Quantity | Formula | Example (1080p, K=4, N=128) |
| --- | --- | --- |
| Job seconds (measured rate) | frameCount · K · s_per_converged_subframe | 300 · 4 · 2 s = 2400 s = 40 min |
| Doubling quality | 4× samples (SE ∝ 1/√N) | 40 min → 160 min for 512 SPP |

• Memory internals to budget separately (Guide 03 C.10): path state, BVH, texture atlas, accumulation, auxiliary

buffers (albedo/normal for a denoiser), driver overhead. At 1920×1080: RGBA32F accumulation 31.64 MiB, RGBA16F auxiliary 15.82 MiB each, PNG staging 7.91 MiB.

• Reduction order under VRAM pressure: resolution first, then atlas sizes and unnecessary channels, then geometry/BVH overlap; frameBudget adjusts work per dispatch, not total memory.

• Keep one tracer alive across compatible frames; rebuild conservatively on geometry change; updateCamera is cheaper than setScene for camera-only cuts.

### 8.5 Motion-aware denoising

Denoising after finite accumulation only (Guide 03 C.9). With motion in the frame, a per-subframe denoiser re-derives its result from each pose; a temporal denoiser reuses history across frames and breaks the arbitrary-frame contract (Guide 03 C.10: “temporal denoisers, reprojection, adaptive quality and cross-frame accumulation can produce history-dependent results; they need a separate, explicitly sequential profile”). Noise-reduction choices that do not bias transport: enlarge light emitters, raise light sampling via MIS, soften the environment with BlurredEnvMapGenerator; clamping direct/indirect contributions suppresses fireflies but biases the result - keep an unclamped reference.

E. How to recognize errors

• Noise flickers between frames: insufficient SPP for the motion; raise N or K, or reduce clamping (a clamp hides fireflies by dimming them).

• Blur is missing on a path-traced shot: expected - the base job renders instantaneous poses; add the subframe loop.

• Ghosted reflections after camera moves: some temporal reuse leaked in; verify the per-subframe reset and that

no history mode is active.

• Frames time out: the watchdog is right; lower N, resolution or K rather than accepting partial accumulation

(finished &lt; 1 must reject capture - Guide 02 B.9).

F. What to extract

• K × N nested budgets; per-subframe tracer reset; exposure accumulator independent of the tracer.

• Defaults: denoiser none, upscaler none, MIS on, stableNoise on; SPP presets from Guide 03 C.9.

• Estimate before measuring: K·N·frames·pixels; verify with 5-10 measured frames.
