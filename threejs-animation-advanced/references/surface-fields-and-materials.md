# Surface fields, UVs and materials

Start with `MeshStandardMaterial` or `MeshPhysicalMaterial` backed by procedural `CanvasTexture`/`DataTexture` color and bump/roughness maps (see `grassMaterial` in [grass-texture.mjs](../assets/kit/grass-texture.mjs) and `surfaceMaps` in [terrain.mjs](../assets/kit/terrain.mjs)) rather than bare untextured colors. Add custom shader adapters (`onBeforeCompile` / `ShaderMaterial` / TSL) whenever dynamic reflections, dual-UV anti-tiling, depth absorption, or shared CPU/GPU behavior requires them. The Three.js release and renderer profile determine supported properties and extension points.

## UVs and data textures

| Channel | Data convention | Implementation check |
|---|---|---|
| Base color and emissive | Color data encoded and tagged sRGB when stored in sRGB | Keep lighting computations linear and apply display transform once |
| Normal, roughness, metalness, AO and height | Numeric data with no sRGB conversion | Set map format, UV channel and intended filtering; verify shader in a test material |
| Packed ORM | AO in R, roughness in G, metalness in B | Point material slots at the intended channels and verify each isolated input |
| Environment | Linear HDR, with renderer-appropriate prefiltering | Keep the PMREM texture and its owning resource alive until last use |
| Toon ramp | RedFormat for the current guide pin; nearest min and mag filtering | Explicitly request texture upload and check that bands stay discrete |

For generator UVs, choose orientation and parametric axes intentionally. For sweep and loft, map longitudinal arc and cross-section perimeter and duplicate texture seams. Atlas padded rectangles deterministically, account for mip bleed, and regenerate UVs and tangents after remapping. Test zero-area UVs, seam continuity, per-island stretch and declared overlaps. Use default UV channel 0 where appropriate and choose `texture.channel = 1` with geometry attribute `uv1` for second-UV AO or light maps in the r187 guide.

Specify width, height, typed data, format, type, wrap, min/mag filter, mip policy, upload and disposal. For seamless fields, compute samples on a wrapped lattice. For height-derived normals, sample neighbors across the seam, normalize and encode signed components into the chosen pixel format. For triplanar weights, use stable normal-based blends, document local/world space and projection signs, and transform each projected normal into a common basis before blending.

Sources: [A pp. 42–50](sources/framework.pdf#page=42), [B pp. 8, 28–34](sources/supplement.pdf#page=28), [C pp. 8–9](sources/visual-gpu.pdf#page=8).

## Field graph and CPU/GPU correspondence

Define a versioned typed graph with scalar, vector and color outputs, declared UV/local/world domain, stable seed, explicit time and named context. Validate inputs, missing references, cycles and unknown operators. Memoize within one evaluation sample or immutable context batch. A warp modifies the input domain, which changes the memoization scope. Use texel centers for a bake and store extent, filtering and orientation. For a 3D field baked into UV space, rasterize actual position/normal into a unique padded chart or bake in vertex space.

| Policy | How to use it | Test |
|---|---|---|
| Baked exact | Bake once on CPU; render the same sampled data on GPU | Repeated CPU bytes; nearest, no-mipmap linear GPU comparison at texel centers with quantization tolerance |
| Live equivalent | Implement identical versioned seed/hash arithmetic, overflow, interpolation, operation order and coordinate mapping | Compare negative coordinates, multiple seeds and a sample lattice on each supported backend |
| Live visual | Use decorative GPU-specific noise with no required correspondence to CPU mesh or mask | Compare distribution, range and visual stability |

Use shared deterministic fields for CPU-generated shape and masks that must line up. Avoid persistent caches keyed only by quantized position since time, seed, object instances, UVs and normals can vary.

Sources: [A pp. 43–47](sources/framework.pdf#page=43), especially [A §11.3a](sources/framework.pdf#page=45). See the extracted [core.mjs field subset](sources/embedded/framework/core.mjs.txt).

## Material selection and advanced properties

- Use standard/PBR for metalness-roughness shading. Use physical material features where the proposed look justifies additional cost: clearcoat for layered varnish, sheen for grazing textile appearance, transmission with thickness and attenuation for eligible transmissive surfaces, and iridescence or anisotropy for diagnosed material needs. Check exact property names, types, defaults and compatible textures. Use B's property table and validate against the package source at the project's pin.
- Treat alpha test, alpha blend and physical transmission as distinct choices. Define depth write/culling and shadow requirements. Preview thin, intersecting and translucent surfaces through the entire composer.
- Compile shader extensions for the actual renderer. Legacy material hooks and GLSL passes belong to the legacy WebGL path. Use compatible node materials and TSL for the node renderer. Record unavailable channels explicitly rather than dropping them silently.
- If reusing baked or compiled materials, key by pin, renderer profile, surface data and relevant define/uniform semantics. Keep mutable per-object values separate from shared cached resources.

Sources: [A pp. 48–52](sources/framework.pdf#page=48); [B pp. 8–9 and 28–34](sources/supplement.pdf#page=8); [C pp. 3–9](sources/visual-gpu.pdf#page=3).

### Physical material property lookup

| Look | Properties to inspect at the project pin |
|---|---|
| Directional brushed highlights | `anisotropy`, `anisotropyRotation`, `anisotropyMap`. Rotation is tangent-space radians. Decode map direction and strength per the installed material contract. |
| Layered finish | `clearcoat`, `clearcoatRoughness`, `clearcoatMap`, `clearcoatRoughnessMap`, `clearcoatNormalMap`, `clearcoatNormalScale` |
| Thin-film appearance | `iridescence`, `iridescenceIOR`, `iridescenceThicknessMinimum`, `iridescenceThicknessMaximum`, `iridescenceThicknessMap`. The new r187 thickness fields use nanometres. |
| Transmissive surfaces | `transmission`, `transmissionMap`, `thickness`, `thicknessMap`, `ior`, `dispersion`. Test geometry thickness, normal orientation, opaque objects behind it, and composer effects. |
| Volume absorption | `attenuationColor`, `attenuationDistance`. Check the scene's units and intended travel distance. |
| Fabric-like grazing sheen | `sheen`, `sheenColor`, `sheenRoughness` and their documented maps |
| Dielectric specular highlight | `specularIntensity`, `specularColor`, their maps and `reflectivity`. Check the interaction with IOR and metalness. |

Use [B's property table and release notes](sources/supplement.pdf#page=9) for the guide's ranges and version history, then read the installed material definitions. Test each new channel in isolation before composing it with others.
