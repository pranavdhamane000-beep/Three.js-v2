[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Exposure, shutter phase, stratified sampling and aliasing

**Guide 09** · Corrected PDF 11–13 · Original pages 13–16 · [Page map](../coverage.md)

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Stratified exposure and shutter timing](study-shutter.md)

**Original diagrams**  
[Figure 3-1 on p. 14](../../corrected-research-guides/.working/09-temporal-rendering-complete.pdf#page=14) · [Figure 3-2 on p. 15](../../corrected-research-guides/.working/09-temporal-rendering-complete.pdf#page=15)

**Related topics**  
[06 · physics](../06-motion/physics.md) · [06 · secondary motion](../06-motion/secondary-motion.md) · [06 · bounce](../06-motion/bounce.md) · [07 · movement](../07-cinematography/movement.md) · [07 · shake](../07-cinematography/shake.md) · [09 · velocity](velocity.md) · [09 · wheel](wheel.md) · [09 · wheel listing](wheel-listing.md) · [09 · TAA](taa.md)

---

## Chapter 3. Shutter Mathematics and Temporal Sampling

Motion blur is an integral over time. A film camera integrates light while its shutter is open; a renderer must do the same thing deliberately. This chapter derives the exposure window from frame rate and shutter angle, defines phase, weighting and sample times, handles boundaries (first frame, last frame, loops, cuts, time remapping), and separates the three sampling budgets that naive pipelines conflate.

A. When to choose this technique

Choose shutter-integrated temporal supersampling when the deliverable must read as filmed motion: fast pans, spinning objects, moving cameras, or any motion exceeding roughly 1.5 pixels per frame where strobing becomes visible. Alternatives: a velocity-buffer blur (Ch. 5) when render budget forbids K subframes; TAA (Ch. 6) for antialiasing rather than blur; no blur at all for stylized stop-motion looks. If the brief only says “cinematic”, start at 24 fps with a 180° centered shutter - the cinema default (RED Digital Cinema, RED 101: Shutter Angles). If the brief asks for “scientific strobe clarity” (sports analysis style), use 90° or a shorter angle. An underspecified brief therefore still has a safe default; state it.

### 3.1 C. Exposure duration from frame rate and angle

A rotary shutter is a disc that rotates once per frame; the open fraction of the disc is the shutter angle θ ∈ (0°, 720°\]. The exposure time per frame is the open fraction of the frame interval 1/fps:

T = (θ / 360°) × (1 / fps)    (θ = 180° → T = 1/(2·fps))

At 24 fps the cinema defaults are: 90° → T = 10.4167 ms (1/96 s); 180° → T = 20.8333 ms (1/48 s); 360° → T = 41.6667 ms (the full frame interval, 1/24 s). The 180°/24 fps pairing reproduces the familiar 1/48 s motion blur of cinema cameras (RED 101, Shutter Angles). Angles above 360° are possible in rendering (the shutter stays open longer than one frame) and are used for experimental smears; below about 45° the motion reads as crisp or strobing.

### 3.2 B. Shutter phase, weighting and interface

The exposure window’s position inside the frame interval is the phase φ, expressed as a fraction of the frame interval. A centered shutter (φ = 0) opens T/2 before the nominal frame time t_f and closes T/2 after it; a front-open shutter (φ = −0.5) opens exactly at t_f. Motion picture practice is centered; some game pipelines use front-open for latency. The window is:

open = t_f + φ/fps − T/2    close = open + T    with t_f = f / fps

The rendered frame estimates the exposure integral of the incoming radiance L(t) weighted by the shutter’s transmittance w(t):

#### Original Guide Page 14

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 13 -->

frame(f) = ∫ open→close  w(t) · L(t) dt  /  ∫ open→close w(t) dt

A physical leaf shutter is roughly a box (uniform w); a real rotary shutter has short ramp edges. Rendering almost always uses a normalized box (all weights 1/K) because the difference is sub-visible, but the weighted form is kept so a brief can ask for a soft-edged shutter: pass weights that sum to 1 (for example, a raised cosine across K samples) and every later stage, including the accumulator of Chapter 4, works unchanged.

### 3.3 D. Building the scheduler: strata, jitter and seeds

Discretize the integral with K samples. Stratified midpoint sampling divides the window into K equal strata of width T/K and evaluates at each stratum midpoint; this is the deterministic default of this guide. Adding seeded jitter u ∈ \[0,1) inside each stratum keeps the sample in its stratum (no clumping or gaps across frames) while breaking structured artifacts:

t_k = open + ((k + u_k) / K) · T,   u_k = 0.5 (midpoints) or u_k = rng_k ∈ \[0,1)

At 24 fps, 180°, K = 8: the window is 20.8333 ms wide, each stratum 2.6042 ms, and the midpoint offsets from t_f are ±1.302, ±3.906, ±6.510, ±9.115 ms - that is ±1/32, ±3/32, ±5/32, ±7/32 of a frame period. Seeds derive from a named stream: seed = hash(frameIndex, k, streamName) so that re-rendering one frame reproduces its own jitter while different frames decorrelate.

Figure 3-1. Centered exposure windows at 24 fps for 90°, 180° and 360° shutters, with the eight stratified sample times of the 180°

window for frame 100 (t_f = 4.1667 s; offsets ±1/32, ±3/32, ±5/32, ±7/32 frame).

### 3.4 Temporal samples are not spatial samples are not light samples

| Budget | What varies | Typical counts | Failure when starved |
| --- | --- | --- | --- |
| Temporal samples K | subframe time t_k inside the exposure | 4-16 | blur breaks into discrete ghost images (banding) |
| Spatial AA samples | pixel position (MSAA, jittered TAA, SSAA) | 2-8 | edge crawl and shimmer on static frames |

#### Original Guide Page 15

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 14 -->

| Budget | What varies | Typical counts | Failure when starved |
| --- | --- | --- | --- |
| Light transport samples | paths through the scene (path tracing SPP) | 16-1024 | noise that moves frame to frame (temporal fireflies) |

The three multiply when combined: K subframes × A spatial positions × N light samples is the total work per output frame. Halving noise needs four times the samples because the standard error of the mean of N independent samples falls as 1/√N; at the SPP presets of Guide 03 C.9 (draft 16-32, preview 64-128, production 256-512, hero 1024+), the relative standard error is 25% at 16, 12.5% at 64, 8.8% at 128, 4.4% at 512. Stratification improves this further: for smooth one-dimensional integrands, K strata reduce the variance of the mean by up to a factor near K² versus unstratified random sampling - the classical result of Mitchell (SIGGRAPH 1996, Consequences of Stratified Sampling in Graphics). This is why the shutter scheduler stratifies by default.

Figure 3-2. Standard error of the mean versus sample count (1/√N), with the path-tracing SPP presets of Guide 03 C.9 marked. Stratified

sampling (dashed) shifts the whole curve down for smooth integrands.

### 3.5 E. Convergence for fast motion and the aliasing audit

Motion that is fast relative to the sampling grid aliases in time exactly as fine texture aliases in space. The audit takes three numbers per moving feature: image velocity v_img in pixels per second (Ch. 9.2 shows the lens derivation), per-frame travel v_img/fps, and the feature’s own detail frequency (for a spoked wheel: spokes × revolutions per second). Rules that follow:

• Per-frame travel below \~0.5 px: temporal sampling is unnecessary; spend the budget on AA.

• Travel 0.5-2 px: TAA or K = 2-4 subframes are enough; strobing is not yet dominant.

• Travel above \~2 px: full shutter integration, K ≥ 4; a velocity blur is the cheaper alternative when K subframes

are unaffordable.

• A repeating feature whose pass frequency exceeds fps/2 aliases (the wagon-wheel illusion): at 24 fps, 8 spokes at 1 rev/s pass 8 Hz &lt; 12 Hz Nyquist and read correctly; at 2 rev/s they pass 16 Hz and appear to rotate backward. No amount of blur fixes a true temporal alias - reduce the rate, raise fps, or accept the effect as style.

#### Original Guide Page 16

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 15 -->

### 3.6 First and final frames, loops, cuts and time remapping

| Boundary | Rule | Why |
| --- | --- | --- |
| First frame (f = 0) | centered window clips at t = 0; evaluate strata that fall at t &lt; 0 with the loop pose of the final frame if the shot loops, otherwise clamp | a centered 180° shutter opens 10.4 ms before t = 0; the scene must define what is there |
| Final frame | window clips at the shot’s end exactly as at the start; normalize weights over surviving samples only | keeps exposure symmetric at both ends of the shot |
| Looping shots | map t to t mod (frameCount/fps) and evaluate the loop pose; the seam frame then matches the first frame’s exposure | a hard cut between identical poses still shows a one-frame exposure discontinuity - avoid cuts inside loop seams |
| Scene cuts | frame f belongs to exactly one shot; the exposure window is intersected with that shot’s \[start, end) interval; weights renormalize over the surviving strata | no output frame ever averages two shots; a real camera cannot expose across a cut either |
| Time remapping (slow motion, speed ramps) | define a monotonic map t_src = r(t); sample in output-frame space and evaluate the scene at r(t_k); never average across a non-monotonic r | subframe times must remain ordered in scene time or motion reverses inside one exposure |

Cut detection. The frame’s shot id must come from half-open frame ranges resolved before scheduling subframes (Guide 01 A.4: resolveShot with \[start, start+frameCount)). Every stateful effect - TAA history, physics, emitters - additionally resets at a cut boundary (Ch. 6.4).

F. What to extract

• T = (angle/360)/fps; window \[t_f + φ/fps − T/2, +T/2\]; default 180° centered.

• K strata, midpoint or seeded-jitter samples; seeds hash(frame, k, stream).

• Boundaries: clip to shot interval, renormalize weights, reset state at cuts; loop via modulo mapping.

• Three multiplicative budgets: temporal K, spatial A, light N; blur does not fix temporal aliasing.
