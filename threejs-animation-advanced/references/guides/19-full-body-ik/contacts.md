[Package index](../index-human-19-21.md) · [Guide 19: Full-body IK and balance](index.md)

# 19.5 · Contacts — acquisition, anchors, rolling pivots and moving supports

**Guide 19 · Topic 5** · File `contacts.md`

**Read when** any part of the body must stay put: ground contact, stairs, a handlebar, a
moving platform — and stay put *without popping* when supports move, rotate or change.
**Required inputs** effector world poses ([kinematic-chain.md](kinematic-chain.md)), support
transforms per tick, the marker offsets (`heel/ball/toe/palm`) from the `CharacterSpec`
([../interface-human-19-21.md](../interface-human-19-21.md) §5, §7).
**Expected outputs** a contact state machine (acquire / hold / rolling pivot / release /
reacquire), support-local anchor storage, moving/rotating platform handling, the
double-motion rule, multi-contact change scheduling, and the anti-pop attachment mechanism.
**Prerequisites** [kinematic-chain.md](kinematic-chain.md) · **Related**
[balance-control.md](balance-control.md) · [../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md)
· [../21-locomotion/terrain-and-stairs.md](../21-locomotion/terrain-and-stairs.md) ·
**Corrections** world-space anchors are rejected; see the symptom table in
[diagnosis.md](diagnosis.md).

## Contents

