[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Motion task mapping and decision sequence

**Guide 06** · Corrected PDF 46–47 · Original pages 56–57 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

## 17   Skill Extraction Index

### 17.1  A. Intent to chapter map

| Intent | Chapter | Reusable functions / files | Decision rule + recovery |
| --- | --- | --- | --- |
| Deterministic shot skeleton | C2, C3 | evaluateAtFrame(frame); conventions.mjs (FPS, hash32) | always; recovery: reset/replay policy table (C2.6) |
| Walk cycle with contacts | C11, C15-1 | createGait().pelvis/footState/armSwing; applyLegIK; fixFoot | derive numbers from speed + cadence; sliding -&gt; C16 row 1 |
| Two-bone reach/point | C7.2 | solveTwoBone, aimBone, applyTwoBone | limbs only; unreachable -&gt; clamp + body shift; pole flip -&gt; C16 row 2 |
| Long-chain reach/drag | C7.3 | fabrik(chain, target, {iterations, pole, limits}) | 3+ segments; curl-up -&gt; switch solver or shorten chain |
| Skinned code figure | C5, C15-2 | autoSkin, bindRig, buildFigure | rest pose before Skeleton; collapse -&gt; normalize weights |
| Face morphs + blinks + gaze | C12, C15-3 | addSphereMorph; faceEvaluate, applyFace | clamped additive AU gains; conflicts -&gt; priority order |
| Blending clips | C6 | buildClip, blendWalkRun, additiveLayer, validateClip | one-shots need clamp; cadence mismatch -&gt; warp |
| Door / lever machines | C13, C15-4 | createDoor (+ DOOR_PRESETS) | 1-DOF only; engine for stacking; drift -&gt; raise c |
| Rope / cloth / flag | C9.2 | createRope, buoyantForce | Verlet only; snapshot (x, x_prev) pairs for seeks |
| Follow-through / settling | C4.4, C9.3 | springStep({w0, zeta, dt}); expSmooth | zeta 1 for aims, 0.6-0.8 for tissue; no overshoot on machinery |
| Impacts and bounces | C8.4, C15-6 | impulse rule dv = -(1+e)(v.n)n; createBounce | start e = 0.15; tunnelling -&gt; dt/CCD/collider |
| Engine physics | C8.2-8.3 | createSimulation/stepTo + Rapier API | stacking/ballistics only; pin version; snapshot for seeks |
| Verify before delivery | C16 | Tables 16-1, 16-2; probe-frame set | run EX checks + ten probe frames per preset |

Table 17-1. Skill extraction index: user intent to reusable functions and rules.

### 17.2  B. Sample task with expected decision sequence

Task: "A code-built figure walks 3 m, stops at a cabinet, glances at the drawer, pulls it open, glances down into it. 30 fps, deterministic." Expected sequence of decisions:

1.  Contract: shot = {1920, 1080, 30, frameCount: derived, seed}; evaluateAtFrame as the only entry (C2, C3).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 51 -->

#### Original Guide Page 57

2.  Figure: buildFigure at H = 1.75 with four face morphs (C5, C15-2); drawer handle height \~0.9 m = comfortable pull height (C10.2).

3.  Locomotion: createGait speed 1.3 m/s, cadence 105 -&gt; cycle 34 frames; stop with the last-step compression (ADV table), feet frozen by C11.4 (C15-1).

4.  Gaze: saccade 2-3 frames to the handle, head follows over 9; eyes track the drawer as it opens (C12.2, C15-3).

5.  Reach: right arm two-bone IK, weight faded at \[reachStart, +6\]; grip closes 6 frames (C7.2, C13.3).

6.  Drawer = 1-DOF prismatic joint: reuse the hinge pattern with translation: I -&gt; effective mass m, tau -&gt; force F, closer -&gt; friction slide; stop impact at full extension (C13.2 model transposes directly).

7.  Weight shift: pelvis counter-shift bounded 0.08 m via the fixFoot compensation path (C14.5).

8.  Checks: EX-1 contact lock, EX-2 grip, EX-3 seek equality on the drawer state, ten probe frames incl. glance and full-extension (C16).

### 17.3  C. Loading rules for agents

• Load C2 (contract) plus the chapters named by Table 1-1 for the task; C14-C15 only when a character +

prop interaction is in scope.

• Never re-implement a function this guide defines; reuse the listed signature so acceptance checks apply

unchanged.

• Any new easing name, morph channel or physics parameter must pass the corresponding validator before use

(C4.3, C5.4, C8.6).

• If a claim here contradicts observed behaviour in a newer three.js release, re-verify against that version's

source and record the correction locally (C18 documents the verification method used here).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 52 -->
