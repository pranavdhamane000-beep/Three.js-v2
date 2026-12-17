[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Motion vectors, deformation, occlusion and velocity buffers

**Guide 09** · Corrected PDF 18–22 · Original pages 22–26 · [Page map](../coverage.md)

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Motion vectors and displacement](study-velocity.md)

**Related topics**  
[07 · movement](../07-cinematography/movement.md) · [07 · shake](../07-cinematography/shake.md) · [09 · shutter](shutter.md) · [09 · wheel](wheel.md) · [09 · wheel listing](wheel-listing.md) · [09 · TAA](taa.md)

---

## Chapter 5. Motion Vectors

A motion vector field stores, per pixel, where that surface point was on the previous frame. From it, two families of effects are built: directional motion blur at fixed cost, and temporal reprojection (Ch. 6). This chapter derives the vectors from previous and current transforms, documents the official Three.js velocity machinery verified in r187 source, and honestly compares temporal integration with screen-space blur.

A. When to choose a velocity route

Choose motion-vector blur when the brief needs motion blur at a fixed cost - one extra pass instead of K extra renders - or when it runs inside an interactive preview. Do not choose it when occlusion changes during the exposure are central to the shot (the wheel emerging from behind the post), when transparency animates, or when a hero deliverable will be inspected frame by frame: velocity blur is an approximation of the shutter integral, not an evaluation of it (Section 5.5 quantifies the failures).

### 5.1 B. The derivation

For a vertex, project its position with the previous frame’s full matrix chain and with the current one, and subtract in normalized device coordinates:

clip_curr = P_curr · V_curr · M_curr · p    clip_prev = P_prev · V_prev · M_prev · p

v = (clip_curr.xy / clip_curr.w) − (clip_prev.xy / clip_prev.w)

Three facts follow. First, camera motion enters through V_prev vs V_curr and P_prev vs P_curr, so pure pans produce uniform vectors. Second, object motion enters through M_prev vs M_curr. Third, deforming surfaces need the previous deformed vertex position, not the previous matrix alone. This exact formulation is the one Three.js implements; the r187 VelocityNode source documents it as “the difference between the current and previous position in NDC space (xy, Y up), not a uv offset”, and its class comment calls it the “foundation for advanced post processing effects like motion blur or TRAA” (src/nodes/accessors/VelocityNode.js, r187).

Pixel units: NDC x spans \[−1, 1\] across the full width, so a vector’s pixel length is |v| · width/2. The worked example’s wheel rim moves 0.05787 NDC per frame at 1920 width, i.e. 55.56 px/frame (Ch. 9.2).

### 5.2 D. The official node-family route (verified r187)

The node renderer family has first-party velocity support: an MRT slot that writes the VelocityNode result during the scene pass, a TSL motionBlur() display node, and a traa() node (Ch. 6). The official example

webgpu_postprocessing_motion_blur.html wires it in a few lines:

#### Original Guide Page 23

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 22 -->

````js
Official motion-blur route (three.js example, r187 - retained verbatim)
import * as THREE from 'three/webgpu';
import { pass, mrt, output, velocity, uniform, vec4 } from 'three/tsl';
import { motionBlur } from 'three/addons/tsl/display/MotionBlur.js';
 
const blurAmount = uniform(1);
const scenePass = pass(scene, camera);
scenePass.setMRT(mrt({ output, velocity }));
const beauty = scenePass.getTextureNode('output');
const vel = scenePass.getTextureNode('velocity').mul(blurAmount);
const mBlur = motionBlur(beauty, vel);
const renderPipeline = new THREE.RenderPipeline(renderer);
renderPipeline.outputNode = vec4(mBlur.rgb, mBlur.a);
renderPipeline.render();
````

The MotionBlur.js addon (r187 source) averages numSamples = 16 taps of the beauty texture along the velocity, spanning offsets from −0.5·v to +0.5·v with one tap at the center. Because the velocity texture holds the per-frame displacement, unscaled motionBlur(beauty, vel) corresponds to a 360° shutter (one full frame interval). To emulate a physical shutter angle θ, scale the velocity by θ/360° - the example’s blurAmount uniform exists for exactly this, and the same factor reappears in the legacy route below. Values above 1 overshoot the physical maximum and smear into neighboring frames.

### 5.3 C. Camera motion, deformation, instancing, skinning, topology

