[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Frame queue, capture and minimal blur example

**Guide 09** · Corrected PDF 36–40 · Original pages 43–45 · [Page map](../coverage.md)

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Stratified exposure and shutter timing](study-shutter.md)

---

#### Original Guide Page 43

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 42 -->

### 10.4 main.mjs - entry point

````js
wheel-shot/main.mjs - wiring, entry point and disposal (complete)
import * as THREE from 'three';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { SHOT, makeScene, evaluateAtTime, focusDistanceAt } from './shot.mjs';
import { shutterSampleTimes, normalizedWeights, makeShutterRng }
from './shutter.mjs';
import { TemporalAccumulator } from './accumulate.mjs';
import { captureCanvas } from './capture.mjs';
 
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1);
renderer.setSize(SHOT.width, SHOT.height);
renderer.toneMapping = THREE.NoToneMapping; // subframes stay scene-linear
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoft removed in r186
document.body.append(renderer.domElement);
 
const scene = makeScene(THREE, SHOT);
const bokeh = new BokehPass(scene.root, scene.camera, {
focus: SHOT.focus.from, // metres; calibrated for this pass (Ch. 7.4)
aperture: SHOT.bokeh.aperture,
maxblur: SHOT.bokeh.maxblur
});
const accumulator = new TemporalAccumulator(renderer, {
width: SHOT.width, height: SHOT.height,
type: THREE.HalfFloatType, effects: [bokeh]
});
 
// One output frame from K subframes. Deterministic for any request order.
export async function renderFrame(f) {
if (!Number.isInteger(f) || f < 0 || f >= SHOT.frameCount)
throw new Error('frame out of range');
const { K } = SHOT.shutter;
const rng = makeShutterRng(SHOT.seed, f, 0); // named stream 0
const times = shutterSampleTimes(f, { ...SHOT.shutter, fps: SHOT.fps, rng });
const weights = normalizedWeights(K);
accumulator.begin();
for (let k = 0; k < K; k++) {
evaluateAtTime(THREE, scene, times[k]); // pure pose at t_k
accumulator.addSample(t => {
renderer.setRenderTarget(t);
renderer.render(scene.root, scene.camera); // linear HDR, no tonemap
renderer.setRenderTarget(null);
}, weights[k]);
}
bokeh.uniforms.focus.value = focusDistanceAt(f, SHOT.focus);
accumulator.finishToCanvas({ toneMapping: THREE.ACESFilmicToneMapping,
exposure: 1.0 });
return captureCanvas(renderer.domElement, async () => {}); // PNG bytes
}
 
window.renderFrame = renderFrame; // the drawFrame contract of the skill
window.disposeFixture = () => {
accumulator.dispose(); bokeh.dispose(); scene.dispose(); renderer.dispose();
};
// Node driver (frame-queue.mjs) streams the returned bytes to FFmpeg:
// streamPNG({ count: SHOT.frameCount, fps: SHOT.fps,
// width: SHOT.width, height: SHOT.height,
// output: 'wheel.mp4', produce: i => page.renderFrame(i) });
````

#### Original Guide Page 44

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 43 -->

Reproducible parameter set: everything the job needs is SHOT plus the pinned package versions. The manifest records: profile legacy-webgl, three@0.187.0, 1920×1080, 24 fps, 60 frames, seed 20261209, 180° centered shutter, K = 8, ACES tone mapping at exposure 1, sRGB output, PCF shadows. Re-rendering any frame must return identical bytes on the same backend (L1); cross-check frames 0, 32 (occlusion), 33 (post crossing), 60.

### 10.5 Second transfer example: the minimal blur page

The smallest complete transfer of the technique: a single self-contained page that renders a moving sphere with a 4-subframe 180° shutter and returns PNG bytes. It exists to prove the idea survives extraction from the full example - replace the sphere with any object and the blur logic is unchanged.

