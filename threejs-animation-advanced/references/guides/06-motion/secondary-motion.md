[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Verlet constraints, springs, damping and follow-through

**Guide 06** · Corrected PDF 21–24 · Original pages 27–30 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[06 · physics](physics.md) · [06 · bounce](bounce.md) · [09 · shutter](../09-rendering/shutter.md)

---

## 9   Verlet Systems and Secondary Motion

### 9.1  A. Choice

Verlet integration + distance constraints is the right tool for rope, cloth, flags, capes, chains and buoyancy props - "unconditionally stable at large dt in practice, deterministic for a fixed iteration count, and needs no matrix algebra" (02 p. 43 / att. 23, after Jakobsen \[22\]). It is NOT a replacement for simulation-grade cloth, and it is the wrong tool for rigid stacking (C8). Damped springs (C4.4, C9.3) cover point-like secondary motion: jiggle bones, antenna sway, soft-body wobble, follow-through. Both are stateful - both need the C9.4 seek policy.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 22 -->

#### Original Guide Page 28

### 9.2  B. Verlet integration and constraints

Verlet form stores the previous position instead of velocity: each step a free point moves by its inertia (current minus previous, times damping) plus acceleration times dt squared; xnew = 2x - xprev + a dt2. Distance

constraints then pull each connected pair toward its rest length, iterated k times per step; pinned points are exempt; constraints shared between two movable points split the correction by inverse mass; zero-length constraints are skipped (01 p. 60 / att. 10). Velocity is implicit: v = (x - xprev) / dt - which is why a seek needs BOTH arrays. Cloth is the same solver on a grid with structural (horizontal/vertical) and shear (diagonal) constraints, optionally bend constraints across two neighbours; collision = project particles out of sphere/capsule colliders; pins come from a region selection (e.g. the top edge of a flag) (01 p. 60 / att. 10, 02 p. 43 / att. 23).

physics.mjs - Verlet rope with distance constraints (02 p. 43 / att. 23, attribution retained)

````js
export function createRope({ segments = 12, restLength = 0.25,
                               pinned = [0], gravity = -9.81,
                               damping = 0.985, iterations = 4,
                               dt = 1 / 60 } = {}) {
  const points = [], prev = [];
  for (let i = 0; i <= segments; i++) {
    points.push(new THREE.Vector3(0, -i * restLength, 0));
    prev.push(points[i].clone());
  }
  const a = new THREE.Vector3(0, gravity * dt * dt, 0);
  return {
    points, prev,                       // prev exposed: snapshot for seeks
    step() {
      // integrate
      for (let i = 0; i < points.length; i++) {
        if (pinned.includes(i)) continue;
        const p = points[i];
        const nx = p.x + (p.x - prev[i].x) * damping + a.x;
        const ny = p.y + (p.y - prev[i].y) * damping + a.y;
        const nz = p.z + (p.z - prev[i].z) * damping + a.z;
        prev[i].copy(p);
        p.set(nx, ny, nz);
      }
      // relax distance constraints
      for (let it = 0; it < iterations; it++) {
        for (let i = 0; i < points.length - 1; i++) {
          const p1 = points[i], p2 = points[i + 1];
          const delta = p2.clone().sub(p1);
          const len = delta.length() || 1e-6;      // skip zero-length
          const diff = (len - restLength) / len;
          const pin1 = pinned.includes(i), pin2 = pinned.includes(i + 1);
          if (pin1 && pin2) continue;
          if (pin1) p2.addScaledVector(delta, -diff);
          else if (pin2) p1.addScaledVector(delta, diff);
          else {
            p1.addScaledVector(delta, diff * 0.5);
            p2.addScaledVector(delta, -diff * 0.5);
          }
        }
      }
    },
  };
}
// Archimedes buoyancy for a bounding-sphere approximation (02 p. 43 / att. 23).
export function buoyantForce(density, g, submergedFraction, radius) {
  const volume = (4 / 3) * Math.PI * Math.pow(radius, 3);
  return density * Math.abs(g) * volume * submergedFraction;
}
````

Limitations (stated, then respected)

• Velocity is implicit; impulses must be applied by nudging prev positions, which is awkward - another reason

engines own rigid bodies.

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 23 -->

#### Original Guide Page 29

• Stiffness is set by iteration count, not material constants; 4-8 iterations for ropes, 2-3 for stylized cloth grids.

• CPU cost is O(iterations x constraints); keep cloth grids at or below 20 x 20 on the CPU path, disable bend

constraints for flags (02 p. 44 / att. 24).

• Seek requires (points, prev) pairs restored together; a snapshot of points alone replays with wrong velocities.

• No self-collision in this model; overlapping cloth folds will interpenetrate silently.

### 9.3  C. Damped springs: follow-through, overlap, settling

The traditional principles of "follow-through" (motion continues past the anchor) and "overlapping action" (parts settle at staggered times) map directly onto cascaded damped springs \[21\]: attach a spring to every secondary node, drive the anchor with the primary motion, and stagger the natural frequency downward along the chain (antenna root omega = 14, tip omega = 9) so the tip lags - overlap emerges from the physics instead of being hand-keyed. Spring state per node is (x, v); evaluate with semi-implicit Euler at the fixed tick, and when the anchor alone moves and no impulse matters, the exact per-step exponential smoother s += (target - s) (1 - exp(-k dt)) gives a critically-damped-like settle in closed form (frame-pure, no integration state). Settling time 2 percent is about 5.8 / omega0 seconds (C4.4); overshoot appears only for zeta &lt; 1 (Fig. 4-1).

When overshoot is appropriate: soft tissue, hair, cloth tails, comedic props, "toony" weight (squash-stretch families). When it is wrong: mechanical parts, doors, camera aims, anything the viewer reads as rigid and heavy - an overshooting door reads as broken. For hand-authored overshoot without simulation, a single back-ease (power3.out extended with one damped half-cycle) hits the same visual note deterministically.

### 9.4  D. Seek policy for stateful secondary systems

Three options, same preference order as C2.5: (a) closed form where forces are integrable - the exponential smoother is frame-pure, so it needs no state at all beyond its current value which is itself a function of target history; when the target is piecewise constant this is exact per segment; (b) fixed-step replay from a checkpoint (store (x, v) for springs, (x, x_prev) for Verlet, at shot start and every N frames); (c) snapshot-restore of the full particle arrays. Document the policy in the module header - an undocumented stateful system is the classic source of "different pixels after a seek" (acceptance A1).

### 9.5  E. Symptoms

| Symptom | Likely cause | First diagnostic |
| --- | --- | --- |
| Rope explodes / stretches | dt too large for constraint count, or zero-length constraint | lower dt to 1/120, raise iterations, guard len &#124;&#124; 1e-6 |
| Cloth jitters on a collider | projection fighting integration | project after constraint pass; soften collider radius |
| Jiggle never settles | zeta too low for the node | raise zeta toward 0.8; check 5.8/omega settle budget |
| Tip moves in sync with root (no overlap) | all springs share omega | stagger omega along the chain (root &gt; tip) |
| Seek changes the motion | no snapshot of (x, v) / (x, x_prev) | add checkpoints; test with A1 shuffled requests |

Table 9-1. Secondary motion symptoms (remedies in C16.1).

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 24 -->

#### Original Guide Page 30

### 9.6  F. Extraction

Signatures: createRope({segments, restLength, pinned, iterations}) -&gt; {points, prev, step}; springStep(s, target, {w0, zeta, dt}); expSmooth(s, target, k, dt). Rules: Verlet for ropes/cloth/flags, engines for stacking, springs for point secondary; stagger frequencies for overlap; snapshot pairs not points; cap cloth grids at 20 x 20 CPU. Sources: \[22\], 01 p. 60 (att. 10), 02 pp. 43-44 (att. 23-24).