| Motion source | How the vector stays correct |
| --- | --- |
| Camera translation/rotation/zoom | P_prev and V_prev are per-camera uniforms updated once per frame; the r187 VelocityNode tracks them in a per-camera WeakMap. |
| Rigid object motion | M_prev is a per-object uniform (previous world matrix) updated per object per frame. |
| Skinned meshes | the previous bone matrices produce the previous deformed local position; r187’s Skinning.js assigns positionPrevious from skeleton.previousBoneMatrices, so skinned velocity is first-party (verified in source). |
| Morph targets | same pattern: the node system captures the previous morph result into positionPrevious; a custom legacy pipeline must store previous positions per vertex. |
| Instancing | previous instance matrices; BatchedMesh multi-draw requires per-instance history - verify per release before relying on it. |
| Changing topology (LOD swap, generated geometry) | no correspondence exists between vertices; velocity is undefined. Emit zero vectors and mark pixels as no-history (they appear unblurred); or forbid topology changes across an exposure. |

Jitter removal: when TAA (Ch. 6) jitters the projection per frame for antialiasing, the jitter must cancel out of the velocity or the blur/reprojection smears subpixel noise. The standard solution is to compute both clip positions from unjittered matrices (or subtract the jitter offsets from both); the r187 VelocityNode accepts an overriding projection matrix via setProjectionMatrix(), which is how a jittered pipeline feeds it clean matrices.

### 5.4 Occlusion, depth rejection, transparency, discontinuities

• Occlusion and disocclusion. The velocity says where the pixel’s surface was, not what was behind it. At a disocclusion (post edge revealing wheel), the newly visible surface has no meaningful previous position; blur and reprojection must clamp, reject or zero those pixels. Depth rejection - comparing the reprojected depth against the depth buffer - is the standard guard in TAA; velocity blur instead dilates vectors from nearby confident pixels.

#### Original Guide Page 24

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 23 -->

• Transparent surfaces. A velocity pass rendered with an opaque override material captures the frontmost surface; a glass pane over a moving background should not inherit the glass’s motion. Render transparent geometry with zero velocity and blur it by the background’s vectors, or accept the artifact consciously.

• Velocity discontinuities. Where two surfaces overlap in one pixel (spoke tip crossing the rim), the

interpolated velocity is a blend of both motions - visibly wrong at high speed. Mitigations: depth-weighted dilation, object-id masks, or the accumulation route, which resolves occlusion per subframe by construction.

• Backward vectors are fine. The sign of v is meaningful (motion direction), so a leftward pan produces

rightward vectors; a blur that only samples forward half-intervals biases the smear - sample symmetrically like the official 16-tap kernel.

### 5.5 Temporal integration versus screen-space blur

| Aspect | Subframe accumulation (Ch. 4) | Velocity blur (this chapter) |
| --- | --- | --- |
| Cost | K full renders per frame | one extra pass + 16-tap filter |
| Occlusion during exposure | correct (each subframe resolves it) | wrong: post edge does not reveal what was hidden |
| Transparency during exposure | correct | approximate at best |
| Shading changes (flicker, noise) | averaged correctly | not modeled (blur spreads current frame only) |
| Rotational blur (spinning wheel) | correct curved smear | linear smear per pixel; spokes get locally straight streaks |
| Extreme velocity | correct if K ≥ blur width / px spacing | handles any length; quality fixed by tap count |
| Seeking / reproducibility | perfect (frames independent) | history-free blur is seekable; TAA reuse is not (Ch. 6) |
| Interaction with DOF | compose naturally (Section 7.7) | both are blurs - order and masks matter |

### 5.6 D. A precise legacy velocity pass (author-written reference)

For the legacy-webgl profile, the following pass reproduces the official semantics with GLSL: per-object previous model-view-projection uniforms, NDC delta into an RG HalfFloat target, then a symmetric 16-tap blur scaled by the shutter fraction. It is deliberately the same math as Section 5.1 so the two implementations can be cross-checked.

````js
velocityPass.mjs - legacy WebGL velocity buffer + directional blur (reference)
import * as THREE from 'three';
 
const VEL_VS = /* glsl */`
uniform mat4 uPrevMVP;
varying vec2 vVel;
void main() {
vec4 clipCurr = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
vec4 clipPrev = uPrevMVP * vec4(position, 1.0);
vec2 ndcCurr = clipCurr.xy / clipCurr.w;
vec2 ndcPrev = clipPrev.xy / clipPrev.w;
vVel = (ndcCurr - ndcPrev) * 0.5; // UV-space offset per frame
gl_Position = clipCurr;
}`;
const VEL_FS = /* glsl */`
varying vec2 vVel;
````

#### Original Guide Page 25

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 24 -->

````js
void main() { gl_FragColor = vec4(vVel, 0.0, 1.0); }`;
 
