[Package index](../index-human-19-21.md) · [Guide 21: Locomotion](index.md)

# 21.9 · Locomotion study — idle, first step, walk, turn, stairs, run, stop

**Guide 21 · Topic 9** · File `locomotion-study.md`

**Read when** planning a 17-second illustrative route and inspecting the connection between world motion and foot contacts. The numbers describe an authored route, not evidence of feasible motion.
**Required inputs** [Shared interface](../interface-human-19-21.md) (§5 specs, §9 time); every earlier topic's outputs: [21.1](gait-and-phase.md) timing, [21.2](trajectory-and-footsteps.md) turn, [21.3](foot-roll-and-lock.md) roll, [21.4](terrain-and-stairs.md) stairs, [21.5](whole-body-gait.md) pelvis/arm/gaze, [21.6](transitions.md) seams, [21.8](deterministic-evaluation.md) evaluator.
**Expected outputs** a two-body route, a contact book, pose queries via §21.8 and a moving-platform calculation.
**Prerequisites** [21.1](gait-and-phase.md) · [21.2](trajectory-and-footsteps.md) · [21.6](transitions.md) · [21.8](deterministic-evaluation.md) · **Related** [19.7 solver study](../19-full-body-ik/solver-study.md) · [20.7 biomechanics study](../20-biomechanics/biomechanics-study.md) · **Revision notes** [scope and corrections](../motion-integration.md)

## Contents

