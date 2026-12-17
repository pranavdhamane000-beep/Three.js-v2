[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Temporal antialiasing, reprojection and history rejection

**Guide 09** · Corrected PDF 22–25 · Original pages 26–29 · [Page map](../coverage.md)

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Thin lens, focus pulls, budgets and history](study-focus.md)

**Related topics**  
[06 · clock](../06-motion/clock.md) · [06 · seeking](../06-motion/seeking.md) · [07 · cuts](../07-cinematography/cuts.md) · [09 · frames](frames.md) · [09 · wheel](wheel.md) · [09 · wheel listing](wheel-listing.md) · [09 · shutter](shutter.md) · [09 · velocity](velocity.md)

---

## Chapter 6. Temporal Anti-Aliasing and History Reconstruction

Temporal anti-aliasing amortizes supersampling across frames: each frame renders with a subpixel jitter, and previous frames - reprojected to the current view - supply the missing samples. TAA is the interactive industry standard; Yang et al.’s Eurographics 2020 state of the art report (A Survey of Temporal Antialiasing Techniques, Computer Graphics Forum 39.2) remains the definitive map of the technique and its failure modes. This chapter teaches the algorithm, its failure catalog, and the two Three.js-specific routes, then defines what happens to history on out-of-order frame requests.

A. When to choose TAA

Choose TAA when the deliverable is an interactive or strictly sequential playback and the artifacts to fix are edge aliasing and shading noise, with one sample per pixel per frame as the budget. Do not choose TAA when frames

#### Original Guide Page 27

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 26 -->

must be requested out of order (offline scrubbing, shuffled verification), when a cut occurs (history is meaningless across a cut), or when the camera moves so fast that reprojection fails structurally. In those cases use subframe accumulation (Ch. 4) with spatial jitter instead - it is TAA’s offline twin with the same jitter mathematics and none of the history risk.

### 6.1 B. Inputs and the reprojection step

Per frame, TAA needs: the jittered beauty pass, the depth buffer, and the motion vectors of Chapter 5 (previous and current matrices). The core step reprojects each current pixel to previous UV: uv_prev = uv_curr + v(uv_curr), fetches the history buffer, and blends it with the current sample under an exponential moving average:

result = α · current + (1 − α) · history,  α ≈ 0.05-0.2

α trades sharpness against stability; low α averages more frames (cleaner, laggier). The jitter itself is a low-discrepancy subpixel sequence - the same stratified logic as Section 3.3, applied to the pixel domain. Three.js’s legacy TAARenderPass (r187 source) jitters the camera through setViewOffset with a 16-entry offset table at 1/16-pixel granularity and accumulates into HalfFloat targets, but explicitly “uses no reprojection” - it is therefore only valid for a motionless scene, exactly as its documentation states. True reprojection TAA on the node family is the traa() node.

### 6.2 The official routes in Three.js (verified r187)

````js
TRAA on the node family - official example wiring (retained verbatim)
import * as THREE from 'three/webgpu';
import { mrt, output, pass, velocity } from 'three/tsl';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
 
renderPipeline = new THREE.RenderPipeline(renderer);
const scenePass = pass(scene, camera);
scenePass.setMRT(mrt({ output, velocity }));
const scenePassColor = scenePass.getTextureNode('output');
const scenePassDepth = scenePass.getTextureNode('depth');
const scenePassVelocity = scenePass.getTextureNode('velocity');
const traaNode = traa(scenePassColor, scenePassDepth, scenePassVelocity, camera);
renderPipeline.outputNode = traaNode;
````

• TRAANode takes beauty, depth and velocity and integrates reprojection internally (r187 addon; the TRAANode documentation page lists beautyNode and depthNode among its inputs). The example

webgpu_postprocessing_traa.html demonstrates it on rotating boxes with a Nearest-filtered texture to

expose shimmer.

• TAARenderPass on the legacy family: set pass.accumulate = true for a static scene; sampleLevel controls samples per frame (2^level). It demonstrates the jitter/accumulate mechanics and is the fallback when only the legacy profile exists - never for moving scenes.

• Neither route integrates the accumulation route’s shutter exposure; TAA and shutter sampling combine multiplicatively (temporal K × TAA), usually by disabling TAA inside a K-subframe accumulation and enabling it only for preview.

#### Original Guide Page 28

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 27 -->

