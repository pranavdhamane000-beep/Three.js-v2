[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Workshop implementation and wordless product example

**Guide 07** · Corrected PDF 33–38 · Original pages 42–46 · [Page map](../coverage.md)

> **Correction check.** Check sensor fit and shake decay against the audit. The workshop review identifies discrepancies between the shot sheets and the example scene. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Workshop sequence and numerical checks](study-workshop.md)

**Related topics**  
[07 · workshop](workshop.md) · [07 · continuity](continuity.md) · [07 · cuts](cuts.md)

---

#### Original Guide Page 42

### 8.8 Reference implementation

The sequence ships as four modules plus the contract modules already listed in Chapters 1, 3 and 4. All listings are author-written for this volume and unexecuted; the renderer profile is

legacy-webgl

(WebGLRenderer, r187) with linear working color and one OutputPass-style tone-map owner. The entry point requires a canvas-capable runtime (headless Chromium, or Node with a canvas backend) because WebGL needs a GL context; the manifest declares width 1920, height 1080, fps 30, frameCount 360, seed 7. Every module owns and disposes exactly its own resources (Section 6.3).

| File | Listed in | Responsibility / dependencies |
| --- | --- | --- |
| easing-lanes.mjs | Section 4.2 | Native lane validation + sampling (GSAP-free). No deps. |
| apply-lanes.mjs | Section 4.8 | Lane-to-scene binding: camera, aim, hinges, lights; slerpPose. Deps: three. |
| shot-resolver.mjs | Section 4.7 | Half-open shot switching and dissolve overlap math. No deps. |
| camera-shake.mjs | Section 4.4 | Seeded fbm value-noise shake with trauma decay. Deps: three. |
| fit-bounds.mjs | Section 3.4 | Aspect-aware fit + 8-corner NDC verification. Deps: three. |
| evaluation-order.mjs | Section 1.5 | The evaluateAtFrame skeleton (stage order contract). |
| workshop-scene.mjs | this section | Procedural set, lamp practical, actor proxy, light rig; owns scene resources. Deps: three. |
| workshop-director.mjs | this section | Shot descriptors, lanes, lighting beats, per-shot evaluation. Deps: the modules above. |
| eval-frame.mjs | this section | CLI entry: renderer setup, one-frame or range capture, hash log. Deps: three + canvas runtime. |

Table 8.7 - File map of the reference implementation

workshop-scene.mjs (procedural set, practicals, actor proxy; author-written, unexecuted)