1. [Route definition and the master schedule](#route-definition-and-the-master-schedule)
2. [Symbol table](#symbol-table)
3. [Phase-by-phase derivations](#phase-by-phase-derivations)
4. [Frame-indexed schedule with contact IDs](#frame-indexed-schedule-with-contact-ids)
5. [Root trajectory](#root-trajectory)
6. [Pelvis trajectory](#pelvis-trajectory)
7. [The turn inside frames 180-240](#the-turn-inside-frames-180-240)
8. [The stairs inside frames 240-321](#the-stairs-inside-frames-240-321)
9. [Run and stop inside frames 321-477](#run-and-stop-inside-frames-321-477)
10. [Worked example: footfall on a moving platform](#worked-example-footfall-on-a-moving-platform)
11. [Adaptation: the same route for Bri](#adaptation-the-same-route-for-bri)
12. [Implementation notes: the driver and the evaluator](#implementation-notes-the-driver-and-the-evaluator)
13. [Complete listing: `sequence-driver.js`](#complete-listing-sequence-driverjs)
14. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
15. [Pitfalls and corrections](#pitfalls-and-corrections)

## Route definition and the master schedule

Route: start standing (facing +Z), take a first step, walk steadily 5.20 m, turn 90° right
(radius 0.55 m [S10.1]), climb three stair treads (tread 0.28 m, riser 0.17 m [S11.1]) onto an
upper level, accelerate to a run, run steadily on the upper level, decelerate, take final
braking steps, and settle back to idle. All distances are horizontal path lengths. See the amended braking interval and body-specific laws below.

| Phase | t0–t1 (s) | Frames | Distance (m) | Avg v (m/s) |
| --- | --- | --- | --- | --- |
| idle hold | 0.0–1.2 | 0–36 | 0.00 | 0.00 |
| weight shift + first step | 1.2–2.0 | 36–60 | 0.32 | 0.40 |
| steady walk | 2.0–6.0 | 60–180 | 5.20 | 1.30 |
| 90-deg right turn | 6.0–8.0 | 180–240 | 1.10 | 0.55 |
| 3 treads of stairs | 8.0–10.7 | 240–321 | 0.84 | 0.31 |
| run acceleration | 10.7–12.3 | 321–369 | 2.56 | 1.60 |
| steady run | 12.3–14.0 | 369–420 | 5.44 | 3.20 |
| deceleration | 14.0–15.0 | 420–450 | 1.90 | 1.90 |
| final braking | 15.0–15.9 | 450–477 | 0.27 | 0.30 |
| settle to idle | 15.9–17.0 | 477–510 | 0.00 | 0.00 |

Alex covers 17.63 m horizontally in 17 s and climbs 0.51 m. Frame 510 is an exclusive boundary.

```mermaid
flowchart LR
    A[idle 0-36] --> B[first step 36-60] --> C[walk 60-180] --> D[turn 180-240]
    D --> E[stairs 240-321] --> F[run accel 321-369] --> G[steady run 369-420]
    G --> H[decel 420-450] --> I[braking 450-477] --> J[settle 477-510]
```

Plain language: stand still, step out, walk, turn right, climb three steps, speed up to a run,
slow down through braking steps and come to rest — ten phases, 510 frames.

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `s(f)` | cumulative root path distance at frame f | m |
| `ct-*` | contact record IDs (scheme below) | – |
| `v(f)` | commanded speed at frame f | m/s |
| `Δφ` | yaw advance per turn footfall | rad |
| `ω_yaw` | turn yaw rate | rad/s |
| `h_pelvis(f)` | pelvis height above local support | m |
| `P_c` | platform position at contact time | m |
| `θ_c` | platform yaw at contact time | rad |
| `a_local` | planned footfall in platform-local space | m |

## Phase-by-phase derivations

The following windows use the control values defined here, rounded for display.

1. **idle hold** (0–36 f = 1.2 s, 0.00 m): authored settle; no contacts created or released.
   Walking happens in bouts with rests between ([Orendurff2008](sources.md#orendurff2008)) — the idle window is not
   padding, it is the realistic gait rhythm.
2. **Weight shift and first step**. Advance 0.32 m over 0.8 s. For normalized time u use s = 0.32 uᵖ with p = 0.8 v_walk/0.32. This starts at zero speed and reaches v_walk at frame 60.

3. **steady walk** (60–180 f = 4.0 s, 5.20 m): 1.30 m/s × 4.0 s = 5.20 ✓; steps =
   5.20 / 0.7027 = 7.4 [S17.1]; cycle 32.43 f at 30 fps [S9.1] → footfalls every 16.22 f.
4. **Turn**. A quarter-circle radius 0.55 m contributes 0.86394 m. Divide the remaining 0.23606 m between straight approaches. Use cubic Hermite distance with entry speed v_walk and exit speed 0.84/2.7 m/s. Yaw follows arc distance, so the fixed-rate turn of §21.2 is a separate geometry exercise.
5. **Stairs**. Three treads give 0.84 m horizontal and 0.51 m vertical. Horizontal distance eases to zero velocity at the top. Root support height is a continuous reference. The feet sample individual treads.

6. **run acceleration** (321–369 f = 1.6 s, 2.56 m): example convention is a linear ramp
   0→3.20 m/s (avg 1.60 → 0.5·3.20·1.6 = 2.56 ✓). After stairs the character is nearly
   stationary horizontally; treat the ramp as starting from rest (labelled convention of the
   schedule, not a biomechanical claim).
7. **steady run** (369–420 f = 1.7 s, 5.44 m): 3.20 × 1.7 = 5.44 ✓; strides = 5.44 / 2.304 =
   2.4 [S17.1]; contact 7.20 f, flight 3.60 f per transition at 30 fps [S9.4].
8. **deceleration** (420–450 f = 1.0 s, 1.90 m): linear ramp 3.20→0.60 m/s (avg 1.90 →
   1.90 m ✓); compare the single-shot 0.7g stop: 0.7456 m in 0.4660 s [S13.2] — the schedule
   brakes in two gentler stages instead.
9. **Final braking**. Ramp 0.60→0 m/s over 0.9 s. Distance = 0.5 × 0.60 × 0.9 = 0.27 m. A capture-step length is a placement cue, not extra root displacement.
10. **Settle**. The root holds during frames [477,510).

## Frame-indexed schedule with contact IDs

For clarity a single event book uses alternating sides and IDs R1, L2, R3, etc. Idle contacts L0 and R0 end at 64 and 43. Round absolute footfalls and toe-offs separately. The release of a stance is an event of its own. These rows illustrate the Alex book at 30 fps.

| ID | Landing | First frame off | Next same-side landing | Swing frames |
| --- | ---: | ---: | ---: | ---: |
| R1 | 60 | 80 | 92 | 12 |
| L2 | 76 | 96 | 109 | 13 |
| R3 | 92 | 113 | 125 | 12 |
| L4 | 109 | 129 | 141 | 12 |
| R5 | 125 | 145 | 157 | 12 |

Thus frames 76–79 have both feet down. Frame 80 has only L down. In the run, e.g. a touchdown at 376 and release at 383 followed by opposite touchdown at 387 leaves [383,387) in flight. The finite route uses a common authored event clock for both bodies with shorter travel for Bri. Standalone comfortable-cadence estimates in §21.1 do not dictate the exact events of a transition.

## Root trajectory

| Frame | Event | Alex (m) | Bri (m) |
| --- | --- | ---: | ---: |
| 0 / 36 | idle / depart | 0 | 0 |
| 60 | first plant | 0.32 | 0.32 |
| 180 | turn starts | 5.52 | 5.20 |
| 240 | stairs start | 6.62 | 6.30 |
| 321 | top | 7.46 | 7.14 |
| 369 | steady run | 10.02 | 9.38 |
| 420 | decelerate | 15.46 | 14.14 |
| 450 | final brake | 17.36 | 15.84 |
| 477 / 510 | stopped / end boundary | 17.63 | 16.11 |

## Pelvis trajectory

Floor height is the reference for a leg-length-scaled pelvis, not a second root translation. Add ankle height and 97% of the leg length. Apply the small phase modulation in §21.8 and cap the result by the most restrictive ankle. At idle before limiting, Alex gives 0.075 + 0.97 × 0.85925 ≈ 0.9085 m, Bri 0.070 + 0.97 × 0.816 ≈ 0.8615 m. At the upper landing the reference gains 0.51 m only once. The cap can introduce a derivative corner. Plan a smooth conservative envelope when velocity continuity matters.

## The turn inside frames 180-240

At distance d from arc entry, φ = clamp(d/0.55, 0, π/2). World centerline X = 0.55(cos φ−1), Z = entryZ + 0.55 sin φ. The feet at mid-stance use ± hip half-width in rotated lateral coordinates. At φ=π/2 the character faces −X. Strike events 190 R, 206 L, 222 R and 238 L use their own mid-stance sample. The planner does not append another full stride to the end of the arc.

## The stairs inside frames 240-321

At 267, 294 and 321 the right, left and right foot respectively arrive on the new treads. Place the shoe center halfway along its tread. The ankle projection is behind that by footLength/2 − heelBack. The previous level remains under the trailing foot until lift-off. A 0.266 m shoe on a 0.28 m tread leaves just 7 mm at each end when centered. Check the full volume and plan earlier vertical clearance if needed.

## Run and stop inside frames 321-477

Use separately integrated acceleration, constant speed, deceleration and final braking. Half-cycle spacings near 11 frames and contact durations near 7 frames model a run with flight. The explicit transition events are authored samples. They do not establish dynamic stability.

## Worked example: footfall on a moving platform

Platform state (interface §7, [S7]): position P = (0.6000, 0.7500, 1.2000) m, yaw 25.00°,
angular velocity 0.6000 rad/s, linear velocity (0.1500, 0.0000, −0.1000) m/s. The planner
commits a footfall to the platform at local coordinates a_local = (0.0950, 0.0200, 0.7027) m
[the platform-frame step target, [S18]]. When does the foot land, and where is it in the
world?

**Contact time.** The footfall rhythm is one footfall per half-cycle: `t_c = T/2 = 0.5405 s`
[S9.1, S9.3]. The platform yaw advances by ω·t_c = 0.6 × 0.5405 = 0.3243 rad = 18.58°, so
`θ_c = 25° + 18.58° = 43.58°` [S18] — the estimated yaw confirms the timing.

**World position.** Advance the platform center by its linear velocity and rotate the local
anchor by the contact yaw:

```text
P_c   = P + v·t_c = (0.60 + 0.15·0.5405, 0.75, 1.20 − 0.10·0.5405) = (0.6811, 0.75, 1.1459)
world = P_c + R(θ_c) · a_local
      = (0.6811 + 0.0950·cos43.58° + 0.7027·sin43.58°,  0.77,  1.1459 − 0.0950·sin43.58° + 0.7027·cos43.58°)
      = (1.2343, 0.7700, 1.5895)                                [S18] ✓
```

This is a planned anchor, not the ankle itself. Preserve that local point until release and evaluate with the actual support pose at each query. A different anchor has a different angular contribution ω × r. For the evaluator's foot records subtract the rotated heel offset if this planned anchor represents the heel instead of the ankle projection.

## Adaptation: the same route for Bri

Bri walks at 1.22 m/s and runs at 2.80 m/s in this example. Her acceleration covers 1.6 × 2.8/2 = 2.24 m, her run 1.7 × 2.8 = 4.76 m and her deceleration (2.8 + 0.6)/2 = 1.70 m. Keep the temporal beat and adjust placement through the new speed and hip width. If a physical staircase is shared by two actors at one world position, pin the approach distance instead and re-time the first walk. Never move a surveyed staircase silently.

## Implementation notes: the driver and the evaluator

Use [makeSpec](../motion-integration.md) on a §5 input and pass the result to makeStudy with walk and run speeds. The coordinate origin is on the lower floor. A terrain variant must supply local points, relative yaw and support ID for each event, and the corresponding rigid transform at query time. The default support is stationary with identity orientation. For a moving reference, transform the contact at touchdown by inverse support and store relative yaw. [21.8](deterministic-evaluation.md) then samples the same support at arbitrary time. The independent platform example above does not introduce an extra step into this route.

## Complete listing: `sequence-driver.js`

```js
// sequence-driver.js
import {Vector3 as V, Quaternion as Q} from 'three';
import {evaluator} from './evaluator.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>x*x*(3-2*x);
function distance(u,D,T,a,b) {
  return D*smooth(u)+T*u*(1-u)*((1-u)*a-u*b);
}
export function makeStudy(spec,walk,run) {
  const m=spec.measurements, fps=30,N=510, radius=.55;
  const turn=.32+4*walk, stair=turn+1.1, top=stair+.84;
  const arc=Math.PI*radius/2, entry=turn+(1.1-arc)/2;
  const full=top+.8*run, brake=full+1.7*run, slow=brake+(run+.6)/2;
  function progress(f){
    if(f<36) return 0;
    if(f<60) return .32*((f-36)/24)**(.8*walk/.32);
    if(f<180) return .32+walk*(f-60)/fps;
    if(f<240) return turn+distance((f-180)/60,1.1,2,walk,.84/2.7);
    if(f<321) return stair+distance((f-240)/81,.84,2.7,.84/2.7,0);
    if(f<369) return top+.8*run*((f-321)/48)**2;
    if(f<420) return full+run*(f-369)/fps;
    if(f<450) return brake+distance((f-420)/30,(run+.6)/2,1,run,.6);
    if(f<477) return slow+distance((f-450)/27,.27,.9,.6,0);
    return slow+.27;
  }
  function path(s){
    const phi=Math.PI/2*clamp((s-entry)/arc);
    const p=new V(radius*(Math.cos(phi)-1)-Math.max(0,s-entry-arc),0,
                  Math.min(s,entry)+radius*Math.sin(phi));
    return {p,yaw:-phi};
  }
  // Each pair is [strike, toe-off). A step extends the same foot only on its next strike.
  const events=[[60,80],[76,96],[92,113],[109,129],[125,145],[141,161],
    [157,177],[174,194],[190,210],[206,226],[222,244],[238,271],
    [267,298],[294,325],[321,339],[336,349],[351,361],[364,372],
    [376,383],[387,394],[398,405],[409,416],[420,428],[431,442],
    [443,459],[457,510],[474,510]];
  function root(f){
    const s=progress(f), route=path(s);
    const i=events.findLastIndex(([start])=>start<=f);
    const start=i<0?36:events[i][0], next=events[i+1]?.[0]??510;
    const phase=i+clamp((f-start)/(next-start));
    const floor=.51*smooth(clamp((f-240)/81));
    return {...route,floor,stepPhase:phase,
      drive:smooth(clamp((f-36)/24))*smooth(clamp((477-f)/34))};
  }
  function place(side,id,start,end,station,height) {
    const {p,yaw}=path(station), offset=(side==='L'?1:-1)*m.hipHalfWidthM;
    p.x+=offset*Math.cos(yaw);p.z-=offset*Math.sin(yaw);
    const supportId='level-'+Math.round(height/.17);
    return {side,id,start,end,local:p.toArray(),yaw,supportId,lift:start>=267&&start<=336 ? .12 : .085};
  }
  const steps=[place('L','L0',0,64,0,0),place('R','R0',0,43,0,0)];
  const center=m.footLengthM/2-m.heelBackM;
  events.forEach(([start,end],i)=>{
    const side=i%2?'L':'R';
    let s=progress((start+end)/2), level=0;
    if(start<267) s=Math.min(s,stair-(m.footLengthM-m.heelBackM)-.01);
    else if(start<=321) {
      level=(start-240)/27;
      s=stair+(level-.5)*.28-center;
    } else {
      level=3;
      if(end===N) s=progress(477);
    }
    steps.push(place(side,side+(i+1),start,end,s,.17*level));
  });
  const support=id=>({p:new V(0,.17*Number(id.slice(6)),0),q:new Q()});
  return evaluator(spec,{N,fps,root,support,steps,version:1});
}
```

The two calls are makeStudy(makeSpec(alex),1.30,3.20) and makeStudy(makeSpec(bri),1.22,2.80). Both expose evaluate(frame) and poseAtTime(seconds). An edited path changes placement via path and progress. A substantially different route needs a fresh event plan.

## Degeneracies and visible artifacts

The finite plan illustrates timing, including shared transition windows. It is not a general footstep optimizer. Clipping a candidate to a tread can produce unusually short strides. Reject infeasible reach, ankle limits or shoe clearance and adjust the path or event times. The swing law does not match arbitrary moving-platform endpoint velocities. Use Hermite endpoints with support velocity including the angular term for that extension.

## Pitfalls and corrections

Keep vertical support displacement out of the trajectory root if the pelvis already accounts for it. Keep surface IDs stable through a hold. Do not infer friction or balance from a completed sequence of kinematic samples. See [diagnosis](diagnosis.md).