### 6.3 The failure catalog and its corrections

Every TAA artifact is a violation of the assumption that a reprojected history pixel represents the same surface. The catalog, consolidated from the Yang et al. survey and the Karis and Salvi talks (SIGGRAPH 2014 / GDC 2016):

| Artifact | Cause | Standard correction |
| --- | --- | --- |
| Ghost trails (smears behind moving objects) | history accepted for disoccluded or differently-moving pixels | velocity/depth rejection; neighborhood clipping to the current frame’s color bounding box (Karis 2014) |
| Specular flicker | view-dependent highlights change faster than reprojection models | reactive masks / higher α on specular; variance clipping (Salvi 2016) |
| Banding on straight moving edges | aliasing transformed into temporal crawl | jitter sequence quality (Halton/PMJ), more history samples |
| Thin geometry vanishing / shimmer | subpixel features fail to appear in enough frames | negative LOD bias, mipmap continuity, or stop-loss: render thin parts thicker than a pixel |
| Blurring of fine detail | history averaging over many frames with moving content | sharpening pass, or clip history more aggressively when velocity is high |
| Fireflies / noisy reflections over time | high-variance shading averaged with clamps | variance clipping (mean ± γ·std of the 3×3 neighborhood) instead of hard clamps (Salvi 2016) |
| Catastrophic smear after a cut | history from the previous shot reused | reset history on cut; a cut is a hard invalidation event |
| Out-of-order seek corrupts the image | history is a frame N-1 contract | reset and rebuild, or replay - see 6.4 |

### 6.4 History policy for random access

Offline verification requests frames 0, 60, 119, 0, 60 (the Guide 02 B.11 replay test). TAA history cannot serve that request pattern. The policy table:

| Request pattern | History action |
| --- | --- |
| strictly sequential (interactive, or forward-only render) | normal TAA; reset on invalidation and cuts |
| forward seek within a shot | flush history (reprojection across the gap is wrong), rebuild over the next 2-4 frames, or render the gap quickly at low quality |
| backward seek or repeated frame | full reset; optionally replay a short history chain from a snapshot if one exists (Guide 01 §16.1a replay policy) |
| shuffled frames (verification) | TAA off; use subframe accumulation with spatial jitter - deterministic per frame (L1) |
| cut boundary | always reset; optionally crossfade the first 2-3 frames of the new shot if a stylistic softness is wanted |

Determinism contract. A TAA frame depends on frames before it, so a TAA render of frame N is reproducible only by replaying 0..N. State this in the manifest: the capture contract of Guide 03 (p. 14) pins “temporal-pass policy” explicitly, and the skill’s validator treats unreset stateful passes on seek as errors (V5.7 determinism spot-check).

#### Original Guide Page 29

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 28 -->

### 6.5 C. The mathematics: neighborhood and variance clipping

Karis (SIGGRAPH 2014, High-Quality Temporal Supersampling) clips the history to the axis-aligned bounding box (or a 3×5 minimum/maximum) of the current frame’s neighborhood in YCoCg space. Salvi (GDC 2016, An Excursion in Temporal Supersampling) refines it with a statistical bound:

history_clipped = clamp(history, mean − γ·σ, mean + γ·σ)    (mean, σ over the neighborhood; γ ≈ 1-2)

Hard box clipping removes fireflies but shaves legitimate HDR; variance clipping preserves them longer. Both are post-facto guards: the correct cure for ghosting is still rejection by velocity and depth, and the correct cure for a genuinely new surface is α → 1 for that pixel.

E. How to recognize errors

• Trails behind every mover: rejection missing or too weak; check that velocity and depth are actually bound (a black velocity texture produces exactly this).

• The whole image slowly swims on a static scene: jitter sequence repeating badly or history clipped too loosely; inspect with the scene frozen.

• First frame after launch is clean, then quality oscillates: history buffer aliasing with itself (ping-pong) - confirm the reset-on-resize contract.

• Verification harness fails on shuffled frames: expected; switch to accumulation or replay.

F. What to extract

• Sequential-only by construction; reset on seek, cut and invalidation.

• traa(color, depth, velocity, camera) on the node family; TAARenderPass only for static scenes on legacy.

• TAA fixes spatial aliasing with 1 sample/frame; it does not integrate exposure - combine with the shutter only via explicit K× sample multiplication.
