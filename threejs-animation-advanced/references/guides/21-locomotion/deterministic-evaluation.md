[Package index](../index-human-19-21.md) · [Guide 21: Locomotion](index.md)

# 21.8 · Deterministic evaluation — one evaluator, reproducible poses, no hidden state

**Guide 21 · Topic 8** · File `deterministic-evaluation.md`

**Read when** you need reproducible random access to a planned pose, support anchors and leg diagnostics.
**Required inputs** [Shared interface](../interface-human-19-21.md) (§1 units, §5 `CharacterSpec`, §6 `PoseSample`, §9 time/determinism rules); all plans from [21.1](gait-and-phase.md), [21.2](trajectory-and-footsteps.md), [21.4](terrain-and-stairs.md); variation streams [S19].
**Expected outputs** the complete persistent-state ledger; the plan-once/evaluate-many architecture; fixed-tick checkpoint semantics; seeded variation with [S19] sample values; fractional-time evaluator with exact integer-frame agreement; cut/loop rules; the complete `evaluator.js` listing.
**Prerequisites** [21.1](gait-and-phase.md) · [21.2](trajectory-and-footsteps.md) · **Related** [19.5 contacts](../19-full-body-ik/contacts.md) · [19.6 balance](../19-full-body-ik/balance-control.md) · [20.4 trajectory design](../20-biomechanics/trajectory-design.md) · **Revision notes** [scope and corrections](../motion-integration.md)

## Contents

