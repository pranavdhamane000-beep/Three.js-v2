[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Hinge and door scene listings and contact review

**Guide 06** · Corrected PDF 40–43 · Original pages 49–52 · [Page map](../coverage.md)

> **Correction check.** The early door listing uses a single torque during replay. The correction evaluates the historical input at every physics tick. The two interfaces differ. The audit also covers locomotion and contact. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Historical torque, fixed-step integration and frame seeking](study-door.md)

---

Listing C15-4. hinge.mjs (author-written, unexecuted)

````js
import { clamp } from './conventions.mjs';
// Scripted hinge (C13.2): I theta'' = tau - c theta' - k theta, fixed dt,
// semi-implicit Euler, inelastic stop impact. Frame-pure via stepTo (C8.3).
export function createDoor({ mass = 12, width = 0.85, rHandle = 0.78,
                             closerC = 0.9, closerK = 0.5, stopDeg = 75,
                             handleHeight = 1.02, dt = 1 / 120 } = {}) {
  const I = (1 / 3) * mass * width * width;    // door slab about its hinge edge
  const STOP = stopDeg * Math.PI / 180;
  const s = { theta: 0, omega: 0, tau: 0, simT: 0, stopT: -1 };
  return {
    get theta() { return s.theta; },
    get omega() { return s.omega; },
    inertia: I,
    setHandTorque(tau) { s.tau = tau; },
    step() {                                   // one fixed tick
      const alpha = (s.tau - closerC * s.omega - closerK * s.theta) / I;
      s.omega += alpha * dt;                   // velocity first (C8.4)
      s.theta += s.omega * dt;                 // then position, NEW velocity
      if (s.theta >= STOP) {                   // inelastic impact (C8.4)
        s.theta = STOP;
        s.omega *= -0.15;
        if (s.stopT < 0) s.stopT = s.simT;
      }
      s.simT += dt;
      return { theta: s.theta, omega: s.omega };
    },
    stepTo(tAbs, eps = 1e-9) {                 // deterministic replay
      while (s.simT + dt <= tAbs + eps) this.step();
    },
    reset() { s.theta = 0; s.omega = 0; s.tau = 0; s.simT = 0; s.stopT = -1; },
    hitStop() { return s.stopT >= 0; },
    // Handle world position. Caller sets doorPivot.rotation.y = theta and
    // calls doorPivot.updateMatrixWorld(true) BEFORE this read.
    worldHandle(pivot, out = new THREE.Vector3()) {
      out.set(0.05, handleHeight, -(width - 0.07));   // door-local, latch end
      return pivot.localToWorld(out);
    },
  };
}
````

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 44 -->

#### Original Guide Page 50

````js
// Presets for the light/heavy contrast (Table 13-1).
export const DOOR_PRESETS = {
  light: { mass: 12, width: 0.85, closerC: 0.9, closerK: 0.5 },
  heavy: { mass: 40, width: 0.90, closerC: 2.2, closerK: 1.2 },
};
````

Listing C15-5. example-door.mjs (author-written, unexecuted)

