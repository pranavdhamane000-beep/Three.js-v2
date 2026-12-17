[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Wet and dry stone and varnished wood

**Guide 05** · Corrected PDF 25–26 · Original pages 29–31 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[08 · water](../08-environments/water.md) · [08 · rain](../08-environments/rain.md) · [08 · sky](../08-environments/sky.md)

---

### G05-04.3 Wet and dry stone

A - When to choose. Intent: porous mineral outdoors or in wet scenes - paths, walls, monuments - where dry/wet contrast tells the story. Choose for granite, sandstone, concrete, brick. Alternatives: polished ceramic (glaze model instead), lava (emissive + hotter roughness map). Underspecified: granite, dry-to-wet transition at a puddle line, viewing 2-5 m.

#### Original Guide Page 30

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 27 -->

B - Needs and returns. Inputs: base mineral albedo (sRGB), dry roughness 0.6-0.9, wet mask from geometry (up-facing pores, puddle planes, splash zones) or story, wetness dose. Returns: two-state channel set blended by the wet mask; optionally clearcoat where water pools. Coordinates: masks in rest space; puddles follow gravity (world Y).

C - Why it works. Water replaces pore air (n = 1.0) with water (n = 1.33), closer to the mineral's index: less index mismatch means less back-scatter at the surface, so the surface darkens and saturates; the filled pores also smooth the microsurface, so roughness falls and a thin specular sheet appears where water films. This is the mechanism chain of Jensen-Legakis-Dorsey (EGWR 1999) reduced to channel edits by Lagarde's Water Drop 3b (2013): darken albedo (multiply by about 0.6-0.75), halve roughness, add slight specular boost, mirror-like top where pooled. Visual comparison to judge: the same stone beside and inside the puddle line - the wet side should look darker, smoother and slightly reflective at grazing angles, not just black.

D - How to build. Per sample: wet = mask \* dose; albedo' = albedo \* mix(1.0, 0.7, wet); rough' = mix(dryRough, dryRough \* 0.45, wet); where wet &gt; 0.85 (pooling) add clearcoat 0.5 with clearcoatRoughness 0.1. Aggregate speckle: high-frequency two-tone noise in albedo (band 0.5-2 mm); staining streaks below edges per G05-03.2 flow rules. Bind ORM + albedo; clearcoat needs MeshPhysicalMaterial.

E - Errors. Wet area looks painted-black: albedo multiplied without roughness cut - the specular film is the realism carrier. Uniform dampness: no mask - puddles and splash zones must live where geometry says water can rest. Shimmer at the waterline: 1-texel mask edge - widen the smoothstep. In motion: rain-rate changes must animate the dose, not translate the mask (G05-03.6).

F - Extract. Rule: wetness darkens albedo about 30-40% and roughly halves roughness, with clearcoat only where water pools; masks follow water geometry, not noise. Signature: wetStoneField(base, wetMask, dose) -&gt; channel set. Sources: Jensen/Legakis/Dorsey 1999; Lagarde 2013; G05-02.7.

### G05-04.4 Varnished wood

A - When to choose. Intent: finished wood - furniture, instruments, stocks - with a glossy film over directional grain. Alternatives: raw wood (skip clearcoat, raise roughness), painted wood (paint recipe). Underspecified: oak table, satin varnish, indoor studio.

B - Needs and returns. Inputs: wood species ring field (warped fBm with an elliptical domain warp; band 3-15 mm), grain direction (tangent space), film roughness 0.1-0.4, film specular F0 about 0.05. Returns: albedo (rings), ORM (roughness raised across grain), normal (faint fiber relief 0.1-0.3 mm), clearcoat layer. Ownership: rings from the field model; end-grain regions from geometry regions.

C - Why it works. The film provides a smooth dielectric shell (Fresnel 0.04-0.05) whose roughness sets the gloss class - satin around 0.3, semi-gloss 0.15; beneath it the fibers diffuse warm browns along rings. The grain's slight cross-grain roughness anisotropy gives the wipe marks real wood shows under raking light. Rings must follow silhouette curvature: evaluate the ring field in a parametric space tied to the growth axis (the G05-01.2 revolution/sweep UVs), or paint-in-screen-space rings will swim in animation. End-grain (cut cells) is darker and rougher - a region mask, not albedo painting.

D - How to build. Ring field: r(u, v) = warpedFbm with k about 0.35, ring band stretched along grain; albedo = mix(sapwood, heartwood, ring(g)); rough map = 0.35 + 0.12 \* acrossGrainNoise; normal from fiber height strength

#### Original Guide Page 31

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 28 -->

0.3; material: MeshPhysicalMaterial({ roughness 0.28, clearcoat 0.6, clearcoatRoughness 0.25, anisotropy 0.25 with rotation across grain }). Judged in motion: the varnish highlight should slide as a coherent sheet while ring contrast stays fixed - sheet moves, grain does not.

E - Errors. Plastic look: film too smooth (clearcoatRoughness below 0.1) plus base too dark - drop clearcoat strength. Rings bend with the camera: ring field evaluated in wrong space (G05-03.5 deformation rule). Uniform gloss: no film roughness map; add wipe marks. Wet-look indoors: environment too contrasty for satin - re-check with G05-05.1 broad light.

F - Extract. Rule: wood = directional grain field + region-based end-grain + dielectric film with mid roughness; rings in rest space, highlight coherence in motion. Signature: woodField(species, grainAxis, filmRough). Sources: G05-02.8; Guide 01 §10.2 sweep UVs.
