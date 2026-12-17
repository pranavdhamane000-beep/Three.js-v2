[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Intent mapping and decision rules

**Guide 09** · Corrected PDF 44–46 · Original pages 50–52 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

## Chapter 13. Skill Extraction Index

The final retrieval layer: user intent to chapter, reusable functions, dependencies, decision rules and failure recovery. Chapters are written to be loadable on demand - an agent can read Chapters 1-3 plus one technique chapter and execute a task without the rest.

### 13.1 Intent map

| User intent | Chapter | Reusable functions / files | Dependencies | Failure recovery |
| --- | --- | --- | --- | --- |
| Filmic motion blur | 3, 4, 9, 10 | shutter.mjs, TemporalAccumulator (accumulate.mjs), renderFrame | three core + EffectCompo ser/OutputPass | Ch. 11 symptom table; TQ1-TQ3 gates |
| Cheap blur at fixed cost | 5 | VelocityPass (legacy), mrt(velocity)+motionBlur (node) | three core or three/webgpu + tsl | occlusion/transparency limits 5.4; shutter fraction scale |
| Antialias a moving interactive view | 6 | traa() (node), TAARenderPass (static only) | three/webgpu + tsl addons | reset policy 6.4; ghosting catalog 6.3 |
| Depth of field / rack focus | 7, 9.4 | focusDistanceAt, CoC formulas, BokehPass calibration | three addons BokehPass or path-webgpu | leakage fixes 7.4; pull easing 7.5 |
| Hero path-traced shot with motion | 8 | finite-SPP job pattern (8.3), budgets (8.4) | three-gpu-pathtracer 0.0.31 + three-mesh-bvh 0.10.1 | deadline = failure; counts.min &gt;= N; reset rules |
| Deterministic video export | 2, 10.4 | capture.mjs, frame-queue.mjs, encode.mjs | FFmpeg or mediabunny (WebCodecs) | queue failure propagation; ffprobe gate |
| Re-render / scrub / verify frames | 2.2, 4.5, 6.4 | pure evaluateAtTime pattern | none | ownership audit 4.5; history reset 6.4 |
| Diagnose an artifact | 11 | TQ gates; motion review protocol | none | 11.1 symptom table (distinguishing tests) |

### 13.2 Conditional rules

• IF per-frame travel &gt; \~2 px AND hero quality THEN accumulate (K ≥ 4); ELSE velocity blur; IF travel &lt; 0.5

px THEN no temporal sampling.

• IF frames may be requested out of order THEN stateless accumulation; no TAA history, no progressive

accumulation spanning frames.

#### Original Guide Page 51

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 50 -->

• IF a cut falls inside a frame’s exposure THEN clip the window to the owning shot and renormalize weights;

never average two shots.

• IF tone mapping exists anywhere before the final OutputPass THEN remove it - linear until one display

transform.

• IF screen-space DOF is used THEN calibrate focus units against a measured distance and expect foreground leakage on silhouettes.

• IF path tracing THEN verify convergence by reported sample counts (min ≥ N, finished = 1), never by dispatch counts; a timeout fails the frame.

• IF the camera tracks the subject THEN the background must smear (f·ω px/s) - that is correct, not a bug; only subject smear indicates a tracking mismatch.

• IF spokes or repeating detail crawl backward THEN compute the pass rate vs fps/2 before touching any blur setting.

• IF WebGPU is requested THEN verify the actual backend and reject silent WebGL fallback; manifest the backend, versions and settings.

### 13.3 Sample task with the expected decision sequence

Task. “Give me a 6-second 24 fps cinematic shot: a chrome wheel spins fast behind a metal fence post while the camera pans to follow it; rack focus from the post to the wheel; output MP4.”

1. Contract. width/height unspecified → default 1920×1080 (state assumption); 24 fps; frameCount = 144; shutter unspecified → 180° centered (cinematic brief); K = 8 (hero).

2. Profile. No path-tracing request → legacy-webgl default; manifest it.

3. Timing. T = 1/48 s; stratified times per frame; no cuts in the shot, so no clipping logic fires - but the code path stays enabled.

4. Motion audit. Hub at \~1333 px/s → 27.8 px blur at 180° (acceptable subject legibility); spoke-pass rate 8 Hz &lt; 12 Hz Nyquist → OK at 1 rev/s; the brief says “spins fast”, so cap the spin at 1 rev/s or warn that 2 rev/s aliases.

5. Technique. Hero quality + occlusion (post) → accumulation route, not velocity blur (Section 5.5 decision).

6. Optics. Rack focus is a smoothstep lane 3 m → 6 m (Ch. 9.4 numbers apply directly); BokehPass with

calibrated focus; aperture sampled once per output frame (screen-space route) with the limitation stated.

7. Capture. PNG bytes per frame through runBounded + streamPNG; ffprobe gate; MP4 with faststart.

8. Verification. TQ1-TQ6; motion review: trail at 0.25× playback, occlusion fade at the crossing, bokeh

continuity through the pull, re-render of frames 0, 33, 143 byte-equal.

9. Expected result. The wheel’s rim and spokes streak 27.8 px at 180° with the hub crisp under tracking; the

post smears opposite the pan; focus lands on the wheel as the CoC column of Table 9-1 predicts.

#### Original Guide Page 52

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 51 -->

### 13.4 On-demand chapter loading

| If the task needs... | Load (in order) |
| --- | --- |
| only the contract and defaults | 1 |
| blur or strobe fixes | 1 → 3 → 11 → (4 or 5) |
| determinism/seeking problems | 1 → 2.2 → 4.5 → 6.4 |
| DOF or focus pulls | 1 → 7 → 9.4 |
| path tracing | 1 → 2.6 → 8 |
| the full worked implementation | 1-3 → 4 → 9 → 10 |
| delivery/encoding only | 1 → 2.4-2.5 |
| provenance or a source dispute | 12 |
