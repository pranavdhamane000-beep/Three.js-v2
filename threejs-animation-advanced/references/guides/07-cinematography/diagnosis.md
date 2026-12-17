[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Visual troubleshooting and acceptance checks

**Guide 07** · Corrected PDF 38–40 · Original pages 46–49 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[04 · diagnosis](../04-geometry/diagnosis.md) · [05 · diagnosis](../05-materials/diagnosis.md) · [06 · diagnosis](../06-motion/diagnosis.md) · [08 · diagnosis](../08-environments/diagnosis.md) · [09 · diagnosis](../09-rendering/diagnosis.md)

---

## Chapter 9 Troubleshooting and Acceptance

This chapter closes the loop from symptom to cause to fix. The tables connect visible failures to their most likely mechanisms, a way to distinguish look-alike causes, and the targeted remedy in this volume's section numbering. They are written for the agent reviewing its own render: check numerically first (the assertions of Chapters 3-4 usually pinpoint the cause), visually second. Every claimed behavior here is either carried from the sources or is a direct consequence of the three.js contracts verified in Chapter 1; no new test outcomes are claimed.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 44 -->

#### Original Guide Page 47

### 9.1 Symptom tables

| Symptom | Likely causes (distinguish by) | Correction (section) |
| --- | --- | --- |
| Subject clipped at frame edge despite a fit | Aspect mismatch vs fill solved on wrong axis (re-run the NDC corner check; it fails exactly at the clipped corners) | fitBoundsToFrame after EVERY fov/aspect change; keep the corner assertion in the shot acceptance (3.4, 3.6) |
| Framing correct in preview, cropped in video | camera.aspect != width/height; devicePixelRatio applied twice (compare renderer size vs canvas backing store) | aspect = width/height exactly; renderer.setSize(w, h, false); one resize owner (1.4, 3.1) |
| Subject noticeably wrong size | Fill computed horizontally on a vertical fov; subject anchor not the visual centroid (measure NDC y of head vs torso) | fill = h/(2 D tan(fovY/2)) with fovY (3.1); re-solve D first, fov second (3.3) |
| One-frame camera jump at a cut | Shared or skipped boundary frame (inclusive ranges); two writers on the camera stage (log which system wrote position that frame) | Half-open \[start, end) and the resolver test at boundaries (4.7); one camera owner (1.5) |
| Camera drifts off aim over a long shot | Preview damping (1 - exp(-k dt)) leaked into offline evaluation (check for state variables in the camera path) | Offline uses exact tracking or authored targetPath; damping is preview-only (4.3) |
| Sudden 180-degree roll mid-move | Frenet frames on a straight/inflected segment (roll flips at the inflection) | Fixed-up basis + explicit roll(t) curve; parallel transport for real curves (4.3) |
| Shake differs between runs | Math.random in the offset path; trauma decay integrated per-render instead of per-frame (print trauma(frame) twice) | Seeded fbm streams; trauma evaluated from frame index (4.4) |
| NaN rotation or snap near vertical aim | Up vector parallel to view direction (the degenerate fix in lookAt) | Alternate up / clamp polar angle; test near-vertical poses explicitly (4.3, G02 B.1) |
| Objects vanish only during capture | Interaction or controls still enabled and moving things; stale boundingSphere culling (console: three culling warnings) | Capture mode disables listeners; assert none enabled (6.1); refresh bounds after moving geometry (3.6) |
| Move feels mechanical despite good path | Uniform-t sampling through bends (speed varies); easing applied to t not u (print &#124;delta position&#124; per frame) | getPointAt arc-length + ease u (4.2); shape speed with easing only (4.5) |

Table 9.1 - Camera and framing symptoms

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 45 -->

#### Original Guide Page 48

| Symptom | Likely causes (distinguish by) | Correction (section) |
| --- | --- | --- |
| Image flat and gray | No tone mapping on linear output; exposure never calibrated (read the gray card: linear 0.18 should display \~0.461) | Pick one curve (5.4); run the calibration procedure (5.3) |
| Blown or double-processed highlights | Two tone-mapping owners (renderer + composer OutputPass); saturated texture treated as linear | One owner only (5.4); verify texture colorSpace; fix color space, never light strength (5.5) |
| Practical lamp does not light the room | Only the emissive material is set (emissive does not illuminate); spotlight outside shade cone | Parent a real light inside the visible source; ramp both channels (5.1, 8.2) |
| Key/fill ratio not as authored | Ratios guessed, not measured (both lights on simultaneously) | Contribution passes with the calibration card; 4:1 = 2 stops (5.3) |
| Shadow acne / detached contacts / shimmer | Bias vs map density confusion (see the diagnostic sequences) | Table 5.3 sequences; fit frustum first, bias last (5.5) |
| Room reads "black metal" at night | Environment multiplier 0 or missing fill; albedo too dark | Env 0.05-0.25 + practicals per the night rig row (5.2) |
| Cut feels confusing / actor swaps sides | Axis crossed; eyeline vs look room mismatch (review the pair frames) | Side-check the shot list; repair ladder of 7.3; inserts reset geography (7.1) |
| Lamp stays screen-left in one shot | Camera on the wrong side of the actor-lamp axis (cross product sign flips) | Keep all setups on one side or use a sanctioned crossing (7.1, 8.3) |

Table 9.2 - Light, color and continuity symptoms

| Symptom | Likely causes (distinguish by) | Correction (section) |
| --- | --- | --- |
| Same frame differs between runs | Wall-clock anywhere in evaluation (Date.now, rAF delta, sequential RNG) | t = frame/fps only; named seeded streams (1.4); re-run the hash log (9.2) |
| Backward seek renders wrong pose | Mixer fades/loop state not reset; physics integrated forward only | Reset+replay or snapshot restore (1.5); fixed-tick replay for events |
| GSAP path drifts from the pure sampler | Timeline hidden state (callbacks, repeat bookkeeping) | Pure sampler default; oracle at keys/boundaries, tolerance 2e-5 (4.8) |
| Contact sheet disagrees with final render | Different evaluation path for preview vs capture (two evaluators) | One evaluateAtFrame for both (1.5); sheets rendered through it (6.5) |
| Missing frames in delivery | Inclusive-range bug dropped one frame per cut (5 cuts -&gt; 5 missing frames) | frameCount files with indices \[0, frameCount); manifest audit (6.5, VQ5) |
| Memory grows across repeated jobs | Undisposed render targets, PMREMs, cloned materials (renderer.info.memory climbing) | Owner-module disposal incl. Object3D.dispose (r186+) and PMREMGenerator.dispose (6.3) |

Table 9.3 - Determinism and delivery symptoms

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 46 -->

#### Original Guide Page 49

### 9.2 Acceptance checks

Numerical acceptance runs before visual review and is cheap: (a) boundary frames - evaluate the last frame of every shot and the first of the next (191/192, 263/264, 311/312 for the workshop) and assert the resolver returns the right owners with no shared frame; (b) key frames - evaluate every lane key frame plus one frame before and after, comparing against the math oracle v = a + (b - a)·ease(u) with tolerance 2e-5 (the G01 A.4 regression oracle, att. p.10); (c) fill assertions - the subject anchor's NDC stays within the declared fill for every frame of the shot (Section 3.6); (d) determinism - re-render frames 0, mid, last before and after the batch and compare decoded pixel hashes on a pinned environment (VQ4); (e) delivery - exactly frameCount frames, indices \[0, frameCount), dimensions and fps matching the manifest (VQ5).

Visual acceptance then reviews the instruments of Section 6.5: the six-angle sheet for the set and hero props, the per-shot sheet with continuity pairs (last frame of k beside first frame of k+1), and the gates VQ1-VQ6 (Table 6.1). Some qualities are only judgeable in motion and must be reviewed from played frames, never stills: easing feel (does the push-in breathe or lurch), cut timing (does the action bridge), rack-focus readability (does attention actually move), shake intensity (trauma 0.3 vs 0.6 is invisible in stills), and rhythm (shot-length pattern against the beat list). Log these five as named review outcomes per sequence; they are the artistic equivalent of the hash log, and the coverage ledger (Chapter 10) expects them alongside it.
