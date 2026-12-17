[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Motion troubleshooting and visual acceptance

**Guide 06** · Corrected PDF 45–46 · Original pages 53–56 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[04 · diagnosis](../04-geometry/diagnosis.md) · [05 · diagnosis](../05-materials/diagnosis.md) · [07 · diagnosis](../07-cinematography/diagnosis.md) · [08 · diagnosis](../08-environments/diagnosis.md) · [09 · diagnosis](../09-rendering/diagnosis.md)

---

## 16   Error Recognition, Checks and Visual Judgment

### 16.1  A. Troubleshooting table

Symptoms are ordered by how often they appear in code-only character work. "Distinguish" names the observation that separates the listed causes; "remedy" points at the chapter that owns the fix.

| Symptom | Likely causes | Distinguish by | Remedy |
| --- | --- | --- | --- |
| Foot slides while planted | pelvis not synced to landings; foot target re-derived from drifting pelvis; float drift in phase arithmetic | mark the contact point on screen: if ring and shoe diverge, the lock is broken | world-space lock + fixFoot (C11.4, C14.5); check pelvis waypoints against landing events |

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 48 -->

#### Original Guide Page 54

| Symptom | Likely causes | Distinguish by | Remedy |
| --- | --- | --- | --- |
| Knee/elbow snaps 180 deg | pole vector absent or crossed the bend plane | log poleDir sign per frame | keep pole forward/backward constant (C7.2); clamp d |
| Knee pops 20+ deg between frames | target crossed reachable annulus | plot d(frame) against L1+L2 | clamp d, flag clamped, compensate pelvis (C7.2, C14.5) |
| Pose jumps at IK interval edges | IK weight not faded | plot weight curve | smoothstep fade 2-3 frames (C7.4) |
| Character snaps to bind pose after one-shot | LoopOnce without clampWhenFinished | happens exactly at clip end | clampWhenFinished = true (C6.2) |
| Different pixels after a seek | stateful system without snapshot (fades, Verlet, springs, hinge) | A1 shuffled-frame test | reset/replay policy (C2.6, C3.2, C9.4, C8.6) |
| setTime does nothing (pose frozen) | mixer.timeScale = 0 | inspect mixer.timeScale | timeScale = 1 (C3.2, verified \[3\]) |
| Mesh collapses inward | skin weights not normalized | sum 4 weights per vertex | normalizeSkinWeights() + V5.4 (C5.3) |
| Mesh glued to rest pose | bones posed before Skeleton built; re-bind after posing | check boneInverses at construction time | bind at rest only (C5.2) |
| Morph track does nothing | track name unbindable ('Node.morph') | console warning "wasn't found" | indexed influence track (C5.4, \[2\]) |
| Morph twice as strong | absolute deltas with morphTargetsRelative = true | compare influence 0 pose vs base | match the flag to the authored arrays (C5.4) |
| Door oscillates or drifts | closer damping too low; torque profile not eased | plot omega(t) | raise c; ease grip near target (C13.2) |
| Door angle jumps at the stop | elastic bounce or position clamp without velocity handling | check omega sign flip | inelastic impact: theta clamp + omega x -0.15 (C13.2) |
| Ball passes through floor | tunnelling at high speed | V5.6 probe | smaller dt / CCD / thicker collider (C8.6) |
| Resting bodies vibrate | dt too large for contact margins | AT-PH2 penetration check | dt = 1/120 or 1/240 (C8.6) |
| Vertical bob wrong (once per cycle) | used 1 osc instead of 2; amplitude too large | count bobs per stride | 2 oscillations per cycle, plus/minus 2 cm (C11.3, \[16\]) |
| Gaze robotic | eyes and head move together, no counter-rotation | step through frames 114-124 | eyes lead, head follows, 30 percent counter-rotation (C12.2) |
| Blink reads as a squint | closing and opening phases equal length | time closure vs opening | closure faster than opening (C12.3, \[17\]) |
| Quaternion flip mid-blend | hemisphere inconsistency between endpoints | dot(qA, qB) &lt; 0 | negate one endpoint before slerp (C4.5) |
| NaN in matrices during soak | non-finite key value or zero-length chain vector | validateClip + soakMixer | validate inputs; guard normalize of zero vectors (C6.3) |
| Camera roll flips on curved path | Frenet frames up-vector instability | roll flips near vertical tangent | fixed up-vector fallback + artistic roll curve (01 p. 56 / att. 6) |
| Numbers drift between runs | wall-clock input, Math.random, or engine re-init | grep for Date.now/random | seeded streams only (C2.3, C8.2) |

Table 16-1. Troubleshooting: symptom to cause to remedy.

### 16.2  B. Acceptance checks for this volume

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 49 -->

#### Original Guide Page 55

| ID | Check | Pass criterion | Source |
| --- | --- | --- | --- |
| A1 | shuffled/backward/repeated frame sampling equality | identical transforms and morphs | 01 p. 54 (att. 4); C3.2 |
| A2 | loop boundary + explicit-replay crossfade | no state leak | C3.2, C6 |
| A3 | physics snapshot/replay and event order | identical event sequence | C8.6 |
| A4 | same-backend render repeat | identical pixels | C8.2, C3.2 |
| V5.1 | track continuity at 4x fps sampling | no jump above maxSpeed x dt x 1.5 | 01 p. 69 (att. 12) |
| V5.2 | quaternion flip scan | dot &gt;= 0 after neighbourhood alignment | C5-C6 |
| V5.4 | skinning hygiene | weights sum 1 within 1e-4, no NaN, bones used, bind distances sane | C5.3 |
| V5.6 | physics stability | no spikes beyond maxV x 10, no tunnelling | C8.6 |
| AT-PH4 | rope integrity under gravity | final length within 2 percent, sag present | 02 p. 44 (att. 24) |
| AT-PH5 | cloth stretch | no constraint stretch above 5 percent after 300 steps | 02 p. 44 (att. 24) |
| EX-1 | contact lock (this volume) | planted foot world position constant within 5 mm across its interval | C14, C16.3 |
| EX-2 | grip coupling | hand-handle distance below 2 cm while grip &gt; 0.8 | C13-C14 |
| EX-3 | seek equality (this volume) | door state at frame N identical forward vs seek-replay (Table 14-3) | C14.6 |
| EX-4 | door C1 continuity | no angle jump except the inelastic stop impact | C13.2 |

Table 16-2. Acceptance checks to run during implementation (sources in parentheses).

### 16.3  C. What must be judged in motion

Stills cannot certify motion. Four judgments require playing the frames (or flipping between probe frames at speed): weight - does the pelvis look heavy enough (spacing, C4.3, plus bob amplitude C11.3); overlap - do arms/hair settle after the body stops (spring ladder, C9.3); contact - does any slide read through at full speed even when frame-pairs look identical (C16.3 recipe); effort - do face, breath and posture support the force the audience infers (C12, C14.5). The probe-frame set for this volume: 8 (mid-stance), 20 (toe-off), 44 (mid-cycle), 99 (final contact), 116 (gaze done), 138 (mid-reach), 146 (grasp), 168 (light door near stop), 185 (heavy door late pull), 200 (release). Render these ten frames for both door presets and read them as a strip.

Contact inspection recipe

1.  Enable the contact rings (C15.4) and the 0.5 m ground grid.

2.  Step frames within one contact interval (e.g. 33-53 for the right foot, second contact).

3.  Watch the gap between ring and foot: any visible growth is a slide - fix with fixFoot's pelvis compensation bounds (C14.5).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 50 -->

#### Original Guide Page 56

4.  Numerically: log foot world Y and XZ per frame during contact; assert Y constant within 5 mm and XZ drift below 1 cm over the interval (EX-1).

5.  Check the knee: flexion should peak during loading response and near toe-off, never flip sign (C11.4).
