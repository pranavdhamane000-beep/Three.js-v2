[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Figure rig, facial expression and morph listings

**Guide 06** · Corrected PDF 36–40 · Original pages 46–49 · [Page map](../coverage.md)

> **Correction check.** The early door listing uses a single torque during replay. The correction evaluates the historical input at every physics tick. The two interfaces differ. The audit also covers locomotion and contact. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Historical torque, fixed-step integration and frame seeking](study-door.md)

---

Listing C15-2. rig.mjs (author-written, unexecuted)

````js
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { autoSkin } from './skinning.mjs';    // full listing at C5.3 (Guide 02)
// Code-built adult figure (C14.2). Local +Z is the figure's forward; the
// shot rotates the group (rotation.y = PI/2) so the figure walks along +X.
// Limb bones rest along -Y; bones must be at REST pose before Skeleton.
export function buildFigure({ H = 1.75 } = {}) {
  const m = (f) => f * H;
  const D = { hipY: m(0.530), shoulderY: m(0.818), eyeY: m(0.936),
              thigh: m(0.245), shank: m(0.246), uarm: m(0.186),
              farm: m(0.146), hand: m(0.108), foot: m(0.152),
              headR: m(0.130) / 2, hipW: 0.18, shoulderW: 0.35 };
  const B = {};                                // bones by name
  const bone = (name, parent, x, y, z) => {
    const b = new THREE.Bone(); b.name = name;
    b.position.set(x, y, z);
    if (parent) parent.add(b);
    B[name] = b;
    return b;
  };
  // spine chain
  const pelvis = bone('pelvis', null, 0, D.hipY, 0);
  const chest = bone('chest', pelvis, 0, 0.245, 0);
  const neck = bone('neck', chest, 0, 0.255, 0);         // world y 1.4275
  const head = bone('head', neck, 0, 0.10, 0);           // skull base 1.5275
  // eyes: rigid spheres under head (not skinned; gaze writes rotation.y)
  const eyeGeo = new THREE.SphereGeometry(0.016, 10, 8);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x142840 });
  const eyes = {};
````

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 41 -->

#### Original Guide Page 47

