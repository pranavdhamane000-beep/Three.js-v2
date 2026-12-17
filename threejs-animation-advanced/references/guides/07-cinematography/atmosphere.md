[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Tone mapping, shadows, fog and light choreography

**Guide 07** · Corrected PDF 23–25 · Original pages 27–29 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[05 · color](../05-materials/color.md) · [05 · lighting](../05-materials/lighting.md) · [09 · capture](../09-rendering/capture.md)

---

### 5.4 Tone mapping: one curve, one owner

Tone mapping compresses scene-linear HDR into display range; the choice is an artistic signature and must happen in exactly one place. The source guidance (G03 p.4 | att. p.17): PBR Neutral suits product-style and saturated palettes (compare hue retention at high luminance); ACES filmic suits cinematic lighting (inspect highlight desaturation on saturated props); AgX suits mixed materials and high dynamic range (soft highlight behavior); None/linear suits flat graphic or unlit styles where clipping is intentional - there is no universally best curve. Release history (verified): Neutral tone mapping landed in r162 and AgX in r160 \[11\]\[5\]; the r187 enum is NoToneMapping, Linear, Reinhard, Cineon, ACESFilmic, Custom, AgX, Neutral \[14\]. When a post-processing composer is in use, inline renderer tone mapping does not apply mid-chain - since r155 tone mapping is screen-only and OutputPass is the sanctioned end-of-chain owner that reads the renderer's tone mapping and output color space settings \[11\]\[15\]. Do not add a second OutputPass, and do not compensate a bad texture color space with light strength (G03 C.5 | att. p.25).

| Curve | Suggested application | Watch for |
| --- | --- | --- |
| Neutral / PBR Neutral (r162+) | Product-style, saturated stylized palettes | Hue retention at high luminance - compare patches |
| ACES filmic (r99+) | Cinematic lighting, filmic contrast | Highlight desaturation on saturated props |
| AgX (r160+) | Mixed materials, high dynamic range | Overall softness - can mute intended punch |
| None / linear | Flat graphic or controlled unlit art | Clipping is then a style decision, not an error |

Table 5.2 - Tone-curve selection guide (G03 p.4 | att. p.17) with r-series availability

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 25 -->

#### Original Guide Page 28

### 5.5 Shadows: texels, bias and when to cascade

Shadow quality is a resolution problem before it is a filter problem: world-space texel width is approximately the shadow-frustum width divided by map resolution - 150 m at 20482 gives 0.0732 m per texel, 600 m gives 0.2930 m per texel, and the workshop's 8 m frustum at 10242 gives 0.0078 m per texel (G03 p.4 | att. p.17).

Fit the frustum to the relevant casters first; only then raise map size. Bias discipline: tune shadow.bias (normalized depth, tiny values around 0.0001) and shadow.normalBias (offset along the surface normal) separately and minimally - excessive offsets detach shadows from contacts \[24\]. Filter choices (G03 C.4 | att. p.24): PCF is the legacy baseline (note r182 deprecated PCFSoftShadowMap for WebGLRenderer - PCF is now soft \[11\]); VSM stores depth moments and can leak light through thin blockers; PCSS-style contact hardening is a custom shader adapter, not a portable switch; CSM splits the camera frustum into depth slices - use it only when a single fitted frustum cannot hold resolution, because three cascades at 20482 with depth32

alone cost 48 MiB before filtering. The cascade split formula blends uniform and logarithmic splits with lambda (0.5 as the starting compromise): split_i = (1 - lambda)·(n + (f - n)·i/C) + lambda·n·(f/n)i/C, i = 1..C,

each slice fitted including relevant casters, blended in overlap. The legacy CSM addon (three/addons/csm/CSM.js) requires csm.updateFrustums() after projection changes and csm.update() after camera updates, before every render; the node renderer uses CSMShadowNode instead - verify lifecycle on the pinned build (G03 C.4 | att. p.24).

| Artifact | Diagnostic sequence |
| --- | --- |
| Acne or stripes | Single light, AO off; reduce depth span; tune depth bias and normal bias separately; check winding and normal interpolation |
| Floating (detached) contact | Reduce normal/depth bias; verify floor receives shadow and caster bounds include the foot; increase map density before more bias |
| Shimmering edges | Freeze shot frustum extents and snap the shadow camera center; inspect shadow transforms and moving bounds; check sub-texel animation |
| Over-dark creases | Compare with AO off/on; scale AO radius to the contact feature, not scene extent; disable temporal accumulation for arbitrary seeks |
| Specular clipping | Inspect linear highlights and raw HDR; compare exposure and tone mapping before touching albedo; never fix texture color space with light strength |

Table 5.3 - Shadow artifact diagnostics (G03 C.5 | att. p.25)

### 5.6 Atmosphere: fog and depth

Atmospheric depth is cheap and directional: scene fog is the baseline tool - THREE.Fog(color, near, far) blends linearly between the near and far distances in world units (the source interior uses 0xcfe0e8, 18, 64 - G03 p.4 | att. p.17), and FogExp2 grows exponentially with a density constant. The physical reference model is homogeneous Beer-Lambert attenuation, T(d) = exp(-sigmaT·d) with sigmaT in inverse metres, blending the surface color toward the fog color: C(d) = surfaceRGB·T(d) + fogRGB·(1 - T(d)) (G03 C.5 | att. p.25); heterogeneous fog samples density from a deterministic procedural field inside a raymarch with fixed step count and a stable sample pattern. Keep the boundary honest: raster fog is not shadowed volumetric scattering; volumetric rays require integrating along the view ray with a shadow query for light visibility, measured step budgets, and typically half-resolution rendering with bilateral upsampling. Sky/fog hue continuity is part of the visual gate: a fog color that disagrees with the sky gradient reads instantly as broken (G03 C.5 | att. p.25).

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 26 -->

#### Original Guide Page 29

### 5.7 Light choreography over frames

Lights are animated channels like any other, bound through the lane system of Section 4.8 and evaluated as frame predicates. The source choreography example (G03 C.6 | att. p.26) defines four phases on a 120-frame shot at 30 fps: establish (frames 0-36, camera approaches the gate, aim fixed, key 2.5), action (36-84, gate rotates 0 to -1.1 rad with power3.out, key grows to 3.0), annotation (84-112, callout shown iff local frame in \[84, 112), opacity ramped over 8 frames), settle (112-119, gate held, key eases to 2.5). Its timing edge cases are retained as contracts: aim targets are world-space (or transformed into camera-parent coordinates); keep camera and aim non-coincident and test near-vertical orientations; derive movement and light beats from the same frame keys rather than callback order; for path-traced stills, hold evaluated values constant during accumulation; and update projection before capture when fov/near/far/aspect/zoom change. Do not animate light intensity and exposure simultaneously to compensate for each other without calibration - pick one owner per perceptual change (G03 C.6 | att. p.26). Chapter 8's workshop sequence applies this directly: the lamp practical ramps over frames 214-222 and the warm bounce rigs pre-position before the switch so the reveal is a light event, not a rig swap.
