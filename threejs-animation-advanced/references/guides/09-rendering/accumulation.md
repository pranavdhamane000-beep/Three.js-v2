[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Linear HDR accumulation, transparency and subframe evaluation

**Guide 09** · Corrected PDF 13–18 · Original pages 16–22 · [Page map](../coverage.md)

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Stratified exposure and shutter timing](study-shutter.md)

**Original diagrams**  
[Figure 4-1 on p. 20](../../corrected-research-guides/.working/09-temporal-rendering-complete.pdf#page=20)

**Related topics**  
[05 · dielectrics](../05-materials/dielectrics.md) · [05 · fabric glass skin](../05-materials/fabric-glass-skin.md) · [07 · lighting](../07-cinematography/lighting.md) · [09 · optics](optics.md) · [09 · path tracing](path-tracing.md) · [09 · capture](capture.md)

---

## Chapter 4. The Native Accumulation Route

This chapter is the offline reference path: deterministic subframe evaluation, a linear high-dynamic-range accumulation target, normalized weights, and a single final display transform. It is the route the worked example implements end to end in Chapter 10, and it is independent of any temporal library: everything is built from Three.js core and one official addon (EffectComposer’s OutputPass).

A. When to choose it

Choose accumulation when the shot is worth K× the render time and correctness matters more than speed: hero shots, fast motion with occlusion, thin moving geometry, or any brief that will be judged frame by frame. Prefer the velocity route (Ch. 5) for speed; prefer TAA (Ch. 6) when the artifact you are fixing is spatial aliasing in a strictly sequential interactive view. Accumulation is the only route whose pixels are correct at any seek position, because each output frame is computed independently from absolute subframe times.

#### Original Guide Page 17

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 16 -->

### 4.1 B. What it needs and returns

| Interface | Contract |
| --- | --- |
| evaluateAtTime(t) | Pure function of absolute seconds. Resets authored state, samples clips, drivers, constraints, emitters, then updates camera and world matrices. No state survives between calls (Guide 01 §16.1a). |
| renderSubframe(t) | Renders scene-linear HDR into a HalfFloat target with renderer tone mapping disabled. Returns nothing; ownership of the target stays with the accumulator. |
| TemporalAccumulator | Constructs scene and accumulation targets. begin() clears; addSample(weight) renders one subframe and adds it; finishToCanvas({exposure}) applies the single display transform. Returns the averaged linear color through the composer. |
| Units | times in seconds; weights normalized (sum = 1); colors scene-linear sRGB. |
| Ownership | the accumulator owns its targets, blend material, quad and composer; the caller owns the renderer, scene and camera and disposes the accumulator last before the renderer. |

### 4.2 C. Why it works: the mathematics of averaging

The rendered frame approximates the shutter integral of Chapter 3 with a K-point quadrature: frame ≈ Σ_k w_k · L(t_k). Doing this average in a floating-point target, before tone mapping, is what makes it physically meaningful. Tone mapping is a non-linear curve (ACES, AgX, Neutral); averaging tone-mapped images is not the average of the scene and produces dimmed highlights and desaturated motion trails. The order is therefore fixed: integrate first in linear light, transform once at the end. This is the same exactly-once rule as Guide 01 §15.2, applied to the time axis.

Precision: HalfFloatType (10-bit mantissa) holds scene HDR up to 65504 and is the default; a K-sample sum of near-identical values in half precision loses at most K² times the relative rounding, which stays below visibility for K ≤ 32, but accumulate in FloatType when summing thousands of samples (progressive path tracing) or when the scene contains radiance far above 10⁴. Guide 03 C.10’s memory table gives the costs: at 1920×1080 one RGBA16F target is 15.82 MiB, RGBA32F 31.64 MiB.

### 4.3 D. Building it

1. Disable renderer tone mapping; keep outputColorSpace at its default sRGB (render targets receive linear

values by definition).

2. Allocate sceneTarget and accumTarget (both HalfFloat, sized to the output). Create a fullscreen additive

blend quad with uniform weight.

3. begin(): clear accumTarget to zero once per output frame.

4. For each k in 0..K-1: compute t_k from the shutter scheduler; call evaluateAtTime(t_k); render into

sceneTarget; set weight w_k; additively render sceneTarget×w_k into accumTarget.

5. finishToCanvas(): set the renderer’s tone mapping and exposure; run the composer: ShaderPass with accumTarget.texture (copy) followed by OutputPass, which applies exposure, tone curve and sRGB exactly once.

6. Capture the canvas in the same task (Ch. 2.4).

````js
accumulate.mjs - the TemporalAccumulator (author-written reference, not executed)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
````

#### Original Guide Page 18

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 17 -->

````js
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
 
const QUAD_VS = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BLEND_FS = /* glsl */`
uniform sampler2D tDiffuse; uniform float weight; varying vec2 vUv;
void main() {
gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb * weight, 1.0);
}`;
const COPY_FS = /* glsl */`
uniform sampler2D tDiffuse; varying vec2 vUv;
void main() { gl_FragColor = texture2D(tDiffuse, vUv); }`;
 
export class TemporalAccumulator {
constructor(renderer, { width, height, type = THREE.HalfFloatType, effects = [] } = {}) {
if (width < 2 || height < 2) throw new Error('accumulator dimensions');
this.renderer = renderer;
this.width = width; this.height = height;
const mk = () => new THREE.WebGLRenderTarget(width, height,
{ type, format: THREE.RGBAFormat, depthBuffer: true });
this.sceneTarget = mk();
this.accumTarget = mk(); this.accumTarget.depthBuffer = false;
this.blend = new THREE.ShaderMaterial({
uniforms: { tDiffuse: { value: null }, weight: { value: 1 } },
vertexShader: QUAD_VS, fragmentShader: BLEND_FS,
transparent: true, blending: THREE.AdditiveBlending,
depthTest: false, depthWrite: false });
this.present = new THREE.ShaderMaterial({
uniforms: { tDiffuse: { value: null } },
vertexShader: QUAD_VS, fragmentShader: COPY_FS, depthTest: false });
this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blend);
this.quad.frustumCulled = false;
this.fsScene = new THREE.Scene(); this.fsScene.add(this.quad);
this.fsCamera = new THREE.Camera();
this.copyPass = new ShaderPass({ uniforms: { tDiffuse: { value: null } },
vertexShader: QUAD_VS, fragmentShader: COPY_FS });
this.composer = new EffectComposer(renderer);
this.composer.addPass(this.copyPass);
for (const p of effects) this.composer.addPass(p); // e.g. BokehPass (Ch. 7.4)
this.composer.addPass(new OutputPass());
this._previous = { toneMapping: renderer.toneMapping,
toneMappingExposure: renderer.toneMappingExposure, autoClear: renderer.autoClear };
}
begin() {
const r = this.renderer;
r.setRenderTarget(this.accumTarget);
r.setClearColor(0x000000, 0); r.clear();
r.setRenderTarget(null);
}
addSample(renderSubframe, weight = 1) {
const r = this.renderer;
renderSubframe(this.sceneTarget); // linear HDR, tone mapping OFF
this.blend.uniforms.tDiffuse.value = this.sceneTarget.texture;
this.blend.uniforms.weight.value = weight;
r.setRenderTarget(this.accumTarget);
r.autoClear = false;
this.quad.material = this.blend;
r.render(this.fsScene, this.fsCamera);
r.setRenderTarget(null);
}
finishToCanvas({ toneMapping = THREE.NeutralToneMapping, exposure = 1 } = {}) {
const r = this.renderer;
r.toneMapping = toneMapping; // OutputPass applies it exactly once
````

#### Original Guide Page 19

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 18 -->

````text
r.toneMappingExposure = exposure;
this.copyPass.uniforms.tDiffuse.value = this.accumTarget.texture;
this.composer.render();
r.toneMapping = this._previous.toneMapping;
r.toneMappingExposure = this._previous.toneMappingExposure;
}
dispose() {
this.sceneTarget.dispose(); this.accumTarget.dispose();
this.blend.dispose(); this.present.dispose();
this.quad.geometry.dispose(); this.composer.dispose();
}
}
````

