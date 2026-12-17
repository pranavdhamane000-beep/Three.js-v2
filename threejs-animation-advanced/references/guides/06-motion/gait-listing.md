[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Gait cycle listing

**Guide 06** · Corrected PDF 34–36 · Original pages 44–46 · [Page map](../coverage.md)

> **Correction check.** The early door listing uses a single torque during replay. The correction evaluates the historical input at every physics tick. The two interfaces differ. The audit also covers locomotion and contact. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Historical torque, fixed-step integration and frame seeking](study-door.md)

---

#### Original Guide Page 44

## 15   Example File Map and Complete Listings

### 15.1  A. File map

| File | Lines | Contents | Depends on |
| --- | --- | --- | --- |
| conventions.mjs | \~35 | fps clock, hash32, valueNoise2, clamp/lerp (listing at C2.4) | - |
| skinning.mjs | \~60 | autoSkin + bindRig (full listing at C5.3, from Guide 02) | three |
| ik.mjs | \~75 | solveTwoBone + aimBone + applyTwoBone with degeneracy handling (full listing at C7.2) | three |
| rig.mjs | \~150 | buildFigure: dimensioned bones, merged capsules, skinning, face morphs (C14.2, C5) | three, skinning |
| locomotion.mjs | \~140 | createGait: phases, foot targets, pelvis curves, applyLegIK, fixFoot (C11, C14.5) | three, conventions, ik |
| face.mjs | \~60 | faceEvaluate + applyFace: AU gains, blink schedule, gaze coordination (C12, C14.5) | conventions |
| hinge.mjs | \~60 | createDoor: fixed-step hinge integration, stop impact, predicates (C13) | conventions |
| example-door.mjs | \~170 | renderer/scene/camera/lights, stage wiring, drawFrame capture entry (C15.2) | all of the above |
| example-bounce.mjs | \~60 | transfer example: ball bounce with squash and settle (C15.4) | three, conventions |

Table 15-1. File map for the worked example. ik.mjs and skinning.mjs are shown in full in Chapters 7 and 5 and are not repeated here.

All listings are author-written, unexecuted reference code for the implementation phase: complete at the level shown, no placeholder bodies, consistent names, no line numbers, extractable as text. They assume three@0.187.0 via a bare specifier 'three' (npm install three@0.187.0) and the browser APIs only for the final capture step. Where Guide 01/02 supplied verified implementations (autoSkin, bindRig, addMorphTarget, createRope, sampleClipAtFrame, the GSAP adapters, validation helpers), this volume quotes them with attribution in Chapters 3, 5, 6 and 9; ik.mjs appears in full at C7.3 and is not repeated here. The example below composes its own modules under the same contracts.

### 15.2  B-C. Main example listings

Listing C15-1. locomotion.mjs (author-written, unexecuted)

