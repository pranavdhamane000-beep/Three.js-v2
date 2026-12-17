[Package index](../index-human-19-21.md) · [Guide 20: Biomechanics](index.md)

# 20.3 · Kinetic chains — driving the body from one phase clock

**Guide 20 · Topic 3** · File `kinetic-chains.md`

**Read when** a walk, turn or stop looks segmented — arms dead, head glued, pelvis square — and you need the phase dependencies and amplitudes that couple foot, knee, hip, spine, trunk, arms and head into one chain.
**Required inputs** [../interface-human-19-21.md](../interface-human-19-21.md) (§2 joint IDs, §3 DoF conventions, §9 seeded variation); gait events and timing from [../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md) and worked example [S9], [S16], [S19], [S20]; COM/pelvis geometry from [segment-mechanics.md](segment-mechanics.md).
**Expected outputs** an amplitude set per character/speed; a chain driver that maps gait phase to pelvis, spine, chest, arm and head targets; left/right asymmetry hooks; review criteria for chain coupling.
**Prerequisites** [segment-mechanics.md](segment-mechanics.md), [trajectory-design.md](trajectory-design.md) · **Related** [movement-quality.md](movement-quality.md), [../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md), [../19-full-body-ik/kinematic-chain.md](../19-full-body-ik/kinematic-chain.md) · **Revision notes** [scope and corrections](../motion-integration.md)

## Contents