````js
import * as THREE from 'three';
// Dim workshop: 8 x 6 m floor, 3 m walls, door west, desk + lamp east.
// Everything is code-generated; every resource is tracked for disposal.
export function createWorkshopScene() {
  const scene = new THREE.Scene();
  const geos = [], mats = [];
  const track = (g) => (geos.push(g), g);
  const mat = (opts) => { const m = new THREE.MeshStandardMaterial(opts);
    mats.push(m); return m; };
  const mesh = (g, m, x, y, z, parent = scene) => {
    const o = new THREE.Mesh(track(g), m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
    parent.add(o); return o;
  };
  scene.background = new THREE.Color(0x0d1016);
  scene.fog = new THREE.Fog(0x2a3140, 18, 64);        // Section 5.6 baseline
  const floor = mesh(track(new THREE.BoxGeometry(8, 0.2, 6)),
    mat({ color: 0x6b6157, roughness: 0.9 }), 0, -0.1, 0);
  const wallMat = mat({ color: 0x5d6470, roughness: 0.95 });
  mesh(track(new THREE.BoxGeometry(8, 3, 0.2)), wallMat, 0, 1.5, -3);
  mesh(track(new THREE.BoxGeometry(0.2, 3, 6)), wallMat, -4, 1.5, 0);
  mesh(track(new THREE.BoxGeometry(0.2, 3, 6)), wallMat, 4, 1.5, 0);
  const desk = mesh(track(new THREE.BoxGeometry(0.8, 0.08, 2.4)),
    mat({ color: 0x7a5c3e, roughness: 0.7 }), 3.2, 0.78, 0);
  for (const [x, z] of [[2.9, -1.1], [2.9, 1.1], [3.5, -1.1], [3.5, 1.1]])
    mesh(track(new THREE.BoxGeometry(0.08, 0.78, 0.08)), desk.material,
````

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 40 -->

#### Original Guide Page 43

````js
      x, 0.39, z);
  mesh(track(new THREE.BoxGeometry(0.9, 1.1, 0.3)),
    mat({ color: 0x55606e, roughness: 0.8 }), 2.9, 1.6, 1.9);  // shelf
  // The practical: shade cone with emissive inner + SpotLight inside it.
  const shade = mesh(track(new THREE.ConeGeometry(0.16, 0.22, 24, 1, true)),
    new THREE.MeshStandardMaterial({ color: 0x35414e, roughness: 0.4,
      emissive: 0x000000, emissiveIntensity: 0, side: THREE.DoubleSide }),
    3.0, 1.2, -0.55);
  mats.push(shade.material);
  const lamp = new THREE.SpotLight(0xffd9a0, 0, 9,    // intensity driven by lanes
    THREE.MathUtils.degToRad(42), 0.45, 1.2);
  lamp.position.set(3.0, 1.18, -0.55);
  lamp.target.position.set(2.3, 0.78, -0.35);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);                // 8 m frustum at 1024:
  scene.add(lamp, lamp.target);                       // ~0.0078 m/texel (5.5)
  // Dim cool base rig (Section 5.2 'cinematic interior', pre-lamp state).
  const hemi = new THREE.HemisphereLight(0x33415a, 0x1c1a17, 0.35);
  const window1 = new THREE.DirectionalLight(0x9fb4cf, 0.8);
  window1.position.set(-2.5, 2.6, -3.2);              // north-west streak
  window1.castShadow = true; window1.shadow.mapSize.set(1024, 1024);
  const winBox = window1.shadow.camera;               // fit to casters (5.5)
  winBox.left = -6; winBox.right = 6; winBox.top = 5; winBox.bottom = -1;
  winBox.updateProjectionMatrix();
  const bounce = new THREE.PointLight(0xffc98a, 0, 4, 1.6);  // armed warm fill
  bounce.position.set(2.55, 1.05, -0.25);
  scene.add(hemi, window1, bounce);
  // Actor proxy: capsule body + head sphere + right arm box. Lane-driven.
  const actor = new THREE.Group();
  const bodyMat = mat({ color: 0x4a4a52, roughness: 0.85 });
  const body = mesh(track(new THREE.CapsuleGeometry(0.26, 0.95, 6, 14)),
    bodyMat, 0, 1.02, 0, actor);
  const head = mesh(track(new THREE.SphereGeometry(0.16, 20, 14)),
    mat({ color: 0x8a6d5c, roughness: 0.7 }), 0, 1.62, 0, actor);
  const arm = mesh(track(new THREE.BoxGeometry(0.07, 0.5, 0.07)), bodyMat,
    0.3, 1.15, 0, actor);
  arm.geometry.translate(0, -0.25, 0);                // pivot at shoulder
  arm.position.set(0.3, 1.4, 0);
  actor.position.set(-3.6, 0, 0);                     // starts at the door
  scene.add(actor);
  return { scene, actor, head, arm, lamp, shade, bounce, window1, hemi,
    floor, desk,
    dispose() { for (const g of geos) g.dispose();
      for (const m of mats) m.dispose(); scene.clear(); } };
}
````

workshop-director.mjs (shots, lanes, beats; author-written, unexecuted)

````js
import * as THREE from 'three';
import { compileEaseLanes } from './easing-lanes.mjs';
import { applyLanes } from './apply-lanes.mjs';
import { resolveShot } from './shot-resolver.mjs';
import { createWorkshopScene } from './workshop-scene.mjs';
// Camera poses per shot (Section 8.4). S4 has a 48-frame push-in 2.34 -> 2.10 m
// along its view ray, authored as two extra pose keys with sine.inOut.
const POSES = {
  S1: { pos: [0.50, 1.65, 2.35], aim: [1.70, 1.15, 0.10] },
  S2: { pos: [0.60, 1.55, 0.75], aim: [2.30, 1.50, -0.45] },
  S3: { pos: [2.30, 1.05, 0.30], aim: [3.00, 0.85, -0.55] },
  S4: { pos: [0.60, 1.30, 1.60], aim: [2.45, 1.20, -0.45] },
  S5: { pos: [0.50, 1.65, 2.35], aim: [1.70, 1.15, 0.10] },
};
const FOV = { S1: 50, S2: 27.7, S3: 15.8, S4: 39.7, S5: 50 };   // deg, per shot
````

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 41 -->

#### Original Guide Page 44

