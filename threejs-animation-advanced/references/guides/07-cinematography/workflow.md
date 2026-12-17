[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Directing workflow, timing and evaluation

**Guide 07** · Corrected PDF 2–7 · Original pages 4–8 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Original diagrams**  
[Figure 1.1 on p. 5](../../corrected-research-guides/.working/07-cinematography-and-direction-complete.pdf#page=5)

---

#### Original Guide Page 4

## Chapter 1 Using This Guide

This volume teaches an agent to direct - not merely render - a 3D animation sequence built with JavaScript and Three.js. It converts a natural-language brief into an audience question, a shot list, numerically specified camera and lighting setups, and a deterministic frame evaluator that renders every frame as a pure function of its frame index. The artistic decisions (what the audience should see, when, and why) receive the same rigor as the mathematics (field of view, focal-length equivalence, framing distances), because the two fail together: a perfectly rendered sequence with no directorial intent reads as a screensaver, and a beautifully written shot list that the camera evaluator cannot reproduce is fiction. Everything needed to use this volume - definitions, equations, algorithms, conventions and complete code - lives inside it; other guides in the series are cited for provenance and depth, never as prerequisites.

### 1.1 Scope, audience and evidence base

The intended reader is a programming-literate agent or engineer with baseline JavaScript knowledge and no prior film training. The volume assumes the shared contract of Section 1.4 (metres, radians, seconds, Y-up, frame-indexed time) and teaches three layers of material: the directorial method (Chapter 2, 7), the camera and lighting mathematics that make those decisions executable (Chapters 3-5), and the engineering discipline that keeps 3,600 rendered frames reproducible (Chapters 1, 4, 6, 9). Chapters 8 and 11 then compress the material into a worked example and a skill index that can be loaded on demand. Optical rendering quality (tone-mapping curves, volumetrics, path tracing) is handed off to Guide 09, and character body mechanics (walk-cycle construction, IK solvers) to Guide 06; this volume states only what is needed to stage and frame actors, not how to animate their joints convincingly.

The evidence base has three strata. First, the supplied research excerpts: Guide 01 (framework, revised edition) contributes the deterministic timeline contract and the corrected camera-framing algorithm (G01 §16-17, 21, 23.4, A.3-A.4 | att. pp.2-10); Guide 02 (implementation supplement) contributes the eased-lane shot compiler, the interaction and asset audit corrections, and the test fixture (G02 §3.6, 13.5, B.5-B.7 | att. pp.11-16); Guide 03 (visual production) contributes tone, atmosphere, numerical light rigs, the contact-sheet review and the frame-range choreography example (G03 pp.4-5, 16, 32-38 | att. pp.17-26). Second, the attached source listings advanced-shot.mjs, advanced-fixture.mjs and advanced-gsap.mjs (att. pp.27-30), which are treated as research evidence and re-implemented self-contained in Chapter 4. Third, primary internet sources - three.js r187 documentation and migration guides, Wikipedia optics and film-language articles, GDC talks, and published demo-plus-code pairs - each cited inline and listed with links in the bibliography. Where a claim could not be verified against a primary source it is marked as a convention or an unverified estimate, never presented as fact.

### 1.2 Task index

Use this table to route a user request to the sections that answer it. The section IDs are stable; an agent can load only the listed sections plus Chapter 1 for a given task. Triggers are phrased as realistic user requests.

| Trigger (user request) | Section | Required inputs | Prerequisites | Deliverable |
| --- | --- | --- | --- | --- |
| "Turn this brief into a shot list" | 2.1-2.6 | Brief text; output aspect; duration or target frame count | 1.4 contract | Shot descriptor list with frame ranges |

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 2 -->

#### Original Guide Page 5

| Trigger (user request) | Section | Required inputs | Prerequisites | Deliverable |
| --- | --- | --- | --- | --- |
| "Make the product fill the frame" | 3.4, 8.5 | Subject bounding box; fill fraction; camera fov | 3.1-3.3 | Camera distance and position, verified corners |
| "Match this focal length / lens look" | 3.2-3.3 | Sensor or fov convention; subject distance | 1.4 | fov + distance pair with matched-framing math |
| "Add a camera move (dolly, arc, crane)" | 4.1-4.5 | Narrative motive; path or endpoints; duration | 3.4 | Track descriptor + easing + aim/roll policy |
| "Put camera shake on the impact" | 4.4 | Impact frames; trauma amounts; seed | 1.4 | Seeded shake channels, deterministic |
| "Cut between cameras / crossfade shots" | 4.6-4.7 | Shot list with ranges; transition types | 4.2 | Frame-exact shot resolver + transition spec |
| "Light a studio / interior / night scene" | 5.1-5.3 | Mood words; subject radius; practical sources | 5.4 | Numeric rig (key/fill/ri m) + shadow plan |
| "The image looks flat / blown out" | 5.4, 9.1 | Rendered frames; exposure targets | 5.3 | Tone-map + exposure correction procedure |
| "Add labels / callouts on props" | 6.4 | Text strings; anchor points; font policy | 1.4 | CanvasTexture label module + placement |
| "Let me orbit / drag objects in preview" | 6.1-6.3 | Interactive mode flag | none | Isolated interaction layer (never in capture) |
| "Make sure cuts keep screen direction" | 7.1-7.3, 8.4 | Shot list; subject positions | 2.5 | Axis map + eyeline/con tinuity check list |
| "Direct my 12-second scene end to end" | 8.1-8.8 | Brief | 1-7 | Storyboard, shot sheets, evaluator, frames |
| "It flickers / jumps / rolls wrongly" | 9.1 | Symptom description or frames | relevant chapter | Cause table hit + targeted fix |
| "Ship the sequence" (QA and hand-off) | 6.5, 9.2 | Rendered set; manifest | all | Contact sheet + gate results + ledger |

Table 1.1 - Task index: request to section, inputs and deliverable

Figure 1.1 - The evaluation pipeline every shot ultimately runs through. Each stage reads only the outputs of earlier stages and the

integer frame index, so any frame can be rendered first, last, or repeatedly with identical results (contract from G01 §16.1/A.4 | att. pp.2, 9-10).

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 3 -->

#### Original Guide Page 6

### 1.3 Minimum complete workflow

A minimal path from brief to inspectable result - the workflow Chapter 8 executes in full - has eight steps. Each step produces an artifact the next step consumes, which is what makes the process debuggable when a rendered frame looks wrong.

1. Parse the brief into an audience question, a subject, dramatic beats and a point of view (Section 2.1).

Write these four lines down; every later disagreement is settled against them.

2. Build the shot list as shot descriptors (Section 2.5): one object per shot with frame range, camera pose or

path, lens (fovY), aim, focus intent, lighting intention and transition out. Endpoints are half-open: shot k owns frames \[start, end).

3. Build the set and actors procedurally - floor, walls, props, emissive practicals, a simple actor proxy

with enough animation to block the action (Section 8.2). No imported models.

4. Fit and verify every camera with the aspect-aware algorithm of Section 3.4, projecting all eight

bounding-box corners into NDC and asserting the fill contract before rendering anything.

5. Implement the deterministic evaluator (Section 1.5): evaluateAtFrame(frame) with the fixed stage

order, seeded streams, and the lane sampler of Section 4.2. Interactive preview and offline capture call the same function.

6. Render a contact sheet first (Section 6.5): one frame per shot at a declared timestamp, six-angle sheet

for hero assets, before committing to the full 360-frame run.

7. Run the full capture frame by frame with the shot resolver; log per-frame hashes for the deterministic

check of Section 9.2.

8. Review and repair against the symptom table in Section 9.1 and the continuity rules in Chapter 7;

re-render only affected ranges; close with the coverage and QA ledger.

### 1.4 The shared contract

Every guide in this series shares one authoring contract; this restates it locally because every algorithm in the volume depends on it. The world is right-handed, Y-up: +X right (east in plan views), +Y up, +Z toward the viewer (south in plan views). Units are metres, radians and seconds; angles in API strings (camera.lookAt arguments excepted) are radians, while camera fov is degrees because three.js declares it so \[6\]. A shot is defined by { width, height, fps, frameCount, seed }; output frame indices are integers in \[0, frameCount); shot boundaries are half-open ranges \[start, start + durationFrames) so adjacent shots never share a frame and no frame is skipped. Time is evaluated as t = frameIndex / fps, with a declared fractional offset (for example t + 0.5/fps) only when subframe sampling is explicitly requested; wall-clock sources - Date.now(), requestAnimationFrame deltas, sequential RNG draws - are banned from evaluation. Sampling is therefore independent of render speed: a 3-hour capture and a 3-minute preview produce identical frames.

Randomness comes from named seeded streams (for example mulberry32("shake") or hash-based coordinate noise), one name per consumer, so adding a consumer cannot perturb another stream; the shot seed plus stream names fully determines the run. Color is handled in linear space end-to-end with exactly one display-conversion owner: since r152 three.js enables ColorManagement by default and encodes to sRGB at output via renderer.outputColorSpace, or via OutputPass when a composer is used \[19\]\[11\]. The camera aspect must equal width/height of the declared output - mismatch is the most common cause of "framing is

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 4 -->

#### Original Guide Page 7

correct in preview but cropped in the video" (Section 9.1). Renderer scope: the strict route in this volume targets WebGLRenderer (three.js r187, npm three@0.187.0, published 2026-10-30 \[5\]) with GLSL where needed; WebGPURenderer with TSL is noted where it differs, with forceWebGL fallback when a WebGPU context is unavailable \[20\]. Resource ownership follows the dispose discipline of Section 6.3: every created geometry, material, texture and render target has exactly one owner module that disposes it.

### 1.5 Deterministic evaluation and channel ownership

The single most consequential correction inherited from Guide 01 concerns seeking animation: the earlier recommendation to freeze a mixer with mixer.timeScale = 0 and then call mixer.setTime(t) is wrong because setTime advances by the time scale - with timeScale 0 nothing moves \[9\]. The corrected contract keeps

timeScale = 1 and passes absolute seconds: mixer.setTime(frame / fps) (G01 §16.1a | att. p.2). setTime is

honest only for a simple, non-looping, clamped action sampled from a known rest pose; arbitrary jumps do not reset fades, loop counts or scheduled starts. For stateful effects the contract therefore offers two strategies: (a) reset and replay - restore the authored rest pose, recreate or reset action state, and replay scheduled events in integer fixed ticks up to the target frame; or (b) snapshot restore - capture a verified state snapshot (for example physics world transforms) and restore it before replaying to the target. Both make frame 247 renderable after frame 12 without rendering 13 through 246 first.

Evaluation order is fixed, because ownership disputes are resolved by stage order rather than by registration luck. One subsystem owns each channel: the timeline owns baseline transforms and clip sampling; eased lanes own camera pose numbers, aim targets, light intensities and morph weights (declared explicitly per binding, never eval() paths - G01 A.3 | att. p.9); constraints and simulation own IK and physics channels; the camera stage owns view and projection matrices; one final owner applies exposure. The stage order (Figure 1.1) is: reset authored state, sample timeline clips, apply lane values, update world transforms, apply constraints and simulation replay, evaluate emitters, finalize camera and lighting, update matrices, render (G01 A.4 | att. p.10). Offline capture runs the identical function; interaction is event-driven and must never be read inside it (Section 6.1).

evaluation-order.mjs (contract skeleton; author-written, unexecuted)

````js
// The single entry point used by BOTH the interactive loop and offline capture.
// Interactive mode snaps its wall-clock loop to the nearest integer frame index;
// offline capture calls it with ascending or arbitrary frames. Pure given (frame, scene).
export async function evaluateAtFrame(frame) {
  if (!Number.isSafeInteger(frame) || frame < 0) {
    throw new Error('frame must be a non-negative integer: ' + frame);
  }
  const shot = resolveShot(frame);            // half-open ranges, Section 4.7
  const local = frame - shot.startFrame;      // shots own local time
  resetAuthoredState();                       // rest pose, material baselines
  sampleFrameworkClips(local);                // mixer.timeScale = 1; setTime(local / fps)
  applyLanes(shot, local);                    // eased camera/aim/light values, Section 4.2
  updateWorldTransforms();                    // scene.updateMatrixWorld(true)
  applyConstraintsAndSimulationReplay(frame); // IK, physics snapshot/replay if owned
  evaluateEmitters(frame);                    // deterministic particles, Section 1.4
  finalizeCameraAndLights(shot, local);       // pose, aim, fov, exposure; last owner
  scene.updateMatrixWorld(true);              // matrices before render
  return renderFrame();                       // PNG data URL; await GPU upload
}
````

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 5 -->

#### Original Guide Page 8

### 1.6 Provenance and reading order

This volume consolidates three source guides, cited throughout as G01 (framework), G02 (implementation supplement) and G03 (visual production), always with original page and attachment page. The suggested reading order of the attachment for this subject is 03, 01, 02 - visual intent first, framework contracts second, executable details third - and Chapters 2, 3-4 and 1 follow the same logic. Corrections supersede originals: where a source corrects itself (camera fit in G01 §17.2 replacing the earlier G02 §3.6; mixer.timeScale in G01 §16.1a; TransformControls.getHelper() since r169 in G02 Table 14), this volume carries only the corrected version and marks the earlier form historical in the coverage ledger (Chapter 10). Release-specific claims were verified against r187 documentation and the migration guide in December 2026 \[5\]\[11\]; claims that could not be verified are labeled UNVERIFIED inline.
