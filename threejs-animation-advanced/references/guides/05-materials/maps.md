[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Height fields, normal maps, tangents, blur and ORM packing

**Guide 05** · Corrected PDF 9–11 · Original pages 11–13 · [Page map](../coverage.md)

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Color, luminance, photometry, Fresnel and noise](study-optics.md)

**Related topics**  
[04 · mesh data](../04-geometry/mesh-data.md) · [04 · deformation](../04-geometry/deformation.md) · [04 · normals](../04-geometry/normals.md) · [06 · skinning](../06-motion/skinning.md)

---

### G05-01.5 Height fields, normal maps, tangents and ORM packing

One height field plus targeted statistics can feed every non-color map (Guide 02 §6.2, orig. p. 28 / attachment p. 22). The normal map derives from central differences of the height with wrapped sampling - which makes the derivative, and therefore the map, seamless by construction; strength scales the slope before normalization and the encoding is the standard tangent-space convention x right, y up, z out, remapped from \[-1, 1\] to \[0, 255\]. One explicit Y convention is adopted and tested against rendered lighting: OpenGL-style +Y up, which is what three.js expects. A Sobel variant exists (gx uses the kernel (h\[x+1,y-1\] + 2h\[x+1,y\] + h\[x+1,y+1\]) - (h\[x-1,y-1\] + 2h\[x-1,y\] + h\[x-1,y+1\]), divided by 8 and by the physical texel spacing); central differences are the baseline because they are exact for band-limited fields and cheaper (Guide 01 §12.3, orig. p. 48 / attachment p. 9).

Tangents follow MikkTSpace unless the renderer computes them. three.js uses precomputed tangents when the geometry carries a tangent attribute (with a handedness in the w component, sign convention: bitangent = cross(normal, tangent) \* tangent.w); otherwise the vertex shader builds the tangent frame per-pixel from screen-space derivatives - the getTangentFrame path, present in r187 for normal maps without USE_TANGENT and

required for USE_ANISOTROPY (verified in three@0.187.0,

src/renderers/shaders/ShaderChunk/normalmap_pars_fragment.glsl.js). MikkTSpace exists precisely to make tangent-space normal maps portable across bakers and renderers (Mikkelsen, mikktspace.com); when you generate both height and normal from the same field, per-pixel tangents are safe and per-vertex authoring errors cannot occur. The edge cases are recorded in the source and honored here: normal maps need RGBAFormat because the sampler reads four channels; wrap mode matters (RepeatWrapping for procedural fields, ClampToEdge for atlas tiles); and packed ORM tolerates trilinear filtering only when the three channels do not share high-frequency edges, otherwise pack with padding as an atlas does (Guide 02 §6.8, orig. p. 33 / attachment p. 27).

Channel packing: aoMap reads the RED channel (0 = full occlusion, 1 = none), roughnessMap the GREEN channel, metalnessMap the BLUE channel, and displacementMap reads .x in the vertex shader (verified in three@0.187.0: aomap_fragment, roughnessmap_fragment, metalnessmap_fragment, displacementmap_vertex;

#### Original Guide Page 12

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 9 -->

documented at threejs.org/docs/pages/MeshStandardMaterial.html). Because the three data slots occupy disjoint channels, one packed ORM texture serves all three - three textures of bandwidth become one. Ambient occlusion baked from the height field is an approximation: occlusion concentrates in valleys, so inverting a blurred height is a usable cavity term for material variation, while scene contact shadowing comes from the light rig and, when available, a screen-space AO pass (Guide 02 §6.2/§6.8, orig. pp. 28, 33 / attachment pp. 22, 27). Derived-map recipes beyond ORM follow the same pattern: roughness from a second noise band correlated with height (crevices rough, peaks polished), metalness as a masked constant, grunge as thresholded fBm plus an edge mask, weathering as height-slope-aware dirt (mask = smoothstep(slope) \* fbm) (Guide 01 §12.4, orig. p. 49 / attachment p. 10).

Listing 1-4 realism-textures.mjs - DataTexture helper, height-to-normal, ORM packing, blur, field baker (adapted from

Guide 02 §6.2, orig. p. 28 / attachment p. 22, and 01/core.mjs bakeScalarRGBA, attachment p. 57; author-written reference code)

