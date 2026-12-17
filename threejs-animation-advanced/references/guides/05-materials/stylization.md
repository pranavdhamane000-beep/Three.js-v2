[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Toon ramps, outlines, hatching, banded occlusion and rim light

**Guide 05** · Corrected PDF 37–38 · Original pages 42–43 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

---

## G05-07 Optional Stylized Techniques

This part is optional and stylized: nothing here belongs to the photorealism core path. It retains the source guides' non-photoreal options so a brief that asks for illustration styles gets a complete answer, and so the core workflow stays easy to find. Mixing these with the physical recipes is a style decision to declare in the deliverable, not a default.

Choosing a compatible renderer comes first (Guide 03 p. 3, orig. p. 3 / attachment p. 33). Three profiles exist: legacy-webgl (WebGLRenderer + standard materials, the strict route of this guide), node-webgpu (WebGPURenderer + TSL node materials), and node-webgl (the same node pipeline forced onto WebGL2 with forceWebGL). Legacy post passes, GLSL ShaderMaterial injections and EffectComposer must not be fed to a node renderer by assuming a shared API; node materials must not be assumed portable onto legacy. One final output owner per job - OutputPass for legacy addons, the pmndrs composer's tone-mapping effect, or the node RenderPipeline - and record unsupported features instead of silently falling back.

### G05-07.1 Toon ramps and cel bands

Cel shading quantizes lighting into bands through gradientMap - a small, single-channel lookup with NearestFilter on both filters so the ramp steps instead of interpolating. The verified r187 recipe uses a RedFormat DataTexture (LuminanceFormat no longer exists), an explicit needsUpdate flag, and ramp values distributed from 30 to 245 so the darkest step keeps detail under a tone curve; steps give steps - 1 visible transitions, and four steps produce the classic three-band look (Guide 02 §6.4, orig. p. 30 / attachment p. 24). The gradient map is a scalar lookup, not an RGB shadow palette: colored shadow bands need a lighting treatment, not ramp tinting. Band brightness examples retained from Guide 03 p. 7: three bands \[85, 170, 255\] for bolder silhouettes, four \[80, 140, 200, 255\] for balanced cel shading.

Listing 7-1 toonGradient - verified r187 ramp recipe (adapted from Guide 02 §6.4, orig. p. 30 / attachment p. 24)

````js
export function toonGradient(steps = 4) {
  const data = new Uint8Array(steps);
  for (let i = 0; i < steps; i++) {
    data[i] = Math.round(30 + (215 * i) / (steps - 1));   // ramp 30..245
  }
  const tex = new THREE.DataTexture(data, steps, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;   // required: step, do not interpolate
  tex.magFilter = THREE.NearestFilter;
````

#### Original Guide Page 43

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 40 -->

````js
  tex.needsUpdate = true;                // NOT set by the constructor
  return tex;
}
````

### G05-07.2 Outlines

Three retained techniques, in the source's selection table (Guide 03 pp. 4-6, orig. pp. 4-6 / attachment pp. 34-36). OutlineEffect (official addon, verified in r187 examples/jsm/effects/OutlineEffect.js) draws back-face silhouettes with per-material controls and deformation-aware behavior; it owns the render call and is a direct-render option, not a composer pass. Clip-space hull: a child mesh with an ink material offsets vertices outward in actual render-target pixels; the source's implementation (makeInkMaterial + attachInk, 03/visual-recipes.mjs, attachment pp. 64-65) reuses the morph/skin/instance chunks, flips the BackSide normal back for the offset direction, supports shared skeletons and morph influence arrays, and deliberately rejects batched, clipped, alpha-tested, displaced or instanced-morph meshes; width starts at 1.5-3 delivery pixels times the supersampling ratio. Depth + normal edges: a normal/depth prepass plus an eight-neighbor kernel comparing relative depth and normal deviation; thresholds 0.015-0.04 relative depth and 0.08-0.25 normal deviation are starting values, radius is in physical input pixels, and the prepass excludes transparent, alpha-tested and ink-shell surfaces (makeEdgePass, attachment pp. 66-67). Selection rule: deformation-aware hero objects take OutlineEffect or the hull; whole-scene ink with interior creases takes the edge kernel; selected-object highlight takes a selection mask instead of treating every edge as ink.

### G05-07.3 Hatching, banded AO and rim light

Hatching layers two anti-aliased diagonal stripe families that enter at different shadow strengths; the phase is measured in render pixels and smoothed with fwidth (makeHatchPass, attachment pp. 68-69; defaults spacing 8 px, width 1 px, opacity 0.4). Screen-space stripes stay screen-anchored and can slide over moving objects; for stable object-space hatching evaluate the same phase in rest UVs. Supply a linear shadow mask from the material pipeline when available - the luminance proxy is a stylistic approximation. Banded AO: quantize a screen-space AO term into 3-4 bands for illustrative looks, testing it without contours first; keep the radius scaled to contact features, not scene extent (Guide 03 pp. 3, 8 / attachment pp. 35, 40). Rim light (node profile): ndv = dot(normalView, positionViewDirection) clamped, rim = ndv.oneMinus().pow(3.0) - high exponent for a narrow outline-like highlight, low exponent for a broad glow, added to the emissive channel; a physical rim light behind the subject is the PBR-safe alternative (Guide 03 p. 7 / attachment p. 39). Verify view-direction convention and back-face behavior separately; rim strength is a starting value, not a lighting guarantee.

Scope and renderer rule for this part Everything above is legacy-WebGL first in the source listings; node-profile equivalents need a separately validated TSL adapter - a feature without a validated adapter is explicitly unsupported (Guide 03 p. 18 / attachment p. 40). For this volume's core material work, none of these techniques is required; enable them per style brief and record the choice in the shot manifest.
