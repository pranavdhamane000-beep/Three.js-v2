[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Shot decisions, intent mapping and example

**Guide 07** · Corrected PDF 42–44 · Original pages 51–53 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

## Chapter 11 Skill Extraction Index

This chapter is the load-on-demand map: what an agent loads for a given intent, which functions to reuse, which decision rules apply, and how to recover from failure. Chapter 1 remains required reading for every task (the contract); everything else is a la carte. The reusable function inventory below is the stable API of this volume - signatures, inputs, outputs and ownership as listed in earlier chapters.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 49 -->

#### Original Guide Page 52

| User intent | Load chapters | Reusable functions / artifacts |
| --- | --- | --- |
| Brief to shot list | 1, 2 | Shot descriptor schema (2.5); decision rules Table 2.1 |
| Frame a subject exactly | 3 | fitBoundsToFrame (3.4); fill equation (3.1); frameCorners note (3.5) |
| Camera moves and transitions | 4 | easing-lanes (4.2); camera tracks + aim/roll (4.3); shot-resolver (4.7); applyLanes (4.8) |
| Camera shake | 4 | makeShake / fbm (4.4); trauma envelope Fig. 4.2 |
| Light a scene | 5 | Rig tables 5.1-5.2; makeRigBasis (5.2); calibration procedure (5.3); tone table 5.4 |
| Labels / preview tools | 6 | makeLabel (6.4); isolation contract (6.1); version notes (6.3) |
| Continuity check / repair | 7 | Side-check method (7.1, 8.3); repair ladder (7.3) |
| Direct a full sequence | 1-8 | Chapter 8 in full: shot sheets 8.4, color script 8.7, listings 8.8 |
| Debug a bad render | 9 | Tables 9.1-9.3; acceptance checks 9.2 |

Table 11.1 - Intent to load map

| Function | Section | Signature / contract summary |
| --- | --- | --- |
| compileEaseLanes | 4.2 | (lanes) -&gt; sample(frame:int) -&gt; Record. Validates whitelist eases; binary search; ease on destination key. No deps. |
| validateLanes | 4.2 | (lanes) -&gt; void &#124; throws. Unique ids, &gt;= 2 keys, f0 = 0, strictly increasing ints, finite values. |
| fitBoundsToFrame | 3.4 | (camera, box, {fill, dir, marginM}) -&gt; distance. Aspect-aware theta + d = r/sin(theta) + 8-corner NDC verification loop. |
| makeShake | 4.4 | ({seed, freq, decayPerSec, amps, fps, traumaEvents}) -&gt; evaluateShake(frame, basePos, baseQuat) -&gt; {pos, quat, amount, trauma}. Seeded fbm; frame-indexed decay. |
| applyLanes | 4.8 | (values, bindings) -&gt; void. One owner per channel; camera.lookAt of world aim; clamped lights; updateMatrixWorld(true) before capture. |
| slerpPose | 4.8 | (out, qa, qb, u) -&gt; out. Authored unit endpoints; clamp u; normalize. |
| resolveShot | 4.7 | (shots, frame) -&gt; {shot, local}. Half-open ranges; throws with boundary diagnostics. |
| makeLabel | 6.4 | (text, opts) -&gt; {mesh, dispose}. CanvasTexture, measured width, sRGB colorSpace, renderOrder 10. |
| makeRigBasis | 5.2 | (camera, center) -&gt; {rigPoint(x, y, z, R), basis}. Frozen at shot setup unless deliberately camera-linked. |
| createDirector / evaluateAtFrame | 8.8 | () -&gt; {evaluateAtFrame(frame:int) -&gt; {shot, camera, scene}, dispose}. Stage order of 1.5; pure per frame. |

Table 11.2 - Reusable function inventory (all author-written listings; unexecuted as stated)

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 50 -->

#### Original Guide Page 53

### 11.1 Decision-rule digest

The volume's conditional rules, compressed for retrieval. Fill problems: solve distance first, fov second, and verify with eight projected corners. Lens language: convert millimetres through a declared gate or not at all. Position vs lens: matched framing keeps f/D constant; the background reads compressed at long f and deep at short f. Movement: pick the verb from the beat (Table 4.1), author speed as easing on arc-length u, roll as a separate curve. Transitions: cut by default; dissolve 12-24 frames for ellipsis; move only when the move is the meaning. Continuity: keep all setups on one side of the axis; repair with insert, neutral, or re-stage - never in the renderer. Lighting: motivate the key, measure the ratio, one tone-mapping owner, fit shadows before resizing them. Determinism: t = frame/fps, named seeds, half-open ranges, predicates over callbacks, one evaluator for preview and capture. When a rule and the brief disagree, the brief wins - and the deviation is recorded in the shot descriptor note field.

### 11.2 Sample task with expected decision sequence

Task: "Direct a 6-second, 24 fps, 16:9 sequence: dawn light slowly crosses a ceramic mug on a windowsill; end on a hand entering to lift it. No dialogue." Expected decision sequence, as this volume trains it: (1) parse the brief (2.1): audience question "will this ordinary moment feel precious?"; beats = light crosses (silent), hand enters, lift begins; POV objective-close; revealing action = the hand. (2) Choose the archetype: observational-product hybrid - locked camera, motion comes from light, not the camera (2.4). (3) Shot list (2.5): S1 \[0, 72) locked MCU of the mug, rim from the rising sun lane (light ramp 12-60); S2 \[72, 120) insert of the shadow edge crawling across the glaze (rack of the same camera, no cut - reframe policy "stay"); S3 \[120, 144) hand enters frame-left toward look room right; cut out as fingers close. Total 144 frames = 6.00 s at 24 fps. (4) Camera numbers (3.1): mug 0.095 m tall, fill 0.5 -&gt; D = 0.095/(2·0.5·tan(fovY/2)); pick fovY 30° -&gt; D = 0.354 m; near 0.05. (5) Light rig (5.2): window-side key = DirectionalLight animating azimuth as the "sun lane"; fill = hemisphere 0.25; no practicals. (6) Evaluator (4.2, 4.7): three lanes (sunAz, shadowRack, handX), predicates for hand visibility, half-open ranges, seed 11. (7) Continuity (7.1): single axis mug-hand; hand enters from look-room side (frame-left) to match the shadow's travel direction. (8) Acceptance (9.2): boundary frames 71/72 and 119/120; hash log; motion review of the ramp feel - stills cannot judge the dawn. An agent that produces this sequence of artifacts - and can say which rule justified each - has internalized the volume.
