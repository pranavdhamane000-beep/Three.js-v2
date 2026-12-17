[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Fixed steps, integration, collisions and contact

**Guide 06** · Corrected PDF 19–21 · Original pages 25–27 · [Page map](../coverage.md)

> **Correction check.** The early door listing uses a single torque during replay. The correction evaluates the historical input at every physics tick. The two interfaces differ. The audit also covers locomotion and contact. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Historical torque, fixed-step integration and frame seeking](study-door.md)

**Related topics**  
[06 · secondary motion](secondary-motion.md) · [06 · bounce](bounce.md) · [09 · shutter](../09-rendering/shutter.md)

---

## 8   Physics: Integration, Collision and Contact

### 8.1  A. Decision: engine vs native

Rigid-body dynamics and contact resolution should come from a real engine when objects stack, roll, collide or rest - naive hand-rolled contact solvers produce exactly the jitter and tunnelling that validators catch (D7 verdict, 02 p. 40 / att. 21). Native code stays the right tool for secondary motion (springs, sway, Verlet chains - C9) and for scripted prop interactions like this volume's hinge door, where one degree of freedom and authored torques are simpler, faster and perfectly deterministic. Default routing: stacking/ballistics/crashes -&gt; Rapier; stylistic secondary motion -&gt; native; one-DOF machines -&gt; native.

### 8.2  B. Engine decision and determinism evidence

| Criterion | Rapier (rapier3d-compat 0.21.0) | cannon-es 0.20.0 | ammo.js |
| --- | --- | --- | --- |
| Runtime | Rust -&gt; WASM | Pure JS | C++ -&gt; WASM (Emscripten) |
| Determinism | Verified: cross-platform deterministic per official docs; world.takeSnapshot() snapshots \[8\]\[9\] | Deterministic in practice (pure JS); engine-level guarantee undocumented | Not documented |
| Performance | Very fast (WASM solver) | Moderate | Fast, clunky bindings |
| Maintenance | Active (Dimforge) | Stable, low churn | Effectively abandoned |
| Bundle | WASM \~1-2 MB (compat build inlines base64) | \~150 KB | Multi-MB |

Table 8-1. Engine decision (01 p. 58 / att. 8, retained; 02 p. 40-42 / att. 21-22 integration verified).

Physics determinism contract (01 p. 58-59 / att. 8-9, plus 02 p. 44 / att. 24)

