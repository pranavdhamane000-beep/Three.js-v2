[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Ball bounce, squash and settling

**Guide 06** · Corrected PDF 44–45 · Original pages 52–53 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[06 · physics](physics.md) · [06 · secondary motion](secondary-motion.md) · [09 · shutter](../09-rendering/shutter.md)

---

### 15.4  E. Transfer example: ball bounce with squash and settle

A deliberately small second example exercising the same contract on non-character motion: drop a ball, impacts with restitution, squash-and-stretch on impact (Lasseter's "most important" principle \[21\]), settling via the spring model. It demonstrates: fixed-step replay policy, frame-pure closed-form phases, deformation channels owned by stage 6, and the acceptance check (A1) applied to a seek.

Listing C15-6. example-bounce.mjs (author-written, unexecuted)

````js
import * as THREE from 'three';
import { FPS } from './conventions.mjs';
// Transfer example (C15.5): drop, bounce, squash, settle.
// Closed-form ballistic phases between impacts -> frame-pure seeks (C2.5a).
export function createBounce({ h0 = 1.2, e = 0.55, radius = 0.12 } = {}) {
````

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 47 -->

#### Original Guide Page 53

````js
  const g = 9.81;
  const bounceT = [Math.sqrt(2 * h0 / g)];           // first impact time
  const vUp = [0];
  let t = bounceT[0];
  let v = e * Math.sqrt(2 * g * h0);
  while ((v * v) / (2 * g) > 0.01) {                 // until peak < 1 cm
    vUp.push(v);
    t += (2 * v) / g;
    bounceT.push(t);
    v *= e;
  }
  const restT = bounceT[bounceT.length - 1];
  function stateAt(frame) {                          // pure function of frame
    const time = frame / FPS;
    let i = 0;
    while (i < bounceT.length - 1 && time > bounceT[i + 1]) i++;
    let y, vy;
    if (time >= restT) { y = radius; vy = 0; }
    else if (i === 0) {
      y = h0 - 0.5 * g * time * time;                // first fall
      vy = -g * time;
    } else {
      const dt = time - bounceT[i];
      y = radius + vUp[i] * dt - 0.5 * g * dt * dt;
      vy = vUp[i] - g * dt;
    }
    let squash = 0;                                  // 4-frame impact window
    for (const tb of bounceT) {
      const dt = time - tb;
      if (dt >= 0 && dt < 4 / FPS)
        squash = Math.max(squash, Math.sin((Math.PI * dt * FPS) / 4) * (1 - e));
    }
    return { y: Math.max(y, radius), vy,
             scale: { y: 1 - 0.45 * squash, xz: 1 + 0.28 * squash },
             landed: time >= restT };
  }
  return { stateAt, bounceT, restT };
}
// Scene wiring (same shape as createShot, abbreviated to the essentials):
// const s = bounce.stateAt(frame);
// ball.position.y = s.y; ball.scale.set(s.scale.xz, s.scale.y, s.scale.xz);
// camera/lights identical to C15-5; drawFrame returns canvas.toDataURL().
// Acceptance: A1 shuffled seeks reproduce identical states (pure function).
````

What the simplified version achieves: exact bounce heights from restitution arithmetic, squash timed to the contact interval, and a settle that no longer jumps frames - it deliberately omits rolling friction and spin (C8.4 covers the rolling-without-slip shortcut) and horizontal travel. For the character path, the full pipeline (C15-1 to C15-5) is the complete reference.