````js
  for (const s of ['L', 'R']) {
    const g = new THREE.Object3D(); g.name = 'eye' + s;
    g.position.set(s === 'L' ? -0.032 : 0.032, 0.11, 0.075);
    g.add(new THREE.Mesh(eyeGeo, eyeMat));
    head.add(g);
    eyes[s] = g;
  }
  // limbs (all hang along -Y at rest)
  const limbs = [];
  for (const s of ['L', 'R']) {
    const sx = s === 'L' ? 1 : -1;
    const sh = bone('shoulder' + s, neck, sx * D.shoulderW / 2, 0.02, 0);
    const el = bone('elbow' + s, sh, 0, -D.uarm, 0);
    bone('wrist' + s, el, 0, -D.farm, 0);
    const hip = bone('hip' + s, pelvis, sx * D.hipW / 2, 0, 0);
    const kn = bone('knee' + s, hip, 0, -D.thigh, 0);
    bone('ankle' + s, kn, 0, -D.shank, 0);
    limbs.push({ s, sh, el, hip, kn });
  }
  // --- geometry: one capsule per segment, merged (no assets) ---
  const parts = [];
  const cap = (from, to, r) => {
    const len = Math.max(0.02, from.distanceTo(to));
    const g = new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 4, 10);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0), new THREE.Vector3().subVectors(to, from).normalize()));
    g.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    parts.push(g);
  };
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  cap(P(0, D.hipY, 0), P(0, D.hipY + 0.5, 0), 0.13);              // torso
  cap(P(0, D.hipY + 0.50, 0), P(0, D.shoulderY, 0), 0.115);       // upper torso
  cap(P(0, D.shoulderY + 0.12, 0), P(0, D.shoulderY + 0.30, 0), 0.055); // neck
  cap(P(0, D.shoulderY + 0.33, 0), P(0, D.shoulderY + 0.33 + D.headR * 1.6, 0),
      D.headR);                                                    // head
  for (const { s, sh, el, hip, kn } of limbs) {
    const sx = s === 'L' ? 1 : -1;
    cap(P(sx * D.shoulderW / 2, D.shoulderY + 0.02, 0),
        P(sx * D.shoulderW / 2, D.shoulderY + 0.02 - D.uarm, 0), 0.05);   // upper arm
    cap(P(sx * D.shoulderW / 2, D.shoulderY + 0.02 - D.uarm, 0),
        P(sx * D.shoulderW / 2, D.shoulderY + 0.02 - D.uarm - D.farm, 0), 0.04);
    cap(P(sx * D.shoulderW / 2, D.shoulderY + 0.02 - D.uarm - D.farm, 0),
        P(sx * D.shoulderW / 2, D.shoulderY + 0.02 - D.uarm - D.farm - D.hand, 0),
        0.035);                                                    // hand
    cap(P(sx * D.hipW / 2, D.hipY, 0),
        P(sx * D.hipW / 2, D.hipY - D.thigh, 0), 0.075);           // thigh
    cap(P(sx * D.hipW / 2, D.hipY - D.thigh, 0),
        P(sx * D.hipW / 2, D.hipY - D.thigh - D.shank, 0), 0.055); // shank
    cap(P(sx * D.hipW / 2, D.hipY - D.thigh - D.shank, 0.05),
        P(sx * D.hipW / 2, D.hipY - D.thigh - D.shank - 0.02, 0.05 + D.foot * 0.8),
        0.04);                                                     // foot
  }
  const geo = mergeGeometries(parts);
  // --- skinning: one segment per bone pair, SAME ORDER as skeleton bones ---
  // (autoSkin writes skinIndex as an index into the bones array: the
  //  segments array order MUST match the Skeleton bones order, C5.3.)
  const tmp = new THREE.Group();
  tmp.add(pelvis);
  tmp.updateMatrixWorld(true);
  const wp = (b) => b.getWorldPosition(new THREE.Vector3());
  const segments = [
    { bone: pelvis, start: wp(pelvis), end: wp(chest) },
    { bone: chest, start: wp(chest), end: wp(neck) },
    { bone: neck, start: wp(neck), end: wp(head) },
  ];
  for (const { s, sh, el, hip, kn } of limbs) {
    const w = B['wrist' + s], a = B['ankle' + s];
    const sx = s === 'L' ? 1 : -1;
    segments.push({ bone: sh, start: wp(sh), end: wp(el) },
                  { bone: el, start: wp(el), end: wp(w) },
                  { bone: B['wrist' + s],
                    start: wp(w),
                    end: wp(w).clone().add(P(0, -D.hand, 0)) },
                  { bone: hip, start: wp(hip), end: wp(kn) },
                  { bone: kn, start: wp(kn), end: wp(a) },
````

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 42 -->

#### Original Guide Page 48

````js
                  { bone: a, start: wp(a),
                    end: wp(a).clone().add(P(0, -0.02, D.foot * 0.8)) });
  }
  autoSkin(geo, segments, { falloff: 2 });
  const mesh = new THREE.SkinnedMesh(geo,
    new THREE.MeshStandardMaterial({ color: 0xb9c4cf, roughness: 0.7 }));
  mesh.castShadow = true;
  const group = new THREE.Group();
  group.add(mesh);
  mesh.add(pelvis);                              // root bone under the mesh
  const skeleton = new THREE.Skeleton(segments.map((s) => s.bone));
  mesh.bind(skeleton);                           // bindMatrix = world matrix
  mesh.normalizeSkinWeights();                   // SkinnedMesh method (r151+)
  // --- face morphs: sphere-masked deltas (C5.4, C12.4) ---
  const addSphereMorph = (name, centers, radius, delta, sharp = 2) => {
    const pos = geo.attributes.position;
    const deltas = new Float32Array(pos.array.length);
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      let u = 0;
      for (const c of centers) {
        const d = 1 - v.distanceTo(c) / radius;
        u = Math.max(u, d);
      }
      if (u > 0) {
        const w = Math.pow(u, sharp);
        deltas[i * 3] = delta.x * w;
        deltas[i * 3 + 1] = delta.y * w;
        deltas[i * 3 + 2] = delta.z * w;
      }
    }
    geo.morphTargetsRelative = true;
    (geo.morphAttributes.position ??= []).push(
      Object.assign(new THREE.BufferAttribute(deltas, 3), { name }));
    mesh.updateMorphTargets();
  };
  const eyeLocal = [P(-0.032, 0.11, 0.075), P(0.032, 0.11, 0.075)];
  addSphereMorph('blink', eyeLocal, 0.05, new THREE.Vector3(0, -0.014, 0.008));
  addSphereMorph('browDown', [P(0, 0.165, 0.075)], 0.075, new THREE.Vector3(0, -0.012, 0.004));
  addSphereMorph('smile', [P(-0.03, 0.02, 0.085), P(0.03, 0.02, 0.085)], 0.05,
                 new THREE.Vector3(0, 0.010, 0.006));
  addSphereMorph('jaw', [P(0, -0.02, 0.08)], 0.08, new THREE.Vector3(0, -0.022, 0.010));
  // --- stage-1 reset snapshot (rest pose taken BEFORE any posing) ---
  const restQ = new Map();
  for (const b of Object.values(B)) restQ.set(b.name, b.quaternion.clone());
  return { group, bones: B, skeleton, mesh, dims: D, eyes,
           face: { influences: mesh.morphTargetInfluences,
                   dictionary: mesh.morphTargetDictionary },
           reset() {                              // stage 1: baseline restore
             for (const b of Object.values(B)) b.quaternion.copy(restQ.get(b.name));
             for (const k in mesh.morphTargetInfluences) mesh.morphTargetInfluences[k] = 0;
           } };
}
````