export class VelocityPass {
constructor(renderer, scene, camera, { width, height } = {}) {
this.renderer = renderer; this.scene = scene; this.camera = camera;
this.prevView = new THREE.Matrix4(); // camera.matrixWorldInverse of prev frame
this.prevProj = camera.projectionMatrix.clone();
this.prevModel = new Map(); // object.uuid -> previous world matrix
this.material = new THREE.ShaderMaterial({
uniforms: { uPrevMVP: { value: new THREE.Matrix4() } },
vertexShader: VEL_VS, fragmentShader: VEL_FS });
this.target = new THREE.WebGLRenderTarget(width, height,
{ type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: true });
}
render() {
const r = this.renderer, cam = this.camera;
// 1. draw every opaque mesh once with the velocity material,
// feeding each mesh its previous model-view-projection
for (const obj of this.meshes()) {
const mvpPrev = new THREE.Matrix4()
.multiplyMatrices(this.prevProj,
new THREE.Matrix4().multiplyMatrices(this.prevView,
this.prevModel.get(obj.uuid) ?? obj.matrixWorld));
this.material.uniforms.uPrevMVP.value.copy(mvpPrev);
obj.userData.__velMVP = mvpPrev; // consumed by onBeforeRender below
}
const prevOverride = this.scene.overrideMaterial;
this.scene.overrideMaterial = this.material;
const prevRT = r.getRenderTarget();
r.setRenderTarget(this.target); r.clear();
r.render(this.scene, cam);
r.setRenderTarget(prevRT);
this.scene.overrideMaterial = prevOverride;
// 2. roll history AFTER drawing: prev <- current
this.prevView.copy(cam.matrixWorldInverse);
this.prevProj.copy(cam.projectionMatrix);
for (const obj of this.meshes())
this.prevModel.set(obj.uuid, obj.matrixWorld.clone());
}
*meshes() {
for (const o of this.scene.children)
if (o.isMesh && o.visible) yield o;
}
dispose() { this.material.dispose(); this.target.dispose(); }
}
````

Override-material limitation. The override material replaces per-mesh materials, so skinned and morph targets lose their deformation (the shader sees the bind pose). For deforming meshes on the legacy profile, maintain a previous-position buffer attribute and feed it through onBeforeCompile injection, or switch the shot to the node family, where skinned velocity is built in (Section 5.3). State the limitation in the manifest rather than shipping silent bind-pose velocities.

The blur filter mirrors the official node: 16 taps symmetric about the center, scaled by the shutter fraction θ/360°, sampling the beauty texture along v:

#### Original Guide Page 26

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 25 -->

````js
directional blur fragment (16 symmetric taps, shutter-scaled)
uniform sampler2D tBeauty; uniform sampler2D tVelocity;
uniform float uShutterFraction; // angle/360, e.g. 0.5 for 180 deg
varying vec2 vUv;
void main() {
vec2 v = texture2D(tVelocity, vUv).rg * uShutterFraction;
vec4 sum = texture2D(tBeauty, vUv);
const int N = 16;
for (int i = 1; i < N; i++) {
float o = (float(i) / float(N - 1)) - 0.5; // spans [-0.5, +0.5]
sum += texture2D(tBeauty, vUv + o * v);
}
gl_FragColor = sum / float(N);
}
````

E. How to recognize errors

• Background smears although the camera tracks the subject: that is correct parallax behavior under camera

rotation (static objects sweep f·ω px/s); if the subject itself smears too, the pan and subject velocities disagree - recheck the tracking rig.

• Objects leave hard unblurred silhouettes: velocity of occluded/new pixels is zero; add vector dilation or accept the artifact.

• Blur direction flips randomly per frame: previous matrices updated at the wrong time - roll history strictly after rendering, and never between subframes.

• Skinned characters render unblurred or wrong: override-material deformation loss (callout above).

• Blur looks like a double image: tap count too low for velocity length; raise N or reduce the shutter fraction.

F. What to extract

• v = NDC_curr − NDC_prev from full previous/current matrix chains; px = |v|·W/2.

• Node family: mrt({output, velocity}) + motionBlur(beauty, vel.mul(angle/360)).

• Velocity blur is an approximation: it cannot reveal occluded content or average shading over the exposure.

• Roll previous-matrix history after render; reset it on seek; zero velocity on topology change.
