[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Woven fabric, thick glass and translucent skin

**Guide 05** · Corrected PDF 26–28 · Original pages 31–33 · [Page map](../coverage.md)

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Color, luminance, photometry, Fresnel and noise](study-optics.md)

**Related topics**  
[05 · dielectrics](dielectrics.md) · [07 · lighting](../07-cinematography/lighting.md) · [09 · accumulation](../09-rendering/accumulation.md)

---

### G05-04.5 Woven fabric

A - When to choose. Intent: cloth with visible weave - upholstery, bags, costumes at 0.3-3 m. Alternatives: smooth satin (anisotropy-only), knit (loop normal pattern), leather (pore field + clearcoat). Underspecified: medium linen weave, daylight interior.

B - Needs and returns. Inputs: thread pitch (threads per mm, 2-8 for visible weave), warp/weft directions, dye albedo, fuzz amount for sheen, soil mask (touch). Returns: albedo, thread-scale normal map, ORM with sheen-driven specular, sheen parameters. Coordinates: weave in rest space (UV), never world space, or the weave will crawl during deformation.

C - Why it works. Fiber fuzz retro-reflects at grazing angles: the sheen channel adds a bright rim that does not darken - the single strongest cloth tell. Weave periodicity gives specular sparkle that moves across threads as the view changes (Irawan-Marschner model this at yarn level; the normal-map approximation keeps the spatial rhythm and sacrifices the double-lobe physics). Thread pitch and texel budget: 50 mm across 1024 px is 20.5 texels/mm; a 4 threads/mm weave is 5.1 texels per thread - readable; at 8 threads/mm it is 2.6 texels - borderline, reduce to dot-patterns or accept softness.

D - How to build. Weave height: sum of two orthogonal periodic bumps (warp and weft) with period = thread pitch; normal from height, strength 0.6; albedo slightly modulated by height (fiber crowns lighter). Material: MeshPhysicalMaterial({ roughness 0.75, sheen 1.0, sheenRoughness 0.55, sheenColor = lightened albedo, anisotropy 0.15 }). Frays at silhouette: alphaTest with a fringe mask on edge vertices. Soil per touch masks (G05-03.3): albedo darker, roughness up at grasp zones.

E - Errors. Looks like rubber: sheen missing or sheenRoughness 0 (hard rim) - fuzz needs a soft wide rim. Moire at distance: thread pitch under 2 texels - fade the normal map with mip distance (reduce normalScale by distance or bake a second low-frequency weave). Weave crawls in animation: weave evaluated in world space - rebind to rest UVs. Wet cloth: darken + roughness drop only on outer fibers (sheen down), per wet-surface rules.

F - Extract. Rule: cloth = rest-space weave normal + sheen 0.8-1.0 soft rim + touch-soil masks; respect the 2-texels-per-thread

minimum. Signature: weaveField(pitchMm, warpDir, weftDir, fuzz). Sources:

Irawan-Marschner TOG 2012 (model), r187 sheen docs (route).

#### Original Guide Page 32

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 29 -->

### G05-04.6 Glass with thickness

A - When to choose. Intent: transparent solids with refraction - lenses, bottles, windows closer than 3 m, display cases. Alternatives: alpha-blended plane (thin panes far away), transmission-less opacity (fake, no refraction). Underspecified: 8 mm window pane vs 30 mm glass block - thickness parameter differs by an order of magnitude and so does the refraction offset.

B - Needs and returns. Inputs: closed manifold geometry with outward normals, ior (1.5 soda-lime), roughness 0.02-0.1, thickness in metres (geometry scale), attenuationColor + attenuationDistance for tinted glass, dispersion 0-0.5 for prismatic edges. Returns: one MeshPhysicalMaterial; no ORM (metalness 0). Ownership: geometry must be watertight; render order handled by the transmission pass.

C - Why it works. Fresnel gives F0 = ((1.5 - 1) / (1.5 + 1))2 = 0.0400 at normal incidence, rising by Schlick to

0.4099 at 80° - windows are mirrors at grazing angles and almost invisible face-on, which the renderer reproduces from ior alone. transmission routes the refracted view of the opaque pass; thickness offsets the refracted sample (thicker = more displacement and more parallax); attenuation absorbs along the volume path (Beer-Lambert flavor) so tint deepens with thickness; dispersion splits the refraction per channel at edges. The r187 docs describe transmission as the more realistic option for thin transparent surfaces and dispersion as angular color separation through a relatively clear volume (docs/pages/MeshPhysicalMaterial.html). Limit: the transmission sample is screen-space - glass-on-glass recursion and self-refraction are approximations; no caustics in raster.

