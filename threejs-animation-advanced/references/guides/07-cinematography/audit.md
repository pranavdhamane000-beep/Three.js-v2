[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Corrections, technical audit and verification limits

**Guide 07** · Corrected PDF 47–50 · [Page map](../coverage.md)

The checks and outcomes below are reported by the source authors. Check sensor fit and shake decay against the audit. The workshop review identifies discrepancies between the shot sheets and the example scene.

---

## Appendix A — Verified Corrections &amp; Technical Audit (Guide 07)

## Audit &amp; Technical Corrections: Guide 07 — Cinematography, Film Direction, Composition and Visual Storytelling

Target Manuscript: 07-cinematography-and-direction-complete.txt  (55 pages, 2,596 lines, targeting three@0.187.0  / WebGLRenderer )

Reference Inputs: 07-cinematography-and-direction-prompt.txt , six-guide-review.md , Guide 09 ( 09-temporal-rendering-complete.txt ), Guide 06 ( 06-motion-and-biomechanics-complete.txt ), Three.js PerspectiveCamera.js

Verified Helper Module: /working_dir/c_1610498360c32997/work/src/guide_07_cinematography.mjs ( node --check  &amp; runMathChecks()  passed)

## 1. Prompt Compliance &amp; Coverage Assessment

Guide 07 fulfills the structural, pedagogical, and coverage requirements of 07-cinematography-and-direction-prompt.txt :

- Required Source Coverage: All 10 assigned source ranges ( G01  pp. 56–57, 61–62, 64, 85–86; G02  pp. 13, 63–64, 74–76; G03  pp. 4–5, 16, 32–38) and all 3 source listings ( advanced-shot.mjs , advanced-fixture.mjs , advanced-gsap.mjs ) are integrated and mapped in Chapter 10 (pp. 50–51).

- Advanced Research Topics (1–6): Brief-to-shot-list derivation (Ch. 2), staging/composition/rule-of-thirds nuance (2.2–2.3), camera vs. lens separation &amp; matched framing (3.2–3.3), movement taxonomy, CatmullRomCurve3.getPointAt(u) , roll/aim/collision/visibility (Ch. 4), 180-degree rule &amp; edit repair (Ch. 7), and compact shot descriptor (2.5) are all present.

- Worked Examples: Primary 12 s / 30 fps / 360-frame five-shot Workshop sequence ( S1 – S5 , Ch. 8.1–8.8) plus secondary 8 s / 240-frame Wordless Product Reveal (Ch. 8.9).

- LLM Skill Format &amp; Three.js r187 / GSAP Policy: Task index (1.2), Skill Extraction Index (Ch. 11), TransformControls.getHelper()  (r169+), Object3D.dispose()  (r186+), SimplifyModifier.modify() async (r186+), PCFSoftShadowMap  deprecation (r182+), AgX  (r160+) / Neutral  (r162+) / OutputPass (r153+) are accurately documented. GSAP (3.13+ free for all uses) is properly treated as an optional authoring convenience behind a native GSAP-free lane compiler ( easing-lanes.mjs ).

## 2. Cinematography Math, Three.js PerspectiveCamera  &amp; Cross-Guide Audit

### 2.1 Sensor Gate vs. PerspectiveCamera  ( filmGauge , setFocalLength , getEffectiveFOV , filmOffset )

- Finding (Critical Reconciliation with Guide 09 &amp; Three.js PerspectiveCamera ):

- Guide 07 §3.2 (p. 13) converts fovY  to full-frame focal length via f = 12 mm / tan(fovY / 2) (assuming a 24 mm vertical gate height from a 3:2 36 × 24 mm  still frame) and Table 3.1 lists 50 mm -&gt; vFOV = 27.0°  ( 26.99° ).

- However, Three.js PerspectiveCamera  ( src/cameras/PerspectiveCamera.js ) defines:

- filmGauge = 35  (mm, default) — applied to the larger axis ( getFilmWidth() = filmGauge \* min(aspect, 1) , getFilmHeight() = filmGauge / max(aspect, 1) ).

<!-- •  •  •  •  •  •  •  •  -->

- setFocalLength(f)  sets fov = RAD2DEG \* 2 \* Math.atan(0.5 \* getFilmHeight() / f)  and calls updateProjectionMatrix() .

- getEffectiveFOV()  returns RAD2DEG \* 2 \* Math.atan(Math.tan(DEG2RAD \* 0.5 \* fov) / zoom) .

- filmOffset  shifts left += near \* filmOffset / getFilmWidth()  in updateProjectionMatrix() (unused/undocumented in Guide 07).

- Cross-check with Guide 09 ( six-guide-review.md  &amp; Guide 09 p. 30, 41–42): At 1920 × 1080 ( aspect = 16/9 ), a 50 mm  lens on a 36 mm  sensor width under horizontal fit ( filmGauge = 36 ) has getFilmHeight() = 36 / (16/9) = 20.25 mm  and vFOV = 2 \* atan(20.25 / 100) = 22.895° ( f_px = 1920 \* 50 / 36 = 2666.67 px ). With Three.js default filmGauge = 35 , getFilmHeight() = 19.6875 mm  and setFocalLength(50)  yields vFOV = 22.275° .

- Consequence: Calling camera.setFocalLength(48.7)  on a default PerspectiveCamera  at 16:9  will not produce Guide 07's S2 fovY = 27.7°  (it yields 22.85°  at filmGauge = 35 , or 23.49°  at filmGauge = 36 ). Conversely, S4  Composition B ( fovY = 22.9° , listed as 59.2 mm  under the 24 mm vertical gate) is literally a 50.0 mm  lens under 36 mm  horizontal fit ( 16:9 ).

- Correction: Document filmGauge , filmOffset , getEffectiveFOV() , getFilmHeight() , and setFocalLength()  explicitly in §3.1–3.2, and label f = 12 / tan(fovY / 2)  as 3:2 (24 mm vertical gate) equivalence while providing fovYFromFocalLength(..., { filmGaugeMm: 36, aspect: 16/9, fit: 'horizontal' })  to match Guide 09 and PerspectiveCamera.setFocalLength() .

### 2.2 Aspect-Aware Framing ( fitBoundsToFrame , §3.4)

- Verified: r = 1.25 m , fovY = 42° , aspect = 16/9 , fill = 0.85  -&gt; tanY = 0.3839 , tanX = 0.6824 , theta = 18.07° , d = 4.030 m .

- Minor Edge-Case Bug: fitBoundsToFrame  calls camera.lookAt(center)  without guarding against dir  parallel to camera.up

(0, 1, 0)  (top-down/bottom-up views), which causes a degenerate cross product in Matrix4.lookAt . Add the alternate-up fallback from §4.3.

### 2.3 Deterministic Trauma Shake ( camera-shake.mjs , §4.4)

- Bug Found (Double-Counted Decay &amp; Negative Bleed):

In lines 874–879:

````text
  for (const e of sorted) if (e.frame <= frame) {
    trauma = Math.min(1, trauma + e.add - decayPerSec * ((frame - e.frame) / fps));
  }
  trauma = Math.max(0, trauma);
````

1. For multiple events, subtracting decayPerSec \* ((frame - e.frame) / fps)  on each event double-counts decay over overlapping intervals.

2. Math.max(0, trauma)  is outside the loop, so an old event whose decay went negative subtracts from later events (e.g., Event 1 at f=10, add=0.5  and Event 2 at f=20, add=0.5  evaluated at f=50  yields -0.1667  instead of 0.0 ).

- Correction: Step event-by-event from prevFrame  to e.frame , clamping \[0, 1\]  at each event, then decay from the last event to frame  ( evaluateTraumaAtFrame  in guide_07_cinematography.mjs ).

### 2.4 Cross-Check with Guide 06 ( 06-motion-and-biomechanics-complete.txt )

- Guide 06 uses the identical shared contract (metres, radians, Y-up, camera.aspect = width / height , evaluateAtFrame  last-owner camera stage, power2.inOut  / sine.inOut  easing, unwrapped azimuth

<!-- •  •  •  •  •  •  •  •  •  •  •  -->

for camera orbits, and CatmullRomCurve3  + fixed-up roll policy). No mathematical contradictions exist between Guide 06 and Guide 07.

## 3. Workshop Five-Shot Sequence &amp; Secondary Example Corrections (Ch. 8)

### 3.1 Numerical Verification of Shots S1 – S5  (§8.3–8.4)

- 180-Degree Axis Cross Products ( AB × AC  in XZ): +2.690  ( S1 ), +0.950  ( S2 ), +0.795  ( S3 ), +1.885  ( S4 ), +2.690  ( S5 ). Verified exact — all positive, all cameras on one side of the actor (1.9, -0.35)  to lamp (3.0, -0.55)  axis.

- Distance &amp; Fill Checks:

- S1 : Guide reports D(door) = 4.73 m -&gt; fill 0.397  and D(stop) = 3.04 m -&gt; fill 0.617 . These are 2D XZ planar distances ( hypot(4.1, 2.35) = 4.725 m , hypot(-1.4, 2.7) = 3.041 m ). True 3D Euclidean distances to actor midpoint y = 0.875 m  are 4.79 m  ( fill 0.392 ) and 3.14 m  ( fill 0.598 ).

- S2 : D(head) = 1.70 m , fill(0.52 m) = 0.619  (\~ 0.62 ). Verified.

- S3 : D(switch) = 1.12 m  (table says 1.10 m ), fill(0.22 m) = 0.708  (\~ 0.72 ).

- S4 : D(actor) = 2.35 m  ( fill(1.05 m) = 0.620 ), D(aim) = 2.76 m . The push-in v.lerp(aim, 0.097 \* u)  moves D(aim)  from 2.76 -&gt; 2.50 m  (and D(actor)  from 2.35 -&gt; 2.10 m ).

- NDC Projection Discrepancies (§8.3 &amp; Table 8.5):

- Actual THREE.PerspectiveCamera  NDC x  values:

- S1 : head = -0.014 , lamp = +0.270  (Guide §8.3 claims lamp s = +0.841 ).

- S2 : head = -0.201 , lamp = +0.270  (Guide §8.3 claims head s = -0.149 , lamp s = +0.322 ).

- S4  (start): head = -0.231 , lamp = +0.166  (Guide §8.3 &amp; Table 8.5 claim head = -0.341 , lamp = +0.341 ).

- S3 : switch = (0.000, 0.000) , lamp shade (y=1.20) = (0.000, +2.349)  (above top of frame, as expected for a tight switch insert).

- Screen direction ( head  left of lamp ) holds in every shot, but the printed s  / NDC x  numbers in §8.3 and Table 8.5 should be updated to the exact projected values above.

### 3.2 Code &amp; Scene Bugs in workshop-scene.mjs , workshop-director.mjs , eval-frame.mjs

1. workshop-scene.mjs  — Solid North Wall Blocks window1  Shadow: window1  ( DirectionalLight , castShadow = true ) is placed at (-2.5, 2.6, -3.2)  outside the north wall ( z = -3.0 ), which is a solid BoxGeometry(8, 3, 0.2)  with castShadow = true . The wall blocks window1  completely. Fix: Cut a window opening in the north wall (matching the west door opening, which is also missing from the solid west wall at x = -4 ) or disable castShadow  on the north wall / place window1  inside the window aperture.

2. workshop-scene.mjs  — Shelf Placement: Shelf is placed at (2.9, 1.6, 1.9)  (south-east), contradicting §8.2 ("shelf on the north wall", z ≈ -2.85 ).

3. workshop-director.mjs  — Wrong armLift  Sign: w.arm.rotation.z = -vals.armLift  swings the downward-hanging arm ( arm.geometry.translate(0, -0.25, 0) ) toward -X  (away from the desk) instead of +X  toward the lamp switch at x = 3.0 . Fix: Use w.arm.rotation.z = +vals.armLift  (and add a subtle nose/gaze marker on head  so headYaw  is visually readable).

4. workshop-director.mjs  — rimPre  Channel Routing: rimPre  ramps 0 -&gt; 0.35  and is added to the cool window1.intensity  ( 0.8 + 0.35 \* vals.rimPre ), never returning to 0  in S4 / S5  (contradicting

<!-- •  •  •  •  •  •  •  •  •  •  •  •  •  -->

Table 8.3 "faint warm rim" and Table 8.5 "cool window fill held at 0.8"). Fix: Route rimPre  to a dedicated warm rim light (or shadeE  pre-glow) and ramp it back to 0  as lampI  turns on ( f214–222 ).

5. workshop-director.mjs  / eval-frame.mjs  — Minor Hygiene: Remove unused import { applyLanes } in workshop-director.mjs ; use pathToFileURL(process.argv\[1\]).href  in eval-frame.mjs  CLI guard.

### 3.3 Bugs in Secondary Example ( product-reveal.mjs , §8.9)

1. Crashes on validateLanes : keySweep  starts at f: 180  ( keys\[0\].f !== 0 ), which immediately throws Error('invalid lane')  in validateLanes() . Fix: Add { f: 0, v: 0 }  at key 0.

2. Per-Frame Recompilation &amp; Allocation: evaluateAtFrame  calls compileEaseLanes(LANES)(frame) and new THREE.PerspectiveCamera(...)  on every frame instead of once at setup.

3. Fill Math Mismatch: Text states "0.22 m tall fills 0.42 at D 0.66 m — computed via 0.22/(2\*0.66\*tan 18°) = 0.516 ". Actual value is 0.513  ( 0.5129 ), contradicting 0.42 .
