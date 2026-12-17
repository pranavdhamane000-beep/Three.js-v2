[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Wear causes, masks, linked channels and aging over time

**Guide 05** · Corrected PDF 20–23 · Original pages 24–27 · [Page map](../coverage.md)

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Hinge field, aging and sample verification](study-hinge.md)

**Related topics**  
[04 · pear](../04-geometry/pear.md) · [04 · noise](../04-geometry/noise.md) · [05 · noise](noise.md) · [05 · hinge](hinge.md) · [05 · hinge lighting](hinge-lighting.md) · [06 · interaction](../06-motion/interaction.md) · [06 · door](../06-motion/door.md)

---

## G05-03 Imperfections, Wear and Aging

Perfect materials look fake because reality insults surfaces unevenly: hands touch some places, water dwells in others, edges chip and pivots polish. This chapter turns those causes into field models - masks derived from geometry and a story - and states the rules that keep the result from collapsing into uniform noise.

### G05-03.1 Why uniform noise fails

The most common aging attempt is to add roughness and color noise everywhere. It fails for two independent reasons. Physically, wear is the integral of interactions over an object's history, and interactions concentrate: fingers find handles, water finds cavities, chips find edges. A spatially uniform field asserts that every point had the same history, which the viewer's experience denies instantly - even if the viewer cannot articulate why. Perceptually, uniform noise has no scale story: real wear separates into frequency bands (millimetre chips, centimetre grime patches, decimetre weathering gradients) that each read against the object's size, while white-ish noise flattens them into one hiss. The framework's texture validators encode this as histogram sanity and tileability checks (Guide 01 §12.6, orig. p. 49 / attachment p. 10), but the real gate is narrative: for every wear mask, name the cause and its location logic before writing the field. The two named failure modes have dedicated corrections in G05-03.4.

#### Original Guide Page 25

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 22 -->

### G05-03.2 Wear causes and their visible signatures

Each cause produces a characteristic spatial pattern and a characteristic channel signature. Design the mask first, the channel changes second:

| Cause | Where it concentrates | Channel signature | Typical band |
| --- | --- | --- | --- |
| Touch (hands) | handles, switches, keyboards; follow grasp geometry and frequency of use | albedo darker (skin oil), roughness up, sheen/specular up then down as lacquer wears; fingerprint micro-smudges | 10-40 mm patches, 0.5-2 mm smudges |
| Exposure (UV, weather) | up-facing and sunward surfaces; sheltered faces stay fresh | paint fades/chalks: albedo desaturated + lighter, roughness up; wood silvers | decimetre gradients |
| Friction (repeated sliding) | pivots, slides, hinge knuckles, pockets | roughness down (polish), metal exposed if plating wears through, anisotropy along motion direction | 5-20 mm bands |
| Flow (liquid/air) | down-stream of edges and protrusions; streaks follow gravity + wind | albedo streaks (dirt or bleach), roughness streaks; direction coherent with rain vector | 5-30 mm streaks |
| Gravity (water path) | top surfaces collect, sides streak, bottoms stain | dark drip tails below horizontal edges; dirt accumulation on upward faces | edge-tailed |
| Water retention | crevices, joints, porous patches; wherever a puddle can rest | oxide nucleation on steel, staining on mineral, swelling/raised grain on wood | mm-dm patches |
| Sheltered cavities | undersides, recesses, assembly gaps | dust + grime accumulate, oxidation without rain washing; often the freshest outer / dirtiest inner contrast | geometry-scale |

Table 3-1: Cause-to-signature map. Adapt the locations to the object's story; the bands assume hand-held to furniture scale objects (0.1-1 m).

The worked hinge in G05-06 uses exactly five of these: touch (the handle side), friction (the pivot), water retention (the barrel crevice), flow (directional rain marks), and shelter (the underside of the leaf). One cause, one mask, one seed stream - and channels change only where the physics says they change together (G05-03.5).

### G05-03.3 Geometry-derived masks

Geometry owes the material system five fields. They are computed once per vertex (then baked to maps through the unique-UV atlas path or evaluated per sample), and they must include deformed positions when displacement or skinning moves the surface (Guide 01 A.2, orig. p. 84 / attachment p. 20):

• Curvature - convexity per vertex. Cheap and robust: average the angle-weighted dot of each vertex normal with its neighbors' normals; positive convex, negative concave. Convex edges chip and shine; concave crevices collect oxide and grime. The field baker can also approximate occlusion from convexity when a screen-space AO pass is unavailable (Guide 01 §12.4, orig. p. 49 / attachment p. 10).

• Edge distance - distance to the nearest chip-eligible edge, in millimetres. Compute on the rest mesh by expanding the set of edges whose dihedral angle exceeds a threshold (for example 35°), or rasterize a distance field through the unique-UV atlas. Edge distance drives chipping and the rim-grab failure of G05-03.4b.

• Local orientation - the surface normal in a stable frame (world Y for gravity, a declared rain vector for flow). Up-facing shelves collect dust; down-facing undersides stay dry but dirty; rain-facing sides streak along the flow.

• Accessibility - how much of the sky and of the touch volume the point sees. Bake a low-resolution occlusion map (or reuse the AO field): deep recesses are sheltered, exposed flats are washed. Accessibility modulates

#### Original Guide Page 26

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 23 -->

both weathering and cleaning, and is why assembly gaps stay grimy.

• Assembly and history annotations - region IDs authored alongside the geometry (which face is the handle, where the pivot sits, what the ground clearance is) and per-region interaction intensities. These are the material-history inputs: they cannot be derived from shape alone, and they are what makes two identical shapes age differently.