Listing C15-3. face.mjs (author-written, unexecuted)

````js
import { hash32, clamp } from './conventions.mjs';
// Facial action track (C12): AU gains -> clamped additive morph weights,
// seeded blink schedule, eye/head gaze coordination. Stage-3 driver.
const GAINS = {                              // AU -> [morph, gain] (C12.5)
  AU4: [['browDown', 1.0], ['lids', 0.6]],
  AU7: [['lids', 0.8]],
  AU12: [['smile', 1.0], ['browDown', -0.15]],
  AU26: [['jaw', 1.0], ['lips', 0.7]],
};
const BLINK_AT = [118, 176];                 // base frames; hash32 jitter
function smooth01(x, a, b) {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
}
export function faceEvaluate(frame, seed, gazeYawLocal) {
````

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 43 -->

#### Original Guide Page 49

> **VERIFIED CORRECTION — PAGES 49, 51–52 (HINGE.MJS &amp; EXAMPLE-DOOR.MJS) — CRITICAL: PER-TICK HISTORICAL FORCE REPLAY**

> The original evaluateAtFrame  sampled torque once at the requested frame and replayed that constant torque from t = 0 . Replaced in src/guide_06_door_physics.mjs  with 120 Hz  fixed-timestep ( dt = 1/120 , 4 ticks/frame) evaluation of defaultGripAtTime  and defaultPullForceAtTime  at every historical tick k \* dt , latch/jamb/open-stop limits, and deterministic snapshot-checkpoint seeking (verified bit-for-bit across shuffled seeks \[140, 152, 180, 188, 200\] ).

````js
  const act = { AU4: 0, AU7: 0, AU12: 0, AU26: 0 };
  act.AU4 = 0.5 * smooth01(frame, 147, 160) * (1 - 0.6 * smooth01(frame, 188, 200));
  act.AU7 = 0.3 * act.AU4;
  act.AU12 = 0.2 * smooth01(frame, 168, 178);
  act.AU26 = 0.25 * act.AU4;
  let blink = 0;                             // 2-3 f close, 4-6 f open (C12.3)
  for (const b0 of BLINK_AT) {
    const b = b0 + Math.floor(hash32(b0, 7, seed) * 6) - 3;
    if (frame >= b && frame < b + 3)
      blink = Math.max(blink, Math.pow((frame - b) / 3, 3));
    else if (frame >= b + 3 && frame < b + 9)
      blink = Math.max(blink, 1 - 0.5 * (1 - Math.cos(Math.PI * (frame - b - 3) / 6)));
  }
  const w = { browDown: 0, lids: 0, smile: 0, jaw: 0, lips: 0, blink };
  for (const [au, pairs] of Object.entries(GAINS))
    for (const [m, g] of pairs) w[m] += act[au] * g;
  for (const k in w) w[k] = clamp(w[k], 0, 1);
  // gaze: eyes lead (2-3 f), head follows (9 f), 30% counter-rotation (C12.2)
  const eyeLead = gazeYawLocal * smooth01(frame, 114, 116);
  const headYaw = gazeYawLocal * smooth01(frame, 115, 124) * 0.7;
  return { morphs: w, headYaw,
           eyeYaw: clamp(eyeLead + (gazeYawLocal - headYaw) * 0.3, -0.6, 0.6) };
}
export function applyFace(fig, face) {       // writes ONLY face-owned channels
  const infl = fig.face.influences, dict = fig.face.dictionary;
  for (const [name, val] of Object.entries(face.morphs)) infl[dict[name]] = val;
  fig.bones.head.rotation.y = face.headYaw;
  fig.eyes.L.rotation.y = face.eyeYaw;
  fig.eyes.R.rotation.y = face.eyeYaw;
}
````