The integration loop that drives it - one the worked example uses verbatim:

````js
renderFrame(f) - one output frame from K subframes
export async function renderFrame(f) {
const { K } = SHOT;
const times = shutterSampleTimes(f, SHOT); // Ch. 3 strata, seeded jitter
const weights = normalizedWeights(K); // box shutter
accumulator.begin();
for (let k = 0; k < K; k++) {
evaluateAtTime(THREE, scene, times[k]); // pure evaluation
accumulator.addSample(t => { // render subframe closure
renderer.setRenderTarget(t);
renderer.render(scene.root, scene.camera);
renderer.setRenderTarget(null);
}, weights[k]);
}
accumulator.finishToCanvas({ toneMapping: THREE.ACESFilmicToneMapping,
exposure: 1.0 });
return captureCanvas(renderer.domElement, async () => {}); // same-task PNG bytes
}
````

#### Original Guide Page 20

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 19 -->

Figure 4-1. The complete offline pipeline: brief, shutter scheduler, subframe evaluation loop, linear accumulation, single display

transform, ordered readback and encoding. The velocity and TAA branches are the alternatives of Chapters 5-6.

### 4.4 Transparency, premultiplied alpha and exposure

• Transparent surfaces inside the exposure are handled automatically by subframe rendering: each subframe resolves its own transparency ordering, and the average is the time-integrated result. This is strictly more correct than any velocity-based blur, which cannot represent transparency changes during the exposure.

