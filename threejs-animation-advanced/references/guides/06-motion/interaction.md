[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Hinge torque, grasp coupling and events

**Guide 06** · Corrected PDF 29–30 · Original pages 37–39 · [Page map](../coverage.md)

> **Correction check.** The early door listing uses a single torque during replay. The correction evaluates the historical input at every physics tick. The two interfaces differ. The audit also covers locomotion and contact. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Historical torque, fixed-step integration and frame seeking](study-door.md)

**Original diagrams**  
[Figure 13-1 on p. 38](../../corrected-research-guides/.working/06-motion-and-biomechanics-complete.pdf#page=38)

**Related topics**  
[05 · hinge](../05-materials/hinge.md) · [05 · hinge lighting](../05-materials/hinge-lighting.md) · [05 · aging](../05-materials/aging.md) · [06 · door](door.md)

---

#### Original Guide Page 37

## 13   Interaction Dynamics: Doors and Grasps

### 13.1  A. Why a scripted hinge

A door is one rotational degree of freedom with a known axis - a full rigid-body engine adds nothing but nondeterminism risk. The native model integrates the hinge equation at fixed dt and is frame-pure given the hand-torque profile, which makes it seekable with the simplest policy: re-simulate from the shot start (210 frames x 4 ticks = 840 tiny steps) or from a checkpoint (C8.6).

### 13.2  B. The hinge model

I theta'' = tauhand(t) - c theta' - k theta, with door inertia about the hinge edge I = (1/3) m w2 (C8.4), closer

damping c, closer spring k (many doors: k pulls the door shut gently), plus a hard stop at thetastop handled as an inelastic impact (omega x -0.15, theta clamped). Hand torque from a pull force F at handle radius r: tau = F x r. The hand force profile is authored: ramp (power3.out, 0.15-0.2 s), hold, ease-off; the grip force collapses as the door approaches its target so the stop is met at low speed.

| Quantity | Light (hollow-core) | Heavy (solid-core) | Note |
| --- | --- | --- | --- |
| mass, width | 12 kg, 0.85 m | 40 kg, 0.90 m | masses are assumptions from typical construction \[27 class of values\] |
| I = (1/3) m w-squared | 2.89 kg m2 | 10.80 kg m2 | 3.74x ratio |
| closer c, k | 0.9 N m s, 0.5 N m/rad | 2.2 N m s, 1.2 N m/rad | heavier door, sturdier closer (assumption) |
| time to 60 deg | 0.66 s | 1.26 s | from the model |
| time to 70 deg | 0.71 s | 1.40 s | reaches open target during hold |
| behaviour at stop (75 deg) | hits stop fast, drifts back to about 17 deg when released | presses near 60-70 deg, settles there | weak vs strong closer |

Table 13-1. Light vs heavy door parameters and computed response (same hand profile: F = 25 N, r = 0.78 m, ramp 0.18 s, hold 0.65 s; dt = 1/240; author-computed, Fig. 13-1).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 32 -->

#### Original Guide Page 38

Figure 13-1. Door angle under the same hand pull: light door (I = 2.89 kg m2) vs heavy door (I = 10.80 kg m2). Author-computed

integration at dt = 1/240 with the parameters of Table 13-1.

The 3.74x inertia ratio is the whole story: with identical torque the heavy door's angular acceleration is 3.74x smaller, so the character visibly strains (shoulder drops into the pull, weight shifts to the back foot, brow AU4 appears, C12), and the door keeps moving after the hand eases off. The timing contrast in frames at 30 fps: light door is at 60 deg by frame \~20 of the pull, the heavy door needs \~38 frames - the difference between "flings open" and "forces open" (C14.7 staggers the phases accordingly).

### 13.3  C. Grasp coupling

1.  Define the handle point H on the door in door-local coordinates (latch side, height 1.02 m, inset 0.06 m).

2.  Reach phase: hand target = world H(door at current angle); two-bone arm IK (C7.2) with pole behind the elbow; shoulder-girdle nudge per C10.3.

3.  Grasp phase (6 frames): finger curl via the C10.3 ratio; hand target locked to H in DOOR space, i.e. it rotates with the door - the wrist becomes kinematically coupled to the door while the grip holds.

4.  Pull phase: hand target follows H plus a small constant offset along the pull arc; the door integrates its hinge equation; the arm IK absorbs the residual (this is kinematic coupling in the A.4 sense: animate the kinematic goal, never the dynamic body).

5.  Release: finger curl to 0 over 4 frames; hand target frees from the door; arm returns on a spring ladder (C9.3).

### 13.4  D. Events as predicates, not callbacks

Latch click at theta &gt;= 0.05 rad, stop contact at theta &gt;= thetastop, grasp complete at grip &gt;= 0.8 - all evaluated as frame predicates (visibility/event IDs from predicates on frame, A.4 / att. 15), never as scheduler callbacks, so seeks evaluate the same event set as forward playback. Sound, if added later, hooks the same predicates.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 33 -->

#### Original Guide Page 39

### 13.5  E-F. Checks and extraction

Checks: door angle C1 in time (no teleport at the stop: inelastic impact only); hand-door distance below 2 cm while gripped; character pelvis shift opposite pull direction bounded by 0.08 m; the light/heavy contrast visible in a two-frame strip (frame 8 and 24 of the pull). Signature: createDoor({mass, width, rHandle, c, k, stopDeg}) -&gt; {angle(t), omega(t), worldHandle()}. Sources: \[27\], C8.4, C9.3, C12.
