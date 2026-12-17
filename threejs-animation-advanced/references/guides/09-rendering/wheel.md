[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Wheel behind a post, blur, occlusion, focus and seeking

**Guide 09** · Corrected PDF 29–32 · Original pages 36–39 · [Page map](../coverage.md)

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Camera optics, projection and tracking](study-lens.md) · [Thin lens, focus pulls, budgets and history](study-focus.md)

**Related topics**  
[07 · lens](../07-cinematography/lens.md) · [07 · framing](../07-cinematography/framing.md) · [09 · optics](optics.md) · [09 · wheel listing](wheel-listing.md) · [09 · shutter](shutter.md) · [09 · velocity](velocity.md) · [09 · TAA](taa.md)

---

#### Original Guide Page 36

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 35 -->

## Chapter 9. Worked Example: The Wheel Behind the Post

The brief: a moving camera tracks a spinning, spoked wheel that briefly passes behind a foreground post. Delivery at 24 fps with a 180° centered shutter; a focus pull from the post to the wheel; deterministic re-render of any frame. This chapter computes every number of the shot from the contract, compares 90°, 180° and 360° shutters, and states what happens at occlusion, a hard cut and a backward seek. All numbers are produced by the verification script in Appendix A; the full implementation is Chapter 10.

### 9.1 The shot contract

| Parameter | Value | Derived consequence |
| --- | --- | --- |
| Output | 1920×1080, 24 fps, 60 frames | t_f = f/24 s; camera aspect 16:9 |
| Virtual sensor | 36×24 mm mapped to output | pitch 18.75 µm; 50 mm = 2666.67 px focal |
| Lens | 50 mm at f/2.8 | A = 17.857 mm aperture; H = 29.76 m at c_max = 0.03 mm |
| Shutter | 180° centered, K = 8 stratified subframes | T = 20.8333 ms (1/48 s) |
| Wheel | radius 0.5 m, 8 spokes, 1 rev/s, translating 3 m/s at Z = 6 m | rim 3.1416 m/s; 15°/frame; 45° spoke spacing |
| Post | 0.12 m wide, height 2.2 m, at Z = 3 m | subtends 106.7 px on screen |
| Focus pull | 3 m → 6 m over frames 12-60 (smoothstep) | post sharp first, wheel sharp last |
| Camera | static pass A; tracking pass B (pan 0.5 rad/s) | two blur regimes for teaching |

### 9.2 Exposure duration, subframe times and feature travel

Exposure duration. T = (180/360)/24 = 1/48 s = 20.8333 ms. The centered window for frame 100 (t_f = 4.166667 s) is \[4.156250, 4.177083\] s.

Eight stratified midpoint times. Each stratum is T/8 = 2.6042 ms wide; the sample offsets from t_f are −9.1146, −6.5104, −3.9062, −1.3021, +1.3021, +3.9062, +6.5104, +9.1146 ms - i.e. ±1/32, ±3/32, ±5/32, ±7/32 of a frame period. Concretely, t_0 = 4.166667 − 0.009115 = 4.157552 s. With seeded jitter, each offset gains u_k·T/8, u_k = rng(hash(f, k, 'shutter')).

Feature travel at the stated image velocity. The translating wheel hub moves at 3 m/s at 6 m; through the pinhole relation v_img = f_px·v/Z = 2666.67×3/6 = 1333.33 px/s = 55.56 px per frame interval. The visible blur during the exposure is v_img·T:

| Shutter angle | Exposure T (ms) | Wheel blur v_img·T (px) | Character |
| --- | --- | --- | --- |
| 90° | 10.4167 (1/96 s) | 13.89 | crisp, action/sports read; strobe risk rises |
| 180° | 20.8333 (1/48 s) | 27.78 | cinema default; smooth trails, subject still legible |

#### Original Guide Page 37

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 36 -->

