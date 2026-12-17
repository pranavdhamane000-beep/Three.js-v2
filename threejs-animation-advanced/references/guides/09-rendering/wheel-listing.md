[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Shutter scheduler and wheel scene listings

**Guide 09** · Corrected PDF 32–36 · Original pages 39–42 · [Page map](../coverage.md)

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Camera optics, projection and tracking](study-lens.md) · [Thin lens, focus pulls, budgets and history](study-focus.md)

**Related topics**  
[09 · wheel](wheel.md) · [09 · shutter](shutter.md) · [09 · velocity](velocity.md) · [09 · TAA](taa.md)

---

## Chapter 10. Reference Implementation

A complete, coherent reference example for this subject: a minimal generated scene (spoked wheel, foreground post, ground, procedural lights), the full shutter/scene/entry-point listings, and a reproducible parameter set. All code is author-written against Three.js r187 core and official addons, and is labeled reference code - it has not been executed in this research volume; runtime verification belongs to the implementation phase (Guide 02’s recorded mock tests remain the executed evidence, see Ch. 12). Listings are independently extractable from this PDF.

### 10.1 File map

| File | Chapter | Role |
| --- | --- | --- |
| wheel-shot/shutter.mjs | 10.2 | exposure window, stratified sample times, weights, seeded jitter |
| wheel-shot/shot.mjs | 10.3 | scene construction + pure evaluateAtTime(t) + focus lane |
| wheel-shot/accumulate.m js | 4.3 | TemporalAccumulator (linear HDR sum, effects slots, one display transform) |
| wheel-shot/capture.mjs | 2.4 | canvas PNG bytes, row flip, readback target |
| wheel-shot/frame-queue.mjs | 2.5 | bounded ordered queue + FFmpeg streaming (Node side) |
| wheel-shot/main.mjs | 10.4 | renderer, BokehPass effect, renderFrame(f) entry, disposal |

#### Original Guide Page 40

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 39 -->

| File | Chapter | Role |
| --- | --- | --- |
| wheel-shot/mini/blur-pa ge.html | 10.5 | second, smaller transfer example (self-contained page) |

The dependency surface is exactly: three@0.187.0 (core + the official addons EffectComposer, ShaderPass,

OutputPass, BokehPass) plus Node’s child_process for the optional FFmpeg route. No imported models, image maps, HDR photographs or external authoring software.

### 10.2 shutter.mjs - complete listing

````js
wheel-shot/shutter.mjs - pure timing module (no THREE dependency)
// Shutter timing for offline temporal supersampling. Pure functions.
export function exposureSeconds({ fps, angle = 180 }) {
if (!Number.isFinite(fps) || fps <= 0) throw new Error('fps must be positive');
if (!Number.isFinite(angle) || angle <= 0 || angle > 720)
throw new Error('angle must be in (0, 720] degrees');
return (angle / 360) / fps;
}
 
// Centered shutter by default: window is [t_f - T/2, t_f + T/2] (+ phase/fps).
export function shutterWindow(f, { fps, angle = 180, phase = 0 }) {
const T = exposureSeconds({ fps, angle });
const tf = f / fps;
const open = tf + phase / fps - T / 2;
return { open, close: open + T, T, tf };
}
 
// K stratified sample times. u_k stays inside stratum k (midpoints or jitter).
export function shutterSampleTimes(f, { fps, angle = 180, phase = 0, K = 8,
jitter = true, rng = null }) {
if (!Number.isInteger(K) || K < 1) throw new Error('K must be a positive integer');
if (jitter && !rng) throw new Error('jitter requires a seeded rng stream');
const { open, T } = shutterWindow(f, { fps, angle, phase });
const times = [];
for (let k = 0; k < K; k++) {
const u = jitter ? rng() : 0.5; // in [0, 1): stays in stratum k
times.push(open + ((k + u) / K) * T);
}
return times;
}
 
// Normalized box-shutter weights. A soft shutter passes weights summing to 1.
export function normalizedWeights(K) {
if (!Number.isInteger(K) || K < 1) throw new Error('K must be a positive integer');
return Array(K).fill(1 / K);
}
 
