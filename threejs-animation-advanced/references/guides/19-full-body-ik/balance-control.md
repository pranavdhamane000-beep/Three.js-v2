[Package index](../index-human-19-21.md) · [Guide 19: Full-body IK and balance](index.md)

# 19.6 · Balance control — COM, XCoM, capture point and the strategy ladder

**Guide 19 · Topic 6** · File `balance-control.md`

**Read when** the character must stand, lean, absorb a push, brake, or decide that a step is
the only way out — the layer between "constraints" and "falling over".
**Required inputs** segment masses and COM from [../20-biomechanics/segment-mechanics.md](../20-biomechanics/segment-mechanics.md),
current contacts ([contacts.md](contacts.md)), pose (FK from [kinematic-chain.md](kinematic-chain.md)).
**Expected outputs** COM/CoP/ZMP/XCoM machinery with derivations, static vs dynamic vs flight
regime tests, the ankle → hip → step escalation ladder with Alex's numeric windows, pelvis
and torso correction laws, and infeasible-constraint recovery.
**Prerequisites** [contacts.md](contacts.md) · **Related**
[../20-biomechanics/dynamic-recovery.md](../20-biomechanics/dynamic-recovery.md) ·
[../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md) ·
**Corrections** the static support-polygon test alone is rejected for anything but quiet
standing.

## Contents

