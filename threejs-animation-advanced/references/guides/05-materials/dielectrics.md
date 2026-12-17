[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Glass, plastics, porous stone, wood, cloth and skin

**Guide 05** · Corrected PDF 18–20 · Original pages 22–24 · [Page map](../coverage.md)

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Color, luminance, photometry, Fresnel and noise](study-optics.md)

**Related topics**  
[05 · fabric glass skin](fabric-glass-skin.md) · [07 · lighting](../07-cinematography/lighting.md) · [09 · accumulation](../09-rendering/accumulation.md)

---

#### Original Guide Page 22

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 19 -->

### G05-02.5 Glass and transparent volumes

Glass is a smooth dielectric with index about 1.5: F0 = 0.04 (computed 0.0400), Fresnel-driven refraction, near-zero absorption over a few centimetres for clear glass. The raster route is MeshPhysicalMaterial with transmission = 1, ior = 1.5, roughness near 0.05; thickness and attenuationColor/attenuationDistance approximate the volume path - thickness scales the refraction offset, attenuation tints light by Beer-Lambert-style decay over distance, and dispersion (verified in r187) adds angular color separation for prismatic edges. The r187 documentation describes dispersion as the strength of the angular separation of colors (chromatic aberration) transmitting through a relatively clear volume. Photometric honesty: F0 = ((n - 1) / (n + 1))2 = 0.0400 at normal

incidence and Schlick carry the grazing mirror behavior automatically; never paint glass white to fake reflection. The raster transmission path is a screen-space approximation - it refracts the opaque pass behind the surface, so glass-on-glass

nesting and self-refraction are only approximated; the source guide's fixture

(03/advanced-fixture.mjs, attachment p. 63) uses a closed manifold sphere with thickness 1.1 and warns against overlapping duplicate coplanar shells. True caustics do not exist on the raster path; either avoid compositions that promise them or route those stills through an optional path tracer (Guide 03 C.7-C.9, orig. pp. 39-41 / attachment pp. 53-55), which is out of this volume's core scope.

### G05-02.6 Plastics and polymers

Plastics are dielectrics with pigment-driven diffuse color and a resin specular of F0 0.03-0.06; glossier grades reach 0.05-0.07 and pair with roughness 0.05-0.3. The failure signature is diagnostic gold: a plastic that looks like metal usually has metalness above 0 or a specular that is too strong relative to its diffuse; a plastic that looks like chalk has roughness pushed up until the Fresnel grazing mirror - the one thing that keeps polymers alive - has been flattened out. ABS and polycarbonate read slightly warmer speculars than glass because of pigment bloom; in three.js terms, keep metalness = 0, set specularIntensity and specularColor (verified r187: scales the amount of specular reflection for non-metals only) to taste, and drive surface character from roughness maps rather than from color maps. Injection-molded marks (sink near ribs, ejector dimples) are geometry-level normal detail; wear for plastics is abrasion whitening (roughness up, albedo slightly up and desaturated) rather than metal exposure.

### G05-02.7 Porous minerals: stone, concrete, ceramic

Porous minerals have high micro-roughness, an albedo set by mineral pigment, and one behavior that defines their realism: pore filling by water. Dry stone scatters diffusely with a broad, weak specular; wet stone darkens dramatically (pore air is replaced by water whose index is closer to the mineral, cutting the scattering at the surface) and its roughness drops toward a varnish-like sheen. The classic references are Jensen, Legakis and Dorsey, Rendering of Wet Materials (EGWR 1999), which models the wet layer explicitly, and Lagarde's practitioner breakdown Water Drop 3b - Physically based wet surfaces (2013), which reduces the effect to channel edits usable in any engine: darken and saturate albedo in the wet mask, cut roughness (roughly halve it), raise specular intensity slightly, and add a thin mirror-like top layer where water pools. In three.js: wetness = a mask that lerps albedo darker and roughness lower; pooled areas may add clearcoat. Ceramics (fired, glazed) behave as glass-coated minerals: the glaze is a smooth dielectric shell, so clearcoat with low roughness over a mineral albedo is the native model. Concrete reads by aggregate speckle (small-scale albedo noise) plus streaking: dirt transport follows gravity from water sources (G05-03.2).

#### Original Guide Page 23

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 20 -->

### G05-02.8 Wood

Wood is a directional fibrous dielectric: its cells orient along the grain, so both diffuse pattern (annual rings, medullary rays) and specular response are anisotropic along one axis. Raw wood: roughness 0.5-0.8, faint elongated sheen; finished wood adds a film - oil, wax or varnish - whose roughness (0.1-0.4) and thickness drive the gloss. The native route is anisotropy on MeshPhysicalMaterial for the grain-aligned lobe plus a clearcoat for the finish, with albedo from a warped fBm ring field (G05-04.4) rather than a photo. The visible cues that matter: rings that follow the actual silhouette curvature (a texture painted in screen space will swim), grain that raises the roughness slightly across-grain, and edges that show the end-grain (cut cells) darker and rougher - a curvature/region mask job, not albedo painting. Water interaction parallels stone: wet wood darkens and briefly shows raised grain (roughness up at the grain lines while overall wetness lowers it), then weathers to silver-grey UV bleaching with roughness rising - a decades-scale story the aging schedule of G05-03.6 can express as an age parameter.

