[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Corrections, technical audit and verification limits

**Guide 06** · Corrected PDF 52–56 · [Page map](../coverage.md)

The checks and outcomes below are reported by the source authors. The early door listing uses a single torque during replay. The correction evaluates the historical input at every physics tick. The two interfaces differ. The audit also covers locomotion and contact.

---

## Appendix A — Verified Corrections &amp; Technical Audit (Guide 06)

## Guide 06 Audit &amp; Technical Corrections Report

Target: 06-motion-and-biomechanics-complete.txt  (Complete Guide 06 — Professional Motion Design, Physics, Biomechanics and Character Animation, 62 pp.)

Compared Against: 06-motion-and-biomechanics-prompt.txt  (original research prompt) and six-guide-review.md  (prior static review)

Three.js Target Verified: three@0.187.0  (r187)

Corrected Module: /working_dir/c_1610498360c32997/work/src/guide_06_door_physics.mjs

## 1. Comparison Against Original Research Prompt

Guide 06 satisfies the structural and pedagogical requirements of 06-motion-and-biomechanics-prompt.txt :

- Format &amp; Structure: Includes the Task Index (Table 1-1), Minimum Workflow (1.2), Shared Contract (Ch. 2), 6-facet A–F  unit structure across Chapters 3–13, Worked Example (Ch. 14), File Map &amp; Listings (Ch. 15), Troubleshooting &amp; Acceptance Checks (Ch. 16), Skill Extraction Index (Ch. 17), Coverage Ledger (Ch. 18), and linked Bibliography (Ch. 19).

- Source Coverage: All assigned excerpts ( 01  pp. 19, 53–60, 68–70, 85–86; 02  pp. 34–38, 43–47, 55–57, 74–76; 03  pp. 38, 40; core.mjs , advanced-gsap.mjs , advanced-shot.mjs , gsap-real-test.mjs ) are mapped in Table 18-1.

- Evidence Discipline: Distinguishes Verified , Author-written, unexecuted , and Assumption  labels, and cites primary biomechanics/graphics sources (Drillis &amp; Contini, Perry/RLA, Aristidou &amp; Lasenby, Fiedler, Kwon et al., Freedman, FACS).

- Editorial Review Gap: The prompt's Final Manuscript Review required walking through the main worked example on paper from brief to output and eliminating broken or inconsistent code. Several unexecuted listings in Chapters 6, 9, 14, and 15 contain runtime crashes, coordinate-space mismatches, and physics replay bugs documented below.

## 2. Primary Known Issue: Door Physics Replay (pp. 49, 51, 52)

### 2.1 Root Cause in Guide 06

In example-door.mjs  (pp. 51–52, lines 2306–2317 &amp; 2378–2381) and hinge.mjs  (p. 49, lines 2187– 2226):

1. Constant-Torque Replay Bug: evaluateAtFrame(frame)  calls door.reset() , evaluates grip  and pullTorque(frame) once at the requested output frame, calls door.setHandTorque(...) , and then runs door.stepTo(frame / FPS)  from t = 0 .

- At frame 152, pullTorque(152) = 19.5 N·m  is applied constantly from t = 0  (frame 0) through frame 152 (5.07 s), slamming the door open before the character even walks up to it.

- At frame 188, pullTorque(188) = 0 , so 0 N·m  is applied from t = 0  to frame 188, leaving theta = 0  and erasing the entire swing.

<!-- •  •  •  •  •  •  -->

- At frame 200, grip(200) = 0 , so theta = 0  again.

2. Mechanical Limit &amp; Collision Defects in hinge.mjs :

- Missing closed-side jamb stop ( theta &lt;= 0 ): the closer spring -closerK \* theta  and negative omega drive the door into negative angles through the frame.

- At s.theta &gt;= STOP , s.omega \*= -0.15  runs unconditionally without checking s.omega &gt; 0 , which flips an already-rebounding negative omega  back to positive.

- No latch resistance/unlatch threshold ( theta = 0 ).

- example-door.mjs  hardcodes rHandle: 0.78  and F \* 0.78  even for the heavy  preset ( width = 0.90 , where width - 0.07 = 0.83 m ), and worldHandle  uses localX = 0.05  while knob.position  uses 0.06 .

### 2.2 Complete Fix Implemented

Implemented in /working_dir/c_1610498360c32997/work/src/guide_06_door_physics.mjs :

- Per-Tick Historical Force Evaluation: Each fixed tick k  evaluates evaluateHand(k \* dt, s)  at the historical simulation time tTick = k \* dt  ( defaultGripAtTime , defaultPullForceAtTime  with power3.out  ramp over 147..152  and smooth01  ease-off over 180..188 , scaled by grip coupling and rHandle ).

- Fixed-Timestep Semi-Implicit Euler: PHYSICS_HZ = 120 , FIXED_DT = 1/120  (4 ticks per 30 fps frame). Updates omega += alpha \* dt  then theta += omega \* dt  with I = (1/3) \* mass \* width^2 .

- Mechanical Limits, Latch &amp; Collision Response: Models latch hold/break ( latchBreakTorque ), inelastic open stop ( theta &gt;= stopRad , omega &gt; 0 -&gt; -omega \* restitution ), and closed jamb stop / re-latch ( theta &lt;= 0 ).

- Deterministic Forward &amp; Backward Seeking: seekToFrame(frame)  and stepTo(tAbs)  restore the nearest periodic snapshot checkpoint ( checkpointInterval = 60  ticks = 15 frames, falling back to tick 0 ) and replay tick-by-tick to the exact target tick.

### 2.3 Node Verification Results (In-Order vs. Shuffled)

Verified with Node v18.20.4  comparing \[140, 152, 180, 188, 200\]  in-order against \[200, 140, 188, 152, 180\]  and \[188, 200, 152, 180, 140\] . All states ( tick , simT , theta , omega , alpha , tauHand , grip , force , latched , stopT , unlatchT ) matched bit-for-bit across every seek order:

| Frame | Light (I = 2.89 kg·m²) | Heavy (I = 10.80 kg·m²) | Physical Check |
| --- | --- | --- | --- |
| 140 | 0.000°, ω = 0.0000 rad/s, latched = true | 0.000°, ω = 0.0000 rad/s, latched = true | Door at rest before grasp |
| 152 | 3.170°, ω = +0.7990 rad/s, F = 25.00 N | 0.907°, ω = +0.2290 rad/s, F = 25.00 N | Smooth onset during ramp |
| 180 | 75.000°, ω = -0.0071 rad/s, F = 25.00 N | 56.940°, ω = +1.7863 rad/s, F = 25.00 N | Light hit stop; heavy still opening |
| 188 | 74.997°, ω = -0.0035 rad/s, F = 0.07 N | 73.526°, ω = -0.2797 rad/s, F = 0.07 N | Accumulated motion preserved |
| 200 | 73.906°, ω = -0.0879 rad/s, grip = 0.000 | 66.745°, ω = -0.3102 rad/s, grip = 0.000 | Released; closer spring returns door |

<!-- •  •  •  •  •  •  •  •  •  -->

## 3. Subsystem-by-Subsystem Technical Audit &amp; Corrections

### 3.1 Foot Planting &amp; Root Motion ( locomotion.mjs , example-door.mjs )

1. Double Pelvis Height Offset (Critical): rig.mjs  places the pelvis  bone at (0, 0.9275, 0)  inside fig.group . However, example-door.mjs  passes start: \[0, 0.9275, -0.42\]  to createGait , and sets fig.group.position.copy(pel) . This places the pelvis at y = 1.855 m  (floating 0.9275 m  above ground), making every leg IK target ( ankleY = 0.0683 m ) unreachable on every frame.

- Correction: Pass start: \[0, 0, -0.42\]  (or subtract D.hipY  from pel.y  so fig.group.position.y = bob  only).

2. const hipWorld  Reassignment Crash (Critical, pp. 42, 46): In fixFoot() , const hipWorld = hip.getWorldPosition(...)  is reassigned inside if (solve.clamped)  ( hipWorld = hip.getWorldPosition(...) ), throwing TypeError: Assignment to constant variable  in ESM strict mode.

- Correction: Declare let hipWorld = ... .

3. Missing Initial Right-Foot Contact ( locomotion.mjs , p. 45): EVENTS  starts at frame = 17  ( L ), with the first 'R'  event at frame = 33 . Because footState()  checks if (u0 &lt; contactFrames &amp;&amp; mine.length &gt; 0) , mine  is empty for 'R'  on frames 0..19 , causing the right foot to report planted: false  and pitch: +15°  during \[0, 20)  despite Table 14-2 specifying R contacts \[0, 20) .

- Correction: Seed EVENTS  with { side: 'R', frame: 0, c: 0 }  (or handle frame &lt; contactFrames  for 'R'  as planted at start ).

4. Leg Pole Vector Degeneracy ( locomotion.mjs , pp. 42, 46): const pole = lockedPos.clone(); pole.y += 1.0;  places the pole straight up along +Y  (nearly collinear with the vertical leg axis), collapsing poleDir  and triggering solveTwoBone 's fallback (0, 0, 1) . Since fig.group.rotation.y = Math.PI / 2  faces +X , (0, 0, 1)  bends the knees sideways to the character's left.

- Correction: Place the pole forward in character facing space ( +X  world / +Z  local): pole = hipWorld + forward \* 0.5 + (0, -0.3, 0) .

### 3.2 Pelvis Compensation &amp; Balance / Weight Transfer

- fixFoot()  mutates fig.group.position  independently per leg. During double support ( 0..10% , 50..60% ), shifting fig.group  to satisfy the second foot pulls the first planted foot off its world lock.

- Correction: Compute the shared pelvis clamp across both planted feet before running applyTwoBone , or re-solve the contralateral planted leg after shifting fig.group .

- Tables 14-2 and 14-4 specify a pelvis counter-shift ( 3 cm  light, 6–8 cm  heavy) and shoulder drop during the pull ( 147..188 ), which are absent from example-door.mjs .

- Correction: Apply a stage-3/stage-5 pelvis offset opposite the pull vector scaled by grip \* (doorPreset === 'heavy' ? 0.07 : 0.03)  before fixFoot()  solves the stance legs.

### 3.3 IK Singularities &amp; Joint Limits ( ik.mjs , CCDIKSolver )

- r187 CCDIKSolver  Verification: Verified against Three.js docs ( three/addons/animation/ CCDIKSolver.js ): expects SkinnedMesh  and { target, effector, links: \[{ index, limitation, rotationMin, rotationMax, enabled }\], iteration, minAngle, maxAngle, blendFactor } .

- solveTwoBone  Edge Case: If targetPos  equals rootPos  ( d === 0 ), _v2.copy(dFull).normalize() yields (0, 0, 0) , producing a NaN-free but undefined axis . Guard d &lt; eps  by defaulting axis  to (0, -1, 0) .

<!-- •  •  •  •  •  •  •  •  •  •  -->

- Arm Pole Vector ( example-door.mjs , p. 51): pole = new THREE.Vector3(target.x, target.y - 0.4, target.z - 0.5)  pulls the elbow toward -Z  (right/outward) rather than -X  (behind the character). Set pole = new THREE.Vector3(shoulderW.x - 0.4, shoulderW.y - 0.3, shoulderW.z - 0.2) .

- Unenforced Joint Limits: Table 10-2 specifies flexion/extension limits ( 170°  shoulder, 145°  elbow, 110°  hip, 130°  knee, ±25°  ankle), and C7.4 mandates clamping after the solve, but no clamping function is implemented or called in ik.mjs  or locomotion.mjs .

### 3.4 Skin Weights &amp; Rig Hierarchy ( rig.mjs )

1. Head Bone Excluded from Skeleton (Critical, pp. 47–48): segments  includes pelvis , chest , neck , and the 12 limb bones ( 15  bones total), omitting head ! Consequently, the head capsule is skinned to neck , head  is not in skeleton.bones , and fig.bones.head.rotation.y = face.headYaw  rotates only the rigid eyes  while the head mesh remains frozen.

- Correction: Add { bone: head, start: wp(head), end: wp(head).clone().add(P(0, D.headR \* 1.6, 0)) }  to segments  so head  is in skeleton.bones  and receives head capsule skin weights.

2. Missing Toe Hinges &amp; Oversized Head Height: Table 14-1 lists 17 bones plus a toe hinge per foot , whereas rig.mjs  builds 16 bones and omits toeL / toeR . Also, the head capsule starts at D.shoulderY + 0.33 = 1.7615 m  (top at \~2.06 m ), exceeding H = 1.75 m .

3. r187 SkinnedMesh  Verification: Confirmed SkinnedMesh.normalizeSkinWeights()  and SkinnedMesh.applyBoneTransform(index, target)  in Three.js docs. autoSkin()  + mesh.bind(skeleton)  + mesh.normalizeSkinWeights()  is API-valid.

### 3.5 Morph Target Binding &amp; Facial Animation ( buildClip , rig.mjs , face.mjs )

1. r187 PropertyBinding  Verification: Three.js PropertyBinding.parseTrackName supports .morphTargetInfluences\[0\]  and .morphTargetInfluences\[name\]  ( ArrayElement  binding via morphTargetDictionary ), as well as node.morphTargetInfluences  ( EntireArray  binding). Using .morph fails.

2. buildClip  Crash on Morph Branch (Critical, C6.2 p. 20):

````js
   const times = keys.map((k) => k[0]); // runs BEFORE checking prop === 'morph'!
````

When prop === 'morph' , keys  is an object { targetIndexOrName: \[\[t, w\], ...\] } , not an array, throwing TypeError: keys.map is not a function . Additionally, the JSDoc says morphs:  while the code checks prop === 'morph' .

- Correction: Handle if (prop === 'morph' || prop === 'morphs')  before keys.map(...) .

3. Head-Local Morph Coordinates in Mesh Space (Critical, rig.mjs  p. 48): addSphereMorph  tests distances against geo.attributes.position  (character space, head at y ≈ 1.53–1.85 m ), but passes eyeLocal = \[P(-0.032, 0.11, 0.075), ...\]  and browDown , smile , jaw  at y ∈ \[-0.02, 0.165\]  (head-bone local space, near the ankles!). Every facial morph delta array is therefore all zeros.

- Correction: Offset all facial morph centers by headWorldRestPos  ( y ≈ 1.5275 m , matching the head capsule's actual mesh coordinates).

4. Missing 'lids'  and 'lips'  Morphs ( face.mjs  vs rig.mjs ): face.mjs  outputs { browDown, lids, smile, jaw, lips, blink } , but rig.mjs  only creates blink , browDown , smile , jaw . In applyFace() , dict\['lids'\]  and dict\['lips'\]  are undefined , writing infl\[undefined\] = val .

- Correction: Either add lids  and lips  sphere morphs in rig.mjs  or map AU7 / AU26  onto blink / jaw  in face.mjs .

<!-- •  •  •  •  •  •  -->

5. Gaze eyeYaw  Formula ( face.mjs , p. 49): eyeYaw = clamp(eyeLead + (gazeYawLocal - headYaw) \* 0.3, -0.6, 0.6)  is active at frame = 0 ( eyeLead = 0, headYaw = 0 =&gt; eyeYaw = 0.3 \* gazeYawLocal ), pre-aiming the eyes before the saccade at frame 114 and overshooting by 30% once eyeLead  reaches gazeYawLocal .

- Correction: Gate gaze activation on frame &gt;= 114  and compute eyeYaw = clamp(eyeLead - headYaw \* 0.7, -0.6, 0.6)  (or smooth01(frame, 114, 116) \* (gazeYawLocal - headYaw)  so net world gaze headYaw + eyeYaw  tracks gazeYawLocal  cleanly).

### 3.6 Character Interactions, Cloth/Secondary Motion, Pose Reset &amp; Blending

- Unreachable Door Handle ( example-door.mjs , pp. 45, 50): Total walk distance is 4.082 m  ( WAY stops pelvis at x = 3.852 m, z = -0.42 m ), while the door pivot is at (5.2, 0, 0)  and the handle is at (5.26, 1.02, -0.78)  — a distance of 1.56 m  from the right shoulder, nearly 3× the arm's 0.581 m  reach! Also, the pre-grasp offset new THREE.Vector3(0, 0, 0.12 \* (1 - grip))  approaches along +Z  instead of -X  (the character's approach direction).

- Correction: Place the door pivot at (4.35, 0, 0)  (or extend walk distance so pelvis stops \~0.45 m in -X  from the handle), and offset pre-grasp along -X .

- Verlet Rope/Cloth ( physics.mjs , C9.2): createRope  lacks reset() , snapshot() , and restore() helpers despite C9.4 requiring (points, prev)  snapshots for seeks, and allocates p2.clone().sub(p1)  inside the inner relaxation loop.

- Pose Reset ( rig.mjs , p. 48): fig.reset()  restores bone quaternions and morphTargetInfluences , but does not reset fig.group.position  or eyes.L/R.rotation , and uses for (const k in mesh.morphTargetInfluences)  which iterates over expando properties. Use an indexed for (let i = 0; i &lt; infl.length; i++) infl\[i\] = 0;  loop and reset eyes.L/R.rotation.set(0, 0, 0) and fig.group.position.set(0, 0, 0) .

- Mixer &amp; Blending (r187 Verified): AnimationMixer.setTime(t)  zeroes clocks and calls update(t) , which multiplies by this.timeScale  — requiring mixer.timeScale = 1  for absolute seeking. QuaternionKeyframeTrack  has InterpolantFactoryMethodSmooth = undefined  in r187, so quaternion tracks must use InterpolateLinear  (slerp).

<!-- •  •  •  •  •  •  -->
