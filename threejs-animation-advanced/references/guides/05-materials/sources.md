[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Bibliography and source notes

**Guide 05** · Corrected PDF 42–43 · Original pages 47–48 · [Page map](../coverage.md)

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

---

### G05-08.4 Bibliography

Sources actually consulted while writing this guide, with the claims they support. Attachment citations follow the (guide §, orig. pp / att. pp) convention throughout the text.

\[1\] three.js release r187, mrdoob/three.js, npm package three@0.187.0 (published Oct 30, 2026). Verified: MeshPhysicalMaterial extended channels, Scene.environmentIntensity/background controls, tone-mapping constants, shader chunk channel reads, TSL exports, addon presence. github.com/mrdoob/three.js/releases - npmjs.com/package/three

\[2\] three.js documentation, MeshStandardMaterial (channel wording for aoMap/roughnessMap/metalnessMap/displacementMap) and MeshPhysicalMaterial (anisotropy, clearcoat, transmission, thickness, attenuation, ior, dispersion, sheen, iridescence, specularIntensity). threejs.org/docs/pages/MeshStandardMaterial.html - threejs.org/docs/pages/MeshPhysicalMaterial.html

#### Original Guide Page 48

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 45 -->

\[3\] Acheson, H. and contributors, Physically Based Rendering in Filament, Google, 2021+ (metal F0 table, perceptual roughness remap, Frostbite roughness clamp note, layering references). google.github.io/filament/Filament.md.html

\[4\] Mikkelsen, M., MikkTSpace - standard tangent-space convention for normal maps. mikktspace.com -

github.com/mmikk/MikkTSpace

\[5\] Jensen, H. W., Legakis, J., Dorsey, J., Rendering of Wet Materials, Eurographics Workshop on Rendering 1999 (wet porous surfaces: darkening, roughness drop, film layer). graphics.ucsd.edu (PDF)

\[6\] Lagarde, S., Water Drop 3b - Physically based wet surfaces, 2013 (engine-channel reduction used by G05-04.3).

seblagarde.wordpress.com

\[7\] Irawan, P., Marschner, S., Specular Reflection from Woven Cloth, ACM TOG 31(1), 2012 (yarn-level cloth model behind G05-02.9/G05-04.5). cs.cornell.edu/\~srm

\[8\] d'Eon, E., Luebke, D., Advanced Techniques for Realistic Real-Time Skin Rendering, GPU Gems 3, ch. 14, NVIDIA 2007 (preintegrated diffusion profile idea behind G05-04.7). developer.nvidia.com/gpugems3

\[9\] Dorsey, J., Rushmeier, H., Digital Modeling of Material Appearance, Morgan Kaufmann 2007 (appearance modeling frame; measured vs artistic parameter discipline). graphics.cs.yale.edu

\[10\] Physically Based - community PBR values database (dielectric F0 and measured material values). physicallybased.info

\[11\] Adobe Substance 3D, The PBR Guide, parts 1-2 (channel conventions and practical ranges). adobe.com/learn (PBR Guide)

\[12\] three.js official examples used as demo-plus-code pairings for the extended physical channels: transmission (webgl_materials_physical_transmission), clearcoat (webgl_materials_physical_clearcoat), toon (webgl_materials_toon) - all verified reachable (HTTP 200) at threejs.org/examples during research; each example page links its source. transmission demo - clearcoat demo

\[13\] three.js migration guidance (color management reform r152; scene.environmentIntensity r163).

github.com/mrdoob/three.js/wiki/Migration-Guide

\[14\] Research sources attachment: 05-material-realism-sources.pdf (70 pages) containing Guide 01 (Framework) orig. pp. 41-53, 68-70, 82-84; Guide 02 (Implementation) orig. pp. 27-34, 70-73; Guide 03 (Visual and GPU) orig. pp. 3-9, 18-23, 32-41; and listings 01/core.mjs, 02/advanced-math.mjs, 02/advanced-lighting.mjs, 02/advanced-fixture.mjs, 03/visual-recipes.mjs, 03/smoke.html. Page map: 01: 41-53 -&gt; att. 2-14, 68-70 -&gt; 15-17, 82-84 -&gt; 18-20; 02: 27-34 -&gt; 21-28, 70-73 -&gt; 29-32; 03: 3-9 -&gt; 33-39, 18-23 -&gt; 40-45, 32-41 -&gt; 46-55; listings -&gt; att. 56-70.

Verification statement No runtime execution was performed for this volume (research-and-writing phase). Version-specific claims were verified against the three@0.187.0 npm source and the official documentation pages cited above; computed values (Fresnel curves, photometry, texel budgets, quantization errors) come from the deterministic calculation sheet shipped with the guide's workspace (hinge_calc.py). All code listings are author-written reference code following verified API contracts and are to be exercised by the implementation phase's acceptance tests (G05-01.6, Table 8-1).