### G05-02.9 Cloth and fibers

Cloth differs from smooth dielectrics in two ways. First, fuzz: fibers protrude and scatter retro-reflected light at grazing angles, producing a velvet rim that brightens instead of darkening - that is exactly the sheen channel (MeshPhysicalMaterial.sheen, sheenColor, sheenRoughness, verified in r187; the docs describe sheen as the intensity of the sheen layer). Second, weave structure: warp and weft threads create a periodic micro-relief whose specular response is directional; Irawan and Marschner's Specular Reflection from Woven Cloth (ACM TOG 2012) models thread-level specular with yarn-level parameters. The native approximation is an Anisotropy toggle per weave direction with a normal map at thread scale (2-8 threads per millimetre; a 1024 map across 50 mm of cloth gives 20.5 texels/mm - enough for a readable weave at close-up, borderline at 3 m). Fuzz at silhouette needs either alpha frays (alphaTest with a procedural fringe mask) or sheen-only cheat. Wear on cloth is mechanical: pilling and balding at contact zones (roughness up, sheen down), soil darkening where hands touch (albedo down, roughness up), and it must follow the touch masks of G05-03.3 to avoid uniform noise.

### G05-02.10 Skin

Skin is a layered translucent medium: the stratum corneum gives a thin, oily specular (F0 about 0.028, ior about 1.44 - one of the few measured constants worth copying), the epidermis and dermis scatter red-forward (light entering at one point exits centimetres away, red channel travelling furthest), and melanin/hemoglobin set the diffuse tint. Three.js has no native subsurface-scattering profile; the honest approximations, in increasing fidelity, are: (1) diffuse-only skin with tuned roughness about 0.35-0.5 and specularIntensity down (reads as rubber at close range); (2) sheen plus rim re-entry: a modest sheen term approximates backward scattering at grazing angles; (3) transmission = 0.2-0.5 with thickness on thin parts (ears, nostrils) for back-lit translucency - the physically wrong but visually effective trick for thin anatomy; (4) a custom wrap-diffuse node (TSL) that softens NdotL and pushes the falloff toward red, which is the preintegrated-profile idea from d'Eon and Luebke's GPU Gems 3 chapter (Advanced Techniques for Realistic Real-Time Skin Rendering) collapsed to one channel. Declare the limit in the deliverable: full multi-pole diffusion profiles need custom shaders and are out of the strict route. Pores and fine wrinkles live in the normal map at 0.1-0.5 mm scale; makeup, oil and sweat are roughness/specular masks tied to touch (forehead, nose) - the same touch-mask machinery as metal wear.

#### Original Guide Page 24

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 21 -->

| Class | Native parameters (r187 verified) | Approximation / limit | Route |
| --- | --- | --- | --- |
| Metal | metalness, roughness(+map), anisotropy(+Rotation), envMapIntensity | no per-layer stack; oxide as mask-driven channel swap | MeshPhysical/Standard + ORM |
| Oxide | metalness/roughness/baseColor via masks | no volumetric rust; partial-metalness banding manual | G05-04.2 |
| Paint | baseColor, roughness, clearcoat(+Roughness, +NormalMap) | film thickness not explicit; two-lobe approximation | MeshPhysicalMaterial |
| Glass | transmission, thickness, ior, attenuationColor/Distance, dispersion, roughness | screen-space refraction of opaque pass; no raster caustics; closed manifold required | MeshPhysicalMaterial; path tracer optional |
| Plastic | metalness=0, roughness, specularIntensity, specularColor | pigment bloom manual in F0 tint | Standard/Physical |
| Porous mineral | baseColor, roughness maps; wetness = mask edits (albedo darker, roughness lower) | no pore-level subsurface; Jensen-style wet layer approximated per Lagarde | G05-04.3 |
| Wood | anisotropy for grain lobe; clearcoat for finish | rings need warped field; end-grain via region masks | G05-04.4 |
| Cloth | sheen(+Color, +Roughness), anisotropy, alphaTest frays | no yarn-level BRDF (Irawan-Marschner out of scope); thread normal map instead | G05-04.5 |
| Skin | sheen, specularIntensity \~0.028-0.05, transmission for thin parts | no SSS profile; wrap-diffuse TSL approximation (d'Eon idea) | G05-04.7 |

Table 2-1: Optical classes versus the r187 parameter surface. Verified wording: threejs.org/docs/pages/MeshPhysicalMaterial.html and the r187 source.

### G05-02.11 Coverage table: what Three.js exposes and where approximations begin