1. [Quantities and derivations](#quantities-and-derivations)
2. [Regimes: static, dynamic, flight](#regimes-static-dynamic-flight)
3. [Worked numbers: Alex's balance windows [S3]](#worked-numbers-alexs-balance-windows-s3)
4. [Pelvis and torso correction laws](#pelvis-and-torso-correction-laws)
5. [The strategy ladder and infeasible recovery](#the-strategy-ladder-and-infeasible-recovery)
6. [Complete JavaScript listing](#complete-javascript-listing)
7. [Degeneracies, artifacts and remedies](#degeneracies-artifacts-and-remedies)
8. [Pitfalls and corrections](#pitfalls-and-corrections)

## Quantities and derivations

### Symbol table

| Symbol | Meaning | Unit |
| --- | --- | --- |
| `c` | whole-body centre of mass (horizontal projection unless stated) | m |
| `ż` | COM height (standing: 0.9936 m for Alex) | m |
| `p` | centre of pressure = point where the net ground reaction acts | m |
| `m_i` | segment masses ([../20-biomechanics/segment-mechanics.md](../20-biomechanics/segment-mechanics.md)) | kg |
| `ω₀` | `√(g/ż)` LIPM natural frequency | rad/s |
| `XCoM` | extrapolated COM = `c + ċ/ω₀` | m |
| `F` | ground reaction force | N |
| `μ` | friction coefficient demand | − |

**Centre of mass.** `c = Σ m_i c_i / M` from the segment table
([../20-biomechanics/segment-mechanics.md](../20-biomechanics/segment-mechanics.md)); standing,
this evaluates to **0.9936 m** for Alex and **0.9142 m** for Bri ([S2], [S3]).

**Centre of pressure / ZMP.** On flat ground the CoP is the horizontal point where the
resultant ground reaction acts; the ZMP formulation (identical on flat ground
[Vukobratovic2004](sources.md#vukobratovic2004)) is the point where the horizontal moment of the inertial + gravitational
forces vanishes. The support polygon is the convex hull of all contact points
([contacts.md](contacts.md)); for one planted foot of Alex that polygon runs from heel
(−0.05 m) to toe (+0.2160 m) in foot-frame z, half-width 0.05 m.

**Linear inverted pendulum.** Treat the body as a point mass at constant height `ż`
([Kajita2003](sources.md#kajita2003), [McGeer1990](sources.md#mcgeer1990) for the dynamical background):

```text
M ż c̈ = M g (c − p)      →      c̈ = ω₀² (c − p),   ω₀ = √(g/ż)
```

The homogeneous solution `ċ = ω₀ (c − p)` diverges: unattended, the COM runs away
exponentially with time constant `1/ω₀` (0.3183 s for Alex). Stability means *driving the
CoP* so the divergence stays under control.

**XCoM and the capture condition** [Hof2005](sources.md#hof2005). The COM's position plus its divergent velocity
component extrapolated over the time constant:

```text
XCoM = c + ċ / ω₀
```

The body can remain supported (no step) while `XCoM` stays inside the support polygon minus a
margin [Hof2005](sources.md#hof2005). The **capture point** [Pratt2006](sources.md#pratt2006) is the same quantity; a *capture step* is
a footfall placed at the XCoM so the new support polygon contains it — after which the LIPM
converges onto the new foot with time constant 1/ω₀.

**Ground reactions and friction** (interface with
[../20-biomechanics/forces-and-weight.md](../20-biomechanics/forces-and-weight.md)): braking at
deceleration `a` demands `μ ≥ a/g` — 0.5 for the standard 0.5 g stop ([S13]); the double-hump
vertical force pattern and its impulses are Guide 20 material.

## Regimes: static, dynamic, flight

| Regime | Test | Control authority | Typical frames |
| --- | --- | --- | --- |
| **static** | `ċ ≈ 0` and `c` inside polygon − margin | CoP travel inside the foot | idle hold ([S17] frames 0–36) |
| **dynamic** | `XCoM` inside polygon − margin (velocity matters) | CoP travel + angular momentum; step if XCoM escapes | walking, braking, push recovery |
| **flight** | no contacts | nothing; plan the landing ([../21-locomotion/gait-and-phase.md](../21-locomotion/gait-and-phase.md)) | run cycle flight windows ([S9] 0.12 s per transition) |

**When the static polygon model is inappropriate** — using it produces the classic
"character stands still but falls" or "never falls" bugs:

- any velocity: a COM at rest inside the polygon with `ċ = 1.0 m/s` is *already* lost —
  XCoM sits 0.3183 m ahead of it, beyond Alex's whole foot ([S3]);
- flight phases: there is no polygon at all; only the landing plan exists;
- hard braking/impacts: LIPM's constant-height assumption breaks; use the recovery models of
  [../20-biomechanics/dynamic-recovery.md](../20-biomechanics/dynamic-recovery.md) and let the
  knees flex (COM height is then an output, not a constant);
- A hand on a wall has a distinct contact normal and friction cone. Use a force and moment feasibility calculation for non-coplanar contacts. Do not expand the floor hull with the hand position.

## Worked numbers: Alex's balance windows [S3]

Alex has a nominal COM height 0.9936 m. The physical heel-to-ball distance is 0.19152 m and heel-to-tip 0.266 m. With COM 0.03 m ahead of the ankle and 0.03 m safety margin, available forward excursion to the toe is 0.216−0.03−0.03 = 0.156 m. The following [S3] bands are separate **authored reaction thresholds**, measured from COM. They may exceed static support. They neither guarantee capture nor expand a real foot. Use actual support geometry for the controller below.

| Forward speed `ċ` | XCoM offset `ċ/ω₀` | Inside ankle window? | Strategy |
| --- | --- | --- | --- |
| 0.1 m/s | 0.0318 m | yes | ankle |
| 0.3 m/s | 0.0955 m | yes (limit 0.1815 m) | ankle |
| 0.57 m/s | 0.1814 m | at the limit | ankle → hip handoff |
| 0.8 m/s | 0.2546 m | inside hip window (≤ 0.2560 m) | hip strategy |
| 1.0 m/s | 0.3183 m | beyond | **step** |

Capture steps to a full stop from speed `ċ` (foot placed at XCoM + 0.05 m margin) [S3.4]:
0.4 m/s → 0.1773 m; 0.8 m/s → 0.3046 m; 1.2 m/s → 0.4319 m; 1.3 m/s → 0.4637 m. Bri's
shorter COM column gives `ω₀ = 3.2758 rad/s` and correspondingly smaller offsets (1.0 m/s →
0.3053 m) — the same policy code must produce different numbers per body, which is why the
windows are computed, not hard-coded.

**Hip strategy** [HorakNashner1986](sources.md#horaknashner1986), [Pratt2006](sources.md#pratt2006): with the feet planted, rotate the trunk to
generate angular momentum; an effective CoP shift `Δp` requires trunk angular acceleration
`θ̈ ≈ Δp·M·g / I_trunk`. For Alex, `I_trunk ≈ 2.867 kg·m²` (rod estimate about the hip,
[S3.3]) → `θ̈ ≈ 23.95 rad/s²` for a 0.10 m shift — transient and expensive, which is exactly
why it is a *window* (0.1815–0.2560 m of XCoM) and not a strategy for sustained motion.

## Pelvis and torso correction laws

Balance corrections are written to the pelvis channel only ([multi-effector-ik.md](multi-effector-ik.md)
priority 2; writer table in [../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md)).
On the fixed 1/120 s tick ([../interface-human-19-21.md](../interface-human-19-21.md) §9),
with desired CoP `p_des`:

```text
c̈_des = ω₀² (c − p_des)                     # LIPM inversion: choose CoP → shape COM accel
p_des  = project(ξ + k(ξ − ξ_goal), shrunken polygon)    # k > 0, ξ = XCoM
Δc     = ċ Δt + ½ c̈_des Δt²,  Δċ = c̈_des Δt

```

Clamps: `‖Δc‖ ≤ 0.004 m` per tick (anti-pop, consistent with the contact layer's budget),
and the pelvis *height* channel is owned by terrain/stance ([../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md)),
not by balance. Convergence: the correction converges when XCoM stays inside the polygon for
≥ 0.5 s without saturated CoP — report that state; replay requires the integration to be
purely deterministic (fixed tick, fixed order — [../21-locomotion/deterministic-evaluation.md](../21-locomotion/deterministic-evaluation.md)).

## The strategy ladder and infeasible recovery

```mermaid
graph LR
    A[XCoM vs polygon] -->|inside, slow| B[ankle strategy<br>CoP travel]
    B -->|XCoM in 0.1815-0.2560 m| C[hip strategy<br>trunk angular momentum]
    C -->|XCoM beyond 0.2560 m| D[capture step<br>foot at XCoM + margin]
    D -->|no feasible footfall| E[hold/grasp if available,<br>else controlled fall]
```

Plain language: shift pressure inside the feet first; swing the trunk next; take a step when
the extrapolated centre of mass has left what the hips can rescue; if no step can save the
pose (edge, obstacle, wall), grab something or land deliberately — this package stops short of
full fall simulation and hands off to the acting systems (out of scope).

**Infeasible-constraint recovery**: if the *required* CoP to follow `c̈_des` lies outside the
polygon for `K = 6` frames, the constraint set (contacts + balance) is infeasible — escalate
exactly as [solver-study.md](solver-study.md) does for reach: saturate the hip window → emit a
`StepRequest` with the measured XCoM escape distance → the Guide 21 planner places the foot
([../21-locomotion/trajectory-and-footsteps.md](../21-locomotion/trajectory-and-footsteps.md)).
The step is *scheduled*, not improvised: contact intervals stay half-open and replayable
([../21-locomotion/deterministic-evaluation.md](../21-locomotion/deterministic-evaluation.md)).

## Complete JavaScript listing

```js
// Listing 19.6-A — balance-control.js
// XCoM monitor, strategy ladder and pelvis correction on the 1/120 s tick.
// Educational and complete; masses/COM come from Guide 20 tables.
import * as THREE from 'three';

const G = 9.81;
const TICK = 1 / 120;                    // dynamics tick, seconds
const MARGIN = 0.03;                     // metres, polygon safety margin
const MAX_TICK_SHIFT = 0.004;            // metres, per-tick pelvis correction clamp
const CONFLICT_FRAMES = 6;

// COM from segment masses: segs = [{m: kg, c: Vector3(world)}]
export function comOf(segs) {
  let m = 0; const c = new THREE.Vector3();
  for (const s of segs) { m += s.m; c.addScaledVector(s.c, s.m); }
  return { c: c.divideScalar(m), m };
}

// Support polygon (2D convex hull, x-z plane) from contact points.
// points: [{x, z}] — pinned markers and sole corners of every active contact.
export function supportPolygon(points) {
  const P = points.map(p => [p.x, p.z]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const p of P) { while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), p) <= 0) lower.pop(); lower.push(p); }
  for (const p of P.reverse()) { while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), p) <= 0) upper.pop(); upper.push(p); }
  return lower.slice(0, -1).concat(upper.slice(0, -1));   // hull, CCW
}

// CCW edge determinant divided by edge length is signed distance.
export function insidePolygon(hull,x,z,margin=0) {
  if(hull.length<3) return false;
  for(let i=0;i<hull.length;i++){
    const [a,b]=hull[i], [c,d]=hull[(i+1)%hull.length];
    const len=Math.hypot(c-a,d-b);
    if(!len || (c-a)*(z-b)-(d-b)*(x-a)<margin*len) return false;
  }
  return true;

}

// Strategy decision for one tick. state: {com, comVel, polygon, omega0, conflictFrames}
export function balanceStrategy(state) {
  if(!state.polygon.length) return {strategy:'flight',stepRequest:null};
  if(state.polygon.length<3) return {strategy:'limited-support',stepRequest:null};
  const xcomX=state.com.x+state.comVel.x/state.omega0;
  const xcomZ = state.com.z + state.comVel.z / state.omega0;
  const inside = insidePolygon(state.polygon, xcomX, xcomZ, MARGIN);
  if (inside) {
    return { strategy: 'ankle', xcom: [xcomX, xcomZ], stepRequest: null };
  }
  // outside: hip window first, then a capture step
  const dist = distanceOutsidePolygon(state.polygon, xcomX, xcomZ);
  const hipLimit=state.extraReachM??0; // additional beyond-edge budget, default conservative
  if (dist <= hipLimit && state.conflictFrames < CONFLICT_FRAMES) {
    return { strategy: 'hip', xcom: [xcomX, xcomZ], stepRequest: null };
  }
  return {
    strategy:'step', xcom:[xcomX,xcomZ],
    stepRequest:{atX:xcomX,atZ:xcomZ,margin:MARGIN},

  };
}

// Pelvis correction for one tick: choose desired CoP, invert LIPM, integrate.
// Returns physical COM increment and a separately bounded display cue.
export function pelvisCorrection(com, comVel, desiredCop, omega0) {
  const acc = new THREE.Vector3(
    omega0 * omega0 * (com.x - desiredCop.x), 0,
    omega0 * omega0 * (com.z - desiredCop.z));
  const d=new THREE.Vector3(comVel.x,0,comVel.z).multiplyScalar(TICK)
    .addScaledVector(acc,0.5*TICK*TICK);
  comVel.addScaledVector(acc,TICK);
  // Do not feed a display clamp back into the physical state.
  return {comDelta:d,pelvisCue:d.clone().clampLength(0,MAX_TICK_SHIFT)};

}

// distance outside a CCW polygon (0 if inside), for the hip-window test.
function distanceOutsidePolygon(hull, x, z) {
  if (insidePolygon(hull, x, z, 0)) return 0;
  let best = Infinity;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz)));
  }
  return best;
}

// [S3] reproduction: Alex omega0 and XCoM offsets.
export function s3Example() {
  const omega0 = Math.sqrt(G / 0.9936);          // 3.1421 rad/s
  const offsets = [0.1, 0.3, 0.57, 0.8, 1.0].map(v => +(v / omega0).toFixed(4));
  return { omega0: +omega0.toFixed(4), offsets };
  // -> { omega0: 3.1421, offsets: [0.0318, 0.0955, 0.1814, 0.2546, 0.3183] }
}
```

The polygon controller uses an optional distance beyond the margin, distinct from the authored [S3] COM-relative thresholds. A capture point is a candidate. Check reach, support, friction and the time until touchdown.

## Degeneracies, artifacts and remedies

| Situation | Artifact | Remedy |
| --- | --- | --- |
| polygon built from foot origins only | margin lies (toes/heels excluded) | hull over all pinned markers + sole corners |
| LIPM used in flight | nonsense corrections | regime test first: no contacts → plan landing |
| COM estimated with default masses | wrong ω₀ for heavy/light actors | per-spec segment table ([../20-biomechanics/segment-mechanics.md](../20-biomechanics/segment-mechanics.md)) |
| correction accumulated across ticks | pelvis creep | integrate per tick, clamp, re-derive ([../interface-human-19-21.md](../interface-human-19-21.md) §9) |
| balance writes pelvis height | fights terrain stage | balance owns x/z only ([../21-locomotion/whole-body-gait.md](../21-locomotion/whole-body-gait.md)) |

## Pitfalls and corrections

- The static polygon test is a *quiet standing* tool; the dynamic test uses XCoM — both are
  shown in [S3], and mixing them up is the most common "why did it step / why didn't it" bug.
- Capture steps include the +0.05 m margin ([S3.4]); a capture point without margin puts the
  new support polygon exactly at its own edge and re-triggers immediately.
- `ω₀` and every window are per-body outputs of the `CharacterSpec` — Bri must not inherit
  Alex's 0.2560 m hip window.
- Where the LIPM's constant-height assumption visibly breaks (deep landings, heavy loads),
  continue with the models and limits in
  [../20-biomechanics/dynamic-recovery.md](../20-biomechanics/dynamic-recovery.md); for the
  full worked escalation on a real shot, [solver-study.md](solver-study.md).