1. [The chain and its dependency graph](#the-chain-and-its-dependency-graph)
2. [Symbol table](#symbol-table)
3. [Phase dependency — what each segment does at each gait event](#phase-dependency--what-each-segment-does-at-each-gait-event)
4. [Foot-to-pelvis coupling and the loading response](#foot-to-pelvis-coupling-and-the-loading-response)
5. [Hip and knee coordination](#hip-and-knee-coordination)
6. [Spine curvature, pelvic tilt and pelvic rotation](#spine-curvature-pelvic-tilt-and-pelvic-rotation)
7. [Trunk counter-rotation and arm swing](#trunk-counter-rotation-and-arm-swing)
8. [Head stabilization](#head-stabilization)
9. [Amplitudes, speed dependence and left/right asymmetry](#amplitudes-speed-dependence-and-leftright-asymmetry)
10. [Drive from phase, not per-bone oscillators](#drive-from-phase-not-per-bone-oscillators)
11. [Reference implementation](#reference-implementation)
12. [Worked example — chain outputs at two cycle fractions](#worked-example--chain-outputs-at-two-cycle-fractions)
13. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
14. [Pitfalls and corrections](#pitfalls-and-corrections)

## The chain and its dependency graph

```mermaid
flowchart LR
  PHI["gait phase phi (one clock)"] --> PELV["pelvis: yaw, list, height, sway"]
  PELV --> SPINE["spine curvature"]
  SPINE --> CHEST["chest counter-rotation"]
  CHEST --> ARM["arm swing (opposite same-side leg)"]
  CHEST --> NECK["neck compensation"]
  NECK --> HEAD["head stabilized in space"]
  PELV --> LEG["hip/knee coordination per leg"]
  LEG --> FOOT["foot contact events (heel-off, toe-off)"]
  FOOT -- "retime phase on events" --> PHI
```

In plain language: a single clock (the gait cycle) moves the pelvis first; the spine, chest,
arms and head are *reactions* to the pelvis rather than independent movers, and the feet
report contact events back so the clock stays honest.

This is also the physics. Angular momentum redistributed internally (trunk vs arms) costs no
step; the pelvis path sets where the COM travels ([segment-mechanics.md](segment-mechanics.md));
and passive dynamics alone make walking arms swing near-out-of-phase with the legs
[Collins2009](sources.md#collins2009). Every channel below is therefore a **deterministic function of one phase
variable** plus a shared amplitude set — never a collection of independent oscillators.

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `φ` | gait-cycle phase in `[0, 1)`, anchored at L initial contact | – |
| `T_c` | gait cycle duration | s |
| `θ_p` | pelvis yaw (about world +Y; positive = turn toward the character's left) | rad |
| `A_p` | pelvis yaw amplitude | rad |
| `θ_list` | pelvic list (roll about forward axis; positive = left hip down) | rad |
| `A_list` | pelvic list amplitude | rad |
| `Δ` | pelvis vertical excursion peak-to-peak | m |
| `A_lat` | pelvis lateral sway amplitude | m |
| `θ_c` | chest yaw; `k_c` coupling ratio | rad, – |
| `θ_arm` | shoulder pitch swing (positive = forward) | rad |
| `A_a` | arm swing amplitude | rad |
| `θ_head` | neck compensation yaw | rad |
| `s` | stance fraction of the cycle | – |

## Phase dependency — what each segment does at each gait event

Anchor `φ = 0` at **left initial contact** and use the event table of the reference walk
([S9.2], Alex at 1.30 m/s, `T_c = 1.0811 s`, 32.43 frames at 30 fps; event names follow the
standard gait-analysis cycle [Whittle2007](sources.md#whittle2007), [PerryBurnfield2010](sources.md#perryburnfield2010)):

| φ | event [S9.2] | frame (30 fps) | pelvis | chest/arms | head |
| --- | --- | --- | --- | --- | --- |
| 0.00 | L initial contact | 0.00 (0) | square, height dipping into DS | neutral swing crossover | level |
| 0.12 | R toe-off (contralateral) | 3.89 (4) | starts yawing toward R, R hip starts to drop | arms begin counter-swing | level |
| 0.31 | mid R swing (single support) | 10.05 (10) | max yaw toward R, max list, height maximum | L arm near forward peak | level |
| 0.38 | L heel-off | 12.32 (12) | still toward R; stance heel rises [S8.1] | arms passing neutral | level |
| 0.50 | R initial contact | 16.22 (16) | square again, height minimum ahead | arms near neutral | level |
| 0.62 | L toe-off | 20.11 (20) | starts yawing toward L | arms counter-swing | level |
| 0.81 | mid L swing | 26.10 (26) | max toward L, L hip down, height maximum | R arm forward peak | level |
| 0.88 | R heel-off | 28.54 (29) | still toward L | arms crossing neutral | level |
| 1.00 | L initial contact (next) | 32.43 (32) | square | crossover | level |

The table is the contract between [../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md)
(which owns the event schedule) and this file (which owns the reactions). Stance/swing and
double-support fractions themselves shift with speed — see
[Amplitudes, speed dependence and left/right asymmetry](#amplitudes-speed-dependence-and-leftright-asymmetry).

## Foot-to-pelvis coupling and the loading response

- **Loading response**: at initial contact the leading leg accepts weight and flexes. The
  classical description is ~15° of stance-knee flexion during the first part of stance
  [PerryBurnfield2010](sources.md#perryburnfield2010); the package's geometry check: with 15° knee flexion the hip→ankle
  distance drops to 0.8519 m from 0.8592 m ([S20.2]). That small geometric shortening plus
  ankle plantarflexion control is what produces the controlled downward "give" instead of a
  bounce.
- **Pelvis height**: with straight legs in double support at a full 0.7027 m step the pelvis
  would sit at 0.8591 m versus 0.9342 m at midstance — a geometric drop of 0.0751 m ([S20.1]).
  Real walkers smooth this with the gait "determinants" (pelvic rotation and list, knee flexion)
  so the *observed* COM excursion is only 0.020–0.035 m ([S20.4], [Winter2009](sources.md#winter2009)); the package's
  two study speeds use 0.020 m and 0.028 m ([S16.1], [S16.2]). Author the pelvis with the
  small smoothed value, never the raw 0.0751 m geometric drop — the raw value reads as a
  stomping march.
- **Foot roll feeds the pelvis**: heel rise at heel-off is 0.0592 m at 18° of foot pitch about
  the ball ([S8.1]); the roll event times (heel-off at φ 0.38/0.88, toe-off at 0.62/1.12)
  retime the phase clock when steps are edited (feedback arrow in the diagram). The roll
  geometry itself belongs to [../21-locomotion/foot-roll-and-lock.md](../21-locomotion/foot-roll-and-lock.md).

## Hip and knee coordination

The swing hip advances while the knee flexes more than at any other phase; the stance knee
flexes a little (loading response) then re-extends. Two illustrative anchors:

- Swing knee at stair placement reaches 60.05° when the hip→ankle distance is 0.7440 m
  ([S11.1]) — an extreme case that brackets the level-walking swing knee range.
- Knee flexion is a hinge ([../interface-human-19-21.md](../interface-human-19-21.md) §8: `shin.*`
  pitch `[0, 155]`°): the knee can only flex, so any "backward knee" artifact comes from the
  chain driver commanding hip pitch without matching knee flexion. Coordination rule
  (engineering default): swing knee flexion ≈ 30–45° for level walking steps, ramping from
  ~15° at heel-off to peak at mid-swing and releasing before initial contact; keep the pair
  (hip pitch, knee flexion) consistent with the two-bone distance checks of
  [../19-full-body-ik/limb-solvers.md](../19-full-body-ik/limb-solvers.md) so the foot lands
  where the plan promised.

Phase lock: hip flexion peaks near mid-swing, knee flexion peaks slightly *before* mid-swing
(the foot clears the ground while the thigh still advances) — an overlap relationship, not a
shared peak. Getting this wrong is the classic "clockwork leg" artifact.

## Spine curvature, pelvic tilt and pelvic rotation

- **Pelvic rotation (yaw)**: the pelvis advances toward the swinging leg, order of ±4° at free
  walking speed [Inman1981](sources.md#inman1981); the package treats 4° at 1.00 m/s growing to 6° at 1.40 m/s as an
  **artistic default** scaled from that literature order.
- **Pelvic list (frontal tilt)**: the swing-side hip drops a few degrees [Inman1981](sources.md#inman1981); package
  artistic default 4°, phased like the yaw (same `sin` clock, see implementation).
- **Spine curvature**: lumbar and thoracic segments follow the pelvis with lag and reduced
  amplitude, distributing the rotation so no single joint spikes. Interface limits
  (`spine` yaw ±35°, `chest` yaw ±30°) are far above walking needs; walking uses only a few
  degrees per joint. Author the spine as 60–70% of the chest's counter-rotation, split between
  `spine` and `chest` (engineering default), which keeps curvature continuous rather than
  hinged at one level.

## Trunk counter-rotation and arm swing

The chest counter-rotates against the pelvis; the arms amplify the counter-rotation. With
`θ_p` the pelvis yaw and `k_c` the coupling ratio (engineering default 0.5):

`θ_c = −k_c · θ_p`  (chest yaw)

Arm swing is driven by the same clock, out of phase with the *same-side* leg: the left arm
swings forward while the right leg swings forward. In the phase variable above, forward-positive
shoulder pitch is

`θ_arm.L = +A_a · sin(2πφ)`, `θ_arm.R = −A_a · sin(2πφ)`

which puts the left arm peak at φ = 0.25 during right swing. For a later peak shift the phase explicitly. Amplitude is a
strong speed cue: 12.0° at 1.00 m/s versus 28.0° at 1.40 m/s ([S16.1]/[S16.2], typical rows
attributed in [sources.md](sources.md)). Mechanistically, arm swing emerges from passive
shoulder dynamics plus a small active component, and it *reduces* the need for trunk rotation
[Collins2009](sources.md#collins2009) — which is why removing arm swing forces exaggerated chest motion (the "zombie
walk"). Full derivation of the timing curves themselves (why `sin` of one clock works and when
to blend) is [trajectory-design.md](trajectory-design.md).

## Head stabilization

During locomotion the head is stabilized in world space (gaze platform), with small
anticipatory turns; the neck supplies the compensation so that `θ_head_world ≈ 0` while trunk
and chest rotate beneath it [Pozzo1990](sources.md#pozzo1990). Package rule (engineering default): neck yaw
compensation cancels 80% of the accumulated chest+pelvis yaw,

`θ_head = −0.8 · (θ_p + θ_c)`

leaving a small residual that reads as natural. Vertical: the neck damps the pelvis bob with a
low-pass (see the passive-lag follower in [movement-quality.md](movement-quality.md)) so the
gaze point stays smooth while the COM travels 0.020–0.028 m vertically ([S16.1]/[S16.2]).

## Amplitudes, speed dependence and left/right asymmetry

Speed is the biggest lever on the whole chain. Package worked example ([S16.1] = 1.00 m/s,
[S16.2] = 1.40 m/s; "typ." rows are literature ranges attributed in [sources.md](sources.md)):

| Quantity | 1.00 m/s | 1.40 m/s | What changes |
| --- | --- | --- | --- |
| step length | 0.60 m | 0.75 m | stride grows with speed |
| cadence | 1.667 steps/s (100/min) | 1.867 steps/s (112/min) | both step *and* rate grow |
| cycle `T_c` | 1.2000 s | 1.0714 s | everything compresses |
| stance fraction | 64% | 60% | stance shortens |
| double support total | 28% | 20% | DS shrinks fastest — the primary speed cue |
| XCoM offset | 0.3183 m | 0.4456 m | recovery thresholds rise ([S16]) |
| arm swing (typ.) | 12.0° | 28.0° | arms amplify fastest of all channels |
| COM vertical excursion (typ.) | 0.020 m | 0.028 m | bounce grows |
| GRF first peak (typ.) | 1.10 BW | 1.20 BW | force peaks grow ([Weyand2000](sources.md#weyand2000)) |

Timing/stride/posture/effort therefore change *together*; deriving one from another is
[movement-quality.md](movement-quality.md)'s job. **Left/right asymmetry** is seeded, bounded
and frozen while contacts are locked (interface §9): stride jitter ±3% per step from the
`stride` channel ([S19.1]), arm-swing amplitude scaled ±15% per cycle from the `armswing`
channel ([S19.2]). Context strings distinguish sides (`"L"`, `"R"`); a symmetric walk reads as
mechanical, an unbounded one reads as drunk — the bounds exist because the variation is
*controlled* asymmetry.

## Drive from phase, not per-bone oscillators

Rejected approach (marked explicitly): giving each bone its own oscillator
(`upperArm.L = A·sin(ω₁t + φ₁)` per bone) with hand-tuned frequencies. It produces drifting
phase relationships, arm–leg desync on speed changes, and double-support poses that never
repeat — unfixable by tuning because the channels are *independent by construction*. The
package instead evaluates every channel from one phase value:

Pseudocode — do not run as-is (authoritative order per frame):

```text
evaluate frame f at time t = f / fps:
    phi = fract((t - t_cycleStart) / T_c)          # one clock, anchored at L IC
    apply event retiming from foot-roll state      # feedback from 21.3
    pelvis   = pelvisChannels(phi, amplitudes)     # yaw, list, height, sway
    spine    = fractionOf(pelvis, spineGain)       # curvature, lagged
    chest    = -k_c * pelvis.yaw (+ spine carry)
    arms     = armSwing(phi, A_a * variationScale) # seeded per cycle [S19.2]
    head     = -headGain * (pelvis.yaw + chest.yaw)
    legs     = from footstep plan (21.1/21.2), hip/knee consistent with limb IK (19.2)
    contacts = lock/unlock per contact manager (19.5)  # variation frozen while locked
```

## Reference implementation

```javascript
// chainDriver.js — ES2015+ module. One phase clock drives the whole chain.
// No Three.js import needed: outputs are joint-local targets consumed by the Guide 19 stack.
const TAU = Math.PI * 2;
export const rad = (deg) => (deg * Math.PI) / 180;

// Amplitude set per character/speed. A_a from [S16.1]/[S16.2]; A_p, A_list artistic defaults
// scaled from the literature order of about +-4 deg at free speed [Inman1981]; k_c and
// headGain are engineering defaults (see kinetic-chains.md text).
export function amplitudeSet(speed) {
  if (speed >= 1.4) return { A_pDeg: 6, A_listDeg: 4, kc: 0.5, headGain: 0.8,
                             A_aDeg: 28.0, excursionM: 0.028, swayM: 0.018 };
  return { A_pDeg: 4, A_listDeg: 4, kc: 0.5, headGain: 0.8,
           A_aDeg: 12.0, excursionM: 0.020, swayM: 0.020 };
}

// All channel functions take phi in [0,1) anchored at LEFT initial contact ([S9.2] events).
// Pelvis yaw toward the swinging leg: negative (rightward) during R swing (phi ~ 0.31).
export const pelvisYaw = (phi, a) => -a.A_pDeg * Math.sin(TAU * phi);
// Pelvic list: swing-side hip drops, same clock as yaw.
export const pelvisList = (phi, a) => -a.A_listDeg * Math.sin(TAU * phi);
// Chest counter-rotation against the pelvis.
export const chestYaw = (phi, a) => -a.kc * pelvisYaw(phi, a);
// Arm swing: left arm forward at mid RIGHT swing; amplitude pre-scaled by [S19.2] variation.
export const armPitchL = (phi, a) => a.A_aDeg * Math.sin(TAU * phi);
export const armPitchR = (phi, a) => -a.A_aDeg * Math.sin(TAU * phi);
// Neck cancels most of the accumulated yaw so the head stays level [Pozzo1990].
export const headYaw = (phi, a) => -a.headGain * (pelvisYaw(phi, a) + chestYaw(phi, a));
// Pelvis height: highest at mid single support (phi 0.31 / 0.81), lowest in DS (0.06 / 0.56).
// 2 * TAU = two bobs per gait cycle (one per step); a single cos(TAU*phi) term would bob
// once per cycle, which reads as a limp.
export const pelvisHeightOffset = (phi, a) =>
  -(a.excursionM / 2) * (1 - Math.cos(2 * TAU * (phi - 0.31)));
// Lateral sway toward the stance leg, one cycle per period.
export const pelvisSway = (phi, a) => a.swayM * Math.sin(TAU * (phi - 0.06));

// One-frame evaluation. variation = { strideScale, armScale } from movement-quality.md
// (seeded [S19], frozen while a contact is locked).
export function evaluateChain(phi, speed, variation = { strideScale: 1, armScale: 1 }) {
  const a = amplitudeSet(speed);
  const yaw = pelvisYaw(phi, a) * variation.strideScale;
  return {
    pelvisYawRad: rad(yaw),
    pelvisListRad: rad(pelvisList(phi, a) * variation.strideScale),
    pelvisHeightOffsetM: pelvisHeightOffset(phi, a),
    pelvisSwayM: pelvisSway(phi, a),
    spineYawRad:rad(-.35*a.kc*yaw),
    chestYawRad:rad(-.65*a.kc*yaw),

    armPitchLRad: rad(armPitchL(phi, a) * variation.armScale),
    armPitchRRad: rad(armPitchR(phi, a) * variation.armScale),
    headYawRad:rad(-a.headGain*(1-a.kc)*yaw),
  };
}
```

## Worked example — chain outputs at two cycle fractions

Alex at 1.00 m/s (`T_c = 1.2000 s`, 36.00 frames/cycle, [S16.1]), amplitude set from
`amplitudeSet(1.0)`. Exact sines: `sin(2π·0.31) = 0.9298`, `sin(2π·0.56) = −0.3681`.

At **φ = 0.31** (frame 11.16 ≈ 11, mid right swing):

| channel | formula | value |
| --- | --- | --- |
| pelvis yaw | `−4° × 0.9298` | −3.72° (toward R) |
| pelvic list | `−4° × 0.9298` | −3.72° (R hip down) |
| chest yaw | `+0.5 × 3.72°` | +1.86° (counter-rotation) |
| arm.L pitch | `+12° × 0.9298` | +11.16° (forward peak region) |
| arm.R pitch | `−12° × 0.9298` | −11.16° |
| head yaw | `−0.8 × (−3.72° + 1.86°)` | +1.49° |
| height offset | `−0.010 × (1 − cos(0))` | 0 m (cycle high point) |
| sway | `0.020 × sin(2π(0.31 − 0.06))` | +0.020 m (over stance leg) |

At **φ = 0.56** (frame 20.16 ≈ 20, early double support after R initial contact at φ 0.50):

| channel | value |
| --- | --- |
| pelvis yaw | `−4° × (−0.3681)` = +1.47° (returning through square) |
| chest yaw | −0.74° |
| arm.L pitch | `12° × (−0.3681)` = −4.42° (left arm swinging back as the right leg lands) |
| height offset | `−0.010 × (1 − cos(4π·0.25))` = −0.020 m (cycle low point) |
| sway | `0.020 × sin(2π·0.5)` = 0 m (transferring between feet) |

Cross-checks: the height extremes match the 0.020 m excursion of [S16.1]; the arm extremes
match the 12.0° amplitude; the yaw peak sits between R toe-off (φ 0.12) and R initial contact
(φ 0.50) as the [S9.2] event table demands. Repeating the same evaluation at 1.40 m/s with
`amplitudeSet(1.4)` yields −5.58° pelvis yaw (−6° × 0.9298) and +26.03° arm pitch (+28° ×
0.9298) at φ = 0.31, and −0.028 m height offset at the φ = 0.56 low point (excursion 0.028 m)
— the speed cue set of [S16.2].

## Degeneracies and visible artifacts

- **Per-bone oscillators (rejected)**: channels drift out of phase after any speed change;
  symptoms are arms beating at a different rate than legs and non-repeating double support.
  Cure: delete the independent oscillators, evaluate from one `φ` as above.
- **Counter-rotation sign flips**: chest yawing *with* the pelvis doubles the visual rotation
  and reads as a rope twist. The sign contract is `θ_c = −k_c·θ_p`; verify at φ = 0.31 where
  the pelvis must be rightward and the chest leftward.
- **Head over-compensation**: `headGain = 1.0` makes the head perfectly locked and dead; 0.6
  lets it wander. 0.8 is the package default; tune per shot, never per bone.
- **Full geometric pelvis drop**: using the 0.0751 m straight-leg DS drop ([S20.1]) as the
  bob amplitude instead of the smoothed 0.020–0.028 m excursion makes a march; the
  determinants (yaw/list/knee) exist to absorb it [Winter2009](sources.md#winter2009).
- **Zero double support at walking speeds**: DS 20–28% of the cycle ([S16]) is what separates
  walking from running; deleting it turns a walk into a shuffle-run hybrid.
- **Phase desync after step edits**: if a footstep is re-planned ([../21-locomotion/trajectory-and-footsteps.md](../21-locomotion/trajectory-and-footsteps.md)),
  retime the clock at the contact event; never let `φ` continue on the old schedule.

## Pitfalls and corrections

- Do not treat the ±4° pelvic rotation or 4° list as measured constants — they are the
  literature order at free speed [Inman1981](sources.md#inman1981) turned into artistic defaults; record them in the
  amplitude set.
- Arm swing amplitude is a *typical* range row ([S16.1]/[S16.2]); individuals vary widely
  [Collins2009](sources.md#collins2009). Vary it with the seeded ±15% scale, not by hand per shot.
- Keep spine split, chest coupling and head gain as named engineering defaults in one place
  (the amplitude set) so reviewers can tune per character.
- When both feet are locked (double support), all pelvis channels must be continuous with the
  contact constraints of [../19-full-body-ik/contacts.md](../19-full-body-ik/contacts.md);
  variation freezing (interface §9) is what keeps seeds from fighting locks.
- Symptom-side fixes ("arms look dead", "head bobs", "turn looks ice-skatey") are indexed in
  [diagnosis.md](diagnosis.md). The speed-dependence comparison table lives in
  [biomechanics-study.md](biomechanics-study.md); the phase schedule owner is
  [../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md).
