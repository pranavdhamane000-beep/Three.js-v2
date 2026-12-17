[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Timeline, mixer seeking, replay and GSAP

**Guide 06** · Corrected PDF 7–9 · Original pages 11–13 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[06 · clock](clock.md) · [07 · cuts](../07-cinematography/cuts.md) · [09 · frames](../09-rendering/frames.md) · [09 · TAA](../09-rendering/taa.md)

---

## 3   Timeline, Seeking and Replay

### 3.1  A. When to choose what

Every animated shot needs one clock. The decision is only about which sampling mechanism each channel uses: (a) an AnimationMixer over authored clips - choose when motion is pose-to-pose and must blend; (b) direct track sampling with a fresh mixer - choose for tests and single clamped one-shots (it is not a blending engine, 01 p. 54 / att. 4); (c) procedural evaluation - choose when the pose is a formula of time (gait, look-at, springs); (d) an external tween library through a lane adapter - choose only as an authoring convenience, with a pure sampler as the oracle (A.3, 01 p. 85 / att. 14). A brief that says only "animate this" defaults to (c) procedural + (a) a single looping clip, because it is the easiest to keep deterministic.

### 3.2  B. The mixer contract, verified against r187

Three facts, all verified in the r187 source, drive the contract. First, update(deltaTime) multiplies its argument by this.timeScale as its first statement \[3\]. Second, setTime(time) zeroes the mixer clock and every action clock, then calls update(time) \[3\] - so setTime advances by time x timeScale, and with mixer.timeScale = 0 it freezes at zero: the pose never advances. Third, setTime does not reset per-action state beyond the time fields - loop counts already consumed, fades in progress, enabled/paused flags and scheduled starts all persist \[3\]. This is exactly the correction 16.1a makes to the older "mixer.timeScale = 0; mixer.setTime(t)" recipe: absolute seeking requires timeScale = 1, and even then it is only sufficient for a correctly initialized simple action (01 p. 54 / att. 4).

The two-line absolute-seek pattern (01 p. 54 / att. 4, verified semantics \[3\])

````text
mixer.timeScale = 1;              // setTime advances by time * timeScale
mixer.setTime(frame / fps);        // zero clocks, update(time) once
````

For everything beyond a simple looping clip - crossfades mid-flight, scheduled starts, repeat states - the safe policy is explicit: recreate or reset the action state, replay scheduled events in integer ticks, or restore a verified snapshot (01 p. 54 / att. 4). In this volume's example (C14) the shot avoids native fades entirely: blend weights are formulas of frame index evaluated in stage 3, which makes seeks trivial.

### 3.3  C. sampleClipAtFrame: a fresh-mixer reference

The reference sampler below is carried over from 01 core.mjs (att. 36) because it encodes the contract precisely: a fresh mixer per call, one non-looping clamped clip, caller restores the rest pose and owns disposal. Its published test evidence: on a known 2-second position track sampled at frames 30, 0, 60 and 15 the values are 5, 0, 10 and 2.5 (01 p. 54 / att. 4) - i.e. value = frame/fps x rate, order-independent. Evidence status: recorded in the source guide; not re-executed for this manuscript.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 6 -->

#### Original Guide Page 12

sampleClipAtFrame (from 01 core.mjs / att. 36, quoted with attribution)

````js
// Simple deterministic track sampler. The caller initializes independent
// mixer/actions once and restores the rest pose before each new sample.
export function sampleClipAtFrame(T, root, clip, frame, fps) {
  if (!Number.isInteger(frame) || frame < 0 || !Number.isFinite(fps) || fps <= 0) {
    throw new Error('Invalid frame or fps');
  }
  const mixer = new T.AnimationMixer(root);
  const action = mixer.clipAction(clip);
  action.setLoop(T.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();
  mixer.timeScale = 1;                              // 16.1a correction
  mixer.setTime(Math.min(frame / fps, clip.duration));
  return mixer;  // caller owns disposal
}
````

### 3.4  D. Acceptance A1-A4 (seek determinism)

| Check | Procedure | Pass criterion |
| --- | --- | --- |
| A1 | Sample the same clip at forward, backward, repeated and shuffled frame requests | identical transforms/morphs each time (bitwise on one machine; tolerance across hardware) |
| A2 | Exercise loop boundaries and explicit-replay crossfades | no state leak across the boundary; fades reproducible from the reset state |
| A3 | Physics snapshot/replay and collision event order | event sequence identical under replay; contact order stable |
| A4 | Render repeat checks in a fixed backend | identical pixels in the same backend; no cross-hardware bitwise guarantee |

Table 3-1. Seek acceptance checks (01 p. 54 / att. 4). Evidence: defined in source; harness carried into C16.2.

### 3.5  E. GSAP as an optional authoring adapter

Guide 01 A.3 (att. 14) and Guide 02 B.5-B.7 (att. 29-31) define a disciplined adapter, retained here because its ideas transfer even without GSAP: lanes - serializable data, one per binding, each lane starting at frame 0 with strictly increasing integer keys, finite scalars and explicit ease names (the ease belongs to the destination key); a pure sampler compiled once from the lane data using gsap.parseEase, which writes no scene state; and a paused timeline adapter that tweens private scalar proxies and is seeked with timeline.totalTime(localFrame / fps, true) - the second argument suppresses events (default false for totalTime; seek() defaults to true) \[24\]. The adapter never tweens live scene state, never uses callbacks as animation, and is initialized by seeking to the end and rewinding to 0 so first-sample values are exact (B.6, att. 30).

Test evidence retained (02 gsap-real-test.mjs / att. 40): the runtime gate compares the paused timeline against the pure sampler at frames \[119, 0, 36, 72, 84, 1, 119, 36, 36, 0, 60, 120\] - note the duplicates, reverse order and one out-of-range frame - with tolerance 2e-5 per channel. The source record states GSAP was not actually loaded in that environment: the test must be run after dependency install, and if it fails the pure sampler wins while the adapter is debugged (B.6 / att. 30). This volume treats GSAP as optional; the native path needs none of it - Chapter 4 builds the same easing math directly into tracks.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 7 -->

#### Original Guide Page 13

### 3.6  F. Backward seek recovery, worked numerically

The worked example (C14.6) walks through a concrete case: the shot is at frame 120, the door hinge is mid-swing with angle 0.42 rad and angular velocity +1.9 rad/s, and the next request is frame 60. The recovery sequence is: restore baseline (stage 1), re-sample clips at t = 2.0 s (stage 2), re-evaluate drivers (stage 3), then for stage 5 choose replay from the nearest checkpoint behind frame 60 (snapshot taken at frame 0 and every 60 simulation ticks), fast-forwarding deterministically. Because the simulation is a pure function of the step sequence, the restored frame-60 state equals the state that forward playback produced - Table 14-6 shows the values. The same discipline applies to springs (store (x, v) pairs, C9.4) and to Verlet particles (store (x, x_prev) pairs, C9.2).
