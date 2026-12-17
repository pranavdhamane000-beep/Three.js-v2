[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Walk, reach, grasp and open a door

**Guide 06** · Corrected PDF 30–33 · Original pages 39–43 · [Page map](../coverage.md)

> **Correction check.** The early door listing uses a single torque during replay. The correction evaluates the historical input at every physics tick. The two interfaces differ. The audit also covers locomotion and contact. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Historical torque, fixed-step integration and frame seeking](study-door.md)

**Original diagrams**  
[Figure 14-1 on p. 41](../../corrected-research-guides/.working/06-motion-and-biomechanics-complete.pdf#page=41)

**Related topics**  
[05 · hinge](../05-materials/hinge.md) · [05 · hinge lighting](../05-materials/hinge-lighting.md) · [05 · aging](../05-materials/aging.md) · [06 · interaction](interaction.md) · [06 · biomechanics](biomechanics.md) · [06 · locomotion](locomotion.md) · [06 · IK](ik.md) · [06 · skinning](skinning.md)

---

## 14   Worked Example: Walk, Reach, Grasp, Open a Door

### 14.1  A. The brief and the decisions

Brief: "A procedurally built adult walks a few steps, stops, looks toward a door handle, reaches, grasps it and opens a resistant hinged door. Everything code-generated; shot 30 fps; must be seekable and re-renderable identically."

Decisions with reasons. (1) Procedural locomotion, not clips: the gait is a formula family (C11), so speed and stop point are parameters and seeks are trivial. (2) Native hinge, not a physics engine: one DOF, authored torque, perfect determinism (C13). (3) IK only in declared intervals: legs during contacts, right arm during reach/pull; elsewhere poses own the limbs. (4) Face as a stage-3 driver over four procedural morphs (C12). (5) Camera on two simple lanes with smoothstep; no shake (judgement: static-ish framing keeps contact readable, C15.3). (6) Door preset switchable light/heavy to demonstrate the inertia contrast.

### 14.2  B. The figure: dimensioned rig

Proportions from Table 10-1 at H = 1.75 m. The rig has 17 bones plus a toe hinge per foot; segments are capsules auto-skinned with falloff 2 (C5.3); the head capsule carries four morphs (blink, browDown, smile, jaw) built as sphere-masked deltas around eye/brow/mouth regions (C5.4, C12.4).

| Landmark / segment | Height (m) | Length (m) | Bones |
| --- | --- | --- | --- |
| Ankle joint | 0.0683 | - | ankleL, ankleR (+ toeL, toeR hinges) |
| Knee | 0.4988 | shank 0.4305 | kneeL, kneeR (hinge, forward pole) |
| Hip / pelvis root | 0.9275 | thigh 0.4287 | pelvis (root), hipL, hipR (ball, swing cone) |
| Elbow | 1.1060 | upper arm 0.3255 | shoulderL/R (ball), elbowL/R (hinge, backward pole) |
| Wrist | 0.8505 | forearm 0.2555 | wristL/R + rigid hand box (length 0.189) |
| Shoulder joints | 1.4315 | separation 0.35 | chest, neck, head, eyeL, eyeR (pivot yaw/pitch) |
| Head top / eyes | 1.750 / 1.638 | head 0.2275 | face morphs on head capsule |
| Hip separation | - | 0.18 | stance width |

Table 14-1. Rig dimensions (metres) and bone list.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 34 -->

#### Original Guide Page 40

### 14.3  C. Phase and contact plan at 30 fps

Gait parameters: speed 1.4 m/s, cadence 110 steps/min, cycle 33 frames, contact 20 frames, step length 0.764 m, stride 1.53 m. Walk = 3 cycles (f0-99), pelvis decelerates to zero by f99 and settles to f111 (L's scheduled swing at f103 is suppressed because speed is below threshold - both feet freeze in world space, C11.4). shot = {width: 1920, height: 1080, fps: 30, frameCount: 210, seed: 6}.

| Interval | Phase | Content (curve) | Owner | Check |
| --- | --- | --- | --- | --- |
| 0-99 | walk (3 cycles) | R contacts \[0,20) \[33,53) \[66,86); L contacts \[17,37) \[50,70) \[83,103); pelvis x advances 4.08 m through foot-synced waypoints (cruise, mild deceleration over the last three steps, settle glide to f111); pelvis y = plus/minus 2 cm x2/cycle; arms swing opposite | 3 (gait) | no foot slide; V5.1 |
| 99-111 | stop + settle | both feet frozen; pelvis settles over base of support; arms settle (spring, zeta 0.8) | 5, 6 | pelvis error &lt; 1 cm |
| 114-116 | saccade | eyes snap to handle (2-3 frames) | 3 (face) | gaze on target f116 |
| 115-124 | head turn | yaw to handle, power2.inOut; eyes counter-rotate | 3 (face) | VOR-ish balance |
| 118, 176 | blinks | blink morph: close 2-3 f, open 4-6 f (seeded schedule) | 3 (face) | AU43 full close |
| 120-126 | reach blend | IK weight 0 to 1 (smoothstep) on right arm | 5 (IK) | no pop at edges |
| 124-136 | arm extension | wrist target = handle approach path; shoulder girdle nudge; anticipation lean 2-3 cm at 120-124 | 5 (IK) | handle error &lt; 3 cm at 136 |
| 136-141 | fine approach | wrist slows onto handle (power3.out) | 5 (IK) | distance &lt; 2 cm at 141 |
| 141-147 | grasp | finger curl 0 to 1 (C10.3 ratios); hand locked to handle in door space | 5 | grip complete 147 |
| 147-152 | pull ramp | hand force 0 to 25 N (power3.out); pelvis counter-shift and back-foot weight transfer; AU4 effort | 5 (door), 3 (face) | door moving by 152 |
| 152-188 | door swing | hinge integrates (dt 1/120); hand tracks handle; light: 60 deg at f167, stop 75 deg near f170; heavy: 60 deg at f185, presses to 70-75 by f195 | 5 (door) | angle C1; impact inelastic |
| 188-195 | hold | grip holds near stop; door settles against closer | 5 | drift &lt; 2 deg |
| 195-199 | release | finger curl to 0 (4 frames) | 5 | hand leaves handle |
| 195-207 | arm return | wrist on spring ladder back to rest; eyes stay on door 8 frames, then drift forward | 3, 6 | settle by 207 |
| 207-210 | tail | hold final pose | - | frame 209 == 209 repeat |

Table 14-2. Phase and contact table (frames, 30 fps). R = right, L = left. Owner = write stage (Fig. 2-1).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 35 -->

#### Original Guide Page 41

Figure 14-1. A: contact intervals across one gait cycle. B: the worked example's event/contact plan at 30 fps (author-computed).

### 14.4  D. Time curves and targets

• Pelvis x: x0 + 4.08 m through foot-synced waypoints (piecewise linear: cruise at 1.4 m/s, last three steps

0.72/0.61/0.46 m, settle glide to f111); pelvis y: 0.9275 - 0.02 x (1 - cos(4 pi phi))/2 offset by contact phase; pelvis z: lateral = 0.025 m cos(2 pi phi) toward stance foot, phi = (frame mod 33)/33.

• Foot targets: planted side: world-frozen landing point (heel), toe hinge per the rocker schedule; swing side:

lerp(takeoff, landing, smoothstep u) + clearance 0.02 m sin(pi u) with foot pitch from +15 deg (plantar, at takeoff) to -10 deg (dorsi, pre-IC).

• Hand targets: during walk, arms swing sinusoidally in counter-phase to legs, elbow flexion 15-30 deg;

during reach, right wrist target = approach path (handle world position + 0.12 m outward along pull arc, shrinking to 0.02 m grasp offset).

• Gaze: yaw target = atan2(handle - eye); eyes 2-3 frames, head 9 frames; counter-rotation 30 percent of head

yaw during the turn.

• Door: theta(t) from the C13.2 model; hand = handle in door space while grip &gt; 0.8.

### 14.5  E. Core code (the three required pieces)

The three core listings - planted-foot correction, two-bone solve with degeneracy handling, and the facial action track - appear below and in full context in C15. All are author-written, unexecuted reference implementations for this guide. The IK solver is C7.2 (solveTwoBone); the door model is C13; the wiring is Listing C15-5 (example-door.mjs).

locomotion.mjs (extract) - planted-foot correction with pelvis compensation (author-written, unexecuted)

````js
// Planted-foot correction with pelvis compensation (C11.4, C14.5).
// A planted foot is world-frozen; the leg IK solves to the frozen point;
// residual error is absorbed by the pelvis, never by the foot.
export function fixFoot(fig, side, lockedPos, gait) {
  const hip = side === 'R' ? fig.bones.hipR : fig.bones.hipL;
````

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 36 -->

#### Original Guide Page 42

> **VERIFIED CORRECTION — PAGES 42, 46 (LOCOMOTION.MJS) — FIXED CONST REASSIGNMENT &amp; DOUBLE PELVIS OFFSET**

> Changed const hipWorld  to let hipWorld  (preventing strict-mode TypeError ), and set fig.group.position.y = bob  ( start.y = 0 ) because rig.mjs  already places pelvis  at y = 0.9275 m  inside fig.group .

````js
  const knee = side === 'R' ? fig.bones.kneeR : fig.bones.kneeL;
  const hipWorld = hip.getWorldPosition(new THREE.Vector3());
  const pole = lockedPos.clone();               // knee bends forward
  pole.y += 1.0;
  let solve = solveTwoBone(hipWorld, lockedPos, pole, gait.L.thigh, gait.L.shank);
  let shift = 0;
  if (solve.clamped) {
    // Unreachable: move the pelvis toward the foot (bounded), re-solve once.
    const axis = new THREE.Vector3().subVectors(lockedPos, hipWorld).normalize();
    const excess = hipWorld.distanceTo(lockedPos)
                 - (gait.L.thigh + gait.L.shank) + 0.005;
    shift = Math.min(0.08, Math.max(0, excess)) * 0.8;   // bounded
    fig.group.position.addScaledVector(axis, shift);
    fig.group.updateMatrixWorld(true);
    hipWorld = hip.getWorldPosition(new THREE.Vector3());
    solve = solveTwoBone(hipWorld, lockedPos, pole, gait.L.thigh, gait.L.shank);
  }
  applyTwoBone(hip, knee, solve, DOWN);         // DOWN = (0, -1, 0) rest dir
  return { applied: !solve.clamped, shift };
}
````

face.mjs (extract) - facial action track: AU gains, blink schedule, gaze (author-written, unexecuted)

````js
import { hash32, clamp } from './conventions.mjs';
// Facial action track (C12.5): AU gains -> clamped additive morph weights.
const GAINS = {                              // AU -> [morph, gain]
  AU4: [['browDown', 1.0], ['lids', 0.6]],
  AU7: [['lids', 0.8]],
  AU12: [['smile', 1.0], ['browDown', -0.15]],
  AU26: [['jaw', 1.0], ['lips', 0.7]],
};
const BLINK_AT = [118, 176];                 // base frames; hash32 jitter
function smooth01(x, a, b) {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
}
export function faceEvaluate(frame, seed, gazeYawLocal) {
  const act = { AU4: 0, AU7: 0, AU12: 0, AU26: 0 };
  act.AU4 = 0.5 * smooth01(frame, 147, 160) * (1 - 0.6 * smooth01(frame, 188, 200));
  act.AU7 = 0.3 * act.AU4;
  act.AU12 = 0.2 * smooth01(frame, 168, 178);   // faint satisfied smile
  act.AU26 = 0.25 * act.AU4;
  let blink = 0;                             // 2-3 f close, 4-6 f open
  for (const b0 of BLINK_AT) {
    const b = b0 + Math.floor(hash32(b0, 7, seed) * 6) - 3;
    if (frame >= b && frame < b + 3)
      blink = Math.max(blink, Math.pow((frame - b) / 3, 3));
    else if (frame >= b + 3 && frame < b + 9)
      blink = Math.max(blink, 1 - 0.5 * (1 - Math.cos(Math.PI * (frame - b - 3) / 6)));
  }
  const w = { browDown: 0, lids: 0, smile: 0, jaw: 0, lips: 0, blink };
  for (const [au, pairs] of Object.entries(GAINS))
    for (const [m, g] of pairs) w[m] += act[au] * g;
  for (const k in w) w[k] = clamp(w[k], 0, 1);
  // gaze: eyes lead (2-3 f), head follows (9 f), 30% counter-rotation
  const eyeLead = gazeYawLocal * smooth01(frame, 114, 116);
  const headYaw = gazeYawLocal * smooth01(frame, 115, 124) * 0.7;
  return { morphs: w, headYaw,
           eyeYaw: clamp(eyeLead + (gazeYawLocal - headYaw) * 0.3, -0.6, 0.6) };
}
````

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 37 -->

#### Original Guide Page 43

### 14.6  F. Backward seek recovery, worked numerically

Scenario: the shot is being inspected at frame 180. The operator scrubs backward to frame 150, then forward again. What must happen, and what values result? Stage 1 erases every authored write (morph weights to 0, pose to rest, pelvis offsets to 0); stage 3 re-derives drivers from (150, seed); stage 5 restores the door from the checkpoint nearest frame 150 (checkpoints every 60 simulation ticks = every 15 frames at 1/120) and replays forward - identical steps, identical result. Table 14-3 lists the restored door state against the values forward playback produced (author-computed with the C13 model, dt = 1/240 quoted for the table; the listing uses dt = 1/120):

| Frame | Light theta / omega | Heavy theta / omega | Grip | Facial state |
| --- | --- | --- | --- | --- |
| 150 | 0.40 deg / +0.19 rad s | 0.11 deg / +0.05 rad s | closing (0.4) | effort AU4 rising |
| 168 | 68.5 deg / +3.66 rad s | 18.8 deg / +1.03 rad s | 1.0 | effort + slight smile |
| 180 | 63.4 deg / -0.56 rad s | 48.0 deg / +1.36 rad s | 1.0 | effort, blink done |
| 195 | 47.5 deg / -0.55 rad s | 73.6 deg / -0.20 rad s | releasing | neutral, eyes on door |

Table 14-3. Door state after a backward seek (theta in degrees; identical to forward playback within float round-off).

Note the instructive asymmetry: at f195 the light door has drifted back to 47.5 deg (weak closer, hand eased off) while the heavy door is pressing at 73.6 deg. Any seek to a frame after an impact or a release replays the same sequence because both are frame predicates evaluated in tick order (C13.4). If the shot had used snapshot-restore instead of replay, the same table would be read from serialized state - the acceptance test is equality either way (A1-A3, Table 3-1).

### 14.7  G. Light vs heavy door: the timing contrast

| Beat | Light door (12 kg, 0.85 m) | Heavy door (40 kg, 0.90 m) |
| --- | --- | --- |
| First visible motion | f149 (torque ramp barely starts, door already responds) | f151 |
| 60 deg reached | f167 (0.66 s into pull) | f185 (1.26 s into pull) |
| Stop / settle | meets 75 deg stop with visible knock, drifts back when hand eases | creeps to 70-75 deg, presses, no knock |
| Character read | casual one-hand push; pelvis shift 3 cm | weight shifts to back foot (6-8 cm), shoulder drops into pull, AU4 brow effort |
| Hand after release | door swings back - wrist must re-free or step aside | door stays open - hand can leave slowly |

Table 14-4. What the audience sees, per Table 13-1 (author-computed).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 38 -->