````js
import * as THREE from 'three';
import { FPS } from './conventions.mjs';
import { buildFigure } from './rig.mjs';
import { createGait, applyLegIK, fixFoot } from './locomotion.mjs';
import { faceEvaluate, applyFace } from './face.mjs';
import { createDoor, DOOR_PRESETS } from './hinge.mjs';
import { solveTwoBone, applyTwoBone } from './ik.mjs';
export const SHOT = { width: 1920, height: 1080, fps: 30, frameCount: 210, seed: 6 };
const DOWN = new THREE.Vector3(0, -1, 0);
function smooth01(x, a, b) {
  const u = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
}
export function createShot({ doorPreset = 'light' } = {}) {
  // ---- stage 7-8 owners: renderer, scene, camera, lights ----
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(SHOT.width, SHOT.height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;   // single display conversion
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0e1420);
  const camera = new THREE.PerspectiveCamera(40, SHOT.width / SHOT.height, 0.1, 60);
  const ambient = new THREE.AmbientLight(0xffffff, 0.35);
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(5, 7, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  scene.add(ambient, key);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 8),
    new THREE.MeshStandardMaterial({ color: 0x30363d, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  // ---- door: hinge pivot at (5.2, 0, 0), closed panel toward -Z ----
  const doorPivot = new THREE.Group();
  doorPivot.position.set(5.2, 0, 0);
  scene.add(doorPivot);
  const dw = DOOR_PRESETS[doorPreset].width;
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 2.05, dw),
    new THREE.MeshStandardMaterial({ color: 0x8a5a3b, roughness: 0.6 }));
  panel.position.set(0, 1.025, -dw / 2);
  panel.castShadow = true;
  doorPivot.add(panel);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xd1d7df, metalness: 1, roughness: 0.3 }));
  knob.position.set(0.06, 1.02, -(dw - 0.07));
  doorPivot.add(knob);
  // ---- systems ----
  const fig = buildFigure({ H: 1.75 });
  fig.group.rotation.y = Math.PI / 2;      // figure's local +Z faces world +X
  scene.add(fig.group);
  const gait = createGait({ speed: 1.4, cadence: 110, start: [0, 0.9275, -0.42],
                            seed: SHOT.seed });
  const door = createDoor({ ...DOOR_PRESETS[doorPreset], rHandle: 0.78 });
  const rings = { R: ringMesh(), L: ringMesh() };      // contact inspection aid
  scene.add(rings.R, rings.L);
````

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 45 -->

#### Original Guide Page 51

