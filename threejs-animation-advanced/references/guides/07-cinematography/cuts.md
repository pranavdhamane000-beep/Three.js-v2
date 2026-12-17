[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Cuts, dissolves, camera switching and shot boundaries

**Guide 07** · Corrected PDF 18–20 · Original pages 22–24 · [Page map](../coverage.md)

> **Correction check.** Check sensor fit and shake decay against the audit. The workshop review identifies discrepancies between the shot sheets and the example scene. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Easing lanes, trauma decay and shot selection](study-motion.md)

**Related topics**  
[06 · clock](../06-motion/clock.md) · [06 · seeking](../06-motion/seeking.md) · [09 · frames](../09-rendering/frames.md) · [09 · TAA](../09-rendering/taa.md) · [07 · workshop](workshop.md) · [07 · workshop listing](workshop-listing.md) · [07 · continuity](continuity.md) · [08 · forest](../08-environments/forest.md) · [08 · forest listing](../08-environments/forest-listing.md) · [08 · placement](../08-environments/placement.md) · [08 · rain](../08-environments/rain.md)

---

#### Original Guide Page 22

### 4.6 Cuts, dissolves and multi-camera switching

Transitions are data. G01 §17.3 (att. p.5) defines transitionCuts(from, to, durationFrames, mode) with three modes this volume adopts: cut - a frame-exact switch, the default and 90% of all transitions; dissolve - a post-level crossfade of two render targets over durationFrames (12-24 frames at 30 fps = 0.4-0.8 s reads as "time passing"; shorter reads as a mistake); move - a bezier path between the two track states for the rare designed on-screen move between setups. Implementation contract: cuts resolve through the shot list with half-open ranges, so frame 191 renders shot A's last frame and frame 192 renders shot B's first frame with no shared frame and no gap (Section 4.7). Dissolves need two rendered images at one frame index - render both shots at the overlap frame and blend by u = (frame - start) / duration in a composite pass; because each shot is a pure function of the frame index, the overlap frames are exactly reproducible. Zoom and focus changes during any transition must call updateProjectionMatrix() before capture (and update cascade frustums if CSM shadows are in use - G03 C.6 | att. p.26).

Multi-camera is a named-track registry plus a shot list: { camera, startFrame, endFrame } entries; the renderer resolves the active camera per frame (G01 §17.3 | att. p.5). Keep tracks as data (paths + keys), not as hand-animated Object3Ds - data survives seeking and editing; hand animation does not. The active-camera switch is where timeline ownership leaks usually appear: the outgoing camera must not be updated by its track after its range ends, or a later seek to an earlier frame renders a camera already moved by a future shot (Section 4.7).

### 4.7 Shot boundaries, seeking and shared timeline ownership

G01 A.4 (att. p.10) states the boundary contracts this volume enforces. Half-open ranges: a shot owns \[start, start + frameCount); the resolver picks the shot with start ≤ frame &lt; end and passes local = frame - start to it; no state leaks at cuts because nothing outside the range mutates. Seekable camera changes: every camera channel is a pure function of the frame index - position from paths/keys, orientation from lookAt of an authored aim, roll from its curve, shake from seeded noise (4.4), fov from keys. There is no "camera state" that accumulates. Shared timeline ownership: exactly one stage may write each channel per frame (the ownership table of Section 1.5); adapters (GSAP or native lanes) apply after the authored-pose restore and never tween simulation-owned transforms - tween a kinematic goal instead (G01 A.4 problem table | att. p.10). Euler policy: for scalar hinges tween the unwrapped angle; for free rotation tween a scalar u and slerp between fixed normalized endpoint quaternions - never tween Euler components of a free rotation, which takes unmapped paths through orientation space. Discrete actions (visibility, callouts, material swaps) evaluate as predicates on the frame - callout.visible = local &gt;= 84 &amp;&amp; local &lt; 112 in the source listing (G02 B.7 | att. p.16) - not as onComplete callbacks, which seeking cannot replay. Disposal: kill adapter timelines and release proxies when a shot unloads; never clear a global timeline owned by another subsystem.

shot-resolver.mjs (half-open shot switching; author-written, unexecuted)

````js
// shots: array of shot descriptors (Section 2.5) with global [start, end).
// Returns the owning shot and local frame; throws outside coverage.
export function resolveShot(shots, frame) {
  if (!Number.isSafeInteger(frame) || frame < 0)
    throw new Error('bad frame: ' + frame);
  const shot = shots.find(s => frame >= s.start && frame < s.end);
  if (!shot) {
    const last = shots[shots.length - 1];
    if (frame === last.end) throw new Error('frame === last.end (exclusive): '
        + frame + '; frameCount is ' + last.end);
````

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 20 -->

#### Original Guide Page 23

````js
    throw new Error('no shot owns frame ' + frame);
  }
  return { shot, local: frame - shot.start };
}
// Cuts are implicit at boundaries. A dissolve of n frames starting at f:
//   render owner(f + i) and owner(f + i - n) and blend u = i / n, i in [0, n).
// Both images exist because every shot evaluates as a pure function of frame.
````

