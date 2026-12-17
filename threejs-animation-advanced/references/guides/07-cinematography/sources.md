[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Bibliography

**Guide 07** · Corrected PDF 44–46 · Original pages 53–55 · [Page map](../coverage.md)

> **Correction check.** Check sensor fit and shake decay against the audit. The workshop review identifies discrepancies between the shot sheets and the example scene. See [technical audit](audit.md).

---

## Bibliography

All URLs verified December 2026 unless marked. Numbered references are cited inline as \[n\]. Source-guide citations use the form (Gxx §yy | att. p.z) where G01 = Generalized Procedural 3D Framework (revised edition), G02 = Three.js Pure-Code Animation Skill: Supplementary Technical Implementation Guide, G03 = Visual Production Companion / Advanced Technical Expansion, and "att." is the page of the attached research-sources PDF.

\[01\] Guide 01 - Generalized Procedural 3D Modelling, Animation and Rendering Framework (revised edition). Research excerpt, attachment pp. 2-10 (original pp. 54-57, 61-62, 64, 85-86).

\[02\] Guide 02 - Three.js Pure-Code Animation Skill: Supplementary Technical Implementation Guide. Research excerpt, attachment pp. 11-16 (original pp. 13, 63-64, 74-76).

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 51 -->

#### Original Guide Page 54

\[03\] Guide 03 - Visual Production Companion and Advanced Technical Expansion. Research excerpt, attachment pp. 17-26 (original pp. 4-5, 16, 32-38).

\[04\] Source listings advanced-shot.mjs, advanced-fixture.mjs, advanced-gsap.mjs. Attachment pp. 27-30 (original pp. 228, 240).

\[05\] three.js release r187 (npm three@0.187.0, 2026-10-30) and release notes r180-r187.

https://github.com/mrdoob/three.js/releases/tag/r187

\[06\] three.js documentation: PerspectiveCamera (vertical fov, aspect, setViewOffset).

https://threejs.org/docs/pages/PerspectiveCamera.html

\[07\] three.js documentation: Curve (getPointAt arc-length, getLengths, computeFrenetFrames).

https://threejs.org/docs/pages/Curve.html

\[08\] three.js documentation: CatmullRomCurve3 (curveType, tension). https://threejs.org/docs/pages/CatmullRomCurve3.html

\[09\] three.js documentation: AnimationMixer (timeScale, setTime). https://threejs.org/docs/pages/AnimationMixer.html

\[10\] three.js documentation: KeyframeTrack (track names, interpolations) and PropertyBinding.

https://threejs.org/docs/pages/KeyframeTrack.html

\[11\] three.js Migration Guide (r151-r187: ColorManagement r152, OutputPass r153, AgX r160, Neutral r162, environmentIntensity r163, TransformControls.getHelper r169, BatchedMesh addInstance r166, PCFSoft deprecation r182, Object3D.dispose r186, SimplifyModifier async r186). https://github.com/mrdoob/three.js/wiki/Migration-Guide

\[12\] three.js documentation: BatchedMesh (core since r159; maxIndexCount default).

https://threejs.org/docs/pages/BatchedMesh.html

\[13\] three.js documentation: CameraUtils.frameCorners (off-axis framing).

https://threejs.org/docs/pages/module-CameraUtils.html

\[14\] three.js documentation: WebGLRenderer (toneMapping enum, shadowMap types).

https://threejs.org/docs/pages/WebGLRenderer.html

\[15\] three.js source: OutputPass (tone mapping + color space at end of pass chain; r153).

https://github.com/mrdoob/three.js/blob/dev/examples/jsm/postprocessing/OutputPass.js

\[16\] three.js source: BokehShader (focus = view-space distance; aperture, maxblur).

https://github.com/mrdoob/three.js/blob/dev/examples/jsm/shaders/BokehShader.js

\[17\] three.js example: webgl_postprocessing_dof (bokeh; focus 500, aperture 5e-5 scale, maxblur 0.01).

https://threejs.org/examples/webgl_postprocessing_dof.html

\[18\] three.js example: webgl_animation_keyframes (demo-plus-code pairing; AnimationMixer + OrbitControls pattern).

https://threejs.org/examples/webgl_animation_keyframes.html

\[19\] three.js manual: Color management (linear-sRGB working space, outputColorSpace).

https://threejs.org/manual/pages/color-management.html

\[20\] three.js documentation: WebGPURenderer (backends, forceWebGL) and TSL imports.

https://threejs.org/docs/pages/WebGPURenderer.html

\[21\] three.js documentation: Frustum (setFromProjectionMatrix, intersectsBox, containsPoint).

https://threejs.org/docs/pages/Frustum.html

\[22\] three.js documentation: Raycaster (setFromCamera, Intersection incl. instanceId/batchId).

https://threejs.org/docs/pages/Raycaster.html

\[23\] three.js documentation: RectAreaLight (no castShadow; LTC libs required).

https://threejs.org/docs/pages/RectAreaLight.html

\[24\] three.js documentation: LightShadow (bias, normalBias). https://threejs.org/docs/pages/LightShadow.html

\[25\] Wikipedia: Angle of view (formula 2\*atan(d/2f); full-frame table).

https://en.wikipedia.org/wiki/Angle_of_view_(photography)

\[26\] Wikipedia: Dolly zoom (Vertigo/Jaws; constant subject size, background stretch/compress).

https://en.wikipedia.org/wiki/Dolly_zoom

\[27\] Wikipedia: Depth of field (blur circle b = (f\*ms/N)\*xd/(s+-xd); DOF relations).

https://en.wikipedia.org/wiki/Depth_of_field

\[28\] Wikipedia: Hyperfocal distance (H = f^2/(N c) + f). https://en.wikipedia.org/wiki/Hyperfocal_distance

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 52 -->

#### Original Guide Page 55

\[29\] Wikipedia: 180-degree rule (axis of action, screen direction, crossing techniques; also cited: DINFOS Pavilion orientation article). https://en.wikipedia.org/wiki/180-degree_rule

\[30\] Wikipedia: Shot (filmmaking) - shot size taxonomy. https://en.wikipedia.org/wiki/Shot_(filmmaking)

\[31\] Wikipedia: Headroom (photographic framing) - eyes on upper third, headroom/lead room; also UNC Media &amp; Design Center video concepts guide. https://en.wikipedia.org/wiki/Headroom_(photographic_framing)

\[32\] Wikipedia: Rule of thirds (origin J.T. Smith 1797; 2014 empirical critique). https://en.wikipedia.org/wiki/Rule_of_thirds

\[33\] Wikipedia: Cutting on action. https://en.wikipedia.org/wiki/Cutting_on_action

\[34\] Wikipedia: Kuleshov effect. https://en.wikipedia.org/wiki/Kuleshov_effect

\[35\] Walter Murch, Rule of Six (In the Blink of an Eye) - Berkeley iSchool course note.

https://blogs.ischool.berkeley.edu/i290-viznarr-s12/the-rule-of-six-walter-murch

\[36\] Cinemetrics (Barry Salt): average shot length statistics. https://cinemetrics.uchicago.edu/

\[37\] Squirrel Eiserloh, "Math for Game Programmers: Juicing Your Cameras With Math", GDC 2016 (GDC Vault session 1023146; trauma model, noise-based shake). https://gdcvault.com/play/1023146

\[38\] GSAP documentation: Eases (power1-4 = quad..quint mapping), gsap.parseEase, and the 3.13 "now free" announcement (2025). https://gsap.com/docs/v3/Eases/ ; https://gsap.com/docs/v3/GSAP/gsap.parseEase() ; https://gsap.com/blog/3-13

\[39\] Robert Penner easing equations; easings.net formula reference. https://robertpenner.com/easing ; https://easings.net

\[40\] MDN: cubic-bezier() easing functions (control-point semantics, evaluation).

https://developer.mozilla.org/en-US/docs/Web/css/easing-function/cubic-bezier

\[41\] Robert Kooima, "Generalized Perspective Projection" (2008/2009) - off-axis frustum derivation.

https://kooima.net/site/pdfs/gen-perspective.pdf

\[42\] Wikipedia: Rotary disc shutter (shutter angle; 180-degree rule for motion blur).

https://en.wikipedia.org/wiki/Rotary_disc_shutter

\[43\] Pixar in a Box (Pixar / Khan Academy): color scripts exercise. https://www.khanacademy.org/computing/pixar

\[44\] StudioBinder: camera movements and shot composition guides (movement taxonomy, low-angle semantics, deep space, foreground framing). https://www.studiobinder.com/blog/different-types-of-camera-movements-in-film

\[45\] Hanson, A. and Ma, H., "Parallel transport approach to curve framing" (1995, Indiana University) - rotation-minimizing frames. https://scholarworks.iu.edu/dspace/bitstreams/23d6fd59-b151-4064-88a7-f7e058b2cc69/download

\[46\] three.js issue #5503 - Frenet-frame flips on certain spline data (documented failure mode).

https://github.com/mrdoob/three.js/issues/5503

\[47\] Meta Business Help: Reels/Stories safe zones (top 14%, bottom 35%, 6% sides).

https://www.facebook.com/business/help/980593475366490

\[48\] Codrops: "Building a Scroll-Driven 3D Gallery Using a Blender Camera Path with Three.js and GSAP" (2026) - demo

https://tympanus.net/Tutorials/CurveGallery/ and code https://github.com/gaspoorf/curve-gallery (CatmullRom + getPoint camera on scroll; Z-up to Y-up remap).

\[49\] three.js documentation: TransformControls (getHelper since r169). https://threejs.org/docs/pages/TransformControls.html

\[50\] Wikipedia: sRGB (piecewise transfer function; 18% gray encodes to \~0.461). https://en.wikipedia.org/wiki/SRGB

\[51\] three.js documentation: Vector3 (project to NDC). https://threejs.org/docs/pages/Vector3.html

\[52\] three.js documentation: Object3D.lookAt (world-space aim; parent scale caveat).

https://threejs.org/docs/pages/Object3D.html

\[53\] three.js example: webgl_postprocessing_bokeh / BokehPass source (params focus, aperture, maxblur).

https://github.com/mrdoob/three.js/blob/dev/examples/jsm/postprocessing/BokehPass.js

\[54\] Wikipedia: Sensor/film gate sizes (135 full frame 36x24; Super 35 24.89x18.66; 16 mm 10.26x7.49; IMAX 69.6x48.5).

https://en.wikipedia.org/wiki/Super_35 ; https://en.wikipedia.org/wiki/135_film ; https://en.wikipedia.org/wiki/16_mm_film ; https://en.wikipedia.org/wiki/IMAX

\[55\] Godot Engine docs: SpringArm node (third-person camera collision pattern; Unreal SpringArm is the equivalent concept).

https://docs.godotengine.org/en/4.x/tutorials/3d/spring_arm.html

\[56\] Frenet-Serret formulas (frame undefined where curvature vanishes) - basis for the flip caveat.

https://en.wikipedia.org/wiki/Frenet%E2%80%93Serret_formulas

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 53 -->