````js
import * as THREE from 'three';
import { FPS, clamp, lerp } from './conventions.mjs';
import { solveTwoBone, applyTwoBone } from './ik.mjs';
const DOWN = new THREE.Vector3(0, -1, 0);      // all limb bones rest along -Y
// Procedural gait engine (C11): phases, foot targets, pelvis curves.
// Pelvis advances through waypoints synced to foot landings so planted
// feet never slide; within-cycle bob and sway ride on top (C11.3).
export function createGait({ speed = 1.4, cadence = 110,
                             start = [0, 0.9275, -0.42],
                             cycles = 3, seed = 6 } = {}) {
  const stepLength = speed / (cadence / 60);              // 0.764 m at defaults
  const cycleFrames = Math.round((2 * stepLength / speed) * FPS);    // 33
  const contactFrames = Math.round(0.60 * cycleFrames);   // 20
````

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 39 -->

#### Original Guide Page 45

````js
  const half = Math.round(cycleFrames / 2);               // 17
  // Per-step advances (m): cruise, then mild deceleration into the stop.
  const ADV = [stepLength, stepLength, stepLength, 0.72, 0.61, 0.46];
  // Landing events: side, frame, cumulative distance c. Landing x = start + c.
  const EVENTS = [
    { side: 'L', frame: half,               c: ADV[0] },
    { side: 'R', frame: cycleFrames,        c: ADV[0] + ADV[1] },
    { side: 'L', frame: cycleFrames + half, c: ADV[0] + ADV[1] + ADV[2] },
    { side: 'R', frame: 2 * cycleFrames,    c: ADV[0] + ADV[1] + ADV[2] + ADV[3] },
    { side: 'L', frame: 2 * cycleFrames + half,
      c: ADV[0] + ADV[1] + ADV[2] + ADV[3] + ADV[4] },
    { side: 'R', frame: 3 * cycleFrames,    c: ADV.reduce((a, b) => a + b) },
  ];
  const walkFrames = 3 * cycleFrames;                     // 99
  const settleEnd = walkFrames + 12;                      // pelvis settles by 111
  const hipW = 0.18, ankleY = 0.0683;
  const total = EVENTS[EVENTS.length - 1].c;
  // Pelvis waypoints sit midway between the feet at each double support:
  // pelvis x at event j = c_j - 0.5 * ADV[j].
  const WAY = [{ frame: 0, x: 0 },
    ...EVENTS.map((e, j) => ({ frame: e.frame, x: e.c - 0.5 * ADV[j] })),
    { frame: settleEnd, x: total - 0.5 * ADV[5] }];
  function pelvisX(frame) {                    // piecewise-linear, foot-synced
    for (let i = 1; i < WAY.length; i++) {
      if (frame <= WAY[i].frame) {
        const a = WAY[i - 1], b = WAY[i];
        return lerp(a.x, b.x, (frame - a.frame) / (b.frame - a.frame));
      }
    }
    return WAY[WAY.length - 1].x;
  }
  const landingPos = (side, ev) => new THREE.Vector3(
    start[0] + ev.c, ankleY, start[2] + (side === 'R' ? -1 : 1) * hipW / 2);
  function footState(side, frame) {
    const lat = (side === 'R' ? -1 : 1) * hipW / 2;
    const mine = EVENTS.filter((e) => e.side === side && e.frame <= frame);
    if (frame >= walkFrames) {                 // frozen after the stop
      const last = mine[mine.length - 1];
      const pos = last ? landingPos(side, last)
                       : new THREE.Vector3(start[0], ankleY, start[2] + lat);
      return { pos, pitch: 0, planted: true };
    }
    const u0 = ((frame - (side === 'R' ? 0 : half)) % cycleFrames + cycleFrames)
               % cycleFrames;
    if (u0 < contactFrames && mine.length > 0) {          // planted: world lock
      return { pos: landingPos(side, mine[mine.length - 1]), pitch: 0,
               planted: true };
    }
    // swing: arc from previous landing to the next one (C11.3 curves)
    const prev = mine.length ? landingPos(side, mine[mine.length - 1])
      : new THREE.Vector3(start[0], ankleY, start[2] + lat);
    const nextEv = EVENTS.find((e) => e.side === side && e.frame > frame)
                || EVENTS[EVENTS.length - 1];
    const span = cycleFrames - contactFrames;
    const u = clamp((u0 - contactFrames) / span, 0, 1);
    const s = u * u * (3 - 2 * u);
    const pos = prev.clone().lerp(landingPos(side, nextEv), s);
    pos.y = ankleY + 0.02 * Math.sin(Math.PI * u);        // 2 cm clearance peak
    return { pos, pitch: lerp(15, -10, s) * Math.PI / 180, planted: false };
  }
  function pelvis(frame) {
    const phi = (frame % cycleFrames) / cycleFrames;
    const bob = -0.02 * Math.cos(2 * Math.PI * 2 * phi);  // low at double support
    const sway = -0.025 * Math.cos(2 * Math.PI * phi);    // toward stance foot
    return new THREE.Vector3(start[0] + pelvisX(frame), start[1] + bob,
                             start[2] + sway);
  }
  function armSwing(side, frame) {              // rotation-driven walk arm
    const phi = (frame % cycleFrames) / cycleFrames;
    const s = Math.sin(2 * Math.PI * phi + (side === 'R' ? 0 : Math.PI));
````

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 40 -->

#### Original Guide Page 46

````js
    return { shoulderPitch: 0.25 * s,
             elbowFlex: (15 + 15 * Math.abs(s)) * Math.PI / 180 };
  }
  return { cycleFrames, contactFrames, stepLength, walkFrames, settleEnd,
           L: { thigh: 0.4287, shank: 0.4305 },        // Table 14-1
           A: { uarm: 0.3255, farm: 0.2555 },
           pelvis, footState, armSwing, seed };
}
// Leg IK to an arbitrary world target (swing legs: no compensation).
export function applyLegIK(fig, side, target, gait) {
  const hip = side === 'R' ? fig.bones.hipR : fig.bones.hipL;
  const knee = side === 'R' ? fig.bones.kneeR : fig.bones.kneeL;
  const hipWorld = hip.getWorldPosition(new THREE.Vector3());
  const pole = target.clone(); pole.y += 1.0;            // knee forward
  const solve = solveTwoBone(hipWorld, target, pole, gait.L.thigh, gait.L.shank);
  applyTwoBone(hip, knee, solve, DOWN);
  return solve;
}
// Planted-foot correction (C14.5 extract shown separately).
export function fixFoot(fig, side, lockedPos, gait) {
  const hip = side === 'R' ? fig.bones.hipR : fig.bones.hipL;
  const knee = side === 'R' ? fig.bones.kneeR : fig.bones.kneeL;
  const hipWorld = hip.getWorldPosition(new THREE.Vector3());
  const pole = lockedPos.clone(); pole.y += 1.0;
  let solve = solveTwoBone(hipWorld, lockedPos, pole, gait.L.thigh, gait.L.shank);
  let shift = 0;
  if (solve.clamped) {
    const axis = new THREE.Vector3().subVectors(lockedPos, hipWorld).normalize();
    const excess = hipWorld.distanceTo(lockedPos)
                 - (gait.L.thigh + gait.L.shank) + 0.005;
    shift = Math.min(0.08, Math.max(0, excess)) * 0.8;   // bounded
    fig.group.position.addScaledVector(axis, shift);
    fig.group.updateMatrixWorld(true);
    hipWorld = hip.getWorldPosition(new THREE.Vector3());
    solve = solveTwoBone(hipWorld, lockedPos, pole, gait.L.thigh, gait.L.shank);
  }
  applyTwoBone(hip, knee, solve, DOWN);
  return { applied: !solve.clamped, shift };
}
````