1. [The contact lifecycle](#the-contact-lifecycle)
2. [Anchors and orientation offsets in support-local space](#anchors-and-orientation-offsets-in-support-local-space)
3. [Worked example: heel anchor on a moving platform [S7.1]](#worked-example-heel-anchor-on-a-moving-platform-s71)
4. [Rolling pivots: heel, ball and toe](#rolling-pivots-heel-ball-and-toe)
5. [Moving and rotating platforms; the double-motion rule](#moving-and-rotating-platforms-the-double-motion-rule)
6. [Inclined surfaces and multi-contact changes](#inclined-surfaces-and-multi-contact-changes)
7. [Stable attachment without popping](#stable-attachment-without-popping)
8. [Complete JavaScript listing](#complete-javascript-listing)
9. [Degeneracies, artifacts and remedies](#degeneracies-artifacts-and-remedies)
10. [Pitfalls and corrections](#pitfalls-and-corrections)

## The contact lifecycle

| State | Enter when | Behaviour | Exit |
| --- | --- | --- | --- |
| **acquire** | planner schedules a footfall / hand touches | effector guided to the anchor over 2–3 frames; weight ramps 0→1 | anchor within 0.01 m and support acquired |
| **hold** | anchor reached | position+orientation locked on constrained axes; residual feedback each tick | scheduled release frame, or pivot transition |
| **rolling pivot** | hold with a foot mid-stance | exactly one marker pinned ([../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md)); others track | next phase marker becomes pinned |
| **release** | scheduled frame (half-open interval end) | weight fades 1→0 over 2 frames; effector follows support until lift-off | contact removed from `PoseSample.contacts` |
| **reacquire** | same effector returns to the same support | as acquire, but from a known prior anchor | as acquire |

Interval semantics are **half-open** `[startFrame, endFrame)` in integer frames
([../interface-human-19-21.md](../interface-human-19-21.md) §6) — a contact holds up to but
not including its end frame, which makes adjacent contacts non-overlapping on the same
effector and keeps replay exact ([../21-locomotion/deterministic-evaluation.md](../21-locomotion/deterministic-evaluation.md)).
Never release before the *next* support is acquired unless the character is intentionally in
flight ([../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md) run cycle).

## Anchors and orientation offsets in support-local space

A contact record ([../interface-human-19-21.md](../interface-human-19-21.md) §6) stores:

- `anchor`: the contact point **in support-local coordinates** (m);
- `orientationOffset`: the desired effector orientation **in support-local coordinates**
  (`q_des_local = q_support⁻¹ ∘ q_ee_des`);
- `supportId`: which transform to evaluate each tick;
- `weight`, `startFrame`, `endFrame`.

Per tick the world constraint is re-derived — never cached:

```text
p_world = p_support(t) + R_support(t) · anchor
q_world = q_support(t) ∘ orientationOffset
```

Because the anchor rides the support, platform motion is carried for free and the character
inherits it (the [S7.1] heel moves at 0.2961 m/s without any root motion). Any *extra* motion
of the effector relative to the support is the character's own doing, and the residual
feedback (§stable attachment) drives it to zero.

## Worked example: heel anchor on a moving platform [S7.1]

The platform of [kinematic-chain.md](kinematic-chain.md) §[S7] (position
(0.60, 0.75, 1.20) m, yaw 25°, ω = 0.6 rad/s, v = (0.15, 0, −0.10) m/s) carries a heel
planted at platform-local `(0.2500, 0.0200, 0.1000)`:

| Quantity | Value |
| --- | --- |
| heel world at t | (0.8688, 0.7700, 1.1850) m |
| heel world at t+1/30 | (0.8735, 0.7700, 1.1763) m |
| heel world motion | (0.0046, 0.0000, −0.0087) m per frame |
| carried speed | 0.2961 m/s |

Pin the marker, then recover the ankle by subtracting the rotated marker offset. A static world anchor fails to follow the support. Reapplying support motion to an already transformed world anchor instead produces double motion.

## Rolling pivots: heel, ball and toe

A planted foot is not one contact point: it rolls. The package models the sole with three
markers ([../interface-human-19-21.md](../interface-human-19-21.md) §5; Alex:
heel at foot-frame z = −0.05 m, ball at +0.1415 m, toe at +0.2160 m, sole plane
y = −0.075 m). Use **one compatible constraint set per phase**. The pin choice follows the foot
roll phases derived in [../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md):

| Phase | Pinned marker | Foot pitch (typical) | Geometry |
| --- | --- | --- | --- |
| initial contact | heel | ≈ +18° (toes up) | sole pitches about the heel |
| loading response → flat | whole sole (all markers) | → 0° | ankle lowers over the anchored heel |
| heel-off | ball hinge, distal toe pad flat | rear pitch −15° to −30° | heel rises 0.19152 sin α where α is positive heel lift |
| toe pivot | toe tip | toe pad tips forward | recompute the ball and ankle around the toe |
| swing | none | relaxed | effector follows the swing trajectory |

During heel lift the rear foot rotates about the transverse ball axis. Toe counter-rotation keeps the pad flat. Capture a new marker at each pivot transition before relaxing the prior constraint.

## Moving and rotating platforms; the double-motion rule

**Rule: contact motion comes from the support transform only.** The character's root planner
must treat a moving support as a moving reference frame: planned velocities are expressed in
the support frame and added *once*. Symptoms of violating this ("unintentional double
motion"):

- the foot slides off a rotating platform (support transform + character yaw applied twice);
- the character walks at `2·v_platform + v_walk` in world space;
- do not infer a double transform solely from the difference between world and support step lengths. Measure the same locked marker relative to its support.

Implementation: keep `rootWorld.position/velocity` in world space, but plan steps and phase
velocities in the support frame ([../21-locomotion/trajectory-and-footsteps.md](../21-locomotion/trajectory-and-footsteps.md)
§moving-support planning); convert only at the boundary via
[kinematic-chain.md](kinematic-chain.md) `worldToSupport/supportToWorld`.

## Inclined surfaces and multi-contact changes

- **Inclines**: the anchor still rides the support; the foot's *orientation* offset aligns
  the sole to the surface normal (pitch = slope angle, e.g. 31.26° on the [S11] stair ramp).
  The knee/ankle do the rest inside limits. Terrain normals come from the height query stage
  ([../21-locomotion/terrain-and-stairs.md](../21-locomotion/terrain-and-stairs.md)) — with
  the discrete-tread caveat for stairs (never blend normals across a tread edge).
- **Multi-contact changes** (stepping while the other foot is planted): at most one contact
  per effector, and the *support polygon* must stay valid during the switch — the balance
  layer ([balance-control.md](balance-control.md)) checks XCoM against the current polygon;
  the planner schedules the release frame only when the polygon of the remaining contacts
  (plus the arriving contact) covers the capture point.

## Stable attachment without popping

Popping has two sources: teleporting corrections, and accumulating feedback. The mechanism:

1. Each tick, compute the residual `r = p_world_desired − p_ee` (m).
2. Apply a bounded correction: `Δp = clamp(r, 0.005 m)` along the constrained axes only
   (a rolling pivot constrains the pinned marker; swing DoF stay free).
3. **Re-derive** the correction every tick from the current residual — never accumulate a
   correction offset (accumulated offsets drift upward: [diagnosis.md](diagnosis.md)
   "pelvis drifts upward over long holds").
4. Blend the *weight* in/out over 2–3 frames at acquire/release so the solver sees a ramp,
   while the anchor itself stays fixed.

The residual is also the diagnostic: `residuals[effector]` in the `PoseSample`
([../interface-human-19-21.md](../interface-human-19-21.md) §6) feeds the escalation logic of
[solver-study.md](solver-study.md).

## Complete JavaScript listing

```js
// Listing 19.5-A — contacts.js
// Contact state machine + support-local anchor handling. Educational; uses
// kinematic-chain helpers (worldToSupport / supportToWorld / predictOnSupport).
import * as THREE from 'three';
import {worldToSupport} from './kinematic-chain.js';

const ACQUIRE_TOL = 0.01;      // metres, distance to seal a hold
const CORRECTION_MAX = 0.005;  // metres, per-tick anti-pop clamp
const WEIGHT_RAMP_FRAMES = 2;  // acquire/release fade length

// Create a contact record from a world pose and its support.
// anchorPoint/orientation are converted to support-local once, at acquisition.
export function acquireContact(effectorId, marker, supportId, support, worldPoint,
                               worldQuat, startFrame, plannedEndFrame) {
  return {
    effector: effectorId, marker,
    supportId,
    anchor: worldToSupport(worldPoint, support.pos, support.quat).toArray(),
    orientationOffset: support.quat.clone().invert()
      .multiply(worldQuat.clone()).toArray(),
    weight: 0,
    startFrame,
    endFrame: plannedEndFrame,           // half-open [start, end)
    state: 'acquire',
    _acquireFrames: WEIGHT_RAMP_FRAMES,
  };
}

// Per-tick update. supportMap: id -> current {pos, quat, vel, yawRate}.
// Returns the world constraint the IK must satisfy + updated record fields.
export function updateContact(c, frame, supportMap) {
  const support = supportMap[c.supportId];
  const w = new THREE.Vector3(...c.anchor).applyQuaternion(support.quat)
             .add(support.pos);
  const q = support.quat.clone().multiply(new THREE.Quaternion(...c.orientationOffset));

  // Absolute frame time, evaluated independently of call count.
  const active=frame>=c.startFrame && frame<c.endFrame;
  const wIn=(frame-c.startFrame+1)/WEIGHT_RAMP_FRAMES;
  const wOut=(c.endFrame-frame)/WEIGHT_RAMP_FRAMES;
  c.weight=active?Math.min(1,wIn,wOut):0;
  c.state=!active?'inactive':wIn<1?'acquire':wOut<1?'release':'hold';

  return { worldAnchor: w, worldQuat: q, weight: c.weight };
}

// Residual feedback for a held effector: bounded correction, re-derived.
export function attachmentCorrection(currentEe, desiredWorld) {
  const r = desiredWorld.clone().sub(currentEe);
  if (r.length() > CORRECTION_MAX) r.setLength(CORRECTION_MAX);
  return r;                              // apply to the carrying bone, do NOT store
}

// Rear pitch is negative on heel lift. Phase is chosen by events, not pitch alone.
export function heelRiseAboutBall(pitchRad,heelToBallM) {
  return heelToBallM*Math.sin(THREE.MathUtils.clamp(-pitchRad,0,Math.PI/2));
}

// [S8] check: heelToBall 0.1915 m -> 15°: 0.0496, 30°: 0.0958, 50°: 0.1467 m.
```

`s7Example` in [kinematic-chain.md](kinematic-chain.md) reproduces the anchor numbers; the
lifecycle weights here implement the half-open interval semantics directly from
`startFrame`/`endFrame`.

## Degeneracies, artifacts and remedies

| Situation | Artifact | Remedy |
| --- | --- | --- |
| anchor in world space | double motion on platforms | support-local storage §anchors |
| correction accumulated | upward drift over long holds | re-derive per tick §attachment |
| whole foot frozen in stance | cast-iron boot look | rolling pivot, one pinned marker |
| release before new support | fall-through, polygon collapse | schedule with polygon check §multi-contact |
| acquire teleport | 5 cm pop at touch-down | 2–3 frame weight ramp + clamp |
| support transform sampled late | one-frame contact jitter | evaluate supports on the fixed tick |

## Pitfalls and corrections

- A heel anchor represents the bottom of the sole. Do not add shoe thickness on top of the support height.

- Rolling pivots change which marker the balance layer sees as the CoP path
  ([balance-control.md](balance-control.md) consumes the pinned marker positions).
- For the phase timing that drives pin changes, continue in
  [../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md); for how a
  released contact becomes a step, [balance-control.md](balance-control.md) and
  [solver-study.md](solver-study.md).