| Shutter angle | Exposure T (ms) | Wheel blur v_img·T (px) | Character |
| --- | --- | --- | --- |
| 360° | 41.6667 (1/24 s) | 55.56 | maximum physical smear; spokes smear into a disc |

Tracking camera (pass B). Panning at ω = v/Z = 0.5 rad/s = 28.6°/s locks the hub (0 px/s), and every static object - the post at any depth - sweeps f_px·ω = 1333.33 px/s in the opposite direction. The lesson the numbers teach: tracking does not remove motion blur, it moves it from subject to background, at exactly the same 27.78 px for a 180° shutter. The post’s own 180° blur in pass B is 27.78 px.

Spoke aliasing audit. 8 spokes × 1 rev/s = 8 spoke-passes per second; Nyquist at 24 fps is 12 Hz, so this reads correctly (the wheel advances 15°/frame, pattern repeating every 3 frames). At 2 rev/s the spoke-pass rate is 16 Hz and the wheel appears to rotate backward - no blur setting fixes a true temporal alias; the fix is rate, fps, or style.

### 9.3 The occlusion event

The post’s shadow at the wheel’s depth is 0.12 m·6/3 = 0.24 m wide; the wheel center crosses it in 0.24/3 = 80 ms = 1.92 frames. Frame N of the crossing therefore has an exposure window in which the hub is behind the post for only part of the time: with the stratified 8 times, roughly 4 subframes see the hub and 4 see post - the temporal average is a partially transparent fade of the wheel through the post’s silhouette. This is physically what a film camera photographs and exactly what the accumulation route computes for free. The velocity route cannot: it blurs the current frame’s visible surfaces, so the emerging edge pops in over one frame. This is the decisive quality difference of Section 5.5, made concrete.

### 9.4 The numerical focus pull

| Frame | Focus s (m), smoothstep | Wheel CoC (px) | Note |
| --- | --- | --- | --- |
| 12 (pull start) | 3.000 | 8.07 | wheel fully defocused; post sharp |
| 24 | 3.469 | 5.88 |  |
| 36 (midpoint) | 4.500 | 2.68 | both slightly soft - the rack’s weak point |
| 48 | 5.531 | 0.68 |  |
| 60 (end) | 6.000 | 0.00 | wheel on the focal plane; post CoC now grows |

A linear pull would drop the wheel’s CoC by 0.332 px on its first frame - a visible rack “kick”; the smoothstep pull changes it by 0.021 px and eases in. The focus lane is evaluated per subframe (s(t_k)), so the accumulation route racks focus inside the exposure correctly - an operator mid-pull. DoF bookends: focus 3 m gives DoF 2.729-3.330 m (the post at 3 m is inside), focus 6 m gives 5.000-7.499 m (the wheel is inside); the hyperfocal 29.76 m is far beyond this shot.

### 9.5 Hard cut and backward seek

| Event | Behavior in the reference implementation |
| --- | --- |
| Hard cut (hypothetical: insert a cut at frame 30) | Frames belong to half-open shot intervals resolved before scheduling; the exposure window intersects the owning shot’s interval and weights renormalize. The first frame of shot 2 samples only shot-2 times. TAA history, if any, resets; the accumulator is already stateless. |

#### Original Guide Page 38

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 37 -->

| Event | Behavior in the reference implementation |
| --- | --- |
| Backward seek (re-render frame 33 after 59) | Exact by construction: evaluateAtTime(t) is pure; each frame’s PNG must byte-match on the same backend (L1). Any TAA/velocity history from the previous direction is discarded (Ch. 6.4 policy). |
| Repeated same frame | identical bytes; the shutter stream seeds by hash(seed, frame), so even jittered subframes reproduce. |
| Shuffled verification 0, 33, 59, 0 | all identical to their first render; this is the acceptance test of Guide 02 B.11 adapted to this volume. |

### 9.6 Code: the two routes for this shot

The native accumulation route (full listing in Chapter 10) drives the shot exactly as Figure 4-1:

