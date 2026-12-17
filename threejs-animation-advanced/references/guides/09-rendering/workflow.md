[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Task selection, minimum workflow and conventions

**Guide 09** · Corrected PDF 3–5 · Original pages 5–7 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

#### Original Guide Page 5

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 4 -->

## Chapter 1. Task Index, Minimum Workflow and the Shared Contract

This guide is written for an LLM agent that produces realistic 3D animation video from a brief, using JavaScript and Three.js with no imported assets. It consolidates the temporal rendering, cinematic optics and framework-integration material of three earlier research guides (01 Framework, 02 Implementation, 03 Visual and GPU) into one self-contained reference, extends it with verified primary sources, and closes the remaining problem those guides left open: motion during exposure and stable reconstruction between frames. A future agent given only this PDF must be able to take a brief, choose an approach, implement the main example, identify likely visual errors and explain the corrections.

### 1.1 Task index: realistic user requests

Each row maps a request to the section that owns the technique, the inputs the request must pin down, the sections that must be read first, and the artifact the agent should deliver. When a brief under-specifies an input, use the default in the Decision defaults column of Section 1.3 and state the assumption in the reply.

| User request (typical phrasing) | Go to | Required inputs | Read first | Deliverable |
| --- | --- | --- | --- | --- |
| “Make the motion look filmic — 24 fps, like a movie camera.” | Ch. 3 (SHU TTER) | fps, shutter angle or speed | 1.3, 2.1 | Shutter schedule per frame plus render settings |
| “The fast pans strobe and judder when I export.” | Ch. 3.5, Ch. 11 | fps, object speeds px/frame, output codec | 2.1, 3.3 | Diagnosis (aliasing vs strobing) and sampling fix |
| “Add real motion blur, not a smear filter.” | Ch. 4 (ACCUM) | fps, angle, motion type, K budget | 3.1-3.3 | Subframe accumulation route, integrated |
| “Motion blur is too expensive; can we fake it well?” | Ch. 5 (VEL OCITY) | renderer profile, occlusion structure | 4.1, 4.4 | Velocity-buffer directional blur, limits stated |
| “The wheel spokes shimmer and crawl.” | Ch. 3.5, 6.1 | spoke rate, fps, texture detail | 2.1 | Aliasing audit plus temporal or AA remedy |
| “Everything is noisy when the camera moves.” | Ch. 6 (TAA) | renderer profile, seek policy | 5.1 | TRAA/TAA config or a no-history alternative |
| “Rack focus from the foreground to the wheel.” | Ch. 7 (OPTICS) | focal length, f-number, focus distances, sensor mm | 2.3 | Focus-distance lane plus CoC-verified DOF |
| “Bokeh looks wrong / edges glow / foreground bleeds.” | Ch. 7.5-7.6 | DOF route in use | 7.1-7.3 | Symptom-specific correction |
| “Render one hero shot with the path tracer.” | Ch. 8 (PATH) | SPP budget, still vs sequence | 2.6, 8.1 | Finite-SPP job with per-frame reset |
| “Path-traced video is too slow; cut the cost.” | Ch. 8.4 | per-frame seconds, resolution | 8.2 | Budget table and reduction plan |
| “Frames come out in the wrong order / encoder misses frames.” | Ch. 2.5 | capture route, queue capacity | 2.4 | Bounded ordered queue with backpressure |
| “Captured PNGs are upside down or the colors are washed out.” | Ch. 2.4 | readback path, tone-mapping config | 2.3 | Row-flip and single-display-transform fix |

#### Original Guide Page 6

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 5 -->

| User request (typical phrasing) | Go to | Required inputs | Read first | Deliverable |
| --- | --- | --- | --- | --- |
| “Re-rendering frame 60 gives different pixels.” | Ch. 2.2, 6.4 | evaluation contract, TAA state | 2.1 | Reproducibility audit with the L0-L2 ladder |
| “Seek backward and scrub the timeline.” | Ch. 4.5, 6.4 | state ownership list | 2.1 | Seeking/snapshot policy per subsystem |
| “Output an MP4 from the browser without FFmpeg.” | Ch. 2.5 | codec needs, browser target | 2.4 | WebCodecs + mediabunny route or FFmpeg fallback |
| “Portrait 1080×1920 render: half the image is black.” | Ch. 2.3, 11 | width/height, camera aspect | 1.3 | Aspect/even-dimension checks |
| “Ghost trails follow moving objects after a cut.” | Ch. 6.3-6.5 | history effect in use | 5.4 | History rejection/reset rules |
| “Build the worked wheel example end to end.” | Ch. 9-10 | shot brief (Section 9.1) | Ch. 1-3 | Reference implementation, all files |

### 1.2 Minimum complete workflow

The shortest safe path from a user’s brief to an inspectable result. Every chapter in this guide is an expansion of one of these steps; nothing in the worked example falls outside them.

1. Parse the brief into the shot contract. Extract width, height, fps, frameCount, seed, shutter angle, focus

plan, renderer profile and deliverable format (Section 1.3). Ask only for missing values that change the math; otherwise use the declared defaults and say so.

2. Choose the renderer profile. Default legacy-webgl (WebGLRenderer + EffectComposer). Use

node-webgpu only for the velocity/TAA node effects or the path tracer, and record the actual backend (Section 2.1).

3. Derive the timing model. exposure T = (angle/360)/fps; subframe times per frame from the stratified scheduler; confirm no window crosses a shot cut (Section 3.1-3.3).

4. Pick the temporal technique. Decision table in Section 3.6: accumulation for hero shots, velocity blur for

speed, TAA only when sequential playback is guaranteed, no history for arbitrary seeking.

5. Implement stateless evaluation. evaluateAtTime(t) as a pure function of absolute time; own every animated

channel explicitly (Section 4.3).

6. Wire the capture contract. Linear HDR accumulation, one final display transform, PNG bytes per frame in

order (Sections 2.3-2.5, 4.2).

7. Encode and QA. Bounded queue into FFmpeg or WebCodecs; verify count, dimensions, frame rate, and

review motion on a real display (Section 11).

### 1.3 The shared contract

The following conventions are repeated from the authoring contract shared by this volume’s companion guides. They are normative for all code in this guide; conflicts between a cited convention and this table resolve in favor of the table.

#### Original Guide Page 7

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 6 -->

| Item | Contract | Notes and defaults |
| --- | --- | --- |
| Units | metres, radians, seconds; right-handed, Y-up world | 1 scene unit = 1 m before selecting light distances; re-evaluate inverse-square sources when scaling a scene (Guide 01 A.1). |
| Shot definition | width, height, fps, frameCount, seed | Output frame indices are integers in \[0, frameCount). Frame time is frameIndex / fps. |
| Time evaluation | t = frameIndex / fps with declared fractional offset only for subframe sampling | No wall-clock, no accumulated dt, no Date.now() as a time source (Guide 01 §16.1a). |
| Sampling independence | sampling never depends on wall-clock rate | requestAnimationFrame may pace GPU work but never supplies scene time. |
| Randomness | named seeded streams; Math.random banned in generation paths | Derive subframe jitter from a stream seeded by hash(frame, k, streamName). |
| Color | scene-linear RGB until one final display transform | Exactly one owner applies exposure, tone curve and sRGB (Section 2.3). |
| Camera | aspect = width / height always matches output | Portrait and square jobs fail differently (Section 2.3). |
| Renderer requirements | manifest records requested and actual backend, versions, resolution, tone mapping, effects | Reject unapproved silent fallback (Guide 01 §2.3a). |
| Resource ownership | each subsystem owns its render targets, textures, passes; dispose on last release | No generic scene-traversal disposal (Guide 01 §23.2b). |
| Stateful effects | declared reset or snapshot-replay policy on seek | TAA history, physics and emitters must state their seek behavior (Sections 4.5, 6.4). |
| Deliverable | ordered PNG frames or a frame-accurate MP4/WebM with exact timestamps | MediaRecorder is rejected: it captures in real time and drops frames (Guide 01 §15.3). |

Terminology. Throughout this guide a subframe is a rendered sample inside one output frame’s exposure window; a sample without qualifier is one light-transport estimate (path tracing) or one spatial antialiasing position; a tap is one texture fetch of a post-process filter. The three budgets never substitute for one another (Section 3.4).
