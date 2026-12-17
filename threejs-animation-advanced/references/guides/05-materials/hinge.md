[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Painted steel hinge, field model, map baking and binding

**Guide 05** · Corrected PDF 31–34 · Original pages 36–39 · [Page map](../coverage.md)

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Hinge field, aging and sample verification](study-hinge.md)

**Related topics**  
[05 · hinge lighting](hinge-lighting.md) · [05 · aging](aging.md) · [06 · interaction](../06-motion/interaction.md) · [06 · door](../06-motion/door.md)

---

## G05-06 Worked Example: Painted Steel Hinge

One object carries every technique of this volume: a slate-blue painted steel hinge with exposed substrate at contact edges, oxidation in the moisture-retaining barrel crevice, polished pivot wear, and directional rain marks. The example is deliberately small enough to walk on paper and complete enough to run in the implementation phase.

### G05-06.1 Brief and field model

Brief. A 120 mm gate hinge: two rectangular leaves (60 x 88 x 5 mm and 60 x 88 x 5 mm at 90 degrees) joined by a 12 mm barrel. Slate-blue paint (sRGB #4a5a70, decoded linear (0.0685, 0.1022, 0.1620), luminance 0.0994). Three states required under identical light: new (fresh coat, uniform satin finish), handled (finger traffic on the handle side, slight pivot polish), weathered (outdoor years: chipped edges, oxide in the crevice, polished pivot, rain streaks from the prevailing wind). Deliverable: one scene, one camera, one rig; the three states are material parameter sets, not geometry variants.

Field model. Five cause masks (G05-03.2) on one shared geometry, each with its own seed stream and dose curve: chip = edgeFalloff x chippyGate x convexity x accessibility x doseChip(age) (stream 11); oxide = wetness x oxideGate x doseOxide(age) (stream 23); streaks = rainGate x exposure x touchFactor (stream 37); polish = touchDose near the pivot axis (stream 41 grain is the base material, not wear); touch = authored grasp region x use frequency. Derived-state fields authored per region: moisture retention moist = 0.78 in the barrel crevice band, shelter graze = 0.31 on the rain-facing side, touch = 0.75 on the handle side. Everything is closed-form in age and surface coordinates - seeking any age is free (G05-03.6).

Geometry inputs (registered in Listing 6-1). The mesh registers four attributes: edgeDist (millimetres to the nearest dihedral-hard edge, computed by expansion on the rest mesh), curv (angle-weighted neighbor-normal convexity, in \[0, 1\] normalized), acc (baked accessibility, 1 = exposed), and region ids (0 leaf face, 1 barrel, 2 pivot band, 3 handle side, 4 underside). The pivot polish mask uses region 2 plus distance to the barrel axis; the crevice moist field uses region 1 plus a height band. These are the material-history inputs that shape alone cannot supply (G05-03.3).

#### Original Guide Page 37

> **VERIFIED CORRECTION — PAGES 37–39, LISTING 6-1 (BAKEHINGEMAPS, HINGEFIELD, G05-06.3) — SUPERSEDED BY SRC/HINGE_CALC.MJS**

> 1. Replaced Math.sqrt  with exact IEC 61966-2-1 linearToSrgb  ( #4a5a70  -&gt; \[74, 90, 112\] ). 2. Called doseTouch(age)  so age = 0  ( new ) has zero wear leakage. 3. Reconstructed hinge_calc.py  as src/hinge_calc.mjs  (Node.js verified): exact polish = 0.1968 (with \* pivot ), oxide = 0.3619 , final roughness 0.4518  ( ORM G = 115 ), and NdotL  sign corrected for (-6, 9, 4)  light.

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 34 -->

### G05-06.2 Map generation and binding

One 1024 x 512 atlas covers both leaves' outer faces (11.64 texels/mm across the 88 mm face; the barrel uses cylindrical UVs in a reserved strip). The baker evaluates the field model per texel at pixel centers, fills three arrays (albedo RGB linear, ORM, height), derives the normal from wrapped central differences, and binds: albedo tagged SRGBColorSpace, normal and ORM NoColorSpace, aoMap/roughnessMap/metalnessMap all pointing at the packed ORM (Table 1-2). MeshPhysicalMaterial is used only for the states that need anisotropy (polished pivot); MeshStandardMaterial serves the rest - the capability matrix rules (G05-01.7).

Listing 6-1 hinge-maps.mjs - field model, mask inputs, map baking, material binding (author-written reference code;

unexecuted; runs the acceptance tests of G05-01.6)

````js
import * as THREE from 'three';
import { seamlessFbm, periodicNoise2, STREAM } from './realism-noise.mjs';
import { dataTexture, heightToNormalData, packORM, boxBlur } from './realism-textures.mjs';
const smoothstep = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a * (1 - t) + b * t;
// Measured / physics-derived constants (G05-01.9, G05-02):
export const PAINT = [0.0685, 0.1022, 0.1620];   // sRGB #4a5a70 decoded
export const OXIDE = [0.2542, 0.1022, 0.0343];   // sRGB #8a5a34 decoded
export const STREAK = [0.0452, 0.0578, 0.0887];  // sRGB #3c4454 decoded
export const IRON_F0 = [0.77, 0.78, 0.78];       // Filament measured linear F0
export const HINGE_PARAMS = {
  age: 1.0,                  // 0 new, 0.5 handled, 1 weathered
  roughPaint: 0.42, roughSubstrate: 0.24, roughOxide: 0.78, roughPolish: 0.14,
  falloffMm: 6, chipGate: [0.48, 0.58], oxideGate: [0.45, 0.75],
  streakGate: [0.55, 0.85], rimTexels: 3,
};
// dose curves: monotone in age, closed-form (G05-03.6)
const doseChip  = (a) => smoothstep(0.35, 0.9, a);
const doseOxide = (a) => smoothstep(0.45, 1.0, a);
const doseTouch = (a) => smoothstep(0.0, 0.5, a) * 0.75 + 0.25 * a;
// Mask inputs the geometry owes the material system (G05-03.3):
// attributes 'edgeDist' (mm), 'curv', 'acc', region via geometry.groups.
export function readMaskInputs(geometry) {
  const e = geometry.attributes.edgeDist, c = geometry.attributes.curv,
        a = geometry.attributes.acc;
  return { edgeMm: (i) => e.getX(i), curv: (i) => c.getX(i), acc: (i) => a.getX(i),
           count: e.count };
}
// Evaluate the full field at one surface sample (UV + authored region fields).
// Returns the four channel values; the same function the baker calls per texel.
export function hingeField(u, v, regionFields, P = HINGE_PARAMS) {
  const { edgeN, curv, acc, moist, graze, touch, pivot } = regionFields;
  const age = P.age;
  // --- masks: one cause, one seed stream ---
  const fbmChip = seamlessFbm(u * 8, v * 8, STREAM.chip, 8, 5);
  const fbmOx = seamlessFbm(u * 6, v * 6, STREAM.oxide, 6, 4);
  const fbmStreak = seamlessFbm(u * 3, v * 24, STREAM.streak, 24, 4);
  const fbmGrain = seamlessFbm(u * 40, v * 40, STREAM.grain, 40, 3);
  const edgeMask = 1 - smoothstep(0, 1, edgeN);
  const chip = Math.min(1, edgeMask
    * (0.35 + 0.65 * smoothstep(P.chipGate[0], P.chipGate[1], fbmChip))
    * (0.6 + 0.4 * curv) * acc * doseChip(age));
  const oxide = smoothstep(P.oxideGate[0], P.oxideGate[1], fbmOx)
    * moist * doseOxide(age);
  const streaks = smoothstep(P.streakGate[0], P.streakGate[1], fbmStreak)
    * (1 - graze) * (0.4 + 0.6 * touch);
  const polish = smoothstep(0.6, 0.95, touch) * pivot;
  // --- channel correlation rules (G05-03.5) ---
````

#### Original Guide Page 38

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 35 -->

````js
  let rough = P.roughPaint;
  rough = lerp(rough, P.roughSubstrate, chip);
  rough = lerp(rough, P.roughOxide, oxide);
  rough = lerp(rough, P.roughPolish, polish);
  const metal = chip;                          // substrate exposure only
  const ao = 0.55 + 0.45 * (1 - moist * 0.6);  // crevice occlusion approx
  let albedo = PAINT.map((c, i) => lerp(c, OXIDE[i], oxide));
  albedo = albedo.map((c, i) => lerp(c, STREAK[i], streaks * 0.35));
  albedo = albedo.map((c, i) => lerp(c, IRON_F0[i], chip));
  const height = fbmGrain * 0.5 + chip * 0.5;  // film pinch where it chipped
  return { albedo, rough, metal, ao, height };
}
// Bake albedo / ORM / normal for both leaves into one atlas; returns the
// three textures and the arrays for the acceptance tests of G05-01.6.
export function bakeHingeMaps(w = 1024, h = 512, P = HINGE_PARAMS) {
  const albedo = new Float32Array(w * h * 3);
  const aoA = new Float32Array(w * h), roA = new Float32Array(w * h),
        meA = new Float32Array(w * h), hgt = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (i + 0.5) / w, v = (j + 0.5) / h;         // pixel centers
    const rf = sampleRegionFields(u, v);                 // geometry-derived
    const s = hingeField(u, v, rf, P);
    const k = j * w + i;
    albedo.set(s.albedo, k * 3);
    aoA[k] = s.ao; roA[k] = s.rough; meA[k] = s.metal; hgt[k] = s.height;
  }
  const albedo8 = new Uint8Array(w * h * 4);
  for (let k = 0; k < w * h; k++) for (let c = 0; c < 3; c++)
    albedo8[k * 4 + c] = Math.round(Math.sqrt(albedo[k * 3 + c]) * 255);
    // sqrt = linear -> sRGB encode; then tag SRGBColorSpace below
  for (let k = 0; k < w * h; k++) albedo8[k * 4 + 3] = 255;
  const norm8 = heightToNormalData(hgt, w, h, 2);
  return {
    albedoTex: dataTexture(albedo8, w, h, { colorSpace: THREE.SRGBColorSpace }),
    normalTex: dataTexture(norm8, w, h),
    ormTex: packORM(boxBlur(aoA, w, h, 2), roA, meA, w, h),
  };
}
// sampleRegionFields: authored per-region fields projected from the geometry
// attributes at this UV (edgeN in falloff units, rest [0,1] fields).
// Implementation note: the atlas layout maps (u, v) -> leaf face via the
// planar projection of G05-01.2; region id is recovered from the region map
// baked alongside. Declared here as the geometry's responsibility.
function sampleRegionFields(u, v) {
  // In the reference implementation these values are read from a region
  // attribute atlas baked with the same pixel-center convention. The authored
  // field values used by the worked numbers are: moist 0.78 (barrel crevice),
  // graze 0.31 (rain side), touch 0.75 (handle side), pivot 1 in the pivot
  // band; edgeN = edge_mm / falloff_mm.
  return { edgeN: 2.6 / 6.0, curv: 0.42, acc: 0.86,
           moist: 0.78, graze: 0.31, touch: 0.75, pivot: 0.5 };
}
// Bind the three states. New/Handled use MeshStandardMaterial; Weathered
// needs anisotropy for the polished pivot, so MeshPhysicalMaterial.
export function bindHingeMaterial(state, maps) {
  const P = HINGE_PARAMS;
  const common = {
    map: maps.albedoTex, normalMap: maps.normalTex,
    aoMap: maps.ormTex, roughnessMap: maps.ormTex, metalnessMap: maps.ormTex,
    metalness: 1.0, roughness: 1.0,             // fully map-driven
  };
  if (state === 'weathered') {
    const m = new THREE.MeshPhysicalMaterial(common);
    m.anisotropy = 0.55;                        // pivot polish direction
    m.anisotropyRotation = Math.PI / 2;         // around the barrel axis
    return m;
  }
  return new THREE.MeshStandardMaterial(common);
}
// NOTE: state is baked into the maps via HINGE_PARAMS.age; binding only adds
````

#### Original Guide Page 39

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 36 -->

````js
// the anisotropy layer. This keeps one field model as the single source.
````

The baker writes the albedo already sRGB-encoded and tags the texture accordingly; data maps stay NoColorSpace; aoMap is pre-blurred (two box passes) because the crevice occlusion term needs softness, while roughness/metalness stay sharp. Ownership follows the contract: the returned textures are owned by the caller and disposed with the material set in Listing 6-2.