````js
  const locked = { R: null, L: null };                 // world-frozen contacts
  const camWalk = new THREE.Vector3(2.0, 1.8, 3.4);
  const camWalk2 = new THREE.Vector3(3.2, 1.7, 3.0);
  const camDoor = new THREE.Vector3(4.6, 1.7, 2.6);
  const lookDoor = new THREE.Vector3(5.0, 1.0, -0.2);
  function evaluateAtFrame(frame) {                    // THE single entry point
    // Stage 1: restore authored baseline
    fig.reset();
    door.reset();
    locked.R = locked.L = null;
    // Stage 3: drivers. The hinge integrates FIRST because the face aims at
    // the handle; ownership is unchanged (door owns theta, face owns gaze).
    const grip = smooth01(frame, 141, 147) * (1 - smooth01(frame, 195, 199));
    door.setHandTorque(grip > 0.8 ? pullTorque(frame) : 0);
    door.stepTo(frame / FPS);                          // fixed-step replay (C8.3)
    doorPivot.rotation.y = door.theta;
    doorPivot.updateMatrixWorld(true);
    const pel = gait.pelvis(frame);
    fig.group.position.copy(pel);                      // root motion (world)
    const fR = gait.footState('R', frame), fL = gait.footState('L', frame);
    if (fR.planted) locked.R = fR.pos.clone();
    if (fL.planted) locked.L = fL.pos.clone();
    const armR = gait.armSwing('R', frame);
    const armL = gait.armSwing('L', frame);
    fig.bones.shoulderR.rotation.x = armR.shoulderPitch;
    fig.bones.shoulderL.rotation.x = armL.shoulderPitch;
    fig.bones.elbowR.rotation.x = -armR.elbowFlex;
    fig.bones.elbowL.rotation.x = -armL.elbowFlex;
    fig.bones.ankleR.rotation.x = fR.pitch;
    fig.bones.ankleL.rotation.x = fL.pitch;
    // gaze target in the figure's LOCAL frame (group rotated by PI/2)
    const eyeW = fig.eyes.R.getWorldPosition(new THREE.Vector3());
    const handW = door.worldHandle(doorPivot);
    const yawWorld = Math.atan2(handW.x - eyeW.x, handW.z - eyeW.z);
    const gazeYaw = THREE.MathUtils.clamp(yawWorld - Math.PI / 2, -1.2, 1.2);
    applyFace(fig, faceEvaluate(frame, SHOT.seed, gazeYaw));
    // Stage 4: world matrices BEFORE any solver reads world space
    fig.group.updateMatrixWorld(true);
    // Stage 5: constraints / IK (physics already integrated this frame)
    for (const [side, st] of [['R', fR], ['L', fL]]) {
      const target = locked[side] || st.pos;
      if (st.planted) fixFoot(fig, side, target, gait);   // world lock + pelvis
      else applyLegIK(fig, side, target, gait);           // swing: no compensate
    }
    const reach = smooth01(frame, 120, 126) * (1 - smooth01(frame, 199, 207));
    if (reach > 0) {                          // right arm IK, faded at edges
      const shoulderW =
        fig.bones.shoulderR.getWorldPosition(new THREE.Vector3());
      const target = handW.clone().add(new THREE.Vector3(0, 0, 0.12 * (1 - grip)));
      const pole = new THREE.Vector3(target.x, target.y - 0.4, target.z - 0.5);
      const solve = solveTwoBone(shoulderW, target, pole, gait.A.uarm, gait.A.farm);
      const qSh = fig.bones.shoulderR.quaternion.clone();
      const qEl = fig.bones.elbowR.quaternion.clone();
      applyTwoBone(fig.bones.shoulderR, fig.bones.elbowR, solve, DOWN);
      fig.bones.shoulderR.quaternion.slerp(qSh, 1 - reach);
      fig.bones.elbowR.quaternion.slerp(qEl, 1 - reach);
      fig.bones.wristR.rotation.x = -0.5 * grip;          // meet the handle
    }
    // Contact rings: frame predicates, never callbacks (C13.4)
    rings.R.visible = !!locked.R;
    rings.L.visible = !!locked.L;
    if (locked.R) rings.R.position.set(locked.R.x, 0.004, locked.R.z);
    if (locked.L) rings.L.position.set(locked.L.x, 0.004, locked.L.z);
    // Stage 7: camera and lighting (single owner, after aim)
    camera.position.copy(camWalk)
      .lerp(camWalk2, smooth01(frame, 0, 40))
````

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 46 -->

#### Original Guide Page 52

````js
      .lerp(camDoor, smooth01(frame, 96, 116));
    camera.lookAt(frame < 100
      ? pel.clone().setY(1.0)
      : lookDoor);
    camera.updateMatrixWorld(true);
    // Stage 8 belongs to drawFrame below.
  }
  function pullTorque(frame) {                       // 25 N at r = 0.78 m
    const F = 25 * smooth01(frame, 147, 152) * (1 - smooth01(frame, 180, 188));
    return F * 0.78;
  }
  async function drawFrame(frame) {                  // offline capture entry
    evaluateAtFrame(frame);
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');   // PNG data URL (01 p.54)
  }
  return { evaluateAtFrame, drawFrame, scene, camera, figure: fig, door,
           renderer, SHOT };
}
function ringMesh() {
  const g = new THREE.RingGeometry(0.055, 0.075, 24);
  const m = new THREE.MeshBasicMaterial({
    color: 0x4da8da, side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
  const mesh = new THREE.Mesh(g, m);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}
````

### 15.3  D. Visual setup to inspect contact

• Camera: perspective 40 deg fov at (4.9, 1.7, 5.6) looking at (4.4, 1.0, 0.3) for the door beat; during the walk

a second lane (2.0, 1.8, 6.2) to (3.2, 1.7, 5.8) eases over f0-40; both lanes keep the feet fully in frame - contact errors are invisible when feet crop.

• Lights: ambient 0.35 + directional key (5, 7, 4), castShadow with a 2048 map covering the action volume;

contact readability depends on a crisp foot shadow.

• Contact rings: two thin ring meshes toggled visible when a foot is planted (stage 3 writes visibility as a frame

predicate) - the fastest way to SEE a slide: if the ring and the shoe diverge, the lock is broken.

• Ground: 12 x 8 m plane, mid-grey; optional 0.5 m grid texture from valueNoise2 for velocity reading.

• The numeric contact check (foot world Y within 0.005 m of ground while ring visible) belongs to the C16.2

checklist, run on probe frames rather than every render.
