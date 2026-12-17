[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Surface pipeline, UVs and triplanar mapping

**Guide 05** · Corrected PDF 5–7 · Original pages 7–10 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[04 · curves](../04-geometry/curves.md) · [04 · sweeps](../04-geometry/sweeps.md) · [04 · lofts](../04-geometry/lofts.md) · [04 · normals](../04-geometry/normals.md) · [04 · UV mapping](../04-geometry/uv-mapping.md)

---

## G05-01 Foundations: The Surface-to-Render Path

Everything in this volume stands on one path: a surface description (fields, masks, channels) is evaluated once per texel on the CPU, stored as tagged textures, bound to a physically based material, and lit by a fitted rig with a procedurally baked environment before one display conversion. This part rebuilds that path locally, in the order data flows.

#### Original Guide Page 8

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 5 -->

### G05-01.1 Pipeline overview and ownership

The path has six stages with fixed ownership. First, geometry carries UVs and the mask attributes that wear simulation will need (G05-03.3); the mesh owns these. Second, a field model - pure functions of coordinates, seed and parameters - is evaluated per texel into typed arrays; the field owner converts arrays into DataTextures with explicit color-space tags. Third, a material binds the maps into the slots the renderer reads (albedo, normal, aoMap, roughnessMap, metalnessMap); the material owns no data of its own. Fourth, lights and a procedural environment illuminate the surface; the rig owner keeps the PMREM target alive exactly as long as the scene references it. Fifth, shadows are fitted to the shot, not the world. Sixth, one display conversion (tone map + sRGB) happens at the end. Keeping the stages separate is what makes a later attribution question (G05-05) answerable: any suspicion can be tested by swapping one stage while holding the others fixed.

Two resource rules recur. Determinism: a texture generator must produce byte-identical output for the same field graph, seed and spec, because replay and seeking depend on it (Guide 01 §12.6, orig. p. 49 / attachment p. 10). Lifetime: cached GPU resources have an owner with a dispose path - the raw HDR equirect outlives the PMREM target derived from it, and the PMREM target is kept alive while scene.environment points at it (Guide 01 A.2, orig. p. 84 / attachment p. 20). Both rules appear again as concrete code in the listings of this part.

### G05-01.2 Coordinates, UVs and projections

UV mapping is the contract between geometry and texture. Guide 01 Chapter 10 (orig. pp. 41-43 / attachment pp. 2-4) treats it as a constructor-adjacent system with a three-level ladder; this guide uses level 1 (projections), level 2 (generator-aware UVs and seam policy), and defers level 3 (automatic unwrapping) exactly as the source does, because triplanar shading (G05-01.3) covers most code-built assets without any unwrapping at all. The four canonical projections are:

| Projection | Framework contract formula | Typical use |
| --- | --- | --- |
| Planar | uv = ((p · uAxis) - min.u) / size.u, ((p · vAxis) - min.v) / size.v; axis-aligned or arbitrary basis | decals, box faces, the hinge faces in G05-06 |
| Cylindrical | u = atan2(p.z - c.z, p.x - c.x) / (2π) + 0.5; v = (p.y - c.y) / height | bottles, barrels, columns |
| Spherical | u = atan2(...) / (2π) + 0.5; v = acos(p.y) / π | globes, eyeballs, skydomes |
| Box | pick dominant face normal per face, project on that axis pair; world-scale continuity only via triplanar blending in the shader | hard-surface kits, crates |

Table 1-1: Level-1 projections (Guide 01 §10.1, orig. p. 41 / attachment p. 2).

Seam policy matters more than the projection choice. At a UV seam you duplicate render vertices so the two copies can carry different UVs, keep their geometric correspondence, and rebuild the tangent frame afterwards; equal positions are not necessarily the same render vertex (Guide 01 §10.2, orig. p. 42 / attachment p. 3). Revolution surfaces collapse pole rings to one representative UV to avoid the full-ring pinch; extruded geometry must be re-projected (sides sweep-style, caps planar) because native extrude UVs are shape-space and untexturable in practice. Texel density is a first-class parameter: scale UV islands so that, at a given texture size, one world unit corresponds to a chosen texel count - the knob that keeps shared materials consistent across assets in one scene. The source validator quantifies stretch as the ratio of world-space area to UV-space area per triangle (s = sqrt(Aw / Auv)), warning above 2.5 and failing above 4 (Guide 01 §10.2 and §25.4 V3.4, orig. pp. 42, 69 / attachment pp. 3, 16).

#### Original Guide Page 9

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 6 -->

Corrections adopted Guide 02 §6.5 (orig. p. 31 / attachment p. 25) marks its own earlier box-projection-and-weld helper as SUPERSEDED by the seam-aware projection system above. This guide keeps the later contract: box projection splits vertices per selected face orientation before assigning UVs; geometric closure is checked on a separate position-equivalence graph; never delete all UVs and normals to weld render vertices without an explicit repair policy. Where both documents offered an implementation, the later, corrected one is used.

### G05-01.3 Triplanar mapping

Triplanar texturing removes UV authoring for code-built assets: the shader samples the map three times in world or local space along the dominant normal axis and blends with axis weights. The strict route is a GLSL injection into MeshStandardMaterial through onBeforeCompile, which Guide 02 §6.7 (orig. pp. 32-33 / attachment pp. 26-27) specifies with verified injection points: begin_vertex for the position, beginnormal_vertex for the normal (modelMatrix is available in the vertex stage), and the map_fragment include, present whenever material.map is assigned. Assigning material.map is what activates the USE_MAP define that makes the include exist. texture2D keeps working under WebGL2 because three.js redefines it to texture in the shader prefix.

Listing 1-1 triplanar-standard.mjs - world-space triplanar for MeshStandardMaterial (adapted from Guide 02 §6.7, orig. pp.

32-33 / attachment pp. 26-27; author-written reference code)

````js
import * as THREE from 'three';
// World-space triplanar for MeshStandardMaterial. Sharpness 4 is the verified
// default; values above 8 show a visible blend seam. Ignores UVs entirely, so
// it must not be combined with atlas-based materials.
export function triplanarMaterial(material, texture, { scale = 0.25, sharpness = 4 } = {}) {
  material.map = texture;                    // activates the USE_MAP define
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>',
        '#include <common>\n varying vec3 vTriPos; varying vec3 vTriNrm;')
      .replace('#include <begin_vertex>',
        '#include <begin_vertex>\n' +
        ' vTriPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
      .replace('#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\n' +
        ' vTriNrm = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>',
        '#include <common>\n varying vec3 vTriPos; varying vec3 vTriNrm;' +
        '\n uniform float uTriScale; uniform float uTriSharp;')
      .replace('#include <map_fragment>',
        'vec3 tN = normalize(vTriNrm);' +
        ' vec3 bw = pow(abs(tN), vec3(uTriSharp));' +
        ' bw /= (bw.x + bw.y + bw.z);' +
        ' vec3 cx = texture2D(map, vTriPos.zy * uTriScale).rgb;' +
        ' vec3 cy = texture2D(map, vTriPos.xz * uTriScale).rgb;' +
        ' vec3 cz = texture2D(map, vTriPos.xy * uTriScale).rgb;' +
        ' diffuseColor *= vec4(cx * bw.x + cy * bw.y + cz * bw.z, 1.0);');
    shader.uniforms.uTriScale = { value: scale };
    shader.uniforms.uTriSharp = { value: sharpness };
  };
  return material;
}
````