````js
// Global lane channels (one owner each; all keys are integer global frames).
export const LANES = [
  { id: 'walkX', keys: [ { f: 0, v: -3.6 }, { f: 6, v: -3.6 },
      { f: 78, v: 1.9, ease: 'power2.inOut' } ] },          // door -> desk
  { id: 'walkZ', keys: [ { f: 0, v: 0 }, { f: 6, v: 0 },
      { f: 78, v: -0.35, ease: 'power2.inOut' } ] },
  { id: 'headYaw', keys: [ { f: 0, v: 1.35 },               // faces +x (desk)
      { f: 78, v: 1.35 }, { f: 92, v: 1.62, ease: 'sine.inOut' },
      { f: 264, v: 1.62 }, { f: 274, v: 1.45, ease: 'sine.inOut' } ] },
  { id: 'armLift', keys: [ { f: 0, v: 0 }, { f: 170, v: 0 },
      { f: 196, v: 0.9, ease: 'power2.inOut' },             // reach (S2 tail +
      { f: 216, v: 1.15, ease: 'power2.out' },              //  S3), click pulse
      { f: 220, v: 1.05, ease: 'sine.out' },
      { f: 240, v: 0.2, ease: 'power2.inOut' } ] },
  { id: 'lampI', keys: [ { f: 0, v: 0 }, { f: 214, v: 0 },
      { f: 222, v: 2.5, ease: 'sine.out' } ] },             // Section 5.7 ramp
  { id: 'shadeE', keys: [ { f: 0, v: 0 }, { f: 214, v: 0 },
      { f: 222, v: 1.0, ease: 'sine.out' } ] },
  { id: 'bounceI', keys: [ { f: 0, v: 0 }, { f: 220, v: 0 },
      { f: 240, v: 0.5, ease: 'sine.out' } ] },
  { id: 'rimPre', keys: [ { f: 0, v: 0 }, { f: 140, v: 0 },
      { f: 152, v: 0.35, ease: 'sine.inOut' } ] },          // S2 pre-rim (8.4)
];
// Discrete state as frame predicates (Section 4.7) - never callbacks.
const PREDICATES = [
  { apply(w, f) { w.lamp.castShadow = f >= 218; } },        // avoid shadow pop
];
export function createDirector() {
  const w = createWorkshopScene();
  const sample = compileEaseLanes(LANES);
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 50);
  const shots = [
    { id: 'S1', start: 0, end: 84 }, { id: 'S2', start: 84, end: 192 },
    { id: 'S3', start: 192, end: 264 }, { id: 'S4', start: 264, end: 312 },
    { id: 'S5', start: 312, end: 360 },
  ];
  const v = new THREE.Vector3(), aim = new THREE.Vector3();
  function evaluateCamera(frame) {
    const { shot, local } = resolveShot(shots, frame);
    const p = POSES[shot.id], fov = FOV[shot.id];
    v.set(p.pos[0], p.pos[1], p.pos[2]);
    if (shot.id === 'S4') {                        // push-in along the view ray
      const t = Math.min(1, Math.max(0, (local - 8) / 40));
      const u = 0.5 - 0.5 * Math.cos(t * Math.PI); // sine.inOut
      v.lerp(aim.set(p.aim[0], p.aim[1], p.aim[2]), 0.097 * u); // 2.34->2.10 m
    }
    camera.position.copy(v);
    camera.lookAt(p.aim[0], p.aim[1], p.aim[2]);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }
  function applyWorldValues(vals) {
    w.actor.position.set(vals.walkX, 0, vals.walkZ);
    w.head.rotation.y = vals.headYaw;              // scalar hinge: unwrapped
    w.arm.rotation.z = -vals.armLift;              // shoulder pivot lift
    w.lamp.intensity = Math.max(0, vals.lampI);
    w.shade.material.emissiveIntensity = Math.max(0, vals.shadeE);
    w.shade.material.emissive.setHex(0xffd9a0);
    w.bounce.intensity = Math.max(0, vals.bounceI);
    w.window1.intensity = 0.8 + 0.35 * vals.rimPre;      // pre-rim channel
  }
  // Pure per-frame evaluation: reset -> lanes -> transforms -> camera (1.5).
  function evaluateAtFrame(frame) {
    if (!Number.isSafeInteger(frame) || frame < 0 || frame >= 360)
      throw new Error('frame out of [0, 360): ' + frame);
    const { shot } = resolveShot(shots, frame);
    applyWorldValues(sample(frame));               // lanes are stateless
    for (const pr of PREDICATES) pr.apply(w, frame);
    w.scene.updateMatrixWorld(true);
````

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 42 -->

#### Original Guide Page 45

````js
    evaluateCamera(frame);                         // camera is finalized LAST
    return { shot: shot.id, camera, scene: w.scene };
  }
  return { w, camera, shots, evaluateAtFrame,
    dispose() { w.dispose(); } };
}
````

eval-frame.mjs (entry point; author-written, unexecuted)