D - How to build. Closed manifold (no open shells, no coplanar doubles - the source fixture's warning); material: MeshPhysicalMaterial({ transmission 1, ior 1.5, roughness 0.05, thickness 0.008-0.03, attenuationColor, attenuationDistance, dispersion 0.1 }); render with the standard pipeline - the transmission pass runs automatically. For tinted bottles: attenuationColor = bottle color, attenuationDistance 0.05-0.3. Edge chips and smudges: roughness map only where hands touch (fingerprints raise roughness locally - the same touch masks).

E - Errors. Glass invisible: ior 1.0 or transmission 0 (check both). Double images / z-fighting: duplicate coplanar shells - rebuild manifold. Milkiness: roughness too high or transmission pass resolution low (render scale). Tint disappears: attenuationDistance too large (multiply-reduces to no absorption). Motion: refraction parallax must respond to camera orbit - verify with the pan test before delivery; judged-in-motion by definition.

F - Extract. Rule: real glass = closed manifold + transmission 1 + ior from material + thickness = geometry thickness + attenuation for tint; never fake reflection with albedo. Signature: glassMaterial(ior, thicknessM, tint). Sources: r187 docs; Guide 03 C.8 fixture (glass sphere, thickness 1.1, closed manifold).

### G05-04.7 Translucent skin (approximation)

A - When to choose. Intent: organic skin at 0.5-3 m in normal lighting. State plainly: the strict route approximates; multi-pole SSS profiles are out of scope. Alternatives: opaque diffuse skin (fast, rubbery at close range), full custom shader (implementation phase). Underspecified: neutral adult skin, indoor studio.

B - Needs and returns. Inputs: diffuse albedo (hemoglobin/melanin tint, sRGB), pore/wrinkle normal map (0.1-0.5 mm band), oil maps (forehead, nose - touch-derived), thin-part transmission mask (ears, nostrils). Returns: MeshPhysicalMaterial with sheen + custom colorNode wrap-diffuse on the node profile, or a GLSL onBeforeCompile variant on the legacy profile. Coordinates: masks in rest space.

#### Original Guide Page 33

> **VERIFIED CORRECTION — PAGE 33, LISTING 4-3 (TSL SKIN WRAP DIFFUSE) — NDOTL VS NDOTV**

> normalView.dot(positionViewDirection)  computes NdotV  (view-dependent rim), not NdotL  (light-dependent wrap diffuse). Use light direction for wrap diffuse, and set ior = 1.44  ( F0 ≈ 0.0325 ) instead of specularIntensity = 0.4  ( F0 = 0.016 ).

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 30 -->

C - Why it works. The measured specular constant is small: F0 about 0.028 (ior about 1.44); everything else is subsurface - light enters, scatters red-forward, exits offset from the entry point. The preintegrated idea (d'Eon-Luebke, GPU Gems 3 ch. 14) is to precompute the diffuse falloff per curvature and sample it at NdotL; the one-channel approximation used here warps the NdotL falloff and tints the residual red: diffuse = albedo \* wrap(NdotL) with wrap(NdotL) = clamp((NdotL + w) / (1 + w), 0, 1), w about 0.15, plus a red-forward tint term on the negative side. Sheen approximates back-scatter at grazing angles; transmission with thickness on thin parts fakes light-through-ear. The wrinkle and pore normal carries the fine structure; oil zones raise specular and lower roughness via the touch masks.

D - How to build. Node profile (TSL):

Listing 4-3 Wrap-diffuse skin on the node profile (author-written reference code; approximation - verify TSL names against

the pinned version)

````js
import { normalView, positionViewDirection, color, mix, float } from 'three/tsl';
// wrap-diffuse: soften the NdotL falloff, push residual toward red
const ndl = normalView.dot(positionViewDirection).clamp(-1, 1);
const wrap = ndl.add(float(0.15)).div(float(1.15)).clamp(0, 1);
const redResid = float(1).sub(wrap).mul(float(0.25));
const skinDiffuse = mix(color(0xb97a6a), color(0xd8a080), wrap)
  .add(color(0xff9a80).mul(redResid));
material.colorNode = skinDiffuse;
// plus: material.sheen = 0.35; material.roughness = 0.42; material.specularIntensity = 0.4;
// thin parts: transmission = thinMask * 0.35, thickness = 0.006
````

Legacy profile: implement the same wrap in a custom Lambert patch via onBeforeCompile, or accept the plain-PBR look and rely on roughness/normal/sheen only. Bind pore normal at strength 0.5; keep pores above 2 texels.

E - Errors. Wax doll: no wrap term and roughness too low - add wrap and raise roughness to 0.4-0.5. Sunburn tint everywhere: red residual applied outside shadow transition - gate it by the wrap term. Shimmering pores: normal band under 2 texels. Ears glowing: transmission mask too broad or thickness too large - thin parts only, thickness 3-8 mm. All of these must be judged in motion (micro-expression changes) and under back lighting (G05-05.1) - translucency claims die in broad light.

F - Extract. Rule: skin = small measured specular (F0 0.028) + red-forward wrapped diffuse + sheen for grazing back-scatter + transmission only on thin parts; declare the SSS approximation in the deliverable. Signature: skinMaterial(albedo, oilMask, thinMask). Sources: d'Eon-Luebke GPU Gems 3 ch. 14 (profile idea); r187 docs (sheen, transmission).