Coordinate choice during deformation is the hidden trap. Guide 03 p. 9 (orig. p. 9 / attachment p. 39) states the rule this guide adopts: local coordinates for moving assets to avoid swimming, world coordinates only for stationary architecture or terrain where continuity across objects is wanted. Position and normal must be transformed in the same space, with the inverse-transpose normal transform where the object matrix has nonuniform scale. The recipe above maps color only; a tangent-space normal map needs an axis-aware reorientation per projection axis before blending - a direct reuse of the color blend would rotate normals wrongly on two of the three axes. The node (TSL)

#### Original Guide Page 10

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 7 -->

route exists on the WebGPURenderer family and is shorter, but it is a separate implementation with its own signature to verify against the pinned version:

Listing 1-2 Node (TSL) triplanar - node profile only (adapted from Guide 03 p. 9, orig. p. 9 / attachment p. 39; author-written

reference code)

````js
import * as NODE from 'three/webgpu';
import { triplanarTexture, texture, float, positionLocal, normalLocal } from 'three/tsl';
// tile is a code-generated texture from the field baker (G05-01.5).
tile.wrapS = tile.wrapT = NODE.RepeatWrapping;
tile.colorSpace = NODE.SRGBColorSpace;           // color channel only
const mat = new NODE.MeshStandardNodeMaterial();
mat.colorNode = triplanarTexture(texture(tile), null, null,
  float(0.35), positionLocal, normalLocal);
// 0.35 cycles per local unit means the tile repeats every 2.86 local units.
// Verify the triplanarTexture signature against the pinned three.js version;
// exports verified present in three@0.187.0 (build/three.tsl.js).
````