````js
mini/blur-page.html - self-contained transfer example (complete)
<!doctype html><meta charset="utf-8"><body style="margin:0">
<script type="module">
import * as THREE from 'three';
const FPS = 24, K = 4, T = 0.5 / FPS; // 180-degree shutter
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(960, 540);
renderer.toneMapping = THREE.NoToneMapping;
document.body.append(renderer.domElement);
 
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x202830);
const camera = new THREE.PerspectiveCamera(45, 960 / 540, 0.1, 50);
camera.position.set(0, 0.4, 3);
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 32, 16),
new THREE.MeshStandardMaterial({ color: 0xe07040, roughness: 0.4 }));
scene.add(ball, new THREE.HemisphereLight(0xbfd8e8, 0x403830, 0.8));
const key = new THREE.DirectionalLight(0xfff1d8, 2.5);
key.position.set(-2, 3, 2); scene.add(key);
 
const type = THREE.HalfFloatType;
const sceneRT = new THREE.WebGLRenderTarget(960, 540, { type });
const accumRT = new THREE.WebGLRenderTarget(960, 540, { type });
const fsCam = new THREE.Camera(), fsScene = new THREE.Scene();
const mat = new THREE.ShaderMaterial({
uniforms: { tDiffuse: { value: null }, weight: { value: 1 } },
vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,
0., 1.); }',
fragmentShader: `uniform sampler2D tDiffuse; uniform float weight;
varying vec2 vUv;
void main(){ gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb * weight, 1.); }`,
transparent: true, blending: THREE.AdditiveBlending,
depthTest: false, depthWrite: false });
fsScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
 
window.renderFrame = async f => { // f integer in [0, frameCount)
const tf = f / FPS;
renderer.setRenderTarget(accumRT);
renderer.setClearColor(0x000000, 0); renderer.clear(); // start the sum at 0
for (let k = 0; k < K; k++) {
const t = tf - T / 2 + (k + 0.5) / K * T; // stratified midpoint subframe
ball.position.x = Math.sin(t * Math.PI * 0.8) * 1.6; // pure function of t
renderer.setRenderTarget(sceneRT);
renderer.render(scene, camera); // linear HDR, no tone map
mat.uniforms.tDiffuse.value = sceneRT.texture;
mat.uniforms.weight.value = 1 / K;
renderer.setRenderTarget(accumRT);
renderer.autoClear = false;
renderer.render(fsScene, fsCam); // accum += color / K
}
````

#### Original Guide Page 45

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 44 -->

````js
renderer.autoClear = true;
renderer.setRenderTarget(null); // canvas now holds the average
renderer.toneMapping = THREE.ACESFilmicToneMapping; // ONE display transform
mat.uniforms.tDiffuse.value = accumRT.texture;
mat.uniforms.weight.value = 1.0;
renderer.render(fsScene, fsCam);
renderer.toneMapping = THREE.NoToneMapping;
return new Promise(res => renderer.domElement.toBlob(
b => res(new Uint8Array(b.arrayBuffer ? b.arrayBuffer() : 0)) ||
res(b.arrayBuffer().then(ab => new Uint8Array(ab))), 'image/png'));
};
window.renderFrame(0);
</script>
````

What the simplified version achieves. The mini page reproduces the full pipeline’s essential behavior - stratified subframe times, linear accumulation with normalized weights, exactly one tone-mapped presentation - in one screen of code with no scheduler, no effects slots and no queue. It deliberately does NOT implement: seeded jitter, cut clipping, DOF, shadow maps or ordered encoding. Use it to sanity-check a renderer environment in seconds; use the full example for delivery.

### 10.6 Integration points

• The page exposes window.renderFrame(f) returning PNG bytes - the same drawFrame contract as the

existing skill’s scene.js (Guide 01 §4.2a), so the Node driver, bounded queue and FFmpeg path plug in unchanged.

• The path-webgpu variant replaces accumulator.addSample with the finite-SPP job of Chapter 8 and the PhysicalCamera for true DOF; everything else (scheduler, focus lane, capture, queue) is shared.

• TAA preview is a separate pipeline on the node family (Chapter 6); the delivered frames never depend on it.
