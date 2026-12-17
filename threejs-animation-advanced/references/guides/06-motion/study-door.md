[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Historical torque, fixed-step integration and frame seeking

**Guide 06** · Corrected PDF 64–68 · [Page map](../coverage.md)

**Appendix C · Educational listing**  
`guide_06_door_physics.mjs` · lines 1–321. The listing preserves the supplied source, including its comments and limitations.

> **Correction check.** The early door listing uses a single torque during replay. The correction evaluates the historical input at every physics tick. The two interfaces differ. The audit also covers locomotion and contact. See [technical audit](audit.md).

**Companion reading**  
[Fixed steps, integration, collisions and contact](physics.md) · [Hinge torque, grasp coupling and events](interaction.md) · [Walk, reach, grasp and open a door](door.md) · [Hinge and door scene listings and contact review](door-listing.md) · [Gait cycle listing](gait-listing.md) · [Figure rig, facial expression and morph listings](rig-listing.md)

**Names in this excerpt**  
`FPS`, `PHYSICS_HZ`, `FIXED_DT`, `DOOR_PRESETS`, `clamp`, `smooth01`, `defaultGripAtTime`, `defaultPullForceAtTime`, `createDefaultHandInput`, `createDoor`

---

## Appendix C — Corrected Reference Source Module:

guide_06_door_physics.mjs

Verified with node --check  (Node.js v18.20.4). Delivered alongside this guide in src/guide_06_door_physics.mjs .

````js
// guide_06_door_physics.mjs
// Corrected deterministic 1-DOF hinged door physics with historical per-tick
// force/torque evaluation, fixed-timestep semi-implicit Euler integration,
// mechanical limits, latch/stop collision response, and snapshot-checkpoint seeking.

export const FPS = 30;
export const PHYSICS_HZ = 120;
export const FIXED_DT = 1 / PHYSICS_HZ; // 4 ticks per 30 fps frame

export const DOOR_PRESETS = {
  light: {
    mass: 12,
    width: 0.85,
    rHandle: 0.78, // width - 0.07
    closerC: 0.9,
    closerK: 0.5,
    stopDeg: 75,
    restitution: 0.15,
    closeRestitution: 0.10,
    latchAngleRad: 0.02,
    latchBreakTorque: 1.5,
    handleHeight: 1.02,
  },
  heavy: {
    mass: 40,
    width: 0.90,
    rHandle: 0.83, // width - 0.07
    closerC: 2.2,
    closerK: 1.2,
    stopDeg: 75,
    restitution: 0.15,
    closeRestitution: 0.10,
    latchAngleRad: 0.02,
    latchBreakTorque: 2.5,
    handleHeight: 1.02,
  },
};

export function clamp(x, lo, hi) {
  return Math.min(hi, Math.max(lo, x));
}

export function smooth01(x, a, b) {
  if (b <= a) return x >= b ? 1 : 0;
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
}

/**
 * Historical grip strength in [0, 1] at simulation time tSec.
 * Grasp closes over frames 141..147, holds, and releases over frames 195..199.
 */
export function defaultGripAtTime(tSec, fps = FPS) {
  const frame = tSec * fps;
  return smooth01(frame, 141, 147) * (1 - smooth01(frame, 195, 199));
}

/**
 * Historical hand pull force (Newtons) at simulation time tSec.
 * Ramps up over frames 147..152 (power3.out), holds, and eases off over 180..188.
 */
export function defaultPullForceAtTime(tSec, maxForce = 25, fps = FPS) {
  const frame = tSec * fps;
  const uRamp = clamp((frame - 147) / (152 - 147), 0, 1);
  const ramp = 1 - Math.pow(1 - uRamp, 3); // power3.out attack
  const easeOff = 1 - smooth01(frame, 180, 188);
  return maxForce * ramp * easeOff;
}

/**
 * Default historical hand input evaluator: combines grip strength, hand pull force,
 * and lever arm to produce applied torque at the exact historical tick time.
 */
export function createDefaultHandInput({
  maxForce = 25,
  rHandle = 0.78,
  fps = FPS,
  gripThreshold = 0.8,
} = {}) {
  return function evaluateHandInput(tSec /* , doorState */) {
    const grip = defaultGripAtTime(tSec, fps);
    const rawForce = defaultPullForceAtTime(tSec, maxForce, fps);
    // Smooth engagement once grip is established (full coupling above threshold)
    const coupling = grip >= gripThreshold ? 1 : smooth01(grip, 0.2, gripThreshold);
    const appliedForce = rawForce * coupling;
    const tauHand = appliedForce * rHandle;
    return { grip, force: appliedForce, leverArm: rHandle, tauHand };
  };
}

/**
 * Creates a deterministic 1-DOF hinged door simulation with fixed-timestep
 * semi-implicit Euler integration and checkpointed forward/backward seeking.
 */
export function createDoor({
  mass = 12,
  width = 0.85,
  rHandle = width - 0.07,
  closerC = 0.9,
  closerK = 0.5,
  stopDeg = 75,
  restitution = 0.15,
  closeRestitution = 0.10,
  latchAngleRad = 0.02,
  latchBreakTorque = 1.5,
  handleHeight = 1.02,
  dt = FIXED_DT,
  fps = FPS,
  checkpointInterval = 60, // ticks (60 ticks = 0.5 s = 15 frames at 30 fps)
  handInput = null,
} = {}) {
  const I = (1 / 3) * mass * width * width; // thin rectangular slab about hinge edge
  const STOP_RAD = (stopDeg * Math.PI) / 180;
  const ticksPerFrame = Math.round(1 / (dt * fps));
  const evaluateHand = handInput || createDefaultHandInput({ rHandle, fps });

  const s = {
    tick: 0,
    simT: 0,
    theta: 0,
    omega: 0,
    alpha: 0,
    tauHand: 0,
    grip: 0,
    force: 0,
    latched: true,
    stopT: -1,
    unlatchT: -1,
  };

  function cloneState(src = s) {
    return {
      tick: src.tick,
      simT: src.simT,
      theta: src.theta,
      omega: src.omega,
      alpha: src.alpha,
      tauHand: src.tauHand,
      grip: src.grip,
      force: src.force,
      latched: src.latched,
      stopT: src.stopT,
      unlatchT: src.unlatchT,
    };
  }

  function applyState(snap) {
    s.tick = snap.tick;
    s.simT = snap.simT;
    s.theta = snap.theta;
    s.omega = snap.omega;
    s.alpha = snap.alpha;
    s.tauHand = snap.tauHand;
    s.grip = snap.grip;
    s.force = snap.force;
    s.latched = snap.latched;
    s.stopT = snap.stopT;
    s.unlatchT = snap.unlatchT;
  }

  // Periodic checkpoints for O(1)-bounded backward & random seeking.
  const checkpoints = new Map();
  checkpoints.set(0, cloneState());

  function stepOneTick() {
    const tTick = s.tick * dt;
    const input = evaluateHand(tTick, s);
    s.grip = input.grip;
    s.force = input.force;
    s.tauHand = input.tauHand;

    const tauCloser = -closerC * s.omega - closerK * s.theta;
    const netTorque = s.tauHand + tauCloser;

    if (s.latched) {
      if (s.tauHand >= latchBreakTorque) {
        s.latched = false;
        if (s.unlatchT < 0) s.unlatchT = tTick;
      } else {
        // Latch holds the door closed until unlatch torque is overcome.
        s.alpha = 0;
        s.omega = 0;
        s.theta = 0;
      }
    }

    if (!s.latched) {
      s.alpha = netTorque / I;
      // Semi-implicit (symplectic) Euler: velocity first, then position with new velocity.
      s.omega += s.alpha * dt;
      s.theta += s.omega * dt;

      // Open mechanical stop (inelastic impact)
      if (s.theta >= STOP_RAD) {
        s.theta = STOP_RAD;
        if (s.omega > 0) {
          s.omega = -s.omega * restitution;
        }
        if (s.stopT < 0) s.stopT = tTick;
      }

      // Closed jamb stop & re-latch check
      if (s.theta <= 0) {
        s.theta = 0;
        if (s.omega < 0) {
          if (Math.abs(s.omega) < 0.15 && s.tauHand < latchBreakTorque) {
            s.omega = 0;
            s.latched = true;
          } else {
            s.omega = -s.omega * closeRestitution;
          }
        }
      }
    }

    s.tick += 1;
    s.simT = s.tick * dt;

    if (checkpointInterval > 0 && s.tick % checkpointInterval === 0) {
      if (!checkpoints.has(s.tick)) {
        checkpoints.set(s.tick, cloneState());
      }
    }
  }

  function findNearestCheckpoint(targetTick) {
    let bestTick = 0;
    for (const cpTick of checkpoints.keys()) {
      if (cpTick <= targetTick && cpTick > bestTick) {
        bestTick = cpTick;
      }
    }
    return checkpoints.get(bestTick);
  }

  function seekToTick(targetTick) {
    if (!Number.isInteger(targetTick) || targetTick < 0) {
      throw new Error(`Invalid targetTick: ${targetTick}`);
    }
    if (targetTick === s.tick) {
      return cloneState();
    }
    if (targetTick < s.tick) {
      // Backward seek: restore nearest checkpoint at or before targetTick, then replay forward.
      const cp = findNearestCheckpoint(targetTick);
      applyState(cp);
    } else {
      // Forward seek: jump to a closer checkpoint if one exists between s.tick and targetTick.
      const cp = findNearestCheckpoint(targetTick);
      if (cp.tick > s.tick) {
        applyState(cp);
      }
    }
    while (s.tick < targetTick) {
      stepOneTick();
    }
    return cloneState();
  }

  function seekToFrame(frame) {
    if (!Number.isInteger(frame) || frame < 0) {
      throw new Error(`Invalid frame: ${frame}`);
    }
    return seekToTick(frame * ticksPerFrame);
  }

  function stepTo(tAbs, eps = 1e-9) {
    if (!Number.isFinite(tAbs) || tAbs < 0) {
      throw new Error(`Invalid time: ${tAbs}`);
    }
    const targetTick = Math.floor((tAbs + eps) / dt);
    return seekToTick(targetTick);
  }

  function reset() {
    applyState(checkpoints.get(0));
  }

  function worldHandle(pivotPos = { x: 5.2, y: 0, z: 0 }, theta = s.theta) {
    // Closed panel extends along -Z from pivotPos; positive rotation.y swings -Z toward -X.
    const localX = 0.06;
    const localZ = -rHandle;
    const c = Math.cos(theta);
    const sn = Math.sin(theta);
    return {
      x: pivotPos.x + localX * c + localZ * sn,
      y: pivotPos.y + handleHeight,
      z: pivotPos.z - localX * sn + localZ * c,
    };
  }

  return {
    inertia: I,
    dt,
    fps,
    ticksPerFrame,
    stopRad: STOP_RAD,
    get tick() { return s.tick; },
    get simT() { return s.simT; },
    get theta() { return s.theta; },
    get thetaDeg() { return (s.theta * 180) / Math.PI; },
    get omega() { return s.omega; },
    get alpha() { return s.alpha; },
    get tauHand() { return s.tauHand; },
    get grip() { return s.grip; },
    get force() { return s.force; },
    get latched() { return s.latched; },
    get stopT() { return s.stopT; },
    get unlatchT() { return s.unlatchT; },
    getState: () => cloneState(),
    takeSnapshot: () => cloneState(),
    restoreSnapshot: (snap) => applyState(snap),
    step: stepOneTick,
    seekToTick,
    seekToFrame,
    stepTo,
    reset,
    hitStop: () => s.stopT >= 0,
    worldHandle,
  };
}
````