shutterSampleTimes → evaluateAtTime → accumulator. The scheduler for this shot:

````js
shutter.mjs - scheduler excerpt (full listing in Ch. 10)
export function exposureSeconds({ fps, angle = 180 }) {
if (!Number.isFinite(fps) || fps <= 0) throw new Error('fps must be positive');
if (!Number.isFinite(angle) || angle <= 0 || angle > 720)
throw new Error('angle must be in (0, 720] degrees');
return (angle / 360) / fps;
}
 
export function shutterSampleTimes(f, { fps, angle = 180, phase = 0, K = 8,
jitter = true, rng = null }) {
if (!Number.isInteger(K) || K < 1) throw new Error('K must be a positive integer');
if (jitter && !rng) throw new Error('jitter requires a seeded rng stream');
const T = exposureSeconds({ fps, angle });
const open = f / fps + phase / fps - T / 2;
const times = [];
for (let k = 0; k < K; k++) {
const u = jitter ? rng() : 0.5; // stratified: stays inside stratum k
times.push(open + ((k + u) / K) * T);
}
return times;
}
````

The velocity-buffer alternative for pass B (tracking), node family, three lines of integration - the shutter angle enters as the velocity scale:

````js
velocity alternative - official node route with the shutter fraction applied
import { motionBlur } from 'three/addons/tsl/display/MotionBlur.js';
const scenePass = pass(scene, camera);
scenePass.setMRT(mrt({ output, velocity }));
const beauty = scenePass.getTextureNode('output');
const vel = scenePass.getTextureNode('velocity').mul(SHOT.angle / 360); // 180 deg -> 0.5
renderPipeline.outputNode = motionBlur(beauty, vel, 16);
````

The legacy equivalent is the VelocityPass of Section 5.6 with the same uShutterFraction = 0.5. At the occlusion frames the two routes visibly disagree; that disagreement is the acceptance criterion for choosing between them (Section 5.5).

### 9.7 Decision table: blur, shimmer, ghosting, noisy reflections

#### Original Guide Page 39

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 38 -->

| Symptom | Likely cause | Distinguishing test | Targeted remedy |
| --- | --- | --- | --- |
| Motion strobes (judder) | shutter too short or no blur; per-frame travel &gt; \~2 px with K=1 | freeze two consecutive frames side by side: hard displacement, no trail | 180° shutter; accumulation K ≥ 4 or velocity blur |
| Blur bands / multiple ghost images | K too low for the blur width | count distinct copies along the trail; ≈ blur_px / (travel/K) | raise K; enable in-stratum jitter; or switch to velocity route |
| Subject smeared though camera tracks | pan rate not matched to subject (v_img ≠ f·ω) | measure subject’s px/frame vs background’s opposite px/frame | re-derive pan ω = v/Z; background smear is then correct |
| Edges shimmer on static frames | spatial aliasing (no temporal component) | static camera + static scene still shimmers | MSAA/SMAA/FXAA or TAA (sequential); raise K with pixel jitter |
| Spokes crawl / reverse | temporal alias: spoke-pass rate &gt; fps/2 | compute spokes×rev/s vs fps/2 (8×1=8 &lt; 12 ok; 8×2=16 aliased) | lower spin rate, raise fps, or adopt as style; blur cannot fix |
| Ghost trails after movers | TAA history accepted on disocclusion, or velocity not reset | trail appears only on TAA route; vanishes with history reset | velocity/depth rejection + neighborhood clipping; reset on seek/cut |
| Noisy reflections flicker frame to frame | path SPP too low for glossy variance | compare N and 2N subframes: SE ∝ 1/√N | raise N (4× to halve), MIS on, enlarge emitters; avoid clamps |
| Background bleeds around sharp foreground | screen-space DOF leakage | defocused foreground halo aligned to silhouettes | depth-weighted taps, foreground dilation, or path-traced DOF |
