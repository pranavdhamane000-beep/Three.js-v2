[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Corrections, technical audit and verification limits

**Guide 05** · Corrected PDF 44–49 · [Page map](../coverage.md)

The checks and outcomes below are reported by the source authors. The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term.

---

## Appendix A — Verified Corrections &amp; Technical Audit (Guide 05)

## Guide 05 Audit &amp; Technical Correction Report

Target Document: 05-material-realism-complete.pdf  (48 PDF pages, 45 content pages)

Target Three.js Version: three@0.187.0  ( r187 )

Prompt Baseline: 05-material-realism-prompt.txt

Prior Review: six-guide-review.md

Reconstructed Math Helper: work/src/hinge_calc.mjs  (tested with Node.js v18.20.4 )

## 1. Executive Summary &amp; Prompt Coverage Comparison

Guide 05 is structurally well-organized and covers almost all requirements of 05-material-realism-prompt.txt , including the shared contract ( G05-00.3 ), task index ( G05-00.1 ), minimum complete workflow ( G05-00.2 ), local surface-to-render foundations ( G05-01 ), optical classes ( G05-02 ), cause-driven wear masks ( G05-03 ), seven material recipes ( G05-04 ), subsystem attribution protocol ( G05-05 ), worked painted-steel hinge + contrasting fibrous rope ( G05-06 ), optional stylized techniques ( G05-07 ), troubleshooting table, coverage ledger, skill extraction index, and bibliography ( G05-08 ).

However, static inspection and independent mathematical verification uncovered 10 concrete technical defects across the missing hinge_calc.py  calculations, worked-example code ( Listing 6-1 , Listing 6-2 ), TSL skin shader ( Listing 4-3 ), texture blur helper ( Listing 1-4 ), and triplanar GLSL ( Listing 1-1 ).

## 2. Verification of hinge_calc.py  Calculations &amp; hinge_calc.mjs  Reconstruction

Because hinge_calc.py  is absent from the archive, every calculation attributed to it (PDF pp. 16, 19–20, 39, 41, 48) was independently derived and implemented in work/src/hinge_calc.mjs , then executed with Node.js v18.20.4 .

### 2.1 Photometry, Texel Budgets, and Fresnel (Verified Exact)

| Metric | Guide Value | hinge_calc.mjs Output | Status |
| --- | --- | --- | --- |
| 100 cd at 2 m perpendicular | 25 lx | 25.00 lx | Verified |
| 100 cd at 4 m perpendicular | 6.25 lx | 6.25 lx | Verified |
| 500 lm isotropic bulb | 39.79 cd | 39.79 cd (39.7887) | Verified |
| 18% linear gray -&gt; sRGB | 0.461 | 0.4614 (0.461356) | Verified |
| 12 m shadow width @ 2048 px | 5.86 mm/texel | 5.86 mm/texel (5.8594) | Verified |
| 1024 px across 88 mm leaf | 11.64 texels/mm | 11.64 texels/mm (11.6364) | Verified |

| Glass n = 1.5 normal F0 | 0.0400 | 0.0400 | Verified |
| --- | --- | --- | --- |
| Dielectric F0=0.04 Schlick (0°/30°/60°/80°) | 0.0400 / 0.0400 / 0.0700 / 0.4099 | 0.0400 / 0.0400 / 0.0700 / 0.4099 | Verified |
| Iron F0=\[0.77,0.78,0.78\] (18.4° / 80°) | (0.7700, 0.7800, 0.7800) / (0.8586, 0.8648, 0.8648) | Exact match | Verified |
| Paint #4a5a70 -&gt; linear | (0.0685, 0.1022, 0.1620), lum 0.0994 | Exact match | Verified |
| Oxide #8a5a34 -&gt; linear | (0.2542, 0.1022, 0.0343) | Exact match | Verified |
| Streak #3c4454 -&gt; linear | (0.0452, 0.0578, 0.0887) | Exact match | Verified |

### 2.2 Worked Sample Point ( G05-06.3 , PDF p. 39 / doc p. 36) — Discrepancies Found

Testing Listing 1-3  ( seamlessFbm ) + Listing 6-1  ( hingeField ) at p = (-0.0405, 0.0020, 0.0037) m , uv = (0.04167, 0.06250) , age = 1.0 , rf = { edgeN: 2.6/6, curv: 0.42, acc: 0.86, moist: 0.78, graze: 0.31, touch: 0.75, pivot: 0.5 } :

1. fBm Noise Mismatch: Listing 1-3 's seamlessFbm  produces fbmChip = 0.4660  (guide: 0.5096 ), fbmOx = 0.3650  (guide: 0.5928 ), fbmStreak = 0.5537  (guide: 0.7022 ). Because 0.4660 &lt; 0.48 ( chipGate\[0\] ) and 0.3650 &lt; 0.45  ( oxideGate\[0\] ), running Listing 1-3  + Listing 6-1  directly yields gateChip = 0 , oxide = 0 , streaks = 0.0003 .

2. Arithmetic Error in oxide : Even using the guide's stated fbmOx = 0.5928 , smoothstep(0.45, 0.75, 0.5928) \* 0.78 = 0.464028 \* 0.78 = 0.3619 , not 0.3258 .

3. Arithmetic Error in polish : smoothstep(0.6, 0.95, 0.75) = 0.3936 , but the formula is smoothstep(...) \* pivot  where pivot = 0.5 . The guide reports 0.3936  (forgetting \* 0.5 ), whereas the true value is 0.1968 . This cascades into rough = 0.4518  (or 0.4404  with oxide=0.3258 ) and ORM G = 115  instead of 0.3667  / G = 94 .

4. Light Direction vs. NdotL : DirectionalLight  at (-6, 9, 4)  has unit vector (-0.5203, 0.7804, 0.3468) . On a +X  side face ( V = (0.9487, 0.2942, 0.1155) , theta = 18.4° ), NdotL  would be negative ( -0.5203 ), not +0.5256 . Even for (+6, 9, 4) , 6 / sqrt(133) = 0.5203 , not 0.5256 .

## 3. Detailed Technical Audit &amp; Corrections

| # | Page / Section | Original Problem | Technical Explanation | Corrected Solution | Supporting References | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PDF p. 38 / G05-06.2, Listing 6-1 (bakeHingeMaps) | Math.sqrt(albedo\[...\]) \* 255 used for linear-to-sRGB encoding. | Math.sqrt is gamma 2.0 , not IEC 61966-2-1 sRGB. It encodes #4a5a70 ( \[74, 90, 112\] ) as \[67, 82, 103\] | Replace with exact IEC sRGB transfer function ( linearToSrgb in hinge_calc.mjs ): c &lt;= 0.0031308 ? c \* 12.92 : 1.055 \* c | IEC 61966-2-1; Three.js ColorManagement (SRGBColorSpace) | Verified (Node test) |

|  |  |  | ( #435267 ), a \~7–9 LSB darkening error. | \*\* (1/2.4) - 0.055 . |  |  |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | PDF p. 37 / G05-06.2, Listing 6-1 (hingeField) | doseTouch(age) is defined on p. 37 but never called; polish and streaks ignore age. | At age = 0 (new hinge), polish = 0.1968 and streaks = 0.2997 still apply, violating G05-03.6 ("Same seed at a = 0 gives the new-object material"). | Multiply both streaks and polish by doseTouch(age) (implemented via useDoseTouch: true in hinge_calc.mjs). | G05-03.6 acceptance check | Verified (Node test) |
| 3 | PDF p. 38 / G05-06.2, Listing 6-1 (sampleRegionFields) | sampleRegionFields(u, v) is a hardcoded constant stub returning { edgeN: 2.6/6.0, curv: 0.42, ... } for all (u, v). | Baking bakeHingeMaps produces spatially uniform edgeN, moist, touch, pivot across the entire atlas, contradicting G05-03.1 and G05-03.3. readMaskInputs is also unused. | Rasterize geometry attributes (edgeDist, curv, acc) and region IDs into a lookup buffer or evaluate planar/cylindrical UV coordinates directly per texel. | G05-03.3, G05-06.1 | Verified (static) |
| 4 | PDF p. 37 / G05-06.2, Listing 6-1 (fbmStreak) | seamlessFbm(u \* 3, v \* 24, STREAM.streak, 24, 4) uses u \* 3 with period = 24. | In u, \[0, 1\] maps to \[0, 3\], which does not wrap at period = 24 — breaking horizontal tileability at u = 0 / u = 1. | Use an integer divisor or matching period (u \* 24 or separate periodX = 3, periodY = 24 in periodicNoise2). | G05-01.4 (AT-T3 wrap test) | Verified (static) |
| 5 | PDF p. 39 / G05-06.3 | hinge_calc. py  missing; oxide ( 0.3258  vs 0.3619 ), polish ( 0.3936  vs | Missing \* pivot  ( 0.5 ) in polish , arithmetic mismatch in oxide , and unverified | Use work/ src/hinge_calc.mjs  as the deterministic source of truth and | work/src/hinge_calc.mjs | Verified (Node test) |

|  |  | 0.1968 ), NdotL ( 0.5256 ), and fBm values disagree with Listing 1-3 + 6-1 . | light/noise state. | update G05-06.3 numbers to match. |  |  |
| --- | --- | --- | --- | --- | --- | --- |
| 6 | PDF p. 33 / G05-04.7, Listing 4-3 (TSL Skin) | const ndl = normalView.dot(positionViewDirection).clamp(-1, 1); + specularIntensity = 0.4. | normalView. dot(positio nViewDirect ion)  is NdotV (view-dependent rim), not NdotL (light-dependent wrap diffuse). Also specularInt ensity = 0.4  yields F0 = 0.016 , whereas skin ior = 1.44 ( F0 ≈ 0.0325 ) corresponds to specularInt ensity ≈ 0.7  (or ior: 1.44 ). | Label NdotV rim-scatter honestly or use a custom LightingModel node for true NdotL wrap diffuse; set ior: 1.44 instead of specularIntensity: 0.4. | Three.js TSL docs (positionViewDirection), MeshPhysicalMaterial (ior) | Verified (search + math) |
| 7 | PDF p. 13 / G05-01.5, Listing 1-4 (boxBlur) | let a = src mutates the caller's Float32Array in-place during the vertical pass; fails if w &lt; 3 or h &lt; 3. | In-place mutation corrupts src if reused. | Initialize let a = new Float32Arra y(src)  and guard \`if (w &lt; 3 |  | h &lt; 3) return a;\`. |
| 8 | PDF p. 9 / G05-01.3, Listing 1-1 (triplanarMaterial) | vTriNrm = normalize(mat3(modelMatrix) \* objectNormal); and bw /= (bw.x + bw.y + bw.z);. | mat3(modelMatrix) is wrong under non-uniform scale (contradicting prose on p. 9). bw sum can be 0 if normal is degenerate. | Use transpose(i nverse(mat3 (modelMatri x))) (WebGL2) or normalMatri x  in view space; guard bw /= max(bw.x + bw.y + | GLSL ES 3.00 / Three.js WebGL2 | Verified (static) |

|  |  |  |  | bw.z, 1e-5); . |  |  |
| --- | --- | --- | --- | --- | --- | --- |
| 9 | PDF p. 40–41 / G05-06.4, Listing 6-2 (buildHingeScene) | Dead const ibl = { dispose() {} }; on p. 40; roughPaint = 0.42 vs prose 0.35 for new state; barrelGeo lacks mask attributes. | Dead code and parameter mismatch between prose and HINGE_PARAMS. | Remove dead ibl stub; set roughPaint: 0.35 for age === 0 if uniform satin 0.35 is intended; add mask attributes to barrelGeo. | G05-06.4 | Verified (static) |
| 10 | PDF p. 14 / G05-01.6, Table 1-2 | aoMap UV channel note (uv2 renamed uv1, texture.channel = 1). | In Three.js r151+–r187, aoMap defaults to texture.channel = 0 (uv), not uv1 — which is why Listing 6-1 works without uv1, even though legacy MeshStandardMaterial docs still mention a second UV set. | Clarify that aoMap reads channel = 0 (uv) by default in r187 and only uses uv1 when aoMap.channel = 1 is set. | Three.js Texture.channel &amp; MeshStandardMaterial docs | Verified (search) |

## 4. Three.js r187  ( three@0.187.0 ) API Verification Summary

- MeshPhysicalMaterial  &amp; MeshPhysicalNodeMaterial : Verified anisotropy , anisotropyRotation , anisotropyMap , clearcoat , clearcoatRoughness , clearcoatNormalMap , dispersion , ior  ( 1.0–2.333 , default 1.5 ), iridescence , sheen , sheenColor , sheenRoughness , specularIntensity , specularColor , transmission , thickness , attenuationColor , attenuationDistance , and diffuseRoughness  (EON model) are all present in r187 .

- Fresnel &amp; GGX: F0 = ((n - 1)/(n + 1))^2  ( 0.04  at ior = 1.5 ), Schlick approximation, and alpha = roughness^2  match Three.js PBR shaders and Filament.

- ColorManagement  &amp; DataTexture : ColorManagement.enabled  defaults to true , Color.setRGB(r, g, b) expects LinearSRGBColorSpace  by default, DataTexture  defaults to NearestFilter , ClampToEdgeWrapping , NoColorSpace , flipY = false , needsUpdate = false , and LuminanceFormat  is removed ( RedFormat  is used for toonGradient ).

- TSL ( three/tsl ): triplanarTexture(textureX, textureY = null, textureZ = null, scale = float(1), position = positionLocal, normal = normalLocal)  matches Listing 1-2  (note: it does not reorient tangent-space normals).

<!-- •  •  •  •  -->

## 5. LLM Skill Suitability Check

- Strengths: Stable section IDs ( G05-00  through G05-08 ), task index ( T1–T12 ), consistent A–F recipe structure, explicit renderer profile separation ( WebGLRenderer /GLSL vs. WebGPURenderer /TSL), and a strong symptom-to-subsystem troubleshooting table.

- Readiness Verdict: Suitable for LLM skill extraction after applying the 10 corrections above, specifically: (1) bundling hinge_calc.mjs , (2) fixing linearToSrgb  and doseTouch(age)  in Listing 6-1 , (3) replacing the stubbed sampleRegionFields  with real geometry-attribute sampling, and (4) fixing the NdotV  vs. NdotL  bug in Listing 4-3 .

<!-- •  •  -->
