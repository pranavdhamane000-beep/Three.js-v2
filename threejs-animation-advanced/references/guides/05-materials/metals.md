[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Optical constants, metals, corrosion, paint and clearcoat

**Guide 05** · Corrected PDF 17–18 · Original pages 20–21 · [Page map](../coverage.md)

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Color, luminance, photometry, Fresnel and noise](study-optics.md)

**Related topics**  
[04 · lamp](../04-geometry/lamp.md) · [04 · lamp assembly](../04-geometry/lamp-assembly.md) · [07 · lighting](../07-cinematography/lighting.md)

---

## G05-02 Material Optics by Class

A believable surface is a claim about physics: which part of the incoming light becomes specular reflection, which becomes diffuse, which enters the medium and why it may not come straight back out. This chapter states that claim per material class, ties each visible cue to the parameter that produces it, and marks where Three.js is exact, approximated, or silent.

### G05-02.1 How to read this chapter: measured constants versus artistic controls

Two kinds of numbers live side by side in PBR authoring and confusing them is the root of most artificial-looking materials. Measured optical constants - indices of refraction, per-channel F0 of pure metals, spectral absorption of pigments - are properties of the physical world; databases such as physicallybased.info and the Filament document collect them, and they should be copied, not invented. Artistic controls - how rough the wear band is, where fingerprints cluster, how strong the sheen reads at 3 m - are decisions about a specific object's history; the database has no opinion. The rule this guide applies: parameters that a renderer exposes as physical quantities (metalness, ior, attenuationDistance, clearcoat) get measured or physics-derived values; parameters that are already percepts (roughness, sheen strength, wear intensity) get starting values from the recipes and are then tuned under the controlled comparison of G05-05.1. When a cue cannot be produced by the native parameter set, the honest answer is an approximation with a documented limit, not a faked albedo - a distinction the diagnosis chapter exploits.

#### Original Guide Page 21

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 18 -->

### G05-02.2 Bare metals

Metals have no subsurface volume worth modeling: their free electrons re-emit most incident light from the first surface layer, so there is no diffuse term to speak of and the color of the material is the color of its specular reflection. That is why metalness = 1 with a linear baseColor sampled from measured F0 is the correct representation, and why tinting metal albedo toward an artistic color instead of a measured F0 instantly reads wrong - copper is (0.97, 0.74, 0.62) linear, not any pleasing orange. Roughness carries almost the entire perceived finish: the same iron F0 (0.77, 0.78, 0.78) reads as chrome-mirror at 0.03, satin at 0.25, and dull cast iron at 0.6. Directional finish - brushing, turning, rolling - is anisotropy: MeshPhysicalMaterial.anisotropy with anisotropyRotation (verified in r187) stretches the specular lobe along a tangent direction, which is the signature of linearly ground metal (G05-04.1). Visible cues that must not be faked into albedo: environment reflections of plausible size and contrast, grazing-angle brightening (metals barely brighten - their F0 is already high), and edge wear that exposes a different F0, not a lighter color.

### G05-02.3 Oxides and corrosion

Oxidation replaces a metal surface with a dielectric layer, so the optical regime flips: the oxide is a rough, absorbing, non-metallic film whose F0 sits near 0.04 while the metal underneath stays metallic. The renderer has no layered oxide model, so the approximation is a mask-driven channel swap: where the oxide mask is 1, metalness goes to 0 (or a residual value for partially oxidized gradients), roughness jumps (0.7-0.9 for matte rust blooms), and baseColor switches from the measured metal F0 to an oxide albedo (rust reads as desaturated orange-browns, roughly sRGB #8a5a34 for weathered iron in this guide's worked example, decoded to linear (0.2542, 0.1022, 0.0343)). The spatial pattern is everything: oxides nucleate where water dwells - crevices, wettable horizontal shelves, contact patches - and never as uniform noise (G05-03.2). A useful secondary cue is occlusion correlation: oxide darkens recesses more than the AO curve alone would, because corrosion products accumulate there. Limits to declare: no volumetric subsurface rust; the transition band between metal and oxide should use intermediate roughness and partial metalness, not a hard step, or the boundary will shimmer under motion.

### G05-02.4 Paint and clearcoat

Paint is a pigmented dielectric layer on a substrate: diffuse from the pigment (broad, tinted), plus a weak, tinted specular from the resin surface with F0 near 0.04-0.05. Automotive and lacquered finishes add a transparent clearcoat on top: a second, smoother specular lobe (its own roughness, often 0.05-0.2) above the rougher base - exactly MeshPhysicalMaterial.clearcoat with clearcoatRoughness, verified in r187 with the documented wording Represents the intensity of the clear coat layer, from 0. The visible signature of clearcoat is a bright, sharp, environment-shaped highlight sliding over a softer pigment sheen; without it, even well-tuned paint looks chalky. Orange peel - the fine waviness of sprayed clearcoat - is a normal-map job at the millimetre scale, and it is one of the few places where adding normal detail to the clearcoat layer (clearcoatNormalMap) is worth it. Chipping (G05-04.2) is the paint-system failure mode: the mask exposes substrate metal with its own F0 and roughness, plus a chipped-edge halo where the paint film thins - darker albedo and slightly raised roughness at the rim, not a white outline. Film thickness per se has no dedicated parameter; the two-lobe structure above is the native approximation.
