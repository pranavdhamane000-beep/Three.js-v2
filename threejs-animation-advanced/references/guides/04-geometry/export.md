[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Export readiness, baking and interchange formats

**Guide 04** · Corrected PDF 44–46 · Original pages 51–52 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md) and [issue details](issues.md).

---

#### Original Guide Page 51

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 47 -->

### 12.4 Model construction, interchange and export readiness

Reusable parametric asset definitions are versioned descriptors: a scene records assets as { id, geometry: { id, version, seed, params }, surfaces, shading, rig? } and a named registry reconstructs runtime functions - descriptor keys are canonical (sorted keys, stable number formats) and never contain JavaScript strings; evaluating arbitrary serialized code is rejected by design. A descriptor with (seed, version) reproduces the asset bit-for-bit on a pinned runtime - that is the property the whole determinism stack protects. Raw snapshots, when needed, need a versioned binary codec with explicit bounds validation before allocation; the default is to regenerate from the descriptor.

| Format | Carries | Losses / cautions |
| --- | --- | --- |
| GLB / glTF 2.0 | Primary interchange: meshes, PBR materials (KHR extensions: clearcoat, transmission, ior, sheen, emissive_strength...), textures, skins/skeletons, morph targets, animations, lights, cameras; binary:true returns an ArrayBuffer via parseAsync | Custom shader fields unsupported unless baked; compressed textures need exporter texture utils; material variants need an external plugin; KHR extensions vary by importer |
| STL | Geometry only, for 3D printing | No materials, no UVs, no hierarchy; print path should refuse non-manifold solids (run V2 first) |
| OBJ | Geometry as text: positions, normals, UVs | No materials (no MTL is written by the exporter), no hierarchy, no skinning, no PBR; large text files |
| PLY | Geometry + vertex colors, ASCII or binary | No materials beyond color, no transforms/hierarchy |
| USDZ | AR quick look packages | Geometry/basic materials focus; features vary by authoring tool; verify on the pinned API |

Table 12-4. Export formats and what each loses (verified against r187 docs pages)

````js
// export.mjs - local GLB export + preflight (reference example).
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { STLExporter } from 'three/addons/exporters/STLExporter.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { validateMesh } from './validation.mjs';      // Listing 12-1
export async function exportGLB(object3d, { animations = [] } = {}) {
  preflight(object3d);                       // below: refuse dirty exports
  const glb = await new GLTFExporter().parseAsync(object3d,
    { binary: true, animations });           // ArrayBuffer (verified option)
  return glb;
}
export function exportSTL(mesh) {           // print path: manifold required
  // Judge closure on a position-welded graph (Section 3.1): drop shading
  // attributes so mergeVertices merges by position only, then validate.
  const g = mesh.geometry.clone();
  for (const name of ['normal', 'uv', 'uv1', 'tangent']) g.deleteAttribute(name);
  const welded = mergeVertices(g, 1e-6);
  const r = validateMesh(welded, { requireClosed: true });
  if (!r.ok || r.warnings.some((w) => w.includes('boundary')))
    throw new Error('refuse STL export: not a closed manifold - repair first');
  return new STLExporter().parse(mesh);
}
function preflight(root) {
  root.traverse((o) => {
    if (o.isMesh) {
      const g = o.geometry;
      if (g.drawRange.count !== Infinity)    // CSG results: bake before export
        throw new Error('bake drawRange before export (Listing 6-2)');
      const r = validateMesh(g, { requireClosed: false });
      if (!r.ok) throw new Error('V1 findings: ' + r.problems.join('; '));
````

#### Original Guide Page 52

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 48 -->

````js
    }
  });
}
function saveArrayBuffer(buffer, filename) {
  const blob = new Blob([buffer], { type: 'model/gltf-binary' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();                                 // host app decides persistence
}
````

Listing 12-2. Export example + preflight (reference example). Preflight criteria: drawRange baked, V1 clean, welded topology judged

for solid formats, material groups matched to the material array, lost attributes reported (Listing 3-1's adapter records are the report format).

The retained test evidence, honestly scoped: the research sources ship a 15-test CPU and geometry suite (sweep volume and caps, loft fixtures, adapter round-trips, invalidation sets, registry, fields, deterministic sampling) recorded as passing on Three.js r160. That is historical evidence for the algorithms, not a claim about your runtime: re-run equivalent fixtures on the pinned release, and treat golden-image comparisons with pixel tolerance because CSG and WASM-backed libraries make no cross-browser bit-exact guarantee.
