[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Gait, stride timing, pelvis motion and foot locking

**Guide 06** · Corrected PDF 25–27 · Original pages 32–34 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Original diagrams**  
[Figure 11-1 on p. 33](../../corrected-research-guides/.working/06-motion-and-biomechanics-complete.pdf#page=33)

**Related topics**  
[06 · biomechanics](biomechanics.md) · [06 · IK](ik.md) · [06 · door](door.md) · [06 · skinning](skinning.md)

---

## 11   Locomotion Engine

### 11.1  A. What the engine must decide

Given speed, distance and fps, produce: foot targets with contact intervals, pelvis curves, arm swing, and a phase clock. Human walking is a periodically coordinated fall-and-catch: each leg spends about 60 percent of the cycle planted (stance) and 40 percent swinging, with two short double-support windows where both feet share the load (about 10 percent each, roughly 0-10 percent and 50-60 percent of the cycle) \[12\]. The renewed-interest phases below are the Rancho Los Amigos terms used by the clinical literature \[12\]; the animation engine only needs their boundaries, which is what Table 11-1 fixes.

| Phase | Cycle span | What happens (for animation) | Frames at cycle = 33 |
| --- | --- | --- | --- |
| Initial contact (IC) | 0 percent | heel strike; ankle neutral, knee about 5 deg flexed, hip about 30 deg flexed | f0 |
| Loading response | 0-10 percent | weight acceptance; knee flexes to 10-15 deg (shock absorption) | f0-3 |
| Midstance | 10-30 percent | single support; body passes over planted foot; knee extends | f3-10 |
| Terminal stance | 30-50 percent | heel lifts, weight rolls to forefoot; propulsion | f10-17 |
| Pre-swing / toe-off | 50-60 percent | contralateral IC; knee flexes rapidly, ankle plantarflexes about 20 deg | f17-20 |
| Initial swing | 60-75 percent | limb advances, knee flexes to about 60 deg for clearance | f20-25 |
| Mid-swing | 75-85 percent | foot passes under body, clearance peaks | f25-28 |
| Terminal swing | 85-100 percent | leg extends ahead, decelerates for heel strike | f28-33 |

Table 11-1. Gait cycle phases (RLA terms \[12\]; stance = contact = 0-60 percent, swing = 60-100 percent).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 27 -->

#### Original Guide Page 33

### 11.2  B. Deriving the numbers from speed

Preferred adult walking speed is about 1.4 m/s at a cadence near 110 steps/min \[14\]; step length = speed / (cadence/60) = 1.4 / 1.833 = 0.764 m; gait cycle (two steps) = 2 x 0.764 / 1.4 = 1.09 s = 32.7 frames at 30 fps - round to 33 frames per cycle and the contact interval (60 percent) is 20 frames (the worked example's contact table, Fig. 14-1B/Table 14-2, uses exactly these). Keep speed, cadence and step length consistent: they form a triangle (speed = step length x cadence/60 x 2 steps per cycle... verify: speed = stride length x cycles per second). Cadence presets: slow stroll 0.9 m/s / 90 steps/min; brisk 1.8 m/s / 125; walk-run transition near 2.0 m/s \[15\] - above it, switch gaits (flight phase appears, stance fraction drops toward 35-40 percent, both feet leave the ground: assumption on exact fractions, transition speed verified \[15\]).

### 11.3  C. The pelvis and feet: curves, not poses

Whole-body vertical oscillation during walking has a peak-to-peak centre-of-mass excursion of about 4-5 cm

\[16\] - two minima at double support, two maxima near mid-stance, i.e. two full oscillations per cycle, y(t) = A (1 - cos(4 pi phi)) / 2 with A = plus/minus 2 cm. Lateral sway is one oscillation per cycle toward the stance foot, amplitude 2-4 cm (plus/minus 2.5 cm used here). Pelvis transverse rotation about plus/minus 4 deg and a small pelvic list complete the "determinants of gait" family - modern measurements show rotation and list contribute little to centre-of-mass flattening at normal speeds, so treat them as characterizing detail, not mechanism. Swing-foot clearance peaks near 2 cm at mid-swing; heel height rises smoothly from toe-off (Fig. 11-1 plots both families; these are the curves the engine samples).

Figure 11-1. A: pelvis vertical and lateral curves over one 33-frame cycle. B: swing clearance and heel lift curves (author-computed).

Foot targets

Heel-strike position for the next step = current stance foot position + step length along the heading, offset plus/minus half the hip width to each side; during swing, the foot target follows the clearance curve B of Fig. 11-1 (toe path from toe-off point to the next heel-strike point, peak 2 cm). The two-bone leg solver (C7.2) takes the ankle target; pole vector points forward (knee bends forward). Foot orientation: pitch from dorsiflexed at IC through plantarflexed at toe-off, yaw = heading.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 28 -->

#### Original Guide Page 34

### 11.4  D. Foot locking in world space (planted-foot correction)

Foot sliding - the foot drifting while "planted" - is the most visible locomotion bug. Its causes: pelvis driven by a formula that does not match the stride, foot targets re-derived each frame from the drifting pelvis, or float drift in the phase arithmetic. The fix is world-space locking: during a contact interval the foot's world position (heel, then ball for the toe rocker) is frozen once at interval start; each frame the leg IK solves to the frozen point, and any residual error is absorbed by pelvis compensation (shift the pelvis toward the foot, clamped) - never by moving the foot. The worked example's implementation is in C14.5 (fixFoot); its numeric recovery case is C14.6.

Knee popping and pelvis compensation

• Knee pop: solved knee angle jumps 20+ deg between frames. Causes: target crossed the leg's reachable

annulus, or pole vector flipped. Diagnose by logging cos(theta) per frame; fix by clamping d (C7.3) and keeping the pole forward.

• Pelvis drop at IC (hip of swing side dips 3-5 deg) and rise at midstance keep the shoulders level-ish; skipping

the drop makes the walk look floaty (assumption, staged by eye).

• Double support is the danger zone: both legs' IK are active and the pelvis is at its lowest; keep the pelvis path

C1 there (no velocity reversal spikes) or the weight-transfer will visibly hitch.

### 11.5  E. Starts, stops, turns, stairs, transitions

• Start: 2-3 accelerating steps; lean the pelvis 5-8 deg forward before the first heel strike; step length grows

from about 0.5 m to the steady 0.76 m.

• Stop: decelerate over 2 steps; final step is longer, pelvis lowers slightly and settles back over the stance foot

(weight transfer backwards), arms settle last (spring ladder, C9.3).

• Turn: heading changes in steps; the outside foot takes longer arcs (step length asymmetry about 10-20

percent, assumption); reduce speed to about 0.8x while yawing.

• Stairs: knee flexion +20-30 deg; foot clearance raised to 4-5 cm; plant on the ball of the foot going up, heel

going down; keep the pelvis oscillation but at larger amplitude.

• Walk-to-run transition near 2.0 m/s \[15\]: switch phase generator (running has a flight phase, no double

support), increase arm swing amplitude and elbow bend; crossfade over 2-3 strides.

### 11.6  F. Extraction

Signature: createGait({speed = 1.4, cadence = 110, fps = 30, seed}) -&gt; {cycleFrames, contactFrames, stepLength, footTargets(frame), pelvisCurves(frame)}. Rules: derive all timing from (speed, cadence); lock contacts in world space; pelvis vertical = 2 oscillations/cycle at plus/minus 2 cm; lateral = 1 oscillation toward stance; clamp leg targets; pole forward; never move a planted foot. Sources: \[12\], \[14\], \[15\], \[16\], C7.2, C10.2.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 29 -->
