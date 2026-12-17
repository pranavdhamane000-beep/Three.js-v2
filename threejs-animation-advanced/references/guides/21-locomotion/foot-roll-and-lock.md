[Package index](../index-human-19-21.md) · [Guide 21: Locomotion](index.md)

# 21.3 · Foot roll and lock — heels, balls, toes and where they stick

**Guide 21 · Topic 3** · File `foot-roll-and-lock.md`

**Read when** designing an articulated shoe that progresses through heel, flat, forefoot and toe contact, including on a moving platform.
**Required inputs** [Shared interface](../interface-human-19-21.md) (§5 `CharacterSpec` foot markers and `soleThicknessM`, §7 contact semantics); support transforms (stationary or moving) from [19.5](../19-full-body-ik/contacts.md); phase clock from [21.1](gait-and-phase.md).
**Expected outputs** the pinned-marker-per-phase table; heel-rise and ball-rise formulas with [S8] values; planted anchor/orientation construction in support-local space; the moving-support carry example [S7.1]; a footskate-cleanup procedure that preserves natural roll; the complete `foot-roll.js` listing.
**Prerequisites** [19.5 contacts](../19-full-body-ik/contacts.md) · **Related** [21.1](gait-and-phase.md) · [21.4](terrain-and-stairs.md) · [19.1 kinematic chain](../19-full-body-ik/kinematic-chain.md) · **Corrections** [diagnosis.md](diagnosis.md) ("freezing the whole foot" is a rejected remedy)

## Contents

