[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Brushed metal and chipped painted steel

**Guide 05** · Corrected PDF 23–25 · Original pages 27–29 · [Page map](../coverage.md)

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Hinge field, aging and sample verification](study-hinge.md)

---

## G05-04 Material Recipes

Each recipe is a retrievable unit with the same six labels: A when to choose it, B inputs and outputs, C why it works, D how to build it, E error recognition, F skill extraction. Parameters are starting points for a 0.1-1 m object at 0.5-3 m viewing distance; scale bands per G05-03.5 and re-tune under the G05-05.1 protocol. All code targets three@0.187.0.

#### Original Guide Page 28

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 25 -->

### G05-04.1 Brushed metal

A - When to choose. Intent: linearly ground metal - handles, appliance panels, machined parts - where highlights stretch along one tangent direction. Choose it when the brief names aluminum, stainless, brushed steel, or shows elongated streak-like reflections. Alternatives: plain isotropic roughness (simpler, reads as satin but not brushed), or a hand-drawn anisotropic normal map (heavier, unneeded for smooth metal). Underspecified brief: default to aluminum F0 (0.91, 0.92, 0.92), roughness 0.3, anisotropy 0.7, brushing along the part's long axis, viewing distance 1 m - and say so.

B - Needs and returns. Inputs: base metal F0 (linear RGB), roughness r in \[0.05, 0.5\], anisotropy a in \[0, 1\], anisotropyRotation in radians in tangent space, grain scale in millimetres (0.05-0.5 mm). Returns: a MeshPhysicalMaterial with a fine longitudinal normal map; the material owns nothing (textures owned by the baker). Coordinates: tangents along the brush direction; on code-built geometry rely on the derivative tangent frame (verified r187 path) and set anisotropyRotation relative to it.

C - Why it works. Brushing creates parallel micro-grooves; the microfacet distribution becomes wider across the grooves than along them, so the specular lobe stretches perpendicular to the groove direction in world terms - highlights elongate along the brushing direction. The renderer models this as GGX anisotropy: anisotropy = 1 is the physically widest case, and anisotropyRotation picks the tangent axis. Fine grooves also need a normal map at 0.05-0.2 mm pitch: on a 1024 map across 60 mm (17 texels/mm), a 0.15 mm pitch is 2.6 texels - keep pitch above 3 texels or it aliases. Worked cue: at roughness 0.3 the panel's reflection of a window is a soft bar; isotropic at the same roughness gives a round blob - that contrast is the visual comparison to judge against.

D - How to build. Generate a longitudinal height field (periodic noise stretched 20:1 along u), convert to normal with strength about 0.5, set the material:

Listing 4-1 Brushed metal setup (author-written reference code; r187 API)

````js
const metal = new THREE.MeshPhysicalMaterial({
  color: new THREE.Color().setRGB(0.91, 0.92, 0.92),   // linear aluminum F0
  metalness: 1.0, roughness: 0.30,
  anisotropy: 0.7, anisotropyRotation: 0.0,            // along tangent (u)
  normalMap: brushedNormalTex,                          // 0.15 mm pitch, strength 0.5
});
metal.normalScale.set(0.5, 0.5);
````

Integration: bind the ORM as usual; leave envMapIntensity at the scene default unless isolating the part. Performance: one extra texture, no extra passes.

E - Errors. Highlights elongate perpendicular to the intended brush: rotation off by 90° (swap anisotropyRotation to π/2). Surface reads as plastic: roughness too high or metalness below 1. Grain shimmers in motion: pitch under 3 texels - lower pitch frequency or raise map resolution. Rim glows white: env overbright (G05-05.2). Effects that must be judged in motion: the highlight sweeping along the brush as the camera orbits.

F - Extract. Rule: brushed finish = metalness 1 + measured F0 + roughness 0.2-0.4 + anisotropy 0.5-0.9 + longitudinal normal pitch ≥ 3 texels. Signature: makeBrushedMetal(F0, rough, anisotropy, grainTexelsPerMm). Assumptions: smooth substrate, no coating. Sources: Filament material properties (metal F0), r187 MeshPhysicalMaterial docs (anisotropy).

#### Original Guide Page 29

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 26 -->

### G05-04.2 Chipped painted steel

A - When to choose. Intent: painted metal whose edges and hard-contact zones have lost the coat, exposing substrate - tools, enclosures, vehicles, the G05-06 hinge. Choose when the brief mentions used, industrial, or battlefield realism. Alternatives: uniform grime (wrong when edges dominate), full repaint (different story). Underspecified: chip band 3-6 mm, exposure 'warehouse handling', substrate bare steel iron F0 (0.77, 0.78, 0.78).

B - Needs and returns. Inputs: edge-distance mask (mm), curvature field, touch history t in \[0, 1\], chip seed stream, paint albedo (sRGB-tagged map), substrate metal F0 + roughness. Returns: albedo map, ORM map, normal map, and the chip mask itself (for AO correlation). Ownership: masks owned by the field model; geometry supplies edge distance and curvature.

C - Why it works. Paint films fail at geometric stress concentrators - convex edges with high dihedral angle - and at touch points; the mask multiplies edge falloff by a chippy noise gate by convexity by accessibility, then a dose curve scales it with age (G05-03.6). At a chip, the optical regime changes three ways at once (F0: 0.04 to 0.78 per channel; metalness 0 to 1; roughness paint band to substrate band), which is why partial-metalness banding across 2-4 texels is mandatory - a hard step shimmers. Photometric consequence from the worked example: bare-steel chip diffuse luminance 0.3904 versus 0.0499 intact paint under the same key - a 7.8x energy jump, so chip placement must stay sparse and story-driven.

D - How to build. Field model (per sample):

Listing 4-2 Chip field (adapted from the G05-06 worked model; author-written reference code)

````js
// inputs: edgeN = edge_mm / falloff_mm; curv; acc; fbmChip from stream CHIP
const edgeMask = 1 - smoothstep(0, 1, edgeN);            // 1 at edge
const gate     = smoothstep(0.48, 0.58, fbmChip);        // chippy noise gate
let chip = Math.min(1, edgeMask * (0.35 + 0.65 * gate)
                        * (0.6 + 0.4 * curv) * acc * dose);   // dose = dose(age)
rough   = roughPaint * (1 - chip) + roughSubstrate * chip;
metal   = 0 * (1 - chip) + 1 * chip;                      // band via partial values
albedo  = mix(paintLinear, substrateF0, chip);
// rim thinning: darken + roughen a 2-4 texel halo outside the chip boundary
````

Parameter table: falloff_mm 4-8; gate width 0.08-0.12; substrate roughness 0.2-0.35; paint roughness 0.35-0.5; rim width 2-4 texels. Bake into albedo + ORM + normal; bind with packORM (Listing 1-4).

E - Errors. Uniform speckle: mask inputs missing (G05-03.4a). White edge rims: substrate swap not applied or rim roughness low (G05-03.4b). Chips float: normal map contradicts mask (bake normals from the same height used for the chip pinch). Motion artifact: shimmering at chip borders means the transition is 1 texel - widen it. Acceptance: histogram multi-modal; chips cluster at edges and touch zones; nothing chips on hidden undersides.

F - Extract. Rule: chip = edgeFalloff \* chippyGate \* convexity \* accessibility \* dose; always swap F0/metalness/roughness as a set across a 2-4 texel band. Signature: chipField(inputs) -&gt; {chip, rough, metal, albedo}. Sources: G05-03; Filament F0 table; Guide 01 §12.4 weathering mask pattern.
