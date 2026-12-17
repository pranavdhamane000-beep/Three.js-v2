[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Corrections, technical audit and verification limits

**Guide 09** · Corrected PDF 50–53 · [Page map](../coverage.md)

The checks and outcomes below are reported by the source authors. For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m.

---

## Appendix A — Verified Corrections &amp; Technical Audit (Guide 09)

## Guide 09 — Temporal Rendering, Cinematic Optics &amp; Integration: Technical Audit &amp; Corrections

Scope. Static and mathematical audit of 09-temporal-rendering-complete.pdf  ( 09-temporal-rendering-complete.txt , 56 pages) against 09-temporal-rendering-prompt.txt , six-guide-review.md , Three.js r187  ( three@0.187.0 ) APIs, three-gpu-pathtracer  ( 0.0.31  / WebGPU), and WebCodecs / mediabunny .

Verified Helper Module. /working_dir/c_1610498360c32997/work/src/guide_09_temporal_rendering.mjs (validated with node --check  and unit tests).

## 1. Prompt Compliance &amp; Coverage Assessment

Guide 09 satisfies the structural and pedagogical requirements of 09-temporal-rendering-prompt.txt :

- LLM Skill Format: Includes the upfront task index (Ch. 1.1), minimum workflow (Ch. 1.2), shared contract (Ch. 1.3), A–F technique blocks, worked example (Ch. 9), complete reference implementation (Ch. 10), second transfer example ( mini/blur-page.html , Ch. 10.5), troubleshooting table &amp; TQ1–TQ6 gates (Ch. 11), coverage ledger (Ch. 12), skill extraction index (Ch. 13), and verified bibliography (Ch. 14).

- Required Topics: Covers shutter math/phase/stratification/boundaries, linear HDR accumulation, motion vectors ( VelocityNode  + legacy VelocityPass ), TAA/TRAA ( TRAANode  + TAARenderPass  static-only distinction), thin-lens DoF &amp; focus pulls, optional path tracing ( WebGPUPathTracer  + PhysicalCamera ), WebCodecs/ mediabunny  + FFmpeg frame-queue.mjs , and memory/disposal contracts.

- Defects Identified: One primary mathematical inconsistency (Camera FOV vs sensor/focal-length/ blur numbers), one off-by-one frame-range bug ( frame 60 ), one tracking-rig target-height drift ( 0.9 m  vs 0.55 m ), four concrete implementation bugs in the printed code listings ( accumulate.mjs , velocityPass.mjs , encode.mjs , mini/blur-page.html ), and several Three.js r187  API caveats ( VelocityNode  morph/skinning bugs, TRAANode  alpha/disposal).

## 2. Primary Issue: Camera FOV, Sensor Fit, Blur &amp; Tracking Rig (pp. 30, 36, 41–42, 54)

### 2.1 The Contradiction

Pages 30 (§7.1), 36 (§9.1), 41 ( shot.mjs ), and 54 ( verify.py ) simultaneously specify:

- Output resolution: $W \times H = 1920 \times 1080$ ($\text{aspect} = 16/9$)

- Lens focal length: $f = 50\text{ mm}$

- Sensor size: $36 \times 24\text{ mm}$ (3:2 full-frame photo sensor)

- Pixel pitch: $18.75\text{ }\mu\text{m}$, $f_{\text{px}} = 2666.67\text{ px}$

- Vertical FOV: $26.99^\circ$, Horizontal FOV: $39.60^\circ$

These numbers mix two incompatible sensor-fit conventions:

<!-- •  •  •  •  •  •  •  •  -->

1. $36\text{ mm} / 1920\text{ px} = 18.75\text{ }\mu\text{m}$, $f_{\text{px}} = 50 / 0.01875 = 2666.67\text{ px}$, and $\text{hFOV} = 2\arctan(18/50) = 39.5978^\circ$ all assume Horizontal Fit (a 16:9 crop of the 36 mm sensor width, giving an active sensor height of $36 / (16/9) = 20.25\text{ mm}$).

2. $\text{vFOV} = 26.9915^\circ = 2\arctan(12/50)$ assumes the uncropped 24 mm height (Vertical Fit), which implies an active sensor width of $24 \times 16/9 = 42.67\text{ mm}$ and $f_{\text{px}} = 2250.00\text{ px}$.

Because shot.mjs  passes fov: 26.99  to new THREE.PerspectiveCamera(26.99, 1920/1080, 0.1, 100) , Three.js actually renders with $f_{\text{px}} = 540 / \tan(26.99^\circ / 2) = 2250.13\text{ px}$, invalidating every screen-space pixel number in Ch. 5, 7, 9, 10, and Appendix A.

### 2.2 Side-by-Side Comparison (1920×1080, 50 mm, f/2.8, 24 fps, 180° shutter)

| Quantity | Guide (Mixed / Broken) | Case A: Horizontal Fit (Canonical) | Case B: Vertical Fit |
| --- | --- | --- | --- |
| Active sensor ($W \times H$) | $36 \times 24\text{ mm}$ (mismatched) | $36.00 \times 20.25\text{ mm}$ | $42.67 \times 24.00\text{ mm}$ |
| Pixel pitch ($\mu\text{m}$) | $18.75$ | $18.7500$ | $22.2222$ |
| Focal length $f_{\text{px}}$ (px) | $2666.67$ (text) / $2250.13$ (code) | $2666.67$ | $2250.00$ |
| Vertical FOV ($^\circ$) | $26.99$ | $22.8952$ | $26.9915$ |
| Horizontal FOV ($^\circ$) | $39.60$ | $39.5978$ | $46.2127$ |
| Projection $P_{00}, P_{11}$ | $2.3439, 4.1669$ (code) | $2.7778, 4.9383$ | $2.3438, 4.1667$ |
| Three.js setFocalLength(50) | N/A | filmGauge = 36  (exact match) | N/A (filmGauge is width for aspect &gt;= 1) |
| Hub $v_{\text{img}}$ ($3\text{ m/s}$ at $Z=6\text{ m}$) | $1333.33\text{ px/s}$ ($55.56\text{ px/f}$) | $1333.33\text{ px/s}$ ($55.56\text{ px/f}$) | $1125.00\text{ px/s}$ ($46.88\text{ px/f}$) |
| Motion blur ($90^\circ / 180^\circ / 360^\circ$) | $13.89 / 27.78 / 55.56\text{ px}$ | $13.89 / 27.78 / 55.56\text{ px}$ | $11.72 / 23.44 / 46.88\text{ px}$ |
| Post width ($0.12\text{ m}$ at $Z=3\text{ m}$) | $106.7\text{ px}$ | $106.67\text{ px}$ | $90.00\text{ px}$ |
| Wheel CoC at $s=3\text{ m}, Z=6\text{ m}$ | $0.1513\text{ mm} = 8.07\text{ px}$ | $0.1513\text{ mm} = 8.07\text{ px}$ | $0.1513\text{ mm} = 6.81\text{ px}$ |
| DoF at $3\text{ m}$ / $6\text{ m}$ ($c_{\max}=0.03\text{ mm}$) | $2.729\text{–}3.330\text{ m}$ / $5.000\text{–}7.499\text{ m}$ | $2.729\text{–}3.330\text{ m}$ / $5.000\text{–}7.499\text{ m}$ | $2.729\text{–}3.330\text{ m}$ / $5.000\text{–}7.499\text{ m}$ |

Canonical Resolution: Use Case A (Horizontal Fit) by setting camera.fov = 22.895193  (or camera.filmGauge = 36; camera.setFocalLength(50); ) in shot.mjs . This preserves all worked pixel numbers ( 2666.67 px , 27.78 px  blur, 106.67 px  post, 8.07 px  CoC) and aligns with Three.js's PerspectiveCamera  horizontal-fit filmGauge  convention.

### 2.3 Tilted Camera Depth &amp; Tracking targetY  (pp. 37, 41–42)

- Tilted camera depth: The camera sits at (0, 1.4, 0)  while the wheel hub is at (x, 0.55, 6.0) . Under targetY = 0.9 , the hub's view-space depth at $x=0$ is $6.0499\text{ m}$ (exact 180° displacement $27.55\text{ px}$ vs $27.78\text{ px}$ constant-$Z=6$ small-angle approximation). Under targetY = 0.55 , view-space depth at $x=0$ is $\sqrt{0.85^2 + 6^2} = 6.0599\text{ m}$ ($27.50\text{ px}$).

- Tracking targetY  drift: shot.mjs  sets camera.targetY = 0.9  while wheel.hubY = 0.55 . In tracking mode ( lookAt(x(t), 0.9, 6.0) ), the hub is projected off-center ($y = 693.74\text{ px}$ at $x=0$) and drifts vertically by $4.49\text{ px}$ between $x=0$ and $x=1.5\text{ m}$ as slant range increases. Setting targetY = 0.55  ( wheel.hubY ) locks the hub at exact screen center (960.00, 540.00)  with $0.00\text{ px}$ drift.

- Variable pan rate: lookAt(x(t), targetY, 6.0)  has instantaneous yaw rate $\omega(t) = (v/Z) / (1 + (x/Z)^2)$, which equals $0.5\text{ rad/s}$ only at $x = 0$ (and $0.421\text{ rad/s}$ at $x = \pm 2.6\text{ m}$).

## 3. Code &amp; Logic Bugs in Guide 09 Listings

| Location | Bug | Impact | Correction |
| --- | --- | --- | --- |
| shot.mjs (p. 41), main.mjs (p. 44), §9.4 (p. 37) | SHOT.frameCount = 60 (valid \[0, 59\]), but focus.endFrame = 60 and cross-check lists frame 60. | renderFrame(60) throws 'frame out of range'. | Set focus.endFrame: 59 (or frameCount: 61) and cross-check frame 59. |
| accumulate.mjs (p. 18–19) | addSample() sets r.autoClear = false, but finishToCanvas() never restores r.autoClear = this._previous.autoClear. Also this.present material is unused. | Leaves renderer.autoClear = false for subsequent passes/frames. | Restore r.autoClear = this._previous.autoClear in finishToCanvas(); remove unused this.present. |
| main.mjs (p. 43) + BokehPass | BokehPass.render() re-renders scene with materialDepth internally. renderFrame() leaves scene at times\[K-1\] (shutter close) before calling finishToCanvas(). | BokehPass evaluates depth at t_{K-1} instead of t_f and applies single-pose depth to a motion-blurred buffer. | Call evaluateAtTime(THREE, scene, f / SHOT.fps) before finishToCanvas(), and document that screen-space DoF cannot integrate moving occluders. |
| velocityPass.mjs (p. 24–25) | Loop sets this.material.uniforms.uPrevMVP.value.copy(mvpPrev) for every mesh before a single r.render() call, with no onBeforeRender hook. Also meshes() only iterates scene.children (shallow). | All meshes receive the last mesh's uPrevMVP , and nested meshes inside THREE.Group  (the wheel!) are skipped. | Attach this.material.onBeforeRender to copy object.userData.__velMVP, and use this.scene.traverse(...). |
| encode.mjs (p. 10) |  |  |  |

<!-- •  •  •  -->

|  | Calls source.add(frame / fps, (frame + 1) / fps) without await and without await output.start(). | (frame + 1) / fps passes an ever-growing duration instead of 1 / fps ; missing output.start()  and backpressure await . | Call await output.start() before the loop and await source.add(frame / fps, 1 / fps) per frame. |
| --- | --- | --- | --- |
| mini/blur-page.html (p. 44–45) | \`b =&gt; res(new Uint8Array(b.arrayBuffer ? b.arrayBuffer() : 0)) |  | ...  calls new Uint8Array(Promise) . Also reuses AdditiveBlending\` material on final canvas draw. |

## 4. Three.js r187, three-gpu-pathtracer , and WebCodecs Verification

- Renderer &amp; Post-Processing ( r187 ): PostProcessing  was deprecated in r183  in favor of RenderPipeline ; Guide 09 ( §2.1 , §5.2 , §6.2 ) correctly uses THREE.RenderPipeline . PCFSoftShadowMap  deprecation ( r186 ) and TAARenderPass  static-only behavior (no reprojection) are accurate.

- VelocityNode  Caveats ( r187 ):

- Guide §5.3 states that morph targets capture previous positions into positionPrevious automatically. In r187  ( mrdoob/three.js#35815 ), morphReference()  in Morph.js  does not update positionPrevious  when builder.needsPreviousData()  is true, causing static morphed meshes to emit non-zero motion vectors.

- In r187  ( mrdoob/three.js#35880 ), moving SkinnedMesh  instances in default AttachedBindMode  report 2× velocity in VelocityNode .

- TRAANode  Caveats ( r187 ):

- TRAANode  turns transparent canvas backgrounds ( alpha: true , clear alpha 0 ) opaque black ( mrdoob/three.js#35894 ).

- Effect nodes using convertToTexture()  ( traa , smaa , transition ) may not auto-dispose internal RTTNode s ( mrdoob/three.js#35599 ).

- WebCodecs ( VideoEncoder  / VideoFrame ): Native VideoEncoder  requires frame.close() immediately after encoder.encode(frame)  to release GPU memory, backpressure via encodeQueueSize  / dequeue , and await encoder.flush()  + encoder.close() .

- three-gpu-pathtracer : WebGPUPathTracer  ( three-gpu-pathtracer/webgpu ) targets r187 , setScene() returns a Promise (async BVH build), and OIDNDenoiser  uses oidn-webgpu  when enabled.

<!-- •  •  •  •  •  •  •  •  •  -->