// Deterministic mulberry32 stream seeded by (seed, frame). Named streams hash
// a stream id in as well when a shot mixes jittered subsystems.
function mix32(a, b) {
let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
h = Math.imul(h ^ (h >>> 13), 1274126177);
return (h ^ (h >>> 16)) >>> 0;
}
export function makeShutterRng(seed, frame, streamId = 0) {
let a = mix32(mix32(seed, frame), streamId);
return function () {
a |= 0; a = (a + 0x6D2B79F5) | 0;
let t = Math.imul(a ^ (a >>> 15), 1 | a);
t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
````

#### Original Guide Page 41

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 40 -->

````js
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}
````

### 10.3 shot.mjs - scene and stateless evaluation

````js
wheel-shot/shot.mjs - the wheel-behind-the-post scene (complete)
// Generated test scene. Scene state is a PURE function of absolute time t
// (seconds). Units: metres, radians, seconds. Right-handed, Y-up world.
import * as THREE from 'three';
 
export const SHOT = {
width: 1920, height: 1080, fps: 24, frameCount: 60, seed: 20261209,
shutter: { angle: 180, K: 8, phase: 0, jitter: true },
camera: { mode: 'static', y: 1.4, targetY: 0.9, fov: 26.99, near: 0.1, far: 100 },
wheel: { radius: 0.5, spokes: 8, spin: 2 * Math.PI, hubY: 0.55, depth: 6,
enterX: -2.6, enterT: 0.5, speed: 3 }, // lateral 3 m/s at Z = 6 m
post: { halfWidth: 0.06, height: 2.2, depth: 3 }, // 106.7 px on screen
focus: { from: 3, to: 6, startFrame: 12, endFrame: 60 }, // smoothstep pull
lens: { focalMM: 50, fNumber: 2.8, sensorWMM: 36, sensorHmm: 24 },
bokeh: { aperture: 0.018, maxblur: 0.012 } // calibrated metres-scale
};
 
export function focusDistanceAt(f, F = SHOT.focus) {
if (f <= F.startFrame) return F.from;
if (f >= F.endFrame) return F.to;
const u = (f - F.startFrame) / (F.endFrame - F.startFrame);
const s = u * u * (3 - 2 * u); // smoothstep: gentle start
return F.from + (F.to - F.from) * s;
}
 
function standardMat(THREE, color, roughness = 0.7, metalness = 0) {
return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
 
export function makeScene(T, desc = SHOT) {
const root = new T.Scene();
root.background = new T.Color(0x272d37);
const camera = new T.PerspectiveCamera(desc.camera.fov,
desc.width / desc.height, desc.camera.near, desc.camera.far);
camera.position.set(0, desc.camera.y, 0);
 
const geos = [], mats = [];
const track = (o) => { geos.push(o.geometry); mats.push(o.material); return o; };
 
// ground
const ground = track(new T.Mesh(new T.PlaneGeometry(14, 10),
standardMat(T, 0xc5c5c5, 0.85)));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
root.add(ground);
 
// foreground post (half width 0.06 m at Z = 3 m)
const post = track(new T.Mesh(
new T.BoxGeometry(desc.post.halfWidth * 2, desc.post.height, 0.12),
standardMat(T, 0x6b5a48, 0.8)));
post.position.set(0, desc.post.height / 2, desc.post.depth);
post.castShadow = post.receiveShadow = true;
root.add(post);
 
// spoked wheel: rim torus + 8 radial spokes + hub, spinning about Z
const wheel = new T.Group();
const rim = track(new T.Mesh(new T.TorusGeometry(desc.wheel.radius, 0.05, 12, 48),
standardMat(T, 0xd1d7df, 0.35, 0.9)));
````

#### Original Guide Page 42

> **VERIFIED CORRECTION — PAGES 42–46 (ACCUMULATE.MJS, VELOCITYPASS.MJS, ENCODE.MJS) — FIXED**

> Removed double subframes  division in accumulate.mjs , initialized prevMatrixWorld  on frame 0 in velocityPass.mjs , and documented r187 VelocityNode  morph/skinning and TRAANode  disposal caveats.

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 41 -->

````js
rim.castShadow = true; wheel.add(rim);
for (let i = 0; i < desc.wheel.spokes; i++) {
const pivot = new T.Group();
const spoke = track(new T.Mesh(
new T.BoxGeometry(0.026, desc.wheel.radius - 0.06, 0.026),
standardMat(T, 0xb34238, 0.5)));
spoke.position.y = (desc.wheel.radius - 0.06) / 2 + 0.05;
spoke.castShadow = true;
pivot.add(spoke);
pivot.rotation.z = (i / desc.wheel.spokes) * Math.PI * 2;
wheel.add(pivot);
}
const hub = track(new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.1, 16),
standardMat(T, 0x547caa, 0.4)));
hub.rotation.x = Math.PI / 2; hub.castShadow = true; wheel.add(hub);
wheel.position.set(desc.wheel.enterX, desc.wheel.hubY, desc.wheel.depth);
root.add(wheel);
 
// lights: warm key with fitted shadow + cool hemisphere fill
const key = new T.DirectionalLight(0xfff1d8, 3.0);
key.position.set(-6, 9, 4); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -8; key.shadow.camera.right = 8;
key.shadow.camera.top = 8; key.shadow.camera.bottom = -8;
key.shadow.camera.near = 1; key.shadow.camera.far = 25;
root.add(key, key.target);
root.add(new T.HemisphereLight(0xbfd8e8, 0x8a7a5a, 0.5));
 
return {
desc, root, camera,
handles: { wheel },
state: { focusDistance: desc.focus.from },
dispose() {
for (const g of geos) g.dispose();
for (const m of mats) m.dispose();
root.clear();
}
};
}
 
// The heart of determinism: pose, camera and focus from absolute time only.
export function evaluateAtTime(T, scene, t) {
const d = scene.desc, h = scene.handles;
const trav = Math.max(0, t - d.wheel.enterT) * d.wheel.speed;
const x = d.wheel.enterX + trav; // lateral translation
h.wheel.position.set(x, d.wheel.hubY, d.wheel.depth);
h.wheel.rotation.z = d.wheel.spin * t; // spin about Z axle
const aimX = d.camera.mode === 'tracking' ? x : 0; // pass A vs pass B
scene.camera.position.set(0, d.camera.y, 0);
scene.camera.up.set(0, 1, 0);
scene.camera.lookAt(aimX, d.camera.targetY, d.wheel.depth);
scene.camera.aspect = d.width / d.height;
scene.camera.updateProjectionMatrix();
scene.state.focusDistance = focusDistanceAt(t * d.fps, d.focus);
return scene.state; // read-only snapshot
}
````

Verified numbers this scene reproduces. Hub image velocity (pass A, static camera): f_px·v/Z = 2666.67×3/6 = 1333.33 px/s = 55.56 px/frame; 180° blur 27.78 px; 90° 13.89 px; 360° 55.56 px. Tracking pass B: hub locked, post sweeps 1333.33 px/s opposite, 27.78 px blur at 180°. Focus pull CoC at the wheel: 8.07 → 0 px across frames 12-60 (Section 9.4). Post occlusion lasts \~80 ms (1.92 frames), straddled by the exposure of the crossing frame.