Compose masks with the least surprising algebra: multiply masks only when the causes multiply (a chip needs edge proximity AND a hard history AND accessibility), and use smoothstep gates with widths matched to the physical band (a 4 mm chip band is about 47 texels on the worked hinge's 1024-wide 88 mm face - 11.64 texels/mm). Every mask is a pure function of the field inputs and its seed stream, so two runs produce identical maps (the AT-T3 seam test applies here too).

### G05-03.4 The two classic failures and their corrections

a) Uniformly noisy wear. Symptom: speckle everywhere, no story; the object looks dirty rather than used. Diagnosis chain: check whether any mask beyond the base noise has an input (if the wear mask is pure fBm, that is the bug); check band separation (one octave range trying to cover millimetre chips and decimetre gradients); check the gate widths (a wide smoothstep erases the spatial logic). Correction: assign each cause its mask and band, gate with smoothstep widths of a few texels-to-a-few-millimetres, and re-run the histogram sanity check - a correct wear albedo histogram is multi-modal (intact zones, wear zones, substrate), not Gaussian.

b) Exaggerated edge highlighting. Symptom: every edge glows with a white rim; the object reads as sci-fi asset. Causes, in order of likelihood: edge mask applied to baseColor as a lighten instead of a substrate swap (metal exposure changes F0, not just brightness); chip band narrower than the texel footprint so bilinear filtering rounds the whole edge; roughness left low on the exposed rim, so it catches a broad specular; a normal map with a sharpened bevel multiplying the effect; environment too contrasty (a studio panel blowing out thin surfaces). Corrections: swap to measured substrate values with partial metalness across a 2-4 texel transition; widen the band until the filter kernel fits; raise roughness on the rim band (worn paint edges are matte); verify with the grazing-angle shot of G05-05.1 - if the rim brightens more than Schlick predicts for its F0 (0.04 paint, up to 0.41 at 80°), the rim is being lit by error, not by physics.

### G05-03.5 Linked channels: correlation and independence rules

Channels are not free variables; a physically coherent surface updates them as a set. Derive them from one height/field model, in millimetres, with explicit band assignment. The rules this guide applies (each is used in at least one recipe):

• Correlate (same mask drives several channels): chipping updates baseColor (substrate F0), metalness (0 to 1), and roughness (paint band to substrate band) together, plus a normal pinch where the film broke. Oxidation updates the same trio plus AO in the wet zone. Wetness darkens albedo and lowers roughness together (Jensen/Lagarde wet-surface signatures). Polishing lowers roughness and raises anisotropy along the friction direction, without touching albedo except where plating wears through.

• Vary independently: mold and grime placement (biological/soot history) versus mechanical wear (contact history) - they need different seeds and different masks even when they overlap in space; fingerprints (touch oil) versus dust (gravity deposition) - oil smooths, dust roughens; the base grain of the material versus any wear

#### Original Guide Page 27

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 24 -->

- grain is identity, wear is history.

• Scale bands: state a physical size per band and convert once: texels/mm = textureWidth / objectWidth. The worked hinge: 1024 px over 88 mm = 11.64 texels/mm; chip edges at 4 mm = 46.5 texels, grime micro at 1.2 mm = 14 texels, rain streak pitch at 7 mm = 81.5 texels. Bands below 2 texels must be removed (aliasing), bands above 200 texels belong to a larger-scale map or the geometry.

• Filtering: mipmap only color and scalar channels; normal maps filtered with the same anisotropy setting as albedo; packed ORM tolerates trilinear only when its three sources do not share high-frequency edges (Guide 02 §6.8, orig. p. 33 / attachment p. 27); wear masks baked at half resolution then bilinearly upsampled keep their gates soft without losing the edge logic.

• Coordinate choice during deformation: wear fields on skinned or morphing meshes sample rest-space coordinates so the wear pattern sticks to the material, not to world-space streaks that swim; the same rule as triplanar local-vs-world (G05-01.3).

### G05-03.6 Aging as a process over time

Aging is a schedule of causes, not a paint-over: given an age parameter a in \[0, 1\] (or real months), each mask has a dose curve - chips nucleate early and saturate, oxide grows logistically in wet zones, polish deepens with use cycles, rain streaks lengthen seasonally. Keep every field closed-form in a (and the frame index, via the shared contract's t = frameIndex / fps): mask(a) = gate(field) \* dose(a). Then seeking is free and any frame reproduces exactly - no accumulated state, no reset problem. Texture swimming is prevented by construction: the noise fields are fixed functions of surface coordinates (rest-space), and the dose curves change only their amplitudes; nothing translates the pattern across the surface. If a stage genuinely needs integration (for example a rust front advancing), run it as a deterministic replay from the seed with a fixed-step loop and snapshot its inputs - and say so in the deliverable, because arbitrary seeking then requires the replay (shared contract, G05-00.3). Scope note: this guide owns the field model and its dose curves; mesh construction lives in Guide 04, weather transport (rain, runoff simulation) in Guide 08, and temporal sampling discipline in Guide 09 - when those volumes are needed, their systems must consume the masks defined here rather than re-deriving them.

Aging acceptance checks Same seed at a = 0 gives the new-object material; monotone dose curves (no wear un-aging as a grows); no channel changes outside its mask; two adjacent ages (0.3, 0.35) differ visibly but slightly; the extreme a = 1 still reads as the same object (identity preserved by base grain and regions). Anything else means a mask or dose curve is mis-owned.