````js
import * as THREE from 'three';
import { valueNoise2 } from './realism-noise.mjs';
// DataTexture defaults are RGBAFormat + UnsignedByteType + NearestFilter on
// both filters + ClampToEdge + NoColorSpace, and needsUpdate is NOT set by the
// constructor. Procedural noise textures want LinearFilter + RepeatWrapping +
// explicit needsUpdate - the three silent failure points.
export function dataTexture(data, w, h, {
  format = THREE.RGBAFormat, type = THREE.UnsignedByteType,
  colorSpace = THREE.NoColorSpace, linear = true, repeat = true,
  mipmap = false,
} = {}) {
  const tex = new THREE.DataTexture(data, w, h, format, type);
  if (linear) { tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; }
  if (repeat) { tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; }
  tex.generateMipmaps = mipmap;
  tex.colorSpace = colorSpace;
  tex.needsUpdate = true;                  // NOT set by the constructor
  return tex;
}
// heights: Float32Array(w*h) in [0,1]. Wrapped central differences -> tangent-
// space RGBA normal map, OpenGL +Y convention (three.js default).
export function heightToNormalData(heights, w, h, strength = 2) {
  const data = new Uint8Array(w * h * 4);
  const at = (x, y) => heights[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const o = (y * w + x) * 4;
      data[o]     = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      data[o + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      data[o + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      data[o + 3] = 255;
    }
  }
  return data;
}
// Verified channels: aoMap reads RED (0 = occluded), roughnessMap GREEN,
// metalnessMap BLUE (three@0.187.0 chunks + docs).
export function packORM(ao, rough, metal, w, h) {
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4]     = Math.round(Math.min(1, Math.max(0, ao[i]))    * 255);
    data[i * 4 + 1] = Math.round(Math.min(1, Math.max(0, rough[i])) * 255);
    data[i * 4 + 2] = Math.round(Math.min(1, Math.max(0, metal[i])) * 255);
    data[i * 4 + 3] = 255;
  }
  return dataTexture(data, w, h);
}
// material.aoMap = material.roughnessMap = material.metalnessMap = orm;
````

#### Original Guide Page 13

> **VERIFIED CORRECTION — PAGE 13, LISTING 1-4 (BOXBLUR) — NON-MUTATING BUFFER**

> boxBlur  must copy or double-buffer into a temporary Float32Array  so the vertical pass does not mutate the caller's horizontal-pass input array in-place.

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 10 -->

| // Separable box blur, 3 passes approximates Gaussian; O(n) per pass with a // sliding window. Used for AO-from-height, height pre-blur, and glow masks. export function boxBlur(src, w, h, passes = 3) { let a = src, b = new Float32Array(w \* h); for (let p = 0; p &lt; passes; p++) { for (let y = 0; y &lt; h; y++) {          // horizontal let acc = 0; for (let x = -1; x &lt;= 1; x++) acc += a\[y \* w + ((x + w) % w)\]; for (let x = 0; x &lt; w; x++) { b\[y \* w + x\] = acc / 3; acc += a\[y \* w + ((x + 2) % w)\] - a\[y \* w + ((x - 1 + w) % w)\]; } } for (let x = 0; x &lt; w; x++) {          // vertical let acc = 0; for (let y = -1; y &lt;= 1; y++) acc += b\[((y + h) % h) \* w + x\]; for (let y = 0; y &lt; h; y++) { a\[y \* w + x\] = acc / 3; acc += b\[((y + 2) % h) \* w + x\] - b\[((y - 1 + h) % h) \* w + x\]; } } } return a; } // Bake an evaluated field to a scalar RGBA DataTexture at pixel centers // (i+0.5)/w - the parity convention from 01/core.mjs. Nearest filtering and no // mipmaps are intentional: parity tests compare exact quantized texels. export function bakeFieldToDataMap(field, w, h, seed = 0) { const data = new Uint8Array(w \* h \* 4); for (let y = 0; y &lt; h; y++) for (let x = 0; x &lt; w; x++) { const v = field({ u: (x + 0.5) / w, v: (y + 0.5) / h, seed, time: 0 }); const q = Math.round(Math.max(0, Math.min(1, v)) \* 255); data.set(\[q, q, q, 255\], 4 \* (y \* w + x)); } const t = dataTexture(data, w, h, { linear: false, repeat: false }); t.flipY = false;                          // parity convention: no flip return t; } |  |
| --- | --- |
| Field execution policy (from Guide 01 §11.3a, orig. pp. 45-46 / attachment pp. 6-7) This guide runs the baked-exact policy: the CPU evaluates the field graph once for the requested seed, coordinates and frame; geometry, masks and texture channels derive from that same graph; the GPU samples the generated map and never recomputes unrelated noise. Live-equivalent (identical algorithm on both sides, compared on a fixed lattice) and live-visual (statistical comparison only) are available policies for animated procedural surfaces, and the earlier idea of comparing unrelated CPU value noise with MaterialX noise pointwise within 0.02 is explicitly removed by the source - different algorithms do not share pointwise values. Never cache field results by quantized position alone; that would mix seeds, normals, regions, instances and time. |  |