### 4.8 The shot choreography listing, adapted

The source pairing (G02 B.5-B.7 | att. pp.14-16 and listings pp.27-30) ships three files: advanced-shot.mjs (authored lanes for a 120-frame shot: camera cx/cy/cz, aim ax/ay/az, a gate hinge angle, and a key-light intensity, keyed at frames 0/72/119 with power2.inOut, sine.inOut and power3.out), advanced-gsap.mjs (validation, the pure easing-lane sampler using gsap.parseEase, a paused-timeline adapter seeking via

tl.totalTime(seconds, true) with suppressed events, and the appliers applyShot / slerpPose), and a call site that

samples lanes, applies them after pose reset, and evaluates discrete state (callout visibility in \[84, 112), opacity ramp over 8 frames) as frame predicates. Its "advanced patterns" table is retained in full: staggered motion generates key times at authoring time (f_i = base + i·delayFrames with stable ids); camera orbits tween unwrapped azimuth/radius/height then compute xz and lookAt; quaternion crossfades use normalize(slerp(qA, qB, u)) from frozen authored endpoints; material animation clamps scalar roughness/opacity/emissiveIntensity to valid ranges and clones shared materials; loop/repeat maps frame to local time analytically (local = f mod L; ping-pong p = f mod 2L, value = min(p, 2L - p)) with an explicit decision on whether the end key is duplicated at the boundary.

This volume's replacements: easing-lanes.mjs (4.2) re-implements the pure sampler without GSAP, byte-compatible in its data contract; the adapter below ports applyShot with the same semantics - camera position, aim (camera is root-level, aim is world-space), hinge rotation, clamped light intensity - plus the one-owner binding rule (G01 A.3 table | att. p.9): GSAP/lanes may animate numeric props, camera keys, aim targets, lighting and morph weights; constraints, IK and physics own their declared channels; camera/output is finalized last. If GSAP is used anyway, the adapter must (a) compile once at shot load, (b) tween only private proxy objects, (c) seek with totalTime(localFrame / fps, true) and suppressed events, (d) initialize by seeking to the end and rewinding to 0, and (e) pass the regression oracle: compare paused-timeline values against the pure sampler at frame 0, the final frame, every exact key, frames before/after keys, repeated and shuffled frames, tolerance 2e-5 (G02 B.6 runtime gate + G01 A.4 oracle | att. pp.9-10, 15). The source environment itself reports that the real-GSAP gate did not run ("the local environment did not load actual GSAP"), so the adapter is marked historical-unverified; the pure sampler is the accepted path.

apply-lanes.mjs (binding applier, ported from advanced-gsap.mjs applyShot | att. p.30; author-adapted, unexecu

````js
import * as THREE from 'three';
// values: Record<laneId, number> from compileEaseLanes(...)(localFrame).
// bindings: { camera, aim: THREE.Vector3, hinges: Map<id, Object3D>,
//             lights: Map<id, {Light, min}> }. One owner per property per stage.
export function applyLanes(values, { camera, aim, hinges = new Map(),
    lights = new Map(), cameraLanes = { x: 'cx', y: 'cy', z: 'cz',
      ax: 'ax', ay: 'ay', az: 'az' } } = {}) {
  camera.position.set(values[cameraLanes.x], values[cameraLanes.y],
                      values[cameraLanes.z]);
  aim.set(values[cameraLanes.ax], values[cameraLanes.ay],
          values[cameraLanes.az]);
````

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 21 -->

#### Original Guide Page 24

````js
  camera.lookAt(aim);                       // aim is world-space; camera at root
  for (const [id, obj] of hinges) {
    const v = values[id];
    if (v !== undefined) obj.rotation.y = v;      // scalar hinge: unwrapped rad
  }
  for (const [id, { light, min }] of lights) {
    const v = values[id];
    if (v !== undefined) light.intensity = Math.max(min, v);
  }
  camera.updateMatrixWorld(true);                 // before any capture
}
// Quaternion pose crossfade (G02 B.7): qa, qb are AUTHORED unit quaternions,
// never last-frame output. Three's slerp handles the hemisphere correction.
export function slerpPose(out, qa, qb, u) {
  return out.copy(qa).slerp(qb, THREE.MathUtils.clamp(u, 0, 1)).normalize();
}
````

WHY THE PURE SAMPLER IS THE DEFAULT A paused GSAP timeline carries hidden state (callback queue, repeat bookkeeping) that seeking may not fully reset, and the source test record says its runtime gate never executed. The pure sampler is a function of (descriptor, frame) - trivially seekable, serializable, and identical in interactive and offline modes. Use GSAP only as an authoring front-end that compiles DOWN to lanes, never as the runtime clock.