1. [Foot landmarks and the three pivots](#foot-landmarks-and-the-three-pivots)
2. [Symbol table](#symbol-table)
3. [The pinned-marker table: what stays fixed in each phase](#the-pinned-marker-table-what-stays-fixed-in-each-phase)
4. [Deriving heel rise during push-off](#deriving-heel-rise-during-push-off)
5. [The toe pivot and toe-off](#the-toe-pivot-and-toe-off)
6. [Planting on stationary supports](#planting-on-stationary-supports)
7. [Planting on moving supports: worked example](#planting-on-moving-supports-worked-example)
8. [Footskate cleanup without freezing the foot](#footskate-cleanup-without-freezing-the-foot)
9. [Complete listing: `foot-roll.js`](#complete-listing-foot-rolljs)
10. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
11. [Pitfalls and corrections](#pitfalls-and-corrections)

## Foot landmarks and the three pivots

These design offsets start at the ankle in a world-aligned neutral foot. Convert to carrier-local axes via the [specification builder](../motion-integration.md) before using bone matrices.

| Marker | Alex offset (m) | Bri offset (m) | Role |
| --- | --- | --- | --- |
| `heel` | (0, −0.075, −0.050) | (0, −0.070, −0.040) | initial-contact pivot |
| `ball` | (0, −0.075, 0.1415) | (0, −0.070, 0.1270) | push-off (metatarsal) pivot |
| `toe` | (0, −0.075, 0.2160) | (0, −0.070, 0.1920) | late push-off pivot |

Derived lengths: heel→ball = 0.1915 m and ball→toe = 0.0745 m for Alex [S8] (0.1670 / 0.0650
for Bri [S1.2]); ankle height above the sole plane 0.0750 m Alex, 0.0700 m Bri [S1.1, S1.2];
Sole thickness is 0.02 m of volume **above** the contact plane. A ground marker sits on the surface.

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `L_hb` | heel→ball distance | m |
| `L_bt` | ball→toe distance | m |
| `α` | foot pitch during push-off (heel lift angle) | rad |
| `β` | foot pitch during late toe pivot | rad |
| `r_h(α) = L_hb·sin α` | heel height above sole during ball pivot | m |
| `r_b(β) = L_bt·sin β` | ball height above sole during toe pivot | m |
| `T_s` | support transform at time t: position + quaternion | m, – |
| `a_support` | contact anchor in support-local space | m |
| `v_slide` | measured horizontal slide of the pinned marker | m/s |
| `Δ_fix` | bounded per-frame skate correction | m |

## The pinned-marker table: what stays fixed in each phase

This is the contract the whole package relies on: at any instant during stance, exactly one
pivot (or the flat sole) is fixed *in support-local space*. Everything else may move.

| Phase (Perry window, [21.1]) | Rotation center | Marker(s) pinned | Foot motion |
| --- | --- | --- | --- |
| Initial contact (0–2%) | transverse heel | heel | forefoot held up by dorsiflexion |
| Loading response (2–12%) | transverse heel | heel | lower forefoot to flat |
| Midstance (12–31%) | none (flat) | whole sole plane | no roll; foot orientation constant, anchor fixed |
| Terminal stance (31–50%) | transverse ball hinge | ball and articulated distal pad | illustrative heel-off at 38% |
| Pre-swing (50–62%) | toe point | `toe` | toe pivot: ball rises `L_bt·sin β`, then toe-off |
| Swing (62–100%) | nothing | nothing | foot follows the swing trajectory |

The heel, ball and toe are collinear along the **length** of a neutral shoe. Turning about that line cannot lift the heel. Rotate the rear segment about the transverse axis through the ball. The separate toe joint counter-rotates by the same amount until the toe-pad pivot begins. A rigid sole must release the incompatible toe constraint or roll about its foremost support.

```mermaid
stateDiagram-v2
    Swing --> HeelPinned: heel strike
    HeelPinned --> FlatSole: pitch reaches 0
    FlatSole --> BallPivot: heel-off
    BallPivot --> ToePinned: distal pad begins to tip

    ToePinned --> Swing: toe-off
```

Plain language: during stance the foot hands its grip from heel, to flat sole, to the
ball hinge, then toe tip. Swing starts at release.

## Deriving heel rise during push-off

Rotate the rear foot about the transverse ball hinge by heel-lift angle α. The heel lies L_hb behind it, so
its rise above the sole plane is

```text
r_h(α) = L_hb · sin α
```

Verbatim [S8] values for Alex (`L_hb = 0.1915 m`):

| Foot pitch α | Heel rise (m) |
| --- | --- |
| +15° | 0.0496 |
| +18° | 0.0592 |
| +30° | 0.0958 |
| +50° | 0.1467 |

The ankle is **not** a fixed vertical distance above the rotating heel. With b = 0.14152 m from ankle projection to ball and a = 0.075 m of ankle height, its elevation during the ball pivot is b sin α + a cos α. At 30° this is 0.07076 + 0.06495 ≈ 0.13571 m. Heel rise is 0.19152 × 0.5 = 0.09576 m. Toe and ball stay down by articulation. During toe pivot add the ball rise below. In a sloped frame these distances are along the support normal.

## The toe pivot and toe-off

When the heel has risen past roughly 50° [S8], the pivot migrates forward: the toe becomes the
fixed point and the ball lifts. Ball rise about the toe:

```text
r_b(β) = L_bt · sin β
```

For Alex at β = 30°: 0.0745·sin 30° = **0.0372 m** (computed with the formula shown; Bri at
the same angle: 0.0650·0.5 = 0.0325 m, derived). After the toe leaves the ground the contact
record ends and the swing phase owns the foot. In the `PoseSample` this is the moment the
contact's `endFrame` is crossed (half-open interval, interface §6).

## Planting on stationary supports

At heel strike, build the contact record:

1. **Anchor**: take the heel marker's world position at the strike instant, subtract the
   support transform, and store it in support-local space: `a_support = T_s⁻¹ · p_heel_world`
   (interface §7). On flat ground the support is identity and `a_support` is the world point.
2. **Orientation offset**: store the desired foot orientation (sole plane tangent to the
   support) in support-local space as `orientationOffset` `[x,y,z,w]`.
3. Place the bottom of the sole at the support. Do not add thickness to this anchor.

4. **Ride**: every tick, re-derive the world anchor as `T_s · a_support`; on stationary supports
   this is constant, on moving ones it carries the foot ([19.5](../19-full-body-ik/contacts.md)).

On continuous slopes, project the desired forward direction into the tangent plane and rebuild a right-handed frame with the support normal. For stairs use the individual tread, not its average slope with the riser.

## Planting on moving supports: worked example

The package's platform example (interface §7, [S7], [S7.1]): platform position
`P = (0.6000, 0.7500, 1.2000)` m, yaw 25.00°, angular velocity 0.6000 rad/s, linear velocity
(0.1500, 0.0000, −0.1000) m/s. A heel planted at world (0.8688, 0.7700, 1.1850) at t is
re-projected one frame later (1/30 s) to (0.8735, 0.7700, 1.1763) — a per-frame world motion of
(0.0046, 0.0000, −0.0087) m, i.e. the contact rides the support at **0.2961 m/s** [S7.1]
without any foot-side code: the support transform does all the work, because the anchor was
stored in support-local space.

Consequence for the gait layer: while a contact is locked on a moving support, the *step
length bookkeeping must use the support-relative displacement of the character*, not world
displacement, or cadence looks wrong. [S18] works the full footfall-on-platform case (planning
the *landing* on the moving platform); [21.9](locomotion-study.md) reproduces it end to end.

## Footskate cleanup without freezing the foot

Foot skating = the pinned marker moves horizontally while it should be fixed. Detect it, then
repair *without* stopping the natural roll:

1. **Detect**: each frame, project the pinned marker's current world position onto the support
   plane and compare with the anchor's world position: `e = p_marker_xz − p_anchor_xz`
   (`v_slide = |e| / Δt`). Threshold: flag when `|e| > 0.005 m` (engineering default; below
   that it is solver noise).
2. **Classify the cause**: (a) IK under-reach (leg cannot span the distance) — fix by pelvis
   height correction ([21.4](terrain-and-stairs.md)); (b) phase overrun (the foot is still
   "pinned" while the phase clock has moved to the next pivot) — fix by migrating the pivot;
   (c) genuine solver residual — repair with step 3.
3. **Repair by re-pivoting**: rotate the whole pose error `e` about the pinned pivot into the
   vertical direction and hand the vertical component to the stance-leg IK (lift the pelvis by
   `|e|·sin α`-style bounded amount, cap 0.02 m per frame, engineering default). The marker
   stays glued; the roll continues.
4. **Borrow from swing**: if a correction would visibly distort stance (large `e` near
   toe-off), instead adjust the *next* swing trajectory start so the foot resumes its arc from
   the true current position. This moves the fix into a phase that is allowed to move.
5. **Never** freeze the whole foot rigidly for N frames (the classic "skate fix"): it stops the
   roll, breaks terminal-stance heel rise ([S8] geometry), and reads as stuck tape. Marked
   rejected; see [diagnosis.md](diagnosis.md).

## Complete listing: `foot-roll.js`

The inputs are a planned, flat ankle projection and orientation in support coordinates. Positive toeUp means toes raised. Positive heelLift and padLift mean forward pitch of the rear segment and toe pad. All angles are radians. At a pivot change preserve the old contact until the new pivot is at the surface. The same neutral footprint supplies all three anchors.

```js
// foot-roll.js
import {Vector3 as V, Quaternion as Q} from 'three';
export function rollFoot(m,base,heading,support,toeUp,heelLift,padLift) {
  if(Math.min(toeUp,heelLift,padLift)<0 || (toeUp && (heelLift||padLift)) || padLift>heelLift)
    throw Error('incompatible pivot angles');
  const a=m.ankleToSoleM, h=m.heelBackM, b=m.ballFractionOfFoot*m.footLengthM-h;
  const length=m.footLengthM-h-b;
  const flat=base.clone().applyQuaternion(support.quaternion).add(support.position);
  const q=support.quaternion.clone().multiply(heading);
  const f=new V(0,0,1).applyQuaternion(q);
  const x=new V(1,0,0).applyQuaternion(q);
  const rear=new Q().setFromAxisAngle(x,heelLift-toeUp);
  const pad=new Q().setFromAxisAngle(x,padLift);
  const heel=flat.clone().addScaledVector(f,-h);
  const toe=flat.clone().addScaledVector(f,b+length);
  const ball=toeUp ? heel.clone().addScaledVector(f.clone().applyQuaternion(rear),b+h)
    : toe.clone().addScaledVector(f.clone().applyQuaternion(pad),-length);
  const ankle=ball.clone().add(new V(0,a,-b).applyQuaternion(q).applyQuaternion(rear));
  const toeDelta=heelLift-padLift; // hinge about local -world X in neutral stance
  const heelNow=ball.clone().addScaledVector(f.clone().applyQuaternion(rear),-b-h);
  const toeNow=toeUp?ball.clone().addScaledVector(f.clone().applyQuaternion(rear),length):toe;
  return {ankle,ball,heel:heelNow,toe:toeNow,toeDelta,
    soleOrientation:rear.clone().multiply(q),
    center:heelNow.clone().lerp(ball,.5),padCenter:ball.clone().lerp(toeNow,.5)};
}
```

The returned orientation is that of the **sole frame**. Compose it with the neutral foot world basis before converting to joint deltas. The toe joint uses relative pitch toeDelta. The analytic reference in [21.8](deterministic-evaluation.md) uses flat stance as a restricted case. To add rolling contact, pass the ankle and orientation above, select the actual phase marker and re-evaluate its position after FK.

## Degeneracies and visible artifacts

- **Penetration**. Ensure the hinge is at the ball and distinguish rear and pad pitch. Check sole volume when using curved or thick shoes.

- **Support-time mismatch**: re-projecting an anchor with the support transform of the wrong
  tick produces a per-frame jitter equal to the platform velocity (0.2961 m/s carried speed
  [S7.1] → 0.0099 m per frame error at 30 fps). Always evaluate `T_s` at the *same* t as the
  pose ([21.8](deterministic-evaluation.md)).
- **Skate-threshold too low**: flagging 1 mm residuals makes cleanup fight solver noise;
  keep the 0.005 m flag and 0.02 m/frame repair caps (engineering defaults).

## Pitfalls and corrections

- Freezing the whole foot to kill skate — rejected; re-pivot or borrow from swing instead
  ([diagnosis.md](diagnosis.md)).
- Treating "flat stance" as a roll about a point — the sole plane is the constraint; see the
  pinned-marker table.
- Assuming Three.js has a built-in rolling-contact helper — it does not; `CCDIKSolver` solves
  chains without a rolling-contact model. The function here is custom.
- Full symptom table: [diagnosis.md](diagnosis.md).
