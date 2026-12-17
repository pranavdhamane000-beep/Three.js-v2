[All guides](../index.md)  /  [Temporal rendering and optics](index.md)

# Thin lenses, depth of field, focus pulls and composition order

**Guide 09** · Corrected PDF 25–27 · Original pages 29–33 · [Page map](../coverage.md)

> **Correction check.** For the 1920 × 1080 example with a 50 mm lens and 36 mm horizontal fit, the correction uses a vertical field of view of 22.8952° and a tracking height of 0.55 m. Earlier listings retain 26.99° and 0.9 m. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Camera optics, projection and tracking](study-lens.md) · [Thin lens, focus pulls, budgets and history](study-focus.md)

**Original diagrams**  
[Figure 7-1 on p. 31](../../corrected-research-guides/.working/09-temporal-rendering-complete.pdf#page=31)

**Related topics**  
[07 · lens](../07-cinematography/lens.md) · [07 · framing](../07-cinematography/framing.md) · [09 · wheel](wheel.md) · [09 · accumulation](accumulation.md) · [09 · path tracing](path-tracing.md) · [09 · capture](capture.md)

---

## Chapter 7. Cinematic Optics: Thin-Lens Depth of Field

Depth of field is the second camera phenomenon that pure raster pipelines do not compute natively. This chapter derives focus distance, aperture diameter, the circle of confusion and the depth-of-field interval from the thin-lens model; defines sensor and scene units; compares true lens sampling with screen-space approximations; and handles foreground leakage, focus pulls, temporal stability and composition order. The optics follow the standard thin-lens treatment of PBRT §6.2 (Projective Camera Models) and the sampling approach of Cook et al.’s Distributed Ray Tracing (SIGGRAPH 1984), which introduced exactly the lens and time sampling this guide integrates.

A. When to choose lens simulation

Choose physical lens behavior when the brief names f-numbers or focus distances (a rack focus between story elements), when bokeh shape matters (highlight discs), or when matching live action. Choose screen-space DOF when the renderer profile cannot ray-trace or when a cheap preview is wanted; it approximates defocus well for backgrounds but fails on foreground leakage and partial occlusion. For flat, instructional, toon or data-visualization work, skip DOF: it hides detail (Guide 03 p. 5 recommends DOF mainly on close-ups).

#### Original Guide Page 30

> **VERIFIED CORRECTION — PAGES 30, 36, 41–42, 54 (PRIMARY ISSUE: HORIZONTAL-FIT FOV &amp; TRACKING TARGETY) — FIXED IN SRC/GUIDE_09_TEMPORAL_RENDERING.MJS**

> At 1920x1080 , 50 mm  lens, 36 mm  sensor width, f_px = 2666.67 px : active sensor height is 20.25 mm  and canonical vertical FOV is 22.8952°  (not 26.99° , which belongs to a 24 mm  vertical gate / 2250 px  focal length). Setting camera.filmGauge = 36; camera.setFocalLength(50);  preserves all worked blur numbers ( 27.78 px  at 180° shutter, 106.67 px  post, 8.07 px  CoC). Also set tracking targetY = wheel.hubY (0.55 m)  to eliminate 4.49 px  vertical drift, and fixed 0-based frame range 0..59 .

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 29 -->

### 7.1 B. Units and parameters

| Symbol | Meaning | Unit | Where it lives |
| --- | --- | --- | --- |
| f | focal length | mm (sensor) or pixels | lens descriptor; pixels tie it to output resolution |
| N | f-number (aperture ratio) | dimensionless (f/2.8) | lens descriptor |
| A = f/N | aperture diameter | mm | derived |
| s | focus distance (lens to subject) | metres (scene) | animated lane, per frame |
| Z | distance of a rendered point | metres (scene) | depth buffer, view-space -Z |
| c | circle of confusion on the sensor | mm or pixels | derived per point |
| c_max | acceptance CoC | mm (0.03 mm full-frame convention) or px | shot config |
| W×H, sensor | sensor size mapped to output pixels | mm / pixels | virtual sensor descriptor |

This guide’s virtual camera maps a 36×24 mm sensor to 1920×1080 output: pixel pitch 18.75 µm, a 50 mm lens is 2666.67 px focal length, vertical FOV 26.99°, horizontal 39.60°. Declaring the sensor makes f-numbers meaningful; without it, an aperture slider is an arbitrary blur amount. Guide 03 C.9’s thin-lens rule is quoted verbatim because it is the contract all three routes obey: aperture diameter = focal length / f-number, focus plane at authored distance.

### 7.2 C. The thin-lens derivation

A thin lens focuses a subject at distance s onto the sensor at v_s, where the Gaussian lens equation holds: 1/f = 1/s + 1/v_s. A point at another distance Z focuses at v_Z = fZ/(Z−f). If the sensor sits at v_s, the cone from the aperture (diameter A) converging toward v_Z is cut at the sensor in a circle whose diameter follows by similar triangles:

c = A · f · |Z − s| / (Z · (s − f))    ≈ f² |Z − s| / (N · Z · s)  (Z, s ≫ f)

Solving c = c_max for Z yields the depth-of-field interval. In the far-field form with the hyperfocal H = f²/(N·c_max):

Z_near = H·s/(H + s)    Z_far = H·s/(H − s)    (accurate when s ≪ H; otherwise use the exact form)

#### Original Guide Page 31

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 30 -->

Figure 7-1. Circle of confusion versus subject distance for the worked example’s virtual camera (50 mm, f/2.8, focus 3 m and 6 m). The

wheel at 6 m sits at 8.07 px CoC when focus is 3 m; acceptance (0.03 mm) puts the focus-3 m depth of field at 2.729-3.330 m.

Worked numbers (all from the computation script, Appendix A). At focus s = 3 m: wheel at Z = 6 m has c = 0.1513 mm = 8.07 px; a point at 50 m has c = 15.17 px; DoF 2.729-3.330 m (depth 0.601 m). At focus 6 m: DoF 5.000-7.499 m (2.499 m). Hyperfocal H = 29.76 m. Maximum blur disc on the sensor: A = 952 px at infinity focus - the bokeh budget of this lens.

### 7.3 D. Thin-lens sampling (true DOF)

True depth of field is an integral over the lens aperture, exactly as motion blur is an integral over time. Cook et al. (1984) sample both jointly: each ray picks a time and a point on the lens. In a path tracer this is direct: jitter the ray origin on the aperture disc and aim through the focal plane (PBRT §6.2; Ray Tracing in One Weekend calls this defocus blur). Three.js’s path-webgpu profile exposes this through PhysicalCamera - a camera class that supplies its own ray generation (verified in the three-gpu-pathtracer 0.0.31 WebGPU API: “cameras with a getCameraRayFn, such as PhysicalCamera, provide their own ray generation”). A raster approximation of the same integral exists: render K′ pinhole subframes with the eye jittered on the aperture disc and the frustum shifted so the focal plane stays fixed; accumulate them exactly like Chapter 4. Cost multiplies: K time samples × K′ lens samples.

### 7.4 D. Screen-space DOF (the practical raster default)

The legacy addon BokehPass blurs the beauty pass with a kernel grown by the CoC read from the depth buffer (constructor params focus, aperture, maxblur; verified in the r187 addons). Its units are those of the shader, not millimetres - always calibrate: render the Figure 7-1 situation, measure which distance reads sharp, and fit the pass’s focus parameter to it. Guide 03’s post-processing advice (p. 5) applies: DOF mainly on close-ups, restrained settings.

• Foreground leakage is the signature screen-space failure: a sharp foreground edge blurs against the distant

background because the filter samples in-focus background colors into the blurred foreground. Mitigations:

#### Original Guide Page 32

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 31 -->

depth-aware weights that reject taps crossing the depth discontinuity, or composite blurred foreground over sharp background manually.

• Partial occlusion (the post in front of the wheel) needs the blurred foreground to cover more pixels than its sharp silhouette - screen-space kernels shrink it instead. A separate downsampled-and-dilated foreground layer is the standard fix.

• Highlight clipping: bokeh is judged by out-of-focus highlights; verify them in motion because their shape animates with aperture and sensor position.

### 7.5 Focus pulls

A focus pull animates s(f). The only safe authority model is a numeric lane like Guide 01 A.3’s GSAP adapter: explicit frame keys with named easing, evaluated at the frame’s time, applied once per frame (or per subframe, which is correct for accumulation since each subframe re-evaluates s(t_k)). Temporal stability is the judgment call: a linear pull moves s by a constant amount per frame, which makes the CoC jump by its largest step on the first frame (0.332 px/frame at pull start in the worked numbers); a smoothstep pull starts with a 0.021 px/frame change and eases in - visually the difference between a machine racking focus and a human operator. Both are shown numerically in Chapter 9.4.

### 7.6 Temporal stability

• Sample the aperture per subframe with the seeded stream, not once per frame; otherwise a static defocused shot shows a frozen noise pattern that reads as a dirty lens.

• TAA and DOF interact badly (history blurred by old CoC); either disable TAA on defocused regions via a reactive mask or accept the swim.

• Never animate exposure and focus simultaneously to “compensate” - they are independent owners (Guide 03 C.1); calibrate each separately.

### 7.7 Composition order

1. Render beauty with NO DOF; keep linear HDR.

2. Apply temporal motion treatment (subframe accumulation already happened per subframe; velocity blur

would apply now, before DOF, using pre-DOF depth).

3. Apply DOF in linear space (screen-space route) or let the path tracer have produced it natively (lens route) -

never both: “do not add raster DOF to ray-traced DOF” (Guide 03 C.9).

4. Bloom and other HDR effects, still linear.

5. The single display transform (exposure, tone curve, sRGB) - last.

6. Display-space effects only after this point.

E. How to recognize errors

• Everything softly out of focus: focus parameter in the wrong unit (metres vs shader units); calibrate against a

measured distance.

• Foreground bleeds / halo around sharp objects: screen-space leakage (Section 7.4 fixes).

• Bokeh is square: aperture shape not set (physical route) or kernel shape (screen-space).

#### Original Guide Page 33

<!-- Guide 09 - Temporal Rendering, Cinematic Optics and Framework Integration Three.js production skill - research and implementation 32 -->

• Focus pull jumps on frame 1: linear easing; use smoothstep lanes.

• Noise crawls in defocused areas on a static shot: aperture sampled once instead of per subframe.

F. What to extract

• A = f/N; c = A f |Z−s|/(Z(s−f)); DoF from H = f²/(N c_max).

• Thin-lens route: path-webgpu PhysicalCamera, or K′ eye-jittered subframes through the accumulator; screen-space route: BokehPass with calibrated units.

• Focus is an animated lane with easing; aperture sampled per subframe; DOF before the single display transform, after motion treatment; never double DOF.