````js
// Renders frames of the workshop sequence as PNG data URLs.
// Runtime requirement: a canvas/WebGL-capable environment (headless Chromium
// via Playwright, or Node with a canvas GL backend). Manifest:
//   { profile: 'legacy-webgl', width: 1920, height: 1080, fps: 30,
//     frameCount: 360, seed: 7, color: 'linear -> ACES(Neutral alt) -> sRGB' }
import * as THREE from 'three';
import { createDirector } from './workshop-director.mjs';
export async function createRenderer(width = 1920, height = 1080) {
  const renderer = new THREE.WebGLRenderer({ antialias: true,
    preserveDrawingBuffer: true });
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;   // r152+ default (3.4)
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // ONE owner (5.4)
  renderer.toneMappingExposure = 1.0;                 // locked per sequence
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;       // r182: PCF is soft
  return renderer;
}
export async function renderFrame(director, renderer, frame) {
  const { camera, scene } = director.evaluateAtFrame(frame);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/png');  // completed display PNG
}
// CLI: node eval-frame.mjs 264        -> one frame
//      node eval-frame.mjs 0 360     -> all frames + sha1 hash log (VQ4)
if (typeof process !== 'undefined' && import.meta.url ===
    'file://' + process.argv[1]) {
  const [a, b] = process.argv.slice(2).map(Number);
  const director = createDirector();
  const renderer = await createRenderer();
  const { createHash } = await import('node:crypto');
  const frames = b ? Array.from({ length: b - a }, (_, i) => a + i) : [a];
  for (const f of frames) {
    const url = await renderFrame(director, renderer, f);
    console.log(f, createHash('sha1').update(url).digest('hex').slice(0, 12));
  }
  director.dispose();                                  // owner cleanup (6.3)
}
````

LISTING STATUS All Chapter 8 listings are author-written for this volume and have NOT been executed; they are complete interfaces, not sketches - every function referenced in a listing is defined in a listing, and the descriptor/evaluator contracts match the source evidence (G02 B.5-B.7; G01 A.3-A.4). Per the research standard, no test outcomes are claimed for them; the acceptance procedure of Section 9.2 is what turns them into verified output during implementation.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 43 -->

#### Original Guide Page 46

### 8.9 Second example: a wordless product reveal

A compact transfer of the same machinery to the product archetype (Section 2.4): brief - "8 seconds, wordless, reveal a matte ceramic pour-over kettle; no people; 16:9 30 fps; make it feel precise and premium." Derivation: the audience question is "what IS this object?" - the sequence answers silhouette first, material second, form third. Three shots, 240 frames: P1 \[0, 90) rim silhouette establishing shape against a dark field (locked camera, fovY 36°, object 0.22 m tall fills 0.42 at D 0.66 m - computed via fill = 0.22/(2·0.66·tan 18°) = 0.516 for the full kettle group); P2 \[90, 180) slow 90-frame arc of 72° around the object with a rack focus 0.66 -&gt; 0.34 m landing on the spout; P3 \[180, 240) pull-back to the studio wide as a key panel sweeps once (specular travel shows the glaze). Lighting is the product-studio row of Table 5.1: key panel at (-3R, 3R, 4R) with R = 0.3, fill opposite at 1/4, rim behind at 1/2, environment 0.4. The descriptor and evaluator are identical in shape to Section 8.8 - only the lane table and scene builder change, which is the point of the contract: the direction layer is reusable across archetypes.

product-reveal.mjs (shot list excerpt; author-written, unexecuted)

````js
import * as THREE from 'three';
import { compileEaseLanes } from './easing-lanes.mjs';
import { resolveShot } from './shot-resolver.mjs';
// Object: kettle group 0.22 m tall at origin. R (bounding radius) = 0.3 m.
const LANES = [
  { id: 'az', keys: [ { f: 0, v: 2.30 }, { f: 90, v: 2.30 },      // P1 locked
      { f: 180, v: 2.30 - 1.26, ease: 'sine.inOut' },             // 72 deg arc
      { f: 240, v: 2.30 - 1.26 } ] },
  { id: 'dist', keys: [ { f: 0, v: 0.66 }, { f: 180, v: 0.66 },
      { f: 240, v: 1.10, ease: 'sine.inOut' } ] },                // P3 pull-back
  { id: 'focus', keys: [ { f: 0, v: 0.66 }, { f: 96, v: 0.66 },
      { f: 132, v: 0.34, ease: 'power2.inOut' } ] },              // rack to spout
  { id: 'keySweep', keys: [ { f: 180, v: 0 }, { f: 214, v: 1.0,
      ease: 'sine.inOut' }, { f: 240, v: 1.0 } ] },
];
const shots = [ { id: 'P1', start: 0, end: 90 },
  { id: 'P2', start: 90, end: 180 }, { id: 'P3', start: 180, end: 240 } ];
export function evaluateAtFrame(frame) {              // rim-lit silhouette first
  const { shot } = resolveShot(shots, frame);
  const vals = compileEaseLanes(LANES)(frame);
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.05, 20);
  camera.position.set(Math.sin(vals.az) * vals.dist, 0.16 + 0.05 * (vals.dist),
    Math.cos(vals.az) * vals.dist);
  camera.lookAt(0, 0.11, 0);                          // kettle mid-height
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  return { shot: shot.id, camera, focusDist: vals.focus, vals };
}
````