Fixed timestep, default 1/120, no frame-dependent substep counts; initialization values from seeded RNG only (Rapier's docs require initialization from cross-platform deterministic operations \[8\]); pin the package version exactly - physics binaries have no cross-version determinism guarantee; snapshots for replay tests. Rapier is deterministic for identical inputs on the same binary/platform; cross-machine replay is not guaranteed, so golden-image checks absorb sub-pixel solver drift on a fixed machine (02 p. 44 / att. 24).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 20 -->

#### Original Guide Page 26

### 8.3  C. Fixed-step accumulator (the one true clock for simulation)

stepTo(tAbs) advances the world by fixed dt steps until it reaches the requested absolute time, an epsilon guarding float drift at large frame numbers; the leftover fraction is the render interpolation factor alpha, used only in interactive preview - offline rendering steps exactly to the frame boundary (alpha = 0) so frames stay reproducible (01 p. 59 / att. 9, 01 p. 60 / att. 10). This is Glenn Fiedler's canonical fixed-timestep accumulator

\[23\]; substep counts are a pure function of (start time, target time).

createSimulation / stepTo (01 p. 59 / att. 9, quoted with attribution)

````js
stepTo(tAbs) {
  this.targetT = tAbs;
  while (this.simT + this.dt <= this.targetT + 1e-9) {
    this.world.step(this.dt);        // Rapier: world.step() advances one step
    this.simT += this.dt;
  }
  this.alpha = (this.targetT - this.simT) / this.dt;  // preview-only interpolation
}
// interface Simulation: addRigidBody (dynamic | fixed | kinematic),
// addJoint(point | hinge | fixed | rope | spring), addForce / addImpulse /
// setVelocity, stepTo, snapshot / restore (Uint8Array [9]), syncToScene().
````

### 8.4  D. Native path used by this volume: semi-implicit Euler + scripted contacts

For one-DOF machines and secondary motion, the workhorse integrator is semi-implicit (symplectic) Euler: update velocity first, then position with the NEW velocity. It is far more stable than explicit Euler for oscillators and conserves energy much better. Stability limit for a spring of natural frequency omega0: dt &lt; 2 / omega0 (undamped); with damping the limit relaxes. At dt = 1/120 this covers omega0 up to 240 rad/s - three orders of magnitude above anything limbs or doors need. Never integrate from wall-clock: the stage-5 evaluator calls step(worldFixedDt) per fixed tick exactly as the accumulator does.

Impacts and contacts (scripted). For the effects this volume needs - a foot stopping at the ground, a door hitting its stop - a velocity-level impulse model is sufficient and fully controllable: on contact detection (penetration or crossing), apply dv = -(1 + e) (v dot n) n along the contact normal n, with restitution e in \[0, 1\] (0 = dead stop, 1 = perfect bounce), and damp the tangential velocity by a friction factor mut per contact. Restitution is a scene property (rubber 0.8, wood 0.3, flesh 0.1); when unsure start at 0.15 - most "bouncy" errors come from e set too high. For continuous rolling, drive rotation from translation instead of simulating it: omega = |v| / r with the spin axis = contact normal x v direction (rolling without slip); this is exact for display purposes and cannot tunnel.

Angular inertia you will actually use. Door slab about its hinge edge: I = (1/3) m w2 (w = width; height

irrelevant for a vertical axis on a thin panel). Worked value matching the classic textbook case: a 25 kg, 2.20 m x 0.91 m door gives I = (1/3) x 25 x 0.912 = 6.9 kg m2 \[27\]. Solid sphere about its centre: (2/5) m r2; disc about its centre: (1/2) m r2. Torque tau = r x F from a hand force F at radius r from the hinge axis; angular acceleration

alpha = tau / I.

### 8.5  E. Collider strategy and kinematic coupling

• Collider choice matters more than engine tuning (01 p. 60 / att. 10): convex hulls for chunky shapes;

balls/capsules for characters; compound cuboids for furniture; trimesh ONLY for static level geometry - dynamic trimesh is unstable in every engine and the validator rejects it.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 21 -->

#### Original Guide Page 27

• Scale discipline: engines expect metre-kilogram-second scale; build scenes in metres, never scale individual

colliders (02 p. 44 / att. 24).

• Kinematic bodies bridge animation and physics: animated platforms are kinematicPositionBased bodies

whose transforms are set from the timeline before stepTo, so dynamic bodies ride them correctly; the carry velocity is computed by the engine (02 p. 42 / att. 22, AT-PH3 evidence).

• Do not tween a dynamic body's transform and let the simulation overwrite it - tween the kinematic goal or a

drive parameter instead (A.4 / att. 15).

• Collision events: create one EventQueue(true), pass to world.step(events), drain after the step (02 p. 42 / att.

22).

### 8.6  F. State restoration and stability table

Seek policy: on backward seek, either restore the nearest snapshot at or before the target (Rapier takeSnapshot/restore, Uint8Array \[9\]) or fast-forward deterministically from the last checkpoint with identical fixed steps - checkpoints every 60 steps give O(1) random access (01 p. 58 / att. 8). V5.6 patrols the two classic stability failures: velocity/position spikes beyond maxV x 10 and tunnelling (a body teleporting through a static collider, 01 p. 69 / att. 12). Fast bodies through thin walls: raise the tick rate (1/240), enable engine CCD, or thicken the collider - in that order of preference.

| Symptom | Likely cause | First diagnostic |
| --- | --- | --- |
| Resting objects vibrate | contact margins vs tick rate; too-large dt | drop dt to 1/120 or 1/240; check penetration depth (AT-PH2: &lt; 1 mm after 120 steps) |
| Objects sink or pop through floors | tunnelling at speed; thin colliders | V5.6 tunneling probe; thicken collider / add CCD |
| Body on moving platform slides off | kinematic path not set per fixed step | setNextKinematicTranslation each tick before step (AT-PH3) |
| Explosive velocities after seek | mixed authored/physics ownership | verify stage-5 ownership; replay from snapshot |
| Bounce looks rubbery | restitution too high | e at or below 0.2 for everyday objects |

Table 8-2. Physics symptoms (remedies in C16.1).
