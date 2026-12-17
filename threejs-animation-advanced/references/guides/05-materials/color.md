[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Color spaces, DataTexture and material selection

**Guide 05** · Corrected PDF 11–13 · Original pages 14–15 · [Page map](../coverage.md)

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Color, luminance, photometry, Fresnel and noise](study-optics.md)

**Related topics**  
[05 · lighting](lighting.md) · [07 · atmosphere](../07-cinematography/atmosphere.md) · [09 · capture](../09-rendering/capture.md)

---

#### Original Guide Page 14

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 11 -->

### G05-01.6 Color spaces and DataTexture discipline

The single most common procedural-texture bug is a color-space tag error, and it produces exactly the confusion this guide's diagnosis chapter untangles: an albedo authored without sRGB tagging renders washed-out, and a normal map tagged sRGB renders wrong. The verified mapping since the r152 color-management reform is: color textures (albedo, emissive color) use THREE.SRGBColorSpace; data textures (normal, roughness, metalness, aoMap, height) use THREE.NoColorSpace; linear HDR color data (environment maps, float color buffers) uses THREE.LinearSRGBColorSpace (Guide 01 §12.1, orig. p. 47 / attachment p. 8; renderer.outputColorSpace defaults to SRGBColorSpace since r152). CanvasTexture does not set a colorSpace for you - its default is NoColorSpace, so canvas-drawn color art must be tagged explicitly. uv2 was renamed uv1 in r152; a second UV set is attribute 'uv1' selected with texture.channel = 1. LuminanceFormat no longer exists (absent from the r187 constants module; verified), so single-channel data uses RedFormat - which is what the toon ramp in G05-07.1 does.

| Map | Channel(s) read | colorSpace tag | Verified against r187 |
| --- | --- | --- | --- |
| map (albedo), emissiveMap | RGB (+A) | SRGBColorSpace | decoded once in map_fragment path |
| normalMap | RGB, tangent-space | NoColorSpace | getTangentFrame / USE_TANGENT path |
| roughnessMap | G only | NoColorSpace | roughnessFactor \*= texelRoughness.g |
| metalnessMap | B only | NoColorSpace | metalnessFactor \*= texelMetalness.b |
| aoMap | R only; 0 = occluded | NoColorSpace | texture2D(aoMap, ...).r |
| displacementMap | R (.x) | NoColorSpace | texture2D(displacementMap, ...).x |
| env / HDR equirect | RGB float | LinearSRGBColorSpace | G05-01.8 makeHDR |
| toon gradientMap | R (RedFormat) | NoColorSpace | LuminanceFormat removed (absent r187) |

Table 1-2: Channel and color-space contracts. Chunk quotes verified in the three@0.187.0 source; documentation wording at threejs.org/docs/pages/MeshStandardMaterial.html.

Acceptance criteria for every generator close the loop (Guide 01 §12.6, orig. p. 49 / attachment p. 10): determinism (byte-identical output for the same seed), color-space correctness, tileability when claimed (mean absolute difference between opposite edge strips below 1/255), and histogram sanity (no all-zero or all-max channels unless authored). The material/texture validator of the framework (V4, Guide 01 §25.5, orig. p. 69 / attachment p. 16) turns these into errors: V4.1 color spaces per the table above, V4.2 texture sizes within renderer capabilities and nonzero, V4.3 channel presence per the capability matrix, V4.4 alpha semantics (transparent: true requires blending intent and sorting warnings for large alpha scenes), V4.5 groups count matching the materials array. An agent should run this inventory before any long render, because every failure it catches is one that would otherwise be misdiagnosed as a lighting or material problem in G05-05.

#### Original Guide Page 15

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 12 -->

### G05-01.7 Physical material selection and capability reports

The surface/shading separation is a formal rule: describe what a surface is made of (defineSurface); compilers decide how it renders (compileMaterial) (Guide 01 §13, orig. pp. 49-51 / attachment pp. 10-12). For photoreal work the decision reduces to two built-ins: MeshStandardMaterial when the surface is a plain conductor or dielectric with maps, and MeshPhysicalMaterial when any of the extended channels is needed - clearcoat, transmission with thickness and attenuation, sheen, iridescence, anisotropy, dispersion. All of those properties exist in three@0.187.0 (verified in src/materials/MeshPhysicalMaterial.js): anisotropy and anisotropyRotation, clearcoat and clearcoatRoughness, transmission, thickness, attenuationColor and attenuationDistance, ior, dispersion, sheen, sheenColor, sheenRoughness, iridescence, specularIntensity and specularColor. The toon, unlit, matcap and Phong compilers remain available for stylized work (G05-07) and for capability reasons reported, not silently dropped: each compiler walks the surface channels and produces a report of { channel, reason } for unsupported non-default channels.

| Channel | pbr (Standard/Physical) | toon | unlit | matcap | phong | custom (TSL) |
| --- | --- | --- | --- | --- | --- | --- |
| baseColor | yes (map or color) | yes | yes | yes (multiplies matcap) | yes | yes |
| roughness | yes (map) | no - reported | no | no | no | yes (shininess analog) |
| metalness | yes (map) | no - reported | no | no | no | yes |
| normal | yes (tangent-space) | not documented - reported | no | no | yes | yes |
| height (displacement) | yes (displacementMap/Scale) | no - reported | no | no | no | yes (TSL displacement) |
| emissive | yes | no - reported | yes (color) | no | yes | yes |
| ao | yes (aoMap) | no | no | no | no | yes |
| opacity/alpha | yes | yes | yes | yes (alpha map) | yes | yes |
| clearcoat/iridescen ce/sheen/anisotrop y/dispersion | Physical only | no | no | no | no | yes (custom nodes) |

Table 1-3: Capability matrix (Guide 01 §13.2, orig. pp. 49-50 / attachment pp. 10-11), extended with the r187-verified Physical channels.

Shader extension has two mechanisms in preference order (Guide 01 §13.4, orig. pp. 51-52 / attachment pp. 12-13). TSL composition is preferred where the node renderer is the profile: authors provide extra nodes merged by the compiler into colorNode, roughnessNode, metalnessNode, emissiveNode, positionNode or normalNode, giving live procedural materials that still participate in lighting and shadows. onBeforeCompile string patching is the legacy escape hatch - supported but brittle across three versions, so this guide confines it to the triplanar injection above and flags it in review. Material cache keys should include the canonical surface, style, renderer family, backend capability profile, version, seed and relevant frame, so that a re-seeded or re-profiled rebuild cannot reuse the wrong program.
