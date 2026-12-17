[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Outdoor light, clouds, shadows and atmosphere

**Guide 08** · Corrected PDF 22–24 · Original pages 28–30 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Sun, sky, environment and shadows](study-sky.md)

**Related topics**  
[05 · stone wood](../05-materials/stone-wood.md) · [08 · water](water.md) · [08 · rain](rain.md)

---

### 7.5 Outdoor lighting rig

Guide 03’s numerical rig table (03, p. 34 / att. 33) gives the outdoor daytime starting point: a directional key from an elevated 35-60 degrees, a hemisphere light with cool sky and warm ground, and a procedural sky (gradient + PMREM) supplying ambient - "do not duplicate bright solar disk" in the environment and the key light at the same time. The rig is world-space, not camera-relative (the camera-relative helper in the same section is an authoring convenience; hold the rig world-space during a dolly). Sun position from elevation e and azimuth a: dir = (cos e \* sin a, sin e, cos e \* cos a), with the DirectionalLight placed at scene center - dir \* distance and target at center.

The procedural sky: three.js’s Sky addon is a Preetham analytic daylight model ("Based on A Practical Analytic Model for Daylight aka The Preetham Model" - three.js Sky docs; source examples/jsm/objects/Sky.js; the underlying paper is Preetham, Shirley, Smits 1999). Its turbidity, rayleigh, mieCoefficient and mieDirectionalG parameters plus sun position produce the dome; render it to a PMREM environment for IBL or use it as background. Preetham is the cheap default; precomputed atmospheric scattering (Bruneton &amp; Neyret 2008 - paper, with the author’s modern implementation at ebruneton.github.io) buys physically-based aerial perspective at the cost of an LUT pipeline - label it out of scope unless the brief is a horizon drama.

Fog is the atmosphere’s cheap half. Linear THREE.Fog(color, near, far) (constructor verified at r187: Fog.js) suits bounded shots; FogExp2(color, density) decays exponentially and reads better over open terrain. Guide 03’s continuity rule: match the fog color to the sky’s horizon and set near/far relative to scene scale (03, p. 10 / att. 29). Height fog is the next step: attenuate by path length through a density that decays with altitude - the Beer-Lambert form T(d) = exp(-σT d) from the diagnostics chapter (03, p. 37 / att. 36) with σT in inverse metres, implemented as a full-screen or fragment-level blend; a raymarched single-scatter version is the true volumetric option and costs by step count (fixed step count, depth clipping, stable sample pattern - the source’s sketch requirements).

### 7.6 Clouds: model choice

#### Original Guide Page 29

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 28 -->

| Option | Cost | Use when |
| --- | --- | --- |
| Layered noise plane (2-3 scrolling fBm layers, alpha-thresholded) | negligible | Overcast briefs, distant skies, any shot where camera never climbs through cloud |
| Billboard puff clusters | low | Stylized cumulus near camera |
| Volumetric raymarch (density from 3D-ish noise, light march to sun) | high | Hero sky drama; Schneider’s Horizon Zero Dawn method is the reference (Schneider &amp; Vos, SIGGRAPH 2015 - course PDF: noise-based density, ray-march, light attenuation by depth) |

Table 14. Cloud decision table. The raymarched path is labeled optional; overcast rain shots rarely need it.

The sources’ rule for choosing: raster fog is not shadowed volumetric scattering - if volumetrics are added, integrate along the view ray with a visibility query to the light, at a measured step budget, half resolution plus bilateral upsample being the documented economy (03, p. 37 / att. 36).

### 7.7 Shadows that hold up in motion

A single DirectionalLightShadow is an orthographic camera fitted to the shot: set shadow.camera left/right/top/bottom to the bounds the shot actually sees, mapSize to budget (2048 typical), and bias/normalBias to taste against acne. Tight fit beats resolution: Guide 03’s diagnostics instruct "reduce depth span, tune depth bias and normal bias separately" before spending texels (03, p. 36 / att. 35). When one map cannot cover a travelling camera, cascades split the frustum in depth; the source’s split formula: for cascade i of C, split = (1 - λ) \* uniform + λ \* logarithmic with uniform = n + (f - n) \* i / C and logarithmic = n \* (f/n)^(i/C), λ = 0.5 as the initial compromise (03, p. 35 / att. 35) - and its cost warning: three cascades at 2048² with depth32 alone cost 48 MiB. Three.js core has no built-in cascade manager; the CSM addon exists at r187 (three/addons/csm/CSM.js - constructor options verified: cascades = 3, maxFar, mode = ’practical’, lightDirection, lightIntensity, shadowMapSize, fade) and requires csm.setupMaterial(material) per affected material plus csm.update() before every render. For a bounded 100 m plot, prefer the single fitted map; add CSM only when the camera travels (Chapter 9 does, and shows the fit widening).

Filtering choices per the source table: PCF is the baseline (weighted depth comparisons, fixed kernel - not physical penumbra); VSM approximates visibility via blurred depth moments but can leak through thin blockers; PCSS-style growing filters need custom adapters; contact AO is a screen-space cavity term and never replaces cast shadows (03, p. 35 / att. 35).

### 7.8 Shadow and atmosphere diagnostics

#### Original Guide Page 30

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 29 -->

| Artifact | Diagnostic sequence | Correction |
| --- | --- | --- |
| Acne or stripes | single light, AO off; reduce depth span; tune depth bias and normal bias separately; check winding/normal interpolation | bias up until acne clears, then normalBias for angle cases; tighten fit |
| Floating contact | reduce normal/depth bias; verify floor receives shadow and caster bounds include the contact point; increase map density before excessive bias | tighter shadow camera; more mapSize |
| Shimmering edge | freeze frustum extents, snap center; inspect shadow transforms and moving camera bounds | texel snapping; stable light matrix per cut |
| Over-dark creases | compare direct shadow with AO off/on; scale AO radius to contact feature, not scene extent | disable temporal accumulation for arbitrary frame seeks |
| Specular clipping | inspect linear highlights and raw HDR; compare exposure and tone mapping before changing albedo | never fix texture color space with light strength (03, p. 36 / att. 36) |
| Fog banding | quantization in exp fog at far distance | FogExp2 or higher precision; keep fog color from the palette, not pure black/white |

Table 15. Diagnostics condensed from Guide 03 C.5 (03, pp. 36-37 / att. 35-36).

The source’s acceptance probe transfers directly: neutral geometry, a planar caster and small spheres at known offsets, checked at first/mid/last frame for light bleeding and shadow edge shape (03, p. 37 / att. 36). Motion-judged items for this chapter: rain readability at shutter speed, foam/gust breathing rate, fog transition while dollying, and shadow stability during travel.

### 7.9 Renderer requirements for this chapter

Everything above targets WebGLRenderer with GLSL (onBeforeCompile patches with versioned customProgramCacheKey). WebGPURenderer with TSL supports the same concepts in node form - Guide 03 marks its node CSM variant and node materials as the separate profile - but GPU compute stays non-deterministic-critical and is excluded from offline captures by the contract. Label any TSL-only recipe clearly if you adapt one; the reference implementation (Chapter 10) is strict-route throughout.