• Keep the accumulation target’s alpha unused (opaque, alpha = 1); compositing transparent video is a separate

deliverable with unpremultiplied alpha, flattened before any YUV encode (Ch. 2.4).

• Exposure belongs to the single display transform (multiplier 2^ΔEV per stop), never to light intensities: Guide 03 C.1 keeps illumination, exposure and display transfer independent, and the same rule protects temporal work - a per-subframe exposure would multiply the shutter weight by a time-varying factor and bias the integral.

• Bloom and other HDR effects that read the accumulated buffer must run before OutputPass; display-space

effects (FXAA) run after (Ch. 2.3).

#### Original Guide Page 21

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 20 -->

### 4.5 Fractional evaluation without corrupting state

Subframe times are fractional, so every animated subsystem must accept fractional time. The contract per subsystem, consolidating Guide 01 §16.1a and A.4:

| Subsystem | Fractional-time policy |
| --- | --- |
| Keyframe clips | AnimationMixer with timeScale = 1 and mixer.setTime(t) on a reset/rest pose with explicit loop/clamp policy; recreate state and replay scheduled events for complex transitions, or restore a snapshot and replay in integer ticks. |
| Fixed-step physics | step to the exact fractional tick count: n = ceil(t/dt) steps from a checkpoint, or a final partial step clamped to the requested t; never step ‘about’ the target and never let wall-clock deltas leak in. Snapshot/replay on backward seek. |
| Particles | closed-form functions of (spawn time, seed, parameters) where forces are analytically integrable; fixed-step CPU replay otherwise. Deterministic particles never consume an RNG stream that depends on evaluation order. |
| Skinning | pose the skeleton from the clip at t; the node family additionally tracks previous-frame bone matrices for velocity (Ch. 5.3). |
| Procedural shaders | uniform uTime = t; the material must be a pure function of uTime. Never advance a shader stateful phase variable per render - that breaks re-rendering one frame and seeking. |
| Camera | recompute position, aim and projection at each t_k; store nothing between subframes. |

Statelessness is testable. The acceptance test is A1-A4 of Guide 01 §16.1a: request frames forward, backward, repeated and shuffled; compare transforms and pixels. The accumulator makes the pixel half of this test automatic - because frames are independent, re-rendering frame 60 twice must produce identical PNG bytes on the same backend (L1).

### 4.6 Resource lifetime and frame delivery

Keep one accumulator alive across the whole job (target allocation is the expensive part); resize means re-creation. The delivered artifacts per frame are PNG bytes in strict order through the bounded queue of Chapter 2.5. Delivery of a partially failed job never happens: the queue propagates the first failure, removes the partial MP4, and a retry restarts from a checkpoint or frame 0 - deterministic evaluation makes any frame a valid restart point.

E. How to recognize errors (full table in Ch. 11)

• Blur looks like K discrete ghosts: raise K or add jitter inside strata (banding = undersampled box integral).

• Moving highlights dim during fast motion: tone mapping ran before or during accumulation - check that

subframe renders use NoToneMapping.

• Frame re-render differs: a subsystem kept state (physics stepped twice, RNG advanced, shader phase variable)

- audit the ownership table of Section 4.5.

• Bright pixels saturate to white blocks: HalfFloat range exceeded in the accumulation sum; use FloatType.

F. What to extract

• Signature: new TemporalAccumulator(renderer, {width,height,type}); begin();

addSample(renderSubframe, w); finishToCanvas({toneMapping,exposure}).

#### Original Guide Page 22

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 21 -->

• K = 8 stratified subframes is the default; K = 4 drafts, K = 16 hero.

• Linear in, one display transform out; alpha opaque; exposure only at the end.