1. [Evaluator contract: inputs and outputs](#evaluator-contract-inputs-and-outputs)
2. [Symbol table](#symbol-table)
3. [Plan once, evaluate many: the state ledger](#plan-once-evaluate-many-the-state-ledger)
4. [Step scheduling as a precomputed pure function](#step-scheduling-as-a-precomputed-pure-function)
5. [Fixed dynamics ticks and checkpoints](#fixed-dynamics-ticks-and-checkpoints)
6. [Seeded variation with frozen contacts](#seeded-variation-with-frozen-contacts)
7. [Fractional-time queries: poseAtTime](#fractional-time-queries-poseattime)
8. [Cut handling and loop endpoints](#cut-handling-and-loop-endpoints)
9. [Constraint iteration order per frame](#constraint-iteration-order-per-frame)
10. [Replay verification and diagnostics](#replay-verification-and-diagnostics)
11. [Complete listing: `evaluator.js`](#complete-listing-evaluatorjs)
12. [Degeneracies and visible artifacts](#degeneracies-and-visible-artifacts)
13. [Pitfalls and corrections](#pitfalls-and-corrections)

## Evaluator contract: inputs and outputs

```text
Inputs : PathSpec (waypoints/arcs, speeds per segment)
         TerrainProvider (analytic or raycast, [21.4])
         CharacterSpec (interface section 5)
         SupportTable (supportId -> transform function of t; may move/rotate)
         query (integer frame | fractional time t)
Output : PoseSample with FK residuals and plan revision. Optional tick state is separate.
```

The evaluator is a **pure function of (inputs, query)**. Identical inputs and the same query
produce the same pose for a fixed numerical environment and immutable plan. Cross-engine bit identity is not guaranteed. Never store the last

displayed pose" as state; if a value cannot be recomputed from the inputs and the query, it
must live in the ledger below with an explicit reconstruction rule.

## Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `frame` | integer frame index in [0, N) | – |
| `fps` | public frame rate | 1/s |
| `t = frame/fps` | public time | s |
| `T` | exact gait cycle time | s |
| `φ(t)` | gait phase = ((t − t₀)/T) mod 1 | – |
| `ε_tick` | dynamics tick length (1/120 s) | s |
| `k_fnv` | 32-bit FNV-1a hash of the variation context | – |
| `u_c(k)` | k-th mulberry32 sample for channel c | [0,1) |
| `H_state` | rolling hash of the tick state (checkpoint tag) | – |
| `plan_version` | monotonically increasing plan revision | – |

## Plan once, evaluate many: the state ledger

Everything persistent is listed here; anything not in this table must not exist.

| # | State item | Owner stage | Reconstructed by |
| --- | --- | --- | --- |
| 1 | Footfall plan (all future placements, headings, feet) | root planner [21.2] | pure function of PathSpec + CharacterSpec + seed; recomputed whole when inputs change (`plan_version`++) |
| 2 | Phase clocks (per active gait): `t_cycle0`, `T` | [21.1] clock | derived from the plan's footfall indices; never advanced incrementally |
| 3 | Contact book: records with `[startFrame, endFrame)`, anchors in support space | contact manager [19.5] | rows of the footfall plan; carried anchors re-projected per tick from SupportTable |
| 4 | Terrain query cache (per footfall: height/normal, provider version) | terrain layer [21.4] | re-queried per plan revision; cache keyed by (footfall id, provider version) |
| 5 | Variation streams: per (seed, channel, context) RNG position | variation module | recomputed on demand via `mulberry32(fnv1a(seed + ":" + channel + ":" + context))` — see [S19]; stateless per sample index |
| 6 | Inertialization offsets (transition seams) | transitions [21.6] | captured at seam events; decay is a closed form of elapsed time from the seam, so scrubbing recomputes it exactly |
| 7 | Optional dynamics | fixed 120 Hz | replay from tick 0 or a checkpoint of this exact plan |
| 8 | Diagnostics history (residuals, hashes) | evaluator | recomputed with the pose; only cached for speed |

Rules that make the ledger safe:

- Items 1–6 are **functions of the query**, not accumulators. Item 7 is the only true
  integrator; §5 gives its replay semantics.
- The plan is immutable during a `plan_version`; edits (replans, stride warps) create a new
  version with a new plan object. Old versions remain retrievable for debugging.
- Contact anchors live in support-local space (interface §7); world positions are derived per
  tick from the current support transform — the ledger never stores world anchors.

## Step scheduling as a precomputed pure function

Footfalls are scheduled **for the whole plan** before frame 0 renders, from the same inputs
the planner always uses ([21.2](trajectory-and-footsteps.md)): alternating feet, half-cycle
spacing from the phase clock, stride bounds, seeded jitter (±3% stride [S19.1], frozen while
contacts are locked, interface §9). A query at arbitrary frame `f` then resolves:

```text
activeContact(f)   = record with startFrame <= f < endFrame     (half-open, interface §6)
nextFootfall(f)    = min{ k : plan[k].frame >= f }
swingTarget(f)     = plan[nextFootfall(f)].position (plus stride-warp correction)
phase(f)           = ((f/fps - t0) / T) mod 1, phase name from the [21.1] window table
```

Binary search gives O(log K) lookup in sorted starts. The compact listing below scans each side in O(K) for readability. End of stance is toe-off, strictly before the next same-side strike except for explicitly held idle contacts.

## Fixed dynamics ticks and checkpoints

Where dynamics apply (balance corrections, momentum decay, [19.6](../19-full-body-ik/balance-control.md),
[20.6](../20-biomechanics/dynamic-recovery.md)), integration uses fixed `ε_tick = 1/120 s`
(interface §9): render frames **sample** tick state, never advance it. Determinism across
random access is achieved by one of two declared modes:

Replay from tick zero, or from the latest immutable state at or before the requested tick. Key checkpoints by all inputs including terrain, support motion, timestep, initial state, events and solver revision. Discard the cache on edits. For a fractional query advance only a copy through any remaining subinterval. Never save that fractional state as an integer tick.

```js
// Optional dynamics adapter. advance(state,t,dt) is the caller's deterministic
// integrator. Each cache is private to one immutable plan and initial state.
export function makeReplay(initial,advance){
  const cache=new Map([[0,structuredClone(initial)]]);
  return t=>{
    if(!(Number.isFinite(t)&&t>=0)) throw RangeError('time');
    const n=Math.floor(120*t);
    let start=n-n%120;
    while(!cache.has(start)) start-=120;
    let state=structuredClone(cache.get(start));
    for(let i=start;i<n;i++){
      state=advance(state,i/120,1/120);
      if((i+1)%120===0) cache.set(i+1,structuredClone(state));
    }
    return t>n/120?advance(state,n/120,t-n/120):state;
  };
}
```

Track error in the integrated quantity against a stated tolerance. A fixed time step by itself says nothing about convergence. The kinematic route below has no hidden integrator.

## Seeded variation with frozen contacts

Use [variation.js in 20.5](../20-biomechanics/movement-quality.md). For stride index i on side L, take sample i from seed:stride:L. For arms use seed:armswing with cycle index i. Do not also hash the index into the key. Apply a step adjustment at planning time, honor reach limits and freeze each anchor until release. The worked route holds prescribed distances fixed and varies only arm amplitude.

## Fractional-time queries: poseAtTime

`poseAtTime(t)` serves shutter sampling and scrubbing (interface §9). Contract:

1. **Exactness**: at `t = frame/fps` it returns *exactly* the integer-frame result — same
   contacts, same rotations, bit-equal where the pipeline is analytic. Implemented by routing
   `t` through the same analytic curves (minimum-jerk profiles [20.4](../20-biomechanics/trajectory-design.md);
   the [S12] peaks are analytic, so intermediate times are exact curve values, never
   finite-difference approximations).
2. **Contact half-open semantics**: a contact is active iff `startFrame ≤ ⌊t·fps⌋ < endFrame`
   and, for fractional t strictly inside a frame, the active set is the one the *frame floor*
   would report; blend weights ramp inside the acquire/release windows (default 3 frames,
   engineering default) so motion is continuous while contact sets stay discrete.
3. **Quaternion interpolation** for any stored-keyframe channel uses spherical interpolation
   (Three.js `Quaternion.slerpQuaternions` [ThreejsDocs](sources.md#threejsdocs)); scalar channels interpolate on the
   same normalized clock.
4. **No time as accumulator**: every function takes absolute `t`; nothing integrates "since
   last call".

## Cut handling and loop endpoints

- **Cut** (hard edit to a new shot/plan): create a new plan instance (`plan_version++`), zero
  all inertialization offsets, rebuild the contact book from the new plan. A cut frame emits a
  diagnostic `cut: true`; there is no "carry-over" state across a cut by definition. If the
  incoming plan needs continuity (same character mid-walk), seed its phase from the outgoing
  plan's phase *at the cut frame* — a computed value, not stored state.
- **Loop**. Pair periodic records across N by splitting them into [start,N) and [0,end−N). Evaluate time modulo N only for an explicitly cyclic plan with matching transforms and derivatives up to any declared root displacement. This one-shot route rejects queries outside [0,N).

- **Boundary semantics**: `φ = 1.0` is the *next* cycle's 0; comparisons use `φ mod 1` with a
  half-open rule so no event double-fires at the wrap.

## Constraint iteration order per frame

The per-frame solve order (mirrors the [21.5](whole-body-gait.md) writer table; each stage
reads only earlier stages' outputs):

```text
 1. resolve supports      SupportTable(t) -> transforms, velocities
 2. terrain queries       per pending footfall + stance markers ([21.4])
 3. contact carry         re-project anchors to world ([19.5])
 4. root pose             planner root stream at t ([21.2])
 5. pelvis profile        authored vertical/lateral/rotation ([21.5])
 6. optional dynamics     sample the checkpointed correction before leg IK
 7. pelvis feasibility    intersect the leg reach envelopes
 8. leg IK                solve to stance and swing targets
 9. arms/head             authored phase or higher-priority interaction
10. diagnostics           measure actual FK marker errors

```

A general iterative controller must re-solve all affected legs after each pelvis correction. This example has no external reach target and computes a common upper bound before the analytic leg pass.

## Replay verification and diagnostics

At 30 fps, t = 8 s selects frame 240. A contact ending there is absent. Only the pose at the actual query time supplies event state. A tiny floating-point snap at integer boundaries prevents division/multiplication roundoff from selecting frame 239. No following frame is read. In the last shutter interval use valid sample times below N/fps.

The reference below is for the generated skeleton, rigid horizontal supports, flat-foot contact and analytic swing. The planner supplies the timed path and support-local **ankle projection** at each landing. The public contact converts that projection to a heel anchor. Extensions for [rolling contact](foot-roll-and-lock.md), [shoe sweeps](terrain-and-stairs.md) and [coupled tasks](../19-full-body-ik/multi-effector-ik.md) are separate. A residual indicates an infeasible or clamped target, never an instruction to slide an anchor. The basic pass enforces knee range, not a full anatomical cone solver.

## Complete listing: `evaluator.js`

```js
// evaluator.js — sibling modules as listed in motion-integration.md
import {Vector3 as V, Quaternion as Q, Matrix4} from 'three';
import {forwardKinematics} from './kinematic-chain.js';
import {solveTwoBoneIK} from './limb-solvers.js';
import {armScale} from './variation.js';
const X=new V(1,0,0), Y=new V(0,1,0);
const rotation=(axis,r)=>new Q().setFromAxisAngle(axis,r);
const ease=u=>u*u*u*(10+u*(-15+6*u));
const sides=['L','R'];
export function evaluator(spec,plan) {
  const {fps,N,root,support,steps,version}=plan, m=spec.measurements;
  const joints=new Map(spec.joints.map(j=>[j.id,j]));
  const bind=id=>new Q(...joints.get(id).restQuaternion).normalize();
  const L=m.thighM+m.shankM, footRest=new Q(0,Math.SQRT1_2,Math.SQRT1_2,0);
  const books=sides.map(side=>steps.filter(c=>c.side===side).sort((a,b)=>a.start-b.start));
  for(const book of books) {
    if(book[0]?.start!==0||book.at(-1)?.end!==N) throw Error('need idle contacts');
    book.forEach((c,i)=>{
      if(!Number.isInteger(c.start)||!Number.isInteger(c.end)||c.start>=c.end||
         (i&&book[i-1].end>=c.start)) throw Error('invalid stance/swing');
    });
  }
  function anchor(c,f) {
    const S=support(c.supportId,f/fps);
    const p=new V(...c.local).applyQuaternion(S.q).add(S.p);
    const q=S.q.clone().multiply(rotation(Y,c.yaw));
    return {p,q};
  }
  function foot(book,f) {
    const i=book.findLastIndex(c=>c.start<=f), c=book[i];
    if(f<c.end) return {...anchor(c,f),contact:c};
    const next=book[i+1], u=(f-c.end)/(next.start-c.end);
    const A=anchor(c,c.end), B=anchor(next,next.start);
    const p=A.p.clone().lerp(B.p,ease(u));
    // Lift first and settle last on stairs. The planner must check shoe clearance.
    const top=Math.max(A.p.y,B.p.y)+next.lift;
    p.y=u<.5?A.p.y+(top-A.p.y)*ease(2*u):top+(B.p.y-top)*ease(2*u-1);
    return {p,q:A.q.slerp(B.q,ease(u))};
  }
  function sample(f) {
    if(!(f>=0&&f<N)) throw RangeError('outside plan');
    const t=f/fps, R=root(f), q=rotation(Y,R.yaw), feet=books.map(b=>foot(b,f));
    const pose={frame:Math.floor(f),timeSec:t,fps,rootWorld:{position:R.p.toArray(),
      quaternion:q.toArray()},jointTranslations:{},jointRotations:{},contacts:[],
      residuals:{planVersion:version,unreachable:[],markerDriftM:{},ankleErrorM:{}}};
    const rotations=pose.jointRotations;
    for(const j of spec.joints) if(j.id!=='root') rotations[j.id]=[0,0,0,1];
    const advance=R.drive*Math.cos(Math.PI*R.stepPhase);
    const amplitude=.30*armScale(spec.seed,0);
    const lateral=-.028*R.drive*Math.sin(Math.PI*R.stepPhase);
    const hipBase=R.p.clone().addScaledVector(X.clone().applyQuaternion(q),lateral);
    let y=R.floor+m.ankleToSoleM+.97*L-.012*R.drive*Math.cos(2*Math.PI*R.stepPhase);
    for(const [i,F] of feet.entries()) {
      F.ankle=F.p.clone().addScaledVector(Y,m.ankleToSoleM);
      F.hip=hipBase.clone().addScaledVector(X.clone().applyQuaternion(q),(i?-1:1)*m.hipHalfWidthM);
      const d=Math.hypot(F.hip.x-F.ankle.x,F.hip.z-F.ankle.z);
      if(d>.999*L) pose.residuals.unreachable.push(sides[i]);
      else y=Math.min(y,F.ankle.y+Math.sqrt((.999*L)**2-d*d));
    }
    pose.jointTranslations.pelvis=[lateral,y-R.p.y-spec.landmarks.hipJointHeightM,0];
    const twist=.07*advance;
    rotations.chest=rotation(Y,twist).toArray();
    rotations.neck=rotation(Y,-twist).toArray();
    for(const [i,F] of feet.entries()){
      const side=sides[i], id=name=>name+'.'+side, hip=F.hip.setY(y);
      const forward=new V(0,0,1).applyQuaternion(q);
      const leg=solveTwoBoneIK(hip,F.ankle,hip.clone().add(forward),m.thighM,m.shankM);
      const axis=leg.elbow.clone().sub(hip).normalize();
      const x=leg.end.clone().sub(hip).normalize().cross(leg.poleDir).normalize();
      const z=x.clone().cross(axis).normalize();
      const upper=new Q().setFromRotationMatrix(new Matrix4().makeBasis(x,axis,z));
      rotations[id('thigh')]=q.clone().multiply(bind(id('thigh'))).invert().multiply(upper).toArray();
      const bend=Math.min(leg.flexion,-joints.get(id('shin')).limitsRad[0]);
      const lower=rotation(X,-bend);
      rotations[id('shin')]=lower.toArray();
      const target=F.q.clone().multiply(footRest);
      rotations[id('foot')]=upper.clone().multiply(lower).multiply(bind(id('foot')))
        .invert().multiply(target).normalize().toArray();
      rotations[id('upperArm')]=rotation(X,(i?-1:1)*amplitude*advance).toArray();
      rotations[id('forearm')]=rotation(X,.15+.22*R.drive).toArray();
      if(F.contact){
        const c=F.contact, localQ=rotation(Y,c.yaw);
        const heel=new V(...c.local).add(new V(0,0,-m.heelBackM).applyQuaternion(localQ));
        pose.contacts.push({id:c.id,effector:id('foot'),marker:id('heel'),supportId:c.supportId,
          anchor:heel.toArray(),orientationOffset:localQ.multiply(footRest).toArray(),
          weight:1,startFrame:c.start,endFrame:c.end});
      }
    }
    const world=forwardKinematics(spec,pose);
    feet.forEach((F,i)=>{
      const id='foot.'+sides[i];
      pose.residuals.ankleErrorM[id]=world.get(id).p.distanceTo(F.ankle);
    });
    for(const c of pose.contacts){
      const S=support(c.supportId,t), b=world.get(c.effector);
      const actual=new V(...spec.markers[c.marker].offset).applyQuaternion(b.q).add(b.p);
      const desired=new V(...c.anchor).applyQuaternion(S.q).add(S.p);
      pose.residuals.markerDriftM[c.marker]=actual.distanceTo(desired);
    }
    return pose;
  }
  return {
    evaluate(f){if(!Number.isInteger(f)) throw RangeError('integer frame');return sample(f)},
    poseAtTime(t){
      const x=t*fps, n=Math.round(x);
      return sample(n<N&&Math.abs(x-n)<1e-9?n:x);
    }
  };
}
```

For the built-in leg, local +Y follows the thigh and local +Z points toward the bend pole in the limb plane. The cross product gives the transverse X axis. Negative knee pitch rotates the lower leg away from the forward knee pole. The last rotation cancels the shin and foot bind rotation before matching the target. Contact error is measured from the reconstructed marker, independent of the planned reach.

## Degeneracies and visible artifacts

- **Scrub divergence**: any accumulator state (last pose, elapsed-time integrators, RNG
  streams consumed in order) diverges under random access; symptoms are poses that differ
  depending on how you arrived. Remedy: the ledger table — everything recomputable.
- **Seam skate**: integer-frame contact sets meeting exact-T phases at a loop seam produce a
  one-frame slide; enforce §8's seam policies.
- **Checkpoint staleness**: editing inputs without invalidating the cache replays stale
  dynamics; the hash check turns silent staleness into a loud miss.
- **Contact-set flicker**: blend weights applied to the contact *set* (not just weights)
  make feet micro-pop at boundaries; sets are discrete, weights ramp.
- **Replay cost**. For history-dependent dynamics the checkpoint interval bounds work after the checkpoints are populated.

## Pitfalls and corrections

- Deriving state from the most recently displayed pose — prohibited by the interface (§9) and
  by this file; see [diagnosis.md](diagnosis.md) "random-access scrub diverges" and
  "non-reproducible replay".
- Consuming an RNG stream in call order instead of by context key — variation becomes
  access-order dependent; use the context-keyed form ([S19] agreement test).
- Advancing render frames' dynamics state — render frames sample ticks, never advance them
  (interface §9).
- Full symptom table: [diagnosis.md](diagnosis.md).
